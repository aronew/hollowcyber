// Rain as pooled streaks in screen space. Each sheet sits at one depth: it is scaled by f and slides against the
// camera by f, so near rain rushes past and far rain barely moves.
import * as Phaser from 'phaser';
import { W, H, TILE, PIXEL, f } from '../config.js';

export class RainSheet {
  constructor(scene, { count, z, depth, alpha, speed = 30, len = 1, slant = 0.16, tint = 0xbfd4ee }) {
    this.k = f(z); this.slant = slant; this.drops = [];
    const k = this.k, u = TILE / 32;
    for (let i = 0; i < count; i++) {
      const s = scene.add.image(Math.random() * (W + 80) - 40, Math.random() * (H + 80) - 40, 'drop')
        .setScrollFactor(0).setDepth(depth).setOrigin(0.5, 1).setRotation(slant).setTint(tint)
        .setAlpha(alpha * (0.5 + Math.random() * 0.5)).setScale(PIXEL ? (k > 1.2 ? 1 : 0.5) : Math.max(0.5, k) * u * 0.6, k * u * len * (0.7 + Math.random() * 0.6));
      s.v = speed * TILE * k * (0.85 + Math.random() * 0.3);
      this.drops.push(s);
    }
    this.group = this.drops; this.on = true;
  }
  setVisible(v) { this.on = v; for (const d of this.drops) d.setVisible(v); }
  // `dry(x, y)` says whether a point on the screen is under a roof; a drop there is not drawn.
  update(dt, dsx, dsy, dry) {
    const k = this.k, m = 40, sw = W + m * 2, sh = H + m * 2, sl = Math.tan(this.slant);
    for (const d of this.drops) {
      let x = d.x - d.v * sl * dt - dsx * k, y = d.y + d.v * dt - dsy * k;
      if (y > H + m) { y -= sh; x = Math.random() * sw - m; } else if (y < -m) y += sh;
      if (x < -m) x += sw; else if (x > W + m) x -= sw;
      d.setPosition(x, y);
      if (dry && this.on) d.setVisible(!dry(x, y) && !dry(x, y - d.displayHeight));
    }
  }
}

// Little rings where drops land on walkable floors near the camera.
export class Splashes {
  constructor(scene, room, depth, n = 70, roofed = null) {
    this.room = room; this.pool = []; this.rate = 150; this.acc = 0; this.on = true;
    this.runs = room.floorRuns(); this.roofed = roofed;       // roofed(x, y) in tiles: no splashes on floors indoors
    for (let i = 0; i < n; i++) this.pool.push(scene.add.image(0, 0, 'splash').setOrigin(0.5, 1).setDepth(depth).setVisible(false).setTint(0xc8d8ee));
    for (const s of this.pool) s.life = 0;
  }
  setVisible(v) { this.on = v; if (!v) for (const s of this.pool) s.setVisible(false); }
  update(dt, cx, cy, halfW, halfH) {
    for (const s of this.pool) {
      if (s.life <= 0) continue;
      s.life -= dt; const t = 1 - s.life / 0.22;
      if (s.life <= 0) s.setVisible(false); else s.setScale((0.35 + t * 0.9) * TILE / 32, (1 - t * 0.5) * TILE / 32).setAlpha(0.5 * (1 - t));
    }
    if (!this.on) return;
    const vis = this.runs.filter(r => r.x1 > cx - halfW && r.x0 < cx + halfW && r.y > cy - halfH && r.y < cy + halfH);
    if (!vis.length) return;
    const total = vis.reduce((a, r) => a + Math.min(r.x1, cx + halfW) - Math.max(r.x0, cx - halfW), 0);
    this.acc += dt * this.rate * Math.min(1, total / 30);
    while (this.acc >= 1) {
      this.acc -= 1;
      const s = this.pool.find(p => p.life <= 0); if (!s) break;
      let pick = Math.random() * total, r = vis[0];
      for (const v of vis) { const w = Math.min(v.x1, cx + halfW) - Math.max(v.x0, cx - halfW); if (pick < w) { r = v; break; } pick -= w; }
      const x = Phaser.Math.FloatBetween(Math.max(r.x0, cx - halfW), Math.min(r.x1, cx + halfW));
      if (this.roofed && this.roofed(x, r.y + 0.5)) continue;
      s.setPosition(x * TILE, (this.room.h - r.y) * TILE).setVisible(true); s.life = 0.22;
    }
  }
}
