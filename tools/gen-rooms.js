#!/usr/bin/env node
'use strict';
// Builds the tile grid of every room in world/world.json with the interconnected-metroidvania-kit's room builder.
//   node tools/gen-rooms.js                 build every room that has no file yet
//   node tools/gen-rooms.js --all           rebuild every room (pinned rooms are never rebuilt)
//   node tools/gen-rooms.js --only R9,R53   rebuild the named rooms
//   node tools/gen-rooms.js --stale         rebuild rooms whose gates, size or locks no longer match the world
//   node tools/gen-rooms.js --check         build nothing: report missing, stale and unverified rooms
//   node tools/gen-rooms.js --prove R12     build nothing: run the proof again on a room file changed by hand
//   --jobs 4                                worker processes (default: one per core, at most 8)
//   --rounds 6                              how many rounds of 40 seeds a room may take before it is written as failed
// Each room is cut by the kit and proven by its movement search: every open gate pair must connect with the
// abilities the room's tier is reached with, and each locked gate must need its ability. A room that fails is
// re-cut with the next seed; one that still fails after every round is written with its problems listed.
// What this adds on top of the kit's build-world.js:
//   - a seed per room taken from the room's number, so adding or rebuilding one room never changes another;
//   - more rounds of seeds for a room the first 40 do not solve;
//   - the proof run again with the roof closed (see `lidProof`), and only that result counts;
//   - side rooms behind doors (shops, docks, map sellers), which the kit's batch build leaves out;
//   - trunk doors and light locks: neither has geometry, so they are passed in unlocked and marked afterwards
//     (the kit would cut a key barrier for them on some gate sides);
//   - hand finishes (design/overlay.json): a room the kit cannot cut is built from one fixed seed, then re-cut by a
//     short list of rectangles, then proven like any other;
//   - pinned rooms (design/overlay.json) kept as they are, and checked against the world; one whose grid was
//     changed by hand is proven again with --prove;
//   - world/rooms-report.json: seed, tries, lock geometry and problems for every room.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const kit = require('./kit.js');
const R = require(path.join(kit.dir, 'scripts', 'room.js'));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const flag = k => process.argv.includes('--' + k);
const root = path.join(__dirname, '..'), WD = require('./paths.js').worldDir(), dir = path.join(WD, 'rooms'), reportFile = path.join(WD, 'rooms-report.json');      // `--world N` builds another world's rooms
const world = JSON.parse(fs.readFileSync(path.join(WD, 'world.json'), 'utf8'));
const byId = new Map(world.rooms.map(r => [r.id, r])), pinned = new Set(world.pinned || []);
const file = id => path.join(dir, id + '.json');
const overlayFile = path.join(root, 'design', 'overlay.json');
const overlay = fs.existsSync(overlayFile) ? JSON.parse(fs.readFileSync(overlayFile, 'utf8')) : null;
const hand = (overlay && overlay.seed === world.seed && overlay.handFinish && overlay.handFinish.rooms) || {};
const ROUNDS = +arg('rounds', 6);
// Rooms to cut from other seeds than their own: the QA bot (tools/qa/repair.mjs) counts a room up here when it can
// neither pass it nor mend it, and that room alone is built again.
const recutFile = path.join(WD, 'recut.json'), recut = fs.existsSync(recutFile) ? JSON.parse(fs.readFileSync(recutFile, 'utf8')) : {};

// What a room's grid depends on: its size and its gates as the world has them. A built room carries this as `sig`,
// and is stale once the world's no longer matches. (A room built before `sig` existed is read from its own gates.)
const sigOf = r => `${r.w}x${r.h} ` + r.gates.map(g => `${g.id}:${g.side}@${g.pos}>${g.to}${g.lock ? '!' + g.lock : ''}`).sort().join(' ')
  + (recut[r.id] ? ' recut:' + recut[r.id] : '') + (hand[r.id] ? ' hand:' + [...JSON.stringify(hand[r.id])].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381).toString(36) : '');

