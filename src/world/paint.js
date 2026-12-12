// Draws a whole room from its tile grid in the simple style: dark rock outside, a crust of chunky blocks with a lit
// rim along every edge, and a little furniture. The air is left clear, so the haze and silhouettes behind show
// through. Everything is decided from the room's seed, so a room always looks the same.
import { mix } from '../look/palette.js';
import { LOOT } from '../loot.js';
import { text, textWidth } from './font.js';

const hash = seed => (x, y, k = 0) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 974634777) + Math.imul(seed | 0, 1274126177)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
};
const LOCKS = 'TSDB';
// The painted ground (tools/terrain): 16 dual-grid tiles, in the order of art/terrain/template_dualgrid_16.png.
// A tile is drawn where four cells meet, and which one depends on which of the four are solid.
const QUARTERS = ['BL', 'TRBR', 'TLBLBR', 'BLBR', 'TLBR', 'TRBLBR', 'TLTRBLBR', 'TLTRBL', 'TR', 'TLTR', 'TLTRBR', 'TLBL', '', 'BR', 'TRBL', 'TL'];
const TILE_OF = new Int8Array(16); QUARTERS.forEach((q, i) => { TILE_OF[(q.includes('TL') ? 1 : 0) | (q.includes('TR') ? 2 : 0) | (q.includes('BL') ? 4 : 0) | (q.includes('BR') ? 8 : 0)] = i; });
const LIT = new Set(['lamp', 'bulb', 'lampH', 'tube', 'crystal', 'signal', 'kiosk']);   // code-drawn things that give light

