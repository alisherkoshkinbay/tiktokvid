"""Steve builds, furnishes and landscapes a big stone house: a self-running Minecraft Java datapack.

  python3 java/steve_house.py      -> output/java/SteveHouse.zip  and  src/videos/steve_house_data.js (camera preview)
Coordinates are relative to where the player stands: +x east, +z south (the front door), y = 0 is the first block above grass.
Command syntax that differs between game versions lives in separate small functions; a version skips the ones it cannot parse.
"""
import heapq, json, math, os, re, zipfile
from collections import OrderedDict

NS = 'steve'
DO, OAK, SB = 'dark_oak', 'oak', 'stone_bricks'
stages = []  # (duration in ticks, held item, mode, [(x, y, z, block)])

def box(x0, y0, z0, x1, y1, z1, b): return [(x, y, z, b) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) for z in range(z0, z1 + 1)]
def perimeter(x, z, w, d): # distance along the edge of a w x d half-size rectangle, starting left of the front door and going west
    if z >= d: return -x if x <= 0 else 4 * (w + d) - x
    if x <= -w: return w + (d - z)
    if z <= -d: return w + 2 * d + (x + w)
    return 3 * w + 2 * d + (z + d)
def around(cells): # one lap: every column goes up to full height, so the builder walks around the house once
    return sorted(cells, key=lambda c: (perimeter(c[0], c[2], 8, 6), c[1]))
def dedupe(cells): # the last block given for a cell wins
    d = OrderedDict()
    for x, y, z, b in cells: d[(x, y, z)] = b
    return [(*k, b) for k, b in d.items()]
def shell(y0, y1, wall):
    out = []
    for x, y, z, _ in box(-8, y0, -6, 8, y1, 6, ''):
        if abs(x) < 8 and abs(z) < 6: continue
        post = (abs(x) == 8 and abs(z) == 6) or (abs(z) == 6 and abs(x) == 3) or (abs(x) == 8 and z == 0)
        out.append((x, y, z, f'{DO}_log' if post else wall))
    return out

# ---- shell ----
foundation = box(-8, 0, -6, 8, 0, 6, SB)
foundation = [(x, y, z, SB if abs(x) == 8 or abs(z) == 6 else f'{OAK}_planks') for x, y, z, _ in foundation]
walls1 = shell(1, 4, SB)
for x in (-6, -5, 5, 6):
    for z in (-6, 6): walls1 += box(x, 2, z, x, 3, z, 'glass_pane')
for z in (-4, -3, 3, 4):
    for x in (-8, 8): walls1 += box(x, 2, z, x, 3, z, 'glass_pane')
walls1 += [(0, 1, 6, f'{OAK}_door[facing=north,half=lower]'), (0, 2, 6, f'{OAK}_door[facing=north,half=upper]')]
walls1 += box(-2, 2, 6, -1, 3, 6, 'glass_pane') + box(1, 2, 6, 2, 3, 6, 'glass_pane')
stairwell = {(x, 5, -5) for x in range(-2, 2)}
floor2 = [(x, y, z, f'{DO}_log[axis=x]' if abs(z) == 6 else f'{DO}_log[axis=z]' if abs(x) == 8 else f'{OAK}_planks') for x, y, z, _ in box(-8, 5, -6, 8, 5, 6, '') if (x, y, z) not in stairwell]
walls2 = shell(6, 9, 'white_terracotta')
for x in (-6, -5, -1, 0, 1, 5, 6):
    for z in (-6, 6): walls2 += box(x, 7, z, x, 8, z, 'glass_pane')
for z in (-4, -3, 3, 4):
    for x in (-8, 8): walls2 += box(x, 7, z, x, 8, z, 'glass_pane')
roof = []
for k in range(7): # gable ends
    for x in (-8, 8): roof += box(x, 10 + k, -(5 - k), x, 10 + k, 5 - k, 'white_terracotta') if 5 - k >= 0 else []
