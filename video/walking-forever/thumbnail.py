"""YouTube thumbnail (1280x720) for 'What If You Kept Walking in One Direction Forever?'"""
import math, os, sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render import C, W, H, S, globe, walker, hx, lc, WHITE, YELLOW, RED, NAVY, NAVY2, gradient

img = Image.new("RGB", (W * S, H * S))
c = C(img)
c.bg(hx("05070f"), hx("16264a"))
c.stars(1, 0.0, NAVY)

# glow + globe
gx, gy, R = 560, 760, 430
for i, a in enumerate((0.10, 0.16, 0.24)):
    c.circ(gx, gy, R + 70 - i * 22, fill=lc(hx("0b1526"), hx("4aa3ff"), a))
globe(c, gx, gy, R, 30, tilt=20)

# yellow trail around the planet
c.d.arc([(gx - R - 28) * S, (gy - R - 28) * S, (gx + R + 28) * S, (gy + R + 28) * S], 185, 355, fill=YELLOW, width=14 * S)

# straight red line into space
x0, y0 = gx, gy - R - 8
x1, y1 = 1880, 70
c.line([(x0, y0), (x1, y1)], hx("ff8fab"), 34)
c.line([(x0, y0), (x1, y1)], RED, 14)
c.arrow(1700, 115, 1880, 70, RED, 14, 60)

walker(c, gx, gy - R - 4, 1.9, 0.9)

# headline
def big(x, y, t, sz, fill, anchor="lm"):
    c.text(x + 6, y + 8, t, sz, hx("000000"), "ExtraBold", anchor)
    c.text(x, y, t, sz, fill, "ExtraBold", anchor, 10, hx("0b0f1a"))

big(1010, 330, "WALK", 175, WHITE)
big(1010, 510, "FOREVER?", 160, YELLOW)
c.rect(1030, 640, 1770, 740, fill=RED, r=24)
c.text(1400, 690, "53,000,000 STEPS", 64, WHITE, "ExtraBold")

out = img.reduce(S).resize((1280, 720), Image.LANCZOS)
out.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "thumbnail.png"))
print("saved thumbnail.png")
