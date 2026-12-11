// What the room's solid blocks are. The collision grid only says solid or air; a room's look file says what each
// block is (`parts`: a building front, the street deck, a viaduct, a dock) and what stands behind the air cut into a
// building (`interiors`: a back wall with its own fittings). Without this every block is the same bare slab, and a
// room reads as rock with holes in it instead of a place.
//  - A part is a rectangle of tiles and a kind. The first part that holds a cell owns it. A part draws over its
//    whole rectangle and is clipped to the solid cells it owns, so windows and courses line up across openings.
//  - An interior is a wall at the back of the structure's depth, seen through the openings in front of it.
// Everything here is a placeholder shape and a slot for a painting, like the rest of the look.
import { TILE, GUIDE, f } from '../config.js';
import { layer, addTexture, box, poly, text } from './draw.js';
import { mix } from './palette.js';
import { rng } from '../rng.js';

const hash = (a, b, c = 0) => (Math.imul(a + 911, 73856093) ^ Math.imul(b + 577, 19349663) ^ Math.imul(c + 131, 83492791)) >>> 0;

// Wall materials. Guide colours are mid-tones that sit clearly apart; the game's own are near black.
function tones(pal) {
  const t = (body, trim, dark) => ({ body, trim, dark });
  const T = GUIDE ? {
    A: t('#7d7269', '#aaa095', '#5c544d'),          // left building: weathered concrete
    B: t('#5d6679', '#8f9bb0', '#454d5d'),          // right building: dark brick
    C: t('#4d696c', '#86a6a8', '#385052'),          // station block: steel cladding
    V: t('#56637a', '#98a7bd', '#3d4759'),          // viaduct girder
    D: t(pal.face, pal.kerb, pal.seam),             // street deck
    K: t('#70757f', '#d2b84e', '#51565f'),          // loading dock
    wA: t('#4b4656', '#716a80', '#35313d'),         // arcade wall
    wS: t('#514c47', '#776f68', '#3a3632'),         // lightwell wall
    wC: t('#3d5052', '#628082', '#2c3b3d'),         // stair hall wall
  } : {
    A: t('#13151b', '#2c313d', '#090a0e'),
    B: t('#0d1119', '#263042', '#07090e'),
    C: t('#0b1417', '#22383c', '#060b0d'),
    V: t('#0c1119', '#28344a', '#06080d'),
    D: t(pal.face, pal.kerb, pal.seam),
    K: t('#10141b', '#8a7526', '#07090d'),
    wA: t('#0b0b12', '#1c1c29', '#050509'),
    wS: t('#0c0b0b', '#1e1c1b', '#060505'),
    wC: t('#081113', '#18292c', '#040809'),
  };
  T.glass = pal.win; T.steel = pal.steel; T.steelLit = pal.steelLit; T.black = GUIDE ? '#1c232e' : '#04060a';
  T.lit = [pal.amber, pal.amber, pal.amberDeep, mix(pal.cold, pal.haze, 0.2)];
  T.col = { amber: pal.amber, red: pal.red, cold: pal.cold, accent: pal.accent, deep: pal.amberDeep };
  return T;
}

export function partIndex(parts, x, y) {
  for (let i = 0; i < parts.length; i++) { const [x0, y0, x1, y1] = parts[i].rect; if (x >= x0 && x < x1 && y >= y0 && y < y1) return i; }
  return -1;
}

// ---------- fittings: shared by building fronts and back walls. ft = { t, x, y, w, h, ... } in tiles ----------

