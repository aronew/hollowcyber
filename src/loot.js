// What a room holds that she can take: the reason to walk down a dead end.
//   pickup          a mote of currency: touch it                       +5
//   currency-rock   a cache: three blows (or bolts), currency each     +5 +5 +10
//   chest           one blow                                           +40
//   health-shard    touch: her health is made whole
//   energy-shard    touch: the gun's cell is filled
//   charm           a cell of charge, at the end of a sealed branch or in a vault whose tool she already has
// `money` is credits: they buy plating at a relay's stall, and go with the run. What is taken stays taken for the
// run. Positions are tiles, y up; (x, y) is on the floor.
import { TILE } from './config.js';

export const LOOT = new Set(['pickup', 'currency-rock', 'chest', 'health-shard', 'energy-shard', 'charm']);
const STRUCK = { 'currency-rock': 3, chest: 1 }, GOLD = 0xe9c46a;

export class Loot {
  constructor(scene) { this.scene = scene; this.taken = new Set(); this.money = 0; this.list = []; this.g = scene.add.graphics().setDepth(12); }

  enter(room, glow, gloom) {
    this.room = room; this.glow = glow; this.g.setDepth(gloom ? 152 : 12);
    this.list = room.objects.map(([kind, x, y], i) => ({ kind, x, y, key: room.id + ':' + i, hits: STRUCK[kind] || 0, lastId: 0, flash: 0, gone: false })).filter(o => LOOT.has(o.kind) && !this.taken.has(o.key));
    for (const o of this.list) if (o.hits) o.take = box => this.strike(o, box);
  }
  targets() { return this.list.filter(o => o.take && !o.gone); }
  spark(o, n) { this.scene.foes.burst(o.x, o.y + 0.5, '#e9c46a', n); }
  strike(o, box) {
    const big = o.kind === 'core' ? 1.6 : 0;
    if (o.gone || !box || box.id === o.lastId || box.x1 < o.x - 0.7 - big || box.x0 > o.x + 0.7 + big || box.y1 < o.y || box.y0 > o.y + 1 + big * 2) return false;
    o.lastId = box.id; o.flash = 5; o.hits--;
    if (o.kind === 'core') { this.scene.foes.burst(o.x, o.y + 1.4, '#ff5fa8', o.hits ? 10 : 60); this.scene.heroView.fx.shake(0.4); if (!o.hits) { o.gone = true; o.done(); } return true; }
    this.money += o.kind === 'chest' ? 40 : o.hits ? 5 : 10; this.spark(o, o.hits ? 5 : 14);
    if (!o.hits) { o.gone = true; this.taken.add(o.key); }
    return true;
  }
  // Touching. Returns the kinds she took this step.
  step(h) {
    const got = [];
    for (const o of this.list) {
      if (o.flash > 0) o.flash--;
      if (o.gone || o.hits || o.kind === 'core' || Math.abs(h.x - o.x) > 0.75 || h.y > o.y + 1.5 || h.y + h.ht < o.y + 0.3) continue;
      o.gone = true; this.taken.add(o.key); got.push(o.kind); this.spark(o, 8);
      if (o.kind === 'pickup') this.money += 5;
    }
    return got;
  }
  draw(time) {
    const g = this.g, T = TILE, H = this.room.h, u = Math.max(1, Math.round(T / 22)), R = Math.round; g.clear();
    for (const o of this.list) {
      if (o.gone) continue;
      const x = R(o.x * T), y = R((H - o.y) * T), hot = o.flash > 0;
      if (o.kind === 'core') {                                           // the core: a dark heart in rings, brighter each blow
        const yy = y - R(T * 1.6), beat = 0.6 + 0.4 * Math.sin(time / (90 + o.hits * 22)), col = hot ? 0xffffff : 0xff5fa8;
        g.fillStyle(col, 0.08 + 0.06 * beat); g.fillCircle(x, yy, 46); g.lineStyle(2, col, 0.5 * beat); g.strokeCircle(x, yy, 30 + 4 * beat); g.lineStyle(1, col, 0.35); g.strokeCircle(x, yy, 22);
        g.fillStyle(0x05060a, 1); g.fillTriangle(x - 16, yy, x + 16, yy, x, yy - 22); g.fillTriangle(x - 16, yy, x + 16, yy, x, yy + 22);
        g.fillStyle(col, 1); g.fillTriangle(x - 8, yy, x + 8, yy, x, yy - 11); g.fillTriangle(x - 8, yy, x + 8, yy, x, yy + 11);
        g.fillStyle(0x05060a, 1); g.fillRect(x - 3, y - R(T * 0.6), 6, R(T * 0.6));
      } else if (o.kind === 'currency-rock') {
        for (let i = 0; i < o.hits; i++) { const hh = R(T * (0.5 + 0.25 * (i % 2))), xx = x + (i - 1) * 5 * u; g.fillStyle(hot ? 0xffffff : GOLD, 1); g.fillTriangle(xx - 3 * u, y, xx + 3 * u, y, xx, y - hh); g.fillStyle(0xffffff, 0.8); g.fillRect(xx - u / 2, y - hh + 2 * u, u, 3 * u); }
      } else if (o.kind === 'chest') {
        g.fillStyle(hot ? 0xffffff : 0x0b0a12, 1); g.fillRect(x - 7 * u, y - 8 * u, 14 * u, 8 * u); g.fillStyle(GOLD, 1); g.fillRect(x - 7 * u, y - 8 * u, 14 * u, 2 * u); g.fillRect(x - 7 * u, y - 8 * u, u, 8 * u); g.fillRect(x + 6 * u, y - 8 * u, u, 8 * u); g.fillStyle(0xffffff, 1); g.fillRect(x - u, y - 5 * u, 2 * u, 2 * u);
      } else {
        const col = o.kind === 'pickup' ? parseInt(this.glow.slice(1), 16) : o.kind === 'health-shard' ? 0xff6a8a : o.kind === 'charm' ? 0x7ae8ff : 0x8ad8ff, big = o.kind === 'pickup' ? 1 : 1.6;
        const yy = y - R(T * 0.9) + R(Math.sin(time / 300 + o.x) * 2 * u);
        g.fillStyle(col, 0.25); g.fillCircle(x, yy, 7 * u * big); g.fillStyle(col, 1); g.fillRect(x - u, yy - R(3 * u * big), 2 * u, R(6 * u * big)); g.fillRect(x - R(3 * u * big), yy - u, R(6 * u * big), 2 * u); g.fillStyle(0xffffff, 1); g.fillRect(x - u, yy - u, 2 * u, 2 * u);
      }
    }
  }
}
