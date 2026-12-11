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
    wV: t('#4a4640', '#7a7268', '#34312c'),         // cable vault wall
    wL: t('#46505c', '#75808f', '#323a44'),         // lift and vent shaft wall
    R: t('#77736c', '#b0aba1', '#56524c'),          // roof slab
    T: t('#586374', '#9aa8ba', '#3c4553'),          // roof truss steel
    wR: t('#4a4f58', '#6f7683', '#33373e'),         // sheet-iron back wall
    wK: t('#4f5650', '#7b857c', '#373d38'),         // cistern concrete
    G: t('#5b4f44', '#8b7a66', '#3f372f'),          // yard ground: packed dirt and scrap
    Y: t('#a8893a', '#dcc46c', '#6f5a25'),          // crane steel
    wP: t('#55504a', '#857c70', '#3b3732'),         // press shed wall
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
    wV: t('#0c0b09', '#201d19', '#060504'),
    wL: t('#0a0d11', '#1c222b', '#050608'),
    R: t('#12110f', '#2f2c28', '#08080a'),
    T: t('#0d1118', '#27303f', '#06080c'),
    wR: t('#0a0b0e', '#1a1c22', '#050608'),
    wK: t('#0a0c0b', '#1b201c', '#050606'),
    G: t('#0f0c0a', '#2a231c', '#070605'),
    Y: t('#1c1608', '#6b5a22', '#0c0a04'),
    wP: t('#0d0c0a', '#221f1b', '#060505'),
  };
  // things that come in many colours: container homes, tarps, scrap bales, train hulks
  const many = list => GUIDE ? list : list.map(h => mix(h, '#05060a', 0.8));
  T.cont = many(['#8c5348', '#3f7773', '#a5843f', '#4f6789', '#9d9a8e', '#5d7a55', '#7a5a80']);
  T.tarp = many(['#c2674a', '#4f8f9a', '#c9a24a', '#5f7fb8', '#7f9a5a']);
  T.bale = many(['#7b5b47', '#6a6059', '#8b6b42', '#5c5763', '#73493d', '#67705f', '#8a7a6a']);
  T.hulk = many(['#8a949e', '#8b5d47', '#5f7388', '#7d7f6a']);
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
  // ---- the station
  // A stopped train along a wall: cars `car` long from x, each with a window band, two door pairs and the line's stripe.
  train(g, o, c, t) {
    const car = o.car || 15, body = mix(c.T.steelLit, t.dark, GUIDE ? 0.25 : 0.6), stripe = c.T.col[o.color || 'accent'];
    for (let x = o.x; x < o.x + o.w; x += car + 0.5) {
      const L = Math.min(car, o.x + o.w - x), r = rng(hash(Math.round(x), 7, 41));
      box(g, x, o.y, L, o.h, body); box(g, x, o.y + o.h - 0.22, L, 0.22, mix(body, t.dark, 0.5)); box(g, x, o.y + o.h - 0.05, L, 0.05, c.T.steelLit);
      box(g, x, o.y, L, 0.5, t.dark); box(g, x, o.y + 0.95, L, 0.16, stripe);
      for (let wx = x + 0.6; wx < x + L - 1.4; wx += 1.5) box(g, wx, o.y + o.h * 0.48, 1.15, o.h * 0.3, r.chance(o.lit ?? 0.12) ? c.T.col.amber : c.T.glass);
      for (const dx of [L * 0.27, L * 0.73]) if (x + dx + 1 < o.x + o.w) {
        box(g, x + dx - 1.0, o.y + 0.5, 2.0, o.h - 0.95, mix(body, t.dark, 0.3)); box(g, x + dx - c.px, o.y + 0.5, c.px * 2, o.h - 0.95, t.dark);
        box(g, x + dx - 0.75, o.y + o.h * 0.48, 0.6, o.h * 0.3, c.T.glass); box(g, x + dx + 0.15, o.y + o.h * 0.48, 0.6, o.h * 0.3, c.T.glass);
        box(g, x + dx - 0.25, o.y + o.h - 0.42, 0.5, 0.12, c.T.col.red);
      }
      if (o.text) text(g, o.text, x + 0.5, o.y + o.h * 0.22, 0.42, t.trim);
      box(g, x + L, o.y + o.h * 0.3, 0.5, o.h * 0.4, t.dark);             // the gangway between cars
    }
  },
  // A sealed line door: a framed shutter with a hazard sill, a number plate over it and a dead lamp.
  gate(g, o, c, t) {
    box(g, o.x - 0.3, o.y, o.w + 0.6, o.h + 0.5, t.dark); box(g, o.x, o.y, o.w, o.h, c.T.steel);
    for (let y = o.y + 0.5; y < o.y + o.h - 0.1; y += 0.5) box(g, o.x, y, o.w, c.px * 1.5, t.dark);
    box(g, o.x + o.w / 2 - c.px, o.y, c.px * 2, o.h, t.dark);
    FIT.hazard(g, { x: o.x, y: o.y, w: o.w, h: 0.3 });
    if (o.text) FIT.plate(g, { x: o.x + o.w / 2 - 1.4, y: o.y + o.h + 0.7, w: 2.8, h: 0.9, text: o.text }, c, t);
    box(g, o.x + o.w / 2 - 0.3, o.y + o.h + 0.12, 0.6, 0.2, c.T.col[o.lamp || 'red']); c.glow?.(o.x + o.w / 2, o.y + o.h + 0.2, o.lamp || 'red', 1.6, 0.5);
  },
  clock(g, o, c, t) {
    const r = o.w / 2, cx = o.x + r, cy = o.y + r;
    box(g, cx - 0.06, cy + r, 0.12, o.drop || 0.8, c.T.steel);
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = t.dark; g.fill(); g.beginPath(); g.arc(cx, cy, r * 0.82, 0, 7); g.fillStyle = c.T.col.amber; g.fill();
    box(g, cx - c.px, cy, c.px * 2, r * 0.6, t.dark); box(g, cx, cy - c.px, r * 0.45, c.px * 2, t.dark);
    c.glow?.(cx, cy, 'amber', 1.8, 0.45);
  },
  turnstile(g, o, c, t) {                                              // a row of gates across a floor
    const n = Math.max(1, Math.round(o.w / 1.5)), step = o.w / n;
    for (let i = 0; i <= n; i++) { const x = o.x + i * step - 0.2; box(g, x, o.y, 0.4, o.h, c.T.steel); box(g, x, o.y + o.h - 0.1, 0.4, 0.1, c.T.steelLit); box(g, x + 0.12, o.y + o.h * 0.55, 0.16, 0.14, c.T.col.red); }
    for (let i = 0; i < n; i++) box(g, o.x + i * step + 0.2, o.y + o.h * 0.5, step - 0.4, 0.09, c.T.steelLit);
  },
  cabinet(g, o, c, t) {                                                // switchgear: doors, vents and a row of pilot lamps
    const n = Math.max(1, Math.round(o.w / 1.1)), dw = o.w / n;
    box(g, o.x, o.y, o.w, o.h, mix(c.T.steel, t.dark, 0.25)); box(g, o.x, o.y + o.h - 0.08, o.w, 0.08, c.T.steelLit); box(g, o.x, o.y, o.w, 0.14, t.dark);
    for (let i = 0; i < n; i++) {
      const x = o.x + i * dw, r = rng(hash(Math.round(x * 3), Math.round(o.y * 3), 9));
      box(g, x, o.y, c.px * 1.5, o.h, t.dark);
      for (let k = 0; k < 3; k++) box(g, x + dw * 0.2, o.y + o.h * 0.2 + k * 0.14, dw * 0.6, 0.06, t.dark);
      box(g, x + dw * 0.3, o.y + o.h * 0.72, 0.14, 0.12, c.T.col[r.pick(['amber', 'amber', 'red', 'cold'])]);
    }
  },
  trunk(g, o, c, t) {                                                  // a bank of heavy cables on brackets
    const n = o.n || 4, ph = o.h / n;
    for (let i = 0; i < n; i++) { const y = o.y + i * ph; box(g, o.x, y + ph * 0.1, o.w, ph * 0.8, i % 2 ? t.dark : mix(c.T.steel, t.dark, 0.4)); box(g, o.x, y + ph * 0.78, o.w, c.px * 1.5, t.trim); }
    for (let x = Math.ceil(o.x / 4) * 4 + 1; x < o.x + o.w; x += 4) { box(g, x, o.y - 0.15, 0.22, o.h + 0.3, c.T.steel); box(g, x, o.y - 0.15, 0.05, o.h + 0.3, c.T.steelLit); }
  },
  rails(g, o, c, t) { for (const dx of o.at || [0, o.w]) { box(g, o.x + dx - 0.08, o.y, 0.16, o.h, c.T.steel); box(g, o.x + dx - 0.08, o.y, 0.04, o.h, c.T.steelLit); } for (let y = o.y + 1; y < o.y + o.h; y += 3) box(g, o.x, y, o.w, 0.1, t.dark); },
  // ---- the rooftop town
  stringLights(g, o, c, t) {                                           // a sagging cable of bulbs between two points
    const at = k => [o.x + o.w * k, o.y + o.h * k - (o.sag ?? 0.8) * 4 * k * (1 - k)], n = Math.max(3, Math.round(Math.hypot(o.w, o.h) / (o.every || 0.9)));
    g.strokeStyle = t.dark; g.lineWidth = 0.05; g.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = at(i / 24); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 1; i < n; i++) {
      const [x, y] = at(i / n), col = ['amber', 'deep', 'amber', 'cold', 'amber', 'red'][i % 6];
      box(g, x - 0.09, y - 0.26, 0.18, 0.22, c.T.col[col]); if (i % 3 === 1) c.glow?.(x, y - 0.15, col, 1.3, 0.4);
    }
  },
  tarp(g, o, c) {                                                      // a sheet stretched as an awning; `drop` slopes the front edge
    const col = c.T.tarp[(o.n ?? 0) % c.T.tarp.length], d = o.drop ?? 0.5;
    poly(g, [[o.x, o.y + o.h], [o.x + o.w, o.y + o.h], [o.x + o.w + 0.3, o.y + o.h - d], [o.x + o.w + 0.2, o.y], [o.x - 0.2, o.y], [o.x - 0.3, o.y + o.h - d]], col);
    for (let x = o.x + 0.8; x < o.x + o.w; x += 1.1) box(g, x, o.y, c.px * 1.5, o.h, mix(col, '#05060a', 0.35));
  },
  ac(g, o, c, t) { box(g, o.x, o.y, o.w, o.h, c.T.steel); box(g, o.x, o.y + o.h - 0.06, o.w, 0.06, c.T.steelLit); g.beginPath(); g.arc(o.x + o.w * 0.36, o.y + o.h / 2, o.h * 0.32, 0, 7); g.fillStyle = t.dark; g.fill(); for (let k = 0; k < 3; k++) box(g, o.x + o.w * 0.7, o.y + o.h * (0.25 + 0.2 * k), o.w * 0.22, 0.05, t.dark); },
  dish(g, o, c, t) { box(g, o.x + o.w / 2 - 0.05, o.y, 0.1, o.h * 0.5, c.T.steel); g.beginPath(); g.ellipse(o.x + o.w / 2, o.y + o.h * 0.68, o.w / 2, o.h * 0.3, -0.5, 0, 7); g.fillStyle = c.T.steelLit; g.fill(); g.beginPath(); g.ellipse(o.x + o.w / 2 + 0.06, o.y + o.h * 0.7, o.w * 0.36, o.h * 0.2, -0.5, 0, 7); g.fillStyle = c.T.steel; g.fill(); },
  // Steel stairs zigzagging up a wall: flights `rise` high between landings at each side.
  stairs(g, o, c, t) {
    const rise = o.rise || 3, n = Math.floor(o.h / rise);
    for (let i = 0; i < n; i++) {
      const y = o.y + i * rise, [a, b] = i % 2 ? [o.x + o.w - 0.9, o.x + 0.9] : [o.x + 0.9, o.x + o.w - 0.9];
      g.strokeStyle = c.T.steel; g.lineWidth = 0.3; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y + rise); g.stroke();
      g.strokeStyle = c.T.steelLit; g.lineWidth = 0.06; g.beginPath(); g.moveTo(a, y + 1.0); g.lineTo(b, y + rise + 1.0); g.stroke();
      const lx = i % 2 ? o.x : o.x + o.w - 0.9; box(g, lx, y + rise - 0.12, 0.9, 0.12, c.T.steel); box(g, lx, y + rise + 0.95, 0.9, 0.06, c.T.steelLit); box(g, lx + (i % 2 ? 0 : 0.84), y + rise, 0.06, 1.0, c.T.steelLit);
    }
  },
  washing(g, o, c, t) {                                                // a line with clothes on it
    g.strokeStyle = t.dark; g.lineWidth = 0.04; g.beginPath(); g.moveTo(o.x, o.y); g.quadraticCurveTo(o.x + o.w / 2, o.y - 0.5, o.x + o.w, o.y); g.stroke();
    const r = rng(hash(Math.round(o.x * 5), Math.round(o.y * 5), 3));
    for (let x = o.x + 0.4; x < o.x + o.w - 0.8; x += r.range(0.8, 1.2)) { const k = (x - o.x) / o.w, y = o.y - 2 * k * (1 - k), w = r.range(0.45, 0.8), h = r.range(0.6, 1.1); box(g, x, y - h, w, h, r.pick([...c.T.tarp, t.trim, t.trim])); }
  },
  tank(g, o, c, t) {                                                   // a water tank on legs
    const leg = o.leg ?? 0.9;
    for (const dx of [0.2, o.w - 0.35]) box(g, o.x + dx, o.y, 0.15, leg, c.T.steel);
    box(g, o.x + 0.1, o.y + leg * 0.5, o.w - 0.2, 0.08, c.T.steel);
    box(g, o.x, o.y + leg, o.w, o.h - leg - 0.3, mix(c.T.steelLit, t.dark, GUIDE ? 0.3 : 0.6)); poly(g, [[o.x, o.y + o.h - 0.3], [o.x + o.w, o.y + o.h - 0.3], [o.x + o.w / 2, o.y + o.h]], mix(c.T.steel, t.dark, 0.2));
    for (let y = o.y + leg + 0.5; y < o.y + o.h - 0.5; y += 0.8) box(g, o.x, y, o.w, 0.07, t.dark);
    box(g, o.x, o.y + leg, 0.1, o.h - leg - 0.3, c.T.steelLit);
  },
  shelf(g, o, c, t) {                                                  // shelves of salvage
    const r = rng(hash(Math.round(o.x * 3), Math.round(o.y * 3), 5));
    for (let y = o.y; y < o.y + o.h - 0.2; y += 0.9) {
      box(g, o.x, y, o.w, 0.08, t.trim);
      for (let x = o.x + 0.1; x < o.x + o.w - 0.5;) { const w = r.range(0.3, 0.7), h = r.range(0.25, 0.65); box(g, x, y + 0.08, w, h, r.pick([c.T.steel, t.dark, ...c.T.bale.slice(0, 3)])); x += w + r.range(0.05, 0.3); }
    }
    box(g, o.x - 0.06, o.y, 0.06, o.h, t.dark); box(g, o.x + o.w, o.y, 0.06, o.h, t.dark);
  },
  bench(g, o, c, t) { box(g, o.x, o.y + o.h - 0.14, o.w, 0.14, t.trim); for (const dx of [0.1, o.w - 0.24]) box(g, o.x + dx, o.y, 0.14, o.h - 0.14, t.dark); box(g, o.x + 0.3, o.y + o.h, 0.5, 0.35, c.T.steel); box(g, o.x + o.w - 1.1, o.y + o.h, 0.7, 0.2, c.T.col.amber); },
  banner(g, o, c, t) {                                                 // a painted sheet tied across a wall
    const col = GUIDE ? '#c9c4b4' : '#3a3833';
    for (const [dx, dy] of [[0, 0], [o.w, 0], [0, o.h], [o.w, o.h]]) box(g, o.x + dx - 0.05, o.y + dy - 0.3, 0.1, 0.6, t.dark);
    box(g, o.x, o.y, o.w, o.h, col); box(g, o.x, o.y, o.w, c.px * 2, mix(col, '#05060a', 0.4)); box(g, o.x, o.y + o.h - c.px * 2, o.w, c.px * 2, mix(col, '#05060a', 0.4));
    text(g, o.text, o.x + o.w / 2, o.y + o.h * 0.24, o.h * 0.52, o.color ? c.T.col[o.color] : (GUIDE ? '#3a3f4a' : '#0a0b0e'), 'center');
  },
  stencil(g, o, c, t) { text(g, o.text, o.x, o.y, o.h, o.color ? c.T.col[o.color] : mix(t.body, t.trim, 0.8), o.align || 'left'); },
  lamp(g, o, c, t) {                                                   // a caged work lamp on a drop
    box(g, o.x - 0.03, o.y, 0.06, o.drop || 0.6, t.dark); box(g, o.x - 0.22, o.y - 0.14, 0.44, 0.14, c.T.steel); box(g, o.x - 0.15, o.y - 0.3, 0.3, 0.16, c.T.col[o.color || 'amber']);
    c.glow?.(o.x, o.y - 0.25, o.color || 'amber', o.r || 2.4, 0.5);
  },
  // ---- the scrapyard
  press(g, o, c, t) {                                                  // the baling press: a frame, a ram and a bale in its jaws
    box(g, o.x, o.y, o.w, o.h, t.dark); box(g, o.x + 0.3, o.y + 0.3, o.w - 0.6, o.h - 1.4, c.T.black);
    box(g, o.x, o.y + o.h - 1.1, o.w, 1.1, c.T.Y.body); FIT.hazard(g, { x: o.x, y: o.y + o.h - 1.1, w: o.w, h: 0.3 });
    box(g, o.x + o.w * 0.3, o.y + o.h * 0.45, o.w * 0.4, o.h * 0.55 - 1.1, c.T.steelLit); box(g, o.x + 0.5, o.y + o.h * 0.45 - 0.4, o.w - 1, 0.4, c.T.steel);
    bale(g, o.x + o.w / 2 - 1.25, o.y + 0.3, 2.5, 2, rng(77), c);
    for (const dx of [0, o.w - 0.4]) { box(g, o.x + dx, o.y, 0.4, o.h, c.T.Y.dark); box(g, o.x + dx, o.y, 0.08, o.h, c.T.Y.trim); }
  },
  heap(g, o, c, t) {                                                   // a mound of loose scrap against a wall
    const r = rng(hash(Math.round(o.x * 3), Math.round(o.y * 3), 21)), pts = [[o.x, o.y]];
    for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([o.x + o.w * u, o.y + o.h * Math.sin(Math.PI * u) ** 0.7 * r.range(0.75, 1)]); }
    pts.push([o.x + o.w, o.y]); poly(g, pts, mix(t.body, t.dark, 0.4));
    for (let k = 0; k < o.w * 1.6; k++) { const u = r.range(0.05, 0.95), x = o.x + o.w * u, top = o.h * Math.sin(Math.PI * u) ** 0.7 * 0.7, y = o.y + r.range(0, Math.max(0.1, top)), w = r.range(0.3, 0.9); poly(g, [[x, y], [x + w, y + r.range(-0.1, 0.2)], [x + w * 0.8, y + r.range(0.2, 0.5)], [x + 0.1, y + 0.3]], r.pick(c.T.bale)); }
  },
};

