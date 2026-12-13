// Packs the world for the game: every room's grid, gates and contents in one file (public/world/pack.json).
// Rows are run-length coded ("12#30.5#"), which takes the 1.7 MB of room files down to a few hundred kB.
//   node tools/pack-world.js
const fs = require('node:fs');
const world = JSON.parse(fs.readFileSync('world/world.json', 'utf8'));
const plan = JSON.parse(fs.readFileSync('design/biomes.json', 'utf8'));
const rle = row => row.replace(/(.)\1+/g, (m, c) => m.length + c);
const rooms = {}, count = {}, fixed = { spikesCut: 0, pocketsFilled: 0, reasons: 0, branchesFilled: 0, cellsFilled: 0, chests: 0, enemies: 0, guards: 0, anchors: 0 };

// The kit's movement proof, with the roof closed the way tools/gen-rooms.js closes it. Returns 1 when every pair of
// gates still connects. Proving is slow, so what was decided for a room is remembered in world/trims.json and used
// again while the room's grid and gates are the same.
const path = require('node:path'), KIT = require('./kit.js'), RB = require(path.join(KIT.dir, 'scripts', 'room.js'));
const trimFile = 'world/trims.json', trims = fs.existsSync(trimFile) ? JSON.parse(fs.readFileSync(trimFile, 'utf8')) : {}; let trimsChanged = false;
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
function prove(r, grid) {
  const base = RB.abilitiesForTier(r.tier || 0), room = { ...r, grid }, tops = r.gates.filter(g => g.side === 'T');
  if (!tops.length) return RB.verify(room, base).ok ? 1 : 0;
  const lid = Array.from({ length: r.w }, (_, x) => (tops.some(g => x >= g.pos && x < g.pos + 4) ? '.' : '^')).join('');
  return RB.verify({ ...room, h: r.h + 2, grid: [lid, lid, ...grid] }, base).ok ? 1 : 0;
}

