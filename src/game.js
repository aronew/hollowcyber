// The point of it: get down, and stay alive doing it. The core at the bottom of the Proving Stack is still running;
// a run is one attempt to reach it and break it.
//
//   a run       starts in the first relay with her fists, sword and gun. Each level is a relay (a safe room with a
//               dock and a stall), a run of rooms to fight through, and a gatehouse whose warden holds the lifts
//               down. Lifts only go down. When her health is gone the run is over, and the next one starts at the top.
//   what goes   with the run: the credits she carried (bar what escrow keeps), the plating she bought, the charge
//               she had not banked, and where she had got to
//   what stays  tools (they open sealed lifts and sealed branches on every later run), banked charge and what it
//               has bought at the uplinks in the first relay, and the overclock levels she has unlocked
//   charge      falls out of what she kills. A dock banks it; the uplinks spend it
//   patches     a few heals a run, refilled at each dock
//   overclock   breaking the core unlocks the next level of it: everything below is tougher and worth more
// `?free` (or a room in the address) is the walk-anywhere mode: everything owned, nothing sealed, nothing saved.
import { TILE } from './config.js';

export const HUE = { dash: '#ffb14a', wall: '#5fd0ff', light: '#fff2a8', longdash: '#ff7a5a', dive: '#c58bff', doublejump: '#7dffb0', swim: '#6fe3e0', shadowdash: '#ff5fa8', lever: '#aab4c4' };
const TELL = {
  dash: ['DASH: X / SHIFT   SLIDE: DOWN + DASH', 'GRAPPLE: Q / U'], wall: ['HOLD INTO A WALL TO CLING', 'JUMP TO KICK OFF IT'], doublejump: ['JUMP AGAIN IN THE AIR'],
  light: ['UNLIT ROOMS OPEN UP AROUND HER'], longdash: ['OPENS THE RAIL SEALS'], dive: ['OPENS THE DRIVER SEALS'], swim: ['ACID NO LONGER BURNS HER', 'OPENS THE FLOODED SEALS'], shadowdash: ['OPENS THE PHASE SEALS'],
};
const CORE_HITS = 10, PLATING = [120, 200, 320, 480], PATCH_HEALS = 3, CELL = 20, CHARGE = '#7ae8ff', GOLD = '#e9c46a';
// What banked charge buys at the uplinks. `cost` is the price of each level in turn.
export const UPLINK = {
  patch: { name: 'PATCH KIT', does: 'ONE MORE PATCH A RUN', cost: [30, 60, 100], col: '#7dffb0' },
  plate: { name: 'HULL', does: 'ONE MORE HEALTH', cost: [80, 160], col: '#f2f5ff' },
  edge: { name: 'EDGE', does: 'EVERY BLOW CUTS DEEPER', cost: [60, 120, 200], col: '#ff5fa8' },
  keep: { name: 'ESCROW', does: 'CREDITS KEPT WHEN SHE FALLS', cost: [40, 80, 140], keep: [0, 100, 250, 500], col: GOLD },
  over: { name: 'OVERCLOCK', col: '#ff7a5a' },
};
export const OVER_MAX = 4;
const META = 'hollowcyber.meta.v2', RUN = 'hollowcyber.run.v2';
const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* no storage here: it lasts as long as the page */ } };