// One container home: a ribbed steel box, with a door and lit windows, a hatch, cargo doors or just its markings.
function container(g, x, y, L, h, r, c, p) {
  const T = c.T, col = r.pick(T.cont), dk = mix(col, T.black, 0.45), lt = mix(col, '#ffffff', GUIDE ? 0.25 : 0.1), px = c.px, t = T.T;
  const ok = (fx, fy, fw, fh) => c.fits(fx, fy, fw, fh, 0.06), litP = p.lit ?? 0.6;
  box(g, x, y, L, h - 0.05, col);
  for (let rx = x + 0.34; rx < x + L - 0.25; rx += 0.38) box(g, rx, y + 0.2, px * 1.5, h - 0.48, dk);
  box(g, x, y, L, 0.16, dk); box(g, x, y + h - 0.26, L, 0.21, dk); box(g, x, y + h - 0.09, L, px * 1.5, lt);
  box(g, x, y, 0.16, h - 0.05, dk); box(g, x + L - 0.16, y, 0.16, h - 0.05, dk);
  const win = (wx, w = 1.3) => {
    if (!ok(wx, y + 1.0, w, 1.1)) return;
    const lit = r.chance(litP);
    box(g, wx - 0.08, y + 0.95, w + 0.16, 1.2, dk); box(g, wx, y + 1.03, w, 1.04, lit ? r.pick(T.lit) : T.glass);
    box(g, wx + w / 2 - px, y + 1.03, px * 2, 1.04, dk);
    if (r.chance(0.45)) FIT.tarp(g, { x: wx - 0.2, y: y + 2.15, w: w + 0.4, h: 0.5, n: r.int(0, 4), drop: 0.3 }, c);
  };
  const door = dx => {
    if (!ok(dx, y + 0.16, 1.0, 1.95)) return;
    box(g, dx - 0.08, y + 0.16, 1.16, 2.0, dk); box(g, dx, y + 0.16, 1.0, 1.9, mix(col, T.black, 0.25)); box(g, dx + 0.14, y + 1.2, 0.72, 0.6, r.chance(litP) ? T.col.amber : T.glass); box(g, dx + 0.78, y + 0.95, 0.1, 0.12, lt);
  };
  const kind = r(), long = L > 8;
  if (kind < 0.5) {                                                    // a home
    const flip = r.chance(0.5), a = x + 0.7, b = x + L - 1.7;
    door(flip ? b : a); win(flip ? a + 0.2 : a + 1.9, long ? 1.5 : 1.3);
    if (long) { win(x + 5.2, 1.5); win(x + 8.2, 1.3); }
    if (r.chance(0.4) && ok(x + L - 3.4, y + 0.3, 1.0, 0.7) && !flip) FIT.ac(g, { x: x + L - 3.4, y: y + 0.3, w: 1.0, h: 0.65 }, c, { dark: dk });
  } else if (kind < 0.66 && !long) {                                   // cargo doors, shut
    if (ok(x + 0.5, y + 0.25, L - 1, h - 0.7)) {
      box(g, x + 0.45, y + 0.22, L - 0.9, h - 0.55, mix(col, T.black, 0.18)); box(g, x + L / 2 - px, y + 0.22, px * 2, h - 0.55, dk);
      for (const k of [0.2, 0.38, 0.62, 0.8]) { box(g, x + L * k, y + 0.22, 0.07, h - 0.55, lt); box(g, x + L * k - 0.08, y + h * 0.42, 0.23, 0.12, dk); }
    }
  } else if (kind < 0.8) {                                             // a hatch with a counter: someone sells from it
    const w = Math.min(L - 2.2, 4.2), hx = x + (L - w) / 2;
    if (ok(hx, y + 0.9, w, 1.5)) {
      box(g, hx - 0.1, y + 0.85, w + 0.2, 1.45, dk); box(g, hx, y + 0.95, w, 1.25, T.col.amber); box(g, hx - 0.25, y + 0.82, w + 0.5, 0.13, lt);
      for (let k = 1; k < 4; k++) box(g, hx + w * k / 4 - 0.12, y + 0.95, 0.24, r.range(0.3, 0.6), dk);
      FIT.tarp(g, { x: hx - 0.3, y: y + 2.2, w: w + 0.6, h: 0.55, n: r.int(0, 4) }, c);
    }
  } else if (ok(x + 0.8, y + 0.9, 4, 1.3)) {                           // bare, with its old markings
    text(g, r.pick(['RLY', 'TRK', 'HCU', 'NODE', 'MSK']) + ' ' + r.int(100, 999), x + 0.8, y + 1.5, 0.55, lt); box(g, x + 0.8, y + 0.9, 1.6, 0.1, lt);
  }
}

