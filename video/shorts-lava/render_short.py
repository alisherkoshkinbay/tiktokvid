"""Vertical Short: 'What If You Fell Into Lava? You Wouldn't Sink' (1080x1920, text-on-screen, no voice).

usage: python3 render_short.py [--preview T ...] [--out FILE]
Reuses the drawing helpers from ../walking-forever/render.py."""
import argparse, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "walking-forever"))
import render as R  # noqa: E402
from render import C, clamp, ease, eob, lerp, lc, hx, walker, WHITE, YELLOW, ORANGE, RED, GREEN, NAVY2

W, H, S, FPS = 1080, 1920, R.S, 30
R.W, R.H = W, H  # helpers read these at call time

DARK1, DARK2 = hx("140b0b"), hx("3b1309")
LAVA1, LAVA2, LAVA3 = hx("ff4d00"), hx("ff8c00"), hx("ffd23f")
CRUST = hx("2a1410")
SURF = 1330  # lava surface y

# beats: (duration, caption, scene)
BEATS = [
    (4.6, "Movies show people SINKING into lava.", "movie"),
    (2.4, "That's WRONG.", "movie_x"),
    (6.0, "Lava is about 3× DENSER than water.", "density"),
    (5.5, "And your body is about as dense as WATER.", "density2"),
    (5.5, "So you wouldn't sink. You'd land ON TOP of it…", "float"),
    (5.0, "…like a rock on thick mud.", "float"),
    (5.0, "Lava can be 100× THICKER than honey.", "honey"),
    (4.5, "But that's NOT good news.", "float_dark"),
    (5.0, "Lava is 700 to 1,200 °C.", "thermo"),
    (6.0, "Long before you touched it, the HEAT would set your clothes on fire.", "fire"),
    (5.5, "You wouldn't drown in lava. You'd COOK on top of it.", "fire"),
    (4.5, "Which is worse? COMMENT below!", "outro"),
]
STARTS = np.cumsum([0] + [b[0] for b in BEATS])
TOTAL = float(STARTS[-1])

_rng = np.random.default_rng(4)
BLOBS = [(float(_rng.uniform(0, W)), float(_rng.uniform(SURF + 40, H)), float(_rng.uniform(30, 110)),
          float(_rng.uniform(0, 6.28)), float(_rng.uniform(0.2, 0.6))) for _ in range(34)]
CRUSTS = [(float(_rng.uniform(0, W)), float(_rng.uniform(SURF + 60, H)), float(_rng.uniform(40, 120))) for _ in range(10)]
EMBERS = [(float(_rng.uniform(0, W)), float(_rng.uniform(0, 1)), float(_rng.uniform(2, 6)), float(_rng.uniform(40, 120))) for _ in range(40)]


def surf_y(x, t):
    return SURF + 10 * math.sin(x / 120 + t * 1.3) + 6 * math.sin(x / 47 - t * 2.1)


def lava(c, t, top=SURF):
    pts = [(x, surf_y(x, t) + (top - SURF)) for x in range(0, W + 31, 30)]
    c.poly(pts + [(W, H), (0, H)], LAVA1)
    for x, y, r, ph, sp in BLOBS:
        xx = (x + t * 30 * sp) % (W + 200) - 100
        yy = y + (top - SURF) + 12 * math.sin(t * sp * 3 + ph)
        if yy - r * 0.5 < surf_y(xx, t) + (top - SURF) + 10:
            continue
        col = LAVA2 if r > 60 else LAVA3
        c.circ(xx, yy, r * (0.75 + 0.25 * math.sin(t * 2 * sp + ph)), fill=col)
    for x, y, r in CRUSTS:
        xx = (x + t * 14) % (W + 300) - 150
        yy = y + (top - SURF)
        c.d.ellipse([(xx - r) * S, (yy - r * 0.35) * S, (xx + r) * S, (yy + r * 0.35) * S], fill=CRUST)
    c.line(pts, LAVA3, 8, caps=False)


def embers(c, t, a=1.0):
    for x, ph, r, sp in EMBERS:
        y = H - ((t * sp + ph * H) % H)
        c.circ(x + 20 * math.sin(t + ph * 6), y, r, fill=lc(DARK2, LAVA3, a * (y / H)))


def lying(c, x, y, sc=1.0, t=0.0):
    bob = 6 * math.sin(t * 1.5)
    y = y + bob
    c.line([(x - 120 * sc, y - 18 * sc), (x - 10 * sc, y - 22 * sc)], hx("34497a"), 26 * sc)   # legs
    c.line([(x - 10 * sc, y - 24 * sc), (x + 80 * sc, y - 26 * sc)], ORANGE, 40 * sc)          # body
    c.line([(x + 20 * sc, y - 30 * sc), (x + 70 * sc, y - 60 * sc)], hx("e8704a"), 14 * sc)   # arm
    c.circ(x + 125 * sc, y - 32 * sc, 30 * sc, fill=hx("f6c9a0"))
    c.d.chord([(x + 95 * sc) * S, (y - 64 * sc) * S, (x + 157 * sc) * S, (y - 6 * sc) * S], 200, 340, fill=hx("3b2a20"))


