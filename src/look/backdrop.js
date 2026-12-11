// The city behind the room: three rigid bands, each at one depth, drawn in the same tile space as the room.
// A band is one picture, so it is also the unit that gets painted later.
import { TILE, VIEW_TW, VIEW_TH, APRON, f, GUIDE } from '../config.js';
import { layer, addTexture, box, poly, text, hazeAt } from './draw.js';
import { mix } from './palette.js';
import { rng } from '../rng.js';

// The part of the world a camera roaming this room can ever see at depth z. With `eye` it is the part seen in a still
// picture of the whole room from that one point (a paint guide).
export function visibleRect(room, z, pad = 1, eye = null) {
  const k = f(z), hx = VIEW_TW / 2, hy = VIEW_TH / 2;
  if (eye) return [eye[0] + (-2 - eye[0]) / k - pad, eye[1] + (-2 - eye[1]) / k - pad, eye[0] + (room.w + 2 - eye[0]) / k + pad, eye[1] + (room.h + 2 - eye[1]) / k + pad];
  return [hx - hx / k - pad, hy - APRON - hy / k - pad, room.w - hx + hx / k + pad, room.h - hy + hy / k + pad];
}

// The near band is the street wall: the building fronts on the far side of the street. They stand on the ground at
// STREET_Z, which is also where the street's far pavement ends.
export const STREET_Z = 8;
export const BANDS = [
  { id: 'far', z: 60, seed: 11 },
  { id: 'mid', z: 28, seed: 23 },
  { id: 'near', z: STREET_Z, seed: 53 },
];

// `ground` is the height of the street the buildings stand on. `kinds` names what each band shows, for a place that
// is not the city's streets: { far, mid, near } with a painter's name from PAINTERS each; a missing one is the city's.
export function buildBackdrop(scene, room, pal, ground = 0, eye = null, kinds = {}) {
  const out = [];
  for (const band of BANDS) {
    const b = { ...band, z: kinds?.z?.[band.id] ?? band.z };          // a place can pull a band nearer or push it back
    const rect = visibleRect(room, b.z, 1, eye).map((v, i) => i < 2 ? Math.floor(v) : Math.ceil(v));
    if (b.id === 'near') rect[1] = Math.max(rect[1], ground - 1);     // nothing to paint under the street
    const L = layer(`band_${b.id}`, rect, TILE * f(b.z));
    const lights = [];
    (PAINTERS[kinds?.[b.id]] || { far: drawFar, mid: drawMid, near: drawNear }[b.id])(L, rect, pal, rng(b.seed), lights, b.z, ground, kinds || {});
    out.push({ ...b, rect, key: addTexture(scene, L), lights });
  }
  return out;
}

function windows(L, r, x, w, bottom, top, o) {
  const { g, px } = L, snap = v => Math.max(px, Math.round(v / px) * px);
  const cw = snap(o.cell), ch = snap(o.cellH), ww = snap(o.cell * 0.5), wh = snap(o.cellH * 0.45);
  for (let y = top - ch * 1.4; y > bottom; y -= ch) {
    const rowLit = o.lit * (r.chance(0.2) ? 2.6 : r.chance(0.3) ? 0.2 : 1);
    for (let wx = x + cw * 0.6; wx + ww < x + w - cw * 0.4; wx += cw) {
      if (r.chance(rowLit)) { g.fillStyle = r.pick(o.litCols); g.fillRect(wx, y, ww, wh); }
      else if (r.chance(0.55)) { g.fillStyle = o.win; g.fillRect(wx, y, ww, wh); }
    }
  }
}

function drawFar(L, [x0, y0, x1], pal, r, lights, z) {
  const { g, px } = L, hz = hazeAt(z);
  const lit = [mix(pal.amber, pal.haze, 0.45), mix(pal.amber, pal.haze, 0.55), mix(pal.cold, pal.haze, 0.55)];
  for (let x = x0 - 5; x < x1;) {
    const w = r.range(10, 26), top = r.chance(0.18) ? r.range(30, 46) : r.range(6, 28);
    const body = mix(pal.far, pal.haze, (GUIDE ? 0 : 0.25) + r.range(0, 0.25));
    box(g, x, y0, w, top - y0, body);
    box(g, x, y0, px, top - y0, mix(body, pal.haze, 0.5));
    if (r.chance(0.5)) box(g, x + w * 0.3, top, w * 0.4, r.range(1, 3), body);
    if (r.chance(0.4)) { const ax = x + r.range(0.2, 0.8) * w; box(g, ax, top, px, r.range(3, 8), body); lights.push({ x: ax, y: top + 4, z, color: pal.red, r: 2.2, a: 0.9, blink: r.range(900, 1700) }); }
    windows(L, r, x, w, y0, top, { cell: 0.75, cellH: 1.0, lit: 0.1, litCols: lit, win: mix(body, pal.haze, 0.3) });
    if (r.chance(0.22)) { const sx = x + r.range(0.15, 0.7) * w; box(g, sx, top - r.range(8, 16), px * 2, 6, mix(pal.accent, pal.haze, 0.35)); lights.push({ x: sx, y: top - 9, z, color: pal.accent, r: 5, a: 0.35 }); }
    x += w + r.range(-2, 5);
  }
}

