// Wet floors. A CaptureFrame grabs everything drawn so far, and walkable surfaces show that picture upside down:
//  - "top": the top of a floor running back from the play plane to the far edge of the structure. It is drawn
//    early, under the props that stand on it, so it uses the capture from the frame before.
//  - "lip": on a ledge, the face just below the floor line, squashed and darkened.
//  - "road": the room's main ground level is a street (fx/street.js draws its surface). Over the part in front of
//    the play plane this lays the scene mirrored 1:1, long streaks under every light, and ripple lines that break
//    both up. There is no edge at the floor line: the road behind it and the road in front are one surface.
//    A short break in the road (a drop to the room below) is an open shaft in the hero's lane only: the road carries
//    on behind it and, past a lip at `lipZ`, in front of it.
import * as Phaser from 'phaser';
import { W, H, TILE, f } from '../config.js';

const SQUASH = 0.62, NEAR_Z = -5, ADD = Phaser.BlendModes.ADD;
const LIP_Z = -2.5, MAX_SHAFT = 8;   // a shaft's near edge, and the widest break in the road that still counts as one

// Walkable top surfaces. `ground` means solid all the way down to the room's bottom edge.
export function surfaces(room) {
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
export function roadOf(room, runs) {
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
  if (!spans.length) return null;
  const gaps = [];
  for (let i = 1; i < spans.length; i++) if (spans[i].x0 - spans[i - 1].x1 <= MAX_SHAFT) gaps.push({ x0: spans[i - 1].x1, x1: spans[i].x0 });
  return { y, spans, gaps, lipZ: LIP_Z };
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
  // road: { y, spans } or null. streetZ: how far back the street runs behind the play plane.
  constructor(scene, room, depth, { roadDepth, roadZ, lipAlpha = 0.95, roadAlpha = 0.55, road = null, streetZ = roadZ, lights = [] }) {
    this.room = room; this.on = true; this.roadK = f(roadZ); this.streetK = f(streetZ); this.lipAlpha = lipAlpha; this.t = 0;
    scene.cameras.main.setForceComposite(true);
    this.capture = scene.add.captureFrame('scene_capture').setDepth(depth);
    const runs = surfaces(room); this.road = road;
    const onRoad = r => road && r.y === road.y && road.spans.some(s => r.x0 < s.x1 && r.x1 > s.x0);
    const img = (key, d) => scene.add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0).setDepth(d);
    const behind = (road?.gaps || []).map(g => ({ ...g, y: road.y, depth: 0, shaft: true }));     // the road behind each shaft
    this.strips = [...runs, ...behind].map(run => ({
      run, lip: !run.shaft && !onRoad(run), k: run.shaft || onRoad(run) ? this.streetK : this.roadK, kn: run.shaft ? this.roadK : 1,
      top: img('scene_capture', roadDepth).setTint(0xb8c8e0).setAlpha(onRoad(run) ? roadAlpha * 0.6 : roadAlpha),
      img: img('scene_capture', depth + 1).setTint(0xc4d2e6).setAlpha(lipAlpha),
      shade: img('fadeDown', depth + 2).setAlpha(lipAlpha),
      edge: img('px', depth + 3).setTint(0x8fa3c0).setAlpha(0.5),
    }));
    this.spans = [];
    if (road) {
      rippleTexture(scene, 'ripple_a', 7); rippleTexture(scene, 'ripple_b', 91);
      const u = Math.max(1, Math.round(TILE / 22));
      const lip = f(road.lipZ) - 1;
      this.gaps = road.gaps;
      this.spans = [...road.spans.map(span => ({ span, lip: 0 })), ...road.gaps.map(span => ({ span, lip }))].map(o => ({
        ...o,
        img: img('scene_capture', depth + 1.2).setTint(0xaebfd8).setAlpha(0.56),
        rip: ['ripple_a', 'ripple_b'].map((k, i) => scene.add.tileSprite(0, 0, 16, 16, k).setOrigin(0, 0).setScrollFactor(0).setDepth(depth + 1.8).setAlpha(i ? 0.8 : 0.55).setTileScale(u, u)),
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
    for (const s of this.spans) { s.img.setVisible(false); for (const r of s.rip) r.setVisible(false); }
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
      const far = H / 2 + (fy - H / 2) * s.k, back = Math.min(H / 2 + (fy - H / 2) * s.kn, H) - far;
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
    const drop = lip => lip ? Math.max(0, Math.round((fy - H / 2) * lip)) : 0;     // a shaft's road starts at its lip
    for (const s of this.spans) {
      const a = Math.max(0, Math.round(s.span.x0 * TILE - scrollX)), b = Math.min(W, Math.round(s.span.x1 * TILE - scrollX));
      const d = drop(s.lip), src = Math.min(fy, tall), show = b - a > 1 && src - d > 1 && fy > 4;
      s.img.setVisible(show);
      for (const r of s.rip) r.setVisible(show);
      if (!show) continue;
      s.img.setCrop(a, fy - src, b - a, src - d).setScale(1, -1).setPosition(0, fy * 2);
      s.rip.forEach((r, i) => {
        const top = Math.max(d, i ? Math.round(tall * 0.3) : 2);       // the second set only nearer the camera
        r.setPosition(a, fy + top).setSize(b - a, Math.max(1, tall - top));
        r.tilePositionX = a + scrollX + (i ? -9 : 6) * this.t; r.tilePositionY = top + i * 23;
      });
    }
    const lipPx = drop(f(this.road.lipZ) - 1);
    for (const { l, s, k } of this.streaks) {
      const x = W / 2 + (l.x * TILE - W / 2) * k - scrollX * k, wide = (l.w || 1.1) * TILE * k;
      const show = tall > 1 && fy > 4 && x > -wide && x < W + wide;
      s.setVisible(show);
      if (!show) continue;
      const d = this.gaps.some(g => x > g.x0 * TILE - scrollX && x < g.x1 * TILE - scrollX) ? lipPx : 0;
      s.setPosition(Math.round(x), fy + d).setDisplaySize(wide, Math.max(tall, TILE * 2) * 1.05);
    }
  }
}
