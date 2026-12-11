// How the hero is shown: which animation plays, the scarf's tail, dust and the dash's afterimages.
// The sheets come from public/hero/ (tools/hero/prep.py makes them from GPT Sol's pictures; the list of animations
// and their timing is art/hero/motion.json, built from tools/hero/motion.cjs). An animation whose sheet is not there
// yet is shown with the stand-in figure, so sheets can arrive in any order.
import * as Phaser from 'phaser';
import { TILE, MOVE as M } from './config.js';
import { Glow } from './fx/glow.js';
import { GUN } from './gun.js';
import { GRAPPLE } from './grapple.js';

const pick3 = () => ['white', 'rose', 'neon'][(Math.random() * 3) | 0];
const U = TILE / 22;                       // sheets are drawn for 22-px tiles
const SCARF = [0xb3245c, 0xdb4580, 0x771742], GHOST = 0xff4fd0;
const KNOTS = 8, LINK = 3.2 * U;           // the scarf's tail: a string of knots this far apart

// One-off animations, and the steady states they may play over. Outside those they are dropped at once, so the
// picture never lags behind what she is doing.
const SHOTS = {
  runStart: ['run'], runStop: ['idle'], turn: ['run'], land: ['idle'], hardLand: ['idle'],
  dashEnd: ['idle', 'run'], dashEndAir: ['rise', 'apex', 'fall'], wallCatch: ['wallSlide'],
  kick: ['rise', 'apex'], double: ['rise', 'apex', 'fall'], fling: ['rise', 'apex', 'fall'], diveLand: ['idle', 'run', 'dive'],
};
// Until a move has its own drawings, one frame of something close stands in: [animation, frame].
const STANDIN = {
  jab1: ['dashEnd', 0], jab2: ['runStop', 0], kick3: ['runStop', 0], riser: ['rise', 1], airKick: ['dashEndAir', 0],
  dive: ['fall', 0], diveLand: ['hardLand', 0], slide: ['hardLand', 0],
  shoot: ['jab1', 2], charge: ['jab1', 2], blast: ['jab1', 2],
  grapThrow: ['rise', 0], grapReel: ['rise', 0], grapHang: ['rise', 0],
  slash1: ['jab1', 1], slash2: ['jab2', 1], slash3: ['kick3', 3], airSlash: ['airKick', 1], dashSlash: ['dash', 0],
};
// The gun's pictures and what she is doing underneath: where a gun sheet is missing, the plain one plays instead.
const SYNC = new Set(['run', 'gunRun']);   // the same stride: one takes over from the other on the same frame
const GUNPOSE = new Set(['shoot', 'airShoot', 'wallShoot', 'blast', 'airBlast']);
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
    this.ghosts = Array.from({ length: 8 }, () => scene.add.image(0, 0, standIn.a).setDepth(107).setBlendMode(Phaser.BlendModes.ADD).setVisible(false));
    this.fx = new Glow(scene);
    this.streak = this.fx.newTrail({ maxAge: 13 });          // the ribbon a dash leaves
    this.boltTrails = new Map();                              // a ribbon for each bolt in flight
    this.hud = scene.add.graphics().setScrollFactor(0).setDepth(200);
    this.rope = scene.add.graphics().setDepth(111);
    this.objects = [this.sprite, this.tail, ...this.ghosts, ...this.fx.objects, this.hud, this.rope];
    this.reset();
  }

  reset() {
    this.base = 'idle'; this.cur = 'idle'; this.shot = null; this.i = 0; this.t = 0; this.tick = 0;
    this.knots = null; this.lastFacing = this.hero.facing;
    this.fx.reset(); this.boltTrails.clear(); this.dryT = 0; this.cellT = 0;
    for (const g of this.ghosts) g.setVisible(false);
  }

  baseOf(h) {
    if (h.grap) return h.grap.phase === 'throw' ? 'grapThrow' : h.grap.phase === 'reel' ? 'grapReel' : 'grapHang';
    if (h.sliding > 0) return 'slide';
    if (h.atk) return h.atk.m.name;
    if (h.dashing > 0) return 'dash';
    const fired = h.gunPose > 0, blast = fired && h.gunKind === 'blast', aim = fired || h.charge >= GUN.chargeFrom;
    const or = (gun, plain) => (aim && (this.anims[gun] || STANDIN[gun]) ? gun : plain);
    if (h.wall) return or('wallShoot', 'wallSlide');
    if (!h.onGround) return or(blast ? 'airBlast' : 'airShoot', h.vy > 3 ? 'rise' : h.vy < -3 ? 'fall' : 'apex');
    if (blast) return or('blast', 'idle');
    return Math.abs(h.vx) > 0.1 ? or('gunRun', 'run') : or(fired ? 'shoot' : 'charge', 'idle');
  }

  // A bolt in flight, once a step; then what became of it.
  boltFly(b) {
    const big = b.kind === 'blast', x = b.x * TILE, y = (this.scene.room.h - b.y) * TILE;
    let t = this.boltTrails.get(b.id);
    if (!t) {
      t = this.fx.trails.find(o => o.bolt && !o.pts.length && ![...this.boltTrails.values()].includes(o)) || Object.assign(this.fx.newTrail({}), { bolt: true });
      t.maxAge = big ? 11 : 6; t.mid = big ? 'rose' : 'pink';
      this.boltTrails.set(b.id, t); this.fx.trailPoint(t, b.x0 * TILE, y, big ? 10 : 6);
    }
    this.fx.trailPoint(t, x, y, big ? 10 : 6); this.fx.boltFly(x, y, b.dir, big);
  }
  boltEnd(b, how) {
    const big = b.kind === 'blast', x = b.x * TILE, y = (this.scene.room.h - b.y) * TILE, t = this.boltTrails.get(b.id);
    if (t) this.fx.trailPoint(t, x, y, big ? 10 : 6);
    if (how === 'hit') this.fx.boltHit(x, y, b.dir, big); else this.fx.boltEnd(x, y, b.dir, big, how === 'wall');
    if (how !== 'hit' || !b.g.pierce) this.boltTrails.delete(b.id);
  }

  // One fixed step: pick the animation, advance it, and answer what just happened with dust.
  step() {
    const h = this.hero, was = this.base, base = this.baseOf(h);
    let shot = null;
    const fx = this.fx, X = h.x * TILE, Y = (this.scene.room.h - h.y) * TILE, mid = Y - 0.64 * TILE;     // her feet and her middle, pixels
    for (const e of h.events) {
      if (e === 'dash') { fx.dashStart(X, Y, h.dashDir, h.onGround, mid); this.ghost(); }
      else if (e === 'jump') fx.jumpDust(X, Y);
      else if (e === 'land') { fx.landDust(X, Y, 8 + h.falling * 0.5); shot = 'land'; }
      else if (e === 'hardLand') { fx.hardLand(X, Y); shot = 'hardLand'; }
      else if (e === 'kick') { fx.wallKick(X - h.kickDir * M.HW * TILE, mid, h.kickDir); shot = 'kick'; }
      else if (e === 'double') { fx.airJump(X, Y); shot = 'double'; this.ghost(); }
      else if (e === 'wall') shot = 'wallCatch';
      else if (e.startsWith('swing:')) fx.swing(e.slice(6), { x: X, y: Y }, h.facing, () => ({ x: h.x * TILE, y: (this.scene.room.h - h.y) * TILE }));
      else if (e === 'diveLand') { fx.diveLand(X, Y); shot = 'diveLand'; }
      else if (e === 'pogo') { fx.ring(X, Y, 8, 60, { sy: 0.3, w: 6, col: 'white', life: 10 }); this.ghost(); }
      else if (e === 'slide') fx.dashStart(X, Y, h.facing, true, Y - 0.3 * TILE);
      else if (e === 'dashEnd' || e === 'dashEndAir') { shot = e; fx.dashEnd(X, mid, h.facing); }
      else if (e === 'shot' || e === 'blast') { const z = h.lastMuzzle; fx.muzzle(z.x * TILE, (this.scene.room.h - z.y) * TILE, h.gunDir, e === 'blast', h.onGround ? Y : undefined); this.refire = true; if (e === 'blast') this.ghost(); }
      else if (e === 'charged') { const z = h.muzzle(); fx.charged(z.x * TILE, (this.scene.room.h - z.y) * TILE); }
      else if (e === 'dry') { const z = h.muzzle(); fx.dry(z.x * TILE, (this.scene.room.h - z.y) * TILE, z.dir); this.dryT = 14; }
      else if (e === 'cellUp') this.cellT = 8;
      else if (e === 'grapCatch') { const a = h.grap.a; fx.grapCatch(a.x * TILE, (this.scene.room.h - a.y) * TILE); }
      else if (e === 'grapHang') fx.ring(X, Y - 2.1 * TILE, 8, 60, { w: 5, col: 'rose', life: 10 });
      else if (e === 'fling') { shot = this.anims.fling ? 'fling' : 'double'; fx.airJump(X, Y); fx.lineBurst(X, mid, 6, { ang: Math.atan2(-h.vy, h.vx) + Math.PI, spread: 0.25, d0: 16 }); this.ghost(); }
    }
    h.events.length = 0;
    if (base === 'run' && was === 'idle') shot = 'runStart';
    if (base === 'idle' && was === 'run') { shot = shot || 'runStop'; fx.skid(X, Y, this.lastFacing); }
    if (base === 'run' && was === 'run' && h.facing !== this.lastFacing) { shot = 'turn'; fx.skid(X, Y, -h.facing); }
    this.lastFacing = h.facing; this.base = base;
    if (shot && this.anims[shot] && SHOTS[shot].includes(base)) { this.shot = shot; this.i = 0; this.t = 0; }
    if (this.shot && !SHOTS[this.shot].includes(base)) this.shot = null;

    const name = this.shot || base;
    if (name !== this.cur) {
      const keep = SYNC.has(name) && SYNC.has(this.cur) && this.anims[name];
      this.cur = name; if (!keep) { this.i = 0; this.t = 0; }
      // taking aim without having fired: straight to the settled frame, not the flash
      const an = this.anims[name]; if (an && GUNPOSE.has(name) && !this.refire && h.gunPose === 0) this.i = an.ticks.length - 1;
    } else if (this.refire && GUNPOSE.has(name)) { this.i = 0; this.t = 0; }
    this.refire = false;
    const a = this.anims[name];
    if (a && ++this.t >= a.ticks[this.i]) {
      this.t = 0;
      if (this.i + 1 < a.ticks.length) this.i++;
      else if (this.shot) { this.shot = null; this.cur = base; this.i = 0; }
      else if (a.loop) this.i = a.loopFrom || 0;
    }

    this.tick++;
    if (h.dashing > 0) {
      if (this.tick % 2 === 0) this.ghost();
      fx.trailPoint(this.streak, X, mid, 13); fx.dashShed(X, mid, h.dashDir);
    }
    if (h.sliding > 0) { fx.slide(X, Y, h.facing); if (this.tick % 3 === 0) this.ghost(); }
    if (h.grap && h.grap.phase === 'reel') { if (this.tick % 2 === 0) this.ghost(); fx.line(X, mid, Math.atan2(h.vy, -h.vx), 10, 50, 70, { w: 4, col: pick3(), life: 7 }); }
    if (h.atk && h.atk.m.name === 'dashSlash' && h.dashing > 0) fx.dashCut(X, mid, h.dashDir);
    if (h.atk && h.atk.m.name === 'dive' && !h.onGround && h.atk.t > h.atk.m.startup) { fx.diveShed(X, Y, h.facing); if (this.tick % 2 === 0) this.ghost(); }
    if (h.wall && h.vy < -2 && this.tick % 3 === 0) fx.wallSlide(X + h.wall * M.HW * TILE, Y - 1.0 * TILE, -h.wall);
    if (base === 'run' && this.tick % 12 === 0) fx.step(X - h.facing * 0.2 * TILE, Y, h.facing);
    if (h.charge >= GUN.chargeFrom) { const z = h.muzzle(), k = Math.min(1, (h.charge - GUN.chargeFrom) / (GUN.blast.hold - GUN.chargeFrom)); fx.chargeGather(z.x * TILE, (this.scene.room.h - z.y) * TILE, k, h.charge >= GUN.blast.hold, this.tick); }
    if (this.dryT > 0) this.dryT--;
    if (this.cellT > 0) this.cellT--;
    this.swing();
  }

  ghost() {
    const g = this.ghosts.find(o => !o.visible) || this.ghosts[0], s = this.sprite;
    g.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setScale(s.scaleX, s.scaleY).setPosition(s.x, s.y)
      .setTint(GHOST).setTintMode(Phaser.TintModes.FILL).setAlpha(0.42).setVisible(true);
    g.born = this.scene.time.now;
  }

  // Where the tail is tied on: the middle of the scarf in the frame on show, in the room's pixels.
  neck(sx, sy) {
    const h = this.hero, sub = !this.anims[this.cur] && STANDIN[this.cur], a = this.anims[sub ? sub[0] : this.cur], n = a && a.neck[sub ? sub[1] : this.i];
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
    let an = this.anims[this.cur], frame = this.i;
    const sub = !an && STANDIN[this.cur];
    if (sub && this.anims[sub[0]]) { an = this.anims[sub[0]]; frame = sub[1]; }
    const squash = h.onGround && h.landed < 6 ? 1 - 0.12 * (1 - h.landed / 6) : !h.onGround && h.vy > 6 ? 1.06 : 1;
    if (an) {
      s.setTexture('hero_' + an.sheet, an.first + frame).setOrigin(this.m.centre / this.m.cell, this.m.ground / this.m.cell);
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

    this.fx.update(this.scene.game.loop.delta / 16.667); this.fx.draw();

    // the grapple's line: from her raised hand to the anchor, a pink line with a white core; it shoots out over the throw
    const rope = this.rope; rope.clear();
    if (h.grap) {
      // (hx, hy): her raised fist, as drawn
      const gp = h.grap, hang = gp.phase === 'hang', hx = sx + h.facing * (hang ? 0.07 : 0.38) * TILE, hy = sy - (hang ? 2.0 : 1.72) * TILE, ax = gp.a.x * TILE, ay = (this.scene.room.h - gp.a.y) * TILE;
      const k = gp.phase === 'throw' ? Math.min(1, (gp.t + a) / GRAPPLE.throw) : 1, ex = hx + (ax - hx) * k, ey = hy + (ay - hy) * k, w = Math.max(1, Math.round(U));
      const n = Math.max(2, Math.ceil(Math.hypot(ex - hx, ey - hy) / (2 * w)));
      for (let i = 0; i <= n; i++) {                      // drawn as squares so it stays on the pixel grid
        const px = Math.round(hx + (ex - hx) * i / n), py = Math.round(hy + (ey - hy) * i / n);
        rope.fillStyle(0xff4fd0, 1); rope.fillRect(px - w, py - w, w * 3, w * 3);
      }
      for (let i = 0; i <= n; i++) { const px = Math.round(hx + (ex - hx) * i / n), py = Math.round(hy + (ey - hy) * i / n); rope.fillStyle(0xffffff, 1); rope.fillRect(px, py, w, w); }
    }

    // the gun's cell: a row of pips, top left. They dim as she fires, and all blink when she pulls on an empty one.
    const hud = this.hud, p = Math.max(2, Math.round(U * 2)); hud.clear();
    for (let k = 0; k < GUN.cell; k++) {
      const on = k < h.cell, x0 = p * 4 + k * p * 4, y0 = p * 4;
      hud.fillStyle(0x05060a, 0.7); hud.fillRect(x0 - p / 2, y0 - p / 2, p * 4, p * 3);
      hud.fillStyle(this.dryT > 0 && this.dryT % 6 < 3 ? 0xffffff : on ? (this.cellT > 0 && k === h.cell - 1 ? 0xffffff : k < GUN.blast.cost && h.charge >= GUN.blast.hold ? 0xffb6ee : 0xff4fd0) : 0x3a2a44, 1);
      hud.fillRect(x0, y0, p * 3, p * 2);
    }
    for (const gh of this.ghosts) if (gh.visible) {
      const age = (this.scene.time.now - gh.born) / 240;
      if (age >= 1) gh.setVisible(false); else gh.setAlpha(0.42 * (1 - age));
    }
  }
}
