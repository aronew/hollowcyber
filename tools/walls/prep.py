#!/usr/bin/env python3
"""Turns the painted wall-feature sheets (art/walls/sol/wall_<place>.png: 1536x1024, 4x2 cells of 384x512, greys
606060 / 7a7a7a / 464646 / 2e2e2e, white lights, 00ffff for what is cut through) into what the game loads:
  public/walls/<place>.png     640x426, cells of 160x213 (53 px a tile becomes 22), every pixel one of the six colours
  public/walls/manifest.json   the places, and each piece's box inside its cell
The game tints the pieces with the place's wall colours, cuts the cyan through and sets them into the back wall
(src/world/paint.js, paintWall).
Run: python3 -I tools/walls/prep.py"""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC, OUT, W, H, CW, CH = os.path.join(ROOT, 'art', 'walls', 'sol'), os.path.join(ROOT, 'public', 'walls'), 640, 426, 160, 213
PAL = [(96, 96, 96), (122, 122, 122), (70, 70, 70), (46, 46, 46), (255, 255, 255), (0, 255, 255)]
os.makedirs(OUT, exist_ok=True); places = {}
box = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BOX)).astype(float) / 255
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('wall_') and f.endswith('.png')): continue
    place = f[5:-4]; a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGBA')).astype(int)
    if a.shape[:2] != (1024, 1536): sys.exit(f'{f}: {a.shape[1]}x{a.shape[0]}, wanted 1536x1024')
    rgb = a[..., :3]; solid = (a[..., 3] > 128) & ~((rgb[..., 0] > 200) & (rgb[..., 1] < 80) & (rgb[..., 2] > 200))
    near = np.argmin(np.stack([np.abs(rgb - np.array(p)).sum(axis=2) for p in PAL]), axis=0)      # each pixel's palette colour
    cov = np.stack([box(solid & (near == i)) for i in range(len(PAL))]); cov[4] *= 3              # the small lights survive
    keep = box(solid) >= 0.5; pick = np.argmax(cov, axis=0)
    out = np.zeros((H, W, 4), np.uint8); out[..., :3] = np.array(PAL, np.uint8)[pick]; out[..., 3] = 255; out[~keep] = 0
    Image.fromarray(out).save(os.path.join(OUT, place + '.png'), optimize=True)
    boxes = []
    for i in range(8):
        cx, cy = (i % 4) * CW, (i // 4) * CH; ys, xs = np.nonzero(keep[cy:cy + CH, cx:cx + CW])
        if not len(xs): sys.exit(f'{f}: piece {i + 1} is empty')
        boxes.append([int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)])
    if boxes[4][3] != CH: print(f'  note: {f} pier is {boxes[4][3]} px tall, wanted {CH} to stack')
    places[place] = boxes
# the wall surface: four opaque panels a sheet (sound, broken, serviced, overtaken), 768x512 each, the four greys only
surfaces = []
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('surface_') and f.endswith('.png')): continue
    place = f[8:-4]; a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGB')).astype(int)
    if a.shape[:2] != (1024, 1536): sys.exit(f'{f}: {a.shape[1]}x{a.shape[0]}, wanted 1536x1024')
    near = np.argmin(np.stack([np.abs(a - np.array(p)).sum(axis=2) for p in PAL[:4]]), axis=0)
    pick = np.argmax(np.stack([box(near == i) for i in range(4)]), axis=0)
    Image.fromarray(np.array(PAL[:4], np.uint8)[pick]).save(os.path.join(OUT, place + '_surface.png'), optimize=True); surfaces.append(place)
print(len(surfaces), 'surfaces:', ' '.join(surfaces))
json.dump({'cw': CW, 'ch': CH, 'places': places, 'surfaces': surfaces}, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print(len(places), 'places:', ' '.join(places))
