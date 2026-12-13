// The enemies. One behaviour for each type on the roster (design/enemies.md); an enemy is its painted sheet
// (public/enemies, made by tools/enemy/prep.py) plus the behaviour its type names. Two enemies of one type share a
// behaviour and a frame layout, so a newly painted sheet needs no code.
// Positions are tiles, y up: the feet for ground enemies, the centre for fliers. Times are the game's 50 Hz ticks.
// Rules that hold for all of them:
//   - every attack is a warning pose first, held long enough to act on
//   - touching one hurts, unless it is hiding, asleep or the bounce target
//   - their shots are orange with a white core; hers are pink
import * as Phaser from 'phaser';
import { TILE, MOVE } from './config.js';
import { clear } from './grapple.js';
import { text, textWidth } from './world/font.js';

const DT = MOVE.DT, GRAV = 47.4, U = TILE / 22;
const sign = v => (v < 0 ? -1 : 1), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const BRAIN = {
  'Passive walker': 'walker', Climber: 'climber', Floater: 'floater', 'Air swooper': 'swooper', 'Air shooter': 'airShooter', 'Ground chaser': 'chaser',
  Lunger: 'lunger', 'Ground shooter': 'shooter', Ambusher: 'ambusher', Hopper: 'hopper', Turret: 'turret', Shielded: 'shielded', Exploder: 'exploder',
  Splitter: 'splitter', Spawner: 'spawner', Swarm: 'swarm', Lobber: 'lobber', Teleporter: 'teleporter', 'Bounce target': 'bounce', 'Dormant brute': 'brute',
};
const HARMLESS = new Set(['hide', 'sleep', 'away', 'split']);
// Kinds that go about their own business until they notice her: they patrol, start when they see her, then act.
const WATCHFUL = { chaser: 2.2, lunger: 1.7, shooter: 1.5, exploder: 2.4, splitter: 1.5, lobber: 1.3, shielded: 1.1, climber: 2, teleporter: 1.2, hopper: 0, swooper: 0, airShooter: 0 };
const ROAM = 10;                                   // how far from its post one wanders on its rounds, in tiles
const WARN = new Set(['warn', 'reach', 'rear', 'inhale', 'gape', 'windup', 'plant', 'unfold', 'crouch', 'charge', 'brace', 'swell', 'gulp', 'raise', 'wake']);     // the poses that say a blow is coming
const STRIKE = new Set(['puff', 'swipe', 'dive', 'fire', 'bite', 'thrust', 'shove', 'spit', 'strike', 'slam', 'dart', 'spring']);
const STILL = new Set(['turret', 'spawner', 'ambusher', 'brute', 'bounce', 'hopper', 'floater']);
// Which types suit which ground. run: a long flat floor. floor: ordinary footing. perch: a small ledge. air: open
// space. shaft: a narrow climb. pit: over spikes. guard: a few steps before a reward.
const FIT = {
  run: ['Ground chaser', 'Lunger', 'Shielded', 'Passive walker', 'Exploder', 'Dormant brute', 'Ground shooter', 'Splitter'],
  floor: ['Passive walker', 'Hopper', 'Ground shooter', 'Lobber', 'Ambusher', 'Splitter', 'Spawner', 'Climber', 'Swarm', 'Teleporter', 'Exploder'],
  perch: ['Turret', 'Ambusher', 'Hopper', 'Lobber', 'Spawner', 'Ground shooter'],
  air: ['Air swooper', 'Air shooter', 'Swarm', 'Floater', 'Teleporter'],
  shaft: ['Floater', 'Swarm', 'Bounce target', 'Air swooper'],
  pit: ['Bounce target'],
  guard: ['Dormant brute', 'Shielded', 'Ambusher', 'Turret', 'Lunger', 'Spawner', 'Ground chaser'],
};
const CAP = { Swarm: 2, Spawner: 1, 'Dormant brute': 1, Ambusher: 2, 'Bounce target': 2, Turret: 2 };      // the most of a type in one room
// A guard (a vault's, a gatehouse's warden, the core's) is one of these kinds from its place, half as big again
// and three times as hard to put down (its kind's health is taken as between 3 and 6 blows, so that the first warden
// is a fight and the last is not a wall).
const GUARDS = ['Ground chaser', 'Lunger', 'Shielded', 'Ground shooter', 'Lobber', 'Dormant brute', 'Hopper', 'Splitter', 'Passive walker'], BIG = 1.5, BIG_HP = 3;
// Kinds lent to places whose own roster is thin: on the ground (the first level has only its gnats otherwise) or in
// the air (nothing of the Trunkways' own flies, which left its shafts and open halls empty).
const LEND = { trunkways: ['glass_gnat', 'neon_vesper', 'ribbon_leech'], intake: ['spore_porter', 'spore_porter', 'springgut', 'rivet_rat', 'sump_pilgrim'], 'null-core': ['chrome_duelist', 'doorbreaker', 'patchwork_eel'], 'proving-stack': ['gutter_maw', 'ash_broker'], driftyard: ['springgut', 'traffic_witch'], fiberwood: ['hookstep'] };
const BLOOD = ['#e0213f', '#b0122e', '#ff4a5c', '#8c0d25'], STAIN = [0x8a0e26, 0x6d0a1e, 0xa3142e];
export const HEALTH = 5, INVULN = 65;              // the kit's: five health, 1.3 s safe after a hit

export function preloadEnemies(scene) {
  scene.load.json('enemies', 'enemies/manifest.json');
  scene.load.once('filecomplete-json-enemies', (key, type, m) => {
    for (const [slug, d] of Object.entries(m.enemies)) scene.load.spritesheet('en_' + slug, `enemies/${slug}.png`, { frameWidth: d.cw, frameHeight: d.ch });
  });
}

class Enemy {
  constructor(sys, slug, x, y, o = {}) {
    const d = sys.man[slug];
    Object.assign(this, { sys, slug, d, x, y, px: x, py: y, vx: 0, vy: 0, dir: o.dir || 1, small: !!o.small, parent: o.parent || null, air: d.air && !o.small, elite: !!o.elite, src: o.src });
    this.brain = o.small ? (d.type === 'Spawner' ? 'grub' : 'mite') : BRAIN[d.type];
    const k = o.small ? (d.type === 'Spawner' ? 0.22 : 0.36) : o.elite ? BIG : 1; this.k = o.elite ? BIG : 1;
    this.w = d.w * k; this.h = d.h * k; this.bw = this.w * 0.36; this.bh = this.h * 0.85;      // the body that hits and is hit
    this.pw = Math.min(this.bw, 0.45); this.ph = Math.min(this.bh, 1.5);                         // the body that meets walls
    // health: a card's "blows" are cuts of her sword (5 each); each depth of the world adds an eighth and each level of
    // overclock three tenths; the one-blow kinds stay one blow. A guard has four times its kind's.
    const hard = (1 + (sys.room.depth || 0) / 8) * (1 + 0.3 * sys.over);
    this.hp = o.small || (d.tough <= 1 && !o.elite) ? 1 : Math.round(o.elite ? Math.min(6, Math.max(3, d.tough)) * 5 * hard * BIG_HP : d.tough * 5 * hard); this.hpMax = this.hp; this.immortal = !d.tough && !o.elite;
    this.st = ''; this.t = 0; this.cd = 0; this.ai = 0; this.fr = 0; this.ft = 0; this.done = false;
    this.flash = 0; this.lastId = 0; this.dead = false; this.gone = false; this.hidden = false; this.atk = null; this.rot = 0; this.struck = false;
    this.home = [x, y]; this.ph0 = Math.random() * 6.28; this.n = sys.count++;
    this.aware = !(this.brain in WATCHFUL); this.notice = 0; this.lost = 0; this.wv = 0; this.kb = 0; this.stun = 0; this.sq = 0; this.rate = 1; this.idleT = rnd(40, 200); this.idleGo = true; this.look = this.dir; this.stride = 0; this.foot = 0;
    this.sprite = sys.scene.add.sprite(0, 0, 'en_' + slug, 0).setDepth(sys.depth).setScale(U);
    this.go(this[this.brain + 'Start'] ? this[this.brain + 'Start']() : 'idle');
  }

