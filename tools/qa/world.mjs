// The QA bot's runs of a whole world. See walk.mjs for what it reports.
import os from 'node:os'; import fs from 'node:fs'; import crypto from 'node:crypto'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
export const MOVES = ['dash', 'wall', 'doublejump', 'swim'];
const P = createRequire(import.meta.url)('../paths.js');
export const WORLD = P.worldNo(), DIR = P.worldDir(WORLD), PACK = P.packFile(WORLD), ROOT = P.root;
export const readPack = () => JSON.parse(fs.readFileSync(PACK, 'utf8'));

if (!isMainThread) {
  const { explore } = await import('./sim.mjs'), { mendRoom } = await import('./mend.mjs');
  parentPort.on('message', job => parentPort.postMessage({ n: job.n, out: job.mend ? mendRoom(job.json, job.id, job.mend) : explore(job.json, job.id, job.opt) }));
}

export function makePool() {
  const workers = Array.from({ length: Math.max(1, Math.min(os.cpus().length, 8)) }, () => new Worker(fileURLToPath(import.meta.url)));
  return {
    run: jobs => new Promise(done => {
      const out = new Array(jobs.length); if (!jobs.length) return done(out); let next = 0, left = jobs.length;
      const feed = w => { if (next < jobs.length) { const n = next++; w.postMessage({ ...jobs[n], n }); } };
      for (const w of workers) { w.removeAllListeners('message'); w.on('message', m => { out[m.n] = m.out; if (--left === 0) done(out); else feed(w); }); feed(w); }
    }),
    close: () => { for (const w of workers) w.terminate(); },
  };
}
const spot = (r, kind) => { const o = r.objects.find(q => q[0] === kind); return o ? { x: o[1], y: o[2] } : null; };
export const shrineOf = (pack, id) => (pack.rooms[id].vault ? spot(pack.rooms[id], 'ability') : null);
export const coreOf = (pack, id) => (id === pack.core ? spot(pack.rooms[id], 'core') : null);
// A door that does not open for her: the far end of a lift (they only go down), or one sealed by a tool she lacks.
export const sealed = (g, has, opened = {}, liftsOpen = false) => !!g.arrival || (!!g.lock && !opened[g.id] && !(g.lift && liftsOpen) && (g.lock === 'lever' || !has[g.lock]));

// The three runs that are proven for every world:
//   first   a run from the start with nothing, every seal respected, taking each tool she can touch: reaches the core
//   bare    every level with no tool at all (the lifts stand open, so each level is entered): the way through, the
//           vault and the lifts of each are within reach, and nothing but the sealed branches is left out
//   all     with every tool: every room, every door
export const RUNS = { first: { grant: true }, bare: { liftsOpen: true }, all: { everything: true } };

