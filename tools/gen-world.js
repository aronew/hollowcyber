#!/usr/bin/env node
'use strict';
// Builds world/world.json from design/biomes.json. The map is laid out by tools/lines.js (every place a line with a
// heading, side branches, shortcuts and a rail door home); room sizes, rates and the ladder come from the
// interconnected-metroidvania-kit's measured data.
//   node tools/gen-world.js                 rebuild the world from the seed saved in design/biomes.json
//   node tools/gen-world.js --seed 42       use another seed, and report any check it fails
//   node tools/gen-world.js --search 2000   try seeds 1..2000, list the best ones, write the top one
// What this adds on top of the layout:
//   - our biome ids, names and colours on every room (`zone`), next to the kit's archetype (`biome`);
//   - the four side abilities (light, dive, long dash, swim) placed at dead ends of their home biomes,
//     because the kit places only the four ladder abilities;
//   - a playthrough check (tools/progression.js): every room reachable, every lock has its ability;
//   - a seed search scored against the kit's measured targets;
//   - the hand-made overlay in design/overlay.json, for the seed it was made for: trunk lines from the hub to
//     biomes it does not border, and dead-end branches locked by an ability found later or elsewhere.
const fs = require('fs'), path = require('path');
const kit = require('./kit.js');
const { simulate, benchHops, needs } = require('./progression.js');
const { LADDER } = kit.world(), { generate } = require('./lines.js');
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
// the places in the order they are laid, each with its line (design/biomes.json) and how many rooms it should have
const stations = plan.tiers.flatMap(t => t.biomes).filter(b => b.station).length;
const planned = plan.tiers.flatMap((t, i) => t.biomes.map(b => ({ ...b, tier: i, rooms: Math.max(b.line || 1, Math.min(target[b.archetype], 2 * (b.line || 1))), stations })));   // at most one branch room for each room of the run
// a place marked `early` is laid straight after the one it hangs off, while there is still room beside that one
const zones = []; { const put = z => { zones.push(z); for (const q of planned) if (q.early && q.from === z.id && !zones.includes(q)) put(q); }; for (const z of planned) if (!zones.includes(z)) put(z); }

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
    if (a.kind !== 'side' || world.abilityAt[key]) continue;          // the line plan may already have put it at its place's end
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

// ---- the overlay
const overlayFile = path.join(__dirname, '..', 'design', 'overlay.json');
const overlay = fs.existsSync(overlayFile) ? JSON.parse(fs.readFileSync(overlayFile, 'utf8')) : null;
// the gate sides on which the kit's room builder can cut each lock: a dive floor over a bottom gate, pits and pools
// in a side gate's apron, climb shafts under a top gate. Light and shadow-dash barriers fit any side.
const LOCK_SIDES = { dive: 'B', dash: 'LR', longdash: 'LR', swim: 'LR', wall: 'T', doublejump: 'T' };
const DOOR_GAP = 6; // tiles between two doors, and between a door and the room's side walls

