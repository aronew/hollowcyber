// The street. The room's main ground level is one flat surface that runs from the building line behind the play
// plane to the camera. Behind the play plane it is drawn as flat strips (pavement, kerb, far lane); in front of it
// as dark asphalt that fills the frame below the floor line (fx/mirror.js lays the wet reflections over that).
// Paint on the road - a crossing, lane dashes - is placed at its real depth, so it slides with the ground and the
// eye reads one surface running toward the camera.
// A short break in the road (road.gaps) is an open shaft in the hero's lane: the street carries on behind it from
// cfg.holeBack and in front of it from road.lipZ, so everything standing nearer the camera still stands on road.
import { W, H, TILE, f } from '../config.js';
import { num, mix } from '../look/palette.js';

export class Street {
  // road: { y, spans, gaps, lipZ } from fx/mirror.js. cfg: { back, kerbFar, holeBack, crossing, lines }.
  // camH: usual camera height above the road.
  constructor(scene, room, road, pal, cfg, camH, { depthBack = 57, depthFront = 151 } = {}) {
    this.room = room; this.road = road;
    const flat = d => scene.add.image(0, 0, 'px').setOrigin(0, 0).setScrollFactor(0).setDepth(d);
    const asphalt = mix(pal.face, pal.haze, 0.1), slab = mix(pal.steel, pal.face, 0.35), kerb = mix(pal.kerb, pal.face, 0.35);
    const bands = [[cfg.back, cfg.kerbFar, slab], [cfg.kerbFar, cfg.kerbFar - 0.35, kerb], [cfg.kerbFar - 0.35, 0, asphalt]];
    const gaps = road.gaps || [], lip = f(road.lipZ ?? -2.5) - 1, holeK = f(cfg.holeBack ?? 3);
    const parts = [...road.spans.map(span => ({ span, kMax: 1, lip: 0 })), ...gaps.map(span => ({ span, kMax: holeK, lip }))];
    this.strips = parts.flatMap(({ span, kMax }) => bands.map(([z0, z1, col]) => ({ span, k0: f(z0), k1: Math.min(f(z1), kMax), im: flat(depthBack).setTint(num(col)) })));
    this.fronts = parts.map(({ span, lip }) => ({ span, lip, base: flat(depthFront).setTint(num(mix(pal.face, '#000000', 0.35))), shade: scene.add.image(0, 0, 'fadeRoad').setOrigin(0, 0).setScrollFactor(0).setDepth(depthFront + 0.4) }));
    // the shaft itself: its far wall catches a little street light and falls away to black; the near rim is lit
    this.holes = gaps.map(span => ({
      span, k0: holeK, k1: 1 + lip, dark: flat(depthBack - 0.5).setTint(num(mix(pal.face, '#000000', 0.15))),
      deep: scene.add.image(0, 0, 'fadeDown').setOrigin(0, 0).setScrollFactor(0).setDepth(depthBack - 0.4),
      rim: flat(depthFront + 0.45).setTint(num(kerb)).setAlpha(0.5),
    }));

    // paint: flat rectangles lying on the road, w tiles wide and dz deep, with their far edge at depth z
    this.lipZ = road.lipZ ?? -2.5; this.holeBack = cfg.holeBack ?? 3;
    this.shafts = gaps.map(g => [g.x0, g.x1]);                          // paint between a shaft's two edges is hidden over it
    const x0 = road.spans[0].x0, x1 = road.spans[road.spans.length - 1].x1, known = new Set(gaps.map(g => g.x0));
    this.ends = [[-99, x0], [x1, room.w + 99]];                         // paint never runs off the road
    for (let i = 1; i < road.spans.length; i++) if (!known.has(road.spans[i - 1].x1)) this.ends.push([road.spans[i - 1].x1, road.spans[i].x0]);
    this.marks = [];
    const white = mix(pal.steelLit, pal.cold, 0.25);
    const mark = (x, z, w, dz, a) => {
      const k = f(z), near = Math.min(1, Math.max(0, -z / 13)), x0 = W / 2 + (x * TILE - W / 2) * k;
      const im = scene.add.image(x0, H / 2 + ((room.h - road.y) * TILE - H / 2) * k, 'px').setOrigin(0, 0).setScrollFactor(k)
        .setDepth(z < 0 ? depthFront + 0.5 : depthBack + 0.5).setTint(num(mix(white, pal.face, 0.25 + near * 0.6))).setAlpha(a)
        .setDisplaySize(w * TILE * k, Math.max(1, Math.round(camH * TILE * (f(z - dz) - k))));
      this.marks.push({ im, x0, x1: x0 + w * TILE * k, k, inShaft: z - dz < this.holeBack && z > this.lipZ });
    };
    if (cfg.crossing) {
      const { x: [x0, x1], z: [zf, zn] } = cfg.crossing;
      for (let z = zf; z > zn; z -= 1) mark(x0, z, x1 - x0, 0.5, z < 0 ? 0.5 : 0.6);
    }
    for (const l of cfg.lines || []) {
      const cx = cfg.crossing ? cfg.crossing.x : [1e9, -1e9];
      for (let x = (l.from ?? 0); x < (l.to ?? room.w); x += l.dash + l.gap) if (x + l.dash < cx[0] - 0.6 || x > cx[1] + 0.6) mark(x, l.z, l.dash, l.dz, l.a ?? 0.5);
    }
  }

  update(scrollX, scrollY) {
    const fy = Math.round((this.room.h - this.road.y) * TILE - scrollY), below = fy - H / 2;   // floor line on screen
    // paint slides at its own depth, so it is hidden while it would run off the road or cross an open shaft
    const over = (a, b, list) => list.some(([p0, p1]) => a < p1 * TILE - scrollX + 2 && b > p0 * TILE - scrollX - 2);
    for (const m of this.marks) {
      const a = m.x0 - scrollX * m.k, b = m.x1 - scrollX * m.k;
      m.im.setVisible(b > 0 && a < W && !over(a, b, this.ends) && !(m.inShaft && over(a, b, this.shafts)));
    }
    for (const s of [...this.strips, ...this.holes, ...this.fronts]) {
      const a = Math.max(0, Math.round(s.span.x0 * TILE - scrollX)), b = Math.min(W, Math.round(s.span.x1 * TILE - scrollX));
      const wide = b - a > 1 && below > 4;
      if (s.im || s.dark) {                                             // a strip behind the play plane, or a shaft
        const y0 = Math.round(H / 2 + below * s.k0), y1 = Math.round(H / 2 + below * s.k1), show = wide && y1 > y0 && y0 < H;
        (s.im || s.dark).setVisible(show);
        if (show) (s.im || s.dark).setPosition(a, y0).setDisplaySize(b - a, y1 - y0);
        if (s.rim) {
          s.deep.setVisible(show); s.rim.setVisible(show && y1 < H);
          if (show) { s.deep.setPosition(a, y0).setDisplaySize(b - a, y1 - y0); s.rim.setPosition(a, y1).setDisplaySize(b - a, 1); }
        }
        continue;
      }
      const top = fy + (s.lip ? Math.round(below * s.lip) : 0), tall = H - fy, show = wide && top < H;   // the road in front
      s.base.setVisible(show); s.shade.setVisible(show);
      if (!show) continue;
      s.base.setPosition(a, top).setDisplaySize(b - a, H - top);
      const cut = Math.min(63, 64 * (top - fy) / tall);                 // the shade keeps its gradient where the road starts lower
      s.shade.setCrop(0, cut, 4, 64 - cut).setPosition(a, fy).setDisplaySize(b - a, tall);
    }
  }
}
