'use strict';
// The world as a descent. A run goes down through levels, one place at each depth. Every level is laid out on its
// own, as a line:
//   - a relay: one safe room she arrives in (a dock, a shop). The first level's relay is home, where a run begins;
//   - a run of passage rooms from the relay to the level's last room, heading one way and stepping down as it goes.
//     Each room is entered at one end and left at the other, so inside a room there is onward and back;
//   - the last room is the gatehouse: a warden, and a lift down to each place the plan names. A lift may be sealed
//     by a tool. The first lift of a level never is, so the way to the core is open from the first run. In the last
//     level the last room holds the core instead;
//   - short dead-end branches off the run, each with something in it; one of them is the vault that holds the
//     level's tool, behind a guard; some are sealed by a tool found elsewhere; shortcuts open from their far end.
// Lifts are doors, so no level has to touch another; the levels are set out on the map in rows by depth.
// Which place lies at which depth and where its lifts go is written by hand in design/biomes.json; the rooms are
// rolled from the seed. What comes out has the shape the kit's world.js returns, so the room builder runs on it.
const kit = require('./kit.js');
const BIOMES = kit.data('biomes.json'), WORLD = kit.data('world.json');
const OPP = { L: 'R', R: 'L', T: 'B', B: 'T' }, DOOR_GAP = 7, FAR = 6000;
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const snap = v => Math.round(v / 5) * 5;

