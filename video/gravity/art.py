"""Characters, props and sets (all in metres, y up, origin at feet / base)."""
import math
from engine import hx, mix, clamp, lerp, ease, noise1, rrect_pts

OUT = hx("1c1a24")          # outline colour
SKIN = hx("f2c6a0"); SKIN2 = hx("d9a57d")
WHITE = (255, 255, 255)


# ================================================================== faces
EXPR = {
    "happy":      dict(brow=0.0, lift=0.0, mouth="smile", open=0.3, eye=1.0, pupil=1.0),
    "content":    dict(brow=0.0, lift=0.0, mouth="smile", open=0.1, eye=0.75, pupil=1.0),
    "surprised":  dict(brow=0.0, lift=0.03, mouth="o", open=0.8, eye=1.25, pupil=0.7),
    "shock":      dict(brow=0.25, lift=0.05, mouth="o", open=1.0, eye=1.35, pupil=0.55),
    "worried":    dict(brow=0.35, lift=0.015, mouth="frown", open=0.3, eye=1.1, pupil=0.85),
    "determined": dict(brow=-0.35, lift=-0.01, mouth="grit", open=0.5, eye=0.9, pupil=1.0),
    "relieved":   dict(brow=0.25, lift=0.01, mouth="smile", open=0.55, eye=0.55, pupil=1.0),
    "blank":      dict(brow=0.0, lift=0.0, mouth="flat", open=0.0, eye=0.8, pupil=1.0),
}


def face(k, cx, cy, r, expr="happy", look=(0.0, 0.0), blink=0.0, talk=0.0):
    e = EXPR[expr] if isinstance(expr, str) else expr
    ex = r * 0.38; ey = cy + r * 0.12
    eh = r * 0.27 * e["eye"] * (1 - 0.92 * blink); ew = r * 0.22 * (0.9 + 0.1 * e["eye"])
    for sgn in (-1, 1):
        x = cx + sgn * ex
        k.ellipse(x, ey, ew, max(eh, r * 0.02), WHITE, outline=OUT, w=r * 0.05)
        if blink < 0.6:
            pr = r * 0.12 * e["pupil"]
            k.circle(x + look[0] * ew * 0.45, ey + look[1] * eh * 0.4, pr, fill=OUT)
            k.circle(x + look[0] * ew * 0.45 + pr * 0.35, ey + look[1] * eh * 0.4 + pr * 0.35, pr * 0.3, fill=WHITE)
        # brows: positive brow -> inner end up (worried)
        by = ey + eh + r * 0.13 + e["lift"] * r * 4
        inner = (x - sgn * ew * 0.9, by + e["brow"] * r * 0.35)
        outer = (x + sgn * ew * 0.9, by - e["brow"] * r * 0.1)
        k.line([inner, outer], hx("3a2518"), r * 0.085)
    # nose
    k.ellipse(cx, cy - r * 0.12, r * 0.09, r * 0.07, SKIN2)
    my = cy - r * 0.45; mw = r * 0.32
    m, op = e["mouth"], e["open"] + talk * 0.4
    if m == "smile":
        if op > 0.25:
            pts = [(cx - mw + 2 * mw * i / 12, my - math.sin(math.pi * i / 12) * r * 0.25 * op) for i in range(13)]
            k.poly(pts, hx("7a2e2e"), outline=OUT, w=r * 0.05)
            k.line([(cx - mw * 0.8, my - r * 0.02), (cx + mw * 0.8, my - r * 0.02)], WHITE, r * 0.05, caps=False)
        else:
            pts = [(cx - mw + 2 * mw * i / 12, my - math.sin(math.pi * i / 12) * r * 0.14) for i in range(13)]
            k.line(pts, OUT, r * 0.06)
    elif m == "o":
        k.ellipse(cx, my, r * 0.12 * (0.6 + op * 0.5), r * 0.16 * (0.5 + op * 0.6), hx("5e2323"), outline=OUT, w=r * 0.05)
    elif m == "frown":
        pts = [(cx - mw * 0.8 + 1.6 * mw * i / 12, my - r * 0.06 + math.sin(math.pi * i / 12) * r * 0.1) for i in range(13)]
        k.line(pts, OUT, r * 0.06)
    elif m == "grit":
        k.rect(cx - mw * 0.75, my - r * 0.1, cx + mw * 0.75, my + r * 0.06, WHITE, r=r * 0.04, outline=OUT, w=r * 0.05)
        k.line([(cx - mw * 0.75, my - r * 0.02), (cx + mw * 0.75, my - r * 0.02)], OUT, r * 0.03, caps=False)
    else:
        k.line([(cx - mw * 0.6, my), (cx + mw * 0.6, my)], OUT, r * 0.06)


