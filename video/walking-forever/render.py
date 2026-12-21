"""2D animation renderer for 'What If You Kept Walking in One Direction Forever?'

usage: python3 render.py [--preview SECONDS ...] [--workers N] [--out FILE]
Frames are drawn with Pillow at 2x and reduced to 1920x1080 (antialiasing)."""
import argparse, math, os, re, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from timeline import build

W, H, S, FPS = 1920, 1080, 2, 30
FD = "/usr/share/fonts/opentype/inter/"
SCENES, TOTAL = build()

# ---------------------------------------------------------------- helpers
_fc = {}
def font(sz, w="Bold"):
    k = (max(4, int(sz * S)), w)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(FD + f"Inter-{w}.otf", k[0])
    return _fc[k]

def clamp(x, a=0.0, b=1.0): return a if x < a else b if x > b else x
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def eob(x):
    x = clamp(x); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def lerp(a, b, t): return a + (b - a) * t
def lc(c1, c2, t): t = clamp(t); return tuple(int(lerp(a, b, t)) for a, b in zip(c1, c2))
def hx(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

WHITE = (255, 255, 255); BLACK = (0, 0, 0)
YELLOW = hx("ffd166"); ORANGE = hx("f4845f"); RED = hx("ef476f"); GREEN = hx("06d6a0")
NAVY = hx("0b1526"); NAVY2 = hx("1b2b4a"); SKY1 = hx("6cb4ee"); SKY2 = hx("cfe8fb")
GRASS = hx("5aa864"); GRASS2 = hx("478a50"); OCEAN = hx("1f6fb2")

_bg = {}
def gradient(top, bot):
    k = (top, bot)
    if k not in _bg:
        t = np.linspace(0, 1, H * S)[:, None]
        col = (np.array(top)[None, :] * (1 - t) + np.array(bot)[None, :] * t).astype(np.uint8)
        _bg[k] = Image.fromarray(np.repeat(col[:, None, :], 1, 1)).resize((W * S, H * S))
    return _bg[k]

rng0 = np.random.default_rng(3)
STARS = [(rng0.uniform(0, W), rng0.uniform(0, H), rng0.uniform(0.8, 2.6), rng0.uniform(0, 6.28)) for _ in range(260)]


class C:
    def __init__(s, img):
        s.img = img; s.d = ImageDraw.Draw(img)
    def bg(s, top, bot=None):
        s.img.paste(gradient(top, bot or top))
    def rect(s, x0, y0, x1, y1, fill=None, r=0, outline=None, w=0):
        s.d.rounded_rectangle([x0 * S, y0 * S, x1 * S, y1 * S], radius=r * S, fill=fill,
                              outline=outline, width=int(w * S))
    def circ(s, x, y, r, fill=None, outline=None, w=0):
        if r <= 0: return
        s.d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=fill, outline=outline,
                    width=int(w * S))
    def line(s, pts, fill, w, caps=True):
        p = [(x * S, y * S) for x, y in pts]
        s.d.line(p, fill=fill, width=max(1, int(w * S)), joint="curve")
        if caps:
            for x, y in (pts[0], pts[-1]): s.circ(x, y, w / 2, fill=fill)
    def poly(s, pts, fill, outline=None):
        s.d.polygon([(x * S, y * S) for x, y in pts], fill=fill, outline=outline)
    def text(s, x, y, t, sz, fill=WHITE, w="Bold", anchor="mm", stroke=0, sc=BLACK):
        if sz < 2: return
        s.d.text((x * S, y * S), t, font=font(sz, w), fill=fill, anchor=anchor,
                 stroke_width=int(stroke * S), stroke_fill=sc)
    def tw(s, t, sz, w="Bold"):
        return s.d.textlength(t, font=font(sz, w)) / S
    def pop(s, x, y, t, sz, p, fill=WHITE, w="ExtraBold", stroke=0, sc=BLACK, anchor="mm"):
        """text that pops in (p = seconds since cue)"""
        if p <= 0: return
        s.text(x, y, t, sz * eob(p / 0.35), fill, w, anchor, stroke * eob(p / 0.35), sc)
    def card(s, x, y, w_, h_, p, fill=NAVY2, outline=None):
        if p <= 0: return False
        k = eob(p / 0.35)
        s.rect(x - w_ / 2 * k, y - h_ / 2 * k, x + w_ / 2 * k, y + h_ / 2 * k, fill=fill, r=22 * k,
               outline=outline, w=4)
        return k > 0.98
    def stars(s, a, t=0, bg=NAVY):
        if a <= 0: return
        for x, y, r, ph in STARS:
            tw = 0.75 + 0.25 * math.sin(t * 2 + ph)
            s.circ(x, y, r * 0.8, fill=lc(bg, WHITE, a * tw))
    def arrow(s, x0, y0, x1, y1, fill, w=10, head=26):
        a = math.atan2(y1 - y0, x1 - x0)
        bx, by = x1 - head * math.cos(a), y1 - head * math.sin(a)
        s.line([(x0, y0), (bx, by)], fill, w)
        s.poly([(x1, y1), (bx + head * 0.6 * math.sin(a), by - head * 0.6 * math.cos(a)),
                (bx - head * 0.6 * math.sin(a), by + head * 0.6 * math.cos(a))], fill)


