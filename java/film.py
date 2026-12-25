"""Turns a list of building stages into a self-running Minecraft Java datapack (26.1 or newer) plus camera-preview data.

A stage is a dict: ticks, cells [(x, y, z, block)], cam (function of 0..1 -> position, target), zone ((x0,y0,z0),(x1,y1,z1)) the
builder may stand in, and optional: at (where he appears when the camera cuts to a new place), hold, sound, sort=False.
Coordinates are relative to the player: +x east, +z towards the camera (south), y = 0 is the first block above the ground.
The builder is a mannequin entity with the Steve skin. He finds his way around blocks; the build fails if he ever overlaps one.
"""
import heapq, json, math, os, re, zipfile

FLAT = re.compile('carpet|poppy|dandelion|cornflower|daisy|bluet$|tulip$|wheat|carrots|lily|torch|short_grass|fern$|water|light|candle|ladder|vine|trapdoor|lantern|pink_petals')
NO_ITEM = re.compile('water|light\\[|farmland|potted|wheat|carrots|_wall_')
lerp = lambda a, b, u: a + (b - a) * u
ease = lambda u: u * u * (3 - 2 * u)
clamp = lambda v, a, b: max(a, min(b, v))
f = lambda v: f'{v:.3f}'.rstrip('0').rstrip('.') if abs(v) > 5e-4 else '0'
rel = lambda p: ' '.join('~' + ('' if f(v) == '0' else f(v)) for v in p)

def box(x0, y0, z0, x1, y1, z1, b): return [(x, y, z, b) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) for z in range(z0, z1 + 1)]
def dedupe(cells): # the last block given for a cell wins
    d = {}
    for x, y, z, b in cells: d[(x, y, z)] = b
    return [(*k, b) for k, b in d.items()]
def shot(p0, p1, l0, l1=None): return lambda u: (tuple(lerp(a, b, ease(u)) for a, b in zip(p0, p1)), tuple(lerp(a, b, ease(u)) for a, b in zip(l0, l1 or l0)))