const FIT = {
  shutter(g, o, c, t) {
    box(g, o.x - 0.1, o.y, o.w + 0.2, o.h + 0.25, t.dark);
    box(g, o.x, o.y, o.w, o.h, c.T.steel);
    for (let y = o.y + 0.22; y < o.y + o.h - 0.04; y += 0.22) box(g, o.x, y, o.w, c.px * 1.5, t.dark);
    box(g, o.x - 0.1, o.y + o.h, o.w + 0.2, 0.25, c.T.steel); box(g, o.x - 0.1, o.y + o.h + 0.2, o.w + 0.2, 0.05, t.trim);
    box(g, o.x + o.w / 2 - 0.15, o.y + 0.08, 0.3, 0.1, t.trim);
  },
  door(g, o, c, t) {
    box(g, o.x - 0.1, o.y, o.w + 0.2, o.h + 0.1, t.dark);
    box(g, o.x, o.y, o.w, o.h, mix(c.T.steel, t.dark, 0.35));
    box(g, o.x + 0.15, o.y + o.h * 0.55, o.w - 0.3, o.h * 0.3, t.dark);
    box(g, o.x + o.w - 0.28, o.y + o.h * 0.44, 0.12, 0.14, t.trim);
    if (o.lamp !== false) { box(g, o.x + o.w / 2 - 0.35, o.y + o.h + 0.2, 0.7, 0.16, c.T.col[o.lamp || 'amber']); c.glow?.(o.x + o.w / 2, o.y + o.h + 0.25, o.lamp || 'amber', 1.8, 0.5); }
  },
  shop(g, o, c, t) {                                                    // a lit window with mullions, and an awning if asked
    const col = c.T.col[o.color || 'amber'];
    box(g, o.x - 0.1, o.y - 0.1, o.w + 0.2, o.h + 0.2, t.dark); box(g, o.x, o.y, o.w, o.h, col);
    for (let k = 1; k < Math.round(o.w / 1.2); k++) box(g, o.x + o.w * k / Math.round(o.w / 1.2) - c.px, o.y, c.px * 2, o.h, t.dark);
    box(g, o.x, o.y + o.h * 0.62, o.w, c.px * 2, t.dark);
    if (o.awning) poly(g, [[o.x - 0.2, o.y + o.h + 0.6], [o.x + o.w + 0.2, o.y + o.h + 0.6], [o.x + o.w + 0.4, o.y + o.h + 0.15], [o.x - 0.4, o.y + o.h + 0.15]], mix(c.T.col[o.awning], t.dark, 0.55));
    c.glow?.(o.x + o.w / 2, o.y + o.h / 2, o.color || 'amber', Math.max(2.4, o.w * 0.9), 0.45);
  },
  sign(g, o, c) {
    const col = c.T.col[o.color || 'accent'];
    box(g, o.x, o.y, o.w, o.h, '#05070b'); g.strokeStyle = col; g.lineWidth = c.px * 1.5; g.strokeRect(o.x + c.px * 2, o.y + c.px * 2, o.w - c.px * 4, o.h - c.px * 4);
    text(g, o.text, o.x + o.w / 2, o.y + o.h * 0.26, o.h * 0.5, col, 'center');
    c.glow?.(o.x + o.w / 2, o.y + o.h / 2, o.color || 'accent', Math.max(2.2, o.w * 0.8), 0.45);
  },
  blade(g, o, c) {                                                      // a sign that reads downward
    const col = c.T.col[o.color || 'accent'], n = o.text.length, ch = (o.h - 0.3) / n;
    box(g, o.x, o.y, o.w, o.h, '#05070b'); g.strokeStyle = col; g.lineWidth = c.px * 1.5; g.strokeRect(o.x + c.px * 2, o.y + c.px * 2, o.w - c.px * 4, o.h - c.px * 4);
    [...o.text].forEach((s, i) => text(g, s, o.x + o.w / 2, o.y + o.h - 0.15 - ch * (i + 1) + ch * 0.2, ch * 0.62, col, 'center'));
    c.glow?.(o.x + o.w / 2, o.y + o.h / 2, o.color || 'accent', 2.6, 0.45);
  },
  plate(g, o, c, t) {                                                   // a riveted name plate
    box(g, o.x, o.y, o.w, o.h, t.dark); box(g, o.x + 0.06, o.y + 0.06, o.w - 0.12, o.h - 0.12, mix(t.body, t.dark, 0.5));
    text(g, o.text, o.x + o.w / 2, o.y + o.h * 0.27, o.h * 0.46, t.trim, 'center');
    for (const [dx, dy] of [[0.12, 0.12], [o.w - 0.2, 0.12], [0.12, o.h - 0.2], [o.w - 0.2, o.h - 0.2]]) box(g, o.x + dx, o.y + dy, 0.08, 0.08, t.trim);
  },
  strip(g, o, c, t) {                                                   // a ribbon of panes; some bays are lit
    const every = o.every || 1, n = Math.max(1, Math.round(o.w / every)), pw = o.w / n, i0 = Math.round(o.x / pw);
    box(g, o.x, o.y - 0.08, o.w, o.h + 0.16, t.dark);
    for (let i = 0; i < n; i++) {
      const r = rng(hash(i0 + i, Math.round(o.y * 7), 3)), group = rng(hash(Math.floor((i0 + i) / 4), Math.round(o.y * 7), 5));
      const lit = group.chance(o.lit ?? 0.3) && r.chance(0.85);
      box(g, o.x + i * pw + c.px * 1.5, o.y, pw - c.px * 3, o.h, lit ? r.pick(c.T.lit) : c.T.glass);
    }
    box(g, o.x, o.y + o.h, o.w, 0.06, t.trim);
  },
  louvre(g, o, c, t) {
    box(g, o.x, o.y, o.w, o.h, t.dark);
    for (let y = o.y + 0.1; y < o.y + o.h - 0.05; y += 0.2) box(g, o.x + 0.08, y, o.w - 0.16, 0.09, mix(t.body, t.dark, 0.35));
    for (let x = o.x + 3; x < o.x + o.w - 0.5; x += 3) box(g, x, o.y, 0.1, o.h, t.body);
    box(g, o.x, o.y + o.h, o.w, 0.06, t.trim);
  },
  pipes(g, o, c, t) {                                                   // a trunk of pipes and cables along a face
    const n = 3, ph = o.h / (n + 0.6);
    for (let i = 0; i < n; i++) {
      const y = o.y + i * (ph * 1.2), col = i === 1 ? mix(c.T.steel, t.dark, 0.3) : c.T.steel;
      box(g, o.x, y, o.w, ph, col); box(g, o.x, y + ph - c.px * 1.5, o.w, c.px * 1.5, c.T.steelLit);
    }
    for (let x = Math.ceil(o.x / 3) * 3 + 0.4; x < o.x + o.w; x += 3) { box(g, x, o.y - 0.08, 0.16, o.h + 0.16, t.dark); box(g, x, o.y + o.h + 0.04, 0.16, 0.05, t.trim); }
  },
  hazard(g, o) {
    g.save(); g.beginPath(); g.rect(o.x, o.y, o.w, o.h); g.clip();
    box(g, o.x, o.y, o.w, o.h, GUIDE ? '#d2b84e' : '#8a7526');
    for (let x = o.x - o.h; x < o.x + o.w; x += o.h * 2) poly(g, [[x, o.y], [x + o.h, o.y], [x + o.h * 2, o.y + o.h], [x + o.h, o.y + o.h]], GUIDE ? '#1c232e' : '#05070b');
    g.restore();
  },
  band(g, o, c, t) { box(g, o.x, o.y, o.w, o.h, t[o.tone || 'trim']); },
  pilaster(g, o, c, t) { box(g, o.x, o.y, o.w, o.h, mix(t.body, t.trim, 0.45)); box(g, o.x, o.y, c.px * 2, o.h, t.trim); box(g, o.x + o.w - c.px * 2, o.y, c.px * 2, o.h, t.dark); },
  tube(g, o, c, t) {                                                    // a strip light under a ceiling
    box(g, o.x, o.y + 0.1, o.w, 0.1, c.T.steel); box(g, o.x + 0.08, o.y, o.w - 0.16, 0.1, c.T.col[o.color || 'amber']);
    c.glow?.(o.x + o.w / 2, o.y, o.color || 'amber', 2.2, 0.5);
  },
  vending(g, o, c, t) {
    const col = c.T.col[o.color || 'cold'];
    box(g, o.x, o.y, o.w, o.h, t.dark); box(g, o.x + 0.08, o.y + o.h * 0.38, o.w - 0.16, o.h * 0.54, col);
    for (let k = 1; k < 3; k++) box(g, o.x + 0.08, o.y + o.h * (0.38 + 0.18 * k), o.w - 0.16, c.px * 1.5, t.dark);
    box(g, o.x + 0.14, o.y + 0.12, o.w - 0.28, o.h * 0.14, mix(t.dark, t.trim, 0.4));
    c.glow?.(o.x + o.w / 2, o.y + o.h * 0.6, o.color || 'cold', 1.8, 0.45);
  },
  panel(g, o, c, t) {                                                   // a lit poster case
    const col = c.T.col[o.color || 'cold'];
    box(g, o.x - 0.08, o.y - 0.08, o.w + 0.16, o.h + 0.16, t.dark); box(g, o.x, o.y, o.w, o.h, mix(col, t.dark, GUIDE ? 0.15 : 0.35));
    box(g, o.x + o.w * 0.12, o.y + o.h * 0.56, o.w * 0.5, o.h * 0.22, col); box(g, o.x + o.w * 0.12, o.y + o.h * 0.22, o.w * 0.76, o.h * 0.1, col);
    c.glow?.(o.x + o.w / 2, o.y + o.h / 2, o.color || 'cold', Math.max(2, o.w), 0.35);
  },
  board(g, o, c, t) { box(g, o.x, o.y, o.w, o.h, t.dark); for (let k = 0; k < 3; k++) box(g, o.x + 0.12 + k * (o.w - 0.24) / 3, o.y + 0.14, (o.w - 0.24) / 3 - 0.08, o.h - 0.28, mix(t.trim, t.body, 0.4 + 0.2 * k)); },
  ladder(g, o, c, t) {                                                  // a fixed ladder, with safety hoops if it is long
    box(g, o.x, o.y, 0.08, o.h, c.T.steelLit); box(g, o.x + o.w - 0.08, o.y, 0.08, o.h, c.T.steel);
    for (let y = o.y + 0.2; y < o.y + o.h; y += 0.4) box(g, o.x, y, o.w, 0.06, c.T.steel);
    if (o.cage) for (let y = o.y + 2.4; y < o.y + o.h - 0.3; y += 1.2) { box(g, o.x - 0.18, y, o.w + 0.36, 0.07, c.T.steel); box(g, o.x - 0.18, y - 0.5, 0.06, 0.5, c.T.steel); box(g, o.x + o.w + 0.12, y - 0.5, 0.06, 0.5, c.T.steel); }
  },
  pipeV(g, o, c, t) { box(g, o.x, o.y, o.w || 0.16, o.h, t.dark); box(g, o.x, o.y, c.px * 1.5, o.h, t.trim); for (let y = o.y + 1.5; y < o.y + o.h; y += 3) box(g, o.x - 0.05, y, (o.w || 0.16) + 0.1, 0.12, t.trim); },
  cable(g, o, c, t) {
    g.strokeStyle = t.dark; g.lineWidth = o.lw || 0.07; g.lineCap = 'round'; g.beginPath();
    g.moveTo(o.x, o.y); g.quadraticCurveTo(o.x + o.w / 2, o.y + o.h / 2 - (o.sag ?? 1), o.x + o.w, o.y + o.h); g.stroke();
  },
  windows(g, o, c, t) {                                                 // columns of windows at set x, one per storey
    const [ww, wh] = o.win || [1.1, 1.45];
    for (let n = 0; n < o.n; n++) o.xs.forEach((wx, m) => {
      const wy = o.y + n * (o.storey || 3), r = rng(hash(m, n, Math.round(wx * 3)));
      window1(g, wx, wy, ww, wh, r, c, t, o.lit ?? 0.2, true);
    });
  },
  // A bank of two stopped escalators climbing a wall: (x, y) is the foot of its lower edge, (x + w, y + h) the head.
  escalator(g, o, c, t) {
    const s = o.h / o.w, th = o.thick || 1.5, at = (x, dy = 0) => [x, o.y + (x - o.x) * s + dy];
    const band = (a, b, col) => poly(g, [at(o.x, a), at(o.x + o.w, a), at(o.x + o.w, b), at(o.x, b)], col);
    band(-0.5, 0, t.dark);                                              // the truss underneath
    band(0, th * 0.3, c.T.steel);                                       // skirt and steps
    band(th * 0.3, th * 0.9, mix(c.T.glass, t.trim, GUIDE ? 0.35 : 0.2));   // glass balustrade
    band(th * 0.9, th, c.T.steelLit);                                   // handrail
    band(th * 0.42, th * 0.47, t.dark);                                 // the rail of the second escalator behind
    for (let x = o.x + 0.3; x < o.x + o.w; x += 0.45) { const [px, py] = at(x); box(g, px, py + th * 0.05, 0.06, th * 0.22, t.dark); }
    for (let x = o.x + 2.5; x < o.x + o.w; x += 5) { const [px, py] = at(x); box(g, px, py + th * 0.3, 0.1, th * 0.6, c.T.steel); }
    for (const x of [o.x, o.x + o.w]) { const [px, py] = at(x); box(g, px - 0.7, py, 1.4, th * 0.3, c.T.steel); box(g, px - 0.7, py + th * 0.3, 1.4, 0.08, c.T.steelLit); }   // landing plates
  },
};