# ---------------------------------------------------------------- characters & props
def walker(c, x, y, sc=1.0, ph=0.0, moving=True, flip=False):
    """side-view walker; (x, y) = feet on the ground"""
    f = -1 if flip else 1
    sw = math.sin(ph) if moving else 0.0
    bob = -abs(math.sin(ph)) * 4 * sc if moving else 0
    hip = (x, y - 52 * sc + bob); neck = (x + 3 * sc * f, y - 100 * sc + bob)
    L = 52 * sc
    for k, col in ((-1, hx("2c3e66")), (1, hx("34497a"))):
        a = 0.5 * sw * k
        knee = (hip[0] + L * 0.5 * math.sin(a) * f, hip[1] + L * 0.5 * math.cos(a))
        bend = max(0, -math.cos(ph + (0 if k > 0 else math.pi))) * 0.5 if moving else 0
        foot = (knee[0] + L * 0.5 * math.sin(a - bend) * f, knee[1] + L * 0.5 * math.cos(a - bend))
        c.line([hip, knee, foot], col, 13 * sc)
        c.line([foot, (foot[0] + 12 * sc * f, foot[1])], hx("222222"), 10 * sc)
    # backpack
    c.rect(x - 26 * sc * f if f > 0 else x + 8 * sc, y - 98 * sc + bob, x - 6 * sc * f if f > 0 else x + 26 * sc,
           y - 62 * sc + bob, fill=hx("8d5a3b"), r=6 * sc)
    c.line([hip, neck], ORANGE, 24 * sc)
    sh = (neck[0], neck[1] + 8 * sc)
    for k, col in ((1, hx("e8704a")),):
        a = -0.55 * sw
        el = (sh[0] + 22 * sc * math.sin(a) * f, sh[1] + 22 * sc * math.cos(a))
        hand = (el[0] + 20 * sc * math.sin(a + 0.4) * f, el[1] + 20 * sc * math.cos(a + 0.4))
        c.line([sh, el, hand], col, 10 * sc)
        c.circ(*hand, 6 * sc, fill=hx("f6c9a0"))
    hd = (neck[0] + 2 * sc * f, neck[1] - 22 * sc)
    c.circ(*hd, 20 * sc, fill=hx("f6c9a0"))
    c.d.chord([(hd[0] - 21 * sc) * S, (hd[1] - 22 * sc) * S, (hd[0] + 21 * sc) * S, (hd[1] + 14 * sc) * S],
              180 if f > 0 else 180, 360, fill=hx("3b2a20"))
    c.circ(hd[0] + 9 * sc * f, hd[1] + 2 * sc, 3 * sc, fill=hx("222222"))


def house(c, x, gy, door_open=0.0, sc=1.0):
    w, h = 300 * sc, 210 * sc
    c.rect(x - w / 2, gy - h, x + w / 2, gy, fill=hx("e9c46a"))
    c.poly([(x - w / 2 - 25 * sc, gy - h), (x, gy - h - 130 * sc), (x + w / 2 + 25 * sc, gy - h)], hx("c0504d"))
    c.rect(x + 50 * sc, gy - h - 110 * sc, x + 85 * sc, gy - h - 40 * sc, fill=hx("8c3b39"))
    for wx in (x - 95 * sc,):
        c.rect(wx - 40 * sc, gy - h + 45 * sc, wx + 40 * sc, gy - h + 115 * sc, fill=hx("fff3b0"), outline=hx("8d5a3b"), w=6 * sc)
    dx0, dx1 = x + 20 * sc, x + 110 * sc
    c.rect(dx0, gy - 150 * sc, dx1, gy, fill=hx("2b2d42"))
    dw = (dx1 - dx0) * (1 - 0.85 * ease(door_open))
    c.rect(dx0, gy - 150 * sc, dx0 + dw, gy, fill=hx("8d5a3b"))
    c.circ(dx0 + dw - 12 * sc, gy - 75 * sc, 5 * sc, fill=YELLOW)


def tree(c, x, gy, sc=1.0, col=None):
    c.rect(x - 9 * sc, gy - 90 * sc, x + 9 * sc, gy, fill=hx("7a5236"))
    col = col or hx("2f7d4a")
    c.circ(x, gy - 120 * sc, 55 * sc, fill=col)
    c.circ(x - 30 * sc, gy - 95 * sc, 38 * sc, fill=col)
    c.circ(x + 30 * sc, gy - 95 * sc, 38 * sc, fill=col)


def side_world(c, cam, gy=800, sky=(SKY1, SKY2)):
    c.bg(*sky)
    for i in range(-2, 14):  # far hills
        hxp = (i * 380 - cam * 0.3) % (380 * 14) - 380
        c.circ(hxp, gy + 140, 300, fill=hx("8cc58f"))
    for i in range(5):  # clouds
        cx = (i * 520 + 200 - cam * 0.12) % 2600 - 300
        cy = 150 + (i * 73) % 160
        for dx, r in ((-50, 40), (0, 58), (55, 42)):
            c.circ(cx + dx, cy, r, fill=WHITE)
    c.rect(0, gy, W, H, fill=GRASS)
    c.rect(0, gy, W, gy + 14, fill=GRASS2)
    for i in range(0, 80):
        wx = 950 + i * 430 + (i * 137) % 160
        sx = wx - cam
        if -120 < sx < W + 120:
            tree(c, sx, gy, 0.9 + 0.25 * ((i * 53) % 7) / 7)


# ---------------------------------------------------------------- globe
_rng = np.random.default_rng(11)
_lat = np.radians(np.linspace(89.75, -89.75, 360)); _lon = np.radians(np.linspace(-180, 180, 720, endpoint=False))
_LON, _LAT = np.meshgrid(_lon, _lat)
_P = np.stack([np.cos(_LAT) * np.cos(_LON), np.cos(_LAT) * np.sin(_LON), np.sin(_LAT)], -1)
_field = np.zeros(_LAT.shape)
for _ in range(70):
    v = _rng.normal(size=3); v /= np.linalg.norm(v)
    sig = _rng.uniform(0.12, 0.42)
    _field += _rng.uniform(0.4, 1.0) * np.exp(-((_P - v) ** 2).sum(-1) / sig ** 2)
