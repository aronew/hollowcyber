// The grapple: a line of light from her glove to an anchor. It only ever takes hold of an anchor, never of a wall or
// a ceiling, so where she can go with it is decided by where anchors are put.
// Lengths are tiles, speeds tiles a second, times the game's 50 Hz ticks.
//   range        how far away an anchor can be
//   throw        ticks the line takes to reach it; she hangs still in the air for them
//   reel         she is pulled straight at it, from v0 up to v1
//   hang         her feet hang this far under the anchor when the button is still held as she arrives
//   fling        let go of the button on the way and she is thrown on past the anchor: at least this much upward
//                speed, and sideways like a wall kick. Her second jump and her air dash come back either way.
// The kit's movement search does not know the grapple: a room is proved passable without it. Anchors must be placed
// by hand, where they open a faster line or a secret and never the only way past a lock, unless the grapple is
// itself made one of the abilities that locks are built on.
import { TILE } from './config.js';

export const GRAPPLE = { range: 8.5, min: 1.5, throw: 3, v0: 16, v1: 30, accel: 1.4, hang: 2.2, flingUp: 11, flingMax: 15, buffer: 6, cd: 8 };

// For the look test only: anchors hung in open air above the floor near where she starts, one every nine tiles or so.
export function demoAnchors(room, spawn) {
  const out = [];
  for (let x = Math.max(3, Math.floor(spawn[0]) - 30); x < Math.min(room.w - 3, spawn[0] + 60); x++) {
    if (out.length && x - out[out.length - 1].x < 9) continue;
    for (let fy = Math.floor(spawn[1]) + 3; fy >= Math.floor(spawn[1]) - 6; fy--) {
      if (!room.solid(x, fy - 1) || room.solid(x, fy)) continue;                  // fy: standing height on a floor here
      const y = fy + 5 + (out.length % 2);
      if (!room.boxHit(x - 1.5, fy, x + 2.5, y + 1.5)) out.push({ x: x + 0.5, y: y + 0.5 });
      break;
    }
  }
  return out;
}

// Is there nothing solid between two points?
export function clear(room, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.4);
  for (let i = 1; i < n; i++) { const t = i / n; if (room.solid(Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false; }
  return true;
}

// How an anchor is shown: a small hovering drone with a ring of her light. The one she would take is marked.
export class AnchorView {
  constructor(scene, anchors) {
    this.scene = scene; this.anchors = anchors;
    this.g = scene.add.graphics().setDepth(105);
    this.objects = [this.g];
  }
  draw(time, aim, held) {
    const g = this.g, T = TILE, p = Math.max(1, Math.round(T / 22)); g.clear();
    for (const a of this.anchors) {
      const x = Math.round(a.x * T), y = Math.round((this.scene.room.h - a.y) * T + Math.sin(time / 600 + a.x) * 1.5 * p), on = a === aim, hot = a === held;
      g.fillStyle(0x15121a, 1); g.fillRect(x - 4 * p, y - 5 * p, 8 * p, 3 * p); g.fillRect(x - 2 * p, y - 7 * p, 4 * p, 2 * p);     // the body
      g.fillStyle(0x57525f, 1); g.fillRect(x - 3 * p, y - 5 * p, 6 * p, p);
      g.fillStyle(0x8f8b98, 1); g.fillRect(x - 6 * p, y - 7 * p, 3 * p, p); g.fillRect(x + 3 * p, y - 7 * p, 3 * p, p);             // rotors
      const c = hot ? 0xffffff : on ? 0xffb6ee : 0xff4fd0;                                                                         // the ring under it
      g.fillStyle(c, on || hot ? 1 : 0.75);
      g.fillRect(x - 3 * p, y - 2 * p, 6 * p, p); g.fillRect(x - 3 * p, y + 3 * p, 6 * p, p); g.fillRect(x - 4 * p, y - p, p, 4 * p); g.fillRect(x + 3 * p, y - p, p, 4 * p);
      if (on && !hot) {                                                                                                            // brackets round the one in reach
        const r = (8 + Math.sin(time / 120) * 1) * p; g.fillStyle(0xffffff, 0.9);
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillRect(x + sx * r - (sx > 0 ? 3 * p : 0), y + sy * r, 3 * p, p); g.fillRect(x + sx * r - (sx > 0 ? p : 0), y + sy * r - (sy > 0 ? 2 * p : 0), p, 3 * p); }
      }
    }
  }
}
