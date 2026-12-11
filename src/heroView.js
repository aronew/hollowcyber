// How the hero is shown: which animation plays, the scarf's tail, dust and the dash's afterimages.
// The sheets come from public/hero/ (tools/hero/prep.py makes them from GPT Sol's pictures; the list of animations
// and their timing is art/hero/motion.json, built from tools/hero/motion.cjs). An animation whose sheet is not there
// yet is shown with the stand-in figure, so sheets can arrive in any order.
import * as Phaser from 'phaser';
import { TILE, MOVE as M } from './config.js';

const U = TILE / 22;                       // sheets are drawn for 22-px tiles
const SCARF = [0xb3245c, 0xdb4580, 0x771742], DUST = 0xc9c4d6, GHOST = 0xff4fd0;
const KNOTS = 8, LINK = 3.2 * U;           // the scarf's tail: a string of knots this far apart

// One-off animations, and the steady states they may play over. Outside those they are dropped at once, so the
// picture never lags behind what she is doing.
const SHOTS = {
  runStart: ['run'], runStop: ['idle'], turn: ['run'], land: ['idle'], hardLand: ['idle'],
  dashEnd: ['idle', 'run'], dashEndAir: ['rise', 'apex', 'fall'], wallCatch: ['wallSlide'],
  kick: ['rise', 'apex'], double: ['rise', 'apex', 'fall'],
};
const AWAY = new Set(['kick']);            // drawn springing off a wall on her right, so they end facing left

export function preloadHero(scene) {
  scene.load.json('hero', 'hero/manifest.json');
  scene.load.once('filecomplete-json-hero', (key, type, m) => {
    for (const [f, s] of Object.entries(m.sheets || {})) scene.load.spritesheet('hero_' + f, `hero/${f}.png`, { frameWidth: m.cell, frameHeight: m.cell });
  });
}

export class HeroView {
  constructor(scene, hero, standIn) {
    this.scene = scene; this.hero = hero;
    const m = scene.cache.json.get('hero') || {};
    this.m = m; this.anims = m.anims || {};
    for (const f of Object.keys(m.sheets || {})) scene.textures.get('hero_' + f).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.standIn = standIn;                // { a, b, j }: texture keys of the placeholder figure
    this.sprite = scene.add.image(0, 0, standIn.a).setDepth(110);
    this.tail = scene.add.graphics().setDepth(109);
    this.dust = Array.from({ length: 36 }, () => scene.add.image(0, 0, 'px').setDepth(108).setVisible(false));
    this.ghosts = Array.from({ length: 6 }, () => scene.add.image(0, 0, standIn.a).setDepth(107).setVisible(false));
    this.parts = [];                       // live dust
    this.objects = [this.sprite, this.tail, ...this.dust, ...this.ghosts];
    this.reset();
  }

  reset() {
    this.base = 'idle'; this.cur = 'idle'; this.shot = null; this.i = 0; this.t = 0; this.tick = 0;
    this.knots = null; this.lastFacing = this.hero.facing;
    for (const d of this.dust) d.setVisible(false); this.parts.length = 0;
    for (const g of this.ghosts) g.setVisible(false);
  }

  baseOf(h) {
    if (h.dashing > 0) return 'dash';
    if (h.wall) return 'wallSlide';
    if (!h.onGround) return h.vy > 3 ? 'rise' : h.vy < -3 ? 'fall' : 'apex';
    return Math.abs(h.vx) > 0.1 ? 'run' : 'idle';
  }

