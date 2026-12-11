#!/usr/bin/env python3
"""prep.py: turn the hero's sheets from GPT Sol into game sheets.

    python3 -I tools/hero/prep.py            every sheet that is in art/hero/sol/
    python3 -I tools/hero/prep.py hero_run   only that one (the manifest still lists all that are ready)

It reads art/hero/motion.json (written by tools/hero/build-book.cjs) for the grid and timing of each sheet, and
art/hero/sol/<file>.png (or <file>_a.png and <file>_b.png for a sheet made in two parts). For each sheet it

  1. squares the canvas to the exact grid of 512-px cells,
  2. removes a flat background if the picture has no transparency (the colour of its corners),
  3. rescales her so she stands 320 px tall in a 512 cell, whatever size she was drawn (measured on the idle sheet),
  4. places each drawing (a sheet can also pin her neck to one spot and lift its flight frames): soles on the ground line in grounded cells and in tall air poses, tucked and flat poses
     hung at hip height, wall poses with the hand on the wall line,
  5. shrinks every cell 8 times and snaps each pixel to her palette (art/hero/palette.json; made from the sheets the
     first time, and again with --palette),
  6. finds the scarf in each cell: that is where the game ties on the tail it draws,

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
STAND, HIPS, WALL = 320, 318, MOTION['centre'] + 46     # her standing height, where a tucked pose hangs, the wall's face
PALFILE = ROOT / 'art/hero/palette.json'
PAL = None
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


def box(cell):
    ys, xs = np.where(cell[..., 3] > 128)
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else None


def scale_of():
    """How much to resize her: from her height on the idle sheet."""
    idle = next(s for s in MOTION['sheets'] if s['file'] == 'hero_idle'); im = load(idle)
    if im is None: return 1.0
    a = np.array(im); hs = []
    for n in range(idle['cols'] * idle['rows']):
        b = box(a[(n // idle['cols']) * CELL:(n // idle['cols'] + 1) * CELL, (n % idle['cols']) * CELL:(n % idle['cols'] + 1) * CELL])
        if b: hs.append(b[3] - b[1])
    return STAND / float(np.median(hs))


def place(cell, k, how, dx=None, lean=0):
    """The drawing resized by k and set down in a fresh cell. Returns the cell and how far it moved sideways."""
    b = box(cell); out = np.zeros_like(cell)
    if b is None: return out, 0
    crop = Image.fromarray(cell[b[1]:b[3], b[0]:b[2]])
    w, h = max(1, round(crop.width * k)), max(1, round(crop.height * k))
    crop = crop.resize((w, h), LANCZOS)
    if lean:                                   # tip her forward (she faces right), then measure again
        crop = crop.rotate(-lean, resample=Image.Resampling.BICUBIC, expand=True)
        bb = Image.fromarray((np.array(crop)[..., 3] > 128).astype(np.uint8) * 255).getbbox()
        ex = (crop.width - w) / 2; crop = crop.crop(bb); b = (b[0] + (bb[0] - ex) / k, b[1], b[2], b[3]); w, h = crop.size
    x = MOTION['centre'] + (b[0] - CELL / 2) * k
    if how == 'wall': dx = WALL - (x + w)
    x = round(x + (dx or 0))
    y = GROUND - h if how == 'ground' or (how == 'air' and h >= 0.8 * STAND) else HIPS - h // 2
    canvas = Image.new('RGBA', (CELL, CELL)); canvas.paste(crop, (x, y))
    return np.array(canvas), dx or 0


def soft(cell):
    """One cell 8 times smaller: colour and how much of each pixel is covered."""
    a = cell.astype(np.float32)
    al = a[..., 3:4] / 255
    b = (a[..., :3] * al).reshape(SMALL, SHRINK, SMALL, SHRINK, 3).sum((1, 3))
    cover = al.reshape(SMALL, SHRINK, SMALL, SHRINK).sum((1, 3))
    return b / np.maximum(cover, 1e-6)[..., None], cover / SHRINK ** 2 > 0.45


def shrink(cell):
    """8 times smaller, hard edged, in the hero's colours."""
    rgb, solid = soft(cell)
    idx = ((rgb[:, :, None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)
    out = np.zeros((SMALL, SMALL, 4), np.uint8)
    out[..., :3] = PAL[idx]; out[..., 3] = solid * 255
    return out, np.where(solid, idx, -1)


def scarf_red(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    return (r > 90) & (g < r * 0.45) & (b < r * 0.62)


def neck(img):
    ys, xs = np.where(scarf_red(img[..., :3].astype(np.float32)) & (img[..., 3] > 0))
    return [round(float(xs.mean()), 1), round(float(ys.mean()), 1)] if len(xs) >= 3 else None


def cells_of(sheet, k):
    """Every cell of a sheet, resized and placed, still 512 px."""
    a = cut_background(np.array(load(sheet)).astype(np.float32)).astype(np.uint8)
    name = {}
    for an in sheet['anims']:
        for i in range(an['count']): name[an['first'] + i] = (an['name'], i)
    out, dx = [], 0
    for n in range(sheet['cols'] * sheet['rows']):
        cell = a[(n // sheet['cols']) * CELL:(n // sheet['cols'] + 1) * CELL, (n % sheet['cols']) * CELL:(n % sheet['cols'] + 1) * CELL]
        # drop stray specks the painter left: an opaque pixel with almost nothing opaque around it
        op = (cell[..., 3] > 128).astype(np.int32); ii = np.pad(op, ((17, 16), (17, 16))).cumsum(0).cumsum(1)
        near = ii[33:, 33:] - ii[:-33, 33:] - ii[33:, :-33] + ii[:-33, :-33]
        if ((op > 0) & (near < 60)).any(): cell = cell.copy(); cell[(op > 0) & (near < 60), 3] = 0
        an, i = name[n]
        if an in ('wallCatch', 'wallSlide', 'wallShoot') or (an == 'kick' and i == 0): c, dx = place(cell, k, 'wall')
        elif an == 'kick': c, _ = place(cell, k, 'hips', dx)
        else: c, _ = place(cell, k, 'ground' if n + 1 in sheet['grounded'] else 'air', lean=sheet.get('lean', 0))
        pin = sheet.get('pin')
        if isinstance(pin, dict): pin = pin.get(str(n + 1))          # one value for the sheet, or one per frame
        if pin is not None:
            # hold her neck still from frame to frame: the painter centres each pose in its cell, so the body would
            # lurch forward and back as the legs open and close
            ys, xs = np.where(scarf_red(c[..., :3].astype(np.float32)) & (c[..., 3] > 128))
            if len(xs) > 20: c = np.roll(c, int(round(MOTION['centre'] + pin - xs.mean())), axis=1)
        if sheet.get('feet') is not None:
            # or hold her feet still: a stance with an arm held out is centred on the arm too, which would slide
            # her back every time she raised it
            # (her boots are found by their grey, so a blade resting on the ground is not taken for a foot)
            low = c[GROUND - 40:GROUND].astype(np.int32); r, g, b = low[..., 0], low[..., 1], low[..., 2]
            grey = (low[..., 3] > 128) & (abs(r - g) < 22) & (b >= r - 4) & (b - r < 40) & (r > 70) & (r < 175)
            xs = np.where(grey.sum(axis=0) >= 3)[0]
            if len(xs) < 12: xs = np.where((low[..., 3] > 128).any(axis=0))[0]
            if len(xs): c = np.roll(c, int(round(MOTION['centre'] + sheet['feet'] - (xs.min() + xs.max()) / 2)), axis=1)
        up = sheet.get('lift', {}).get(str(n + 1), 0)
        if up: c = np.roll(c, -up, axis=0)
        out.append(c)
    return out


def palette(k):
    """Her colours, taken from every sheet that is there."""
    px = []
    for sheet in MOTION['sheets']:
        if load(sheet) is None: continue
        for c in cells_of(sheet, k):
            rgb, solid = soft(c); px.append(rgb[solid])
    px = np.concatenate(px).astype(np.uint8)
    q = Image.fromarray(px.reshape(1, -1, 3)).quantize(28, method=Image.Quantize.MEDIANCUT, kmeans=4)
    cols = np.array(q.getpalette()[:28 * 3]).reshape(-1, 3)
    PALFILE.write_text(json.dumps(['#%02x%02x%02x' % tuple(c) for c in cols]) + '\n')


def main():
    global PAL
    args = sys.argv[1:]; only = set(a for a in args if not a.startswith('--'))
    OUT.mkdir(parents=True, exist_ok=True); PREVIEW.mkdir(parents=True, exist_ok=True)
    k = scale_of()
    if '--palette' in args or not PALFILE.exists(): palette(k)
    PAL = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in json.loads(PALFILE.read_text())], dtype=np.float32)
    print('scale %.3f, %d colours' % (k, len(PAL)))
    manifest = {'cell': SMALL, 'ground': GROUND // SHRINK, 'centre': MOTION['centre'] // SHRINK, 'sheets': {}, 'anims': {}}
    for sheet in MOTION['sheets']:
        if load(sheet) is None: continue
        f = sheet['file']
        if not only or f in only:
            small = Image.new('RGBA', (sheet['cols'] * SMALL, sheet['rows'] * SMALL)); necks = []
            for n, cell in enumerate(cells_of(sheet, k)):
                s, _ = shrink(cell)
                small.paste(Image.fromarray(s), ((n % sheet['cols']) * SMALL, (n // sheet['cols']) * SMALL)); necks.append(neck(s))
            small.save(OUT / (f + '.png'))
            (PREVIEW / (f + '.necks.json')).write_text(json.dumps(necks))
            for an in sheet['anims']:
                fr = [small.crop(((i % sheet['cols']) * SMALL, (i // sheet['cols']) * SMALL, (i % sheet['cols'] + 1) * SMALL, (i // sheet['cols'] + 1) * SMALL)) for i in range(an['first'], an['first'] + an['count'])]
                big = []
                for c in fr:
                    bg = Image.new('RGBA', c.size, (30, 26, 38, 255)); bg.alpha_composite(c)
                    big.append(bg.resize((SMALL * 4, SMALL * 4), Image.Resampling.NEAREST).convert('P', palette=Image.Palette.ADAPTIVE))
                big[0].save(PREVIEW / (an['name'] + '.gif'), save_all=True, append_images=big[1:], duration=[t * 20 for t in an['ticks']], loop=0, disposal=2)
            print(f, 'ready')
        if not (OUT / (f + '.png')).exists(): continue
        necks = json.loads((PREVIEW / (f + '.necks.json')).read_text())
        manifest['sheets'][f] = {'cols': sheet['cols'], 'rows': sheet['rows']}
        for an in sheet['anims']:
            manifest['anims'][an['name']] = {'sheet': f, 'first': an['first'], 'ticks': an['ticks'], 'loop': an['loop'], 'loopFrom': an.get('loopFrom', 0),
                                             'neck': necks[an['first']:an['first'] + an['count']]}
    (OUT / 'manifest.json').write_text(json.dumps(manifest) + '\n')
    print(len(manifest['anims']), 'animations in public/hero/manifest.json')


main()