# ================================================================== Dan
DAN = dict(hoodie=hx("f2a541"), hoodie2=hx("d98a2b"), jeans=hx("2f4870"), shoe=hx("f4f4f4"),
           hair=hx("3b2618"), skin=SKIN)

POSES = {  # angles in radians; 0 = hanging straight down; positive = towards +x (forward)
    "stand":  dict(shL=0.12, elL=0.15, shR=-0.1, elR=0.1, hipL=0.0, knL=0.0, hipR=0.0, knR=0.0),
    "hold":   dict(shL=0.25, elL=1.7, shR=-0.12, elR=0.1, hipL=0.03, knL=0.0, hipR=-0.03, knR=0.0),
    "float":  dict(shL=1.0, elL=0.5, shR=-1.0, elR=-0.5, hipL=0.25, knL=-0.5, hipR=-0.15, knR=-0.3),
    "panic":  dict(shL=2.4, elL=0.4, shR=-2.4, elR=-0.4, hipL=0.5, knL=-0.9, hipR=-0.3, knR=-0.6),
    "reach":  dict(shL=2.9, elL=0.05, shR=-0.6, elR=-0.6, hipL=0.2, knL=-0.4, hipR=-0.1, knR=-0.3),
    "hang":   dict(shL=3.1, elL=0.0, shR=0.3, elR=0.3, hipL=0.05, knL=-0.1, hipR=-0.05, knR=-0.1),
    "swim":   dict(shL=1.9, elL=0.9, shR=-1.2, elR=-0.9, hipL=0.4, knL=-0.8, hipR=-0.3, knR=-0.4),
}


def blend_pose(p1, p2, t):
    a, b = POSES[p1] if isinstance(p1, str) else p1, POSES[p2] if isinstance(p2, str) else p2
    return {k: lerp(a[k], b[k], t) for k in a}


def walk_pose(ph, hold=True):
    s = math.sin(ph)
    p = dict(POSES["hold" if hold else "stand"])
    p.update(hipL=0.45 * s, knL=-max(0, -math.cos(ph)) * 0.7, hipR=-0.45 * s, knR=-max(0, math.cos(ph)) * 0.7)
    if not hold:
        p.update(shL=-0.4 * s, shR=0.4 * s)
    else:
        p.update(shR=0.35 * s)
    return p


def _leg(k, hip, a1, a2, L1, L2, col, w, shoe):
    knee = (hip[0] + L1 * math.sin(a1), hip[1] - L1 * math.cos(a1))
    a = a1 + a2
    foot = (knee[0] + L2 * math.sin(a), knee[1] - L2 * math.cos(a))
    k.limb([hip, knee, foot], col, w, OUT, 0.035)
    fa = a + math.pi / 2
    k.limb([foot, (foot[0] + 0.13 * math.sin(fa), foot[1] - 0.13 * math.cos(fa))], shoe, 0.1, OUT, 0.03)
    return foot


def _arm(k, sh, a1, a2, col, w, hand_col=SKIN, L1=0.3, L2=0.27):
    el = (sh[0] + L1 * math.sin(a1), sh[1] - L1 * math.cos(a1))
    a = a1 + a2
    hand = (el[0] + L2 * math.sin(a), el[1] - L2 * math.cos(a))
    k.limb([sh, el, hand], col, w, OUT, 0.035)
    k.circle(hand[0], hand[1], 0.055, fill=hand_col, outline=OUT, w=0.025)
    return hand


