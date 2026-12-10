// Wet floors. A CaptureFrame grabs everything drawn so far; each walkable surface then shows that picture upside
// down on the face just below it, squashed and darkened, like a road running toward the viewer.
// The lip grows with how far the camera is above the floor and disappears for floors above eye level.
import { W, H, TILE, f } from '../config.js';

const SQUASH = 0.62, NEAR_Z = -5;

export class Mirror {
  constructor(scene, room, depth) {
    this.room = room; this.on = true;
    scene.cameras.main.setForceComposite(true);
    this.capture = scene.add.captureFrame('scene_capture').setDepth(depth);
    this.strips = room.floorRuns().map(run => ({
      run,
      img: scene.add.image(0, 0, 'scene_capture').setOrigin(0, 0).setScrollFactor(0).setDepth(depth + 1).setTint(0xc4d2e6).setAlpha(0.95),
      shade: scene.add.image(0, 0, 'fadeDown').setOrigin(0, 0).setScrollFactor(0).setDepth(depth + 2),
      edge: scene.add.image(0, 0, 'px').setOrigin(0, 0).setScrollFactor(0).setDepth(depth + 3).setTint(0x8fa3c0).setAlpha(0.5),
    }));
    this.flip = -1;   // set to +1 by the scene if the captured texture turns out to be stored upside down
  }
  setVisible(v) { this.on = v; this.capture.setVisible(v); if (!v) for (const s of this.strips) { s.img.setVisible(false); s.shade.setVisible(false); s.edge.setVisible(false); } }
  update(scrollX, scrollY, camY) {
    if (!this.on) return;
    const grow = f(NEAR_Z) - 1;
    for (const s of this.strips) {
      const r = s.run, fy = (this.room.h - r.y) * TILE - scrollY;
      const a = Math.max(0, r.x0 * TILE - scrollX), b = Math.min(W, r.x1 * TILE - scrollX);
      const lip = Math.min(r.depth * TILE, (camY - r.y) * TILE * grow, H - fy);
      const show = b - a > 1 && lip > 2 && fy > 4 && fy < H;
      s.img.setVisible(show); s.shade.setVisible(show); s.edge.setVisible(show);
      if (!show) continue;
      const src = Math.min(fy, lip / SQUASH);                         // rows of the capture that get mirrored
      s.img.setCrop(a, fy - src, b - a, src).setScale(1, -SQUASH).setPosition(0, fy * (1 + SQUASH));
      s.shade.setPosition(a, fy).setDisplaySize(b - a, lip);
      s.edge.setPosition(a, fy).setDisplaySize(b - a, Math.max(1, TILE / 32));
    }
  }
}
