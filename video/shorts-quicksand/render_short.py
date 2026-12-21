"""Vertical Short with voiceover: 'What If You Stepped Into Quicksand? You Can't Sink' (1080x1920).

usage: python3 render_short.py [--preview T ...] [--out FILE]"""
import argparse, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "walking-forever"))
sys.path.insert(0, os.path.join(HERE, "..", "shorts-lava"))
import render as R  # noqa: E402
from render import C, clamp, ease, eob, lerp, lc, hx, walker, WHITE, YELLOW, ORANGE, RED, GREEN, NAVY2
from render_short import lying  # noqa: E402

W, H, S, FPS = 1080, 1920, R.S, 30
R.W, R.H = W, H

LEAD, OUTRO = 0.4, 2.6
VO = os.path.join(HERE, "vo.mp3")
WORDS_RAW = ("Quicksand@0 can't@.64 swallow@1.04 you.@1.52 Physics@2.08 won't@2.48 let@2.72 it.@2.88 In@3.52 "
             "movies,@3.68 people@4.48 sink@4.8 until@5.28 only@5.52 a@5.8 hand@6.0 is@6.32 left.@6.48 But@7.2 "
             "quicksand@7.36 is@7.96 about@8.08 twice@8.48 as@8.88 dense@9.04 as@9.36 your@9.52 body.@9.8 In@10.4 "
             "2005,@10.6 scientists@11.76 tested@12.36 it@12.64 in@12.76 a@12.84 lab.@12.96 A@13.68 person@14.0 "
             "sinks@14.24 only@14.72 up@15.04 to@15.2 the@15.28 waist...@15.44 and@16.48 then@16.68 stops.@16.96 "
             "The@17.92 real@18.08 danger@18.4 is@18.88 getting@19.12 out.@19.44 Pull@20.16 your@20.4 foot@20.56 "
             "out@20.72 fast,@20.96 and@21.56 you'd@21.68 need@21.92 about@22.12 as@22.28 much@22.48 force@22.72 "
             "as@23.12 lifting@23.36 a@23.76 car.@24.0 So@24.8 don't@25.12 pull.@25.44 Wiggle@26.16 your@26.48 "
             "legs@26.64 slowly,@27.04 let@27.76 water@28.08 seep@28.4 in,@28.72 lean@29.28 back,@29.6 and@30.24 "
             "float.@30.4 Quicksand@31.2 doesn't@31.88 pull@32.24 you@32.4 down.@32.76 It@33.36 just@33.6 "
             "never@34.0 lets@34.24 you@34.48 go.@34.72 Would@35.44 you@35.68 know@35.8 what@35.92 to@36.04 "
             "do?@36.16 Comment@36.8 below.@37.12")
WORDS = [(p.rsplit("@", 1)[0], LEAD + float(p.rsplit("@", 1)[1])) for p in WORDS_RAW.split()]
TOTAL = LEAD + 37.72 + OUTRO
HOT = {"quicksand", "swallow", "physics", "movies", "hand", "twice", "dense", "2005", "waist", "stops",
       "danger", "car", "don't", "wiggle", "slowly", "water", "lean", "float", "never", "comment"}

SKY1, SKY2 = hx("ffb86b"), hx("ffe3b8")
SAND1, SAND2, SAND3 = hx("c79a5b"), hx("b3864a"), hx("dcb67c")
SURF = 1360


def T(i):  # time of word i (0-based)
    return WORDS[i][1]


def at(key, n=1):
    k = key.lower().strip(".,?!"); seen = 0
    for w, s in WORDS:
        if w.lower().strip(".,?!") == k:
            seen += 1
            if seen == n: return s
    raise KeyError(key)


_rng = np.random.default_rng(8)
GRAINS = [(float(_rng.uniform(0, W)), float(_rng.uniform(SURF + 20, H)), float(_rng.uniform(3, 9))) for _ in range(160)]


def desert(c, t):
    c.bg(SKY1, SKY2)
    c.circ(840, 760, 110, fill=hx("fff1cf"))
    for x, r, col in ((150, 420, hx("e9b877")), (700, 520, hx("deaa66")), (1150, 380, hx("e9b877"))):
        c.circ(x, SURF + r - 230, r, fill=col)
    c.rect(0, SURF - 60, W, H, fill=hx("d9a965"))


def pit(c, t, cx=W / 2, rip=0.0):
    pts = [(x, SURF + 6 * math.sin(x / 90 + t * 0.8)) for x in range(0, W + 31, 30)]
    c.poly(pts + [(W, H), (0, H)], SAND1)
    for x, y, r in GRAINS:
        c.circ(x, y, r, fill=SAND2 if r > 6 else SAND3)
    if rip > 0:
        for k in range(3):
            ph = (t * 0.6 + k / 3) % 1
            rx = 90 + 260 * ph
            col = lc(SAND3, SAND1, ph)
            c.d.ellipse([(cx - rx) * S, (SURF - rx * 0.12) * S, (cx + rx) * S, (SURF + rx * 0.12) * S], outline=col, width=5 * S)
    c.line(pts, SAND3, 8, caps=False)


