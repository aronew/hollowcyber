// The QA bot's legs: a search over one room with the game's own hero (src/hero.js), the game's own room rules
// (src/room.js) and the game's own way of leaving a room. From every way into the room it finds every gate, door,
// ability and bench she can get to with a given set of abilities. It only uses plain inputs a player can make:
// run, jumps of three lengths steered in the air, a jump off the very lip, dashes, a second jump, wall kicks.
// What it finds is possible; what it does not find is very likely impossible.
globalThis.location ??= { search: '', hash: '', href: 'http://qa.local/', pathname: '/' };
const { Hero } = await import('../../src/hero.js');
const { WorldRoom, arrive } = await import('../../src/room.js');
const { MOVE: M } = await import('../../src/config.js');

export const unpack = row => row.replace(/(\d+)(\D)/g, (m, n, c) => c.repeat(+n));
const MAXT = 260, IN = { dir: 0, jumpHeld: false, jumpPressed: false, dashPressed: false, attackPressed: false, shootPressed: false, swordPressed: false, grapplePressed: false, grappleHeld: false, shootHeld: false, down: false };

function groundPlans(has) {
  const P = [];
  for (const d of [-1, 0, 1]) for (const hold of [4, 7, 10]) P.push({ hold, d0: d });
  for (const d of [-1, 1]) {
    for (const k of [4, 8, 12, 16, 22]) P.push({ hold: 10, d0: 0, sw: k, d1: d });
    for (const k of [10, 20, 30]) P.push({ hold: 10, d0: d, sw: k, d1: 0 });
    for (const k of [12, 24]) P.push({ hold: 10, d0: d, sw: k, d1: -d });
    P.push({ hold: 6, d0: 0, sw: 6, d1: d });
    P.push({ walk: 1, d0: d }, { walk: 1, d0: d, sw: 0, drop: 1 });
    P.push({ coy: 1, hold: 10, d0: d }, { coy: 1, hold: 5, d0: d });
    if (has.dash) {
      P.push({ dash: 0, dashDir: d, d0: 0, onlyDash: 1 }, { hold: 10, d0: 0, dash: 20, dashDir: d });
      for (const k of [6, 14, 24]) P.push({ hold: 10, d0: d, dash: k, dashDir: d });
      P.push({ coy: 1, hold: 10, d0: d, dash: 16, dashDir: d }, { walk: 1, d0: d, airDash: 1, dashDir: d });
      P.push({ dash: 0, dashDir: d, d0: d, down: 1, onlySlide: 1 });                    // the slide, under a low lip
    }
    if (has.doublejump) {
      P.push({ hold: 10, d0: 0, sw: 30, d1: d, dj: 24 }, { coy: 1, hold: 10, d0: d, dj: 26 });
      if (has.dash) for (const k of [14, 24, 34]) P.push({ hold: 10, d0: d, dj: k, dash: k + 22, dashDir: d });
    }
  }
  if (has.doublejump) for (const d of [-1, 0, 1]) for (const k of [14, 24, 34]) P.push({ hold: 10, d0: d, dj: k });
  return P;
}
function wallPlans(has, side) {
  const P = [{ slide: 1, d0: 0 }, { d0: -side, sw: 5, d1: 0, off: 1 }, { d0: -side, off: 1 }, { hold: 4, d0: side }];
  for (const back of [side, -side, 0]) P.push({ hold: 10, d0: back });
  if (has.doublejump) for (const back of [side, -side]) P.push({ hold: 10, d0: back, dj: 22 });
  if (has.dash) P.push({ hold: 10, d0: -side, dash: 12, dashDir: -side });
  return P;
}