def dan(k, x, y, pose="stand", expr="happy", look=(0.3, 0), blink=0.0, rot=0.0, scale=1.0, flip=False,
        mug=None, coffee=True, talk=0.0, colors=DAN, hat=None):
    """mug: None, or level of coffee (0..1) drawn in the front hand"""
    P = POSES[pose] if isinstance(pose, str) else pose
    C = colors
    k.push(x, y, rot, scale, -1 if flip else 1)
    hip = (0, 0.86)
    # back limbs
    _leg(k, (hip[0] - 0.06, hip[1]), P["hipR"], P["knR"], 0.43, 0.43, mix(C["jeans"], OUT, 0.25), 0.15, mix(C["shoe"], OUT, 0.15))
    _arm(k, (-0.08, 1.33), P["shR"], P["elR"], mix(C["hoodie"], OUT, 0.25), 0.12)
    # torso
    k.poly(rrect_pts(-0.24, 0.78, 0.24, 1.42, 0.13), C["hoodie"], outline=OUT, w=0.035)
    k.poly([(-0.16, 1.05), (0.16, 1.05), (0.13, 0.9), (-0.13, 0.9)], C["hoodie2"])
    k.line([(0.03, 1.38), (0.03, 1.2)], hx("ffffff"), 0.02)
    # front leg
    _leg(k, (hip[0] + 0.06, hip[1]), P["hipL"], P["knL"], 0.43, 0.43, C["jeans"], 0.16, C["shoe"])
    # head
    hcx, hcy, r = 0.02, 1.68, 0.25
    k.rect(-0.06, 1.38, 0.08, 1.5, C["skin"])
    k.circle(-r * 0.95 + hcx, hcy, r * 0.18, fill=C["skin"], outline=OUT, w=0.025)
    k.circle(hcx, hcy, r, fill=C["skin"], outline=OUT, w=0.035)
    # hair
    k.poly([(hcx - r * 1.02, hcy + 0.02), (hcx - r * 0.9, hcy + r * 0.75), (hcx - r * 0.2, hcy + r * 1.12),
            (hcx + r * 0.55, hcy + r * 1.05), (hcx + r * 1.0, hcy + r * 0.45), (hcx + r * 0.75, hcy + r * 0.6),
            (hcx + r * 0.1, hcy + r * 0.72), (hcx - r * 0.55, hcy + r * 0.5)], C["hair"], outline=OUT, w=0.03)
    face(k, hcx + 0.03, hcy - 0.02, r * 0.95, expr, look, blink, talk)
    # front arm (+ mug)
    hand = _arm(k, (0.08, 1.33), P["shL"], P["elL"], C["hoodie"], 0.13)
    if mug is not None:
        mugs(k, hand[0] + 0.05, hand[1] - 0.02, 0.12, level=mug)
    k.pop()
    return hand


def mugs(k, x, y, h, level=1.0, steam_t=None, col=hx("e9ecef")):
    w = h * 0.8
    k.rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, col, r=h * 0.12, outline=OUT, w=h * 0.08)
    k.arc(x + w / 2, y, h * 0.22, -math.pi / 2, math.pi / 2, col, h * 0.09)
    k.rect(x - w * 0.36, y - h * 0.15, x + w * 0.36, y + h * 0.15, hx("e76f51"), r=h * 0.05)
    if level > 0:
        k.ellipse(x, y + h / 2 - h * 0.05, w * 0.42, h * 0.06, hx("5a3a22"))


def blob(k, x, y, r, t, col, seed=0.0, n=28, outline=None, hl=True):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        rr = r * (1 + 0.09 * math.sin(3 * a + t * 3.1 + seed) + 0.06 * math.sin(5 * a - t * 4.3 + seed * 2) + 0.05 * math.sin(2 * a + t * 2.2))
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a) * (1 + 0.08 * math.sin(t * 2.5 + seed))))
    k.poly(pts, col, outline=outline, w=r * 0.08 if outline else 0)
    if hl:
        k.ellipse(x - r * 0.35, y + r * 0.35, r * 0.25, r * 0.15, mix(col, WHITE, 0.55), ang=0.6)


# ================================================================== other characters
def dog(k, x, y, t, scale=1.0, rot=0.0, flip=False, bark=0.0, paddle=0.0, expr="happy", look=(0.5, 0)):
    k.push(x, y, rot, scale, -1 if flip else 1)
    body, body2 = hx("d98e48"), hx("f6e4cc")
    legs = [(-0.2, 0.0), (-0.12, 0.6), (0.16, 0.3), (0.24, 0.9)]
    for i, (lx, ph) in enumerate(legs):
        a = paddle * 0.7 * math.sin(t * 12 + ph * 6)
        c = mix(body, OUT, 0.2) if i % 2 == 0 else body
        k.limb([(lx, 0.2), (lx + 0.12 * math.sin(a), 0.2 - 0.17 * math.cos(a))], c, 0.07, OUT, 0.025)
    wag = math.sin(t * 14) * 0.5
    k.limb([(-0.3, 0.3), (-0.42 - 0.04 * math.cos(wag), 0.38 + 0.12 * math.sin(wag + 1))], body, 0.07, OUT, 0.025)
    k.ellipse(0.0, 0.3, 0.33, 0.14, body, outline=OUT, w=0.025)
    k.ellipse(0.06, 0.25, 0.2, 0.07, body2)
    # head
    k.circle(0.33, 0.48, 0.15, fill=body, outline=OUT, w=0.025)
    k.poly([(0.22, 0.56), (0.24, 0.74), (0.32, 0.6)], mix(body, OUT, 0.15), outline=OUT, w=0.02)
    k.poly([(0.38, 0.6), (0.46, 0.76), (0.47, 0.55)], mix(body, OUT, 0.15), outline=OUT, w=0.02)
    k.ellipse(0.44, 0.42, 0.11, 0.07, body2, outline=OUT, w=0.02)
    k.circle(0.53, 0.45, 0.03, fill=OUT)
    if bark > 0:
        k.poly([(0.38, 0.37), (0.55, 0.38 - 0.08 * bark), (0.38, 0.35 - 0.06 * bark)], hx("7a2e2e"))
    eye = 1.4 if expr == "surprised" else 1.0
    k.circle(0.36, 0.52, 0.035 * eye, fill=WHITE, outline=OUT, w=0.012)
    k.circle(0.36 + look[0] * 0.012, 0.52 + look[1] * 0.01, 0.017, fill=OUT)
    k.pop()