export class Game {
  constructor(scene, free) {
    this.scene = scene; this.free = free; this.g = scene.add.graphics().setDepth(12); this.hint = null; this.shutGates = []; this.doors = [];
    this.meta = { tools: {}, bank: 0, up: { patch: 0, plate: 0, edge: 0, keep: 0 }, wins: 0, over: 0, runs: 0, deaths: 0, best: 0, kept: 0, last: 0 };
    const m = free ? null : read(META); if (m && m.tools) Object.assign(this.meta, m, { up: { ...this.meta.up, ...(m.up || {}) } });
    this.run = null;
  }
  // The run to play: the one that was saved in a relay, or a new one in a world that is not the last one played.
  start(worlds, want) {
    const saved = this.free ? null : read(RUN); this.over = false;
    if (saved && worlds.includes(saved.world)) { this.run = saved; this.resumed = true; return saved.world; }
    const others = worlds.filter(n => n !== this.meta.last), world = worlds.includes(want) ? want : (others.length ? others : worlds)[Math.floor(Math.random() * (others.length || worlds.length))];
    this.resumed = false; this.meta.last = world; this.meta.runs++;
    this.run = { world, at: null, hp: this.hpBase, patches: this.patchMax, credits: this.meta.kept || 0, charge: 0, plating: 0, taken: [], seen: [], opened: {}, dead: {}, ticks: 0, kills: 0, depth: 0, over: Math.min(this.meta.over, this.meta.wins, OVER_MAX) };
    this.meta.kept = 0; this.saveMeta(); return world;
  }
  attach(pack) { this.pack = pack; this.at = {}; for (const a in pack.abilityAt) this.at[pack.abilityAt[a]] = a; this.coreRoom = pack.core; this.shrine = null; this.core = null; }
  saveMeta() { if (!this.free) write(META, this.meta); }
  // A run is kept only as it stood in the last relay: that is where it picks up if the page is closed.
  saveRun() {
    if (this.free || !this.run || this.over) return; const sc = this.scene, r = this.run;
    r.seen = [...sc.seen]; r.taken = [...sc.loot.taken]; r.credits = sc.loot.money; r.hp = sc.hp; write(RUN, r);
  }
  wipe() { write(META, null); write(RUN, null); }
  has(a) { return this.free || !!this.meta.tools[a]; }
  get hpBase() { return 5 + this.meta.up.plate; }
  get hpMax() { return this.hpBase + (this.run ? this.run.plating : 0); }
  get patchMax() { return 2 + this.meta.up.patch; }
  get edge() { return this.free ? 0 : this.meta.up.edge; }
  get overclock() { return this.free || !this.run ? 0 : this.run.over; }
  heroHas() { return { dash: this.has('dash'), wall: this.has('wall'), doublejump: this.has('doublejump') }; }
  // Something in the room that has to fall before what it keeps can be had.
  guarded() { return this.scene.foes.list.some(e => e.elite && !e.dead && !e.gone); }
  locked(g) { return !this.free && (!!g.arrival || (!!g.lock && !this.run.opened[g.id] && (g.lock === 'lever' || !this.meta.tools[g.lock]))); }
  dead(room) { return new Set(this.free ? [] : this.run.dead[room.id] || []); }

