// Packs the world for the game: every room's grid, gates and contents in one file (public/world/pack.json).
// Rows are run-length coded ("12#30.5#"), which takes the 1.7 MB of room files down to a few hundred kB.
//   node tools/pack-world.js
const fs = require('node:fs');
const world = JSON.parse(fs.readFileSync('world/world.json', 'utf8'));
const plan = JSON.parse(fs.readFileSync('design/biomes.json', 'utf8'));
const rle = row => row.replace(/(.)\1+/g, (m, c) => m.length + c);
const rooms = {}, count = {};
for (const wr of world.rooms) {
  const r = JSON.parse(fs.readFileSync(`world/rooms/${wr.id}.json`, 'utf8'));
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
for (const b of biomes) console.log(' ', b.id.padEnd(14), String(b.rooms).padStart(3), 'tier', b.tier);
