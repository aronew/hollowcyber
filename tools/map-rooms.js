#!/usr/bin/env node
'use strict';
// Draws the world with every room's tile grid in place, 1 pixel per tile: rock dim, open space in the biome's colour.
// Rooms behind doors have no place on the map, so they are laid out in a block to the right.
// Usage: node tools/map-rooms.js [--world N] [out.png]      (default docs/world-rooms.png)
const fs = require('fs'), path = require('path');
const kit = require('./kit.js');
const { canvas } = require(path.join(kit.dir, 'scripts', 'render.js')); // the kit's dependency-free PNG writer
const P = require('./paths.js'), dir = P.worldDir(), args = process.argv.slice(2).filter((a, i, all) => a !== '--world' && all[i - 1] !== '--world');
const root = path.join(__dirname, '..'), out = args[0] || path.join(root, 'docs', 'world-rooms.png');
const W = JSON.parse(fs.readFileSync(path.join(dir, 'world.json'), 'utf8'));
const zone = Object.fromEntries(W.biomes.map(b => [b.id, b]));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mul = (c, k) => c.map(v => Math.min(255, Math.round(v * k)));
const BG = [11, 13, 18];
const TILE = { '^': [255, 70, 70], '~': [70, 230, 160], T: [255, 200, 40], S: [177, 140, 255], D: [255, 122, 61], B: [200, 170, 120] };
const LOCK = { dash: '#ffb000', wall: '#00e0c6', doublejump: '#ff6ad5', shadowdash: '#b18cff', dive: '#ff7a3d', swim: '#7fd1ff', longdash: '#f7f06d', light: '#ffffff', lever: '#9aa3b2' };
// 3x5 digits and R, for room numbers
const FONT = { R: '110101110101101', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };

const placed = W.rooms.filter(r => !r.interior && r.x !== null && r.x !== undefined), inside = W.rooms.filter(r => !placed.includes(r));
const PAD = 30, x0 = Math.min(...placed.map(r => r.x)), x1 = Math.max(...placed.map(r => r.x + r.w)), y0 = Math.min(...placed.map(r => r.y)), y1 = Math.max(...placed.map(r => r.y + r.h));
const COLS = 5, GAP = 8, blockW = COLS * 40 + (COLS - 1) * GAP, blockX = x1 + 60;
const width = (x1 - x0) + PAD * 2 + 60 + blockW, height = Math.max((y1 - y0) + PAD * 2, PAD * 2 + Math.ceil(inside.length / COLS) * (25 + GAP));
const cv = canvas(width, height, BG);
const text = (s, px, py, c) => { [...s].forEach((ch, k) => { const f = FONT[ch]; if (!f) return; for (let i = 0; i < 15; i++) if (f[i] === '1') cv.rect(px + k * 4 + (i % 3), py + Math.floor(i / 3), px + k * 4 + (i % 3) + 1, py + Math.floor(i / 3) + 1, c); }); };

let drawn = 0, missing = 0;
function draw(r, left, top) { // left, top: canvas pixel of the room's top-left tile
  const c = rgb(zone[r.zone].color), rock = mul(c, 0.2), air = mul(c, r.dark ? 0.42 : 0.78), plat = mul(c, 0.36);
  const f = path.join(dir, 'rooms', r.id + '.json');
  if (fs.existsSync(f)) { drawn++; const R = JSON.parse(fs.readFileSync(f, 'utf8'));
    R.grid.forEach((row, ty) => { for (let x = 0; x < R.w; x++) { const ch = row[x]; cv.rect(left + x, top + ty, left + x + 1, top + ty + 1, ch === '.' ? air : ch === 'p' || ch === 'C' ? plat : TILE[ch] || rock); } });
    for (const g of R.gates) { const b = g.box, col = g.lift && !g.lock ? [157, 255, 176] : g.arrival ? [90, 110, 100] : g.lock ? rgb(LOCK[g.lock] || '#ff0000') : [255, 255, 255];
      cv.rect(left + Math.max(0, Math.min(R.w - 1, b[0])), top + R.h - Math.max(1, Math.min(R.h, b[3])), left + Math.max(1, Math.min(R.w, b[2])), top + R.h - Math.max(0, Math.min(R.h - 1, b[1])) + (g.side === 'D' ? 2 : 0), col); }
    for (const o of R.objects || []) if (o.kind === 'bench' || o.kind === 'ability') cv.rect(left + o.x - 1.5, top + R.h - o.y - 3, left + o.x + 1.5, top + R.h - o.y, o.kind === 'bench' ? [54, 224, 255] : [255, 255, 255]);
    if (!R.verify.ok) cv.frame(left - 2, top - 2, left + r.w + 2, top + r.h + 2, [255, 0, 0], 1);
  } else { missing++; cv.rect(left, top, left + r.w, top + r.h, mul(c, 0.12)); }
  cv.frame(left, top, left + r.w, top + r.h, mul(c, 0.55), 1);
  text(r.id, left + 2, top + 2, mul(c, 1.25));
}
for (const r of placed) draw(r, PAD + (r.x - x0), PAD + (y1 - (r.y + r.h)));
inside.forEach((r, k) => draw(r, PAD + (blockX - x0) + (k % COLS) * (40 + GAP), PAD + Math.floor(k / COLS) * (25 + GAP)));
fs.mkdirSync(path.dirname(out), { recursive: true }); cv.save(out);
console.log('wrote', path.relative(process.cwd(), out), `${width}x${height}`, `${drawn} rooms drawn` + (missing ? `, ${missing} without a grid` : ''));
