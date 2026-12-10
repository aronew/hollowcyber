#!/usr/bin/env python3
"""Cut finished paintings back into game layers.

  python3 tools/paint/apply.py [R12]

Reads art/rooms/<room>/paint/<piece>.png or .webp (same names as guides/upload) and writes public/paint/<room>/:
  far.webp                 opaque, carries the sky
  mid.webp, near.webp      cut out with the guide's own silhouette
  terrain_<n>.webp         cut out with the collision grid, so the painted edge is the edge you stand on
  props/<id>.webp          one sprite per prop, cut from the sheet
and manifest.json, which the game reads to swap placeholders for paintings. Pieces without a painting are skipped.
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops

room = sys.argv[1] if len(sys.argv) > 1 else 'R12'
PALETTE_SIZE = 72
ROOT = Path(__file__).resolve().parents[2]
A = ROOT / 'art' / 'rooms' / room; G = A / 'guides'; U = G / 'upload'; P = A / 'paint'
OUT = ROOT / 'public' / 'paint' / room; (OUT / 'props').mkdir(parents=True, exist_ok=True)
layout = json.loads((U / 'layout.json').read_text())
manifest = {'room': room, 'bands': {}, 'terrain': [], 'props': {}}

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
        faces = [v['rect'] for kk, v in json.loads((G / 'meta.json').read_text())['layers'].items() if kk.startswith('terrain_face_')]
        fx0 = min(r[0] for r in faces); fy1 = faces[0][3]
        box = ((kx0 - fx0) * ppt, (fy1 - ky1) * ppt, (kx1 - fx0) * ppt, (fy1 - ky0) * ppt)
        alpha = full.crop(box).getchannel('A').resize(((kx1 - kx0) * q, (ky1 - ky0) * q), Image.NEAREST)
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

(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1))
print(json.dumps({k: (len(v) if not isinstance(v, str) else v) for k, v in manifest.items()}))
