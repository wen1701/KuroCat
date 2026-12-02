# /// script
# dependencies = ["pillow", "numpy", "scipy"]
# ///
"""
FeiFei Wardrobe Layered Asset Extraction & QC Pipeline.

Supports:
  - build-all:       Extract base head, expression patches, all built-in outfits, hairstyles,
                     hair accessories, and generate a visual QC contact sheet.
  - outfit:          Extract a single new armless outfit PNG from a green-screen edit of base_bald.png,
                     auto-align to < 0.2px, sample sleeve palette (FeiFeiOutfitStyle), and render QC preview.
  - hair:            Extract a single hairstyle PNG (with optional front/back split & behind-shoulder fill)
                     from a green-screen edit of base_bald.png.
  - accessory-sheet: Split a transparent-background accessory grid PNG into individual @2x PNGs.

Coordinate convention:
  - Sprite space: 240 x 312 (logical 1x)
  - Runtime assets: @2x = 480 x 624 (from 1024 x 1536 raw canvas representing 240 x 360 with bottom pad)
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).parent))
import chroma_edges  # noqa: E402

SCALE = 2
SPRITE_W = 240
SPRITE_H = 312
OUT_W = SPRITE_W * SCALE
OUT_H = SPRITE_H * SCALE

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_RAW_DIR = REPO_ROOT / "scripts" / "wardrobe" / "raw"
DEFAULT_OUT_DIR = REPO_ROOT / "plugins" / "feifei" / "assets" / "wardrobe"
DEFAULT_PILOT_DIR = REPO_ROOT / "plugins" / "avatar" / "assets" / "pilot"
DEFAULT_FEIFEI_ASSETS = REPO_ROOT / "plugins" / "feifei" / "assets"


def save_clean_png(im: Image.Image, path: Path) -> None:
    """Zero RGB under fully transparent pixels and save optimized RGBA PNG (3x-8x smaller!)."""
    a = np.asarray(im.convert("RGBA")).copy()
    a[a[..., 3] == 0, :3] = 0
    Image.fromarray(a, "RGBA").save(path, format="PNG", optimize=True)


def prune_small_components(
    im: Image.Image,
    min_area: int = 180,
    keep_ratio: float = 0.0,
    alpha_th: int = 16,
) -> Image.Image:
    """
    Drop disconnected noise specks & alignment-drift edge slivers from diff-extracted layers.
    Keeps every connected component whose area >= max(min_area, largest * keep_ratio).
    """
    a = np.asarray(im.convert("RGBA")).copy()
    mask = a[..., 3] > alpha_th
    # 8-connectivity so thin diagonal strands stay connected to their parent mass
    lbls, n = ndimage.label(mask, structure=np.ones((3, 3), dtype=int))
    if n <= 1:
        return im
    counts = np.bincount(lbls.ravel())
    counts[0] = 0
    largest = int(counts.max())
    thresh = max(min_area, int(largest * keep_ratio))
    keep = counts >= thresh
    keep[0] = False
    # Zero out pruned components (and their 1px anti-aliased fringe where alpha <= alpha_th)
    kept_mask = ndimage.binary_dilation(keep[lbls], iterations=1)
    a[~kept_mask, 3] = 0
    a[~kept_mask, :3] = 0
    return Image.fromarray(a, "RGBA")


# ---------------------------------------------------------------------------
# Painted-key calibration + Border-connected Chroma Key + Local Chroma Unmix
# (Adapted from games/pixel-sprite-pipeline & 2d-character-asset-pipeline)
# ---------------------------------------------------------------------------

def _detect_painted_key(rgb: np.ndarray, key: tuple[int, int, int]) -> tuple[tuple[int, int, int] | None, float]:
    """Sample a 1% border band and compute the modal painted RGB of the key's colour family."""
    h, w = rgb.shape[:2]
    band = max(2, round(0.01 * min(h, w)))
    top = rgb[:band, :].reshape(-1, 3)
    bot = rgb[h - band :, :].reshape(-1, 3)
    left = rgb[band : h - band, :band].reshape(-1, 3)
    right = rgb[band : h - band, w - band :].reshape(-1, 3)
    border = np.concatenate([top, bot, left, right], axis=0)
    if len(border) < 64:
        return None, 0.0

    bright_idx = [c for c in range(3) if key[c] >= 128]
    dark_idx = [c for c in range(3) if key[c] < 128]
    min_b = border[:, bright_idx].min(axis=1)
    max_d = border[:, dark_idx].max(axis=1)
    fam_mask = (min_b >= 100.0) & ((min_b - max_d) >= 60.0)
    share = float(fam_mask.mean())
    fam = border[fam_mask]
    if len(fam) < 64 or share < 0.25:
        return None, share

    # Quantize into 8-wide bins and take the mean of the modal bin
    q = (fam // 8).astype(np.int32)
    keys_1d = q[:, 0] * 1024 + q[:, 1] * 32 + q[:, 2]
    vals, counts = np.unique(keys_1d, return_counts=True)
    modal_key = vals[int(np.argmax(counts))]
    modal_px = fam[keys_1d == modal_key]
    painted = tuple(int(round(float(modal_px[:, c].mean()))) for c in range(3))
    return painted, share


def chroma_key_flood(im: Image.Image, allow_pockets: bool = True) -> Image.Image:
    """
    Production-grade 2D illustration chroma keyer combining:
      1. Native RGBA transparency preservation (never turns transparent PNGs black).
      2. Auto border painted-key calibration for #00FF00 green OR #FF00FF magenta.
      3. Border-connected flood fill (protects green/mint fabric interiors from holes).
      4. Ratio-guarded enclosed-gap keying (only when allow_pockets=True, e.g. wavy hair curls).
      5. `chroma_edges.recover_edges(..., continuous_alpha=True)` (local-chroma-unmix-v1)
         solving C = alpha*P + (1-alpha)*K against nearby opaque interior pixels with
         same-material guards for smooth, zero-halo anti-aliased watercolor outlines!
    """
    rgba = im.convert("RGBA")
    arr = np.asarray(rgba).astype(np.float32)
    h, w = arr.shape[:2]
    orig_alpha = arr[..., 3] / 255.0

    # 1. Preserve native transparent PNGs cleanly
    border_alpha = np.concatenate([orig_alpha[0, :], orig_alpha[-1, :], orig_alpha[:, 0], orig_alpha[:, -1]])
    if float(np.median(border_alpha)) < 0.25:
        return rgba

    # 2. Calibrate actual painted key color on canvas border (supports #00FF00 or #FF00FF)
    key = (0, 255, 0)
    painted, share = _detect_painted_key(arr[..., :3], key)
    if painted is None:
        m_painted, m_share = _detect_painted_key(arr[..., :3], (255, 0, 255))
        if m_painted is not None and m_share > share:
            key, painted, share = (255, 0, 255), m_painted, m_share
    k_ref = painted or key
    is_green = key == (0, 255, 0)

    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    d_key = np.maximum(np.maximum(np.abs(r - key[0]), np.abs(g - key[1])), np.abs(b - key[2]))
    d_paint = np.maximum(np.maximum(np.abs(r - k_ref[0]), np.abs(g - k_ref[1])), np.abs(b - k_ref[2]))

    if is_green:
        max_rb = np.maximum(r, b)
        spill = g - max_rb
        ratio = g / np.maximum(max_rb, 1.0)
        bg_cand = (d_key <= 36.0) | (d_paint <= 36.0) | ((g >= 150.0) & (spill >= 95.0))
    else:
        min_rb = np.minimum(r, b)
        spill = min_rb - g
        ratio = min_rb / np.maximum(g, 1.0)
        bg_cand = (d_key <= 36.0) | (d_paint <= 36.0) | ((min_rb >= 150.0) & (spill >= 95.0))

    # 3. Border-connected flood fill
    border = np.zeros((h, w), dtype=bool)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    labels, _ = ndimage.label(bg_cand)
    border_labels = np.unique(labels[border & bg_cand])
    bg = np.isin(labels, border_labels) & (labels > 0)

    # 4. Enclosed vivid chroma-key pockets (only for hair/non-green subjects where allow_pockets=True)
    if allow_pockets and is_green:
        pocket_seed = (g >= 110.0) & (spill >= 42.0) & (ratio >= 1.55)
        if np.any(pocket_seed):
            pocket_fringe = (g >= 85.0) & (spill >= 28.0) & (ratio >= 1.35)
            p_labels, _ = ndimage.label(pocket_fringe)
            pocket_ids = np.unique(p_labels[pocket_seed])
            pocket_ids = pocket_ids[pocket_ids > 0]
            if len(pocket_ids):
                bg |= np.isin(p_labels, pocket_ids)
    elif allow_pockets and not is_green:
        pocket_seed = (min_rb >= 140.0) & (spill >= 80.0) & (ratio >= 1.75)
        if np.any(pocket_seed):
            p_labels, _ = ndimage.label((min_rb >= 110.0) & (spill >= 50.0))
            pocket_ids = np.unique(p_labels[pocket_seed])
            pocket_ids = pocket_ids[pocket_ids > 0]
            if len(pocket_ids):
                bg |= np.isin(p_labels, pocket_ids)

    matte_arr = arr.copy()
    matte_arr[bg, 3] = 0.0
    matte = Image.fromarray(np.clip(matte_arr, 0, 255).astype(np.uint8), "RGBA")

    # 5. Local Chroma Unmixing (games local-chroma-unmix-v1, continuous alpha refit)
    old_band, old_err = chroma_edges.BAND, chroma_edges.FIT_ERROR
    try:
        chroma_edges.BAND = 3
        chroma_edges.FIT_ERROR = 16.0
        recovered, _ = chroma_edges.recover_edges(rgba, matte, k_ref, continuous_alpha=True)
    finally:
        chroma_edges.BAND, chroma_edges.FIT_ERROR = old_band, old_err

    # 6. Conservative unmix cleanup on residual unexplained 2-3px thin outer hair tips
    rec_arr = np.asarray(recovered).astype(np.float32)
    near_bg = ndimage.binary_dilation(bg, iterations=3) & (~bg)
    rr, gg, bb, aa = rec_arr[..., 0], rec_arr[..., 1], rec_arr[..., 2], rec_arr[..., 3]
    if is_green:
        rmax = np.maximum(rr, bb)
        rspill = gg - rmax
        rratio = gg / np.maximum(rmax, 1.0)
        # Stricter protection when allow_pockets=False (green outfits), cleaner olive despill on hair
        spill_th = 10.0 if allow_pockets else 26.0
        ratio_th = 1.12 if allow_pockets else 1.32
        stray_green = near_bg & (rspill > spill_th) & (rratio > ratio_th)
        k_g = max(1.0, float(k_ref[1]))
        est_bg_frac = np.clip(rspill / np.maximum(k_g - rmax, 12.0), 0.0, 1.0)
        est_fg_a = np.clip(1.0 - est_bg_frac, 0.0, 1.0)
        rec_arr[..., 1] = np.where(stray_green, rmax, gg)
        att_th = 18.0 if allow_pockets else 36.0
        rec_arr[..., 3] = np.where(stray_green & (rspill > att_th), np.minimum(aa, aa * est_fg_a), aa)
    else:
        rmin_rb = np.minimum(rr, bb)
        rspill = rmin_rb - gg
        stray_mag = near_bg & (rspill > 32.0) & (rmin_rb / np.maximum(gg, 1.0) > 1.35)
        rec_arr[..., 0] = np.where(stray_mag, np.minimum(rr, gg + 20.0), rr)
        rec_arr[..., 2] = np.where(stray_mag, np.minimum(bb, gg + 20.0), bb)

    return Image.fromarray(np.clip(rec_arr, 0, 255).astype(np.uint8), "RGBA")


def to_sprite_space(im: Image.Image) -> Image.Image:
    """Convert 1024x1536 (240x360 canvas) RGBA image to @2x 480x624 (240x312 sprite space)."""
    resized = im.resize((SPRITE_W * SCALE, 360 * SCALE), Image.LANCZOS)
    return resized.crop((0, 0, OUT_W, OUT_H))


# ---------------------------------------------------------------------------
# Alignment measurement & sub-pixel correction
# ---------------------------------------------------------------------------

def detect_eye_centers(im: Image.Image, scale: int = SCALE) -> tuple[tuple[float, float], tuple[float, float]] | None:
    """
    Detect left & right eye centers in 1x sprite coordinates.
    Works for BOTH dark brown/black eyes AND light-colored (blue/green/pink/amber) anime eyes
    by detecting non-skin eye blobs relative to the character's sampled nose-bridge skin color.
    """
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]

    # Sample reference skin RGB from central bridge between eyes (x in [112..127], y in [104..118])
    bridge = a[104 * scale : 118 * scale, 112 * scale : 127 * scale]
    bridge_op = bridge[bridge[..., 3] > 200]
    if len(bridge_op) >= 16:
        b_lum = 0.299 * bridge_op[:, 0] + 0.587 * bridge_op[:, 1] + 0.114 * bridge_op[:, 2]
        skin_rgb = np.median(bridge_op[b_lum >= np.percentile(b_lum, 45)][:, :3], axis=0)
    else:
        skin_rgb = np.array([253.0, 224.0, 203.0], dtype=np.float32)

    y0, y1, x0, x1 = 100 * scale, 128 * scale, 78 * scale, 162 * scale
    sub_rgb = a[y0:y1, x0:x1, :3]
    sub_lum = lum[y0:y1, x0:x1]
    al = a[y0:y1, x0:x1, 3]
    color_dist = np.linalg.norm(sub_rgb - skin_rgb[None, None, :], axis=-1)

    # Eye pixels = dark pupils/lashes OR chromatic irises distinct from skin (e.g. blue/green/violet)
    # Exclude warm reddish cheek blush at bottom (r > b + 40 & g < r - 30 & sub_lum > 150)
    is_blush = (sub_rgb[..., 0] > sub_rgb[..., 2] + 35.0) & (sub_lum > 155.0)
    mask = ((sub_lum < 105.0) | ((color_dist > 52.0) & (~is_blush))) & (al > 200.0)
    if mask.sum() < 20:
        return None

    mid = 119.5 * scale
    res = []
    for side in (0, 1):
        side_mask = mask.copy()
        split_col = int(round(mid - x0))
        if side == 0:
            side_mask[:, split_col:] = False
        else:
            side_mask[:, :split_col] = False
        # Keep largest connected eye blob on this side (ignores stray lashes/bang tips)
        lbls, n = ndimage.label(side_mask)
        if n == 0:
            return None
        counts = np.bincount(lbls.ravel())
        counts[0] = 0
        best = int(np.argmax(counts))
        if counts[best] < 8:
            return None
        ys, xs = np.nonzero(lbls == best)
        res.append((float((xs + x0).mean() / scale), float((ys + y0).mean() / scale)))
    return res[0], res[1]