function drawMid(L, [x0, y0, x1], pal, r, lights, z) {
  const { g, px } = L;
  const lit = [pal.amber, mix(pal.amber, pal.haze, 0.3), mix(pal.amberDeep, pal.haze, 0.2), mix(pal.cold, pal.haze, 0.35)];
  for (let x = x0 - 4; x < x1;) {
    const w = r.range(7, 16), top = r.chance(0.15) ? r.range(19, 26) : r.range(4, 17);
    const body = mix(pal.mid, pal.haze, (GUIDE ? 0 : 0.16) + r.range(0, 0.14));
    box(g, x, y0, w, top - y0, body);
    box(g, x, y0, px, top - y0, mix(body, pal.haze, 0.6));
    box(g, x, top - px, w, px, mix(body, pal.haze, 0.45));
    if (r.chance(0.6)) { const bw = r.range(1.5, 4); box(g, x + r.range(0.5, w - bw - 0.5), top, bw, r.range(0.6, 1.6), body); }
    if (r.chance(0.35)) box(g, x + r.range(0.5, w - 0.5), top, px, r.range(2, 5), body);
    windows(L, r, x, w, y0, top, { cell: 0.6, cellH: 0.85, lit: 0.13, litCols: lit, win: mix(body, pal.haze, 0.22) });
    if (r.chance(0.3)) {                                              // a lit sign on the face
      const sw = r.range(2.5, 5), sh = r.range(1.2, 2.2), sx = x + r.range(0.5, Math.max(0.6, w - sw - 0.5)), sy = top - r.range(3, 7);
      const col = r.chance(0.5) ? pal.accent : r.chance(0.5) ? pal.amberDeep : pal.red;
      box(g, sx, sy, sw, sh, '#05070b'); g.strokeStyle = col; g.lineWidth = px * 1.5; g.strokeRect(sx + px * 2, sy + px * 2, sw - px * 4, sh - px * 4);
      for (let k = 0; k < 3; k++) box(g, sx + sw * 0.18 + k * sw * 0.22, sy + sh * 0.3, sw * 0.14, sh * 0.4, col);
      lights.push({ x: sx + sw / 2, y: sy + sh / 2, z, color: col, r: 5.5, a: 0.5 });
    }
    x += w + r.range(-1, 4);
  }
}

