"""Generate a 1200x630 Open Graph / Twitter social card from the extracted art.

Social platforms do not reliably render SVG og:image, so we render a PNG from
the extracted apple sketch plus the brand colours (no external assets needed).
"""
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "og-image.png")
APPLE = os.path.join(ROOT, "src", "assets", "fruits", "apple.png")

W, H = 1200, 630
BG = (250, 249, 253)
INDIGO = (46, 38, 94)
LAVENDER = (90, 77, 180)
AMBER = (255, 179, 71)


def load_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def main():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    # Soft lavender glow on the right, amber band at the bottom.
    glow = Image.new("RGB", (W, H), BG)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((720, -180, 1500, 640), fill=(233, 228, 252))
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    img = Image.blend(img, glow, 0.75)
    d = ImageDraw.Draw(img)
    d.rectangle((0, H - 14, W, H), fill=AMBER)

    # The extracted apple sketch, sized into the right-hand card.
    apple = Image.open(APPLE).convert("RGBA")
    apple.thumbnail((360, 360), Image.LANCZOS)
    card = (760, 135, 1120, 495)
    d.rounded_rectangle(card, radius=36, fill=(255, 255, 255), outline=(226, 222, 242), width=3)
    img.paste(
        apple,
        (card[0] + (360 - apple.width) // 2, card[1] + (360 - apple.height) // 2),
        apple,
    )

    # Brand pill + wordmark.
    d.rounded_rectangle((72, 70, 320, 118), radius=24, fill=INDIGO)
    d.text((96, 79), "FruitSketch", font=load_font(26, bold=True), fill=(255, 255, 255))

    d.text((72, 164), "Learn to draw fruit", font=load_font(72, bold=True), fill=INDIGO)
    d.text((72, 250), "sketches online", font=load_font(72, bold=True), fill=LAVENDER)

    body = load_font(30)
    d.text((74, 368), "Training, Test and Surprise modes.", font=body, fill=(74, 68, 104))
    d.text((74, 410), "Free, safe, and made for young artists.", font=body, fill=(74, 68, 104))

    d.rounded_rectangle((74, 478, 404, 540), radius=31, fill=LAVENDER)
    d.text((104, 493), "Start sketching free  →", font=load_font(28, bold=True), fill=(255, 255, 255))

    img.save(OUT, optimize=True)
    print("wrote", OUT, os.path.getsize(OUT) // 1024, "KB")


if __name__ == "__main__":
    main()