// One bale of crushed metal: a strapped block, with now and then something you can still name in it.
function bale(g, x, y, w, h, r, c) {
  const T = c.T, col = r.pick(T.bale), dk = mix(col, T.black, 0.5), lt = mix(col, '#ffffff', GUIDE ? 0.2 : 0.08);
  box(g, x + 0.04, y + 0.04, w - 0.08, h - 0.08, col);
  for (let k = 0; k < 5; k++) {
    const fx = x + r.range(0.1, w - 1.0), fy = y + r.range(0.1, h - 0.8), fw = r.range(0.4, 0.9), fh = r.range(0.3, 0.7);
    poly(g, [[fx, fy], [fx + fw, fy + r.range(-0.1, 0.15)], [fx + fw * r.range(0.6, 1), fy + fh], [fx + r.range(0, 0.2), fy + fh * r.range(0.7, 1)]], k % 2 ? dk : lt);
  }
  const k = r();
  if (k < 0.14) { g.beginPath(); g.arc(x + w * 0.5, y + h * 0.5, 0.42, 0, 7); g.fillStyle = T.black; g.fill(); g.beginPath(); g.arc(x + w * 0.5, y + h * 0.5, 0.2, 0, 7); g.fillStyle = T.steelLit; g.fill(); }
  else if (k < 0.26) box(g, x + w * 0.25, y + h * 0.4, w * 0.4, h * 0.28, T.glass);
  for (const sx of [0.27, 0.73]) box(g, x + w * sx - 0.04, y + 0.04, 0.08, h - 0.08, T.steel);
  box(g, x + 0.04, y + h - 0.1, w - 0.08, c.px * 1.5, lt);
}