// Building fronts seen straight on, from the pavement up. Doors, shutters and shop windows sit at street level, signs
// hang on the fronts, and the gaps between buildings are alleys closed by a wall, with the city showing above it.
function drawNear(L, [x0, y0, x1], pal, r, lights, z, G) {
  const { g, px } = L;
  const lit = [pal.amber, pal.amberDeep, mix(pal.cold, pal.haze, 0.2)];
  const words = ['NODE', 'RELAY', 'TRUNK', 'LINK', 'CELL', 'DATA', 'REPAIR', 'NOODLE', 'PAWN', 'HOTEL', '24H'];
  const sign = (sx, sy, sw, sh, col) => {
    box(g, sx, sy, sw, sh, '#05070b'); g.strokeStyle = col; g.lineWidth = px * 1.5; g.strokeRect(sx + px * 2, sy + px * 2, sw - px * 4, sh - px * 4);
    lights.push({ x: sx + sw / 2, y: sy + sh / 2, z, color: col, r: 4.4, a: 0.5 });
  };
  box(g, x0, y0, x1 - x0, G - y0, pal.dark);                                  // the ground the buildings stand in
  for (let x = -12; x < x1;) {                                               // always from the same place, whatever the view
    const w = r.range(7.5, 13), kind = r.chance(0.22) ? 'low' : r.chance(0.45) ? 'mid' : 'tall';
    const top = G + (kind === 'low' ? r.range(4.8, 6.2) : kind === 'mid' ? r.range(8.5, 12.5) : r.range(14, 24));
    const body = mix(pal.near, pal.haze, (GUIDE ? 0 : 0.1) + r.range(0, 0.1));
    const trim = mix(body, pal.haze, 0.5), plinth = mix(body, pal.dark, GUIDE ? 0.3 : 0.4), gf = kind === 'low' ? top - G - 0.5 : 3.5;
    box(g, x, G, w, top - G, body);
    box(g, x, top - px * 2, w, px * 2, trim);                                 // wet parapet catching light
    box(g, x, G, px * 1.5, top - G, mix(body, pal.haze, 0.3));
    box(g, x, G, w, gf, plinth); box(g, x, G + gf, w, px * 2, trim);          // ground floor and the course above it
    // ground floor: a row of bays, each a door, a shop window or a shutter
    for (let bx = x + 0.5; bx < x + w - 1.7;) {
      const t = r(), left = x + w - 0.5 - bx;
      if (t < 0.3) {
        box(g, bx, G, 1.3, 2.35, pal.dark); box(g, bx + 0.12, G, 1.06, 2.22, mix(pal.steel, pal.dark, 0.45));
        box(g, bx + 0.72, G + 1.05, 0.14, 0.14, trim);
        box(g, bx + 0.2, G + 2.45, 0.9, 0.2, pal.amber);                      // lamp over the door
        lights.push({ x: bx + 0.65, y: G + 2.5, z, color: pal.amber, r: 2.0, a: 0.5 });
        bx += 1.3 + r.range(0.5, 1.0);
      } else if (t < 0.64 && left >= 3.0) {
        const ww = Math.min(left, r.range(2.6, 3.8)), col = r.pick(lit);
        box(g, bx, G + 0.5, ww, 1.85, pal.dark); box(g, bx + 0.1, G + 0.6, ww - 0.2, 1.65, col);
        for (let k = 1; k < 3; k++) box(g, bx + ww * k / 3 - px, G + 0.6, px * 2, 1.65, pal.dark);
        if (r.chance(0.65)) poly(g, [[bx - 0.2, G + 2.95], [bx + ww + 0.2, G + 2.95], [bx + ww + 0.35, G + 2.5], [bx - 0.35, G + 2.5]], mix(r.chance(0.5) ? pal.red : pal.accent, pal.dark, 0.6));
        lights.push({ x: bx + ww / 2, y: G + 1.4, z, color: col, r: 3.4, a: 0.42 });
        bx += ww + r.range(0.5, 0.9);
      } else if (left >= 2.6) {
        const sw = Math.min(left, r.range(2.4, 3.3)), sh = Math.min(gf - 0.5, 2.8);
        box(g, bx, G, sw, sh, pal.steel);
        for (let yy = G + 0.25; yy < G + sh - 0.05; yy += 0.25) box(g, bx, yy, sw, px, pal.dark);
        box(g, bx - 0.08, G + sh, sw + 0.16, 0.2, mix(pal.steel, pal.dark, 0.4));
        bx += sw + r.range(0.5, 0.9);
      } else bx += 0.9;
    }
    if (kind !== 'low' && r.chance(0.65)) {                                   // sign board over the ground floor
      const sw = Math.min(w - 1.2, r.range(3.6, 6)), sx = x + r.range(0.6, w - sw - 0.6), col = r.chance(0.6) ? pal.accent : r.chance(0.5) ? pal.amberDeep : pal.red;
      sign(sx, G + gf + 0.3, sw, 1.1, col);
      text(g, r.pick(words), sx + sw / 2, G + gf + 0.58, 0.54, col, 'center');
    }
    if (kind !== 'low') windows(L, r, x + 0.2, w - 0.4, G + gf + 1.7, top - 0.5, { cell: 1.15, cellH: 1.55, lit: 0.11, litCols: lit, win: mix(body, pal.haze, 0.16) });
    if (kind !== 'low' && r.chance(0.5)) {                                    // blade sign down the front
      const word = r.pick(words.filter(s => s.length <= 5)), sh = word.length * 0.95 + 0.35, sx = r.chance(0.5) ? x + 0.45 : x + w - 1.45;
      const sy = Math.min(top - sh - 0.8, G + gf + r.range(2.0, 3.6)), col = r.chance(0.5) ? pal.accent : pal.red;
      sign(sx, sy, 1.0, sh, col);
      [...word].forEach((ch, i) => text(g, ch, sx + 0.5, sy + sh - 0.95 * (i + 1) + 0.02, 0.6, col, 'center'));
    }
    if (r.chance(0.5)) box(g, x + r.range(0.8, w - 0.8), G, px * 2.5, top - G - 0.3, mix(body, pal.haze, 0.32));   // drainpipe
    if (kind !== 'low') for (let k = 0; k < 3; k++) if (r.chance(0.45)) {     // boxes on brackets
      const ax = x + r.range(0.8, w - 1.7), ay = G + gf + r.range(1.3, Math.max(1.4, top - G - gf - 2.2));
      box(g, ax, ay, 0.85, 0.5, pal.steel); box(g, ax, ay + 0.5, 0.85, px * 1.5, trim);
    }
    // roof clutter: tank, vents, mast
    if (r.chance(0.55)) { const tx = x + r.range(0.5, w - 2.5); box(g, tx, top, 1.8, 1.5, body); box(g, tx - 0.1, top + 1.5, 2.0, 0.2, body); }
    if (r.chance(0.6)) { const vx = x + r.range(0.5, w - 1.5); box(g, vx, top, 1.1, 0.6, body); box(g, vx + 0.1, top + 0.6, 0.9, px * 2, trim); }
    if (r.chance(0.35)) { const mx = x + r.range(0.5, w - 0.5), mh = r.range(3, 6); box(g, mx, top, px * 2, mh, body); box(g, mx - 0.5, top + mh * 0.7, 1, px * 2, body); lights.push({ x: mx, y: top + mh, z, color: pal.red, r: 1.6, a: 0.9, blink: r.range(700, 1300) }); }
    if (kind === 'low' && r.chance(0.7)) {                                    // a low shed carries a billboard on legs
      const bw = Math.min(w, r.range(4, 6.5)), bh = r.range(1.8, 2.5), bxx = x + r.range(0, Math.max(0.1, w - bw)), by = top + r.range(1.0, 1.8);
      box(g, bxx + 0.6, top, px * 3, by - top, body); box(g, bxx + bw - 0.8, top, px * 3, by - top, body);
      sign(bxx, by, bw, bh, pal.accent);
      text(g, r.pick(words), bxx + bw / 2, by + bh * 0.3, bh * 0.42, pal.accent, 'center');
    }
    // next: straight on to a neighbour, or an alley closed by a wall with a gate
    if (r.chance(0.42)) { x += w + px * 2; continue; }
    const gap = r.range(2.8, 4.8), wh = r.range(2.5, 3.3), wall = mix(pal.near, pal.dark, GUIDE ? 0.15 : 0.3);
    box(g, x + w, G, gap, wh, wall); box(g, x + w, G + wh - px * 2, gap, px * 2, trim);
    if (r.chance(0.6)) { const gw = gap * 0.5, gx = x + w + gap * 0.25; box(g, gx, G, gw, wh - 0.45, pal.steel); for (let k = 1; k < 5; k++) box(g, gx + gw * k / 5, G, px * 1.5, wh - 0.45, pal.dark); }
    x += w + gap;
  }
}

