# Minecraft sound effects placed at the story's cue times (story seconds + OFFSET = edit seconds).
import numpy as np, soundfile as sf, sys, os
SR = 44100

# story seconds -> edit seconds: each clip k shows story [S[k], S[k] + LEN[k]] from edit time E[k]
S = [2.18, 27.85, 42.16, 58.86, 86.30, 109.61]
LEN = [25.67, 14.315, 15.93, 27.44, 23.31, 13.30]
E = [0.0]
for l in LEN[:-1]: E.append(E[-1] + l)
def emap(t):
    for k in range(len(S)):
        if t < S[k]: return E[k] + (t - S[k]) if k == 0 else E[k]
        if t <= S[k] + LEN[k]: return E[k] + (t - S[k])
    return E[-1] + (t - S[-1])
SND = sys.argv[1]; OUT = sys.argv[2]; DUR = float(sys.argv[3]); OFFSET = float(sys.argv[4])
N = int(DUR * SR); mix = np.zeros((N, 2))
cache = {}
def load(name):
    if name not in cache:
        x, sr = sf.read(os.path.join(SND, name + '.ogg'), always_2d=True)
        x = x.mean(1)
        if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
        cache[name] = x
    return cache[name]
def put(t, name, gain=1.0, pan=0.0, fade_in=0.0, length=None):
    x = load(name).copy()
    if length: x = x[:int(length * SR)]
    if fade_in: k = min(len(x), int(fade_in * SR)); x[:k] *= np.linspace(0, 1, k)
    i = int((emap(t) + 0.3) * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i >= N or j <= i: return
    mix[i:j, 0] += x[:j - i] * gain * np.sqrt(0.5 * (1 - pan)); mix[i:j, 1] += x[:j - i] * gain * np.sqrt(0.5 * (1 + pan))

# 1-2 the flight: wind over the wings (elytra loop), the landing splash
t = -1.0
while t < 18.5:
    put(t, 'item_elytra_elytra_loop', 0.35 if t < 15 else 0.22, fade_in=0.6 if t < 0 else 0.4); t += load('item_elytra_elytra_loop').size / SR - 0.6
put(18.8, 'random_splash', 1.0)
for t, g in ((19.4, 0.35), (20.2, 0.3), (21.0, 0.25), (22.0, 0.2)): put(t, 'liquid_swim1', g, pan=0.2)
put(28.6, 'liquid_swim1', 0.25, pan=-0.3)
put(33.6, 'ambient_cave_cave1', 0.25)
# 3 jungle and village
put(36.2, 'mob_parrot_idle1', 0.55, pan=-0.4); put(40.5, 'mob_parrot_idle3', 0.4, pan=0.5); put(47.0, 'mob_parrot_idle1', 0.25, pan=0.6)
put(58.5, 'block_bell_bell_use01', 0.55, pan=0.3)
# 4 something is wrong
put(61.6, 'ambient_cave_cave13', 0.8); put(61.6, 'mob_endermen_idle1', 0.45, pan=0.6)
put(64.6, 'mob_endermen_idle3', 0.55, pan=0.4); put(67.3, 'mob_endermen_portal', 0.9, pan=0.4)
# 5 the gate
for i in range(5): put(79.0 + i * 0.26, 'dig_grass1' if i % 2 else 'dig_grass2', 0.55, pan=(i - 2) * 0.2)
for i in range(13): put(83.2 + i * 0.22, 'block_end_portal_eyeplace1' if i % 2 else 'block_end_portal_eyeplace2', 0.55, pan=((i % 4) - 1.5) * 0.25)
put(86.2, 'block_beacon_activate', 0.9)
# 6 the doors
put(91.0, 'ambient_weather_thunder1', 0.3)
for i in range(3): put(91.6 + i, 'random_door_open', 0.9); put(91.62 + i, 'dig_stone1' if i % 2 else 'dig_stone2', 0.7)
put(94.2, 'mob_bat_takeoff', 0.8); put(94.6, 'mob_bat_idle1', 0.4, pan=0.4)
put(96.0, 'block_beacon_ambient', 0.25)
# 7 the chamber
put(108.0, 'block_beacon_power1', 0.9)
for i in range(8): put(108.6 + i * 0.35, 'random_click', 0.5, pan=((i % 2) - 0.5) * 0.6)
for i in range(9): put(112.6 + i * 0.85, 'mob_warden_heartbeat_1' if i % 2 == 0 else 'mob_warden_heartbeat_2', 0.85)
put(114.0, 'mob_warden_emerge', 1.0)
put(120.3, 'mob_warden_roar_1', 1.0)

peak = np.max(np.abs(mix)) + 1e-9
if peak > 0.95: mix *= 0.95 / peak
sf.write(OUT, mix, SR)
print('ok', peak)