def animate(stages, speed=0.42):
    due = {}; t = 0
    for s in stages:
        s['at_tick'] = {}; span = max(1, s['ticks'] - 16); n = len(s['cells'])
        for i, c in enumerate(s['cells']):
            k = 5 + i * span // n; s['at_tick'].setdefault(k, []).append(c)
            if not FLAT.search(c[3]) and c[3] != 'air': due[c[:3]] = min(t + k, due.get(c[:3], 1e9))
        t += s['ticks']
    solid = lambda c, t: c[1] < 0 or due.get(c, 1e9) <= t
    free = lambda c, t: c[1] >= 0 and not solid(c, t + 45) and not solid((c[0], c[1] + 1, c[2]), t + 45)
    standing = lambda c, t: solid((c[0], c[1] - 1, c[2]), t)
    def explore(start, t, zone):
        (x0, y0, z0), (x1, y1, z1) = zone; cost = {start: 0}; prev = {}; heap = [(0, start)]
        while heap:
            d, c = heapq.heappop(heap)
            if d > cost[c] or d > 34: continue
            x, y, z = c
            for dx, dy, dz in ((1,0,0),(-1,0,0),(0,0,1),(0,0,-1),(0,1,0),(0,-1,0),(1,0,1),(1,0,-1),(-1,0,1),(-1,0,-1)):
                n = (x + dx, y + dy, z + dz)
                if not (x0 <= n[0] <= x1 and y0 <= n[1] <= y1 and z0 <= n[2] <= z1) or not free(n, t): continue
                if dx and dz and not (free((x + dx, y, z), t) and free((x, y, z + dz), t)): continue
                e = d + (1.41 if dx and dz else 1.25 if dy else 1) + (0 if dy < 0 or standing(n, t) else 1.2)
                if e < cost.get(n, 1e9): cost[n] = e; prev[n] = c; heapq.heappush(heap, (e, n))
        return cost, prev
    def place(p, t, zone):
        (x0, y0, z0), (x1, y1, z1) = zone
        ok = [c for c in ((x, y, z) for x in range(x0, x1 + 1) for y in range(y0, min(y1, y0 + 8) + 1) for z in range(z0, z1 + 1)) if free(c, t)]
        return min(ok, key=lambda c: math.dist(c, p) + (0 if standing(c, t) else 4))
    frames = []; pos = [0, 0, 6]; yaw = 0.0; t = 0
    for si, s in enumerate(stages):
        aim = None; route = []; zone = s['zone']
        outside = any(not a <= p <= b for a, p, b in zip(zone[0], pos, zone[1]))
        if 'at' in s or outside: pos = list(place(s.get('at', pos), t, zone))
        for k in range(s['ticks']):
            near = [c for q in range(max(0, k - 5), k + 12) for c in s['at_tick'].get(q, [])]
            if near:
                m = tuple(sum(c[i] for c in near) / len(near) for i in range(3)); aim = m if aim is None else tuple(lerp(a, b, 0.3) for a, b in zip(aim, m))
            if aim and s['cells']:
                if k % 6 == 0:
                    here = route[0] if route else tuple(round(v) for v in pos)
                    if not free(here, t): here = place(pos, t, zone)
                    cost, prev = explore(here, t, zone)
                    c = min(cost, key=lambda c: abs(math.dist((c[0], c[1] + 1, c[2]), aim) - 2.3) * 2 + cost[c] * 0.1 + (0 if standing(c, t) else 2)); route = []
                    while c != here: route.append(c); c = prev[c]
                    route = [here] + route[::-1]
                step = speed
                while route and step > 1e-6:
                    d = math.dist(pos, route[0])
                    if d <= step: pos = list(route.pop(0)); step -= d
                    else: pos = [lerp(a, b, step / d) for a, b in zip(pos, route[0])]; step = 0
            cp, cl = s['cam'](k / max(1, s['ticks'] - 1)); look = aim if s['cells'] and aim else cp
            dx, dz = look[0] - pos[0], look[2] - pos[2]; d = (math.degrees(math.atan2(-dx, dz)) - yaw + 180) % 360 - 180
            yaw += d * (1 if k == 0 else 0.3); pitch = clamp(-math.degrees(math.atan2(look[1] - pos[1] - 1.1, max(0.8, math.hypot(dx, dz)))), -50, 55)
            frames.append(dict(t=t, k=k, stage=si, cells=s['at_tick'].get(k, []), pos=tuple(pos), yaw=yaw, pitch=pitch, cam=cp, look=cl)); t += 1
    bad = []
    for fr in frames:
        x, y, z = fr['pos']
        for a in range(math.floor(x + 0.2), math.floor(x + 0.8) + 1):
            for c in range(math.floor(z + 0.2), math.floor(z + 0.8) + 1):
                for b in range(math.floor(y + 0.01), math.floor(y + 1.8) + 1):
                    if solid((a, b, c), fr['t']): bad.append((fr['t'], fr['stage'], (a, b, c)))
        cx, cy, cz = (math.floor(v + o) for v, o in zip(fr['cam'], (0.5, 0, 0.5)))
        if solid((cx, cy, cz), fr['t']): bad.append((fr['t'], 'camera', (cx, cy, cz)))
    assert not bad, (len(bad), bad[:8])
    return frames

