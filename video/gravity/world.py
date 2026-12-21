"""The street set: layout, loose-object physics and drawing."""
import math
import numpy as np
from engine import K, hx, mix, clamp, lerp, ease, ease_in, ease_out, ease_io, noise1, rrect_pts
from timeline import tau, rise, rise_v, T0, T60, T_FALL, CRASH, S, E, Wd
import art
from art import OUT, WHITE

GROUND = -0.6            # where people stand (sidewalk)
ROAD = -3.6              # car wheels
POOL = (48.0, 56.0)

DAN_X = 7.6
LAMP_X = 8.2             # the courier's lamppost
BLD_TOP = 33.0           # Dan's building roof (11 floors)
ANT_X = 5.3


# ------------------------------------------------------------------ helpers
def fall_p(t):
    """0 before things fall, 1 at impact"""
    if t <= T_FALL: return 0.0
    return ease_in(clamp((t - T_FALL) / (CRASH - T_FALL)))


def loose_y(t, base, extra_v=0.0, t_start=0.0, ground=None):
    """vertical position of an unattached object"""
    tu = tau(t)
    ground = base if ground is None else ground
    if tu < 0: return base
    tt = min(tu, 60.0)
    y = base + rise(tt) + extra_v * max(0.0, tt - t_start)
    if t > T60:
        y60 = base + rise(60) + extra_v * max(0.0, 60 - t_start)
        y = lerp(y60, ground, fall_p(t))
    return y


# ------------------------------------------------------------------ Dan's story state
T_GRAB = None


def grab_time():
    return Wd("vo4", 14, "grabs")


def dan_state(t):
    """returns x, y, pose, rot, expr, look"""
    tu = tau(t)
    tg = grab_time()
    if t < T0:
        if t < 9.0:
            return 2.0, GROUND, "hold", 0.0, "content", (0.4, 0)
        if t < 12.2:
            u = (t - 9.0) / 3.2
            x = lerp(2.0, DAN_X, ease_io(u))
            return x, GROUND, art.walk_pose(u * 14), 0.0, "happy", (0.5, 0)
        return DAN_X, GROUND, "hold", 0.0, "happy", (0.4, 0.1)
    if t < tg:
        y = GROUND + rise(tu)
        if tu < 3:
            pose, expr = "hold", "blank" if tu < 1 else "surprised"
        elif tu < 10:
            pose, expr = art.blend_pose("hold", "float", ease((tu - 3) / 4)), "worried"
        elif tu < 30:
            pose = art.blend_pose("float", "panic", 0.5 + 0.5 * math.sin(t * 2.2))
            expr = "shock" if tu < 20 else "worried"
        elif tu < 44:
            pose, expr = "float", "determined" if tu > 40 else "worried"
        else:
            pose, expr = "reach", "determined"
        rot = 0.12 * math.sin(tu * 0.35) if tu > 5 else 0.0
        return DAN_X + 0.02 * max(0, tu - 30) * 0, y, pose, rot, expr, (0.2, 0.6 if tu > 38 else 0.0)
    # holding the antenna
    gy = grab_point()[1]
    swing = 0.12 * math.sin((t - tg) * 1.8) * math.exp(-(t - tg) * 0.25)
    if t > T60:
        swing += 0.08 * math.sin((t - T60) * 2.2) * math.exp(-(t - T60) * 0.3)
    expr = "relieved" if t > E("vo4", 14) + 0.5 else "determined"
    if T60 - 6 < t < CRASH + 2: expr = "worried"
    if t > S("vo6", 0): expr = "relieved"
    return None, gy, "hang", swing, expr, (0.0, -0.4)


def grab_point():
    tg = grab_time()
    y = GROUND + rise(tau(tg))
    return (ANT_X + 1.25, y + 2.15)


def antenna_height():
    return grab_point()[1] - (BLD_TOP + 0.6)


# ------------------------------------------------------------------ backgrounds
rng = np.random.default_rng(21)
FAR = []
x = -260.0
while x < 300:
    w = float(rng.uniform(8, 22)); h = float(rng.uniform(25, 95))
    FAR.append((x, x + w, h)); x += w + float(rng.uniform(-3, 4))
