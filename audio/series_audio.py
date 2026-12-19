"""Cue-driven soundtrack generator for the chapter series (original procedural music + SFX, no samples, no voice).
The page exports cues (music moods, positional SFX, ambience beds) via getAudioCues(); this renders them.
usage: python3 audio/series_audio.py build/series/ch1_cues.json build/series/ch1.wav
"""
import json, os, sys
import numpy as np
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from synth import (SR, rng, tt, lp, hp, bp, noise, mtof, adsr, piano, pad, strings_trem, bell, bass_pluck,
                   whoosh, crackle, click_bone, step_grass, vwoop, boom, reverb)

CUES = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
DUR = CUES['duration']
N = int(SR * DUR) + 2 * SR
music = np.zeros((2, N)); sfx = np.zeros((2, N)); amb = np.zeros((2, N))


def add(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(round(t0 * SR))
    if i >= N or gain == 0: return
    if sig.ndim == 1:
        pan = float(np.clip(pan, -1, 1))
        sig = np.vstack([sig * np.sqrt(0.5 * (1 - pan)), sig * np.sqrt(0.5 * (1 + pan))])
    if i < 0:
        sig = sig[:, -i:]; i = 0
    n = min(sig.shape[1], N - i)
    buf[:, i:i + n] += sig[:, :n] * gain


def window(sig, fin=0.6, fout=1.2):
    """fade a music section in/out so neighbouring moods crossfade"""
    n = sig.shape[-1]; e = np.ones(n)
    a = min(n, int(fin * SR)); b = min(n, int(fout * SR))
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] *= np.linspace(1, 0, b)
    return sig * e


# ---------------- music ----------------
Dm = [50, 53, 57]; Bb = [46, 50, 53]; F = [53, 57, 60]; C = [48, 52, 55]; Gm = [55, 58, 62]; A = [45, 49, 52]
BAR = 3.5; E8 = BAR / 8


def section(t0, t1):
    d = t1 - t0 + 2.0
    return np.zeros((2, int(d * SR) + SR)), d