// The kit's proof treats everything above the grid as open air, so once the hero can leave through one top gate the
// search can land on the roof, walk along it and touch every other top gate. In the game a top gate leads to the
// next room, so that route does not exist: it can make a locked top gate look open, or two gates look joined.
// This runs the same proof on a copy of the room with two rows of spikes laid over the roof, open only above each
// top gate. A room with no top gate has no way up there, and the kit's own result stands.
function lidProof(room, base) {
  const tops = room.gates.filter(g => g.side === 'T'); if (!tops.length) return null;
  const lid = Array.from({ length: room.w }, (_, x) => (tops.some(g => x >= g.pos && x < g.pos + 4) ? '.' : '^')).join('');
  const v = R.verify({ ...room, h: room.h + 2, grid: [lid, lid, ...room.grid] }, base);
  return { ok: v.ok, problems: v.problems.slice(0, 6) };
}

function buildRoom(id) {
  const W = byId.get(id), spec = R.specFromWorld(world, id);
  // a door or a light lock has no geometry: passed in as a lock, the kit would cut a key barrier for it
  for (const g of spec.gates) if (g.side === 'D' || g.lock === 'light') delete g.lock;
  // a side room whose content is a dock already gets the dock from `bench`
  if (W.interior && spec.content === 'bench') spec.content = null;
  const base = R.abilitiesForTier(spec.tier || 0), n = +id.slice(1) + 1 + (recut[id] || 0) * 100000, hf = hand[id];      // a re-cut room takes seeds no room of its own number would
  let room, proof, tries = 0;
  if (hf) { // one fixed seed, then the hand's rectangles (tile coordinates, y up)
    room = R.build(spec, hf.seed, 1); tries = 1;
    const rows = room.grid.map(r => r.split('')), put = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) rows[room.h - 1 - y][x] = c; };
    for (const [op, ...a] of hf.ops) { if (op === 'air') put(...a, '.'); else if (op === 'rock') put(...a, '#'); else if (op === 'cam') room.cams.push([a[0], a[1], a[2] + 1, a[3] + 1]); else throw new Error(`${id}: unknown hand op ${op}`); }
    room.grid = rows.map(r => r.join('')); const v = R.verify(room, base); room.verify = { ok: v.ok, problems: v.problems.slice(0, 6) }; proof = lidProof(room, base) || room.verify;
  } else for (let k = 0; k < ROUNDS; k++) { // round k tries seeds (1000k + n) * 1000 .. + 39; n alone is the kit's own numbering
    room = R.build(spec, k * 1000 + n); tries += room.verify.tries;
    proof = lidProof(room, base) || room.verify; if (proof.ok) break;
  }
  // Still no good: build it with no lock geometry (no pit, pool or shaft cut for its locks). The game seals a locked
  // gate at the gate itself, so the lock holds either way.
  if (!hf && !proof.ok && spec.gates.some(g => g.lock)) {
    const plain = { ...spec, gates: spec.gates.map(g => ({ ...g, lock: undefined })) };
    for (let k = 0; k < 2 && !proof.ok; k++) { const r2 = R.build(plain, (k + 20) * 1000 + n), p2 = lidProof(r2, base) || r2.verify; tries += r2.verify.tries; if (p2.ok) { room = r2; proof = p2; } }
  }
  const kit = room.verify; room.verify = { ok: proof.ok, problems: proof.problems, tries };
  if (hf) room.verify.hand = hf.note;
  if (proof.ok && !kit.ok) room.verify.roof = 'passes with the roof closed; with it open the search reports: ' + kit.problems[0];
  Object.assign(room, { id, zone: W.zone, biome: W.biome, tier: W.tier });
  if (W.interior) room.interior = true;
  if (W.interior || W.relay) room.objects = room.objects.filter(o => o.kind !== 'enemy'); // side rooms and relays are safe
  if (W.terminus) room.terminus = true;
  if (W.station) room.station = W.station;
  // world facts the kit does not carry onto the room's gates. `pos` on a door is where the builder stood it.
  for (const g of room.gates) { const wg = W.gates.find(x => x.id === g.id);
    for (const k of ['lockFar', 'oneWayOpen', 'trunk', 'secret', 'lift', 'arrival']) if (wg[k] !== undefined) g[k] = wg[k];
    if (wg.side === 'D' && wg.lock) { g.lock = wg.lock; g.lockAs = 'door'; }
    if (wg.lock === 'light') { g.lock = 'light'; g.lockAs = 'light'; }
    if (wg.lock && !g.lock) { g.lock = wg.lock; g.lockAs = 'gate'; }
    for (const k of Object.keys(g)) if (g[k] === undefined) delete g[k]; }
  room.sig = sigOf(W);
  return room;
}

