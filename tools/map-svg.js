#!/usr/bin/env node
'use strict';
// Draws world/world.json as a labelled SVG map: rooms by biome, gates, locks, docks (benches), abilities.
// Usage: node tools/map-svg.js [world/world.json] [world/map.svg]
const fs = require('fs'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'world', 'world.json');
const out = process.argv[3] || path.join(path.dirname(file), 'map.svg');
const W = JSON.parse(fs.readFileSync(file, 'utf8'));
const byId = new Map(W.rooms.map(r => [r.id, r]));
const zone = Object.fromEntries(W.biomes.map(b => [b.id, b]));
const placed = W.rooms.filter(r => r.x !== null);
const LOCK = { dash: '#ffb000', wall: '#00e0c6', doublejump: '#ff6ad5', shadowdash: '#b18cff', dive: '#ff7a3d', swim: '#7fd1ff', longdash: '#f7f06d', light: '#ffffff', lever: '#9aa3b2' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

const PAD = 40, LEG = 380;
const x0 = Math.min(...placed.map(r => r.x)), x1 = Math.max(...placed.map(r => r.x + r.w));
const y0 = Math.min(...placed.map(r => r.y)), y1 = Math.max(...placed.map(r => r.y + r.h));
const mapW = x1 - x0, mapH = y1 - y0, width = mapW + PAD * 2 + LEG, height = Math.max(mapH + PAD * 2, 900);
const X = x => PAD + (x - x0), Y = y => PAD + (y1 - y); // world y points up, SVG y points down

const o = [];
o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="ui-monospace, Menlo, Consolas, monospace">`);
o.push(`<rect width="${width}" height="${height}" fill="#0b0d12"/>`);

// rooms
for (const r of placed) {
  const c = zone[r.zone].color;
  o.push(`<rect x="${X(r.x)}" y="${Y(r.y + r.h)}" width="${r.w}" height="${r.h}" fill="${c}" fill-opacity="${r.dark ? 0.1 : 0.26}" stroke="${c}" stroke-width="1.5"><title>${esc(r.id)} ${esc(zone[r.zone].name)} ${r.w}x${r.h}${r.dark ? ' dark' : ''}${r.content ? ' ' + esc(r.content) : ''}</title></rect>`);
  o.push(`<text x="${X(r.x) + 3}" y="${Y(r.y + r.h) + 10}" font-size="8" fill="${c}" fill-opacity="0.75">${esc(r.id)}</text>`);
}
// biome names at the centre of their rooms
for (const b of W.biomes) {
  const rs = placed.filter(r => r.zone === b.id); if (!rs.length) continue;
  const area = rs.reduce((a, r) => a + r.w * r.h, 0);
  const cx = rs.reduce((a, r) => a + (r.x + r.w / 2) * r.w * r.h, 0) / area, cy = rs.reduce((a, r) => a + (r.y + r.h / 2) * r.w * r.h, 0) / area;
  const size = rs.length > 5 ? 30 : 18;
  o.push(`<text x="${X(cx)}" y="${Y(cy)}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${b.color}" stroke="#0b0d12" stroke-width="5" paint-order="stroke" letter-spacing="1">${esc(b.name.toUpperCase())}</text>`);
}
// gates: each sits on the edge shared with the neighbour room
const side = (r, g) => g.side === 'L' ? [r.x, r.y + g.pos + 2] : g.side === 'R' ? [r.x + r.w, r.y + g.pos + 2] : g.side === 'T' ? [r.x + g.pos + 2, r.y + r.h] : [r.x + g.pos + 2, r.y];
for (const r of placed) for (const g of r.gates) {
  if (g.side === 'D') { // door to a side room: a small marker on the floor line
    const d = byId.get(g.to); o.push(`<circle cx="${X(r.x + g.pos)}" cy="${Y(r.y + 4)}" r="2.6" fill="#0b0d12" stroke="#e6e9ef" stroke-width="1"><title>door to ${esc(d.id)}: ${esc(d.content || 'side room')}</title></circle>`); continue;
  }
  const [gx, gy] = side(r, g), lock = g.lock, vert = g.side === 'L' || g.side === 'R';
  const col = lock ? LOCK[lock] || '#ff0000' : '#e6e9ef';
  if (!lock && g.lockFar) continue; // the locked side draws this gate
  const sz = lock ? 4.5 : 2.5;
  // nudge a lock marker into the room that holds the lock, so both sides of a shared edge stay readable
  const nx = lock ? (g.side === 'L' ? 4 : g.side === 'R' ? -4 : 0) : 0, ny = lock ? (g.side === 'B' ? 4 : g.side === 'T' ? -4 : 0) : 0;
  o.push(`<rect x="${X(gx + nx) - (vert ? sz / 2 : sz)}" y="${Y(gy + ny) - (vert ? sz : sz / 2)}" width="${vert ? sz : sz * 2}" height="${vert ? sz * 2 : sz}" fill="${col}"${lock ? ' stroke="#0b0d12" stroke-width="0.8"' : ''}><title>${esc(r.id)} to ${esc(g.to)}${lock ? ' needs ' + esc(lock) : ''}</title></rect>`);
}
// docks, abilities, start
for (const r of placed) {
  const cx = X(r.x + r.w / 2), cy = Y(r.y + r.h / 2);
  if (r.bench) o.push(`<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" rx="1.5" fill="#36e0ff" stroke="#0b0d12" stroke-width="1"><title>dock (save point) in ${esc(r.id)}</title></rect>`);
  if (r.ability) {
    const a = W.abilities[r.ability], col = LOCK[r.ability] || '#fff', dy = r.bench ? -14 : 0;
    o.push(`<path d="M${cx} ${cy + dy - 8} L${cx + 8} ${cy + dy} L${cx} ${cy + dy + 8} L${cx - 8} ${cy + dy} Z" fill="${col}" stroke="#0b0d12" stroke-width="1.2"/>`);
    o.push(`<text x="${cx}" y="${cy + dy - 12}" font-size="13" font-weight="700" text-anchor="middle" fill="${col}" stroke="#0b0d12" stroke-width="3" paint-order="stroke">${esc(a.name)}</text>`);
  }
}
const st = byId.get(W.start);
o.push(`<text x="${X(st.x + st.w / 2)}" y="${Y(st.y + st.h / 2) + 24}" font-size="13" font-weight="700" text-anchor="middle" fill="#ffffff" stroke="#0b0d12" stroke-width="3" paint-order="stroke">START</text>`);
// legend
let lx = mapW + PAD * 2 + 10, ly = PAD + 6;
const T = (s, size = 13, fill = '#e6e9ef', weight = 400) => { o.push(`<text x="${lx}" y="${ly}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(s)}</text>`); ly += size + 7; };
T('WORLD MAP', 20, '#ffffff', 700);
T(`seed ${W.seed} · ${W.rooms.length} rooms · ${W.stats.benches} docks`, 12, '#9aa3b2'); ly += 8;
T('BIOMES (tier · rooms)', 12, '#9aa3b2', 700);
for (const b of W.biomes) { o.push(`<rect x="${lx}" y="${ly - 11}" width="14" height="12" fill="${b.color}" fill-opacity="0.35" stroke="${b.color}"/>`); o.push(`<text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">${esc(b.name)}</text><text x="${lx + 170}" y="${ly}" font-size="12" fill="#9aa3b2">tier ${b.tier} · ${b.rooms}</text>`); ly += 20; }
ly += 10; T('ABILITIES (diamond = where found)', 12, '#9aa3b2', 700);
const order = W.stats.progression.map(s => s.ability).filter(Boolean);
for (const k of order) { const a = W.abilities[k], col = LOCK[k]; o.push(`<path d="M${lx + 7} ${ly - 11} L${lx + 14} ${ly - 4} L${lx + 7} ${ly + 3} L${lx} ${ly - 4} Z" fill="${col}"/>`); o.push(`<text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">${esc(a.name)}</text><text x="${lx + 170}" y="${ly}" font-size="12" fill="#9aa3b2">${esc(a.at)} · ${esc(zone[a.zone].name)}</text>`); ly += 20; }
ly += 10; T('GATES', 12, '#9aa3b2', 700);
o.push(`<rect x="${lx + 3}" y="${ly - 10}" width="5" height="10" fill="#e6e9ef"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">open gate</text>`); ly += 20;
o.push(`<rect x="${lx + 2}" y="${ly - 11}" width="8" height="13" fill="${LOCK.dash}"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">locked: colour = ability needed</text>`); ly += 20;
o.push(`<rect x="${lx + 2}" y="${ly - 11}" width="8" height="13" fill="${LOCK.lever}"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">one-way shortcut (opens from far side)</text>`); ly += 20;
o.push(`<circle cx="${lx + 6}" cy="${ly - 5}" r="3.5" fill="#0b0d12" stroke="#e6e9ef"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">door to a side room</text>`); ly += 20;
o.push(`<rect x="${lx + 1}" y="${ly - 11}" width="10" height="10" rx="2" fill="#36e0ff"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">dock (save point)</text>`); ly += 20;
o.push(`<rect x="${lx}" y="${ly - 11}" width="14" height="12" fill="#8d99ae" fill-opacity="0.1" stroke="#8d99ae"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">dim fill = unlit room</text>`); ly += 30;
T('1 px = 1 tile · a screen is 29 x 17 tiles', 11, '#9aa3b2');
o.push(`<rect x="${lx}" y="${ly - 6}" width="29.2" height="16.6" fill="none" stroke="#9aa3b2"/>`);
o.push('</svg>');
fs.writeFileSync(out, o.join('\n'));
console.log('wrote', path.relative(process.cwd(), out), `${width}x${height}`);