  // ---- shared parts ----------------------------------------------------------------------------------------------
  go(st) { this.st = st; this.t = 0; if (WARN.has(st)) this.sq = -0.14; else if (STRIKE.has(st)) this.sq = 0.2; if (WARN.has(st) || STRIKE.has(st)) this.look = this.dir; }
  play(i) { if (this.ai !== i) { this.ai = i; this.fr = 0; this.ft = 0; this.done = false; } }
  tick() {
    const a = this.d.anims[this.ai];
    if ((this.ft += this.ai === 0 && a.loop ? this.rate : 1) >= a.ticks[this.fr]) { this.ft = 0; if (this.fr < a.ticks.length - 1) this.fr++; else if (a.loop) this.fr = 0; else this.done = true; }
  }
  box() { return this.air ? { x0: this.x - this.bw, x1: this.x + this.bw, y0: this.y - this.bh / 2, y1: this.y + this.bh / 2 } : { x0: this.x - this.bw, x1: this.x + this.bw, y0: this.y, y1: this.y + this.bh }; }
  mid() { return this.air ? this.y : this.y + this.bh / 2; }
  front(reach, lo, hi) { const a = this.x, b = this.x + this.dir * reach; return { x0: Math.min(a, b), x1: Math.max(a, b), y0: this.y + lo, y1: this.y + hi }; }
  grounded() { return this.sys.room.boxHit(this.x - this.pw, this.y - 0.06, this.x + this.pw, this.y - 0.01); }
  // One step along the floor. 0: moved. 1: a wall. 2: a ledge, or something that would hurt it.
  // It gathers and loses speed over a few steps, so it does not start, stop or turn in one frame; a charge (`raw`) is instant.
  walk(v, raw) {
    if (!raw && Math.abs(v) <= 7) v = this.wv += clamp(v - this.wv, -0.5, 0.5); else this.wv = clamp(v, -7, 7);
    const r = this.sys.room, nx = this.x + v * DT, s = sign(v);
    if (!v) return 0;
    if (nx < 0.7 || nx > r.w - 0.7) { this.wv = 0; return 1; }                  // the room's edge is a wall to them
    if (r.boxHit(nx - this.pw, this.y + 0.05, nx + this.pw, this.y + this.ph) || !r.solid(Math.floor(nx + s * (this.pw + 0.1)), Math.floor(this.y - 0.5))) this.wv = 0;
    if (r.boxHit(nx - this.pw, this.y + 0.05, nx + this.pw, this.y + this.ph)) return 1;
    const fx = Math.floor(nx + s * (this.pw + 0.1)), fy = Math.floor(this.y - 0.5);
    if (!r.solid(fx, fy) || r.hazard(fx, fy + 1)) return 2;
    this.x = nx; return 0;
  }
  // Gravity. True when it is standing on something.
  fall() {
    const r = this.sys.room;
    if (this.vy <= 0 && this.grounded()) { this.vy = 0; return true; }
    this.vy = Math.max(-22, this.vy - GRAV * DT); const ny = this.y + this.vy * DT;
    if (this.vy < 0 && r.boxHit(this.x - this.pw, ny, this.x + this.pw, ny + 0.2)) { this.y = Math.floor(ny) + 1; this.vy = 0; return true; }
    if (this.vy > 0 && r.boxHit(this.x - this.pw, ny + this.ph - 0.2, this.x + this.pw, ny + this.ph)) { this.vy = 0; return false; }
    this.y = ny; if (this.y < -3) this.gone = true; return false;
  }
  drift(v) { const nx = this.x + v * DT; if (this.sys.room.boxHit(nx - this.pw, this.y + 0.05, nx + this.pw, this.y + this.ph)) { this.vx = -this.vx * 0.3; return false; } this.x = nx; return true; }
  fly(vx, vy) {
    const r = this.sys.room, nx = this.x + vx * DT, ny = this.y + vy * DT, q = 0.3;
    if (r.boxHit(nx - q, ny - q, nx + q, ny + q) || ny > r.h - 0.5 || ny < 0.5 || nx < 0.5 || nx > r.w - 0.5) return false;
    this.x = nx; this.y = ny; return true;
  }
  sees(h, range, tall = range * 0.5) { return Math.abs(h.dx) < range && Math.abs(h.dy) < tall && clear(this.sys.room, this.x, this.mid() + 0.2, h.x, h.cy); }
  face(h) { if (Math.abs(h.dx) > 0.3) this.dir = sign(h.dx); }

  // A blow or a bolt. Returns '' (missed), 'hit', 'kill' or 'block'.
  take(box) {
    if (this.dead || this.gone || this.hidden || !box || box.id === this.lastId) return '';
    const b = this.box();
    if (box.x1 < b.x0 || box.x0 > b.x1 || box.y1 < b.y0 || box.y0 > b.y1) return '';
    this.lastId = box.id; this.struck = true;
    if (this.brain === 'shielded' && box.m.name !== 'dive' && ((box.x0 + box.x1) / 2 - this.x) * this.dir > 0 && (box.y0 + box.y1) / 2 < this.y + this.bh) { this.flash = 2; return 'block'; }
    if (this.immortal) return 'hit';
    const dmg = (box.m.dmg || 1) + this.sys.edge; this.hp -= dmg; this.flash = 5;
    this.sys.wound(this, box.dir || 1, dmg, this.hp <= 0);
    this.sq = -0.22; this.aware = true;
    if (this.bw < 0.7 && !this.elite && this.st !== 'hide' && this.st !== 'sleep' && this.brain !== 'turret' && this.brain !== 'bounce') { this.kb = box.dir * 7; if (!WARN.has(this.st) && !STRIKE.has(this.st)) this.stun = 6; }       // light ones stagger and are pushed back
    if (this.hp <= 0) { this.die(box.dir); return 'kill'; }
    return 'hit';
  }
  hurt(n, dir) { if (this.dead || this.gone || this.immortal) return; this.hp -= n; this.flash = 5; if (this.hp <= 0) this.die(dir); }
  die(dir = 1) {
    const d = this.d, last = d.anims.length - 1;
    this.sys.burst(this.x, this.mid(), d.col, this.small ? 5 : 12);
    // what it was worth: charge, as orbs that fly to her. More from the tough, from the deep and under overclock
    const worth = this.small ? 0 : this.elite ? 10 + 3 * (this.sys.room.depth || 0) : Math.max(1, Math.round(d.tough / 2));
    if (worth) this.sys.spill(this.x, this.mid(), Math.round(worth * (1 + 0.25 * this.sys.over)));
    if (!this.small) this.sys.fell.push(this);
    if (this.brain === 'splitter') { this.go('split'); this.play(1); this.dead = true; return; }
    if (this.brain === 'grub' || this.brain === 'exploder' && this.st === 'boom') { this.gone = true; return; }
    this.dead = true; this.atk = null; this.go('dead'); this.play(last); this.vx = dir; this.sq = 0.3;      // held white for a moment, then it flies apart
  }
  deadStep() {
    if (this.st === 'split') {
      if (this.t > 10) { for (const k of [-1, 0, 1]) { const m = this.sys.add(this.slug, this.x + k * 0.5, this.y + 0.1, { small: true, dir: k || 1 }); m.vx = k * 3; m.vy = 6; } this.gone = true; }
      return;
    }
    this.flash = 2;
    if (this.t >= (this.small ? 2 : 5)) { this.sys.shatter(this, this.vx); this.gone = true; }
  }

  step(h) {
    this.px = this.x; this.py = this.y; this.atk = null; this.sq *= 0.82;
    if (this.flash > 0) this.flash--;
    if (this.dead) { this.t++; this.deadStep(); return; }
    h.dx = h.x - this.x; h.dy = h.cy - this.mid();
    if (Math.abs(this.kb) > 0.3) { if (this.air) this.fly(this.kb, 0); else this.walk(this.kb, true); this.kb *= 0.72; this.wv = 0; }
    if (this.stun > 0) { this.stun--; if (!this.air) this.fall(); this.struck = false; return; }      // staggered: its clock stops too
    this.t++; this.cd = Math.max(0, this.cd - 1);
    if (this.brain in WATCHFUL) this.watch(h);
    if (this.notice > 0) { this.notice--; if (this.brain !== 'shielded') this.face(h); if (!this.air) this.fall(); this.play(0); }
    else if (!this.aware) this.idle(h);
    else this[this.brain](h);
    this.struck = false;
    // it turns round over a few frames rather than flipping (a blow or a warning faces at once: see go)
    this.look += clamp(this.dir - this.look, -0.34, 0.34);
    const moved = Math.abs(this.x - this.px) / DT;                   // the walk cycle keeps time with the ground covered
    if (!this.air && !this.small && !this.rot && moved > 0.4 && this.vy === 0) {      // its stride: a bob in the body, and dust under the heavy ones
      const len = Math.max(0.7, this.w * 0.55), was = Math.floor(this.stride); this.stride += moved * DT / len; this.foot = Math.abs(Math.sin(this.stride * Math.PI));
      if (Math.floor(this.stride) !== was && (this.w >= 2.2 || moved > 5)) this.sys.puff(this.x - sign(this.x - this.px) * this.bw * 0.6, this.y);
    } else this.foot *= 0.7;
    this.rate = this.air || this.small || STILL.has(this.brain) || this.rot ? 1 : moved < 0.08 ? 0 : clamp(0.55 + moved / 3.2, 0.55, 2.2);
    if (!this.rate && this.ai === 0) { this.fr = 0; this.ft = 0; }
    this.tick();
  }

