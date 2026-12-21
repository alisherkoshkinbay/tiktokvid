# The hacker's skin: Mojang's Steve (bedrock-samples) recoloured: black hoodie and trousers, green glowing eyes.
# usage: python3 -I hacker_skin.py steve.png out.png
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); px = im.load()
W, H = im.size
def is_shirt(r, g, b): return g > 110 and b > 110 and r < 90            # Steve's cyan shirt
def is_pants(r, g, b): return b > 90 and r < 90 and g < 90               # his blue jeans
for y in range(H):
    for x in range(W):
        r, g, b, a = px[x, y]
        if a == 0: continue
        lum = (r + g + b) / 3
        if is_shirt(r, g, b): px[x, y] = (int(18 + lum * 0.12), int(18 + lum * 0.12), int(22 + lum * 0.14), a)
        elif is_pants(r, g, b): px[x, y] = (int(10 + lum * 0.1), int(10 + lum * 0.1), int(14 + lum * 0.1), a)
# head: the hood over the hair, the face in shadow, green eyes (front face is x 8..15, y 8..15)
for y in range(0, 16):
    for x in range(0, 32):
        r, g, b, a = px[x, y]
        if a == 0: continue
        front = 8 <= x < 16 and 8 <= y < 16
        if front and 10 <= y <= 15 and 9 <= x <= 14: px[x, y] = (int(r * 0.45), int(g * 0.45), int(b * 0.45), a)   # face in the hood's shadow
        elif not (front and y >= 10): px[x, y] = (22, 22, 26, a)                                                 # the hood
for x in (9, 10, 13, 14): px[x, 12] = (60, 255, 110, 255)
px[10, 12] = (170, 255, 190, 255); px[13, 12] = (170, 255, 190, 255)
# a green line down the hoodie front (x 20..27, y 20..31) and green shoe soles
for y in range(20, 32): px[23, y] = (40, 200, 90, 255)
for x in range(4, 8): px[x, 31] = (40, 255, 90, 255)
for x in range(20, 24): px[x, 63] = (40, 255, 90, 255)
im.save(out)
print('ok')