LAND = _field > np.quantile(_field, 0.71)
ICE = np.abs(np.degrees(_LAT)) > 74
_grid = {}


def globe(c, cx, cy, R, rot, tilt=18, equator=False, trail=None, marker=None, alpha=1.0):
    """orthographic globe. rot/marker/trail in degrees of longitude."""
    Rp = int(R * S)
    if Rp < 4: return
    if Rp not in _grid:
        ys, xs = np.mgrid[0:2 * Rp, 0:2 * Rp]
        nx = (xs - Rp + 0.5) / Rp; ny = (ys - Rp + 0.5) / Rp
        rr = nx * nx + ny * ny
        nz = np.sqrt(np.clip(1 - rr, 0, 1))
        a = np.clip((1 - np.sqrt(rr)) * Rp / 1.5, 0, 1)
        _grid[Rp] = (nx, -ny, nz, a)
    X, Y, Z, A = _grid[Rp]
    t = math.radians(tilt)
    Yp = Y * math.cos(t) - Z * math.sin(t)
    Zp = Y * math.sin(t) + Z * math.cos(t)
    lat = np.arcsin(np.clip(Yp, -1, 1))
    lon = np.arctan2(X, Zp) + math.radians(rot)
    li = np.clip(((math.pi / 2 - lat) / math.pi * 360).astype(int), 0, 359)
    lo = (((lon + math.pi) % (2 * math.pi)) / (2 * math.pi) * 720).astype(int) % 720
    land = LAND[li, lo]; ice = ICE[li, lo]
    rgb = np.empty(X.shape + (3,), np.float32)
    rgb[:] = OCEAN
    rgb[land] = hx("4caf6e")
    rgb[ice] = hx("eef6ff")
    latd = np.degrees(lat); lond = (np.degrees(lon) + 180) % 360 - 180
    if equator:
        rgb[np.abs(latd) < 1.1] = RED
    if trail is not None:
        a0, a1 = trail  # degrees, walking west means decreasing longitude
        lo_, hi_ = min(a0, a1), max(a0, a1)
        d = (lond - lo_) % 360
        on = (np.abs(latd) < 1.6) & (d <= (hi_ - lo_))
        rgb[on] = YELLOW
    shade = (0.55 + 0.45 * Z)[..., None]
    rgb = (rgb * shade).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(rgb)
    mask = Image.fromarray((A * 255 * alpha).astype(np.uint8))
    c.circ(cx, cy, R + 10, fill=lc(NAVY, hx("4aa3ff"), 0.35 * alpha))
    c.img.paste(img, (int(cx * S) - Rp, int(cy * S) - Rp), mask)
    if marker is not None:
        p = globe_point(cx, cy, R, rot, tilt, 0, marker)
        if p: c.circ(p[0], p[1], 12, fill=WHITE); c.circ(p[0], p[1], 7, fill=ORANGE)


def globe_point(cx, cy, R, rot, tilt, lat, lon):
    lat, lr = math.radians(lat), math.radians(lon - rot)
    X = math.cos(lat) * math.sin(lr); Yp = math.sin(lat); Zp = math.cos(lat) * math.cos(lr)
    t = math.radians(tilt)
    Y = Yp * math.cos(t) + Zp * math.sin(t); Z = -Yp * math.sin(t) + Zp * math.cos(t)
    if Z < 0: return None
    return cx + X * R, cy - Y * R


# ---------------------------------------------------------------- icons
def shoe(c, x, y, sc=1.0, col=RED):
    c.rect(x - 30 * sc, y - 22 * sc, x + 6 * sc, y, fill=col, r=8 * sc)
    c.rect(x - 30 * sc, y - 12 * sc, x + 32 * sc, y, fill=col, r=8 * sc)
    c.rect(x - 32 * sc, y - 4 * sc, x + 34 * sc, y + 4 * sc, fill=WHITE, r=4 * sc)


def plate(c, x, y, sc=1.0):
    c.circ(x, y, 26 * sc, fill=hx("e6e6e6")); c.circ(x, y, 18 * sc, fill=WHITE)
    c.circ(x, y, 10 * sc, fill=ORANGE)


def ship(c, x, y, sc=1.0, t=0.0):
    rock = math.sin(t * 1.6) * 4 * sc
    c.poly([(x - 170 * sc, y - 40 * sc + rock), (x + 170 * sc, y - 40 * sc - rock), (x + 120 * sc, y + 20 * sc),
            (x - 120 * sc, y + 20 * sc)], hx("7a4b2a"))
    c.rect(x - 150 * sc, y - 52 * sc, x + 150 * sc, y - 40 * sc, fill=hx("5b3720"))
    for mx, mh in ((-80, 220), (10, 270), (95, 200)):
        c.line([(x + mx * sc, y - 45 * sc), (x + mx * sc, y - (45 + mh) * sc)], hx("4a2f1c"), 9 * sc, caps=False)
        for k, frac in enumerate((0.25, 0.6)):
            sy = y - (45 + mh * (frac + 0.3)) * sc
            sw = (70 - k * 12) * sc
            c.poly([(x + mx * sc - sw, sy), (x + mx * sc + sw, sy), (x + mx * sc + sw * 0.85, sy + 70 * sc),
                    (x + mx * sc - sw * 0.85, sy + 70 * sc)], hx("f4ecd8"))
    c.poly([(x + 10 * sc, y - 315 * sc), (x + 60 * sc, y - 300 * sc), (x + 10 * sc, y - 285 * sc)], RED)