def align_to_reference(
    im: Image.Image,
    ref_eyes: tuple[tuple[float, float], tuple[float, float]],
) -> tuple[Image.Image, dict[str, Any]]:
    """Measure eye drift vs reference and apply sub-pixel affine shift + scale correction if needed."""
    eyes = detect_eye_centers(im, SCALE)
    if not eyes:
        return im, {"aligned": False, "reason": "eyes_not_detected"}

    rcx = (ref_eyes[0][0] + ref_eyes[1][0]) * 0.5
    rcy = (ref_eyes[0][1] + ref_eyes[1][1]) * 0.5
    rspan = ref_eyes[1][0] - ref_eyes[0][0]

    cx = (eyes[0][0] + eyes[1][0]) * 0.5
    cy = (eyes[0][1] + eyes[1][1]) * 0.5
    span = eyes[1][0] - eyes[0][0]

    dx = cx - rcx
    dy = cy - rcy
    sc = span / rspan if rspan > 1e-3 else 1.0

    info: dict[str, Any] = {
        "raw_dx": round(dx, 2),
        "raw_dy": round(dy, 2),
        "raw_scale": round(sc, 4),
    }

    # Apply sub-pixel shift (and tiny scale fix if > 0.6%) around eye midpoint
    if abs(dx) > 0.15 or abs(dy) > 0.15 or abs(sc - 1.0) > 0.006:
        inv_s = sc  # PIL AFFINE maps output (x,y) -> input (a*x + b*y + c, d*x + e*y + f)
        # Keep scale clamping conservative so nothing distorts
        inv_s = max(0.96, min(1.04, inv_s))
        rcx2, rcy2 = rcx * SCALE, rcy * SCALE
        cx2, cy2 = cx * SCALE, cy * SCALE
        c_tx = cx2 - inv_s * rcx2
        f_ty = cy2 - inv_s * rcy2
        aligned = im.transform(
            im.size,
            Image.AFFINE,
            (inv_s, 0.0, c_tx, 0.0, inv_s, f_ty),
            resample=Image.BICUBIC,
        )
        post_eyes = detect_eye_centers(aligned, SCALE)
        if post_eyes:
            pcx = (post_eyes[0][0] + post_eyes[1][0]) * 0.5
            pcy = (post_eyes[0][1] + post_eyes[1][1]) * 0.5
            info["post_dx"] = round(pcx - rcx, 2)
            info["post_dy"] = round(pcy - rcy, 2)
        info["corrected"] = True
        return aligned, info

    info["corrected"] = False
    info["post_dx"] = info["raw_dx"]
    info["post_dy"] = info["raw_dy"]
    return im, info


