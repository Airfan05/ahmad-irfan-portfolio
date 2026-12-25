"""Builds PWA and app icons from the avatar render. Needs Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "icons"
OUT.mkdir(exist_ok=True)
AVATAR = Image.open(ROOT / "assets" / "avatar.webp").convert("RGBA")


def glow_canvas(size, avatar_scale, bottom_pad):
    canvas = Image.new("RGBA", (size, size), (7, 8, 10, 255))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy, r = size * 0.5, size * 0.56, size * 0.46
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 176, 32, 150))
    r2 = size * 0.3
    d.ellipse((cx - r2, cy - r2 * 0.4, cx + r2, cy + r2 * 1.6), fill=(255, 205, 110, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.11))
    canvas.alpha_composite(glow)

    target_h = int(size * avatar_scale)
    target_w = round(AVATAR.width * target_h / AVATAR.height)
    av = AVATAR.resize((target_w, target_h), Image.LANCZOS)
    x = (size - target_w) // 2
    y = size - target_h + bottom_pad
    # Fade the shoulders so the cut-out sits in the icon instead of ending in a hard line.
    mask = Image.new("L", av.size, 255)
    md = ImageDraw.Draw(mask)
    fade = int(target_h * 0.16)
    for i in range(fade):
        a = int(255 * (fade - i) / fade)
        md.line((0, target_h - fade + i, target_w, target_h - fade + i), fill=a)
    av.putalpha(Image.composite(av.getchannel("A"), Image.new("L", av.size, 0), mask))
    canvas.alpha_composite(av, (x, y))
    return canvas.convert("RGB")


def save(img, name, size=None):
    if size:
        img = img.resize((size, size), Image.LANCZOS)
    path = OUT / name
    img.save(path, optimize=True)
    print("wrote", path.name, img.size)


if __name__ == "__main__":
    any_icon = glow_canvas(512, 0.92, -8)
    save(any_icon, "icon-512.png")
    save(any_icon, "icon-192.png", 192)
    save(any_icon, "apple-touch-icon.png", 180)
    save(any_icon, "favicon-32.png", 32)

    maskable = glow_canvas(512, 0.72, 0)
    save(maskable, "maskable-512.png")

    any_icon.save(OUT / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("wrote icon.ico")

    android_res = ROOT / "native" / "android" / "app" / "src" / "main" / "res"
    if android_res.exists():
        for folder, px in [("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)]:
            dest = android_res / f"mipmap-{folder}"
            dest.mkdir(parents=True, exist_ok=True)
            icon = any_icon.resize((px, px), Image.LANCZOS)
            icon.save(dest / "ic_launcher.png", optimize=True)
        print("wrote android mipmaps")
