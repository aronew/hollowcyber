// Mending a room the bot could not cross: plan a few thin ledges from where she is held to where she needs to be,
// put them in, and let the bot prove the room again before they are kept. Where no ledge will do it opens a little
// rock, and where a spike pit is too wide to cross it fills the pit in from one end, a cell at a time.
import { explore, unpack } from './sim.mjs';

// rows: the grid, top row first. A, B: standing cells [x, y] (y up). Returns [{ x, y, w }] slabs of platform, or null.
export function planLedges(rows, A, B, opt = {}) {
  const H = rows.length, W = rows[0].length, RISE = 4;
  const ch = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? '#' : rows[H - 1 - y][x]);
  const solid = (x, y) => { const c = ch(x, y); return c === '#' || c === 'p'; }, haz = (x, y) => { const c = ch(x, y); return c === '^' || c === '~'; };
  const pass = (x, y) => !solid(x, y) && !haz(x, y), bset = new Set(B.map(c => c[0] + ',' + c[1])), no = opt.avoid || new Set();
  const colOK = (c, y0, y1) => { for (let y = y0; y <= y1; y++) if (!pass(c, y)) return false; return true; };
  // can she get from standing in (sx, sy) to standing in (tx, ty), going by the simplest jump or drop
  const hop = (sx, sy, tx, ty) => {
    const rise = ty - sy, dx = Math.abs(tx - sx); if (rise > RISE || rise < -9 || dx < 1 || dx > (rise > 0 ? 3 : 4)) return false;
    const step = tx > sx ? 1 : -1, top = Math.max(sy, ty) + 1;                       // two rows of room: she is 1.3 tall
    if (!colOK(sx, sy, top) || !colOK(tx, ty, top)) return false;
    for (let c = sx + step; c !== tx; c += step) if (!colOK(c, Math.max(sy, ty), top)) return false;
    return true;
  };
  const okSlab = (px, py, w) => {
    if (py < 2 || py > H - 4 || px < 1 || px + w > W - 1) return false;
    for (let i = 0; i < w; i++) {
      const x = px + i; if (ch(x, py - 1) !== '.' || no.has(x + ',' + (py - 1))) return false;
      for (let y = py; y <= py + 1; y++) if (!pass(x, y)) return false;
      if (!(solid(x, py - 2) || (ch(x, py - 2) === '.' && ch(x, py - 3) === '.'))) return false;       // sits on rock, or leaves room to walk under
    }
    return true;
  };
  const done = (sx, sy) => {
    for (let ty = sy + RISE; ty >= sy - 9; ty--) for (let d = 1; d <= 4; d++) for (const tx of [sx - d, sx + d]) if (bset.has(tx + ',' + ty) && hop(sx, sy, tx, ty)) return true;
    if (opt.top && sy >= H - 6 && sx >= opt.top[0] && sx < opt.top[1] && colOK(sx, sy, H - 1)) return true;     // under a gate in the ceiling
    return false;
  };
  const seen = new Set(), Q = [];
  for (const [x, y] of A) Q.push({ cells: [[x, y]], d: 0, prev: null, slab: null });
  for (let qi = 0; qi < Q.length && qi < 400000; qi++) {
    const n = Q[qi];
    if (n.slab && n.cells.some(([x, y]) => done(x, y))) { const out = []; for (let m = n; m && m.slab; m = m.prev) out.unshift(m.slab); return out; }
    if (n.d >= (opt.depth || 14)) continue;
    for (const [sx, sy] of n.cells) for (const w of [2, 1]) for (let rise = RISE; rise >= -2; rise--) for (let d = 1; d <= 3; d++) for (const side of [-1, 1]) {
      const edge = sx + side * d, px = side > 0 ? edge : edge - (w - 1), py = sy + rise, key = px + ',' + py + ',' + w;
      if (seen.has(key) || !okSlab(px, py, w) || !hop(sx, sy, edge, py)) continue;
      seen.add(key); Q.push({ cells: Array.from({ length: w }, (_, i) => [px + i, py]), d: n.d + 1, prev: n, slab: { x: px, y: py - 1, w } });
    }
  }
  return null;
}

// The least rock to take out so that a body two tiles tall can pass from a cell of A to a cell of B.
// Returns the cells to open, [[x, y]], or null when the two are already joined by room enough (ledges are the answer).
export function planCut(rows, A, B, max = 14) {
  const H = rows.length, W = rows[0].length; if (!A.length || !B.length) return null;
  const ch = (x, y) => rows[H - 1 - y][x], rock = (x, y) => { const c = ch(x, y); return c === '#' || c === 'p'; }, haz = (x, y) => { const c = ch(x, y); return c === '^' || c === '~'; };
  const inside = (x, y) => x >= 1 && x < W - 1 && y >= 1 && y < H - 2, at = (x, y) => y * W + x;
  const cost = (x, y) => (rock(x, y) ? 1 : 0) + (rock(x, y + 1) ? 1 : 0);
  const dist = new Float64Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), goal = new Uint8Array(W * H); for (const [x, y] of B) if (inside(x, y)) goal[at(x, y)] = 1;
  const buckets = Array.from({ length: max + 1 }, () => []); for (const [x, y] of A) if (inside(x, y)) { dist[at(x, y)] = 0; buckets[0].push(at(x, y)); }
  for (let d = 0; d <= max; d++) for (let k = 0; k < buckets[d].length; k++) {
    const i = buckets[d][k]; if (dist[i] !== d) continue; const x = i % W, y = (i - x) / W;
    if (goal[i]) { if (d === 0) return null; const cut = []; for (let j = i; j >= 0; j = from[j]) { const cx = j % W, cy = (j - cx) / W; for (const yy of [cy, cy + 1, cy + 2]) if (yy < H - 1 && rock(cx, yy) && (yy < cy + 2 || rock(cx, cy + 1))) cut.push([cx, yy]); } return cut; }
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!inside(nx, ny) || haz(nx, ny) || haz(nx, ny + 1)) continue; const nd = d + cost(nx, ny), j = at(nx, ny);
      if (nd <= max && nd < dist[j]) { dist[j] = nd; from[j] = i; buckets[nd].push(j); }
    }
  }
  return null;
}
const cutOut = (rows, cells) => { const g = rows.map(r => r.split('')), H = rows.length; for (const [x, y] of cells) g[H - 1 - y][x] = '.'; return g.map(r => r.join('')); };

