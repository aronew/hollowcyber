#!/usr/bin/env node
'use strict';
// Builds a world from design/biomes.json with tools/lines.js: levels by depth, joined by lifts.
//   node tools/gen-world.js                 rebuild world 1 from the first seed in design/biomes.json
//   node tools/gen-world.js --world 2       rebuild world 2 from the second seed (see tools/paths.js)
//   node tools/gen-world.js --seed 42       use another seed, and report any check it fails
//   node tools/gen-world.js --search 400    try seeds 1..400, list the best ones, write the top one
// On top of the layout this decides, by rule, what each dead end holds, and checks the world as a graph:
//   - a first run, with no tool, can go from home to the core;
//   - every level can be gone through with no tool once she is in it: all its rooms but the sealed branches, its
//     vault and its lifts;
//   - with every tool, every room can be reached.
const fs = require('fs'), path = require('path');
const { generate } = require('./lines.js'), { worldDir, worldNo } = require('./paths.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const plan = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'design', 'biomes.json'), 'utf8'));
const levels = plan.places.filter(p => p.line), TOOLS = Object.keys(plan.abilities);
for (const z of levels) { if (!z.end && !(z.lifts || []).length) throw new Error(z.id + ' has no lift and no core'); if (z.lifts && z.lifts[0].needs) throw new Error(z.id + ': its first lift must need nothing');
  for (const l of z.lifts || []) if (levels.find(q => q.id === l.to).depth <= z.depth) throw new Error(`${z.id}: the lift to ${l.to} does not go down`); }

// Rooms she can get to from `from`, holding `has`. `keys`: tool seals on lifts do not count (she is taken to be in
// the level already). A shortcut opens from its far side only; an arrival door is not a way back.
function reach(world, from, has, keys) {
  const byId = new Map(world.rooms.map(r => [r.id, r])), seen = new Set(from), q = [...from];
  while (q.length) { const R = byId.get(q.shift());
    for (const g of R.gates) { if (g.arrival || g.lock === 'lever' || seen.has(g.to)) continue; if (g.lock && !has[g.lock] && !(keys && g.lift)) continue; seen.add(g.to); q.push(g.to); } }
  return seen;
}

// What a dead end holds. A sealed branch ends in a cell of charge (the walk back for it is the point); the others
// take turns: something that mends her, a chest, something that fills the gun, a chest, and now and then a cell.
function contents(world) {
  const TURN = ['health-shard', 'chest', 'energy-shard', 'chest', 'health-shard', 'charm']; let n = 0;
  const sealed = new Set(world.spurs.filter(s => s.secret).flatMap(s => s.rooms));
  for (const R of world.rooms) { if (R.interior || R.relay || R.ability || R.id === world.core || R.gatehouse || R.links.length !== 1) continue;
    R.content = sealed.has(R.id) ? 'charm' : TURN[n++ % TURN.length]; R.reason = R.content; }
}

function build(seed) {
  const world = generate({ seed, places: plan.places, abilities: plan.abilities });
  if (!world) return { failed: true, problems: ['the levels could not be laid'] };
  contents(world);
  const problems = [], all = Object.fromEntries(TOOLS.map(t => [t, 1])), n = world.rooms.length;
  if (!reach(world, [world.start], {}).has(world.core)) problems.push('a first run cannot reach the core');
  const bare = reach(world, [world.start], {}, true), hidden = new Set(world.spurs.filter(s => s.secret).flatMap(s => s.rooms));
  const lost = world.rooms.filter(R => !bare.has(R.id) && !hidden.has(R.id) && !(R.interior && hidden.has(R.gates[0].to)));
  if (lost.length) problems.push('rooms that need a tool and are not behind a seal: ' + lost.map(R => R.id).join(' '));
  const leaky = [...hidden].filter(id => bare.has(id)); if (leaky.length) problems.push('sealed branches that can be entered with no tool: ' + leaky.join(' '));
  const full = reach(world, [world.start], all, true); if (full.size < n) problems.push(`${n - full.size} rooms cannot be reached at all`);
  for (const t of TOOLS) if (!world.abilityAt[t]) problems.push('no vault for ' + t);
  const used = new Set(world.rooms.flatMap(R => R.gates.map(g => g.lock)).filter(Boolean)); for (const t of TOOLS) if (!used.has(t)) problems.push(t + ' opens nothing');
  const placed = world.rooms.filter(R => R.x !== null), xa = Math.min(...placed.map(R => R.x)), xb = Math.max(...placed.map(R => R.x + R.w)), ya = Math.min(...placed.map(R => R.y)), yb = Math.max(...placed.map(R => R.y + R.h));
  return { world, problems, score: world.short + 0.15 * (xb - xa) / (yb - ya), size: [xb - xa, yb - ya] };
}

let best = null, passed = 0, tried = 0; const failed = {}, ranked = [];
const searching = !!arg('search'), no = worldNo();
const seeds = searching ? Array.from({ length: +arg('search') }, (_, i) => i + 1) : [+arg('seed', plan.seeds[no - 1])];
if (!searching && !Number.isFinite(seeds[0])) throw new Error(`no seed for world ${no}: add one to "seeds" in design/biomes.json, or pass --seed or --search`);
const taken = new Set(plan.seeds.filter((s, i) => i !== no - 1));
for (const seed of seeds) {
  if (searching && taken.has(seed)) continue;
  const b = build(seed); tried++;
  if (b.failed || (b.problems.length && searching)) { const k = b.problems[0].replace(/:.*/, ''); failed[k] = (failed[k] || 0) + 1; continue; }
  passed++; ranked.push({ seed, score: +b.score.toFixed(2), short: b.world.short, rooms: b.world.rooms.length, wide: b.size[0], tall: b.size[1] });
  if (!best || b.score < best.score) best = b;
}
if (searching) console.table(ranked.sort((a, b) => a.score - b.score).slice(0, 8));
if (!best) { console.error('no seed passed', failed); process.exit(1); }

const { world } = best, byId = new Map(world.rooms.map(r => [r.id, r]));
if (best.problems.length) { console.log('PROBLEMS with this seed:\n  ' + best.problems.join('\n  ')); process.exitCode = 1; }
const count = {}; for (const R of world.rooms) count[R.zone] = (count[R.zone] || 0) + 1;
world.biomes = plan.places.map(p => ({ id: p.id, name: p.name, archetype: p.archetype, role: p.role, color: p.color, depth: p.depth ?? 0, tier: p.depth ?? 0, rooms: count[p.id] || 0, tool: p.tool || null }));
world.abilities = Object.fromEntries(TOOLS.map(k => [k, { name: plan.abilities[k].name, does: plan.abilities[k].does, at: world.abilityAt[k], zone: byId.get(world.abilityAt[k]).place,
  gates: world.rooms.flatMap(R => R.gates).filter(g => g.lock === k).length }]));
world.stats.deadEndShare = +(world.rooms.filter(R => R.links.length === 1).length / world.rooms.length).toFixed(3);
const out = arg('out', path.join(worldDir(), 'world.json'));
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(world, null, 1));
if (searching) { plan.seeds[no - 1] = world.seed; fs.writeFileSync(path.join(__dirname, '..', 'design', 'biomes.json'), JSON.stringify(plan, null, 1)); }

