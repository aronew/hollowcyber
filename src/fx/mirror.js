// Wet floors. A CaptureFrame grabs everything drawn so far, and walkable surfaces show that picture upside down:
//  - "top": the top of a floor running back from the play plane to the far edge of the structure. It is drawn
//    early, under the props that stand on it, so it uses the capture from the frame before.
//  - "lip": on a ledge, the face just below the floor line, squashed and darkened.
//  - "road": the room's main ground level runs all the way toward the camera as wet road. It fills the frame below the
//    floor line with the scene mirrored 1:1, long streaks under every light, and ripple lines that break both up.
import * as Phaser from 'phaser';
import { W, H, TILE, f } from '../config.js';

const SQUASH = 0.62, NEAR_Z = -5, ADD = Phaser.BlendModes.ADD;

// Walkable top surfaces. `ground` means solid all the way down to the room's bottom edge.
function surfaces(room) {
  const runs = [];
  for (let ty = 0; ty < room.h - 1; ty++) {
    let run = null;
    for (let x = 0; x <= room.w; x++) {
      const isFloor = x < room.w && room.solid(x, ty) && !room.solid(x, ty + 1);
      let depth = 0, ground = false;
      if (isFloor) { while (depth <= ty && room.solid(x, ty - depth)) depth++; ground = depth > ty; depth = Math.min(depth, 2); }
      if (isFloor && run && run.depth === depth && run.ground === ground) { run.x1 = x + 1; continue; }
      if (run) { runs.push(run); run = null; }
      if (isFloor) run = { x0: x, x1: x + 1, y: ty + 1, depth, ground };
    }
  }
  return runs;
}

// The road: the ground height with the most floor, and the stretches of the room that are solid right under it
// (so raised blocks standing on the road keep their faces and the road passes in front of them).
function roadOf(room, runs) {
  const len = new Map();
  for (const r of runs) if (r.ground) len.set(r.y, (len.get(r.y) || 0) + r.x1 - r.x0);
  if (!len.size) return null;
  const y = [...len].sort((a, b) => b[1] - a[1])[0][0], spans = [];
  const under = x => { for (let k = y - 1; k >= 0; k--) if (!room.solid(x, k)) return false; return true; };
  let s = null;
  for (let x = 0; x <= room.w; x++) {
    const ok = x < room.w && under(x);
    if (ok) { s = s || { x0: x, x1: x, floor: 0 }; s.x1 = x + 1; if (!room.solid(x, y)) s.floor++; }
    else if (s) { if (s.floor >= 3) spans.push(s); s = null; }
  }
  return spans.length ? { y, spans } : null;
}