for k in range(7):
    for x in range(-9, 10):
        roof += [(x, 9 + k, 7 - k, f'{DO}_stairs[facing=north]'), (x, 9 + k, -(7 - k), f'{DO}_stairs[facing=south]')]
        if k: roof += [(x, 8 + k, 7 - k, f'{DO}_planks'), (x, 8 + k, -(7 - k), f'{DO}_planks')] if abs(x) == 9 else []
roof += box(-9, 16, 0, 9, 16, 0, f'{DO}_slab') + box(-9, 15, 0, 9, 15, 0, f'{DO}_planks')
roof += box(8, 12, 0, 8, 13, 0, 'glass_pane') + box(-8, 12, 0, -8, 13, 0, 'glass_pane')
roof += box(5, 11, -3, 6, 17, -2, 'bricks') + [(5, 18, -3, 'brick_slab'), (6, 18, -2, 'brick_slab')]
def slope(c): # front slope, then the west gable, the back slope, the east gable, and the ridge with the chimney last
    x, y, z, b = c
    if y >= 15 or 'brick' in b: return (4, y, x)
    if 'terracotta' in b or 'pane' in b: return (1 if x < 0 else 3, y, z)
    return (0, y, x if y % 2 else -x) if z > 0 else (2, y, x if y % 2 else -x)
roof = sorted(dedupe(roof), key=slope)

# ---- inside, ground floor (y = 1) and upper floor (y = 6) ----
def lamp(x, y, z): return [(x, y, z, f'{DO}_fence'), (x, y - 1, z, 'lantern[hanging=true]')]
stairs = [(-2 + i, 1 + i, -5, f'{OAK}_stairs[facing=east]') for i in range(5)]
living = lamp(-5, 4, 0) + lamp(4, 4, 0) + stairs
living += box(-7, 1, -2, -7, 3, 2, SB) + [(-7, 1, 0, 'campfire'), (-7, 2, 0, 'iron_bars')] + [(-7, 4, z, 'bookshelf') for z in range(-1, 2)]
living += box(-5, 1, -1, -3, 1, 1, 'red_carpet')
living += [(x, 1, 3, f'{DO}_stairs[facing=south]') for x in (-5, -4, -3)] + [(x, 1, -3, f'{DO}_stairs[facing=north]') for x in (-5, -4)]
living += [(-7, y, z, 'bookshelf') for z in (-5, 5) for y in (1, 2, 3)] + [(-6, 1, -5, 'jukebox'), (-6, 1, 5, 'flower_pot'), (-2, 1, 5, 'potted_red_tulip')]
kitchen = [(7, 1, z, 'smooth_stone') for z in range(-5, 3)] + [(7, 1, -4, 'smoker[facing=west]'), (7, 1, -2, 'cauldron'), (7, 1, 0, 'furnace[facing=west]')]
kitchen += [(6, 1, -5, 'barrel[facing=south]'), (5, 1, -5, 'barrel[facing=south]'), (6, 2, -5, 'cake'), (5, 2, -5, 'potted_fern')]
kitchen += [(4, 1, 2, f'{OAK}_fence'), (5, 1, 2, f'{OAK}_fence'), (4, 2, 2, 'white_carpet'), (5, 2, 2, 'white_carpet')]
kitchen += [(3, 1, 2, f'{OAK}_stairs[facing=west]'), (6, 1, 2, f'{OAK}_stairs[facing=east]'), (3, 1, -5, 'crafting_table'), (7, 1, 5, 'composter')]
upper = lamp(-4, 10, 0) + lamp(4, 10, 0) + [(-4, 11, 0, f'{DO}_planks'), (4, 11, 0, f'{DO}_planks')]
upper = sorted(upper, key=lambda c: -c[1])
upper += box(-6, 6, -2, -3, 6, 2, 'light_blue_carpet')
for z in (-1, 0): upper += [(-6, 6, z, 'red_bed[facing=west,part=foot]'), (-7, 6, z, 'red_bed[facing=west,part=head]')]
upper += [(-7, 6, 1, f'{OAK}_planks'), (-7, 7, 1, 'lantern'), (-7, 6, -2, f'{OAK}_planks'), (-7, 7, -2, 'potted_blue_orchid')]
upper += [(-5, 6, -5, 'chest[facing=south,type=right]'), (-4, 6, -5, 'chest[facing=south,type=left]')]
for z in (-1, 0, 1): upper += box(7, 6, z, 7, 8, z, 'bookshelf')
upper += [(5, 6, 0, 'enchanting_table')] + [(6, 6, z, 'bookshelf') for z in (-5, 5)] + [(3, 6, 5, 'cartography_table'), (4, 6, 5, 'loom[facing=north]')]
upper += [(x, 6, -4, f'{OAK}_fence') for x in range(-2, 2)] + [(-3, 6, 5, 'potted_azure_bluet')]