console.log(searching ? `world ${no}, seed ${world.seed}: best of the ${passed} seeds that passed every check, out of ${tried} tried (saved to design/biomes.json)` : `world ${no}, seed ${world.seed}`);
if (Object.keys(failed).length) console.log('first failed check of each rejected seed:', JSON.stringify(failed));
console.log(`rooms ${world.rooms.length} (${world.rooms.filter(r => r.interior).length} behind doors), gates ${world.stats.gates}, map ${best.size[0]} x ${best.size[1]} tiles, sealed branches ${world.stats.secrets}, shortcuts and loops ${world.stats.loops}, short of the plan by ${world.short}`);
for (const z of levels) { const v = world.spurs.find(s => s.zone === z.id && s.vault), ls = world.lifts.filter(l => l.from === z.id).map(l => l.to + (l.needs ? ` (${plan.abilities[l.needs].name})` : '')).join(', ');
  console.log(`  depth ${z.depth}  ${z.name.padEnd(14)} relay ${world.relays[z.id].padEnd(5)} run ${world.lines[z.id].join(' ')}` + (v ? `  vault ${v.rooms[1]} (${plan.abilities[z.tool].name})` : '') + (ls ? `  lifts: ${ls}` : z.end === 'core' ? '  the core' : '')); }
{ const tally = {}; for (const r of world.rooms) if (r.reason) tally[r.reason] = (tally[r.reason] || 0) + 1; console.log('dead ends hold:', JSON.stringify(tally)); }
console.log('wrote', path.relative(process.cwd(), out));
