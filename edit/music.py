# Background score for "Island of Secrets", synthesized with numpy, timed to the story (seconds of the edit).
import numpy as np, soundfile as sf, sys
SR = 44100

# story seconds -> edit seconds: each clip k shows story [MS[k], MS[k] + MLEN[k]] from edit time ME[k]
MS = [2.18, 27.85, 42.16, 58.86, 86.30, 109.61]
MLEN = [25.67, 14.315, 15.93, 27.44, 23.31, 13.30]
ME = [0.0]
for l in MLEN[:-1]: ME.append(ME[-1] + l)
def emap(t):
    for k in range(len(MS)):
        if t < MS[k]: return ME[k] + (t - MS[k]) if k == 0 else ME[k]
        if t <= MS[k] + MLEN[k]: return ME[k] + (t - MS[k])
    return ME[-1] + (t - MS[-1])
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 126.0
N = int(SR * DUR)
L = np.zeros(N); Rr = np.zeros(N)
rng = np.random.default_rng(3)

def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus
    ai = min(n, int(a * SR)); ri = min(n - ai, int(r * SR))
    if ai: e[:ai] = np.linspace(0, sus, ai)
    if ri: e[n - ri:] = np.linspace(sus, 0, ri) * (e[n - ri] if n - ri < n else 1)
    return e
def lowpass(x, fc):
    # zero-phase 2nd-order-ish low-pass in the frequency domain
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 2), len(x))
OFFSET = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
def add(t0, sig, pan=0.0, gain=1.0):
    i = int((emap(t0) + 0.3) * SR)
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig))
    if i >= N or j <= i: return
    s = sig[:j - i] * gain
    L[i:j] += s * np.sqrt(0.5 * (1 - pan)); Rr[i:j] += s * np.sqrt(0.5 * (1 + pan))

def pad(t0, dur, notes, gain=0.12, bright=900, a=1.2, r=1.5):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        for d in (-0.08, 0.0, 0.07):
            f = hz(m + d)
            ph = rng.random() * 2 * np.pi
            x += 2 * ((t * f + ph / 6.283) % 1) - 1          # saw
    x = lowpass(x, bright) * env(n, a, r) / (len(notes) * 3) * gain * 4
    add(t0, x, -0.3, 1); add(t0 + 0.013, x, 0.3, 1)
def pluck(t0, m, gain=0.10, dec=1.2, pan=0.0):
    n = int((dec + 0.1) * SR); t = np.arange(n) / SR; f = hz(m)
    x = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 4.0 / dec)
    x[:60] *= np.linspace(0, 1, 60)
    add(t0, x, pan, gain)
def bell(t0, m, gain=0.08, pan=0.0):
    n = int(4 * SR); t = np.arange(n) / SR; f = hz(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for a, r, d in [(1, 1, 0.9), (0.5, 2.76, 1.6), (0.3, 5.4, 2.5), (0.2, 8.9, 3.5)])
    add(t0, x, pan, gain)
def drone(t0, dur, m, gain=0.10, a=2, r=2, bright=300):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.003 * t) + 0.4 * (2 * ((t * f * 1.001) % 1) - 1)
    x = lowpass(x, bright) * env(n, a, r) * gain
    add(t0, x, 0, 1)
def boom(t0, gain=0.5, f0=70):
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = f0 * np.exp(-t * 3) + 30
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    x += lowpass(rng.standard_normal(n), 400) * np.exp(-t * 18) * 0.6
    add(t0, x, 0, gain)
def tick(t0, gain=0.05):
    n = int(0.06 * SR); x = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 90)
    add(t0, lowpass(x, 3000), rng.uniform(-0.5, 0.5), gain)