def waves(c, y, t, col1=hx("1d5f99"), col2=hx("2a7bc0"), amp=14):
    for k, col in ((0, col1), (1, col2)):
        pts = [(x, y + k * 40 + amp * math.sin(x / 90 + t * 2 + k)) for x in range(0, W + 41, 40)]
        c.poly(pts + [(W, H), (0, H)], col)


def compass(c, x, y, r, ang):
    c.circ(x, y, r + 14, fill=hx("c9a227")); c.circ(x, y, r, fill=hx("fbf6e9"))
    for i, l in enumerate("NESW"):
        a = math.radians(i * 90 - 90)
        c.text(x + math.cos(a) * r * 0.78, y + math.sin(a) * r * 0.78, l, r * 0.2, hx("333333"))
    for i in range(24):
        a = math.radians(i * 15)
        c.line([(x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9), (x + math.cos(a) * r * 0.97, y + math.sin(a) * r * 0.97)],
               hx("777777"), 3, caps=False)
    a = math.radians(ang - 90)
    px, py = math.cos(a), math.sin(a)
    c.poly([(x + px * r * 0.62, y + py * r * 0.62), (x - py * r * 0.09, y + px * r * 0.09), (x + py * r * 0.09, y - px * r * 0.09)], RED)
    c.poly([(x - px * r * 0.62, y - py * r * 0.62), (x - py * r * 0.09, y + px * r * 0.09), (x + py * r * 0.09, y - px * r * 0.09)], hx("555555"))
    c.circ(x, y, r * 0.06, fill=hx("333333"))


# ---------------------------------------------------------------- scenes
def s01(c, t, D, q):
    tw = q("And")
    cam = max(0, t - tw) * 240
    side_world(c, cam)
    house(c, 380 - cam, 800, door_open=clamp(t / 0.6))
    if t < 0.7:
        pass
    elif t < 2.0:
        x = lerp(450, 780, ease((t - 0.7) / 1.3)); walker(c, x, 800, 1.5, t * 9)
    elif t < tw:
        walker(c, 780, 800, 1.5, 0, moving=False)
        p = t - q("pick")
        if p > 0:
            for i, ang in enumerate((0, 90, 180, 270)):
                a = math.radians(ang); k = eob((p - i * 0.08) / 0.3)
                if k <= 0: continue
                hl = ang == 0 and t > q("direction") + 0.2
                col = YELLOW if hl else WHITE
                cx, cy = 780, 680
                c.arrow(cx + math.cos(a) * 110 * k, cy - math.sin(a) * 110 * k,
                        cx + math.cos(a) * 190 * k, cy - math.sin(a) * 190 * k, col, 12, 34)
    else:
        walker(c, 780, 800, 1.5, t * 9)
        c.arrow(900, 690, 1060, 690, YELLOW, 12, 34)
    c.pop(W / 2, 150, "WHAT IF YOU NEVER TURNED?", 84, t - tw, WHITE, stroke=6, sc=NAVY)
    p = t - q("twist")
    if p > 0:
        c.card(W / 2, 330, 980, 130, p, fill=RED)
        if p > 0.3: c.text(W / 2, 330, "CAN YOU EVEN WALK STRAIGHT?", 56, WHITE, "ExtraBold")


_rngt = np.random.default_rng(5)
TREES_TOP = [(float(_rngt.uniform(0, W)), float(_rngt.uniform(0, H)), float(_rngt.uniform(18, 40))) for _ in range(85)]


def _spiral():
    pts, x, y, h, s = [], 230.0, 600.0, -0.08, 0.0
    while s < 2900:
        k = 0 if s < 420 else min(1 / 120, (s - 420) / 400 / 120)
        h += k * 3 + 0.0025 * math.sin(s / 60)
        x += 3 * math.cos(h); y += 3 * math.sin(h); s += 3
        pts.append((x, y, h))
    return pts
SPIRAL = _spiral()


def s02(c, t, D, q):
    c.bg(hx("4d8f5f"), hx("3d7a50"))
    for x, y, r in TREES_TOP:
        if abs(x - 900) < 260 and abs(y - 470) < 260: continue
        c.circ(x + 6, y + 8, r, fill=hx("2d5c3a")); c.circ(x, y, r, fill=hx("2a6e3f")); c.circ(x - r * .3, y - r * .3, r * .45, fill=hx("3b8a52"))
    c.pop(70, 115, "FOREST · DESERT  —  2009 STUDY", 34, t, YELLOW, anchor="lm")
    end = q("Your") - 0.2
    n = int(len(SPIRAL) * ease(clamp((t - 0.6) / (end - 0.6))))
    n = max(n, 2)
    c.line([(p[0], p[1]) for p in SPIRAL[:n]], hx("f1faee"), 7)
    x, y, h = SPIRAL[n - 1]
    c.circ(x, y, 22, fill=ORANGE); c.circ(x + math.cos(h) * 10, y + math.sin(h) * 10, 12, fill=hx("f6c9a0"))
    p = t - q("twenty")
    if p > 0:
        xe, ye, he = SPIRAL[-1]
        cx, cy = xe - 120 * math.sin(he), ye + 120 * math.cos(he)
        k = ease(p / 0.5)
        c.line([(cx - 120 * k, cy), (cx + 120 * k, cy)], YELLOW, 6)
        c.pop(cx, cy - 34, "≈ 20 m", 46, p - 0.3, YELLOW, stroke=5, sc=NAVY)
    p = t - q("Your")
    if p > 0 and t < q("compass") + 0.2:
        c.card(W / 2, 150, 1150, 120, p, fill=RED)
        if p > .3: c.text(W / 2, 150, "YOUR BODY CAN'T WALK STRAIGHT", 58, WHITE, "ExtraBold")
    p = t - q("compass")
    if p > 0:
        k = eob(p / 0.4)
        c.rect(0, 0, W, H, fill=None)
        compass(c, W / 2, 470, 230 * k, 90 + 140 * math.exp(-2.5 * p) * math.cos(7 * p))
        c.pop(W / 2, 830, "HEADING: EAST. FOREVER.", 64, t - q("start"), YELLOW, stroke=6, sc=NAVY)