function window1(g, wx, wy, ww, wh, r, c, t, litP, extras) {
  const roll = r(), lit = roll < litP;
  box(g, wx - 0.07, wy - 0.07, ww + 0.14, wh + 0.14, t.dark);
  box(g, wx - 0.14, wy - 0.17, ww + 0.28, 0.1, t.trim);
  const col = lit ? r.pick(c.T.lit) : c.T.glass;
  box(g, wx, wy, ww, wh, col);
  if (!lit && roll > 0.72) box(g, wx, wy + wh * 0.45, ww, wh * 0.55, mix(c.T.glass, t.body, 0.5));   // a blind half down
  box(g, wx + ww / 2 - c.px, wy, c.px * 2, wh, t.dark);
  if (lit) c.glow?.(wx + ww / 2, wy + wh / 2, col, 1.5, 0.35);
  if (extras && r.chance(0.3)) { box(g, wx + 0.1, wy - 0.72, 0.8, 0.46, c.T.steel); box(g, wx + 0.1, wy - 0.3, 0.8, 0.05, t.trim); }   // a box on a bracket under it
  return lit;
}

const fittings = (g, list, c, t) => { for (const ft of list || []) FIT[ft.t](g, ft, c, t); };

// ---------- parts: what a block's front face shows ----------

const KIND = {
  // A building front: floor lines, windows where the wall is whole, and whatever the look file fits on it.
  building(g, p, c) {
    const t = c.T[p.style || 'A'], [X0, Y0, X1, Y1] = c.view, base = p.base ?? p.rect[1], st = p.storey || 3, bay = p.bay || 2;
    const x00 = p.bay0 ?? 0.5, [ww, wh] = p.win || [1.0, 1.45], sill = p.sill ?? 0.85, from = p.windowsFrom ?? base;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body);
    for (let x = Math.ceil((X0 - x00) / bay) * bay + x00; x < X1; x += bay) box(g, x, Y0, c.px, Y1 - Y0, mix(t.body, t.dark, 0.5));
    for (let y = base + Math.ceil((Y0 - base) / st) * st; y <= Y1; y += st) { box(g, X0, y - 0.1, X1 - X0, 0.1, t.trim); box(g, X0, y - 0.17, X1 - X0, 0.07, t.dark); }
    for (const x of p.pipes || []) FIT.pipeV(g, { x, y: Y0, h: Y1 - Y0 }, c, t);
    fittings(g, p.fit, c, t);
    if (p.windows === false) return;
    const blocked = (x, y, w, h) => (p.fit || []).some(o => x < o.x + o.w + 0.25 && x + w > o.x - 0.25 && y < o.y + o.h + 0.3 && y + h > o.y - 0.3);
    for (let n = Math.floor((Y0 - base) / st) - 1; base + n * st < Y1; n++) {
      const wy = base + n * st + sill;
      if (base + n * st < from) continue;
      for (let m = Math.floor((X0 - x00) / bay) - 1; x00 + m * bay < X1; m++) {
        const wx = x00 + m * bay + (bay - ww) / 2;
        if (!c.fits(wx, wy, ww, wh) || blocked(wx, wy, ww, wh)) continue;
        const r = rng(hash(m, n, c.id));
        window1(g, wx, wy, ww, wh, r, c, t, p.lit ?? 0.16, c.fits(wx, wy - 0.8, ww, 0.6, 0.05));
      }
    }
  },
  // The transit line's deck: a riveted plate girder, with the concourse behind its windows.
  viaduct(g, p, c) {
    const t = c.T[p.style || 'V'], [X0, Y0, X1, Y1] = c.view;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body);
    for (let x = Math.ceil(X0 / 2) * 2; x < X1; x += 2) { box(g, x - 0.05, Y0, 0.1, Y1 - Y0, t.dark); box(g, x + 0.05, Y0, c.px * 1.5, Y1 - Y0, mix(t.body, t.trim, 0.4)); }
    for (const y of p.flanges || []) {
      box(g, X0, y, X1 - X0, 0.22, mix(t.body, t.dark, 0.45)); box(g, X0, y + 0.22, X1 - X0, c.px * 1.5, t.trim);
      for (let x = Math.ceil(X0 * 2) / 2 + 0.2; x < X1; x += 0.5) box(g, x, y + 0.08, 0.07, 0.07, t.trim);
    }
    fittings(g, p.fit, c, t);
  },
  // The street's own deck, seen edge on: girder web, drains, and the cable trunk slung along it.
  deck(g, p, c) {
    const t = c.T.D, [X0, Y0, X1, Y1] = c.view, top = p.rect[3];
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body);
    for (let x = Math.ceil(X0 / 2) * 2; x < X1; x += 2) box(g, x, Y0, c.px * 1.5, Y1 - Y0, t.dark);
    box(g, X0, top - 0.75, X1 - X0, 0.12, mix(t.body, t.dark, 0.5));
    for (let x = Math.ceil(X0 / 6) * 6 + 2.6; x < X1; x += 6) { box(g, x, top - 0.72, 0.5, 0.32, c.T.black); box(g, x - 0.06, top - 0.4, 0.62, 0.06, t.trim); box(g, x + 0.17, Y0, 0.16, top - 0.72 - Y0, mix(t.body, t.dark, 0.6)); }
    fittings(g, p.fit, c, t);
  },
  // A loading dock: a concrete platform with a striped edge.
  dock(g, p, c) {
    const t = c.T.K, [X0, Y0, X1, Y1] = c.view;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body);
    for (let x = Math.ceil(X0 / 2) * 2; x < X1; x += 2) box(g, x, Y0, c.px * 1.5, Y1 - Y0, t.dark);
    fittings(g, p.fit, c, t);
  },
};