def person(c, t, sink, sc=3.6, x=W / 2, ph=0.0, moving=False):
    walker(c, x, SURF + sink * sc / 2.2, sc, ph, moving)


def car(c, x, y, sc=1.0):
    c.rect(x - 150 * sc, y - 70 * sc, x + 150 * sc, y, fill=hx("4aa3ff"), r=24 * sc)
    c.rect(x - 85 * sc, y - 130 * sc, x + 70 * sc, y - 60 * sc, fill=hx("4aa3ff"), r=24 * sc)
    c.rect(x - 70 * sc, y - 118 * sc, x - 10 * sc, y - 72 * sc, fill=hx("d6ecff"), r=8 * sc)
    c.rect(x + 2 * sc, y - 118 * sc, x + 58 * sc, y - 72 * sc, fill=hx("d6ecff"), r=8 * sc)
    for wx in (-90, 90):
        c.circ(x + wx * sc, y, 36 * sc, fill=hx("222222")); c.circ(x + wx * sc, y, 15 * sc, fill=hx("aaaaaa"))


def title(c):
    c.rect(60, 150, W - 60, 330, fill=hx("3b2412"), r=30, outline=hx("ffd166"), w=5)
    c.text(W / 2, 205, "WHAT IF YOU STEPPED", 58, WHITE, "ExtraBold")
    c.text(W / 2, 280, "INTO QUICKSAND?", 70, YELLOW, "ExtraBold")


def captions(c, t):
    groups, cur = [], []
    for i, (w, s) in enumerate(WORDS):
        cur.append(i)
        if len(cur) >= 3 or w[-1] in ".?!,":
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    for g in groups:
        st = T(g[0]) - 0.05
        nx = g[-1] + 1
        en = T(nx) - 0.05 if nx < len(WORDS) else TOTAL
        if st <= t < en:
            sz = 84 * (0.85 + 0.15 * eob((t - st) / 0.25))
            ws = [WORDS[i][0] for i in g]
            widths = [c.tw(w + " ", sz, "ExtraBold") for w in ws]
            x = W / 2 - sum(widths) / 2
            for i, w, wd in zip(g, ws, widths):
                cur_ = T(i) <= t
                hot = w.lower().strip(".,?!") in HOT
                col = (YELLOW if hot else WHITE) if cur_ else lc(WHITE, hx("888888"), 0.4)
                c.text(x, 520, w, sz, col, "ExtraBold", "lm", 8, hx("2a1708"))
                x += wd
            return