def sadd(buf, t, sig, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= buf.shape[1]: return
    if sig.ndim == 1: sig = np.vstack([sig * np.sqrt(0.5 * (1 - pan)), sig * np.sqrt(0.5 * (1 + pan))])
    n = min(sig.shape[1], buf.shape[1] - i); buf[:, i:i + n] += sig[:, :n] * g


def m_arp(t0, t1, prog, bright, vel, padg=0.85, oct_=12, final=False):
    s, d = section(t0, t1); L = t1 - t0; nb = int(np.ceil(L / BAR))
    for b in range(nb):
        ch = prog[b % len(prog)]; tb = b * BAR
        last = final and b == nb - 1
        sadd(s, tb, pad([n - 12 for n in ch] + [ch[0]], min(BAR + 1.4, L - tb + 1.6), bright=bright, att=1.0, rel=1.5), padg)
        if last:
            for k, m in enumerate([65, 69, 72, 77, 81]): sadd(s, tb + k * 0.09, piano(m, 6, 0.9), 1.0)
            sadd(s, tb + 0.1, bell(84, 6), 1.0); break
        arp = [ch[0] + oct_, ch[1] + oct_, ch[2] + oct_, ch[1] + oct_ + 12, ch[2] + oct_, ch[0] + oct_ + 12, ch[1] + oct_, ch[2] + oct_]
        for k, m in enumerate(arp):
            if tb + k * E8 > L: break
            sadd(s, tb + k * E8, piano(m, 2.5, vel * (0.75 + 0.2 * (k % 2 == 0))), 0.9, 0.3 * np.sin(k * 1.3))
    return s


def m_night(t0, t1, i=1.0):
    s, d = section(t0, t1); L = t1 - t0; prog = [Dm, Gm, Bb, A]
    for b in range(int(np.ceil(L / BAR))):
        ch = prog[b % 4]; tb = b * BAR
        sadd(s, tb, pad([n - 12 for n in ch], BAR + 1.5, bright=700, att=1.5), 0.85)
        for k in range(4):
            if rng.random() < 0.6 and tb + k * BAR / 4 < L:
                sadd(s, tb + k * BAR / 4 + rng.random() * 0.1, piano(ch[rng.integers(0, 3)] + 24, 3, 0.5), 0.7, rng.uniform(-0.5, 0.5))
    x = tt(L + 1.5); sadd(s, 0, np.sin(2 * np.pi * mtof(26) * x) * adsr(len(x), 2, 0, 1, 1.5) * 0.18)
    return s * (0.7 + 0.3 * i)


def m_eerie(t0, t1, i=0.7):
    s, d = section(t0, t1); L = t1 - t0
    x = tt(L + 1.5); vib = np.sin(2 * np.pi * 5.5 * x) * 0.01
    e = np.sin(2 * np.pi * np.cumsum(mtof(75) * (1 + vib)) / SR) + 0.6 * np.sin(2 * np.pi * np.cumsum(mtof(76.3) * (1 - vib)) / SR)
    sadd(s, 0, e * adsr(len(x), 2, 0, 1, 1.5) * 0.05 * i, 1, 0.3)
    sadd(s, 0, pad([38, 45, 51], L + 1.5, 500, att=2.5, rel=1.5), 0.7)
    sadd(s, 0, np.sin(2 * np.pi * mtof(26) * x) * adsr(len(x), 2, 0, 1, 1.5) * 0.2)
    for tb in np.arange(1.0, L, 4.3): sadd(s, tb, bell(rng.choice([74, 75, 81]), 4), 0.45 * i, rng.uniform(-0.6, 0.6))
    return s


def tick():
    return hp(noise(0.03), 6000) * np.exp(-tt(0.03) * 150)


def kick():
    x = tt(0.5); return np.sin(2 * np.pi * np.cumsum(np.linspace(110, 40, len(x))) / SR) * np.exp(-x * 8)


def snare():
    x = tt(0.3); return (bp(noise(0.3), 1200, 7000) * np.exp(-x * 18) + np.sin(2 * np.pi * 190 * x) * np.exp(-x * 30) * 0.6)


def m_tension(t0, t1, i=0.6):
    s, d = section(t0, t1); L = t1 - t0; prog = [Dm, Bb, Gm, A]
    for b in range(int(np.ceil(L / BAR))):
        ch = prog[b % 4]
        sadd(s, b * BAR, strings_trem(ch + [ch[0] + 12], min(BAR + 0.4, L - b * BAR + 1.2), rate=6 + 8 * i, bright=1200 + 1500 * i), 0.7 + 0.6 * i)
    if i >= 0.5:
        t, k = 0.0, 0
        while t < L:
            sadd(s, t, bass_pluck(38 if (k % 8) < 6 else 41, 0.35), 0.8 + 0.8 * i)
            if i > 0.65: sadd(s, t, tick(), 0.1, 0.4 if k % 2 else -0.4)
            t += E8; k += 1
    x = tt(L + 1.5); sadd(s, 0, np.sin(2 * np.pi * mtof(26) * x) * adsr(len(x), 1.5, 0, 1, 1.5) * 0.16)
    return s


def m_action(t0, t1, i=1.0):
    s, d = section(t0, t1); L = t1 - t0; prog = [Dm, Bb, C, A]
    for b in range(int(np.ceil(L / BAR))):
        ch = prog[b % 4]; tb = b * BAR
        sadd(s, tb, strings_trem(ch + [ch[0] + 12], min(BAR + 0.3, L - tb + 1.2), rate=16, bright=3000), 1.1 * i)
        for k in range(16):
            tk = tb + k * E8 / 2
            if tk > L: break
            sadd(s, tk, bass_pluck((38 if b % 4 != 3 else 45) + (12 if k % 4 == 2 else 0), 0.25), 1.2 * i)
            sadd(s, tk, tick(), 0.08, 0.5 if k % 2 else -0.5)
        for k in range(4):
            if tb + k * BAR / 4 > L: break
            sadd(s, tb + k * BAR / 4, kick(), 0.9 * i)
            if k % 2: sadd(s, tb + k * BAR / 4, snare(), 0.35 * i)
    return s


def m_sad(t0, t1, i=0.6):
    s, d = section(t0, t1); L = t1 - t0
    x = tt(L + 1.5); sadd(s, 0, np.sin(2 * np.pi * mtof(26) * x) * adsr(len(x), 1.5, 0, 1, 2) * 0.18)
    mel = [62, 65, 69, 67, 65, 64, 62, 60, 62, 57]
    t, k = 1.2, 0
    while t < L - 0.5:
        sadd(s, t, piano(mel[k % len(mel)], 4, 0.55 + 0.25 * i), 0.8, 0.2 * (k % 2 * 2 - 1)); t += 1.25 + (k % 3 == 2) * 0.6; k += 1
    prog = [[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 52], [33, 40, 45, 49]]
    for b in range(int(np.ceil(L / (BAR * 1.5)))):
        sadd(s, b * BAR * 1.5, pad(prog[b % 4], BAR * 1.5 + 2, 600 + 400 * i, att=2, rel=2), 0.6 + 0.2 * i)
    return s


def m_riser(t0, t1):
    s, d = section(t0, t1); L = max(0.3, t1 - t0)
    x = tt(L); fr = np.linspace(200, 1400, len(x))
    r = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.linspace(0, 1, len(x)) ** 2 * 0.15
    r += bp(noise(L), 800, 6000) * np.linspace(0, 1, len(x)) ** 3 * 0.12
    for tk in np.arange(0, L, max(0.12, L / 14)): sadd(s, tk, kick(), 0.35 + 0.5 * tk / L)
    sadd(s, 0, r, 1.4)
    return s


def flute(m, d, vib=5.2, bright=2600, vel=1.0):
    x = tt(d); f = mtof(m) * (1 + 0.006 * np.sin(2 * np.pi * vib * x) * np.clip(x * 2 - 0.2, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    breath = bp(noise(d), 1500, 5000) * 0.05
    env = adsr(len(x), 0.06, 0.15, 0.8, min(0.35, d * 0.4))
    return lp(tone + breath, bright) * env * 0.22 * vel


def pizz(m, vel=1.0):
    x = tt(0.6); f = mtof(m)
    return lp(np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x) + 0.2 * np.sign(np.sin(2 * np.pi * f * x)) * 0.3, 2200) * np.exp(-x * 9) * 0.22 * vel


def m_pastoral(t0, t1, i=1.0):
    # gentle major-key theme: flute melody with vibrato over pizzicato strings and a warm pad
    s, d = section(t0, t1); L = t1 - t0
    Fm = [53, 57, 60]; Cm = [48, 52, 55]; Dmm = [50, 53, 57]; Bbm = [46, 50, 53]
    prog = [Fm, Cm, Dmm, Bbm]; bar = 3.2; nb = int(np.ceil(L / bar))
    mel = [[72, 74, 76, 72], [76, 74, 72, 67], [69, 72, 74, 72], [70, 69, 67, 65]]
    for b in range(nb):
        ch = prog[b % 4]; tb = b * bar
        sadd(s, tb, pad([m + 12 for m in ch], bar + 1.2, 1400, att=0.8, rel=1.4), 0.32 * i)
        for k in range(8):
            m = ch[k % 3] + (12 if k % 4 == 3 else 0)
            sadd(s, tb + k * bar / 8, pizz(m, 0.8 + 0.2 * (k % 2 == 0)), 0.9 * i, -0.3 + 0.6 * (k % 2))
        sadd(s, tb, bass_pluck(ch[0] - 12, 1.2), 0.5 * i)
        if b >= 1 or L < 8:
            notes = mel[b % 4]
            for k, m in enumerate(notes):
                dur = bar / 4 * (1.6 if k == 3 else 0.95)
                sadd(s, tb + k * bar / 4, flute(m, dur, vel=0.9 + 0.1 * (k == 0)), 1.0 * i, 0.15)
    return s


def m_forest(t0, t1, i=1.0):
    # night in the pines: a lonely minor flute line over a cold, slow pad and a distant frame-drum pulse
    s, d = section(t0, t1); L = t1 - t0
    Am = [57, 60, 64]; Fm = [53, 57, 60]; Cm = [48, 52, 55]; Em = [52, 55, 59]
    prog = [Am, Fm, Cm, Em]; bar = 4.0; nb = int(np.ceil(L / bar))
    mel = [[76, 74, 72, 71], [72, 69, None, 67], [69, 72, 74, 76], [71, None, 68, 69]]
    for b in range(nb):
        ch = prog[b % 4]; tb = b * bar
        sadd(s, tb, pad([m - 12 for m in ch], bar + 1.8, 900, att=1.4, rel=1.8), 0.55 * i)
        x = tt(0.5); drum = lp(noise(0.5), 160) * np.exp(-x * 9) + np.sin(2 * np.pi * 58 * x) * np.exp(-x * 7) * 0.6
        for k in [0, 2.5]:
            if tb + k < L: sadd(s, tb + k, drum, 0.32 * i, -0.2)
        if b >= 1:
            for k, m in enumerate(mel[b % 4]):
                if m is None: continue
                sadd(s, tb + k * bar / 4 + 0.05, flute(m - 12, bar / 4 * (1.8 if k == 3 else 1.05), vib=4.6, bright=1900, vel=0.85), 0.9 * i, 0.25)
    return s


def m_stinger(i=0.8):
    return sum(pad([m], 2.5, 3000, att=0.02, rel=1.5) for m in [62, 63, 68, 69]) * (0.9 + 0.6 * i)


def m_hit():
    x = tt(2.5)
    return (np.sin(2 * np.pi * np.cumsum(np.linspace(90, 32, len(x))) / SR) * np.exp(-x * 3) * 0.9
            + hp(noise(2.5), 4000) * np.exp(-x * 2.2) * 0.18)


for c in CUES['music']:
    mood = c['mood']; i = c.get('i', 1.0)
    if isinstance(c['t'], list):
        t0, t1 = c['t']
        if mood == 'silence': continue
        if mood == 'riser': add(music, t0, m_riser(t0, t1)); continue
        if mood == 'dusk': s = m_arp(t0, t1, [Dm, Bb, F, C], 1500, 0.75 * (0.6 + 0.4 * i))
        elif mood == 'hero': s = m_arp(t0, t1, [F, C, Dm, Bb], 1800, 0.85)
        elif mood == 'dawn': s = m_arp(t0, t1, [F, C, Dm, Bb], 1600, 0.8, final=c.get('final', False))
        elif mood == 'night': s = m_night(t0, t1, i)
        elif mood == 'eerie': s = m_eerie(t0, t1, i)
        elif mood == 'tension': s = m_tension(t0, t1, i)
        elif mood == 'action': s = m_action(t0, t1, i)
        elif mood == 'sad': s = m_sad(t0, t1, i)
        elif mood == 'pastoral': s = m_pastoral(t0, t1, i)
        elif mood == 'forest': s = m_forest(t0, t1, i)
        else: raise SystemExit('unknown mood ' + mood)
        L = t1 - t0
        s = s[:, :int((L + (3.5 if c.get('final') else 1.2)) * SR)]
        add(music, t0, window(s, 0.6, 3.0 if c.get('final') else 1.2))
    else:
        if mood == 'stinger': add(music, c['t'], m_stinger(i), 0.5)
        elif mood == 'hit': add(music, c['t'], m_hit(), 1.0)

# ---------------- sfx ----------------


def bone_rattle(d):
    s = np.zeros(int(d * SR) + SR)
    for k in range(int(d / 0.05)): sadd2(s, k * 0.05 + rng.uniform(0, 0.02), click_bone(0.7))
    return s


def sadd2(buf, t, sig, g=1.0):
    i = int(t * SR); n = min(len(sig), len(buf) - i)
    if n > 0: buf[i:i + n] += sig[:n] * g


def scream(d):
    x = tt(d); sc = np.zeros_like(x)
    for base in (310, 470, 640, 890):
        f = base * (1 + 0.06 * np.sin(2 * np.pi * 7 * x) + 0.03 * lp(rng.standard_normal(len(x)), 20) * 30)
        sc += np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25
    sc = bp(sc, 300, 5000) * (0.7 + 0.3 * np.sin(2 * np.pi * 28 * x)) + bp(noise(d), 1500, 7000) * 0.3
    return np.tanh(sc * 2) * adsr(len(x), 0.05, 0.1, 0.8, min(0.4, d / 2))


def growl():
    x = tt(1.2); f = 95 * (1 + 0.08 * np.sin(2 * np.pi * 3 * x))
    return bp(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * x / 1.2), 150, 1500)


def fuse_hiss(d):
    x = tt(d); h = hp(noise(d), 2500, 4) * np.minimum(1, x / 0.05) * (0.6 + 0.4 * x / max(x[-1], 1e-3))
    return h * (1 + 0.15 * np.sin(2 * np.pi * 13 * x)) * np.minimum(1, (x[-1] - x) / 0.06 + 0.001)


def twang():
    x = tt(0.6)
    return (np.sin(2 * np.pi * 190 * x) + 0.5 * np.sin(2 * np.pi * 410 * x)) * np.exp(-x * 9) + bp(noise(0.6), 2000, 6000) * np.exp(-x * 40)


def creak(d):
    x = tt(d); return bp(noise(d), 600, 1400) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * x))) * np.linspace(0.2, 1, len(x))


