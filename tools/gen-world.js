#!/usr/bin/env node
'use strict';
// Builds world/world.json from design/biomes.json with the interconnected-metroidvania-kit's world generator.
//   node tools/gen-world.js                 rebuild the world from the seed saved in design/biomes.json
//   node tools/gen-world.js --seed 42       use another seed, and report any check it fails
//   node tools/gen-world.js --search 2000   try seeds 1..2000, list the best ones, write the top one
// What this adds on top of the kit's world.js:
//   - our biome ids, names and colours on every room (`zone`), next to the kit's archetype (`biome`);
//   - the four side abilities (light, dive, long dash, swim) placed at dead ends of their home biomes,
//     because the kit places only the four ladder abilities;
//   - a playthrough check (tools/progression.js): every room reachable, every lock has its ability;
//   - a seed search scored against the kit's measured targets.
const fs = require('fs'), path = require('path');
const kit = require('./kit.js');
const { simulate, benchHops } = require('./progression.js');
const { generate, LADDER } = kit.world();
const BIOMES = kit.data('biomes.json'), WORLD = kit.data('world.json');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

const plan = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'design', 'biomes.json'), 'utf8'));
const tiers = plan.tiers.map(t => t.biomes.map(b => b.archetype));
const zoneOf = {}; // archetype -> our biome
plan.tiers.forEach((t, i) => {
  if (i > 0 && t.opensWith !== LADDER[i - 1]) throw new Error(`tier ${i} must open with ${LADDER[i - 1]}, plan says ${t.opensWith}`);
  for (const b of t.biomes) {
    if (!BIOMES[b.archetype]) throw new Error('unknown archetype ' + b.archetype);
    if (zoneOf[b.archetype]) throw new Error('archetype used twice: ' + b.archetype);
    zoneOf[b.archetype] = { ...b, tier: i };
  }
});
// room targets per biome, the same formula the kit uses
const flat = tiers.flat(), shareTot = flat.reduce((a, b) => a + BIOMES[b].rooms, 0);
const target = Object.fromEntries(flat.map(b => [b, Math.max(b === 'tutorial-pass' ? 1 : 3, Math.round(plan.rooms * BIOMES[b].rooms / shareTot))]));

function hopsFromStart(world) {
  const byId = new Map(world.rooms.map(r => [r.id, r])); const d = new Map([[world.start, 0]]); const q = [world.start];
  while (q.length) { const x = q.shift(); for (const g of byId.get(x).gates) if (!d.has(g.to)) { d.set(g.to, d.get(x) + 1); q.push(g.to); } }
  return d;
}

// Side abilities: the deepest dead end of the home biome that the ladder abilities for that biome's tier already reach.
function placeSideAbilities(world) {
  const base = simulate(world), depth = hopsFromStart(world), problems = [], away = [];
  const stageOfTier = t => (t === 0 ? 0 : base.order.indexOf(LADDER[t - 1]) + 1);
  for (const [key, a] of Object.entries(plan.abilities)) {
    if (a.kind !== 'side') continue;
    const home = Object.values(zoneOf).find(z => z.id === a.home);
    const ok = r => !r.interior && !r.ability && r.links.length === 1 && base.firstStage.has(r.id) && base.firstStage.get(r.id) <= stageOfTier(r.tier);
    let cands = world.rooms.filter(r => r.biome === home.archetype && ok(r));
    if (!cands.length) { cands = world.rooms.filter(r => r.tier === home.tier && ok(r)); if (cands.length) away.push(key); }
    if (!cands.length) { problems.push(`no dead end for ${key} in ${home.id}`); continue; }
    cands.sort((x, y) => depth.get(y.id) - depth.get(x.id) || x.id.localeCompare(y.id));
    cands[0].ability = key; cands[0].content = 'ability'; world.abilityAt[key] = cands[0].id;
  }
  return { problems, away };
}

