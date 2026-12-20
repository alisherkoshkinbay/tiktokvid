# Score + extra hits for "The Warden's Island — Part 2", synthesized with numpy. Times are edit seconds.
import numpy as np, soundfile as sf, sys, os
SR = 44100
OUT, DUR, SND = sys.argv[1], float(sys.argv[2]), sys.argv[3]
N = int(SR * DUR)
L = np.zeros(N); Rr = np.zeros(N)
rng = np.random.default_rng(7)

def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus
    ai = min(n, int(a * SR)); ri = min(n - ai, int(r * SR))
    if ai: e[:ai] = np.linspace(0, sus, ai)
    if ri: e[n - ri:] = np.linspace(sus, 0, ri)
    return e
def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 2), len(x))
def highpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(X / (1 + (fc / f) ** 2), len(x))
def add(t0, sig, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i < 0: sig = sig[-i:]; i = 0
    j = min(N, i + len(sig))
    if i >= N or j <= i: return
    s = sig[:j - i] * gain
    L[i:j] += s * np.sqrt(0.5 * (1 - pan)); Rr[i:j] += s * np.sqrt(0.5 * (1 + pan))

def pad(t0, dur, notes, gain=0.12, bright=900, a=1.2, r=1.5):
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in notes:
        for d in (-0.08, 0.0, 0.07):
            ph = rng.random()
            x += 2 * ((t * hz(m + d) + ph) % 1) - 1
    x = lowpass(x, bright) * env(n, a, r) / (len(notes) * 3) * gain * 4
    add(t0, x, -0.3); add(t0 + 0.013, x, 0.3)
def pluck(t0, m, gain=0.10, dec=1.2, pan=0.0, bright=1.0):
    n = int((dec + 0.1) * SR); t = np.arange(n) / SR; f = hz(m)
    x = (np.sin(2 * np.pi * f * t) + 0.3 * bright * np.sin(4 * np.pi * f * t) + 0.12 * bright * np.sin(6 * np.pi * f * t)) * np.exp(-t * 4.0 / dec)
    x[:60] *= np.linspace(0, 1, 60)
    add(t0, x, pan, gain)
def bass(t0, m, dur=0.2, gain=0.16):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    x = lowpass(2 * ((t * f) % 1) - 1, 380) + 0.6 * np.sin(2 * np.pi * f * t)
    x *= np.exp(-t * 7) * env(n, 0.004, 0.03)
    add(t0, x, 0, gain)
def bell(t0, m, gain=0.08, pan=0.0):
    n = int(4 * SR); t = np.arange(n) / SR; f = hz(m)
    x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for a, r, d in [(1, 1, 0.9), (0.5, 2.76, 1.6), (0.3, 5.4, 2.5), (0.2, 8.9, 3.5)])
    add(t0, x, pan, gain)
def drone(t0, dur, m, gain=0.10, a=2, r=2, bright=300):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.003 * t) + 0.4 * (2 * ((t * f * 1.001) % 1) - 1)
    add(t0, lowpass(x, bright) * env(n, a, r) * gain)
def boom(t0, gain=0.5, f0=70, dec=3.2):
    n = int(2.2 * SR); t = np.arange(n) / SR
    f = f0 * np.exp(-t * 3) + 30
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec)
    x += lowpass(rng.standard_normal(n), 500) * np.exp(-t * 14) * 0.7
    add(t0, x, 0, gain)
def kick(t0, gain=0.35):
    n = int(0.35 * SR); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(55 + 110 * np.exp(-t * 30)) / SR) * np.exp(-t * 9)
    add(t0, x, 0, gain)
def snare(t0, gain=0.16, pan=0.0):
    n = int(0.3 * SR); t = np.arange(n) / SR
    x = highpass(rng.standard_normal(n), 900) * np.exp(-t * 16) + 0.4 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    add(t0, x, pan, gain)
def tom(t0, m=45, gain=0.25, pan=0.0):
    n = int(0.6 * SR); t = np.arange(n) / SR; f = hz(m)
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t * 20))) / SR) * np.exp(-t * 6)
    add(t0, x, pan, gain)
def hat(t0, gain=0.04, pan=0.3):
    n = int(0.05 * SR); x = highpass(rng.standard_normal(n), 6000) * np.exp(-np.arange(n) / SR * 80)
    add(t0, x, pan, gain)
