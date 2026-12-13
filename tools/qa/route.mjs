#!/usr/bin/env node
// Writes out one way through a run as the inputs of every tick, so that the real game can be made to play it
// (tools/qa/replay.cjs does that in a browser). She holds nothing, and every seal is respected.
//   node tools/qa/route.mjs [--world N] [goal] [out.json]
// goal: `core` (the default: the whole way down, from the first relay to the core) or a tool's name (to its vault).
import fs from 'node:fs'; import path from 'node:path';
import { explore } from './sim.mjs'; import { shrineOf, coreOf, sealed, readPack, DIR } from './world.mjs';
const pack = readPack(), R = pack.rooms, args = process.argv.slice(2).filter((a, i, all) => a !== '--world' && all[i - 1] !== '--world');
const want = args[0] || 'core', out = args[1] || path.join(DIR, 'qa-route.json'), goalRoom = want === 'core' ? pack.core : pack.abilityAt[want], goal = want === 'core' ? 'core' : 'shrine';
if (!goalRoom) { console.log('no such goal:', want); process.exit(1); }
const opt = id => ({ has: {}, shut: R[id].gates.filter(g => g.side !== 'D' && sealed(g, {})).map(g => g.id), noDoor: R[id].gates.filter(g => g.side === 'D' && sealed(g, {})).map(g => g.id), shrine: id === goalRoom ? shrineOf(pack, id) : null, core: id === goalRoom ? coreOf(pack, id) : null });
const seen = {}, res = {}, look = id => (res[id] ??= explore(R[id], id, opt(id)));
// the shortest chain of rooms, by ways in
const first = pack.start + '|@', q = [first]; seen[first] = null; let last = null;
for (let i = 0; i < q.length && !last; i++) {
  const [id, key] = q[i].split('|'), s = look(id).starts[key]; if (!s) continue;
  if (id === goalRoom && s[goal]) { last = q[i]; break; }
  for (const gid of [...s.exits, ...s.doors]) { const g = R[id].gates.find(x => x.id === gid); if (sealed(g, {})) continue; const n = g.to + '|' + g.entry; if (!(n in seen)) { seen[n] = { prev: q[i], gate: g }; q.push(n); } }
}
if (!last) { console.log('no way to', want, 'with nothing'); process.exit(1); }
const chain = []; for (let k = last; k; k = seen[k] && seen[k].prev) chain.unshift(k);
const rooms = chain.map((k, i) => {
  const [id, key] = k.split('|'), next = chain[i + 1] && seen[chain[i + 1]].gate, to = next ? (next.side === 'D' ? 'd:' : 'x:') + next.id : goal;
  const t = explore(R[id], id, { ...opt(id), trace: { from: key, goal: to } }).trace;
  if (!t) { console.log('no trace in', id, 'from', key, 'to', to); process.exit(1); }
  return { room: id, enter: key, goal: to, to: next ? next.to : null, keys: t.keys, legs: t.legs };
});
fs.writeFileSync(out, JSON.stringify({ goal: want, tool: goal === 'shrine' ? want : null, world: pack.no, rooms }));
console.log(`to ${want}: ${rooms.map(r => r.room).join(' > ')}; ${rooms.length} rooms, ${rooms.reduce((n, r) => n + r.legs.length, 0)} moves, ${(rooms.reduce((n, r) => n + r.legs.reduce((m, l) => m + l.inputs.length, 0), 0) / 50).toFixed(0)} s of input`);