def s03(c, t, D, q):
    tb = q("But") - 0.1
    if t < tb:
        cam = t * 240
        side_world(c, cam)
        walker(c, 640, 800, 1.5, t * 9)
        c.card(1420, 300, 640, 420, t - q("five") + 0.2, fill=NAVY2)
        if t > q("five") + 0.1:
            c.pop(1420, 170, "5 km / h", 70, t - q("five"), YELLOW)
            c.pop(1420, 270, "×  8 hours", 56, t - q("After"), WHITE)
            c.pop(1420, 380, "= 40 km", 86, t - q("forty"), GREEN)
        c.pop(1260, 560, "FEET: OUCH", 46, t - q("feet"), RED, stroke=5, sc=NAVY)
        c.pop(1600, 560, "SHOES: FINE", 46, t - q("shoes"), GREEN, stroke=5, sc=NAVY)
    else:
        lt = t - tb
        c.bg(NAVY, NAVY2); c.stars(1, t)
        prog = 40 / 40075
        globe(c, 1350, 520, 330, -30 + lt * 10, trail=(0, -360 * prog * 6))
        c.pop(140, 200, "EARTH'S CIRCUMFERENCE", 40, t - q("circumference"), SKY2, w="Bold", anchor="lm")
        if t > q("circumference"):
            v = int(40075 * ease((t - q("circumference")) / 1.4))
            c.text(140, 290, f"{v:,} km", 96, WHITE, "ExtraBold", "lm")
        p = t - q("three")
        if p > 0:
            c.pop(140, 470, "NONSTOP:", 40, p, SKY2, w="Bold", anchor="lm")
            c.pop(140, 550, "334 DAYS", 92, p - 0.2, YELLOW, anchor="lm")
        p = t - q("Nearly")
        if p > 0:
            c.pop(140, 700, "8 HOURS A DAY:", 40, p - 0.6, SKY2, w="Bold", anchor="lm")
            c.pop(140, 780, "≈ 3 YEARS", 92, p - 0.4, ORANGE, anchor="lm")


def s04(c, t, D, q):
    c.bg(NAVY, NAVY2)
    tA, tC = q("A"), q("burn") - 0.3
    # footprints along the bottom
    for i in range(18):
        x = (i * 120 + t * 160) % (W + 240) - 120
        y = 960 + (18 if i % 2 else -18)
        c.d.ellipse([(x - 22) * S, (y - 11) * S, (x + 22) * S, (y + 11) * S], fill=hx("2c3e66"))
    if t < tA:
        v = int(53_000_000 * ease((t - 0.4) / 2.6))
        c.text(W / 2, 430, f"{v:,}", 170, WHITE, "ExtraBold")
        c.pop(W / 2, 600, "STEPS", 80, t - 0.5, YELLOW)
    elif t < tC:
        lt = t - tA
        c.pop(W / 2, 140, "1 PAIR OF SHOES ≈ 600 km", 54, lt, SKY2, w="Bold")
        n = int(65 * ease((lt - 0.3) / 4.5))
        for i in range(n):
            r, col = divmod(i, 13)
            shoe(c, 330 + col * 105, 290 + r * 100, 1.35, [RED, ORANGE, YELLOW, GREEN, hx("4aa3ff")][r])
        c.pop(W / 2, 850, f"{max(n,1)} PAIRS", 100, lt - 0.3, WHITE)
    else:
        lt = t - tC
        v = int(2_000_000 * ease(lt / 2.2))
        c.text(W / 2, 330, f"{v:,} kcal", 140, WHITE, "ExtraBold")
        c.pop(W / 2, 470, "EXTRA CALORIES BURNED", 50, lt - 0.2, SKY2, w="Bold")
        p = t - q("thousand")
        if p > 0:
            for i in range(int(min(14, p * 12))):
                plate(c, 330 + i * 97, 640, 1.2)
            c.pop(W / 2, 800, "≈ 1,000 DAYS OF FOOD", 80, p, YELLOW)


def s05(c, t, D, q):
    c.bg(NAVY, NAVY2); c.stars(1, t)
    tb = q("boat")
    k = ease((t - tb + 0.4) / 1.0)
    cy, R = lerp(520, 380, k), lerp(340, 250, k)
    globe(c, W / 2, cy, R, 15 * t, equator=t > q("equator"))
    p = t - q("Seventy")
    if p > 0:
        cx, cyy = 330, 470
        c.circ(cx, cyy, 130 * eob(p / .4), fill=hx("4caf6e"))
        if p > .2:
            ang = 360 * 0.71 * ease((p - .2) / .8)
            c.d.pieslice([(cx - 130) * S, (cyy - 130) * S, (cx + 130) * S, (cyy + 130) * S], -90, -90 + ang, fill=OCEAN)
        c.pop(cx, 680, "71% OCEAN", 64, p - .3, WHITE)
    p = t - q("eighty")
    if p > 0:
        c.pop(1590, 430, "ALONG THE", 44, p, SKY2, w="Bold")
        c.pop(1590, 490, "EQUATOR:", 44, p, SKY2, w="Bold")
        c.pop(1590, 590, "~80% WATER", 72, p - .2, RED)
    p = t - tb + 0.4
    if p > 0:
        wy = lerp(H + 40, 800, ease(p / 0.8))
        bx = lerp(-200, 1250, clamp((t - tb) / (D - (tb + 0.4))))
        c.poly([(bx - 110, wy - 20), (bx + 120, wy - 20), (bx + 80, wy + 30), (bx - 80, wy + 30)], hx("8d5a3b"))
        c.line([(bx - 10, wy - 20), (bx - 10, wy - 190)], hx("4a2f1c"), 8, caps=False)
        c.poly([(bx - 5, wy - 185), (bx + 95, wy - 40), (bx - 5, wy - 40)], hx("f4ecd8"))
        walker(c, bx - 60, wy - 20, 0.85, 0, moving=False)
        waves(c, wy + 5, t)


