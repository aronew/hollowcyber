// Packs the world for the game: every room's grid, gates and contents in one file (public/world/pack.json).
// Rows are run-length coded ("12#30.5#"), which takes the 1.7 MB of room files down to a few hundred kB.
//   node tools/pack-world.js
const fs = require('node:fs');
const world = JSON.parse(fs.readFileSync('world/world.json', 'utf8'));
const plan = JSON.parse(fs.readFileSync('design/biomes.json', 'utf8'));
const rle = row => row.replace(/(.)\1+/g, (m, c) => m.length + c);
const rooms = {}, count = {}, fixed = { dropped: 0, cut: 0, sealed: 0, moved: 0, lost: 0 };

// The builder's rooms are blockouts, and three things in them read as mistakes once drawn. They are put right here,
// so the room files stay as the builder made them:
//   - hazards hanging in mid-air (a row of spikes across the mouth of a pit): they go down to the pit's floor, or
//     are taken out where there is no pit under them
//   - hazards and enemies in pockets of air that no gate connects to: hazards are taken out, enemies moved
//   - enemy marks on top of each other, or beside a gate: moved to the nearest free floor at least 9 tiles from the
//     next mark, or dropped if there is none
function tidy(r) {
  const W = r.w, H = r.h, g = r.grid.map(row => row.split(''));
  const ch = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? '#' : g[H - 1 - y][x]), set = (x, y, c) => { g[H - 1 - y][x] = c; };
  const solid = c => c === '#' || c === 'p', haz = c => c === '^' || c === '~';
  // hazards with nothing under them and nothing over them
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (!haz(ch(x, y)) || solid(ch(x, y - 1)) || haz(ch(x, y - 1)) || solid(ch(x, y + 1))) continue;
    let x1 = x; while (x1 + 1 < W && haz(ch(x1 + 1, y)) && !solid(ch(x1 + 1, y - 1)) && !haz(ch(x1 + 1, y - 1)) && !solid(ch(x1 + 1, y + 1))) x1++;
    const land = []; for (let i = x; i <= x1; i++) { let f = y - 1; while (f > 0 && !solid(ch(i, f - 1)) && !haz(ch(i, f))) f--; land.push(f); }
    const low = Math.min(...land), pit = low > 0 && y - low >= 2 && y - low <= 16 && solid(ch(x - 1, low)) && solid(ch(x1 + 1, low));
    for (let i = x; i <= x1; i++) { const c = ch(i, y); set(i, y, '.'); if (pit && ch(i, low) === '.') { set(i, low, c); fixed.dropped++; } else fixed.cut++; }
    x = x1;
  }
  // the air a gate connects to
  const open = new Uint8Array(W * H), todo = [];
  for (const gt of r.gates) {
    const [x0, y0, x1, y1] = gt.box;
    if (gt.side === 'L' || gt.side === 'R') for (let y = Math.floor(y0); y < Math.ceil(y1); y++) todo.push([gt.side === 'L' ? 0 : W - 1, y]);
    else if (gt.side === 'T' || gt.side === 'B') for (let x = Math.floor(x0); x < Math.ceil(x1); x++) todo.push([x, gt.side === 'T' ? H - 1 : 0]);
    else todo.push([Math.floor((x0 + x1) / 2), Math.floor(y0)]);
  }
  for (const rs of r.respawns || []) todo.push([Math.floor(rs[0]), Math.floor(rs[1])]);
  while (todo.length) { const [x, y] = todo.pop(); if (x < 0 || x >= W || y < 0 || y >= H || open[y * W + x] || solid(ch(x, y))) continue; open[y * W + x] = 1; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (haz(ch(x, y)) && !open[y * W + x]) { set(x, y, '.'); fixed.sealed++; }
  // enemy marks: on open floor, apart from each other and from the gates
  const floor = (x, y) => x > 1 && x < W - 2 && y > 0 && y < H - 3 && open[y * W + x] && ch(x, y) === '.' && solid(ch(x, y - 1)) && ch(x, y + 1) === '.' && ch(x, y + 2) === '.' && !haz(ch(x - 1, y)) && !haz(ch(x + 1, y));
  const gates = r.gates.map(gt => [(gt.box[0] + gt.box[2]) / 2, (gt.box[1] + gt.box[3]) / 2]), kept = [];
  const clear = (x, y) => gates.every(([gx, gy]) => Math.abs(gx - x) > 7 || Math.abs(gy - y) > 5) && kept.every(([kx, ky]) => Math.abs(kx - x) > 9 || Math.abs(ky - y) > 4);
  const objects = [];
  for (const o of r.objects) {
    if (o.kind !== 'enemy') { objects.push(o); continue; }
    let x = Math.floor(o.x), y = Math.floor(o.y);
    while (y > 0 && y < H && !solid(ch(x, y - 1)) && !solid(ch(x, y))) y--;                // marks may hang in the air: stand them
    if (!(floor(x, y) && clear(x, y))) {
      let best = null;
      for (let fy = 1; fy < H - 3; fy++) for (let fx = 2; fx < W - 2; fx++) { if (!floor(fx, fy) || !clear(fx, fy)) continue; const d = Math.abs(fx - x) + Math.abs(fy - y) * 2; if (!best || d < best[2]) best = [fx, fy, d]; }
      if (!best || best[2] > 60) { fixed.lost++; continue; }
      [x, y] = best; fixed.moved++;
    }
    kept.push([x, y]); objects.push({ ...o, x: x + 0.5, y });
  }
  r.grid = g.map(row => row.join('')); r.objects = objects;
}

for (const wr of world.rooms) {
  const r = JSON.parse(fs.readFileSync(`world/rooms/${wr.id}.json`, 'utf8'));
  tidy(r);
  count[r.zone] = (count[r.zone] || 0) + 1;
  rooms[r.id] = {
    zone: r.zone, tier: r.tier, w: r.w, h: r.h, seed: r.seed, dark: !!r.dark, grid: r.grid.map(rle),
    gates: r.gates, objects: r.objects.map(o => [o.kind, o.x, o.y]), respawns: r.respawns,
    map: [wr.x, wr.y], interior: r.interior || undefined, station: r.station || undefined, terminus: r.terminus || undefined,
  };
}
const biomes = plan.tiers.flatMap((t, tier) => t.biomes.map(b => ({ id: b.id, name: b.name, color: b.color, role: b.role, tier, opensWith: t.opensWith, rooms: count[b.id] || 0 })));
const abilities = Object.fromEntries(Object.entries(plan.abilities).map(([k, a]) => [k, a.name]));
fs.mkdirSync('public/world', { recursive: true });
fs.writeFileSync('public/world/pack.json', JSON.stringify({ start: world.start, biomes, abilities, abilityAt: world.abilityAt, rooms }));
console.log(Object.keys(rooms).length, 'rooms,', biomes.length, 'biomes,', (fs.statSync('public/world/pack.json').size / 1024 | 0) + ' kB');
console.log('tidied:', JSON.stringify(fixed));
for (const b of biomes) console.log(' ', b.id.padEnd(14), String(b.rooms).padStart(3), 'tier', b.tier);