MID = []
x = -200.0
while x < 260:
    w = float(rng.uniform(10, 18)); h = float(rng.uniform(18, 50))
    MID.append((x, x + w, h, int(rng.integers(0, 99)))); x += w + float(rng.uniform(1, 6))


def skyline(k, haze=hx("a8c7e6"), haze2=hx("8fb3d9")):
    k.layer(0.3)
    for x0, x1, h in FAR:
        k.rect(x0, -2, x1, h, haze)
    k.layer(0.55)
    for x0, x1, h, s in MID:
        k.rect(x0, -2, x1, h, haze2)
        for f in range(int(h / 4)):
            for c in range(int((x1 - x0) / 3.5)):
                if (f * 3 + c * 7 + s) % 5 == 0:
                    wx = x0 + 1.5 + c * 3.5; wy = 2 + f * 4
                    k.rect(wx, wy, wx + 1.2, wy + 1.6, mix(haze2, hx("fff2c4"), 0.45))
    k.layer(1.0)


def ground(k):
    k.rect(-200, GROUND - 0.15, 300, 0.0, hx("b9b2a6"))           # sidewalk
    k.rect(-200, -1.9, 300, GROUND - 0.15, hx("cfc8bb"))
    k.rect(-200, -2.15, 300, -1.9, hx("8d8577"))                    # curb
    k.rect(-200, -9.0, 300, -2.15, hx("4a4e57"))                    # road
    for i in range(-40, 60):
        k.rect(i * 6.0, -5.95, i * 6.0 + 3.0, -5.75, hx("e9e3d0"))
    k.rect(-200, -30, 300, -9.0, hx("cfc8bb"))


def street_static(k, t):
    tu = tau(t)
    # building B
    art.building(k, -27, -10, 8, col=hx("7d8fa6"), seed=3, lit=0.35)
    # Dan's building
    art.building(k, -9, 6, 11, col=hx("c9705a"), seed=1, door_x=2.0, lit=0.45, skip={(4, 5)}, balcony=True)
    neighbor_window(k, t)
    # antenna on roof
    ah = antenna_height()
    bend = 0.0
    tg = grab_time()
    if t > tg:
        bend = 0.25 * ease((t - tg) / 0.4) + (0.45 * ease((t - T60) / 0.6) if t > T60 else 0)
    antenna_custom(k, ANT_X, BLD_TOP + 0.6, ah, bend)
    # café
    art.cafe(k, 9, 19)
    k.text(14, 5.2, "CAFÉ LUNA", max(6, k.L(0.75) / k.sc), hx("6b3e26"), "ExtraBold")
    cafe_clock(k, t)
    # building C
    art.building(k, 20, 30, 6, col=hx("5e9c8f"), seed=7, lit=0.4)
    # park
    k.rect(30, GROUND - 0.1, 46, 0.2, hx("78b05a"))
    art.tree(k, 32.5, 0.0, 1.1)
    art.tree(k, 44.0, 0.0, 1.25, hx("3e9b63"))
    # pool yard + building D
    art.building(k, 58, 72, 9, col=hx("e0b15a"), seed=11, lit=0.4)
    for fx in np.arange(46.2, 58, 0.5):
        k.rect(fx, GROUND, fx + 0.08, GROUND + 1.1, hx("f1f1f1"))
    k.rect(46.2, GROUND + 0.9, 58, GROUND + 1.0, hx("f1f1f1"))
    # lampposts & trees
    for lx in (-4.0, 21.0, 31.0):
        art.lamppost(k, lx, GROUND)
    art.lamppost(k, LAMP_X, GROUND)
    art.tree(k, -12.0, GROUND, 1.0)
    art.tree(k, 25.0, GROUND, 0.95, hx("3e9b63"))