def s06(c, t, D, q):
    tb = q("This") - 0.1
    if t < tb:
        c.bg(NAVY, NAVY2); c.stars(1, t)
        prog = ease(clamp((t - 0.3) / (q("diary") - 0.3)))
        lon = 20 - 360 * prog
        globe(c, W / 2, 470, 330, lon + 10, trail=(20, lon) if prog > 0.002 else None, marker=lon)
        c.pop(W / 2, 75, "← WALKING WEST", 52, t - q("west"), YELLOW)
        p = t - q("diary")
        if p > 0:
            c.card(560, 920, 640, 150, p, fill=hx("2c3e66"))
            c.card(1360, 920, 640, 150, p - 0.3, fill=hx("2c3e66"))
            if p > .35:
                c.text(560, 885, "YOUR DIARY", 34, SKY2); c.text(560, 945, "WEDNESDAY", 60, YELLOW, "ExtraBold")
            if p > .65:
                c.text(1360, 885, "EVERYONE ELSE", 34, SKY2); c.text(1360, 945, "THURSDAY", 60, RED, "ExtraBold")
    else:
        lt = t - tb
        c.bg(hx("f6b26b"), hx("fde2c2"))
        c.circ(1500, 300, 110, fill=hx("fff3d6"))
        ship(c, lerp(520, 760, lt / (D - tb)), 760, 1.25, t)
        waves(c, 780, t)
        c.pop(1450, 160, "1522", 150, lt, hx("5b3720"))
        c.pop(1450, 270, "MAGELLAN'S EXPEDITION", 44, t - q("Magellan's"), hx("5b3720"))
        c.pop(1450, 325, "SAILS HOME", 44, t - q("Magellan's") - 0.2, hx("5b3720"))
        p = t - q("log")
        if p > 0:
            if c.card(1380, 520, 720, 110, p, fill=hx("f4ecd8"), outline=hx("8d5a3b")):
                c.text(1380, 520, "SHIP'S LOG:  WED, JULY 9", 44, hx("5b3720"), "ExtraBold")
        p = t - q("full")
        if p > 0:
            if c.card(1380, 660, 720, 110, p, fill=RED):
                c.text(1380, 660, "ON LAND:  THU, JULY 10", 44, WHITE, "ExtraBold")


def s07(c, t, D, q):
    tb = q("then") - 0.1
    if t < tb:
        c.bg(NAVY, NAVY2)
        walker(c, 420, 760, 2.4, t * 8)
        c.rect(0, 760, W, H, fill=hx("2c3e66"))
        c.pop(1250, 230, "DAVE KUNST", 110, t - q("Dave"), WHITE)
        c.pop(1250, 330, "FIRST VERIFIED WALK AROUND THE WORLD", 36, t - q("verified"), SKY2, w="Bold")
        c.pop(1250, 410, "1970 – 1974", 60, t - q("1970s,"), YELLOW)
        c.pop(1050, 600, "4 YEARS", 76, t - q("four"), ORANGE)
        c.pop(1050, 690, "~20 MILLION STEPS", 52, t - q("twenty"), GREEN)
    else:
        lt = t - tb
        side_world(c, 2000 - lt * 120)
        arrive = q("exactly") - tb
        house(c, 1450, 800, door_open=clamp((lt - arrive) / 0.6))
        x = lerp(200, 1320, ease(lt / arrive))
        walker(c, x, 800, 1.5, lt * 9, moving=lt < arrive)
        c.pop(W / 2, 170, "HOME. AGAIN.", 110, t - q("Again."), WHITE, stroke=7, sc=NAVY)


def earth_arc(c, cy_top, R=2600, cx=W / 2):
    c.circ(cx, cy_top + R, R + 30, fill=lc(SKY1, hx("bfe3ff"), .5))
    c.circ(cx, cy_top + R, R, fill=GRASS)
    c.circ(cx, cy_top + R + 18, R, fill=GRASS2)


def s08(c, t, D, q):
    c.bg(hx("2b4a7a"), hx("f4a261"))
    gy = 620
    earth_arc(c, gy)
    walker(c, W / 2, gy, 1.2, 0, moving=False)
    p = t - q("curve")
    if p > 0:
        R = 2600; k = ease(p / 1.2)
        pts = []
        for i in range(61):
            a = math.radians(-14 + 28 * i / 60 * k)
            pts.append((W / 2 + R * math.sin(a), gy + R - R * math.cos(a)))
        if len(pts) > 1: c.line(pts, YELLOW, 10)
        c.pop(1450, 830, "FOLLOW THE CURVE?", 56, p, YELLOW, stroke=5, sc=NAVY)
    p = t - q("laser")
    if p > 0:
        k = ease(p / 0.7)
        c.line([(W / 2, gy - 3), (W / 2 + 1100 * k, gy - 3)], hx("ff8fab"), 22)
        c.line([(W / 2, gy - 3), (W / 2 + 1100 * k, gy - 3)], RED, 9)
        c.pop(1440, 470, "OR TRULY STRAIGHT?", 64, p - 0.3, WHITE, stroke=6, sc=RED)
    c.pop(W / 2, 150, "WAS THAT ACTUALLY STRAIGHT?", 76, t - q("Was"), WHITE, stroke=6, sc=NAVY)