function build(seed) {
  const world = generate({ rooms: plan.rooms, seed, tiers });
  for (const r of world.rooms) r.zone = zoneOf[r.biome].id;
  const { problems, away } = placeSideAbilities(world);
  const sim = simulate(world), bench = benchHops(world), n = world.rooms.length;
  if (!sim.ok) problems.push(`unreached ${sim.unreached.length} rooms; locks with no ability: ${sim.missing.join(',') || '-'}`);
  const ladderOrder = sim.order.filter(a => plan.abilities[a].kind === 'ladder');
  if (ladderOrder.join() !== LADDER.slice(0, tiers.length - 1).join()) problems.push('ladder out of order: ' + ladderOrder.join('>'));
  if (bench.within3 < 0.9 || bench.max > 5) problems.push(`bench rule: ${(100 * bench.within3).toFixed(0)}% within 3, furthest ${bench.max}`);
  // rooms per biome (side rooms behind doors not counted)
  const have = {}; for (const r of world.rooms) if (!r.interior) have[r.biome] = (have[r.biome] || 0) + 1;
  for (const b of flat) if ((have[b] || 0) < Math.max(1, Math.ceil(0.6 * target[b]))) problems.push(`${zoneOf[b].id} has ${have[b] || 0} rooms, wants about ${target[b]}`);
  // measures
  const byId = new Map(world.rooms.map(r => [r.id, r]));
  const deadEnd = world.rooms.filter(r => r.links.length === 1).length / n, loops = world.stats.loops / n;
  const hubTouches = new Set(); for (const r of world.rooms) if (r.biome === 'hub-caverns') for (const g of r.gates) { const o = byId.get(g.to); if (o.biome !== r.biome) hubTouches.add(o.biome); }
  const placed = world.rooms.filter(r => r.x !== null), ys = placed.map(r => r.y + r.h / 2).sort((a, b) => a - b);
  const rank = b => { const mine = placed.filter(r => r.biome === b).map(r => r.y + r.h / 2); if (!mine.length) return 0.5; const m = mine.reduce((a, v) => a + v, 0) / mine.length; return ys.filter(v => v < m).length / ys.length; };
  const townHigh = rank('surface-town'), coreLow = rank('abyss'); // 1 = top of the map, 0 = bottom
  const countErr = flat.reduce((a, b) => a + Math.abs((have[b] || 0) - target[b]) / target[b], 0) / flat.length;
  // how many other biomes each biome touches (measured: 2 to 5), and how central the hub sits left to right
  const touches = {}; for (const r of world.rooms) for (const g of r.gates) { const o = byId.get(g.to); if (o.biome !== r.biome) (touches[r.biome] = touches[r.biome] || new Set()).add(o.biome); }
  const lonely = flat.filter(b => b !== 'tutorial-pass' && (touches[b] ? touches[b].size : 0) < 2).length;
  const xa = Math.min(...placed.map(r => r.x)), xb = Math.max(...placed.map(r => r.x + r.w)), hub = placed.filter(r => r.biome === 'hub-caverns');
  const hubX = (hub.reduce((a, r) => a + r.x + r.w / 2, 0) / hub.length - xa) / (xb - xa);
  // lower is better: distance from the kit's measured targets, then the layout the fiction wants (town on top, core at the bottom, hub in the middle)
  const score = 4 * Math.abs(deadEnd - WORLD.deadEndShare) / WORLD.deadEndShare + 2 * Math.abs(loops - WORLD.loopsPerRoom) / WORLD.loopsPerRoom
    + 2 * countErr + 0.15 * Math.max(0, 6 - hubTouches.size) + 0.25 * lonely + 0.5 * away.length + (1 - townHigh) + coreLow + Math.abs(hubX - 0.5);
  const touchCount = Object.fromEntries(flat.map(b => [zoneOf[b].id, touches[b] ? touches[b].size : 0]));
  return { world, sim, bench, problems, score, measures: { deadEnd, loops, hubTouches: hubTouches.size, townHigh, coreLow, countErr, have, lonely, hubX, touchCount } };
}