// ---------- Relay Town: container homes across the lane, and the relay mast over the roofs ----------

const dim = (list, pal, k) => list.map(h => mix(h, pal.near, k));
const CONT = ['#8c5348', '#3f7773', '#a5843f', '#4f6789', '#9d9a8e', '#5d7a55', '#7a5a80'];

// `o.clear` = [x0, x1] keeps the stacks low there, so what stands behind them is seen.
function drawShanty(L, [x0, y0, x1], pal, r, lights, z, G, o) {
  const { g, px } = L, cols = dim(CONT, pal, GUIDE ? 0.35 : 0.82), lit = [pal.amber, pal.amber, pal.amberDeep, mix(pal.cold, pal.haze, 0.2)];
  const steel = mix(pal.steel, pal.near, 0.3);
  box(g, x0, y0, x1 - x0, G - y0, pal.dark);
  let last = null;
  for (let x = -34; x < x1;) {                                               // always from the same place, whatever the view
    const w = r.chance(0.4) ? 12.2 : 6.1, tall = o.rows ? r.int(o.rows[0], o.rows[1]) : r.chance(0.25) ? r.int(7, 11) : r.int(2, 6), low = o.clear && x + w > o.clear[0] && x < o.clear[1];
    const rows = low ? Math.min(tall, 2) : tall, top = G + rows * 3;
    for (let n = 0; n < rows; n++) {
      const y = G + n * 3, col = r.pick(cols), dk = mix(col, pal.dark, 0.5), bx = x + (n ? r.range(-0.5, 0.5) : 0);
      box(g, bx, y, w, 2.95, col); box(g, bx, y, w, 0.16, dk); box(g, bx, y + 2.72, w, 0.2, dk); box(g, bx, y + 2.9, w, px * 1.5, mix(col, pal.haze, 0.5));
      if (!o.simple) for (let rx = bx + 0.4; rx < bx + w - 0.2; rx += 0.48) box(g, rx, y + 0.2, px, 2.5, dk);
      const k = r();
      if (o.simple) {                                                        // big flat boxes, and now and then one lit window
        if (k < 0.3) { const wx = bx + r.range(1, w - 3.2); box(g, wx, y + 0.8, 2.0, 1.4, r.pick(lit)); lights.push({ x: wx + 1, y: y + 1.5, z, color: pal.amber, r: 2.6, a: 0.4 }); }
        continue;
      }
      if (k < 0.62) {                                                        // someone lives here
        const dx = r.chance(0.5) ? bx + 0.7 : bx + w - 1.7, on = r.chance(0.65), col2 = r.pick(lit);
        box(g, dx, y + 0.16, 1.0, 1.9, dk); box(g, dx + 0.15, y + 1.2, 0.7, 0.6, on ? col2 : pal.win);
        for (let wx = bx + 2.2; wx < bx + w - 2.6; wx += 3.1) {
          const won = r.chance(0.6);
          box(g, wx - 0.08, y + 0.95, 1.5, 1.2, dk); box(g, wx, y + 1.03, 1.34, 1.04, won ? r.pick(lit) : pal.win);
          if (won) lights.push({ x: wx + 0.67, y: y + 1.5, z, color: pal.amber, r: 2.2, a: 0.4 });
          if (r.chance(0.4)) poly(g, [[wx - 0.25, y + 2.6], [wx + 1.6, y + 2.6], [wx + 1.85, y + 2.2], [wx - 0.5, y + 2.2]], mix(r.pick(['#c2674a', '#4f8f9a', '#c9a24a']), pal.near, GUIDE ? 0.3 : 0.75));
        }
      } else if (k < 0.8) { box(g, bx + 0.5, y + 0.24, w - 1, 2.4, mix(col, pal.dark, 0.2)); for (const q of [0.25, 0.5, 0.75]) box(g, bx + w * q, y + 0.24, px * 1.5, 2.4, dk); }
    }
    // on the roof: a tank, a dish, an aerial, a sheet on poles
    const t = o.simple ? 0.2 + r() : r();
    if (t < 0.3) { box(g, x + 1, top, 0.14, 1); box(g, x + 2.7, top, 0.14, 1); box(g, x + 0.8, top + 1, 2.3, 2.1, steel); poly(g, [[x + 0.8, top + 3.1], [x + 3.1, top + 3.1], [x + 1.95, top + 3.6]], steel); }
    else if (t < 0.5) { box(g, x + 2, top, px * 2, r.range(3, 6), steel); box(g, x + 1.4, top + 2.4, 1.3, px * 2, steel); lights.push({ x: x + 2, y: top + 4, z, color: pal.red, r: 1.4, a: 0.8, blink: r.range(800, 1400) }); }
    else if (t < 0.7) { box(g, x + 0.3, top, 0.1, 2.2, steel); box(g, x + w - 0.5, top, 0.1, 1.7, steel); poly(g, [[x + 0.1, top + 2.3], [x + w - 0.2, top + 1.8], [x + w - 0.2, top + 1.6], [x + 0.1, top + 2.1]], mix('#c9a24a', pal.near, GUIDE ? 0.3 : 0.75)); }
    if (last && r.chance(o.simple ? 0.25 : 0.7)) {                                             // a string of bulbs across to the last stack
      const ax = last.x, ay = Math.min(last.top, top) - r.range(0.3, 2.5), bx2 = x + 0.5, sag = r.range(0.6, 1.4);
      for (let i = 0; i <= 14; i++) { const u = i / 14, qx = ax + (bx2 - ax) * u, qy = ay - sag * 4 * u * (1 - u); box(g, qx, qy, (bx2 - ax) / 14 + px, px * 1.5, pal.dark); if (i % 2) box(g, qx, qy - 0.22, 0.16, 0.2, r.pick(lit)); }
      lights.push({ x: (ax + bx2) / 2, y: ay - sag, z, color: pal.amber, r: 3.2, a: 0.35 });
    }
    last = { x: x + w - 0.5, top };
    x += w + (r.chance(0.5) ? r.range(1.2, 3.2) : 0.1);
  }
}

