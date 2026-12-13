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
# An enemy with no painted sheet but a concept still gets a stand-in sheet bent out of that still (see `standin`).
import json, sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

M = json.load(open('art/enemies/motion.json'))
REF = {'kiln_sleeper': 'walk', 'bellows_bull': 'charge', 'lift_fang': 'shuffle'}                      # measure these on another loop than the first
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

# ---- stand-ins ---------------------------------------------------------------------------------------------------
# An enemy with concept art (art/enemies/concept/<slug>.png, one still on the concept sheets' flat background) but no
# painted sheet yet still gets a sheet: its eight frames are made from the one still by bending it. The frames are in
# the layout its card asks for, so the game needs to know nothing, and the painted sheet replaces it when it comes.
BG = (10, 9, 13)
# how each still is made to move, and where its legs begin (share of its height, from the ground)
STYLE = {
    'sump_pilgrim': ('legs', .42), 'latch_widow': ('legs', .6), 'ribbon_leech': ('wave', 0), 'saw_shrike': ('flap', .5), 'balloon_sniper': ('float', 0),
    'rivet_rat': ('legs', .5), 'hookstep': ('legs', .42), 'traffic_witch': ('legs', .4), 'lift_fang': ('crawl', 0), 'jackhammer_hare': ('crawl', 0),
    'prism_nail': ('crawl', 0), 'vault_snail': ('crawl', 0), 'matchstick_kid': ('legs', .46), 'patchwork_eel': ('inch', 0), 'egg_exchange': ('legs', .3),
    'staple_flea': ('legs', .5), 'keg_lobster': ('legs', .35), 'mirror_runner': ('legs', .46), 'puff_relay': ('float', 0), 'bellows_bull': ('legs', .4),
}
ONE = {     # poses by the name of the animation: a list is its frames in turn (a short list repeats its last)
    'hide': [dict(sy=.7, sx=1.08, dark=.4)], 'unfold': [dict(sy=.82, sx=1.05, dark=.2), dict(sy=1.06, sx=.97)],
    'vanish': [dict(sx=.5, sy=1.08, bright=.5), dict(sx=.14, sy=1.16, bright=.9)], 'split': [dict(sx=1.25, sy=.75, bright=.5)],
    'smallDead': [dict(grow=.36, sy=.4, sx=1.3, dark=.3)], 'birth': [dict(sy=.9, sx=1.08, bright=.2), dict(sy=1.06, sx=.96, bright=.35)],
    'struck': [dict(sy=.85, sx=1.12, bright=.6)], 'squash': [dict(sy=.68, sx=1.22), dict(sy=.84, sx=1.1)], 'rebound': [dict(sy=1.16, sx=.9), dict(sy=1.05, sx=.97)],
    'crouch': [dict(sy=.76, sx=1.14)], 'rise': [dict(sy=1.18, sx=.9, shear=.08)], 'top': [dict(rot=-4)], 'fall': [dict(sy=1.1, sx=.94, rot=8)], 'land': [dict(sy=.72, sx=1.2)],
    'sleep': [dict(sy=.78, sx=1.08, dark=.35)], 'wake': [dict(sy=.86, sx=1.05, dark=.15), dict(sy=1.04, sx=.98, bright=.15)],
    'rear': [dict(rot=-9, sy=1.06)], 'dive': [dict(rot=26, sx=1.12, sy=.92), dict(rot=26, sx=1.14, sy=.9, flap=.85)], 'climb': [dict(rot=-14, flap=.85)],
    'swell': [dict(sx=1.06, sy=1.04, bright=.15), dict(sx=1.14, sy=1.1, bright=.4), dict(sx=1.24, sy=1.18, bright=.75)],
    'charge': [dict(sy=.96, sx=1.02, bright=.2), dict(sy=.94, sx=1.04, bright=.45)], 'fire': [dict(tx=-.03, sx=.96, bright=.5), dict(tx=-.015, bright=.2)],
    'vent': [dict(sy=.95, dark=.12), dict(sy=.97, dark=.06)], 'inhale': [dict(sx=1.05, sy=1.04), dict(sx=1.12, sy=1.08, bright=.15)],
    'bristle': [dict(sy=.92, sx=1.05, shear=-.04), dict(sy=.9, sx=1.09, shear=-.04, bright=.15)], 'bite': [dict(sx=1.12, sy=.96, shear=.1, tx=.04, bright=.1), dict(sx=1.05, sy=.98, shear=.05, tx=.02)],
}
WARNS = {'reach', 'windup', 'plant', 'brace', 'scoop', 'aim'}
HITS = {'swing', 'snap', 'pounce', 'thrust', 'shove', 'lob', 'throw', 'stamp', 'spring'}
AFTER = {'recover', 'settle'}
AIRY = {'drift', 'hover', 'bob', 'fly'}
RESTS = {'sit', 'idle', 'pulse', 'stand'}

