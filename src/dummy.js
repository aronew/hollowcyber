// A training post: something to hit. It takes any blow, rocks back and springs upright, and counts the string.
import { TILE } from './config.js';

export class Dummy {
  constructor(scene, x, y) {
    this.scene = scene; this.x = x; this.y = y; this.hw = 0.4; this.h = 1.7;
    this.lean = 0; this.leanV = 0; this.flash = 0; this.lastId = 0; this.count = 0; this.countT = 0;
    this.g = scene.add.graphics().setDepth(106);
    this.label = scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: Math.round(TILE * 0.6) + 'px', color: '#ffb6ee' }).setOrigin(0.5, 1).setDepth(113);
    this.objects = [this.g, this.label];
  }

  // Does the hero's hit box meet the post this step? Each swing counts once.
  take(box) {
    if (!box || box.id === this.lastId) return false;
    if (box.x1 < this.x - this.hw || box.x0 > this.x + this.hw || box.y1 < this.y || box.y0 > this.y + this.h) return false;
    this.lastId = box.id; this.leanV += box.dir * (0.05 + box.m.power * 0.045); this.flash = 4;
    this.count = this.countT > 0 ? this.count + 1 : 1; this.countT = 75;
    return true;
  }

  step() {
    this.leanV += -this.lean * 0.12; this.leanV *= 0.86; this.lean += this.leanV;
    if (this.flash > 0) this.flash--;
    if (this.countT > 0) this.countT--;
  }

  draw() {
    const g = this.g, px = this.x * TILE, py = (this.scene.room.h - this.y) * TILE, T = TILE;
    g.clear(); g.setPosition(px, py); g.setRotation(this.lean);
    const hot = this.flash > 0;
    g.fillStyle(hot ? 0xffffff : 0x2a2533, 1); g.fillRect(-0.08 * T, -0.5 * T, 0.16 * T, 0.5 * T);
    g.fillStyle(hot ? 0xffffff : 0x4a4358, 1); g.fillRect(-this.hw * T, -this.h * T, this.hw * 2 * T, 1.25 * T);
    g.fillStyle(hot ? 0xffffff : 0x35303f, 1); g.fillRect(-this.hw * T, -this.h * T, 0.22 * T, 1.25 * T);
    g.fillStyle(hot ? 0xffffff : 0xff4fd0, 1); g.fillRect(-this.hw * T, -1.25 * T, this.hw * 2 * T, 0.12 * T);
    g.fillStyle(hot ? 0xffffff : 0x8f8b98, 1); g.fillRect(-0.3 * T, -0.08 * T, 0.6 * T, 0.08 * T);
    this.label.setPosition(px, py - (this.h + 0.3) * T).setText(this.countT > 0 && this.count > 1 ? this.count + ' hits' : '').setAlpha(Math.min(1, this.countT / 20));
  }
}
