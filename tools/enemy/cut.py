# Cuts each enemy out of the three concept sheets into its own picture, to attach to its animation card.
#   python3 -I tools/enemy/cut.py
# Boxes are fractions of the sheet (x0, y0, x1, y1), read off the sheets by eye.
from PIL import Image
BOX = {
 'enemies_01_core': {'spore_porter': (.02, .09, .215, .51), 'cable_ghoul': (.255, .06, .495, .51), 'memory_medusa': (.52, .03, .73, .51), 'neon_vesper': (.765, .09, .98, .41),
                     'choir_imp': (.005, .54, .185, .98), 'gutter_maw': (.155, .59, .53, .99), 'chrome_duelist': (.53, .51, .755, .99), 'ash_broker': (.755, .53, .995, .99)},
 'enemies_02_special_threats': {'snack_mimic': (.02, .02, .35, .48), 'springgut': (.365, .18, .61, .48), 'pipe_organ': (.68, .01, .955, .48),
                     'doorbreaker': (.015, .51, .355, .99), 'boil_runner': (.355, .56, .63, .99), 'gel_choir': (.625, .62, .985, .99)},
 'enemies_03_utility_trick': {'motherboard': (0, 0, .455, .44), 'glass_gnat': (.44, .13, .59, .38), 'vatback': (.64, .02, .965, .44),
                     'null_saint': (.04, .45, .31, .99), 'jelly_float': (.31, .63, .51, .92), 'kiln_sleeper': (.53, .47, .985, .99)},
}

def parts(im, k=3):
    # the separate figures of a sheet with a clear background: each pixel's figure number at 1/k size, and where each sits
    a = im.getchannel('A').resize((im.size[0] // k, im.size[1] // k)); w, h = a.size; px = a.load()
    lab = [[0] * w for _ in range(h)]; mid = {}; n = 0
    for y in range(h):
        for x in range(w):
            if px[x, y] < 40 or lab[y][x]: continue
            n += 1; lab[y][x] = n; todo = [(x, y)]; sx = sy = c = 0
            while todo:
                cx, cy = todo.pop(); sx += cx; sy += cy; c += 1
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny] >= 40 and not lab[ny][nx]: lab[ny][nx] = n; todo.append((nx, ny))
            mid[n] = (sx / c / w, sy / c / h, c)
    return lab, mid, k

for sheet, boxes in BOX.items():
    im = Image.open(f'art/enemies/concept/{sheet}.png').convert('RGBA'); w, h = im.size
    clear = im.getchannel('A').getextrema()[0] < 40
    if clear: lab, mid, k = parts(im)
    for name, (x0, y0, x1, y1) in boxes.items():
        src = im
        if clear:                                   # keep only the figures whose middle is in this box
            mine = {n for n, (mx, my, c) in mid.items() if x0 <= mx <= x1 and y0 <= my <= y1}
            m = Image.new('L', (w // k, h // k)); m.putdata([255 if v in mine else 0 for row in lab for v in row])
            src = im.copy(); src.putalpha(Image.composite(im.getchannel('A'), Image.new('L', im.size), m.resize(im.size)))
            bx = src.getchannel('A').getbbox(); x0, y0, x1, y1 = (bx[0] - 12) / w, (bx[1] - 12) / h, (bx[2] + 12) / w, (bx[3] + 12) / h
        c = src.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h)))
        bg = Image.new('RGBA', c.size, (10, 9, 13, 255)); bg.alpha_composite(c); bg.convert('RGB').save(f'art/enemies/concept/{name}.png')
        print(name, c.size)