// Plays the world through. cache: results kept between calls (keyed by room content, tools and what is sealed).
export async function runWorld(pack, pool, cache = {}, opt = {}) {
  const R = pack.rooms, at = {}; for (const a in pack.abilityAt) at[pack.abilityAt[a]] = a;
  const roomHash = {}; for (const id in R) roomHash[id] = crypto.createHash('sha1').update(JSON.stringify([R[id].grid, R[id].gates, R[id].objects, R[id].respawns, R[id].startAt])).digest('hex').slice(0, 10);
  const has = opt.everything ? Object.fromEntries(Object.keys(pack.abilities).map(k => [k, 1])) : { ...(opt.has || {}) }, opened = {}, entries = {}, order = []; let core = false;
  const locked = g => sealed(g, has, opened, opt.liftsOpen);
  const enter = (id, key) => { if (!entries[id]) entries[id] = new Set(); if (entries[id].has(key)) return false; entries[id].add(key); return true; };
  enter(pack.start, '@');
  const jobOf = id => {
    const r = R[id], shut = r.gates.filter(g => g.side !== 'D' && locked(g)).map(g => g.id), noDoor = r.gates.filter(g => g.side === 'D' && locked(g)).map(g => g.id), hm = Object.fromEntries(MOVES.filter(k => has[k]).map(k => [k, 1]));
    const shrine = shrineOf(pack, id), corePos = coreOf(pack, id);
    return { id, json: r, key: [id, roomHash[id], Object.keys(hm).join('+'), shut.join('+'), noDoor.join('+')].join('|'), opt: { has: hm, shut, noDoor, shrine, core: corePos } };
  };
  const stages = {};                      // every (room, tools, sealed) she was ever in: for the traps
  for (let round = 0, changed = true; changed && round < 600; round++) {
    const jobs = Object.keys(entries).map(jobOf), need = jobs.filter(j => !cache[j.key]), got = await pool.run(need); need.forEach((j, i) => { cache[j.key] = got[i]; }); changed = false;
    for (const j of jobs) {
      const res = cache[j.key], r = R[j.id]; stages[j.key] = j;
      for (const key of [...entries[j.id]]) {
        const s = res.starts[key]; if (!s) continue;
        for (const gid of [...s.exits, ...s.doors]) { const g = r.gates.find(x => x.id === gid); if (locked(g)) continue; const far = R[g.to].gates.find(x => x.id === g.entry); if (far && far.lock && !far.lift && !opened[far.id]) { opened[far.id] = 1; changed = true; } if (enter(g.to, g.entry)) changed = true; }
        if (opt.grant && s.shrine && at[j.id] && !has[at[j.id]]) { has[at[j.id]] = 1; order.push({ ability: at[j.id], room: j.id, roomsSoFar: Object.keys(entries).length }); changed = true; }
        if (s.core) core = true;
      }
    }
  }
  // what is wrong: things she should be able to get to and cannot, and places that hold her
  const problems = {}, add = (id, t) => (problems[id] = problems[id] || []).push(t), stuck = [], traps = [];
  for (const id in entries) {
    const j = jobOf(id), res = cache[j.key], r = R[id], real = [...entries[id]].filter(k => k !== '@' || id === pack.start);
    if (j.opt.shrine && !real.some(k => res.starts[k] && res.starts[k].shrine)) { stuck.push({ room: id, zone: r.zone, cannotReach: 'the tool ' + at[id] }); add(id, { ...j.opt, goal: 'shrine', from: real }); }
    if (j.opt.core && !core) { stuck.push({ room: id, zone: r.zone, cannotReach: 'the core' }); add(id, { ...j.opt, goal: 'core', from: real }); }
    for (const key of real) {
      const s = res.starts[key]; if (!s) continue;
      if (!s.landed) { stuck.push({ room: id, zone: r.zone, from: key, cannotReach: 'any footing' }); continue; }
      for (const g of r.gates) if (!locked(g) && g.id !== key && !s.exits.includes(g.id) && !s.doors.includes(g.id)) { stuck.push({ room: id, zone: r.zone, from: key, cannotReach: g.id + ' (' + g.side + ' to ' + g.to + ')' }); add(id, { ...j.opt, goal: (g.side === 'D' ? 'd:' : 'x:') + g.id, from: [key] }); }
    }
  }
  for (const key in stages) {
    const j = stages[key], res = cache[key], bad = {};
    for (const k in res.starts) if (entries[j.id].has(k) && (k !== '@' || j.id === pack.start)) for (const t of res.starts[k].traps) bad[t.join(',')] = t;
    const n = Object.keys(bad).length; if (!n) continue;
    traps.push({ room: j.id, zone: R[j.id].zone, with: Object.keys(j.opt.has).join('+') || 'nothing', places: n, at: Object.values(bad).slice(0, 4) }); add(j.id, { ...j.opt, shrine: null, goal: 'free', from: [...entries[j.id]].filter(k => k !== '@') });
  }
  // the rooms the seals alone keep her out of, by the map: anything else not reached is a fault
  const open = new Set([pack.start]), q = [pack.start];
  while (q.length) { const id = q.pop(); for (const g of R[id].gates) if (!locked(g) && !open.has(g.to)) { open.add(g.to); q.push(g.to); } }
  const missing = Object.keys(R).filter(id => !entries[id]), lost = missing.filter(id => open.has(id));
  return { report: { abilities: order, roomsReached: Object.keys(entries).length, roomsTotal: Object.keys(R).length, sealedOff: missing.length - lost.length, notReached: lost, coreReached: core, stuck, traps }, problems };
}

// All three runs, one after another on the same cache. Returns { reports: { first, bare, all }, problems, ok }.
export async function proveWorld(pack, pool, cache = {}) {
  const reports = {}, problems = {}; let ok = true;
  for (const name in RUNS) {
    const { report, problems: p } = await runWorld(pack, pool, cache, RUNS[name]); reports[name] = report;
    for (const id in p) (problems[id] = problems[id] || []).push(...p[id]);
    if (report.stuck.length || report.traps.length || report.notReached.length || !report.coreReached || (name === 'all' && report.sealedOff)) ok = false;
  }
  return { reports, problems, ok };
}
export const line = (name, r) => `${name.padEnd(5)} rooms ${r.roomsReached}/${r.roomsTotal}${r.sealedOff ? ' (' + r.sealedOff + ' sealed off)' : ''}; core ${r.coreReached ? 'reached' : 'NOT reached'}; stuck ${r.stuck.length}; rooms with traps ${new Set(r.traps.map(t => t.room)).size}${r.notReached.length ? '; NOT REACHED ' + r.notReached.join(' ') : ''}${r.abilities.length ? '; tools ' + r.abilities.map(a => a.ability + '@' + a.room).join(' ') : ''}`;