function applyOverlay(world) {
  const problems = [], byId = new Map(world.rooms.map(r => [r.id, r]));
  const pinned = new Set((overlay.pinned && overlay.pinned.rooms) || []);
  const room = (id, what) => { const r = byId.get(id); if (!r) problems.push(`${what}: no room ${id}`); return r; };
  let gid = 1 + Math.max(...world.rooms.flatMap(r => r.gates.map(g => +String(g.id).slice(1))));
  // trunk lines: a pair of doors between the terminus and a station
  const T = overlay.trunk, lines = [];
  if (T && T.lines.length) {
    const hub = room(T.terminus, 'trunk terminus');
    const doorOk = (r, pos, what) => {
      if (r.interior || pinned.has(r.id) || r.ability) return problems.push(`${what}: ${r.id} is a side room, pinned or an ability room`) && false;
      if (pos < DOOR_GAP || pos > r.w - DOOR_GAP - 2) return problems.push(`${what}: door at ${pos} is too close to the side of ${r.id} (${r.w} wide)`) && false;
      const near = r.gates.find(g => (g.side === 'D' && Math.abs(g.pos - pos) < DOOR_GAP) || (g.side === 'B' && pos > g.pos - DOOR_GAP && pos < g.pos + 4 + DOOR_GAP));
      if (near) return problems.push(`${what}: door at ${pos} in ${r.id} is too close to gate ${near.id} (${near.side}@${near.pos})`) && false;
      return true; };
    for (const line of hub ? T.lines : []) {
      const st = room(line.station, `trunk ${line.n}`); if (!st) continue;
      if (st.zone === hub.zone || lines.some(l => l.zone === st.zone)) { problems.push(`trunk ${line.n}: ${st.zone} already has a line`); continue; }
      if (!doorOk(hub, line.door, `trunk ${line.n}`) || !doorOk(st, line.stationDoor, `trunk ${line.n}`)) continue;
      const gA = { id: 'g' + gid++, side: 'D', pos: line.door, to: st.id, trunk: line.n, lock: 'lever' };
      const gB = { id: 'g' + gid++, side: 'D', pos: line.stationDoor, to: hub.id, trunk: line.n, oneWayOpen: true };
      gA.entry = gB.id; gB.entry = gA.id; hub.gates.push(gA); st.gates.push(gB);
      const e = { a: hub.id, b: st.id, kind: 'trunk', gateA: gA.id, gateB: gB.id }; hub.links.push(e); st.links.push(e);
      hub.terminus = true; st.station = line.n; world.stats.loops++; lines.push({ n: line.n, station: st.id, zone: st.zone });
    }
    if (lines.length && T.dock && !hub.bench) { hub.bench = true; world.stats.benches++; }
  }
  // secrets: the rooms behind a gate, or null when there is another way round (a lock there could be walked past)
  const behind = (a, g) => { const seen = new Set([g.to]), q = [g.to];
    while (q.length) { const x = q.pop(); for (const h of byId.get(x).gates) { if (h.id === g.entry) continue; if (h.to === a) return null; if (!seen.has(h.to)) { seen.add(h.to); q.push(h.to); } } }
    return [...seen].map(id => byId.get(id)); };
  for (const s of (overlay.secrets && overlay.secrets.gates) || []) {
    const A = room(s.from, 'secret'), tag = `secret ${s.from}>${s.to} (${s.lock})`; if (!A) continue;
    const g = A.gates.find(g => g.to === s.to && g.side !== 'D');
    if (!g) { problems.push(`${tag}: no gate`); continue; }
    if (!plan.abilities[s.lock]) { problems.push(`${tag}: unknown ability`); continue; }
    if (g.lock || g.lockFar) { problems.push(`${tag}: gate already locked by ${g.lock || g.lockFar}`); continue; }
    if (pinned.has(A.id)) { problems.push(`${tag}: ${A.id} is pinned`); continue; }
    if (LOCK_SIDES[s.lock] && !LOCK_SIDES[s.lock].includes(g.side)) { problems.push(`${tag}: a ${s.lock} lock cannot be cut on a ${g.side} gate`); continue; }
    if (s.lock === 'swim' && g.pos < 4) { problems.push(`${tag}: gate floor at ${g.pos} is too low for a pool`); continue; }
    const rooms = behind(A.id, g);
    if (!rooms) { problems.push(`${tag}: not a dead-end branch`); continue; }
    const bad = rooms.find(r => r.id === world.start || r.station || r.terminus || r.ability === s.lock || (s.lock === 'light' && pinned.has(r.id)));
    if (bad) { problems.push(`${tag}: ${bad.id} must not sit behind this lock`); continue; }
    g.lock = s.lock; if (s.lock === 'light') for (const r of rooms) if (!r.interior) r.dark = true;
  }
  // the kit's stats, recounted
  const st = world.stats; st.degreeHist = {}; for (const r of world.rooms) st.degreeHist[r.links.length] = (st.degreeHist[r.links.length] || 0) + 1;
  st.gates = world.rooms.reduce((a, r) => a + r.gates.length, 0); st.sides = world.rooms.flatMap(r => r.gates).reduce((h, g) => (h[g.side] = (h[g.side] || 0) + 1, h), {});
  st.hopsToBench = benchHops(world).hist;
  world.trunk = { terminus: T ? T.terminus : null, lines }; world.pinned = [...pinned];
  return problems;
}