  // Before the room's loot is laid out: what stands where a tool or the core is.
  claim(room) {
    this.shrine = null; this.core = null; const spot = kind => room.objects.find(o => o[0] === kind);
    const a = room.vault, o = a && spot('ability');
    if (o && !this.has(a)) this.shrine = { a, x: o[1], y: o[2] };
    else if (o && !this.free) this.cell = { x: o[1], y: o[2], key: room.id + ':cell' };          // the tool is hers already: its vault holds a cell of charge instead
    else this.cell = null;
    const c = room.id === this.coreRoom && !this.free && spot('core'); if (c) this.core = { x: c[1], y: c[2] };
  }
  // Once she stands in the room.
  enter(room, gateId) {
    const sc = this.scene, g0 = room.gates.find(g => g.id === gateId); if (g0 && g0.lock && !g0.lift && !this.free) this.run.opened[g0.id] = 1;
    this.seal(room); this.doors = room.gates.filter(g => g.side === 'D'); this.wasGuarded = this.guarded();
    if (this.cell && !sc.loot.taken.has(this.cell.key)) sc.loot.list.push({ kind: 'charm', x: this.cell.x, y: this.cell.y, key: this.cell.key, hits: 0, lastId: 0, flash: 0, gone: false });
    if (this.core) {
      const o = { kind: 'core', x: this.core.x, y: this.core.y, key: room.id + ':core', hits: CORE_HITS, lastId: 0, flash: 0, gone: false, done: () => sc.endRun(this.win(), 9000) };
      o.take = box => { if (this.guarded()) { o.shield = 8; return false; } return sc.loot.strike(o, box); }; sc.loot.list.push(o); this.coreObj = o;
    }
    if (this.free) return;
    this.run.depth = room.depth; if (room.depth > this.meta.best) this.meta.best = room.depth;
    if (room.relay) { this.run.at = room.id; this.saveRun(); this.saveMeta(); }
  }
  seal(room) {
    room.seal(room.gates.filter(g => g.side !== 'D' && this.locked(g)).map(g => g.id)); room.coat = this.has('swim');
    this.shutGates = room.gates.filter(g => !g.arrival && this.locked(g));
  }
  grant(a) {
    const sc = this.scene; this.meta.tools[a] = 1; this.shrine = null; sc.hero.has = this.heroHas(); this.seal(sc.room);
    sc.hitstop = 14; sc.cameras.main.flash(420, 255, 255, 255); sc.heroView.fx.shake(0.5);
    sc.say([[this.pack.abilities[a], 6, HUE[a]], ...TELL[a].map(t => [t, 2, '#d8dee8']), ['IT STAYS WITH HER, RUN AFTER RUN', 2, '#9fffd8']], 4600); sc.hp = this.hpMax; this.saveMeta();
  }
  // An enemy fell. `src` is the mark in the room it came from: it does not come back for the rest of the run.
  kill(room, e) {
    if (this.free) return; const sc = this.scene, r = this.run; r.kills++;
    if (e.src !== undefined) (r.dead[room.id] = r.dead[room.id] || []).push(e.src);
    if (!e.elite) return;
    sc.loot.money += 40 + 10 * room.depth; sc.hitstop = Math.max(sc.hitstop, 16); sc.heroView.fx.shake(0.9); sc.cameras.main.flash(260, 255, 240, 200);
  }
  win() {
    const sc = this.scene, r = this.run, m = this.meta, t = Math.round(r.ticks / 50), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
    const next = Math.min(OVER_MAX, r.over + 1), fresh = m.wins < next; m.wins = Math.max(m.wins, next); m.bank += r.charge; const banked = r.charge; r.charge = 0;
    m.kept = Math.min(sc.loot.money, UPLINK.keep.keep[m.up.keep]); this.core = null; this.over = true; write(RUN, null); this.saveMeta();
    sc.hitstop = 30; sc.cameras.main.flash(1400, 255, 255, 255); sc.heroView.fx.shake(1);
    return [['THE CORE IS DARK', 6, '#7dffb0'], [`TIME ${mm}:${ss}   KILLS ${r.kills}   ${banked} CHARGE BANKED`, 2, '#d8dee8'], [fresh ? `OVERCLOCK ${next} IS OPEN AT THE UPLINK` : 'IT WILL BE RUNNING AGAIN', 2, fresh ? '#ff7a5a' : '#aab4c4']];
  }
  // Her health is gone: the run is over. Returns the lines that say what it came to.
  fell() {
    const sc = this.scene, r = this.run, m = this.meta, place = sc.places[sc.room.place] || sc.places[sc.room.zone];
    m.deaths++; m.kept = Math.min(sc.loot.money, UPLINK.keep.keep[m.up.keep]); this.over = true; write(RUN, null); this.saveMeta();
    return [['SHE FELL', 6, '#ff5a6e'], [`${place.name}   DEPTH ${sc.room.depth}   KILLS ${r.kills}`, 2, '#d8dee8'],
      [r.charge ? `${r.charge} CHARGE LOST: A DOCK WOULD HAVE BANKED IT` : m.bank ? `${m.bank} CHARGE IN THE BANK` : 'CHARGE FROM KILLS IS BANKED AT A DOCK', 2, r.charge ? '#ff9aa8' : CHARGE], ['TOOLS STAY. THE RUN STARTS AGAIN', 2, '#aab4c4']];
  }
  // H: a patch, if she has one and needs it.
  patch() {
    const sc = this.scene, r = this.run; if (sc.hp >= this.hpMax) return;
    if (this.free) { sc.hp = this.hpMax; return; } if (r.patches <= 0) { sc.say([['NO PATCHES LEFT', 2, '#ff9aa8']], 700); return; }
    r.patches--; sc.hp = Math.min(this.hpMax, sc.hp + PATCH_HEALS); sc.cameras.main.flash(160, 120, 255, 170); sc.foes.burst(sc.hero.x, sc.hero.y + 0.8, '#7dffb0', 14);
  }