def pack(ns, title, stages, items, scenery=(), extras=(), end_time=(6000, 6000), prep=160, area=48):
    """scenery: commands run once before filming; extras: {tick: [commands]}, run at the origin; items: names that exist as items."""
    frames = animate(stages); total = len(frames); files = {}; extras = dict(extras); held = None
    sel = lambda n: f'@e[tag={ns}_{n},limit=1]'
    STEVE, CAM, VIEW = sel('steve'), sel('cam'), sel('origin')
    for fr in frames:
        k = fr['t']; s = stages[fr['stage']]; L = [f'setblock {rel(c[:3])} minecraft:{c[3]}' for c in fr['cells']]
        dx, dy, dz = (a - b for a, b in zip(fr['look'], fr['cam']))
        L.append(f'tp {CAM} {rel(fr["cam"])} {f(math.degrees(math.atan2(-dx, dz)))} {f(-math.degrees(math.atan2(dy, math.hypot(dx, dz))))}')
        L.append(f'tp {STEVE} {rel(fr["pos"])} {f((fr["yaw"] + 180) % 360 - 180)} {f(fr["pitch"])}')
        for c in fr['cells'][:1]:
            it = c[3].split('[')[0]
            if not NO_ITEM.search(c[3]) and it in items and it != held and k % 4 == 0: held = it; L.append(f'item replace entity {STEVE} weapon.mainhand with minecraft:{it}')
        if any(fr['cells'] or frames[min(total - 1, k + j)]['cells'] for j in range(3)) and k % 5 == 0: L.append(f'swing {STEVE} mainhand')
        if fr['cells'] and k % 3 == 0: L.append(f'execute at {CAM} run playsound minecraft:block.{s.get("sound", "wood")}.place block @a ~ ~ ~ 0.7 {0.9 + (k % 5) * 0.06:.2f}')
        if k % 20 == 0: L += [f'function {ns}:watch', f'time set {int(lerp(*end_time, k / total))}']
        files[f't/{k}'] = L + extras.get(k, [])
    run = f'if score #run {ns} matches 1'
    for g in range(0, total, 40): files[f'g/{g // 40}'] = [f'execute if score #t {ns} matches {k} run function {ns}:t/{k}' for k in range(g, min(total, g + 40))]
    files['step'] = [f'execute if score #t {ns} matches {g}..{g + 39} run function {ns}:g/{g // 40}' for g in range(0, total, 40)]
    files['tick'] = [f'execute {run} if score #t {ns} matches {-prep + 60} at {VIEW} run function {ns}:scenery', f'execute {run} if score #t {ns} matches -40 at {VIEW} run function {ns}:actors', f'execute {run} if score #t {ns} matches -20 run function {ns}:watch',
                     f'execute {run} at {VIEW} run function {ns}:step', f'execute {run} run scoreboard players add #t {ns} 1', f'execute {run} if score #t {ns} matches {total}.. run function {ns}:stop']
    files['load'] = [f'scoreboard objectives add {ns} dummy']
    files['watch'] = [f'gamemode spectator @a[tag={ns}_viewer]', f'spectate {CAM} @p[tag={ns}_viewer]']
    files['start'] = [f'function {ns}:stop', f'tag @s add {ns}_viewer', f'forceload add ~{-area} ~{-area - 16} ~{area} ~32',
        *[f'gamerule minecraft:{r} false' for r in ('advance_time', 'advance_weather', 'spawn_mobs', 'send_command_feedback')], 'gamerule minecraft:random_tick_speed 0', 'weather clear', 'time set 6000',
        f'execute align xyz positioned ~0.5 ~ ~0.5 run summon minecraft:marker ~ ~ ~ {{Tags:["{ns}","{ns}_origin"]}}', 'gamemode spectator @s',
        'title @s actionbar {"text":"Preparing...","color":"yellow"}', f'scoreboard players set #t {ns} {-prep}', f'scoreboard players set #run {ns} 1']
    files['scenery'] = list(scenery)
    p0, c0 = frames[0]['pos'], frames[0]['cam']
    files['actors'] = [f'summon minecraft:mannequin {rel(p0)} {{Tags:["{ns}","{ns}_steve"],NoGravity:1b,Invulnerable:1b,Silent:1b,immovable:1b,hide_description:1b,profile:{{texture:"minecraft:entity/player/wide/steve",model:"wide"}}}}',
        f'summon minecraft:armor_stand {rel(c0)} {{Tags:["{ns}","{ns}_cam"],Invisible:1b,Marker:1b,NoGravity:1b,Invulnerable:1b}}']
    files['stop'] = [f'scoreboard players set #run {ns} 0', f'execute at {VIEW} run forceload remove ~{-area} ~{-area - 16} ~{area} ~32', f'gamemode creative @a[tag={ns}_viewer]', f'tag @a remove {ns}_viewer', f'kill @e[tag={ns}]']
    os.makedirs('output/java', exist_ok=True); out = f'output/java/{title}.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('pack.mcmeta', json.dumps({'pack': {'description': f'{title}: /function {ns}:start', 'min_format': 101, 'max_format': 9999}}))
        for name in ('tick', 'load'): z.writestr(f'data/minecraft/tags/function/{name}.json', json.dumps({'values': [f'{ns}:{name}']}))
        for name, lines in files.items(): z.writestr(f'data/{ns}/function/{name}.mcfunction', '\n'.join(lines) + '\n')
    r = lambda p: [round(v, 2) for v in p]; starts = [x['t'] for x in frames if x['k'] == 0]
    data = dict(total=total, starts=starts, blocks=[[x['t'], *c] for x in frames for c in x['cells']], cam=[[*r(x['cam']), *r(x['look'])] for x in frames], steve=[[*r(x['pos']), round(math.radians(-x['yaw']), 3)] for x in frames])
    print(out, os.path.getsize(out), 'bytes;', total / 20, 's;', len(data['blocks']), 'blocks')
    return data
