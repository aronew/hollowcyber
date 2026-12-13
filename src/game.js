// The point of it: she starts with nothing but her fists, sword and gun. Eight abilities lie in eight rooms; gates
// are sealed until she holds the one they name; one-way gates open from their far side. Benches are where she
// comes back to. At the bottom of the Proving Stack the core is still running: break it and the run is over.
// `?free` (or a room in the address) is the old walk-anywhere mode: everything owned, nothing sealed, nothing saved.
import { TILE } from './config.js';

export const ORDER = ['dash', 'wall', 'light', 'longdash', 'dive', 'doublejump', 'swim', 'shadowdash'];
export const HUE = { dash: '#ffb14a', wall: '#5fd0ff', light: '#fff2a8', longdash: '#ff7a5a', dive: '#c58bff', doublejump: '#7dffb0', swim: '#6fe3e0', shadowdash: '#ff5fa8', lever: '#aab4c4' };
const TELL = {
  dash: ['DASH: X / SHIFT   SLIDE: DOWN + DASH', 'GRAPPLE: Q / U'], wall: ['HOLD INTO A WALL TO CLING', 'JUMP TO KICK OFF IT'], doublejump: ['JUMP AGAIN IN THE AIR'],
  light: ['UNLIT ROOMS OPEN UP AROUND HER'], longdash: ['OPENS THE RAIL SEALS'], dive: ['OPENS THE DRIVER SEALS'], swim: ['ACID NO LONGER BURNS HER', 'OPENS THE FLOODED SEALS'], shadowdash: ['OPENS THE PHASE SEALS'],
};
const CORE_HITS = 8, PLATING = [150, 250, 400, 600, 900];

export class Game {
  constructor(scene, pack, free) {
    this.scene = scene; this.pack = pack; this.free = free; this.g = scene.add.graphics().setDepth(12); this.bars = []; this.hint = null;
    this.at = {}; for (const a in pack.abilityAt) this.at[pack.abilityAt[a]] = a;
    this.coreRoom = pack.core || 'R150'; this.key = 'hollowcyber.save.' + (!pack.stamp || pack.stamp === 'web94' ? 'v1' : pack.stamp);      // a run belongs to the world it was played in
    this.fresh(); if (!free) this.load();
  }
  fresh() { this.s = { has: {}, opened: {}, seen: [], taken: [], money: 0, charms: 0, plating: 0, bench: null, ticks: 0, deaths: 0, won: false, begun: false }; }
  load() { try { const j = JSON.parse(localStorage.getItem(this.key) || 'null'); if (j && j.has) Object.assign(this.s, j); } catch (e) { /* no storage here: the run lasts as long as the page */ } }
  save() {
    if (this.free) return; const sc = this.scene;
    this.s.seen = [...sc.seen]; this.s.taken = [...sc.loot.taken]; this.s.money = sc.loot.money; this.s.charms = sc.loot.charms;
    try { localStorage.setItem(this.key, JSON.stringify(this.s)); } catch (e) { /* as above */ }
  }
  wipe() { try { localStorage.removeItem(this.key); } catch (e) { /* as above */ } }
  has(a) { return this.free || !!this.s.has[a]; }
  get hpMax() { return 5 + this.s.plating; }
  heroHas() { return { dash: this.has('dash'), wall: this.has('wall'), doublejump: this.has('doublejump') }; }
  locked(g) { return !this.free && !!g.lock && !this.s.opened[g.id] && (g.lock === 'lever' || !this.s.has[g.lock]); }
  objective() {
    if (this.free) return null; if (this.s.won) return ['THE CORE IS DARK', '#7dffb0'];
    const a = ORDER.find(k => !this.s.has[k]);
    if (a) { const z = this.pack.rooms[this.pack.abilityAt[a]].zone; return ['FIND ' + this.pack.abilities[a] + ' - ' + this.scene.places[z].name, HUE[a]]; }
    return ['BREAK THE CORE - ' + this.scene.places[this.pack.rooms[this.coreRoom].zone].name, '#ff5fa8'];
  }