// The builder's rooms are blockouts: right in their shape, careless in what they hold. Each room is finished here,
// by rule, so the room files stay as the builder made them and every placed thing has a reason:
//   spikes     ones hanging in mid-air are taken out
//   pockets    air that no gate connects to is filled with rock
//   dead ends  a branch off the way through a room, or a room with one gate, must hold something worth the walk.
//              Where the builder left nothing, a cache of currency goes at its far end (a chest in the deep ones)
//   enemies    the builder's marks are dropped. Encounters are set along the way through the room at a steady
//              pace, each tagged with the ground it stands on (run, floor, perch, air, shaft, pit) so the game can
//              pick a kind that suits it; rewards get a guard
//   anchors    grapple points go only where they do something: over a gap, and above a ledge too tall to jump
const REWARD = new Set(['bench', 'pickup', 'currency-rock', 'health-shard', 'energy-shard', 'charm', 'chest', 'stash', 'ability', 'arena', 'energy-totem', 'npc', 'map-seller', 'shop', 'rescue']);
const GUARDED = new Set(['chest', 'charm', 'health-shard', 'energy-shard']);
function tidy(r) {
  const W = r.w, H = r.h, g = r.grid.map(row => row.split(''));
  let seed = (r.seed || 1) * 2654435761 >>> 0; const rand = () => ((seed = (seed ^ seed << 13) >>> 0, seed = (seed ^ seed >>> 17) >>> 0, seed = (seed ^ seed << 5) >>> 0) / 4294967296);
  const ch = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? '#' : g[H - 1 - y][x]), set = (x, y, c) => { g[H - 1 - y][x] = c; };
  const solid = c => c === '#' || c === 'p', haz = c => c === '^' || c === '~', at = (x, y) => y * W + x;
  // spikes with nothing under them and nothing over them
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) if (haz(ch(x, y)) && !solid(ch(x, y - 1)) && !haz(ch(x, y - 1)) && !solid(ch(x, y + 1))) { set(x, y, '.'); fixed.spikesCut++; }
  // the air a gate connects to; the rest is filled
  const open = new Uint8Array(W * H), todo = [], gateCells = [];
  for (const gt of r.gates) {
    const [x0, y0, x1, y1] = gt.box, cells = [];
    if (gt.side === 'L' || gt.side === 'R') for (let y = Math.floor(y0); y < Math.ceil(y1); y++) cells.push([gt.side === 'L' ? 0 : W - 1, y]);
    else if (gt.side === 'T' || gt.side === 'B') for (let x = Math.floor(x0); x < Math.ceil(x1); x++) cells.push([x, gt.side === 'T' ? H - 1 : 0]);
    else cells.push([Math.floor((x0 + x1) / 2), Math.floor(y0)]);
    gateCells.push(cells); todo.push(...cells);
  }
  while (todo.length) { const [x, y] = todo.pop(); if (x < 0 || x >= W || y < 0 || y >= H || open[at(x, y)] || solid(ch(x, y))) continue; open[at(x, y)] = 1; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const flood = () => { while (todo.length) { const [x, y] = todo.pop(); if (x < 0 || x >= W || y < 0 || y >= H || open[at(x, y)] || solid(ch(x, y))) continue; open[at(x, y)] = 1; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } };
  // a gate walled off from the room proper (the builder left a few): cut the shortest way through the rock to it, 3 tall
  for (let pass = 0; pass < 4; pass++) {
    let reached = 0; for (let i = 0; i < W * H; i++) reached += open[i];
    const seen = new Uint8Array(W * H); let big = null;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (seen[at(x, y)] || open[at(x, y)] || solid(ch(x, y))) continue;
      const comp = [], st = [[x, y]];
      while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cx >= W || cy < 0 || cy >= H || seen[at(cx, cy)] || open[at(cx, cy)] || solid(ch(cx, cy))) continue; seen[at(cx, cy)] = 1; comp.push(at(cx, cy)); st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
      if (!big || comp.length > big.length) big = comp;
    }
    if (!big || big.length <= reached) break;
    const goal = new Uint8Array(W * H); for (const i of big) goal[i] = 1;
    const from = new Int32Array(W * H).fill(-2), q = []; for (let i = 0; i < W * H; i++) if (open[i]) { from[i] = -1; q.push(i); }
    let hit = -1;
    for (let k = 0; k < q.length && hit < 0; k++) { const i = q[k], x = i % W, y = (i - x) / W; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 1 || nx >= W - 1 || ny < 1 || ny >= H - 1) continue; const j = at(nx, ny); if (from[j] !== -2) continue; from[j] = i; if (goal[j]) { hit = j; break; } q.push(j); } }
    if (hit < 0) break;
    for (let i = from[hit]; i >= 0 && !open[i]; i = from[i]) { const x = i % W, y = (i - x) / W; for (let d = 0; d < 3; d++) if (y + d < H - 1 && solid(ch(x, y + d))) set(x, y + d, '.'); }
    fixed.joined = (fixed.joined || 0) + 1;
    for (let i = 0; i < W * H; i++) if (open[i]) todo.push([i % W, (i - i % W) / W]), open[i] = 0;
    flood();
  }
  // every gate must open onto the same air. Where the builder left two parts of a room unjoined (it does in small
  // rooms with many gates), the shortest way through the rock between them is cut, 3 tall
  for (let pass = 0; pass < 8; pass++) {
    const spread = cells => { const m = new Uint8Array(W * H), st = cells.filter(([x, y]) => !solid(ch(x, y))).map(([x, y]) => at(x, y)); for (const i of st) m[i] = 1;
      while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue; const j = at(nx, ny); if (!m[j] && !solid(ch(nx, ny))) { m[j] = 1; st.push(j); } } } return m; };
    const first = gateCells.find(cells => cells.some(([x, y]) => !solid(ch(x, y)))); if (!first) break;
    const part = spread(first), lost = gateCells.find(cells => cells.some(([x, y]) => !solid(ch(x, y))) && !cells.some(([x, y]) => part[at(x, y)])); if (!lost) break;
    const goal = spread(lost), from = new Int32Array(W * H).fill(-2), q = []; for (let i = 0; i < W * H; i++) if (part[i]) { from[i] = -1; q.push(i); }
    let hit = -1;
    for (let k = 0; k < q.length && hit < 0; k++) { const i = q[k], x = i % W, y = (i - x) / W; for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 1 || nx >= W - 1 || ny < 1 || ny >= H - 1) continue; const j = at(nx, ny); if (from[j] !== -2) continue; from[j] = i; if (goal[j]) { hit = j; break; } q.push(j); } }
    if (hit < 0) break;
    for (let i = from[hit]; i >= 0 && !part[i]; i = from[i]) { const x = i % W, y = (i - x) / W; for (let d = 0; d < 3; d++) if (y + d < H - 1 && solid(ch(x, y + d))) set(x, y + d, '.'); }
    fixed.joined = (fixed.joined || 0) + 1;
    for (let i = 0; i < W * H; i++) open[i] = 0; todo.push(...gateCells.flat()); flood();
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!solid(ch(x, y)) && !open[at(x, y)]) { set(x, y, '#'); fixed.pocketsFilled++; }
  const isOpen = (x, y) => x >= 0 && x < W && y >= 0 && y < H && open[at(x, y)] === 1;
  const floor = (x, y) => x > 1 && x < W - 2 && y > 0 && y < H - 3 && isOpen(x, y) && ch(x, y) === '.' && solid(ch(x, y - 1)) && ch(x, y + 1) === '.' && ch(x, y + 2) === '.';
  const hostile = r.objects.some(o => o.kind === 'enemy');           // the builder says which rooms are peaceful; that is kept
  // a thing the builder set inside rock (it piles steps into a chamber after it has placed things there) is moved to
  // the nearest standing place. An ability is never dropped: the run depends on it.
  const settle = o => {
    if (typeof o.x !== 'number') return false; const x0 = Math.floor(o.x), y0 = Math.floor(o.y); if (isOpen(x0, y0)) return true;
    let best = null, bd = 1e9; for (let y = 1; y < H - 3; y++) for (let x = 2; x < W - 2; x++) if (floor(x, y)) { const d = Math.abs(x - x0) + 2 * Math.abs(y - y0); if (d < bd) { bd = d; best = [x, y]; } }
    if (!best || (o.kind !== 'ability' && bd > 12)) return false;
    o.x = best[0] + 0.5; o.y = best[1]; fixed.moved = (fixed.moved || 0) + 1; return true;
  };
  let objects = r.objects.filter(o => o.kind !== 'enemy' && settle(o));

  // distances through the open air, from a set of cells
  const spread = from => {
    const dist = new Int32Array(W * H).fill(-1), par = new Int32Array(W * H).fill(-1), q = [];
    for (const [x, y] of from) if (isOpen(x, y) && dist[at(x, y)] < 0) { dist[at(x, y)] = 0; q.push(at(x, y)); }
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W, y = (c - x) / W;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y - 1], [x, y + 1]]) if (isOpen(nx, ny) && dist[at(nx, ny)] < 0) { dist[at(nx, ny)] = dist[c] + 1; par[at(nx, ny)] = c; q.push(at(nx, ny)); }
    }
    return { dist, par };
  };
  // the way through: from the first gate to each of the others (to the far end, in a room with one gate)
  const main = r.gates.filter(gt => gt.side !== 'D'), first = gateCells[Math.max(0, r.gates.findIndex(gt => gt.side !== 'D'))] || [];
  const fromGate = spread(first), paths = [], onWay = new Uint8Array(W * H);
  const trace = c => { const p = []; for (; c >= 0; c = fromGate.par[c]) p.push(c); return p.reverse(); };
  let farFloor = -1;
  for (let y = 1; y < H - 3; y++) for (let x = 2; x < W - 2; x++) if (floor(x, y) && fromGate.dist[at(x, y)] > (farFloor < 0 ? -1 : fromGate.dist[farFloor])) farFloor = at(x, y);
  r.gates.forEach((gt, i) => { if (gateCells[i] === first) return; let best = -1; for (const [x, y] of gateCells[i]) if (isOpen(x, y) && fromGate.dist[at(x, y)] >= 0 && (best < 0 || fromGate.dist[at(x, y)] < fromGate.dist[best])) best = at(x, y); if (best >= 0) paths.push(trace(best)); });
  if (main.length <= 1 && farFloor >= 0) paths.push(trace(farFloor));
  for (const p of paths) for (const c of p) onWay[c] = 1;
  const way = []; for (let c = 0; c < W * H; c++) if (onWay[c]) way.push([c % W, (c - c % W) / W]);
  const off = spread(way);

  // a room with one gate and nothing in it: a chest at its far end
  if (main.length === 1 && !r.gates.some(gt => gt.side === 'D') && farFloor >= 0 && !objects.some(o => REWARD.has(o.kind) && o.kind !== 'pickup' && o.kind !== 'currency-rock')) { objects.push({ kind: 'chest', x: farFloor % W + 0.5, y: (farFloor - farFloor % W) / W }); fixed.chests++; }
  // branches off the way: every deep one holds something
  const comp = new Int32Array(W * H).fill(-1), branches = [];
  for (let c = 0; c < W * H; c++) {
    if (off.dist[c] <= 10 || comp[c] >= 0) continue;
    const id = branches.length, b = { depth: 0, tip: -1, has: false }, q = [c]; comp[c] = id;
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % W, y = (k - x) / W;
      if (off.dist[k] > b.depth) b.depth = off.dist[k];
      if (floor(x, y) && (b.tip < 0 || off.dist[k] > off.dist[b.tip])) b.tip = k;
      for (const n of [k + 1, k - 1, k + W, k - W]) if (n >= 0 && n < W * H && off.dist[n] > 10 && comp[n] < 0 && Math.abs(n % W - x) <= 1) { comp[n] = id; q.push(n); }
    }
    branches.push(b);
  }
  for (const o of objects) { const id = comp[at(Math.floor(o.x), Math.floor(o.y))]; if (id >= 0 && REWARD.has(o.kind)) branches[id].has = true; }
  // A branch with nothing in it is not kept for its own sake. The deepest one in the room earns a cache (a chest
  // past 45 tiles); the rest are filled with rock, as long as the room still proves: a branch the movement search
  // needs for the way between two gates stays, and gets a cache if it is deep.
  for (const [i, b] of branches.entries()) b.cells = [], b.i = i;
  for (let c = 0; c < W * H; c++) if (comp[c] >= 0) branches[comp[c]].cells.push(c);
  const idle = branches.filter(b => !b.has && b.depth >= 16).sort((a, b) => b.depth - a.depth);
  const kept1 = idle.find(b => b.depth >= 30 && b.tip >= 0), cut = idle.filter(b => b !== kept1);
  const gridNow = () => g.map(row => row.join(''));
  const fill = (b, c2) => { for (const c of b.cells) set(c % W, (c - c % W) / W, c2 === '#' ? '#' : b.was[c]); };
  for (const b of cut) { b.was = {}; for (const c of b.cells) b.was[c] = ch(c % W, (c - c % W) / W); }
  if (cut.length) {
    const key = hash(gridNow().join('') + JSON.stringify(r.gates)), memo = trims[r.id] && trims[r.id].key === key ? trims[r.id] : null;
    let gone;
    if (memo) gone = new Set(memo.fill);
    else {
      const before = prove(r, gridNow()); gone = new Set();
      if (before) for (const b of cut) fill(b, '#');                 // a room the proof does not pass as it stands is left alone
      if (!before) { /* nothing to trim against */ } else if (prove(r, gridNow()) >= before) for (const b of cut) gone.add(b.i);
      else { for (const b of cut) fill(b, '.'); for (const b of cut) { fill(b, '#'); if (prove(r, gridNow()) >= before) gone.add(b.i); else fill(b, '.'); } }
      for (const b of cut) fill(b, '.');
      trims[r.id] = { key, fill: [...gone] }; trimsChanged = true;
    }
    for (const b of cut) if (gone.has(b.i)) { fill(b, '#'); for (const c of b.cells) open[c] = 0; b.gone = true; fixed.branchesFilled++; fixed.cellsFilled += b.cells.length; }
    objects = objects.filter(o => isOpen(Math.floor(o.x), Math.floor(o.y)));
  }
  for (const b of branches) if (!b.has && !b.gone && b.tip >= 0 && (b === kept1 || b.depth >= 20)) { objects.push({ kind: b.depth >= 45 ? 'chest' : 'currency-rock', x: b.tip % W + 0.5, y: (b.tip - b.tip % W) / W }); fixed.reasons++; }

  // encounters
  const gates = r.gates.map(gt => [(gt.box[0] + gt.box[2]) / 2, (gt.box[1] + gt.box[3]) / 2]), kept = [];
  const apart = (x, y, d = 8) => gates.every(([gx, gy]) => Math.abs(gx - x) > 8 || Math.abs(gy - y) > 5) && kept.every(([kx, ky]) => Math.abs(kx - x) > d || Math.abs(ky - y) > 4);
  const size = (x, y) => { let a = x, b = x; while (x - a < 20 && floor(a - 1, y)) a--; while (b - x < 20 && floor(b + 1, y)) b++; return b - a + 1; };
  const place = (x, y) => {                                          // what kind of ground is under this piece of the way
    for (let d = 0; d <= 12; d++) {
      const c = ch(x, y - d);
      if (haz(c)) { const py = y - d + 3; return isOpen(x, py) && isOpen(x, py + 1) ? { fit: 'pit', x: x + 0.5, y: py + 0.5 } : null; }
      if (solid(c)) {
        const fy = y - d + 1; if (!floor(x, fy)) return null;
        let head = 0; while (head < 9 && isOpen(x, fy + head + 1) && ch(x, fy + head + 1) === '.') head++;
        if (head >= 7 && rand() < 0.3) return { fit: 'air', x: x + 0.5, y: fy + 4.5 };
        const L = size(x, fy); return { fit: L >= 12 ? 'run' : L <= 4 ? 'perch' : 'floor', x: x + 0.5, y: fy };
      }
    }
    let a = x, b = x; while (x - a < 8 && isOpen(a - 1, y)) a--; while (b - x < 8 && isOpen(b + 1, y)) b++;
    return isOpen(x, y + 1) && isOpen(x, y - 1) && rand() < 0.5 ? { fit: b - a <= 7 ? 'shaft' : 'air', x: x + 0.5, y: y + 0.5 } : null;
  };
  const walked = new Uint8Array(W * H), walks = paths.slice();
  for (const b of branches) if (!b.gone && b.depth >= 24 && b.tip >= 0) { const p = []; for (let c = b.tip; c >= 0; c = off.par[c]) p.push(c); walks.push(p.reverse()); }      // and the way into each deep branch
  for (const p of hostile ? walks : []) {
    let next = 12 + Math.floor(rand() * 6), n = 0;
    for (const c of p) {
      if (walked[c]) continue; walked[c] = 1;
      if (++n < next) continue;
      const x = c % W, y = (c - x) / W, s = place(x, y);
      if (!s || !apart(s.x, s.y)) continue;                           // try the next step of the way
      kept.push([s.x, s.y]); objects.push({ kind: 'enemy', ...s }); fixed.enemies++; n = 0; next = 28 + Math.floor(rand() * 14);
    }
  }
  for (const o of hostile ? objects.filter(o => GUARDED.has(o.kind)) : []) {       // a guard a few steps before each reward
    let c = at(Math.floor(o.x), Math.floor(o.y));
    for (let i = 0; i < 6 && off.par[c] >= 0; i++) c = off.par[c];
    const s = place(c % W, (c - c % W) / W);
    if (s && s.fit !== 'pit' && kept.every(([kx, ky]) => Math.abs(kx - s.x) > 5 || Math.abs(ky - s.y) > 4)) { kept.push([s.x, s.y]); objects.push({ kind: 'enemy', ...s, fit: s.fit === 'air' || s.fit === 'shaft' ? s.fit : 'guard' }); fixed.guards++; }
  }

  // grapple points
  const hung = [], room2 = (x, y) => { for (let dy = -2; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!isOpen(x + dx, y + dy) || ch(x + dx, y + dy) !== '.') return false; return true; };
  const hang = (x, y) => { if (room2(Math.floor(x), Math.floor(y)) && off.dist[at(Math.floor(x), Math.floor(y))] <= 8 && hung.every(([hx, hy]) => Math.abs(hx - x) > 12 || Math.abs(hy - y) > 6)) { hung.push([x, y]); objects.push({ kind: 'anchor', x, y }); fixed.anchors++; } };
  for (let y = 1; y < H - 6; y++) for (let x = 2; x < W - 2; x++) {
    if (!floor(x, y)) continue;
    // a gap to the right of this floor's end: the point hangs over its middle
    if (!floor(x + 1, y) && isOpen(x + 1, y) && !solid(ch(x + 1, y - 1)) && !solid(ch(x + 1, y - 2)) && !solid(ch(x + 1, y - 3))) {
      let found = null;
      for (let nx = x + 5; nx <= x + 13 && !found; nx++) for (const ny of [y, y + 1, y - 1, y + 2, y - 2, y + 3, y - 3, y + 4]) if (floor(nx, ny)) { found = [nx, ny]; break; }
      if (found) { let clear = true; const top = Math.max(y, found[1]); for (let i = x + 1; i < found[0] && clear; i++) for (let k = 1; k <= 3; k++) if (!isOpen(i, top + k) || solid(ch(i, top + k))) { clear = false; break; } if (clear) hang(Math.floor((x + found[0]) / 2) + 0.5, top + 4.5); }
    }
    // a wall beside this floor too tall to jump (her jump clears 5), with ground on top: the point hangs above its lip
    for (const d of [-1, 1]) {
      if (!solid(ch(x + d, y))) continue;
      let h = 0; while (h < 12 && solid(ch(x + d, y + h))) h++;
      if (h < 6 || h > 11 || !floor(x + d, y + h)) continue;
      let clear = true; for (let k = 0; k <= h + 3 && clear; k++) if (!isOpen(x, y + k) || ch(x, y + k) !== '.') clear = false;
      if (clear) hang(x + 0.5, y + h + 2.5);
    }
  }
  r.grid = g.map(row => row.join('')); r.objects = objects;
}

