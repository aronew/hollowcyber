#!/usr/bin/env node
// The QA bot's proofs of a world, played with the game's own movement code (no enemies):
//   first   a run from the start with nothing, every seal respected, taking each tool she can touch
//   bare    every level with no tool at all
//   all     every room with every tool
// For each it says what was reached, and:
//   stuck  something that is open by the rules but that she cannot get to from a way into its room
//   traps  places she can get into and never out of
//   node tools/qa/walk.mjs [--world N]    the report (also written to the world's qa-report.json); exit code 1 if anything is wrong
//   node tools/qa/walk.mjs R0 dash        one room with some tools, from every way in
import fs from 'node:fs'; import path from 'node:path';
import { makePool, proveWorld, readPack, line, shrineOf, coreOf, sealed, WORLD, DIR } from './world.mjs'; import { explore } from './sim.mjs';
const pack = readPack(), R = pack.rooms;
if (process.argv[2] && R[process.argv[2]]) {
  const id = process.argv[2], has = Object.fromEntries(process.argv.slice(3).filter(k => pack.abilities[k]).map(k => [k, 1])), r = R[id], t0 = Date.now();
  const shut = r.gates.filter(g => g.side !== 'D' && sealed(g, has)).map(g => g.id), noDoor = r.gates.filter(g => g.side === 'D' && sealed(g, has)).map(g => g.id);
  const out = explore(r, id, { has, shut, noDoor, shrine: shrineOf(pack, id), core: coreOf(pack, id) });
  console.log(id, r.zone, r.w + 'x' + r.h, 'places', out.nodes, out.capped ? 'CAPPED' : '', (Date.now() - t0) + ' ms', 'sealed:', [...shut, ...noDoor].join(',') || 'none');
  for (const k in out.starts) { const s = out.starts[k]; console.log(' ', k.padEnd(5), 'exits', s.exits.join(',') || '-', 'doors', s.doors.join(',') || '-', s.shrine ? 'TOOL' : '', s.bench ? 'dock' : '', s.core ? 'CORE' : '', 'traps', s.traps.length, s.traps.length ? JSON.stringify(s.traps.slice(0, 6)) : ''); }
  process.exit(0);
}
const pool = makePool(), { reports, ok } = await proveWorld(pack, pool, {}); pool.close();
fs.writeFileSync(path.join(DIR, 'qa-report.json'), JSON.stringify(reports, null, 1));
console.log(`world ${WORLD} (seed ${pack.seed}): ${ok ? 'PROVEN' : 'NOT PROVEN'}`);
for (const k in reports) {
  const r = reports[k]; console.log(' ', line(k, r));
  for (const s of r.stuck.slice(0, 30)) console.log('     stuck', s.room, s.zone, s.from ? 'from ' + s.from : '', 'cannot reach', s.cannotReach);
  for (const t of r.traps.slice(0, 30)) console.log('     trap', t.room, t.zone, 'with', t.with, t.places, JSON.stringify(t.at.slice(0, 3)));
}
process.exit(ok ? 0 : 1);