def neighbor(k, x, y, t, expr="content", spoon=0.0, look=(0.5, 0), blink=0.0):
    """seated woman in a robe, origin at chair seat"""
    robe, robe2 = hx("e98aa6"), hx("c96d89")
    k.push(x, y)
    k.limb([(0.0, 0.0), (0.38, 0.0), (0.4, -0.42)], robe2, 0.17, OUT, 0.03)
    k.poly(rrect_pts(-0.22, -0.05, 0.2, 0.62, 0.12), robe, outline=OUT, w=0.03)
    hcx, hcy, r = 0.02, 0.86, 0.22
    k.circle(hcx, hcy, r, fill=SKIN, outline=OUT, w=0.03)
    k.circle(hcx - 0.05, hcy + r * 1.05, r * 0.42, fill=hx("8b4a2b"), outline=OUT, w=0.025)
    k.poly([(hcx - r * 1.02, hcy), (hcx - r * 0.7, hcy + r * 0.85), (hcx + r * 0.6, hcy + r * 0.95), (hcx + r * 1.02, hcy + 0.02),
            (hcx + r * 0.4, hcy + r * 0.55)], hx("8b4a2b"), outline=OUT, w=0.025)
    face(k, hcx + 0.03, hcy - 0.02, r * 0.95, expr, look, blink)
    a = -0.6 + spoon * 1.9
    sh = (0.1, 0.5)
    el = (sh[0] + 0.26 * math.sin(1.0), sh[1] - 0.26 * math.cos(1.0))
    hand = (el[0] + 0.24 * math.sin(a + 1.6), el[1] - 0.24 * math.cos(a + 1.6))
    k.limb([sh, el, hand], robe, 0.11, OUT, 0.03)
    k.circle(*hand, 0.05, fill=SKIN, outline=OUT, w=0.02)
    k.line([hand, (hand[0] + 0.14, hand[1] + 0.05)], hx("c0c0c0"), 0.025)
    k.pop()
    return (x + hand[0] + 0.14, y + hand[1] + 0.05)


def courier(k, x, y, t, rot=0.0, expr="content", look=(0.5, 0), box=True, box_open=0.0, pose="hold", blink=0.0):
    cols = dict(hoodie=hx("d62839"), hoodie2=hx("a31d2c"), jeans=hx("2b2d42"), shoe=hx("222222"), hair=hx("1d1d1d"), skin=hx("c68e65"))
    P = POSES[pose] if isinstance(pose, str) else pose
    P = dict(P); P.update(shL=0.55, elL=1.25)
    hand = dan(k, x, y, P, expr, look, blink, rot, 1.0, False, None, colors=cols)
    k.push(x, y, rot)
    k.rect(-0.08, 1.88, 0.3, 1.97, hx("d62839"), r=0.03, outline=OUT, w=0.02)
    k.poly([(-0.2, 1.88), (0.22, 1.88), (0.18, 2.05), (-0.17, 2.03)], hx("d62839"), outline=OUT, w=0.02)
    k.pop()
    return hand


def pizza_box(k, x, y, w=0.42, open_=0.0, ang=0.0):
    k.push(x, y, ang)
    k.rect(-w / 2, -0.04, w / 2, 0.04, hx("e8d3a8"), outline=OUT, w=0.015)
    if open_ > 0:
        a = open_ * 1.9
        k.push(-w / 2, 0.04, a)
        k.rect(0, -0.015, w, 0.015, hx("d9c08f"), outline=OUT, w=0.012)
        k.pop()
    else:
        k.rect(-w / 2, 0.04, w / 2, 0.07, hx("d9c08f"), outline=OUT, w=0.012)
        k.circle(0, 0.055, 0.05, fill=hx("e63946"))
    k.pop()


