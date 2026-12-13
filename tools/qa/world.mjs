// The QA bot's run of the whole game. See walk.mjs for what it reports.
import os from 'node:os'; import crypto from 'node:crypto'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
export const MOVES = ['dash', 'wall', 'doublejump', 'swim'], CORE_ROOM = 'R150';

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
const spot = (r, kind, last) => { const k = r.objects.map(o => o[0]), i = last ? k.lastIndexOf(kind) : k.indexOf(kind); return i < 0 ? null : { x: r.objects[i][1], y: r.objects[i][2] }; };
export const shrineOf = (pack, id) => (Object.values(pack.abilityAt).includes(id) ? spot(pack.rooms[id], 'ability') || spot(pack.rooms[id], 'chest') : null);
export const coreOf = (pack, id) => (id === (pack.core || CORE_ROOM) ? spot(pack.rooms[id], 'chest', true) : null);

// Plays the world through. cache: results kept between calls (keyed by room content, abilities and what is sealed).
export async function runWorld(pack, pool, cache = {}, startKey = null) {
  const R = pack.rooms, at = {}; for (const a in pack.abilityAt) at[pack.abilityAt[a]] = a;
  const roomHash = {}; for (const id in R) roomHash[id] = crypto.createHash('sha1').update(JSON.stringify([R[id].grid, R[id].gates, R[id].objects, R[id].respawns])).digest('hex').slice(0, 10);
  const has = {}, opened = {}, entries = {}, order = []; let core = false;
  const locked = g => !!g.lock && !opened[g.id] && (g.lock === 'lever' || !has[g.lock]);
  const enter = (id, key) => { if (!entries[id]) entries[id] = new Set(); if (entries[id].has(key)) return false; entries[id].add(key); return true; };
  enter(pack.start, startKey || pack.startGate || '@');
  const jobOf = id => {
    const r = R[id], shut = r.gates.filter(g => g.side !== 'D' && locked(g)).map(g => g.id), hm = Object.fromEntries(MOVES.filter(k => has[k]).map(k => [k, 1]));
    const shrine = at[id] && !has[at[id]] ? shrineOf(pack, id) : null, corePos = coreOf(pack, id);
    return { id, json: r, key: [id, roomHash[id], Object.keys(hm).join('+'), shut.join('+'), shrine ? 's' : '', corePos ? 'c' : ''].join('|'), opt: { has: hm, shut, shrine, core: corePos } };
  };
  const stages = {};                      // every (room, abilities, sealed) she was ever in: for the traps
  for (let round = 0, changed = true; changed && round < 600; round++) {
    const jobs = Object.keys(entries).map(jobOf), need = jobs.filter(j => !cache[j.key]), got = await pool.run(need); need.forEach((j, i) => { cache[j.key] = got[i]; }); changed = false;
    for (const j of jobs) {
      const res = cache[j.key], r = R[j.id]; stages[j.key] = j;
      for (const key of [...entries[j.id]]) {
        const s = res.starts[key]; if (!s) continue;
        for (const gid of [...s.exits, ...s.doors]) { const g = r.gates.find(x => x.id === gid); if (locked(g)) continue; const far = R[g.to].gates.find(x => x.id === g.entry); if (far && far.lock && !opened[far.id]) { opened[far.id] = 1; changed = true; } if (enter(g.to, g.entry)) changed = true; }
        if (s.shrine && at[j.id] && !has[at[j.id]]) { has[at[j.id]] = 1; order.push({ ability: at[j.id], room: j.id, roomsSoFar: Object.keys(entries).length }); changed = true; }
        if (s.core) core = true;
      }
    }
  }
  // what is wrong: things she should be able to get to and cannot, and places that hold her
  const problems = {}, add = (id, t) => (problems[id] = problems[id] || []).push(t), stuck = [], traps = [];
  for (const id in entries) {
    const j = jobOf(id), res = cache[j.key], r = R[id], real = [...entries[id]].filter(k => k !== '@' || id === pack.start && !pack.startGate);
    if (j.opt.shrine && !real.some(k => res.starts[k] && res.starts[k].shrine)) { stuck.push({ room: id, zone: r.zone, cannotReach: 'the ability ' + at[id] }); add(id, { ...j.opt, goal: 'shrine', from: real }); }
    if (j.opt.core && !core) { stuck.push({ room: id, zone: r.zone, cannotReach: 'the core' }); add(id, { ...j.opt, goal: 'core', from: real }); }
    for (const key of real) {
      const s = res.starts[key]; if (!s) continue;
      if (!s.landed) { stuck.push({ room: id, zone: r.zone, from: key, cannotReach: 'any footing' }); continue; }
      for (const g of r.gates) if (!locked(g) && g.id !== key && !s.exits.includes(g.id) && !s.doors.includes(g.id)) { stuck.push({ room: id, zone: r.zone, from: key, cannotReach: g.id + ' (' + g.side + ' to ' + g.to + ')' }); add(id, { ...j.opt, goal: (g.side === 'D' ? 'd:' : 'x:') + g.id, from: [key] }); }
    }
  }
  for (const key in stages) {
    const j = stages[key], res = cache[key], bad = {};
    for (const k in res.starts) if (k !== '@' && !k.startsWith('seed:')) for (const t of res.starts[k].traps) bad[t.join(',')] = t;
    const n = Object.keys(bad).length; if (!n) continue;
    traps.push({ room: j.id, zone: R[j.id].zone, with: Object.keys(j.opt.has).join('+') || 'nothing', places: n, at: Object.values(bad).slice(0, 4) }); add(j.id, { ...j.opt, shrine: null, goal: 'free', from: 'gates' });
  }
  const missing = Object.keys(R).filter(id => !entries[id]);
  return { report: { abilities: order, roomsReached: Object.keys(entries).length, roomsTotal: Object.keys(R).length, notReached: missing, coreReached: core, stuck, traps }, problems };
}
