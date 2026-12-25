"""Chest House: a cutaway house inside a giant treasure chest, filmed in short vertical-friendly shots.

  python3 java/chest_house.py [items.json]   -> output/java/ChestHouse.zip and src/videos/chest_house_data.js
"""
import json, math, random
from film import box, dedupe, pack, shot

FRAME, RIM, PANEL, PANEL2 = 'dark_oak_planks', 'stripped_dark_oak_log', 'oak_planks', 'stripped_oak_log[axis=z]'
BACK = -10
# ---- the chest profile in x/y: straight sides up to y = 10, then an arched lid ----
top = lambda x: 11 + round(5.4 * math.sqrt(max(0, 1 - (x / 8.6) ** 2)))
side = [(x, y) for y in range(0, 11) for x in (-8, 8)]
bottom = [(x, 0) for x in range(-7, 8)]
lid = []
for x in range(-8, 9):
    low = min(top(x), top(x + 1) + 1 if x < 8 else 99, top(x - 1) + 1 if x > -8 else 99); low = 11 if abs(x) == 8 else low
    lid += [(x, y) for y in range(low, top(x) + 1)]
lid_set = set(lid); roof_under = {x: min(y for a, y in lid if a == x) for x in range(-8, 9)}
def loop(p): return (math.atan2(p[1] - 8, p[0]) + math.pi / 2) % (2 * math.pi)
outline = sorted(dict.fromkeys(bottom + side + lid), key=loop)
inside = [(x, y) for x in range(-7, 8) for y in range(1, roof_under[x])]