def riser(t0, dur, gain=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    x = lowpass(rng.standard_normal(n), 2500) * (t / dur) ** 2.5
    s = np.sin(2 * np.pi * np.cumsum(200 + 800 * (t / dur) ** 2) / SR) * (t / dur) ** 3 * 0.3
    add(t0, x + s, 0, gain)
def whoosh(t0, gain=0.12, dur=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    e = np.sin(np.pi * t / dur) ** 2
    x = lowpass(highpass(rng.standard_normal(n), 400), 2200) * e
    add(t0 - dur * 0.55, x, rng.uniform(-0.4, 0.4), gain)
def heart(t0, gain=0.5):
    for dt, g in ((0, 1), (0.2, 0.7)):
        n = int(0.4 * SR); t = np.arange(n) / SR
        add(t0 + dt, np.sin(2 * np.pi * (55 * np.exp(-t * 6) + 35) * t) * np.exp(-t * 11), 0, gain * g)
def tick(t0, gain=0.05):
    n = int(0.06 * SR); x = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 90)
    add(t0, lowpass(x, 3000), rng.uniform(-0.5, 0.5), gain)
def ogg(t0, name, gain=1.0, pan=0.0):
    x, sr = sf.read(os.path.join(SND, name + '.ogg'), always_2d=True); x = x.mean(1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    add(t0, x, pan, gain)

D, F, A, C, G, Bb, E = 50, 53, 57, 48, 55, 46, 52     # D minor (octave 3)
BEAT = 60 / 140
def groove(t0, t1, prog, full=True, gain=1.0):
    """Chase drums + driving bass in 16ths over a chord progression, a bar (4 beats) per chord."""
    b = 0; t = t0
    while t < t1 - 0.01:
        root = prog[(b // 4) % len(prog)]
        kick(t, 0.33 * gain) if b % 4 in (0, 2) or (full and b % 8 == 7) else None
        if b % 4 in (1, 3): snare(t, 0.15 * gain)
        for k in range(4):
            tt = t + k * BEAT / 4
            if tt >= t1: break
            bass(tt, root - 12 + (12 if k == 3 and b % 2 else 0), BEAT / 4 * 0.9, 0.13 * gain)
            if full: hat(tt, 0.035 * gain if k % 2 else 0.05 * gain, pan=0.35 if k % 2 else -0.2)
        if full and b % 8 == 6:
            for k, m in enumerate((45, 43)): tom(t + k * BEAT / 2, m, 0.2 * gain, pan=-0.3 + k * 0.6)
        b += 1; t += BEAT
    return t

# 0 – 7.1 · the standoff: the roar is under way, heartbeat drone, the crystal, the lights fail
boom(0.0, 0.55, 50)
drone(0, 7.6, D - 24, gain=0.17, a=0.2, r=0.8, bright=170)
drone(0.5, 7, D - 23, gain=0.05, a=2.5, r=0.8, bright=450)
pad(0.2, 4.0, [D + 12, F + 12, A + 12], gain=0.07, bright=600, a=1.5, r=1)
for k in range(4): heart(0.7 + k * 0.8, 0.35)
riser(2.6, 1.45, 0.12)
pad(4.05, 2.2, [Bb, D + 12, F + 12, A + 12], gain=0.13, bright=2400, a=0.05, r=1.4)     # he takes it
for k, m in enumerate((86, 89, 93, 98)): bell(4.05 + k * 0.09, m, 0.04, pan=k % 2 - 0.5)
for k in range(14): tick(5.25 + k * 0.08, 0.06)                                         # flicker
boom(5.25, 0.25, 90)
riser(6.0, 1.15, 0.22)
# 7.15 – 14.6 · RUN
whoosh(7.15, 0.15); boom(7.15, 0.5, 60)
groove(7.15, 14.6, [D, D, Bb, C])
for k in range(8): pluck(7.15 + k * BEAT * 2, [D, F, A, D + 12, C + 12, A, F, E][k] + 24, gain=0.05, dec=0.5, pan=0.3)
boom(9.95, 0.55, 55)                                                                    # sonic boom on the pillar
whoosh(11.15, 0.1); whoosh(13.95, 0.1)
# 14.65 – 18.45 · the gate comes down … silence … BOOM
boom(14.65, 0.6, 50)
drone(14.65, 4.0, D - 24, gain=0.15, a=0.05, r=0.3, bright=200)
pad(14.8, 3.6, [D + 12, D + 13, A + 12], gain=0.07, bright=700, a=0.8, r=0.4)
for k in range(4): heart(15.3 + k * 0.75, 0.3)
riser(16.3, 2.15, 0.3)
boom(18.45, 0.8, 45)
pad(18.45, 1.6, [D, A, D + 12, F + 12], gain=0.14, bright=1800, a=0.01, r=1.4)
# 18.6 – 37.15 · THE CHASE
t = groove(18.75, 37.15, [D, Bb, C, A])
for k in range(int((37.15 - 18.75) / (BEAT * 4))):
    root, ch = [(D, [D, F, A]), (Bb, [Bb, D, F]), (C, [C, E, G]), (A, [A, C + 12, E])][k % 4]
    pad(18.75 + k * BEAT * 4, BEAT * 4 + 0.3, [n + 12 for n in ch], gain=0.07, bright=1200, a=0.15, r=0.3)
    for j in range(8): pluck(18.75 + k * BEAT * 4 + j * BEAT / 2, ch[j % 3] + 24 + (12 if j in (3, 7) else 0), gain=0.04, dec=0.4, pan=0.4 if j % 2 else -0.4)
for tc in (19.35, 23.45, 27.75, 31.15): whoosh(tc, 0.12)
boom(26.05, 0.55, 55)                                                                   # the house
riser(34.9, 2.25, 0.25)
# 37.15 – 53.1 · into the plane, the turn under fire
boom(37.15, 0.55, 60); whoosh(37.15, 0.18)
drone(37.15, 16, D - 24, gain=0.10, a=0.3, r=1, bright=200)
groove(37.6, 52.9, [D, D, Bb, C], full=False, gain=0.8)
for k in range(4): pad(37.6 + k * 3.43 * 1.1, 4.0, [n + 12 for n in [[D, F, A], [Bb, D, F], [G, Bb, D + 12], [A, C + 12, E + 12]][k]], gain=0.07, bright=900, a=0.6, r=0.8)
boom(41.2, 0.35, 65)                                                                    # its roar from the jetty
boom(43.95, 0.6, 50)                                                                    # the splash
for tc in (40.65, 44.65, 48.15): whoosh(tc, 0.1)
riser(50.4, 2.75, 0.3)
# 53.15 – 58.1 · TAKE-OFF: the big lift
boom(53.15, 0.6, 50)
for k, ch in enumerate(([F, A, C + 12, F + 12], [C, E + 12, G + 12, C + 24])):
    pad(53.15 + k * 2.5, 3.0, ch, gain=0.16, bright=2600, a=0.15, r=0.9)
    drone(53.15 + k * 2.5, 2.9, ch[0] - 12, gain=0.10, a=0.1, r=0.5, bright=400)
for k in range(16): pluck(53.15 + k * BEAT / 2, [F, A, C + 12, F + 12, C, E + 12, G + 12, C + 24][(k // 2) % 8] + 24, gain=0.05, dec=0.6, pan=0.4 if k % 2 else -0.4)
for k in range(8): kick(53.15 + k * BEAT, 0.22); tom(53.15 + k * BEAT + BEAT / 2, 50, 0.1)
# 58.15 – 81.5 · the beams: night, wonder, then the answer from the sea
drone(58.15, 23.5, D - 24, gain=0.10, a=2, r=2, bright=220)
for i, ch in enumerate([[D, F, A], [Bb, D, F], [G, Bb, D + 12], [A, C + 12, E + 12]]):
    pad(58.15 + i * 4, 5, [n + 12 for n in ch], gain=0.08, bright=900, a=1.2, r=1.5)
for t, m in [(59.2, 74), (60.4, 77), (61.6, 81), (63.0, 79), (66.0, 74), (67.5, 76), (69.0, 72)]: bell(t, m, 0.045, pan=rng.uniform(-0.5, 0.5))
boom(64.65, 0.5, 50)                                                                    # lightning
riser(68.5, 6.1, 0.2)
boom(74.65, 0.6, 42)                                                                    # the purple beam
pad(74.65, 7.0, [D, 56, D + 12, F + 12], gain=0.14, bright=1300, a=0.2, r=2.5)    # D minor with a tritone
drone(74.65, 7.0, D - 24, gain=0.16, a=0.1, r=1.5, bright=180)
for k in range(8): heart(75.6 + k * 0.75, 0.32)
# 81.55 · black — the last hit, TO BE CONTINUED
boom(81.55, 0.9, 40, dec=1.6)
pad(81.55, 3.6, [D, A, D + 12, F + 12, A + 12], gain=0.12, bright=1600, a=0.01, r=3.4)
bell(81.6, 86, 0.05); bell(82.4, 81, 0.04)

mix = np.stack([L, Rr], 1)
for d, g in ((0.031, 0.32), (0.047, 0.28), (0.073, 0.22), (0.113, 0.18), (0.167, 0.13), (0.23, 0.09)):
    k = int(d * SR)
    mix[k:] += mix[:-k] * g * (np.array([1, 0.85]) if d < 0.1 else np.array([0.85, 1]))
mix /= np.max(np.abs(mix)) + 1e-9
mix *= 0.89
fade = int(1.2 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write(OUT, mix, SR)
print('ok', mix.shape[0] / SR)