  // One fixed step: pick the animation, advance it, and answer what just happened with dust.
  step() {
    const h = this.hero, was = this.base, base = this.baseOf(h);
    let shot = null;
    for (const e of h.events) {
      if (e === 'dash') { this.puff(h.x - h.dashDir * 0.3, h.y + 0.1, 5, -h.dashDir * 3, 1.2); }
      else if (e === 'jump') this.puff(h.x, h.y, 4, 0, 0.6, 2.4);
      else if (e === 'land') { this.puff(h.x, h.y, 5, 0, 0.5, 3); shot = 'land'; }
      else if (e === 'hardLand') { this.puff(h.x, h.y, 10, 0, 0.9, 4.5); shot = 'hardLand'; this.scene.cameras.main.shake(120, 0.0045); }
      else if (e === 'kick') { this.puff(h.x - h.kickDir * M.HW, h.y + 0.4, 4, h.kickDir * 1.5, 1); shot = 'kick'; }
      else if (e === 'double') { this.puff(h.x, h.y - 0.05, 7, 0, -0.6, 3.4); shot = 'double'; this.ghost(); }
      else if (e === 'wall') shot = 'wallCatch';
      else if (e === 'dashEnd' || e === 'dashEndAir') shot = e;
    }
    h.events.length = 0;
    if (base === 'run' && was === 'idle') shot = 'runStart';
    if (base === 'idle' && was === 'run') shot = shot || 'runStop';
    if (base === 'run' && was === 'run' && h.facing !== this.lastFacing) { shot = 'turn'; this.puff(h.x, h.y, 3, -h.facing * 2.5, 0.5); }
    this.lastFacing = h.facing; this.base = base;
    if (shot && this.anims[shot] && SHOTS[shot].includes(base)) { this.shot = shot; this.i = 0; this.t = 0; }
    if (this.shot && !SHOTS[this.shot].includes(base)) this.shot = null;

    const name = this.shot || base;
    if (name !== this.cur) { this.cur = name; this.i = 0; this.t = 0; }
    const a = this.anims[name];
    if (a && ++this.t >= a.ticks[this.i]) {
      this.t = 0;
      if (this.i + 1 < a.ticks.length) this.i++;
      else if (this.shot) { this.shot = null; this.cur = base; this.i = 0; }
      else if (a.loop) this.i = a.loopFrom || 0;
    }

    this.tick++;
    if (h.dashing > 0 && this.tick % 3 === 0) this.ghost();
    if (h.wall && h.vy < -2 && this.tick % 5 === 0) this.puff(h.x + h.wall * M.HW, h.y + 1.0, 1, 0, 0.8, 0.5);
    if (base === 'run' && this.tick % 12 === 0) this.puff(h.x - h.facing * 0.2, h.y, 1, -h.facing * 1.2, 0.7, 0.6);
    for (const p of this.parts) { p.x += p.vx * M.DT; p.y += p.vy * M.DT; p.vx *= 0.9; p.vy = p.vy * 0.9 + 0.02; p.life -= M.DT; }
    this.parts = this.parts.filter(p => p.life > 0 || (p.img.setVisible(false), false));
    this.swing();
  }

  puff(x, y, n, vx, vy, spread = 1.5) {
    for (let k = 0; k < n; k++) {
      const img = this.dust.find(d => !d.visible); if (!img) return;
      const s = n === 1 ? 0 : (k / (n - 1) - 0.5) * 2;
      img.setVisible(true).setTint(DUST);
      this.parts.push({ img, x, y: y + 0.05, vx: vx + s * spread, vy: vy * (1 - Math.abs(s) * 0.5), life: 0.26 + Math.random() * 0.12, size: (2 + Math.random() * 2) * U });
    }
  }

  ghost() {
    const g = this.ghosts.find(o => !o.visible) || this.ghosts[0], s = this.sprite;
    g.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setScale(s.scaleX, s.scaleY).setPosition(s.x, s.y)
      .setTint(GHOST).setTintMode(Phaser.TintModes.FILL).setAlpha(0.55).setVisible(true);
    g.born = this.scene.time.now;
  }

  // Where the tail is tied on: the middle of the scarf in the frame on show, in the room's pixels.
  neck(sx, sy) {
    const h = this.hero, a = this.anims[this.cur], n = a && a.neck[this.i];
    if (n) { const dir = this.sprite.flipX ? -1 : 1; return { x: sx + dir * (n[0] - this.m.centre) * U, y: sy + (n[1] - this.m.ground) * U }; }
    return { x: sx - h.facing * 0.1 * TILE, y: sy - 1.28 * TILE };
  }

