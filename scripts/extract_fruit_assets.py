"""Extract clean, professional fruit reference images from FruitSketch_Dataset.

The dataset is QuickDraw-style 28x28 grayscale bitmaps (5000 per fruit). Each
fruit has a hand-verified representative sketch (chosen from rendered candidate
contact sheets). This script exports each pick as crisp, anti-aliased line art
on a transparent background at 256x256, in the site's indigo palette:

  - src/assets/fruits/<slug>.png   (lossless, used in the UI)
  - src/assets/fruits/<slug>.webp  (smaller, modern browsers)

Run:  image_upload_project/venv/Scripts/python.exe scripts/extract_fruit_assets.py
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = os.path.join(ROOT, "FruitSketch_Dataset")
OUT_DIR = os.path.join(ROOT, "src", "assets", "fruits")
OUT_SIZE = 256

# Hand-picked, visually verified representative sketch per fruit.
PICKS = {
    "apple": "Apple/apple_003352.png",
    "banana": "Banana/banana_001264.png",
    "blackberry": "Blackberry/blackberry_000743.png",
    "blueberry": "Blueberry/blueberry_000947.png",
    "grapes": "Grapes/grapes_002450.png",
    "pear": "Pear/pear_004259.png",
    "pineapple": "Pineapple/pineapple_002144.png",
    "strawberry": "Strawberry/strawberry_000091.png",
    "watermelon": "Watermelon/watermelon_001939.png",
}

INK_RGB = (0x2E, 0x26, 0x5E)  # matches the site's indigo palette


def centre_shift(arr: np.ndarray) -> np.ndarray:
    ink = arr > 60
    if not ink.any():
        return arr
    ys, xs = np.where(ink)
    dy = int(round(13.5 - ys.mean()))
    dx = int(round(13.5 - xs.mean()))
    return np.roll(np.roll(arr, dy, axis=0), dx, axis=1)


def to_clean_art(arr: np.ndarray, size: int = OUT_SIZE) -> Image.Image:
    """Upscale 28x28 ink into smooth, anti-aliased line art with alpha."""
    arr = arr.astype(np.float32)
    arr = (arr - arr.min()) / max(1.0, (arr.max() - arr.min()))
    arr = np.clip(arr * 1.5, 0, 1)
    padded = np.pad(arr, 3, mode="constant", constant_values=0)
    ink_im = Image.fromarray((padded * 255).astype(np.uint8), mode="L")
    ink_im = ink_im.resize((size, size), Image.LANCZOS)

    a = np.asarray(ink_im, dtype=np.float32) / 255.0
    a = np.clip((a - 0.25) / 0.42, 0, 1)
    alpha = (a * 255).astype(np.uint8)

    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    rgba[..., 0] = INK_RGB[0]
    rgba[..., 1] = INK_RGB[1]
    rgba[..., 2] = INK_RGB[2]
    rgba[..., 3] = alpha
    return Image.fromarray(rgba, mode="RGBA")


def main() -> int:
    os.makedirs(OUT_DIR, exist_ok=True)
    for slug, rel in PICKS.items():
        src = os.path.join(DATASET, rel)
        if not os.path.exists(src):
            raise SystemExit(f"Missing source sketch: {src}")
        with Image.open(src) as im:
            arr = np.asarray(im.convert("L"), dtype=np.float32)
        art = to_clean_art(centre_shift(arr))
        png_path = os.path.join(OUT_DIR, f"{slug}.png")
        webp_path = os.path.join(OUT_DIR, f"{slug}.webp")
        art.save(png_path, optimize=True)
        art.save(webp_path, quality=88, method=6)
        print(f"{slug:12s} <- {rel}  ({os.path.getsize(png_path)//1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
