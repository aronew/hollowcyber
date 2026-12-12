#!/usr/bin/env python3
"""Turns the painted backdrop layers (art/backdrop/sol/back_<place>_<far|mid|near>.png: 1536x1024, flat greys on a
transparent or flat magenta background, white for the lights) into what the game loads:
  public/backdrop/<place>_<layer>.png   640x427, the same greys snapped back to the layer's palette
  public/backdrop/manifest.json         the places that have all three layers
The game tints them with each place's gradient map (src/world/paint.js, tintBackdrop).
Run: python3 -I tools/backdrop/prep.py"""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC, OUT, W, H = os.path.join(ROOT, 'art', 'backdrop', 'sol'), os.path.join(ROOT, 'public', 'backdrop'), 640, 427
BODY = {'far': 180, 'mid': 128, 'near': 76}
os.makedirs(OUT, exist_ok=True); have = {}
box = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.BOX)).astype(float) / 255
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('back_') and f.endswith('.png')): continue
    place, layer = f[5:-4].rsplit('_', 1)
    if layer not in BODY: sys.exit(f'{f}: the layer must be far, mid or near')
    a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGBA')).astype(int)
    if a.shape[:2] != (1024, 1536): sys.exit(f'{f}: {a.shape[1]}x{a.shape[0]}, wanted 1536x1024')
    rgb = a[..., :3]; shape = (a[..., 3] > 128) & (rgb.max(axis=2) - rgb.min(axis=2) < 60); v = rgb.mean(axis=2)
    if shape[:900, :40].any() or shape[:900, -40:].any(): print(f'  note: {f} has shapes at a side edge above the ground band')
    b = BODY[layer]; cov = box(shape); keep = cov >= 0.5; n = np.maximum(cov, 1e-6)
    val = box(np.where(shape, np.minimum(v, b + 30), 0) / 255) / n * 255            # the mean grey of what is covered
    snap = np.select([val > b + 9, val < b - 9], [b + 18, b - 18], b)
    snap[box(shape & (v > 235)) >= 0.25] = 255                                       # the small lights survive
    out = np.zeros((H, W, 4), np.uint8); out[..., :3] = snap[..., None]; out[..., 3] = keep * 255; out[~keep] = 0
    Image.fromarray(out).save(os.path.join(OUT, f'{place}_{layer}.png'), optimize=True); have.setdefault(place, set()).add(layer)
places = sorted(p for p, s in have.items() if len(s) == 3)
json.dump({'w': W, 'h': H, 'body': BODY, 'places': places}, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print(len(places), 'places with three layers:', ' '.join(places))