def slice_(k, x, y, s, ang):
    k.push(x, y, ang, s)
    k.poly([(0, 0.18), (-0.1, -0.08), (0.1, -0.08)], hx("f4c25b"), outline=OUT, w=0.015)
    k.poly([(-0.11, -0.06), (0.11, -0.06), (0.1, -0.11), (-0.1, -0.11)], hx("c98a3a"), outline=OUT, w=0.015)
    for px, py in ((0.0, 0.06), (-0.04, -0.03), (0.04, -0.02)):
        k.circle(px, py, 0.022, fill=hx("c0392b"))
    k.pop()


def cat(k, x, y, t, rot=0.0, scale=1.0, lick=0.0):
    k.push(x, y, rot, scale)
    c, c2 = hx("8d99ae"), hx("6c7a92")
    k.limb([(-0.18, 0.08), (-0.32, 0.2), (-0.3, 0.38)], c2, 0.06, OUT, 0.02)
    k.ellipse(0, 0.14, 0.2, 0.15, c, outline=OUT, w=0.02)
    k.circle(0.12, 0.33, 0.12, fill=c, outline=OUT, w=0.02)
    k.poly([(0.03, 0.4), (0.05, 0.53), (0.12, 0.43)], c, outline=OUT, w=0.015)
    k.poly([(0.15, 0.43), (0.22, 0.53), (0.23, 0.38)], c, outline=OUT, w=0.015)
    # half-closed calm eyes
    for ex in (0.08, 0.17):
        k.line([(ex - 0.025, 0.34), (ex + 0.025, 0.34)], OUT, 0.014)
    k.circle(0.13, 0.3, 0.012, fill=hx("e07a8f"))
    pa = 0.2 + 0.25 * lick
    k.limb([(0.1, 0.12), (0.17, 0.12 + pa)], c, 0.055, OUT, 0.02)
    k.pop()


def pigeon(k, x, y, t, scale=1.0, flap=0.0, rot=0.0, look=(0.5, 0)):
    k.push(x, y, rot, scale)
    g, g2 = hx("9aa5b1"), hx("6f7d8c")
    a = math.sin(t * 22) * flap
    k.poly([(-0.02, 0.1), (-0.25, 0.1 + 0.25 * a + 0.05), (-0.18, 0.05)], g2, outline=OUT, w=0.012)
    k.ellipse(0, 0.08, 0.13, 0.08, g, outline=OUT, w=0.015)
    k.poly([(-0.12, 0.08), (-0.22, 0.12), (-0.21, 0.04)], g2, outline=OUT, w=0.012)
    k.circle(0.12, 0.17, 0.06, fill=hx("7f8fa0"), outline=OUT, w=0.012)
    k.circle(0.1, 0.13, 0.035, fill=hx("6aa38a"))
    k.poly([(0.17, 0.17), (0.22, 0.15), (0.17, 0.14)], hx("e5a64a"))
    k.circle(0.14, 0.19, 0.022, fill=hx("ffb703"))
    k.circle(0.145 + look[0] * 0.006, 0.19 + look[1] * 0.006, 0.01, fill=OUT)
    k.poly([(-0.02, 0.1), (-0.27, 0.12 - 0.25 * a), (-0.15, 0.06)], g, outline=OUT, w=0.012)
    k.pop()


def scientist(k, x, y, t, expr="content", look=(0.4, 0), blink=0.0, pose="hold", mug=1.0):
    cols = dict(hoodie=hx("ef6c00"), hoodie2=hx("c75a00"), jeans=hx("37474f"), shoe=hx("263238"), hair=hx("6d4c41"), skin=SKIN)
    hand = dan(k, x, y, pose, expr, look, blink, 0, 1.0, False, mug, colors=cols)
    k.push(x, y)
    # hood ring with fur
    for i in range(14):
        a = math.pi * (0.05 + 0.9 * i / 13)
        k.circle(0.02 + 0.3 * math.cos(a), 1.68 + 0.3 * math.sin(a) * 1.05, 0.07, fill=hx("efe6dc"), outline=OUT, w=0.015)
    k.rect(-0.2, 1.9, 0.24, 1.97, hx("455a64"), r=0.03)
    k.circle(-0.07, 1.94, 0.06, fill=hx("90caf9"), outline=OUT, w=0.015)
    k.circle(0.11, 1.94, 0.06, fill=hx("90caf9"), outline=OUT, w=0.015)
    k.pop()
    return hand