  // Noticing her: by sight, by being struck, or by her standing next to it. It starts, then its behaviour takes over.
  // Out of sight and far away for a few seconds, it gives up and goes back to its rounds.
  watch(h) {
    const near = Math.hypot(h.dx, h.dy) < 2.6, seen = this.struck || near || this.sees(h, this.air ? 13 : 12, this.air ? 10 : 5);
    if (!this.aware) { if (seen) { this.aware = true; this.notice = 16; this.lost = 0; this.sq = 0.22; this.wv = 0; this.sys.marks.push({ e: this, life: 26 }); } return; }
    if (seen || WARN.has(this.st) || STRIKE.has(this.st)) this.lost = 0;
    else if (++this.lost > 220 && Math.hypot(h.dx, h.dy) > 9) { this.aware = false; this.rot = 0; this.hidden = false; this.go(this[this.brain + 'Start'] ? this[this.brain + 'Start']() : 'idle'); this.home = this.air ? this.home : [this.x, this.y]; }
  }
  // On its rounds: a walk one way, a pause to look about, a walk back, never far from where it began.
  idle(h) {
    this.play(0); this.rot = 0;
    if (this.air) {                                  // fliers circle their post
      const a = this.t / 80 + this.ph0, tx = this.home[0] + 4.6 * Math.sin(a), ty = this.home[1] + 1.5 * Math.sin(a * 2);       // a wide figure of eight
      this.fly(clamp((tx - this.x) * 2, -3, 3), 0); this.fly(0, clamp((ty - this.y) * 2, -2, 2));
      if (Math.abs(tx - this.x) > 0.15) this.dir = sign(Math.cos(a));
      return;
    }
    const on = this.fall(), v = WATCHFUL[this.brain];
    if (this.brain === 'hopper') {                   // little hops on the spot, looking both ways
      if (!on) { this.play(this.vy > 0 ? 2 : 4); this.drift(this.vx); return; }
      this.vx = 0;
      if (--this.idleT <= 0) {                       // it hops its way to somewhere near its post, and then somewhere else
        if (this.wx === undefined || Math.abs(this.wx - this.x) < 1) this.wx = this.home[0] + rnd(-ROAM, ROAM) * 0.7;
        this.idleT = rnd(18, 55); this.dir = sign(this.wx - this.x);
        const r = this.sys.room, ok = [0.6, 1.2, 1.8, 2.4, 3].every(k => r.solid(Math.floor(this.x + this.dir * k), Math.floor(this.y - 0.5)) && !r.hazard(Math.floor(this.x + this.dir * k), Math.floor(this.y)) && !r.solid(Math.floor(this.x + this.dir * k), Math.floor(this.y + 0.5)) && !r.solid(Math.floor(this.x + this.dir * k), Math.floor(this.y + 1.5)));
        if (!ok) this.wx = undefined;
        this.vx = ok ? this.dir * rnd(2.4, 3.8) : 0; this.vy = ok ? rnd(6.5, 9) : rnd(4, 6); this.y += 0.02; this.sq = 0.2;
      }
      return;
    }
    if (!on) return;
    if (--this.idleT <= 0) { this.idleGo = !this.idleGo; this.idleT = this.idleGo ? rnd(150, 380) : rnd(25, 80); if (this.idleGo && Math.random() < 0.3) this.dir = -this.dir; }
    if (!this.idleGo) { this.walk(0); if (this.idleT === 30 && Math.random() < 0.5) this.dir = -this.dir; return; }
    if (Math.abs(this.x + this.dir * 0.5 - this.home[0]) > ROAM) this.dir = sign(this.home[0] - this.x);
    if (this.walk(this.dir * v)) { this.dir = -this.dir; this.idleT = Math.min(this.idleT, 20); }
  }

  // ---- the twenty behaviours ---------------------------------------------------------------------------------------
  // Passive walker: patrols; bristles when she is close, then puffs (or swings) once.
  walkerStart() { return 'walk'; }
  walker(h) {
    const near = Math.abs(h.dx) < 2.4 && Math.abs(h.dy) < 1.6, all = this.slug === 'spore_porter';
    if (this.st === 'walk') { this.play(0); if (this.fall() && this.walk(this.dir * 1.6)) this.dir = -this.dir; if (near && !this.cd) { this.face(h); this.go('warn'); } }
    else if (this.st === 'warn') { this.play(1); if (this.t > 26) { this.go('puff'); if (all) this.sys.cloud(this.x, this.y + this.bh, this.d.col); } }
    else { this.play(2); this.atk = all ? { x0: this.x - 1.7, x1: this.x + 1.7, y0: this.y, y1: this.y + 2.4 } : this.front(2.1, 0.2, 1.5); if (this.t > 20) { this.go('walk'); this.cd = 70; } }
  }

  // Climber: walks at her and is not stopped by walls or ledges: it climbs them. Swipes in reach.
  climberStart() { return 'walk'; }
  climber(h) {
    const r = this.sys.room, keen = Math.abs(h.dx) < 13 && Math.abs(h.dy) < 9;
    if (this.st === 'walk') {
      this.play(0); this.rot = 0;
      if (!this.fall()) return;
      if (keen && Math.abs(h.dx) > 0.6) this.dir = sign(h.dx);
      if (Math.abs(h.dx) < 1.9 && Math.abs(h.dy) < 1.3 && !this.cd) { this.face(h); this.go('reach'); return; }
      if (keen && Math.abs(h.dx) < 0.6) return;
      const w = this.walk(this.dir * 2.4);
      if (w === 1) { this.go('up'); this.y0 = this.y; } else if (w === 2) { if (keen && h.dy < -1) { this.x += this.dir * (this.pw * 2 + 0.25); this.go('down'); } else if (!keen) this.dir = -this.dir; }
    } else if (this.st === 'up') {
      this.play(0); this.rot = -this.dir;
      const ahead = (y) => r.boxHit(this.x + this.dir * (this.pw + 0.05), y + 0.05, this.x + this.dir * (this.pw + 0.3), y + 0.5);
      if (!ahead(this.y)) { this.x += this.dir * 0.35; this.y = Math.ceil(this.y - 0.02); this.go('walk'); return; }
      if (r.boxHit(this.x - this.pw, this.y + this.ph, this.x + this.pw, this.y + this.ph + 0.2) || this.y - this.y0 > 9) { this.dir = -this.dir; this.go('walk'); this.cd = 20; return; }
      this.y += 2.4 * DT;
    } else if (this.st === 'down') {
      this.play(0); this.rot = this.dir;
      if (r.boxHit(this.x - this.pw, this.y - 0.1, this.x + this.pw, this.y) || this.t > 400) { this.y = Math.ceil(this.y - 0.1); this.go('walk'); return; }
      if (r.boxHit(this.x - this.pw, this.y, this.x + this.pw, this.y + this.ph)) { this.go('walk'); return; }
      this.y -= 2.6 * DT;
    } else if (this.st === 'reach') { this.play(1); if (this.t > 10) this.go('swipe'); }
    else { this.play(2); if (this.t <= 5) this.atk = this.front(2.1, 0.2, 1.6); if (this.t > 14) { this.go('walk'); this.cd = 45; } }
  }

  // Floater: drifts back and forth on its own path and takes no notice of her.
  floaterStart() {
    const r = this.sys.room; let a = 0;
    while (a < 5 && !r.boxHit(this.x - a - 1.2, this.y - 0.8, this.x + a + 1.2, this.y + 0.8)) a += 0.5;
    this.amp = a; this.pd = 1; return 'drift';
  }
  floater(h) {
    if (this.struck) this.go('struck');
    if (this.st === 'struck') { this.play(2); if (this.t > 8) this.go('drift'); }
    else this.play(Math.hypot(h.dx, h.dy) < 2.8 ? 1 : 0);
    this.ph0 += 0.011 * this.pd;
    const tx = this.home[0] + this.amp * Math.sin(this.ph0), ty = this.home[1] + 0.7 * Math.sin(this.ph0 * 2.3);
    if (!this.fly((tx - this.x) / DT, (ty - this.y) / DT)) this.pd = -this.pd;
    if (Math.abs(tx - this.px) > 0.003) this.dir = sign(tx - this.px);
  }

  // Air swooper: keeps above her, rears, dives along a line and climbs away.
  swooperStart() { return 'hover'; }
  swooper(h) {
    const keen = Math.abs(h.dx) < 14 && Math.abs(h.dy) < 11;
    if (this.st === 'hover') {
      this.play(0);
      const ty = keen ? Math.max(this.home[1], h.y + 5) : this.home[1], tx = keen ? h.x - sign(h.dx) * 2.5 : this.home[0] + 2 * Math.sin(this.t / 70 + this.ph0);
      this.fly(clamp((tx - this.x) * 2, -3.5, 3.5), 0); this.fly(0, clamp((ty - this.y) * 2, -3, 3) + 0.5 * Math.sin(this.t / 9));
      if (keen) this.face(h);
      if (keen && !this.cd && Math.abs(h.dx) < 6 && h.dy < -1.5 && h.dy > -10 && this.sees(h, 12, 12)) this.go('rear');
    } else if (this.st === 'rear') {
      this.play(1); this.face(h);
      if (this.t > 20) { const d = Math.hypot(h.dx, h.dy) || 1; this.vx = h.dx / d * 15; this.vy = h.dy / d * 15; this.ty = h.cy - 0.2; this.go('dive'); }
    } else if (this.st === 'dive') {
      this.play(2); this.dir = sign(this.vx);
      if (!this.fly(this.vx, this.vy) || this.y < this.ty || this.t > 45) this.go('climb');
    } else {
      this.play(3);
      const up = this.fly(0, 6.5); this.fly(this.dir * 4, 0);
      if (!up || this.y >= Math.max(this.home[1], h.y + 4.5) || this.t > 90) { this.go('hover'); this.cd = 70; }
    }
  }

  // Air shooter: hangs off at a distance, takes a breath, fires one shot at where she is.
  airShooterStart() { return 'hover'; }
  airShooter(h) {
    const keen = Math.abs(h.dx) < 14 && Math.abs(h.dy) < 9, fast = this.slug !== 'choir_imp';
    if (this.st === 'hover') {
      this.play(0);
      const tx = keen ? h.x - sign(h.dx) * 7 : this.home[0], ty = keen ? h.y + 3.4 : this.home[1];
      this.fly(clamp((tx - this.x) * 1.5, -2.2, 2.2), 0); this.fly(0, clamp((ty - this.y) * 1.5, -2, 2) + 0.4 * Math.sin(this.t / 11 + this.ph0));
      if (keen) this.face(h);
      if (keen && !this.cd && this.sees(h, 12, 9)) this.go('inhale');
    } else if (this.st === 'inhale') { this.play(1); this.face(h); if (this.t > 16) this.go('fire'); }
    else {
      this.play(2);
      if (this.t === 1) { const d = Math.hypot(h.dx, h.dy) || 1, v = fast ? 17 : 8; this.sys.shoot(this.x + this.dir * this.bw, this.y, h.dx / d * v, h.dy / d * v, { r: fast ? 0.14 : 0.3 }); }
      if (this.t > 12) { this.go('hover'); this.cd = 110; }
    }
  }