// Low roofs, and the last working relay mast standing over them: `o.mast` = [x, base y, height] in this band's space.
function drawMast(L, [x0, y0, x1], pal, r, lights, z, G, o) {
  const { g, px } = L, body = mix(pal.mid, pal.haze, GUIDE ? 0 : 0.16), steel = mix(pal.steelLit, pal.mid, GUIDE ? 0.35 : 0.7);
  for (let x = x0 - 4; x < x1;) {                                            // the roofs the town stands on
    const w = r.range(8, 18), top = G + r.range(-14, 6), b = mix(body, pal.haze, r.range(0, 0.14));
    box(g, x, y0, w, top - y0, b); box(g, x, top - px * 2, w, px * 2, mix(b, pal.haze, 0.5));
    if (r.chance(0.6)) { const tx = x + r.range(0.5, w - 3); box(g, tx, top, 2.4, 2.6, b); box(g, tx - 0.15, top + 2.6, 2.7, 0.3, b); }
    if (r.chance(0.5)) box(g, x + r.range(1, w - 1), top, px * 2, r.range(3, 7), b);
    for (let wy = top - 2; wy > y0; wy -= 2.2) for (let wx = x + 1; wx < x + w - 1.2; wx += 1.8) if (r.chance(0.16)) box(g, wx, wy, 0.9, 1.1, mix(pal.amber, pal.haze, 0.3));
    x += w + r.range(-1, 3);
  }
  const [mx, base, H] = o.mast || [(x0 + x1) / 2, G, 90], half = y => 7 * (1 - (y - base) / H) ** 1.25 + 0.8;
  g.strokeStyle = steel; g.lineCap = 'butt';
  for (let y = base; y < base + H - 1;) {                                    // lattice: legs, girts and cross braces
    const step = Math.max(3, half(y) * 1.2), y2 = Math.min(base + H, y + step), a = half(y), b = half(y2);
    g.lineWidth = 0.5; g.beginPath(); g.moveTo(mx - a, y); g.lineTo(mx - b, y2); g.moveTo(mx + a, y); g.lineTo(mx + b, y2); g.stroke();
    g.lineWidth = 0.22; g.beginPath(); g.moveTo(mx - a, y); g.lineTo(mx + b, y2); g.moveTo(mx + a, y); g.lineTo(mx - b, y2); g.moveTo(mx - a, y); g.lineTo(mx + a, y); g.stroke();
    y = y2;
  }
  box(g, mx - 0.25, base + H, 0.5, 9, steel);
  for (const [k, n] of [[0.42, 3], [0.66, 2], [0.86, 2]]) {                    // decks with dishes and drums
    const y = base + H * k, a = half(y) + 2.2;
    box(g, mx - a, y, a * 2, 0.5, steel); box(g, mx - a, y + 0.5, 0.2, 1.6, steel); box(g, mx + a - 0.2, y + 0.5, 0.2, 1.6, steel); box(g, mx - a, y + 2.0, a * 2, 0.16, steel);
    for (let i = 0; i < n; i++) { const dx = mx - a + 1.2 + i * (a * 2 - 2.4) / Math.max(1, n - 1), s = r.range(1.4, 2.4); g.beginPath(); g.ellipse(dx, y + 2.6 + s * 0.4, s * 0.55, s, r.chance(0.5) ? 0.5 : -0.5, 0, 7); g.fillStyle = mix(steel, pal.haze, 0.25); g.fill(); }
    lights.push({ x: mx - a, y: y + 0.6, z, color: pal.red, r: 3, a: 0.9, blink: 1100 }, { x: mx + a, y: y + 0.6, z, color: pal.red, r: 3, a: 0.9, blink: 1100, phase: 550 });
    box(g, mx - a - 0.3, y + 0.3, 0.6, 0.6, pal.red); box(g, mx + a - 0.3, y + 0.3, 0.6, 0.6, pal.red);
  }
  box(g, mx - 0.5, base + H + 9, 1, 1, pal.red); lights.push({ x: mx, y: base + H + 9.5, z, color: pal.red, r: 5, a: 1, blink: 1400 });
}