def cutout(path):
    im = Image.open(path).convert('RGB'); w, h = im.size
    pad = Image.new('RGB', (w + 2, h + 2), BG); pad.paste(im, (1, 1)); ImageDraw.floodfill(pad, (0, 0), (255, 0, 255), thresh=10)
    a = np.asarray(pad)[1:-1, 1:-1]; bg = (a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255)
    out = Image.fromarray(np.dstack([np.asarray(im), np.where(bg, 0, 255).astype(np.uint8)]), 'RGBA')
    return out.crop(out.getchannel('A').getbbox())

def bend(src, ax, ay, hgt, air, P):
    """One pose of the still. src: premultiplied float picture; (ax, ay): the point the game places; hgt: its height."""
    H, W, _ = src.shape; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); g = P.get('grow', 1)
    u = (X - ax - P.get('tx', 0) * hgt) / g; v = (ay - Y - P.get('ty', 0) * hgt) / g
    r = np.deg2rad(P.get('rot', 0))
    if r: c, s = np.cos(r), np.sin(r); u, v = c * u - s * v, s * u + c * v
    u = u - P.get('shear', 0) * v; u = u / P.get('sx', 1); v = v / P.get('sy', 1)
    low = -hgt / 2 if air else 0                                 # the still's lowest row, from the placed point
    if P.get('flap', 1) != 1: mid = low + hgt * P.get('mid', .5); v = np.where(v > mid, mid + (v - mid) / P['flap'], v)
    if P.get('split'): hip = max(1, P['hip'] * hgt); u = u - P['split'] * hgt * np.clip((hip - (v - low)) / hip, 0, 1) * np.tanh(u / (.16 * hgt))
    if P.get('wave'): u = u - P['wave'] * hgt * np.sin(2 * np.pi * (v - low) / (.7 * hgt) + P.get('wp', 0)) * np.clip(1 - (v - low) / hgt * P.get('wk', .9), 0, 1)
    if P.get('inch'): v = v - P['inch'] * hgt * np.sin(2 * np.pi * u / (.8 * hgt) + P.get('wp', 0)) * np.clip((v - low) / (.3 * hgt), 0, 1)
    sx, sy = ax + u, ay - v; x0 = np.floor(sx).astype(int); y0 = np.floor(sy).astype(int); fx = (sx - x0)[..., None]; fy = (sy - y0)[..., None]
    def at(x, y): ok = (x >= 0) & (x < W) & (y >= 0) & (y < H); return np.where(ok[..., None], src[np.clip(y, 0, H - 1), np.clip(x, 0, W - 1)], 0)
    o = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
    a = o[..., 3:4]
    if P.get('bright'): o[..., :3] += (a - o[..., :3]) * P['bright']
    if P.get('dark'): o[..., :3] *= 1 - P['dark']
    un = np.where(a > 1e-3, o[..., :3] / np.maximum(a, 1e-3), 0)
    return Image.fromarray(np.clip(np.dstack([un, a]) * 255, 0, 255).astype(np.uint8), 'RGBA')

