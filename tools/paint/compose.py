#!/usr/bin/env python3
"""Turn exported guides into pictures ready to hand to a painter or an image model.

  python3 tools/paint/compose.py [R12] [--continue]

Reads art/rooms/<room>/guides (from export-guides.cjs) and writes art/rooms/<room>/guides/upload/:
  keyart.png    one composed screen, for agreeing the look
  far.png       sky and far towers (opaque)
  mid.png, near.png   nearer city bands on flat sky colour (cut out again after painting)
  room.png            the whole room as one scene, for painting it in one go
  terrain_<n>.png     the structure in pieces (guides/terrain_windows.json), each the whole scene seen through its
                      window: city, street wall, props and structure. Only the structure is cut out of the painting.
                      --continue puts the structure of neighbours that are already painted into the overlaps.
  props.png     every prop kind on one sheet
  fg.png        every foreground kind on one sheet
and layout.json, which records where each piece sits so paintings can be cut and placed back.
"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw

names = [a for a in sys.argv[1:] if not a.startswith('--')]
room = names[0] if names else 'R12'
CONTINUE = '--continue' in sys.argv
G = Path(__file__).resolve().parents[2] / 'art' / 'rooms' / room / 'guides'
U = G / 'upload'; U.mkdir(exist_ok=True)
meta = json.loads((G / 'meta.json').read_text())
pal = meta['palette']
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
AIR = rgb(pal['skyMid'])
layout = {'room': room, 'air': pal['skyMid'], 'pieces': {}}

def up(im, k): return im.resize((im.width * k, im.height * k), Image.NEAREST)

# composed screen
up(Image.open(G / 'keyart.png').convert('RGB'), 2).save(U / 'keyart.png')

# city bands
for name in ('far', 'mid', 'near'):
    band = Image.open(G / f'band_{name}.png').convert('RGBA')
    bg = Image.new('RGB', band.size, AIR)
    if name == 'far':                                   # the far band carries the sky
        d = ImageDraw.Draw(bg); top, low = rgb(pal['skyTop']), rgb(pal['skyGlow'])
        for y in range(band.height):
            t = y / band.height; d.line([(0, y), (band.width, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, low)))
    bg.paste(band, (0, 0), band)
    k = 2
    big = up(bg, k)
    # The image model wants sides that divide by 16, no side over 4096 and a shape no wider than about 2.6:1.
    # If the band does not fit, add sky on top (and a sliver on the right) and ask for a smaller picture of the same shape.
    W, H = big.size; pad_top = 0; req = [W, H]
    if W % 16 or H % 16 or W > 4096 or W / H > 2.6:
        Wp = -(-W // 80) * 80; Hp = max(-(-H // 80) * 80, -(-int(Wp / 2.6) // 80) * 80); pad_top = Hp - H
        padded = Image.new('RGB', (Wp, Hp), big.getpixel((0, 0)) if name == 'far' else AIR); padded.paste(big, (0, pad_top)); big = padded
        r = 1 if Wp <= 4096 else 0.8
        req = [round(Wp * r), round(Hp * r)]
    big.save(U / f'{name}.png')
    m = meta['layers'][f'band_{name}']
    layout['pieces'][name] = {'kind': 'band', 'layer': f'band_{name}', 'rect': m['rect'], 'ppt': m['ppt'], 'scale': k,
                              'size': [bg.width * k, bg.height * k], 'pad': [0, pad_top], 'request': req}

# structure face: stitch the chunks, then cut 21:9 windows across the room
faces = sorted(((k, v) for k, v in meta['layers'].items() if k.startswith('terrain_face_')), key=lambda kv: kv[1]['rect'][0])
ppt = int(faces[0][1]['ppt']); x0 = faces[0][1]['rect'][0]; y0, y1 = faces[0][1]['rect'][1], faces[0][1]['rect'][3]; x1 = faces[-1][1]['rect'][2]
full = Image.new('RGBA', ((x1 - x0) * ppt, (y1 - y0) * ppt), (0, 0, 0, 0))
for k, v in faces: full.paste(Image.open(G / f'{k}.png').convert('RGBA'), ((v['rect'][0] - x0) * ppt, 0))
flat = Image.new('RGB', full.size, AIR); flat.paste(full, (0, 0), full)
full.save(U / 'terrain_full_rgba.png')
# Windows are listed in guides/terrain_windows.json as {"rect": [x0, y0, x1, y1], "keep": [...]}, in tiles.
# "keep" is the part of the window the game uses; the rest overlaps a neighbour so the painter sees what to continue.
# A window's sheet is the whole scene seen through it (guides/scene_<n>.png, drawn by the game with the camera on the
# window's centre), so the painter has the city, the street and the props to set the structure in. A structure alone
# on flat colour gives a painter nothing to build depth from. Without a scene picture the sheet falls back to that.
# With --continue, where a neighbour is already painted (art/rooms/<room>/paint/terrain_<n>.png or .webp), its
# structure goes into the overlap.
wf = G / 'terrain_windows.json'
windows = json.loads(wf.read_text()) if wf.exists() else [{'rect': [20, -1, 62, 17]}]   # 42 x 18 tiles is exactly 21:9
K = 2; Q = ppt * K                                       # upload pixels per tile
PAINT = G.parent / 'paint'
def window_box(r, q): return ((r[0] - x0) * q, (y1 - r[3]) * q, (r[2] - x0) * q, (y1 - r[1]) * q)
big_flat = up(flat, K); big_mask = up(full.getchannel('A'), K)
for i, w in enumerate(windows):
    r = w['rect']; keep = w.get('keep', r)
    canvas = big_flat.copy()
    sc = G / f'scene_{i}.png'; scene = Image.open(sc).convert('RGB') if sc.exists() else None
    if scene is not None and scene.size != ((r[2] - r[0]) * ppt, (r[3] - r[1]) * ppt):
        print(f'scene_{i}.png is {scene.size}, not the size of its window: export the guides again. Using the bare structure.'); scene = None
    if scene is not None: canvas.paste(up(scene, K), window_box(r, Q)[:2])
    for j, o in enumerate(windows if CONTINUE else []):  # paste finished neighbours, solid pixels only
        src = next((PAINT / f'terrain_{j}{ext}' for ext in ('.png', '.webp') if (PAINT / f'terrain_{j}{ext}').exists()), None)
        if j == i or src is None: continue
        orr, ok = o['rect'], o.get('keep', o['rect'])
        if ok[2] <= r[0] or ok[0] >= r[2] or ok[3] <= r[1] or ok[1] >= r[3]: continue
        done = Image.open(src).convert('RGB').resize(((orr[2] - orr[0]) * Q, (orr[3] - orr[1]) * Q), Image.LANCZOS)
        part = done.crop(((ok[0] - orr[0]) * Q, (orr[3] - ok[3]) * Q, (ok[2] - orr[0]) * Q, (orr[3] - ok[1]) * Q))
        at = window_box(ok, Q)
        canvas.paste(part, at[:2], big_mask.crop(at))
    piece = canvas.crop(window_box(r, Q))
    assert piece.width % 16 == 0 and piece.height % 16 == 0 and max(piece.size) <= 4096, piece.size
    piece.save(U / f'terrain_{i}.png')
    layout['pieces'][f'terrain_{i}'] = {'kind': 'terrain', 'rect': r, 'keep': keep, 'ppt': ppt, 'scale': K, 'size': list(piece.size), 'scene': scene is not None}

# The whole room on one sheet, 48 px per tile (so both sides divide by 16). Painting the room in one go gives one
# picture with no joins; the window sheets above give more pixels per tile where a room is too big for that.
rs = meta.get('roomSheet')
if rs and (G / rs['file']).exists():
    r = rs['rect']; im = Image.open(G / rs['file']).convert('RGB')
    im.resize(((r[2] - r[0]) * 48, (r[3] - r[1]) * 48), Image.LANCZOS).save(U / 'room.png')
    layout['pieces']['room'] = {'kind': 'room', 'rect': r, 'size': [(r[2] - r[0]) * 48, (r[3] - r[1]) * 48]}

# prop sheet: simple shelf packing, 16:9
# light-emitting or tiling shapes stay drawn in code; columns and ladders are painted with the structure they hold up
SKIP = ('ticker', 'neonSign', 'fixture', 'beacon', 'hanger', 'fence', 'column', 'ladder')
props = sorted(((k, v) for k, v in meta['props'].items() if v['kind'] not in SKIP), key=lambda kv: -kv[1]['h'])
P = 64; SHEET_W = 20 * P; pad = P // 2; x = pad; y = pad; row_h = 0; places = {}
for k, v in props:
    w, h = round(v['w'] * P), round(v['h'] * P)
    if x + w + pad > SHEET_W: x = pad; y += row_h + pad; row_h = 0
    places[k] = (x, y, w, h); x += w + pad; row_h = max(row_h, h)
SHEET_H = max(y + row_h + pad, SHEET_W * 9 // 16); SHEET_H += (-SHEET_H) % 16
sheet = Image.new('RGB', (SHEET_W, SHEET_H), AIR)
for k, (px, py, w, h) in places.items():
    im = Image.open(G / 'props' / f'{k}.png').convert('RGBA').resize((w, h), Image.NEAREST)
    by = py + (0 if True else 0)
    sheet.paste(im, (px, by), im)
    layout['pieces'].setdefault('props', {'kind': 'props', 'size': [SHEET_W, SHEET_H], 'ppt': P, 'items': {}})['items'][k] = {'box': [px, by, w, h], **meta['props'][k]}
sheet.save(U / 'props.png')

# foreground sheet: the kinds that stand between the play plane and the camera, packed against the top edge
if meta.get('fg'):
    P = 64; COLS = 24; STEP = 0.25; gap = 0.5
    sky = [0.0] * int(COLS / STEP)                         # how far down each column is already used, in tiles
    spots = {}
    for k, v in sorted(meta['fg'].items(), key=lambda kv: -kv[1]['h'] * kv[1]['w']):
        n = int(-(-(v['w'] + gap) // STEP)); best = None
        for c0 in range(int(gap / STEP), len(sky) - n + 1):
            top = max(sky[c0:c0 + n])
            if best is None or top < best[0] - 1e-9: best = (top, c0)
        top, c0 = best
        spots[k] = (c0 * STEP, top + gap); sky[c0:c0 + n] = [top + gap + v['h']] * n
    rows = max(sky) + gap; rows = int(-(-rows // 2) * 2)   # an even number of tiles, so the request size divides by 16
    sheet = Image.new('RGB', (COLS * P, rows * P), AIR)
    piece = {'kind': 'props', 'size': [COLS * P, rows * P], 'ppt': P, 'request': [COLS * 120, rows * 120], 'items': {}}
    for k, (tx, ty) in spots.items():
        v = meta['fg'][k]; w, h = round(v['w'] * P), round(v['h'] * P)
        im = Image.open(G / 'fg' / f'{k}.png').convert('RGBA').resize((w, h), Image.NEAREST)
        sheet.paste(im, (round(tx * P), round(ty * P)), im)
        piece['items'][k] = {'box': [round(tx * P), round(ty * P), w, h], **v}
    sheet.save(U / 'fg.png'); layout['pieces']['fg'] = piece

(U / 'layout.json').write_text(json.dumps(layout, indent=1))
for f in sorted(U.glob('*.png')): print(f.name, Image.open(f).size)