// One dead transit car, on its side of a stack.
function hulk(g, x, y, L, h, r, c) {
  const T = c.T, col = r.pick(T.hulk), dk = mix(col, T.black, 0.5), lt = mix(col, '#ffffff', GUIDE ? 0.2 : 0.08);
  poly(g, [[x + 0.15, y + 0.3], [x + L - 0.15, y + 0.3], [x + L, y + 0.8], [x + L, y + h - 0.55], [x + L - 0.45, y + h - 0.1], [x + 0.45, y + h - 0.1], [x, y + h - 0.55], [x, y + 0.8]], col);
  box(g, x + 0.5, y + 0.06, L - 1, 0.26, dk); box(g, x + 0.15, y + 1.0, L - 0.3, 0.13, r.chance(0.5) ? T.col.accent : dk);
  for (let wx = x + 0.7; wx < x + L - 1.6; wx += 1.45) box(g, wx, y + 1.4, 1.1, 0.85, r.chance(0.3) ? T.black : T.glass);
  for (const k of [0.28, 0.72]) { box(g, x + L * k - 0.9, y + 0.34, 1.8, h - 0.75, mix(col, T.black, 0.25)); box(g, x + L * k - c.px, y + 0.34, c.px * 2, h - 0.75, dk); }
  box(g, x + 0.45, y + h - 0.2, L - 0.9, c.px * 1.5, lt);
  if (r.chance(0.5)) text(g, String(r.int(2, 5)) + String(r.int(10, 99)), x + 0.5, y + 0.5, 0.36, lt);
}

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
  // The street's own deck, seen edge on: girder web, drains, and the cable trunk slung along it. With `style` it is
  // another slab seen edge on: a roof ('R').
  deck(g, p, c) {
    const t = c.T[p.style || 'D'], [X0, Y0, X1, Y1] = c.view, top = p.rect[3];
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
  // Plain solid ground: a quiet dark mass with a lit edge along every top you can stand on. Nothing on it competes
  // with the floors; the picture of the place is behind the air.
  mass(g, p, c) {
    const [X0, Y0, X1, Y1] = c.view, body = GUIDE ? '#1b202b' : '#07090d', line = GUIDE ? '#262d3b' : '#0c1016', rim = GUIDE ? '#eaf4ff' : '#9fb4cc', edge = GUIDE ? '#3d4759' : '#18202c';
    box(g, X0, Y0, X1 - X0, Y1 - Y0, body);
    for (let y = Math.floor(Y0 / 3) * 3; y < Y1; y += 3) box(g, X0, y, X1 - X0, c.px * 1.5, line);       // the faintest courses
    for (let y = Math.floor(Y0); y < Y1; y++) for (let x = Math.floor(X0); x < X1; x++) {
      if (!c.solid(x, y)) continue;
      if (!c.solid(x - 1, y)) box(g, x, y, 0.07, 1, edge);
      if (!c.solid(x + 1, y)) box(g, x + 0.93, y, 0.07, 1, edge);
      if (!c.solid(x, y - 1)) box(g, x, y, 1, 0.07, edge);
      if (!c.solid(x, y + 1)) { box(g, x, y + 0.72, 1, 0.28, mix(body, rim, 0.22)); box(g, x, y + 0.86, 1, 0.14, rim); }
    }
    fittings(g, p.fit, c, c.T.T);
  },
  // A stack of container homes, `ch` tiles a row from `base`. Each row is cut into containers of two lengths.
  containers(g, p, c) {
    const [X0, Y0, X1, Y1] = c.view, base = p.base ?? p.rect[1], ch = p.ch || 3, seed = p.seed || 1;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, c.T.black);
    for (let n = Math.floor((Y0 - base) / ch); base + n * ch < Y1; n++) {
      const rr = rng(hash(n, seed, 17));
      for (let x = Math.max(p.rect[0], -26) - rr.range(0, 6); x < X1;) {  // always from the same place, whatever the view
        const r = rng(hash(Math.round(x * 8), n, seed)), L = r.chance(0.35) ? 12.2 : 6.1, gap = r.chance(0.2) ? r.range(0.3, 0.9) : 0.06;
        if (x + L > X0) container(g, x, base + n * ch, L, ch, r, c, p);
        x += L + gap;
      }
    }
    fittings(g, p.fit, c, c.T.T);
  },
  // A steel truss carrying sheet roofing: the frame the town hangs in. Chords `depth` apart from the part's bottom edge.
  frame(g, p, c) {
    const t = c.T[p.style || 'T'], [X0, Y0, X1, Y1] = c.view, y0 = p.at ?? p.rect[1], bay = p.bay || 3, d = p.depth || 3;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, mix(t.body, t.dark, 0.6));
    for (let x = Math.ceil(X0 * 2) / 2; x < X1; x += 0.5) box(g, x, Y0, c.px * 1.5, Y1 - Y0, t.dark);
    g.strokeStyle = t.body; g.lineWidth = 0.24; g.lineJoin = 'miter';
    for (let x = Math.floor(X0 / bay) * bay; x < X1; x += bay) {
      g.beginPath(); g.moveTo(x, y0 + 0.2); g.lineTo(x + bay / 2, y0 + d - 0.2); g.lineTo(x + bay, y0 + 0.2); g.stroke();
      box(g, x - 0.12, y0, 0.24, d, t.body);
    }
    for (const y of [y0, y0 + d - 0.32]) { box(g, X0, y, X1 - X0, 0.32, t.body); box(g, X0, y + 0.32, X1 - X0, c.px * 1.5, t.trim); }
    fittings(g, p.fit, c, t);
  },
  // A loose steel plate or beam: a walkway, a lintel.
  steel(g, p, c) {
    const t = c.T[p.style || 'T'], [X0, Y0, X1, Y1] = c.view;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body); box(g, X0, p.rect[3] - 0.14, X1 - X0, 0.14, t.trim); box(g, X0, p.rect[1], X1 - X0, 0.2, t.dark);
    for (let x = Math.ceil(X0 * 2) / 2 + 0.2; x < X1; x += 0.5) box(g, x, p.rect[1] + 0.4, 0.08, 0.08, t.trim);
    fittings(g, p.fit, c, t);
  },
  // A wall of crushed-metal bales, laid like bricks.
  bales(g, p, c) {
    const [X0, Y0, X1, Y1] = c.view, base = p.base ?? p.rect[1], bh = p.bh || 2, bw = p.bw || 2.5, seed = p.seed || 1;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, c.T.black);
    for (let n = Math.floor((Y0 - base) / bh); base + n * bh < Y1; n++) {
      const off = (hash(n, seed) % 100) / 100 * bw - bw;
      for (let m = Math.floor((X0 - off) / bw) - 1; off + m * bw < X1; m++) bale(g, off + m * bw, base + n * bh, bw, bh, rng(hash(m, n, seed)), c);
    }
    fittings(g, p.fit, c, c.T.G);
  },
  // Dead transit cars stacked like logs, `ch` tiles a row.
  hulks(g, p, c) {
    const [X0, Y0, X1, Y1] = c.view, base = p.base ?? p.rect[1], ch = p.ch || 3, L = p.len || 13, seed = p.seed || 1;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, c.T.black);
    for (let n = Math.floor((Y0 - base) / ch); base + n * ch < Y1; n++) {
      const off = (hash(n, seed) % 100) / 100 * L - L;
      for (let m = Math.floor((X0 - off) / (L + 0.3)) - 1; off + m * (L + 0.3) < X1; m++) hulk(g, off + m * (L + 0.3), base + n * ch, L, ch, rng(hash(m, n, seed)), c);
    }
    fittings(g, p.fit, c, c.T.G);
  },
  // The yard floor seen in section: packed dirt with scrap trodden into it.
  ground(g, p, c) {
    const t = c.T[p.style || 'G'], [X0, Y0, X1, Y1] = c.view;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, t.body);
    for (let y = Math.floor(Y0); y < Y1; y++) for (let x = Math.floor(X0); x < X1; x++) {
      const r = rng(hash(x, y, 31));
      if (r.chance(0.5)) box(g, x + r.range(0, 0.5), y + r.range(0.1, 0.8), r.range(0.3, 0.9), c.px * 1.5, t.dark);
      if (r.chance(0.16)) { const bx = x + r.range(0, 0.5), by = y + r.range(0.1, 0.6); poly(g, [[bx, by], [bx + 0.5, by + 0.05], [bx + 0.4, by + 0.3], [bx + 0.05, by + 0.22]], r.pick(c.T.bale)); }
    }
    fittings(g, p.fit, c, t);
  },
  // A gantry crane's girder: a yellow lattice box with a rail under it for the trolley.
  crane(g, p, c) {
    const t = c.T.Y, [X0, Y0, X1, Y1] = c.view, y0 = p.at ?? p.rect[1], d = p.depth || 3;
    box(g, X0, Y0, X1 - X0, Y1 - Y0, mix(t.body, t.dark, 0.35));
    for (let x = Math.ceil(X0 / 4) * 4; x < X1; x += 4) box(g, x, Y0, c.px * 1.5, Y1 - Y0, t.dark);
    g.strokeStyle = t.dark; g.lineWidth = 0.28;
    for (let x = Math.floor(X0 / d) * d; x < X1; x += d) { g.beginPath(); g.moveTo(x, y0 + 0.4); g.lineTo(x + d, y0 + d - 0.3); g.moveTo(x + d, y0 + 0.4); g.lineTo(x, y0 + d - 0.3); g.stroke(); box(g, x - 0.1, y0, 0.2, d, t.dark); }
    for (const y of [y0, y0 + d - 0.36]) { box(g, X0, y, X1 - X0, 0.36, t.body); box(g, X0, y + 0.36, X1 - X0, c.px * 1.5, t.trim); }
    FIT.hazard(g, { x: Math.floor(X0 / 0.72) * 0.72 - 0.72, y: y0, w: X1 - X0 + 1.44, h: 0.36 });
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
      KIND[p.kind](g, p, { T, pal, px, fits, view, id, solid: S });
    }
    g.restore();
  });
}