# ================================================================== props & set pieces
def car(k, x, y, t, col=hx("3a86ff"), rot=0.0, wheel=0.0, driver=True, driver_expr="determined", scale=1.0, flip=False):
    k.push(x, y, rot, scale, -1 if flip else 1)
    k.poly([(-2.1, 0.35), (2.1, 0.35), (2.2, 0.95), (1.1, 1.05), (0.55, 1.55), (-1.1, 1.55), (-1.75, 1.05), (-2.15, 0.95)],
           col, outline=OUT, w=0.05)
    k.poly([(0.45, 1.06), (0.62, 1.45), (-0.25, 1.45), (-0.25, 1.06)], hx("bde0fe"), outline=OUT, w=0.04)
    k.poly([(-0.4, 1.06), (-0.4, 1.45), (-1.0, 1.45), (-1.5, 1.06)], hx("bde0fe"), outline=OUT, w=0.04)
    if driver:
        k.push(0.05, 0.62)
        face_r = 0.17
        k.circle(0.0, 0.62, face_r, fill=SKIN, outline=OUT, w=0.02)
        face(k, 0.02, 0.61, face_r * 0.95, driver_expr, (0.7, 0))
        k.pop()
    k.line([(-2.1, 0.75), (2.15, 0.75)], mix(col, OUT, 0.3), 0.04, caps=False)
    k.rect(1.9, 0.75, 2.2, 0.9, hx("ffe066"), r=0.04)
    for wx in (-1.3, 1.3):
        k.circle(wx, 0.35, 0.38, fill=hx("1d1d1d"))
        k.circle(wx, 0.35, 0.18, fill=hx("adb5bd"))
        a = wheel
        k.line([(wx + 0.16 * math.cos(a), 0.35 + 0.16 * math.sin(a)), (wx - 0.16 * math.cos(a), 0.35 - 0.16 * math.sin(a))], hx("6c757d"), 0.04)
    k.pop()


def lamppost(k, x, y, h=5.0):
    k.rect(x - 0.08, y, x + 0.08, y + h, hx("2b2d42"))
    k.limb([(x, y + h - 0.2), (x + 0.15, y + h + 0.2), (x + 0.7, y + h + 0.25)], hx("2b2d42"), 0.1)
    k.poly([(x + 0.45, y + h + 0.22), (x + 0.95, y + h + 0.22), (x + 0.85, y + h + 0.02), (x + 0.55, y + h + 0.02)], hx("2b2d42"))
    k.ellipse(x + 0.7, y + h + 0.0, 0.14, 0.04, hx("fff3b0"))


def tree(k, x, y, s=1.0, col=hx("2f8f5b"), sway=0.0):
    k.rect(x - 0.18 * s, y, x + 0.18 * s, y + 2.6 * s, hx("6b4a32"))
    for dx, dy, r in ((0, 3.6, 1.5), (-1.0, 3.0, 1.1), (1.0, 3.0, 1.15), (0.3, 4.4, 1.05), (-0.6, 4.2, 0.9)):
        k.circle(x + (dx + sway * dy * 0.05) * s, y + dy * s, r * s, fill=mix(col, OUT, 0.18))
    for dx, dy, r in ((0, 3.7, 1.3), (-0.95, 3.1, 0.9), (0.95, 3.15, 0.95), (0.3, 4.4, 0.85)):
        k.circle(x + (dx + sway * dy * 0.05) * s - 0.12 * s, y + dy * s + 0.12 * s, r * s, fill=col)


def antenna(k, x, y, bend=0.0):
    top = (x + bend * 0.4, y + 4.0)
    k.line([(x, y), (x + bend * 0.1, y + 2.0), top], hx("7d8597"), 0.12)
    for i, (hh, w) in enumerate(((1.6, 1.4), (2.4, 1.1), (3.2, 0.8))):
        cx = x + bend * 0.1 * hh / 2
        k.line([(cx - w * 0.4, y + hh + bend * 0.05), (cx + w * 0.6, y + hh - bend * 0.05)], hx("7d8597"), 0.07)
    k.line([(x, y + 0.3), (x - 1.2, y)], hx("5c677d"), 0.03, caps=False)


