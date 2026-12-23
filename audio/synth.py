"""Shared synthesis toolkit (instruments, sound effects, reverb) used by the series soundtrack generator.
Copied from make_audio.py so the original single-video pipeline stays untouched."""
import numpy as np
from scipy import signal

SR = 48000
rng = np.random.default_rng(7)


def tt(d): return np.arange(int(round(d * SR))) / SR


def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, f1, f2, o=2): return signal.sosfilt(signal.butter(o, [f1, f2], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(round(d * SR)))
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)


def adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    e = np.ones(n) * s
    e[:min(a, n)] = np.linspace(0, 1, a)[:n]
    if a < n: e[a:a + d] = np.linspace(1, s, d)[:max(0, min(d, n - a))]
    if r > 0 and n > r: e[-r:] *= np.linspace(1, 0, r)
    return e

# ---------------- instruments ----------------

def piano(m, d=3.0, vel=1.0):
    f = mtof(m); t = tt(d)
    s = np.zeros_like(t)
    for k, amp in enumerate([1, 0.55, 0.3, 0.18, 0.1, 0.06]):
        h = k + 1; fh = f * h * (1 + 0.0004 * h * h)
        s += amp * np.sin(2 * np.pi * fh * t + rng.random() * 6) * np.exp(-t * (1.2 + h * 0.9))
    s *= np.minimum(1, t / 0.004)
    s += 0.15 * np.sin(2 * np.pi * f * 0.5 * t) * np.exp(-t * 2)
    return s * vel * 0.25


def pad(ms, d, bright=1200, att=1.2, rel=1.5, det=0.006):
    t = tt(d); s = np.zeros((2, len(t)))
    for m in ms:
        f = mtof(m)
        for ch in range(2):
            for dv in (-det, det * 0.3, det):
                ph = rng.random()
                saw = 2 * ((f * (1 + dv + (ch - 0.5) * 0.002) * t + ph) % 1) - 1
                s[ch] += saw
    s = np.vstack([lp(s[0], bright), lp(s[1], bright)])
    e = adsr(len(t), att, 0.1, 1, rel)
    return s * e / (len(ms) * 3) * 0.6


def strings_trem(ms, d, rate=12, bright=2500):
    p = pad(ms, d, bright, att=0.8, rel=0.6, det=0.004)
    t = tt(d)
    return p * (0.6 + 0.4 * np.abs(np.sin(np.pi * rate * t)))


def bell(m, d=4.0):
    f = mtof(m); t = tt(d)
    s = np.sin(2 * np.pi * f * t + 2.0 * np.sin(2 * np.pi * f * 3.5 * t) * np.exp(-t * 3)) * np.exp(-t * 1.3)
    return s * np.minimum(1, t / 0.002) * 0.12


def bass_pluck(m, d=0.4):
    f = mtof(m); t = tt(d)
    saw = 2 * ((f * t) % 1) - 1
    s = lp(saw, 500) + 0.6 * np.sin(2 * np.pi * f * t)
    return s * np.exp(-t * 7) * np.minimum(1, t / 0.003) * 0.35



def whoosh(d=0.8, f1=300, f2=3000, g=1.0):
    x = noise(d); n = len(x); out = np.zeros(n); seg_ = 2048
    for i in range(0, n, seg_):
        u = i / n; fc = f1 + (f2 - f1) * np.sin(np.pi * u)
        out[i:i + seg_] = bp(x[i:i + seg_ + 0], max(50, fc * 0.6), min(20000, fc * 1.6), 1)[:len(out[i:i + seg_])]
    return out * np.sin(np.pi * np.arange(n) / n) ** 2 * g


def crackle(d, density=30):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * density)):
        i = rng.integers(0, len(x) - 400); L = rng.integers(40, 300)
        x[i:i + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 4)) * rng.uniform(0.3, 1)
    return hp(x, 800)


def click_bone(g=1.0):
    d = tt(0.08); s = np.zeros_like(d)
    for off in (0, rng.uniform(0.012, 0.03)):
        i = int(off * SR); L = 600
        s[i:i + L] += bp(rng.standard_normal(L), 1800, 4500) * np.exp(-np.arange(L) / 90)
    s += lp(noise(0.08), 300) * np.exp(-d * 40) * 0.8  # grass thud
    return s * g


def step_grass(g=1.0, low=250):
    d = tt(0.12)
    return (bp(noise(0.12), low, 2500) * np.exp(-d * 30) + lp(noise(0.12), 200) * np.exp(-d * 25)) * g


def vwoop(up=False):
    d = tt(0.55)
    f = np.geomspace(1200, 160, len(d)) if not up else np.geomspace(160, 1200, len(d))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR + 3 * np.sin(2 * np.pi * 7 * d))
    s = s * np.exp(-d * 4) * np.minimum(1, d / 0.01)
    s += bp(noise(0.55), 400, 3000) * np.exp(-d * 6) * 0.4
    return s


def boom():
    d = tt(5.0)
    f = 22 + 45 * np.exp(-d * 2.2)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-d * 0.9)
    body = lp(noise(5.0), 900) * np.exp(-d * 1.4) * 2.5
    hi = hp(noise(5.0), 1500) * np.exp(-d * 4) * 0.8
    cr = crackle(5.0, 60) * np.exp(-d * 1.0) * 1.5
    s = np.tanh((sub * 1.6 + body + hi + cr) * 1.5)
    return s * np.minimum(1, d / 0.002)



def reverb(x, sec=2.6, wet=0.3):
    n = int(sec * SR); d = np.arange(n) / SR
    out = np.zeros_like(x)
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-d * 6.9 / sec)
        ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
        out[ch] = signal.fftconvolve(x[ch], ir)[:x.shape[1]]
    return x * (1 - wet) + out * wet * 1.5