// Draw every part's face into a chunk of the structure. `rect` is the chunk, in tiles.
export function drawParts(g, room, parts, pal, rect, px) {
  const S = (x, y) => room.solid(x, y), T = tones(pal), [x0, y0, x1, y1] = rect;
  parts.forEach((p, id) => {
    const own = (x, y) => S(x, y) && partIndex(parts, x, y) === id;
    const view = [Math.max(x0, p.rect[0]), Math.max(y0, p.rect[1]), Math.min(x1, p.rect[2]), Math.min(y1, p.rect[3])];
    if (view[0] >= view[2] || view[1] >= view[3]) return;
    g.save(); g.beginPath();
    let any = false;
    for (let y = view[1]; y < view[3]; y++) for (let x = view[0]; x < view[2]; x++) if (own(x, y)) { g.rect(x, y, 1, 1); any = true; }
    if (any) {
      g.clip();
      // does a w x h shape at (x, y) lie wholly on this part's own wall, with a margin?
      const fits = (x, y, w, h, m = 0.25) => { for (let cy = Math.floor(y - m); cy < y + h + m; cy++) for (let cx = Math.floor(x - m); cx < x + w + m; cx++) if (!own(cx, cy)) return false; return true; };
      KIND[p.kind](g, p, { T, pal, px, fits, view, id });
    }
    g.restore();
  });
}