def building(k, x0, x1, floors, base=0.0, col=hx("c9705a"), win=hx("ffe8a3"), seed=1, door_x=None, lit=0.55,
             roof_col=None, balcony=False, skip=()):
    h = floors * 3.0
    k.rect(x0, base, x1, base + h, col)
    k.rect(x0 - 0.3, base + h, x1 + 0.3, base + h + 0.6, roof_col or mix(col, OUT, 0.35))
    cols = max(1, int((x1 - x0) / 2.2))
    dx = (x1 - x0) / cols
    for f in range(floors):
        for c in range(cols):
            if (f, c) in skip: continue
            wx = x0 + dx * (c + 0.5); wy = base + f * 3.0 + 1.6
            on = ((f * 7 + c * 13 + seed * 5) % 10) / 10 < lit
            k.rect(wx - 0.55, wy - 0.75, wx + 0.55, wy + 0.75, win if on else mix(col, OUT, 0.55), r=0.06)
            k.rect(wx - 0.65, wy - 0.85, wx + 0.65, wy - 0.72, mix(col, WHITE, 0.35))
            if balcony and f > 0 and c % 2 == 0:
                k.rect(wx - 0.9, wy - 0.85, wx + 0.9, wy - 0.4, mix(col, OUT, 0.45))
    if door_x is not None:
        k.rect(door_x - 0.7, base, door_x + 0.7, base + 2.4, hx("3d2b1f"), r=0.1)
        k.rect(door_x - 0.55, base + 0.15, door_x + 0.55, base + 2.2, hx("8d6748"), r=0.08)
        k.circle(door_x + 0.35, base + 1.1, 0.06, fill=hx("ffd166"))


def cafe(k, x0, x1, base=0.0, candle_blue=0.0, t=0.0):
    k.rect(x0, base, x1, base + 7.0, hx("f1e3d3"))
    k.rect(x0 - 0.2, base + 7.0, x1 + 0.2, base + 7.5, hx("8d6748"))
    # awning
    n = 8; w = (x1 - x0 + 0.6) / n
    for i in range(n):
        xa = x0 - 0.3 + i * w
        k.poly([(xa, base + 3.6), (xa + w, base + 3.6), (xa + w, base + 3.0), (xa, base + 3.0)], hx("e63946") if i % 2 == 0 else WHITE)
    k.rect(x0 + 0.6, base + 0.3, x1 - 0.6, base + 2.8, hx("43324a"), r=0.1)
    k.rect(x0 + 0.8, base + 0.5, x1 - 0.8, base + 2.6, hx("f7c873"), r=0.08)
    for wx in (x0 + 2.0, x1 - 2.0):
        k.rect(wx - 0.8, base + 4.2, wx + 0.8, base + 6.2, hx("ffe8a3"), r=0.1)


def sign_text(k, x, y, s, px, col=(60, 40, 30)):
    k.text(x, y, s, px, col, "ExtraBold")


def fountain(k, x, y, t, on=True):
    k.ellipse(x, y + 0.45, 2.4, 0.35, hx("8aa1b1"), outline=OUT, w=0.04)
    k.rect(x - 2.4, y, x + 2.4, y + 0.45, hx("b8c4cc"), outline=OUT, w=0.04)
    k.ellipse(x, y + 0.45, 2.1, 0.25, hx("4cc9f0"))
    k.rect(x - 0.18, y + 0.4, x + 0.18, y + 1.6, hx("b8c4cc"), outline=OUT, w=0.03)
    k.ellipse(x, y + 1.6, 0.8, 0.15, hx("b8c4cc"), outline=OUT, w=0.03)
    if on:
        for i in range(-4, 5):
            ph = (t * 1.3 + i * 0.13) % 1
            pts = [(x + i * 0.18 * u * 2.2, y + 1.7 + 1.4 * (1 - (2 * u - 1) ** 2) * 1.0 - u * 0.4) for u in [j / 10 for j in range(11)]]
            k.line(pts, hx("a8dadc"), 0.06)


def plane(k, x, y, s=1.0, ang=0.0):
    k.push(x, y, ang, s)
    k.poly([(-3, -0.2), (3.0, -0.25), (3.6, 0.0), (3.0, 0.3), (-2.6, 0.35), (-3.2, 1.3), (-3.6, 1.3), (-3.3, 0.1)], WHITE, outline=OUT, w=0.06)
    k.poly([(-0.6, 0.0), (0.7, 0.0), (-1.2, -1.4), (-1.7, -1.4)], hx("dfe7ef"), outline=OUT, w=0.05)
    for i in range(8):
        k.circle(-1.6 + i * 0.55, 0.1, 0.08, fill=hx("5c7cfa"))
    k.pop()


def cloud(k, x, y, s=1.0, col=WHITE):
    for dx, dy, r in ((-1.2, 0, 0.9), (0, 0.4, 1.3), (1.3, 0.05, 1.0), (0.5, -0.2, 0.9), (-0.5, -0.25, 0.8)):
        k.circle(x + dx * s, y + dy * s, r * s, fill=col)