def flames(c, x, y, t, sc=1.0, n=7):
    for i in range(n):
        fx = x + (i - n / 2) * 26 * sc
        hgt = (70 + 40 * math.sin(t * 9 + i * 1.7)) * sc
        c.poly([(fx - 18 * sc, y), (fx + 18 * sc, y), (fx + 4 * sc * math.sin(t * 7 + i), y - hgt)], LAVA2)
        c.poly([(fx - 9 * sc, y), (fx + 9 * sc, y), (fx + 2 * sc * math.sin(t * 8 + i), y - hgt * 0.55)], LAVA3)


def heat_lines(c, t, x0, x1, y0, y1):
    for i in range(6):
        x = lerp(x0, x1, i / 5)
        pts = [(x + 14 * math.sin(y / 30 + t * 6 + i), y) for y in range(int(y0), int(y1), -20)]
        c.line(pts, hx("ffb38a"), 4)


def title(c, t):
    c.rect(60, 150, W - 60, 330, fill=hx("1f0d0a"), r=30, outline=LAVA1, w=5)
    c.text(W / 2, 205, "WHAT IF YOU FELL", 62, WHITE, "ExtraBold")
    c.text(W / 2, 280, "INTO LAVA?", 74, LAVA2, "ExtraBold")


def caption(c, text, lt, dur):
    """word-by-word reveal; CAPS words in yellow"""
    words = text.split()
    reveal = max(0.9, min(dur * 0.55, 0.32 * len(words)))
    shown = int(clamp(lt / reveal) * len(words) + 0.999) if lt > 0 else 0
    sz = 70
    lines, cur = [], []
    for w in words:
        test = " ".join(cur + [w])
        if c.tw(test, sz, "ExtraBold") > W - 140 and cur:
            lines.append(cur); cur = [w]
        else:
            cur.append(w)
    lines.append(cur)
    y = 470
    k = 0
    for ln in lines:
        widths = [c.tw(w + " ", sz, "ExtraBold") for w in ln]
        x = W / 2 - sum(widths) / 2
        for w, wd in zip(ln, widths):
            if k < shown:
                hot = w.strip(".,!?…'s").isupper() and len(w.strip(".,!?…")) > 1 or "×" in w or "°" in w
                c.text(x, y, w, sz, YELLOW if hot else WHITE, "ExtraBold", "lm", 7, hx("120707"))
            x += wd; k += 1
        y += 92


def scene(c, kind, lt, dur, t):
    c.bg(DARK1, DARK2)
    embers(c, t, 0.8)
    if kind in ("movie", "movie_x"):
        sink = clamp((t - 0.3) / 6.0)
        walker(c, W / 2, SURF + 40 + 230 * ease(sink), 2.4, 0, moving=False)
        lava(c, t)
        c.pop(W / 2, 1000, "IN THE MOVIES", 44, t - 0.2, hx("ffb38a"), w="Bold")
        if kind == "movie_x":
            k = eob(lt / 0.35)
            cx, cy, r = W / 2, SURF - 60, 190 * k
            c.line([(cx - r, cy - r), (cx + r, cy + r)], RED, 30)
            c.line([(cx - r, cy + r), (cx + r, cy - r)], RED, 30)
    elif kind in ("density", "density2"):
        lava(c, t, SURF + 260)
        bars = [("WATER", 1.0, hx("4aa3ff"), 0), ("YOU", 1.0, ORANGE, 1), ("LAVA", 2.7, LAVA1, 0)]
        base, unit = 1360, 190
        for i, (lab, v, col, needs2) in enumerate(bars):
            if needs2 and kind != "density2":
                continue
            p = lt - 0.4 - i * 0.35 if not needs2 else lt - 0.6
            if kind == "density2" and not needs2:
                p = 9
            if p <= 0:
                continue
            hh = unit * v * ease(p / 0.8)
            x = 260 + i * 280
            c.rect(x - 85, base - hh, x + 85, base, fill=col, r=16)
            c.text(x, base + 50, lab, 44, WHITE, "ExtraBold")
            c.pop(x, base - hh - 45, f"{v:.1f}" if v != 2.7 else "~2.7", 48, p - 0.6, YELLOW)
        c.pop(W / 2, 1520, "g/cm³", 40, lt - 0.8, hx("ffb38a"), w="Bold")
    elif kind in ("float", "float_dark", "honey"):
        lava(c, t)
        lying(c, W / 2 - 20, surf_y(W / 2, t) + 8, 1.9, t)
        if kind == "float" and t - STARTS[5] > 0:
            p = t - STARTS[5]
            c.card(W / 2, 1720, 760, 130, p, fill=NAVY2)
            if p > .3:
                c.circ(W / 2 - 250, 1720, 40, fill=hx("6d6d6d"))
                c.text(W / 2 + 40, 1720, "rock on mud", 52, WHITE, "ExtraBold")
        if kind == "honey":
            p = lt - 0.6
            if c.card(W / 2, 1720, 860, 140, p, fill=hx("f6b73c")):
                c.text(W / 2, 1720, "HONEY  ×100  =  LAVA", 58, hx("3b1d00"), "ExtraBold")
        if kind == "float_dark":
            heat_lines(c, t, 380, 700, SURF - 20, SURF - 260)
    elif kind == "thermo":
        lava(c, t)
        tx, ty0, ty1 = W / 2, 1180, 740
        c.rect(tx - 45, ty1 - 30, tx + 45, ty0 + 20, fill=WHITE, r=45)
        c.circ(tx, ty0 + 40, 80, fill=WHITE)
        f = ease((lt - 0.3) / 2.5)
        c.circ(tx, ty0 + 40, 62, fill=RED)
        c.rect(tx - 25, lerp(ty0, ty1, f), tx + 25, ty0 + 40, fill=RED, r=25)
        temp = int(lerp(20, 1200, f))
        c.text(tx + 110, lerp(ty0, ty1, f), f"{temp:,} °C", 76, YELLOW, "ExtraBold", "lm", 6, hx("120707"))
        c.pop(tx - 110, ty0, "OVEN: 250 °C", 34, lt - 1.2, hx("ffb38a"), w="Bold", anchor="rm")
    elif kind == "fire":
        lava(c, t, SURF + 120)
        x = W / 2
        walker(c, x, SURF + 60, 2.6, 0, moving=False)
        heat_lines(c, t, 300, 780, SURF + 80, SURF - 280)
        if t > STARTS[9] + 2.0:
            flames(c, x, SURF - 60, t, 1.6, 8)
            flames(c, x + 10, SURF - 150, t + 1, 1.3, 6)
    elif kind == "outro":
        lava(c, t)
        p = lt - 1.2
        if c.card(W / 2, 1650, 860, 150, p, fill=hx("ff0033")):
            c.text(W / 2, 1650, "FOLLOW FOR MORE WHAT IFs", 52, WHITE, "ExtraBold")