  // Ground chaser: wanders, runs her down when it sees her, stops at ledges, gapes, bites.
  chaserStart() { return 'roam'; }
  chaser(h) {
    const on = this.fall();
    if (this.st === 'roam') { this.play(0); if (on && this.walk(this.dir * 1.4)) this.dir = -this.dir; if (this.sees(h, 10, 2.5) || this.struck) this.go('chase'); }
    else if (this.st === 'chase') {
      this.play(0); this.face(h);
      if (on && Math.abs(h.dx) > 0.8) this.walk(this.dir * 6.5);
      if (Math.abs(h.dx) < 2.4 && Math.abs(h.dy) < 1.6 && !this.cd) this.go('gape');
      if (Math.abs(h.dx) > 17) this.go('roam');
    } else if (this.st === 'gape') { this.play(1); if (this.t > 14) this.go('bite'); }
    else { this.play(2); if (this.t <= 6 && on) this.walk(this.dir * 11); if (this.t <= 8) this.atk = this.front(this.bw + 0.9, 0, 1.4); if (this.t > 18) { this.go('chase'); this.cd = 35; } }
  }

  // Lunger: keeps her at arm's length, winds up, thrusts a long way, and is open after.
  lungerStart() { return 'step'; }
  lunger(h) {
    const on = this.fall(), keen = Math.abs(h.dx) < 12 && Math.abs(h.dy) < 3;
    if (this.st === 'step') {
      this.play(0);
      if (keen) { this.face(h); const want = 2.9 + 0.8 * Math.sin(this.t / 22 + this.ph0); if (on) { if (Math.abs(h.dx) > want + 0.3) this.walk(this.dir * 2.4); else if (Math.abs(h.dx) < want - 0.3) this.walk(-this.dir * 1.8); else this.walk(0); } if (Math.abs(h.dx) < 4.4 && Math.abs(h.dy) < 1.5 && !this.cd) this.go('windup'); }
      else { this.fr = 0; this.ft = 0; }
    } else if (this.st === 'windup') { this.play(1); if (this.t > 12) this.go('thrust'); }
    else if (this.st === 'thrust') { this.play(2); if (this.t <= 5 && on) this.walk(this.dir * 14); this.atk = this.front(2.4, 0.5, 1.4); if (this.t > 13) this.go('recover'); }
    else { this.play(3); if (this.t > 24) { this.go('step'); this.cd = 30; } }
  }

  // Ground shooter: finds its range, plants its feet, fires level. The planting is the warning.
  shooterStart() { return 'walk'; }
  shooter(h) {
    const on = this.fall(), keen = Math.abs(h.dx) < 14 && Math.abs(h.dy) < 4, burst = this.slug !== 'ash_broker';
    if (this.st === 'walk') {
      this.play(0);
      if (!keen) { this.fr = 0; this.ft = 0; return; }
      this.face(h);
      const want = 7 + 2 * Math.sin(this.t / 45 + this.ph0);                    // it keeps shifting its ground
      if (on) { if (Math.abs(h.dx) > want + 0.5) this.walk(this.dir * 2); else if (Math.abs(h.dx) < want - 0.5) this.walk(-this.dir * 2); else this.walk(0); }
      if (Math.abs(h.dx) > 1.5 && Math.abs(h.dx) < 11.5 && Math.abs(h.dy) < 1.6 && !this.cd && this.sees(h, 12)) this.go('plant');
    } else if (this.st === 'plant') { this.play(1); if (this.t > (burst ? 22 : 14)) this.go('fire'); }
    else if (this.st === 'fire') {
      this.play(2);
      if (this.t === 1 || burst && (this.t === 7 || this.t === 13)) this.sys.shoot(this.x + this.dir * (this.bw + 0.3), this.y + this.h * 0.52, this.dir * (burst ? 15 : 20), 0, { r: 0.18 });
      if (this.t > (burst ? 20 : 11)) this.go('settle');
    } else { this.play(3); if (this.t > 8) { this.go('walk'); this.cd = 75; } }
  }

  // Ambusher: a piece of furniture until she is close. Then it bites, and shuffles after her.
  ambusherStart() { return 'hide'; }
  ambusher(h) {
    const on = this.fall();
    if (this.st === 'hide') { this.play(0); if (Math.abs(h.dx) < 2.3 && Math.abs(h.dy) < 2 || this.struck) { this.face(h); this.go('unfold'); } }
    else if (this.st === 'unfold') { this.play(1); if (this.t > 10) this.go('bite'); }
    else if (this.st === 'bite') {
      this.play(2);
      if (this.fr === 1 && this.t <= 20) { this.atk = this.front(1.9, 0, 1.7); if (this.t <= 12 && on) this.walk(this.dir * 8); }
      if (this.t > 28) { this.go('shuffle'); this.cd = 45; }
    } else { this.play(3); this.face(h); if (on && Math.abs(h.dx) > 0.8) this.walk(this.dir * 1.6); if (Math.abs(h.dx) < 1.9 && Math.abs(h.dy) < 1.6 && !this.cd) this.go('bite'); }
  }

  // Hopper: sits, crouches, jumps at her in an arc, lands, sits.
  hopperStart() { this.wait = rnd(30, 60); return 'sit'; }
  hopper(h) {
    if (this.st === 'sit') { this.play(0); this.fall(); const near = Math.abs(h.dx) < 14 && Math.abs(h.dy) < 8; if (near) this.face(h); if (this.t > this.wait && near) this.go('crouch'); else if (!near && this.t > 90) { this.aware = false; this.idleT = 10; } }
    else if (this.st === 'crouch') { this.play(1); if (this.t > 10) { this.vy = 15; this.vx = sign(h.dx) * clamp(Math.abs(h.dx) * 1.1, 2, 7); this.y += 0.02; this.go('air'); this.sq = 0.28; } }
    else if (this.st === 'air') {
      this.play(this.vy > 5 ? 2 : this.vy < -5 ? 4 : 3); this.drift(this.vx);
      if (this.fall() && this.t > 2) { this.go('land'); this.sq = -0.3; if (this.slug !== 'springgut') this.sys.sparks(this.x, this.y); }
    } else { this.play(5); if (this.t <= 4 && this.slug !== 'springgut') this.atk = { x0: this.x - 1.2, x1: this.x + 1.2, y0: this.y, y1: this.y + 0.9 }; if (this.t > 8) { this.wait = rnd(30, 60); this.go('sit'); } }
  }

  // Turret: never moves. Charges, fires along a level line, vents. The room is built round its beat.
  turretStart() { return 'idle'; }
  turret(h) {
    this.fall();
    const beam = this.slug !== 'pipe_organ';
    if (this.st === 'idle') { this.play(0); if (this.t > 70 && Math.abs(h.dx) < 24 && Math.abs(h.dy) < 12) { this.face(h); this.go('charge'); } }
    else if (this.st === 'charge') { this.play(1); if (this.t > 16) this.go('fire'); }
    else if (this.st === 'fire') {
      this.play(2);
      if (this.t === 1) this.sys.shoot(this.x + this.dir * (this.bw + 0.4), this.y + (beam ? this.h * 0.42 : 1.1), this.dir * (beam ? 30 : 12), 0, { r: beam ? 0.16 : 0.3, long: beam });
      if (this.t > 5) this.go('vent');
    } else { this.play(3); if (this.t > 16) this.go('idle'); }
  }

  // Shielded: walks at her behind something. Blows from the front ring off it. Slow to turn.
  shieldedStart() { this.turn = 0; return 'walk'; }
  shielded(h) {
    const on = this.fall();
    if (this.st === 'walk') {
      this.play(0);
      if (Math.abs(h.dx) < 13 && Math.abs(h.dy) < 4) {
        if (sign(h.dx) !== this.dir && Math.abs(h.dx) > 0.4) { if (++this.turn > 32) { this.dir = -this.dir; this.turn = 0; } } else this.turn = 0;
        if (on && !this.turn) this.walk(this.dir * 1.3);
        if (h.dx * this.dir > 0 && Math.abs(h.dx) < 2.1 && Math.abs(h.dy) < 1.6 && !this.cd) this.go('brace');
      } else if (on && this.walk(this.dir * 1.1)) this.dir = -this.dir;
    } else if (this.st === 'brace') { this.play(1); if (this.t > 10) this.go('shove'); }
    else { this.play(2); if (this.t <= 4 && on) this.walk(this.dir * 9); if (this.t <= 8) this.atk = this.front(this.bw + 0.8, 0, 1.9); if (this.t > 14) { this.go('walk'); this.cd = 45; } }
  }

  // Exploder: runs straight at her, swells in three steps, bursts. A blow first kills it with no blast.
  exploderStart() { return 'idle'; }
  exploder(h) {
    const on = this.fall();
    if (this.st === 'idle') { this.play(0); this.fr = 0; this.ft = 0; if (this.sees(h, 11, 4)) this.go('run'); }
    else if (this.st === 'run') { this.play(0); this.face(h); if (on) this.walk(this.dir * 8); if (Math.abs(h.dx) < 1.5 && Math.abs(h.dy) < 1.8) this.go('swell'); }
    else { this.play(1); if (this.t >= 24) { this.st = 'boom'; this.sys.blast(this.x, this.y + this.bh / 2, 2.4, this); this.gone = true; } }
  }