// A room file changed by hand (a pinned room): the grid stays as it is, the proof is run again and written back.
function proveRoom(id) {
  const W = byId.get(id), room = read(id); if (!W || !room) throw new Error('no room ' + id);
  const base = R.abilitiesForTier(W.tier || 0), kit = R.verify(room, base), proof = lidProof(room, base) || { ok: kit.ok, problems: kit.problems.slice(0, 6) };
  const note = overlay && overlay.pinned && overlay.pinned.hand && overlay.pinned.hand[id];
  room.verify = { ok: proof.ok, problems: proof.problems, tries: (room.verify && room.verify.tries) || 1, ...(note ? { hand: note } : {}) };
  if (proof.ok && !kit.ok) room.verify.roof = 'passes with the roof closed; with it open the search reports: ' + kit.problems[0];
  Object.assign(room, { id, zone: W.zone, biome: W.biome, tier: W.tier, sig: sigOf(W) });
  return room;
}

// one grid row per line, so a rebuilt room shows up in a diff as the rows that changed
function write(room) {
  const { grid, ...rest } = room;
  const head = JSON.stringify({ id: rest.id, zone: rest.zone, biome: rest.biome, tier: rest.tier, w: rest.w, h: rest.h });
  const tail = JSON.stringify(Object.fromEntries(Object.entries(rest).filter(([k]) => !['id', 'zone', 'biome', 'tier', 'w', 'h'].includes(k))));
  fs.writeFileSync(file(room.id), head.slice(0, -1) + ',"grid":[\n' + grid.map(r => JSON.stringify(r)).join(',\n') + '\n],' + tail.slice(1) + '\n');
}
const read = id => (fs.existsSync(file(id)) ? JSON.parse(fs.readFileSync(file(id), 'utf8')) : null);
const lineOf = room => ({ id: room.id, zone: room.zone, size: `${room.w}x${room.h}`, seed: room.seed, tries: room.verify.tries, ok: room.verify.ok,
  ...(room.verify.hand ? { hand: room.verify.hand } : {}), ...(room.verify.roof ? { roof: room.verify.roof } : {}),
  locks: room.gates.filter(g => g.lockAs).map(g => `${g.side}@${g.pos} ${g.lock}${g.lockAs !== g.lock ? ' as ' + g.lockAs : ''}`), problems: room.verify.problems });

if (process.argv.includes('--worker')) { // child process: build the rooms named on the command line
  for (const id of arg('worker').split(',')) { const t0 = Date.now(), room = buildRoom(id); write(room); process.send({ ...lineOf(room), ms: Date.now() - t0 }); }
  process.disconnect(); // lets the queued messages go, then the process ends on its own
  return;
}

// ---- which rooms
const state = id => { const room = read(id); if (!room) return 'missing';
  const same = (room.sig || sigOf(room)) === sigOf(byId.get(id));
  return pinned.has(id) ? (same ? 'pinned' : 'pinned-stale') : same ? 'built' : 'stale'; };
const states = new Map(world.rooms.map(r => [r.id, state(r.id)]));
let todo;
if (arg('prove')) { for (const id of arg('prove').split(',')) { const room = proveRoom(id); write(room); console.log(`${id}: ${room.verify.ok ? 'proof holds' : 'PROOF FAILS: ' + room.verify.problems.join('; ')}`); } todo = []; }
else if (flag('check')) todo = [];
else if (arg('only')) { todo = arg('only').split(','); for (const id of todo) { if (!byId.has(id)) throw new Error('no room ' + id); if (pinned.has(id)) throw new Error(id + ' is pinned (design/overlay.json)'); } }
else todo = world.rooms.map(r => r.id).filter(id => !pinned.has(id) && (flag('all') || states.get(id) === 'missing' || (flag('stale') && states.get(id) === 'stale')));