def thunk(wood=True):
    x = tt(0.5)
    if wood: return np.sin(2 * np.pi * 120 * x) * np.exp(-x * 18) + bp(noise(0.5), 800, 3000) * np.exp(-x * 40) + np.sin(2 * np.pi * 520 * x) * np.exp(-x * 12) * 0.3
    return lp(noise(0.5), 600) * np.exp(-x * 25) * 1.4 + np.sin(2 * np.pi * 85 * x) * np.exp(-x * 20)


def sizzle(d):
    x = tt(d); return (hp(noise(d), 3000) * 0.5 + crackle(d, 50)) * np.minimum(1, x / 0.3) * np.minimum(1, (x[-1] - x) / 0.6 + 0.001)


def splash():
    x = tt(1.6)
    return (bp(noise(1.6), 300, 5000) * np.exp(-x * 3.5) + lp(noise(1.6), 300) * np.exp(-x * 6) * 1.5) * np.minimum(1, x / 0.01)


def poof():
    x = tt(0.6); return bp(noise(0.6), 300, 2500) * np.exp(-x * 7) * np.minimum(1, x / 0.02)


def voice(d, v=1.0, seed=0):
    # gibberish syllables: a pitched buzz through two moving formants (no words)
    r = np.random.default_rng(seed); s = np.zeros(int((d + 0.3) * SR)); t = 0.0
    base = 150 * v
    while t < d - 0.05:
        L = r.uniform(0.07, 0.16); x = tt(L)
        f0 = base * r.uniform(0.9, 1.25) * (1 + 0.15 * np.sin(np.pi * x / L))
        src = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f0) / SR)
        f1, f2 = r.choice([(700, 1200), (400, 2000), (300, 900), (550, 1700), (350, 2300)])
        y = bp(src, f1 * 0.8, f1 * 1.25) + 0.6 * bp(src, f2 * 0.85, f2 * 1.2)
        y *= np.sin(np.pi * x / L) ** 0.6
        i = int(t * SR); s[i:i + len(y)] += y[:len(s) - i]
        t += L + (r.uniform(0.02, 0.06) if r.random() > 0.15 else r.uniform(0.15, 0.25))
    return lp(s, 3800) * 0.6