  // Each tick: what she touches or stands at. `down` is a fresh press of down.
  step(h, down) {
    const sc = this.scene, room = sc.room, r = this.run, m = this.meta; if (r) r.ticks++; let hint = null;
    const guarded = this.guarded();
    if (this.wasGuarded && !guarded && !this.free) sc.say([[room.gatehouse ? 'THE WARDEN IS DOWN' : room.vault ? 'THE GUARD IS DOWN' : 'THE CORE IS BARE', 4, '#ffe9a0'], [room.gatehouse ? 'THE LIFTS ARE OPEN' : room.vault ? 'TAKE WHAT IT KEPT' : 'BREAK IT', 2, '#d8dee8']], 2200);
    this.wasGuarded = guarded;
    if (this.shrine && Math.abs(h.x - this.shrine.x) < 0.9 && h.y < this.shrine.y + 2 && h.y + h.ht > this.shrine.y) { if (guarded) hint = ['ITS GUARD STILL STANDS', '#ff9aa8']; else this.grant(this.shrine.a); }
    for (const g of this.shutGates) {
      if (g.side === 'D') continue;
      const [x0, y0, x1, y1] = g.box, cx = Math.max(0, Math.min(room.w, (x0 + x1) / 2)), cy = room.lid && room.lid[g.id] !== undefined ? room.lid[g.id] + 1 : Math.max(0, Math.min(room.h, (y0 + y1) / 2));
      if (Math.abs(h.x - cx) < 4 && Math.abs(h.y + 1 - cy) < 4) hint = [g.lock === 'lever' ? 'SEALED: OPENS FROM THE OTHER SIDE' : 'SEALED: NEEDS ' + this.pack.abilities[g.lock], HUE[g.lock]];
    }
    for (const g of this.doors) {                                                        // a lift says where it goes
      if (!g.lift || h.x < g.box[0] - 0.6 || h.x > g.box[2] + 0.6 || Math.abs(h.y - g.box[1]) > 0.8) continue;
      const why = this.door(g), to = g.lift && sc.places[g.lift]; hint = why || ['LIFT DOWN TO ' + to.name + ' - PRESS DOWN', to.color];
    }
    for (const [kind, bx, by, what] of room.objects) {
      if (Math.abs(h.x - bx) > 1 || Math.abs(h.y - by) > 1.5) continue;
      if (kind === 'bench' && this.free) { if (sc.hp < this.hpMax) { sc.hp = this.hpMax; sc.cameras.main.flash(160, 120, 255, 210); } }
      else if (kind === 'bench') {
        if (sc.hp < this.hpMax || r.patches < this.patchMax || r.charge > 0) {
          const banked = r.charge; m.bank += banked; r.charge = 0; sc.hp = this.hpMax; r.patches = this.patchMax; r.at = room.id; sc.cameras.main.flash(160, 120, 255, 210);
          sc.say([['RESTED', 3, '#9fffd8'], [banked ? `${banked} CHARGE BANKED` : 'HEALTH AND PATCHES WHOLE', 2, banked ? CHARGE : '#aab4c4']], 1500); this.saveMeta(); this.saveRun();
        }
      } else if (kind === 'shop' && !this.free) {
        const cost = PLATING[r.plating];
        if (cost === undefined) hint = ['NOTHING LEFT TO SELL', '#aab4c4'];
        else { hint = [`PLATING: +1 HEALTH THIS RUN FOR ${cost} CREDITS - PRESS DOWN`, sc.loot.money >= cost ? GOLD : '#8a7a5a']; if (down && sc.loot.money >= cost) { sc.loot.money -= cost; r.plating++; sc.hp = this.hpMax; sc.cameras.main.flash(200, 233, 196, 106); sc.say([['PLATING FITTED', 3, GOLD]], 1500); this.saveRun(); } }
      } else if (kind === 'uplink' && !this.free) hint = this.uplink(what, down);
    }
    this.hint = hint;
  }
  // An uplink in the first relay: what it sells, and the sale.
  uplink(what, down) {
    const sc = this.scene, m = this.meta, u = UPLINK[what];
    if (what === 'over') {
      if (!m.wins) return ['OVERCLOCK: BREAK THE CORE ONCE TO OPEN THIS', '#8a6a5a'];
      const top = Math.min(m.wins, OVER_MAX); if (down) { m.over = this.run.over = (this.run.over + 1) % (top + 1); this.saveMeta(); this.saveRun(); sc.cameras.main.flash(160, 255, 122, 90); }
      return [`OVERCLOCK ${this.run.over} OF ${top}: ${this.run.over ? 'THEY ARE TOUGHER, AND WORTH MORE' : 'AS IT WAS BUILT'} - PRESS DOWN TO CHANGE`, u.col];
    }
    const lvl = m.up[what], cost = u.cost[lvl]; if (cost === undefined) return [`${u.name}: ALL OF IT FITTED`, '#aab4c4'];
    const can = m.bank >= cost;
    if (down && can) {
      m.bank -= cost; m.up[what]++; this.saveMeta(); sc.cameras.main.flash(200, 122, 232, 255); sc.say([[u.name + ' ' + m.up[what], 3, u.col], [u.does, 2, '#d8dee8']], 1500);
      if (what === 'plate') sc.hp = this.hpMax; if (what === 'patch') this.run.patches = this.patchMax; this.saveRun();
    }
    return [`${u.name} ${lvl + 1}: ${what === 'keep' ? 'UP TO ' + u.keep[lvl + 1] + ' ' : ''}${u.does} - ${cost} CHARGE${can ? ' - PRESS DOWN' : ' (BANK ' + m.bank + ')'}`, can ? u.col : '#6d7a8c'];
  }
  // A door that will not open: say why.
  door(g) {
    if (this.free) return null;
    if (g.arrival) return ['THE LIFTS ONLY GO DOWN', '#aab4c4'];
    if (g.lift && this.guarded()) return ['THE WARDEN HOLDS THE LIFTS', '#ff9aa8'];
    return this.locked(g) ? ['SEALED: NEEDS ' + this.pack.abilities[g.lock], HUE[g.lock]] : null;
  }