// The kit rolls dice for what a dead end holds and for what stands behind each door. Here both are decided by rule,
// so that every dead end has a reason a player can read:
//   - a dead-end room far from a save point (4 transitions or more) gets a dock;
//   - what it holds grows with the walk in: the longest walks (and the ones behind an ability lock) end in a charm,
//     the middle ones in a health or energy shard, the short ones in a chest. A dead end in the dark holds someone
//     to rescue;
//   - behind doors: one map seller in each place, at the door nearest the start; a shop in the town and the hub and
//     at a dead end that has a door; docks stay where the bench rule put them; the rest are people and stashes in turn.
// Returns the rooms whose contents changed, for tools/gen-rooms.js --only.
function giveReasons(world) {
  const byId = new Map(world.rooms.map(r => [r.id, r])), depth = hopsFromStart(world), changed = new Set();
  const ways = r => r.links.filter(e => e.kind !== 'door' && e.kind !== 'trunk');
  const bh = new Map(world.rooms.filter(r => r.bench).map(r => [r.id, 0])); { const q = [...bh.keys()]; while (q.length) { const x = q.shift(); for (const g of byId.get(x).gates) if (!bh.has(g.to)) { bh.set(g.to, bh.get(x) + 1); q.push(g.to); } } }
  const set = (r, k, v) => { if ((r[k] || null) !== (v || null)) { r[k] = v; changed.add(r.id); } };
  // dead-end rooms
  const leaves = world.rooms.filter(r => !r.interior && ways(r).length === 1 && !r.ability && !r.station && r.id !== world.start && r.id !== world.core);
  const walk = r => { let n = 1, prev = r, cur = byId.get(ways(r)[0].a === r.id ? ways(r)[0].b : ways(r)[0].a); while (ways(cur).length === 2 && n < 9) { const e = ways(cur).find(e => e.a !== prev.id && e.b !== prev.id); if (!e) break; prev = cur; cur = byId.get(e.a === cur.id ? e.b : e.a); n++; } return n; };
  const locked = r => byId.get(r.gates.find(g => g.side !== 'D').to).gates.some(g => g.to === r.id && g.secret);
  const open = leaves.filter(r => !r.gates.some(g => g.side === 'D'));
  const rank = new Map(open.map(r => [r.id, walk(r) + (locked(r) ? 2 : 0) + depth.get(r.id) / 100]));
  open.sort((a, b) => rank.get(b.id) - rank.get(a.id) || a.id.localeCompare(b.id));
  let shard = 0;
  open.forEach((r, i) => {
    if ((bh.get(r.id) ?? 9) >= 4) set(r, 'bench', true);
    set(r, 'content', r.dark ? 'rescue' : i < open.length / 3 ? 'charm' : i < 2 * open.length / 3 ? (shard++ % 2 ? 'energy-shard' : 'health-shard') : 'chest');
    r.reason = r.content + (r.bench ? '+dock' : '');
  });
  // rooms behind doors
  const doors = world.rooms.filter(r => r.interior).sort((a, b) => depth.get(a.id) - depth.get(b.id) || +a.id.slice(1) - +b.id.slice(1));
  const mapped = new Set(), shopped = new Set(); let turn = 0;
  for (const d of doors) {
    const host = byId.get(d.gates[0].to), z = host.zone, role = (Object.values(zoneOf).find(q => q.id === z) || {}).role;
    if (d.content === 'bench') { d.reason = 'dock'; continue; }
    let c;
    if (!mapped.has(z)) { c = 'map-seller'; mapped.add(z); }
    else if (!shopped.has(z) && (role === 'town' || role === 'hub' || (!host.interior && ways(host).length === 1))) { c = 'shop'; shopped.add(z); }
    else c = turn++ % 2 ? 'stash' : 'npc';
    set(d, 'content', c); d.reason = c;
  }
  for (const r of world.rooms) if (!r.interior && ways(r).length === 1 && !r.reason) r.reason = r.id === world.core ? 'core' : r.id === world.start ? 'start' : r.ability ? 'ability' : r.station ? 'station' : r.gates.filter(g => g.side === 'D').map(g => byId.get(g.to).content).join('+') || null;
  world.stats.benches = world.rooms.filter(r => r.bench).length;
  return [...changed].sort((a, b) => +a.slice(1) - +b.slice(1));
}

