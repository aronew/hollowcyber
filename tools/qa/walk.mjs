#!/usr/bin/env node
// The QA bot's run of the whole game: from the start, with nothing, through every room it can physically reach,
// taking each ability it can touch and opening what that opens, until nothing changes. It then says:
//   the order the abilities fell in, the rooms never reached, and whether the core was reached
//   stuck  something that is open by the rules but that she cannot get to from a way into its room
//   traps  places she can get into and never out of, at any point in the run
//   node tools/qa/walk.mjs            the report (also written to world/qa-report.json); exit code 1 if anything is wrong
//   node tools/qa/walk.mjs R0 dash    one room with some abilities, from every way in
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { makePool, runWorld, shrineOf, coreOf } from './world.mjs'; import { explore } from './sim.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'world', 'pack.json'), 'utf8')), R = pack.rooms;
if (process.argv[2] && R[process.argv[2]]) {
  const id = process.argv[2], has = Object.fromEntries(process.argv.slice(3).map(k => [k, 1])), r = R[id], t0 = Date.now();
  const shut = r.gates.filter(g => g.lock && g.side !== 'D' && (g.lock === 'lever' || !has[g.lock])).map(g => g.id);
  const out = explore(r, id, { has, shut, shrine: shrineOf(pack, id), core: coreOf(pack, id) });
  console.log(id, r.zone, r.w + 'x' + r.h, 'places', out.nodes, out.capped ? 'CAPPED' : '', (Date.now() - t0) + ' ms', 'sealed:', shut.join(',') || 'none');
  for (const k in out.starts) { const s = out.starts[k]; console.log(' ', k.padEnd(5), 'exits', s.exits.join(',') || '-', 'doors', s.doors.join(',') || '-', s.shrine ? 'ABILITY' : '', s.bench ? 'bench' : '', s.core ? 'CORE' : '', 'traps', s.traps.length, s.traps.length ? JSON.stringify(s.traps.slice(0, 6)) : ''); }
  process.exit(0);
}
const pool = makePool(), { report } = await runWorld(pack, pool, {}, process.env.QA_START); pool.close();
fs.writeFileSync(path.join(ROOT, 'world', 'qa-report.json'), JSON.stringify(report, null, 1));
console.log('abilities:', report.abilities.map(o => `${o.ability}@${o.room}(${o.roomsSoFar})`).join(' ') || 'none');
console.log(`rooms reached ${report.roomsReached} of ${report.roomsTotal}; core ${report.coreReached ? 'reached' : 'NOT reached'}`);
if (report.notReached.length) console.log('never reached:', report.notReached.join(' '));
console.log('stuck:', report.stuck.length); for (const s of report.stuck.slice(0, 40)) console.log('  ', s.room, s.zone, s.from ? 'from ' + s.from : '', 'cannot reach', s.cannotReach);
const tr = new Set(report.traps.map(t => t.room)); console.log('rooms with traps:', tr.size); for (const t of report.traps.slice(0, 40)) console.log('  ', t.room, t.zone, 'with', t.with, t.places, JSON.stringify(t.at.slice(0, 3)));
process.exit(report.stuck.length || tr.size || report.notReached.length || !report.coreReached ? 1 : 0);