// ---------- Driftyard: stacked hulks and bale walls, heaps, and the cranes in the haze ----------

const RUST = ['#7b5b47', '#6a6059', '#8b6b42', '#5c5763', '#73493d', '#67705f', '#8a7a6a'];
const yard = (pal, d) => GUIDE ? ['#4a4038', '#5d5248', '#6f655b'][d] : [mix('#0c0a08', pal.haze, 0.08), mix('#15110e', pal.haze, 0.25), mix('#1d1915', pal.haze, 0.5)][d];

function drawYardNear(L, [x0, y0, x1], pal, r, lights, z, G) {
  const { g, px } = L, base = yard(pal, 0), cols = RUST.map(h => mix(h, base, GUIDE ? 0.4 : 0.85));
  box(g, x0, y0, x1 - x0, G - y0, pal.dark);
  for (let x = -40; x < x1;) {
    if (r.chance(0.45)) {                                                    // a wall of bales
      const w = r.int(3, 6) * 2.5, rows = r.int(3, 11);
      for (let n = 0; n < rows; n++) for (let m = 0; m < w / 2.5 - (n > rows - 3 ? r.int(0, 2) : 0); m++) {
        const col = r.pick(cols), bx = x + m * 2.5 + (n % 2) * 0.6, by = G + n * 2;
        box(g, bx + 0.05, by + 0.05, 2.4, 1.9, col); box(g, bx + 0.6, by + 0.05, px * 2, 1.9, mix(col, pal.dark, 0.5)); box(g, bx + 1.8, by + 0.05, px * 2, 1.9, mix(col, pal.dark, 0.5));
        box(g, bx + 0.05, by + 1.85, 2.4, px * 1.5, mix(col, pal.haze, 0.4));
      }
      x += w + r.range(1.5, 5);
    } else {                                                                 // dead transit cars stacked like logs
      const rows = r.int(2, 8), Lc = 13;
      for (let n = 0; n < rows; n++) {
        const col = r.pick(cols), bx = x + r.range(-1.2, 1.2), by = G + n * 3, dk = mix(col, pal.dark, 0.5);
        poly(g, [[bx + 0.2, by + 0.3], [bx + Lc - 0.2, by + 0.3], [bx + Lc, by + 0.8], [bx + Lc, by + 2.4], [bx + Lc - 0.5, by + 2.9], [bx + 0.5, by + 2.9], [bx, by + 2.4], [bx, by + 0.8]], col);
        box(g, bx + 0.5, by + 0.05, Lc - 1, 0.27, dk);
        for (let wx = bx + 0.8; wx < bx + Lc - 1.6; wx += 1.5) box(g, wx, by + 1.4, 1.1, 0.8, r.chance(0.3) ? pal.dark : mix(pal.win, base, 0.3));
        box(g, bx + 0.2, by + 1.0, Lc - 0.4, 0.12, dk);
      }
      x += Lc + r.range(1.5, 5);
    }
  }
}

