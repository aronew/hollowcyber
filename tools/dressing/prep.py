#!/usr/bin/env python3
"""Turns the painted dressing sheets (art/dressing/sol/dress_<place>.png, 2048x1536, twelve 512-px cells) into what
the game loads, shrunk 8 times:
  public/dressing/<place>.png     the dark shapes as a white mask (the game fills it with the place's ground colour)
  public/dressing/<place>_l.png   the painted lights, in their own colours
  public/dressing/manifest.json   each piece's kind, the box it fills in its 64-px cell, and where its light is
Run: python3 -I tools/dressing/prep.py"""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC, OUT, CELL, K = os.path.join(ROOT, 'art', 'dressing', 'sol'), os.path.join(ROOT, 'public', 'dressing'), 512, 8
KINDS = ['ground', 'hang', 'props']
os.makedirs(OUT, exist_ok=True)
man = {'cell': CELL // K, 'floor': 448 // K, 'ceiling': 64 // K, 'places': {}}
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('dress_') and f.endswith('.png')): continue
    pid = f[6:-4]; a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGBA')).astype(np.float32)
    if a.shape[:2] != (1536, 2048): sys.exit(f'{f}: {a.shape[1]}x{a.shape[0]}, wanted 2048x1536')
    on = a[..., 3] > 127; lit = on & (a[..., :3].max(axis=2) > 90)            # a light is anything far brighter than the fill
    h, w = on.shape; box = lambda m: m.reshape(h // K, K, w // K, K).mean(axis=(1, 3))
    cov, lcov = box(on.astype(np.float32)), box(lit.astype(np.float32))
    rgb = np.stack([box(a[..., i] * lit) for i in range(3)], axis=2) / np.maximum(lcov, 1e-6)[..., None]
    solid = cov >= 0.4; light = solid & (lcov >= 0.5 * cov)
    mask = np.zeros((h // K, w // K, 4), np.uint8); mask[solid & ~light] = 255
    lights = np.zeros_like(mask); lights[light, :3] = rgb[light].clip(0, 255).astype(np.uint8); lights[light, 3] = 255
    Image.fromarray(mask).save(os.path.join(OUT, pid + '.png')); Image.fromarray(lights).save(os.path.join(OUT, pid + '_l.png'))
    pieces, c = [], CELL // K
    for i in range(12):
        cx, cy = i % 4 * c, i // 4 * c; s = solid[cy:cy + c, cx:cx + c]; ys, xs = np.nonzero(s)
        if not len(xs): sys.exit(f'{f}: cell {i + 1} is empty')
        p = {'kind': KINDS[i // 4], 'box': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]}
        l = light[cy:cy + c, cx:cx + c]
        if l.sum() >= 2:
            ly, lx = np.nonzero(l); col = lights[cy:cy + c, cx:cx + c][l][:, :3].mean(axis=0)
            p['light'] = [round(float(lx.mean()), 1), round(float(ly.mean()), 1), '#%02x%02x%02x' % tuple(int(v) for v in col)]
        pieces.append(p)
    man['places'][pid] = pieces
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print(len(man['places']), 'places,', sum(len(v) for v in man['places'].values()), 'pieces,', sum(1 for v in man['places'].values() for p in v if 'light' in p), 'with a light')