  draw(time) {
    const sc = this.scene, g = this.g, room = sc.room, T = TILE, H = room.h, R = Math.round, num = c => parseInt(c.slice(1), 16), pulse = 0.6 + 0.4 * Math.sin(time / 260), u = Math.max(1, R(T / 22)); g.clear();
    const guarded = this.guarded();
    for (const q of this.shutGates) {
      if (q.side === 'D') continue;
      const [x0, y0, x1, y1] = q.box, col = num(HUE[q.lock]);
      const lid = room.lid && room.lid[q.id], vert = q.side === 'L' || q.side === 'R', x = q.side === 'L' ? 0 : q.side === 'R' ? room.w * T - 6 : x0 * T, y = q.side === 'T' ? 0 : q.side === 'B' ? (lid !== undefined ? (H - lid - 1) * T : H * T - 6) : (H - y1) * T, w = vert ? 6 : (x1 - x0) * T, hh = vert ? (y1 - y0) * T : 6;
      if (lid !== undefined) { g.fillStyle(0x05060a, 1); g.fillRect(x, y, w, T); }
      g.fillStyle(0x05060a, 0.85); g.fillRect(x, y, w, hh); g.fillStyle(col, 0.35 + 0.45 * pulse);
      if (vert) for (let k = 3; k < hh - 3; k += 9) g.fillRect(x + 1, y + k, 4, 5); else for (let k = 3; k < w - 3; k += 9) g.fillRect(x + k, y + 1, 5, 4);
      g.fillStyle(col, 0.12 * pulse); g.fillRect(x - (vert ? 10 : 0), y - (vert ? 0 : 10), w + (vert ? 20 : 0), hh + (vert ? 0 : 20));
    }
    // the lifts: a cage in the colour of where it goes, barred while it will not open, dark at the far end of the ride
    for (const q of this.doors) {
      if (!(q.lift || q.arrival)) continue;
      const cx = R(q.box[0] * T) + T, fy = R((H - q.box[1]) * T), w = 2 * T, hh = R(T * 2.6), place = sc.places[q.lift || q.arrival], col = place ? num(place.color) : 0xaab4c4;
      const shut = !this.free && (q.arrival || guarded || this.locked(q)), lockCol = q.lock && this.locked(q) ? num(HUE[q.lock]) : 0xff5a6e;
      g.fillStyle(0x05060a, 0.92); g.fillRect(cx - w / 2, fy - hh, w, hh);
      g.fillStyle(col, q.arrival ? 0.35 : 0.9); g.fillRect(cx - w / 2 - 2 * u, fy - hh - 2 * u, w + 4 * u, 2 * u); g.fillRect(cx - w / 2 - 2 * u, fy - hh, 2 * u, hh); g.fillRect(cx + w / 2, fy - hh, 2 * u, hh);
      if (q.arrival) { g.fillStyle(col, 0.18); for (let k = 0; k < 4; k++) g.fillRect(cx - w / 2 + 3 * u + k * R(w / 4.4), fy - hh + 3 * u, u, hh - 3 * u); continue; }
      if (shut) { g.fillStyle(lockCol, 0.45 + 0.4 * pulse); for (let k = 1; k <= 3; k++) g.fillRect(cx - w / 2 + 2 * u, fy - R(hh * k / 4), w - 4 * u, 2 * u); }
      else { const s = (time / 90) % (6 * u); g.fillStyle(col, 0.85); for (let k = 0; k < 3; k++) { const yy = fy - hh + 5 * u + k * 6 * u + s; if (yy < fy - 5 * u) g.fillTriangle(cx - 4 * u, yy, cx + 4 * u, yy, cx, yy + 4 * u); } g.fillStyle(col, 0.1 + 0.06 * pulse); g.fillRect(cx - w / 2, fy - hh, w, hh); }
    }
    // the uplinks: a post with a lit head, brighter when the bank can pay for it
    for (const [kind, ox, oy, what] of room.objects) {
      if (kind !== 'uplink') continue;
      const m = this.meta, U = UPLINK[what], x = R(ox * T), y = R((H - oy) * T), lvl = what === 'over' ? (this.run ? this.run.over : 0) : m.up[what], n = what === 'over' ? Math.min(m.wins, OVER_MAX) : U.cost.length, col = num(U.col);
      const live = what === 'over' ? m.wins > 0 : lvl < n && m.bank >= U.cost[lvl];
      g.fillStyle(0x05060a, 1); g.fillRect(x - 2 * u, y - 16 * u, 4 * u, 16 * u); g.fillRect(x - 6 * u, y - 2 * u, 12 * u, 2 * u); g.fillRect(x - 7 * u, y - 26 * u, 14 * u, 11 * u);
      g.fillStyle(col, live ? 0.75 + 0.25 * pulse : 0.3); g.fillRect(x - 6 * u, y - 25 * u, 12 * u, 9 * u); g.fillStyle(0x05060a, 1); g.fillRect(x - 4 * u, y - 23 * u, 8 * u, 5 * u);
      g.fillStyle(col, live ? 1 : 0.45);
      if (what === 'patch') { g.fillRect(x - u, y - 23 * u, 2 * u, 5 * u); g.fillRect(x - 3 * u, y - 21 * u, 6 * u, u); }
      else if (what === 'plate') { g.fillRect(x - 3 * u, y - 23 * u, 6 * u, 3 * u); g.fillRect(x - 2 * u, y - 20 * u, 4 * u, u); g.fillRect(x - u, y - 19 * u, 2 * u, u); }
      else if (what === 'edge') g.fillTriangle(x - 3 * u, y - 18 * u, x + 3 * u, y - 23 * u, x + u, y - 18 * u);
      else if (what === 'keep') { g.fillRect(x - 3 * u, y - 21 * u, 6 * u, 3 * u); g.fillRect(x - 2 * u, y - 23 * u, 4 * u, u); }
      else g.fillTriangle(x - 3 * u, y - 18 * u, x + 3 * u, y - 18 * u, x, y - 23 * u);
      for (let k = 0; k < n; k++) { g.fillStyle(k < lvl ? col : 0x2a3140, 1); g.fillRect(x - R(n * 1.5 * u) + k * 3 * u, y - 13 * u, 2 * u, 2 * u); }      // its levels: lit ones are fitted
      if (live) { g.fillStyle(col, 0.08 + 0.06 * pulse); g.fillCircle(x, y - 20 * u, 16 * u); }
    }
    if (this.shrine) {
      const col = num(HUE[this.shrine.a]), x = R(this.shrine.x * T), y = R((H - this.shrine.y) * T) - R(T * 1.5) + R(Math.sin(time / 380) * 3);
      g.fillStyle(col, 0.1 + 0.08 * pulse); g.fillCircle(x, y, 26); g.fillStyle(col, 0.22); g.fillCircle(x, y, 13);
      g.fillStyle(col, 1); g.fillTriangle(x - 7, y, x + 7, y, x, y - 10); g.fillTriangle(x - 7, y, x + 7, y, x, y + 10); g.fillStyle(0xffffff, 1); g.fillRect(x - 1, y - 4, 2, 8);
      g.fillStyle(col, 0.5); for (let k = 0; k < 3; k++) { const a = time / 500 + k * 2.1; g.fillRect(x + R(Math.cos(a) * 18), y + R(Math.sin(a) * 18), 2, 2); }
      if (guarded) { g.lineStyle(2, 0xff5a6e, 0.5 + 0.4 * pulse); g.strokeRect(x - 16, y - 18, 32, 36); g.lineStyle(1, 0xff5a6e, 0.5); for (let k = -8; k <= 8; k += 8) g.lineBetween(x + k, y - 18, x + k, y + 18); }      // caged while its guard stands
    }
    if (this.core && this.coreObj && !this.coreObj.gone && guarded) {                    // the core's shield, while its guards stand
      const o = this.coreObj, x = R(o.x * T), y = R((H - o.y) * T) - R(T * 1.6), hot = o.shield > 0; if (hot) o.shield--;
      g.lineStyle(hot ? 4 : 2, hot ? 0xffffff : 0x7ae8ff, 0.55 + 0.35 * pulse); g.strokeCircle(x, y, 54); g.lineStyle(1, 0x7ae8ff, 0.3); g.strokeCircle(x, y, 60 + 3 * pulse); g.fillStyle(0x7ae8ff, 0.06); g.fillCircle(x, y, 54);
    }
  }
}
export { PATCH_HEALS, CELL, CHARGE, GOLD };