def scene(c, t):
    desert(c, t)
    # --- hook
    if t < at("In"):
        person(c, t, 60 + 15 * ease(t / 3), ph=0)
        pit(c, t, rip=1)
    # --- movies: sink until only a hand is left
    elif t < at("But"):
        lt = t - at("In")
        sink = lerp(80, 420, ease(lt / 2.8))
        person(c, t, sink)
        pit(c, t, rip=1)
        if sink > 330:
            k = ease((sink - 330) / 60)
            c.line([(W / 2 + 40, SURF + 10), (W / 2 + 60, SURF - 150 * k)], ORANGE, 32)
            c.circ(W / 2 + 60, SURF - 165 * k, 28 * k, fill=hx("f6c9a0"))
        c.rect(40, 640, W - 40, 680, fill=hx("1d1d1d")); c.rect(40, 1840, W - 40, 1880, fill=hx("1d1d1d"))
        for i in range(12):
            c.rect(60 + i * 85, 650, 100 + i * 85, 670, fill=hx("f0e6d2"))
            c.rect(60 + i * 85, 1850, 100 + i * 85, 1870, fill=hx("f0e6d2"))
        c.pop(W / 2, 740, "IN THE MOVIES", 50, lt - 0.1, WHITE, stroke=5, sc=hx("2a1708"))
        p = t - at("left.")
        if p > 0:
            k = eob(p / 0.3); r = 210 * k; cx, cy = W / 2, 1180
            c.line([(cx - r, cy - r), (cx + r, cy + r)], RED, 32)
            c.line([(cx - r, cy + r), (cx + r, cy - r)], RED, 32)
    # --- density
    elif t < at("In", 2):
        lt = t - at("But")
        pit(c, t)
        base = 1300
        for i, (lab, v, col) in enumerate((("YOU", 1.0, ORANGE), ("QUICKSAND", 2.0, SAND2))):
            p = lt - 0.2 - i * 0.6
            if p <= 0: continue
            hh = 240 * v * ease(p / 0.7); x = 360 + i * 380
            c.rect(x - 110, base - hh, x + 110, base, fill=col, r=18, outline=hx("5b3a1c"), w=4)
            c.text(x, base + 55, lab, 46, WHITE, "ExtraBold", stroke=6, sc=hx("2a1708"))
            c.pop(x, base - hh - 50, f"{v:.0f}×" if v > 1 else "1×", 60, p - 0.5, YELLOW, stroke=6, sc=hx("2a1708"))
    # --- 2005 lab + stops at waist
    elif t < at("real"):
        lt = t - at("In", 2)
        sink = 60 if t < at("person") else lerp(60, 120, ease((t - at("person")) / 2.4))
        person(c, t, sink)
        pit(c, t, rip=0.6)
        if c.card(W / 2, 760, 640, 120, lt, fill=hx("3b2412"), outline=YELLOW):
            c.text(W / 2, 760, "2005 · LAB TEST", 54, YELLOW, "ExtraBold")
        p = t - at("stops.")
        if p > -0.6:
            y = SURF
            for x in range(120, W - 100, 60):
                c.line([(x, y - 3), (x + 30, y - 3)], RED, 7)
            c.pop(W / 2, 1640, "STOPS AT THE WAIST", 62, p + 0.6, WHITE, stroke=7, sc=RED)
    # --- the real danger: pulling out
    elif t < at("So"):
        lt = t - at("real")
        jit = 4 * math.sin(t * 40) if t > at("Pull") else 0
        person(c, t, 120 + jit)
        pit(c, t)
        p = t - at("Pull")
        if p > 0:
            c.arrow(W / 2 + 260, SURF + 40, W / 2 + 260, SURF - 260 * ease(p / 0.6), RED, 16, 46)
        p = t - at("lifting")
        if p > 0:
            k = eob(p / 0.4)
            car(c, W / 2, 920, 1.3 * k)
            c.pop(W / 2, 1660, "= LIFTING A CAR", 70, p - 0.3, WHITE, stroke=7, sc=hx("2a1708"))
    # --- escape steps
    elif t < at("Quicksand", 3):
        lt = t - at("So")
        lean = ease((t - at("lean")) / 1.2)
        if lean < 0.5:
            sway = 14 * math.sin(t * 6) if t > at("Wiggle") else 0
            person(c, t, 120, x=W / 2 + sway)
        pit(c, t, rip=0.5 if t > at("Wiggle") else 0)
        if lean >= 0.5:
            lying(c, W / 2 - 60, SURF + 14, 2.7, t)
        steps = [("1", "WIGGLE SLOWLY", "Wiggle"), ("2", "LET WATER IN", "let", 2), ("3", "LEAN BACK", "lean"),
                 ("4", "FLOAT", "float.")]
        for i, (n, txt, key, *nn) in enumerate(steps):
            p = t - at(key, *nn)
            y = 700 + i * 120
            if c.card(W / 2, y, 760, 100, p, fill=hx("3b2412"), outline=GREEN):
                c.circ(W / 2 - 320, y, 36, fill=GREEN)
                c.text(W / 2 - 320, y, n, 44, hx("10301f"), "ExtraBold")
                c.text(W / 2 - 260, y, txt, 52, WHITE, "ExtraBold", "lm")
        p = t - at("don't")
        if p > 0 and t < at("Wiggle"):
            c.pop(W / 2, 1100, "DON'T PULL!", 100, p, RED, stroke=8, sc=WHITE)
    # --- never lets you go
    elif t < at("Would"):
        lt = t - at("Quicksand", 3)
        person(c, t, 125 + 3 * math.sin(t * 2))
        pit(c, t, rip=0.3)
    # --- outro
    else:
        lt = t - at("Would")
        person(c, t, 120)
        pit(c, t)
        if c.card(W / 2, 1660, 860, 150, lt - 1.0, fill=hx("ff0033")):
            c.text(W / 2, 1660, "FOLLOW FOR MORE WHAT IFs", 52, WHITE, "ExtraBold")


def frame(t):
    img = Image.new("RGB", (W * S, H * S))
    c = C(img)
    scene(c, t)
    title(c)
    captions(c, t)
    c.text(W / 2, 90, "INFINITE WHATIF", 30, hx("5b3a1c"), "ExtraBold")
    out = img.reduce(S)
    fade = min(1.0, t / 0.2, (TOTAL - t) / 0.4)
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
    raw = os.path.join("build", "vo.f32")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", VO, "-ac", "1", "-ar", str(SR), "-f", "f32le", raw], check=True)
    v = np.fromfile(raw, np.float32)
    voice = np.zeros(n, np.float32)
    st = int(LEAD * SR); voice[st:st + len(v)] = v[: n - st]
    mus = R.music(n) * 0.3
    tt = np.arange(n) / SR
    mus *= np.where(tt > LEAD + 37.8, 2.0, 1.0)
    mix = voice + mus
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    mix.astype(np.float32).tofile(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", nargs="*", type=float)
    ap.add_argument("--out", default="quicksand_short.mp4")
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
