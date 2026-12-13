#!/usr/bin/env node
// Runs the QA bot's three proofs (tools/qa/world.mjs), mends every room it finds wrong (tools/qa/mend.mjs), packs the
// world again and repeats until a run can be played through with nothing held and nothing out of reach. What it adds
// is kept in the world's ledges.json, which tools/pack-world.js applies. A room it can neither pass nor mend is cut
// again from another seed (counted in the world's recut.json, which tools/gen-rooms.js reads), up to RECUTS times.
//   node tools/qa/repair.mjs [--world N]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { makePool, proveWorld, readPack, line, WORLD, DIR, ROOT } from './world.mjs';
const file = path.join(DIR, 'ledges.json'), ledges = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { rooms: {} };
const repack = () => { fs.writeFileSync(file, JSON.stringify(ledges)); execFileSync('node', ['tools/pack-world.js', '--world', String(WORLD)], { cwd: ROOT }); return readPack(); };
const recutFile = path.join(DIR, 'recut.json'), recut = fs.existsSync(recutFile) ? JSON.parse(fs.readFileSync(recutFile, 'utf8')) : {}, RECUTS = 6;
let pack = repack(); const pool = makePool(), cache = {}, gaveUp = {}; let good = false;
for (let pass = 1; pass <= 40; pass++) {
  const { reports, problems, ok } = await proveWorld(pack, pool, cache), ids = Object.keys(problems).filter(id => !gaveUp[id] || gaveUp[id] < 3);
  console.log(`pass ${pass}:`); for (const k in reports) console.log('  ', line(k, reports[k]));
  const lost = Object.keys(problems).filter(id => gaveUp[id] >= 3 && (recut[id] || 0) < RECUTS);
  good = ok; if (!ids.length && !lost.length) break;
  const out = await pool.run(ids.map(id => ({ id, json: pack.rooms[id], mend: problems[id] })));
  let added = 0, cut = 0, filled = 0;
  ids.forEach((id, i) => {
    const o = out[i], r = pack.rooms[id]; if (o.failed.length) { gaveUp[id] = (gaveUp[id] || 0) + 1; console.log('   ', id, r.zone, 'not mended:', o.failed.map(f => `${f.goal} with ${f.has} (${f.left} left, ${f.why})`).slice(0, 3).join('; ')); }
    if (!o.slabs.length && !o.cuts.length && !o.fills.length) { if (!o.failed.length) gaveUp[id] = (gaveUp[id] || 0) + 1; return; }
    const L = ledges.rooms[id] && ledges.rooms[id].key === r.ledgeKey ? ledges.rooms[id] : (ledges.rooms[id] = { key: r.ledgeKey, slabs: [], cuts: [] }); L.slabs.push(...o.slabs); (L.cuts = L.cuts || []).push(...o.cuts); if (o.fills.length) (L.fills = L.fills || []).push(...o.fills); added += o.slabs.length; cut += o.cuts.length; filled += o.fills.length;
  });
  if (ids.length) console.log(`    worked on ${ids.length} rooms: ${added} ledges, ${cut} cells of rock opened${filled ? `, ${filled} cells of a spike pit filled` : ''}`);
  if (lost.length) {                                                                 // past mending: the builder cuts these rooms again
    for (const id of lost) { recut[id] = (recut[id] || 0) + 1; delete ledges.rooms[id]; delete gaveUp[id]; }
    fs.writeFileSync(recutFile, JSON.stringify(recut));
    try { execFileSync('node', ['tools/gen-rooms.js', '--world', String(WORLD), '--only', lost.join(',')], { cwd: ROOT, stdio: 'ignore' }); } catch (e) { /* it exits 1 while any room of the world fails the kit's own proof; the bot judges the room next pass */ }
    console.log('    cut again from another seed:', lost.map(id => `${id} (${recut[id]})`).join(' '));
  }
  pack = repack();
}
pool.close();
const again = Object.keys(recut).length;
console.log(`world ${WORLD}: ${good ? 'PROVEN' : 'NOT PROVEN'}; ledges in all: ${Object.values(ledges.rooms).reduce((a, l) => a + l.slabs.length, 0)} in ${Object.keys(ledges.rooms).length} rooms${again ? `; rooms cut again: ${Object.keys(recut).join(' ')}` : ''}`);
process.exit(good ? 0 : 1);