function finish(built) {
  // files of rooms the world no longer has
  const extra = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json') && !byId.has(f.slice(0, -5))) : [];
  const rows = [], counts = {};
  for (const r of world.rooms) { const room = read(r.id), st = state(r.id); counts[st] = (counts[st] || 0) + 1;
    rows.push(room ? { ...lineOf(room), state: st } : { id: r.id, zone: r.zone, size: `${r.w}x${r.h}`, state: st }); }
  const have = rows.filter(x => x.seed !== undefined), ok = have.filter(x => x.ok), failed = have.filter(x => !x.ok);
  const lockAs = {}; for (const r of world.rooms) for (const g of (read(r.id) || { gates: [] }).gates) if (g.lockAs) { const k = g.lockAs === g.lock ? g.lock : `${g.lock} as ${g.lockAs}`; lockAs[k] = (lockAs[k] || 0) + 1; }
  const report = { seed: world.seed, rooms: world.rooms.length, built: have.length, verified: ok.length, failed: failed.map(x => x.id), states: counts, lockGeometry: lockAs };
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 1).slice(0, -2) + ',\n "list": [\n' + rows.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n ]\n}\n');
  if (built) console.log(`built ${built.length} rooms in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  console.log(`rooms ${world.rooms.length}: ${have.length} have a grid, ${ok.length} verified, ${failed.length} failed` + Object.entries(counts).filter(([k]) => k !== 'built').map(([k, v]) => `, ${v} ${k}`).join(''));
  const slow = have.filter(x => x.ok && x.tries > 40), roof = have.filter(x => x.roof), byHand = have.filter(x => x.hand);
  if (slow.length) console.log(`  needed more than 40 seeds: ${slow.map(x => `${x.id} (${x.tries})`).join(' ')}`);
  if (roof.length) console.log(`  pass only with the roof closed: ${roof.map(x => x.id).join(' ')}`);
  if (byHand.length) console.log(`  finished by hand: ${byHand.map(x => x.id).join(' ')}`);
  for (const x of failed) console.log(`  FAILED ${x.id} (${x.zone}, ${x.size}, ${x.tries} tries): ${x.problems.join('; ')}`);
  for (const st of ['missing', 'stale', 'pinned-stale']) { const ids = rows.filter(x => x.state === st).map(x => x.id); if (ids.length) console.log(`  ${st.toUpperCase()} (${ids.length}): ${ids.join(' ')}`); }
  if (extra.length) console.log('  files with no room in the world:', extra.join(' '));
  console.log('lock geometry:', JSON.stringify(lockAs));
  console.log('wrote', path.relative(process.cwd(), reportFile));
  if (failed.length || counts.missing || counts.stale || counts['pinned-stale']) process.exitCode = 1;
}

const t0 = Date.now();
if (!todo.length) finish(null);
else {
  fs.mkdirSync(dir, { recursive: true });
  // biggest rooms first, dealt round the workers, so the slow ones do not all land on one
  const area = id => byId.get(id).w * byId.get(id).h, jobs = Math.max(1, Math.min(+arg('jobs', Math.min(8, os.cpus().length)), todo.length));
  const piles = Array.from({ length: jobs }, () => []); todo.slice().sort((a, b) => area(b) - area(a)).forEach((id, k) => piles[k % jobs].push(id));
  const built = []; let live = jobs;
  console.log(`building ${todo.length} rooms with ${jobs} workers`);
  for (const pile of piles) { const child = cp.fork(__filename, ['--worker', pile.join(',')], { env: { ...process.env, HC_WORLD: String(require('./paths.js').worldNo()) } });      // the workers build the same world
    child.on('message', m => { built.push(m); if (!m.ok) console.log(`  ${m.id} FAILED after ${m.tries} tries: ${m.problems.join('; ')}`); if (built.length % 10 === 0 || built.length === todo.length) console.log(`  ${built.length}/${todo.length} rooms, ${built.filter(x => x.ok).length} verified, ${((Date.now() - t0) / 1000).toFixed(0)}s`); });
    child.on('exit', code => { if (code) { console.error('a worker stopped with code', code); process.exitCode = 1; } if (--live === 0) finish(built); }); }
}
