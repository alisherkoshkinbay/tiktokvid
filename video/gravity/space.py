"""Shaded Earth globe (numpy) with clouds, night side, atmosphere rim; pasted into a K canvas."""
import math
import numpy as np
from PIL import Image
from engine import hx

_rng = np.random.default_rng(11)
_lat = np.radians(np.linspace(89.75, -89.75, 360)); _lon = np.radians(np.linspace(-180, 180, 720, endpoint=False))
_LON, _LAT = np.meshgrid(_lon, _lat)
_P = np.stack([np.cos(_LAT) * np.cos(_LON), np.cos(_LAT) * np.sin(_LON), np.sin(_LAT)], -1)


def _field(n, s0, s1, seed):
    r = np.random.default_rng(seed); f = np.zeros(_LAT.shape)
    for _ in range(n):
        v = r.normal(size=3); v /= np.linalg.norm(v)
        sig = r.uniform(s0, s1)
        f += r.uniform(0.4, 1.0) * np.exp(-((_P - v) ** 2).sum(-1) / sig ** 2)
    return f


_land_f = _field(70, 0.12, 0.42, 11)
LAND = _land_f > np.quantile(_land_f, 0.71)
DESERT = LAND & (np.abs(np.degrees(_LAT)) < 32) & (_field(25, 0.1, 0.3, 3) > 0.6)
ICE = np.abs(np.degrees(_LAT)) > 72
_cl = _field(140, 0.05, 0.16, 5)
CLOUD = np.clip((_cl - np.quantile(_cl, 0.62)) / 0.5, 0, 1)

_grid = {}


def globe(k, sx, sy, R, rot, tilt=20.0, sun=(-0.6, 0.35, 0.72), clouds=True, night=True, band=None, marker=None):
    """sx, sy, R in screen px (1x). rot in degrees. band: (lat_deg, colour) highlight."""
    sc = k.sc
    Rp = int(R * sc)
    if Rp < 4: return None
    if Rp not in _grid:
        ys, xs = np.mgrid[0:2 * Rp, 0:2 * Rp]
        nx = (xs - Rp + 0.5) / Rp; ny = (ys - Rp + 0.5) / Rp
        rr = nx * nx + ny * ny
        nz = np.sqrt(np.clip(1 - rr, 0, 1))
        a = np.clip((1 - np.sqrt(rr)) * Rp / 1.5, 0, 1)
        _grid[Rp] = (nx.astype(np.float32), (-ny).astype(np.float32), nz.astype(np.float32), a.astype(np.float32), rr)
    X, Y, Z, Aa, rr = _grid[Rp]
    t = math.radians(tilt)
    Yp = Y * math.cos(t) - Z * math.sin(t)
    Zp = Y * math.sin(t) + Z * math.cos(t)
    lat = np.arcsin(np.clip(Yp, -1, 1))
    lon = np.arctan2(X, Zp) + math.radians(rot)
    li = np.clip(((math.pi / 2 - lat) / math.pi * 360).astype(np.int32), 0, 359)
    lo = (((lon + math.pi) % (2 * math.pi)) / (2 * math.pi) * 720).astype(np.int32) % 720
    rgb = np.empty(X.shape + (3,), np.float32)
    rgb[:] = hx("1d5fa8")
    rgb[LAND[li, lo]] = hx("3f9d5a")
    rgb[DESERT[li, lo]] = hx("d9b26f")
    rgb[ICE[li, lo]] = hx("f2f6fb")
    if band is not None:
        bl, bc = band
        rgb[np.abs(np.degrees(lat) - bl) < 1.2] = bc
    if clouds:
        c = CLOUD[li, (lo + 40) % 720][..., None]
        rgb = rgb * (1 - c * 0.85) + 255 * c * 0.85
    L = np.clip(X * sun[0] + Y * sun[1] + Z * sun[2], 0, 1)
    shade = (0.12 + 0.95 * L)[..., None] if night else (0.55 + 0.45 * Z)[..., None]
    rgb = rgb * shade
    rim = np.clip((np.sqrt(rr) - 0.82) / 0.18, 0, 1)[..., None] * (0.25 + 0.75 * L[..., None])
    rgb = rgb * (1 - rim * 0.5) + np.array(hx("7cc4ff"), np.float32) * rim * 0.6
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    mask = Image.fromarray((Aa * 255).astype(np.uint8))
    # atmosphere halo
    for i, a in enumerate((0.10, 0.07, 0.05)):
        rr_ = R * (1.02 + i * 0.025)
        k.d.ellipse([(sx - rr_) * sc, (sy - rr_) * sc, (sx + rr_) * sc, (sy + rr_) * sc],
                    fill=tuple(int(v) for v in np.array(hx("0b1630")) * (1 - a * 3) + np.array(hx("5aa9ff")) * a * 3))
    k.img.paste(img, (int(sx * sc) - Rp, int(sy * sc) - Rp), mask)
    return None


def point(sx, sy, R, rot, tilt, lat, lon):
    lat, lr = math.radians(lat), math.radians(lon - rot)
    X = math.cos(lat) * math.sin(lr); Yp = math.sin(lat); Zp = math.cos(lat) * math.cos(lr)
    t = math.radians(tilt)
    Y = Yp * math.cos(t) + Zp * math.sin(t); Z = -Yp * math.sin(t) + Zp * math.cos(t)
    return sx + X * R, sy - Y * R, Z > 0
