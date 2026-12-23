# Audio mix for the 3D "keep growing" video: VO + music + SFX -> build/mix.wav
import json, subprocess, numpy as np, os
D = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(D, "..", "grow", "assets")
G = os.path.join(D, "..", "gravity", "assets")
SR = 48000
J = json.load(open(os.path.join(D, "timeline.json")))
TOTAL = J["TOTAL"]
N = int((TOTAL + 0.5) * SR)
rng = np.random.default_rng(7)

def load(name, d=A):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(d, name), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def fade(x, fi=0.0, fo=0.0):
    n = len(x)
    if fi > 0:
        k = min(n, int(fi * SR)); x[:k] *= np.linspace(0, 1, k)[:, None]
    if fo > 0:
        k = min(n, int(fo * SR)); x[n - k:] *= np.linspace(1, 0, k)[:, None]
    return x

def place(bus, clip, t, gain=1.0, s0=0.0, s1=None, fi=0.0, fo=0.0):
    a = int(s0 * SR); b = len(clip) if s1 is None else min(len(clip), int(s1 * SR))
    c = fade(clip[a:b].copy(), fi, fo) * gain
    i = int(t * SR)
    if i < 0: c = c[-i:]; i = 0
    c = c[:max(0, N - i)]
    bus[i:i + len(c)] += c

def Wd(seg, i, word):
    for L in J["LINES"]:
        if L["seg"] == seg and L["i"] == i:
            for w, t in L["words"]:
                if w.lower().strip(".,!?\"").startswith(word): return t
            return L["start"]
def S(seg, i): return Wd(seg, i, "\0")
def E(seg, i):
    return next(L["end"] for L in J["LINES"] if L["seg"] == seg and L["i"] == i)

try:
    from scipy.signal import butter, sosfilt
    def filt(x, kind, f):
        return sosfilt(butter(4, f, kind, fs=SR, output="sos"), x, axis=0).astype(np.float32)
except ImportError:
    def filt(x, kind, f):
        n = len(x); X = np.fft.rfft(x, axis=0); fr = np.fft.rfftfreq(n, 1 / SR)
        if kind == "low": X[fr > f] = 0
        elif kind == "high": X[fr < f] = 0
        else: X[(fr < f[0]) | (fr > f[1])] = 0
        return np.fft.irfft(X, n, axis=0).astype(np.float32)

def st(m): return np.stack([m, m], 1).astype(np.float32)

# synthesized SFX
def crack():
    n = int(0.9 * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n) * np.exp(-t * 28) + 0.6 * rng.standard_normal(n) * np.exp(-t * 7) * (t > 0.03)
    x = filt(st(x), "high", 900) * 0.8 + filt(st(np.sin(2 * np.pi * 70 * t) * np.exp(-t * 9)), "low", 200) * 0.9
    return x / np.abs(x).max()