  // Splitter: slides at her. Killed, it comes apart into three small ones.
  splitterStart() { return 'ooze'; }
  splitter(h) {
    this.play(0);
    const keen = Math.abs(h.dx) < 11 && Math.abs(h.dy) < 4;
    if (keen) this.face(h);
    if (this.fall() && (!keen || Math.abs(h.dx) > 0.6) && this.walk(this.dir * 1.5) && !keen) this.dir = -this.dir;
  }
  miteStart() { this.wait = rnd(5, 25); return 'hop'; }
  mite(h) {
    this.play(2);
    if (this.fall()) { if (this.t > this.wait) { this.dir = Math.abs(h.dx) < 10 ? sign(h.dx) : -this.dir; this.vx = this.dir * rnd(2.5, 4); this.vy = rnd(5.5, 8); this.y += 0.02; this.wait = rnd(8, 26); this.t = 0; } else this.vx = 0; }
    else this.drift(this.vx);
  }

  // Spawner: barely moves. Pushes out a small one every few seconds, four at most.
  spawnerStart() { return 'pulse'; }
  spawner(h) {
    this.fall();
    if (this.st === 'pulse') {
      this.play(0); if (this.t < 5) this.face(h);
      if (this.t > 170 && Math.abs(h.dx) < 16 && Math.abs(h.dy) < 8 && this.sys.list.filter(k => k.parent === this && !k.gone).length < 4) this.go('birth');
    } else { this.play(1); if (this.t === 12) this.sys.add(this.slug, this.x + this.dir * this.bw * 0.9, this.y + 0.05, { small: true, parent: this, dir: this.dir }); if (this.t > 16) this.go('pulse'); }
  }
  grub(h) { this.play(2); if (this.fall()) { if (Math.abs(h.dx) < 14) this.face(h); if (Math.abs(h.dx) > 0.3 && this.walk(this.dir * 2.4) === 1) this.dir = -this.dir; } }

  // Swarm: small and weak, in a pack. Each closes on her and darts (in the air) or springs (on the floor).
  swarmStart() { this.cd = rnd(20, 90); this.wait = rnd(4, 20); return 'go'; }
  swarm(h) {
    const keen = Math.abs(h.dx) < 14 && Math.abs(h.dy) < 9;
    if (this.air) {
      if (this.st === 'go') {
        this.play(0);
        const a = this.t / 40 + this.ph0, tx = (keen ? h.x : this.home[0]) + 1.6 * Math.cos(a), ty = (keen ? h.cy + 1.7 : this.home[1]) + 0.8 * Math.sin(a * 1.3), d = Math.hypot(tx - this.x, ty - this.y) || 1, v = Math.min(3.4, d * 3);
        this.fly((tx - this.x) / d * v, 0); this.fly(0, (ty - this.y) / d * v);
        if (Math.abs(tx - this.x) > 0.2) this.dir = sign(tx - this.x);
        if (keen && !this.cd && Math.hypot(h.dx, h.dy) < 3.4) { const q = Math.hypot(h.dx, h.dy) || 1; this.vx = h.dx / q * 10; this.vy = h.dy / q * 10; this.dir = sign(this.vx); this.go('dart'); }
      } else { this.play(1); if (this.t > 3 && !this.fly(this.vx, this.vy) || this.t > 14) { this.go('go'); this.cd = rnd(70, 120); } }
    } else {
      const on = this.fall();
      if (!on) this.drift(this.vx);
      if (this.st === 'go') {
        this.play(0);
        if (on) { this.vx = 0; if (keen && !this.cd && Math.abs(h.dx) < 3.4 && Math.abs(h.dy) < 2) { this.face(h); this.go('spring'); } else if (this.t > this.wait) { this.dir = keen ? sign(h.dx + rnd(-1.5, 1.5)) : sign(this.home[0] - this.x + rnd(-5, 5)); this.vx = this.dir * rnd(2.5, 4.2); this.vy = rnd(5, 7.5); this.y += 0.02; this.wait = rnd(4, 18); this.t = 0; } }
      } else { this.play(1); if (this.t === 4) { this.vy = 8.5; this.vx = this.dir * 8.5; this.y += 0.02; } if (this.t > 8 && on) { this.go('go'); this.cd = rnd(80, 130); } }
    }
  }

  // Lobber: keeps away and throws in a high arc that comes down where she is.
  lobberStart() { return 'waddle'; }
  lobber(h) {
    const on = this.fall(), keen = Math.abs(h.dx) < 13 && Math.abs(h.dy) < 7;
    if (this.st === 'waddle') {
      this.play(0);
      if (!keen) { if (on && this.walk(this.dir * 1.3)) this.dir = -this.dir; return; }
      this.face(h);
      const want = 6.5 + 1.8 * Math.sin(this.t / 50 + this.ph0);
      if (on) { if (Math.abs(h.dx) < want - 0.5) this.walk(-this.dir * 1.5); else if (Math.abs(h.dx) > want + 0.5) this.walk(this.dir * 1.5); else this.walk(0); }
      if (Math.abs(h.dx) > 2.5 && !this.cd) this.go('gulp');
    } else if (this.st === 'gulp') { this.play(1); if (this.t > 16) this.go('spit'); }
    else {
      this.play(2);
      if (this.t === 1) { const sx = this.x + this.dir * this.bw * 0.6, sy = this.y + this.bh, T = 1.05, g = 30; this.sys.shoot(sx, sy, (h.x - sx) / T, (h.cy - sy) / T + 0.5 * g * T, { r: 0.3, g, glob: true }); }
      if (this.t > 12) { this.go('waddle'); this.cd = 95; }
    }
  }

  // Teleporter: folds away, appears somewhere else, strikes (or throws), and is open just after.
  teleporterStart() { return 'float'; }
  teleporter(h) {
    const r = this.sys.room;
    if (!this.air) this.fall();
    if (this.st === 'float') { this.play(0); this.face(h); if (this.air) this.fly(0, 0.4 * Math.sin(this.t / 12)); if (this.t > 80 && Math.abs(h.dx) < 14 && Math.abs(h.dy) < 8) this.go('vanish'); }
    else if (this.st === 'vanish') { this.play(1); if (this.t > 8) { this.hidden = true; this.go('away'); } }
    else if (this.st === 'away') {
      if (this.t < 14) return;
      let spot = null;
      if (this.air) { for (const s of Math.random() < 0.5 ? [1, -1] : [-1, 1]) { const x = h.x + s * 2.5, y = h.y + 1.3; if (!spot && !r.boxHit(x - 0.5, y - 1, x + 0.5, y + 1)) spot = [x, y]; } }
      else for (const d of [7, 6, 8, 5, 9]) for (const s of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
        if (spot) break;
        const x = Math.floor(h.x + s * d) + 0.5;
        for (let y = Math.floor(h.y) + 3; y >= Math.floor(h.y) - 4 && !spot; y--) if (r.solid(Math.floor(x), y - 1) && !r.hazard(Math.floor(x), y) && !r.boxHit(x - 0.4, y, x + 0.4, y + 2) && clear(r, x, y + 1.2, h.x, h.cy)) spot = [x, y];
      }
      if (spot) { [this.x, this.y] = spot; this.px = this.x; this.py = this.y; }
      this.face(h); this.hidden = false; this.go('appear');
    } else if (this.st === 'appear') { this.ai = 1; this.fr = this.t <= 4 ? 1 : 0; this.ft = 0; this.done = false; if (this.t > 8) this.go('raise'); }
    else if (this.st === 'raise') { this.play(2); this.face(h); if (this.t > 18) this.go('strike'); }
    else {
      this.play(3);
      if (this.air) { if (this.t <= 6) this.atk = { x0: Math.min(this.x, this.x + this.dir * 2.5), x1: Math.max(this.x, this.x + this.dir * 2.5), y0: this.y - 1.1, y1: this.y + 0.9 }; }
      else if (this.t === 1) { const sy = this.y + this.h * 0.8, d = Math.hypot(h.dx, h.cy - sy) || 1; this.sys.shoot(this.x + this.dir * 0.5, sy, h.dx / d * 15, (h.cy - sy) / d * 15, { r: 0.16 }); }
      if (this.t > 30) this.go('float');
    }
  }

  // Bounce target: harmless. Struck from above it throws her up and gives back her dash and second jump.
  bounceStart() { return 'bob'; }
  bounce() {
    if (this.struck) { this.go('squash'); this.sink = -0.35; }
    if (this.st === 'squash') { this.play(1); if (this.t > 7) this.go('rebound'); }
    else if (this.st === 'rebound') { this.play(2); if (this.t > 16) this.go('bob'); }
    else this.play(0);
    this.sink = (this.sink || 0) * 0.9;
    this.y = this.home[1] + 0.18 * Math.sin(this.t / 22 + this.ph0) + this.sink; this.x = this.home[0];
  }

  // Dormant brute: asleep until struck (the bull also wakes when she comes close). Then it comes for her and slams.
  bruteStart() { return 'sleep'; }
  brute(h) {
    const on = this.fall(), bull = this.slug !== 'kiln_sleeper';
    if (this.st === 'sleep') { this.play(0); if (this.struck || bull && Math.abs(h.dx) < 3 && Math.abs(h.dy) < 2) { this.face(h); this.go('wake'); } }
    else if (this.st === 'wake') { this.play(1); if (this.t > 16) this.go('walk'); }
    else if (this.st === 'walk') {
      this.play(2); if (!bull || this.t % 40 === 1) this.face(h);
      if (on && Math.abs(h.dx) > 0.8) this.walk(this.dir * (bull ? 5.5 : 2));
      if (Math.abs(h.dx) < 2.5 && Math.abs(h.dy) < 2 && !this.cd) { this.face(h); this.go('rear'); }
    } else if (this.st === 'rear') { this.play(3); if (this.t > 14) this.go('slam'); }
    else { this.play(4); if (this.t === 1) this.sys.quake(this.x + this.dir * 1.3, this.y, 3.4); if (this.t <= 4) this.atk = this.front(2.6, 0, 1.8); if (this.t > 18) { this.go('walk'); this.cd = 50; } }
  }
}