def frame(t):
    i = int(np.searchsorted(STARTS, t, side="right") - 1)
    i = min(i, len(BEATS) - 1)
    dur, text, kind = BEATS[i]
    lt = t - STARTS[i]
    img = Image.new("RGB", (W * S, H * S))
    c = C(img)
    scene(c, kind, lt, dur, t)
    title(c, t)
    caption(c, text, lt, dur)
    c.text(W / 2, 90, "INFINITE WHATIF", 30, hx("d9b8a8"), "ExtraBold")
    out = img.reduce(S)
    fade = min(1.0, t / 0.3, (TOTAL - t) / 0.4)
    if fade < 1:
        out = Image.fromarray((np.asarray(out, np.float32) * max(0, fade)).astype(np.uint8))
    return out


def chunk(args):
    i0, i1, path = args
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                          "-pix_fmt", "yuv420p", path], stdin=subprocess.PIPE)
    for i in range(i0, i1):
        p.stdin.write(frame(i / FPS).tobytes())
    p.stdin.close(); p.wait()
    return path


def audio(path):
    SR = R.SR
    n = int(TOTAL * SR)
    mus = R.music(n) * 0.9
    noise = np.random.default_rng(2).normal(size=n).astype(np.float32)
    k = np.ones(6) / 6
    sizzle = np.convolve(noise, k, "same") - np.convolve(noise, np.ones(60) / 60, "same")
    crackle = (np.random.default_rng(3).random(n) > 0.9993).astype(np.float32)
    crackle = np.convolve(crackle, np.exp(-np.arange(300) / 40), "same")
    tt = np.arange(n) / SR
    env = 0.05 + 0.03 * np.sin(tt * 0.7)
    fire = ((tt > STARTS[9] + 2.0) & (tt < STARTS[11])).astype(np.float32)
    fire = np.convolve(fire, np.ones(SR // 2) / (SR // 2), "same")
    mix = mus + sizzle * env + crackle * 0.25 + sizzle * fire * 0.12
    # pops on caption beats
    for s0 in STARTS[:-1]:
        a = int(s0 * SR); m = min(n - a, int(0.12 * SR))
        mix[a:a + m] += np.sin(2 * np.pi * 880 * np.arange(m) / SR) * np.exp(-np.arange(m) / (0.02 * SR)) * 0.15
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    mix.astype(np.float32).tofile(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float)
    ap.add_argument("--out", default="lava_short.mp4")
    a = ap.parse_args()
    if a.preview is not None:
        for t in a.preview:
            frame(t).save(f"preview_{t:05.1f}.png")
        return
    os.makedirs("build", exist_ok=True)
    nf = int(TOTAL * FPS); k = 12
    jobs = [(i * nf // k, (i + 1) * nf // k, f"build/p{i:02d}.mp4") for i in range(k)]
    with Pool(4) as pool:
        list(pool.imap(chunk, jobs))
    with open("build/list.txt", "w") as f:
        for _, _, p in jobs: f.write(f"file '{os.path.basename(p)}'\n")
    audio("build/a.f32")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "build/list.txt",
                    "-f", "f32le", "-ar", str(R.SR), "-ac", "1", "-i", "build/a.f32", "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", a.out], check=True)
    print("wrote", a.out, round(TOTAL, 1), "s")


if __name__ == "__main__":
    main()
