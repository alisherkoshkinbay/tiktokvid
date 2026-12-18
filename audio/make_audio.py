"""Procedural soundtrack + sound design for "THE LAST NIGHT" (original music, no samples, no voice).
usage: python3 audio/make_audio.py src/timeline.json build/audio_events.json build/soundtrack.wav
"""
import json, sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
TL = json.load(open(sys.argv[1]))
EVS = json.load(open(sys.argv[2]))['ev']
OUT = sys.argv[3]
E = TL['ev']
DUR = TL['duration']
N = int(SR * DUR) + SR
rng = np.random.default_rng(7)

music = np.zeros((2, N)); sfx = np.zeros((2, N)); amb = np.zeros((2, N))


def tt(d): return np.arange(int(round(d * SR))) / SR


def add(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    if sig.ndim == 1:
        l = np.sqrt(0.5 * (1 - pan)); r = np.sqrt(0.5 * (1 + pan))
        sig = np.vstack([sig * l, sig * r])
    n = min(sig.shape[1], N - i)
    if i < 0:
        sig = sig[:, -i:]; n = min(sig.shape[1], N); i = 0
    buf[:, i:i + n] += sig[:, :n] * gain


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


# chords (midi)
Dm = [50, 53, 57]; Bb = [46, 50, 53]; F = [53, 57, 60]; C = [48, 52, 55]; Gm = [55, 58, 62]; A = [45, 49, 52]
BAR = 3.5; EIGHTH = BAR / 8

# --- A: dusk 0-14
for i, ch in enumerate([Dm, Bb, F, C]):
    t0 = i * BAR
    add(music, t0, pad([n - 12 for n in ch] + [ch[0]], BAR + 1.2, bright=1500), 0.9)
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24, ch[2] + 12, ch[0] + 24, ch[1] + 12, ch[2] + 12]
    for k, m in enumerate(arp):
        if i == 0 and k < 2: continue
        add(music, t0 + k * EIGHTH, piano(m, 2.5, 0.75 + 0.2 * (k % 2 == 0)), 0.9, pan=0.3 * np.sin(k))
add(music, 1.0, bell(81, 5), 0.8, 0.2); add(music, 1.6, bell(77, 5), 0.6, -0.2)

# --- B: night 14-41
prog = [Dm, Gm, Bb, A]
for i in range(8):
    t0 = 14 + i * BAR; ch = prog[i % 4]
    if t0 >= 41: break
    add(music, t0, pad([n - 12 for n in ch], BAR + 1.5, bright=700, att=1.5), 0.85)
    for k in range(4):
        if rng.random() < 0.65:
            m = ch[rng.integers(0, 3)] + 24
            add(music, t0 + k * BAR / 4 + rng.random() * 0.1, piano(m, 3, 0.5), 0.7, pan=rng.uniform(-0.5, 0.5))
# sub drone
d = tt(27); add(music, 14, np.sin(2 * np.pi * mtof(26) * d) * adsr(len(d), 3, 0, 1, 2) * 0.18, 1)
# enderman eerie layer 24-35
d = tt(11.5); vib = np.sin(2 * np.pi * 5.5 * d) * 0.01
eer = np.sin(2 * np.pi * np.cumsum(mtof(75) * (1 + vib)) / SR) + 0.6 * np.sin(2 * np.pi * np.cumsum(mtof(76.3) * (1 - vib)) / SR)
add(music, 24, eer * adsr(len(d), 2, 0, 1, 2) * 0.05, 1, 0.3)
# scream stinger cluster
cl = sum(pad([m], 2.5, 3000, att=0.02, rel=1.5) for m in [62, 63, 68, 69])
add(music, E['endScream'], cl, 1.3)

# --- C: tension 41-56
for i in range(5):
    t0 = 41 + i * BAR; ch = [Dm, Bb, Gm, A, A][i]
    if t0 > 55.5: break
    dd = min(BAR + 0.3, 56.1 - t0)
    add(music, t0, strings_trem([n for n in ch] + [ch[0] + 12], dd, rate=8 + i * 2, bright=1500 + i * 500), 1.0 + i * 0.3)
