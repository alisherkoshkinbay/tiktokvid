# Paints the three builders' skins (64x64, classic humanoid layout) for "Noob vs Pro vs Hacker".
import sys, random
from PIL import Image
OUT = sys.argv[1]
# part -> (u, v, w, h, d): box UV origin and size (w x h x d) in the 64x64 layout
PARTS = {'head': (0, 0, 8, 8, 8), 'body': (16, 16, 8, 12, 4), 'rarm': (40, 16, 4, 12, 4), 'larm': (32, 48, 4, 12, 4),
         'rleg': (0, 16, 4, 12, 4), 'lleg': (16, 48, 4, 12, 4)}
def faces(part):
    u, v, w, h, d = PARTS[part]
    return {'top': (u + d, v, w, d), 'bottom': (u + d + w, v, w, d), 'right': (u, v + d, d, h), 'front': (u + d, v + d, w, h),
            'left': (u + d + w, v + d, d, h), 'back': (u + 2 * d + w, v + d, w, h)}
def paint(im, part, fn):
    """fn(face, x, y, w, h) -> rgb for every pixel of every face of a part (x, y local to the face, y from the top)."""
    for f, (fx, fy, fw, fh) in faces(part).items():
        for y in range(fh):
            for x in range(fw):
                c = fn(f, x, y, fw, fh)
                # a little depth: lighter on top, darker toward the bottom and on the sides and back
                k = {'top': 1.08, 'bottom': 0.7, 'front': 1.0, 'back': 0.82, 'left': 0.9, 'right': 0.9}[f] * (1.06 - 0.16 * y / max(1, fh - 1))
                im.putpixel((fx + x, fy + y), tuple(max(0, min(255, int(v * k))) for v in c) + (255,))
def jit(c, k=10, r=random.Random(1)):
    return tuple(max(0, min(255, v + r.randint(-k, k))) for v in c)

def skin(name, SKIN, HAIR, SHIRT, PANTS, SHOES, EYES, face_extra=None, shirt_fn=None, hood=False):
    im = Image.new('RGBA', (64, 64), (0, 0, 0, 0))
    def head(f, x, y, w, h):
        if f == 'top': return jit(HAIR)
        if hood:
            if f == 'front' and 1 <= x <= 6 and 2 <= y <= 7: return jit(SKIN, 4)
            return jit(HAIR, 6)
        if f == 'bottom': return jit(SKIN, 4)
        if f == 'front':
            if y <= 1: return jit(HAIR)
            if y == 2 and x in (0, 7): return jit(HAIR)
        elif y <= 2 or (f == 'back' and y <= 6) or (f in ('left', 'right') and y <= 3 and x >= 3): return jit(HAIR)
        return jit(SKIN, 4)
    paint(im, 'head', head)
    # face
    fx, fy = 8, 8
    for x, y, c in [(1, 4, (255, 255, 255)), (2, 4, EYES), (5, 4, EYES), (6, 4, (255, 255, 255))]: im.putpixel((fx + x, fy + y), c + (255,))
    if not hood:
        for x in (1, 2, 5, 6): im.putpixel((fx + x, fy + 3), tuple(int(v * 0.8) for v in HAIR) + (255,))
        for x in (0, 1, 3, 6, 7): im.putpixel((fx + x, fy + 2), HAIR + (255,))
    if face_extra: face_extra(im, fx, fy)
    paint(im, 'body', shirt_fn or (lambda f, x, y, w, h: jit(SHIRT)))
    for arm in ('rarm', 'larm'): paint(im, arm, lambda f, x, y, w, h: jit(SKIN, 4) if y >= h - 4 or f == 'bottom' else jit(SHIRT))
    for leg in ('rleg', 'lleg'): paint(im, leg, lambda f, x, y, w, h: jit(SHOES) if y >= h - 2 or f == 'bottom' else jit(PANTS))
    im.save(f'{OUT}/fi_{name}.png')

def mouth(c, wide=False):
    def m(im, fx, fy):
        for x in range(2 if wide else 3, 6 if wide else 5): im.putpixel((fx + x, fy + 6), c + (255,))
    return m
# the noob: bright cyan shirt, blue jeans, big goofy smile
skin('noob', SKIN=(222, 168, 130), HAIR=(64, 42, 24), SHIRT=(0, 196, 210), PANTS=(52, 64, 190), SHOES=(70, 70, 70), EYES=(60, 60, 200),
     face_extra=mouth((120, 40, 40), wide=True))
# the pro: dark grey jacket with a gold stripe, cap-like dark hair, confident
def pro_shirt(f, x, y, w, h):
    if f == 'front' and x in (3, 4): return jit((230, 180, 40), 6)
    return jit((45, 48, 58))
skin('pro', SKIN=(205, 150, 110), HAIR=(28, 22, 20), SHIRT=(45, 48, 58), PANTS=(30, 32, 40), SHOES=(240, 240, 240), EYES=(40, 120, 220),
     face_extra=mouth((110, 60, 50)), shirt_fn=pro_shirt)
# the hacker: black hoodie, glowing green eyes, code lines on the chest
def hacker_shirt(f, x, y, w, h):
    if f == 'front' and y in (3, 5, 7) and (x + y) % 3 != 0: return jit((40, 255, 90), 20)
    return jit((18, 18, 22), 4)
def hacker_face(im, fx, fy):
    for x in range(1, 7):
        for y in range(2, 8): im.putpixel((fx + x, fy + y), (10, 10, 12, 255))
    for x in (2, 5): im.putpixel((fx + x, fy + 4), (60, 255, 110, 255)); im.putpixel((fx + x - (1 if x == 2 else -1), fy + 4), (30, 160, 70, 255))
skin('hacker', SKIN=(190, 140, 110), HAIR=(18, 18, 22), SHIRT=(18, 18, 22), PANTS=(14, 14, 16), SHOES=(40, 255, 90), EYES=(60, 255, 110),
     face_extra=hacker_face, shirt_fn=hacker_shirt, hood=True)
print('ok')