def bronze_bell(m=43):
    d = 6.0; x = tt(d); f = mtof(m)
    parts = [(0.5, 1.0, 0.9), (1.0, 0.8, 1.3), (1.19, 0.5, 1.8), (1.5, 0.35, 2.2), (2.0, 0.45, 2.6), (2.52, 0.25, 3.4), (3.0, 0.2, 4.0), (4.07, 0.12, 5.5)]
    s = sum(a * np.sin(2 * np.pi * f * r * x + r) * np.exp(-x * dk * 0.35) for r, a, dk in parts)
    s *= 1 + 0.15 * np.sin(2 * np.pi * 2.3 * x)
    strike = hp(noise(0.05), 1500) * np.exp(-tt(0.05) * 80) * 0.6
    s[:len(strike)] += strike
    return s * 0.4


def groan(d=1.6, pitch=1.0):
    x = tt(d); f0 = 85 * pitch * (1 + 0.25 * np.sin(np.pi * x / d)) * (1 + 0.03 * np.sin(2 * np.pi * 6 * x))
    src = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) + 0.4 * noise(d)
    y = bp(src, 250, 700) + 0.5 * bp(src, 900, 1400)
    return lp(y, 1800) * np.sin(np.pi * x / d) ** 0.8 * 0.5


def hurt():
    x = tt(0.25); return (lp(noise(0.25), 900) * np.exp(-x * 22) * 1.2 + np.sin(2 * np.pi * np.cumsum(np.linspace(300, 140, len(x))) / SR) * np.exp(-x * 14) * 0.6)