// room: { w, h, grid (rows, top first), gates, objects, gateAt() }   S: the place's style   T: pixels per tile
// places: id -> { name, color }, for the signs at gates.   zoneOf: room id -> place id.
// Returns { canvas, lights: [{ x, y, r, col, a }] in pixels, deep(c0, r0, c1, r1): is that block of tiles plain rock? }
export function paintRoom(room, S, T, places, zoneOf, dress, terrain) {
  const w = room.w, h = room.h, u = Math.max(1, Math.round(T / 22)), R = v => Math.round(v);
  const cv = document.createElement('canvas'); cv.width = w * T; cv.height = h * T;
  const g = cv.getContext('2d'), rand = hash(room.seed || 7), lights = [];
  const raw = (c, r) => (c < 0 || c >= w || r < 0 || r >= h) ? null : room.grid[r][c];
  const solid = (c, r) => { const ch = raw(c, r); return ch === null ? !room.gateAt(c, h - 1 - r) : ch === '#' || ch === 'p'; };
  const clear = (c, r) => { const ch = raw(c, r); return ch === null ? !!room.gateAt(c, h - 1 - r) : ch === '.'; };   // plain air
  const airBelow = (c, r, n) => { for (let i = 1; i <= n; i++) if (!clear(c, r + i)) return false; return true; };
  const airAbove = (c, r, n) => { for (let i = 1; i <= n; i++) if (!clear(c, r - i)) return false; return true; };

  // how deep in the rock each solid tile is: 1 touches air, up to 5; 9 is deeper
  const D = new Int8Array(w * h).fill(9), d = (c, r) => (c < 0 || c >= w || r < 0 || r >= h) ? 9 : D[r * w + c];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (!solid(c, r)) D[r * w + c] = 0;
  for (let k = 1; k <= 5; k++) {
    const hit = [];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (D[r * w + c] !== 9) continue;
      let near = false;
      for (let dr = -1; dr <= 1 && !near; dr++) for (let dc = -1; dc <= 1; dc++) {
        const cc = c + dc, rr = r + dr, inside = cc >= 0 && cc < w && rr >= 0 && rr < h;
        if (inside ? D[rr * w + cc] === k - 1 : k === 1 && !solid(cc, rr)) { near = true; break; }
      }
      if (near) hit.push(r * w + c);
    }
    for (const i of hit) D[i] = k;
  }

  // the rock, with the air cut out of it
  g.fillStyle = S.rock; g.fillRect(0, 0, cv.width, cv.height);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (solid(c, r)) continue;
    let e = c; while (e + 1 < w && !solid(e + 1, r)) e++;
    g.clearRect(c * T, r * T, (e - c + 1) * T, T); c = e;
  }

  const shades = [S.crust, mix(S.crust, S.rim, 0.13), mix(S.crust, S.rock, 0.3)];
  const hi = shades.map(s => mix(s, S.rim, S.mass ? 0.06 : 0.3)), lo = shades.map(s => mix(s, S.rock, 0.6));
  const ink = mix(S.rock, S.crust, 0.55), steel = mix(S.crust, '#c8d0e0', 0.35), trimLo = mix(S.trim, S.rock, 0.5), trimHi = mix(S.trim, '#ffffff', 0.35);
  // In the silhouette look the ground carries no light at all: it is read by its outline against the air.
  const rimTop = S.mass ? shades[0] : S.rim, rimMid = S.mass ? shades[0] : mix(S.rim, S.crust, 0.45), rimSide = S.mass ? shades[2] : mix(S.rim, S.crust, 0.5), rimUnder = S.mass ? shades[2] : mix(S.rim, S.crust, 0.74);
  const box = (x, y, bw, bh, col) => { g.fillStyle = col; g.fillRect(R(x), R(y), R(bw), R(bh)); };
  const block = (x, y, bw, bh, k) => { x = R(x); y = R(y); bw = R(bw); bh = R(bh); box(x, y, bw, bh, shades[k]); box(x, y, bw, u, hi[k]); box(x, y + bh - u, bw, u, lo[k]); box(x + bw - u, y, u, bh, lo[k]); };
  const light = (x, y, r, col, a) => lights.push({ x, y, r: r * T, col, a });

  // The ground's edge. With a painted tileset, every point where four cells meet and not all four agree gets one
  // of the 16 tiles, filled with the ground's colour and its masonry a shade above; each is taken from one of the
  // place's sheets by the room's seed, so square and curved corners mix. Without one, the edge is cut by code.
  const tileNames = terrain && terrain.tile === T ? (terrain.places[room.zone] || terrain.places.common || []) : [];
  const tiles = tileNames.map(n => {
    const im = terrain.image(n); if (!im) return null;
    const c2 = document.createElement('canvas'); c2.width = im.width; c2.height = im.height; const x2 = c2.getContext('2d');
    x2.drawImage(im, 0, 0); const px = x2.getImageData(0, 0, c2.width, c2.height), q = px.data;
    const a = [S.rock, mix(S.rock, S.rim, 0.17)].map(hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; });
    for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const col = a[q[k] < 200 ? 1 : 0]; q[k] = col[0]; q[k + 1] = col[1]; q[k + 2] = col[2]; q[k + 3] = 255; }
    x2.putImageData(px, 0, 0); return c2;
  }).filter(Boolean);
  if (tiles.length) {
    const half = T / 2;
    for (let r = 0; r <= h; r++) for (let c = 0; c <= w; c++) {
      const bits = (solid(c - 1, r - 1) ? 1 : 0) | (solid(c, r - 1) ? 2 : 0) | (solid(c - 1, r) ? 4 : 0) | (solid(c, r) ? 8 : 0);
      if (bits === 0 || bits === 15) continue;
      const i = TILE_OF[bits], sheet = tiles[(rand(c, r, 230) * tiles.length) | 0];
      g.clearRect(c * T - half, r * T - half, T, T); g.drawImage(sheet, i % 4 * T, (i / 4 | 0) * T, T, T, c * T - half, r * T - half, T, T);
    }
    // Sparse masonry over that: small patches of brick courses and the odd stone block, a shade above the ground,
    // just under the surface. Each brick stays clear of the air, so the outline is never touched.
    const near = (c, r) => { for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) if (!solid(c + dc, r + dr)) return true; return false; };
    const clear = (x, y, bw, bh) => { for (let r = Math.floor((y - 7) / T); r <= Math.floor((y + bh + 6) / T); r++) for (let c = Math.floor((x - 7) / T); c <= Math.floor((x + bw + 6) / T); c++) if (!solid(c, r)) return false; return true; };
    const brickA = mix(S.rock, S.rim, 0.2), brickB = mix(S.rock, S.rim, 0.12);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (!solid(c, r) || rand(c, r, 241) > 0.075 || !near(c, r)) continue;
      const x0 = c * T + ((rand(c, r, 242) * 8) | 0), y0 = r * T + ((rand(c, r, 243) * 8) | 0);
      if (rand(c, r, 244) < 0.22) {                       // a stone block or two
        const bw = 11 + ((rand(c, r, 245) * 6) | 0), bh = 7 + ((rand(c, r, 246) * 4) | 0);
        if (clear(x0, y0, bw, bh)) { g.fillStyle = brickB; g.fillRect(x0 + 1, y0, bw - 2, bh); g.fillRect(x0, y0 + 1, bw, bh - 2); g.fillStyle = brickA; g.fillRect(x0 + 1, y0, bw - 2, 1); }
        continue;
      }
      const rows = 2 + ((rand(c, r, 247) * 3) | 0);     // brick courses, every other one shifted half a brick
      for (let j = 0; j < rows; j++) {
        const n = 1 + ((rand(c, r, 250 + j) * 4) | 0), sx = x0 + (j % 2 ? 5 : 0) - ((rand(c, r, 260 + j) * 2) | 0) * 10;
        for (let k = 0; k < n; k++) {
          if (rand(c * 7 + k, r * 5 + j, 248) < 0.3) continue;
          const bx = sx + k * 10, by = y0 + j * 5;
          if (!clear(bx, by, 9, 4)) continue;
          g.fillStyle = rand(c + k, r + j, 249) < 0.35 ? brickB : brickA; g.fillRect(bx, by, 9, 4);
        }
      }
    }
  } else {
    // faint courses deep in the rock, so the mass is not one flat sheet
    if (!S.clean) for (let r = 0; r < h; r++) for (let c = 0; c < w; c++)
      if (d(c, r) >= 4 && rand(c, r, 90) < 0.035) box(c * T, r * T + R(T * 0.3), T * (1 + R(rand(c, r, 91) * 2)), 2 * u, mix(S.rock, S.crust, 0.22));

    // the crust: every solid tile that touches air is one to three blocks, and here and there a block reaches deeper
    const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (d(c, r) !== 1) continue;
      const px = c * T, py = r * T, k = rand(c, r, 1) < 0.6 ? 0 : 1, k2 = rand(c, r, 5) < 0.5 ? 0 : 1, pat = S.clean ? 0 : rand(c, r, 2), half = R(T / 2);
      DIRS.forEach(([dc, dr], i) => {
        if (d(c + dc, r + dr) !== 2 || rand(c, r, 6 + i) > (S.clean ? 0.15 : 0.55)) return;
        const th = rand(c, r, 10 + i) < 0.5 ? R(T / 4) : half;
        if (dr === 1) block(px, py + T, T, th, 2); else if (dr === -1) block(px, py - th, T, th, 2);
        else if (dc === 1) block(px + T, py, th, T, 2); else block(px - th, py, th, T, 2);
      });
      if (pat < 0.4) block(px, py, T, T, k);
      else if (pat < 0.65) { block(px, py, T, half, k); block(px, py + half, T, T - half, k2); }
      else if (pat < 0.85) { block(px, py, half, T, k); block(px + half, py, T - half, T, k2); }
      else { const a = R(T * 0.64); block(px, py, a, T, k); block(px + a, py, T - a, half, k2); block(px + a, py + half, T - a, T - half, 2); }
    }

    // the lit rim, and what makes the edge uneven: rubble on floors, teeth under ceilings, chipped corners, plates
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      if (d(c, r) !== 1) continue;
      const px = c * T, py = r * T, up = !solid(c, r - 1), dn = !solid(c, r + 1), lf = !solid(c - 1, r), rt = !solid(c + 1, r);
      // No edge is a ruled line. Each side of a crust tile is cut in four pieces, and each piece is pushed out or
      // bitten in by a few pixels, by a value that drifts along the edge, so the outline wanders and the rim follows
      // it. Collision stays on the grid: the walk is within three pixels of where her feet are.
      const seg = i => [R(i * T / 4), R((i + 1) * T / 4) - R(i * T / 4)];
      const drift = (gi, line, salt, amp) => R(((rand(gi - 1, line, salt) + 2 * rand(gi, line, salt) + rand(gi + 1, line, salt)) / 4 - 0.5) * 2.6 * amp) * u;
      const amp = S.clean ? 1.3 : 3.4, plate = up && rand(c, r, 20) < (S.plate ?? 0.12);
      for (let i = 0; i < 4; i++) {
        const [so, sw] = seg(i);
        if (lf) { const o = clear(c - 1, r) ? drift(r * 4 + i, c, 202, amp * 0.8) : 0; if (o > 0) box(px - o, py + so, o, sw, shades[2]); else if (o < 0) g.clearRect(px, py + so, -o, sw); box(px - o, py + so, 2 * u, sw, rimSide); }
        if (rt) { const o = clear(c + 1, r) ? drift(r * 4 + i, c, 203, amp * 0.8) : 0; if (o > 0) box(px + T, py + so, o, sw, shades[2]); else if (o < 0) g.clearRect(px + T + o, py + so, -o, sw); box(px + T + o - 2 * u, py + so, 2 * u, sw, rimSide); }
        if (dn) { const o = clear(c, r + 1) ? Math.max(0, drift(c * 4 + i, r, 201, amp * 1.5)) : 0; if (o > 0) box(px + so, py + T, sw, o, shades[2]); box(px + so, py + T + o - 2 * u, sw, 2 * u, rimUnder); }
        if (up && !plate) {
          const o = clear(c, r - 1) ? Math.max(-3 * u, drift(c * 4 + i, r, 200, amp)) : 0, y0 = py - o, lit = rand(c * 4 + i, r, 204) < 0.8;
          if (o > 0) box(px + so, y0, sw, o, shades[0]); else if (o < 0) g.clearRect(px + so, py, sw, -o);
          box(px + so, y0, sw, 2 * u, lit ? rimTop : rimMid); box(px + so, y0 + 2 * u, sw, u, lit ? rimMid : shades[1]);
          if (S.cap) box(px + so, y0 - u, sw, 3 * u, S.cap);           // salt, frost or moss lies on every top
        }
      }
      // corners are worn round
      const worn = (x, y, sx, sy) => { for (const [a, b] of [[5, 1], [3, 2], [2, 3], [1, 5]]) g.clearRect(sx > 0 ? x : x - a * u, sy > 0 ? y : y - b * u, a * u, b * u); };
      if (up && lf && clear(c - 1, r - 1)) worn(px, py, 1, 1);
      if (up && rt && clear(c + 1, r - 1)) worn(px + T, py, -1, 1);
      if (dn && lf && clear(c - 1, r + 1)) worn(px, py + T, 1, -1);
      if (dn && rt && clear(c + 1, r + 1)) worn(px + T, py + T, -1, -1);
      if (up) {
        if (plate) {                                                    // a metal plate set into the walk
          box(px, py, T, 3 * u, S.trim); box(px, py + 3 * u, T, u, trimLo); box(px + 2 * u, py + u, u, u, trimHi); box(px + T - 3 * u, py + u, u, u, trimHi);
        }
        if (S.cap && rand(c, r, 21) < 0.6) box(px + R(rand(c, r, 22) * (T - 3 * u)), py + 2 * u, 2 * u, (1 + ((rand(c, r, 23) * 3) | 0)) * u, S.cap);
        if (!S.clean && clear(c, r - 1) && rand(c, r, 24) < 0.2) {      // rubble
          const lw = R(T * (0.25 + 0.4 * rand(c, r, 25))), lh = R(T * (0.12 + 0.2 * rand(c, r, 26))), lx = px + R(rand(c, r, 27) * (T - lw));
          block(lx, py - lh, lw, lh, (rand(c, r, 28) * 3) | 0);
          if (S.cap) box(lx, py - lh - u, lw, 2 * u, S.cap);
        }
      }
      if (dn && !S.clean && clear(c, r + 1) && rand(c, r, 30) < 0.42) {  // a lump under the ledge
        const tw = R(T * (0.3 + 0.5 * rand(c, r, 32))), tx = px + R(rand(c, r, 31) * (T - tw)), th = R(T * (0.15 + 0.35 * rand(c, r, 33)));
        box(tx, py + T, tw, th, shades[2]); box(tx + u, py + T + th, tw - 2 * u, R(T * 0.16), shades[2]);
      }
    }
  }

  // hanging things, in two places: under floor slabs, drawn over the dark rock (brackets, chains, cables, spikes),
  // and from ceilings down into the air (each place's own)
  const chain = (x, y, n, col) => { for (let i = 0; i < n; i++) if (i % 2) box(x, y + i * 3 * u, u, 3 * u, col); else { box(x - u, y + i * 3 * u, 3 * u, 3 * u, col); box(x, y + i * 3 * u + u, u, u, S.rock); } };
  const cable = (x, y, span, sag, col) => { for (let sx = 0; sx <= span; sx += 2 * u) { const t = sx / span; box(x + sx, y + sag * 4 * t * (1 - t), 2 * u, 2 * u, col); } };
  const taper = (x, y, len, w0, col) => { const n = Math.max(2, R(len / (3 * u))); for (let i = 0; i < n; i++) { const ww = Math.max(u, R(w0 * (1 - i / n))); box(x - ww / 2, y + i * len / n, ww, len / n + 1, col); } };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (d(c, r) !== 1) continue;
    const px = c * T, py = r * T, y0 = py + T, mid = px + R(T / 2);
    if (!solid(c, r - 1) && d(c, r + 2) >= 2 && d(c, r + 3) >= 3 && !S.clean) {
      const q = rand(c, r, 40);
      if (q < 0.05) {                                                 // bracket
        box(px + u, y0, T - 2 * u, 3 * u, S.trim); box(px + u, y0 + 3 * u, T - 2 * u, u, trimLo); box(mid - 2 * u, y0 + 3 * u, 4 * u, R(T * 0.8), S.trim);
        for (let i = 0; i < 5; i++) box(mid + 2 * u + i * u, y0 + 4 * u + (4 - i) * 2 * u, 2 * u, 2 * u, S.trim);
        box(mid - u, y0 + 6 * u, 2 * u, 2 * u, trimLo); box(mid - u, y0 + 11 * u, 2 * u, 2 * u, trimLo);
      } else if (q < 0.1) chain(mid, y0, 3 + ((rand(c, r, 41) * 7) | 0), steel);
      else if (q < 0.15) { const span = (2 + ((rand(c, r, 42) * 3) | 0)) * T; cable(mid, y0, span, T * (0.5 + rand(c, r, 43) * 0.5), shades[0]); box(mid - u, y0, 3 * u, 3 * u, S.trim); box(mid + span - u, y0, 3 * u, 3 * u, S.trim); }
      else if (q < 0.21) taper(px + R(T * (0.2 + 0.6 * rand(c, r, 44))), y0, T * (0.4 + rand(c, r, 45) * 0.7), 4 * u, shades[2]);
    }
    if (solid(c, r + 1) || !airBelow(c, r, 3)) continue;
    let q = rand(c, r, 50), kind = null;
    for (const [k, p] of S.hang || []) { if (q < p) { kind = k; break; } q -= p; }
    if (!kind || (dress && !LIT.has(kind))) continue;
    const far = airBelow(c, r, 5), len = T * (0.7 + rand(c, r, 51) * (far ? 3 : 1.2));
    if (kind === 'chain') chain(mid, y0, R(len / (3 * u)), ink);
    else if (kind === 'cable') { let span = 2; while (span < 6 && !solid(c + span, r + 1) && d(c + span, r) === 1) span++; if (span > 2 && d(c + span - 1, r) === 1) cable(mid, y0, (span - 1) * T, T * (0.5 + rand(c, r, 52) * 0.7), ink); }
    else if (kind === 'strand') { const col = mix(ink, S.glow, 0.35), sw = rand(c, r, 53) < 0.5 ? u : -u; box(mid, y0, u, len * 0.5, col); box(mid + sw, y0 + len * 0.5, u, len * 0.5, col); box(mid + sw - u / 2, y0 + len, 2 * u, 2 * u, S.glow); if (rand(c, r, 54) < 0.3) light(mid + sw, y0 + len, 0.9, S.glow, 0.3); }
    else if (kind === 'icicle') taper(mid + R((rand(c, r, 53) - 0.5) * T * 0.6), y0, T * (0.3 + rand(c, r, 54) * 0.9), 5 * u, S.cap || S.rim);
    else if (kind === 'crystal') { const l = T * (0.5 + rand(c, r, 53) * 0.8); taper(mid, y0, l, 7 * u, S.glow); taper(mid - u, y0, l * 0.7, 3 * u, mix(S.glow, '#ffffff', 0.6)); light(mid, y0 + l * 0.5, 1.6, S.glow, 0.4); }
    else if (kind === 'tube') { const tw = R(T * 1.6), ty = y0 + R(T * 0.7); box(mid - tw / 2 + 2 * u, y0, u, ty - y0, ink); box(mid + tw / 2 - 3 * u, y0, u, ty - y0, ink); box(mid - tw / 2, ty, tw, 3 * u, S.glow); box(mid - tw / 2 + u, ty + u, tw - 2 * u, u, mix(S.glow, '#ffffff', 0.7)); light(mid, ty, 2.4, S.glow, 0.45); }
    else if (kind === 'bulb') { const l = Math.min(len, T * 1.6); box(mid, y0, u, l, ink); box(mid - u, y0 + l, 3 * u, 3 * u, S.lamp); light(mid, y0 + l, 1.7, S.lamp, 0.42); }
    else if (kind === 'hook') { const n = R(len / (3 * u)), yy = y0 + n * 3 * u; chain(mid, y0, n, ink); box(mid - u, yy, 3 * u, 6 * u, ink); box(mid - 4 * u, yy + 6 * u, 6 * u, 2 * u, ink); box(mid - 4 * u, yy + 3 * u, 2 * u, 3 * u, ink); }
    else if (kind === 'lampH') { const l = Math.min(len, T * 1.4); box(mid, y0, u, l, ink); box(mid - 4 * u, y0 + l, 9 * u, 3 * u, ink); box(mid - 2 * u, y0 + l + 3 * u, 5 * u, 2 * u, S.lamp); light(mid, y0 + l + 4 * u, 3.2, S.lamp, 0.5); }
    else if (kind === 'stripe') { const pw = R(T * 1.4), ph = R(T * 0.45), yy = y0 + R(T * 0.5); box(mid - pw / 2 + 2 * u, y0, u, yy - y0, ink); box(mid + pw / 2 - 3 * u, y0, u, yy - y0, ink); box(mid - pw / 2, yy, pw, ph, '#0b0b10'); for (let i = 0; i < pw; i += 6 * u) box(mid - pw / 2 + i, yy + u, 3 * u, ph - 2 * u, S.rim); }
    else if (kind === 'drip') { box(mid - 2 * u, y0, 5 * u, 4 * u, ink); box(mid, y0 + 4 * u, u, R(T * 0.5), mix(S.liquid, '#ffffff', 0.3)); }
  }

  // what stands on the floors
  const lampEvery = 9 + ((rand(0, 0, 60) * 5) | 0), lampAt = (rand(0, 0, 61) * lampEvery) | 0;
  for (let r = 1; r < h; r++) for (let c = 1; c < w - 1; c++) {
    if (d(c, r) !== 1 || !clear(c, r - 1) || !airAbove(c, r, 3)) continue;
    if (solid(c - 1, r - 1) || solid(c + 1, r - 1) || !solid(c - 1, r) || !solid(c + 1, r)) continue;     // flat ground only
    const px = c * T, py = r * T, mid = px + R(T / 2);
    let q = rand(c, r, 62), kind = null;
    for (const [k, p] of S.props || []) {
      if (k === 'lamp') { if (c % lampEvery === lampAt && rand(c, r, 63) < p && airAbove(c, r, 5)) { kind = k; break; } continue; }
      if (q < p) { kind = k; break; } q -= p;
    }
    if (!kind || (dress && !LIT.has(kind))) continue;
    const a = rand(c, r, 64), b = rand(c, r, 65);
    if (kind === 'lamp') {
      const ph = R(T * 3.5), dir = a < 0.5 ? 1 : -1, ax = mid + dir * R(T * 0.7);
      box(mid - u, py - ph, 2 * u, ph, ink); box(mid - 3 * u, py - 3 * u, 6 * u, 3 * u, ink); box(Math.min(mid, ax), py - ph, Math.abs(ax - mid) + u, 2 * u, ink);
      box(ax - 3 * u, py - ph + 2 * u, 6 * u, 2 * u, ink); box(ax - 2 * u, py - ph + 4 * u, 4 * u, 2 * u, S.lamp);
      light(ax, py - ph + 5 * u, 3.4, S.lamp, 0.55); light(ax, py - 2 * u, 2.2, S.lamp, 0.16);
    } else if (kind === 'crate') { const cw = R(T * (0.6 + a * 0.4)), ch = R(T * (0.5 + b * 0.3)); box(mid - cw / 2, py - ch, cw, ch, ink); box(mid - cw / 2, py - ch, cw, u, mix(ink, S.rim, 0.3)); box(mid - cw / 2 + 2 * u, py - ch + 3 * u, cw - 4 * u, u, mix(ink, S.rock, 0.5)); box(mid - cw / 2, py - ch, 2 * u, 2 * u, S.trim); }
    else if (kind === 'tank') { const tw = R(T * 1.1), th = R(T * 1.3); box(mid - tw / 2 + u, py - 3 * u, 2 * u, 3 * u, ink); box(mid + tw / 2 - 3 * u, py - 3 * u, 2 * u, 3 * u, ink); box(mid - tw / 2, py - th, tw, th - 3 * u, ink); box(mid - tw / 2 + u, py - th - u, tw - 2 * u, u, ink); box(mid - tw / 2, py - th + 4 * u, tw, u, mix(ink, S.rim, 0.3)); box(mid - tw / 2, py - th + 10 * u, tw, u, mix(ink, S.rim, 0.3)); }
    else if (kind === 'antenna') { const ah = R(T * (2.5 + a * 2)); box(mid, py - ah, u, ah, ink); box(mid - 3 * u, py - ah + 4 * u, 7 * u, u, ink); box(mid - 2 * u, py - ah + 8 * u, 5 * u, u, ink); box(mid - u / 2, py - ah - 2 * u, 2 * u, 2 * u, '#ff4a3a'); light(mid, py - ah, 0.9, '#ff4a3a', 0.4); }
    else if (kind === 'signal') { const sh = R(T * 1.8); box(mid - u, py - sh, 2 * u, sh, ink); box(mid - 3 * u, py - sh - 6 * u, 6 * u, 7 * u, ink); box(mid - u, py - sh - 4 * u, 2 * u, 2 * u, S.glow); light(mid, py - sh - 3 * u, 1.3, S.glow, 0.45); }
    else if (kind === 'sprout') { const n = 3 + ((a * 4) | 0); for (let i = 0; i < n; i++) { const bx = px + R(rand(c, r, 70 + i) * (T - u)), bh = R(T * (0.25 + rand(c, r, 80 + i) * 0.7)); box(bx, py - bh, u, bh, mix(ink, S.glow, 0.45)); box(bx, py - bh, u, 2 * u, S.glow); } if (b < 0.25) light(mid, py - T * 0.5, 1.1, S.glow, 0.22); }
    else if (kind === 'mound') { const mw = R(T * (0.8 + a * 0.6)); box(mid - mw / 2, py - 3 * u, mw, 3 * u, S.cap || S.rim); box(mid - mw / 3, py - 6 * u, mw * 0.66, 3 * u, S.cap || S.rim); box(mid - mw / 6, py - 8 * u, mw * 0.33, 2 * u, S.cap || S.rim); box(mid - mw / 2, py - u, mw, u, mix(S.cap || S.rim, S.crust, 0.4)); }
    else if (kind === 'crystal') { const n = 2 + ((a * 3) | 0); for (let i = 0; i < n; i++) { const cx = px + R((i + 0.5) * T / n), l = T * (0.35 + rand(c, r, 70 + i) * 0.9); g.save(); g.translate(cx, py); g.scale(1, -1); taper(0, 0, l, 6 * u, S.glow); taper(-u, 0, l * 0.6, 2 * u, mix(S.glow, '#ffffff', 0.65)); g.restore(); } light(mid, py - T * 0.5, 1.8, S.glow, 0.42); }
    else if (kind === 'valve') { box(mid - 3 * u, py - R(T * 0.9), 6 * u, R(T * 0.9), ink); box(mid - 6 * u, py - R(T * 0.9) - 2 * u, 12 * u, 2 * u, mix(ink, S.rim, 0.35)); box(mid - u, py - R(T * 0.9) - 5 * u, 2 * u, 3 * u, ink); box(mid - 4 * u, py - R(T * 0.9) - 6 * u, 8 * u, u, S.trim); }
    else if (kind === 'kiosk') { const kw = R(T * 1.3), kh = R(T * 1.9); box(mid - kw / 2, py - kh, kw, kh, ink); box(mid - kw / 2 + 2 * u, py - kh + 2 * u, kw - 4 * u, R(kh * 0.4), b < 0.5 ? S.glow : S.win); box(mid - kw / 2 + 2 * u, py - R(kh * 0.4), kw - 4 * u, u, mix(ink, S.rim, 0.4)); light(mid, py - kh * 0.7, 2.3, b < 0.5 ? S.glow : S.win, 0.42); }
    else if (kind === 'heap') { for (let i = 0; i < 5; i++) { const bw = R(T * (0.3 + rand(c, r, 70 + i) * 0.5)), bh = R(T * (0.15 + rand(c, r, 75 + i) * 0.3)); block(px - T * 0.4 + rand(c, r, 80 + i) * T * 1.2, py - bh - (i > 2 ? R(T * 0.25) : 0), bw, bh, i % 3); } box(mid, py - R(T * 0.9), u, R(T * 0.6), S.trim); }
    else if (kind === 'vent') { box(mid - R(T * 0.5), py - 4 * u, T, 4 * u, ink); box(mid - R(T * 0.5) + 2 * u, py - 3 * u, T - 4 * u, 2 * u, S.glow); light(mid, py - 2 * u, 2.0, S.glow, 0.5); }
    else if (kind === 'monolith') { const mw = R(T * (0.35 + a * 0.3)), mh = R(T * (1.4 + b * 2.2)); box(mid - mw / 2, py - mh, mw, mh, mix(ink, S.rim, 0.12)); box(mid - mw / 2, py - mh, u, mh, mix(ink, S.rim, 0.6)); box(mid - mw / 2, py - mh, mw, u, S.rim); }
    else if (kind === 'post') { const ph = R(T * 1.1); box(mid - 2 * u, py - ph, 5 * u, ph, '#0b0b10'); for (let i = 0; i < ph - 2 * u; i += 6 * u) box(mid - 2 * u, py - ph + i, 5 * u, 3 * u, i % (12 * u) ? '#e8e0d0' : S.rim); box(mid - u, py - ph - 2 * u, 3 * u, 2 * u, S.rim); light(mid, py - ph, 0.9, S.rim, 0.35); }
  }

  // the painted dressing (tools/dressing): silhouettes that break the outline. Ground pieces lie on flat floor,
  // hanging pieces under flat ceiling with room to hang, props on long floors away from gates and from what the
  // room holds. Each is filled with the ground's own colour, so it joins the ground's shape; its lights stay lit.
  if (dress) {
    const C = dress.cell, used = [], busy = (room.objects || []).filter(o => o[0] !== 'enemy' && o[0] !== 'anchor').map(o => [o[1], h - o[2]]);
    for (const gt of room.gates) busy.push([(gt.box[0] + gt.box[2]) / 2, h - (gt.box[1] + gt.box[3]) / 2]);
    const sheets = {};
    const sheet = id => {
      if (sheets[id] !== undefined) return sheets[id];
      const m = dress.image(id), l = dress.image(id + '_l'); if (!m || !dress.places[id]) return (sheets[id] = null);
      const c2 = document.createElement('canvas'); c2.width = m.width; c2.height = m.height; const x2 = c2.getContext('2d');
      x2.drawImage(m, 0, 0); x2.globalCompositeOperation = 'source-in'; x2.fillStyle = shades[0]; x2.fillRect(0, 0, c2.width, c2.height);
      x2.globalCompositeOperation = 'source-over'; if (l) x2.drawImage(l, 0, 0);
      return (sheets[id] = { img: c2, pieces: dress.places[id] });
    };
    const own = sheet(room.zone), common = sheet('common');
    const pick = (kind, c, r, salt) => {
      const sh = own && (!common || rand(c, r, salt) < 0.7) ? own : common; if (!sh) return null;
      const list = sh.pieces.map((p, i) => [p, i]).filter(([p]) => p.kind === kind), [p, i] = list[(rand(c, r, salt + 1) * list.length) | 0];
      return { sh, p, i };
    };
    const free = (x, y, wd) => used.every(([ux, uy, uw]) => Math.abs(ux - x) > (uw + wd) / 2 + T * 1.5 || Math.abs(uy - y) > T * 3);
    const put = (q, x, y, anchorY, c, r) => {                         // x: centre, y: the floor or ceiling line
      const { sh, p, i } = q, flip = rand(c, r, 219) < 0.5, sx = i % 4 * C, sy = (i / 4 | 0) * C;
      g.save(); g.imageSmoothingEnabled = false; g.translate(R(x), R(y));
      if (flip) g.scale(-1, 1);
      g.drawImage(sh.img, sx, sy, C, C, -C / 2, -anchorY, C, C); g.restore();
      if (p.light) light(x + (flip ? -1 : 1) * (p.light[0] - C / 2), y + p.light[1] - anchorY, 1.5, p.light[2], 0.38);
      used.push([x, y, p.box[2] - p.box[0]]);
    };
    const flatFloor = (c, r, n) => { for (let i = -n; i <= n; i++) if (!solid(c + i, r) || !clear(c + i, r - 1)) return false; return true; };
    const flatRoof = (c, r, n) => { for (let i = -n; i <= n; i++) if (!solid(c + i, r) || !clear(c + i, r + 1)) return false; return true; };
    for (let r = 1; r < h - 1; r++) for (let c = 2; c < w - 2; c++) {
      if (d(c, r) !== 1) continue;
      const mid = c * T + T / 2;
      if (clear(c, r - 1) && flatFloor(c, r, 1)) {
        const q = rand(c, r, 210);
        if (q < 0.05 && flatFloor(c, r, 2)) {                         // a prop
          const k = pick('props', c, r, 211), tall = Math.ceil((dress.floor - k?.p.box[1]) / T) + 1;
          if (k && [-1, 0, 1].every(i => airAbove(c + i, r, tall)) && busy.every(([bx, by]) => Math.abs(bx - c) > 5 || Math.abs(by - r) > 5) && free(mid, r * T, k.p.box[2] - k.p.box[0])) put(k, mid, r * T + u, dress.floor, c, r);
        } else if (q < 0.33 && airAbove(c, r, 2)) {                   // something growing or lying on the floor
          const k = pick('ground', c, r, 213), half = Math.ceil((k?.p.box[2] - k?.p.box[0]) / 2 / T);
          if (k && flatFloor(c, r, Math.max(1, half - 1)) && airAbove(c, r, Math.ceil((dress.floor - k.p.box[1]) / T)) && free(mid, r * T, k.p.box[2] - k.p.box[0])) put(k, mid, r * T + u, dress.floor, c, r);
        }
      }
      if (clear(c, r + 1) && flatRoof(c, r, 1) && rand(c, r, 215) < 0.2) {      // something hanging
        const k = pick('hang', c, r, 216), drop = Math.ceil((k?.p.box[3] - dress.ceiling) / T) + 1, half = Math.ceil((k?.p.box[2] - k?.p.box[0]) / 2 / T);
        if (k && flatRoof(c, r, Math.max(1, half - 1)) && [-1, 0, 1].every(i => airBelow(c + i, r, drop)) && free(mid, (r + 1) * T, k.p.box[2] - k.p.box[0])) put(k, mid, (r + 1) * T - u, dress.ceiling, c, r);
      }
    }
  }

  // hazards: teeth pointing away from what they are fixed to, and pools
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const ch = raw(c, r), px = c * T, py = r * T;
    if (ch === '^') {
      const down = solid(c, r - 1) && !solid(c, r + 1), n = 3, sw = T / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
        const ww = Math.max(u, sw * (1 - j / 6) - u), hh = T * 0.75 / 6, yy = down ? py + j * hh : py + T - (j + 1) * hh;
        box(px + i * sw + (sw - ww) / 2, yy, ww, hh + 1, j < 2 ? mix(S.spike, S.crust, 0.55) : j > 4 ? '#ffffff' : S.spike);
      }
      box(px, down ? py : py + T - 2 * u, T, 2 * u, mix(S.spike, S.rock, 0.6));
    } else if (ch === '~') {
      const top = raw(c, r - 1) !== '~';
      g.globalAlpha = 0.78; box(px, py + (top ? 4 * u : 0), T, T - (top ? 4 * u : 0), S.liquid); g.globalAlpha = 1;
      if (top) { box(px, py + 4 * u, T, 2 * u, mix(S.liquid, '#ffffff', 0.55)); if (rand(c, r, 95) < 0.3) box(px + R(rand(c, r, 96) * T * 0.6), py + 7 * u, 4 * u, u, mix(S.liquid, '#ffffff', 0.35)); if (c % 4 === 0) light(px + T / 2, py + T * 0.6, 2.2, S.liquid, S.liquidGlow ?? 0.28); }
      else if (rand(c, r, 97) < 0.12) box(px + R(rand(c, r, 98) * T * 0.7), py + R(rand(c, r, 99) * T * 0.7), 3 * u, u, mix(S.liquid, '#ffffff', 0.25));
    } else if (ch && LOCKS.includes(ch)) {
      // locks stand open in this walk-through; they are drawn as what will close the way
      if (ch === 'T') { g.globalAlpha = 0.5; for (let i = 2; i < T; i += 6) box(px + i * u, py, 2 * u, T, '#ffb54a'); g.globalAlpha = 1; if ((c + r) % 3 === 0) light(px + T / 2, py + T / 2, 1.2, '#ffb54a', 0.2); }
      else if (ch === 'S') { g.globalAlpha = 0.45; for (let i = 0; i < T; i += 4 * u) box(px + i, py + ((i / (4 * u)) % 2 ? 2 * u : 0), 2 * u, T - 2 * u, '#b08cff'); g.globalAlpha = 1; if ((c + r) % 3 === 0) light(px + T / 2, py + T / 2, 1.2, '#b08cff', 0.22); }
      else if (ch === 'D') { g.globalAlpha = 0.8; box(px, py, T, 2 * u, S.trim); box(px, py + T - 2 * u, T, 2 * u, S.trim); for (let i = 0; i < T; i += 5 * u) box(px + i, py, 2 * u, T, trimLo); g.globalAlpha = 1; }
      else { g.globalAlpha = 0.6; block(px + u, py + u, T - 2 * u, T - 2 * u, 1); g.globalAlpha = 1; box(px + R(T * 0.3), py + 3 * u, u, R(T * 0.4), S.rock); box(px + R(T * 0.3), py + R(T * 0.5), R(T * 0.35), u, S.rock); }
    }
  }

  // what the room holds (enemies are not drawn yet)
  for (const [kind, ox, oy] of room.objects || []) {
    if (LOOT.has(kind)) continue;                                      // what she can take is drawn live (src/loot.js)
    const x = R(ox * T), y = R((h - oy) * T);
    if (kind === 'bench') {                                           // a dock: where she rests
      box(x - T, y - 3 * u, 2 * T, 3 * u, S.trim); box(x - T, y - 3 * u, 2 * T, u, trimHi); box(x - T + 2 * u, y - 6 * u, 3 * u, 3 * u, ink); box(x + T - 5 * u, y - 6 * u, 3 * u, 3 * u, ink);
      box(x - u, y - R(T * 2.2), 2 * u, R(T * 2.2) - 3 * u, ink); box(x - 3 * u, y - R(T * 2.2) - 4 * u, 6 * u, 5 * u, '#eafcff'); light(x, y - T * 2.2, 3.4, '#bfefff', 0.55);
    } else if (kind === 'pickup' || kind === 'health-shard' || kind === 'energy-shard' || kind === 'charm') {
      const col = kind === 'pickup' ? S.glow : kind === 'health-shard' ? '#ff6a8a' : kind === 'charm' ? '#ffe9a0' : '#8ad8ff', yy = y - R(T * 0.9);
      box(x - u, yy - 3 * u, 2 * u, 6 * u, col); box(x - 3 * u, yy - u, 6 * u, 2 * u, col); box(x - u, yy - u, 2 * u, 2 * u, '#ffffff'); light(x, yy, 1.1, col, 0.4);
    } else if (kind === 'currency-rock') {
      for (let i = 0; i < 3; i++) { g.save(); g.translate(x + (i - 1) * 5 * u, y); g.scale(1, -1); taper(0, 0, T * (0.5 + 0.25 * (i % 2)), 5 * u, '#e9c46a'); g.restore(); } light(x, y - T * 0.4, 1.3, '#e9c46a', 0.3);
    } else if (kind === 'energy-totem') {
      box(x - 2 * u, y - R(T * 1.6), 4 * u, R(T * 1.6), ink); box(x - 4 * u, y - R(T * 1.6) - 4 * u, 8 * u, 4 * u, '#8ad8ff'); box(x - 5 * u, y - 2 * u, 10 * u, 2 * u, ink); light(x, y - T * 1.7, 1.8, '#8ad8ff', 0.45);
    } else if (kind === 'ability') {
      box(x - T, y - 2 * u, 2 * T, 2 * u, S.trim); box(x - T, y - R(T * 3), 3 * u, R(T * 3), ink); box(x + T - 3 * u, y - R(T * 3), 3 * u, R(T * 3), ink); box(x - T, y - R(T * 3), 2 * T, 3 * u, ink);
      box(x - 3 * u, y - R(T * 1.6), 6 * u, 6 * u, '#ffffff'); box(x - 5 * u, y - R(T * 1.6) + 2 * u, 10 * u, 2 * u, '#ffffff'); light(x, y - T * 1.5, 4.5, '#ffffff', 0.6); light(x, y - T * 1.5, 2, S.rim, 0.6);
    } else if (kind === 'npc' || kind === 'map-seller' || kind === 'shop' || kind === 'rescue') {
      box(x - 4 * u, y - R(T * 1.1), 8 * u, R(T * 1.1), ink); box(x - 3 * u, y - R(T * 1.1) - 5 * u, 6 * u, 6 * u, ink); box(x - u, y - R(T * 1.1) - 3 * u, 3 * u, u, S.lamp);   // a hooded figure
      if (kind !== 'npc' && kind !== 'rescue') { box(x - R(T * 1.4), y - R(T * 2.2), R(T * 2.8), 3 * u, kind === 'shop' ? S.rim : S.trim); box(x - R(T * 1.4), y - R(T * 2.2), u, R(T * 2.2), ink); box(x + R(T * 1.4) - u, y - R(T * 2.2), u, R(T * 2.2), ink); }
      box(x + 7 * u, y - R(T * 0.8), u, R(T * 0.8), ink); box(x + 6 * u, y - R(T * 0.8) - 3 * u, 3 * u, 3 * u, S.lamp); light(x + 7 * u, y - T * 0.8, 1.9, S.lamp, 0.45);
    } else if (kind === 'stash' || kind === 'chest') {
      box(x - 6 * u, y - 7 * u, 12 * u, 7 * u, ink); box(x - 6 * u, y - 7 * u, 12 * u, 2 * u, S.trim); box(x - u, y - 5 * u, 2 * u, 2 * u, '#ffe9a0'); light(x, y - 4 * u, 1.0, '#ffe9a0', 0.3);
    }
  }

  // gates: a plate naming where each one leads, framed in that place's colour; side rooms get a door
  const plate = (cx, y, str, col) => {
    const s = u, pw = textWidth(str, s) + 8 * u, ph = 5 * s + 6 * u, x = R(Math.max(2 * u, Math.min(cv.width - pw - 2 * u, cx - pw / 2)));
    y = R(Math.max(2 * u, Math.min(cv.height - ph - 2 * u, y)));
    box(x, y, pw, ph, '#07080f'); box(x, y, pw, u, col); box(x, y + ph - u, pw, u, col); box(x, y, u, ph, col); box(x + pw - u, y, u, ph, col);
    text(g, str, x + 4 * u, y + 3 * u, s, mix(col, '#ffffff', 0.55)); light(x + pw / 2, y + ph / 2, 1.6, col, 0.3);
  };
  for (const gt of room.gates) {
    const z = zoneOf(gt.to), P = places[z] || { name: z, color: '#ffffff' }, same = z === room.zone;
    const str = same ? gt.to : P.name.replace(/^The /, ''), [x0, y0, x1, y1] = gt.box;
    if (gt.side === 'L') plate(textWidth(str, u) / 2 + 12 * u, (h - y1) * T + 3 * u, str, P.color);
    else if (gt.side === 'R') plate(cv.width - textWidth(str, u) / 2 - 12 * u, (h - y1) * T + 3 * u, str, P.color);
    else if (gt.side === 'T') plate((x0 + x1) / 2 * T, T * 0.4, str, P.color);
    else if (gt.side === 'B') plate((x0 + x1) / 2 * T, cv.height - T * 0.9, str, P.color);
    else {
      const dx = R(x0 * T), dy = R((h - y0) * T), dw = 2 * T, dh = R(T * 2.6);
      box(dx - 2 * u, dy - dh - 2 * u, dw + 4 * u, dh + 2 * u, ink); box(dx, dy - dh, dw, dh, mix(S.rock, P.color, 0.22)); box(dx + R(dw / 2) - u, dy - dh, u, dh, ink);
      box(dx - 2 * u, dy - dh - 2 * u, dw + 4 * u, u, P.color); light(dx + dw / 2, dy - dh / 2, 2.2, P.color, 0.3);
      plate(dx + dw / 2, dy - dh - 14 * u, str, P.color);
    }
  }

  const deep = (c0, r0, c1, r1) => { for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (d(c, r) !== 9) return false; return true; };
  return { canvas: cv, lights, deep };
}

