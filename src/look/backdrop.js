// The city behind the room: three rigid bands, each at one depth, drawn in the same tile space as the room.
// A band is one picture, so it is also the unit that gets painted later.
import { TILE, VIEW_TW, VIEW_TH, APRON, f, GUIDE } from '../config.js';
import { layer, addTexture, box, text, hazeAt } from './draw.js';
import { mix } from './palette.js';
import { rng } from '../rng.js';

// The part of the world a camera roaming this room can ever see at depth z.
export function visibleRect(room, z, pad = 1) {
  const k = f(z), hx = VIEW_TW / 2, hy = VIEW_TH / 2;
  return [hx - hx / k - pad, hy - APRON - hy / k - pad, room.w - hx + hx / k + pad, room.h - hy + hy / k + pad];
}

export const BANDS = [
  { id: 'far', z: 60, seed: 11 },
  { id: 'mid', z: 28, seed: 23 },
  { id: 'near', z: 10, seed: 37 },
];

export function buildBackdrop(scene, room, pal) {
  const out = [];
  for (const b of BANDS) {
    const rect = visibleRect(room, b.z).map((v, i) => i < 2 ? Math.floor(v) : Math.ceil(v));
    const L = layer(`band_${b.id}`, rect, TILE * f(b.z));
    const lights = [];
    ({ far: drawFar, mid: drawMid, near: drawNear })[b.id](L, rect, pal, rng(b.seed), lights, b.z);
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

function drawNear(L, [x0, y0, x1], pal, r, lights, z) {
  const { g, px } = L;
  const lit = [pal.amber, pal.amberDeep, mix(pal.cold, pal.haze, 0.2)];
  for (let x = x0 - 3; x < x1;) {
    const w = r.range(6, 13), top = r.range(0.5, 6.5);
    const body = mix(pal.near, pal.haze, (GUIDE ? 0 : 0.1) + r.range(0, 0.08));
    box(g, x, y0, w, top - y0, body);
    box(g, x, top - px * 2, w, px * 2, mix(body, pal.haze, 0.55));    // wet parapet catching light
    windows(L, r, x, w, y0, top - 0.6, { cell: 0.9, cellH: 1.15, lit: 0.09, litCols: lit, win: mix(body, pal.haze, 0.16) });
    // roof clutter: tank, vents, mast
    if (r.chance(0.55)) { const tx = x + r.range(0.5, w - 2.5); box(g, tx, top, 1.8, 1.5, body); box(g, tx - 0.1, top + 1.5, 2.0, 0.2, body); box(g, tx + 0.2, top, 0.1, -0.0, body); }
    if (r.chance(0.6)) { const vx = x + r.range(0.5, w - 1.5); box(g, vx, top, 1.1, 0.6, body); box(g, vx + 0.1, top + 0.6, 0.9, px * 2, mix(body, pal.haze, 0.5)); }
    if (r.chance(0.35)) { const mx = x + r.range(0.5, w - 0.5), mh = r.range(3, 6); box(g, mx, top, px * 2, mh, body); box(g, mx - 0.5, top + mh * 0.7, 1, px * 2, body); lights.push({ x: mx, y: top + mh, z, color: pal.red, r: 1.6, a: 0.9, blink: r.range(700, 1300) }); }
    if (r.chance(0.28)) {                                             // billboard on legs
      const bw = r.range(4, 6.5), bh = r.range(1.8, 2.6), bx = x + r.range(0, Math.max(0.1, w - bw)), by = top + r.range(1.2, 2.4);
      box(g, bx + 0.6, top, px * 3, by - top, body); box(g, bx + bw - 0.8, top, px * 3, by - top, body);
      box(g, bx, by, bw, bh, '#05070b');
      g.strokeStyle = pal.accent; g.lineWidth = px * 2; g.strokeRect(bx + px * 3, by + px * 3, bw - px * 6, bh - px * 6);
      text(g, r.pick(['NODE', 'RELAY', 'TRUNK', 'LINK', 'CELL']), bx + bw / 2, by + bh * 0.3, bh * 0.42, pal.accent, 'center');
      lights.push({ x: bx + bw / 2, y: by + bh / 2, z, color: pal.accent, r: 6, a: 0.55 });
    }
    x += w + r.range(0.5, 5);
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