def s09(c, t, D, q):
    cues = [q("one"), q("ten"), q("hundred"), q("thousand")]
    drops = [0, 6, 30, 140, 520]
    st = 0.0
    for i, cu in enumerate(cues):
        st += ease((t - cu) / 1.6)
    i0 = int(min(st, 3.999)); f = st - i0
    drop = lerp(drops[i0], drops[i0 + 1], f) if st < 4 else drops[4]
    dark = clamp(st - 3)
    top = lc(SKY1, hx("02040a"), dark); bot = lc(SKY2, hx("0b1526"), dark)
    c.bg(top, bot); c.stars(dark, t, bot)
    ly = 430
    R = 2200 if st < 3.5 else lerp(2200, 900, ease((st - 3.5) * 2))
    earth_arc(c, ly + 14 + drop, R)
    if 2.3 < st < 3.6:
        a = clamp(1 - abs(st - 3) * 1.6)
        hgt = drop - 4
        bx = 560
        if a > 0 and hgt > 20:
            col = lc(lc(top, bot, .5), hx("37474f"), a)
            c.rect(bx - 26, ly + 14 + drop - hgt, bx + 26, ly + 14 + drop, fill=col)
            c.poly([(bx - 8, ly + 14 + drop - hgt), (bx, ly + 14 + drop - hgt - 40), (bx + 8, ly + 14 + drop - hgt)], col)
            c.pop(bx + 60, ly + 80, "TALLEST BUILDING ≈ 828 m", 34, (st - 2.6) * 2, lc(top, WHITE, a), anchor="lm")
    c.line([(0, ly + 6), (W, ly + 6)], hx("ff8fab"), 18, caps=False)
    c.line([(0, ly + 6), (W, ly + 6)], RED, 7, caps=False)
    walker(c, 700, ly, 1.1, t * 8)
    if drop > 2:
        c.line([(760, ly + 20), (760, ly + 10 + drop)], YELLOW, 5)
    rows = [("1 km", "8 cm below"), ("10 km", "8 m below"), ("100 km", "785 m up"), ("1,000 km", "78 km up")]
    for i, (a, b) in enumerate(rows):
        p = t - cues[i]
        if p > 0:
            y = 560 + i * 105 if i < 3 else 875
            if i < 3 and st >= 3.5:
                continue
            c.card(1460, y, 700, 90, p, fill=NAVY2)
            if p > .3:
                c.text(1150, y, a, 46, WHITE, "ExtraBold", "lm"); c.text(1770, y, b, 46, YELLOW, "ExtraBold", "rm")
    c.pop(W / 2, 140, "YOU'VE WALKED INTO SPACE", 84, t - q("walked"), WHITE, stroke=6, sc=RED)


def s10(c, t, D, q):
    c.bg(NAVY, NAVY2); c.stars(1, t)
    gx, gy, R = 560, 500, 230
    p = t - q("Follow")
    if p > 0:
        k = ease(p / 1.2)
        c.d.arc([(gx - R - 45) * S, (gy - R - 45) * S, (gx + R + 45) * S, (gy + R + 45) * S], -90, -90 + 360 * k,
                fill=GREEN, width=10 * S)
    globe(c, gx, gy, R, 12 * t)
    walker(c, gx, gy - R - 2, 0.55, t * 9)
    if p > 0:
        c.pop(gx, gy + R + 95, "FOLLOW THE PLANET → HOME", 44, p - .3, GREEN)
    p = t - q("truly")
    if p > 0:
        k = ease(p / 1.0)
        x0, y0 = gx, gy - R - 30; x1, y1 = lerp(x0, 1880, k), lerp(y0, 60, k)
        c.line([(x0, y0), (x1, y1)], RED, 9)
        c.pop(1350, 470, "WALK STRAIGHT →", 48, p - .3, RED)
        c.pop(1350, 530, "NEVER COME BACK", 48, p - .45, RED)
    p = t - q("Which")
    if p > 0 and t < q("subscribe,"):
        c.card(W / 2, 110, 1150, 120, p, fill=YELLOW)
        if p > .3: c.text(W / 2, 110, "WHICH WAY WOULD YOU WALK?", 62, NAVY, "ExtraBold")
    p = t - q("subscribe,")
    if p > 0:
        if c.card(1350, 760, 520, 120, p, fill=hx("ff0033")):
            c.text(1350, 760, "SUBSCRIBE", 60, WHITE, "ExtraBold")
    p = t - q("sleeping.")
    if p > 0:
        c.card(W / 2, 110, 1250, 120, p, fill=NAVY2, outline=YELLOW)
        if p > .3: c.text(W / 2, 110, "NEXT: WHAT IF YOU NEVER SLEPT AGAIN?", 52, WHITE, "ExtraBold")


FUNCS = dict(s01=s01, s02=s02, s03=s03, s04=s04, s05=s05, s06=s06, s07=s07, s08=s08, s09=s09, s10=s10)


# ---------------------------------------------------------------- captions
def norm(w): return re.sub(r"[^a-z0-9']", "", w.lower())


def make_cue(words):
    def q(key, n=1):
        k = norm(key); seen = 0
        for w, s in words:
            if norm(w) == k or (norm(w).startswith(k) and len(k) >= 4):
                seen += 1
                if seen == n: return s
        raise KeyError(key)
    return q