// The silhouettes standing in the haze: one strip of columns per place, drawn so it repeats in both directions.
// `depth` 0 is the far strip (paler, smaller), 1 the near one.
export function paintBackdrop(S, depth, seed = 1) {
  const N = 512, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const g = cv.getContext('2d'), rand = hash(seed * 31 + depth * 7), hazeMid = mix(S.haze[0], S.haze[1], 0.5);
  const col = mix(hazeMid, S.sil, depth ? 0.36 : 0.17), edge = mix(col, S.haze[0], 0.25), sc = depth ? 1 : 0.6;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const win = (x, y, w, h) => { g.globalAlpha = depth ? 0.7 : 0.4; box(x, y, w, h, S.win); g.globalAlpha = 1; };
  const wrapY = (x, y, w, h, c) => { box(x, y, w, h, c); if (y + h > N) box(x, y - N, w, h, c); };
  let x = 0, i = 0;
  const col2 = (wMin, wMax, gapMin, gapMax, fn) => { while (x < N) { const cw = Math.min(N - x, Math.round((wMin + rand(i, 1) * (wMax - wMin)) * sc)); if (cw > 6) fn(x, cw, i); x += cw + Math.round((gapMin + rand(i, 2) * (gapMax - gapMin)) * sc); i++; } };
  const kind = S.back;
  if (kind === 'towers') col2(50, 120, 20, 90, (x, w, i) => { box(x, 0, w, N, col); box(x, 0, 1, N, edge); for (let k = 0; k < 9; k++) if (rand(i, 10 + k) < 0.5) { const wy = Math.round(rand(i, 30 + k) * 31) * 16, wx = x + 6 + Math.round(rand(i, 50 + k) * Math.max(0, w - 22)); win(wx, wy, 4 * sc + 1, 6 * sc + 1); win(wx + 7 * sc + 1, wy, 4 * sc + 1, 6 * sc + 1); } });
  else if (kind === 'girders' || kind === 'louvres') {
    col2(26, 46, 110, 220, (x, w, i) => { box(x, 0, 5 * sc, N, col); box(x + w - 5 * sc, 0, 5 * sc, N, col); for (let y = 0; y < N; y += 64) { box(x, y, w, 4 * sc, col); for (let k = 0; k < 16; k++) { box(x + k * (w - 4) / 16, y + k * 4, 4, 4, col); box(x + w - 4 - k * (w - 4) / 16, y + k * 4, 4, 4, col); } } });
    for (const y of [70, 326]) { box(0, y, N, 18 * sc, col); box(0, y, N, 1, edge); if (kind === 'louvres') for (let xx = 0; xx < N; xx += 16) box(xx, y + 22 * sc, 10, 3, col); else for (let xx = 8; xx < N; xx += 64) win(xx, y + 6 * sc, 10 * sc, 2); }
    if (kind === 'louvres') for (let y = 0; y < N; y += 12) if ((y / 12 | 0) % 8 < 5) box(120, y, 150 * sc, 4, col);
  } else if (kind === 'trunks') col2(16, 44, 30, 120, (x, w, i) => { for (let y = 0; y < N; y += 8) box(x + Math.sin(y / N * Math.PI * 2 * (1 + i % 2)) * 6 * sc, y, w, 8, col); for (let k = 0; k < 4; k++) { const by = rand(i, 10 + k) * N, len = (30 + rand(i, 20 + k) * 60) * sc, dir = k % 2 ? 1 : -1; wrapY(dir > 0 ? x + w : x - len, by, len, 5 * sc, col); for (let s = 0; s < 4; s++) { const sx = (dir > 0 ? x + w : x - len) + s * len / 4 + 3, sl = (20 + rand(i, 40 + k * 4 + s) * 50) * sc; wrapY(sx, by + 5 * sc, 1, sl, col); win(sx, (by + 5 * sc + sl) % N, 2, 2); } } });
  else if (kind === 'racks') col2(70, 110, 14, 40, (x, w, i) => { box(x, 0, 3, N, col); box(x + w - 3, 0, 3, N, col); for (let y = 0; y < N; y += 32) { box(x, y, w, 3, col); for (let k = 0; k * 20 * sc + 8 < w - 12; k++) { box(x + 6 + k * 20 * sc, y + 8, 14 * sc, 24, col); if (rand(i * 17 + k, y) < 0.35) win(x + 8 + k * 20 * sc, y + 11, 2, 2); } } });
  else if (kind === 'bales') col2(60, 130, 0, 50, (x, w, i) => { for (let y = 0; y < N; y += 32) { const o = (rand(i, y) - 0.5) * 14; box(x + o, y, w, 31, col); box(x + o, y, w, 1, edge); box(x + o + 4, y + 10, w - 8, 2, edge); } if (i % 3 === 0) { box(x + w / 2, 0, 3, N, col); wrapY(x - 40, 200, w + 80, 8 * sc, col); } });
  else if (kind === 'arcades') {
    for (let y = 0; y < N; y += 128) { box(0, y, N, 14 * sc, col); box(0, y, N, 1, edge); box(0, y + 14 * sc, N, 3, mix(col, S.sil, 0.5)); }
    col2(40, 90, 10, 50, (x, w, i) => { for (let y = 0; y < N; y += 128) { box(x, y + 40, w, 88, col); if (rand(i, y) < 0.7) { g.globalAlpha = depth ? 0.32 : 0.18; box(x + 5, y + 46, Math.max(6, w - 10), 4 * sc, rand(i, y + 1) < 0.5 ? S.win : S.rim); g.globalAlpha = 1; } } });
  } else if (kind === 'pipes') {
    col2(18, 50, 60, 170, (x, w, i) => { box(x, 0, w, N, col); box(x, 0, 2, N, edge); for (let y = 20; y < N; y += 96) box(x - 3, y, w + 6, 6, col); });
    for (const y of [150, 410]) { box(0, y, N, 26 * sc, col); box(0, y, N, 2, edge); for (let xx = 30; xx < N; xx += 128) box(xx, y - 3, 8, 26 * sc + 6, col); }
  } else if (kind === 'capacitors') col2(34, 60, 40, 110, (x, w, i) => { box(x + w / 2 - 3, 0, 6, N, col); for (let y = 0; y < N; y += 128) { box(x, y + 20, w, 70, col); for (let k = 0; k < 6; k++) box(x - 3, y + 24 + k * 11, w + 6, 4, col); win(x + w / 2 - 1, y + 96, 3, 3); } if (i % 2) wrapY(x - 60, 260 + (i % 3) * 40, 120, 3, col); });
  else if (kind === 'stacks') col2(30, 70, 50, 150, (x, w, i) => { box(x, 0, w, N, col); box(x, 0, 2, N, edge); for (let y = 30; y < N; y += 128) { box(x - 4, y, w + 8, 8, col); if (rand(i, y) < 0.6) win(x + 6, y + 40, w - 12, 3); } });
  else if (kind === 'shards') col2(8, 30, 90, 240, (x, w, i) => { const y0 = rand(i, 3) * N, len = 140 + rand(i, 4) * 220; wrapY(x, y0, w, len, col); wrapY(x, y0, 1, len, edge); for (let k = 0; k < 6; k++) win((x + 40 + rand(i, 10 + k) * 120) % N, rand(i, 20 + k) * N, 2, 2); });
  else if (kind === 'void') col2(2, 5, 120, 260, (x, w, i) => { box(x, 0, w, N, col); for (let k = 0; k < 2; k++) win((x + 30 + rand(i, 10 + k) * 90) % N, rand(i, 20 + k) * N, 2, 2); });
  return cv;
}