// Heaps, and the great magnet crane over them: `o.crane` = [x of its near leg, rail height, span] in this band's space.
function drawYardMid(L, [x0, y0, x1, y1], pal, r, lights, z, G, o) {
  const { g, px } = L, base = yard(pal, 1), steel = GUIDE ? '#8f7b3e' : mix('#3a3013', pal.haze, 0.3);
  for (let x = x0 - 20; x < x1;) {                                           // mounds of loose scrap
    const w = r.range(18, 40), h = r.range(8, 30), pts = [[x, y0]];
    for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push([x + w * u, G - 8 + h * Math.sin(Math.PI * u) ** 0.8 * r.range(0.8, 1)]); }
    pts.push([x + w, y0]); poly(g, pts, mix(base, pal.haze, r.range(0, 0.15)));
    for (let k = 0; k < w; k++) { const u = r.range(0.1, 0.9), bx = x + w * u, by = G - 8 + r.range(0, h * Math.sin(Math.PI * u) * 0.7); box(g, bx, by, r.range(0.6, 2), r.range(0.3, 0.9), mix(r.pick(RUST), base, GUIDE ? 0.5 : 0.85)); }
    x += w * r.range(0.5, 0.9);
  }
  const [cx, rail, span] = o.crane || [(x0 + x1) / 2 - 20, G + 40, 46];
  for (const lx of [cx, cx + span]) {                                        // two A-frame legs
    g.strokeStyle = steel; g.lineWidth = 1.1; g.beginPath(); g.moveTo(lx - 4, y0); g.lineTo(lx, rail); g.lineTo(lx + 4, y0); g.stroke();
    g.lineWidth = 0.4; for (let y = y0 + 6; y < rail - 4; y += 9) { const a = 4 * (rail - y) / (rail - y0); g.beginPath(); g.moveTo(lx - a, y); g.lineTo(lx + a, y); g.stroke(); }
  }
  box(g, cx - 9, rail, span + 18, 3.4, steel);
  g.strokeStyle = mix(steel, pal.dark, 0.45); g.lineWidth = 0.35;
  for (let x = cx - 9; x < cx + span + 9; x += 3.4) { g.beginPath(); g.moveTo(x, rail + 0.3); g.lineTo(x + 3.4, rail + 3.1); g.moveTo(x + 3.4, rail + 0.3); g.lineTo(x, rail + 3.1); g.stroke(); }
  const tx = cx + span * 0.56, drop = 17;
  box(g, tx - 2.5, rail - 1.6, 5, 2.2, mix(steel, pal.dark, 0.3)); box(g, tx + 2.5, rail - 3.4, 3, 3.4, mix(steel, pal.dark, 0.2)); box(g, tx + 3, rail - 2.8, 2, 1.4, mix(pal.amber, pal.haze, 0.2));   // trolley and cab
  lights.push({ x: tx + 4, y: rail - 2, z, color: pal.amber, r: 4, a: 0.6 });
  box(g, tx - 0.12, rail - 1.6 - drop, 0.24, drop, mix(steel, pal.dark, 0.5)); box(g, tx + 0.6, rail - 1.6 - drop, 0.16, drop, mix(steel, pal.dark, 0.5));
  g.beginPath(); g.ellipse(tx + 0.3, rail - 2.6 - drop, 4.2, 1.5, 0, 0, 7); g.fillStyle = mix(steel, pal.dark, 0.55); g.fill();   // the magnet
  poly(g, [[tx - 5, rail - 7.4 - drop], [tx + 6, rail - 6.8 - drop], [tx + 6.5, rail - 4.4 - drop], [tx + 4, rail - 3.6 - drop], [tx - 3.6, rail - 3.8 - drop], [tx - 5.4, rail - 5 - drop]], mix(RUST[4], base, GUIDE ? 0.3 : 0.8));   // a car held to it
  lights.push({ x: cx - 9, y: rail + 3.6, z, color: pal.red, r: 3, a: 0.9, blink: 1300 }, { x: cx + span + 9, y: rail + 3.6, z, color: pal.red, r: 3, a: 0.9, blink: 1300, phase: 650 });
  box(g, cx - 9.3, rail + 3.4, 0.7, 0.7, pal.red); box(g, cx + span + 8.6, rail + 3.4, 0.7, 0.7, pal.red);
}