// A secret is an ability lock with no barrier on its far side: the kit's own later-ability gates and the overlay's.
function markSecrets(world) {
  const gates = new Map(world.rooms.flatMap(r => r.gates.map(g => [g.id, g]))), byZone = {};
  for (const r of world.rooms) for (const g of r.gates) if (g.lock && g.lock !== 'lever' && !gates.get(g.entry).lockFar) { g.secret = true; byZone[r.zone] = (byZone[r.zone] || 0) + 1; }
  return byZone;
}

// A pinned room's grid is already built, so its gates in the world must still be the gates in its file.
function pinnedProblems(world) {
  const out = [];
  for (const id of world.pinned || []) {
    const f = path.join(__dirname, '..', 'world', 'rooms', id + '.json'); if (!fs.existsSync(f)) continue;
    const sig = gs => gs.map(g => `${g.id}:${g.side}@${g.pos}>${g.to}${g.lock ? '!' + g.lock : ''}`).sort().join(' ');
    const built = sig(JSON.parse(fs.readFileSync(f, 'utf8')).gates), now = sig(world.rooms.find(r => r.id === id).gates);
    if (built !== now) out.push(`pinned room ${id}: its file has gates [${built}], the world has [${now}]`);
  }
  return out;
}

function build(seed) {
  const world = generate({ seed, tiers, zones, abilities: plan.abilities });
  if (!world) return { failed: true, problems: ['the lines could not be laid'] };
  for (const r of world.rooms) r.zone = zoneOf[r.biome].id;
  const { problems, away } = placeSideAbilities(world);
  const overlaid = !!overlay && overlay.seed === seed && overlay.world === 'lines';   // the old overlay was made for the kit's own layout
  if (overlaid) problems.push(...applyOverlay(world), ...pinnedProblems(world));
  const secrets = markSecrets(world), need = needs(world);
  const recast = giveReasons(world);
  const bare = world.rooms.filter(r => !r.interior && r.links.filter(e => e.kind !== 'door' && e.kind !== 'trunk').length === 1 && !r.reason);
  if (bare.length) problems.push('dead ends with no reason: ' + bare.map(r => r.id).join(' '));
  if (overlaid) for (const [a, v] of Object.entries(need)) if (!v.rooms.length) problems.push(`no room needs ${a}`);
  const sim = simulate(world), bench = benchHops(world), n = world.rooms.length;
  if (!sim.ok) problems.push(`unreached ${sim.unreached.length} rooms; locks with no ability: ${sim.missing.join(',') || '-'}`);
  const ladderOrder = sim.order.filter(a => plan.abilities[a].kind === 'ladder');
  if (ladderOrder.join() !== LADDER.slice(0, tiers.length - 1).join()) problems.push('ladder out of order: ' + ladderOrder.join('>'));
  if (bench.within3 < 0.9 || bench.max > 5) problems.push(`bench rule: ${(100 * bench.within3).toFixed(0)}% within 3, furthest ${bench.max}`);
  // rooms per biome (side rooms behind doors not counted)
  const have = {}; for (const r of world.rooms) if (!r.interior) have[r.biome] = (have[r.biome] || 0) + 1;
  for (const b of flat) if ((have[b] || 0) < Math.max(1, Math.ceil(0.5 * target[b]))) problems.push(`${zoneOf[b].id} has ${have[b] || 0} rooms, wants about ${target[b]}`);
  // measures
  const byId = new Map(world.rooms.map(r => [r.id, r]));
  const deadEnd = world.rooms.filter(r => r.links.length === 1).length / n, loops = world.stats.loops / n;
  const hubTouches = new Set(); for (const r of world.rooms) if (r.biome === 'hub-caverns') for (const g of r.gates) { const o = byId.get(g.to); if (o.biome !== r.biome) hubTouches.add(o.biome); }
  const placed = world.rooms.filter(r => r.x !== null), ys = placed.map(r => r.y + r.h / 2).sort((a, b) => a - b);
  const rank = b => { const mine = placed.filter(r => r.biome === b).map(r => r.y + r.h / 2); if (!mine.length) return 0.5; const m = mine.reduce((a, v) => a + v, 0) / mine.length; return ys.filter(v => v < m).length / ys.length; };
  const coreRoom = byId.get(world.core), townHigh = rank('surface-town'), coreLow = coreRoom ? ys.filter(v => v < coreRoom.y + coreRoom.h / 2).length / ys.length : rank('abyss'); // 1 = top of the map, 0 = bottom
  const countErr = flat.reduce((a, b) => a + Math.abs((have[b] || 0) - target[b]) / target[b], 0) / flat.length;
  // how many other biomes each biome touches (measured: 2 to 5), and how central the hub sits left to right
  const touches = {}; for (const r of world.rooms) for (const g of r.gates) { const o = byId.get(g.to); if (o.biome !== r.biome) (touches[r.biome] = touches[r.biome] || new Set()).add(o.biome); }
  const lonely = flat.filter(b => b !== 'tutorial-pass' && (touches[b] ? touches[b].size : 0) < 2).length;
  const xa = Math.min(...placed.map(r => r.x)), xb = Math.max(...placed.map(r => r.x + r.w)), hub = placed.filter(r => r.biome === 'hub-caverns');
  const hubX = (hub.reduce((a, r) => a + r.x + r.w / 2, 0) / hub.length - xa) / (xb - xa);
  // lower is better: every place with its rooms, every ability with something to open, a map about as tall as it is
  // wide, and the layout the fiction wants (town on top, core at the bottom, hub in the middle)
  const ya = Math.min(...placed.map(r => r.y)), yb = Math.max(...placed.map(r => r.y + r.h)), aspect = (xb - xa) / (yb - ya);
  const idle = Object.values(need).filter(v => v.gates < 2).length;
  const score = 2 * countErr + 0.5 * idle + 0.6 * Math.max(0, aspect - 2.2) + (1 - townHigh) + 1.5 * coreLow + Math.abs(hubX - 0.5) + 0.5 * (world.mouthMiss || 0);
  const touchCount = Object.fromEntries(flat.map(b => [zoneOf[b].id, touches[b] ? touches[b].size : 0]));
  return { world, sim, bench, problems, score, overlaid, secrets, need, recast, measures: { deadEnd, loops, hubTouches: hubTouches.size, townHigh, coreLow, countErr, have, lonely, hubX, touchCount, aspect, idle } };
}