def riser(t0, dur, gain=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    x = lowpass(rng.standard_normal(n), 2500) * (t / dur) ** 2.5
    add(t0, x, 0, gain)
def heart(t0, gain=0.5):
    for dt, g in ((0, 1), (0.2, 0.7)):
        n = int(0.4 * SR); t = np.arange(n) / SR
        x = np.sin(2 * np.pi * (55 * np.exp(-t * 6) + 35) * t) * np.exp(-t * 11)
        add(t0 + dt, x, 0, gain * g)

D, F, A, C, G, Bb, E = 50, 53, 57, 48, 55, 46, 52     # D minor (MIDI, octave 3)
prog = [(D, [D, F, A]), (Bb, [Bb, D, F]), (F, [F, A, C + 12]), (C, [C, E, G])]

# 0–17  the flight: wonder (Dm Bb F C), arpeggios
for i in range(4):
    root, ch = prog[i % 4]
    pad(i * 4.25, 5.2, [n + 12 for n in ch], gain=0.10, bright=1100)
    drone(i * 4.25, 5.0, root - 12, gain=0.06)
    for k in range(8): pluck(i * 4.25 + k * 0.53, ch[k % 3] + 24 + (12 if k in (3, 7) else 0), gain=0.06, pan=(-0.4 if k % 2 else 0.4))
# 17–36  landing and the beach: warmer, slower
for i in range(4):
    root, ch = prog[(i + 2) % 4]
    pad(17 + i * 4.75, 5.8, [n + 12 for n in ch] + [ch[0] + 24], gain=0.11, bright=1400)
    drone(17 + i * 4.75, 5.5, root - 12, gain=0.07)
    for k in range(4): pluck(17 + i * 4.75 + k * 1.18, ch[k % 3] + 24, gain=0.05, dec=2)
# 36–60  the jungle and the empty village: sparse, mysterious
drone(36, 25, D - 12, gain=0.09, a=3, r=3)
for i, ch in enumerate([[D, F, A], [D, G, Bb], [D, F, A], [C + 12, E + 12, A], [D, F, A], [Bb, D, G]]):
    pad(36 + i * 4, 5.0, [n + 12 for n in ch], gain=0.07, bright=700, a=1.6)
for t, m in [(38, 74), (41.5, 77), (45.5, 81), (47, 76), (51.5, 74), (54, 73), (57, 70)]: bell(t, m, gain=0.05, pan=rng.uniform(-0.5, 0.5))
# 60–75  something is wrong: low drone, dissonance, ticking
drone(60, 15.5, D - 12, gain=0.14, a=1, r=2, bright=220)
drone(61.6, 13, D - 11, gain=0.05, a=3, r=2, bright=500)      # minor second rub
pad(63, 5, [D + 12, D + 13, A + 12], gain=0.07, bright=600, a=0.4, r=2)
for k in range(56): tick(61.6 + k * 0.25, gain=0.035 + 0.02 * (k % 4 == 0))
boom(63.1, gain=0.35, f0=60)
# 75–91  the gate: mystical, rising
for i, ch in enumerate([[D, F, A, E + 12], [Bb, D, F, C + 12], [G, Bb, D + 12, A + 12], [A, C + 12, E + 12, G + 12]]):
    pad(75 + i * 4, 5, [n + 12 for n in ch], gain=0.10, bright=900 + i * 300, a=1.0)
    drone(75 + i * 4, 4.8, ch[0] - 12, gain=0.08)
for k in range(48): pluck(79 + k * 0.25, [D, F, A, E + 12][k % 4] + 36, gain=0.035 + k * 0.0008, dec=0.7, pan=(-0.5 if k % 2 else 0.5))
riser(87, 4.2, gain=0.15)
# 91–107  the doors open, into the dark: drums
for b in range(24): boom(91.6 + b * 0.667, gain=0.42 if b % 4 == 0 else 0.22, f0=75 if b % 4 == 0 else 95)
drone(91, 16, D - 24, gain=0.12, a=0.5, r=2, bright=180)
for i, ch in enumerate([[D, F, A], [Bb, D, F], [C, E, G], [A, C + 12, E + 12]]):
    pad(95 + i * 3, 3.6, [n + 12 for n in ch], gain=0.08, bright=800, a=0.8, r=1)
riser(104, 4, gain=0.18)
# 107–112.5  the chamber lights up: the big swell
pad(108.0, 2.2, [Bb, D + 12, F + 12, Bb + 12], gain=0.16, bright=2200, a=0.3, r=0.6)
pad(110.1, 2.6, [C, E + 12, G + 12, C + 24], gain=0.16, bright=2400, a=0.3, r=0.8)
drone(108, 4.5, Bb - 24, gain=0.12, a=0.2, r=1)
boom(108.1, gain=0.5, f0=55)
for k in range(12): bell(108.6 + k * 0.35, [70, 74, 77, 82, 72, 76, 79, 84, 81, 86, 89, 93][k], gain=0.04, pan=(k % 2 - 0.5))
# 112.5–122.5  the guardian: drone, heartbeat, riser, hit
drone(112.4, 10.5, D - 24, gain=0.16, a=1.5, r=0.3, bright=160)
drone(114, 9, D - 23, gain=0.06, a=3, r=0.3, bright=400)
for k in range(10): heart(113.1 + k * 0.85, gain=0.42)
riser(117.5, 3.3, gain=0.32)
boom(120.8, gain=0.7, f0=50)
pad(120.8, 2.0, [D, D + 1, A, D + 12], gain=0.14, bright=1500, a=0.02, r=1.8)
boom(122.1, gain=0.55, f0=45)

mix = np.stack([L, Rr], 1)
# soft reverb: a few feedback delays
for d, g in ((0.031, 0.35), (0.047, 0.3), (0.073, 0.25), (0.113, 0.2), (0.167, 0.15)):
    k = int(d * SR)
    mix[k:] += mix[:-k] * g * np.array([1, 0.85]) if d < 0.1 else mix[:-k] * g * np.array([0.85, 1])
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89
fade = int(1.5 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write(sys.argv[1], mix, SR)
print('ok', mix.shape[0] / SR)
