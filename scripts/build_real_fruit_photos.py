"""Download real, colour fruit photos (Wikimedia Commons) and bundle them as
small square WebP files in src/assets/fruits_photo/<slug>.webp.

Each fruit maps to a hand-verified Commons file title (or a short list of
candidates) so we always get an actual, close-up photo of the fruit rather
than a random search hit (e.g. a mineral or an engraving).

Run:  python scripts/build_real_fruit_photos.py [--force] [--only apple,pear]
"""
import io
import os
import sys
import time

import requests
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "assets", "fruits_photo")
SIZE = 400
HEADERS = {"User-Agent": "FruitSketch/1.0 (educational drawing app; fruit reference photos)"}
API = "https://commons.wikimedia.org/w/api.php"

# slug -> ordered list of Wikimedia Commons file titles to try.
TITLES = {
    "apple": ["File:Red Apple.jpg", "File:Red Apple (3193411185).jpg", "File:Apple-Fruit-Whole.jpg"],
    "banana": ["File:Banana on whitebackground.jpg", "File:Banana single.jpg", "File:Banana-Single.jpg", "File:Banana (1).jpg", "File:Cavendish Banana.jpg"],
    "blackberry": ["File:Blackberries.jpg", "File:Blackberry (Rubus fruticosus).jpg", "File:Ripe blackberries.jpg"],
    "blueberry": ["File:Blueberries.jpg", "File:Blueberry fruit.jpg", "File:Blueberries (Vaccinium corymbosum).jpg"],
    "grapes": ["File:Bunch of purple grapes.jpg", "File:Wine grapes03.jpg", "File:Close up grapes.jpg"],
    "pear": ["File:D'anjou pear.jpg", "File:Pear DS.jpg", "File:Yellow Pear with Leaf.jpg", "File:Four pears.jpg", "File:Pears.jpg"],
    "pineapple": ["File:Pineapple and cross section.jpg", "File:Ananas comosus fruit.jpg", "File:Pineapple.jpg"],
    "strawberry": ["File:Strawberry fruit.jpg", "File:Strawberries.jpg", "File:Fresh strawberry.jpg"],
    "watermelon": ["File:Watermelon slice.jpg", "File:Watermelon.jpg", "File:Watermelon cross BNC.jpg"],
}


def image_url_for_title(title: str):
    """Return (url, page_title) for a Commons file title, or (None, None)."""
    try:
        r = requests.get(
            API,
            params={
                "action": "query", "format": "json", "titles": title,
                "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 800,
            },
            headers=HEADERS,
            timeout=20,
        )
    except requests.RequestException as exc:
        print(f"    API error: {str(exc)[:70]}")
        return None, None
    if r.status_code != 200:
        print(f"    API HTTP {r.status_code}")
        return None, None
    try:
        payload = r.json()
    except ValueError:
        return None, None
    pages = payload.get("query", {}).get("pages", {})
    for page in pages.values():
        if page.get("missing") is not None:
            continue
        ii = (page.get("imageinfo") or [{}])[0]
        url = ii.get("thumburl") or ii.get("url")
        mime = (ii.get("mime") or "").lower()
        if url and mime.startswith("image/") and "svg" not in mime:
            return url, page.get("title")
    return None, None


def is_real_photo(img: Image.Image) -> bool:
    if min(img.size) < 200:
        return False
    rgb = img.convert("RGB").resize((48, 48))
    colors = rgb.getcolors(maxcolors=48 * 48)
    if not colors:
        return False
    distinct = len(colors)
    dominant_ratio = max(c for c, _ in colors) / (48 * 48)
    return distinct >= 14 and dominant_ratio < 0.8


def download(url: str):
    try:
        resp = requests.get(url, headers=HEADERS, timeout=25)
        resp.raise_for_status()
        if len(resp.content) > 10 * 1024 * 1024:
            return None
        with Image.open(io.BytesIO(resp.content)) as img:
            return img.copy()
    except Exception:  # noqa: BLE001
        return None


def save_webp(img: Image.Image, slug: str) -> None:
    path = os.path.join(OUT, f"{slug}.webp")
    img.convert("RGB").save(path, "WEBP", quality=84, method=6)
    print(f"  {slug:11s} {img.size[0]}x{img.size[1]} -> {os.path.getsize(path) // 1024} KB")


def main() -> int:
    os.makedirs(OUT, exist_ok=True)
    args = sys.argv[1:]
    force = "--force" in args
    only = None
    if "--only" in args:
        only = set(args[args.index("--only") + 1].split(","))

    for slug, titles in TITLES.items():
        if only and slug not in only:
            continue
        dest = os.path.join(OUT, f"{slug}.webp")
        if os.path.exists(dest) and not force:
            print(f"  {slug:11s} exists")
            continue
        print(f"{slug}:")
        ok = False
        for title in titles:
            url, real_title = image_url_for_title(title)
            time.sleep(1.5)
            if not url:
                print(f"  miss: {title}")
                continue
            img = download(url)
            if img is None or not is_real_photo(img):
                print(f"  rejected: {title}")
                continue
            save_webp(ImageOps.fit(img, (SIZE, SIZE), method=Image.LANCZOS), slug)
            print(f"    <- {real_title}")
            ok = True
            break
        if not ok:
            print(f"    ❌ no real photo found for {slug}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