function generate({ seed = 1, places, abilities }) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], chance = p => r() < p, shuffle = a => a.map(v => [r(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const town = places.find(p => p.role === 'town'), levels = places.filter(p => p.line);
  const rooms = [], journal = [], lines = {}, spurs = [], relays = {}, grown = {};
  const overlaps = (x, y, w, h) => rooms.some(o => o.x !== null && x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y);
  const add = (z, x, y, w, h, shape, zone) => { const R = { id: 'R' + rooms.length, biome: (zone ? town : z).archetype, zone: zone || z.id, place: z.id, tier: 0, depth: z.depth, x, y, w, h, shape, links: [] }; rooms.push(R); return R; };
  const link = (A, B, kind, at) => { const e = { a: A.id, b: B.id, kind: kind || 'open' }; if (at) e.at = at; A.links.push(e); B.links.push(e); journal.push(e); return e; };
  const mark = () => ({ n: rooms.length, j: journal.length, s: spurs.length });
  const undo = m => { for (const e of journal.splice(m.j)) for (const R of rooms) { const i = R.links.indexOf(e); if (i >= 0) R.links.splice(i, 1); } rooms.length = m.n; spurs.length = m.s; };
  let feel = null;                    // the place being laid: 'tight' rooms are low and short, 'grand' ones taller and longer
  const SIZE = {
    pass: () => (feel === 'tight' ? [pick([45, 50, 55, 60]), 20] : feel === 'grand' ? [pick([60, 65, 70, 75, 80]), pick([25, 25, 30])] : [pick([50, 55, 60, 65, 70, 75]), pick([20, 20, 25])]),
    gate: () => [pick([65, 70, 75]), 25], relay: () => [50, 20], home: () => [75, 20], shaft: () => [pick([30, 35, 40]), pick([35, 40, 45])], nook: () => [pick([40, 45, 50]), 20], end: () => [pick([60, 65]), 25], vault: () => [pick([50, 55]), 25],
  };
  const cap = R => (R.h >= 25 && R.w >= 60 ? 4 : 3);          // how many ways out a room can carry: the builder cannot join more in a small one
  // A new room against one side of A. `along`: for a left or right side, how far its floor sits above A's; for a top
  // or bottom side, how far its left wall sits right of A's. They must share enough edge for a gate.
  const place = (z, A, side, w, h, along, shape) => {
    const x = side === 'R' ? A.x + A.w : side === 'L' ? A.x - w : A.x + along, y = side === 'T' ? A.y + A.h : side === 'B' ? A.y - h : A.y + along, flat = side === 'L' || side === 'R';
    const share = flat ? Math.min(A.y + A.h, y + h) - Math.max(A.y, y) : Math.min(A.x + A.w, x + w) - Math.max(A.x, x);
    return share < (flat ? 10 : 12) || overlaps(x, y, w, h) ? null : add(z, x, y, w, h, shape);
  };
  const beside = (prev, s, w, h) => (s === 'L' || s === 'R' ? (prev.shape === 'shaft' ? snap(r() * (prev.h - h)) : pick([0, 0, 5, -5])) : snap(14 - w + r() * (prev.w + w - 28)));

  // ---- the run of a level
  function growLine(z, first) {
    feel = z.feel || null;
    const line = [first], vert = z.slope === 'up' ? 'T' : 'B', sign = z.slope === 'up' ? 1 : -1; let head = z.heading, cur = first, runs = 1;
    while (line.length < z.line) {
      const shape = line.length < z.line - 1 ? 'pass' : z.end === 'core' ? 'end' : 'gate'; let next = null, at;
      const run = () => { for (let k = 0; k < 6 && !next; k++) {
        if (cur.shape === 'shaft' && k === 0 && chance(z.turn ?? 0.5)) head = OPP[head];
        const [w, h] = SIZE[shape](), step = z.slope === 'flat' ? pick([0, 0, 5, -5]) : sign * pick([0, 5, 5]);
        const along = cur.shape === 'shaft' ? (sign > 0 ? cur.h - h - pick([0, 5]) : pick([0, 5])) : Math.max(10 - h, Math.min(cur.h - 10, step));
        next = place(z, cur, head, w, h, along, shape); at = null; } };
      const drop = () => { for (let k = 0; k < 8 && !next; k++) {
        const shaft = shape === 'pass' && chance(z.steep ? 0.5 : 0.2), turn = !shaft && chance(z.turn ?? 0.5), [w, h] = SIZE[shaft ? 'shaft' : shape]();
        // under the far end of the room she is in; a turn lays it back under that room, and the run heads the other way
        const along = shaft ? (head === 'R' ? cur.w - w - pick([0, 5]) : pick([0, 5])) : turn ? (head === 'R' ? cur.w - w + pick([0, 5, 10]) : -pick([0, 5, 10])) : head === 'R' ? cur.w - pick([15, 20]) : pick([15, 20]) - w;
        next = place(z, cur, vert, w, h, along, shaft ? 'shaft' : shape); at = head === 'R' ? 'hi' : 'lo'; if (next && turn) head = OPP[head]; } };
      const wantDrop = z.slope !== 'flat' && runs >= (z.steep ? 1 : 2) && chance(z.steep ? 0.9 : 0.75);
      if (wantDrop) { drop(); if (!next) run(); } else { run(); if (!next && z.slope !== 'flat') drop(); }
      if (!next) { head = OPP[head]; run(); if (!next && z.slope !== 'flat') drop(); }       // boxed in: turn round
      if (!next) return null;
      link(cur, next, 'open', at); runs = at ? 0 : runs + 1; line.push(next); cur = next;
    }
    return line;
  }
  // ---- the vault: a passage off the middle of the run, then the room that holds the level's tool
  function growVault(z, line) {
    feel = z.feel || null;
    const mid = (line.length - 2) / 2, hosts = line.slice(0, -1).map((R, i) => [Math.abs(i - mid) + r(), R]).sort((p, q) => p[0] - q[0]).map(p => p[1]).filter(R => R.links.length < cap(R));
    for (const host of hosts) for (const side of shuffle(host.shape === 'shaft' ? ['L', 'R'] : ['L', 'R', 'T', 'B'])) for (let k = 0; k < 4; k++) {
      const m = mark(), [w, h] = SIZE.pass(), A = place(z, host, side, w, h, beside(host, side, w, h), 'nook'); if (!A) continue;
      const s2 = side === 'L' || side === 'R' ? side : pick(['L', 'R']), [w2, h2] = SIZE.vault(), B = place(z, A, s2, w2, h2, pick([0, 0, -5]), 'vault');
      if (!B) { undo(m); continue; }
      link(host, A, 'open'); link(A, B, 'open'); spurs.push({ zone: z.id, host: host.id, side, rooms: [A.id, B.id], vault: true });
      B.ability = z.tool; B.content = 'ability'; B.arena = true; B.elite = 1; return B;
    }
    return null;
  }
  // ---- side branches: one to three rooms off the run, the last a dead end
  function growSpurs(z, line, want) {
    feel = z.feel || null;
    let left = want;
    while (left > 0) {
      // every room of the run and every side of it, in a shuffled order, until a branch fits somewhere; once the run
      // has no room left beside it, a branch may fork off an earlier branch
      const mine = spurs.filter(q => q.zone === z.id && !q.vault).flatMap(q => q.rooms.map(id => rooms.find(R => R.id === id)));
      const hosts = [...shuffle(line.filter((R, i) => i < line.length - 1 && R.links.length < cap(R))), ...shuffle(mine.filter(R => R.links.length < 3))];
      let made = false;
      for (const host of hosts) { if (made) break;
        for (const side of shuffle(host.shape === 'shaft' ? ['L', 'R', 'B'] : ['T', 'B', 'L', 'R'])) { if (made) break;
          for (let k = 0; k < 3 && !made; k++) {
            const len = Math.min(left, pick([1, 1, 2, 2, 3])), got = []; let prev = host, s = side;
            for (let n = 0; n < len; n++) {
              const [w, h] = SIZE[n === len - 1 ? 'nook' : 'pass'](), flat = s === 'L' || s === 'R';
              const R = place(z, prev, s, w, h, beside(prev, s, w, h), 'nook'); if (!R) break;
              link(prev, R, 'open'); got.push(R); prev = R; s = flat ? (chance(0.8) ? s : pick(['T', 'B'])) : chance(0.75) ? pick(['L', 'R']) : s;
            }
            if (got.length) { spurs.push({ zone: z.id, host: host.id, side, rooms: got.map(R => R.id) }); left -= got.length; made = true; }
          } } }
      if (!made) break;
    }
    return want - left;
  }

  // ---- the levels, each on ground of its own
  for (const [i, z] of levels.entries()) {
    let done = false;
    for (let k = 0; k < 40 && !done; k++) {
      const m = mark(); feel = null;
      const [rw, rh] = SIZE[i ? 'relay' : 'home'](), relay = add(z, i * FAR, 0, rw, rh, 'relay', town.id); relay.relay = true; if (!i) relay.home = true;
      feel = z.feel || null; const [w, h] = SIZE.pass(), first = place(z, relay, z.heading, w, h, pick([0, 0, -5]), 'pass');
      if (!first) { undo(m); continue; }
      link(relay, first, 'open'); const line = growLine(z, first);
      if (!line || (z.tool && !growVault(z, line))) { undo(m); continue; }
      lines[z.id] = line; relays[z.id] = relay; done = true;
    }
    if (!done) return null;
  }
  // the branches go in once the run and the vault are down
  for (const z of levels) grown[z.id] = growSpurs(z, lines[z.id], (z.branches || 0) - (z.tool ? 2 : 0));
  const byId = new Map(rooms.map(R => [R.id, R]));
  const other = (R, e) => byId.get(e.a === R.id ? e.b : e.a);
  const depth = () => { const d = new Map(); for (const z of levels) { d.set(relays[z.id].id, 0); const q = [relays[z.id]]; while (q.length) { const R = q.shift(); for (const e of R.links) { const o = other(R, e); if (!d.has(o.id)) { d.set(o.id, d.get(R.id) + 1); q.push(o); } } } } return d; };

  // ---- shortcuts and loops: rooms of one level that touch and are not joined. Far apart along the way: a shortcut
  // that opens from the deeper room. Close: now and then an open way round.
  const touching = (A, B) => ((A.x + A.w === B.x || B.x + B.w === A.x) && Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) >= 10) || ((A.y + A.h === B.y || B.y + B.h === A.y) && Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) >= 12);
  let loops = 0; { const d = depth(), pairs = [], plain = R => !R.relay && !R.ability && R.shape !== 'vault';
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) { const A = rooms[i], B = rooms[j]; if (A.place === B.place && plain(A) && plain(B) && touching(A, B) && !A.links.some(e => other(A, e) === B)) pairs.push(d.get(A.id) <= d.get(B.id) ? [A, B] : [B, A]); }
    for (const [A, B] of shuffle(pairs)) { if (loops >= Math.round(0.08 * rooms.length)) break; if (A.links.length >= cap(A) || B.links.length >= cap(B)) continue;
      const far = d.get(B.id) - d.get(A.id); if (far >= 3) { link(A, B, 'shortcut'); loops++; } else if (far <= 1 && chance(0.35)) { link(A, B, 'open'); loops++; } } }

  // ---- gates on shared edges (the kit's rule; `at` puts a floor or roof gate toward the end the run was heading for)
  for (const R of rooms) R.gates = [];
  let gid = 0;
  for (const A of rooms) for (const e of A.links) { if (e.a !== A.id || e.gateA) continue; const B = byId.get(e.b); let sideA, posA, posB;
    if (A.x + A.w === B.x || B.x + B.w === A.x) { sideA = A.x + A.w === B.x ? 'R' : 'L'; const lo = Math.max(A.y, B.y) + 2, hi = Math.min(A.y + A.h, B.y + B.h) - 7, fy = Math.round(lo + r() * Math.min(3, Math.max(0, hi - lo))); posA = fy - A.y; posB = fy - B.y; }      // low in the wall: the room's floor is never far below it
    else { sideA = A.y + A.h === B.y ? 'T' : 'B'; const lo = Math.max(A.x, B.x) + 3, hi = Math.min(A.x + A.w, B.x + B.w) - 7, t = e.at === 'hi' ? 1 - r() * 0.2 : e.at === 'lo' ? r() * 0.2 : r(), fx = Math.round(lo + t * Math.max(0, hi - lo)); posA = fx - A.x; posB = fx - B.x; }
    const gA = { id: 'g' + gid++, side: sideA, pos: posA, to: B.id }, gB = { id: 'g' + gid++, side: OPP[sideA], pos: posB, to: A.id };
    gA.entry = gB.id; gB.entry = gA.id; e.gateA = gA.id; e.gateB = gB.id; delete e.at; A.gates.push(gA); B.gates.push(gB);
    if (e.kind === 'shortcut') { gA.lock = 'lever'; gB.oneWayOpen = true; } }

  // a door can stand where no other door or floor gate is within a few tiles
  const doorSpot = (R, want) => { for (const off of [0, 6, -6, 12, -12, 18, -18, 24, -24]) { const pos = Math.round(want + off); if (pos < DOOR_GAP || pos > R.w - DOOR_GAP - 2) continue;
    if (!R.gates.some(g => (g.side === 'D' && Math.abs(g.pos - pos) < DOOR_GAP) || (g.side === 'B' && pos > g.pos - DOOR_GAP && pos < g.pos + 4 + DOOR_GAP))) return pos; } return null; };

  // ---- the lifts: a door in a level's last room to a door in the relay of each place it goes down to. One way.
  const abilityAt = {}, lifts = []; let core = null;
  for (const R of rooms) if (R.ability) abilityAt[R.ability] = R.id;
  for (const z of levels) { const G = lines[z.id][z.line - 1];
    if (z.end === 'core') { core = G.id; G.content = 'chest'; G.arena = true; G.elite = 2; continue; }
    G.gatehouse = true; if (z.warden !== false) G.elite = 1;
    for (const [k, l] of (z.lifts || []).entries()) { const T = relays[l.to]; if (!T) throw new Error(`${z.id}: no place ${l.to} to go down to`);
      const n = T.gates.filter(g => g.side === 'D').length, tz = levels.find(q => q.id === l.to), a = doorSpot(G, G.w * (k + 1) / (z.lifts.length + 1)), b = doorSpot(T, tz.heading === 'R' ? 9 + n * 8 : T.w - 11 - n * 8);
      if (a === null || b === null) return null;
      const gA = { id: 'g' + gid++, side: 'D', pos: a, to: T.id, lift: l.to }, gB = { id: 'g' + gid++, side: 'D', pos: b, to: G.id, arrival: z.id };
      if (l.needs) gA.lock = l.needs;
      gA.entry = gB.id; gB.entry = gA.id; G.gates.push(gA); T.gates.push(gB); const e = { a: G.id, b: T.id, kind: 'lift', gateA: gA.id, gateB: gB.id }; G.links.push(e); T.links.push(e); lifts.push({ from: z.id, to: l.to, needs: l.needs || null, door: gA.id }); } }

  // ---- side rooms behind doors: something put by, off the run or a branch
  const STORE = ['chest', 'health-shard', 'chest', 'energy-shard']; let stored = 0;
  for (const z of levels) { if (!z.depth) continue; const mine = rooms.filter(R => R.place === z.id && !R.relay && !R.gatehouse && !R.ability && R.id !== core && R.shape !== 'shaft' && R.gates.length <= 3);
    for (const A of shuffle(mine).slice(0, z.depth === 1 ? 2 : 1)) { const pos = doorSpot(A, A.w * (0.25 + 0.5 * r())); if (pos === null) continue;
      const D = { id: 'R' + rooms.length, biome: A.biome, zone: A.zone, place: z.id, tier: 0, depth: z.depth, x: null, y: null, w: 40, h: 25, links: [], gates: [], interior: true, content: STORE[stored++ % STORE.length] };
      rooms.push(D); byId.set(D.id, D); const gA = { id: 'g' + gid++, side: 'D', pos, to: D.id }, gB = { id: 'g' + gid++, side: 'L', pos: 3, to: A.id };
      gA.entry = gB.id; gB.entry = gA.id; A.gates.push(gA); D.gates.push(gB); const e = { a: A.id, b: D.id, kind: 'door' }; A.links.push(e); D.links.push(e); } }

  // ---- secrets: a branch sealed by a tool, so that a tool kept from one run opens something on the next. The seal
  // suits the side the branch leaves by (the kit cuts a dive floor in a floor gate, pits beside a side gate, a climb
  // under a roof gate).
  // How many ways lead into a branch from outside it (a side room behind a door is part of it). A seal is worth
  // something only on a branch with one: a loop round the back would let her in without the tool.
  const wayIn = s => { const own = new Set(s.rooms); let n = 0; for (const id of s.rooms) for (const e of byId.get(id).links) if (e.kind !== 'door' && !own.has(e.a === id ? e.b : e.a)) n++; return n; };
  const BY_SIDE = { B: ['dive', 'light', 'shadowdash'], T: ['wall', 'doublejump', 'light'], L: ['dash', 'longdash', 'swim', 'shadowdash'], R: ['dash', 'longdash', 'swim', 'shadowdash'] };
  const open = shuffle(spurs.filter(s => !s.vault)).map(s => ({ s, z: levels.find(q => q.id === s.zone), first: byId.get(s.rooms[0]), g: byId.get(s.host).gates.find(q => q.to === s.rooms[0]) }))
    .filter(c => c.z.depth > 0 && c.g && !c.g.lock && wayIn(c.s) === 1 && !spurs.some(q => c.s.rooms.includes(q.host)));   // clean dead-end branches only
  let sealed = 0, unsealed = 0;
  const seal = (a, any) => { const c = open.find(c => !c.g.lock && (any || BY_SIDE[c.g.side].includes(a)) && c.z.tool !== a); if (!c) return false; c.g.lock = a; c.g.secret = true; c.s.secret = a; sealed++; if (a === 'light') for (const id of c.s.rooms) byId.get(id).dark = true; return true; };
  for (const a of Object.keys(abilities)) if (abilityAt[a]) for (let n = abilities[a].secrets ?? 1; n > 0; n--) if (!(seal(a) || seal(a, true))) unsealed++;

  // ---- what is in each room, by the kit's measured rates. The only docks are the relays'.
  const L = WORLD.locks, roll = p => r() < p;
  for (const R of rooms) { R.bench = !!R.relay; if (R.relay) R.content = 'shop'; if (R.interior) continue; const B = BIOMES[R.biome] || {}, lp = B.locksPerRoom || {};
    R.dark = R.dark || (!R.relay && roll((B.darkRoomShare || 0) * 0.5));
    R.features = { breakableWall: roll(L['breakable-wall'].perRoom), breakableFloor: roll(L['breakable-floor'].perRoom), currencyRock: roll(Math.min(0.9, L['currency-rock'].perRoom)), energyTotem: roll(L['energy-totem'].perRoom),
      arena: !!R.arena, collapseFloors: roll(lp['collapse-floor'] || 0), acid: roll(lp.acid || 0), water: roll(lp.water || 0), diveFloor: roll(lp['dive-floor'] || 0) && R.depth >= 3,
      shadowBarrier: roll(lp['shadow-barrier'] || 0) && R.depth >= 5, tollGate: false, lift: roll(lp.lift || 0) }; }

  // ---- the map: the levels in rows by depth, each row centred
  { const box = id => { const m = rooms.filter(R => R.place === id && R.x !== null); const x0 = Math.min(...m.map(R => R.x)), y0 = Math.min(...m.map(R => R.y)), x1 = Math.max(...m.map(R => R.x + R.w)), y1 = Math.max(...m.map(R => R.y + R.h)); return { m, x0, y0, w: x1 - x0, h: y1 - y0 }; };
    let top = 0;
    for (const d of [...new Set(levels.map(z => z.depth))].sort((a, b) => a - b)) { const row = levels.filter(z => z.depth === d).map(z => box(z.id)), gap = 40, wide = row.reduce((a, b) => a + b.w, 0) + gap * (row.length - 1), tall = Math.max(...row.map(b => b.h));
      let x = -Math.round(wide / 10) * 5; for (const b of row) { const dx = x - b.x0, dy = top - tall - b.y0 + Math.round((tall - b.h) / 10) * 5; for (const R of b.m) { R.x += dx; R.y += dy; } x += b.w + gap; }
      top -= tall + 30; } }

  const deg = {}; for (const R of rooms) deg[R.links.length] = (deg[R.links.length] || 0) + 1;
  return { seed, start: relays[levels[0].id].id, core, abilityAt, rooms, lifts, relays: Object.fromEntries(Object.entries(relays).map(([k, R]) => [k, R.id])), pinned: [],
    lines: Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, v.map(R => R.id)])), spurs,
    short: levels.reduce((a, z) => a + Math.max(0, (z.branches || 0) - (z.tool ? 2 : 0) - grown[z.id]), 0) + unsealed,       // branch rooms and seals the plan wanted and the layout has no place for
    stats: { rooms: rooms.length, degreeHist: deg, loops, secrets: sealed, gates: rooms.reduce((a, R) => a + R.gates.length, 0), sides: rooms.flatMap(R => R.gates).reduce((h, g) => (h[g.side] = (h[g.side] || 0) + 1, h), {}) } };
}
module.exports = { generate };
