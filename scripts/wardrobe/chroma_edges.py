"""Conservative local colour unmixing inside a chroma matte's surviving edge.

Self-contained copies ship in all three asset skills; keep their bytes identical.
Inspired by the workspace's Doraemon matting prototypes, with bounded coordinates,
interior-only references, same-material guards and no resurrection of keyed pixels.
"""
from __future__ import annotations

import hashlib
from collections import Counter
from pathlib import Path

from PIL import Image, ImageFilter


METHOD = "local-chroma-unmix-v1"
BAND = 2
RADIUS = 5
FIT_ERROR = 8.0
OWN_COLOUR_ERROR = 8


def add_edge_arguments(parser) -> None:
    parser.add_argument("--edge-recovery", choices=("off", "local-unmix"), default="off",
                        help="Optional chroma-edge RGB recovery; one setting for the whole action.")


def recovery_metadata() -> dict:
    return {"method": METHOD, "bandPx": BAND, "referenceRadiusPx": RADIUS,
            "maxFitError": FIT_ERROR, "implementationSha256": hashlib.sha256(
                Path(__file__).read_bytes()).hexdigest(),
            "coveragePolicy": "preserve-binary-matte-or-refit-continuous-alpha",
            "temporalFilter": False}


def _pixels(image):
    getter = getattr(image, "get_flattened_data", None)
    return list(getter() if getter else image.getdata())


def recover_edges(source: Image.Image, matte: Image.Image, key: tuple[int, int, int],
                  *, continuous_alpha: bool = False) -> tuple[Image.Image, dict[str, int]]:
    """Explain edge C as a mixture of nearby interior P and background key K.

    Input/output coordinates are identical. Binary masks are retained exactly.
    Continuous alpha can be refitted, capped at the original source coverage.
    Unknown, same-material, and key-coloured pixels keep the existing matte.
    """
    if source.size != matte.size:
        raise ValueError("edge recovery requires matching source and matte canvases")
    if max(key) - min(key) < 60:
        raise ValueError("local-unmix requires a saturated chroma key, not a grey/white background")
    source = source.convert("RGBA")
    output = matte.convert("RGBA")
    raw, kept = _pixels(source), _pixels(output)
    width, height = source.size
    # Distance from already removed background; bounds never wrap to another edge.
    mask = output.getchannel("A").point(lambda alpha: 255 if alpha == 0 else 0)
    distances = [0 if pixel[3] == 0 else RADIUS + 1 for pixel in kept]
    for distance in range(1, BAND + 1):
        mask = mask.filter(ImageFilter.MaxFilter(3))
        for index, value in enumerate(_pixels(mask)):
            if value and distances[index] > distance:
                distances[index] = distance

    midpoint = (min(key) + max(key)) / 2
    high = [channel for channel in range(3) if key[channel] > midpoint]
    low = [channel for channel in range(3) if key[channel] <= midpoint]

    def key_coloured(colour):
        return min(colour[channel] for channel in high) - max(colour[channel] for channel in low) > 12

    # Only unchanged opaque interior colours may explain a mixed boundary.
    confident = [distances[index] > BAND and pixel[3] >= 250 and raw[index][3] >= 250
                 and not key_coloured(raw[index]) for index, pixel in enumerate(kept)]
    stats = {"examinedPixels": 0, "changedPixels": 0, "refitAlphaPixels": 0,
             "protectedKeyPixels": 0, "unexplainedPixels": 0}
    for index, pixel in enumerate(kept):
        if not pixel[3] or not 1 <= distances[index] <= BAND:
            continue
        stats["examinedPixels"] += 1
        observed = raw[index][:3]
        # Exact/near key material that survived connected keying is intentional or
        # ambiguous. Do not repaint it using some unrelated nearby garment.
        if max(abs(observed[channel] - key[channel]) for channel in range(3)) <= 24:
            stats["protectedKeyPixels"] += 1
            continue
        x, y = index % width, index // width
        if key_coloured(observed) and any(
            distances[ny * width + nx] > BAND and kept[ny * width + nx][3] >= 250
            and key_coloured(raw[ny * width + nx])
            and max(abs(observed[channel] - raw[ny * width + nx][channel]) for channel in range(3)) <= 32
            for ny in range(max(0, y - RADIUS), min(height, y + RADIUS + 1))
            for nx in range(max(0, x - RADIUS), min(width, x + RADIUS + 1))
        ):
            stats["protectedKeyPixels"] += 1
            continue
        candidates = Counter(
            raw[ny * width + nx][:3]
            for ny in range(max(0, y - RADIUS), min(height, y + RADIUS + 1))
            for nx in range(max(0, x - RADIUS), min(width, x + RADIUS + 1))
            if (nx - x) ** 2 + (ny - y) ** 2 <= RADIUS ** 2 and confident[ny * width + nx]
        )
        own = False
        best = None
        for colour, count in sorted(candidates.items()):
            if max(abs(observed[channel] - colour[channel]) for channel in range(3)) <= OWN_COLOUR_ERROR:
                own = True
                break
            # Ordinary lighter/darker shading of an interior material is not spill.
            energy = sum(value * value for value in colour)
            shade = sum(observed[channel] * colour[channel] for channel in range(3)) / max(1, energy)
            if max(abs(observed[channel] - shade * colour[channel]) for channel in range(3)) <= 5:
                own = True
                break
            vector = tuple(colour[channel] - key[channel] for channel in range(3))
            denominator = sum(value * value for value in vector)
            alpha = sum((observed[channel] - key[channel]) * vector[channel] for channel in range(3)) / max(1, denominator)
            if not 0.1 <= alpha <= 0.9:
                continue
            error = max(abs(observed[channel] - (alpha * colour[channel] + (1 - alpha) * key[channel]))
                        for channel in range(3))
            if error <= FIT_ERROR:
                rank = (error, -count, colour)
                if best is None or rank < best[0]:
                    best = rank, colour, alpha
        if own:
            continue
        if best is None:
            stats["unexplainedPixels"] += 1
            continue
        _, colour, alpha = best
        recovered = tuple(max(0, min(255, round((observed[channel] - (1 - alpha) * key[channel]) / alpha)))
                          for channel in range(3))
        coverage = min(raw[index][3], max(1, round(raw[index][3] * alpha))) if continuous_alpha else pixel[3]
        result = (*recovered, coverage)
        if result != pixel:
            stats["changedPixels"] += 1
            stats["refitAlphaPixels"] += coverage != pixel[3]
            output.putpixel((x, y), result)
    return output, stats