def alarm(dur, f1, f2, rate):
    t = np.arange(int(dur * SR)) / SR
    f = np.where((t * rate) % 1 < 0.5, f1, f2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + np.sin(ph) * 0.5
    return filt(st(x), "band", [300, 3500]) * 0.5

def alarms(dur):
    a = alarm(dur, 900, 1300, 2.2) + np.roll(alarm(dur, 1500, 700, 5.0), 9000, 0) * 0.7 + np.roll(alarm(dur, 600, 1000, 1.1), 20000, 0) * 0.6
    return fade(a, 0.05, 0.6) / np.abs(a).max()

def jet(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    env = np.exp(-((t - dur * 0.45) / (dur * 0.18)) ** 2)
    x = filt(st(rng.standard_normal(n)), "band", [120, 2500]) * env[:, None]
    whine = np.sin(2 * np.pi * np.cumsum(1800 - 600 * np.tanh((t - dur * 0.45) * 2)) / SR) * env * 0.08
    x += st(whine)
    pan = np.clip((t / dur), 0, 1)
    x[:, 0] *= 1.2 - pan; x[:, 1] *= 0.2 + pan
    return x / np.abs(x).max()

vo = np.zeros((N, 2), np.float32); mus = np.zeros_like(vo); fx = np.zeros_like(vo)

# --- voice ---
segs = {}
for L in J["LINES"]:
    s = L["seg"]
    if s not in segs: segs[s] = load(s + ".mp3")
    place(vo, segs[s], L["start"] - 0.05, 1.0, max(0, L["src0"] - 0.05), L["src1"] + 0.15, 0.02, 0.06)

# --- music ---
grow = load("music_grow.mp3"); sky = load("music_sky.mp3")
T_TITLE = S("vo1", 2) - 4.4
place(mus, sky, 0.0, 0.8, 20.0, 20.0 + T_TITLE + 0.6, 0.4, 0.6)           # teaser: airy
TRUTH = S("vo3", 18)
place(mus, grow, T_TITLE + 0.3, 1.0, 0.0, TRUTH - T_TITLE + 0.5, 0.2, 1.6)  # main playful → epic
CHEAT = S("vo3", 21)
KM1 = S("vo4", 6)
place(mus, grow, CHEAT + 0.6, 1.0, 108.0, 108.0 + KM1 - CHEAT, 1.0, 0.8)    # "let's cheat" → city giant
STOP = Wd("vo6", 13, "stops")
place(mus, sky, KM1 - 0.4, 1.0, 0.0, STOP - KM1 + 0.6, 0.8, 0.3)            # altitude → space, cut at "stops"
V7 = S("vo7", 0)
place(mus, grow, V7 + 0.8, 0.9, 30.0, 30.0 + TOTAL - V7, 1.5, 3.0)          # shrinking → end

# --- SFX ---
whoosh = load("sfx_whoosh.mp3", G); boom = load("sfx_boom.mp3", G); wind = load("sfx_wind.mp3", G)
bloop = load("sfx_bloop.mp3", G); step = load("sfx_step.mp3")
J1 = jet(5.0)
place(fx, wind, 0.0, 0.35, 0, T_TITLE, 0.3, 0.8)
place(fx, J1, 1.2, 0.75)
place(fx, boom, T_TITLE - 0.05, 0.75, 0, 2.5, 0, 1.0)                        # title hit
place(fx, load("sfx_bonk.mp3"), Wd("vo1", 5, "bonk") - 0.03, 1.0)
place(fx, bloop, Wd("vo1", 5, "bonk") + 0.35, 0.3)
place(fx, whoosh, S("vo1", 8) - 0.3, 0.35)
place(fx, whoosh, S("vo2", 0) - 0.5, 0.45)
for k, t in enumerate((S("vo2", 5) + 0.3, S("vo2", 5) + 1.6, S("vo2", 6) + 0.2, S("vo2", 7) + 0.1)):
    place(fx, step, t, 0.35, 0, 1.6, 0, 0.6)
for w in ("two",):
    L = next(L for L in J["LINES"] if L["seg"] == "vo2" and L["i"] == 9)
    for ww, t in L["words"]:
        if ww.lower().startswith("two"): place(fx, bloop, t, 0.45)
place(fx, boom, S("vo2", 10), 0.35, 0, 1.5, 0, 0.8)
place(fx, load("sfx_heart.mp3"), S("vo3", 2) - 0.3, 0.8, 0, 6.5, 0.3, 1.2)
place(fx, load("sfx_rattle.mp3"), S("vo3", 10) - 0.2, 0.9, 0, 5.5, 0.1, 1.2)
place(fx, whoosh, S("vo3", 11) - 0.4, 0.4)
place(fx, load("sfx_curtains.mp3"), Wd("vo3", 17, "closes") - 0.1, 0.9)
place(fx, crack(), Wd("vo3", 20, "snap") - 0.02, 0.95)
place(fx, bloop, S("vo3", 22) + 0.4, 0.4)
place(fx, boom, S("vo4", 0) - 0.3, 0.5, 0, 2.0, 0, 0.8)
s4 = S("vo4", 4) - 0.2; s5 = S("vo4", 5) - 0.2
for t0, g in ((s4, 0.6), (s5, 0.45)):
    for i in range(6): place(fx, step, t0 + 0.65 + i * 1.3, g, 0, 2.2, 0, 0.8)
place(fx, alarms(KM1 - s5 - 0.2), s5 + 0.7, 0.22)
place(fx, alarms(s5 - s4 - 0.5), s4 + 1.4, 0.15)
place(fx, whoosh, KM1 - 0.5, 0.5)
place(fx, wind, KM1, 0.28, 0, 28.0, 2.0, 2.0)
place(fx, wind, S("vo5", 0) - 0.3, 0.38, 2.0, 32.0, 1.0, 3.0)
place(fx, jet(5.5), Wd("vo5", 7, "plane") - 0.4, 0.9)
place(fx, whoosh, S("vo5", 12) - 0.2, 0.4)
place(fx, step, Wd("vo5", 14, "carefully") + 0.4, 0.9, 0, 3.0, 0, 1.2)       # body touches down
place(fx, whoosh, S("vo6", 3) - 0.4, 0.35)
place(fx, whoosh, S("vo6", 6) - 0.5, 0.5)
place(fx, boom, S("vo6", 6) - 0.1, 0.35, 0, 2.0, 0, 1.0)
place(fx, load("sfx_poweroff.mp3", G), STOP + 0.05, 0.75)
place(fx, bloop, Wd("vo7", 1, "shrinking") - 0.1, 0.5)
place(fx, bloop, S("vo7", 5) + 1.2, 0.4, 0, 1.0, 0, 0.3)                    # subscribe click

# --- duck music under voice ---
env = np.abs(vo).max(1)
def mavg(x, k):
    c = np.concatenate([[0.0], np.cumsum(x, dtype=np.float64)])
    i = np.arange(len(x)); a = np.clip(i - k // 2, 0, len(x)); b = np.clip(i + k // 2, 0, len(x))
    return ((c[b] - c[a]) / np.maximum(1, b - a)).astype(np.float32)
env = mavg(env, int(0.25 * SR))
env = np.clip(env / 0.05, 0, 1)
env = mavg(env, int(0.4 * SR))
duck = 1.0 - 0.55 * env
out = vo * 1.0 + mus * 0.42 * duck[:, None] + fx * 0.8 * (1.0 - 0.3 * env)[:, None]
out = out[:int(TOTAL * SR)]
out /= max(1.0, np.abs(out).max() / 0.98)
os.makedirs(os.path.join(D, "build"), exist_ok=True)
p = os.path.join(D, "build", "mix_raw.f32")
out.astype(np.float32).tofile(p)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", p,
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), os.path.join(D, "build", "mix.wav")], check=True)
os.remove(p); print("mix ok", len(out) / SR)