function rippleTexture(scene, key, seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d'); let n = seed;
  const rnd = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = '#04060a';
  for (let y = 0; y < c.height; y++) {
    const cover = 0.12 + rnd() * 0.5; let x = rnd() * 20;
    while (x < c.width) { const w = 3 + rnd() * 22; if (rnd() < cover) g.fillRect(Math.floor(x), y, Math.ceil(w), 1); x += w + 2 + rnd() * 10; }
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}

export class Mirror {
  // lights: [{ x, y, z, color, a, w, blink, phase }] with y the floor they shine on
  constructor(scene, room, depth, { roadDepth, roadZ, lipAlpha = 0.95, roadAlpha = 0.55, deep = false, lights = [] }) {
    this.room = room; this.on = true; this.roadK = f(roadZ); this.lipAlpha = lipAlpha; this.t = 0;
    scene.cameras.main.setForceComposite(true);
    this.capture = scene.add.captureFrame('scene_capture').setDepth(depth);
    const runs = surfaces(room), road = this.road = deep ? roadOf(room, runs) : null;
    const onRoad = r => road && road.spans.some(s => r.x0 < s.x1 && r.x1 > s.x0);
    const img = (key, d) => scene.add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0).setDepth(d);
    this.strips = runs.map(run => ({
      run, lip: !onRoad(run),
      top: img('scene_capture', roadDepth).setTint(0xb8c8e0).setAlpha(roadAlpha),
      img: img('scene_capture', depth + 1).setTint(0xc4d2e6).setAlpha(lipAlpha),
      shade: img('fadeDown', depth + 2).setAlpha(lipAlpha),
      edge: img('px', depth + 3).setTint(0x8fa3c0).setAlpha(0.5),
    }));
    this.spans = [];
    if (road) {
      rippleTexture(scene, 'ripple_a', 7); rippleTexture(scene, 'ripple_b', 91);
      const u = Math.max(1, Math.round(TILE / 22));
      this.spans = road.spans.map(span => ({
        span,
        base: img('px', depth + 1).setTint(0x04060a),
        img: img('scene_capture', depth + 1.2).setTint(0xaebfd8).setAlpha(0.62),
        shade: img('fadeRoad', depth + 1.4),
        rip: ['ripple_a', 'ripple_b'].map((k, i) => scene.add.tileSprite(0, 0, 16, 16, k).setOrigin(0, 0).setScrollFactor(0).setDepth(depth + 1.8).setAlpha(i ? 0.8 : 0.55).setTileScale(u, u)),
        edge: img('px', depth + 2).setTint(0x9db0cc).setAlpha(0.55),
      }));
      this.streaks = lights.filter(l => l.y === road.y && road.spans.some(s => l.x >= s.x0 && l.x <= s.x1)).map(l => {
        const s = scene.add.image(0, 0, 'streak').setOrigin(0.5, 0).setScrollFactor(0).setDepth(depth + 1.6).setBlendMode(ADD).setTint(l.color).setAlpha(Math.min(1, (l.a ?? 0.8) * 1.25));
        if (l.blink) scene.tweens.add({ targets: s, alpha: 0.03, duration: l.blink, delay: l.phase || 0, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [2] });
        return { l, s, k: f(l.z) };
      });
    }
    this.frames = 0;
  }
  setLip(alpha) { this.lipAlpha = alpha; for (const s of this.strips) { s.img.setAlpha(alpha); s.shade.setAlpha(alpha); } }
  setVisible(v) {
    this.on = v; this.capture.setVisible(v);
    if (v) return;
    for (const s of this.strips) for (const k of ['top', 'img', 'shade', 'edge']) s[k].setVisible(false);
    for (const s of this.spans) { for (const k of ['base', 'img', 'shade', 'edge']) s[k].setVisible(false); for (const r of s.rip) r.setVisible(false); }
    for (const s of this.streaks || []) s.s.setVisible(false);
  }
  update(scrollX, scrollY, camY, dt = 0) {
    if (!this.on) return;
    this.t += dt;
    const grow = f(NEAR_Z) - 1, ready = this.frames++ > 1;
    for (const s of this.strips) {
      const r = s.run, fy = (this.room.h - r.y) * TILE - scrollY;
      const a = Math.max(0, r.x0 * TILE - scrollX), b = Math.min(W, r.x1 * TILE - scrollX);
      const wide = b - a > 1 && fy > 4;

      // top: from the far edge (the floor line seen at the back of the structure) down to the floor line
      const far = H / 2 + (fy - H / 2) * this.roadK, back = Math.min(fy, H) - far;
      const showTop = ready && wide && back > 2 && far > 2 && far < H;
      s.top.setVisible(showTop);
      if (showTop) {
        const src = Math.min(far, back);
        s.top.setCrop(a, far - src, b - a, src).setScale(1, -1).setPosition(0, far * 2);
      }

      // lip: below the floor line
      const lip = Math.min(r.depth * TILE, (camY - r.y) * TILE * grow, H - fy);
      const show = s.lip && wide && lip > 2 && fy < H && this.lipAlpha > 0.01;
      s.img.setVisible(show); s.shade.setVisible(show); s.edge.setVisible(show);
      if (!show) continue;
      const src = Math.min(fy, lip / SQUASH);
      s.img.setCrop(a, fy - src, b - a, src).setScale(1, -SQUASH).setPosition(0, fy * (1 + SQUASH));
      s.shade.setPosition(a, fy).setDisplaySize(b - a, lip);
      s.edge.setPosition(a, fy).setDisplaySize(b - a, Math.max(1, TILE / 32));
    }
    if (!this.road) return;
    const fy = Math.round((this.room.h - this.road.y) * TILE - scrollY), tall = H - fy;
    for (const s of this.spans) {
      const a = Math.max(0, Math.round(s.span.x0 * TILE - scrollX)), b = Math.min(W, Math.round(s.span.x1 * TILE - scrollX));
      const show = b - a > 1 && tall > 1 && fy > 4;
      for (const k of ['base', 'img', 'shade', 'edge']) s[k].setVisible(show);
      for (const r of s.rip) r.setVisible(show);
      if (!show) continue;
      const src = Math.min(fy, tall);
      s.base.setPosition(a, fy).setDisplaySize(b - a, tall);
      s.img.setCrop(a, fy - src, b - a, src).setScale(1, -1).setPosition(0, fy * 2);
      s.shade.setPosition(a, fy).setDisplaySize(b - a, tall);
      s.edge.setPosition(a, fy).setDisplaySize(b - a, Math.max(1, Math.round(TILE / 32)));
      s.rip.forEach((r, i) => {
        const top = i ? Math.round(tall * 0.3) : 2;                    // the second set only nearer the camera
        r.setPosition(a, fy + top).setSize(b - a, Math.max(1, tall - top));
        r.tilePositionX = a + scrollX + (i ? -9 : 6) * this.t; r.tilePositionY = top + i * 23;
      });
    }
    for (const { l, s, k } of this.streaks) {
      const x = W / 2 + (l.x * TILE - W / 2) * k - scrollX * k, wide = (l.w || 1.1) * TILE * k;
      const show = tall > 1 && fy > 4 && x > -wide && x < W + wide;
      s.setVisible(show);
      if (show) s.setPosition(Math.round(x), fy).setDisplaySize(wide, Math.max(tall, TILE * 2) * 1.05);
    }
  }
}