// ---------- interiors: the back walls ----------

// Each interior becomes one picture at depth z. `rect` is the wall itself (without one, the box round its `cells`);
// `over` grows the picture past the wall's ends (see RoomScene: a paint guide needs that, the game does not).
// `glow(x, y, colour, r, a)` is called for each fitting that gives light. `bounds` is the room with a margin.
// With `view` = { ex, ey, kx, k } the picture is for a still seen from that eye (RoomScene.place, the soft kind):
// the wall is then drawn exactly where its own `cells` show it, so two walls side by side never cross, and none
// stops short of the opening it stands behind.
export function buildInteriors(scene, pal, interiors, z, glow, { bounds = [-4, -4, 124, 84], view = null } = {}) {
  const T = tones(pal), clamp = ([x0, y0, x1, y1]) => [Math.max(x0, bounds[0]), Math.max(y0, bounds[1]), Math.min(x1, bounds[2]), Math.min(y1, bounds[3])];
  const box4 = list => [Math.min(...list.map(r => r[0])), Math.min(...list.map(r => r[1])), Math.max(...list.map(r => r[2])), Math.max(...list.map(r => r[3]))];
  return (interiors || []).map((it, i) => {
    const cells = (it.cells || []).map(clamp), rect = it.rect || box4(cells);
    // where each run of cells falls on the wall, seen from the eye
    const seen = view && cells.map(([x0, y0, x1, y1]) => [view.ex + (x0 - view.ex) / view.kx, view.ey + (y0 - view.ey) / view.k, view.ex + (x1 - view.ex) / view.kx, view.ey + (y1 - view.ey) / view.k]);
    const o = it.over || [0, 0, 0, 0], full = seen ? box4(seen).map((v, k) => k < 2 ? Math.floor(v) : Math.ceil(v)) : [rect[0] - o[0], rect[1] - o[1], rect[2] + o[2], rect[3] + o[3]];
    const L = layer(`interior_${i}`, full, TILE * f(z)), g = L.g;
    const c = { T, pal, px: L.px, glow: glow && ((x, y, col, r, a) => glow(x, y, T.col[col] || col, r, a, { ...it, rect })) };
    if (seen) { g.beginPath(); for (const [x0, y0, x1, y1] of seen) g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); }
    for (const zn of it.zones) {
      const t = T[zn.style], [x0, y0, x1, y1] = zn.rect || full;
      g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
      box(g, x0, y0, x1 - x0, y1 - y0, t.body);
      if (zn.tiles) { for (let x = Math.ceil(x0 / zn.tiles) * zn.tiles; x < x1; x += zn.tiles) box(g, x, y0, L.px, y1 - y0, t.dark); for (let y = Math.ceil(y0 / zn.tiles) * zn.tiles; y < y1; y += zn.tiles) box(g, x0, y, x1 - x0, L.px, t.dark); }
      if (zn.ribs) for (let x = Math.ceil(x0 / zn.ribs) * zn.ribs; x < x1; x += zn.ribs) box(g, x, y0, L.px * 1.5, y1 - y0, t.dark);
      if (zn.courses) for (let y = zn.courses[0]; y < y1; y += zn.courses[1]) { box(g, x0, y - 0.1, x1 - x0, 0.1, t.trim); box(g, x0, y - 0.17, x1 - x0, 0.07, t.dark); }
      if (zn.dado) { box(g, x0, y0, x1 - x0, zn.dado - y0, mix(t.body, t.dark, 0.45)); box(g, x0, zn.dado, x1 - x0, 0.08, t.trim); }
      fittings(g, zn.fit, c, t);
      g.restore();
    }
    return { key: addTexture(scene, L), rect, full, z, local: true };
  });
}

// For the paint tools: which air cells have a back wall behind them.
const within = (rects, x, y) => (rects || []).some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);
export function insideCells(interiors, x, y) { return (interiors || []).some(it => within(it.cells, x, y)); }
// Under a roof: inside a building, and not in a part of it that is open to the sky (`open`, a lightwell). No rain falls here.
export function roofedCells(interiors, x, y) { return (interiors || []).some(it => within(it.cells, x, y) && !within(it.open, x, y)); }

