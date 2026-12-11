#!/usr/bin/env python3
"""prep.py: turn the hero's sheets from GPT Sol into game sheets.

    python3 -I tools/hero/prep.py            every sheet that is in art/hero/sol/
    python3 -I tools/hero/prep.py hero_run   only that one (the manifest still lists all that are ready)

It reads art/hero/motion.json (written by tools/hero/build-book.cjs) for the grid and timing of each sheet, and
art/hero/sol/<file>.png (or <file>_a.png and <file>_b.png for a sheet made in two parts). For each sheet it

  1. squares the canvas to the exact grid of 512-px cells,
  2. removes a flat background if the picture has no transparency (the colour of its corners),
  3. in grounded cells, moves the drawing up or down so the soles rest on the ground line,
  4. shrinks every cell 8 times and snaps each pixel to the hero's palette,
  5. finds the scarf in each cell: that is where the game ties on the tail it draws,

then writes public/hero/<file>.png, public/hero/manifest.json and, to look at, art/hero/preview/<animation>.gif.
Needs Pillow and numpy.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC, OUT, PREVIEW = ROOT / 'art/hero/sol', ROOT / 'public/hero', ROOT / 'art/hero/preview'
MOTION = json.loads((ROOT / 'art/hero/motion.json').read_text())
CELL, GROUND, SHRINK = MOTION['cell'], MOTION['ground'], MOTION['shrink']
SMALL = CELL // SHRINK
NAMES = list(MOTION['palette'])
PAL = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in MOTION['palette'].values()], dtype=np.float32)
SCARF = [i for i, n in enumerate(NAMES) if n.startswith('scarf')]
LANCZOS = Image.Resampling.LANCZOS


def load(sheet):
    """The sheet as one RGBA picture on the exact grid."""
    w, h = sheet['cols'] * CELL, sheet['rows'] * CELL
    whole = SRC / (sheet['file'] + '.png')
    if whole.exists():
        im = Image.open(whole).convert('RGBA')
        return im if im.size == (w, h) else im.resize((w, h), LANCZOS)
    parts = sorted(SRC.glob(sheet['file'] + '_[a-z].png'))
    if not parts: return None
    out, y = Image.new('RGBA', (w, h)), 0
    for p in parts:
        im = Image.open(p).convert('RGBA')
        ph = round(im.height * w / im.width / CELL) * CELL
        out.paste(im.resize((w, ph), LANCZOS), (0, y)); y += ph
    if y != h: sys.exit(f"{sheet['file']}: the parts make {y // CELL} rows, the sheet needs {sheet['rows']}")
    return out


def cut_background(a):
    """No transparency in the picture: its corner colour is the background."""
    if (a[..., 3] < 250).mean() > 0.05: return a
    key = np.median(np.concatenate([a[:8, :8, :3].reshape(-1, 3), a[-8:, -8:, :3].reshape(-1, 3)]), axis=0)
    d = np.sqrt(((a[..., :3] - key) ** 2).sum(-1))
    a[..., 3] = np.clip((d - 60) / 60, 0, 1) * 255
    return a


def ground(cell):
    """Move the drawing so its lowest solid row ends on the ground line."""
    rows = np.where((cell[..., 3] > 128).sum(1) > 2)[0]
    if not len(rows): return cell, 0
    dy = GROUND - (rows[-1] + 1)
    return np.roll(cell, dy, axis=0) if abs(dy) < CELL // 4 else cell, dy


def shrink(cell):
    """8 times smaller, hard edged, in the hero's colours."""
    a = cell.astype(np.float32)
    al = a[..., 3:4] / 255
    b = (a[..., :3] * al).reshape(SMALL, SHRINK, SMALL, SHRINK, 3).sum((1, 3))
    cover = al.reshape(SMALL, SHRINK, SMALL, SHRINK).sum((1, 3))
    rgb = b / np.maximum(cover, 1e-6)[..., None]
    solid = cover / SHRINK ** 2 > 0.45
    idx = ((rgb[:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)
    out = np.zeros((SMALL, SMALL, 4), np.uint8)
    out[..., :3] = PAL[idx]; out[..., 3] = solid * 255
    return out, np.where(solid, idx, -1)


def neck(idx):
    ys, xs = np.where(np.isin(idx, SCARF))
    return [round(float(xs.mean()), 1), round(float(ys.mean()), 1)] if len(xs) >= 3 else None


def main():
    only = set(sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True); PREVIEW.mkdir(parents=True, exist_ok=True)
    manifest = {'cell': SMALL, 'ground': GROUND // SHRINK, 'centre': MOTION['centre'] // SHRINK, 'sheets': {}, 'anims': {}}
    for sheet in MOTION['sheets']:
        im = load(sheet)
        if im is None: continue
        f = sheet['file']
        if not only or f in only:
            a = cut_background(np.array(im).astype(np.float32)).astype(np.uint8)
            small = Image.new('RGBA', (sheet['cols'] * SMALL, sheet['rows'] * SMALL)); necks = []; notes = []
            for n in range(sheet['cols'] * sheet['rows']):
                cx, cy = n % sheet['cols'], n // sheet['cols']
                cell = a[cy * CELL:(cy + 1) * CELL, cx * CELL:(cx + 1) * CELL]
                if cell[..., 3].max() < 128: notes.append(f'cell {n + 1} is empty')
                if n + 1 in sheet['grounded']:
                    cell, dy = ground(cell)
                    if abs(dy) > 24: notes.append(f'cell {n + 1} was {abs(dy)} px {"above" if dy > 0 else "below"} the ground line')
                s, idx = shrink(cell)
                small.paste(Image.fromarray(s), (cx * SMALL, cy * SMALL)); necks.append(neck(idx))
            small.save(OUT / (f + '.png'))
            (PREVIEW / (f + '.necks.json')).write_text(json.dumps(necks))
            for an in sheet['anims']:
                fr = [small.crop(((i % sheet['cols']) * SMALL, (i // sheet['cols']) * SMALL, (i % sheet['cols'] + 1) * SMALL, (i // sheet['cols'] + 1) * SMALL)) for i in range(an['first'], an['first'] + an['count'])]
                big = []
                for c in fr:
                    bg = Image.new('RGBA', c.size, (30, 26, 38, 255)); bg.alpha_composite(c)
                    big.append(bg.resize((SMALL * 4, SMALL * 4), Image.Resampling.NEAREST).convert('P', palette=Image.Palette.ADAPTIVE))
                big[0].save(PREVIEW / (an['name'] + '.gif'), save_all=True, append_images=big[1:], duration=[t * 20 for t in an['ticks']], loop=0)
            print(f, 'ready' + ('; ' + '; '.join(notes) if notes else ''))
        if not (OUT / (f + '.png')).exists(): continue
        necks = json.loads((PREVIEW / (f + '.necks.json')).read_text())
        manifest['sheets'][f] = {'cols': sheet['cols'], 'rows': sheet['rows']}
        for an in sheet['anims']:
            manifest['anims'][an['name']] = {'sheet': f, 'first': an['first'], 'ticks': an['ticks'], 'loop': an['loop'], 'loopFrom': an.get('loopFrom', 0),
                                             'neck': necks[an['first']:an['first'] + an['count']]}
    (OUT / 'manifest.json').write_text(json.dumps(manifest) + '\n')
    print(len(manifest['anims']), 'animations in public/hero/manifest.json')


main()