// ---------- interiors: the back walls ----------

// Each interior becomes one picture at depth z. `rect` is the wall itself; `over` grows the picture past the wall's
// ends (see RoomScene: a paint guide needs that, the game does not). `glow(x, y, colour, r, a)` is called for each
// fitting that gives light.
export function buildInteriors(scene, pal, interiors, z, glow) {
  const T = tones(pal);
  return (interiors || []).map((it, i) => {
    const o = it.over || [0, 0, 0, 0], full = [it.rect[0] - o[0], it.rect[1] - o[1], it.rect[2] + o[2], it.rect[3] + o[3]];
    const L = layer(`interior_${i}`, full, TILE * f(z)), g = L.g;
    const c = { T, pal, px: L.px, glow: glow && ((x, y, col, r, a) => glow(x, y, T.col[col] || col, r, a, it)) };
    for (const zn of it.zones) {
      const t = T[zn.style], [x0, y0, x1, y1] = zn.rect;
      g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
      box(g, x0, y0, x1 - x0, y1 - y0, t.body);
      if (zn.tiles) { for (let x = Math.ceil(x0 / zn.tiles) * zn.tiles; x < x1; x += zn.tiles) box(g, x, y0, L.px, y1 - y0, t.dark); for (let y = Math.ceil(y0 / zn.tiles) * zn.tiles; y < y1; y += zn.tiles) box(g, x0, y, x1 - x0, L.px, t.dark); }
      if (zn.courses) for (let y = zn.courses[0]; y < y1; y += zn.courses[1]) { box(g, x0, y - 0.1, x1 - x0, 0.1, t.trim); box(g, x0, y - 0.17, x1 - x0, 0.07, t.dark); }
      if (zn.dado) { box(g, x0, y0, x1 - x0, zn.dado - y0, mix(t.body, t.dark, 0.45)); box(g, x0, zn.dado, x1 - x0, 0.08, t.trim); }
      fittings(g, zn.fit, c, t);
      g.restore();
    }
    return { key: addTexture(scene, L), rect: it.rect, full, z, local: true };
  });
}

// For the paint tools: which air cells have a back wall behind them.
const within = (rects, x, y) => (rects || []).some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
export function insideCells(interiors, x, y) { return (interiors || []).some(it => within(it.cells, x, y)); }
// Under a roof: inside a building, and not in a part of it that is open to the sky (`open`, a lightwell). No rain falls here.
export function roofedCells(interiors, x, y) { return (interiors || []).some(it => within(it.cells, x, y) && !within(it.open, x, y)); }