def antenna_custom(k, x, y, h, bend):
    top = (x + bend * 0.6, y + h + 0.9)
    k.line([(x, y), (x + bend * 0.15, y + h * 0.5), (x + bend * 0.45, y + h), top], hx("6c757d"), 0.13)
    for hh, w in ((h * 0.45, 1.3), (h * 0.72, 1.6), (h, 2.5)):
        b = bend * (hh / h) ** 2 * 0.45
        k.line([(x + b - w * 0.4, y + hh + bend * 0.1), (x + b + w * 0.5, y + hh - bend * 0.15 * (hh / h))], hx("6c757d"), 0.09)
    k.line([(x, y + h * 0.6), (x - 1.5, y)], hx("8d99ae"), 0.03, caps=False)
    k.line([(x, y + h * 0.6), (x + 1.2, y)], hx("8d99ae"), 0.03, caps=False)


def neighbor_window(k, t):
    wx0, wx1, wy0, wy1 = 3.55, 5.95, 12.6, 14.7
    k.rect(wx0, wy0, wx1, wy1, hx("ffe9b8"), r=0.06)
    k.rect(wx0, wy0, wx1, wy0 + 0.45, hx("e6c992"))
    tu = tau(t)
    lift = clamp(rise(tu) * 0.04, 0, 0.18)
    sp = 0.5 + 0.5 * math.sin(t * 2.0)
    # neighbour holding table
    art.neighbor(k, 4.5, wy0 + 0.55 + lift, t, "content" if tu < 5 else "content", spoon=sp if tu > 25 else 0.2,
                 look=(0.8, 0) if not (S("vo4", 3) < t < S("vo4", 4)) else (1.0, 0.2))
    k.rect(4.9, wy0 + 0.4, 5.85, wy0 + 0.5, hx("8d6748"))
    if tu > 1:
        for i in range(9):
            a = i * 0.7 + t * 0.3
            bx = 5.25 + 0.35 * math.cos(a) + 0.05 * i % 0.2
            by = wy0 + 0.75 + min(rise(tu) * 0.05, 0.5) + 0.25 * math.sin(a * 1.3)
            k.ellipse(bx, by, 0.035, 0.025, hx("f4a261"), ang=a)
        art.blob(k, 5.4, wy0 + 0.9 + min(rise(tu) * 0.05, 0.6), 0.07, t, hx("fdfdfd"), seed=2, hl=False)
    k.rect(wx0, wy0, wx0 + 0.1, wy1, hx("f1f1f1")); k.rect(wx1 - 0.1, wy0, wx1, wy1, hx("f1f1f1"))
    k.rect(wx0, wy1 - 0.1, wx1, wy1, hx("f1f1f1")); k.rect((wx0 + wx1) / 2 - 0.04, wy0, (wx0 + wx1) / 2 + 0.04, wy1, hx("f1f1f1"))
    k.text(2.7, 13.6, "5", max(6, k.L(0.6) / k.sc), hx("fff3e0"), "ExtraBold")


def cafe_clock(k, t):
    hh, mm, ss = clock_at(t)
    art.clock_face(k, 18.3, 6.2, 0.45, hh, mm, ss)