// A painted backdrop layer (tools/backdrop) coloured for a place: the gradient map of Motion Twin's method. The
// layer is grey, and its grey says how far away it is: each layer sits part of the way from the place's deep colour
// to the air behind it, its lighter and darker planes a step either side, and everything sinks into the mist toward
// the bottom, so no layer has a hard break with what is behind it. White marks are lights, in `lightCol`.
export function tintBackdrop(img, S, layer, body, lightCol) {
  const cv = document.createElement('canvas'), w = cv.width = img.width, h = cv.height = img.height, g = cv.getContext('2d');
  g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, w, h), q = px.data;
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const top = rgb(S.haze[0]), low = rgb(S.haze[1]), deep = lerp(low, [0, 0, 0], 0.62), bright = lerp(top, [255, 255, 255], 0.22), lamp = rgb(lightCol);
  const depth = { far: 0.74, mid: 0.5, near: 0.24 }[layer], lights = [];
  for (let y = 0; y < h; y++) {
    const t = Math.min(1, Math.max(0, (y - 33) / 360)), air = lerp(top, low, t), m = Math.min(1, Math.max(0, (y / h - 0.5) / 0.5)), mist = m * m * (3 - 2 * m);
    const f = depth + (0.93 - depth) * mist, base = lerp(deep, air, f), face = lerp(base, bright, 0.17 * (1 - mist)), shade = lerp(base, deep, 0.22 * (1 - mist));
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4; if (!q[k + 3]) continue;
      const v = q[k], c = v > 235 ? lamp : v > body + 9 ? face : v < body - 9 ? shade : base;
      if (v > 235) lights.push(x, y);
      q[k] = c[0]; q[k + 1] = c[1]; q[k + 2] = c[2];
    }
  }
  g.putImageData(px, 0, 0);
  g.globalCompositeOperation = 'lighter';                 // a little glow round each light
  for (let i = 0; i < lights.length; i += 2) if (i % 6 === 0) {
    const x = lights[i], y = lights[i + 1], r = layer === 'far' ? 5 : 8, gl = g.createRadialGradient(x, y, 0, x, y, r);
    gl.addColorStop(0, lightCol + '1c'); gl.addColorStop(1, lightCol + '00'); g.fillStyle = gl; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.globalCompositeOperation = 'source-over';
  return cv;
}