def chunks(words, maxw=7):
    out, cur = [], []
    for i, (w, s) in enumerate(words):
        cur.append(i)
        if len(cur) >= maxw or w[-1] in ".?!" or (w[-1] == "," and len(cur) >= 4):
            out.append(cur); cur = []
    if cur: out.append(cur)
    return out


def captions(c, words, t):
    for ch in chunks(words):
        st = words[ch[0]][1] - 0.05
        nxt = ch[-1] + 1
        en = words[nxt][1] - 0.05 if nxt < len(words) else words[ch[-1]][1] + 1.2
        if st <= t < en:
            sz = 50
            parts = [words[i][0] for i in ch]
            widths = [c.tw(p_ + " ", sz, "ExtraBold") for p_ in parts]
            x = W / 2 - sum(widths) / 2
            for i, p_, wdt in zip(ch, parts, widths):
                cur = words[i][1] <= t and (i + 1 >= len(words) or t < words[i + 1][1])
                c.text(x, 1000, p_, sz, YELLOW if cur else WHITE, "ExtraBold", "lm", 6, hx("10141c"))
                x += wdt
            return


# ---------------------------------------------------------------- frame
def scene_at(t):
    for s in SCENES:
        if t < s["start"] + s["dur"]:
            return s
    return SCENES[-1]


_cues = {s["id"]: make_cue(s["words"]) for s in SCENES}


def frame(t):
    sc = scene_at(t)
    lt = t - sc["start"]
    img = Image.new("RGB", (W * S, H * S))
    c = C(img)
    FUNCS[sc["id"]](c, lt, sc["dur"], _cues[sc["id"]])
    captions(c, sc["words"], lt)
    c.text(40, 40, "INFINITE WHATIF", 26, lc(WHITE, NAVY, 0.25), "ExtraBold", "lt", 3, hx("10141c"))
    out = img.reduce(S)
    fade = min(1.0, lt / 0.25, (sc["dur"] - lt) / 0.2)
    if fade < 1:
        a = np.asarray(out, dtype=np.float32) * max(0.0, fade)
        out = Image.fromarray(a.astype(np.uint8))
    return out


def render_chunk(args):
    i0, i1, path = args
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                          "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
    for i in range(i0, i1):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait()
    return path


# ---------------------------------------------------------------- audio
SR = 44100


def music(n):
    t = np.arange(n) / SR
    chords = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]  # Am F C G
    out = np.zeros(n, np.float32)
    seg = 4.0
    for ci in range(int(n / SR / seg) + 1):
        notes = chords[ci % 4]
        a, b = int(ci * seg * SR), min(n, int((ci + 1) * seg * SR + SR))
        if a >= n: break
        tt = t[a:b] - ci * seg
        env = np.minimum(1, tt / 1.2) * np.exp(-np.maximum(0, tt - seg) * 3)
        for m in notes:
            f = 440 * 2 ** ((m - 69) / 12)
            out[a:b] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.003 * tt)) * env * 0.05
        f = 440 * 2 ** ((notes[0] - 12 - 69) / 12)
        out[a:b] += np.sin(2 * np.pi * f * tt) * env * 0.06
        for k in range(8):  # soft arpeggio
            st = k * 0.5
            m = notes[k % 3] + 12
            f = 440 * 2 ** ((m - 69) / 12)
            ta = tt - st
            mask = ta >= 0
            out[a:b][mask] += np.sin(2 * np.pi * f * ta[mask]) * np.exp(-ta[mask] * 4) * 0.025
    return out


def whoosh(n_len):
    noise = np.random.default_rng(1).normal(size=n_len).astype(np.float32)
    k = np.ones(40) / 40
    noise = np.convolve(noise, k, "same")
    env = np.sin(np.linspace(0, np.pi, n_len)) ** 2
    return noise * env * 0.35


def build_audio(path, total):
    n = int(total * SR) + SR
    mus = music(n)
    vol = np.full(n, 0.55, np.float32)
    voice = np.zeros(n, np.float32)
    for s in SCENES:
        a, b = int(s["start"] * SR), int((s["start"] + s["dur"]) * SR)
        if s["vo"]:
            raw = s["vo"].replace(".mp3", ".raw")
            if not os.path.exists(raw):
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", s["vo"], "-ac", "1", "-ar", str(SR), "-f", "f32le", raw], check=True)
            v = np.fromfile(raw, np.float32)
            st = a + int(0.35 * SR)
            voice[st:st + len(v)] += v[: n - st]
            vol[a:b] = 0.28
        else:
            vol[a:b] = 0.7
        w = whoosh(int(0.6 * SR)); st = max(0, a - int(0.3 * SR))
        voice[st:st + len(w)] += w[: n - st] * 0.5
    vol = np.convolve(vol, np.ones(SR // 2) / (SR // 2), "same")
    mix = voice + mus * vol
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    mix[: int(total * SR)].astype(np.float32).tofile(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--out", default="walking_forever.mp4")
    a = ap.parse_args()
    if a.preview is not None:
        for tt in a.preview:
            frame(tt).save(f"preview_{tt:06.2f}.png"); print("saved", tt)
        return
    nf = int(TOTAL * FPS)
    os.makedirs("build", exist_ok=True)
    k = a.workers * 3
    jobs = [(i * nf // k, (i + 1) * nf // k, f"build/part{i:02d}.mp4") for i in range(k)]
    with Pool(a.workers) as pool:
        for pth in pool.imap(render_chunk, jobs):
            print("done", pth, flush=True)
    with open("build/list.txt", "w") as f:
        for _, _, pth in jobs: f.write(f"file '{os.path.basename(pth)}'\n")
    build_audio("build/audio.f32", TOTAL)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "build/list.txt",
                    "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "build/audio.f32",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", a.out], check=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