def clock_at(t):
    secs = 7 * 3600 + 42 * 60 + (t - T0)
    if t > T0 + 1e-6:
        secs = 7 * 3600 + 42 * 60 + max(0.0, tau(t))
    s_int = secs if t < T0 else secs
    hh = int(s_int // 3600); mm = int((s_int % 3600) // 60); ss = int(s_int % 60)
    return hh, mm, ss


# ------------------------------------------------------------------ loose objects
def dog_state(t):
    tu = tau(t)
    tj = Wd("vo3", 1, "jumps")
    if t < T0:
        x = 6.3 if t < 9 else lerp(3.0, 6.3, ease((t - 9) / 3))
        return x, GROUND, 0.0, False, 0.0
    if t < tj:
        return 6.3, loose_y(t, GROUND), 0.15 * math.sin(t), False, 0.6
    tj_tau = tau(tj)
    x = 6.3 + 0.8 * max(0, min(tu, 60) - tj_tau)
    y = loose_y(t, GROUND, 0.55, tj_tau)
    rot = 0.3 * math.sin(t * 0.8)
    if t > T60:
        x = lerp(6.3 + 0.8 * (60 - tj_tau), 52.0, fall_p(t))
        y = lerp(GROUND + rise(60) + 0.55 * (60 - tj_tau), GROUND - 0.3, fall_p(t))
    return x, y, rot, True, 1.0


def ball_state(t):
    tu = tau(t)
    tj = Wd("vo3", 1, "jumps")
    if t < T0: return 9.0, GROUND + 0.25, 0
    x = 9.0 + 0.25 * max(0, min(tu, 60) - tau(tj)) if t > tj else 9.0
    return x, loose_y(t, GROUND + 0.25, 0.62, tau(tj) if t > tj else 99), tu * 0.3


def car_state(t):
    """the gliding car on the road"""
    tu = tau(t)
    if t < T0:
        x = -20 + 3.5 * (t - T0)
        return x, ROAD, 0.0, (t - T0) * 3.5 / 0.38
    tt = min(tu, 60.0)
    x = -20 + 3.5 * tt
    y = loose_y(t, ROAD)
    rot = 0.0 if tt < 16 else 0.08 * (tt - 16)
    if t > T60:
        x = -20 + 3.5 * 60
        rot = lerp(0.08 * 44, 6.28 * 0.5, fall_p(t)) if t < CRASH else 3.14
    return x, y, rot, tt * 3.5 / 0.38


LOOSE = [  # kind, x, y, extra_v, spin, seed
    ("chair", 10.6, GROUND, 0.05, 0.4, 1), ("chair", 12.2, GROUND, 0.12, -0.3, 2), ("chair", 16.8, GROUND, 0.02, 0.6, 3),
    ("trash", 6.6, GROUND, 0.08, -0.2, 4), ("bike", 19.6, GROUND, 0.04, 0.25, 5), ("paper", 3.5, GROUND + 0.05, 0.2, 0.9, 6),
    ("paper", 22.0, GROUND + 0.05, 0.15, -0.7, 7), ("carR", -16.0, ROAD, 0.03, 0.05, 8), ("carG", 26.0, ROAD, 0.06, -0.06, 9),
    ("cat", 13.0, 3.6, 0.02, 0.0, 10),
]
WATER = [(38 + float(rng.uniform(-2.0, 2.0)), 1.0 + float(rng.uniform(0, 1.8)), float(rng.uniform(0.05, 0.4)),
          float(rng.uniform(0.12, 0.35)), float(rng.uniform(0, 6))) for _ in range(16)]
LEAVES = [(float(rng.uniform(-30, 70)), float(rng.uniform(-1, 6)), float(rng.uniform(0.02, 0.3)), float(rng.uniform(0, 6))) for _ in range(40)]


def draw_loose(k, t, skip=()):
    tu = tau(t)
    for kind, x0, y0, ev, spin, seed in LOOSE:
        if kind in skip: continue
        y = loose_y(t, y0, ev)
        landed = t >= CRASH
        rot = spin * max(0, min(tu, 60)) * 0.15 if tu > 0 else 0
        if t > T60: rot = lerp(spin * 9, 0 if kind != "carR" else 3.14, fall_p(t))
        if landed and kind in ("chair", "trash", "bike"):
            rot = 1.4 * (1 if seed % 2 else -1)
        if kind == "chair": art.chair(k, x0, y, rot)
        elif kind == "trash": art.trashcan(k, x0, y, rot)
        elif kind == "bike": art.bike(k, x0, y, rot)
        elif kind == "paper": art.newspaper(k, x0 + 0.3 * max(0, tu) * 0.2, y + 0.5, rot)
        elif kind == "carR": art.car(k, x0, y, t, hx("e63946"), rot, driver=False)
        elif kind == "carG": art.car(k, x0, y, t, hx("2a9d8f"), rot, driver=False, flip=True)
        elif kind == "cat":
            if t > CRASH: art.cat(k, 13.0, 3.6, t, 0.0, 1.2, 0)
            else: art.cat(k, x0 + 0.02 * max(0, tu), y, t, 0.1 * math.sin(t * 0.5), 1.2, 0.5 + 0.5 * math.sin(t * 5))
    # fountain water
    if tu > 0 and t < CRASH:
        for wx, wy, ev, r, sd in WATER:
            y = loose_y(t, wy, ev)
            art.blob(k, wx + 0.2 * math.sin(t * 0.7 + sd), y, r, t, hx("74c0fc"), seed=sd, outline=hx("4dabf7"))
    # leaves
    if tu > 0:
        for lx, ly, ev, sd in LEAVES:
            y = loose_y(t, ly, ev)
            k.ellipse(lx + 0.3 * math.sin(t + sd), y, 0.12, 0.05, hx("6a994e"), ang=t * 0.8 + sd)


def draw_courier(k, t):
    tu = tau(t)
    tgrab = T0 + 3.0
    x, y = LAMP_X + 0.45, GROUND
    box_open = clamp((tu - 2) / 2) if tu > 0 else 0.0
    if t > T60 and t > CRASH: box_open = 1.0
    if t < tgrab:
        art.courier(k, x, y + (rise(tu) if tu > 0 else 0), t, expr="content" if tu < 0 else "surprised", look=(0.3, 0.5))
        art.pizza_box(k, x + 0.55, y + 1.05 + (rise(tu) if tu > 0 else 0), open_=box_open)
    else:
        # holding the lamppost like a flag, body slowly swings horizontal
        ang = -1.45 * ease((tu - 3) / 12) if t < CRASH else -1.45 * (1 - ease((t - CRASH + 0.3) / 0.6))
        if T_FALL < t < CRASH: ang = -1.45 * (1 - fall_p(t))
        hand = (LAMP_X + 0.1, GROUND + 3.2)
        k.push(*hand, ang)
        art.courier(k, -0.1, -2.3, t, pose="reach", expr="shock" if tu < 20 else "blank", look=(0.5, 0.5))
        k.pop()
        bx = LAMP_X + 1.3; by = GROUND + 1.2
        art.pizza_box(k, bx, by + (0.0 if t < CRASH else -0.3), open_=box_open, ang=ang * 0.2)
    # slices
    if tu > 1.5:
        for i in range(6):
            a = i * 1.047 + t * 0.15
            rr = 0.25 + 0.9 * clamp((tu - 1.5) / 10)
            bx = LAMP_X + 1.3 + rr * math.cos(a); by = GROUND + 1.3 + rr * 0.6 * math.sin(a)
            y = loose_y(t, by, 0.03 * (i % 3), 0)
            if t > T60:
                y = lerp(GROUND + 1.3 + rise(60), GROUND + 1.25 + 0.03 * i, fall_p(t))
                bx = lerp(bx, LAMP_X + 1.3 + (i - 2.5) * 0.04, fall_p(t))
            art.slice_(k, bx, y, 1.0, a * 2 if t < CRASH else 0)


def draw_dog(k, t, expr=None):
    x, y, rot, flying, paddle = dog_state(t)
    bark = 0.0
    if t < T0 and 15.4 < t < 18.2 or t < 9:
        bark = max(0, math.sin(t * 9))
    if t > S("vo6", 3) - 0.5:
        bark = max(0, math.sin(t * 7))
    art.dog(k, x, y, t, 1.0, rot, False, bark, paddle if flying and t < CRASH else (0.4 if flying else 0.0),
            expr or ("surprised" if 0 < tau(t) < 60 else "happy"), look=(0.6, 0.3))


def draw_ball(k, t):
    x, y, r = ball_state(t)
    if t < CRASH:
        art.ball(k, x, y, 0.13, t, r)


def draw_dan(k, t, expr=None, pose=None, look=None, blink=None):
    x, y, p, rot, e, lk = dan_state(t)
    b = blink if blink is not None else (1.0 if (t * 0.37) % 1 < 0.03 else 0.0)
    if x is None:
        gx, gy = grab_point()
        P = pose or p
        k.push(gx, gy, rot)
        art.dan(k, -0.15, -2.25, P, expr or e, look or lk, b, 0.0, 1.0, False, None)
        k.pop()
        return
    mug = None
    tu = tau(t)
    if t < T0 or tu < 10:
        mug = 1.0 if t < T0 else 0.0
    art.dan(k, x, y, pose or p, expr or e, look or lk, b, rot, 1.0, False, mug)
    # floating mug after letting go
    if tu >= 10 and t < CRASH:
        my = loose_y(t, GROUND + 1.0, 0.04)
        art.mugs(k, x + 0.7 + 0.01 * tu, my + 0.3, 0.13, 0)
    # coffee blob
    if 0 < tu and t < CRASH:
        u = clamp((tu - 0.15) / 2.5)
        bx = x + 0.4 + 0.06 * max(0, tu - 2)
        by_base = GROUND + 1.05 + 0.25 * ease(u) + 0.04 * max(0, tu - 2)
        by = loose_y(t, by_base - (rise(tu) if tu > 0 and t < T60 else 0) + 0, 0.0)
        if t <= T60:
            by = by_base + rise(tu) if x is not None else by
        art.blob(k, bx, by, 0.075 * (0.5 + 0.5 * ease(u * 2)), t, hx("6f4518"), seed=1.3)


def draw_moving_car(k, t, driver_expr=None):
    x, y, rot, wheel = car_state(t)
    tu = tau(t)
    e = driver_expr or ("happy" if tu < 13 else "determined" if tu < 14.8 else "shock")
    art.car(k, x, y, t, hx("3a86ff"), rot, wheel if tu < 0 else wheel, True, e)
    tb = Wd("vo3", 3, "slams")
    if t > tb and t < CRASH:
        k.rect(x - 2.2, y + 0.75, x - 2.05, y + 0.95, hx("ff1744"))


def pool(k, t):
    k.rect(POOL[0], GROUND - 1.3, POOL[1], GROUND - 0.2, hx("4dabf7"), r=0.2, outline=hx("dee2e6"), w=0.15)
    for i in range(6):
        k.line([(POOL[0] + 0.5 + i * 1.3, GROUND - 0.6 + 0.05 * math.sin(t * 2 + i)), (POOL[0] + 1.2 + i * 1.3, GROUND - 0.6)],
               hx("a5d8ff"), 0.05)


def street(k, t, focus=None, skip=(), dan_kw=None, dog_kw=None):
    """draw the whole street (after the sky has been drawn)"""
    skyline(k)
    street_static(k, t)
    ground(k)
    art.fountain(k, 38.0, GROUND, t, on=tau(t) < 0)
    if "pigeon" not in skip:
        draw_pigeon(k, t)
    pool(k, t)
    if t > CRASH:
        debris(k, t)
    draw_loose(k, t, skip)
    draw_courier(k, t)
    draw_ball(k, t)
    if "dog" not in skip: draw_dog(k, t, **(dog_kw or {}))
    if "dan" not in skip: draw_dan(k, t, **(dan_kw or {}))
    if "car" not in skip: draw_moving_car(k, t)


def draw_pigeon(k, t):
    tu = tau(t)
    y = loose_y(t, GROUND + 0.45, 0.02)
    flap = 1.0 if 0 < tu < 60 else 0.0
    art.pigeon(k, 36.2 + 0.05 * max(0, tu), y, t, 1.3, flap, 0.2 * math.sin(t * 3) if flap else 0, look=(1, 0))


def debris(k, t):
    a = clamp((t - CRASH) / 3)
    for i in range(30):
        x = -10 + i * 2.3
        k.ellipse(x, GROUND - 0.1, 0.5 + 0.2 * (i % 3), 0.08, hx("9c8f7c"))


def sky_colors(t, alt=0.0):
    top, bot = hx("4f97de"), hx("ffd6a0")
    if t < 8:
        u = t / 8
        top, bot = mix(hx("35609c"), top, u), mix(hx("f6a57a"), bot, u)
    return top, bot