let best = null, passed = 0, tried = 0; const failed = {}, ranked = [];
const searching = !!arg('search');
const seeds = searching ? Array.from({ length: +arg('search') }, (_, i) => i + 1) : [+arg('seed', plan.seed)];
if (!searching && !Number.isFinite(seeds[0])) throw new Error('no seed: add "seed" to design/biomes.json, or pass --seed or --search');
for (const seed of seeds) {
  const b = build(seed); tried++;
  if (b.problems.length && searching) { const k = b.problems[0].replace(/ in .*| has .*|:.*/, '').replace(/[0-9]+/g, 'N'); failed[k] = (failed[k] || 0) + 1; continue; }
  passed++; ranked.push({ seed, score: +b.score.toFixed(3), deadEnd: +b.measures.deadEnd.toFixed(2), loops: +b.measures.loops.toFixed(3), hub: b.measures.hubTouches, town: +b.measures.townHigh.toFixed(2), core: +b.measures.coreLow.toFixed(2), within3: +b.bench.within3.toFixed(2), lonely: b.measures.lonely, hubX: +b.measures.hubX.toFixed(2) });
  if (!best || b.score < best.score) best = b;
}
if (searching) console.table(ranked.sort((a, b) => a.score - b.score).slice(0, 12));
if (!best) { console.error('no seed passed', failed); process.exit(1); }

const { world, sim, bench, measures } = best, n = world.rooms.length;
if (best.problems.length) { console.log('PROBLEMS with this seed:\n  ' + best.problems.join('\n  ')); process.exitCode = 1; }
world.plan = { rooms: plan.rooms, score: +best.score.toFixed(3) };
world.biomes = flat.map(a => { const z = zoneOf[a]; return { id: z.id, name: z.name, archetype: a, tier: z.tier, role: z.role, color: z.color, rooms: measures.have[a] || 0, target: target[a] }; });
world.abilities = Object.fromEntries(Object.entries(plan.abilities).map(([k, a]) => [k, { name: a.name, kind: a.kind, does: a.does, at: world.abilityAt[k] || null, zone: (world.rooms.find(r => r.id === world.abilityAt[k]) || {}).zone || null }]));
world.stats.deadEndShare = +measures.deadEnd.toFixed(3); world.stats.loopsPerRoom = +measures.loops.toFixed(3);
world.stats.hubTouchesBiomes = measures.hubTouches; world.stats.biomeTouches = measures.touchCount;
world.stats.benchWithin3 = +bench.within3.toFixed(3); world.stats.benchFurthest = bench.max;
world.stats.progression = sim.stages.map(s => ({ ability: s.ability, at: s.at || world.start, newRooms: s.rooms.length }));
const out = arg('out', path.join(__dirname, '..', 'world', 'world.json'));
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(world, null, 1));

console.log(searching ? `seed ${world.seed}: best score of the ${passed} seeds that passed every check, out of ${tried} tried` : `seed ${world.seed}`);
if (Object.keys(failed).length) console.log('first failed check of each rejected seed:', JSON.stringify(failed));
console.log(`rooms ${n} (${world.rooms.filter(r => r.interior).length} behind doors), gates ${world.stats.gates}, benches ${world.stats.benches}`);
console.log(`dead ends ${(100 * measures.deadEnd).toFixed(0)}% (measured ${100 * WORLD.deadEndShare}%), loops per room ${measures.loops.toFixed(3)} (measured ${WORLD.loopsPerRoom})`);
console.log(`benches: ${(100 * bench.within3).toFixed(0)}% of rooms within 3 transitions, furthest ${bench.max}`);
console.log(`hub touches ${measures.hubTouches} biomes; biomes touching fewer than 2 others: ${measures.lonely}; town height rank ${measures.townHigh.toFixed(2)}, core height rank ${measures.coreLow.toFixed(2)}, hub left-right ${measures.hubX.toFixed(2)}`);
for (const b of world.biomes) console.log(`  tier ${b.tier}  ${b.name.padEnd(14)} ${String(b.rooms).padStart(3)} rooms (target ${b.target})`);
for (const s of world.stats.progression) console.log(`  ${(s.ability ? '+ ' + plan.abilities[s.ability].name : 'start').padEnd(16)} @${s.at.padEnd(5)} opens ${String(s.newRooms).padStart(3)} rooms (${(100 * s.newRooms / n).toFixed(0)}%)`);
console.log('wrote', path.relative(process.cwd(), out));
