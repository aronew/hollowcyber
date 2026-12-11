// Her sidearm: an arc pistol that throws bolts of the same pink light as her soles.
// Times are the game's 50 Hz ticks; lengths are tiles; speeds are tiles a second.
//   cell          shots it holds. It refills on its own after a pause, and every blow she lands with fists or feet
//                 puts one back at once, so shooting and fighting feed each other.
//   shot          a tap: one fast bolt. She can fire running, in the air, sliding and off a wall (away from it).
//   blast         keep the button held after a shot and let go once it is full: a heavy bolt that goes through what
//                 it hits and shoves her back. The shove is slower than her run and never lifts her, so the gun
//                 cannot carry her anywhere her movement could not.
// The drawings for these are timed to the same numbers (tools/hero/motion.cjs): change both together.
import { MOVE as M } from './config.js';

export const GUN = {
  cell: 6, regenWait: 45, regenEvery: 12, meleeGain: 1,
  buffer: 5,                 // ticks a press is remembered
  chargeFrom: 8,             // ticks held before the charge shows
  shot: { name: 'shot', cost: 1, v: 34, range: 15, r: 0.16, cd: 8, pose: 9, power: 0, hitstop: 1, dmg: 2 },
  blast: { name: 'blast', cost: 2, hold: 28, v: 44, range: 24, r: 0.4, cd: 14, pose: 12, power: 2, hitstop: 6, dmg: 8, pierce: true, recoil: 6, recoilSteps: 7 },
};

// The bolts in flight. The scene gives it what the hero fired, steps it, and is told what each bolt met.
export class Bolts {
  constructor() { this.list = []; this.ids = 1e6; }
  reset() { this.list.length = 0; }
  // The bolt is seen from the muzzle (x0), but it is checked from just in front of her body, so something standing
  // inside her reach is still hit.
  spawn(s) { const back = s.back || 0; this.list.push({ kind: s.kind, g: GUN[s.kind], x: s.x - s.dir * back, y: s.y, x0: s.x, dir: s.dir, left: GUN[s.kind].range + back, id: ++this.ids, dead: false }); }

  // on.hit(bolt, target), on.wall(bolt), on.fade(bolt), on.fly(bolt)
  step(room, targets, on) {
    for (const b of this.list) {
      let go = b.g.v * M.DT;
      while (go > 0 && !b.dead) {
        const r = b.g.r;
        if (room.boxHit(b.x - r, b.y - r, b.x + r, b.y + r)) { b.dead = true; on.wall(b); break; }
        const box = { x0: b.x - r, x1: b.x + r, y0: b.y - r, y1: b.y + r, id: b.id, dir: b.dir, m: b.g };
        for (const t of targets) if (t.take(box)) { on.hit(b, t); if (!b.g.pierce) b.dead = true; }
        if (b.dead) break;
        const d = Math.min(0.25, go); go -= d; b.x += b.dir * d; b.left -= d;
        if (b.left <= 0 || b.x < -1 || b.x > room.w + 1) { b.dead = true; on.fade(b); }
      }
      if (!b.dead && (b.x - b.x0) * b.dir >= 0) on.fly(b);
    }
    this.list = this.list.filter(b => !b.dead);
  }
}
