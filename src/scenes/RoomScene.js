import * as Phaser from 'phaser';
import { TILE, W, H, VIEW_TW, VIEW_TH, BIOME, MOVE, CAM, f } from '../config.js';
import { Room } from '../room.js';
import { Hero } from '../hero.js';
import { makeInput } from '../input.js';
import { palette, num, biomeIds } from '../look/palette.js';
import { layer, addTexture, lightTextures, PROPS, propColours, box, poly, disc, registry } from '../look/draw.js';
import { buildTerrain } from '../look/terrain.js';
import { buildBackdrop, buildSky } from '../look/backdrop.js';
import { RainSheet, Splashes } from '../fx/rain.js';
import { Mirror } from '../fx/mirror.js';
import roomJson from '../../world/rooms/R12.json';
import * as look from '../rooms/R12.look.js';

const ADD = Phaser.BlendModes.ADD;
const SLICES = 6, SLICE_STEP = 0.5;      // the structure is 3 tiles deep behind the play plane

export class RoomScene extends Phaser.Scene {
  constructor() { super('room'); }

  create() {
    const pal = this.pal = palette(BIOME), room = this.room = new Room(roomJson);
    this.groups = { rain: [], wet: [], glow: [], depth: [], front: [], city: [], grid: [] };
    lightTextures(this);

    // sky, then the city bands with a veil of haze over each
    this.add.image(0, 0, buildSky(this, pal, W, H)).setOrigin(0).setScrollFactor(0).setDisplaySize(W, H).setDepth(0);
    buildBackdrop(this, room, pal).forEach((b, i) => {
      const d = 10 + i * 10;
      this.groups.city.push(this.place(this.add.image(0, 0, b.key).setOrigin(0, 0).setDepth(d), b.rect[0], b.rect[3], b.z));
      for (const l of b.lights) this.groups.city.push(this.addLight(l, d + 1));
      this.groups.city.push(this.add.image(0, 0, 'px').setOrigin(0).setScrollFactor(0).setDisplaySize(W, H).setDepth(d + 2).setTint(num(pal.haze)).setAlpha([0.2, 0.16, 0.2][i]));
    });

    // the structure: stacked depth slices, then the collision-exact face
    for (const c of buildTerrain(this, room, pal)) {
      for (let k = SLICES; k >= 1; k--) {
        const z = k * SLICE_STEP, t = k / SLICES, g = Math.round(150 + 105 * t);
        const img = this.add.image(0, 0, c.band).setOrigin(0, 0).setScale(f(z)).setDepth(56 - k).setTint(g << 16 | g << 8 | Math.min(255, g + 8));
        this.groups.depth.push(this.place(img, c.x0, c.y1, z));
      }
      this.add.image(c.x0 * TILE, (room.h - c.y1) * TILE, c.face).setOrigin(0, 0).setDepth(100);
    }

    // dressing
    look.props.forEach((p, i) => this.addProp(p, i));

    // hero
    this.hero = new Hero(room, ...look.spawn);
    for (const pose of ['a', 'b', 'j']) heroTexture(this, pal, 'hero_' + pose, pose);
    this.scarf = [0, 1, 2, 3].map(i => this.add.image(0, 0, 'px').setDepth(109).setTint(num(pal.scarf)).setDisplaySize((7 - i) * TILE / 32, (4 - i * 0.5) * TILE / 32).setAlpha(1 - i * 0.12));
    this.trail = [];
    this.heroSprite = this.add.image(0, 0, 'hero_a').setOrigin(0.5, 1).setDepth(110);

    // weather
    this.rain = [
      new RainSheet(this, { count: 240, z: 14, depth: 40, alpha: 0.22 }),
      new RainSheet(this, { count: 260, z: 1.5, depth: 90, alpha: 0.42 }),
      new RainSheet(this, { count: 60, z: -5, depth: 185, alpha: 0.34, len: 1.5 }),
    ];
    this.splashes = new Splashes(this, room, 112);
    this.groups.rain.push(this.rain[0], this.rain[1], this.splashes);
    this.groups.front.push(this.rain[2]);

    // wet floors
    this.mirror = new Mirror(this, room, 150);
    this.groups.wet.push(this.mirror);

    // collision overlay, off by default
    const grid = this.add.graphics().setDepth(195).setVisible(false);
    grid.lineStyle(1, 0x35e0ff, 0.6);
    for (let y = 0; y < room.h; y++) for (let x = 0; x < room.w; x++) if (room.solid(x, y)) grid.strokeRect(x * TILE, (room.h - 1 - y) * TILE, TILE, TILE);
    this.groups.grid.push(grid);

    hudTexture(this, pal);
    this.add.image(14 * TILE / 32, 12 * TILE / 32, 'hud').setOrigin(0).setScrollFactor(0).setDepth(200);

    // lens: bloom from the bright pixels, then a vignette
    const cam = this.cameras.main;
    cam.setBackgroundColor(pal.skyTop);
    try {
      const pf = cam.filters.internal.addParallelFilters();
      pf.top.addThreshold(0.42, 0.95);
      pf.top.addBlur(1, 2, 2, 1.4, 0xffffff, 4);
      pf.blend.blendMode = ADD; pf.blend.amount = 0.75;
      this.bloom = pf;
      cam.filters.external.addVignette(0.5, 0.5, 0.82, 0.42);
    } catch (e) { console.warn('lens filters unavailable', e); }

    this.input2 = makeInput(this);
    this.acc = 0;
    const t = this.camTarget();
    this.cx = t.x; this.cy = t.y; this.lookX = 0;
    this.applyCamera(0);
    this.buildChips();
    window.__hc = { scene: this, hero: this.hero, registry, room };
  }