# ---------------------------------------------------------------------------
# Chin contour & Head / Outfit splitting
# ---------------------------------------------------------------------------

def compute_head_mask(base_bald: Image.Image) -> tuple[np.ndarray, np.ndarray]:
    """
    Compute exact boolean mask of the bald head (including ears and bottom chin outline)
    from aligned base_bald@2x.png.

    Returns:
      - head_mask (H, W) float32 in [0, 1]: exact head + ears + chin outline (excludes neck & shoulders)
      - chin_y_curve (W,) float32: bottom y (in @2x pixels) of the head/chin for each x
    """
    a = np.asarray(base_bald.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    opaque = a[..., 3] > 60.0

    # In 1x coords:
    # - Head + ears sit entirely in y <= 155.5, x in [56, 184].
    # - Shoulder ruffles start around y = 151 at x < 92 and x > 148, while the chin/jaw at y=150..155
    #   narrows cleanly to x in [94, 146] and reaches bottom y=155.2 at x=119.5.
    # Let's define an exact head-enclosing mask using a smooth jaw/chin curve calibrated to base_bald@2x:
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / SCALE  # 1x sprite space

    # Trace actual outer chin curve from the head silhouette in y <= 155.5
    # Inside x in [55..185]: ears end by y=139, cheeks curve smoothly down to chin y=155.4 at x=119.5.
    # For x outside [96..143], y must stay above the shoulder ruffles (y < 149).
    dx = (xs - 119.5) / 48.0
    # Superellipse bottom boundary matching FeiFei's exact round chin:
    # at x=119.5 -> y=155.6; at x=96/143 (|dx|=0.49) -> y=150.2; at x=78/161 (|dx|=0.86) -> y=140.0
    chin_curve_1x = 114.0 + 41.6 * np.sqrt(np.clip(1.0 - (dx * 0.96) ** 2, 0.0, 1.0))
    # Ears extend slightly outside dx ellipse at y in [105..138], x in [55..185]
    in_ear_band = (ys >= 102.0) & (ys <= 140.5) & (xs >= 54.0) & (xs <= 185.0)
    in_upper_head = (ys <= 142.0) & (xs >= 54.0) & (xs <= 185.0)
    in_lower_chin = (ys <= chin_curve_1x) & (xs >= 72.0) & (xs <= 167.0)

    geo_head = (in_upper_head | in_ear_band | in_lower_chin) & opaque
    # Keep largest connected component (the head!) so zero stray ruffle pixels can ever enter
    labels, _ = ndimage.label(geo_head)
    center_label = labels[int(110 * SCALE), int(120 * SCALE)]
    head_bool = labels == center_label
    # Fill tiny internal holes
    head_bool = ndimage.binary_fill_holes(head_bool)

    # Compute smooth per-column bottom y of head_bool
    chin_y = np.zeros(w, dtype=np.float32)
    for x in range(w):
        col = np.nonzero(head_bool[:, x])[0]
        if len(col):
            chin_y[x] = float(col[-1])

    # Soft 1px feather right at the chin-to-neck junction (only where neck touches below chin)
    neck_x = (xs >= 100.0) & (xs <= 139.0)
    head_f = head_bool.astype(np.float32)
    # Feather bottom 2px of chin mask smoothly along neck seam
    dist_below = ys - chin_curve_1x
    seam_fade = np.clip(1.0 - (dist_below + 0.4) / 1.2, 0.0, 1.0)
    head_f = np.where(neck_x & (ys > 148.0), np.minimum(head_f, seam_fade), head_f)
    return head_f, chin_y


def extract_base_head(base_bald: Image.Image, head_mask: np.ndarray) -> Image.Image:
    a = np.asarray(base_bald.convert("RGBA")).astype(np.float32)
    out = a.copy()
    out[..., 3] = a[..., 3] * head_mask
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def extract_outfit_layer(
    aligned_outfit_full: Image.Image,
    head_mask: np.ndarray,
    chin_y: np.ndarray,
) -> Image.Image:
    """
    Remove bald head above chin interior while keeping neck (y >= 153), collar, shoulders, torso & skirt.
    Because base_head draws ON TOP of outfit, leaving 2px of neck overlap tucked behind the chin outline
    guarantees a zero-gap seamless join for every collar style.
    """
    a = np.asarray(aligned_outfit_full.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)

    # Erode head mask upward slightly at the chin-neck seam so neck stays 2px behind chin outline
    head_erase = ndimage.binary_erosion(head_mask > 0.5, iterations=1)
    # Erase everything above y=148 (pure head & ears zone), plus side arcs outside neck above y=151
    ys_1x = ys / SCALE
    xs_1x = xs / SCALE
    head_erase |= ys_1x < 148.0
    head_erase |= (ys_1x < 151.0) & ((xs_1x < 96.0) | (xs_1x > 144.0))
    # Inside chin-neck band, keep neck starting 2px above chin bottom so base_head overlaps seamlessly
    for x in range(w):
        if chin_y[x] > 0:
            x1 = x / SCALE
            overlap = 3 if 98.0 <= x1 <= 142.0 else 0
            cut = max(0, int(chin_y[x] - overlap))
            head_erase[:cut, x] = True
            if 98.0 <= x1 <= 142.0:
                head_erase[cut:, x] = False

    # Soft 1.2px transition along the hidden seam behind the chin
    erase_soft = ndimage.gaussian_filter(head_erase.astype(np.float32), sigma=0.7)
    keep = np.clip(1.0 - erase_soft, 0.0, 1.0)

    out = a.copy()
    out[..., 3] = a[..., 3] * keep
    return prune_small_components(
        Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA"),
        min_area=600,
        keep_ratio=0.05,
    )


def sample_outfit_style_suggestion(outfit_im: Image.Image) -> dict[str, Any]:
    """
    Sample bodice/upper-torso colors from extracted outfit to suggest a matching FeiFeiOutfitStyle
    for dynamically rigged arms & sleeves.
    """
    a = np.asarray(outfit_im.convert("RGBA")).astype(np.float32)
    # Upper bodice zone in 1x: x in [88..152], y in [170..215]
    sub = a[170 * SCALE : 215 * SCALE, 88 * SCALE : 152 * SCALE]
    opaque = sub[sub[..., 3] > 210]
    if len(opaque) < 30:
        return {}

    rgb = opaque[:, :3]
    lum = 0.299 * rgb[:, 0] + 0.587 * rgb[:, 1] + 0.114 * rgb[:, 2]

    # Separate dark ink outline (< 30th percentile dark pixels) from fabric pixels
    ink_px = rgb[lum < 115]
    fabric_px = rgb[(lum >= 125) & (lum <= 248)]
    if len(fabric_px) < 20:
        fabric_px = rgb[lum >= 100]

    def to_hex(c: np.ndarray) -> str:
        return "#{:02x}{:02x}{:02x}".format(
            int(np.clip(round(float(c[0])), 0, 255)),
            int(np.clip(round(float(c[1])), 0, 255)),
            int(np.clip(round(float(c[2])), 0, 255)),
        )

    f_lum = 0.299 * fabric_px[:, 0] + 0.587 * fabric_px[:, 1] + 0.114 * fabric_px[:, 2]

    def band_median(lo_p: float, hi_p: float) -> np.ndarray:
        lo_v, hi_v = np.percentile(f_lum, [lo_p, hi_p])
        sel = fabric_px[(f_lum >= lo_v) & (f_lum <= hi_v)]
        if len(sel) < 5:
            return fabric_px[np.argmin(np.abs(f_lum - (lo_v + hi_v) * 0.5))]
        return np.median(sel, axis=0)

    dark_f = band_median(20, 34)
    mid_f = band_median(48, 62)
    light_f = band_median(74, 88)

    outline = np.median(ink_px, axis=0) if len(ink_px) >= 10 else np.array([109, 71, 61])

    # Sample skirt/lower accent (y in [235..285]) using band median for cuff accent color
    skirt_sub = a[235 * SCALE : 285 * SCALE, 70 * SCALE : 170 * SCALE]
    skirt_op = skirt_sub[skirt_sub[..., 3] > 210][:, :3]
    cuff = dark_f
    if len(skirt_op) >= 30:
        slum = 0.299 * skirt_op[:, 0] + 0.587 * skirt_op[:, 1] + 0.114 * skirt_op[:, 2]
        s_lo, s_hi = np.percentile(slum, [38, 56])
        s_sel = skirt_op[(slum >= s_lo) & (slum <= s_hi)]
        cuff = np.median(s_sel, axis=0) if len(s_sel) >= 5 else dark_f

    return {
        "sleeveStyle": "puff",
        "cuffStyle": "band",
        "sleeveColors": [to_hex(dark_f), to_hex(light_f), to_hex(mid_f)],
        "cuffColor": to_hex(cuff),
        "trimColor": "rgba(255, 250, 246, 0.88)",
        "outlineColor": to_hex(outline),
        "handColor": "#fee2d0",
        "handBlushColor": "rgba(244, 139, 130, 0.22)",
        "shoulderRuffle": {"enabled": False},
    }


# ---------------------------------------------------------------------------
# Expression face patches (blink / shy / happy from original 240x312 sprites)
# ---------------------------------------------------------------------------

def extract_expression_patches(feifei_assets: Path, out_dir: Path) -> None:
    """
    Extract feathered @2x face-expression patches (eyes + brows + mouth) from
    feifei_blink.png, feifei_shy.png, feifei_happy.png so original FeiFei expressions
    work seamlessly on top of base_head regardless of hairstyle or outfit!
    """
    idle = Image.open(feifei_assets / "feifei_idle.png").convert("RGBA").resize((OUT_W, OUT_H), Image.LANCZOS)
    idle_a = np.asarray(idle).astype(np.float32)

    ys, xs = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32) / SCALE  # 1x coords
    # Face interior oval covering brows (y~90), eyes (y~113), mouth (y~136), safely inside face outline
    # and safely below bangs (y >= 88) & above chin (y <= 148)
    dx = (xs - 119.5) / 44.0
    dy = (ys - 118.0) / 30.0
    d = np.hypot(dx, dy)
    oval_mask = np.clip((1.0 - d) / 0.18, 0.0, 1.0)

    for expr in ("blink", "shy", "happy"):
        im = Image.open(feifei_assets / f"feifei_{expr}.png").convert("RGBA").resize((OUT_W, OUT_H), Image.LANCZOS)
        a = np.asarray(im).astype(np.float32)
        # Keep only the feathered oval interior (skin + blush + new eyes/mouth)
        # Even cleaner: keep pixels where either diff > 10 OR inside eye/mouth ellipses
        diff = np.abs(a[..., :3] - idle_a[..., :3]).max(axis=-1)
        changed = ndimage.gaussian_filter((diff > 10.0).astype(np.float32), sigma=3.5)
        changed = np.clip(changed * 2.2, 0.0, 1.0)
        # Include fixed eye + mouth ellipses to guarantee clean overwrite of idle eyes/mouth
        l_eye = np.clip(1.0 - np.hypot((xs - 95.0) / 16.0, (ys - 113.5) / 13.0), 0.0, 1.0) / 0.25
        r_eye = np.clip(1.0 - np.hypot((xs - 144.0) / 16.0, (ys - 113.5) / 13.0), 0.0, 1.0) / 0.25
        mouth = np.clip(1.0 - np.hypot((xs - 119.5) / 16.0, (ys - 135.5) / 11.0), 0.0, 1.0) / 0.25
        mask = np.clip(np.maximum.reduce([changed, l_eye, r_eye, mouth]), 0.0, 1.0) * oval_mask

        out = a.copy()
        out[..., 3] = a[..., 3] * mask
        save_clean_png(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA"), out_dir / f"face_{expr}@2x.png")


# ---------------------------------------------------------------------------
# Hair extraction (diff vs base_bald, skin cleanup, front/back split, inward fill)
# ---------------------------------------------------------------------------

def clean_skin_from_hair(im: Image.Image) -> Image.Image:
    """Remove stray warm skin pixels leaked into hair bangs/temples during diff extraction."""
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    v = mx / 255.0
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1.0), 0.0)
    warm = (r >= g) & (g >= b)

    def ramp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
        return np.clip((x - lo) / (hi - lo), 0.0, 1.0)

    skin = warm * ramp(v, 0.80, 0.88) * (1.0 - ramp(s, 0.30, 0.42)) * ramp(s, 0.06, 0.12)
    h, w = al.shape
    ys, xs = np.mgrid[0:h, 0:w] / SCALE
    region = (xs > 62) & (xs < 178) & (ys > 68) & (ys < 162)
    a[..., 3] = al * (1.0 - skin * region)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def clean_green_fringe(im: Image.Image) -> Image.Image:
    """Remove residual subtle green fringe pixels on pre-existing hair layers (e.g., twintails)."""
    a = np.asarray(im.convert("RGBA")).astype(np.float32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    max_rb = np.maximum(r, b)
    spill = g - max_rb
    # Despill any pixel with noticeable green excess
    has_spill = (al > 0) & (spill > 8.0)
    g2 = np.where(has_spill, max_rb, g)
    # Trim semi-transparent neon-green edge pixels
    bad_edge = (al < 220) & (spill > 24.0)
    al2 = np.where(bad_edge, al * np.clip(1.0 - (spill - 24.0) / 40.0, 0.0, 1.0), al)
    out = np.stack([r, g2, b, al2], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def fill_behind_shoulders(
    back_im: Image.Image,
    base_dress_mask: np.ndarray,
    margin_px: int = 24,
    min_lum: float = 115.0,
    y_max_1x: float = 216.0,
) -> Image.Image:
    """
    Fill ONLY horizontally inward behind the pink shoulder ruffles (y in [148..y_max_1x])
    sampling ONLY eroded interior hair/veil pixels (never dark outlines!) so sleeker outfits
    have zero shoulder-ruffle cutouts and zero stray spikes below the hair/veil.
    """
    a = np.asarray(back_im.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    hair_op = a[..., 3] > 170.0
    if not np.any(hair_op):
        return back_im

    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    interior = ndimage.binary_erosion(hair_op, iterations=4) & (lum >= min_lum)
    if not np.any(interior):
        interior = hair_op & (lum >= min_lum * 0.8)
    if not np.any(interior):
        return back_im

    out = a.copy()
    mid_x = w // 2
    y_start = int(146 * SCALE)
    y_end = min(h, int(y_max_1x * SCALE))
    # Expand base_dress_mask by 3px so even the very top ruffle tip (y=149..151) is covered
    fill_allowed = ndimage.binary_dilation(base_dress_mask, iterations=4)

    # Row-by-row horizontal inward fill behind shoulder ruffles + behind neck collar
    for y in range(y_start, y_end):
        row_op = hair_op[y]
        row_int = interior[y]
        # Left side: extend from innermost opaque left hair pixel rightward into fill_allowed
        left_xs = np.nonzero(row_op[:mid_x])[0]
        if len(left_xs) > 10:
            inner_x = int(left_xs[-1])
            sample_xs = np.nonzero(row_int[: inner_x + 1])[0]
            if len(sample_xs):
                sx = int(sample_xs[-1])
                color = a[y, sx, :3] * 0.94
                for dx in range(1, margin_px + 1):
                    tx = inner_x + dx
                    if tx >= mid_x:
                        continue
                    if not (fill_allowed[y, tx] or (y < int(162 * SCALE) and tx >= int(72 * SCALE))):
                        continue
                    if out[y, tx, 3] > 210:
                        continue
                    fade = min(1.0, (margin_px + 1 - dx) / 6.0)
                    out[y, tx, :3] = color
                    out[y, tx, 3] = max(out[y, tx, 3], fade * 255.0)
        # Right side: extend from innermost opaque right hair pixel leftward into fill_allowed
        right_xs = np.nonzero(row_op[mid_x:])[0] + mid_x
        if len(right_xs) > 10:
            inner_x = int(right_xs[0])
            sample_xs = np.nonzero(row_int[inner_x:])[0] + inner_x
            if len(sample_xs):
                sx = int(sample_xs[0])
                color = a[y, sx, :3] * 0.94
                for dx in range(1, margin_px + 1):
                    tx = inner_x - dx
                    if tx < mid_x:
                        continue
                    if not (fill_allowed[y, tx] or (y < int(162 * SCALE) and tx <= int(168 * SCALE))):
                        continue
                    if out[y, tx, 3] > 210:
                        continue
                    fade = min(1.0, (margin_px + 1 - dx) / 6.0)
                    out[y, tx, :3] = color
                    out[y, tx, 3] = max(out[y, tx, 3], fade * 255.0)

    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def clean_hair_face_artifacts(
    hair_im: Image.Image,
    head_mask: np.ndarray,
    eye_y_1x: float = 113.0,
    chin_y_1x: float = 155.4,
    cx_1x: float = 119.5,
) -> Image.Image:
    """
    Universal post-diff hair cleaner that removes common AI-diff face ghost artifacts
    while keeping 100% of real bangs, thick bob ends, and vertical cheek-framing wisps:
      1. Disconnected facial-interior ghosts (eyebrow / eye / nose / mouth diff strokes
         that sit inside the face oval without connecting upward to the crown/bangs).
      2. Thin jawline / chin / earlobe outline rings & tiny dangling earring-hook stubs
         tracing the lower head contour (`y >= chin_y - 25`, local half-thickness < 4px @1x).
    """
    arr = np.asarray(hair_im.convert("RGBA")).copy()
    h, w = arr.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / SCALE
    alpha = arr[..., 3]
    op = alpha > 16
    if not np.any(op):
        return hair_im

    head_b = head_mask > 0.35
    head_d = ndimage.binary_dilation(head_b, iterations=6)
    erase = np.zeros((h, w), dtype=bool)

    # 1. Remove disconnected ghosts inside the face interior (floating eyebrows, eyes, nose, mouth).
    # Use a 1px erosion before labeling so thin 1px hair-tip bridges cannot anchor floating eyebrows
    # to the crown, then map back to the eroded component's dilated footprint strictly inside face_interior.
    face_interior = (
        (ys >= eye_y_1x - 25.0)
        & (ys <= chin_y_1x + 5.0)
        & (np.abs(xs - cx_1x) <= 46.0)
        & head_d
    )
    brow_zone = (
        (ys >= eye_y_1x - 24.0)
        & (ys <= eye_y_1x - 9.0)
        & (np.abs(xs - cx_1x) >= 9.0)
        & (np.abs(xs - cx_1x) <= 36.0)
    )
    # 1a. Standard connected-component pass on un-eroded alpha
    lbl, n = ndimage.label(op, structure=np.ones((3, 3), dtype=np.int32))
    if n > 0:
        for cid in range(1, n + 1):
            comp = lbl == cid
            total = int(comp.sum())
            if total == 0:
                continue
            in_face = int((comp & face_interior).sum())
            min_y = float(ys[comp].min())
            if in_face / total >= 0.60 and min_y >= eye_y_1x - 26.0:
                erase |= comp

    # 1b. Thin horizontal eyebrow ghost strokes inside brow_zone:
    # Real bangs are tall opaque vertical strands, whereas diff-shifted eyebrows are thin horizontal
    # arcs (height <= 6px @1x) with empty forehead directly above/below.
    brow_zone_wide = (
        (ys >= eye_y_1x - 27.5)
        & (ys <= eye_y_1x - 10.0)
        & (np.abs(xs - cx_1x) >= 12.0)
        & (np.abs(xs - cx_1x) <= 36.0)
    )
    tall_bangs = ndimage.binary_opening((alpha > 80) & (~erase), structure=np.ones((15, 1), dtype=bool))
    thin_horiz_brow = (op & (~erase)) & brow_zone_wide & (~ndimage.binary_dilation(tall_bangs, iterations=2))
    if np.any(thin_horiz_brow):
        erase |= ndimage.binary_dilation(thin_horiz_brow, iterations=2) & brow_zone_wide & op

    # 2. Remove thin jawline / chin / lower-ear contour rings & earring-hook stubs.
    # Real bob hair ends are thick (EDT >= 8..16px @2x) and cheek wisps hang outside |dx| > 46,
    # while 1-3px diff-shifted jaw outlines have thin EDT along the lower head boundary.
    op_after_1 = op & (~erase)
    edt = ndimage.distance_transform_edt(op_after_1)
    jaw_rim = ndimage.binary_dilation(head_b, iterations=8) & (~ndimage.binary_erosion(head_b, iterations=8))
    # Lower chin arc (strictly inside cheeks, below lower cheek curve)
    in_lower_chin = (
        (ys >= chin_y_1x - 23.0)
        & (ys <= chin_y_1x + 6.0)
        & (np.abs(xs - cx_1x) <= 44.0)
        & head_d
        & (edt < 8.0)
    )
    # Thin ear-bottom & jaw-rim outline (strictly inside |dx| <= 46 so outer cheek wisps stay full-length)
    in_ear_jaw_rim = (
        jaw_rim
        & (ys >= eye_y_1x + 16.0)
        & (ys <= chin_y_1x + 6.0)
        & (np.abs(xs - cx_1x) <= 46.0)
        & (edt < 5.5)
    )
    # Tiny earring-hook nub hanging right below the earlobes
    in_earlobe_stub = (
        (ys >= chin_y_1x - 21.0)
        & (ys <= chin_y_1x - 6.0)
        & (np.abs(xs - cx_1x) >= 38.0)
        & (np.abs(xs - cx_1x) <= 45.5)
        & ndimage.binary_dilation(head_b, iterations=10)
        & (edt < 4.5)
    )
    thin_jaw_seed = (in_lower_chin | in_ear_jaw_rim | in_earlobe_stub) & op_after_1
    # Expand 2px into anti-aliased fringe of the erased thin stroke (staying strictly inside thin zone)
    if np.any(thin_jaw_seed):
        thin_band = ndimage.binary_dilation(thin_jaw_seed, iterations=3) & (edt < 8.5) & (ys >= eye_y_1x + 12.0) & (np.abs(xs - cx_1x) <= 46.0)
        erase |= thin_band

    # 3. Clean up any newly severed tiny specks left behind in the lower face/ear zone
    if np.any(erase):
        rem = op & (~erase)
        lbl2, n2 = ndimage.label(rem, structure=np.ones((3, 3), dtype=np.int32))
        for cid in range(1, n2 + 1):
            comp = lbl2 == cid
            if int(comp.sum()) < 220 and float(ys[comp].min()) >= eye_y_1x + 10.0 and float(np.abs(xs[comp] - cx_1x).mean()) <= 47.0:
                erase |= comp

    if np.any(erase):
        # Smooth 1px edge so hair meeting the erased jaw line has zero jagged cut
        keep_f = 1.0 - ndimage.gaussian_filter(erase.astype(np.float32), sigma=0.7)
        keep_f = np.where(erase, 0.0, keep_f)
        arr[..., 3] = np.clip(arr[..., 3].astype(np.float32) * keep_f, 0, 255).astype(np.uint8)
        arr[arr[..., 3] == 0, :3] = 0

    return Image.fromarray(arr, "RGBA")


def fill_hair_back_holes(
    back_im: Image.Image,
    max_hole_area: int = 2400,
    cx_1x: float = 119.5,
) -> Image.Image:
    """
    Universally closes and inpaints small transparent holes/earring-cutout notches inside `hair_back`
    (e.g. pearl earrings present on both the bald and full-hair images that punch round transparent
    holes in back hair and show up as dark dots on dark canvases).
    """
    arr = np.asarray(back_im.convert("RGBA")).astype(np.float32)
    h, w = arr.shape[:2]
    op = arr[..., 3] > 90
    if not np.any(op):
        return back_im

    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / SCALE

    # 1. Fully enclosed interior holes (small enough to be earring/accessory cutouts)
    filled = ndimage.binary_fill_holes(op)
    enclosed = filled & (~op)

    # 2. Small U-shaped notches along the upper earlobe edge of back hair (e.g. upper earring bead)
    ear_zone = (ys >= 128.0) & (ys <= 172.0) & (np.abs(xs - cx_1x) >= 34.0) & (np.abs(xs - cx_1x) <= 72.0)
    closed_ear = ndimage.binary_closing(op, structure=np.ones((15, 15), dtype=bool))
    ear_notch = closed_ear & (~op) & ear_zone

    cand = enclosed | ear_notch
    if not np.any(cand):
        return back_im

    lbl, n = ndimage.label(cand, structure=np.ones((3, 3), dtype=np.int32))
    holes = np.zeros((h, w), dtype=bool)
    for cid in range(1, n + 1):
        comp = lbl == cid
        if int(comp.sum()) <= max_hole_area:
            holes |= comp

    if not np.any(holes):
        return back_im

    # Also include 5px anti-aliased fringe around each hole so dark earring rims are cleanly replaced
    holes_d = ndimage.binary_dilation(holes, iterations=5)
    src_mask = (arr[..., 3] > 140) & (~holes_d)
    if not np.any(src_mask):
        return back_im

    # Inpaint RGB from nearest clean surrounding hair pixels + subtle Gaussian blend
    _, idx = ndimage.distance_transform_edt(~src_mask, return_indices=True)
    nearest_rgb = arr[idx[0], idx[1], :3]
    smooth_rgb = np.stack([ndimage.gaussian_filter(nearest_rgb[..., c], sigma=1.6) for c in range(3)], axis=-1)

    out = arr.copy()
    out[holes_d, :3] = smooth_rgb[holes_d]
    out[holes_d, 3] = 255.0
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def extract_hair_layers(
    aligned_hair_full: Image.Image,
    base_bald: Image.Image,
    head_mask: np.ndarray,
    split_back: bool = False,
    fill_shoulders: bool = True,
) -> tuple[Image.Image, Image.Image | None]:
    """
    Extract hair layer via pixel diff vs base_bald.
    If split_back=True, separates long hair behind the shoulders into a back layer
    (drawn behind the outfit) with optional clean behind-shoulder horizontal fill!
    """
    f = np.asarray(aligned_hair_full.convert("RGBA")).astype(np.float32)
    b = np.asarray(base_bald.convert("RGBA")).astype(np.float32)

    fa = f[..., 3:4] / 255.0
    ba = b[..., 3:4] / 255.0
    diff = np.abs(f[..., :3] * fa - b[..., :3] * ba).max(axis=-1)
    diff = np.maximum(diff, np.abs(f[..., 3] - b[..., 3]))

    ys, xs = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32) / SCALE
    base_dress = (b[..., 3] > 128) & (head_mask < 0.2) & (ys > 146.0)

    lo = np.where(base_dress, 44.0, 26.0)
    m = np.clip((diff - lo) / 38.0, 0.0, 1.0)
    mask_im = Image.fromarray((m * 255).astype(np.uint8), "L")
    mask_im = mask_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
    mk = np.asarray(mask_im).astype(np.float32) / 255.0

    # Zero out any accidental noise in dress interior
    center_dress = (xs > 84.0) & (xs < 156.0) & (ys > 160.0)
    mk = np.where(center_dress, 0.0, mk)

    full_hair = f.copy()
    full_hair[..., 3] = f[..., 3] * mk
    hair_im = clean_green_fringe(clean_skin_from_hair(Image.fromarray(np.clip(full_hair, 0, 255).astype(np.uint8), "RGBA")))
    hair_im = prune_small_components(hair_im, min_area=180, keep_ratio=0.004)
    hair_im = clean_hair_face_artifacts(hair_im, head_mask)

    if not split_back:
        return hair_im, None

    ha = np.asarray(hair_im).astype(np.float32)
    # Front hair: crown + bangs + ear wisps (everything above y=130 OR near cheeks/ears up to y=158)
    in_face_frame = (ys <= 130.0) | ((ys <= 158.0) & (xs >= 62.0) & (xs <= 174.0) & (head_mask > 0.05))
    # Also keep thin ear-front wisps near cheeks in front
    ear_wisp = (ys <= 156.0) & (((xs >= 64.0) & (xs <= 86.0)) | ((xs >= 154.0) & (xs <= 174.0)))
    in_front = in_face_frame | (ear_wisp if not fill_shoulders else False)
    front_weight = ndimage.gaussian_filter(in_front.astype(np.float32), sigma=1.8)
    back_weight = 1.0 - front_weight

    front_a = ha.copy()
    front_a[..., 3] = ha[..., 3] * front_weight

    back_a = ha.copy()
    back_a[..., 3] = ha[..., 3] * back_weight

    back_im = prune_small_components(
        Image.fromarray(np.clip(back_a, 0, 255).astype(np.uint8), "RGBA"),
        min_area=220,
        keep_ratio=0.008,
    )
    back_im = fill_hair_back_holes(back_im)
    if fill_shoulders:
        back_im = fill_behind_shoulders(back_im, base_dress, margin_px=26, min_lum=110.0, y_max_1x=218.0)

    front_im = prune_small_components(
        Image.fromarray(np.clip(front_a, 0, 255).astype(np.uint8), "RGBA"),
        min_area=180,
        keep_ratio=0.004,
    )
    front_im = clean_hair_face_artifacts(front_im, head_mask)
    return front_im, back_im


# ---------------------------------------------------------------------------
# Classic FeiFei Veil + Bow extraction (from original feifei_idle.png vs clean hair)
# ---------------------------------------------------------------------------

def extract_classic_veil_bow(
    feifei_idle_path: Path,
    clean_hair_full: Image.Image,
    base_bald: Image.Image,
    head_mask: np.ndarray,
) -> tuple[Image.Image, Image.Image]:
    """
    Extract FeiFei's iconic cream ribbon bow (front/top) + cream lace veil (back, behind clothes)
    directly from original feifei_idle.png so classic FeiFei is 100% faithfully preserved while
    letting users swap outfits or put the veil on any hairstyle!
    """
    idle = Image.open(feifei_idle_path).convert("RGBA").resize((OUT_W, OUT_H), Image.LANCZOS)
    ia = np.asarray(idle).astype(np.float32)
    ca = np.asarray(clean_hair_full.convert("RGBA")).astype(np.float32)
    ba = np.asarray(base_bald.convert("RGBA")).astype(np.float32)

    ia_a = ia[..., 3:4] / 255.0
    ca_a = ca[..., 3:4] / 255.0
    diff = np.abs(ia[..., :3] * ia_a - ca[..., :3] * ca_a).max(axis=-1)
    diff = np.maximum(diff, np.abs(ia[..., 3] - ca[..., 3]))

    ys, xs = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32) / SCALE
    # Bow sits at top: y <= 62, x in [48..192]
    # Veil hangs behind ears/shoulders: y in [50..226], outside head & outside center dress
    base_dress = (ba[..., 3] > 128) & (head_mask < 0.2) & (ys > 146.0)

    # Cream/light-warm pixels of bow & veil + their cocoa outlines
    m = np.clip((diff - 26.0) / 36.0, 0.0, 1.0)
    # Suppress ONLY inside head_mask (never clip veil behind the jaw curve!) & lower skirt
    m = np.where((head_mask > 0.35) & (ys > 60.0), 0.0, m)
    m = np.where(ys > 228.0, 0.0, m)
    m = np.where(base_dress, 0.0, m)

    mask_im = Image.fromarray((m * 255).astype(np.uint8), "L")
    mask_im = mask_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.6))
    mk = np.asarray(mask_im).astype(np.float32) / 255.0

    # Front bow: y <= 61 (curves slightly down on left/right bow tails to y=66)
    bow_cut = 30.0 + 36.0 * np.clip(np.abs(xs - 119.5) / 56.0, 0.0, 1.0)
    is_bow = (ys <= np.maximum(48.0, bow_cut)) & (ys <= 68.0)
    bow_w = ndimage.gaussian_filter(is_bow.astype(np.float32), sigma=1.2)

    bow_a = ia.copy()
    # Remove any stray chestnut hair crown pixels tucked under the bow arch
    ilum = 0.299 * ia[..., 0] + 0.587 * ia[..., 1] + 0.114 * ia[..., 2]
    in_crown_under_bow = (ys > 28.0) & (xs > 78.0) & (xs < 162.0) & (ilum < 175.0) & ((ia[..., 0] - ia[..., 2]) > 30.0)
    bow_a[..., 3] = ia[..., 3] * mk * bow_w * (~in_crown_under_bow)
    bow_im = prune_small_components(
        Image.fromarray(np.clip(bow_a, 0, 255).astype(np.uint8), "RGBA"),
        min_area=260,
        keep_ratio=0.02,
    )

    # Back veil: everything below bow cut
    veil_a = ia.copy()
    veil_a[..., 3] = ia[..., 3] * mk * (1.0 - bow_w)
    veil_im = prune_small_components(
        Image.fromarray(np.clip(veil_a, 0, 255).astype(np.uint8), "RGBA"),
        min_area=260,
        keep_ratio=0.02,
    )
    # Fill smoothly behind shoulder ruffles using interior cream veil pixels only (lum > 210)
    veil_im = fill_behind_shoulders(veil_im, base_dress, margin_px=26, min_lum=210.0, y_max_1x=218.0)
    return bow_im, veil_im