front = [(x, y, 0, FRAME if (x, y) in lid_set or y % 5 else RIM) for x, y in outline]
hull = [(x, y, z, FRAME if z == BACK else 'spruce_planks' if y == 0 else PANEL if y % 2 else PANEL2) for z in range(-1, BACK - 1, -1) for x, y in outline if (x, y) not in lid_set]
lidc = [(x, y, z, FRAME if z == BACK else PANEL if (x // 2) % 2 else PANEL2) for z in range(-1, BACK - 1, -1) for x, y in sorted(lid, key=lambda p: p[0])]
bands = []
for z in (-3, -7): # metal straps standing one block proud of the chest
    s = [(9 if x > 0 else -9, y) for x, y in side] + [(x, top(x) + 1) for x in range(-8, 9)] + [(-9, 11), (9, 11)] + [(sg * a, y) for sg in (-1, 1) for a in range(5, 9) for y in range(top(a) + 1, top(a - 1) + 1)]
    bands += [(x, y, z, 'waxed_cut_copper' if y % 4 else 'waxed_copper_block') for x, y in sorted(set(s), key=loop)]
window = lambda x, y: (x * x) / 14 + (y - 8.5) ** 2 / 20 < 1
back = [(x, y, BACK, 'glass' if window(x, y) else 'stripped_oak_log' if abs(x) in (4, 7) else 'birch_planks') for x, y in sorted(inside, key=lambda p: (p[1], p[0]))]

checker = lambda y: [(x, y, z, 'birch_planks' if (x + z) % 2 else 'spruce_planks') for z in range(BACK + 1, 0) for x in range(-7, 8) if not (x == 7 and z in (-9, -8))] + [(x, y, 0, 'dark_oak_planks') for x in range(-7, 8)]
hang = lambda x, y, z: [(x, y, z, 'iron_chain'), (x, y - 1, z, 'lantern[hanging=true]')]
glow = lambda y, xs=(-5, 0, 5), zs=(-7, -3): [(x, y, z, 'light[level=15]') for x in xs for z in zs]

# ---- ground floor: aquarium with a kitchen and a garden on either side ----
tank = box(-3, 1, -9, 3, 1, -5, 'sand') + [(x, 1, -7, 'sea_lantern') for x in (-2, 2)] + box(-3, 1, -4, 3, 1, -4, 'prismarine_bricks')
tank += box(-4, 1, -9, -4, 4, -4, 'dark_prismarine') + box(4, 1, -9, 4, 4, -4, 'dark_prismarine') + box(-3, 2, -4, 3, 4, -4, 'glass')
tank += [(x, y, z, b) for x, y, z, b in ((-2, 2, -6, 'tube_coral_block'), (2, 2, -8, 'fire_coral_block'), (0, 2, -8, 'brain_coral_block'), (-3, 2, -8, 'horn_coral_block'), (2, 3, -8, 'bubble_coral_block'))]
taken = {c[:3] for c in tank}
tank += [(x, y, z, 'water') for y in range(2, 5) for z in range(-9, -4) for x in range(-3, 4) if (x, y, z) not in taken]
kitchen = [(-7, 1, z, b) for z, b in ((-9, 'barrel[facing=up]'), (-8, 'smoker[facing=east]'), (-7, 'furnace[facing=east]'), (-6, 'crafting_table'), (-5, 'blast_furnace[facing=east]'), (-4, 'barrel[facing=east]'))]
kitchen += [(-7, 2, -9, 'barrel[facing=east]'), (-7, 2, -4, 'cake'), (-7, 2, -6, 'potted_fern'), (-5, 1, -9, 'cauldron'), (-7, 3, -8, 'barrel[facing=east]'), (-7, 3, -9, 'barrel[facing=east]')]
kitchen += hang(-6, 4, -6) + [(-6, 1, -2, 'spruce_fence'), (-6, 2, -2, 'red_carpet'), (-7, 1, -2, 'spruce_stairs[facing=west]'), (-5, 1, -2, 'spruce_stairs[facing=east]')]
garden = [(7, 1, z, 'moss_block') for z in range(-7, -1)] + [(6, 1, z, 'moss_block') for z in (-6, -5, -3)] + [(7, 2, -7, 'flowering_azalea'), (7, 2, -5, 'azalea'), (7, 2, -4, 'cornflower'), (7, 2, -3, 'poppy'), (7, 2, -2, 'flowering_azalea'), (6, 2, -5, 'oxeye_daisy'), (6, 2, -3, 'allium'), (6, 2, -6, 'fern')] + hang(6, 4, -4)
ladder = [(7, y, -9, 'ladder[facing=west]') for y in range(1, 12)]
# ---- first floor: library in the middle, storage on the left, workshop on the right ----
library = [(x, y, -9, 'chiseled_bookshelf[facing=south]' if (x + y) % 5 == 0 else 'bookshelf') for y in range(6, 9) for x in range(-3, 4) if not (abs(x) <= 1 and y == 8)]
library += [(-3, 6, z, 'bookshelf') for z in (-8, -7)] + [(3, 6, z, 'bookshelf') for z in (-8, -7)] + box(-1, 6, -7, 1, 6, -5, 'cyan_carpet') + [(0, 6, -6, 'enchanting_table'), (-3, 7, -7, 'candle[candles=3,lit=true]'), (3, 7, -7, 'candle[candles=3,lit=true]')]
storage = [(-7, y, z, 'barrel[facing=east]') for y in (6, 7) for z in (-9, -6, -5, -2)] + [(-7, 6, -8, 'chest[facing=east,type=right]'), (-7, 6, -7, 'chest[facing=east,type=left]'), (-7, 7, -8, 'chest[facing=east,type=right]'), (-7, 7, -7, 'chest[facing=east,type=left]')]
storage += [(-7, 6, -4, 'chest[facing=east,type=right]'), (-7, 6, -3, 'chest[facing=east,type=left]'), (-7, 8, -5, 'lantern'), (-7, 8, -9, 'potted_azalea_bush'), (-7, 8, -2, 'lantern'), (-6, 6, -9, 'barrel[facing=up]')]
workshop = [(7, 6, -7, 'anvil[facing=south]'), (7, 6, -6, 'smithing_table'), (7, 6, -5, 'grindstone[face=floor,facing=west]'), (7, 6, -4, 'cartography_table'), (7, 6, -3, 'loom[facing=west]'), (7, 6, -2, 'stonecutter[facing=west]'), (7, 7, -6, 'lantern'), (7, 7, -4, 'potted_red_tulip'), (6, 6, -2, 'composter')]
lamps1 = [(x, 9, -3, 'lantern[hanging=true]') for x in (-4, 0, 4)]
# ---- top floor under the lid: bedroom ----
bedroom = [(x, 11, -8, f'red_bed[facing=north,part=foot]') for x in (-1, 0)] + [(x, 11, -9, 'red_bed[facing=north,part=head]') for x in (-1, 0)] + box(-3, 11, -6, 2, 11, -3, 'white_carpet') + box(-2, 11, -5, 1, 11, -4, 'light_blue_carpet')
bedroom += [(-2, 11, -9, 'spruce_planks'), (1, 11, -9, 'spruce_planks'), (-2, 12, -9, 'lantern'), (1, 12, -9, 'lantern')]
cosy = [(-6, 11, z, 'bookshelf') for z in (-9, -8, -7)] + [(-6, 12, -8, 'candle[candles=4,lit=true]'), (-6, 11, -4, 'spruce_stairs[facing=west]'), (-6, 11, -3, 'spruce_stairs[facing=west]'), (-6, 11, -2, 'jukebox')]
cosy += [(5, 11, z, 'moss_block') for z in (-7, -6, -5)] + [(5, 12, -7, 'flowering_azalea'), (5, 12, -6, 'pink_tulip'), (5, 12, -5, 'azalea'), (5, 11, -3, 'barrel[facing=up]'), (5, 12, -3, 'lantern')] + [(x, 15, -5, 'lantern[hanging=true]') for x in (0,)] + [(0, 16, -5, 'dark_oak_planks')]
rails = [(x, y, 0, 'spruce_trapdoor[facing=north,open=true,half=bottom]') for y in (6, 11) for x in range(-7, 8)]
latch = box(-1, 15, 1, 1, 17, 1, 'gold_block') + [(0, 15, 1, 'raw_gold_block'), (0, 14, 1, 'gold_block')]
steps = [(x, 0, 1, 'dark_oak_stairs[facing=north]') for x in (-1, 0, 1)] + [(x, 1, 0, 'dark_oak_fence') for x in (-7, -6, -5, -4, -3, 3, 4, 5, 6, 7)]
path = [(x, -1, z, ('gravel', 'dirt_path', 'coarse_dirt', 'dirt_path')[(x * 5 + z * 3) % 4]) for z in range(2, 12) for x in (-1, 0, 1)]
FL = ('poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'allium', 'short_grass')
yard = [(s * x, 0, z, FL[(x * 3 + z) % 6]) for x in range(3, 9) for z in (1, 2) for s in (-1, 1)]
for x, z in ((-3, 5), (3, 5), (-3, 10), (3, 10)): yard += [(x, 0, z, 'spruce_fence'), (x, 1, z, 'spruce_fence'), (x, 2, z, 'lantern')]

yz = lambda c: (c[1], c[2], c[0])
OUT = ((-13, 0, -13), (13, 20, 6)); FRONTZ = ((-12, 0, 1), (12, 20, 4))
room = lambda y, z0=-9: ((-7, y, z0), (7, y + 3, -1))
def S(ticks, cells, cam, zone, **k): return dict(ticks=ticks, cells=dedupe(cells), cam=cam, zone=zone, **k)
stages = [
    S(100, front, shot((0, 7.5, 25), (0, 7.8, 23.5), (0, 8, 0)), FRONTZ, at=(-5, 0, 3)),
    S(120, hull, shot((16, 9, 19), (18, 10, 17), (0, 6.5, -4)), OUT),
    S(100, lidc, shot((-15, 17, 17), (-17, 18, 15), (0, 9, -4)), OUT),
    S(90, bands, shot((19, 8, 13), (20, 9, 10), (1, 8, -4)), OUT, sound='copper'),
    S(70, back, shot((0, 8, 23), (0, 8, 21), (0, 8, -6)), room(1), at=(0, 1, -5)),
    S(120, tank + glow(4, (-6, 6)), shot((0, 4.2, 9.5), (0, 3.9, 8), (0, 2.3, -6)), room(1), at=(0, 1, -2), sound='stone'),
    S(75, kitchen, shot((2.5, 3.6, 4.5), (1.8, 3.5, 3.6), (-6.5, 1.8, -6)), room(1)),
    S(70, garden + ladder, shot((-2.5, 3.6, 4.5), (-1.8, 3.5, 3.6), (6.5, 1.8, -6)), room(1), sound='grass'),
    S(65, checker(5) + glow(9), shot((0, 10.5, 14), (0, 10, 13), (0, 4.5, -5)), room(6), at=(0, 6, -3)),
    S(75, library, shot((0.8, 8.7, 3.6), (0, 8.4, 2.2), (0, 7, -8)), room(6), at=(2, 6, -4)),
    S(75, storage, shot((2.5, 8.8, 4.5), (1.8, 8.6, 3.6), (-6.5, 6.9, -6)), room(6)),
    S(65, workshop + lamps1, shot((-2.5, 8.8, 4.5), (-1.8, 8.6, 3.6), (6.5, 6.9, -5)), room(6)),
    S(60, checker(10) + glow(13, (-4, 0, 4)), shot((0, 15, 14), (0, 14.6, 13), (0, 9.8, -5)), room(11), at=(0, 11, -3)),
    S(75, bedroom, shot((3, 13.9, 0.6), (2.2, 13.6, -0.6), (-0.8, 11.6, -8)), room(11), at=(2, 11, -5), sound='wool'),
    S(80, cosy, shot((0, 13.9, 6), (0, 13.7, 4.8), (0, 11.8, -7)), room(11)),
    S(80, rails + latch, shot((0, 10, 22), (0, 10.5, 20), (0, 10, 0)), FRONTZ, at=(-4, 0, 3)),
    S(90, steps + path + yard, shot((5, 5.5, 23), (2, 5.5, 22), (0, 5, 1)), ((-10, 0, 1), (10, 4, 12)), at=(-4, 0, 4), sound='grass'),
    S(170, [], shot((-3, 6, 22), (4, 10, 27), (0, 7.5, -2), (0, 8, -3)), ((-2, 0, 3), (2, 2, 6)), at=(0, 0, 4)),
]

# ---- backdrop: a wooded hillside behind the chest, so a superflat world looks like a valley ----
rnd = random.Random(7)
def hill(x, z):
    d = -14 - z + abs(x) * 0.25
    return max(0, round(d * 0.42 + 2.2 * math.sin(x / 7 + z / 11) + 1.6 * math.sin(x / 3.7 - z / 6) - 2)) if d > 0 else 0
scenery = [f'fill ~-48 ~{y} ~{z} ~48 ~{y + 7} ~{z + 31} minecraft:air' for y in (0, 8, 16, 24, 32) for z in (-60, -28, 0)] # 97 x 8 x 32 = 24832 blocks each
scenery += [f'fill ~-48 ~-{a} ~{z} ~48 ~-{b} ~{z + 31} minecraft:{c}' for z in (-60, -28, 0) for a, b, c in ((3, 2, 'dirt'), (1, 1, 'grass_block'))]
for z in range(-60, -13):
    x = -48
    while x <= 48:
        h = hill(x, z); e = x
        while e < 48 and hill(e + 1, z) == h: e += 1
        if h:
            rock = h > 11 and (z // 3 + x // 5) % 3 == 0
            if h > 1: scenery.append(f'fill ~{x} ~ ~{z} ~{e} ~{h - 2} ~{z} minecraft:{"stone" if rock else "dirt"}')
            scenery.append(f'fill ~{x} ~{h - 1} ~{z} ~{e} ~{h - 1} ~{z} minecraft:grass_block')
        x = e + 1
trees = []
for _ in range(900):
    x, z = rnd.randint(-45, 45), rnd.randint(-58, -17)
    if abs(x) < 13 and z > -21 or any(math.hypot(x - a, z - b) < 4 for a, b in trees): continue
    trees.append((x, z)); scenery.append(f'place feature minecraft:{rnd.choice(("oak", "oak", "birch", "fancy_oak", "spruce"))} ~{x} ~{hill(x, z)} ~{z}')
for _ in range(500):
    x, z = rnd.randint(-40, 40), rnd.randint(-40, 14)
    if (abs(x) < 11 and z > -14 and z < 3) or (abs(x) < 3 and z > 0): continue
    scenery.append(f'setblock ~{x} ~{hill(x, z)} ~{z} minecraft:{rnd.choice(("short_grass", "short_grass", "short_grass", "poppy", "dandelion", "cornflower"))} keep')

NS = 'chest'
starts = [sum(s['ticks'] for s in stages[:i]) for i in range(len(stages))]
cat = lambda x, y, z, kind, yaw, extra='': f'summon minecraft:cat ~{x} ~{y} ~{z} {{Tags:["{NS}"],NoAI:1b,Silent:1b,Invulnerable:1b,variant:"minecraft:{kind}",Rotation:[{yaw}f,0f]{extra}}}'
fish = [f'summon minecraft:tropical_fish ~{x} ~{y} ~{z} {{Tags:["{NS}"],Silent:1b,PersistenceRequired:1b,Variant:{v}}}' for x, y, z, v in ((-2, 3, -7, 65536), (0, 3, -6, 917504), (2, 3, -6, 67108865), (1, 3, -8, 117506305), (-1, 3, -8, 16778497))]
extras = {starts[0] + 10: [cat(4, 0, 3, 'white', 150)], starts[5] + 112: fish, starts[8] + 60: [cat(-3, 6, -2, 'red', 20)], starts[13] + 60: [cat(3, 11, -3, 'calico', 40)], starts[17]: [cat(-2, 0, 5, 'white', -20)]}

if __name__ == '__main__':
    import sys
    reg = json.load(open(sys.argv[1]))['minecraft:item']['entries'] if len(sys.argv) > 1 else {}
    data = pack(NS, 'ChestHouse', stages, {k.split(':')[1] for k in reg}, scenery, extras, end_time=(5000, 8000))
    data['hills'] = [[x, z, hill(x, z)] for z in range(-60, -13) for x in range(-48, 49) if hill(x, z)]
    data['trees'] = [[x, hill(x, z), z] for x, z in trees]
    open('src/videos/chest_house_data.js', 'w').write('// generated by java/chest_house.py\nexport default ' + json.dumps(data, separators=(',', ':')) + ';\n')