duck_at = []
for e in CUES['sfx']:
    t = e['t']; t1 = e.get('t1', t); g = e.get('gain', 1.0); p = e.get('pan', 0.0); ty = e['type']; d = max(0.05, t1 - t)
    run = e.get('run', False)
    if ty == 'skeleton_step': add(sfx, t, click_bone(), 0.2 * (1.3 if run else 1) * g, p)
    elif ty == 'creeper_step': add(sfx, t, step_grass(1.0), 0.13 * g, p)
    elif ty == 'enderman_step': add(sfx, t, step_grass(1.0, 120), 0.2 * (1.3 if run else 1) * g, p)
    elif ty == 'tp_out': add(sfx, t - 0.05, vwoop(False), 0.4 * g, p)
    elif ty == 'tp_in': add(sfx, t - 0.05, vwoop(True), 0.4 * g, p)
    elif ty == 'scream': add(sfx, t, scream(d), 0.2 * g, p)
    elif ty == 'rattle': add(sfx, t, bone_rattle(d), 0.16 * g, p)
    elif ty == 'pick': add(sfx, t, step_grass(2.0, 300), 0.35 * g, p); add(sfx, t, crackle(0.25, 40) * 0.5, 0.35 * g, p)
    elif ty == 'place': add(sfx, t, step_grass(2.5, 150), 0.4 * g, p); add(sfx, t, lp(noise(0.2), 150) * np.exp(-tt(0.2) * 20), 0.4 * g, p)
    elif ty == 'fuse': add(sfx, t, fuse_hiss(d), 0.09 * g, p)
    elif ty == 'hiss': add(sfx, t, fuse_hiss(d), 0.08 * g, p)
    elif ty == 'burn': add(sfx, t, sizzle(d), 0.12 * g, p)
    elif ty == 'whoosh': add(sfx, t - 0.3, whoosh(0.9, 150, 1800), 0.12 * g, p)
    elif ty == 'whoosh_title': add(sfx, t - 0.2, whoosh(1.2, 200, 2500), 0.12 * g, p)
    elif ty == 'hurt': add(sfx, t, hurt(), 0.3 * g, p)
    elif ty == 'poof': add(sfx, t, poof(), 0.3 * g, p)
    elif ty == 'bow_draw': add(sfx, t, creak(d), 0.08 * g, p)
    elif ty == 'bow_release': add(sfx, t, twang(), 0.3 * g, p)
    elif ty == 'arrow_fly': add(sfx, t, whoosh(d + 0.05, 800, 4000), 0.35 * g, p)
    elif ty == 'arrow_wood': add(sfx, t, thunk(True), 0.45 * g, p)
    elif ty == 'arrow_mob': add(sfx, t, thunk(False), 0.45 * g, p)
    elif ty == 'growl': add(sfx, t, growl(), 0.25 * g, p)
    elif ty == 'splash': add(sfx, t, splash(), 0.35 * g, p)
    elif ty == 'tinnitus': x = tt(4.5); add(sfx, t, np.sin(2 * np.pi * 3150 * x) * np.exp(-x * 0.9) * 0.035, g)
    elif ty == 'explosion':
        gg = max(0.8, g)  # explosions stay loud even when the camera is far
        add(sfx, t, boom(), 0.95 * gg, p * 0.5)
        add(sfx, t + 0.25, lp(noise(6), 250) * np.exp(-tt(6) * 0.5), 0.35 * gg)
        for k in range(28):
            x = tt(0.2); add(sfx, t + rng.uniform(1.0, 4.5), lp(noise(0.2), rng.uniform(300, 900)) * np.exp(-x * 25), rng.uniform(0.08, 0.2) * gg, rng.uniform(-0.8, 0.8))
        duck_at.append(t)
    elif ty == 'none': pass
    elif ty == 'boot_step': add(sfx, t, step_grass(1.0, 180), 0.1 * (1.4 if run else 1) * g, p); add(sfx, t, click_bone(0.25), 0.035 * g, p)
    elif ty == 'soft_step': add(sfx, t, step_grass(0.8, 220), 0.08 * g, p)
    elif ty == 'hollow_step':
        x = tt(0.35); add(sfx, t, lp(noise(0.35), 700) * np.exp(-x * 9) * (0.6 + 0.4 * np.sin(np.pi * x / 0.35)), 0.11 * g, p)
    elif ty == 'golem_step':
        x = tt(1.2); thud = np.sin(2 * np.pi * np.cumsum(np.linspace(70, 38, len(x))) / SR) * np.exp(-x * 6)
        add(sfx, t, thud * 0.9 + lp(noise(1.2), 400) * np.exp(-x * 4) * 0.5, 0.5 * g, p)
        for k in range(6): add(sfx, t + rng.uniform(0.03, 0.4), lp(noise(0.05), 2500) * np.exp(-tt(0.05) * 60), rng.uniform(0.03, 0.07) * g, p + rng.uniform(-0.3, 0.3))
        duck_at.append(t) if e.get('duck') else None
    elif ty == 'voice': add(sfx, t, voice(d, e.get('voice', 1), e.get('seed', int(t * 100))), 0.17 * g, p)
    elif ty == 'bell': add(sfx, t, bronze_bell(e.get('pitch', 43)), 0.6 * max(0.6, g), p * 0.4)
    elif ty == 'groan': add(sfx, t, groan(e.get('dur', 1.6), e.get('pitch', 1.0)), 0.16 * g, p)
    elif ty == 'rumble':
        x = tt(d + 1.0); r = lp(noise(d + 1.0), 160) * np.minimum(1, x * 2) * np.exp(-np.maximum(0, x - d) * 3)
        add(sfx, t, r * 1.6, 0.45 * max(0.6, g), p)
        for k in range(int(d * 14)): add(sfx, t + rng.uniform(0, d), lp(noise(0.08), rng.uniform(1200, 3500)) * np.exp(-tt(0.08) * 40), rng.uniform(0.03, 0.08), rng.uniform(-0.6, 0.6))
    elif ty == 'ignite':
        x = tt(1.6); add(sfx, t - 0.2, whoosh(1.0, 120, 1400), 0.18 * g, p)
        add(sfx, t, sum(np.sin(2 * np.pi * f * x) for f in [98, 147, 196]) * np.exp(-x * 1.5) * 0.12, g, p)
    elif ty == 'baa':
        x = tt(0.7); f = 330 * (1 + 0.04 * np.sign(np.sin(2 * np.pi * 9 * x)))
        sig = bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 600, 2600) * np.sin(np.pi * x / 0.7) ** 0.7
        add(sfx, t, sig, 0.06 * g, p)
    elif ty == 'cluck':
        for k in range(3):
            x = tt(0.07); add(sfx, t + k * 0.11, bp(np.sin(2 * np.pi * 900 * x) + noise(0.07) * 0.3, 500, 2500) * np.exp(-x * 40), 0.05 * g, p)
    elif ty == 'creak': add(sfx, t, creak(d), 0.07 * g, p)
    elif ty == 'slam':
        x = tt(2.2); thud = np.sin(2 * np.pi * np.cumsum(np.linspace(80, 28, len(x))) / SR) * np.exp(-x * 3.5)
        add(sfx, t, thud * 1.2 + lp(noise(2.2), 300) * np.exp(-x * 2.5) * 0.8, 0.75 * max(0.7, g), p * 0.5)
        for k in range(24): add(sfx, t + rng.uniform(0.05, 1.4), lp(noise(0.06), rng.uniform(900, 3000)) * np.exp(-tt(0.06) * 50), rng.uniform(0.04, 0.12), rng.uniform(-0.8, 0.8))
        duck_at.append(t)
    elif ty == 'roar':
        x = tt(d + 0.6); f0 = 55 * (1 + 0.3 * np.sin(np.pi * np.minimum(1, x / d)))
        src = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / SR)) + 0.8 * noise(d + 0.6)
        y = bp(src, 90, 420) + 0.4 * bp(src, 600, 1100); y *= np.minimum(1, x * 4) * np.exp(-np.maximum(0, x - d) * 5)
        add(sfx, t, lp(y, 1500) * 0.6, 0.5 * max(0.7, g), p); add(sfx, t + 0.1, bronze_bell(31) * 0.5, 0.35, p)
    elif ty == 'howl':
        x = tt(3.2); f = 420 * (1 + 0.35 * np.sin(np.pi * np.minimum(1, x / 1.2)) - 0.25 * np.maximum(0, x - 1.6) / 1.6) * e.get('pitch', 1.0)
        y = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.01 * np.sin(2 * np.pi * 5 * x))) / SR); y = y + 0.25 * np.sin(2 * 2 * np.pi * np.cumsum(f) / SR)
        y *= np.minimum(1, x * 3) * np.exp(-np.maximum(0, x - 2.2) * 3)
        add(sfx, t, lp(y + bp(noise(3.2), 300, 1500) * 0.05, 2500) * 0.25, 0.4 * e.get('gain', 1.0), e.get('pan', 0.0))
    elif ty == 'paw_step':
        x = tt(0.07); add(sfx, t, lp(noise(0.07), 900) * np.exp(-x * 60), 0.05 * (1.4 if run else 1) * g, p)
    elif ty == 'giant_step':
        x = tt(1.4); add(sfx, t, np.sin(2 * np.pi * np.cumsum(np.linspace(60, 30, len(x))) / SR) * np.exp(-x * 4) * 1.2 + lp(noise(1.4), 220) * np.exp(-x * 4), 0.4 * max(0.6, g), p)
        for k in range(8): add(sfx, t + rng.uniform(0.05, 0.8), lp(noise(0.05), rng.uniform(900, 2600)) * np.exp(-tt(0.05) * 60), rng.uniform(0.02, 0.05), rng.uniform(-0.7, 0.7))
    elif ty == 'snarl':
        d2 = e.get('dur', 1.2); x = tt(d2); f = (82 + 18 * np.sin(2 * np.pi * 2.1 * x)) * e.get('pitch', 1.0)
        src = np.tanh(4 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * x))) + noise(d2) * 0.35
        y = bp(src, 120, 1800) * np.minimum(1, x * 6) * np.minimum(1, (d2 - x) * 5 + 0.001)
        add(sfx, t, y * 0.8, 0.26 * g, p)
    elif ty == 'whine':
        x = tt(1.1); f = 760 * (1 + 0.2 * np.sin(np.pi * x / 1.1) - 0.15 * x) * e.get('pitch', 1.0)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 1.1) ** 1.5 + bp(noise(1.1), 600, 2000) * 0.08
        add(sfx, t, y * 0.2, 0.25 * g, p)
    elif ty == 'yip':
        for k in range(2):
            x = tt(0.14); f = 900 * (1 - x * 2) * e.get('pitch', 1.0)
            add(sfx, t + k * 0.2, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 0.14) * 0.25, 0.2 * g, p)
    elif ty == 'snap':
        x = tt(0.08); add(sfx, t, bp(noise(0.08), 900, 4000) * np.exp(-x * 70), 0.25 * g, p)
    elif ty == 'pounce':
        add(sfx, t - 0.25, whoosh(0.4, 200, 1600), 0.1 * g, p)
        x = tt(0.5); add(sfx, t + 0.3, lp(noise(0.5), 400) * np.exp(-x * 12) + np.sin(2 * np.pi * 70 * x) * np.exp(-x * 14) * 0.7, 0.35 * g, p)
    elif ty == 'eat':  # crunchy bites over the eating time
        n = max(3, int(d / 0.22))
        for k in range(n):
            x = tt(0.09); add(sfx, t + k * 0.22 + rng.uniform(0, 0.04), bp(noise(0.09), 700, 4200) * np.exp(-x * 38), 0.28 * g, p)
    elif ty == 'pop':  # item received: a soft two-note chime
        for k, m in enumerate((79, 86)):
            x = tt(0.5); f = mtof(m); add(sfx, t + k * 0.08, (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(4 * np.pi * f * x)) * np.exp(-x * 7), 0.12 * g, p)
    elif ty == 'flap':
        for k in range(6):
            x = tt(0.06); add(sfx, t + k * 0.07, bp(noise(0.06), 300, 1800) * np.exp(-x * 45), 0.16 * g, p)
    elif ty == 'swoosh':
        x = tt(0.25); add(sfx, t, bp(noise(0.25), 600, 5000) * np.sin(np.pi * np.minimum(1, x / 0.25)) ** 2, 0.3 * g, p)
    elif ty == 'twig':
        for k in range(3):
            x = tt(0.05); add(sfx, t + k * rng.uniform(0.02, 0.06), bp(noise(0.05), 1500, 6000) * np.exp(-x * 90), 0.22 * g, p)
    elif ty == 'torch_out':
        x = tt(0.9); add(sfx, t, hp(noise(0.9), 1500) * np.exp(-x * 4) * 0.6 + lp(noise(0.9), 300) * np.exp(-x * 8), 0.25 * g, p)
    elif ty == 'rune':
        x = tt(2.6); f = mtof(e.get('m', 69))
        y = (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 2.01 * x) + 0.3 * np.sin(2 * np.pi * f * 2.99 * x)) * np.exp(-x * 1.6)
        add(sfx, t, y * 0.1 + lp(noise(2.6), 260) * np.exp(-x * 2) * 0.15, 0.6 * max(0.6, g), p * 0.6)
    elif ty == 'breath':
        d2 = e.get('dur', 3.0); x = tt(d2); env = np.sin(np.pi * x / d2) ** 1.4
        y = lp(noise(d2), 240) * env * 2.4 + bp(noise(d2), 300, 900) * env * 0.4 + np.sin(2 * np.pi * 34 * x) * env * 0.35
        add(sfx, t, y, 0.35 * max(0.6, g), p * 0.5); duck_at.append(t)
    elif ty == 'drip':
        x = tt(0.25); add(sfx, t, np.sin(2 * np.pi * np.cumsum(np.linspace(1800, 900, len(x))) / SR) * np.exp(-x * 26) * 0.25, 0.25 * g, p)
    else: print('warning: unhandled sfx', ty)

