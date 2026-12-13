#!/usr/bin/env node
// Makes the real game play a route written by tools/qa/route.mjs, in a browser, one tick of input at a time, and says
// whether she got where the bot said she would. Needs Playwright and the game being served (npx vite preview).
//   node tools/qa/replay.cjs "http://localhost:4173/?foe=none&w=1" world/qa-route.json [shot.png]
// `foe=none` leaves the rooms empty (the route is about the ground, not the fighting; with no warden the lifts stand
// open) and `w` picks the world the route was written for. A route to the core ends with her breaking it.
// Between moves she is set down on the exact spot of the tile the bot stood on (it only ever plans from one spot per
// tile); how far that was is reported, and a move that begins on another tile fails the run.
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [url, file, shot] = process.argv.slice(2), route = JSON.parse(fs.readFileSync(file, 'utf8'));
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGE ' + e.message));
  await p.goto(url); await p.evaluate(() => { localStorage.removeItem('hollowcyber.run.v2'); localStorage.removeItem('hollowcyber.meta.v2'); }); await p.goto(url); await p.waitForFunction(() => window.__hc && window.__hc.scene.heroView); await p.waitForTimeout(400);
  const res = await p.evaluate(route => {
    const s = __hc.scene, h = s.hero, log = []; let now = performance.now(), next = null, ticks = 0, worst = 0;
    const idle = { dir: 0, jumpHeld: false, jumpPressed: false, dashPressed: false, attackPressed: false, shootPressed: false, swordPressed: false, grapplePressed: false, grappleHeld: false, shootHeld: false, down: false, healPressed: false };
    const got = () => !!s.play.meta.tools[route.tool], core = () => { const c = s.play.coreObj; return c && Math.abs(h.x - c.x) < 2.2 && Math.abs(h.y - c.y) < 2; };
    s.game.loop.sleep(); s.input2.sample = () => next || idle;
    const tick = inp => { next = inp; const before = s.hitstop; do { now += 20; s.update(now, 20.0001); } while (s.hitstop > 0 && before !== undefined && s.hitstop < 60 && (next = idle)); ticks++; };
    if (s.room.id !== route.rooms[0].room) return { ok: false, why: 'starts in ' + s.room.id };
    for (const r of route.rooms) {
      if (s.room.id !== r.room) return { ok: false, why: `in ${s.room.id}, the route says ${r.room}`, log };
      const hp = s.hp; let left = false, snap = null;
      for (const leg of r.legs) {
        if (leg.from) {
          const f = leg.from, on = f.wall ? Math.abs(h.x - f.x) < 0.3 && Math.abs(h.y - f.y) < 0.6 : h.onGround && Math.floor(h.x) === Math.floor(f.x) && Math.abs(h.y - f.y) < 1e-6;
          if (!on) return { ok: false, why: `${r.room}: she is at ${h.x.toFixed(2)},${h.y.toFixed(2)}${h.onGround ? '' : ' in the air'}, the move starts at ${f.x.toFixed(2)},${f.y}`, log };
          worst = Math.max(worst, Math.abs(h.x - f.x)); r.keys.forEach((k, i) => { h[k] = f.s[i]; }); h.atk = null; h.grap = null; h.exit = null; h.chain = null; h.aim = null;
        }
        for (const [dir, jp, jh, dp, down] of leg.inputs) {
          tick({ ...idle, dir, jumpPressed: !!jp, jumpHeld: !!jh, dashPressed: !!dp, down: !!down });
          if (s.room.id !== r.room || (r.goal === 'shrine' && got()) || (r.goal === 'core' && core())) { left = true; snap = s.room.id !== r.room ? r.keys.map(k => h[k]) : null; break; }
        }
        if (left) break;
      }
      for (let k = 0; k < 20; k++) tick(idle);
      // the bot plans a room from the moment she arrives in it: she is put back as she came in (through a ceiling she
      // would have fallen on during those idle ticks)
      if (snap && s.room.id === r.to) r.keys.forEach((k, i) => { h[k] = snap[i]; });
      if (r.goal === 'core' && core()) {                               // there: now break it, with the sword, facing it
        const c = s.play.coreObj; for (let k = 0; k < 900 && !s.ending; k++) tick({ ...idle, dir: k % 14 === 0 ? Math.sign(c.x - h.x) || 1 : 0, swordPressed: k % 14 === 1 });
        log.push(`${r.room} > ${s.ending ? 'broke the core' : 'THE CORE STILL STANDS'}`); if (!s.ending) return { ok: false, why: 'at the core, and could not break it', log };
        continue;
      }
      log.push(`${r.room} > ${r.goal === 'shrine' ? (got() ? 'took the tool' : 'NO TOOL') : s.room.id}${s.hp < hp ? ' (hurt)' : ''}`);
      if (r.goal === 'shrine' ? !got() : s.room.id !== r.to) return { ok: false, why: `${r.room}: did not get to ${r.goal}`, log, at: [h.x, h.y] };
    }
    s.game.loop.wake();
    return { ok: true, log, ticks, worst, tools: Object.keys(s.play.meta.tools), wins: s.play.meta.wins, depth: s.play.meta.best, room: s.room.id };
  }, route);
  await p.waitForTimeout(600); if (shot) await p.screenshot({ path: shot });
  console.log(res.log ? res.log.join('\n') : '');
  console.log(res.ok ? `PLAYED: ${res.ticks} ticks (${(res.ticks / 50).toFixed(0)} s of play); deepest ${res.depth}, cores broken ${res.wins}, tools ${res.tools.join(', ') || 'none'}; furthest she was set down from where she stood: ${res.worst.toFixed(2)} tiles` : 'FAILED: ' + res.why, errs.length ? '\nerrors: ' + errs.slice(0, 5).join(' | ') : '');
  await b.close(); process.exit(res.ok && !errs.length ? 0 : 1);
})();