  // Before the room's loot is laid out: the chest an ability or the core stands in for is not there.
  claim(room) {
    this.shrine = null; this.core = null; const a = this.at[room.id], spot = kind => room.objects.findIndex(o => o[0] === kind);
    if (a && !this.has(a)) { let i = spot('ability'); if (i < 0) { i = spot('chest'); this.scene.loot.taken.add(room.id + ':' + i); } const o = room.objects[i]; this.shrine = { a, x: o[1], y: o[2] }; }
    if (room.id === this.coreRoom && !this.free && !this.s.won) { const i = room.objects.map(o => o[0]).lastIndexOf('chest'), o = room.objects[i]; this.scene.loot.taken.add(room.id + ':' + i); this.core = { x: o[1], y: o[2] }; }
  }
  // Once she stands in the room: the gate she came through is open for good, the rest are sealed or not.
  enter(room, gateId) {
    const g0 = room.gates.find(g => g.id === gateId); if (g0 && g0.lock && !this.free) this.s.opened[g0.id] = 1;
    this.seal(room);
    if (this.core) {
      const sc = this.scene, o = { kind: 'core', x: this.core.x, y: this.core.y, key: room.id + ':core', hits: CORE_HITS, lastId: 0, flash: 0, gone: false, done: () => this.win() };
      o.take = box => sc.loot.strike(o, box); sc.loot.list.push(o);
    }
    this.save();
  }
  seal(room) {
    room.seal(room.gates.filter(g => g.side !== 'D' && this.locked(g)).map(g => g.id)); room.coat = this.has('swim');
    this.shutGates = room.gates.filter(g => this.locked(g));
  }
  grant(a) {
    const sc = this.scene; this.s.has[a] = 1; this.shrine = null; sc.hero.has = this.heroHas(); this.seal(sc.room);
    sc.hitstop = 14; sc.cameras.main.flash(420, 255, 255, 255); sc.heroView.fx.shake(0.5);
    sc.say([[this.pack.abilities[a], 6, HUE[a]], ...TELL[a].map(t => [t, 2, '#d8dee8'])], 4200); sc.hp = this.hpMax; this.save(); sc.goal = null;
  }
  win() {
    const sc = this.scene, s = this.s, t = Math.round(s.ticks / 50), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
    s.won = true; this.core = null; sc.hitstop = 30; sc.cameras.main.flash(1400, 255, 255, 255); sc.heroView.fx.shake(1);
    sc.say([['THE CORE IS DARK', 6, '#7dffb0'], [`TIME ${mm}:${ss}   ROOMS ${sc.seen.size} OF ${sc.ids.length}   DEATHS ${s.deaths}`, 2, '#d8dee8'], ['THE WORLD IS STILL OPEN TO WALK'], ], 12000);
    sc.goal = null; this.save();
  }

  // Each tick: what she touches or stands at. `down` is a fresh press of down.
  step(h, down) {
    const sc = this.scene, room = sc.room; this.s.ticks++; let hint = null;
    if (this.shrine && Math.abs(h.x - this.shrine.x) < 0.9 && h.y < this.shrine.y + 2 && h.y + h.ht > this.shrine.y) this.grant(this.shrine.a);
    for (const g of this.shutGates) {
      const [x0, y0, x1, y1] = g.box, cx = Math.max(0, Math.min(room.w, (x0 + x1) / 2)), cy = room.lid && room.lid[g.id] !== undefined ? room.lid[g.id] + 1 : Math.max(0, Math.min(room.h, (y0 + y1) / 2));
      if (Math.abs(h.x - cx) < 4 && Math.abs(h.y + 1 - cy) < 4) hint = [g.lock === 'lever' ? 'SEALED: OPENS FROM THE OTHER SIDE' : 'SEALED: NEEDS ' + this.pack.abilities[g.lock], HUE[g.lock]];
    }
    for (const [kind, bx, by] of room.objects) {
      if (Math.abs(h.x - bx) > 1 || Math.abs(h.y - by) > 1.5) continue;
      if (kind === 'bench' && !this.free) {
        const b = this.s.bench; if (sc.hp < this.hpMax || !b || b.room !== room.id) { sc.hp = this.hpMax; this.s.bench = { room: room.id, x: bx, y: by }; sc.cameras.main.flash(160, 120, 255, 210); sc.say([['RESTED', 3, '#9fffd8'], ['SHE COMES BACK HERE'], ], 1500); this.save(); }
      } else if (kind === 'bench') { if (sc.hp < this.hpMax) { sc.hp = this.hpMax; sc.cameras.main.flash(160, 120, 255, 210); } }
      else if (kind === 'shop' && !this.free) {
        const cost = PLATING[this.s.plating];
        if (cost === undefined) hint = ['NOTHING LEFT TO SELL', '#aab4c4'];
        else { hint = [`PLATING: +1 HEALTH FOR ${cost} - PRESS DOWN`, sc.loot.money >= cost ? '#e9c46a' : '#8a7a5a']; if (down && sc.loot.money >= cost) { sc.loot.money -= cost; this.s.plating++; sc.hp = this.hpMax; sc.cameras.main.flash(200, 233, 196, 106); sc.say([['PLATING FITTED', 3, '#e9c46a']], 1500); this.save(); } }
      }
    }
    this.hint = hint;
  }
  // A sealed door to a side room or a rail line: say why.
  door(g) { return this.locked(g) ? [g.lock === 'lever' ? 'THIS LINE OPENS FROM ITS FAR END' : 'SEALED: NEEDS ' + this.pack.abilities[g.lock], HUE[g.lock]] : null; }
  // She fell: back to the last bench (or the start), a quarter of what she carried gone.
  fell() { this.s.deaths++; const sc = this.scene, lost = Math.floor(sc.loot.money / 4); sc.loot.money -= lost; return { ...(this.s.bench || { room: this.pack.start }), lost }; }

