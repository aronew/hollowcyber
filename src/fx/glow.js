// Luminous effects: sparks, embers, rings, speed lines, lights, glints, bolts, ribbons and dust.
// The system is the one from the Hit Lab prototype (aronew/justatest, src/fx.js), carried over: everything that
// glows is drawn additively onto its own canvas, that canvas is blurred at four sizes and added back for bloom, and
// the result is laid over the game with an additive blend. Dust is the one thing that does not glow; it has its
// own canvas under the hero.
// Positions are the room's pixels (y down). Angles are radians on screen. Times are 60 Hz frames. Sizes are written
// for a figure about 92 px tall, as in the prototype, and scaled to this game's hero by `u`.
import * as Phaser from 'phaser';
import { W, H, TILE } from '../config.js';

export const COL = {
  white: '255,255,255', hot: '255,238,190', yellow: '255,205,90', orange: '255,138,48', red: '255,56,46',
  crimson: '205,18,48', teal: '60,245,200', pink: '255,95,160', blue: '90,160,255', cyan: '80,225,255',
  green: '120,255,150', purple: '185,110,255', violet: '120,60,220',
  neon: '255,79,208', rose: '255,182,238', scarf: '219,69,128',          // the hero's own: sole light, its core, her scarf
};
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randSign = () => (Math.random() < 0.5 ? -1 : 1);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const easeOut = t => 1 - (1 - t) * (1 - t);
const easeOut3 = t => 1 - Math.pow(1 - t, 3);
const u = TILE / 52;                       // the prototype's pixels into this game's
const HERO = ['white', 'rose', 'neon', 'neon', 'pink'];

const SPR = {};
for (const k in COL) {
  const s = 64, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const c = cv.getContext('2d'), g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, `rgba(${COL[k]},1)`); g.addColorStop(0.22, `rgba(${COL[k]},0.5)`);
  g.addColorStop(0.55, `rgba(${COL[k]},0.12)`); g.addColorStop(1, `rgba(${COL[k]},0)`);
  c.fillStyle = g; c.fillRect(0, 0, s, s); SPR[k] = cv;
}
const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };

export class Glow {
  constructor(scene) {
    this.scene = scene;
    for (const k of ['sparks', 'embers', 'arcs', 'rings', 'lines', 'lights', 'bolts', 'dust', 'glints', 'beams', 'trails']) this[k] = [];
    this.trauma = 0; this.kickX = 0; this.kickY = 0;
    this.raw = canvas(W, H); this.g = this.raw.getContext('2d');
    this.blurs = [2, 4, 8, 16].map(d => canvas(W / d, H / d));
    const tex = (key) => { if (scene.textures.exists(key)) scene.textures.remove(key); return scene.textures.createCanvas(key, W, H); };
    this.glowTex = tex('fx_glow'); this.dustTex = tex('fx_dust');
    this.dustImg = scene.add.image(0, 0, 'fx_dust').setOrigin(0).setScrollFactor(0).setDepth(108);
    this.glowImg = scene.add.image(0, 0, 'fx_glow').setOrigin(0).setScrollFactor(0).setDepth(112).setBlendMode(Phaser.BlendModes.ADD);
    this.objects = [this.dustImg, this.glowImg];
  }

  reset() {
    for (const k of ['sparks', 'embers', 'arcs', 'rings', 'lines', 'lights', 'bolts', 'dust', 'glints', 'beams']) this[k].length = 0;
    for (const t of this.trails) t.pts.length = 0;
    this.trauma = 0; this.kickX = this.kickY = 0;
  }

