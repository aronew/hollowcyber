#!/usr/bin/env python3
"""Turns the painted terrain sheets (art/terrain/sol/terrain_<place>_<x>.png: 1024x1024, the 16 dual-grid tiles of
art/terrain/template_dualgrid_16.png, in #0b0d12 ground, #1c212b masonry and white air) into what the game loads:
  public/terrain/<place>_<x>.png   88x88, 22 px a tile: white where ground, grey where masonry, clear where air
  public/terrain/manifest.json     the sheets each place has ("common" serves a place with none of its own)
It also checks that every tile joins: each border is crossed at its midpoint or not at all, as in the template.
Run: python3 -I tools/terrain/prep.py"""
import json, os, sys
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC, OUT, T = os.path.join(ROOT, 'art', 'terrain', 'sol'), os.path.join(ROOT, 'public', 'terrain'), 22
tm = np.asarray(Image.open(os.path.join(ROOT, 'art', 'terrain', 'template_dualgrid_16.png')).convert('L')) < 128
os.makedirs(OUT, exist_ok=True); man = {'tile': T, 'places': {}}
for f in sorted(os.listdir(SRC)):
    if not (f.startswith('terrain_') and f.endswith('.png')): continue
    name = f[8:-4]; place = name.rsplit('_', 1)[0] if '_' in name else name
    a = np.asarray(Image.open(os.path.join(SRC, f)).convert('RGB')).astype(int)
    if a.shape[:2] != (1024, 1024): sys.exit(f'{f}: {a.shape[1]}x{a.shape[0]}, wanted 1024x1024')
    lum = a.sum(axis=2); ground = lum < 450; detail = ground & (lum > 60)
    for i in range(16):
        x, y = i % 4 * 256, i // 4 * 256; t, m = ground[y:y + 256, x:x + 256], tm[y:y + 256, x:x + 256]
        for side, line, want in [('top', t[0], m[0]), ('bottom', t[255], m[255]), ('left', t[:, 0], m[:, 0]), ('right', t[:, 255], m[:, 255])]:
            cut = np.nonzero(line[1:] != line[:-1])[0] + 1; wcut = np.nonzero(want[1:] != want[:-1])[0] + 1
            if len(cut) != len(wcut) or (len(cut) and abs(cut[0] - 128) > 4) or line[6] != want[6] or line[249] != want[249]:
                sys.exit(f'{f}: tile {i + 1} does not join on its {side} border (crossings at {cut.tolist()})')
    box = lambda m: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((4 * T, 4 * T), Image.BOX)).astype(float) / 255
    g, d = box(ground), box(detail); out = np.zeros((4 * T, 4 * T, 4), np.uint8)
    out[g >= 0.5] = 255; dm = (g >= 0.5) & (d >= 0.45); out[dm, :3] = 128
    Image.fromarray(out).save(os.path.join(OUT, name + '.png')); man['places'].setdefault(place, []).append(name)
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'))
print(json.dumps(man['places']))