// The back wall of an enclosed room: one repeating piece of wall, close behind the playfield, in the place's deep
// colour. It is built of blocks or of plates (`plates`), stands on piers and ledges, and has openings cut through it
// (tall windows, a slot, a porthole, a breach) where the painted distance still shows.
export function paintWall(S, plates, seed = 1, feat = null) {
  const T = 22, CW = feat ? 64 : 32, CH = feat ? 20 : 24, cv = document.createElement('canvas'), w = cv.width = CW * T, h = cv.height = CH * T, g = cv.getContext('2d'), rand = hash(seed * 53 + 11);
  const deep = mix(S.haze[1], '#000000', 0.62), base = mix(deep, S.haze[1], 0.62), joint = mix(base, '#000000', 0.3), lite = mix(base, S.haze[1], 0.3), dim = mix(base, '#000000', 0.16), frame = mix(base, '#000000', 0.42);
  const box = (x, y, bw, bh, c) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
  box(0, 0, w, h, base);
  if (plates) {                                    // steel plates with seams and rivets
    const pw = 4 * T, ph = 3 * T;
    for (let r = 0; r < CH / 3; r++) for (let c = 0; c < CW / 4; c++) {
      const x = c * pw, y = r * ph, q = rand(c, r, 1);
      if (q < 0.16) box(x, y, pw, ph, lite); else if (q < 0.34) box(x, y, pw, ph, dim);
      box(x, y, pw, 1, joint); box(x, y, 1, ph, joint);
      for (const [dx, dy] of [[4, 4], [pw - 6, 4], [4, ph - 6], [pw - 6, ph - 6]]) box(x + dx, y + dy, 2, 2, joint);
      if (rand(c, r, 2) < 0.2) for (let k = 0; k < 4; k++) box(x + 14, y + 14 + k * 6, pw - 28, 2, joint);     // a vent
    }
  } else {                                         // blocks in courses, every other course shifted
    const bw = 2 * T, bh = T;
    for (let r = 0; r < CH; r++) for (let c = -1; c < CW / 2; c++) {
      const x = c * bw + (r % 2 ? T : 0), y = r * bh, q = rand(c + 40, r, 3);
      if (q < 0.13) box(x, y, bw, bh, lite); else if (q < 0.3) box(x, y, bw, bh, dim);
      box(x, y, bw, 1, joint); box(x, y, 1, bh, joint);
      if (x + bw > w) { if (q < 0.13) box(x - w, y, bw, bh, lite); else if (q < 0.3) box(x - w, y, bw, bh, dim); box(x - w, y, bw, 1, joint); }
    }
  }
  const piers = feat ? [0, 16, 32, 48] : [0, 16], BAND = (feat ? 10 : 12) * T;
  if (feat) {
    // the painted pieces: greys take the wall's own colours, white the place's light, cyan is cut through
    const { img, boxes, cw, ch, light, surface } = feat;
    const rgb = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const ramp = { 96: rgb(base), 122: rgb(mix(base, S.haze[1], surface ? 0.3 : 0.45)), 70: rgb(mix(base, '#000000', surface ? 0.22 : 0.3)), 46: rgb(mix(base, '#000000', 0.58)), 255: rgb(light) };
    const tinted = (src, soft) => {
      const tw = src.width, th = src.height, tint = document.createElement('canvas'), mask = document.createElement('canvas'); tint.width = mask.width = tw; tint.height = mask.height = th;
      const tg = tint.getContext('2d'), mg = mask.getContext('2d'); tg.drawImage(src, 0, 0);
      const im = tg.getImageData(0, 0, tw, th), mk = mg.createImageData(tw, th), d = im.data, m = mk.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        if (d[i] === 0 && d[i + 1] === 255) { d[i + 3] = 0; m[i + 3] = 255; continue; }
        const c = ramp[d[i]] || ramp[96]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
      }
      tg.putImageData(im, 0, 0); mg.putImageData(mk, 0, 0); return [tint, mask];
    };
    const [tint, mask] = tinted(img);
    // the painted surface: one panel to a bay, its edges under the piers and the ledge
    if (surface) {
      const [sf] = tinted(surface), pw2 = sf.width / 2, ph2 = sf.height / 2, ORDER = [[0, 2, 1, 0, 3, 2, 0, 1], [3, 0, 2, 1, 0, 3, 1, 2]];
      for (let b = 0; b < 2; b++) for (let i = 0; i < 4; i++) {
        const k = ORDER[b][i + (seed & 1 ? 4 : 0)], x = i * 16 * T + 2 * T + 154 - pw2 / 2, y = b * BAND + BAND - ph2, flip = rand(i, b, 12) < 0.5;
        g.save(); if (flip) { g.translate(x + pw2, y); g.scale(-1, 1); g.drawImage(sf, (k & 1) * pw2, (k >> 1) * ph2, pw2, ph2, 0, 0, pw2, ph2); } else g.drawImage(sf, (k & 1) * pw2, (k >> 1) * ph2, pw2, ph2, x, y, pw2, ph2); g.restore();
      }
    }
    // piers: the painted pier, lengthened with a slice of its own shaft to fill the bay from ledge to ledge
    const [px, , pw] = boxes[4], sx = 0 * cw + px, sy = ch, top = Math.floor(ch / 2), fill = BAND - ch;
    for (const c of piers) for (let b = 0; b < 2; b++) {
      const x = c * T + Math.round((2 * T - pw) / 2), y = b * BAND;
      g.clearRect(x, y, pw, BAND); box(x, y, pw, BAND, base);
      g.drawImage(tint, sx, sy, pw, top, x, y, pw, top);
      g.drawImage(tint, sx, sy + top - Math.floor(fill / 2), pw, fill, x, y + top, pw, fill);
      g.drawImage(tint, sx, sy + top, pw, ch - top, x, y + top + fill, pw, ch - top);
    }
    for (const r of [0, 1]) { box(0, r * BAND, w, 8, frame); box(0, r * BAND + 8, w, 3, lite); }
    // two pieces to a bay; the wrong thing once in the whole run, three slots left as plain wall
    const SLOTS = [[0, 5, 1, 3, 6, 2, -1, 0], [6, 2, 7, -1, 3, 1, 5, -1]], seen = {};
    for (let b = 0; b < 2; b++) SLOTS[b].forEach((k, i) => {
      if (k < 0) return;
      const [bx, by, bw, bh] = boxes[k], cx = (i >> 1) * 16 * T + 2 * T + (i & 1 ? 231 : 77), cy = b * BAND + 11 + (BAND - 11) / 2;
      const x = Math.round(cx - bw / 2), y = Math.round(cy - bh / 2) + Math.round((rand(i, b, 9) - 0.5) * 16), fx = (k % 4) * cw + bx, fy = (k >> 2) * ch + by, flip = seen[k]; seen[k] = 1;
      for (const [src, op] of [[mask, 'destination-out'], [tint, 'source-over']]) {
        g.save(); g.globalCompositeOperation = op;
        if (flip) { g.translate(x + bw, y); g.scale(-1, 1); g.drawImage(src, fx, fy, bw, bh, 0, 0, bw, bh); } else g.drawImage(src, fx, fy, bw, bh, x, y, bw, bh);
        g.restore();
      }
    });
    return cv;
  }
  for (const c of [0, 16]) { box(c * T, 0, 2 * T, h, dim); box(c * T, 0, 2, h, joint); box(c * T + 2 * T - 2, 0, 2, h, joint); }     // piers
  for (const r of [0, 12]) { box(0, r * T, w, 8, frame); box(0, r * T + 8, w, 3, lite); }                                            // ledges
  // openings: [left, top, width, height, kind] in tiles
  const hole = (x, y, bw, bh) => g.clearRect(x, y, bw, bh);
  for (const [c, r, cw, ch, kind] of [[4, 2, 3, 7, 'arch'], [9, 3, 3, 6, 'arch'], [20, 2, 8, 3, 'slot'], [23, 7, 3, 3, 'round'], [5, 14, 4, 6, 'arch'], [19, 15, 9, 6, 'breach'], [12, 16, 2, 4, 'slot']]) {
    const x = c * T, y = r * T, bw = cw * T, bh = ch * T;
    if (kind === 'breach') { for (let k = 0; k < bw; k += 11) { const a = Math.round(rand(k, 5, 4) * T * 1.5), b = Math.round(rand(k, 6, 4) * T * 1.5); box(x + k - 2, y + a - 2, 15, bh - a - b + 4, frame); } for (let k = 0; k < bw; k += 11) { const a = Math.round(rand(k, 5, 4) * T * 1.5), b = Math.round(rand(k, 6, 4) * T * 1.5); hole(x + k, y + a, 11, bh - a - b); } continue; }
    box(x - 4, y - 4, bw + 8, bh + 8, frame); box(x - 6, y + bh + 4, bw + 12, 4, lite);
    if (kind === 'round') { for (let yy = 0; yy < bh; yy += 2) { const d = Math.sqrt(Math.max(0, 1 - ((yy + 1 - bh / 2) / (bh / 2)) ** 2)) * bw / 2; hole(Math.round(x + bw / 2 - d), y + yy, Math.round(d * 2), 2); } }
    else if (kind === 'arch') { const rad = bw / 2; for (let yy = 0; yy < rad; yy += 2) { const d = Math.sqrt(Math.max(0, 1 - ((rad - yy - 1) / rad) ** 2)) * rad; hole(Math.round(x + rad - d), y + yy, Math.round(d * 2), 2); } hole(x, y + rad, bw, bh - rad); }
    else hole(x, y, bw, bh);
    if (kind !== 'round') for (let k = 1; k * 2 * T < bw + 1 && cw > 2; k++) if (k * 2 * T < bw) box(x + k * 2 * T - 2, y, 4, bh, frame);   // bars
    if (kind === 'arch') box(x, y + Math.round(bh * 0.55), bw, 3, frame);
  }
  return cv;
}
