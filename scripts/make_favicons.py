"""Generate PNG favicons + apple-touch-icon from the extracted apple sketch."""
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
APPLE = os.path.join(ROOT, "src", "assets", "fruits", "apple.png")

BG = (255, 213, 107)  # warm amber badge, like the header mark


def make_icon(size: int, pad_ratio: float) -> Image.Image:
    icon = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    # Rounded square background.
    radius = int(size * 0.22)
    bg = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    from PIL import ImageDraw

    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=BG + (255,))
    icon.alpha_composite(bg)

    art = Image.open(APPLE).convert("RGBA")
    inner = int(size * (1 - 2 * pad_ratio))
    art.thumbnail((inner, inner), Image.LANCZOS)
    # Recolour the sketch to deep indigo so it reads on the amber badge.
    r, g, b, a = art.split()
    solid = Image.new("RGBA", art.size, (46, 38, 94, 255))
    solid.putalpha(a)
    art = solid
    icon.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return icon


def main():
    outputs = {
        "favicon-32.png": make_icon(32, 0.12),
        "favicon-192.png": make_icon(192, 0.12),
        "favicon-512.png": make_icon(512, 0.12),
        "apple-touch-icon.png": make_icon(180, 0.12),
    }
    for name, im in outputs.items():
        path = os.path.join(PUBLIC, name)
        im.save(path, optimize=True)
        print("wrote", name, os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    main()