// opt: { has: { dash, wall, doublejump, swim }, shut: [gate ids that are rock], noDoor: [doors that will not open], shrine: { x, y } | null, core: { x, y } | null }
export function explore(json, id, opt) {
  const room = new WorldRoom({ ...json, id, grid: json.grid.map(unpack) });
  room.seal(opt.shut || []); room.coat = !!opt.has.swim;
  const h = new Hero(room, 2, 2); h.has = { dash: !!opt.has.dash, wall: !!opt.has.wall, doublejump: !!opt.has.doublejump }; h.anchors = [];
  const KEYS = Object.keys(h).filter(k => ['number', 'boolean', 'string'].includes(typeof h[k]));
  const snap = () => KEYS.map(k => h[k]);
  const load = s => { for (let i = 0; i < KEYS.length; i++) h[KEYS[i]] = s[i]; h.atk = null; h.grap = null; h.exit = null; h.chain = null; h.aim = null; h.events.length = 0; h.shots.length = 0; };
  const hurt = () => { for (let y = Math.floor(h.y + 0.15); y <= Math.floor(h.y + h.ht - 0.1); y++) for (let x = Math.floor(h.x - M.HW); x <= Math.floor(h.x + M.HW); x++) if (room.hazard(x, y)) return true; return false; };
  const benches = json.objects.filter(o => o[0] === 'bench'), doors = json.gates.filter(g => g.side === 'D' && !(opt.noDoor || []).includes(g.id));      // a door that will not open is no way out
  const touch = Hs => {
    if (opt.shrine && Math.abs(h.x - opt.shrine.x) < 0.9 && h.y < opt.shrine.y + 2 && h.y + h.ht > opt.shrine.y) Hs.add('shrine');
    if (opt.core && h.onGround && Math.abs(h.x - opt.core.x) < 2.2 && Math.abs(h.y - opt.core.y) < 2) Hs.add('core');      // standing by it: it has to be struck
    for (const b of benches) if (Math.abs(h.x - b[1]) < 1 && Math.abs(h.y - b[2]) < 1.5) Hs.add('bench');
  };
  const ids = new Map(), nodes = [], adj = [], via = [], how = [], hits = [], Q = []; let REC = null;
  const add = (key, n) => { const i = nodes.length; ids.set(key, i); nodes.push(n); adj.push([]); via.push([]); how.push({}); hits.push(new Set()); Q.push(i); return i; };
  const ground = (x, y) => {
    const key = Math.floor(x) + ':' + y, was = ids.get(key); if (was !== undefined) return was;
    h.spawn = [x, y]; h.reset(); h.step(IN); h.events.length = 0;
    if (!h.onGround || Math.abs(h.y - y) > 1e-6 || hurt()) return -1;
    const i = add(key, { x, y, s: snap() });
    for (const g of doors) if (x >= g.box[0] - 0.3 && x <= g.box[2] + 0.3 && Math.abs(y - g.box[1]) < 0.6) hits[i].add('d:' + g.id);
    return i;
  };
  const wallNode = () => { const key = 'w' + h.wall + ':' + Math.round(h.x * 4) + ':' + Math.round(h.y * 2), was = ids.get(key); return was !== undefined ? was : add(key, { x: h.x, y: h.y, wall: h.wall, s: snap() }); };
  const inp = { ...IN };
  const fly = (s0, p, Hs) => {
    load(s0); const col = Math.floor(h.x), s0x = h.x; let air = !h.onGround, jt = p.coy ? -1 : p.hold ? 0 : -1, dashed = false;
    for (let t = 0; t < MAXT; t++) {
      let dir = t < (p.sw || 0) || p.d1 === undefined ? p.d0 : p.d1, jp = false, jh = false, dp = false;
      if (p.drop && air) dir = 0;
      if (p.coy && jt < 0) { if (!h.onGround) jt = t; else if (t > 9) return -1; }
      if (jt >= 0) { jp = t === jt; jh = t - jt < p.hold; if (p.dj !== undefined) { const tj = jt + p.dj; if (t === tj) jp = true; if (t >= tj && t < tj + 12) jh = true; } }
      if (p.dash !== undefined && !p.airDash) { if (t === (p.coy ? jt : 0) + p.dash && (!p.coy || jt >= 0)) { dp = true; dir = p.dashDir; } }
      if (p.airDash && air && !dashed) { dp = true; dashed = true; dir = p.dashDir; }
      inp.dir = dir; inp.jumpPressed = jp; inp.jumpHeld = jh; inp.dashPressed = dp; inp.down = !!p.down && t < 3;
      const bx = h.x; if (REC) REC.push([dir, +jp, +jh, +dp, +inp.down]);
      h.step(inp); h.events.length = 0; h.shots.length = 0;
      if (h.exit) { const g = h.exit; if (g.to && !room.shut.has(g.id)) Hs.add('x:' + g.id); return -1; }
      if (hurt()) return -1;
      touch(Hs);
      if (!h.onGround) air = true;
      if (h.wall && t > 2 && !p.slide && !(p.off && t < 9)) return wallNode();
      if (h.onGround) {
        if (air) return ground(h.x, h.y);
        if (p.walk) { const c = Math.floor(h.x); if (c !== col && (p.d0 > 0 ? h.x >= c + 0.5 : h.x <= c + 0.5)) return ground(h.x, h.y); if (h.x === bx && t > 1) return -1; }
        else if (p.onlyDash) { if (t > 0 && h.dashing === 0) return ground(h.x, h.y); }
        else if (p.onlySlide) { if (t > 0 && h.sliding === 0) return t > 2 && Math.abs(h.x - s0x) > 0.4 ? ground(h.x, h.y) : -1; }
        else if (t > 12 && !jp) return -1;                       // a jump that never left the ground
      }
    }
    return -1;
  };
  // the ways in: every gate that is not rock, and the room's own start
  const starts = {};
  const begin = (key, gateId) => {
    const at = arrive(room, gateId), o = [], dirs = [], Hs = new Set();
    for (const d of gateId && json.gates.find(g => g.id === gateId).side === 'T' ? [0, -1, 1] : [0]) {
      h.spawn = [at.x, at.y]; h.reset(); if (at.vy) h.vy = at.vy; h.events.length = 0;
      const j = fly(snap(), { d0: d }, Hs); if (j >= 0) { o.push(j); dirs.push(d); }
    }
    starts[key] = { o, Hs, dirs, at };
  };
  begin('@', null);
  for (const g of json.gates) if (!room.shut.has(g.id)) begin(g.id, g.id);
  // extra places to search from that are not ways in (so the far side of a break is known too)
  (opt.seeds || []).forEach(([sx, sy], k) => {
    const o = [], Hs = new Set();
    for (let dy = 0; dy <= 3 && !o.length; dy++) for (const dx of [0, -1, 1, -2, 2]) { const j = ground(Math.floor(sx) + dx + 0.5, Math.floor(sy) + dy); if (j >= 0) { o.push(j); break; } }
    starts['seed:' + k] = { o, Hs };
  });
  const GP = groundPlans(h.has), WP = { '-1': wallPlans(h.has, -1), 1: wallPlans(h.has, 1) };
  let it = 0;
  while (Q.length && it < 60000) {
    it++; const i = Q.pop(), n = nodes[i];
    for (const p of n.wall ? WP[n.wall] : GP) { const was = hits[i].size, j = fly(n.s, p, hits[i]); if (hits[i].size > was) for (const x of hits[i]) how[i][x] ??= p; if (j >= 0 && j !== i) { adj[i].push(j); via[i].push(p); } }
  }
  // the places with a way out: those that reach an exit or a door, found backwards
  const back = nodes.map(() => []); adj.forEach((a, i) => { for (const j of a) back[j].push(i); });
  const free = new Uint8Array(nodes.length), fq = [];
  hits.forEach((Hs, i) => { for (const x of Hs) if (x[1] === ':') { free[i] = 1; fq.push(i); break; } });
  while (fq.length) { const i = fq.pop(); for (const j of back[i]) if (!free[j]) { free[j] = 1; fq.push(j); } }
  const out = {};
  for (const key in starts) {
    const st = starts[key], seen = new Set(st.o), q = [...st.o], R = new Set(st.Hs);
    while (q.length) { const i = q.pop(); for (const x of hits[i]) R.add(x); for (const j of adj[i]) if (!seen.has(j)) { seen.add(j); q.push(j); } }
    const traps = [...seen].filter(i => !free[i] && !nodes[i].wall).map(i => [Math.floor(nodes[i].x), nodes[i].y]);
    if (opt.keepStood) out['stood:' + key] = [...seen].filter(i => !nodes[i].wall).map(i => [Math.floor(nodes[i].x), nodes[i].y, free[i]]);
    out[key] = { traps, exits: [...R].filter(x => x.startsWith('x:')).map(x => x.slice(2)), doors: [...R].filter(x => x.startsWith('d:')).map(x => x.slice(2)), shrine: R.has('shrine'), core: R.has('core'), bench: R.has('bench'), stood: seen.size, landed: st.o.length > 0 };
  }
  // for the mender: where she is held (A) and the places from which the thing wanted can be had (B)
  let detail;
  if (opt.detail) {
    const keys = (opt.detail.from === 'gates' ? Object.keys(starts).filter(k => k !== '@' && !k.startsWith('seed:')) : opt.detail.from).filter(k => starts[k]);
    const seen = new Set(), q = []; for (const k of keys) for (const i of starts[k].o) if (!seen.has(i)) { seen.add(i); q.push(i); }
    while (q.length) { const i = q.pop(); for (const j of adj[i]) if (!seen.has(j)) { seen.add(j); q.push(j); } }
    const goal = opt.detail.goal, can = new Uint8Array(nodes.length), cq = [];
    if (goal === 'free') can.set(free); else { hits.forEach((Hs, i) => { if (Hs.has(goal)) { can[i] = 1; cq.push(i); } }); while (cq.length) { const i = cq.pop(); for (const j of back[i]) if (!can[j]) { can[j] = 1; cq.push(j); } } }
    const cell = i => [Math.floor(nodes[i].x), nodes[i].y];
    detail = { A: [...seen].filter(i => !nodes[i].wall && !can[i]).map(cell), B: nodes.map((n, i) => i).filter(i => !nodes[i].wall && can[i]).map(cell), held: [...seen].filter(i => !nodes[i].wall).length };
  }
  // one way to do it, as the inputs of every tick: from a way in to a gate ('x:g1'), a door ('d:g1'), 'shrine' or 'core'.
  // Each leg starts from a place she stands (or hangs) and says which; the first is the fall in.
  let trace;
  if (opt.trace && starts[opt.trace.from]) {
    const st = starts[opt.trace.from], goal = opt.trace.goal, par = new Map(), q = []; let end = -1;
    st.o.forEach((i, k) => { if (!par.has(i)) { par.set(i, { from: -1, d: st.dirs[k] }); q.push(i); } });
    for (let qi = 0; qi < q.length; qi++) { const i = q[qi]; if (hits[i].has(goal)) { end = i; break; } adj[i].forEach((j, k) => { if (!par.has(j)) { par.set(j, { from: i, p: via[i][k] }); q.push(j); } }); }
    if (end >= 0) {
      const chain = []; for (let i = end; i >= 0; i = par.get(i).from) chain.unshift(i);
      const place = i => ({ x: nodes[i].x, y: nodes[i].y, wall: nodes[i].wall || 0, s: nodes[i].s }), legs = [], Hs = new Set();
      const run = (s0, p) => { REC = []; fly(s0, p, Hs); const r = REC; REC = null; return r; };
      h.spawn = [st.at.x, st.at.y]; h.reset(); if (st.at.vy) h.vy = st.at.vy;
      legs.push({ from: null, inputs: run(snap(), { d0: par.get(chain[0]).d }) });
      for (let k = 1; k < chain.length; k++) legs.push({ from: place(chain[k - 1]), inputs: run(nodes[chain[k - 1]].s, par.get(chain[k]).p) });
      legs.push({ from: place(end), inputs: goal[0] === 'd' ? [[0, 0, 0, 0, 1], [0, 0, 0, 0, 0]] : how[end][goal] ? run(nodes[end].s, how[end][goal]) : [] });
      trace = { keys: KEYS, legs };
    }
  }
  const stood = {}; for (const k in out) if (k.startsWith('stood:')) { stood[k.slice(6)] = out[k]; delete out[k]; }
  return { starts: out, nodes: nodes.length, capped: it >= 60000, ...(opt.keepStood ? { stood } : {}), ...(detail ? { detail } : {}), ...(trace ? { trace } : {}) };
}
// The places she can stand, from one way in (for drawing what the bot found).
export { arrive, WorldRoom };
