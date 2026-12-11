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

// `ground` is the height of the street the buildings stand on.
export function buildBackdrop(scene, room, pal, ground = 0, eye = null) {
  const out = [];
  for (const b of BANDS) {
    const rect = visibleRect(room, b.z, 1, eye).map((v, i) => i < 2 ? Math.floor(v) : Math.ceil(v));
    if (b.id === 'near') rect[1] = Math.max(rect[1], ground - 1);     // nothing to paint under the street
    const L = layer(`band_${b.id}`, rect, TILE * f(b.z));
    const lights = [];
    ({ far: drawFar, mid: drawMid, near: drawNear })[b.id](L, rect, pal, rng(b.seed), lights, b.z, ground);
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