const fillIn = (rows, cells) => { const g = rows.map(r => r.split('')), H = rows.length; for (const [x, y] of cells) g[H - 1 - y][x] = '#'; return g.map(r => r.join('')); };
// The ends of every long run of spikes, as the cells to fill for a pit 1, 2 or 3 narrower: the least first.
function pitEnds(rows) {
  const H = rows.length, out = [];
  for (let n = 1; n <= 3; n++) rows.forEach((row, ry) => { for (const m of row.matchAll(/\^{8,}/g)) for (const x0 of [m.index + m[0].length - n, m.index]) out.push(Array.from({ length: n }, (_, i) => [x0 + i, H - 1 - ry])); });
  return out;
}

const put = (rows, slabs) => { const g = rows.map(r => r.split('')), H = rows.length; for (const s of slabs) for (let i = 0; i < s.w; i++) g[H - 1 - s.y][s.x + i] = 'p'; return g.map(r => r.join('')); };
const summary = res => Object.fromEntries(Object.entries(res.starts).filter(([k]) => !k.startsWith('seed:') && k !== '@').map(([k, s]) => [k, { exits: s.exits, doors: s.doors, shrine: s.shrine, core: s.core, stood: s.stood }]));
const worse = (a, b) => { for (const k in a) { const x = a[k], y = b[k]; if (!y) return true; for (const e of x.exits) if (!y.exits.includes(e)) return true; for (const e of x.doors) if (!y.doors.includes(e)) return true; if ((x.shrine && !y.shrine) || (x.core && !y.core) || y.stood < x.stood - 3) return true; } return false; };

// tasks: [{ has, shut, goal: 'x:g2' | 'd:g9' | 'shrine' | 'core' | 'free', from: [start keys] | 'gates', shrine, core }]
// Returns { slabs: [[x, y, w]], cuts: [[x, y]], fills: [[x, y]], done: [...], failed: [...] }.
export function mendRoom(json, id, tasks) {
  let rows = json.grid.map(unpack); const all = [], cuts = [], fills = [], done = [], failed = [];
  const look = (t, grid) => explore({ ...json, grid }, id, { has: t.has, shut: t.shut, noDoor: t.noDoor, shrine: t.shrine, core: t.core, seeds: [t.shrine, t.core].filter(Boolean).map(o => [o.x, o.y]), detail: { from: t.from, goal: t.goal } });
  const left = res => res.detail.A.length;
  for (const t of tasks) {
    const avoid = new Set(), gate = t.goal.startsWith('x:') ? json.gates.find(g => g.id === t.goal.slice(2)) : null, top = gate && gate.side === 'T' ? [gate.box[0], gate.box[2]] : null;
    let res = look(t, rows), tries = 0, why = '', cutTried = false, pitTried = false;
    while (left(res) && tries < 12) {
      tries++;
      const plan = planLedges(rows, res.detail.A, res.detail.B, { avoid, top });
      if (plan) {
        const trial = put(rows, plan), res2 = look(t, trial);
        if (left(res2) < left(res) && !worse(summary(res), summary(res2))) { rows = trial; res = res2; for (const s of plan) all.push([s.x, s.y, s.w]); continue; }
        for (const s of plan.slice(0, 1)) for (let i = 0; i < s.w; i++) avoid.add((s.x + i) + ',' + s.y);
        if (tries < 8) continue;
      }
      // no ledge will do: is there rock in the way of a body? open it
      const cut = cutTried ? null : planCut(rows, res.detail.A, res.detail.B); cutTried = true;
      if (cut && cut.length) { const trial = cutOut(rows, cut), res2 = look(t, trial); if (left(res2) < left(res) && !worse(summary(res), summary(res2))) { rows = trial; res = res2; cuts.push(...cut); cutTried = false; continue; } }
      // a pit she cannot cross: narrow it
      if (!pitTried) {
        pitTried = true; let took = false;
        for (const cells of pitEnds(rows)) { const trial = fillIn(rows, cells), res2 = look(t, trial); if (left(res2) < left(res) && !worse(summary(res), summary(res2))) { rows = trial; res = res2; fills.push(...cells); took = true; break; } }
        if (took) continue;
      }
      if (!plan) { why = res.detail.B.length || top ? 'no way to place ledges' : 'nowhere known to climb to'; break; }
    }
    (left(res) ? failed : done).push({ goal: t.goal, has: Object.keys(t.has).join('+') || 'none', left: left(res), why: left(res) ? why || 'ran out of tries' : undefined });
  }
  return { slabs: all, cuts, fills, done, failed };
}
