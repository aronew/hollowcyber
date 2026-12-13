#!/usr/bin/env node
// Runs the QA bot, mends every room it finds wrong (tools/qa/mend.mjs), packs the world again and repeats until the
// whole game can be played through with nothing held and nothing out of reach. What it adds is kept in
// world/ledges.json, which tools/pack-world.js applies.   node tools/qa/repair.mjs
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { makePool, runWorld } from './world.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), file = path.join(ROOT, 'world', 'ledges.json');
const ledges = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { rooms: {} };
const repack = () => { fs.writeFileSync(file, JSON.stringify(ledges)); execFileSync('node', ['tools/pack-world.js'], { cwd: ROOT }); return JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'world', 'pack.json'), 'utf8')); };
// she comes into the world falling through the first gate in the ceiling of the first room
let pack = repack(); const first = pack.rooms[pack.start].gates.find(g => g.side === 'T');
if (!ledges.startGate && first) { ledges.startGate = first.id; pack = repack(); }
const pool = makePool(), cache = {}, gaveUp = {};
for (let pass = 1; pass <= 40; pass++) {
  const { report, problems } = await runWorld(pack, pool, cache), ids = Object.keys(problems).filter(id => !gaveUp[id] || gaveUp[id] < 3);
  console.log(`pass ${pass}: abilities ${report.abilities.map(a => a.ability).join(',') || 'none'}; rooms ${report.roomsReached}/${report.roomsTotal}; stuck ${report.stuck.length}; rooms with traps ${new Set(report.traps.map(t => t.room)).size}; core ${report.coreReached}`);
  if (!ids.length) break;
  const out = await pool.run(ids.map(id => ({ id, json: pack.rooms[id], mend: problems[id] })));
  let added = 0, cut = 0;
  ids.forEach((id, i) => {
    const o = out[i], r = pack.rooms[id]; if (o.failed.length) { gaveUp[id] = (gaveUp[id] || 0) + 1; console.log('   ', id, r.zone, 'not mended:', o.failed.map(f => `${f.goal} with ${f.has} (${f.left} left, ${f.why})`).slice(0, 3).join('; ')); }
    if (!o.slabs.length && !o.cuts.length) { if (!o.failed.length) gaveUp[id] = (gaveUp[id] || 0) + 1; return; }
    const L = ledges.rooms[id] && ledges.rooms[id].key === r.ledgeKey ? ledges.rooms[id] : (ledges.rooms[id] = { key: r.ledgeKey, slabs: [], cuts: [] }); L.slabs.push(...o.slabs); (L.cuts = L.cuts || []).push(...o.cuts); added += o.slabs.length; cut += o.cuts.length;
  });
  console.log(`    worked on ${ids.length} rooms: ${added} ledges, ${cut} cells of rock opened`);
  pack = repack();
}
pool.close();
console.log('ledges in all:', Object.values(ledges.rooms).reduce((a, l) => a + l.slabs.length, 0), 'in', Object.keys(ledges.rooms).length, 'rooms');