// Everything hostile in the room she is in: the enemies, their shots, and the sparks they throw.
export class Enemies {
  constructor(scene) {
    this.scene = scene; this.man = scene.cache.json.get('enemies').enemies; this.list = []; this.shots = []; this.bits = []; this.rings = []; this.chunks = []; this.marks = []; this.drops = []; this.decals = []; this.nums = []; this.orbs = []; this.count = 0; this.depth = 104; this.bounty = 0; this.fell = []; this.edge = 0; this.over = 0;
    this.goreTextures();
    this.g = scene.add.graphics().setDepth(152);
    this.pools = {};
    for (const [slug, d] of Object.entries(this.man)) { (this.pools[d.home] ||= []).push(slug, slug, slug); for (const z of d.also) (this.pools[z] ||= []).push(slug); }
    for (const z in LEND) for (const slug of LEND[z]) if (this.man[slug]) (this.pools[z] ||= []).push(slug);
  }

  // The pictures a splash leaves: four blots for a wall, two flat ones for a floor. White, tinted when used.
  goreTextures() {
    const tx = this.scene.textures; if (tx.exists('gore_0')) return;
    let s = 77; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let k = 0; k < 6; k++) {
      const flat = k > 3, w = flat ? 44 : 56, h = flat ? 10 : 56, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#ffffff';
      const dot = (x, y, rad) => { for (let yy = -rad; yy <= rad; yy += 2) { const d = Math.round(Math.sqrt(Math.max(0, rad * rad - yy * yy)) * (flat ? 2.2 : 1) / 2) * 2; g.fillRect(Math.round(x - d), Math.round(y + yy), d * 2, 2); } };
      if (flat) { dot(w / 2, 6, 4); for (let i = 0; i < 7; i++) dot(4 + r() * (w - 8), 6 + r() * 2, 1 + r() * 2); }
      else { dot(w / 2, h / 2, 7 + r() * 4); for (let i = 0; i < 5; i++) dot(w / 2 + (r() - 0.5) * 16, h / 2 + (r() - 0.5) * 16, 4 + r() * 4);
        for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 12 + r() * 15; dot(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, 1 + r() * 2.2); }
        for (let i = 0; i < 3; i++) { const x = w / 2 + (r() - 0.5) * 18, len = 8 + r() * 14; g.fillRect(Math.round(x / 2) * 2, h / 2, 2, len); } }      // runs
      tx.addCanvas('gore_' + k, cv);
    }
  }
  walled() { return !!this.scene.wall && this.scene.wall.visible; }
  // A blot left behind. On the wall of an enclosed room it sits behind the ground; on the ground it sits on top.
  stain(x, y, size, floor) {
    const k = floor ? 4 + (Math.random() * 2 | 0) : (Math.random() * 4 | 0), T = TILE;
    const im = this.scene.add.image(Math.round(x * T), Math.round((this.room.h - y) * T), 'gore_' + k).setDepth(floor ? 11 : 4).setTint(STAIN[Math.random() * 3 | 0]).setAlpha(floor ? 0.95 : 0.82)
      .setScale(U * size * (Math.random() < 0.5 ? -1 : 1), U * size * (floor ? 1 : 0.8 + Math.random() * 0.4)).setAngle(floor ? 0 : (Math.random() * 4 | 0) * 90);
    this.decals.push(im); if (this.decals.length > 240) this.decals.shift().destroy();
  }
  // A blow lands: blood thrown the way it went, a blot on the wall behind, sparks in the enemy's colour, and the number.
  wound(e, dir, dmg, kill) {
    const x = e.x, y = e.mid(), n = Math.min(46, (kill ? 26 : 8) + dmg * 2);
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + rnd(-0.95, 0.95) * (kill ? 1.6 : 1) - 0.1, v = rnd(3, 15) * (kill ? 1.15 : 1);
      this.drops.push({ x: x + rnd(-0.2, 0.2), y: y + rnd(-0.4, 0.4), vx: Math.cos(a) * v, vy: Math.sin(a) * v + rnd(2, 6), s: 2 + (Math.random() * 3 | 0), life: rnd(30, 70) | 0, age: 0, col: BLOOD[Math.random() * 4 | 0], stick: rnd(4, 16) | 0 });
    }
    if (this.walled()) { this.stain(x + dir * rnd(0.4, 1.4), y + rnd(-0.3, 0.5), kill ? rnd(1.5, 2.2) : rnd(0.7, 1.2)); if (kill) this.stain(x + dir * rnd(1.6, 3), y + rnd(-0.5, 0.8), rnd(1, 1.6)); }
    this.sparks2(x - dir * 0.2, y, dir, e.d.col);
    this.nums.push({ x: x + rnd(-0.3, 0.3), y: e.air ? e.y + e.bh / 2 + 0.3 : e.y + e.bh + 0.3, vy: 3.2, life: 34, key: this.numTex(String(dmg), kill), big: kill });
    if (this.drops.length > 520) this.drops.splice(0, this.drops.length - 520);
  }
  sparks2(x, y, dir, col) { for (let i = 0; i < 7; i++) { const a = (dir > 0 ? 0 : Math.PI) + rnd(-1.2, 1.2); this.bits.push({ x, y, vx: Math.cos(a) * rnd(6, 14), vy: Math.sin(a) * rnd(6, 14) + 2, life: rnd(6, 12), col: i % 2 ? col : '#ffffff', s: 2 }); } this.rings.push({ x, y, r0: 0.15, r1: 0.8, life: 5, max: 5, white: true }); }
  numTex(str, big) {
    const key = 'num_' + str + (big ? 'k' : ''), tx = this.scene.textures; if (tx.exists(key)) return key;
    const sc = big ? 2 : 1, cv = document.createElement('canvas'); cv.width = textWidth(str, sc) + 2 * sc; cv.height = 5 * sc + 2 * sc; const g = cv.getContext('2d');
    for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) text(g, str, ox * sc, oy * sc, sc, '#1a0508'); text(g, str, sc, sc, sc, big ? '#ffe14d' : '#ffffff');
    tx.addCanvas(key, cv); return key;
  }
  // What a kill is worth, as glowing orbs: they pop out, bounce, then fly to her and are counted when they arrive.
  spill(x, y, worth) { const n = Math.min(8, Math.max(1, Math.round(worth / 2))); for (let i = 0; i < n; i++) this.orbs.push({ x, y, vx: rnd(-5, 5), vy: rnd(5, 11), t: 0, val: i ? Math.floor(worth / n) : worth - Math.floor(worth / n) * (n - 1), ph: Math.random() * 6 }); }
  clear() { for (const d of this.decals) d.destroy(); for (const n of this.nums) n.im && n.im.destroy(); for (const o of this.orbs) this.bounty += o.val; this.decals = []; this.nums = []; this.drops = []; this.orbs = [];
    for (const e of this.list) e.sprite.destroy(); for (const c of this.chunks) c.im.destroy(); this.list = []; this.shots = []; this.bits = []; this.rings = []; this.chunks = []; this.marks = []; }
  // A kill: the body breaks into the pieces of its own picture, thrown the way the blow went, with a ring and a burst.
  shatter(e, dir) {
    const d = e.d, fw = d.cw, fh = d.ch, frame = d.anims[e.ai].first + e.fr, k = e.k, nx = e.small ? 2 : fw > 60 ? 5 : 4, ny = e.small ? 2 : fh > 50 ? 4 : 3;
    const ox = (e.dir > 0 ? d.ox : fw - d.ox), left = e.x - ox / TILE * U * k, top = (e.air ? e.y : e.y) + d.oy / TILE * U * k, pw = fw / nx, ph = fh / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = i * pw, cy = j * ph, mx = cx + pw / 2, my = cy + ph / 2, px = e.dir > 0 ? mx : fw - mx;
      const im = this.scene.add.image(0, 0, 'en_' + e.slug, frame).setCrop(cx, cy, pw, ph).setOrigin(mx / fw, my / fh).setFlipX(e.dir < 0).setScale(U * k).setDepth(this.depth);
      const ang = Math.atan2(fh / 2 - my, px - fw / 2) + rnd(-0.5, 0.5), v = rnd(3, 9);
      this.chunks.push({ im, x: left + px / TILE * U * k, y: top - my / TILE * U * k, vx: Math.cos(ang) * v + dir * rnd(2, 6), vy: Math.sin(ang) * v + rnd(3, 7), spin: rnd(-14, 14), a: 0, life: rnd(26, 44) | 0, max: 44 });
    }
    this.rings.push({ x: e.x, y: e.mid(), r0: 0.3, r1: e.small ? 1 : 1.9, life: 9, max: 9 });
    this.burst(e.x, e.mid(), d.col, e.small ? 6 : 16); this.burst(e.x, e.mid(), '#ffffff', e.small ? 2 : 6);
    if (!e.small) this.killed = (this.killed || 0) + 1;
  }
  add(slug, x, y, o) { const e = new Enemy(this, slug, x, y, o); this.list.push(e); return e; }

  // Fill a room: one enemy (or one pack) at each place the room marks, drawn from those that live in its biome.
  // `keep` is where she comes in: nothing is put on top of her. `only` puts one kind everywhere, to look at it ('none' leaves the rooms empty).
  // `gone` is the marks whose enemies she has already put down this run: they do not come back.
  enter(room, keep, gloom, only, gone) {
    this.clear(); this.room = room; this.depth = gloom ? 152 : 104; this.fell = [];
    const pool = only === 'none' ? [] : only && this.man[only] ? [only] : this.pools[room.zone] || [];
    if (!pool.length) return;
    let s = (room.seed || 1) * 2654435761 >>> 0; const rand = () => ((s = (s ^ s << 13) >>> 0, s = (s ^ s >>> 17) >>> 0, s = (s ^ s << 5) >>> 0) / 4294967296);
    const had = this.had = {};
    for (const [src, [kind, ox, oy, fit]] of room.objects.entries()) {
      if (kind !== 'enemy' && kind !== 'elite' || gone && gone.has(src)) continue;
      this.src = src;
      if (kind === 'elite') {                                        // a guard: one of the tougher kinds here that walk
        const x = Math.floor(ox) + 0.5; let y = Math.floor(oy); while (y > 0 && !room.solid(Math.floor(x), y - 1)) y--;
        let cand = (only && only !== 'none' ? pool : pool.filter(k => GUARDS.includes(this.man[k].type) && !this.man[k].air)).filter(k => !room.boxHit(x - 0.4, y + 0.1, x + 0.4, y + Math.min(this.man[k].h * BIG * 0.8, 2.4)));
        if (!cand.length) cand = pool.filter(k => !this.man[k].air && this.man[k].tough > 0);
        if (!cand.length) continue;
        const strong = cand.filter(k => this.man[k].tough >= 4), best = [...new Set(strong.length ? strong : cand)];      // any of the tougher kinds: each level's warden is its own
        this.add(best[Math.floor(rand() * best.length)], x, y, { elite: true, src, dir: keep[0] < x ? -1 : 1 }); continue;
      }
      // the room says what ground this encounter stands on; the kind is one that lives here and suits that ground
      const airy = fit === 'air' || fit === 'shaft' || fit === 'pit', free = k => !(had[this.man[k].type] >= (CAP[this.man[k].type] || 99));
      let cand = only ? pool : pool.filter(k => (FIT[fit] || []).includes(this.man[k].type) && this.man[k].air === airy && free(k));
      if (!cand.length) cand = pool.filter(k => this.man[k].air === airy && free(k) && this.man[k].type !== 'Bounce target');
      let under = false;                                             // nothing here flies (or no more of them may): something stands under the mark instead
      if (!cand.length && airy) { cand = pool.filter(k => !this.man[k].air && free(k) && FIT.floor.includes(this.man[k].type)); under = true; }
      if (!cand.length) continue;
      const slug = cand[Math.floor(rand() * cand.length)];
      if (airy && this.man[slug].air) { if (!room.boxHit(ox - 0.5, oy - 0.6, ox + 0.5, oy + 0.6) && !(Math.abs(ox - keep[0]) < 5 && Math.abs(oy - keep[1]) < 4)) this.pack(slug, this.man[slug], ox, oy, room, rand); continue; }
      const d = this.man[slug], x = Math.floor(ox) + 0.5;
      let y = Math.floor(oy);
      while (y < room.h - 3 && room.solid(Math.floor(x), y)) y++;
      while (y > 0 && !room.solid(Math.floor(x), y - 1)) y--;
      if (y <= 0 || room.hazard(Math.floor(x), y) || Math.abs(x - keep[0]) < 5 && Math.abs(y - keep[1]) < 4) continue;
      if (under && this.list.some(e => Math.abs(e.x - x) < 3 && Math.abs(e.y - y) < 2)) continue;
      if (!d.air) { if (!room.boxHit(x - 0.4, y, x + 0.4, y + Math.min(d.h * 0.8, 1.5))) this.pack(slug, d, x, y, room, rand); continue; }
      let lift = { Floater: 2.6, 'Air swooper': 5, 'Air shooter': 3.6, Swarm: 2.4, Teleporter: 1.3, 'Bounce target': 3 }[d.type] || 3;
      while (lift > 1 && room.boxHit(x - 0.6, y + lift - d.h * 0.5, x + 0.6, y + lift + d.h * 0.5)) lift -= 0.5;
      this.pack(slug, d, x, y + lift, room, rand);
    }
  }
  pack(slug, d, x, y, room, rand) {
    const n = d.type === 'Swarm' ? (room.zone === 'intake' ? 1 : 5) : 1; this.had[d.type] = (this.had[d.type] || 0) + 1;
    for (let i = 0; i < n; i++) { const e = this.add(slug, x + (n > 1 ? (i - 2) * 0.5 : 0), y, { dir: rand() < 0.5 ? -1 : 1, src: this.src }); if (n > 1 && !d.air && room.boxHit(e.x - 0.3, e.y, e.x + 0.3, e.y + 0.5)) e.x = x; }
  }

  shoot(x, y, vx, vy, o = {}) { this.shots.push({ x, y, vx, vy, r: o.r || 0.2, g: o.g || 0, glob: o.glob, long: o.long, life: 160 }); }
  burst(x, y, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = rnd(2, 8); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 3, life: rnd(14, 30), col: i % 3 ? col : '#ffffff', s: i % 4 ? 2 : 3 }); } }
  puff(x, y) { for (let i = 0; i < 3; i++) this.bits.push({ x: x + rnd(-0.2, 0.2), y: y + 0.08, vx: rnd(-1.2, 1.2), vy: rnd(0.4, 1.6), life: rnd(8, 14), col: '#8a8f9c', s: 2, soft: true, g: 0 }); }
  sparks(x, y) { for (let i = 0; i < 8; i++) this.bits.push({ x, y: y + 0.1, vx: rnd(-7, 7), vy: rnd(3, 9), life: rnd(8, 16), col: i % 2 ? '#ffb347' : '#ffffff', s: 2 }); }
  cloud(x, y, col) { for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28; this.bits.push({ x: x + Math.cos(a) * 0.4, y: y + Math.sin(a) * 0.3, vx: Math.cos(a) * rnd(1, 4), vy: Math.sin(a) * rnd(1, 3) + 1, life: rnd(18, 30), col, s: 3, soft: true }); } }
  // A burst that hurts everything near it: her, and other enemies.
  blast(x, y, r, from) {
    this.rings.push({ x, y, r0: 0.3, r1: r, life: 12, max: 12 }); this.burst(x, y, '#ff8a2a', 26); this.boom = { x, y, r };
    for (const e of this.list) if (e !== from && Math.hypot(e.x - x, e.mid() - y) < r) e.hurt(6, sign(e.x - x));
  }
  quake(x, y, r) { this.rings.push({ x, y: y + 0.1, r0: 0.4, r1: r, life: 10, max: 10, flat: true }); this.sparks(x, y); this.shock = { x, y, r }; }

  // One step. Returns { dir } when something hurt her this step, and null otherwise.
  step(h) {
    const room = this.room; let hit = null;
    const hb = { x0: h.x - 0.25, x1: h.x + 0.25, y0: h.y + 0.08, y1: h.y + h.ht - 0.08 }, meet = b => b.x1 > hb.x0 && b.x0 < hb.x1 && b.y1 > hb.y0 && b.y0 < hb.y1;
    const view = { x: h.x, y: h.y, cy: h.y + h.ht * 0.55, dx: 0, dy: 0 };
    this.boom = this.shock = null;
    for (const e of this.list.slice()) {
      if (e.gone) continue;
      if (Math.abs(e.x - h.x) > 26 || Math.abs(e.y - h.y) > 15) { e.px = e.x; e.py = e.y; continue; }      // asleep until she is near
      e.step(view);
      if (e.dead || e.gone || e.hidden) continue;
      if (e.atk && meet(e.atk)) hit = { dir: sign(h.x - e.x) };
      else if (!HARMLESS.has(e.st) && e.brain !== 'bounce' && meet(e.box())) hit = { dir: sign(h.x - e.x) };
    }
    if (this.boom && Math.hypot(h.x - this.boom.x, view.cy - this.boom.y) < this.boom.r) hit = { dir: sign(h.x - this.boom.x) };
    if (this.shock && h.onGround && Math.abs(h.x - this.shock.x) < this.shock.r && Math.abs(h.y - this.shock.y) < 1) hit = { dir: sign(h.x - this.shock.x) };
    for (const s of this.shots) {
      s.vy -= s.g * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.life--;
      if (meet({ x0: s.x - s.r, x1: s.x + s.r, y0: s.y - s.r, y1: s.y + s.r })) { hit = { dir: sign(s.vx) }; s.life = 0; }
      else if (room.solid(Math.floor(s.x), Math.floor(s.y)) || s.x < -1 || s.x > room.w + 1 || s.y < -1) s.life = 0;
      if (s.life <= 0) { this.burst(s.x - s.vx * DT, s.y - s.vy * DT, '#ff8a2a', s.glob ? 9 : 4); if (s.glob) this.rings.push({ x: s.x, y: s.y, r0: 0.2, r1: 0.9, life: 8, max: 8 }); }
    }
    this.shots = this.shots.filter(s => s.life > 0);
    for (const b of this.bits) { b.vy -= (b.soft ? 4 : 26) * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.life--; if (b.soft) { b.vx *= 0.93; b.vy *= 0.93; } }
    this.bits = this.bits.filter(b => b.life > 0);
    for (const r of this.rings) r.life--;
    for (const c of this.chunks) { c.vy -= 30 * DT; c.x += c.vx * DT; c.y += c.vy * DT; c.a += c.spin; c.life--; if (c.vy < 0 && room.solid(Math.floor(c.x), Math.floor(c.y))) { c.y = Math.floor(c.y) + 1; c.vy = -c.vy * 0.35; c.vx *= 0.6; c.spin *= 0.5; } if (c.life <= 0) c.im.destroy(); }
    this.chunks = this.chunks.filter(c => c.life > 0);
    for (const m of this.marks) m.life--;
    const walled = this.walled();
    for (const d of this.drops) {                     // blood in the air: it falls, and where it lands it stays
      d.vy -= 34 * DT; d.vx *= 0.985; d.x += d.vx * DT; d.y += d.vy * DT; d.life--; d.age++;
      if (room.solid(Math.floor(d.x), Math.floor(d.y))) {
        const px = d.x - d.vx * DT, py = d.y - d.vy * DT;
        if (!room.solid(Math.floor(px), Math.floor(py))) { if (d.vy < 0 && !room.solid(Math.floor(d.x), Math.floor(d.y) + 1) && Math.random() < 0.6) this.stain(d.x, Math.floor(d.y) + 1 - 0.14, rnd(0.5, 1), true); }
        d.life = 0;
      } else if (walled && d.age === d.stick && d.s > 2) { this.stain(d.x, d.y, rnd(0.35, 0.7)); d.life = 0; }
    }
    this.drops = this.drops.filter(d => d.life > 0);
    for (const n of this.nums) { n.y += n.vy * DT; n.vy *= 0.93; n.life--; if (n.life <= 0 && n.im) n.im.destroy(); }
    this.nums = this.nums.filter(n => n.life > 0);
    for (const o of this.orbs) {
      o.t++;
      if (o.t < 24) { o.vy -= 30 * DT; const nx = o.x + o.vx * DT, ny = o.y + o.vy * DT; if (room.solid(Math.floor(nx), Math.floor(o.y))) o.vx = -o.vx * 0.5; else o.x = nx; if (room.solid(Math.floor(o.x), Math.floor(ny))) { o.vy = -o.vy * 0.45; o.vx *= 0.7; } else o.y = ny; }
      else { const dx = h.x - o.x, dy = view.cy - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(30, 6 + (o.t - 24) * 1.4); o.x += dx / d * v * DT; o.y += dy / d * v * DT; if (d < 0.6) { this.bounty += o.val; o.t = -1; this.bits.push({ x: h.x, y: view.cy, vx: rnd(-3, 3), vy: rnd(2, 6), life: 10, col: '#7ae8ff', s: 2 }); } }
    }
    this.orbs = this.orbs.filter(o => o.t >= 0);
    this.marks = this.marks.filter(m => m.life > 0 && !m.e.gone && !m.e.dead);
    this.rings = this.rings.filter(r => r.life > 0);
    for (const e of this.list) if (e.gone) e.sprite.destroy();
    this.list = this.list.filter(e => !e.gone);
    return hit;
  }

  draw(a, time) {
    const T = TILE, H = this.room.h, g = this.g, u = Math.max(1, Math.round(U)); g.clear();
    for (const e of this.list) {
      const s = e.sprite, d = e.d, x = e.px + (e.x - e.px) * a, y = e.py + (e.y - e.py) * a;
      if (e.hidden) { s.setVisible(false); continue; }
      const ox = d.ox / d.cw, lift = e.rot ? 0.45 : 0, k = e.k;
      if (e.elite && !e.dead) {                                       // a guard: a ring on the ground under it, and its health over its head
        const bx = Math.round(x * T), by = Math.round((H - y) * T), p = 0.6 + 0.4 * Math.sin(time / 200), bw = Math.round(T * 2.4), top = Math.round((H - y - e.bh - 0.9) * T);
        g.lineStyle(2 * u, 0xff5a6e, 0.35 + 0.3 * p); g.strokeEllipse(bx, by - u, e.bw * 2.6 * T, 6 * u);
        g.fillStyle(0x05060a, 0.85); g.fillRect(bx - bw / 2 - u, top - u, bw + 2 * u, 5 * u); g.fillStyle(0xff5a6e, 1); g.fillRect(bx - bw / 2, top, Math.max(0, Math.round(bw * e.hp / e.hpMax)), 3 * u);
      }
      // life in the body: it breathes, leans into its walk, squashes and stretches, hops when it notices her, and shakes before a blow
      const warn = WARN.has(e.st) && !e.dead, vx = (e.x - e.px) / DT, breath = e.dead ? 0 : 0.02 * Math.sin(time / 260 + e.ph0), sq = e.sq + breath;
      const hop = e.notice > 0 ? Math.sin(Math.PI * (1 - e.notice / 16)) * 0.3 : 0, jit = warn ? ((e.t >> 1) % 2 ? 1 : -1) * u : 0;
      const lean = e.rot ? e.rot * 90 : e.dead ? 0 : clamp(vx * (e.air ? 1.6 : 1.1), -9, 9);
      const face = e.rot || e.dead ? e.dir : e.look, right = face >= 0, thin = e.rot || e.dead ? 1 : Math.max(0.16, Math.abs(face));      // mid turn it is seen edge on
      const bob = e.air || e.dead ? (e.air && !e.dead ? Math.sin(time / 190 + e.ph0) * 0.07 : 0) : e.foot * 0.07;
      s.setVisible(true).setFrame(d.anims[e.ai].first + e.fr).setFlipX(!right).setOrigin(right ? ox : 1 - ox, d.oy / d.ch)
        .setPosition(Math.round((x + (e.rot ? e.dir * e.pw * (e.st === 'up' ? 1 : -1) : 0)) * T) + jit, Math.round((H - y - lift - hop - bob) * T)).setAngle(lean)
        .setScale(U * k * (1 - sq * 0.55) * thin * (e.dead ? 1.15 : 1), U * k * (1 + sq) * (e.dead ? 1.15 : 1));
      if (e.flash > 0 || warn && e.t % 8 < 2) s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else s.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
    for (const c of this.chunks) { c.im.setPosition(Math.round(c.x * T), Math.round((H - c.y) * T)).setAngle(c.a).setAlpha(Math.min(1, c.life / 10)); if (c.max - c.life < 4) c.im.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else c.im.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); }
    for (const m of this.marks) {                     // the start it gives when it notices her
      const e = m.e, x = Math.round(e.x * T), y = Math.round((H - (e.air ? e.y + e.bh / 2 : e.y + e.bh) - 0.55 - Math.min(0.3, (26 - m.life) * 0.05)) * T);
      g.fillStyle(0x05060a, 0.8); g.fillRect(x - 2 * u, y - 8 * u, 4 * u, 11 * u); g.fillStyle(0xffe14d, 1); g.fillRect(x - u, y - 7 * u, 2 * u, 5 * u); g.fillRect(x - u, y, 2 * u, 2 * u);
    }
    const c = col => parseInt(col.slice(1), 16);
    for (const d of this.drops) { g.fillStyle(c(d.col), 1); g.fillRect(Math.round(d.x * T), Math.round((H - d.y) * T), d.s * u, d.s * u); if (d.s > 3) g.fillRect(Math.round((d.x - d.vx * DT) * T), Math.round((H - d.y + d.vy * DT) * T), (d.s - 2) * u, (d.s - 2) * u); }
    for (const o of this.orbs) { const x = Math.round(o.x * T), y = Math.round((H - o.y) * T), p = 0.75 + 0.25 * Math.sin(time / 90 + o.ph); g.fillStyle(0x7ae8ff, 0.28 * p); g.fillCircle(x, y, 6 * u); g.fillStyle(0x7ae8ff, 1); g.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u); g.fillStyle(0xffffff, 1); g.fillRect(x - u, y - u, 2 * u, 2 * u); }
    for (const n of this.nums) { if (!n.im) n.im = this.scene.add.image(0, 0, n.key).setDepth(153); n.im.setPosition(Math.round(n.x * T), Math.round((H - n.y) * T)).setAlpha(Math.min(1, n.life / 10)).setScale(U * (n.life > 30 ? 1.5 : 1)); }
    for (const r of this.rings) { const k = 1 - r.life / r.max, rad = (r.r0 + (r.r1 - r.r0) * k) * T; g.lineStyle(Math.max(1, 3 * u * (1 - k)), r.white ? 0xffffff : 0xffb347, 1 - k * 0.6); if (r.flat) g.strokeEllipse(r.x * T, (H - r.y) * T, rad * 2, rad * 0.5); else g.strokeCircle(r.x * T, (H - r.y) * T, rad); }
    for (const b of this.bits) { g.fillStyle(c(b.col), b.soft ? Math.min(0.7, b.life / 20) : 1); g.fillRect(Math.round(b.x * T), Math.round((H - b.y) * T), b.s * u, b.s * u); }
    for (const s of this.shots) {
      const x = s.x * T, y = (H - s.y) * T, r = s.r * T, k = 0.85 + 0.15 * Math.sin(time / 40);
      if (s.long) { const l = Math.sign(s.vx) * T * 1.6; g.fillStyle(0xff8a2a, 0.9); g.fillRect(Math.min(x, x - l), y - r, Math.abs(l), r * 2); g.fillStyle(0xffffff, 1); g.fillRect(Math.min(x, x - l * 0.8), y - r * 0.4, Math.abs(l) * 0.8, r * 0.8); continue; }
      g.fillStyle(0xff8a2a, 0.35); g.fillCircle(x, y, r * 1.9 * k); g.fillStyle(0xff8a2a, 1); g.fillCircle(x, y, r * 1.15); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, r * 0.55);
    }
  }
}
