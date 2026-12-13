#!/usr/bin/env node
// Writes out one way through the game as the inputs of every tick, so that the real game can be made to play it
// (tools/qa/replay.cjs does that in a browser). By default: from the start, with nothing, to the first ability.
//   node tools/qa/route.mjs [out.json] [ability]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { explore } from './sim.mjs'; import { shrineOf } from './world.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'world', 'pack.json'), 'utf8')), R = pack.rooms;
const out = process.argv[2] || path.join(ROOT, 'world', 'qa-route.json'), want = process.argv[3] || 'dash', goalRoom = pack.abilityAt[want];
const shut = id => R[id].gates.filter(g => g.lock && g.side !== 'D').map(g => g.id), seen = {}, res = {};
const look = id => (res[id] ??= explore(R[id], id, { has: {}, shut: shut(id), shrine: id === goalRoom ? shrineOf(pack, id) : null }));
// the shortest chain of rooms, by ways in
const first = pack.start + '|' + (pack.startGate || '@'), q = [first]; seen[first] = null; let last = null;
for (let i = 0; i < q.length && !last; i++) {
  const [id, key] = q[i].split('|'), s = look(id).starts[key]; if (!s) continue;
  if (id === goalRoom && s.shrine) { last = q[i]; break; }
  for (const gid of [...s.exits, ...s.doors]) { const g = R[id].gates.find(x => x.id === gid); if (g.lock) continue; const n = g.to + '|' + g.entry; if (!(n in seen)) { seen[n] = { prev: q[i], gate: g }; q.push(n); } }
}
if (!last) { console.log('no way to the ability', want, 'with nothing'); process.exit(1); }
const chain = []; for (let k = last; k; k = seen[k] && seen[k].prev) chain.unshift(k);
const rooms = chain.map((k, i) => {
  const [id, key] = k.split('|'), next = chain[i + 1] && seen[chain[i + 1]].gate, goal = next ? (next.side === 'D' ? 'd:' : 'x:') + next.id : 'shrine';
  const t = explore(R[id], id, { has: {}, shut: shut(id), shrine: id === goalRoom ? shrineOf(pack, id) : null, trace: { from: key, goal } }).trace;
  if (!t) { console.log('no trace in', id, 'from', key, 'to', goal); process.exit(1); }
  return { room: id, enter: key, goal, to: next ? next.to : null, keys: t.keys, legs: t.legs };
});
fs.writeFileSync(out, JSON.stringify({ ability: want, rooms }));
console.log(`to ${want}: ${rooms.map(r => r.room).join(' > ')}; ${rooms.reduce((n, r) => n + r.legs.length, 0)} moves, ${(rooms.reduce((n, r) => n + r.legs.reduce((m, l) => m + l.inputs.length, 0), 0) / 50).toFixed(0)} s of input`);