# ---------------------------------------------------------------------------
# Accessory sheet splitter (transparent PNG grid -> individual @2x crops)
# ---------------------------------------------------------------------------

def split_accessory_sheet(sheet_path: Path, ids: list[str], out_dir: Path, target_width_1x: float = 240.0) -> list[dict[str, Any]]:
    sheet = Image.open(sheet_path).convert("RGBA")
    # Normalize sheet scale so item proportions match sprite space
    scale_k = (target_width_1x * SCALE) / sheet.width
    resized = sheet.resize((round(sheet.width * scale_k), round(sheet.height * scale_k)), Image.LANCZOS)
    a = np.asarray(resized)
    mask = a[..., 3] > 24
    dilated = ndimage.binary_dilation(mask, iterations=6)
    labels, _ = ndimage.label(dilated)
    boxes = ndimage.find_objects(labels)

    items = []
    for sl in boxes:
        if sl is None:
            continue
        h = sl[0].stop - sl[0].start
        w = sl[1].stop - sl[1].start
        if w * h < 400:
            continue
        items.append((sl[0].start, sl[1].start, sl))

    # Row-major sort (group rows within ~100px)
    row_band = max(80, resized.height // 4)
    items.sort(key=lambda t: (round(t[0] / row_band), t[1]))

    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = []
    for idx, (_, _, sl) in enumerate(items[: len(ids)]):
        pad = 2
        x0 = max(0, sl[1].start - pad)
        y0 = max(0, sl[0].start - pad)
        x1 = min(resized.width, sl[1].stop + pad)
        y1 = min(resized.height, sl[0].stop + pad)
        crop = resized.crop((x0, y0, x1, y1))
        aid = ids[idx]
        fname = f"acc_{aid}@2x.png"
        save_clean_png(crop, out_dir / fname)
        manifest.append({
            "id": aid,
            "file": fname,
            "w": round(crop.width / SCALE, 1),
            "h": round(crop.height / SCALE, 1),
        })
    return manifest


# ---------------------------------------------------------------------------
# QC Contact Sheet Composer
# ---------------------------------------------------------------------------

def render_composite(
    base_head: Image.Image,
    outfit: Image.Image,
    hair_front: Image.Image | None = None,
    hair_back: Image.Image | None = None,
    acc_back: Image.Image | None = None,
    acc_front: list[tuple[Image.Image, float, float, float]] | None = None,
    bg_color: tuple[int, int, int, int] = (255, 248, 244, 255),
) -> Image.Image:
    canvas = Image.new("RGBA", (OUT_W, OUT_H), bg_color)
    if acc_back is not None:
        canvas.alpha_composite(acc_back)
    if hair_back is not None:
        canvas.alpha_composite(hair_back)
    canvas.alpha_composite(outfit)
    canvas.alpha_composite(base_head)
    if hair_front is not None:
        canvas.alpha_composite(hair_front)
    if acc_front:
        for im, cx, cy, sc in acc_front:
            w = max(1, round(im.width * sc))
            h = max(1, round(im.height * sc))
            rs = im.resize((w, h), Image.LANCZOS)
            px = round(cx * SCALE - w / 2)
            py = round(cy * SCALE - h / 2)
            canvas.alpha_composite(rs, (px, py))
    return canvas


def build_qc_sheet(out_dir: Path, qc_path: Path) -> None:
    head = Image.open(out_dir / "base_head@2x.png").convert("RGBA")
    combos = [
        ("pink-lace", "feifei", "veil_bow"),
        ("sailor-navy", "long-straight", "beret"),
        ("mint-hoodie", "bob", "cat_ears"),
        ("sunflower-overalls", "ponytail", "plane_clip"),
        ("berry-cardigan", "twintails", "crown"),
        ("sailor-navy", "feifei", "bow"),
        ("mint-hoodie", "long-straight", "headband"),
        ("berry-cardigan", "bob", "strawberry_clip"),
    ]
    acc_pos = {
        "bow": (119.5, 31, 0.92),
        "beret": (114, 34, 0.72),
        "cat_ears": (119.5, 42, 0.70),
        "crown": (119.5, 22, 0.42),
        "plane_clip": (82, 74, 0.36),
        "headband": (119.5, 46, 0.95),
        "strawberry_clip": (86, 80, 0.55),
    }

    tiles = []
    for oid, hid, aid in combos:
        outfit = Image.open(out_dir / f"outfit_{oid}@2x.png").convert("RGBA")
        hf = Image.open(out_dir / f"hair_{hid}@2x.png").convert("RGBA")
        hb_path = out_dir / f"hair_{hid}_back@2x.png"
        hb = Image.open(hb_path).convert("RGBA") if hb_path.exists() else None
        ab = None
        af: list[tuple[Image.Image, float, float, float]] = []
        if aid == "veil_bow":
            ab = Image.open(out_dir / "acc_veil_bow_back@2x.png").convert("RGBA")
            vb = Image.open(out_dir / "acc_veil_bow@2x.png").convert("RGBA")
            af = [(vb, SPRITE_W / 2, SPRITE_H / 2, 1.0)]
        elif aid in acc_pos:
            cx, cy, sc = acc_pos[aid]
            aim = Image.open(out_dir / f"acc_{aid}@2x.png").convert("RGBA")
            af = [(aim, cx, cy, sc)]
        tile = render_composite(head, outfit, hf, hb, ab, af)
        tiles.append(tile.resize((240, 312), Image.LANCZOS))

    cols = 4
    rows = math.ceil(len(tiles) / cols)
    sheet = Image.new("RGBA", (cols * 240, rows * 312), (255, 248, 244, 255))
    for i, t in enumerate(tiles):
        r, c = divmod(i, cols)
        sheet.alpha_composite(t, (c * 240, r * 312))
    sheet.save(qc_path)
    print(f"Saved QC contact sheet: {qc_path}")


# ---------------------------------------------------------------------------
# Subcommands
# ---------------------------------------------------------------------------

def cmd_build_all(args: argparse.Namespace) -> None:
    raw_dir = Path(args.raw_dir)
    out_dir = Path(args.out_dir)
    pilot_dir = Path(args.pilot_dir)
    feifei_assets = Path(args.feifei_assets)
    out_dir.mkdir(parents=True, exist_ok=True)

    report: dict[str, Any] = {"outfits": {}, "hairs": {}, "accessories": []}

    # 1. Reference eyes from original feifei_idle.png
    feifei_idle = Image.open(feifei_assets / "feifei_idle.png").convert("RGBA")
    ref_eyes = detect_eye_centers(feifei_idle, scale=1)
    assert ref_eyes is not None, "Could not detect eyes on feifei_idle.png"
    report["ref_eyes"] = ref_eyes

    # 2. Base bald -> align -> split base_head + original pink-lace outfit
    base_bald_raw = to_sprite_space(chroma_key_flood(Image.open(raw_dir / "base_bald.png")))
    base_bald, bald_info = align_to_reference(base_bald_raw, ref_eyes)
    report["base_bald"] = bald_info

    head_mask, chin_y = compute_head_mask(base_bald)
    base_head = extract_base_head(base_bald, head_mask)
    save_clean_png(base_head, out_dir / "base_head@2x.png")

    pink_outfit = extract_outfit_layer(base_bald, head_mask, chin_y)
    save_clean_png(pink_outfit, out_dir / "outfit_pink-lace@2x.png")
    report["outfits"]["pink-lace"] = {"align": bald_info, "suggestedStyle": sample_outfit_style_suggestion(pink_outfit)}

    # 3. Expression face patches from original feifei_{blink,shy,happy}.png
    extract_expression_patches(feifei_assets, out_dir)

    # 4. New outfits
    outfit_files = {
        "sailor-navy": "feifei_outfit_sailor_navy.png",
        "mint-hoodie": "feifei_outfit_mint_hoodie.png",
        "sunflower-overalls": "feifei_outfit_sunflower_overalls.png",
        "berry-cardigan": "feifei_outfit_berry_cardigan.png",
    }
    for oid, fname in outfit_files.items():
        p = raw_dir / fname
        if not p.exists():
            continue
        keyed = to_sprite_space(chroma_key_flood(Image.open(p), allow_pockets=False))
        aligned, ainfo = align_to_reference(keyed, ref_eyes)
        layer = extract_outfit_layer(aligned, head_mask, chin_y)
        save_clean_png(layer, out_dir / f"outfit_{oid}@2x.png")
        report["outfits"][oid] = {"align": ainfo, "suggestedStyle": sample_outfit_style_suggestion(layer)}

    # 5. Hairstyles
    # 5a. Classic clean FeiFei hair + extracted classic veil_bow
    classic_raw = to_sprite_space(chroma_key_flood(Image.open(raw_dir / "feifei_hair_classic_clean.png"), allow_pockets=True))
    classic_aligned, classic_info = align_to_reference(classic_raw, ref_eyes)
    hair_feifei, _ = extract_hair_layers(classic_aligned, base_bald, head_mask, split_back=False)
    save_clean_png(hair_feifei, out_dir / "hair_feifei@2x.png")
    report["hairs"]["feifei"] = {"align": classic_info, "hasBack": False}

    # Classic veil + bow directly from original feifei_idle.png
    vb_front, vb_back = extract_classic_veil_bow(feifei_assets / "feifei_idle.png", classic_aligned, base_bald, head_mask)
    save_clean_png(vb_front, out_dir / "acc_veil_bow@2x.png")
    save_clean_png(vb_back, out_dir / "acc_veil_bow_back@2x.png")

    # 5b. Re-extract bob & twintails directly from raw 1024x1536 using local-chroma-unmix-v1!
    for hid in ("bob", "twintails"):
        raw_h = raw_dir / f"hair_{hid}_full.png"
        if raw_h.exists():
            keyed = to_sprite_space(chroma_key_flood(Image.open(raw_h), allow_pockets=True))
            aligned, ainfo = align_to_reference(keyed, ref_eyes)
            hf, _ = extract_hair_layers(aligned, base_bald, head_mask, split_back=False)
            save_clean_png(hf, out_dir / f"hair_{hid}@2x.png")
            report["hairs"][hid] = {"align": ainfo, "hasBack": False}
        else:
            src = pilot_dir / f"hair_{hid}@2x.png"
            if src.exists():
                cleaned = clean_green_fringe(clean_skin_from_hair(Image.open(src)))
                save_clean_png(cleaned, out_dir / f"hair_{hid}@2x.png")
                report["hairs"][hid] = {"source": str(src.name), "hasBack": False}

    # 5c. New long-straight & ponytail (with clean front + back split!)
    for hid, fname, do_fill in (
        ("long-straight", "feifei_hair_long_straight.png", True),
        ("ponytail", "feifei_hair_ponytail.png", False),
    ):
        p = raw_dir / fname
        if not p.exists():
            continue
        keyed = to_sprite_space(chroma_key_flood(Image.open(p)))
        aligned, ainfo = align_to_reference(keyed, ref_eyes)
        hf, hb = extract_hair_layers(aligned, base_bald, head_mask, split_back=True, fill_shoulders=do_fill)
        save_clean_png(hf, out_dir / f"hair_{hid}@2x.png")
        if hb is not None:
            save_clean_png(hb, out_dir / f"hair_{hid}_back@2x.png")
        report["hairs"][hid] = {"align": ainfo, "hasBack": hb is not None}

    # 6. Hair accessories
    # 6a. Existing pilot accessories (bow, star_clip, flower_clip, strawberry_clip, headband)
    for aid in ("bow", "star_clip", "flower_clip", "strawberry_clip", "headband"):
        src = pilot_dir / f"acc_{aid}@2x.png"
        if src.exists():
            im = Image.open(src).convert("RGBA")
            save_clean_png(im, out_dir / f"acc_{aid}@2x.png")
            report["accessories"].append({"id": aid, "file": f"acc_{aid}@2x.png", "w": im.width / SCALE, "h": im.height / SCALE})

    # 6b. New 2x2 accessory sheet (beret, cat_ears, crown, plane_clip)
    sheet2 = raw_dir / "feifei_accessory_sheet_2.png"
    if sheet2.exists():
        # 2x2 sheet in 1024x1024 -> use target_width_1x=200 so each item is crisp ~90x90 sprite units
        m2 = split_accessory_sheet(sheet2, ["beret", "cat_ears", "crown", "plane_clip"], out_dir, target_width_1x=210.0)
        report["accessories"].extend(m2)

    (raw_dir / "extract_report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False))
    build_qc_sheet(out_dir, raw_dir / "qc_sheet.png")
    print(json.dumps(report, indent=2, ensure_ascii=False))


def cmd_outfit(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    feifei_idle = Image.open(DEFAULT_FEIFEI_ASSETS / "feifei_idle.png").convert("RGBA")
    ref_eyes = detect_eye_centers(feifei_idle, scale=1)
    assert ref_eyes is not None

    base_bald_raw = to_sprite_space(chroma_key_flood(Image.open(args.base_bald)))
    base_bald, _ = align_to_reference(base_bald_raw, ref_eyes)
    head_mask, chin_y = compute_head_mask(base_bald)

    keyed = to_sprite_space(chroma_key_flood(Image.open(args.input), allow_pockets=False))
    aligned, ainfo = align_to_reference(keyed, ref_eyes)
    layer = extract_outfit_layer(aligned, head_mask, chin_y)
    dst = out_dir / f"outfit_{args.id}@2x.png"
    save_clean_png(layer, dst)
    style = sample_outfit_style_suggestion(layer)

    if args.preview:
        prev_path = Path(args.preview)
        prev_path.parent.mkdir(parents=True, exist_ok=True)
        head = extract_base_head(base_bald, head_mask)
        hf_path = out_dir / "hair_feifei@2x.png"
        if not hf_path.exists():
            hf_path = DEFAULT_OUT_DIR / "hair_feifei@2x.png"
        hf = Image.open(hf_path).convert("RGBA") if hf_path.exists() else None
        prev = render_composite(head, layer, hf)
        prev.save(prev_path)

    print(json.dumps({"output": str(dst), "align": ainfo, "suggestedStyle": style}, indent=2, ensure_ascii=False))


def cmd_hair(args: argparse.Namespace) -> None:
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    feifei_idle = Image.open(DEFAULT_FEIFEI_ASSETS / "feifei_idle.png").convert("RGBA")
    ref_eyes = detect_eye_centers(feifei_idle, scale=1)
    assert ref_eyes is not None

    base_bald_raw = to_sprite_space(chroma_key_flood(Image.open(args.base_bald)))
    base_bald, _ = align_to_reference(base_bald_raw, ref_eyes)
    head_mask, _ = compute_head_mask(base_bald)

    keyed = to_sprite_space(chroma_key_flood(Image.open(args.input)))
    aligned, ainfo = align_to_reference(keyed, ref_eyes)
    hf, hb = extract_hair_layers(aligned, base_bald, head_mask, split_back=args.split_back)
    dst_f = out_dir / f"hair_{args.id}@2x.png"
    save_clean_png(hf, dst_f)
    res: dict[str, Any] = {"front": str(dst_f), "align": ainfo}
    if hb is not None:
        dst_b = out_dir / f"hair_{args.id}_back@2x.png"
        save_clean_png(hb, dst_b)
        res["back"] = str(dst_b)
    print(json.dumps(res, indent=2, ensure_ascii=False))


def cmd_accessory_sheet(args: argparse.Namespace) -> None:
    ids = [s.strip() for s in args.ids.split(",") if s.strip()]
    manifest = split_accessory_sheet(Path(args.input), ids, Path(args.out_dir), target_width_1x=args.target_width)
    print(json.dumps(manifest, indent=2, ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser(description="FeiFei Wardrobe Layered Asset Extractor")
    sub = p.add_subparsers(dest="cmd", required=True)

    pa = sub.add_parser("build-all", help="Build full wardrobe asset library + QC contact sheet")
    pa.add_argument("--raw-dir", default=str(DEFAULT_RAW_DIR))
    pa.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR))
    pa.add_argument("--pilot-dir", default=str(DEFAULT_PILOT_DIR))
    pa.add_argument("--feifei-assets", default=str(DEFAULT_FEIFEI_ASSETS))
    pa.set_defaults(func=cmd_build_all)

    po = sub.add_parser("outfit", help="Extract a single outfit layer + suggest FeiFeiOutfitStyle")
    po.add_argument("input", help="Raw 1024x1536 green-screen outfit PNG edited from base_bald.png")
    po.add_argument("id", help="Outfit slug ID (e.g. pajama-bear)")
    po.add_argument("--base-bald", default=str(DEFAULT_RAW_DIR / "base_bald.png"))
    po.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR))
    po.add_argument("--preview", default="", help="Optional path to save composite preview PNG")
    po.set_defaults(func=cmd_outfit)

    ph = sub.add_parser("hair", help="Extract a single hairstyle layer (front + optional back)")
    ph.add_argument("input", help="Raw 1024x1536 green-screen hair PNG edited from base_bald.png")
    ph.add_argument("id", help="Hairstyle slug ID")
    ph.add_argument("--split-back", action="store_true", help="Split long back hair behind shoulders")
    ph.add_argument("--base-bald", default=str(DEFAULT_RAW_DIR / "base_bald.png"))
    ph.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR))
    ph.set_defaults(func=cmd_hair)

    ps = sub.add_parser("accessory-sheet", help="Split transparent accessory grid PNG into @2x crops")
    ps.add_argument("input", help="Transparent PNG containing accessories in a grid")
    ps.add_argument("ids", help="Comma-separated accessory IDs in row-major order")
    ps.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR))
    ps.add_argument("--target-width", type=float, default=210.0)
    ps.set_defaults(func=cmd_accessory_sheet)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