  // The tail is a string hung from her neck: each step it falls a little, is blown back the way she came, and is
  // pulled along by the knot before it. Her own speed does the rest.
  swing() {
    const h = this.hero, r = this.scene.room;
    const n = this.neck(h.x * TILE, (r.h - h.y) * TILE);
    if (!this.knots) this.knots = Array.from({ length: KNOTS }, (_, k) => ({ x: n.x - h.facing * k * LINK, y: n.y, px: n.x - h.facing * k * LINK, py: n.y }));
    const K = this.knots, wind = -h.facing * 0.16 * U + Math.sin(this.tick / 9) * 0.05 * U;
    K[0].px = K[0].x; K[0].py = K[0].y; K[0].x = n.x; K[0].y = n.y;
    for (let k = 1; k < KNOTS; k++) {
      const p = K[k], vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86;
      p.px = p.x; p.py = p.y; p.x += vx + wind; p.y += vy + 0.11 * U + Math.sin(this.tick / 6 + k) * 0.04 * U;
    }
    for (let pass = 0; pass < 3; pass++) for (let k = 1; k < KNOTS; k++) {
      const a = K[k - 1], b = K[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      b.x = a.x + dx / d * LINK; b.y = a.y + dy / d * LINK;
    }
  }

  // Every frame: the hero at (x, y) tiles, `a` of the way from the last step to the next.
  draw(x, y, a, time) {
    const h = this.hero, s = this.sprite, sx = x * TILE, sy = (this.scene.room.h - y) * TILE;
    const an = this.anims[this.cur];
    const squash = h.onGround && h.landed < 6 ? 1 - 0.12 * (1 - h.landed / 6) : !h.onGround && h.vy > 6 ? 1.06 : 1;
    if (an) {
      s.setTexture('hero_' + an.sheet, an.first + this.i).setOrigin(this.m.centre / this.m.cell, this.m.ground / this.m.cell);
      s.setFlipX(AWAY.has(this.cur) ? h.facing > 0 : h.facing < 0);
      const q = 1 + (squash - 1) * 0.5;
      s.setScale(U * (2 - q), U * q).setPosition(sx, sy);
    } else {
      const moving = this.base === 'run';
      s.setTexture(!h.onGround ? this.standIn.j : moving && Math.floor(time / 110) % 2 ? this.standIn.b : this.standIn.a).setOrigin(0.5, 1);
      s.setFlipX(h.facing < 0);
      s.setScale(h.dashing ? 1.18 : 2 - squash, h.dashing ? 0.88 : squash).setPosition(sx, sy + (moving ? Math.abs(Math.sin(time / 70)) * -1.5 * TILE / 32 : 0));
    }

    // the tail: chunky squares along the string, thick at the neck, thin at the tip
    const g = this.tail, K = this.knots; g.clear();
    if (K) {
      const ox = sx - h.x * TILE, oy = sy - (this.scene.room.h - h.y) * TILE;      // the string was moved at the last step
      for (let k = KNOTS - 1; k >= 1; k--) {
        for (const f of [0.5, 0]) {
          const px = K[k].x + (K[k - 1].x - K[k].x) * f + ox, py = K[k].y + (K[k - 1].y - K[k].y) * f + oy;
          const w = (4.6 - k * 0.42) * U;
          g.fillStyle(SCARF[k > 5 ? 2 : (k + (f ? 1 : 0)) % 4 === 0 ? 1 : 0], 1);
          g.fillRect(Math.round(px - w / 2), Math.round(py - w / 2), Math.ceil(w), Math.ceil(w));
        }
      }
    }

    for (const p of this.parts) {
      const z = Math.max(0, p.life / 0.3);
      p.img.setPosition(Math.round(p.x * TILE), Math.round((this.scene.room.h - p.y) * TILE)).setDisplaySize(p.size, p.size).setAlpha(Math.min(0.75, z));
    }
    for (const gh of this.ghosts) if (gh.visible) {
      const age = (this.scene.time.now - gh.born) / 240;
      if (age >= 1) gh.setVisible(false); else gh.setAlpha(0.55 * (1 - age));
    }
  }
}