let best = null, passed = 0, tried = 0; const failed = {}, ranked = [];
const searching = !!arg('search');
const seeds = searching ? Array.from({ length: +arg('search') }, (_, i) => i + 1) : [+arg('seed', plan.seed)];
if (!searching && !Number.isFinite(seeds[0])) throw new Error('no seed: add "seed" to design/biomes.json, or pass --seed or --search');
for (const seed of seeds) {
  const b = build(seed); tried++;
  if (b.failed) { failed[b.problems[0]] = (failed[b.problems[0]] || 0) + 1; continue; }
  if (b.problems.length && searching) { const k = b.problems[0].replace(/ in .*| has .*|:.*/, '').replace(/[0-9]+/g, 'N'); failed[k] = (failed[k] || 0) + 1; continue; }
  passed++; ranked.push({ seed, score: +b.score.toFixed(3), deadEnd: +b.measures.deadEnd.toFixed(2), loops: +b.measures.loops.toFixed(3), hub: b.measures.hubTouches, town: +b.measures.townHigh.toFixed(2), core: +b.measures.coreLow.toFixed(2), within3: +b.bench.within3.toFixed(2), aspect: +b.measures.aspect.toFixed(1), idle: b.measures.idle, hubX: +b.measures.hubX.toFixed(2) });
  if (!best || b.score < best.score) best = b;
}
if (searching) console.table(ranked.sort((a, b) => a.score - b.score).slice(0, 12));
if (!best) { console.error('no seed passed', failed); process.exit(1); }