  // ---- primitives ------------------------------------------------------------------------------------------------
  spark(x, y, ang, speed, o = {}) {
    this.sparks.push({ x, y, vx: Math.cos(ang) * speed * u, vy: Math.sin(ang) * speed * u, life: 0, max: o.life || rand(10, 22), len: o.len || 2.2,
      w: (o.w || 2) * u, col: o.col || 'orange', grav: (o.grav === undefined ? 0.25 : o.grav) * u, drag: o.drag || 0.92 });
  }
  sparkBurst(x, y, ang, spread, n, s0, s1, o = {}) {
    for (let i = 0; i < n; i++) this.spark(x, y, ang + rand(-spread, spread), rand(s0, s1), Object.assign({ col: pick(o.cols || HERO), w: rand(1.2, 3) }, o));
  }
  ember(x, y, vx, vy, o = {}) {
    this.embers.push({ x, y, vx: vx * u, vy: vy * u, life: 0, max: o.life || rand(30, 70), r: (o.r || rand(3, 8)) * u, col: o.col || pick(HERO),
      rise: (o.rise === undefined ? 0.05 : o.rise) * u, seed: rand(TAU) });
  }
  emberBurst(x, y, n, speed, o = {}) {
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(speed * 0.2, speed); this.ember(x + rand(-10, 10) * u, y + rand(-10, 10) * u, Math.cos(a) * s, Math.sin(a) * s - rand(0, 2), o); }
  }
  // A crescent that sweeps from angle a0 to a1 around (x, y).
  arc(x, y, r, a0, a1, o = {}) {
    const a = { x, y, r: r * u, a0, a1, w: (o.w || 22) * u, sy: o.sy || 1, rot: o.rot || 0, col: o.col || 'neon', life: 0, max: o.life || 12,
      core: o.core === undefined ? 0.45 : o.core, grow: (o.grow || 0) * u, follow: o.follow || null, ox: 0, oy: 0 };
    if (a.follow) { const f = a.follow(); a.ox = x - f.x; a.oy = y - f.y; }
    this.arcs.push(a); return a;
  }
  ring(x, y, r0, r1, o = {}) {
    this.rings.push({ x, y, r0: r0 * u, r1: r1 * u, w: (o.w || 8) * u, sx: o.sx || 1, sy: o.sy || 1, rot: o.rot || 0, col: o.col || 'hot', life: 0, max: o.life || 16 });
  }
  line(x, y, ang, d0, d1, len, o = {}) {
    this.lines.push({ x, y, ang, d0: d0 * u, d1: d1 * u, len: len * u, w: (o.w || 5) * u, col: o.col || 'white', life: 0, max: o.life || 12 });
  }
  lineBurst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.ang === undefined ? rand(TAU) : o.ang + rand(-o.spread, o.spread), d0 = rand(o.d0 || 30, (o.d0 || 30) * 2.2);
      this.line(x, y, a, d0, d0 + rand(60, 220) * (o.scale || 1), rand(50, 190) * (o.scale || 1), { w: rand(2, 7), col: pick(o.cols || ['white', 'rose', 'neon']), life: rand(8, 16) });
    }
  }
  light(x, y, r, col, life, alpha = 0.6) { this.lights.push({ x, y, r: r * u, col, life: 0, max: life, a: alpha }); }
  glint(x, y, size, o = {}) { this.glints.push({ x, y, size: size * u, rot: o.rot === undefined ? rand(TAU) : o.rot, col: o.col || 'white', life: 0, max: o.life || 9 }); }
  bolt(x0, y0, x1, y1, o = {}) {
    const pts = [[x0, y0]], n = 7, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, jag = o.jag || len * 0.16;
    for (let i = 1; i < n; i++) { const t = i / n, j = rand(-jag, jag); pts.push([x0 + dx * t + nx * j, y0 + dy * t + ny * j]); }
    pts.push([x1, y1]);
    this.bolts.push({ pts, col: o.col || 'neon', w: (o.w || 3) * u, life: 0, max: o.life || 7 });
  }
  puff(x, y, vx, vy, r, o = {}) { this.dust.push({ x, y, vx: vx * u, vy: vy * u, r: r * u, life: 0, max: o.life || rand(18, 30), a: o.a || 0.22 }); }
  newTrail(o = {}) { const t = { pts: [], maxAge: o.maxAge || 16, col: o.col || 'neon', mid: o.mid || 'pink', core: o.core || 'white' }; this.trails.push(t); return t; }
  trailPoint(t, x, y, w) { t.pts.push({ x, y, w: w * u, age: 0 }); if (t.pts.length > 60) t.pts.shift(); }
  shake(amount, ang) {
    this.trauma = Math.min(1.4, this.trauma + amount);
    if (ang !== undefined) { this.kickX += Math.cos(ang) * amount * 26 * u; this.kickY += Math.sin(ang) * amount * 26 * u; }
  }

  // ---- the hero's recipes. (x, y) is between her feet unless it says otherwise. ---------------------------------------
  jumpDust(x, y) { for (let i = 0; i < 6; i++) this.puff(x + rand(-12, 12) * u, y - 3 * u, rand(-2.2, 2.2), rand(-0.9, 0), rand(8, 15)); }
  airJump(x, y) {
    this.ring(x, y, 8, 58, { sy: 0.28, w: 6, col: 'white', life: 13 });
    this.ring(x, y, 4, 40, { sy: 0.28, w: 5, col: 'neon', life: 16 });
    this.light(x, y, 90, 'neon', 12, 0.4);
    this.glint(x, y, 30, { rot: 0 });
    this.sparkBurst(x, y, Math.PI / 2, 1.1, 10, 3, 9, { grav: 0.12 });
    for (let i = 0; i < 6; i++) this.ember(x + rand(-16, 16) * u, y, rand(-1.4, 1.4), rand(0.6, 2.6), { life: rand(18, 34), r: rand(2, 5), rise: -0.04 });
    for (let i = 0; i < 4; i++) this.puff(x + rand(-14, 14) * u, y, rand(-1, 1), rand(0.5, 2), rand(7, 12));
  }
  landDust(x, y, speed) {
    const n = clamp((speed / 3) | 0, 2, 9);
    for (let i = 0; i < n; i++) { const s = randSign(); this.puff(x + s * rand(4, 18) * u, y - 3 * u, s * rand(1, 2.6 + speed * 0.12), rand(-0.7, 0), rand(8, 14 + speed * 0.4)); }
  }
  hardLand(x, y) {
    this.landDust(x, y, 26);
    this.ring(x, y, 10, 120, { sy: 0.2, w: 7, col: 'white', life: 14 });
    this.light(x, y, 120, 'neon', 12, 0.4);
    this.sparkBurst(x, y, -Math.PI / 2, 1.3, 14, 4, 12, {});
    for (const s of [-1, 1]) this.lineBurst(x, y - 4 * u, 3, { ang: s > 0 ? 0 : Math.PI, spread: 0.12, d0: 14, scale: 0.6 });
    this.shake(0.42, Math.PI / 2);
  }
  dashStart(x, y, dir, grounded, cy) {
    for (let i = 0; i < 5; i++) this.puff(x - dir * rand(0, 20) * u, y - (grounded ? 4 : 40) * u + rand(-8, 8) * u, -dir * rand(1, 4), rand(-0.6, 0.4), rand(8, 15));
    this.lineBurst(x, cy, 7, { ang: dir > 0 ? Math.PI : 0, spread: 0.14, d0: 10, scale: 0.9 });
    this.ring(x, cy, 10, 70, { sx: 0.3, w: 6, col: 'white', life: 10 });
    this.light(x, cy, 100, 'neon', 10, 0.4);
    this.sparkBurst(x, cy, dir > 0 ? Math.PI : 0, 0.5, 8, 4, 12, { grav: 0.05 });
    this.shake(0.12, dir > 0 ? 0 : Math.PI);
  }
  dashShed(x, y, dir) {
    this.ember(x + rand(-10, 10) * u, y + rand(-22, 22) * u, -dir * rand(0.5, 3), rand(-0.6, 0.6), { life: rand(14, 28), r: rand(2, 5), rise: 0.02 });
    if (Math.random() < 0.6) this.spark(x, y + rand(-20, 20) * u, dir > 0 ? Math.PI : 0, rand(2, 7), { col: pick(HERO), grav: 0.03, life: rand(8, 14) });
  }
  dashEnd(x, y, dir) { this.sparkBurst(x, y, dir > 0 ? 0 : Math.PI, 0.7, 5, 2, 7, { grav: 0.1 }); }
  wallKick(x, y, dir) {
    this.ring(x, y, 6, 54, { sx: 0.3, w: 6, col: 'white', life: 9 });
    this.light(x, y, 80, 'neon', 10, 0.35);
    this.sparkBurst(x, y, dir > 0 ? 0 : Math.PI, 0.9, 9, 3, 10, {});
    for (let i = 0; i < 3; i++) this.puff(x, y + rand(-20, 20) * u, dir * rand(0.5, 2), rand(-1, 1), rand(8, 14));
  }
  wallSlide(x, y, dir) {
    this.puff(x, y, dir * rand(0.2, 0.8), -rand(0.3, 1), rand(5, 9), { a: 0.25 });
    if (Math.random() < 0.6) this.spark(x, y, -Math.PI / 2 + dir * 0.4, rand(1, 3), { col: pick(['white', 'rose', 'neon']), grav: 0.1, life: 8 });
  }
  step(x, y, dir) { this.puff(x, y - 2 * u, -dir * rand(0.6, 1.6), rand(-0.5, 0), rand(4, 8), { a: 0.18 }); }
  skid(x, y, dir) {
    for (let i = 0; i < 4; i++) this.puff(x + dir * rand(0, 14) * u, y - 3 * u, dir * rand(1, 3.4), rand(-0.8, 0), rand(6, 12));
    this.sparkBurst(x + dir * 8 * u, y - 2 * u, dir > 0 ? -0.5 : Math.PI + 0.5, 0.5, 4, 2, 6, { grav: 0.2 });
  }

  // ---- fighting. p: { x, y } her feet in pixels, f her facing, follow: a function giving that point as it moves. --------
  swing(name, p, f, follow) {
    const cy = p.y - 50 * u, X = d => p.x + f * d * u, A = a => (f > 0 ? a : Math.PI - a);
    switch (name) {
      case 'jab1': this.arc(X(20), cy - 4 * u, 68, A(-1.1), A(0.8), { w: 19, col: 'neon', life: 9, follow, sy: 0.55, rot: f * -0.15 }); break;
      case 'jab2': this.arc(X(22), cy + 4 * u, 70, A(1.05), A(-0.85), { w: 19, col: 'pink', life: 9, follow, sy: 0.55, rot: f * 0.2 }); break;
      case 'kick3':
        this.arc(X(10), cy, 112, A(-1.45), A(1.25), { w: 40, col: 'neon', life: 14, follow, sy: 0.62, rot: f * -0.12 });
        this.arc(X(10), cy, 92, A(-1.2), A(1.1), { w: 22, col: 'purple', life: 18, follow, sy: 0.62, rot: f * -0.12, core: 0, grow: 20 });
        this.sparkBurst(X(80), cy, A(0), 0.9, 12, 6, 18, {});
        this.lineBurst(p.x, cy, 5, { ang: A(Math.PI), spread: 0.18, d0: 20 });
        this.light(X(70), cy, 200, 'neon', 14, 0.35);
        for (let i = 0; i < 5; i++) this.puff(p.x - f * rand(0, 30) * u, p.y - 3 * u, -f * rand(1, 5), rand(-1, 0), rand(10, 18));
        break;
      case 'riser':
        this.arc(X(6), p.y - 44 * u, 104, A(1.15), A(-1.75), { w: 40, col: 'neon', life: 17, follow, grow: 26 });
        this.arc(X(6), p.y - 44 * u, 88, A(1.0), A(-1.6), { w: 20, col: 'purple', life: 20, follow, grow: 34, core: 0 });
        for (let i = 0; i < 12; i++) { const a = A(lerp(0.9, -1.6, Math.random())); this.ember(X(6) + Math.cos(a) * 100 * u, p.y - 44 * u + Math.sin(a) * 100 * u, Math.cos(a) * rand(0, 3), -rand(1, 5), { life: rand(18, 40) }); }
        this.light(X(40), p.y - 80 * u, 170, 'neon', 14, 0.35);
        for (let i = 0; i < 4; i++) this.puff(p.x + rand(-16, 16) * u, p.y - 3 * u, rand(-2.5, 2.5), rand(-1, 0), rand(9, 15));
        break;
      case 'airKick':
        this.arc(X(10), cy + 10 * u, 84, A(-0.9), A(1.0), { w: 26, col: 'neon', life: 12, follow, sy: 0.7 });
        this.sparkBurst(X(60), cy + 10 * u, A(0), 0.6, 5, 4, 10, {});
        break;
      // the sword: long crescents with a white-hot core, wider and slower to fade than a fist's
      case 'slash1':
        this.arc(X(14), cy - 6 * u, 132, A(-2.1), A(0.75), { w: 34, col: 'neon', life: 13, follow, sy: 0.5, rot: f * -0.12, core: 0.55 });
        this.arc(X(14), cy - 6 * u, 118, A(-1.9), A(0.6), { w: 16, col: 'purple', life: 17, follow, sy: 0.5, rot: f * -0.12, core: 0, grow: 18 });
        this.sparkBurst(X(110), cy, A(0.2), 0.7, 7, 6, 16, {}); this.light(X(80), cy, 170, 'neon', 10, 0.3);
        break;
      case 'slash2':
        this.arc(X(10), cy, 138, A(1.3), A(-1.5), { w: 36, col: 'pink', life: 13, follow, sy: 0.85, rot: f * 0.1, core: 0.55 });
        this.arc(X(10), cy, 122, A(1.1), A(-1.35), { w: 16, col: 'purple', life: 17, follow, sy: 0.85, core: 0, grow: 20 });
        this.sparkBurst(X(70), cy - 70 * u, A(-0.9), 0.7, 8, 6, 16, {}); this.light(X(70), cy - 30 * u, 180, 'neon', 10, 0.3);
        for (let i = 0; i < 3; i++) this.puff(X(rand(20, 60)), p.y - 3 * u, f * rand(0.5, 2.5), rand(-1.4, -0.2), rand(8, 14));
        break;
      case 'slash3':
        this.arc(X(20), cy - 10 * u, 152, A(-2.5), A(1.35), { w: 42, col: 'neon', life: 16, follow, core: 0.45 });
        this.arc(X(20), cy - 10 * u, 134, A(-2.3), A(1.2), { w: 22, col: 'purple', life: 24, follow, core: 0, grow: 30 });
        this.arc(X(20), cy - 10 * u, 168, A(-1.6), A(1.1), { w: 8, col: 'white', life: 10, follow, core: 0 });
        this.sparkBurst(X(150), p.y - 6 * u, A(-0.5), 0.9, 18, 6, 22, { cols: ['white', 'rose', 'neon', 'yellow'] });
        this.lineBurst(X(120), p.y - 10 * u, 6, { ang: A(0), spread: 0.25, d0: 18, scale: 0.8 });
        this.emberBurst(X(130), p.y - 30 * u, 10, 5); this.ring(X(150), p.y, 10, 120, { sy: 0.22, w: 8, col: 'white', life: 14 });
        this.light(X(110), cy, 240, 'neon', 16, 0.4); this.shake(0.22, Math.PI / 2);
        for (let i = 0; i < 7; i++) this.puff(X(rand(60, 170)), p.y - 3 * u, f * rand(-1, 4), rand(-1.6, -0.2), rand(10, 18));
        break;
      case 'airSlash':
        this.arc(p.x, cy + 8 * u, 150, A(-2.6), A(-2.6) + (f > 0 ? 1 : -1) * 6.1, { w: 40, col: 'neon', life: 16, follow, sy: 0.8, core: 0.55 });
        this.arc(p.x, cy + 8 * u, 130, A(-2.4), A(-2.4) + (f > 0 ? 1 : -1) * 5.9, { w: 18, col: 'purple', life: 21, follow, sy: 0.8, core: 0, grow: 22 });
        this.ring(p.x, cy + 8 * u, 30, 160, { w: 5, col: 'rose', life: 12, sy: 0.8 }); this.light(p.x, cy, 220, 'neon', 12, 0.3);
        break;
      case 'dashSlash':
        this.glint(X(40), cy, 110, { rot: 0 }); this.ring(p.x, cy, 10, 90, { sx: 0.3, w: 7, col: 'white', life: 10 });
        this.lineBurst(p.x, cy, 6, { ang: A(Math.PI), spread: 0.12, d0: 20 }); this.light(X(40), cy, 200, 'neon', 12, 0.4);
        break;
      case 'dive':
        this.ring(p.x, cy, 14, 70, { w: 5, col: 'white', life: 9 });
        this.glint(p.x, cy, 40);
        break;
    }
  }
  // The grapple's line taking hold of an anchor at (x, y).
  grapCatch(x, y) {
    this.glint(x, y, 80); this.ring(x, y, 6, 70, { w: 6, col: 'white', life: 9 }); this.ring(x, y, 4, 44, { w: 4, col: 'neon', life: 13 });
    this.sparkBurst(x, y, 0, Math.PI, 10, 4, 12, {}); this.light(x, y, 150, 'neon', 10, 0.45); this.shake(0.1);
  }
  // The dash cut, once a step while it flies: a blade-wide streak ahead of her and sparks shed behind. (x, y) her middle.
  dashCut(x, y, f) {
    const fwd = f > 0 ? 0 : Math.PI;
    this.line(x + f * 20 * u, y + rand(-6, 6) * u, fwd, 0, 70, 150, { w: rand(5, 9), col: pick(['white', 'rose', 'neon']), life: 7 });
    if (Math.random() < 0.35) this.arc(x + f * 30 * u, y, 96, fwd - 1.2, fwd + 1.2, { w: 20, col: 'neon', life: 6, sy: 0.6, core: 0.5 });
    this.spark(x, y + rand(-20, 20) * u, fwd + Math.PI + rand(-0.4, 0.4), rand(5, 12), { col: pick(HERO), grav: 0.05, life: rand(8, 14) });
  }
  diveShed(x, y, f) {
    this.line(x - f * 10 * u, y - 60 * u, f > 0 ? Math.PI * 1.36 : Math.PI * 1.64, 10, 60, 80, { w: 4, col: pick(['white', 'rose', 'neon']), life: 8 });
    if (Math.random() < 0.7) this.ember(x + rand(-12, 12) * u, y - rand(20, 70) * u, -f * rand(0, 2), -rand(1, 3), { life: rand(12, 24), r: rand(2, 5) });
  }
  diveLand(x, y) {
    this.ring(x, y, 12, 150, { sy: 0.22, w: 9, col: 'white', life: 15 });
    this.ring(x, y, 6, 100, { sy: 0.22, w: 6, col: 'neon', life: 18 });
    this.sparkBurst(x, y, -Math.PI / 2, 1.4, 18, 5, 15, {});
    for (const s of [-1, 1]) this.lineBurst(x, y - 4 * u, 4, { ang: s > 0 ? 0 : Math.PI, spread: 0.1, d0: 14, scale: 0.7 });
    this.landDust(x, y, 30); this.light(x, y, 170, 'neon', 14, 0.45); this.shake(0.5, Math.PI / 2);
  }
  slide(x, y, f) {
    this.puff(x - f * rand(4, 18) * u, y - 3 * u, -f * rand(1, 3), rand(-0.9, 0), rand(6, 12));
    if (Math.random() < 0.8) this.spark(x + f * 10 * u, y - 2 * u, f > 0 ? Math.PI + 0.35 : -0.35, rand(3, 8), { col: pick(['white', 'rose', 'neon', 'yellow']), grav: 0.2, life: rand(7, 13) });
  }
  // ---- the gun. (x, y) is the muzzle; f is the way it points. ---------------------------------------------------------
  muzzle(x, y, f, big, feetY) {
    const fwd = f > 0 ? 0 : Math.PI;
    if (!big) {
      this.glint(x + f * 6 * u, y, 46, { rot: 0 }); this.light(x, y, 110, 'neon', 6, 0.5);
      this.ring(x + f * 4 * u, y, 4, 30, { sx: 0.35, w: 5, col: 'rose', life: 7 });
      this.sparkBurst(x, y, fwd, 0.45, 6, 6, 16, { cols: ['white', 'rose', 'neon'], grav: 0.05, life: 9 });
      this.line(x, y, fwd, 6, 40, 46, { w: 4, col: 'white', life: 6 });
      this.shake(0.07, fwd + Math.PI);
    } else {
      this.glint(x + f * 10 * u, y, 120, { rot: 0 }); this.light(x, y, 200, 'neon', 12, 0.38);
      this.ring(x + f * 6 * u, y, 8, 86, { sx: 0.35, w: 10, col: 'white', life: 11 }); this.ring(x + f * 22 * u, y, 6, 60, { sx: 0.35, w: 7, col: 'neon', life: 14 });
      this.sparkBurst(x, y, fwd, 0.6, 20, 8, 26, { cols: ['white', 'rose', 'neon', 'purple'], grav: 0.05 });
      this.sparkBurst(x, y, fwd + Math.PI, 0.9, 8, 3, 9, {});
      this.lineBurst(x, y, 7, { ang: fwd, spread: 0.16, d0: 16 }); this.emberBurst(x, y, 8, 4);
      if (feetY !== undefined) for (let i = 0; i < 6; i++) this.puff(x - f * rand(20, 50) * u, feetY - 3 * u, f * rand(1, 5), rand(-1, 0), rand(9, 16));
      this.shake(0.4, fwd + Math.PI);
    }
  }
  // The head of a bolt in flight, once a step.
  boltFly(x, y, f, big) {
    this.light(x, y, big ? 80 : 60, 'neon', 3, big ? 0.3 : 0.45);
    if (big) { this.glint(x, y, 54, { rot: 0, life: 3 }); this.spark(x, y, (f > 0 ? Math.PI : 0) + rand(-0.9, 0.9), rand(3, 9), { col: pick(HERO), grav: 0.05, life: rand(8, 14) }); if (Math.random() < 0.5) this.ember(x, y + rand(-8, 8) * u, -f * rand(0, 2), rand(-1, 1), { life: rand(10, 22), r: rand(2, 5) }); }
    else if (Math.random() < 0.5) this.spark(x, y, (f > 0 ? Math.PI : 0) + rand(-0.6, 0.6), rand(2, 6), { col: pick(HERO), grav: 0.05, life: rand(5, 9), w: 1.4 });
  }
  // A bolt ending on a wall or in the air.
  boltEnd(x, y, f, big, wall) {
    const back = f > 0 ? Math.PI : 0;
    if (!wall) { this.glint(x, y, big ? 50 : 26, { life: 6 }); this.sparkBurst(x, y, back + Math.PI, 0.5, big ? 8 : 3, 2, 7, { grav: 0.05, life: 8 }); return; }
    this.glint(x, y, big ? 100 : 50); this.ring(x, y, 4, big ? 90 : 40, { sx: 0.4, w: big ? 9 : 5, col: 'rose', life: big ? 13 : 8 });
    this.sparkBurst(x, y, back, 1.1, big ? 20 : 8, 4, big ? 20 : 12, { cols: ['white', 'rose', 'neon', 'yellow'] });
    this.light(x, y, big ? 200 : 90, 'neon', big ? 12 : 7, 0.45);
    if (big) { this.emberBurst(x, y, 10, 5); this.lineBurst(x, y, 6, { ang: back, spread: 0.7, d0: 16, scale: 0.6 }); this.shake(0.3, back + Math.PI); }
    for (let i = 0; i < (big ? 5 : 2); i++) this.puff(x - f * rand(0, 8) * u, y + rand(-8, 8) * u, -f * rand(0.5, 3), rand(-1, 0.4), rand(6, 12));
  }
  // The charge gathering at the muzzle, once a step. k: 0..1 how full.
  chargeGather(x, y, k, full, tick) {
    const a = rand(TAU), R = rand(40, 80) * (1.1 - k * 0.4);
    this.ember(x + Math.cos(a) * R * u, y + Math.sin(a) * R * u, -Math.cos(a) * R / 9, -Math.sin(a) * R / 9, { life: 9, r: rand(1.5, 3), rise: 0, col: pick(['rose', 'neon', 'neon']) });
    this.light(x, y, 30 + k * 36, 'neon', 3, 0.1 + k * 0.14);
    if (full) { if (tick % 5 === 0) this.glint(x, y, 44 + rand(0, 16), { life: 6 }); if (tick % 3 === 0) this.spark(x, y, rand(TAU), rand(3, 7), { col: pick(['white', 'rose']), grav: 0, life: 7, w: 1.4 }); }
  }
  charged(x, y) { this.ring(x, y, 70, 6, { w: 6, col: 'white', life: 8 }); this.glint(x, y, 90); this.light(x, y, 160, 'rose', 8, 0.5); }
  dry(x, y, f) { this.sparkBurst(x, y, f > 0 ? 0 : Math.PI, 0.9, 3, 1, 4, { cols: ['white'], life: 6, w: 1.2 }); this.puff(x, y, f * 0.6, -0.6, 5, { life: 14 }); }
  // A bolt meeting a target.
  boltHit(x, y, f, big) {
    const ang = f > 0 ? 0 : Math.PI;
    if (big) { this.hit(x, y, ang, 2); return; }
    this.glint(x, y, 54); this.sparkBurst(x, y, ang + Math.PI, 1.0, 8, 4, 13, { cols: ['white', 'rose', 'neon'] }); this.sparkBurst(x, y, ang, 0.5, 4, 5, 12, {});
    this.ring(x, y, 4, 40, { w: 5, life: 8, col: 'rose' }); this.light(x, y, 90, 'neon', 7, 0.4); this.shake(0.08, ang);
  }

  // A hit landing at (x, y). `ang` is the way the blow travels, `power` 0..2.
  hit(x, y, ang, power) {
    const back = ang + Math.PI;
    if (power === 0) {
      this.glint(x, y, 66); this.arc(x, y, 38, ang - 1.4 + rand(-0.5, 0.5), ang + 1.4 + rand(-0.5, 0.5), { w: 12, col: 'pink', life: 7 });
      this.sparkBurst(x, y, ang, 0.8, 11, 6, 16, { cols: ['white', 'rose', 'neon'] });
      this.ring(x, y, 6, 52, { w: 6, life: 9, col: 'rose' }); this.light(x, y, 100, 'neon', 8, 0.4); this.shake(0.14, ang);
    } else if (power === 1) {
      this.glint(x, y, 70); this.arc(x, y, 50, ang - 1.5, ang + 1.5, { w: 16, col: 'neon', life: 9 });
      this.sparkBurst(x, y, ang, 0.8, 14, 6, 17, { cols: ['white', 'rose', 'neon', 'purple'] }); this.emberBurst(x, y, 6, 4);
      this.ring(x, y, 8, 66, { w: 7, life: 11, col: 'rose' }); this.light(x, y, 120, 'neon', 10, 0.4); this.shake(0.24, ang);
    } else {
      this.glint(x, y, 110); this.arc(x, y, 70, ang - 1.7, ang + 1.7, { w: 26, col: 'neon', life: 11 });
      this.sparkBurst(x, y, ang, 0.6, 22, 8, 24, { cols: ['white', 'rose', 'yellow', 'neon', 'purple'] }); this.sparkBurst(x, y, back, 1.2, 8, 3, 9, {});
      this.emberBurst(x, y, 16, 6); this.ring(x, y, 10, 100, { w: 10, life: 13, col: 'rose' }); this.ring(x, y, 6, 60, { w: 5, life: 9, col: 'white' });
      this.lineBurst(x, y, 9, { ang, spread: 0.3, d0: 30 }); this.light(x, y, 190, 'neon', 14, 0.45); this.shake(0.42, ang);
    }
  }

  // ---- every frame -----------------------------------------------------------------------------------------------
  update(dt) {
    const age = (list, fn) => { let j = 0; for (let i = 0; i < list.length; i++) { const o = list[i]; o.life += dt; if (o.life < o.max) { if (fn) fn(o); list[j++] = o; } } list.length = j; };
    age(this.sparks, s => { const d = Math.pow(s.drag, dt); s.vx *= d; s.vy = s.vy * d + s.grav * dt; s.x += s.vx * dt; s.y += s.vy * dt; });
    age(this.embers, e => { const d = Math.pow(0.93, dt); e.vx *= d; e.vy = e.vy * d - e.rise * dt; e.x += (e.vx + Math.sin(e.seed + e.life * 0.15) * 0.4 * u) * dt; e.y += e.vy * dt; });
    age(this.arcs, a => { if (a.follow) { const f = a.follow(); a.x = f.x + a.ox; a.y = f.y + a.oy; } }); age(this.rings); age(this.lines); age(this.lights); age(this.bolts); age(this.glints); age(this.beams);
    age(this.dust, p => { p.vx *= Math.pow(0.9, dt); p.vy *= Math.pow(0.9, dt); p.x += p.vx * dt; p.y += (p.vy - 0.12 * u) * dt; });
    for (const t of this.trails) { let j = 0; for (let i = 0; i < t.pts.length; i++) { const p = t.pts[i]; p.age += dt; if (p.age < t.maxAge) t.pts[j++] = p; } t.pts.length = j; }
    this.trauma = Math.max(0, this.trauma - 0.035 * dt);
    const k = Math.pow(0.78, dt); this.kickX *= k; this.kickY *= k;
  }

  // How far the view is thrown this frame, in pixels.
  shakeOffset() {
    const tr = this.trauma * this.trauma;
    return { x: (Math.random() * 2 - 1) * 22 * u * tr + this.kickX, y: (Math.random() * 2 - 1) * 22 * u * tr + this.kickY };
  }

  draw() {
    const cam = this.scene.cameras.main, ox = -cam.scrollX, oy = -cam.scrollY;
    const busy = this.sparks.length + this.embers.length + this.arcs.length + this.rings.length + this.lines.length + this.lights.length + this.bolts.length + this.glints.length + this.trails.reduce((n, t) => n + t.pts.length, 0);

    const d = this.dustTex.context; d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, W, H);
    if (this.dust.length) {
      d.translate(ox, oy);
      for (const p of this.dust) { const t = p.life / p.max; d.globalAlpha = p.a * (1 - t) * 1.6; d.fillStyle = '#b9b6c8'; d.beginPath(); d.arc(p.x, p.y, p.r * (0.6 + t * 0.9), 0, TAU); d.fill(); }
      d.globalAlpha = 1;
    }
    if (this.dust.length || this.dustDirty) { this.dustTex.refresh(); this.dustDirty = this.dust.length > 0; }

    const c = this.glowTex.context; c.setTransform(1, 0, 0, 1, 0, 0);
    if (!busy) { if (this.glowDirty) { c.clearRect(0, 0, W, H); this.glowTex.refresh(); this.glowDirty = false; } return; }
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; g.translate(ox, oy);
    this.drawGlow(g);
    let src = this.raw;
    for (const b of this.blurs) { const bx = b.getContext('2d'); bx.globalCompositeOperation = 'copy'; bx.imageSmoothingEnabled = true; bx.drawImage(src, 0, 0, b.width, b.height); src = b; }
    c.globalCompositeOperation = 'copy'; c.globalAlpha = 1; c.drawImage(this.raw, 0, 0);
    c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
    c.globalAlpha = 0.5; c.drawImage(this.blurs[1], 0, 0, W, H);
    c.globalAlpha = 0.4; c.drawImage(this.blurs[2], 0, 0, W, H);
    c.globalAlpha = 0.22; c.drawImage(this.blurs[3], 0, 0, W, H);
    this.glowTex.refresh(); this.glowDirty = true;
  }

  // Expects an additive ('lighter') context already in the room's pixels.
  drawGlow(c) {
    const blob = (x, y, r, col, a) => { c.globalAlpha = a; c.drawImage(SPR[col], x - r, y - r, r * 2, r * 2); };
    for (const l of this.lights) { const t = l.life / l.max; blob(l.x, l.y, l.r * (0.8 + t * 0.3), l.col, l.a * (1 - t) * (1 - t)); }
    for (const t of this.trails) this.drawTrail(c, t);
    for (const a of this.arcs) this.drawArc(c, a);
    for (const r of this.rings) {
      const t = r.life / r.max, rad = lerp(r.r0, r.r1, easeOut3(t)); if (rad <= 0) continue;
      c.save(); c.translate(r.x, r.y); c.rotate(r.rot); c.scale(r.sx, r.sy);
      c.globalAlpha = 1 - t; c.strokeStyle = `rgb(${COL[r.col]})`; c.lineWidth = Math.max(0.5, r.w * (1 - t) / Math.min(r.sx, r.sy));
      c.beginPath(); c.arc(0, 0, rad, 0, TAU); c.stroke(); c.restore();
    }
    for (const l of this.lines) {
      const t = l.life / l.max, dd = lerp(l.d0, l.d1, easeOut(t)), len = l.len * (1 - t * 0.6), w = l.w * (1 - t), cs = Math.cos(l.ang), sn = Math.sin(l.ang);
      const x0 = l.x + cs * dd, y0 = l.y + sn * dd, x1 = l.x + cs * (dd + len), y1 = l.y + sn * (dd + len);
      c.globalAlpha = 1 - t; c.fillStyle = `rgb(${COL[l.col]})`;
      c.beginPath(); c.moveTo(x0 - sn * w, y0 + cs * w); c.lineTo(x1, y1); c.lineTo(x0 + sn * w, y0 - cs * w); c.closePath(); c.fill();
    }
    c.lineCap = 'round';
    for (const s of this.sparks) {
      const t = s.life / s.max, tx = s.x - s.vx * s.len, ty = s.y - s.vy * s.len;
      c.globalAlpha = 1 - t * t; c.strokeStyle = `rgb(${COL[s.col]})`; c.lineWidth = Math.max(0.6, s.w * (1 - t * 0.6));
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(tx, ty); c.stroke();
      if (t < 0.5) { c.strokeStyle = '#fff'; c.lineWidth = Math.max(0.4, s.w * 0.45); c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(lerp(s.x, tx, 0.5), lerp(s.y, ty, 0.5)); c.stroke(); }
    }
    for (const e of this.embers) {
      const t = e.life / e.max, flick = 0.7 + 0.3 * Math.sin(e.seed + e.life * 0.9), r = e.r * (1 - t * 0.6);
      blob(e.x, e.y, r * 2.4, e.col, (1 - t) * flick);
      c.globalAlpha = (1 - t) * flick; c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x, e.y, Math.max(0.5, r * 0.3), 0, TAU); c.fill();
    }
    for (const gl of this.glints) {
      const t = gl.life / gl.max, s = gl.size * (0.4 + 0.6 * easeOut(Math.min(1, t * 3))) * (1 - t * 0.5);
      c.save(); c.translate(gl.x, gl.y); c.rotate(gl.rot); c.globalAlpha = 1 - t; c.fillStyle = '#fff';
      for (let i = 0; i < 2; i++) {
        const L = i === 0 ? s : s * 0.55, T = s * 0.09; c.rotate(i * Math.PI / 4);
        c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, -T); c.lineTo(L, 0); c.lineTo(0, T); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0, -L); c.lineTo(T, 0); c.lineTo(0, L); c.lineTo(-T, 0); c.closePath(); c.fill();
      }
      c.restore(); blob(gl.x, gl.y, s * 0.7, gl.col === 'white' ? 'rose' : gl.col, (1 - t) * 0.9);
    }
    c.lineJoin = 'round';
    for (const b of this.bolts) {
      const t = b.life / b.max; if (Math.random() < 0.25) continue;
      c.globalAlpha = 1 - t; c.strokeStyle = `rgb(${COL[b.col]})`; c.lineWidth = b.w * 2.2;
      c.beginPath(); c.moveTo(b.pts[0][0], b.pts[0][1]); for (let i = 1; i < b.pts.length; i++) c.lineTo(b.pts[i][0], b.pts[i][1]); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = b.w * 0.7; c.stroke();
    }
    c.globalAlpha = 1;
  }

  drawArc(c, a) {
    const t = a.life / a.max, span = a.a1 - a.a0, head = a.a0 + span * easeOut3(Math.min(1, t * 2.4)), tail = a.a0 + span * easeOut(clamp((t - 0.22) * 1.5, 0, 1));
    if (Math.abs(head - tail) < 0.02) return;
    const r = a.r + a.grow * t, alpha = 1 - t * t, N = 20;
    const shape = (width, shrink) => {
      c.beginPath();
      for (let i = 0; i <= N; i++) { const ang = lerp(tail, head, i / N); c.lineTo(Math.cos(ang) * (r - shrink), Math.sin(ang) * (r - shrink)); }
      for (let i = N; i >= 0; i--) { const v = i / N, ang = lerp(tail, head, v), wv = width * Math.sin(Math.PI * Math.pow(v, 1.7)); c.lineTo(Math.cos(ang) * (r - shrink - wv), Math.sin(ang) * (r - shrink - wv)); }
      c.closePath(); c.fill();
    };
    c.save(); c.translate(a.x, a.y); c.rotate(a.rot); c.scale(1, a.sy);
    c.globalAlpha = alpha * 0.9; c.fillStyle = `rgb(${COL[a.col]})`; shape(a.w, 0);
    if (a.core > 0) { c.globalAlpha = alpha; c.fillStyle = `rgb(${COL.rose})`; shape(a.w * a.core * 1.5, a.w * 0.08); c.fillStyle = '#fff'; shape(a.w * a.core, a.w * 0.12); }
    c.restore();
  }

  drawTrail(c, t) {
    const pts = t.pts; if (pts.length < 2) return;
    const strip = (scale, col, alpha) => {
      const L = [], R = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let dx = b.x - a.x, dy = b.y - a.y; const dd = Math.hypot(dx, dy) || 1; dx /= dd; dy /= dd;
        const w = p.w * scale * (1 - p.age / t.maxAge);
        L.push([p.x - dy * w, p.y + dx * w]); R.push([p.x + dy * w, p.y - dx * w]);
      }
      c.globalAlpha = alpha; c.fillStyle = `rgb(${COL[col]})`;
      c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) c.lineTo(L[i][0], L[i][1]); for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fill();
    };
    strip(1, t.col, 0.3); strip(0.55, t.mid, 0.35); strip(0.22, t.core, 0.7);
  }
}