def ball(k, x, y, r, t, rot=0.0):
    k.circle(x, y, r, fill=hx("e63946"), outline=OUT, w=r * 0.12)
    k.arc(x, y, r * 0.75, rot, rot + 2.2, WHITE, r * 0.18)


def chair(k, x, y, rot=0.0, s=1.0, col=hx("2a9d8f")):
    k.push(x, y, rot, s)
    k.limb([(-0.22, 0), (-0.22, 0.95)], col, 0.05)
    k.limb([(0.22, 0), (0.22, 0.48)], col, 0.05)
    k.rect(-0.27, 0.45, 0.27, 0.52, col)
    k.rect(-0.27, 0.62, -0.2, 0.98, col)
    k.pop()


def bike(k, x, y, rot=0.0, s=1.0):
    k.push(x, y, rot, s)
    for wx in (-0.55, 0.55):
        k.circle(wx, 0.35, 0.35, fill=None, outline=OUT, w=0.05)
    k.line([(-0.55, 0.35), (-0.1, 0.75), (0.45, 0.75), (0.55, 0.35)], hx("e76f51"), 0.06)
    k.line([(-0.1, 0.75), (0.0, 0.35), (-0.55, 0.35)], hx("e76f51"), 0.06)
    k.pop()


def trashcan(k, x, y, rot=0.0):
    k.push(x, y, rot)
    k.poly([(-0.3, 0), (0.3, 0), (0.35, 0.9), (-0.35, 0.9)], hx("52796f"), outline=OUT, w=0.03)
    k.rect(-0.4, 0.9, 0.4, 1.02, hx("354f52"), r=0.03)
    k.pop()


def newspaper(k, x, y, rot=0.0):
    k.push(x, y, rot)
    k.rect(-0.25, -0.17, 0.25, 0.17, hx("f1f1f1"), outline=OUT, w=0.015)
    for i in range(4):
        k.line([(-0.2, 0.1 - i * 0.07), (0.2, 0.1 - i * 0.07)], hx("9a9a9a"), 0.02, caps=False)
    k.pop()


def clock_face(k, x, y, r, hh, mm, ss):
    k.circle(x, y, r * 1.08, fill=hx("2b2d42"))
    k.circle(x, y, r, fill=hx("fffaf0"))
    for i in range(12):
        a = math.pi / 2 - i * math.pi / 6
        k.line([(x + r * 0.82 * math.cos(a), y + r * 0.82 * math.sin(a)), (x + r * 0.93 * math.cos(a), y + r * 0.93 * math.sin(a))], OUT, r * 0.05)
    am = math.pi / 2 - (mm + ss / 60) * math.pi / 30
    ah = math.pi / 2 - ((hh % 12) + mm / 60) * math.pi / 6
    as_ = math.pi / 2 - ss * math.pi / 30
    k.line([(x, y), (x + r * 0.5 * math.cos(ah), y + r * 0.5 * math.sin(ah))], OUT, r * 0.07)
    k.line([(x, y), (x + r * 0.75 * math.cos(am), y + r * 0.75 * math.sin(am))], OUT, r * 0.05)
    k.line([(x - r * 0.15 * math.cos(as_), y - r * 0.15 * math.sin(as_)), (x + r * 0.85 * math.cos(as_), y + r * 0.85 * math.sin(as_))], hx("e63946"), r * 0.02)
    k.circle(x, y, r * 0.05, fill=hx("e63946"))


def candle(k, x, y, s, t, blue=0.0):
    k.push(x, y, 0, s)
    k.rect(-0.1, 0, 0.1, 0.5, hx("fdf0d5"), r=0.03, outline=OUT, w=0.02)
    k.line([(0, 0.5), (0, 0.58)], OUT, 0.012)
    if blue < 1:
        fl = 1 + 0.08 * math.sin(t * 17) + 0.05 * math.sin(t * 29)
        a = 1 - blue
        pts = [(0.0, 0.58 + 0.32 * fl * a + 0.07 * blue), (0.06, 0.66), (0.045, 0.6), (0.0, 0.565), (-0.045, 0.6), (-0.06, 0.66)]
        k.poly(pts, mix(hx("ffb703"), hx("4895ef"), blue))
        k.poly([(0.0, 0.58 + 0.18 * fl * a + 0.05), (0.03, 0.63), (0.0, 0.59), (-0.03, 0.63)], mix(hx("fff3b0"), hx("caf0f8"), blue))
    if blue > 0:
        r = 0.065 * clamp(blue * 1.3)
        k.circle(0, 0.63, r * 1.35, fill=hx("4361ee"))
        k.circle(0, 0.63, r, fill=hx("90e0ef"))
    k.pop()