// Ledges the QA bot added (tools/qa/repair.mjs) where a room could not be crossed, or held her for good: thin slabs
// of platform, each proven by the bot with the game's own movement. They are kept for a room only while the room
// under them is the same.
const ledgeFile = 'world/ledges.json', ledges = fs.existsSync(ledgeFile) ? JSON.parse(fs.readFileSync(ledgeFile, 'utf8')) : { rooms: {} };
function ledge(r) {
  const L = ledges.rooms[r.id], key = hash(r.grid.join('') + JSON.stringify(r.gates)); r.ledgeKey = key;
  if (!L || L.key !== key) return;
  const g = r.grid.map(row => row.split('')), taken = new Set();
  for (const [x, y] of L.cuts || []) { g[r.h - 1 - y][x] = '.'; fixed.cuts = (fixed.cuts || 0) + 1; }
  for (const [x, y, w] of L.slabs) for (let i = 0; i < w; i++) { g[r.h - 1 - y][x + i] = 'p'; taken.add((x + i) + ',' + y); fixed.ledges = (fixed.ledges || 0) + 1; }
  r.grid = g.map(row => row.join('')); r.objects = r.objects.filter(o => !taken.has(Math.floor(o.x) + ',' + Math.floor(o.y)));
}

for (const wr of world.rooms) {
  const r = JSON.parse(fs.readFileSync(`world/rooms/${wr.id}.json`, 'utf8'));
  tidy(r); ledge(r);
  count[r.zone] = (count[r.zone] || 0) + 1;
  rooms[r.id] = {
    zone: r.zone, tier: r.tier, w: r.w, h: r.h, seed: r.seed, dark: !!r.dark, grid: r.grid.map(rle),
    gates: r.gates, objects: r.objects.map(o => (o.fit ? [o.kind, o.x, o.y, o.fit] : [o.kind, o.x, o.y])), respawns: r.respawns,
    map: [wr.x, wr.y], ledgeKey: r.ledgeKey, interior: r.interior || undefined, station: r.station || undefined, terminus: r.terminus || undefined,
  };
}
const biomes = plan.tiers.flatMap((t, tier) => t.biomes.map(b => ({ id: b.id, name: b.name, color: b.color, role: b.role, tier, opensWith: t.opensWith, rooms: count[b.id] || 0 })));
const abilities = Object.fromEntries(Object.entries(plan.abilities).map(([k, a]) => [k, a.name]));
fs.mkdirSync('public/world', { recursive: true });
// Where a run begins: the far end of the first room from its way out, a few tiles up, so that she drops in.
if (!ledges.startGate) { const r = rooms[world.start], rows = r.grid.map(row => row.replace(/(\d+)(\D)/g, (m, n, c) => c.repeat(+n))), at = (x, y) => (rows[r.h - 1 - y] || '')[x], rock = c => c === '#' || c === 'p';
  const out = r.gates.find(g => g.side !== 'D'), dir = out && out.side === 'L' ? -1 : 1;
  for (let k = 3; k < r.w - 3 && !r.startAt; k++) { const x = dir > 0 ? k : r.w - 1 - k; for (let y = 1; y < r.h - 5; y++) if (rock(at(x, y - 1)) && [0, 1, 2, 3, 4].every(d => at(x, y + d) === '.' && at(x - 1, y + d) === '.' && at(x + 1, y + d) === '.')) { r.startAt = [x + 0.5, y + 3]; break; } } }
// `stamp` names this world, so that a run saved in another one is never loaded into it.
fs.writeFileSync('public/world/pack.json', JSON.stringify({ start: world.start, startGate: ledges.startGate || undefined, core: world.core || undefined, stamp: (world.lines ? 'lines' : 'web') + world.seed, biomes, abilities, abilityAt: world.abilityAt, rooms }));
console.log(Object.keys(rooms).length, 'rooms,', biomes.length, 'biomes,', (fs.statSync('public/world/pack.json').size / 1024 | 0) + ' kB');
if (trimsChanged) fs.writeFileSync(trimFile, JSON.stringify(trims));
console.log('tidied:', JSON.stringify(fixed));
for (const b of biomes) console.log(' ', b.id.padEnd(14), String(b.rooms).padStart(3), 'tier', b.tier);
