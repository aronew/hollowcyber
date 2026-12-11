#!/usr/bin/env python3
"""Find where a whole-room painting sits over its sheet.

  python3 tools/paint/fit.py [R12]

An image model does not hand a picture back exactly as it got it: it may add a strip at the top and bottom to reach a
shape it likes, or stretch the picture a little. This matches the edges of art/rooms/<room>/paint/room.png (or .webp)
against the sheet it was painted from (guides/upload/room.png) and writes paint/room.json: the rectangle of the room,
in tiles, that the painting covers. apply.py reads it; without it a painting is taken to cover its sheet exactly.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

room = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'R12'
A = Path(__file__).resolve().parents[2] / 'art' / 'rooms' / room
piece = json.loads((A / 'guides' / 'upload' / 'layout.json').read_text())['pieces']['room']
src = next((A / 'paint' / f'room{ext}' for ext in ('.png', '.webp') if (A / 'paint' / f'room{ext}').exists()), None)
if src is None: sys.exit('no paint/room.png or room.webp')
gx0, gy0, gx1, gy1 = piece['rect']

def edges(im):
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), np.float32); gy, gx = np.gradient(a); return np.abs(gx), np.abs(gy)

P = Image.open(src).convert('L'); G = Image.open(A / 'guides' / 'upload' / 'room.png').convert('L')

# The sheet laid over the painting: `gw` wide (so a scale across), stretched by `tall` up and down, moved by dx, dy.
# A coarse pass at a small size finds it; a second pass at twice the size settles it to about a twentieth of a tile.
def search(W, gws, talls, shifts):
    Ps = P.resize((W, round(P.height * W / P.width)), Image.LANCZOS); px, py = edges(Ps); PH = Ps.height; best = None
    for gw in gws:
        for tall in talls:
            gh = round(G.height * gw / G.width * tall)
            ex, ey = edges(G.resize((gw, gh), Image.LANCZOS)); total = ex.sum() + ey.sum()
            for dx, dy in shifts(gw, gh, PH):
                x0, x1, y0, y1 = max(0, dx), min(W, dx + gw), max(0, dy), min(PH, dy + gh)
                if (x1 - x0) * (y1 - y0) < 0.85 * min(gw * gh, W * PH): continue
                hit = np.minimum(px[y0:y1, x0:x1], ex[y0 - dy:y1 - dy, x0 - dx:x1 - dx]).sum() + np.minimum(py[y0:y1, x0:x1], ey[y0 - dy:y1 - dy, x0 - dx:x1 - dx]).sum()
                if best is None or hit / total > best[0]: best = (hit / total, gw, gh, dx, dy, tall)
    return best, PH
W = 800
c, _ = search(W, range(round(W * 0.94), round(W * 1.06) + 1, 3), np.arange(0.97, 1.0301, 0.005),
              lambda gw, gh, PH: ((dx, dy) for dy in range(min(0, PH - gh) - 5, max(0, PH - gh) + 6) for dx in range(min(0, W - gw) - 4, max(0, W - gw) + 5, 2)))
W = 1600
best, PH = search(W, range(c[1] * 2 - 4, c[1] * 2 + 5), np.arange(c[5] - 0.005, c[5] + 0.0051, 0.00125),
                  lambda gw, gh, PH: ((dx, dy) for dy in range(c[4] * 2 - 4, c[4] * 2 + 5) for dx in range(c[3] * 2 - 3, c[3] * 2 + 4)))
best = best[:5]
score, gw, gh, dx, dy = best
tx, ty = (gx1 - gx0) / gw, (gy1 - gy0) / gh                 # tiles per working pixel
rect = [round(gx0 - dx * tx, 3), round(gy1 - (PH - dy) * ty, 3), round(gx0 + (W - dx) * tx, 3), round(gy1 + dy * ty, 3)]
(A / 'paint' / 'room.json').write_text(json.dumps({'rect': rect, 'match': round(float(score), 3), 'painting': src.name}) + '\n')
print(f'{src.name} covers x {rect[0]} to {rect[2]}, y {rect[1]} to {rect[3]} (sheet: {piece["rect"]}); edge match {score:.2f}')