const { world, sim, bench, measures } = best, n = world.rooms.length;
if (best.problems.length) { console.log('PROBLEMS with this seed:\n  ' + best.problems.join('\n  ')); process.exitCode = 1; }
world.plan = { rooms: plan.rooms, score: +best.score.toFixed(3) };
world.biomes = flat.map(a => { const z = zoneOf[a]; return { id: z.id, name: z.name, archetype: a, tier: z.tier, role: z.role, color: z.color, rooms: measures.have[a] || 0, target: target[a] }; });
world.abilities = Object.fromEntries(Object.entries(plan.abilities).map(([k, a]) => [k, { name: a.name, kind: a.kind, does: a.does, at: world.abilityAt[k] || null, zone: (world.rooms.find(r => r.id === world.abilityAt[k]) || {}).zone || null,
  gates: best.need[k] ? best.need[k].gates : 0, neededBy: best.need[k] ? best.need[k].rooms.length : 0 }]));
world.stats.deadEndShare = +measures.deadEnd.toFixed(3); world.stats.loopsPerRoom = +measures.loops.toFixed(3);
world.stats.hubTouchesBiomes = measures.hubTouches; world.stats.biomeTouches = measures.touchCount;
world.stats.benchWithin3 = +bench.within3.toFixed(3); world.stats.benchFurthest = bench.max;
world.stats.progression = sim.stages.map(s => ({ ability: s.ability, at: s.at || world.start, newRooms: s.rooms.length }));
world.stats.secretGates = best.secrets;
const out = arg('out', path.join(__dirname, '..', 'world', 'world.json'));
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(world, null, 1));

console.log(searching ? `seed ${world.seed}: best score of the ${passed} seeds that passed every check, out of ${tried} tried` : `seed ${world.seed}`);
if (Object.keys(failed).length) console.log('first failed check of each rejected seed:', JSON.stringify(failed));
console.log(`rooms ${n} (${world.rooms.filter(r => r.interior).length} behind doors), gates ${world.stats.gates}, benches ${world.stats.benches}`);
console.log(`dead ends ${(100 * measures.deadEnd).toFixed(0)}% (measured ${100 * WORLD.deadEndShare}%), loops per room ${measures.loops.toFixed(3)} (measured ${WORLD.loopsPerRoom})`);
console.log(`benches: ${(100 * bench.within3).toFixed(0)}% of rooms within 3 transitions, furthest ${bench.max}`);
console.log(`hub touches ${measures.hubTouches} biomes; biomes touching fewer than 2 others: ${measures.lonely}; town height rank ${measures.townHigh.toFixed(2)}, core height rank ${measures.coreLow.toFixed(2)}, hub left-right ${measures.hubX.toFixed(2)}`);
for (const b of world.biomes) console.log(`  tier ${b.tier}  ${b.name.padEnd(14)} ${String(b.rooms).padStart(3)} rooms (target ${b.target})`);
for (const s of world.stats.progression) console.log(`  ${(s.ability ? '+ ' + plan.abilities[s.ability].name : 'start').padEnd(16)} @${s.at.padEnd(5)} opens ${String(s.newRooms).padStart(3)} rooms (${(100 * s.newRooms / n).toFixed(0)}%)` + (s.ability ? `, ${world.abilities[s.ability].gates} gates, ${world.abilities[s.ability].neededBy} rooms need it` : ''));
if (best.overlaid) console.log(`overlay: ${world.trunk.lines.length} trunk lines from ${world.trunk.terminus} to ${world.trunk.lines.map(l => l.zone).join(', ')}; secret gates by biome ${JSON.stringify(best.secrets)}`);
console.log(`rail: ${world.trunk.lines.length} lines from ${world.trunk.terminus} to ${world.trunk.lines.map(l => l.zone).join(', ')}; the core is in ${world.core}`);
for (const z of zones) console.log(`  ${z.name.padEnd(14)} run ${world.lines[z.id].join(' ')}`);
{ const tally = {}; for (const r of world.rooms) if (r.reason) tally[r.reason] = (tally[r.reason] || 0) + 1;
  console.log('dead ends and doors, by reason:', JSON.stringify(tally)); }
console.log('contents decided by rule differ from the kit\'s dice in', best.recast.length, 'rooms. Rebuild the ones not yet rebuilt with:\n  node tools/gen-rooms.js --only ' + best.recast.join(','));
console.log('wrote', path.relative(process.cwd(), out));
