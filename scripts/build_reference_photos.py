"""Build the six real reference photos used by the Contribute studio.

Outputs into src/assets/references/:
  - apple.webp / banana.webp / carrot.webp  (downscaled from the generated JPGs)
  - the remaining real photos are already fetched from the live Openverse refs
    and saved next to them for a consistent, fast-loading set.

Run:  python scripts/build_reference_photos.py
"""
import io
import os
import urllib.request

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "assets", "references")
os.makedirs(OUT, exist_ok=True)

# The 3 generated photos live here as JPG (1024x1024) -> shrink to 480 webp.
GENERATED = ["apple", "banana", "carrot"]

# The 3 extra real photos come from the live dataset reference URLs.
REMOTE = {
    "flower": "https://api.openverse.org/v1/images/0e0fa258-7eac-470d-b516-6fa533c33637/thumb/",
    "fish": "https://api.openverse.org/v1/images/ed2305f0-9a9f-47e1-8607-e2848e676136/thumb/",
    "house": "https://api.openverse.org/v1/images/433cbd80-28d7-4b9f-86e8-f02746226f58/thumb/",
}

SIZE = 480


def save_webp(img: Image.Image, slug: str) -> None:
    img = ImageOps.fit(img.convert("RGB"), (SIZE, SIZE), method=Image.LANCZOS)
    path = os.path.join(OUT, f"{slug}.webp")
    img.save(path, "WEBP", quality=78, method=6)
    print(f"{slug}.webp  {os.path.getsize(path) // 1024} KB")


def main() -> None:
    for slug in GENERATED:
        jpg = os.path.join(OUT, f"{slug}.jpg")
        if not os.path.exists(jpg):
            print(f"missing {jpg}")
            continue
        with Image.open(jpg) as img:
            save_webp(img, slug)

    for slug, url in REMOTE.items():
        dest = os.path.join(OUT, f"{slug}.webp")
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "FruitSketch/1.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            with Image.open(io.BytesIO(data)) as img:
                save_webp(img, slug)
        except Exception as exc:  # noqa: BLE001
            print(f"{slug} FAIL: {str(exc)[:120]}")


if __name__ == "__main__":
    main()