t = 41.0; k = 0
while t < 56.0:
    rate = EIGHTH if t < E['fuse'] else EIGHTH / 2
    add(music, t, bass_pluck(38 if (k % 8) < 6 else 41, 0.35), 1.4 + 0.6 * (t > E['fuse']))
    if t > 44:  # tick
        tk = hp(noise(0.03), 6000) * np.exp(-tt(0.03) * 150)
        add(music, t, tk, 0.12, 0.4 if k % 2 else -0.4)
    t += rate; k += 1
# riser
d = tt(E['explode'] - E['fuse'] - 0.5)
fr = np.linspace(200, 1400, len(d)) ** 1.0
ris = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.linspace(0, 1, len(d)) ** 2 * 0.15
rn = bp(noise(len(d) / SR), 800, 6000) * np.linspace(0, 1, len(d)) ** 3 * 0.12
add(music, E['fuse'], ris + rn, 1)
# kick hits
for tk in np.arange(45.5, 56.0, BAR / 2):
    d = tt(0.5); kk = np.sin(2 * np.pi * np.cumsum(np.linspace(110, 40, len(d))) / SR) * np.exp(-d * 8)
    add(music, tk, kk, 0.8)

# --- D: aftermath 56.5-66
d = tt(10); add(music, 56.7, np.sin(2 * np.pi * mtof(26) * d) * adsr(len(d), 1.5, 0, 1, 3) * 0.2, 1)
d = tt(4.5); add(music, 56.6, np.sin(2 * np.pi * 3150 * d) * np.exp(-d * 0.9) * 0.035, 1)  # tinnitus
for i, (t0, m) in enumerate([(60.0, 62), (61.2, 65), (62.4, 69), (63.6, 67), (64.6, 65)]):
    add(music, t0, piano(m, 4, 0.6), 0.8, pan=0.2 * (i % 2 * 2 - 1))
add(music, 60, pad([38, 45, 50, 53], 6.5, 600, att=2, rel=2.5), 0.7)

# --- E: dawn 66-84
prog = [F, C, Dm, Bb, F]
for i in range(5):
    t0 = 66 + i * BAR; ch = prog[i]
    dd = BAR + 1.5 if i < 4 else 84 - t0
    add(music, t0, pad([n - 12 for n in ch] + [ch[0], ch[2] + 12], dd, bright=1400 + i * 300, att=1.0, rel=2.5 if i == 4 else 1.5), 0.85 + 0.1 * i)
    if i < 4:
        arp = [ch[0] + 12, ch[2] + 12, ch[1] + 24, ch[2] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 24, ch[2] + 24]
        for k, m in enumerate(arp):
            add(music, t0 + k * EIGHTH, piano(m, 2.5, 0.7 + 0.15 * (k % 2 == 0)), 0.85 + 0.08 * i, pan=0.35 * np.sin(k * 1.3))
    else:
        for k, m in enumerate([65, 69, 72, 77, 81]):
            add(music, t0 + k * 0.09, piano(m, 6, 0.9), 1.0)
        add(music, t0 + 0.1, bell(84, 6), 1.0)
for t0, m in [(70.5, 84), (74.0, 81), (77.5, 86)]:
    add(music, t0, bell(m, 4), 0.7, 0.3)

# ---------------- ambience ----------------
w = lp(noise(DUR + 1), 400) * 0.6
wmod = 0.5 + 0.5 * np.sin(2 * np.pi * np.arange(len(w)) / SR / 7.0)
w2 = lp(noise(DUR + 1), 400) * 0.6
amb[0, :len(w)] += w * wmod * 0.05; amb[1, :len(w2)] += w2 * (1 - wmod * 0.5) * 0.05
# crickets
for k in range(160):
    t0 = rng.uniform(13, 66)
    d = tt(0.18); f = rng.uniform(4200, 5200)
    s = np.sin(2 * np.pi * f * d) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * d))) * np.sin(np.pi * d / 0.18)
    fade = min(1, (t0 - 13) / 2, (66 - t0) / 2)
    add(amb, t0, s, 0.012 * fade, rng.uniform(-0.8, 0.8))
