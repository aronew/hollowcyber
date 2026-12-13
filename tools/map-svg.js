#!/usr/bin/env node
'use strict';
// Draws a world as a labelled SVG map: its levels in rows by depth, rooms by place, the lifts between a gatehouse and
// the relay below, the seals, the vaults and their tools.
// Usage: node tools/map-svg.js [--world N] [out.svg]      (default: map.svg beside the world's world.json)
const fs = require('fs'), path = require('path'), P = require('./paths.js');
const dir = P.worldDir(), args = process.argv.slice(2).filter((a, i, all) => a !== '--world' && all[i - 1] !== '--world');
const W = JSON.parse(fs.readFileSync(path.join(dir, 'world.json'), 'utf8')), out = args[0] || path.join(dir, 'map.svg');
const byId = new Map(W.rooms.map(r => [r.id, r])), place = Object.fromEntries(W.biomes.map(b => [b.id, b])), placed = W.rooms.filter(r => !r.interior && r.x !== null && r.x !== undefined);
const LOCK = { dash: '#ffb14a', wall: '#5fd0ff', doublejump: '#7dffb0', shadowdash: '#ff5fa8', dive: '#c58bff', swim: '#6fe3e0', longdash: '#ff7a5a', light: '#fff2a8', lever: '#9aa3b2' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const PAD = 40, LEG = 400, x0 = Math.min(...placed.map(r => r.x)), x1 = Math.max(...placed.map(r => r.x + r.w)), y0 = Math.min(...placed.map(r => r.y)), y1 = Math.max(...placed.map(r => r.y + r.h));
const width = x1 - x0 + PAD * 2 + LEG, height = Math.max(y1 - y0 + PAD * 2, 760), X = x => PAD + (x - x0), Y = y => PAD + (y1 - y);      // world y points up, SVG y points down
const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="ui-monospace, Menlo, Consolas, monospace">`, `<rect width="${width}" height="${height}" fill="#0b0d12"/>`];
const door = (r, g) => [X(r.x + g.pos + 1), Y(r.y + 3)];
// the lifts first, so the rooms sit on top of them
for (const r of placed) for (const g of r.gates) if (g.lift) {
  const far = byId.get(g.to), [ax, ay] = door(r, g), [bx, by] = door(far, far.gates.find(h => h.id === g.entry)), col = g.lock ? LOCK[g.lock] : place[g.lift].color;
  o.push(`<path d="M${ax} ${ay} C${ax} ${(ay + by) / 2} ${bx} ${(ay + by) / 2} ${bx} ${by}" stroke="${col}" stroke-opacity="0.7" stroke-width="${g.lock ? 1.6 : 2.2}" ${g.lock ? 'stroke-dasharray="6 5" ' : ''}fill="none"><title>lift from ${esc(place[r.place].name)} down to ${esc(place[g.lift].name)}${g.lock ? ', sealed: needs ' + esc(W.abilities[g.lock].name) : ''}</title></path>`);
}
for (const r of placed) {
  const b = place[r.place] || place[r.zone], c = b.color, what = r.relay ? 'relay' : r.gatehouse ? 'gatehouse' : r.ability ? 'vault' : '';
  o.push(`<rect x="${X(r.x)}" y="${Y(r.y + r.h)}" width="${r.w}" height="${r.h}" fill="${c}" fill-opacity="${r.relay ? 0.5 : r.dark ? 0.1 : 0.24}" stroke="${c}" stroke-width="${r.gatehouse || r.relay ? 2.4 : 1.2}"><title>${esc(r.id)} ${esc(b.name)} ${what} ${r.w}x${r.h}${r.dark ? ' unlit' : ''}${r.reason ? ' · ' + esc(r.reason) : ''}</title></rect>`);
  o.push(`<text x="${X(r.x) + 3}" y="${Y(r.y + r.h) + 10}" font-size="8" fill="${c}" fill-opacity="0.8">${esc(r.id)}${r.relay ? ' relay' : r.gatehouse ? ' gate' : ''}</text>`);
  if (r.ability) { const cx = X(r.x + r.w / 2), cy = Y(r.y + r.h / 2), col = LOCK[r.ability]; o.push(`<path d="M${cx} ${cy - 7} L${cx + 7} ${cy} L${cx} ${cy + 7} L${cx - 7} ${cy} Z" fill="${col}" stroke="#0b0d12"/><text x="${cx}" y="${cy - 11}" font-size="11" font-weight="700" text-anchor="middle" fill="${col}" stroke="#0b0d12" stroke-width="3" paint-order="stroke">${esc(W.abilities[r.ability].name)}</text>`); }
  if (r.id === W.core) { const cx = X(r.x + r.w / 2), cy = Y(r.y + r.h / 2); o.push(`<circle cx="${cx}" cy="${cy}" r="8" fill="none" stroke="#ff5fa8" stroke-width="2"/><text x="${cx}" y="${cy - 12}" font-size="12" font-weight="700" text-anchor="middle" fill="#ff5fa8" stroke="#0b0d12" stroke-width="3" paint-order="stroke">THE CORE</text>`); }
  for (const g of r.gates) {
    if (g.side === 'D') { if (!g.lift && !g.arrival) o.push(`<circle cx="${X(r.x + g.pos + 1)}" cy="${Y(r.y + 3)}" r="2.4" fill="#0b0d12" stroke="#e6e9ef"><title>door to ${esc(g.to)}: ${esc(byId.get(g.to).content || 'side room')}</title></circle>`); continue; }
    if (!g.lock) continue;
    const [gx, gy] = g.side === 'L' ? [r.x + 2, r.y + g.pos + 2] : g.side === 'R' ? [r.x + r.w - 2, r.y + g.pos + 2] : g.side === 'T' ? [r.x + g.pos + 2, r.y + r.h - 2] : [r.x + g.pos + 2, r.y + 2];
    o.push(`<rect x="${X(gx) - 3}" y="${Y(gy) - 3}" width="6" height="6" fill="${LOCK[g.lock] || '#f00'}" stroke="#0b0d12"><title>${esc(r.id)} to ${esc(g.to)}: sealed, needs ${esc(g.lock)}</title></rect>`);
  }
}
for (const b of W.biomes) {                                          // each level's name, over its relay
  const r = byId.get(W.relays[b.id]); if (!r) continue;
  o.push(`<text x="${X(r.x)}" y="${Y(r.y + r.h) - 8}" font-size="15" font-weight="700" fill="${b.color}" stroke="#0b0d12" stroke-width="4" paint-order="stroke">${esc(b.name.toUpperCase())}</text>`);
}
let lx = x1 - x0 + PAD * 2 + 10, ly = PAD + 6;
const T = (s, size = 13, fill = '#e6e9ef', weight = 400) => { o.push(`<text x="${lx}" y="${ly}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(s)}</text>`); ly += size + 7; };
T('THE DESCENT', 20, '#ffffff', 700); T(`seed ${W.seed} · ${W.rooms.length} rooms · every run starts at the top`, 12, '#9aa3b2'); ly += 8;
T('LEVELS (depth · rooms · lifts down)', 12, '#9aa3b2', 700);
for (const b of W.biomes) {
  if (b.depth === undefined || !W.relays[b.id]) continue;
  o.push(`<rect x="${lx}" y="${ly - 11}" width="14" height="12" fill="${b.color}" fill-opacity="0.35" stroke="${b.color}"/><text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">${esc(b.name)}</text><text x="${lx + 170}" y="${ly}" font-size="12" fill="#9aa3b2">depth ${b.depth} · ${b.rooms}</text>`); ly += 15;
  const down = W.lifts.filter(l => l.from === b.id).map(l => place[l.to].name + (l.needs ? ' (' + W.abilities[l.needs].name + ')' : ''));
  o.push(`<text x="${lx + 22}" y="${ly}" font-size="10.5" fill="#6d7686">${esc(down.length ? 'down to ' + down.join(', ') : 'the core')}${b.tool ? ' · vault: ' + esc(W.abilities[b.tool].name) : ''}</text>`); ly += 19;
}
ly += 8; T('MARKS', 12, '#9aa3b2', 700);
for (const [mark, say] of [[`<path d="M${lx} ${ly - 5} h14" stroke="#e6e9ef" stroke-width="2.2"/>`, 'lift, open on the first run'], [`<path d="M${lx} ${ly - 5} h14" stroke="${LOCK.dash}" stroke-width="1.6" stroke-dasharray="4 3"/>`, 'lift sealed by a tool (its colour)'], [`<rect x="${lx + 3}" y="${ly - 9}" width="7" height="7" fill="${LOCK.dive}"/>`, 'sealed branch: a tool opens it'], [`<path d="M${lx + 7} ${ly - 11} l6 6 l-6 6 l-6 -6 Z" fill="${LOCK.wall}"/>`, 'vault: a tool, kept for good'], [`<circle cx="${lx + 7}" cy="${ly - 5}" r="3" fill="#0b0d12" stroke="#e6e9ef"/>`, 'door to a side room']]) { o.push(mark + `<text x="${lx + 22}" y="${ly}" font-size="13" fill="#e6e9ef">${esc(say)}</text>`); ly += 20; }
ly += 10; T('1 px = 1 tile · a screen is 29 x 17 tiles', 11, '#9aa3b2'); o.push(`<rect x="${lx}" y="${ly - 6}" width="29.2" height="16.6" fill="none" stroke="#9aa3b2"/>`, '</svg>');
fs.writeFileSync(out, o.join('\n'));
console.log('wrote', path.relative(process.cwd(), out), `${width}x${height}`);