def cycle(gait, hip, n, moving):
    out = []
    for i in range(n):
        t = 2 * np.pi * i / n; c, s = float(np.cos(t)), float(np.sin(t))
        if not moving: out.append(dict(sy=1 + .025 * s, sx=1 - .012 * s))
        elif gait == 'legs':
            k = [1, -1][i] if n == 2 else [1, -.7, .3][i] if n == 3 else float(np.cos(2 * t))       # the stride: open, shut, open, shut
            out.append(dict(split=.1 * k, hip=hip, ty=-.02 * max(k, 0), sy=1 - .025 * max(k, 0), shear=.03 * c, rot=1.5 * s))
        elif gait == 'wave': out.append(dict(wave=.06, wp=t))
        elif gait == 'inch': out.append(dict(inch=.05, wp=-t, sx=1 + .03 * c))
        elif gait == 'flap': out.append(dict(flap=[1, .78, 1.14][i % 3], mid=hip, ty=[0, -.02, .02][i % 3]))
        elif gait == 'float': out.append(dict(sy=1 + .04 * s, sx=1 - .03 * s, wave=.025, wp=t, wk=1.6))
        else: out.append(dict(sx=1 + .05 * c, sy=1 - .04 * c))                                   # crawl: it gathers and stretches
    return out

def standin(e, slug):
    still = cutout(f'art/enemies/concept/{slug}.png'); w, h = still.size; m = int(max(w, h) * .5); gait, hip = STYLE.get(slug, ('crawl', 0))
    big = Image.new('RGBA', (w + 2 * m, h + 2 * m)); big.paste(still, (m, m)); src = np.asarray(big.convert('RGBa')).astype(np.float32) / 255
    ax, ay = m + w / 2, (m + h / 2 if e['air'] else m + h); out = []
    for a in e['anims']:
        n, name = a['count'], a['name']
        if name == 'dead': ps = [dict(dead=1, dark=.15), dict(dead=1, dark=.3, sy=.8)]
        elif name in ('small', 'grub'): ps = [dict(q, grow=.36 if name == 'small' else .22) for q in cycle('crawl', 0, n, True)]
        elif name == 'charge' and a['loop'] or name in ('walk', 'crawl', 'run', 'step', 'shuffle', 'slide', 'waddle', 'hop') or name in AIRY: ps = cycle(gait, hip, n, True)
        elif name in ONE and not (name == 'bite' and a['loop'] and False): ps = ONE[name]
        elif name in WARNS: ps = [dict(sy=.9 - .03 * i, sx=1.06 + .02 * i, shear=-.06, bright=.08 + .12 * i) for i in range(n)]
        elif name in HITS: ps = [dict(sx=1.14, sy=.95, shear=.12, tx=.05, bright=.1), dict(sx=1.06, sy=.98, shear=.06, tx=.02)]
        elif name in AFTER: ps = [dict(sy=.93, sx=1.04, shear=-.03, dark=.1)]
        else: ps = cycle(gait, hip, n, False)
        for i in range(n):
            P = dict(ps[min(i, len(ps) - 1)]); dead = P.pop('dead', 0); f = bend(src, ax, ay, h, e['air'], P)
            if dead: f = f.rotate(90 if not e['air'] else 160, expand=True, resample=Image.BICUBIC); box = f.getchannel('A').point(lambda v: 255 if v >= 40 else 0).getbbox(); f = f.crop(box); out.append((f, -f.size[0] / 2, -f.size[1] / 2, 0)); continue
            box = f.getchannel('A').point(lambda v: 255 if v >= 40 else 0).getbbox()
            out.append((f.crop(box), box[0] - ax, box[1] - ay, 0))
    return out

man = {'tile': 22, 'enemies': {}}; rows = []
for e in M['sheets']:
    slug = e['file'][6:]; drawn = True
    try: im = Image.open(f'art/enemies/sol/{slug}.png').convert('RGBA'); fr, cw, ch = frames_of(im)
    except FileNotFoundError:
        try: fr = standin(e, slug); drawn = False
        except FileNotFoundError: continue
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
    if not drawn: man['enemies'][slug]['standin'] = True
    rows.append((slug, strip, W, H, 1 - x0, 1 - y0)); print(slug, f'{W}x{H}', 'scale %.3f' % s, '' if drawn else '(stand-in from its concept still)')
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
