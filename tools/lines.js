'use strict';
// The world as lines. The kit's world generator grows a map by putting each new room on a random side of an old
// one, which makes a web with no heading. This one lays every place out as a line instead:
//   - a main run of rooms from the place's mouth to its end, each room entered at one end and left at the other,
//     heading one way (left or right) and stepping down (or up) as it goes. The place's big find is at the end;
//   - rooms shaped as passages: about one screen across and two or three long, so inside a room there is onward
//     and back and nothing else. A drop between two runs is a narrow shaft or a bend;
//   - short side branches of one to three rooms off the run, each ending in a dead end with something in it;
//   - shortcuts where a late room touches an early one (they open from the late side), and a rail door near each
//     place's end that runs back to the hub.
// Which place hangs off which, and which way each heads, is written down by hand in design/biomes.json; the rooms
// are rolled from the seed. What comes out has the shape the kit's world.js returns, so the room builder, the packer
// and the proof run on it unchanged.
const kit = require('./kit.js');
const BIOMES = kit.data('biomes.json'), WORLD = kit.data('world.json');
const { LADDER } = kit.world();
const OPP = { L: 'R', R: 'L', T: 'B', B: 'T' }, DOOR_GAP = 7;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const snap = v => Math.round(v / 5) * 5;

// zones: [{ id, archetype, tier, from, at, heading, slope, steep, turn, line, end, rooms }] in the order they are laid.
function generate({ seed = 1, tiers, zones, abilities }) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], chance = p => r() < p, shuffle = a => a.map(v => [r(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const rooms = [], journal = [], lines = {}, spurs = []; let miss = 0;         // miss: how far the mouths ended up from where the plan wanted them
  const overlaps = (x, y, w, h) => rooms.some(o => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y);
  const add = (z, x, y, w, h, shape) => { const R = { id: 'R' + rooms.length, biome: z.archetype, zone: z.id, tier: z.tier, x, y, w, h, shape, links: [] }; rooms.push(R); return R; };
  const link = (A, B, kind, at) => { const e = { a: A.id, b: B.id, kind: kind || 'open' }; if (at) e.at = at; A.links.push(e); B.links.push(e); journal.push(e); return e; };
  const mark = () => ({ n: rooms.length, j: journal.length, s: spurs.length });
  const undo = m => { for (const e of journal.splice(m.j)) for (const R of rooms) { const i = R.links.indexOf(e); if (i >= 0) R.links.splice(i, 1); } rooms.length = m.n; spurs.length = m.s; };
  let feel = null;                    // the place being laid: 'tight' rooms are low and short, 'grand' ones taller and longer
  const SIZE = {
    pass: () => (feel === 'tight' ? [pick([45, 50, 55, 60]), 20] : feel === 'grand' ? [pick([60, 65, 70, 75, 80]), pick([25, 25, 30])] : [pick([50, 55, 60, 65, 70, 75]), pick([20, 20, 25])]), hall: n => [Math.max(90, snap(34 + n * 9)), 25], town: () => [pick([60, 70, 80]), 20],
    shaft: () => [pick([30, 35, 40]), pick([35, 40, 45])], nook: () => [pick([40, 45, 50]), 20], end: () => [pick([50, 55]), 25],
  };
  // A new room against one side of A. `along`: for a left or right side, how far its floor sits above A's; for a top
  // or bottom side, how far its left wall sits right of A's. They must share enough edge for a gate.
  const cap = R => (R.h >= 25 && R.w >= 60 ? 4 : 3);          // how many ways out a room can carry: the builder cannot join more in a small one
  const place = (z, A, side, w, h, along, shape) => {
    const x = side === 'R' ? A.x + A.w : side === 'L' ? A.x - w : A.x + along, y = side === 'T' ? A.y + A.h : side === 'B' ? A.y - h : A.y + along, flat = side === 'L' || side === 'R';
    const share = flat ? Math.min(A.y + A.h, y + h) - Math.max(A.y, y) : Math.min(A.x + A.w, x + w) - Math.max(A.x, x);
    return share < (flat ? 10 : 12) || overlaps(x, y, w, h) ? null : add(z, x, y, w, h, shape);
  };

  // ---- the main run of a place
  function growLine(z, first) {
    feel = z.feel || null;
    const line = [first], vert = z.slope === 'up' ? 'T' : 'B', sign = z.slope === 'up' ? 1 : -1; let head = z.heading, cur = first, runs = 1;
    while (line.length < z.line) {
      const shape = line.length === z.line - 1 ? 'end' : z.terminus && line.length === 1 ? 'hall' : z.role === 'town' ? 'town' : 'pass'; let next = null, at;
      const run = () => { for (let k = 0; k < 6 && !next; k++) {
        if (cur.shape === 'shaft' && k === 0 && chance(z.turn ?? 0.5)) head = OPP[head];
        const [w, h] = SIZE[shape](z.stations), step = z.slope === 'flat' ? pick([0, 0, 5, -5]) : sign * pick([0, 5, 5]);
        const along = cur.shape === 'shaft' ? (sign > 0 ? cur.h - h - pick([0, 5]) : pick([0, 5])) : Math.max(10 - h, Math.min(cur.h - 10, step));
        next = place(z, cur, head, w, h, along, shape); at = null; } };
      const drop = () => { for (let k = 0; k < 8 && !next; k++) {
        const shaft = shape !== 'end' && chance(z.steep ? 0.5 : 0.2), turn = !shaft && chance(z.turn ?? 0.5), [w, h] = SIZE[shaft ? 'shaft' : shape]();
        // under the far end of the room she is in; a turn lays it back under that room, and the run heads the other way
        const along = shaft ? (head === 'R' ? cur.w - w - pick([0, 5]) : pick([0, 5])) : turn ? (head === 'R' ? cur.w - w + pick([0, 5, 10]) : -pick([0, 5, 10])) : head === 'R' ? cur.w - pick([15, 20]) : pick([15, 20]) - w;
        next = place(z, cur, vert, w, h, along, shaft ? 'shaft' : shape); at = head === 'R' ? 'hi' : 'lo'; if (next && turn) head = OPP[head]; } };
      const wantDrop = z.slope !== 'flat' && runs >= (z.steep ? 1 : 2) && chance(z.steep ? 0.9 : 0.75);
      if (wantDrop) { drop(); if (!next) run(); } else { run(); if (!next && z.slope !== 'flat') drop(); }
      if (!next) { head = OPP[head]; run(); if (!next && z.slope !== 'flat') drop(); }       // boxed in: turn round
      if (!next) return null;
      if (shape === 'hall') next.terminus = true;
      link(cur, next, 'open', at); runs = at ? 0 : runs + 1; line.push(next); cur = next;
    }
    return line;
  }
  // ---- side branches: one to three rooms off the run, the last a dead end
  function growSpurs(z, line, want) {
    feel = z.feel || null;
    let left = want;
    while (left > 0) {
      // every room of the run and every side of it, in a shuffled order, until a branch fits somewhere; once the run
      // has no room left beside it, a branch may fork off an earlier branch
      const mine = spurs.filter(q => q.zone === z.id).flatMap(q => q.rooms.map(id => rooms.find(R => R.id === id)));
      const hosts = [...shuffle(line.filter((R, i) => i < line.length - 1 && !R.terminus && R.links.length < cap(R))), ...shuffle(mine.filter(R => R.links.length < 3))];
      let made = false;
      for (const host of hosts) { if (made) break;
        for (const side of shuffle(host.shape === 'shaft' ? ['L', 'R', 'B'] : ['T', 'B', 'L', 'R'])) { if (made) break;
          for (let k = 0; k < 3 && !made; k++) {
            const len = Math.min(left, pick([1, 1, 2, 2, 3])), got = []; let prev = host, s = side;
            for (let n = 0; n < len; n++) {
              const [w, h] = SIZE[n === len - 1 ? 'nook' : 'pass'](), flat = s === 'L' || s === 'R';
              const along = flat ? (prev.shape === 'shaft' ? snap(r() * (prev.h - h)) : pick([0, 0, 5, -5])) : snap(14 - w + r() * (prev.w + w - 28));
              const R = place(z, prev, s, w, h, along, 'nook'); if (!R) break;
              link(prev, R, 'open'); got.push(R); prev = R; s = flat ? (chance(0.8) ? s : pick(['T', 'B'])) : chance(0.75) ? pick(['L', 'R']) : s;
            }
            if (got.length) { spurs.push({ zone: z.id, host: host.id, side, rooms: got.map(R => R.id) }); left -= got.length; made = true; }
          } } }
      if (!made) break;
    }
    return want - left;
  }
  // ---- places, in order: each hangs off the run of an earlier one
  for (const z of zones) {
    let done = false;
    if (!z.from) { const [w, h] = [80, 20], first = add(z, 0, 0, w, h, 'pass'); const line = growLine(z, first); if (!line) return null; lines[z.id] = line; continue; }
    const hostLine = lines[z.from], n = hostLine.length, want = z.at ?? 0.5;
    const hosts = hostLine.map((R, i) => [Math.abs(i / Math.max(1, n - 1) - want) + r() * 0.15 + (i === n - 1 && n > 1 && z.at === undefined ? 1 : 0) + (R.mouths || 0) * 0.5 + (R.terminus ? 2 : 0), R]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    const vert = z.slope === 'up' ? 'T' : 'B';
    for (const host of hosts) { if (done) break; if (host.links.length >= cap(host)) continue;
      for (const head of [z.heading, OPP[z.heading]]) { if (done) break;
        for (const side of z.side ? [z.side] : [head, vert]) { if (done) break;
          for (let k = 0; k < 4 && !done; k++) {
            feel = z.feel || null;
            const m = mark(), [w, h] = SIZE[z.role === 'town' ? 'town' : 'pass'](), flat = side === 'L' || side === 'R';
            const along = flat ? pick([0, -5, 5]) : head === 'R' ? host.w - pick([15, 20, 25]) : pick([15, 20, 25]) - w;
            const first = place(z, host, side, w, h, along, 'pass'); if (!first) continue;
            link(host, first, 'biome', flat ? null : head === 'R' ? 'hi' : 'lo');
            const line = growLine({ ...z, heading: head }, first);
            if (!line) { undo(m); continue; }
            lines[z.id] = line; host.mouths = (host.mouths || 0) + 1; done = true; miss += Math.abs(hostLine.indexOf(host) / Math.max(1, n - 1) - want);
          } } } }
    if (!done) return null;
  }
  // the branches go in once every run is down, so that a run is never boxed in by another place's branch
  for (const z of zones) growSpurs(z, lines[z.id], z.rooms - lines[z.id].length);
  const byId = new Map(rooms.map(R => [R.id, R]));
  const other = (R, e) => byId.get(e.a === R.id ? e.b : e.a);
  const depth = () => { const d = new Map([[rooms[0].id, 0]]), q = [rooms[0]]; while (q.length) { const R = q.shift(); for (const e of R.links) { const o = other(R, e); if (!d.has(o.id)) { d.set(o.id, d.get(R.id) + 1); q.push(o); } } } return d; };

  // ---- shortcuts and loops: rooms of one place that touch and are not joined. Far apart along the way: a shortcut
  // that opens from the deeper room. Close: now and then an open way round.
  const touching = (A, B) => ((A.x + A.w === B.x || B.x + B.w === A.x) && Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) >= 10) || ((A.y + A.h === B.y || B.y + B.h === A.y) && Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) >= 12);
  let loops = 0; { const d = depth(), pairs = [];
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const A = rooms[i], B = rooms[j]; if (A.zone === B.zone && touching(A, B) && !A.links.some(e => other(A, e) === B)) pairs.push(d.get(A.id) <= d.get(B.id) ? [A, B] : [B, A]); }
    for (const [A, B] of shuffle(pairs)) { if (loops >= Math.round(0.09 * rooms.length)) break; if (A.links.length >= cap(A) || B.links.length >= cap(B) || A.terminus || B.terminus) continue;
      const far = d.get(B.id) - d.get(A.id); if (far >= 3) { link(A, B, 'shortcut'); loops++; } else if (far <= 1 && chance(0.35)) { link(A, B, 'open'); loops++; } } }

  // ---- gates on shared edges (the kit's rule; `at` puts a floor or roof gate toward the end the run was heading for)
  for (const R of rooms) R.gates = [];
  let gid = 0;
  for (const A of rooms) for (const e of A.links) { if (e.a !== A.id || e.gateA) continue; const B = byId.get(e.b); let sideA, posA, posB;
    if (A.x + A.w === B.x || B.x + B.w === A.x) { sideA = A.x + A.w === B.x ? 'R' : 'L'; const lo = Math.max(A.y, B.y) + 2, hi = Math.min(A.y + A.h, B.y + B.h) - 7, fy = Math.round(lo + r() * Math.min(3, Math.max(0, hi - lo))); posA = fy - A.y; posB = fy - B.y; }      // low in the wall: the room's floor is never far below it
    else { sideA = A.y + A.h === B.y ? 'T' : 'B'; const lo = Math.max(A.x, B.x) + 3, hi = Math.min(A.x + A.w, B.x + B.w) - 7, t = e.at === 'hi' ? 1 - r() * 0.2 : e.at === 'lo' ? r() * 0.2 : r(), fx = Math.round(lo + t * Math.max(0, hi - lo)); posA = fx - A.x; posB = fx - B.x; }
    const gA = { id: 'g' + gid++, side: sideA, pos: posA, to: B.id }, gB = { id: 'g' + gid++, side: OPP[sideA], pos: posB, to: A.id };
    gA.entry = gB.id; gB.entry = gA.id; e.gateA = gA.id; e.gateB = gB.id; delete e.at; A.gates.push(gA); B.gates.push(gB);
    if (e.kind === 'biome' && A.tier !== B.tier) { const hiR = A.tier > B.tier ? A : B, loG = hiR === A ? gB : gA, hiG = hiR === A ? gA : gB; loG.lock = LADDER[hiR.tier - 1]; hiG.lockFar = LADDER[hiR.tier - 1]; }
    if (e.kind === 'shortcut') { gA.lock = 'lever'; gB.oneWayOpen = true; } }
  // ---- what stands at the end of each run
  const abilityAt = {}; let core = null;
  for (const z of zones) { const E = lines[z.id][lines[z.id].length - 1]; if (!z.end) continue;
    if (z.end === 'core') { core = E.id; E.content = 'chest'; E.arena = true; } else { E.ability = z.end; E.content = 'ability'; E.arena = true; abilityAt[z.end] = E.id; } }

  // a door can stand where no other door or floor gate is within a few tiles
  const doorSpot = (R, want) => { for (const off of [0, 6, -6, 12, -12, 18, -18, 24, -24]) { const pos = Math.round(want + off); if (pos < DOOR_GAP || pos > R.w - DOOR_GAP - 2) continue;
    if (!R.gates.some(g => (g.side === 'D' && Math.abs(g.pos - pos) < DOOR_GAP) || (g.side === 'B' && pos > g.pos - DOOR_GAP && pos < g.pos + 4 + DOOR_GAP))) return pos; } return null; };

  // ---- the rail: a door in the room before each place's end, to a door in the hub's terminus (the hub's second
  // room, a hall wide enough for a door to every place that has a station)
  const hub = rooms.find(R => R.terminus), trunk = { terminus: hub ? hub.id : null, lines: [] };
  if (hub) { const want = zones.filter(z => z.station && lines[z.id].length >= 3), step = (hub.w - 2 * DOOR_GAP - 2) / Math.max(1, want.length);
    const blocked = p => hub.gates.some(g => g.side === 'B' && p > g.pos - DOOR_GAP && p < g.pos + 4 + DOOR_GAP); let x = DOOR_GAP + 1;      // doors in a row along the hall, stepping past a gate in its floor
    want.forEach(z => { while (blocked(x)) x++; const line = lines[z.id], st = line.slice(0, -1).reverse().find(R => R.shape !== 'shaft') || line[line.length - 2], a = x <= hub.w - DOOR_GAP - 2 ? x : null, b = doorSpot(st, st.w / 2); if (a === null || b === null) return; x += Math.max(8, Math.floor(step));
      const n = trunk.lines.length + 1, gA = { id: 'g' + gid++, side: 'D', pos: a, to: st.id, trunk: n, lock: 'lever' }, gB = { id: 'g' + gid++, side: 'D', pos: b, to: hub.id, trunk: n, oneWayOpen: true };
      gA.entry = gB.id; gB.entry = gA.id; hub.gates.push(gA); st.gates.push(gB); const e = { a: hub.id, b: st.id, kind: 'trunk', gateA: gA.id, gateB: gB.id }; hub.links.push(e); st.links.push(e); st.station = n; loops++; trunk.lines.push({ n, station: st.id, zone: z.id }); });
    hub.bench = true; }

  // ---- side rooms behind doors: a couple in each place, on its run or its branches
  for (const z of zones) { const mine = rooms.filter(R => R.zone === z.id && !R.terminus && !R.interior && !R.ability && R.id !== core && R.gates.length <= 3), n = z.role === 'town' ? 3 : z.tier <= 2 ? (mine.length > 12 ? 2 : 1) : chance(0.5) ? 1 : 0;
    for (const A of shuffle(mine).slice(0, n)) { const pos = doorSpot(A, A.w * (0.25 + 0.5 * r())); if (pos === null) continue;
      const D = { id: 'R' + rooms.length, biome: A.biome, zone: A.zone, tier: A.tier, x: null, y: null, w: 40, h: 25, links: [], gates: [], interior: true, content: pick(['shop', 'npc', 'bench', 'map-seller', 'stash']) };
      rooms.push(D); byId.set(D.id, D); const gA = { id: 'g' + gid++, side: 'D', pos, to: D.id }, gB = { id: 'g' + gid++, side: 'L', pos: 3, to: A.id };
      gA.entry = gB.id; gB.entry = gA.id; A.gates.push(gA); D.gates.push(gB); const e = { a: A.id, b: D.id, kind: 'door' }; A.links.push(e); D.links.push(e); } }

  // ---- secrets: a side branch sealed by an ability, so there is a reason to come back. The seal suits the side the
  // branch leaves by (the kit cuts a dive floor in a floor gate, pits beside a side gate, a climb under a roof gate).
  const BY_SIDE = { B: ['dive', 'light', 'shadowdash'], T: ['wall', 'doublejump', 'light'], L: ['dash', 'longdash', 'swim', 'shadowdash'], R: ['dash', 'longdash', 'swim', 'shadowdash'] };
  const open = shuffle(spurs).map(s => ({ s, z: zones.find(q => q.id === s.zone), first: byId.get(s.rooms[0]), g: byId.get(s.host).gates.find(q => q.to === s.rooms[0]) }))
    .filter(c => c.g && !c.g.lock && c.first.links.length <= 2 && !c.s.rooms.some(id => byId.get(id).links.length > 2 || byId.get(id).ability || byId.get(id).station));   // clean dead-end branches only
  const seal = (a, any) => { const c = open.find(c => !c.g.lock && (any || BY_SIDE[c.g.side].includes(a)) && !(a === 'dash' && c.z.tier > 0)); if (!c) return false; c.g.lock = a; if (a === 'light') for (const id of c.s.rooms) byId.get(id).dark = true; return true; };
  // two for each side ability (they open nothing else), one more for each ladder ability; a seal that fits no branch's side goes on any
  for (const a of Object.keys(abilities)) if (abilityAt[a]) for (let n = abilities[a].kind === 'side' ? 2 : 1; n > 0; n--) seal(a) || seal(a, true);

  // ---- benches: so that every room is within 3 rooms of one (the kit's rule), the hub's terminus first
  const adj = new Map(rooms.map(R => [R.id, R.links.map(e => (e.a === R.id ? e.b : e.a))]));
  const bfs = srcs => { const d = new Map(srcs.map(s => [s, 0])), q = [...srcs]; while (q.length) { const x = q.shift(); for (const y of adj.get(x)) if (!d.has(y)) { d.set(y, d.get(x) + 1); q.push(y); } } return d; };
  const benches = new Set([rooms[0].id]); for (const R of rooms) if (R.content === 'bench' || R.bench) benches.add(R.id);
  for (let it = 0; it < rooms.length; it++) { const d = bfs([...benches]), far = rooms.filter(R => !R.interior && (d.get(R.id) ?? 99) > 3); if (!far.length) break;
    let best = null, bc = -1; for (const R of rooms.filter(R => !R.interior && !benches.has(R.id) && !R.ability && R.id !== core)) { const dd = bfs([R.id]), c = far.filter(F => (dd.get(F.id) ?? 99) <= 3).length; if (c > bc) { bc = c; best = R; } }
    if (!best) break; benches.add(best.id); }
  for (const R of rooms) R.bench = benches.has(R.id);

  // ---- what is in each room, by the kit's measured rates
  const L = WORLD.locks, roll = p => r() < p;
  for (const R of rooms) { if (R.interior) continue; const B = BIOMES[R.biome] || {}, lp = B.locksPerRoom || {};
    R.dark = R.dark || roll((B.darkRoomShare || 0) * 0.5); R.content = R.content || (R.links.length === 1 ? pick(['pickup', 'pickup', 'rescue', 'chest', 'charm', 'health-shard', 'energy-shard']) : null);
    R.features = { breakableWall: roll(L['breakable-wall'].perRoom), breakableFloor: roll(L['breakable-floor'].perRoom), currencyRock: roll(Math.min(0.9, L['currency-rock'].perRoom)), energyTotem: roll(L['energy-totem'].perRoom),
      arena: !!R.arena || roll(L.arena.perRoom * 0.7), collapseFloors: roll(lp['collapse-floor'] || 0), acid: roll(lp.acid || 0), water: roll(lp.water || 0), diveFloor: roll(lp['dive-floor'] || 0) && R.tier >= 2,
      shadowBarrier: roll(lp['shadow-barrier'] || 0) && R.tier >= 4, tollGate: roll(L['toll-gate'].perRoom * 0.6), lift: roll(lp.lift || 0) }; }
  const deg = {}; for (const R of rooms) deg[R.links.length] = (deg[R.links.length] || 0) + 1;
  const d0 = bfs([...benches]), hops = {}; for (const R of rooms) { const k = d0.get(R.id) ?? 'x'; hops[k] = (hops[k] || 0) + 1; }
  for (const R of rooms) delete R.mouths;
  return { seed, start: rooms[0].id, core, mouthMiss: +miss.toFixed(2), ladder: LADDER, abilityAt, tiers, rooms, trunk, pinned: [], lines: Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, v.map(R => R.id)])), spurs,
    stats: { rooms: rooms.length, degreeHist: deg, loops, benches: benches.size, hopsToBench: hops, gates: rooms.reduce((a, R) => a + R.gates.length, 0), sides: rooms.flatMap(R => R.gates).reduce((h, g) => (h[g.side] = (h[g.side] || 0) + 1, h), {}) } };
}
module.exports = { generate };