  // Put an object at a real position in space. Scale is handled by the caller (textures are drawn at their depth's
  // pixel density, or scaled by f).
  place(obj, x, y, z) {
    const k = f(z), wx = x * TILE, wy = (this.room.h - y) * TILE;
    return obj.setScrollFactor(k).setPosition(W / 2 + (wx - W / 2) * k, H / 2 + (wy - H / 2) * k);
  }

  addLight(l, depth) {
    const k = f(l.z), col = this.pal[l.color] || l.color;
    const g = this.place(this.add.image(0, 0, 'glow').setBlendMode(ADD).setDepth(depth).setTint(num(col)).setAlpha(l.a ?? 0.8), l.x, l.y, l.z);
    const s = l.r * 2 * TILE * k / 128;
    g.setScale(s * (l.sx || 1), s);
    if (l.blink) this.tweens.add({ targets: g, alpha: 0.05, duration: l.blink, delay: l.phase || 0, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    this.groups.glow.push(g);
    return g;
  }

  addProp(p, i) {
    const k = f(p.z), front = p.z < 0;
    const L = layer(`prop_${i}_${p.kind}`, [0, 0, p.w, p.h], TILE * k);
    PROPS[p.kind](L.g, p.w, p.h, propColours(this.pal, p.z), p);
    const img = this.place(this.add.image(0, 0, addTexture(this, L)).setOrigin(0, 1).setDepth(front ? 170 - p.z : 80 - p.z), p.x, p.y, p.z);
    if (front) { img.setAlpha(0.96); this.groups.front.push(img); }
    if (!p.light) return;
    const l = p.light, lx = p.x + l.dx, ly = p.y + l.dy, col = num(this.pal[l.color]);
    this.addLight({ x: lx, y: ly, z: p.z, color: l.color, r: l.r, a: l.a, sx: l.sx, blink: l.blink, phase: l.phase }, 82);
    if (l.cone) {
      const c = this.place(this.add.image(0, 0, 'cone').setOrigin(0.5, 0).setBlendMode(ADD).setDepth(82).setTint(col).setAlpha(l.cone[2] ?? 0.13), lx, ly, p.z);
      c.setDisplaySize(l.cone[0] * TILE * k, l.cone[1] * TILE * k); this.groups.glow.push(c);
    }
    if (l.floor !== undefined) {                                      // light lying on the wet road under it
      const pool = this.place(this.add.image(0, 0, 'glow').setBlendMode(ADD).setDepth(60).setTint(col).setAlpha((l.a ?? 0.8) * 0.5), lx, l.floor, p.z);
      pool.setDisplaySize(l.r * (l.sx || 1) * 1.7 * TILE * k, 0.7 * TILE * k);
      const streak = this.place(this.add.image(0, 0, 'streak').setOrigin(0.5, 0).setBlendMode(ADD).setDepth(60).setTint(col).setAlpha((l.a ?? 0.8) * 0.55), lx, l.floor, p.z);
      streak.setDisplaySize((l.sx || 1) * 1.1 * TILE * k, 3.4 * TILE);
      this.groups.glow.push(pool, streak);
      if (l.blink) this.tweens.add({ targets: [pool, streak], alpha: 0.02, duration: l.blink, delay: l.phase || 0, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
    }
  }

  camTarget() {
    const h = this.hero, r = this.room, hx = VIEW_TW / 2, hy = VIEW_TH / 2;
    return {
      x: Phaser.Math.Clamp(h.x + (this.lookX || 0), hx, r.w - hx),
      y: Phaser.Math.Clamp(h.y + CAM.LIFT, hy, r.h - hy),
    };
  }

  applyCamera(dt) {
    const cam = this.cameras.main, sx = this.cx * TILE - W / 2, sy = (this.room.h - this.cy) * TILE - H / 2;
    const dsx = sx - cam.scrollX, dsy = sy - cam.scrollY;
    cam.setScroll(sx, sy);
    for (const r of this.rain || []) r.update(dt, dt ? dsx : 0, dt ? dsy : 0);
    if (this.mirror) this.mirror.update(sx, sy, this.cy);
    if (this.splashes) this.splashes.update(dt, this.cx, this.cy, VIEW_TW / 2, VIEW_TH / 2);
  }

  respawn() {
    this.hero.reset(); this.trail.length = 0; this.acc = 0;
    const t = this.camTarget(); this.cx = t.x; this.cy = t.y;
    this.cameras.main.fadeIn(260, 2, 3, 5);
  }

  update(time, delta) {
    const dt = Math.min(delta, 100) / 1000, h = this.hero, inp = this.input2;
    if (inp.respawn) { inp.respawn = false; this.respawn(); }
    this.acc += dt;
    while (this.acc >= MOVE.DT) {
      h.step(inp.sample()); this.acc -= MOVE.DT;
      if (h.exit) { this.respawn(); break; }
    }
    const a = this.acc / MOVE.DT, x = h.px + (h.x - h.px) * a, y = h.py + (h.y - h.py) * a;

    // camera: ease toward the hero, a little ahead of where they face
    this.lookX += (h.facing * CAM.LOOK_X - this.lookX) * Math.min(1, dt * 2.2);
    const t = this.camTarget(), e = 1 - Math.exp(-dt / CAM.DAMP), cap = CAM.MAX * dt;
    this.cx += Phaser.Math.Clamp((t.x - this.cx) * e, -cap, cap);
    this.cy += Phaser.Math.Clamp((t.y - this.cy) * e, -cap, cap);
    this.applyCamera(dt);

    // hero placeholder: pose, lean and a scarf that trails behind
    const s = this.heroSprite, sx = x * TILE, sy = (this.room.h - y) * TILE;
    const moving = Math.abs(h.vx) > 0.1 && h.onGround;
    s.setTexture(!h.onGround ? 'hero_j' : moving && Math.floor(time / 110) % 2 ? 'hero_b' : 'hero_a');
    s.setFlipX(h.facing < 0);
    const squash = h.onGround && h.landed < 6 ? 1 - 0.12 * (1 - h.landed / 6) : !h.onGround && h.vy > 6 ? 1.06 : 1;
    s.setScale(h.dashing ? 1.18 : 2 - squash, h.dashing ? 0.88 : squash).setPosition(sx, sy + (moving ? Math.abs(Math.sin(time / 70)) * -1.5 * TILE / 32 : 0));
    const neck = { x: sx - h.facing * 0.2 * TILE, y: sy - 1.3 * TILE };
    this.trail.unshift(neck); if (this.trail.length > 16) this.trail.pop();
    this.scarf.forEach((seg, i) => {
      const p = this.trail[Math.min(this.trail.length - 1, 2 + i * 3)];
      seg.setPosition(p.x - h.facing * (i + 1) * 0.12 * TILE, p.y + i * 0.05 * TILE + Math.sin(time / 130 + i) * 1.2 * TILE / 32);
    });
  }

  // On-screen switches (also keys 1-8) so each part of the look can be judged on its own.
  buildChips() {
    const defs = [['rain', 'rain'], ['wet', 'wet floor'], ['glow', 'glow'], ['depth', 'depth'], ['front', 'foreground'], ['city', 'city'], ['grid', 'collision'], ['smooth', 'smooth']];
    const host = document.getElementById('chips'); host.innerHTML = '';
    const state = this.switches = { rain: true, wet: true, glow: true, depth: true, front: true, city: true, grid: false, smooth: false };
    const apply = id => {
      const on = state[id];
      if (id === 'smooth') document.getElementById('game').classList.toggle('smooth', on);
      else for (const o of this.groups[id]) o.setVisible(on);
      if (id === 'glow' && this.bloom) this.bloom.active = on;
    };
    defs.forEach(([id, label], i) => {
      const b = document.createElement('button'); b.textContent = `${i + 1} ${label}`; b.className = state[id] ? 'on' : '';
      const flip = () => { state[id] = !state[id]; b.className = state[id] ? 'on' : ''; apply(id); };
      b.addEventListener('click', flip); host.appendChild(b);
      this.input.keyboard.on('keydown-' + ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT'][i], flip);
    });
    const b = document.createElement('button'); b.textContent = `B accent: ${BIOME}`; b.className = 'on';
    const next = () => { const u = new URL(location.href); u.searchParams.set('biome', biomeIds[(biomeIds.indexOf(BIOME) + 1) % biomeIds.length]); location.href = u.toString(); };
    b.addEventListener('click', next); host.appendChild(b);
    this.input.keyboard.on('keydown-B', next);
    this.setSwitch = (id, v) => { if (state[id] !== v) { state[id] = v; apply(id); } };
  }
}

function heroTexture(scene, pal, key, pose) {
  const L = layer(key, [0, 0, 1.25, 2.0], TILE), g = L.g;
  const legs = { a: [[0.44, 0], [0.66, 0]], b: [[0.34, 0.05], [0.76, 0]], j: [[0.4, 0.2], [0.7, 0.1]] }[pose];
  for (const [lx, ly] of legs) box(g, lx, ly, 0.17, 0.48 - ly, pal.heroDark);
  poly(g, [[0.3, 0.38], [0.96, 0.38], [0.9, 1.32], [0.38, 1.32]], pal.hero);
  poly(g, [[0.3, 0.38], [0.5, 0.38], [0.52, 1.32], [0.38, 1.32]], pal.heroShade);
  disc(g, 0.66, 1.52, 0.3, pal.hero);
  poly(g, [[0.36, 1.3], [0.92, 1.3], [0.95, 1.55], [0.4, 1.55]], pal.hero);
  poly(g, [[0.74, 1.38], [0.95, 1.38], [0.95, 1.62], [0.78, 1.66]], pal.heroDark);
  box(g, 0.36, 1.22, 0.6, 0.13, pal.scarf);
  return addTexture(scene, L);
}

function hudTexture(scene, pal) {
  const u = TILE / 32, c = document.createElement('canvas'); c.width = 120 * u; c.height = 22 * u;
  const g = c.getContext('2d'); g.scale(u, u);
  g.fillStyle = pal.accent; g.beginPath(); g.moveTo(9, 2); g.lineTo(16, 10); g.lineTo(9, 18); g.lineTo(2, 10); g.closePath(); g.fill();
  g.fillStyle = '#0a0d13'; g.beginPath(); g.moveTo(9, 6); g.lineTo(12.5, 10); g.lineTo(9, 14); g.lineTo(5.5, 10); g.closePath(); g.fill();
  for (let i = 0; i < 3; i++) { g.fillStyle = pal.hero; g.fillRect(24 + i * 15, 6, 11, 8); }
  if (scene.textures.exists('hud')) scene.textures.remove('hud');
  scene.textures.addCanvas('hud', c);
}