# ---------------- ambience beds ----------------
beds = CUES['beds']; bt = np.array([b['t'] for b in beds])


def curve(key):
    v = np.array([b[key] for b in beds], dtype=float)
    return np.interp(np.arange(N) / SR, bt, v)


def curve0(key):
    if key not in beds[0]: return np.zeros(N)
    return curve(key)


night = curve('night'); fire = curve('fire'); torch = curve('torch')
river = curve0('river'); bog = curve0('bog'); village = curve0('village'); mill = curve0('mill'); forest = curve0('forest'); cave = curve0('cave')
if river.any():  # brook: band-limited noise with bubbling modulation
    rv = bp(noise(N / SR), 300, 2400)[:N]; rv2 = bp(noise(N / SR), 300, 2400)[:N]
    bub = 0.6 + 0.4 * lp(np.abs(noise(N / SR)), 6)[:N] * 3
    amb[0] += rv * bub * river * 0.03; amb[1] += rv2 * bub * river * 0.03
if bog.any():  # frogs at night + a low swampy drone
    for k in range(int(DUR * 2)):
        t0 = rng.uniform(0, DUR); i0 = int(t0 * SR); v = bog[i0] * night[i0]
        if rng.random() > v: continue
        x = tt(0.25); f = rng.uniform(280, 420)
        add(amb, t0, np.sign(np.sin(2 * np.pi * f * x)) * np.abs(np.sin(2 * np.pi * 22 * x)) * np.sin(np.pi * x / 0.25), 0.012, rng.uniform(-0.8, 0.8))
    dr = lp(noise(N / SR), 90)[:N] * 2.0
    amb += np.vstack([dr, dr]) * bog * 0.04