function drawYardFar(L, [x0, y0, x1], pal, r, lights, z, G) {
  const { g } = L, base = yard(pal, 2);
  for (let x = x0 - 30; x < x1;) {
    const w = r.range(40, 90), h = r.range(10, 40), pts = [[x, y0]];
    for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push([x + w * u, G - 30 + h * Math.sin(Math.PI * u) * r.range(0.85, 1)]); }
    pts.push([x + w, y0]); poly(g, pts, mix(base, pal.haze, r.range(0.05, 0.3)));
    if (r.chance(0.6)) {                                                     // a crane, small with distance
      const cx = x + r.range(0, w), top = G + r.range(10, 60), span = r.range(30, 60), col = mix(base, pal.haze, 0.15);
      box(g, cx, y0, 1.2, top - y0, col); box(g, cx + span, y0, 1.2, top - y0, col); box(g, cx - 8, top, span + 17, 3, col);
      box(g, cx + span * 0.4, top - 14, 0.5, 14, col); box(g, cx + span * 0.4 - 3, top - 16, 6.5, 2.2, col);
      lights.push({ x: cx - 8, y: top + 3, z, color: pal.red, r: 2.4, a: 0.8, blink: r.range(1000, 1800) });
    }
    x += w * r.range(0.5, 1);
  }
}

// A plain background, as most games of this kind have: rows of flat silhouettes in one tone each, lighter with
// distance, over a smooth sky. `tone` is how far the row is from the sky's colour to the dark; a few rows have a
// rare lit window. `o.mast` = [x, base y, height] stands one simple mast in the middle row.
function silhouettes(tone, wide, lo, hi, lit) {
  return (L, [x0, y0, x1], pal, r, lights, z, G, o) => {
    const { g } = L, col = mix(pal.skyLow, pal.dark, tone);
    for (let x = x0 - wide[1]; x < x1;) {
      const w = r.range(wide[0], wide[1]), top = G + r.range(lo, hi);
      box(g, x, y0, w, top - y0, col);
      if (r.chance(0.35)) box(g, x + r.range(0.1, 0.5) * w, top, w * r.range(0.2, 0.4), r.range(1.5, 4), col);   // a block on the roof
      if (lit && r.chance(lit)) { const wx = x + r.range(1, w - 2.5), wy = top - r.range(3, 9); box(g, wx, wy, 1.4, 1.8, pal.amber); lights.push({ x: wx + 0.7, y: wy + 0.9, z, color: pal.amber, r: 3, a: 0.4 }); }
      x += w;
    }
    if (o.mast && lit === 0) {
      const [mx, base, H] = o.mast, half = y => 6 * (1 - (y - base) / H) + 0.6;
      g.strokeStyle = col; g.lineWidth = 0.7; g.beginPath(); g.moveTo(mx - half(base), base); g.lineTo(mx - half(base + H), base + H); g.moveTo(mx + half(base), base); g.lineTo(mx + half(base + H), base + H); g.stroke();
      g.lineWidth = 0.35; g.beginPath();
      for (let y = base, n = 0; y < base + H - 4; n++) { const y2 = y + Math.max(5, half(y) * 1.6), a2 = half(y), b2 = half(y2); g.moveTo(n % 2 ? mx - a2 : mx + a2, y); g.lineTo(n % 2 ? mx + b2 : mx - b2, y2); g.moveTo(mx - b2, y2); g.lineTo(mx + b2, y2); y = y2; }
      g.stroke();
      box(g, mx - 0.3, base + H, 0.6, 7, col); box(g, mx - 0.5, base + H + 7, 1, 1, pal.red); lights.push({ x: mx, y: base + H + 7.5, z, color: pal.red, r: 5, a: 1, blink: 1400 });
    }
  };
}
const PAINTERS = { silFar: silhouettes(0.22, [10, 22], 4, 40, 0), silMid: silhouettes(0.45, [8, 16], -6, 22, 0), silNear: silhouettes(0.7, [6, 14], 2, 16, 0.3), cityFar: drawFar, cityMid: drawMid, cityNear: drawNear, shanty: drawShanty, mast: drawMast, yardNear: drawYardNear, yardMid: drawYardMid, yardFar: drawYardFar };

// Sky fills the screen and does not move.
export function buildSky(scene, pal, W, H) {
  const c = document.createElement('canvas'); c.width = 8; c.height = H;
  const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, H);
  r.addColorStop(0, pal.skyTop); r.addColorStop(0.45, pal.skyMid); r.addColorStop(0.8, pal.skyLow); r.addColorStop(1, pal.skyGlow);
  g.fillStyle = r; g.fillRect(0, 0, 8, H);
  if (scene.textures.exists('sky')) scene.textures.remove('sky');
  scene.textures.addCanvas('sky', c);
  return 'sky';
}
