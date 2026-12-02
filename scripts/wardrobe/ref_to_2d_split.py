# /// script
# dependencies = ["pillow", "numpy", "scipy"]
# ///
"""
Reference-Image -> 2D KuroCat Companion Automatic Modular Part Splitter.

Takes a generated front-facing armless 2D character (`full.png`) and its matched bald base
(`bald.png`, plus optional `no_acc.png` if separating headgear/accessories), all on pure green
(#00FF00) 1024x1536 canvas, and automatically splits them into ready-to-use KuroCat layered PNGs:

  - sprite_idle@2x.png         (aligned full character @2x 480x624 + 1x 240x312)
  - base_head@2x.png           (bald head + ears + chin outline, auto chin-contour traced)
  - base_blank_face@2x.png     (eyes/brows/mouth erased cleanly for live gaze & Face Studio)
  - outfit@2x.png              (armless torso + skirt/top, seamless neck join)
  - hair_front@2x.png          (crown + bangs + cheek-framing locks)
  - hair_back@2x.png           (long back hair behind shoulders, with behind-shoulder fill)
  - acc_front@2x.png / acc_back@2x.png (optional, if --no-acc is provided)
  - character_manifest.json    (auto-detected FaceAnchorMetrics, CompanionOutfitStyle, align QC)
  - parts_qc.png               (exploded visual inspection sheet of all extracted parts + recomposite)

Usage:
  uv run scripts/wardrobe/ref_to_2d_split.py split \
      --full raw/char_full.png \
      --bald raw/char_bald.png \
      [--no-acc raw/char_no_acc.png] \
      --out dist/my_character
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).parent))
from extract_parts import (  # noqa: E402
    OUT_H,
    OUT_W,
    SCALE,
    SPRITE_H,
    SPRITE_W,
    align_to_reference,
    chroma_key_flood,
    clean_green_fringe,
    clean_hair_face_artifacts,
    clean_skin_from_hair,
    detect_eye_centers,
    fill_behind_shoulders,
    fill_hair_back_holes,
    prune_small_components,
    sample_outfit_style_suggestion,
    save_clean_png,
    to_sprite_space,
)


def auto_detect_neck_and_head_mask(bald_im: Image.Image) -> tuple[np.ndarray, np.ndarray, dict[str, float]]:
    """
    Character-agnostic head/body separator:
    Finds the narrowest horizontal silhouette waist between eye level and shoulder level
    (= the neck!) and traces the chin contour directly above it.
    """
    a = np.asarray(bald_im.convert("RGBA")).astype(np.float32)
    h, w = a.shape[:2]
    op = a[..., 3] > 80.0

    eyes = detect_eye_centers(bald_im, SCALE)
    eye_y_1x = ((eyes[0][1] + eyes[1][1]) * 0.5) if eyes else 114.0
    cx_1x = ((eyes[0][0] + eyes[1][0]) * 0.5) if eyes else 119.5

    # Scan row widths from eye_y + 20 down to eye_y + 62 to locate the narrowest neck row
    y_scan_lo = int(max(120, eye_y_1x + 22) * SCALE)
    y_scan_hi = int(min(185, eye_y_1x + 62) * SCALE)
    best_neck_y = int(157 * SCALE)
    best_width = 1e9
    for y in range(y_scan_lo, y_scan_hi):
        xs = np.nonzero(op[y])[0]
        if len(xs) < 10:
            continue
        # Only consider center band near head center to ignore shoulder ruffles sticking out wider
        center_xs = xs[(xs >= int((cx_1x - 32) * SCALE)) & (xs <= int((cx_1x + 32) * SCALE))]
        if len(center_xs) < 8:
            continue
        width = float(center_xs[-1] - center_xs[0])
        if width < best_width:
            best_width = width
            best_neck_y = y

    neck_y_1x = best_neck_y / SCALE
    # Chin bottom dark outline sits right at neck_y_1x; include +0.8px so the crisp chin stroke stays on base_head!
    chin_y_1x = neck_y_1x + 0.8
    neck_half_w_1x = max(14.0, (best_width / SCALE) * 0.52)

    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) / SCALE
    # Head width at eye level
    eye_row_xs = np.nonzero(op[int(eye_y_1x * SCALE)])[0]
    head_half_w_1x = float((eye_row_xs[-1] - eye_row_xs[0]) / (2.0 * SCALE)) if len(eye_row_xs) > 20 else 56.0
    head_rx = max(44.0, min(64.0, head_half_w_1x * 0.92))
    head_ry = max(34.0, chin_y_1x - eye_y_1x)

    dx = (xs - cx_1x) / head_rx
    chin_curve_1x = eye_y_1x + head_ry * np.sqrt(np.clip(1.0 - (dx * 0.96) ** 2, 0.0, 1.0))

    in_upper = (ys <= eye_y_1x + head_ry * 0.68) & (np.abs(xs - cx_1x) <= head_half_w_1x + 14.0)
    in_chin = (ys <= chin_curve_1x) & (np.abs(xs - cx_1x) <= head_rx + 8.0)
    geo_head = (in_upper | in_chin) & op

    labels, _ = ndimage.label(geo_head)
    seed_y = int(max(10, eye_y_1x * SCALE))
    seed_x = int(cx_1x * SCALE)
    head_lbl = labels[seed_y, seed_x]
    head_bool = ndimage.binary_fill_holes(labels == head_lbl) if head_lbl > 0 else geo_head

    chin_y = np.zeros(w, dtype=np.float32)
    for x in range(w):
        col = np.nonzero(head_bool[:, x])[0]
        if len(col):
            chin_y[x] = float(col[-1])

    neck_band = np.abs(xs - cx_1x) <= (neck_half_w_1x + 4.0)
    dist_below = ys - chin_curve_1x
    seam_fade = np.clip(1.0 - (dist_below + 0.1) / 1.1, 0.0, 1.0)
    head_mask = np.where(neck_band & (ys > chin_y_1x - 6.0), np.minimum(head_bool.astype(np.float32), seam_fade), head_bool.astype(np.float32))

    metrics = {
        "cx": round(cx_1x, 2),
        "eyeY": round(eye_y_1x, 2),
        "chinY": round(chin_y_1x, 2),
        "neckY": round(neck_y_1x, 2),
        "headHalfW": round(head_half_w_1x, 2),
        "neckHalfW": round(neck_half_w_1x, 2),
    }
    return head_mask, chin_y, metrics


def erase_face_features(base_head: Image.Image, eyes: tuple[tuple[float, float], tuple[float, float]]) -> tuple[Image.Image, dict[str, Any]]:
    """
    Erase brows, eyes (including large pastel/light-colored anime irises!), and mouth cleanly
    using smooth 2D local skin surface interpolation (zero horizontal scanline banding!),
    returning `base_blank_face@2x.png` + ready-to-use `FaceAnchorMetrics`.
    """
    a = np.asarray(base_head.convert("RGBA")).astype(np.float32).copy()
    orig = a.copy()

    lx, ly = eyes[0]
    rx, ry = eyes[1]
    ey = (ly + ry) * 0.5
    mx = (lx + rx) * 0.5
    span = max(24.0, rx - lx)
    brow_y = ey - span * 0.44
    nose_y = ey + span * 0.21
    mouth_y = ey + span * 0.46

    # Build a smooth 2D skin background field by averaging clean forehead/bridge/chin skin
    # and softly diffusing known clean skin pixels into the erased feature ellipses (eliminates banding!)
    ys_1x, xs_1x = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32) / SCALE

    ellipses = [
        (lx - 1.5, brow_y, span * 0.31, span * 0.14, 0.78),  # left brow
        (rx + 1.5, brow_y, span * 0.31, span * 0.14, 0.78),  # right brow
        (lx, ey, span * 0.32, span * 0.25, 0.84),            # left eye (covers big bright irises + lashes)
        (rx, ey, span * 0.32, span * 0.25, 0.84),            # right eye
        (mx, mouth_y, span * 0.27, span * 0.12, 0.78),       # mouth
    ]

    erase_wt = np.zeros((OUT_H, OUT_W), dtype=np.float32)
    for cx, cy, erx, ery, inner in ellipses:
        d = np.hypot((xs_1x - cx) / erx, (ys_1x - cy) / ery)
        wt = np.where(
            d >= 1.0,
            0.0,
            np.where(d <= inner, 1.0, 0.5 * (1.0 + np.cos(math.pi * (d - inner) / (1.0 - inner)))),
        )
        erase_wt = np.maximum(erase_wt, wt.astype(np.float32))

    # Build clean skin reference field via normalized Gaussian diffusion from surrounding non-feature skin
    head_op = orig[..., 3] > 210.0
    clean_skin_mask = head_op & (erase_wt < 0.05)
    # Exclude nose dot & outer dark contour stroke from skin diffusion source
    orig_lum = 0.299 * orig[..., 0] + 0.587 * orig[..., 1] + 0.114 * orig[..., 2]
    clean_skin_mask &= orig_lum > 175.0
    # Exclude nose dot (small 4px box around mx, nose_y)
    clean_skin_mask &= np.hypot(xs_1x - mx, ys_1x - nose_y) > 4.5

    w_src = clean_skin_mask.astype(np.float32)
    denom = ndimage.gaussian_filter(w_src, sigma=14.0) + 1e-5
    skin_field = np.zeros((OUT_H, OUT_W, 3), dtype=np.float32)
    for ch in range(3):
        skin_field[..., ch] = ndimage.gaussian_filter(orig[..., ch] * w_src, sigma=14.0) / denom

    # Blend diffused 2D skin smoothly into feature ellipses
    a[..., :3] = orig[..., :3] * (1.0 - erase_wt[..., None]) + skin_field * erase_wt[..., None]

    skin_sample = skin_field[int(round(ey * SCALE)), int(round(mx * SCALE))]
    skin_hex = "#{:02x}{:02x}{:02x}".format(int(skin_sample[0]), int(skin_sample[1]), int(skin_sample[2]))

    # Sample darkest outline ink color in head contour
    op = orig[..., 3] > 200
    dark = orig[op & (orig_lum < 110)][:, :3]
    ink_rgb = np.median(dark, axis=0) if len(dark) > 20 else np.array([109, 71, 61])
    ink_hex = "#{:02x}{:02x}{:02x}".format(int(ink_rgb[0]), int(ink_rgb[1]), int(ink_rgb[2]))

    face_anchors = {
        "lx": round(lx, 2),
        "rx": round(rx, 2),
        "ey": round(ey, 2),
        "browY": round(brow_y, 2),
        "mx": round(mx, 2),
        "my": round(mouth_y, 2),
        "noseY": round(nose_y, 2),
        "cheekLx": round(lx - span * 0.16, 2),
        "cheekRx": round(rx + span * 0.16, 2),
        "cheekY": round(ey + span * 0.28, 2),
        "eyeScale": round(span / 47.0, 3),
        "ink": ink_hex,
        "skinFill": skin_hex,
    }
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA"), face_anchors


def extract_diff_layer(
    top_im: Image.Image,
    base_im: Image.Image,
    head_mask: np.ndarray,
    geo: dict[str, float],
    split_back: bool = True,
    fill_shoulders: bool = True,
    min_component_area: int = 180,
    keep_ratio: float = 0.005,
) -> tuple[Image.Image, Image.Image | None]:
    f = np.asarray(top_im.convert("RGBA")).astype(np.float32)
    b = np.asarray(base_im.convert("RGBA")).astype(np.float32)
    fa = f[..., 3:4] / 255.0
    ba = b[..., 3:4] / 255.0
    diff = np.abs(f[..., :3] * fa - b[..., :3] * ba).max(axis=-1)
    diff = np.maximum(diff, np.abs(f[..., 3] - b[..., 3]))

    ys, xs = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32) / SCALE
    chin_y_1x = geo["chinY"]
    eye_y_1x = geo["eyeY"]
    cx_1x = geo["cx"]
    base_dress = (b[..., 3] > 128) & (head_mask < 0.2) & (ys > chin_y_1x - 6.0)

    # Suppress subtle alignment-drift ghosts in the eye/nose/mouth oval (below brows, inside cheeks)
    in_inner_face = (ys > eye_y_1x - 10.0) & (ys < chin_y_1x + 1.0) & (np.hypot((xs - cx_1x) / 38.0, (ys - (eye_y_1x + 12.0)) / 30.0) < 1.0)

    lo = np.where(base_dress, 44.0, np.where(in_inner_face, 64.0, 26.0))
    m = np.clip((diff - lo) / 38.0, 0.0, 1.0)
    mask_im = Image.fromarray((m * 255).astype(np.uint8), "L")
    mask_im = mask_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.8))
    mk = np.asarray(mask_im).astype(np.float32) / 255.0

    # Zero center dress noise
    center_dress = (xs > 84.0) & (xs < 156.0) & (ys > chin_y_1x + 10.0)
    mk = np.where(center_dress, 0.0, mk)

    full = f.copy()
    full[..., 3] = f[..., 3] * mk
    layer = clean_green_fringe(clean_skin_from_hair(Image.fromarray(np.clip(full, 0, 255).astype(np.uint8), "RGBA")))
    layer = prune_small_components(layer, min_area=min_component_area, keep_ratio=keep_ratio)
    if split_back:
        layer = clean_hair_face_artifacts(layer, head_mask, eye_y_1x=eye_y_1x, chin_y_1x=chin_y_1x, cx_1x=cx_1x)

    if not split_back:
        return layer, None

    ha = np.asarray(layer).astype(np.float32)
    in_front = (ys <= chin_y_1x - 22.0) | ((ys <= chin_y_1x + 2.0) & (head_mask > 0.05))
    fw = ndimage.gaussian_filter(in_front.astype(np.float32), sigma=1.8)
    bw = 1.0 - fw

    fa_arr = ha.copy()
    fa_arr[..., 3] = ha[..., 3] * fw
    ba_arr = ha.copy()
    ba_arr[..., 3] = ha[..., 3] * bw

    back_im = prune_small_components(
        Image.fromarray(np.clip(ba_arr, 0, 255).astype(np.uint8), "RGBA"),
        min_area=max(240, min_component_area),
        keep_ratio=max(0.01, keep_ratio),
    )
    has_back = bool((np.asarray(back_im)[..., 3] > 120).sum() > 350)
    front_im = prune_small_components(
        Image.fromarray(np.clip(fa_arr, 0, 255).astype(np.uint8), "RGBA"),
        min_area=min_component_area,
        keep_ratio=keep_ratio,
    )
    front_im = clean_hair_face_artifacts(front_im, head_mask, eye_y_1x=eye_y_1x, chin_y_1x=chin_y_1x, cx_1x=cx_1x)
    if not has_back:
        return layer, None

    back_im = fill_hair_back_holes(back_im, cx_1x=cx_1x)
    if fill_shoulders:
        back_im = fill_behind_shoulders(back_im, base_dress, margin_px=14, min_lum=105.0, y_max_1x=220.0)
    return front_im, back_im


def build_exploded_qc(parts: list[tuple[str, Image.Image]], dst: Path) -> None:
    tw, th = 240, 312
    pad_top = 26
    cols = len(parts)
    sheet = Image.new("RGBA", (cols * tw, th + pad_top), (255, 248, 244, 255))
    draw = ImageDraw.Draw(sheet)
    for i, (label, im) in enumerate(parts):
        x = i * tw
        # Checkerboard hint for transparency clarity
        draw.rectangle([x + 2, pad_top, x + tw - 2, pad_top + th - 2], fill=(252, 242, 236, 255), outline=(230, 208, 198, 255))
        draw.text((x + 10, 6), label, fill=(90, 52, 40, 255))
        thumb = im.resize((tw, th), Image.LANCZOS)
        sheet.alpha_composite(thumb, (x, pad_top))
    sheet.save(dst, format="PNG", optimize=True)


def cmd_split(args: argparse.Namespace) -> None:
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    full_im = to_sprite_space(chroma_key_flood(Image.open(args.full)))
    bald_im = to_sprite_space(chroma_key_flood(Image.open(args.bald)))

    # Align bald to full (and optionally both to canonical KuroCat eye target [96, 113.5] / [143, 113.5])
    ref_eyes = ((96.0, 113.5), (143.0, 113.5)) if args.normalize_kurocat else detect_eye_centers(full_im, SCALE)
    assert ref_eyes is not None, "Could not detect eyes on character sprite!"

    full_aligned, full_align = align_to_reference(full_im, ref_eyes)
    bald_aligned, bald_align = align_to_reference(bald_im, ref_eyes)

    # Save aligned full @2x and 1x idle
    save_clean_png(full_aligned, out_dir / "sprite_idle@2x.png")
    save_clean_png(full_aligned.resize((SPRITE_W, SPRITE_H), Image.LANCZOS), out_dir / "sprite_idle.png")

    # Auto-detect chin contour & split base_head + outfit
    head_mask, chin_y, geo = auto_detect_neck_and_head_mask(bald_aligned)
    ba = np.asarray(bald_aligned).astype(np.float32)

    head_arr = ba.copy()
    head_arr[..., 3] = ba[..., 3] * head_mask
    base_head = Image.fromarray(np.clip(head_arr, 0, 255).astype(np.uint8), "RGBA")
    save_clean_png(base_head, out_dir / "base_head@2x.png")

    # Outfit mask: erase head above chin contour & keep only main torso connected component
    # (automatically removes detached floating earring bottoms above shoulders!)
    ys, xs = np.mgrid[0:OUT_H, 0:OUT_W].astype(np.float32)
    ys_1x = ys / SCALE
    xs_1x = xs / SCALE
    head_erase = ndimage.binary_erosion(head_mask > 0.5, iterations=1)
    head_erase |= ys_1x < (geo["chinY"] - 5.0)
    head_erase |= (ys_1x < (geo["chinY"] - 1.5)) & (np.abs(xs_1x - geo["cx"]) > geo["neckHalfW"] + 7.0)
    for x in range(OUT_W):
        if chin_y[x] > 0:
            overlap = 2 if abs(x / SCALE - geo["cx"]) <= geo["neckHalfW"] + 4.0 else 0
            cut = max(0, int(chin_y[x] - overlap))
            head_erase[:cut, x] = True
            if overlap > 0:
                head_erase[cut:, x] = False
    keep = np.clip(1.0 - ndimage.gaussian_filter(head_erase.astype(np.float32), sigma=0.7), 0.0, 1.0)
    outfit_arr = ba.copy()
    outfit_arr[..., 3] = ba[..., 3] * keep

    # Keep only main connected torso component (drop detached dangling earring bits)
    o_op = outfit_arr[..., 3] > 28.0
    o_lbls, o_n = ndimage.label(o_op)
    if o_n > 1:
        counts = np.bincount(o_lbls.ravel())
        counts[0] = 0
        main_lbl = int(np.argmax(counts))
        # Keep main torso + any substantial garment piece >= 15% of main area
        keep_lbl = counts >= max(800, int(counts[main_lbl] * 0.15))
        keep_lbl[0] = False
        outfit_arr[..., 3] = np.where(keep_lbl[o_lbls], outfit_arr[..., 3], 0.0)

    outfit_im = Image.fromarray(np.clip(outfit_arr, 0, 255).astype(np.uint8), "RGBA")
    save_clean_png(outfit_im, out_dir / "outfit@2x.png")

    # Blank face + FaceAnchorMetrics
    eyes = detect_eye_centers(bald_aligned, SCALE) or ref_eyes
    blank_face, face_anchors = erase_face_features(base_head, eyes)
    save_clean_png(blank_face, out_dir / "base_blank_face@2x.png")

    # Hair (+ optional accessory separation if --no-acc given)
    acc_front: Image.Image | None = None
    acc_back: Image.Image | None = None
    no_acc_align: dict[str, Any] | None = None
    if args.no_acc:
        no_acc_im = to_sprite_space(chroma_key_flood(Image.open(args.no_acc)))
        no_acc_aligned, no_acc_align = align_to_reference(no_acc_im, ref_eyes)
        hair_front, hair_back = extract_diff_layer(no_acc_aligned, bald_aligned, head_mask, geo, split_back=True, fill_shoulders=True, min_component_area=180, keep_ratio=0.005)
        acc_front, acc_back = extract_diff_layer(full_aligned, no_acc_aligned, head_mask, geo, split_back=True, fill_shoulders=False, min_component_area=260, keep_ratio=0.025)
        save_clean_png(acc_front, out_dir / "acc_front@2x.png")
        if acc_back is not None:
            save_clean_png(acc_back, out_dir / "acc_back@2x.png")
    else:
        hair_front, hair_back = extract_diff_layer(full_aligned, bald_aligned, head_mask, geo, split_back=True, fill_shoulders=True)

    save_clean_png(hair_front, out_dir / "hair_front@2x.png")
    if hair_back is not None:
        save_clean_png(hair_back, out_dir / "hair_back@2x.png")

    # Recomposite sanity check
    recomp = Image.new("RGBA", (OUT_W, OUT_H), (0, 0, 0, 0))
    if acc_back is not None:
        recomp.alpha_composite(acc_back)
    if hair_back is not None:
        recomp.alpha_composite(hair_back)
    recomp.alpha_composite(outfit_im)
    recomp.alpha_composite(base_head)
    recomp.alpha_composite(hair_front)
    if acc_front is not None:
        recomp.alpha_composite(acc_front)
    save_clean_png(recomp, out_dir / "recomposite@2x.png")

    # Exploded QC sheet (include ALL generated layers!)
    qc_parts: list[tuple[str, Image.Image]] = [
        ("1. Recomposite", recomp),
        ("2. Base Head", base_head),
        ("3. Blank Face", blank_face),
        ("4. Outfit", outfit_im),
        ("5. Hair Front", hair_front),
    ]
    if hair_back is not None:
        qc_parts.append(("6. Hair Back", hair_back))
    if acc_front is not None:
        qc_parts.append(("7. Acc Front", acc_front))
    if acc_back is not None:
        qc_parts.append(("8. Acc Back", acc_back))
    build_exploded_qc(qc_parts, out_dir / "parts_qc.png")

    alignment_report: dict[str, Any] = {"full": full_align, "bald": bald_align}
    if no_acc_align is not None:
        alignment_report["noAcc"] = no_acc_align

    manifest = {
        "schemaVersion": 1,
        "spriteSize": [SPRITE_W, SPRITE_H],
        "assetScale": SCALE,
        "alignment": alignment_report,
        "geometry": geo,
        "faceAnchors": face_anchors,
        "suggestedOutfitStyle": sample_outfit_style_suggestion(outfit_im),
        "files": {
            "idle": "sprite_idle.png",
            "idle2x": "sprite_idle@2x.png",
            "baseHead": "base_head@2x.png",
            "blankFace": "base_blank_face@2x.png",
            "outfit": "outfit@2x.png",
            "hairFront": "hair_front@2x.png",
            "hairBack": "hair_back@2x.png" if hair_back is not None else None,
            "accFront": "acc_front@2x.png" if acc_front is not None else None,
            "accBack": "acc_back@2x.png" if acc_back is not None else None,
            "qcSheet": "parts_qc.png",
        },
    }
    (out_dir / "character_manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    print(json.dumps(manifest, indent=2, ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser(description="Reference-to-2D Character Auto-Splitter for KuroCat")
    sub = p.add_subparsers(dest="cmd", required=True)
    ps = sub.add_parser("split", help="Auto-split generated 2D character into head, blank face, outfit, hair & accessories")
    ps.add_argument("--full", required=True, help="1024x1536 pure-green-screen full armless 2D character PNG")
    ps.add_argument("--bald", required=True, help="1024x1536 pure-green-screen bald base PNG (same face + outfit)")
    ps.add_argument("--no-acc", default="", help="Optional 1024x1536 character with hair but without headgear/accessories")
    ps.add_argument("--out", required=True, help="Output directory for modular PNG parts & character_manifest.json")
    ps.add_argument(
        "--normalize-kurocat",
        action="store_true",
        help="Snap eye midpoint to KuroCat canonical (96, 113.5)-(143, 113.5) so parts cross-fit FeiFei wardrobe",
    )
    ps.set_defaults(func=cmd_split)
    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
