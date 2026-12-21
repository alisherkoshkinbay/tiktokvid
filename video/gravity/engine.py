"""Cinematic 2D engine: world-space canvas with camera, transform stack, post-processing."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
S = 2                      # supersampling
BAR = 138                  # letterbox bar height (2.39:1)
FD = "/usr/share/fonts/opentype/inter/"

_fc = {}
def font(px, w="Bold"):
    k = (max(6, int(px)), w)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(FD + f"Inter-{w}.otf", k[0])
    return _fc[k]


# ------------------------------------------------------------------ math helpers
def clamp(x, a=0.0, b=1.0): return a if x < a else b if x > b else x
def lerp(a, b, t): return a + (b - a) * t
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def ease_io(x): x = clamp(x); return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def ease_out(x): x = clamp(x); return 1 - (1 - x) ** 3
def ease_in(x): x = clamp(x); return x ** 3
def eob(x):
    x = clamp(x); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2
def hx(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(c1, c2, t): t = clamp(t); return tuple(int(a + (b - a) * t) for a, b in zip(c1, c2))
def noise1(x, seed=0.0):
    return (math.sin(x * 1.7 + seed) * 0.5 + math.sin(x * 2.9 + seed * 2.3) * 0.3 + math.sin(x * 5.3 + seed * 0.7) * 0.2)


def keyframes(t, keys, fn=ease_io):
    """keys: list of (time, value or tuple). Eased interpolation."""
    if t <= keys[0][0]: return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = fn((t - t0) / (t1 - t0)) if t1 > t0 else 1
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]


# ------------------------------------------------------------------ canvas
class K:
    """Canvas in world units. Camera: center (cx, cy) in metres, zoom z in px per metre, y up."""

    def __init__(s, img, cam=(0, 0, 100), scale=S):
        s.img = img; s.d = ImageDraw.Draw(img); s.sc = scale
        s.set_cam(*cam)

    def set_cam(s, cx, cy, z, rot=0.0, par=1.0):
        s.cam = (cx, cy, z, rot)
        z = z * par; sc = s.sc
        cr, sr = math.cos(rot), math.sin(rot)
        # world -> screen: rotate around screen centre
        a, b = z * cr * sc, z * sr * sc
        c, d = z * sr * sc, -z * cr * sc
        e = W / 2 * sc - (a * cx + b * cy)
        f = H / 2 * sc - (c * cx + d * cy)
        s.M = (a, b, c, d, e, f)
        s.stack = []

    def layer(s, par):
        """parallax layer: par < 1 is farther away"""
        cx, cy, z, rot = s.cam
        s.set_cam(cx * par, cy * par, z, rot, par)
        s.cam = (cx, cy, z, rot)

    def screen(s):
        """identity: coordinates are screen pixels (y down)"""
        sc = s.sc
        s.M = (sc, 0, 0, sc, 0, 0); s.stack = []

    def push(s, tx=0, ty=0, ang=0.0, k=1.0, fx=1.0):
        s.stack.append(s.M)
        a, b, c, d, e, f = s.M
        ca, sa = math.cos(ang) * k, math.sin(ang) * k
        # local: x' = fx*k*(cos x - sin y) + tx
        na, nb = a * ca * fx + b * sa * fx, -a * sa + b * ca
        nc, nd = c * ca * fx + d * sa * fx, -c * sa + d * ca
        ne, nf = a * tx + b * ty + e, c * tx + d * ty + f
        s.M = (na, nb, nc, nd, ne, nf)

    def pop(s):
        s.M = s.stack.pop()

    # --- transforms
    def T(s, x, y):
        a, b, c, d, e, f = s.M
        return (a * x + b * y + e, c * x + d * y + f)

    def L(s, v):
        a, b, c, d, _, _ = s.M
        return v * math.sqrt(abs(a * d - b * c))

    def to_px(s, x, y):
        X, Y = s.T(x, y); return X / s.sc, Y / s.sc

    # --- primitives (world/local units)
    def poly(s, pts, fill, outline=None, w=0):
        P = [s.T(x, y) for x, y in pts]
        if len(P) < 3: return
        s.d.polygon(P, fill=fill)
        if outline is not None and w > 0:
            s.d.line(P + [P[0]], fill=outline, width=max(1, int(s.L(w))), joint="curve")

    def circle(s, x, y, r, fill=None, outline=None, w=0):
        X, Y = s.T(x, y); R = s.L(r)
        if R < 0.3: return
        if outline is not None and w > 0:
            Wd = s.L(w)
            s.d.ellipse([X - R - Wd / 2, Y - R - Wd / 2, X + R + Wd / 2, Y + R + Wd / 2], fill=outline)
        if fill is not None:
            s.d.ellipse([X - R, Y - R, X + R, Y + R], fill=fill)

    def ellipse(s, x, y, rx, ry, fill, ang=0.0, outline=None, w=0, n=36):
        pts = [(x + rx * math.cos(a) * math.cos(ang) - ry * math.sin(a) * math.sin(ang),
                y + rx * math.cos(a) * math.sin(ang) + ry * math.sin(a) * math.cos(ang))
               for a in (2 * math.pi * i / n for i in range(n))]
        s.poly(pts, fill, outline, w)

    def rect(s, x0, y0, x1, y1, fill, r=0.0, outline=None, w=0):
        s.poly(rrect_pts(x0, y0, x1, y1, r), fill, outline, w)

    def line(s, pts, fill, w, caps=True):
        P = [s.T(x, y) for x, y in pts]
        Wd = max(1, int(s.L(w)))
        s.d.line(P, fill=fill, width=Wd, joint="curve")
        if caps and Wd > 2:
            r = Wd / 2
            for X, Y in (P[0], P[-1]):
                s.d.ellipse([X - r, Y - r, X + r, Y + r], fill=fill)

    def limb(s, pts, fill, w, outline=None, ow=0.0):
        if outline is not None:
            s.line(pts, outline, w + ow)
        s.line(pts, fill, w)

    def text(s, x, y, t, px, fill=(255, 255, 255), wgt="ExtraBold", anchor="mm", stroke=0, sc=(0, 0, 0)):
        X, Y = s.T(x, y)
        s.d.text((X, Y), t, font=font(px * s.sc, wgt), fill=fill, anchor=anchor,
                 stroke_width=int(stroke * s.sc), stroke_fill=sc)

    def arc(s, x, y, r, a0, a1, fill, w, n=48):
        pts = [(x + r * math.cos(a0 + (a1 - a0) * i / n), y + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
        s.line(pts, fill, w)

    def tw(s, t, px, wgt="ExtraBold"):
        return s.d.textlength(t, font=font(px * s.sc, wgt)) / s.sc


def rrect_pts(x0, y0, x1, y1, r, n=5):
    if x0 > x1: x0, x1 = x1, x0
    if y0 > y1: y0, y1 = y1, y0
    r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    if r <= 0:
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    pts = []
    for cx, cy, a0 in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi), (x1 - r, y0 + r, 1.5 * math.pi)):
        for i in range(n + 1):
            a = a0 + (math.pi / 2) * i / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


# ------------------------------------------------------------------ backgrounds
_grad = {}
def vgrad(top, bot, h=H, w=W, scale=S):
    k = (top, bot, h, w, scale)
    if k not in _grad:
        t = np.linspace(0, 1, h * scale)[:, None]
        col = (np.array(top)[None, :] * (1 - t) + np.array(bot)[None, :] * t).astype(np.uint8)
        _grad[k] = Image.fromarray(np.repeat(col[:, None, :], w * scale, 1))
    return _grad[k]


def new_frame(top, bot, scale=S):
    return vgrad(top, bot, scale=scale).copy()


# ------------------------------------------------------------------ post-processing
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.sqrt(((_xx - W / 2) / (W / 2)) ** 2 + ((_yy - H / 2) / (H / 2)) ** 2)
VIGNETTE = np.clip(1.08 - 0.42 * _r ** 2.2, 0.35, 1.0)[..., None].astype(np.float32)
_grng = np.random.default_rng(9)
GRAIN = [(_grng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)) for _ in range(8)]
GRAIN = [np.repeat(np.repeat(g, 2, 0), 2, 1)[..., None] for g in GRAIN]


def glow_map(px, py, radius):
    d = np.sqrt((_xx - px) ** 2 + (_yy - py) ** 2) / radius
    return np.exp(-d * d)[..., None].astype(np.float32)


_glows = {}
def post(img, frame_i, grade=(1.0, 1.0, 1.0), lift=(0, 0, 0), contrast=1.0, sat=1.0, glow=None,
         vignette=1.0, grain=4.0, fade=1.0, flash=0.0):
    a = np.asarray(img, dtype=np.float32)
    if glow is not None:
        gx, gy, gr, gs, gc = glow
        k = (int(gx) // 8, int(gy) // 8, int(gr) // 8)
        if k not in _glows:
            _glows[k] = glow_map(gx, gy, gr)
        a = a + _glows[k] * (np.array(gc, np.float32) * gs)
    if sat != 1.0:
        lum = a.mean(axis=2, keepdims=True)
        a = lum + (a - lum) * sat
    if contrast != 1.0:
        a = (a - 128) * contrast + 128
    a = a * np.array(grade, np.float32) + np.array(lift, np.float32)
    if vignette:
        a = a * (1 - vignette + vignette * VIGNETTE)
    if grain:
        a = a + GRAIN[frame_i % 8] * grain
    if flash > 0:
        a = a + 255 * flash
    if fade < 1:
        a = a * max(0.0, fade)
    a[:BAR] = 0; a[H - BAR:] = 0
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
