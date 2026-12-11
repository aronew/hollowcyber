#!/usr/bin/env python3
"""Cut finished paintings back into game layers.

  python3 tools/paint/apply.py [R12]

Reads art/rooms/<room>/paint/<piece>.png or .webp (same names as guides/upload) and writes public/paint/<room>/:
  far.webp                 opaque, carries the sky
  mid.webp, near.webp      cut out with the guide's own silhouette
  terrain_<n>.webp         cut out with the collision grid, so the painted edge is the edge you stand on, plus the
                           air that has a building's back wall behind it
  props/<id>.webp          one sprite per prop, cut from the sheet
  scene_<n>.webp           the terrain paintings used whole: laid together into one picture of the room (see `scene`)
and manifest.json, which the game reads to swap placeholders for paintings. Pieces without a painting are skipped.
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops

room = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'R12'
PALETTE_SIZE = 72
ROOT = Path(__file__).resolve().parents[2]
A = ROOT / 'art' / 'rooms' / room; G = A / 'guides'; U = G / 'upload'; P = A / 'paint'
OUT = ROOT / 'public' / 'paint' / room; (OUT / 'props').mkdir(parents=True, exist_ok=True)
layout = json.loads((U / 'layout.json').read_text())
meta = json.loads((G / 'meta.json').read_text())
manifest = {'room': room, 'bands': {}, 'terrain': [], 'props': {}, 'scene': []}
for f in OUT.glob('terrain_*.webp'): f.unlink()            # a piece whose painting has gone leaves nothing behind

def save(im, name, q=90):
    im.save(OUT / name, 'WEBP', quality=q, method=6); return name

for name, piece in layout['pieces'].items():
    src = next((P / f'{name}{ext}' for ext in ('.png', '.webp') if (P / f'{name}{ext}').exists()), None)
    if src is None: continue
    paint = Image.open(src)
    if piece['kind'] == 'band':
        w, h = piece['size']
        guide = Image.open(G / f"{piece['layer']}.png").convert('RGBA')
        gw, gh = guide.width * piece['scale'], guide.height * piece['scale']
        # the upload may have been padded to a shape the model accepts; `pad` says where the layer sits in it
        px, py = piece.get('pad', [0, 0])
        full = paint.convert('RGB').resize(Image.open(U / f'{name}.png').size, Image.LANCZOS).crop((px, py, px + gw, py + gh))
        if name == 'far': out = full
        else:
            alpha = guide.getchannel('A').resize((gw, gh), Image.NEAREST).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
            out = full.convert('RGBA'); out.putalpha(alpha)
        manifest['bands'][name] = {'file': save(out, f'{name}.webp'), 'rect': piece['rect']}
    elif piece['kind'] == 'terrain':
        w, h = piece['size']; x0, y0, x1, y1 = piece['rect']; ppt = piece['ppt']; k = piece['scale']; q = ppt * k
        kx0, ky0, kx1, ky1 = keep = piece.get('keep', piece['rect'])
        full = Image.open(U / 'terrain_full_rgba.png')
        faces = [v['rect'] for kk, v in meta['layers'].items() if kk.startswith('terrain_face_')]
        fx0 = min(r[0] for r in faces); fy1 = faces[0][3]
        box = ((kx0 - fx0) * ppt, (fy1 - ky1) * ppt, (kx1 - fx0) * ppt, (fy1 - ky0) * ppt)
        alpha = full.crop(box).getchannel('A').resize(((kx1 - kx0) * q, (ky1 - ky0) * q), Image.NEAREST)
        inside = meta.get('inside')                         # air with a back wall behind it is painted too: keep it
        if inside:
            top = meta['roomSize'][1] + 2                   # the y of the grid's first row; its first column is x = -3
            cells = Image.new('L', (kx1 - kx0, ky1 - ky0), 0)
            cells.putdata([255 if 0 <= top - y < len(inside) and 0 <= x + 3 < len(inside[0]) and inside[top - y][x + 3] == '#' else 0
                           for y in range(ky1 - 1, ky0 - 1, -1) for x in range(kx0, kx1)])
            alpha = ImageChops.lighter(alpha, cells.resize(alpha.size, Image.NEAREST))
        out = paint.convert('RGB').resize((w, h), Image.LANCZOS).crop(((kx0 - x0) * q, (y1 - ky1) * q, (kx1 - x0) * q, (y1 - ky0) * q)).convert('RGBA')
        out.putalpha(alpha)
        manifest['terrain'].append({'file': save(out, f'{name}.webp', 92), 'rect': keep})
    elif piece['kind'] == 'props':
        sw, sh = piece['size']; kx, ky = paint.width / sw, paint.height / sh
        has_alpha = paint.mode == 'RGBA' and paint.getchannel('A').getextrema()[0] < 250
        rgba = paint.convert('RGBA')
        guide_sheet = Image.open(U / f'{name}.png').convert('RGB')
        air = tuple(int(layout['air'][i:i + 2], 16) for i in (1, 3, 5))
        for pid, it in piece['items'].items():
            x, y, w, h = it['box']
            crop = rgba.crop((round(x * kx), round(y * ky), round((x + w) * kx), round((y + h) * ky)))
            if not has_alpha:                           # fall back to the blockout's own silhouette
                gcrop = guide_sheet.crop((x, y, x + w, y + h))
                diff = ImageChops.difference(gcrop, Image.new('RGB', gcrop.size, air)).convert('L').point(lambda v: 255 if v > 6 else 0)
                crop.putalpha(diff.resize(crop.size, Image.NEAREST).filter(ImageFilter.GaussianBlur(1)))
            tw, th = round(it['w'] * 96), round(it['h'] * 96)
            manifest['props'][pid] = {'file': save(crop.resize((tw, th), Image.LANCZOS), f'props/{pid}.webp', 92), 'w': it['w'], 'h': it['h']}

# The scene: the terrain paintings used whole. Each is the full scene seen through its window, and the structure in
# all of them sits on the same collision grid, so laid together by their rects they make one picture of the room.
# Each painting was drawn from its own window's centre, so what stands behind the structure does not line up from
# one painting to the next. guides/terrain_windows.json says how they overlap: "scene": {"layer": n} puts a painting
# over those with a lower n, and "feather": {"left"|"right"|"top"|"bottom": tiles} fades that edge into the painting
# beneath. Edges on the room's outer boundary never fade. "clip": [x0, y0, x1, y1] (tiles, fractions allowed) uses
# only that part of the painting, and its edges are the ones that fade: a building's painting stops at the building's
# own corner. The picture is saved in pieces no wider than SCENE_TILES.
SCENE_PPT, SCENE_TILES = 48, 29
def scene():
    import numpy as np
    wf = G / 'terrain_windows.json'
    if not wf.exists(): return
    wins = []
    for i, w in enumerate(json.loads(wf.read_text())):
        src = next((P / f'terrain_{i}{ext}' for ext in ('.png', '.webp') if (P / f'terrain_{i}{ext}').exists()), None)
        if src is None: print(f'scene: terrain_{i} is not painted, no scene written'); return
        sc = w.get('scene', {})
        wins.append((sc.get('layer', i), w['rect'], sc.get('feather', {}), src, sc.get('clip')))
    X0 = min(w[1][0] for w in wins); Y0 = min(w[1][1] for w in wins); X1 = max(w[1][2] for w in wins); Y1 = max(w[1][3] for w in wins)
    q = SCENE_PPT; room = Image.new('RGB', ((X1 - X0) * q, (Y1 - Y0) * q))
    for layer, (rx0, ry0, rx1, ry1), feather, src, clip in sorted(wins, key=lambda w: w[0]):
        im = Image.open(src).convert('RGB').resize(((rx1 - rx0) * q, (ry1 - ry0) * q), Image.LANCZOS)
        x0, y0, x1, y1 = (rx0, ry0, rx1, ry1) if not clip else (max(rx0, clip[0]), max(ry0, clip[1]), min(rx1, clip[2]), min(ry1, clip[3]))
        x0, y0, x1, y1 = (round(v * q) / q for v in (x0, y0, x1, y1))      # whole pixels
        im = im.crop((round((x0 - rx0) * q), round((ry1 - y1) * q), round((x1 - rx0) * q), round((ry1 - y0) * q)))
        w, h = im.size
        a = np.ones((h, w), np.float32)
        ramp = lambda n, f: np.clip((np.arange(n, dtype=np.float32) + 0.5) / max(1e-6, f * q), 0, 1)
        if x0 > X0 and feather.get('left'): a *= ramp(w, feather['left'])[None, :]
        if x1 < X1 and feather.get('right'): a *= ramp(w, feather['right'])[None, ::-1]
        if y1 < Y1 and feather.get('top'): a *= ramp(h, feather['top'])[:, None]
        if y0 > Y0 and feather.get('bottom'): a *= ramp(h, feather['bottom'])[::-1, None]
        a = a * a * (3 - 2 * a)                             # ease in and out
        room.paste(im, (round((x0 - X0) * q), round((Y1 - y1) * q)), Image.fromarray((a * 255).round().astype(np.uint8), 'L'))
    manifest['scene'] = []
    for n, tx in enumerate(range(X0, X1, SCENE_TILES)):
        tx1 = min(X1, tx + SCENE_TILES)
        part = room.crop(((tx - X0) * q, 0, (tx1 - X0) * q, room.height))
        manifest['scene'].append({'file': save(part, f'scene_{n}.webp', 92), 'rect': [tx, Y0, tx1, Y1]})
    return room
for f in OUT.glob('scene_*.webp'): f.unlink()
try: room_picture = scene()
except ImportError: room_picture = None; print('numpy missing: no scene written')

# One palette for the whole room, for the pixel look: the game snaps every painted pixel to these colours.
# Each layer is shrunk to roughly game size first so the palette is fitted to what will actually be on screen.
try:
    import numpy as np
    px = []
    for f in sorted(OUT.rglob('*.webp')):
        im = Image.open(f).convert('RGBA'); im.thumbnail((640, 640), Image.LANCZOS)
        a = np.asarray(im).reshape(-1, 4); px.append(a[a[:, 3] > 200][:, :3])
    px = np.concatenate(px)
    strip = Image.fromarray(px[:len(px) // 512 * 512].reshape(-1, 512, 3), 'RGB')
    pal = strip.quantize(colors=PALETTE_SIZE, method=Image.Quantize.MEDIANCUT, kmeans=4).getpalette()[:PALETTE_SIZE * 3]
    manifest['palette'] = sorted({'#%02x%02x%02x' % tuple(pal[i:i + 3]) for i in range(0, len(pal), 3)})
except ImportError:
    print('numpy missing: no palette written, the pixel look will keep full colour')

if '--preview' in sys.argv and room_picture is not None:   # the whole room in one file, to look the joins over
    room_picture.save(sys.argv[sys.argv.index('--preview') + 1])
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1))
print(json.dumps({k: (len(v) if not isinstance(v, str) else v) for k, v in manifest.items()}))
