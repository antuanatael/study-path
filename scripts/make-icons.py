"""Generates the Study Path app icons (gradient tile + winding path with stops)."""
from PIL import Image, ImageDraw, ImageFilter
import math, os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
S = 2048  # draw large, downsample for crisp edges

def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def base(glyph_scale=1.0):
    im = Image.new("RGB", (S, S))
    c1, c2, c3 = hexc("#4F46E5"), hexc("#8B5CF6"), hexc("#EC4899")
    px = im.load()
    for y in range(S):
        for x in range(0, S):
            t = (x * 0.55 + y * 0.45) / S
            px[x, y] = lerp(c1, c2, t / 0.55) if t < 0.55 else lerp(c2, c3, (t - 0.55) / 0.45)
    # soft highlight
    glow = Image.new("L", (S, S), 0)
    ImageDraw.Draw(glow).ellipse((-S * 0.3, -S * 0.45, S * 0.9, S * 0.55), fill=55)
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
    im = Image.composite(Image.new("RGB", (S, S), (255, 255, 255)), im, glow)

    g = glyph_scale
    cx = cy = S / 2
    def P(x, y): return (cx + (x - 0.5) * S * g, cy + (y - 0.5) * S * g)
    # winding path: cubic bezier S-curve through three stops
    pts = []
    segs = [((0.24, 0.76), (0.24, 0.52), (0.76, 0.62), (0.70, 0.42)), ((0.70, 0.42), (0.66, 0.26), (0.36, 0.36), (0.34, 0.22))]
    for a, b, c, d in segs:
        for i in range(401):
            t = i / 400
            x = (1 - t) ** 3 * a[0] + 3 * (1 - t) ** 2 * t * b[0] + 3 * (1 - t) * t ** 2 * c[0] + t ** 3 * d[0]
            y = (1 - t) ** 3 * a[1] + 3 * (1 - t) ** 2 * t * b[1] + 3 * (1 - t) * t ** 2 * c[1] + t ** 3 * d[1]
            pts.append(P(x, y))
    shadow = Image.new("L", (S, S), 0)
    sd = ImageDraw.Draw(shadow)
    w = int(S * 0.075 * g)
    for x, y in pts:
        sd.ellipse((x - w / 2, y - w / 2 + S * 0.018, x + w / 2, y + w / 2 + S * 0.018), fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(S * 0.02))
    im = Image.composite(Image.new("RGB", (S, S), (40, 10, 90)), im, shadow)
    d = ImageDraw.Draw(im)
    for x, y in pts:
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=(255, 255, 255))
    # stops
    def stop(p, r, fill, ring=(255, 255, 255)):
        x, y = P(*p); r *= S * g
        d.ellipse((x - r, y - r, x + r, y + r), fill=ring)
        r2 = r * 0.68
        d.ellipse((x - r2, y - r2, x + r2, y + r2), fill=fill)
    stop((0.24, 0.76), 0.085, hexc("#22C55E"))
    stop((0.70, 0.42), 0.085, hexc("#F59E0B"))
    # goal: star
    x, y = P(0.34, 0.22); r = S * g * 0.13
    star = [(x + (r if i % 2 == 0 else r * 0.45) * math.sin(math.pi * i / 5), y - (r if i % 2 == 0 else r * 0.45) * math.cos(math.pi * i / 5)) for i in range(10)]
    d.polygon(star, fill=(255, 214, 10))
    # check mark in the first stop
    x, y = P(0.24, 0.76); k = S * g * 0.035
    d.line([(x - k, y), (x - k * 0.25, y + k * 0.8), (x + k * 1.1, y - k * 0.8)], fill=(255, 255, 255), width=int(S * g * 0.022), joint="curve")
    return im

os.makedirs(OUT, exist_ok=True)
full = base(1.0)
for size, name in ((180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png"), (32, "favicon-32.png")):
    full.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name), optimize=True)
base(0.78).resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
print("icons written")
