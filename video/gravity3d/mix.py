# Audio mix for the 3D gravity video: VO + music + SFX -> build/mix.wav
import json, subprocess, numpy as np, os
D = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(D, "..", "gravity", "assets")
SR = 48000
J = json.load(open(os.path.join(D, "timeline.json")))
TOTAL, T0, T60, CRASH = J["TOTAL"], J["T0"], J["T60"], J["CRASH"]
N = int((TOTAL + 0.5) * SR)

def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(A, name), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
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

vo = np.zeros((N, 2), np.float32); mus = np.zeros_like(vo); fx = np.zeros_like(vo)

# --- voice: sentence slices placed at their timeline start ---
segs = {}
for L in J["LINES"]:
    s = L["seg"]
    if s not in segs: segs[s] = load(s + ".mp3")
    place(vo, segs[s], L["start"] - 0.05, 1.0, max(0, L["src0"] - 0.05), L["src1"] + 0.15, 0.02, 0.06)

# --- music ---
clim = load("music_climax.mp3"); flt = load("music_float.mp3")
place(mus, clim, 0.0, 0.9, 24.0, 30.0, 0.05, 0.5)              # teaser punch
place(mus, flt, 34.3, 1.0, 0.0, 149.0, 0.3, 4.0)               # main float bed
C0 = 181.3                                                     # climax build → cut at "Gravity..."
place(mus, clim, C0, 1.0, 0.0, T60 + 0.9 - C0, 1.0, 0.25)
place(mus, clim, CRASH + 3.0, 0.8, 64.0, 104.0, 1.5, 3.0)      # sparse pulses for aftermath
place(mus, flt, 267.0, 0.85, 56.0, 56.0 + TOTAL - 267.0, 2.0, 5.0)  # twist → end

# --- SFX ---
whoosh = load("sfx_whoosh.mp3"); boom = load("sfx_boom.mp3"); wind = load("sfx_wind.mp3")
for t in (0.0, 1.6, 3.1, 4.6): place(fx, whoosh, t, 0.55)
place(fx, wind, 0.0, 0.35, 0, 6.2, 0.3, 0.6)
place(fx, boom, 5.7, 0.7, 0, 1.6, 0, 0.6)
place(fx, load("sfx_morning.mp3"), 6.4, 0.55, 0, T0 - 6.2, 1.0, 0.8)
place(fx, load("sfx_poweroff.mp3"), T0 - 0.15, 0.9)
place(fx, wind, T0 + 1.0, 0.25, 0, 11.0, 2.0, 2.0)
place(fx, boom, 34.3, 0.8)
bloop = load("sfx_bloop.mp3")
place(fx, bloop, 29.8, 0.5); place(fx, bloop, 43.2, 0.5); place(fx, bloop, 126.0, 0.45)

def Wd(seg, i, word):
    for L in J["LINES"]:
        if L["seg"] == seg and L["i"] == i:
            for w, t in L["words"]:
                if w.lower().strip(".,!?").startswith(word): return t
            return L["start"]
def S(seg, i):
    return Wd(seg, i, "\0")

place(fx, load("sfx_pigeon.mp3"), 129.8, 0.45, 0, 4.0, 0, 1.0)
place(fx, load("sfx_brakes.mp3"), Wd("vo3", 3, "slams") - 0.1, 0.6)
place(fx, load("sfx_antenna.mp3"), Wd("vo4", 14, "grabs") - 0.05, 0.75)
for t in (63.0, 254.2, 271.3): place(fx, whoosh, t - 0.4, 0.4)
place(fx, whoosh, 277.3, 0.6); place(fx, boom, 277.6, 0.5, 0, 2.5, 0, 1.0)
place(fx, wind, 190.0, 0.18, 0, 30.0, 3.0, 2.0)                # high-altitude air
place(fx, load("sfx_crash.mp3"), CRASH - 0.15, 1.0)
place(fx, load("sfx_splash.mp3"), S("vo6", 3) + 0.2, 0.6, 0, 4.0, 0, 1.0)
place(fx, wind, 279.0, 0.4, 0, 16.0, 1.0, 2.0)                 # arctic
place(fx, wind, 301.6, 0.3, 0, 4.0, 0.3, 1.5)
place(fx, bloop, 308.4, 0.4, 0, 1.0, 0, 0.3)                    # subscribe click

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
p = os.path.join(D, "build", "mix_raw.f32")
out.astype(np.float32).tofile(p)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", p,
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), os.path.join(D, "build", "mix.wav")], check=True)
os.remove(p); print("mix ok", len(out) / SR)