# ---- outside ----
porch = [(x, 0, 7, f'{SB[:-1]}_stairs[facing=north]') for x in (-1, 0, 1)]
for x in (-3, 3): porch += box(x, 0, 9, x, 3, 9, f'{DO}_fence') + box(x, 0, 7, x, 3, 7, f'{DO}_fence')
porch += box(-4, 4, 7, 4, 4, 9, f'{DO}_slab') + [(-2, 3, 8, 'lantern[hanging=true]'), (2, 3, 8, 'lantern[hanging=true]')]
path = [(x, -1, z, ['gravel', 'cobblestone', SB, 'gravel'][(x * 7 + z * 3) % 4]) for z in range(8, 19) for x in (-1, 0, 1)]
beds = []
FL = ['poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'azure_bluet', 'red_tulip']
for i, x in enumerate([*range(-8, -3), *range(4, 9)]): beds += [(x, 0, 7, FL[i % 6]), (x, 0, 8, FL[(i + 3) % 6])]
def tree(x, z, h, leaf, log):
    t = box(x, 0, z, x, h, z, log)
    for dy, r in ((h - 1, 2), (h, 2), (h + 1, 1), (h + 2, 1)):
        for a, y, c, _ in box(x - r, dy, z - r, x + r, dy, z + r, ''):
            if (a, c) == (x, z) and y <= h: continue
            if abs(a - x) == r and abs(c - z) == r and (r == 2 or dy == h + 2): continue
            t.append((a, y, c, f'{leaf}[persistent=true]'))
    return t
garden = tree(-13, 12, 4, 'birch_leaves', 'birch_log') + tree(13, 11, 4, 'oak_leaves', 'oak_log')
pond = [(x, -1, z, 'water' if (x - 7.5) ** 2 / 5 + (z - 14) ** 2 / 3 < 1 else 'sand') for x in range(5, 11) for z in range(12, 17) if (x - 7.5) ** 2 / 10 + (z - 14) ** 2 / 6.5 < 1]
pond += [(7, 0, 14, 'lily_pad')]
farm = [(x, -1, z, 'water' if x == -7 else 'farmland[moisture=7]') for x in range(-9, -4) for z in range(13, 17)] + [(x, 0, z, 'wheat[age=7]' if x < -7 else 'carrots[age=7]') for x in range(-9, -4) for z in range(13, 17) if x != -7]
lap = lambda c: perimeter(c[0], c[2] - 4, 16, 15)
fence = [(x, 0, 19, f'{OAK}_fence') for x in range(-16, 17) if abs(x) > 1] + [(x, 0, z, f'{OAK}_fence') for z in range(18, -11, -1) for x in (-16, 16)] + [(x, 0, -11, f'{OAK}_fence') for x in range(-16, 17)]
lamps = []
for x, z in ((-2, 11), (2, 11), (-2, 18), (2, 18), (-12, 6), (12, 6)): lamps += box(x, 0, z, x, 2, z, f'{DO}_fence') + [(x, 3, z, 'lantern')]
lamps += [(x, y, 7, 'wall_torch[facing=south]') for x in (-6, 6) for y in (6,)]

stages += [
    (60, 'stone_bricks', 'idle', []),
    (75, 'stone_bricks', 'above', foundation),
    (170, 'stone_bricks', 'ring', around(dedupe(walls1))),
    (55, 'oak_planks', 'above', floor2),
    (140, 'white_terracotta', 'ring', around(dedupe(walls2))),
    (200, 'dark_oak_stairs', 'roof', roof),
    (150, 'bookshelf', 'in1', dedupe(living)),
    (120, 'cake', 'in1', dedupe(kitchen)),
    (160, 'red_bed', 'in2', dedupe(upper)),
    (110, 'poppy', 'yard', dedupe(porch + path + beds)),
    (170, 'oak_sapling', 'yard', dedupe(pond + farm + garden)),
    (190, 'lantern', 'yard', sorted(dedupe(fence), key=lap) + lamps),
    (220, 'lantern', 'end', []),
]

# ---- timeline ----
ease = lambda u: u * u * (3 - 2 * u)
lerp = lambda a, b, u: a + (b - a) * u
def orbit(a0, a1, r0, r1, h0, h1, look): # degrees: 90 = south of the house
    def f(u):
        a = math.radians(lerp(a0, a1, u)); r = lerp(r0, r1, u)
        return (math.cos(a) * r, lerp(h0, h1, u), math.sin(a) * r), look
    return f
def dolly(p0, p1, l0, l1=None):
    return lambda u: (tuple(lerp(a, b, ease(u)) for a, b in zip(p0, p1)), tuple(lerp(a, b, ease(u)) for a, b in zip(l0, l1 or l0)))
START = (0, 0, 13)
CAMS = [
    dolly((1.6, 1.9, 17.5), (0.7, 1.8, 16.6), (0, 1.35, 13)),
    orbit(75, 55, 21, 22, 9, 9, (0, 0, 0)),
    orbit(125, 60, 24, 25, 8, 9, (0, 2.5, 0)),
    orbit(60, 45, 24, 25, 13, 13, (0, 4, 0)),
    orbit(45, 100, 26, 27, 11, 12, (0, 6, 0)),
    orbit(100, 55, 29, 30, 17, 19, (0, 9, 0)),
    dolly((-1.2, 3.4, 4.4), (-1.0, 3.2, 3.6), (-6.5, 1.6, -1.5), (-6, 1.8, -0.5)),
    dolly((-0.5, 3.4, 4.4), (0.2, 3.1, 3.6), (6.5, 1.6, -2)),
    dolly((1.8, 8.8, 4.6), (1.0, 8.5, 4.0), (-6.5, 6.8, -1), (-6, 7, -1)),
    dolly((4.5, 6, 25), (-3, 5, 24), (0, 2, 8)),
    orbit(75, 108, 33, 32, 12, 11, (0, 1, 9)),
    orbit(108, 85, 33, 31, 13, 9, (0, 3, 6)),
    orbit(85, 42, 28, 33, 5, 15, (0, 6.5, 2)),
]
TOTAL = sum(s[0] for s in stages)
clamp = lambda v, a, b: max(a, min(b, v))
FLAT = re.compile('carpet|poppy|dandelion|cornflower|daisy|bluet$|tulip$|wheat|carrots|lily|torch')
due = {} # cell -> tick when a solid block appears there
t = 0; queue = []
for dur, item, mode, cells in stages:
    span = max(1, dur - 14); queue.append({})
    for i, c in enumerate(cells):
        k = 6 + (i * span) // len(cells); queue[-1].setdefault(k, []).append(c)
        if not FLAT.search(c[3]): due[c[:3]] = min(t + k, due.get(c[:3], 1e9))
    t += dur
solid = lambda c, t: due.get(c, 1e9) <= t or c[1] < -1
def free(c, t): # room for a two-block-tall body, now and for the next few seconds
    x, y, z = c; return y >= 0 and not solid(c, t + 50) and not solid((x, y + 1, z), t + 50)
def standing(c, t): return c[1] == 0 or solid((c[0], c[1] - 1, c[2]), t)
def explore(start, t, reach=34): # Dijkstra over free cells; diagonal steps only where both corners are free
    cost = {start: 0}; prev = {}; heap = [(0, start)]
    while heap:
        d, c = heapq.heappop(heap)
        if d > cost[c] or d > reach: continue
        x, y, z = c
        for dx, dy, dz in ((1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,1,0),(0,-1,0),(1,0,1),(1,0,-1),(-1,0,1),(-1,0,-1)):
            n = (x + dx, y + dy, z + dz)
            if abs(n[0]) > 20 or abs(n[2]) > 24 or n[1] > 22 or not free(n, t): continue
            if dx and dz and not (free((x + dx, y, z), t) and free((x, y, z + dz), t)): continue
            e = d + (1.41 if dx and dz else 1.25 if dy else 1) + (0 if standing(n, t) or dy < 0 else 1.5) # walking beats flying
            if e < cost.get(n, 1e9): cost[n] = e; prev[n] = c; heapq.heappush(heap, (e, n))
    return cost, prev
def spot(cost, aim, t, mode): # where to stand while working on `aim`
    def score(c):
        d = math.dist((c[0], c[1] + 1, c[2]), aim)
        s = abs(d - 2.4) * 2 + cost[c] * 0.12 + (0 if standing(c, t) else 1.2 if mode == 'roof' else 2.5)
        if mode == 'ring' and abs(c[0]) < 10 and abs(c[2]) < 8: s += 40 # stay outside
        return s
    return min(cost, key=score)
def nearest_free(p, t, indoors=None):
    R = range(-12, 13); best = None
    for dx in R:
        for dy in range(-3, 6):
            for dz in R:
                c = (round(p[0]) + dx, round(p[1]) + dy, round(p[2]) + dz)
                if free(c, t) and standing(c, t) and (indoors is None or (abs(c[0]) < 8 and abs(c[2]) < 6 and c[1] == indoors)):
                    d = math.dist(c, p)
                    if best is None or d < best[0]: best = (d, c)
    return best[1]

frames = []; pos = list(START); yaw = 0.0; t = 0; walked = 0.0; SPEED = 0.42
for si, (dur, item, mode, cells) in enumerate(stages):
    at = queue[si]; aim = None; route = []; before = stages[si - 1][2] if si else None
    if cells and (mode.startswith('in') or (before or '').startswith('in')): # the camera cuts here, so he may be placed anew
        pos = list(nearest_free((0, 1 if mode == 'in1' else 6 if mode == 'in2' else 0, 0 if mode.startswith('in') else 12), t, {'in1': 1, 'in2': 6}.get(mode)))
    if mode == 'end': pos = [0, 0, 13]
    for k in range(dur):
        now = at.get(k, [])
        near = [c for q in range(max(0, k - 6), min(dur, k + 14)) for c in at.get(q, [])]
        if near:
            m = tuple(sum(c[i] for c in near) / len(near) for i in range(3))
            aim = m if aim is None else tuple(lerp(a, b, 0.25) for a, b in zip(aim, m))
        old = tuple(pos)
        if aim:
            if k % 8 == 0: # replan from the cell he is already walking to, so a turn never cuts a corner
                here = route[0] if route else tuple(round(v) for v in pos)
                if not free(here, t): here = nearest_free(pos, t, {'in1': 1, 'in2': 6}.get(mode))
                cost, prev = explore(here, t); c = spot(cost, aim, t, mode); route = []
                while c != here: route.append(c); c = prev[c]
                route = [here] + route[::-1]
            step = SPEED
            while route and step > 1e-6: # walk along cell centres
                d = math.dist(pos, route[0])
                if d <= step: pos = list(route.pop(0)); step -= d
                else: pos = [lerp(a, b, step / d) for a, b in zip(pos, route[0])]; step = 0
        moved = math.dist(old, pos) if k else 0; walked += moved
        look = CAMS[si](0)[0] if mode == 'end' or (mode == 'idle' and k < 40) else aim or (0, 0, 0)
        dx, dz = look[0] - pos[0], look[2] - pos[2]
        want = math.degrees(math.atan2(-dx, dz)); d = (want - yaw + 180) % 360 - 180
        yaw += d * (1 if k == 0 else 0.25)
        dy = look[1] + 0.5 - (pos[1] + 1.5); hp = clamp(-math.degrees(math.atan2(dy, max(0.8, math.hypot(dx, dz)))), -50, 50) if aim else 0
        cp, cl = CAMS[si](k / max(1, dur - 1))
        frames.append(dict(t=t, stage=si, first=k == 0, mode=mode, item=item, cells=now, steve=tuple(pos), yaw=yaw, head=hp, cam=cp, look=cl, k=k, stride=math.sin(walked * 2.6) * min(1, moved / 0.2))); t += 1

def collisions(): # frames in which the body (0.6 wide, 1.8 tall) overlaps a block
    bad = []
    for fr in frames:
        x, y, z = fr['steve']
        for a in range(math.floor(x + 0.2), math.floor(x + 0.8) + 1):
            for c in range(math.floor(z + 0.2), math.floor(z + 0.8) + 1):
                for b in range(math.floor(y + 0.01), math.floor(y + 1.8) + 1):
                    if b >= 0 and solid((a, b, c), fr['t']): bad.append((fr['t'], fr['mode'], (a, b, c)))
    return bad

# ---- datapack ----
f = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.') if abs(v) > 5e-4 else '0'
def rel(p): return ' '.join('~' + ('' if f(v) == '0' else f(v)) for v in p)
files = {}
STEVE, CAM, VIEW = [f'@e[type=minecraft:armor_stand,tag=sh_{n},limit=1]' for n in ('steve', 'cam', 'origin')]
SOUND = {'idle': None, 'above': 'block.stone.place', 'ring': 'block.stone.place', 'roof': 'block.wood.place', 'in1': 'block.wood.place', 'in2': 'block.wood.place', 'yard': 'block.grass.place', 'end': None}
for fr in frames:
    L = [f'setblock {rel(c[:3])} minecraft:{c[3]}' for c in fr['cells']]
    cx, cy, cz = fr['cam']; dx, dy, dz = (a - b for a, b in zip(fr['look'], fr['cam']))
    cyaw = math.degrees(math.atan2(-dx, dz)); cp = -math.degrees(math.atan2(dy, math.hypot(dx, dz)))
    L.append(f'tp {CAM} {rel(fr["cam"])} {f(cyaw)} {f(cp)}')
    L.append(f'tp {STEVE} {rel(fr["steve"])} {f((fr["yaw"] + 180) % 360 - 180)} 0')
    k = fr['t']; work = fr['mode'] not in ('idle', 'end')
    if work: ra, la, rl = -55 - 40 * math.sin(k * 1.05), -30 * fr['stride'], 32 * fr['stride']
    elif fr['mode'] == 'idle' and fr['k'] < 40: ra, la, rl = -160 + 18 * math.sin(k * 0.8), 0, 0  # waves at the camera
    else: ra, la, rl = -8 + 4 * math.sin(k * 0.12), 5, 0
    wave = fr['mode'] == 'idle' and fr['k'] < 40
    L.append(f'data merge entity {STEVE} {{Pose:{{Head:[{fr["head"]:.1f}f,0.0f,0.0f],RightArm:[{ra:.1f}f,0.0f,{12 if wave else 2}.0f],LeftArm:[{la:.1f}f,0.0f,-4.0f],RightLeg:[{rl:.1f}f,0.0f,1.0f],LeftLeg:[{-rl:.1f}f,0.0f,-1.0f]}}}}')
    s = SOUND[fr['mode']]
    if fr['cells'] and s and k % 3 == 0: L.append(f'execute at {CAM} run playsound minecraft:{s} block @a ~ ~ ~ 0.7 {0.9 + (k % 5) * 0.06:.2f}')
    if fr['first']:
        L += [f'function {NS}:hold/{fr["item"]}_a', f'function {NS}:hold/{fr["item"]}_b']
        if fr['stage']: L.append(f'execute at {CAM} run playsound minecraft:entity.player.levelup player @a ~ ~ ~ 0.35 1.4')
    if k % 20 == 0: L.append(f'function {NS}:watch')
    if fr['mode'] == 'end': L.append(f'time set {11000 + int(1900 * fr["k"] / stages[-1][0])}')
    elif k % 20 == 0: L.append(f'time set {3000 + int(4000 * k / TOTAL)}')
    files[f't/{k}'] = L
for g in range(0, TOTAL, 40): files[f'g/{g // 40}'] = [f'execute if score #t steve_house matches {k} run function {NS}:t/{k}' for k in range(g, min(TOTAL, g + 40))]
files['step'] = [f'execute if score #t steve_house matches {g}..{g + 39} run function {NS}:g/{g // 40}' for g in range(0, TOTAL, 40)]
files['tick'] = [f'execute if score #run steve_house matches 1 if score #t steve_house matches -30 run function {NS}:watch', f'execute if score #run steve_house matches 1 at {VIEW} run function {NS}:step', 'execute if score #run steve_house matches 1 run scoreboard players add #t steve_house 1',
                 f'execute if score #run steve_house matches 1 if score #t steve_house matches {TOTAL}.. run function {NS}:finish']
files['load'] = ['scoreboard objectives add steve_house dummy']
files['watch'] = [f'gamemode spectator @a[tag=sh_viewer]', f'spectate {CAM} @p[tag=sh_viewer]']
ST = 'minecraft:armor_stand'
files['start'] = [
    'scoreboard objectives add steve_house dummy', f'kill @e[type={ST},tag=sh]', 'tag @a remove sh_viewer', 'tag @s add sh_viewer',
    'forceload add ~-32 ~-32 ~32 ~32',
    *[f'fill ~-30 ~{y} ~-30 ~30 ~{y + 7} ~30 minecraft:air' for y in (0, 8, 16)], 'fill ~-30 ~-1 ~-30 ~30 ~-1 ~30 minecraft:grass_block', 'fill ~-30 ~-3 ~-30 ~30 ~-2 ~30 minecraft:dirt',
    f'function {NS}:rules_a', f'function {NS}:rules_b', 'weather clear',
    f'execute align xyz positioned ~0.5 ~ ~0.5 run summon {ST} ~ ~ ~ {{Tags:["sh","sh_origin"],Invisible:1b,Marker:1b,NoGravity:1b,Invulnerable:1b}}',
    f'execute align xyz positioned ~0.5 ~ ~0.5 run summon {ST} ~ ~ ~13 {{Tags:["sh","sh_steve"],ShowArms:1b,NoBasePlate:1b,NoGravity:1b,Invulnerable:1b}}',
    f'execute align xyz positioned ~0.5 ~ ~0.5 run summon {ST} ~1.6 ~1.9 ~17.5 {{Tags:["sh","sh_cam"],Invisible:1b,Marker:1b,NoGravity:1b,Invulnerable:1b}}',
    f'function {NS}:gear_a', f'function {NS}:gear_b', f'function {NS}:gear_c',
    # 3 s of preparation: the client must know the camera entity before it can be told to look through it
    'gamemode spectator @s', 'scoreboard players set #t steve_house -60', 'scoreboard players set #run steve_house 1']
files['finish'] = ['scoreboard players set #run steve_house 0', 'gamemode creative @a[tag=sh_viewer]', 'tag @a remove sh_viewer', f'kill @e[type={ST},tag=sh]', 'forceload remove ~-32 ~-32 ~32 ~32', 'title @a actionbar {"text":"Finished - stop the recording","color":"green"}']
files['stop'] = files['finish'][:]
files['finish'] = [l for l in files['finish'] if not l.startswith('forceload')]; files['finish'].insert(0, f'execute at {VIEW} run forceload remove ~-32 ~-32 ~32 ~32'); files['stop'] = files['finish'][:]
files['rules_a'] = ['gamerule doDaylightCycle false', 'gamerule doWeatherCycle false', 'gamerule doMobSpawning false', 'gamerule sendCommandFeedback false', 'gamerule randomTickSpeed 0', 'gamerule doFireTick false']
files['rules_b'] = ['gamerule minecraft:advance_time false', 'gamerule minecraft:advance_weather false', 'gamerule minecraft:spawn_mobs false', 'gamerule minecraft:send_command_feedback false', 'gamerule minecraft:random_tick_speed 0']
dye = (('chest', 'chestplate', 43690), ('legs', 'leggings', 4210814), ('feet', 'boots', 6052956))
files['gear_a'] = [f'replaceitem entity {STEVE} armor.head minecraft:player_head'] + [f'replaceitem entity {STEVE} armor.{s} minecraft:leather_{n}{{display:{{color:{c}}}}}' for s, n, c in dye]
files['gear_b'] = [f'item replace entity {STEVE} armor.head with minecraft:player_head'] + [f'item replace entity {STEVE} armor.{s} with minecraft:leather_{n}{{display:{{color:{c}}}}}' for s, n, c in dye]
files['gear_c'] = [f'item replace entity {STEVE} armor.head with minecraft:player_head'] + [f'item replace entity {STEVE} armor.{s} with minecraft:leather_{n}[minecraft:dyed_color={c}]' for s, n, c in dye]
for it in {s[1] for s in stages}:
    files[f'hold/{it}_a'] = [f'replaceitem entity {STEVE} weapon.mainhand minecraft:{it}']; files[f'hold/{it}_b'] = [f'item replace entity {STEVE} weapon.mainhand with minecraft:{it}']

def main():
    os.makedirs('output/java', exist_ok=True); out = 'output/java/SteveHouse.zip'
    # 1.21.9+ wants min_format/max_format, 1.20.2+ supported_formats, older versions pack_format
    meta = {'pack': {'description': 'Steve builds a house: /function steve:start', 'pack_format': 15, 'supported_formats': {'min_inclusive': 6, 'max_inclusive': 9999}, 'min_format': 6, 'max_format': 9999}}
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('pack.mcmeta', json.dumps(meta, indent=1))
        for folder, tag in (('functions', 'functions'), ('function', 'function')): # plural up to 1.20.6, singular from 1.21
            for name in ('tick', 'load'): z.writestr(f'data/minecraft/tags/{tag}/{name}.json', json.dumps({'values': [f'{NS}:{name}']}))
            for name, lines in files.items(): z.writestr(f'data/{NS}/{folder}/{name}.mcfunction', '\n'.join(lines) + '\n')
    blocks = [[fr['t'], *c] for fr in frames for c in fr['cells']]
    r = lambda p: [round(v, 2) for v in p]
    data = {'total': TOTAL, 'blocks': blocks, 'cam': [[*r(x['cam']), *r(x['look'])] for x in frames], 'steve': [r(x['steve']) for x in frames], 'starts': [x['t'] for x in frames if x['first']]}
    open('src/videos/steve_house_data.js', 'w').write('// generated by java/steve_house.py\nexport default ' + json.dumps(data, separators=(',', ':')) + ';\n')
    bad = collisions(); print('frames where Steve overlaps a block:', len({b[0] for b in bad}), bad[:6]); assert not bad
    print(out, os.path.getsize(out), 'bytes;', TOTAL / 20, 's;', len(blocks), 'blocks;', len(files), 'functions')
if __name__ == '__main__': main()
