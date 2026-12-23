"""Extract clean reference sketches for every Contribute object.

Sources:
  * FruitSketch_Dataset/ (already-downloaded QuickDraw bitmaps for 9 fruits) —
    use the hand-verified picks from extract_fruit_assets.py.
  * QuickDraw numpy bitmaps downloaded on demand into
    FruitSketch_Dataset/_extra/ for the non-fruit Contribute objects
    (ice cream, carrot, flower, car, house, tree, bird, fish, pizza, cake,
    hamburger, ...). Google hosts these keylessly at
    https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/<name>.npy

Every sketch is exported as crisp, anti-aliased line art on a transparent
background at 256x256 in the site's indigo palette:

  - src/assets/objects/<slug>.png   (lossless, used in the UI)
  - src/assets/objects/<slug>.webp  (smaller, modern browsers)

Run:  image_upload_project/venv/Scripts/python.exe scripts/extract_object_assets.py
"""
import os
import sys

import numpy as np
import requests
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATASET = os.path.join(ROOT, "FruitSketch_Dataset")
EXTRA_DIR = os.path.join(DATASET, "_extra")
OUT_DIR = os.path.join(ROOT, "src", "assets", "objects")
OUT_SIZE = 256

BASE_URL = "https://storage.googleapis.com/quickdraw_dataset/full/numpy_bitmap/"

# Contribute object slug -> dataset folder (already on disk).
FRUIT_SOURCES = {
    "apple": "Apple",
    "banana": "Banana",
    "blackberry": "Blackberry",
    "blueberry": "Blueberry",
    "grapes": "Grapes",
    "pear": "Pear",
    "pineapple": "Pineapple",
    "strawberry": "Strawberry",
    "watermelon": "Watermelon",
}

# Hand-picked, visually verified representative sketch per fruit.
PICKS = {
    "apple": "apple_003352.png",
    "banana": "banana_001264.png",
    "blackberry": "blackberry_000743.png",
    "blueberry": "blueberry_000947.png",
    "grapes": "grapes_002450.png",
    "pear": "pear_004259.png",
    "pineapple": "pineapple_002144.png",
    "strawberry": "strawberry_000091.png",
    "watermelon": "watermelon_001939.png",
}

# Non-fruit Contribute object -> (QuickDraw category, hand-verified sketch
# index). Each index was chosen from a rendered contact sheet of the first
# 60 drawings in that category (scripts/_contact_sheet.py).
QUICKDRAW_SOURCES = {
    "ice-cream": ("ice cream", 6),
    "vegetable": ("carrot", 34),
    "flower": ("flower", 4),
    "car": ("car", 3),
    "house": ("house", 8),
    "tree": ("tree", 1),
    "bird": ("bird", 30),
    "cupcake": ("cake", 0),
    "fish": ("fish", 2),
    "pizza": ("pizza", 0),
    "cake": ("cake", 20),
    "burger": ("hamburger", 5),
    "robot": ("face", 22),
    "kite": ("diamond", 39),
    "sparrow": ("bird", 13),
    "speaker": ("radio", 12),
    "bus": ("bus", 33),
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


def score_sketch(arr: np.ndarray) -> float:
    """Heuristic for a clean, readable sketch: centered, connected, not too dense."""
    ink = arr > 60
    count = int(ink.sum())
    if count < 25:
        return -1.0
    ys, xs = np.where(ink)
    center_pen = abs(ys.mean() - 13.5) + abs(xs.mean() - 13.5)
    density = count / float(arr.size)
    density_pen = abs(density - 0.16)
    conn = (
        np.logical_and(ink[:-1, :], ink[1:, :]).sum()
        + np.logical_and(ink[:, :-1], ink[:, 1:]).sum()
    )
    conn_score = conn / max(1, count)
    border = ink[0, :].sum() + ink[-1, :].sum() + ink[:, 0].sum() + ink[:, -1].sum()
    border_pen = border / max(1, count) * 2.0
    return conn_score - center_pen * 0.04 - density_pen * 0.6 - border_pen


def download_quickdraw(category: str) -> str | None:
    """Download a QuickDraw numpy bitmap if it isn't already cached."""
    os.makedirs(EXTRA_DIR, exist_ok=True)
    fname = category.replace(" ", "_") + ".npy"
    path = os.path.join(EXTRA_DIR, fname)
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    url = BASE_URL + category.replace(" ", "%20") + ".npy"
    print(f"  downloading QuickDraw '{category}' ...")
    try:
        r = requests.get(url, timeout=180)
        if r.status_code != 200:
            print(f"  QuickDraw '{category}' -> HTTP {r.status_code}")
            return None
        with open(path, "wb") as fh:
            fh.write(r.content)
        return path
    except requests.RequestException as exc:
        print(f"  QuickDraw '{category}' failed: {exc}")
        return None


def pick_from_npy(npy_path: str, index: int) -> np.ndarray | None:
    """Return the hand-picked drawing at `index` from a QuickDraw bitmap file."""
    try:
        drawings = np.load(npy_path, mmap_mode="r")
    except (OSError, ValueError):
        return None
    if index >= len(drawings):
        return None
    return drawings[index].reshape(28, 28).astype(np.float32)


def write_art(slug: str, arr: np.ndarray) -> None:
    art = to_clean_art(centre_shift(arr))
    png_path = os.path.join(OUT_DIR, f"{slug}.png")
    webp_path = os.path.join(OUT_DIR, f"{slug}.webp")
    art.save(png_path, optimize=True)
    art.save(webp_path, quality=88, method=6)
    print(f"{slug:12s} ({os.path.getsize(png_path)//1024} KB)")


def main() -> int:
    os.makedirs(OUT_DIR, exist_ok=True)

    # 1. Fruit picks already in FruitSketch_Dataset/<Folder>/.
    for slug, folder in FRUIT_SOURCES.items():
        rel = PICKS.get(slug)
        src = os.path.join(DATASET, folder, rel) if rel else None
        if src and os.path.exists(src):
            with Image.open(src) as im:
                arr = np.asarray(im.convert("L"), dtype=np.float32)
            write_art(slug, arr)
        else:
            print(f"{slug:12s} <- missing pick {rel}, skipped")

    # 2. Non-fruit Contribute objects from QuickDraw bitmaps.
    for slug, (category, index) in QUICKDRAW_SOURCES.items():
        npy = download_quickdraw(category)
        if not npy:
            print(f"{slug:12s} <- QuickDraw '{category}' unavailable, skipped")
            continue
        arr = pick_from_npy(npy, index)
        if arr is None:
            print(f"{slug:12s} <- no usable sketch in '{category}' at #{index}, skipped")
            continue
        write_art(slug, arr)

    return 0


if __name__ == "__main__":
    sys.exit(main())