# birds
for k in range(26):
    t0 = rng.uniform(0, 7) if k < 9 else rng.uniform(69, 83)
    for j in range(rng.integers(2, 5)):
        d = tt(0.09); f0 = rng.uniform(2500, 4000)
        s = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * rng.uniform(1.2, 1.6), len(d))) / SR) * np.sin(np.pi * d / 0.09)
        add(amb, t0 + j * 0.12, s, 0.03, rng.uniform(-0.7, 0.7))

# ---------------- sfx ----------------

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


for ev in EVS:
    if ev['type'] == 'skel_step': add(sfx, ev['t'], click_bone(), 0.22, -0.2)
    elif ev['type'] == 'creeper_step': add(sfx, ev['t'], step_grass(1.0), 0.14, 0.2)
    elif ev['type'] == 'ender_step': add(sfx, ev['t'], step_grass(1.0, 120), 0.2)

# title whooshes
add(sfx, E['titleIn'] - 0.2, whoosh(1.2, 200, 2500), 0.12)
add(sfx, E['endTitleIn'] - 0.2, whoosh(1.2, 200, 2500), 0.12)
# torches ignite
for k, dt_ in enumerate([0, 0.08, 0.16]):
    add(sfx, E['torchOn'] + dt_, whoosh(0.5, 300, 1500), 0.25, -0.3 + 0.3 * k)
add(sfx, E['torchOn'], crackle(1.0, 25) * np.exp(-tt(1.0) * 2), 0.1)
# torch crackle bed near cabin during night shots
add(amb, 12, crackle(53, 6) * 0.5, 0.035)
# skeleton rattles
for t0 in [E['skelLook'], E['skelSpin'], 38.7, 39.4]:
    for j in range(5): add(sfx, t0 + j * 0.05, click_bone(), 0.15, rng.uniform(-0.3, 0.3))
# teleports
for key in ['endTp1', 'endTpAway', 'endTpBehind', 'endTpLeave', 'endTpReturn', 'endTpFinal']:
    add(sfx, E[key] - 0.05, vwoop(key in ('endTp1', 'endTpBehind', 'endTpReturn')), 0.4)
# enderman ambient growls
for t0 in [26.0, 30.3, 70.2]:
    d = tt(1.2); f = 95 * (1 + 0.08 * np.sin(2 * np.pi * 3 * d))
    g = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * d / 1.2)
    add(sfx, t0, bp(g, 150, 1500), 0.25)
# scream
d = tt(E['endScreamEnd'] - E['endScream'])
sc = np.zeros_like(d)
for base in (310, 470, 640, 890):
    f = base * (1 + 0.06 * np.sin(2 * np.pi * 7 * d) + 0.03 * lp(rng.standard_normal(len(d)), 20) * 30)
    sc += np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25