  draw(time) {
    const g = this.g, room = this.scene.room, T = TILE, H = room.h, R = Math.round, num = c => parseInt(c.slice(1), 16), pulse = 0.6 + 0.4 * Math.sin(time / 260); g.clear();
    for (const q of this.shutGates || []) {
      const [x0, y0, x1, y1] = q.box, col = num(HUE[q.lock]);
      if (q.side === 'D') { g.fillStyle(col, 0.5 + 0.3 * pulse); for (let k = 0; k < 3; k++) g.fillRect(R(x0 * T) + 4, R((H - y0) * T) - 12 - k * 12, R((x1 - x0) * T) - 8, 3); continue; }
      const lid = room.lid && room.lid[q.id], vert = q.side === 'L' || q.side === 'R', x = q.side === 'L' ? 0 : q.side === 'R' ? room.w * T - 6 : x0 * T, y = q.side === 'T' ? 0 : q.side === 'B' ? (lid !== undefined ? (H - lid - 1) * T : H * T - 6) : (H - y1) * T, w = vert ? 6 : (x1 - x0) * T, hh = vert ? (y1 - y0) * T : 6;
      if (lid !== undefined) { g.fillStyle(0x05060a, 1); g.fillRect(x, y, w, T); }
      g.fillStyle(0x05060a, 0.85); g.fillRect(x, y, w, hh); g.fillStyle(col, 0.35 + 0.45 * pulse);
      if (vert) for (let k = 3; k < hh - 3; k += 9) g.fillRect(x + 1, y + k, 4, 5); else for (let k = 3; k < w - 3; k += 9) g.fillRect(x + k, y + 1, 5, 4);
      g.fillStyle(col, 0.12 * pulse); g.fillRect(x - (vert ? 10 : 0), y - (vert ? 0 : 10), w + (vert ? 20 : 0), hh + (vert ? 0 : 20));
    }
    if (this.shrine) {
      const col = num(HUE[this.shrine.a]), x = R(this.shrine.x * T), y = R((H - this.shrine.y) * T) - R(T * 1.5) + R(Math.sin(time / 380) * 3);
      g.fillStyle(col, 0.1 + 0.08 * pulse); g.fillCircle(x, y, 26); g.fillStyle(col, 0.22); g.fillCircle(x, y, 13);
      g.fillStyle(col, 1); g.fillTriangle(x - 7, y, x + 7, y, x, y - 10); g.fillTriangle(x - 7, y, x + 7, y, x, y + 10); g.fillStyle(0xffffff, 1); g.fillRect(x - 1, y - 4, 2, 8);
      g.fillStyle(col, 0.5); for (let k = 0; k < 3; k++) { const a = time / 500 + k * 2.1; g.fillRect(x + R(Math.cos(a) * 18), y + R(Math.sin(a) * 18), 2, 2); }
    }
  }
}