if mill.any():
    for k in range(int(DUR / 2.2)):
        t0 = k * 2.2 + rng.uniform(0, 0.4); v = mill[min(N - 1, int(t0 * SR))]
        if v > 0.05: add(amb, t0, creak(0.5), 0.03 * v, 0.2)
if village.any():  # distant day-time life: an occasional hammer and murmur
    for k in range(int(DUR * 0.5)):
        t0 = rng.uniform(0, DUR); i0 = int(t0 * SR); v = village[i0] * (1 - night[i0])
        if rng.random() > v: continue
        if rng.random() < 0.4:
            for j in range(3): x = tt(0.06); add(amb, t0 + j * 0.45, bp(noise(0.06), 2000, 5000) * np.exp(-x * 60), 0.02, -0.5)
        else: add(amb, t0, voice(rng.uniform(0.6, 1.4), rng.uniform(0.8, 1.4), int(t0 * 1000)), 0.012, rng.uniform(-0.7, 0.7))
if forest.any():  # wind breathing through the pines, an owl now and then, creaking trunks
    pw = bp(noise(N / SR), 250, 1400)[:N]; pw2 = bp(noise(N / SR), 250, 1400)[:N]
    gust = 0.5 + 0.5 * lp(np.abs(noise(N / SR)), 0.4)[:N] * 6
    amb[0] += pw * gust * forest * 0.035; amb[1] += pw2 * gust * forest * 0.035
    for k in range(int(DUR / 6)):
        t0 = k * 6 + rng.uniform(0, 4); i0 = min(N - 1, int(t0 * SR)); v = forest[i0] * night[i0] * (1 - cave[i0])
        if v < 0.2: continue
        pan_ = rng.uniform(-0.8, 0.8)
        for j, (dt, dd) in enumerate([(0, 0.35), (0.55, 0.2), (0.8, 0.5)]):
            x = tt(dd); f = 380 * (1 - 0.06 * x / dd)
            add(amb, t0 + dt, np.sin(2 * np.pi * np.cumsum(f * np.ones(len(x))) / SR) * np.sin(np.pi * x / dd) ** 2, 0.03 * v, pan_)
        if rng.random() < 0.5: add(amb, t0 + 2.5, creak(0.8), 0.025 * v, -pan_)