sc = bp(sc, 300, 5000) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * d)) + bp(noise(len(d) / SR), 1500, 7000) * 0.3
sc = np.tanh(sc * 2) * adsr(len(d), 0.05, 0.1, 0.8, 0.4)
add(sfx, E['endScream'], sc, 0.2)
# block pickup / place / bow / arrow
add(sfx, E['endPickup'], step_grass(2.0, 300), 0.35); add(sfx, E['endPickup'], crackle(0.25, 40) * 0.5, 0.35)
add(sfx, E['endPlace'], step_grass(2.5, 150), 0.4); add(sfx, E['endPlace'], lp(noise(0.2), 150) * np.exp(-tt(0.2) * 20), 0.4)
d = tt(E['arrowFire'] - E['bowDraw'] - 0.5)
creak = bp(noise(len(d) / SR), 600, 1400) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * d))) * np.linspace(0.2, 1, len(d))
add(sfx, E['bowDraw'] + 0.5, creak, 0.08, -0.3)
d = tt(0.6); tw = (np.sin(2 * np.pi * 190 * d) + 0.5 * np.sin(2 * np.pi * 410 * d)) * np.exp(-d * 9) + bp(noise(0.6), 2000, 6000) * np.exp(-d * 40)
add(sfx, E['arrowFire'], tw, 0.3, -0.2)
add(sfx, E['arrowFire'], whoosh(E['arrowHit'] - E['arrowFire'] + 0.05, 800, 4000), 0.35)
d = tt(0.5); th = np.sin(2 * np.pi * 120 * d) * np.exp(-d * 18) + bp(noise(0.5), 800, 3000) * np.exp(-d * 40) + np.sin(2 * np.pi * 520 * d) * np.exp(-d * 12) * 0.3
add(sfx, E['arrowHit'], th, 0.45, 0.3)
# creeper fuse hiss
d = tt(E['explode'] - E['fuse'])
hiss = hp(noise(len(d) / SR), 2500, 4) * (np.minimum(1, d / 0.05)) * (0.6 + 0.4 * d / d[-1])
hiss *= 1 + 0.15 * np.sin(2 * np.pi * 13 * d)
add(sfx, E['fuse'], hiss, 0.09)
# explosion
add(sfx, E['explode'], boom(), 0.95)
add(sfx, E['explode'] + 0.25, lp(noise(6), 250) * np.exp(-tt(6) * 0.5), 0.35)  # slow-mo rumble
for k in range(28):
    t0 = E['explode'] + rng.uniform(1.0, 4.5)
    d = tt(0.2); s = lp(noise(0.2), rng.uniform(300, 900)) * np.exp(-d * 25)
    add(sfx, t0, s, rng.uniform(0.08, 0.2), rng.uniform(-0.8, 0.8))
# fire crackle after explosion
d = tt(DUR - E['explode'] - 0.3)
fc = crackle(len(d) / SR, 35) + lp(noise(len(d) / SR), 500) * 0.4
fc *= np.minimum(1, d / 1.0) * (1 - 0.6 * np.clip((d - (78 - E['explode'])) / 6, 0, 1))
add(sfx, E['explode'] + 0.3, fc, 0.07)
# skeleton burning
d = tt(E['skelRun'][1] - E['skelBurn'])
sz = (hp(noise(len(d) / SR), 3000) * 0.5 + crackle(len(d) / SR, 50)) * np.minimum(1, d / 0.3) * np.maximum(0, 1 - np.maximum(0, d - 3) / 1.0)
add(sfx, E['skelBurn'], sz, 0.12, -0.3)
# cut whooshes on a few cuts
for t0 in [23.0, 41.0, 66.0]:
    add(sfx, t0 - 0.45, whoosh(0.9, 150, 1800), 0.1)

# ---------------- mix ----------------

def reverb(x, sec=2.6, wet=0.3):
    n = int(sec * SR); d = np.arange(n) / SR
    out = np.zeros_like(x)
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-d * 6.9 / sec)
        ir = lp(ir, 5000); ir /= np.sqrt(np.sum(ir ** 2))
        out[ch] = signal.fftconvolve(x[ch], ir)[:x.shape[1]]
    return x * (1 - wet) + out * wet * 1.5


music = reverb(music, 3.0, 0.38)
sfx = reverb(sfx, 1.6, 0.18)
# duck music under the explosion
duck = np.ones(N); i0 = int(E['explode'] * SR); duck[i0:i0 + int(2.5 * SR)] = np.linspace(0.2, 1, int(2.5 * SR))
mix = music * 0.9 * duck + sfx * 1.0 + amb
mix[:, int(84 * SR):] = 0
# master fade
fo = int(E['fadeOut'][0] * SR); f1 = int(E['fadeOut'][1] * SR)
mix[:, fo:f1] *= np.linspace(1, 0, f1 - fo); mix[:, f1:] = 0
mix[:, :int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
peak = np.max(np.abs(mix)); mix = mix / peak
rms = np.sqrt(np.mean(mix ** 2)); target = 0.13
mix = np.tanh(mix * (target / rms) * 1.1) * 0.93
mix = mix[:, :int(DUR * SR)]
wavfile.write(OUT, SR, (mix.T * 32767).astype(np.int16))
print('wrote', OUT, 'rms', np.sqrt(np.mean(mix ** 2)), 'peak', np.max(np.abs(mix)))
