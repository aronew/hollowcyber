# Turns the painted enemy sheets (art/enemies/sol/<slug>.png, 4 x 2 frames on a clear background, any size) into the
# strips the game loads: public/enemies/<slug>.png and public/enemies/manifest.json.
#   python3 -I tools/enemy/prep.py            every painted sheet
#   python3 -I tools/enemy/prep.py --sheet    also writes a contact sheet to check by eye (art/enemies/check.png)
# What it does to each sheet:
#   - finds the separate painted figures and gives each to the cell that holds its middle, so a wing or a spear that
#     crosses a cell line stays whole and a neighbour's does not leak in
#   - scales the enemy to the size on its card (tools/enemy/roster.cjs), measured on its main loop
#   - stands ground enemies on one ground line; keeps fliers where they were painted round the cell's centre
#   - writes all eight frames in one row of equal cells, with the point the game places (feet, or centre for fliers)
import json, sys
import numpy as np
from PIL import Image, ImageFilter

M = json.load(open('art/enemies/motion.json'))
REF = {'kiln_sleeper': 'walk'}                      # measure these on another loop than the first
FLIP = {'cable_ghoul': [5, 6]}                      # frames painted facing the wrong way (1-based)
PX = 1 / M['shrink']                                # card pixels to game pixels

def figures(alpha, k=2):
    a = np.asarray(alpha.resize((alpha.size[0] // k, alpha.size[1] // k), Image.BOX)) >= 40
    h, w = a.shape; lab = np.zeros((h, w), np.int32); out = []; n = 0
    ys, xs = np.nonzero(a)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if lab[y, x]: continue
        n += 1; lab[y, x] = n; todo = [(x, y)]; sx = sy = c = 0
        while todo:
            cx, cy = todo.pop(); sx += cx; sy += cy; c += 1
            for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1), (cx + 1, cy + 1), (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h and a[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; todo.append((nx, ny))
        out.append((n, sx / c * k, sy / c * k, c))
    return lab, out, k

def frames_of(im):
    W, H = im.size; cw, ch = W / 4, H / 2
    lab, figs, k = figures(im.getchannel('A'))
    cells = [[] for _ in range(8)]
    for n, mx, my, c in figs:
        if c < 6: continue                          # specks
        cells[min(1, int(my // ch)) * 4 + min(3, int(mx // cw))].append(n)
    out = []
    for i, mine in enumerate(cells):
        col, row = i % 4, i // 4
        m = Image.fromarray((np.isin(lab, mine) * 255).astype(np.uint8)).resize((lab.shape[1] * k, lab.shape[0] * k), Image.NEAREST).filter(ImageFilter.MaxFilter(5))
        full = Image.new('L', im.size); full.paste(m, (0, 0))
        f = im.copy(); f.putalpha(Image.composite(im.getchannel('A'), Image.new('L', im.size), full))
        box = f.getchannel('A').point(lambda v: 255 if v >= 40 else 0).getbbox()
        if not box or box[2] - box[0] > cw * 1.9:   # nothing found, or two cells' figures run together: take the plain cell
            f = im.copy(); keep = Image.new('L', im.size); keep.paste(255, (round(col * cw), round(row * ch), round((col + 1) * cw), round((row + 1) * ch)))
            f.putalpha(Image.composite(im.getchannel('A'), Image.new('L', im.size), keep)); box = f.getchannel('A').point(lambda v: 255 if v >= 40 else 0).getbbox()
        out.append((f.crop(box), box[0] - (col + .5) * cw, box[1] - (row + .5) * ch, box[3] - row * ch))     # picture, left and top from the cell's centre, bottom from its top
    return out, cw, ch

def shrink(im, s):
    w, h = max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))
    o = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    a = o.getchannel('A').point(lambda v: 0 if v < 70 else 255 if v > 150 else v); o.putalpha(a); return o

man = {'tile': 22, 'enemies': {}}; rows = []
for e in M['sheets']:
    slug = e['file'][6:]
    try: im = Image.open(f'art/enemies/sol/{slug}.png').convert('RGBA')
    except FileNotFoundError: continue
    fr, cw, ch = frames_of(im)
    for i in FLIP.get(slug, []):
        p, l, t, b = fr[i - 1]; fr[i - 1] = (p.transpose(Image.FLIP_LEFT_RIGHT), -(l + p.size[0]), t, b)
    ref = next(a for a in e['anims'] if a['name'] == REF.get(slug, e['anims'][0]['name']))
    hs = sorted(fr[i][0].size[1] for i in range(ref['first'], ref['first'] + ref['count']))
    s = e['size'][1] * PX / hs[len(hs) // 2]
    ground = sorted(f[3] for f in fr)[4]
    placed = []                                     # picture, left, top: game pixels from the anchor
    for p, l, t, b in fr:
        q = shrink(p, s)
        placed.append((q, round(l * s), -q.size[1] if not e['air'] else round(t * s)))
    x0 = min(l for q, l, t in placed); y0 = min(t for q, l, t in placed)
    x1 = max(l + q.size[0] for q, l, t in placed); y1 = max(t + q.size[1] for q, l, t in placed)
    W, H = x1 - x0 + 2, y1 - y0 + 2
    strip = Image.new('RGBA', (W * 8, H))
    for i, (q, l, t) in enumerate(placed): strip.alpha_composite(q, (i * W + l - x0 + 1, t - y0 + 1))
    strip.save(f'public/enemies/{slug}.png', optimize=True)
    px = np.asarray(strip.crop((0, 0, W, H))).reshape(-1, 4).astype(float); px = px[px[:, 3] > 200][:, :3]      # its brightest colour, for its sparks
    hi, lo = px.max(1), px.min(1); vivid = px[(hi > 130) & ((hi - lo) / np.maximum(hi, 1) > 0.45)]
    col = '#%02x%02x%02x' % tuple(int(v) for v in (vivid if len(vivid) else px).mean(0))
    man['enemies'][slug] = {'id': e['id'], 'name': e['name'], 'type': e['type'], 'home': e['home'], 'also': e['also'], 'tough': e['tough'], 'air': e['air'], 'wall': e['wall'],
                            'w': round(e['size'][0] / 176, 2), 'h': round(e['size'][1] / 176, 2), 'cw': W, 'ch': H, 'ox': 1 - x0, 'oy': 1 - y0, 'col': col,
                            'anims': [{'name': a['name'], 'loop': a['loop'], 'ticks': a['ticks'], 'first': a['first']} for a in e['anims']]}
    rows.append((slug, strip, W, H, 1 - x0, 1 - y0)); print(slug, f'{W}x{H}', 'scale %.3f' % s)
json.dump(man, open('public/enemies/manifest.json', 'w'), separators=(',', ':'))

if '--sheet' in sys.argv:
    Z = 3; wide = max(r[1].size[0] for r in rows) * Z + 20; tall = sum(r[3] * Z + 12 for r in rows) + 10
    sh = Image.new('RGB', (wide, tall), (16, 15, 22)); y = 6
    for slug, strip, W, H, ox, oy in rows:
        bg = Image.new('RGBA', strip.size, (16, 15, 22, 255))
        for i in range(8):
            for xx in range(W): bg.putpixel((i * W + xx, min(H - 1, oy)), (70, 60, 90, 255))
            for yy in range(H): bg.putpixel((i * W + ox, yy), (50, 44, 66, 255)); bg.putpixel((i * W, yy), (36, 34, 46, 255))
        bg.alpha_composite(strip); sh.paste(bg.convert('RGB').resize((strip.size[0] * Z, H * Z), Image.NEAREST), (10, y)); y += H * Z + 12
    sh.save('art/enemies/check.png'); print('art/enemies/check.png', sh.size)