if cave.any():  # the Deep: water drips in a big space and a low drone
    dr = lp(noise(N / SR), 70)[:N] * 2.4
    amb += np.vstack([dr, dr]) * cave * 0.05
    for k in range(int(DUR * 1.2)):
        t0 = rng.uniform(0, DUR); v = cave[min(N - 1, int(t0 * SR))]
        if rng.random() > v: continue
        x = tt(0.25); f0 = rng.uniform(1200, 2200)
        add(amb, t0, np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * 0.5, len(x))) / SR) * np.exp(-x * 24), 0.03 * v, rng.uniform(-0.7, 0.7))
w = lp(noise(N / SR), 400) * 0.6; w2 = lp(noise(N / SR), 400) * 0.6
wm = 0.5 + 0.5 * np.sin(2 * np.pi * np.arange(N) / SR / 7.0)
amb[0] += w[:N] * wm * 0.05; amb[1] += w2[:N] * (1 - wm * 0.5) * 0.05
for k in range(int(DUR * 3)):  # crickets, density follows night
    t0 = rng.uniform(0, DUR); nv = night[int(t0 * SR)]
    if rng.random() > nv: continue
    x = tt(0.18); f = rng.uniform(4200, 5200)
    s = np.sin(2 * np.pi * f * x) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 45 * x))) * np.sin(np.pi * x / 0.18)
    add(amb, t0, s, 0.012, rng.uniform(-0.8, 0.8))
for k in range(int(DUR * 0.45)):  # birds when it is light
    t0 = rng.uniform(0, DUR); dv = 1 - night[int(t0 * SR)]
    if rng.random() > dv ** 2: continue
    for j in range(rng.integers(2, 5)):
        x = tt(0.09); f0 = rng.uniform(2500, 4000)
        s = np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f0 * rng.uniform(1.2, 1.6), len(x))) / SR) * np.sin(np.pi * x / 0.09)
        add(amb, t0 + j * 0.12, s, 0.03, rng.uniform(-0.7, 0.7))
fc = crackle(N / SR, 35) + lp(noise(N / SR), 500) * 0.4
amb += np.vstack([fc[:N], fc[:N]]) * fire * 0.05
tc = crackle(N / SR, 6) * 0.5
amb += np.vstack([tc[:N], tc[:N]]) * torch * 0.05

# ---------------- mix ----------------
music = reverb(music, 3.0, 0.38)
sfx = reverb(sfx, 1.6, 0.18)
duck = np.ones(N)
for t in duck_at:
    i0 = int(t * SR); n = min(int(2.5 * SR), N - i0)
    if 0 <= i0 < N: duck[i0:i0 + n] = np.minimum(duck[i0:i0 + n], np.linspace(0.2, 1, int(2.5 * SR))[:n])
mix = music * 0.9 * duck + sfx + amb
L = int(DUR * SR); mix = mix[:, :L]
fi = int(0.3 * SR); mix[:, :fi] *= np.linspace(0, 1, fi)
fo = int(1.4 * SR); mix[:, -fo:] *= np.linspace(1, 0, fo) ** 1.5
peak = np.max(np.abs(mix)); mix = mix / peak
rms = np.sqrt(np.mean(mix ** 2)); target = 0.13
mix = np.tanh(mix * (target / rms) * 1.1) * 0.93
wavfile.write(OUT, SR, (mix.T * 32767).astype(np.int16))
print('wrote', OUT, 'dur', L / SR, 'rms', round(float(np.sqrt(np.mean(mix ** 2))), 4), 'peak', round(float(np.max(np.abs(mix))), 3))
