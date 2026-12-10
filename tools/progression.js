#!/usr/bin/env node
'use strict';
// Walks a world the way a player would: start with no abilities, cross every gate the current abilities allow,
// pick up each ability on reaching its room, repeat until nothing new opens.
// Usage: node tools/progression.js world/world.json
const fs = require('fs');

// A gate can be crossed from its own room when it has no lock or the player holds the lock's ability.
// `lockFar` is the far side of a biome lock: the barrier stands in the other room, so it needs the ability too.
// A `lever` gate is a one-way shortcut: it only opens from the other side, so it never extends reach from this side.
function passable(g, has) {
  const need = g.lock || g.lockFar;
  if (!need) return true;
  if (need === 'lever') return false;
  return has.has(need);
}

// `without` names an ability the player never picks up: what stays unreached is what that ability is needed for.
function simulate(world, { without = null } = {}) {
  const byId = new Map(world.rooms.map(r => [r.id, r]));
  const has = new Set(), reached = new Set([world.start]);
  const stages = [{ ability: null, rooms: [world.start] }];
  const firstStage = new Map([[world.start, 0]]);
  let changed = true;
  while (changed) {
    changed = false;
    // flood with the abilities held
    const q = [...reached];
    while (q.length) {
      const R = byId.get(q.pop());
      for (const g of R.gates) if (!reached.has(g.to) && passable(g, has)) {
        reached.add(g.to); q.push(g.to); firstStage.set(g.to, stages.length - 1); stages[stages.length - 1].rooms.push(g.to);
      }
    }
    // take one new ability, the one whose room was reached earliest, then flood again
    const found = world.rooms.filter(r => r.ability && r.ability !== without && reached.has(r.id) && !has.has(r.ability))
      .sort((a, b) => firstStage.get(a.id) - firstStage.get(b.id) || world.ladder.indexOf(a.ability) - world.ladder.indexOf(b.ability));
    if (found.length) { has.add(found[0].ability); stages.push({ ability: found[0].ability, at: found[0].id, rooms: [] }); changed = true; }
  }
  const used = new Set();
  for (const r of world.rooms) for (const g of r.gates) { const n = g.lock || g.lockFar; if (n && n !== 'lever') used.add(n); }
  const unreached = world.rooms.filter(r => !reached.has(r.id)).map(r => r.id);
  const missing = [...used].filter(a => !has.has(a) && a !== without);
  return { ok: unreached.length === 0 && missing.length === 0, order: stages.slice(1).map(s => s.ability), stages, firstStage, unreached, missing, has: [...has] };
}

// Hops from every room to its nearest bench, ignoring locks (the measured rule counts transitions, not abilities).
function benchHops(world) {
  const byId = new Map(world.rooms.map(r => [r.id, r]));
  const d = new Map(world.rooms.filter(r => r.bench).map(r => [r.id, 0])); const q = [...d.keys()];
  while (q.length) { const x = q.shift(); for (const g of byId.get(x).gates) if (!d.has(g.to)) { d.set(g.to, d.get(x) + 1); q.push(g.to); } }
  const hops = world.rooms.map(r => d.get(r.id) ?? 99);
  return { within3: hops.filter(h => h <= 3).length / hops.length, max: Math.max(...hops), hist: hops.reduce((h, v) => (h[v] = (h[v] || 0) + 1, h), {}) };
}

// For each ability: the gates it opens and the rooms that cannot be reached without it.
function needs(world) {
  const out = {};
  for (const a of Object.keys(world.abilityAt)) {
    const gates = world.rooms.reduce((n, r) => n + r.gates.filter(g => g.lock === a).length, 0);
    out[a] = { gates, rooms: simulate(world, { without: a }).unreached };
  }
  return out;
}

module.exports = { simulate, benchHops, passable, needs };

if (require.main === module) {
  const world = JSON.parse(fs.readFileSync(process.argv[2] || 'world/world.json', 'utf8'));
  const s = simulate(world), n = world.rooms.length;
  const name = a => (world.abilities && world.abilities[a] ? `${world.abilities[a].name} (${a})` : a);
  console.log('stage'.padEnd(28), 'new rooms'.padEnd(10), 'share');
  for (const st of s.stages) console.log((st.ability ? '+ ' + name(st.ability) + ' @' + st.at : 'start').padEnd(28), String(st.rooms.length).padEnd(10), (100 * st.rooms.length / n).toFixed(0) + '%');
  console.log('\n' + 'ability'.padEnd(28), 'gates'.padEnd(6), 'rooms that need it');
  for (const [a, v] of Object.entries(needs(world))) console.log(name(a).padEnd(28), String(v.gates).padEnd(6), `${v.rooms.length} (${(100 * v.rooms.length / n).toFixed(0)}%)`);
  const b = benchHops(world);
  console.log(`\nbenches: ${(100 * b.within3).toFixed(0)}% of rooms within 3 transitions, furthest ${b.max}`, JSON.stringify(b.hist));
  console.log(s.ok ? `OK: all ${n} rooms reachable, every lock has its ability` : `PROBLEM: unreached ${s.unreached.join(',') || '-'}; locks with no ability ${s.missing.join(',') || '-'}`);
  process.exit(s.ok ? 0 : 1);
}
