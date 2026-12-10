// Placeholder shapes. Everything is drawn on a canvas in tiles with y up, so the same code can draw a shape at any
// depth: a far layer just gets fewer pixels per tile. Each canvas is kept in `registry` so it can be exported as a
// paint guide later.
import { TILE, f } from '../config.js';
import { mix } from './palette.js';

export const registry = new Map();

export function layer(key, rect, ppt) {
  const [x0, y0, x1, y1] = rect;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil((x1 - x0) * ppt));
  c.height = Math.max(1, Math.ceil((y1 - y0) * ppt));
  const g = c.getContext('2d');
  g.setTransform(ppt, 0, 0, -ppt, -x0 * ppt, y1 * ppt);
  registry.set(key, { canvas: c, rect, ppt });
  return { key, c, g, ppt, rect, px: 1 / ppt };
}

export function addTexture(scene, L) {
  if (scene.textures.exists(L.key)) scene.textures.remove(L.key);
  scene.textures.addCanvas(L.key, L.c);
  return L.key;
}

// Text that reads the right way up on a y-up canvas. `size` is the cap height in tiles.
export function text(g, str, x, y, size, color, align = 'left', font = '700 100px ui-monospace, Menlo, Consolas, monospace') {
  g.save(); g.translate(x, y); g.scale(size / 72, -size / 72);
  g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  g.fillText(str, 0, 0); g.restore();
}

export function poly(g, pts, color) {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = color; g.fill();
}
export function disc(g, x, y, r, color) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill(); }
export function box(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }

// How much a shape at depth z fades into the weather.
export const hazeAt = z => Math.min(0.85, 1 - Math.pow(f(Math.max(0, z)), 0.9));

// ---------- props (local tiles, origin bottom-left, size w x h) ----------

export const PROPS = {
  lampPost(g, w, h, c) {
    box(g, 0.14, 0, 0.42, 0.3, c.steel);
    box(g, 0.29, 0, 0.12, h - 0.2, c.steel);
    box(g, 0.29, 0, 0.03, h - 0.2, c.steelLit);
    box(g, 0.29, h - 0.3, w - 0.29, 0.1, c.steel);
    box(g, w - 0.62, h - 0.44, 0.62, 0.16, c.steel);
    box(g, w - 0.56, h - 0.5, 0.5, 0.07, c.amber);
  },
  apc(g, w, h, c) {
    const wheelR = 0.46;
    poly(g, [[0.2, 0.5], [w - 0.9, 0.5], [w, 1.0], [w - 0.35, 1.62], [0.35, 1.62], [0, 1.2]], c.body);
    poly(g, [[0.35, 1.62], [w - 0.35, 1.62], [w - 0.45, 1.7], [0.45, 1.7]], c.rim);
    box(g, w * 0.22, 1.62, w * 0.46, h - 1.62 - 0.25, c.body);
    box(g, w * 0.22, h - 0.33, w * 0.46, 0.08, c.rim);
    box(g, w * 0.34, h - 0.25, w * 0.2, 0.25, c.body2);
    box(g, w * 0.66, 1.8, 0.9, 0.09, c.body2);                       // gun barrel stub
    box(g, w - 1.25, 1.15, 0.7, 0.22, c.amber);                       // lit driver slit
    box(g, 0.08, 1.08, 0.12, 0.2, c.red);                             // tail light
    box(g, 0.6, 0.95, w - 2.4, 0.07, c.accent);                       // unit stripe
    for (let i = 0; i < 4; i++) {
      const wx = 0.75 + i * (w - 1.6) / 3;
      disc(g, wx, wheelR, wheelR, c.dark); disc(g, wx, wheelR, wheelR * 0.42, c.body2);
    }
    box(g, w * 0.3, h - 0.02, 0.04, 0.02, c.rim);
  },
  truck(g, w, h, c) {
    box(g, 0, 0.55, w - 1.7, h - 0.55, c.body);
    box(g, 0, h - 0.08, w - 1.7, 0.08, c.rim);
    for (let x = 0.5; x < w - 2; x += 0.9) box(g, x, 0.7, 0.05, h - 0.9, c.body2);
    poly(g, [[w - 1.6, 0.55], [w, 0.55], [w, 1.3], [w - 0.45, 1.95], [w - 1.6, 1.95]], c.body);
    poly(g, [[w - 1.25, 1.35], [w - 0.18, 1.35], [w - 0.5, 1.8], [w - 1.25, 1.8]], c.cold);
    box(g, w - 0.1, 0.8, 0.1, 0.16, c.amber);
    box(g, 0, 0.8, 0.1, 0.16, c.red);
    for (const wx of [0.8, 1.75, w - 0.9]) { disc(g, wx, 0.42, 0.42, c.dark); disc(g, wx, 0.42, 0.17, c.body2); }
  },
  barrier(g, w, h, c) {
    poly(g, [[0, 0], [w, 0], [w - 0.12, 0.25], [w - 0.3, h], [0.3, h], [0.12, 0.25]], c.body2);
    g.save(); g.beginPath(); g.rect(0.3, h * 0.5, w - 0.6, h * 0.34); g.clip();
    for (let x = -1; x < w + 1; x += 0.5) poly(g, [[x, h * 0.5], [x + 0.25, h * 0.5], [x + 0.6, h * 0.84], [x + 0.35, h * 0.84]], c.amberDim);
    g.restore();
    box(g, 0.3, h - 0.04, w - 0.6, 0.04, c.rim);
  },
  booth(g, w, h, c) {
    box(g, 0.15, 0, w - 0.3, h - 0.25, c.body);
    box(g, 0, h - 0.3, w, 0.3, c.body2);
    box(g, 0, h - 0.34, w, 0.07, c.accent);                           // neon trim
    box(g, 0.45, 1.05, w - 1.5, 1.15, c.cold);                        // lit window
    box(g, 0.45, 1.6, w - 1.5, 0.05, c.body);
    box(g, w - 0.9, 0, 0.6, 2.2, c.body2);                            // door
    box(g, 0.15, 0, 0.05, h - 0.25, c.rim);
  },
  ticker(g, w, h, c, o) {
    box(g, 0, 0, w, h, c.dark);
    box(g, 0, 0, w, 0.06, c.steelLit); box(g, 0, h - 0.06, w, 0.06, c.steelLit);
    box(g, 0.15, 0.16, w - 0.3, h - 0.32, '#160405');
    text(g, o.text, w / 2, 0.36, h - 0.72, c.red, 'center');
    // LED grid: knock thin dark lines through the letters
    g.fillStyle = '#16040599';
    for (let x = 0.15; x < w - 0.15; x += 0.125) g.fillRect(x, 0.16, 0.03, h - 0.32);
    for (let y = 0.16; y < h - 0.16; y += 0.125) g.fillRect(0.15, y, w - 0.3, 0.03);
  },
  hanger(g, w, h, c) { box(g, 0, 0, w, h, c.steel); box(g, 0, 0, w * 0.3, h, c.steelLit); },
  fixture(g, w, h, c) { box(g, 0, h * 0.4, w, h * 0.6, c.steel); box(g, w * 0.1, 0, w * 0.8, h * 0.4, c.amber); },
  fence(g, w, h, c) {
    for (let x = 0; x <= w - 0.1; x += 2) box(g, x, 0, 0.1, h, c.steel);
    box(g, 0, h - 0.1, w, 0.08, c.steelLit); box(g, 0, h * 0.5, w, 0.05, c.steel); box(g, 0, 0.12, w, 0.05, c.steel);
  },
  crates(g, w, h, c) {
    box(g, 0, 0, 1.3, 1.0, c.body); box(g, 1.4, 0, 1.1, 0.8, c.body2); box(g, 0.25, 1.0, 1.0, 0.75, c.body2);
    box(g, 0, 0.96, 1.3, 0.04, c.rim); box(g, 0.25, 1.71, 1.0, 0.04, c.rim); box(g, 1.4, 0.76, 1.1, 0.04, c.rim);
    box(g, 0.2, 0.4, 0.5, 0.12, c.accent);
  },
  neonSign(g, w, h, c, o) {
    box(g, 0, 0, w, h, c.dark);
    g.strokeStyle = c.accent; g.lineWidth = 0.09; g.strokeRect(0.12, 0.12, w - 0.24, h - 0.24);
    text(g, o.text, w / 2, h * 0.28, h * 0.46, c.accent, 'center');
  },
  beacon(g, w, h, c) { box(g, w * 0.3, 0, w * 0.4, h * 0.45, c.steel); disc(g, w / 2, h * 0.68, w * 0.32, c.red); },
  // foreground silhouettes: nearly black, read as shapes only
  fgPost(g, w, h, c) {
    box(g, w * 0.2, 0, w * 0.6, h, c.fg); box(g, 0, 0, w, 0.5, c.fg);
    for (let y = 2; y < h; y += 3.5) box(g, 0.05, y, w - 0.1, 0.28, c.fg);
    box(g, w * 0.2, 0, w * 0.08, h, c.fgEdge);
  },
  fgBarrier(g, w, h, c) {
    poly(g, [[0, 0], [w, 0], [w - 0.1, 0.3], [w - 0.35, h], [0.35, h], [0.1, 0.3]], c.fg);
    box(g, 0.35, h - 0.05, w - 0.7, 0.05, c.fgEdge);
  },
  fgCable(g, w, h, c) {
    g.strokeStyle = c.fg; g.lineWidth = 0.16; g.beginPath();
    g.moveTo(0, h); g.quadraticCurveTo(w * 0.5, -h * 0.9, w, h * 0.8); g.stroke();
    g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, h * 0.8); g.quadraticCurveTo(w * 0.45, -h * 0.3, w, h); g.stroke();
  },
  fgGirder(g, w, h, c) {
    box(g, 0, 0, w, h, c.fg);
    box(g, 0, 0, w, 0.07, c.fgEdge);
    for (let x = 0.4; x < w; x += 1.6) box(g, x, h * 0.3, 0.9, h * 0.4, '#00000055');
  },
};

// Colours for a prop at depth z: the further back, the more it takes on the haze.
export function propColours(pal, z) {
  const hz = hazeAt(z) * 0.9, m = col => mix(col, pal.haze, hz);
  return {
    body: m('#141d2b'), body2: m('#0c131d'), rim: m('#506480'), dark: m('#04060a'),
    steel: m(pal.steel), steelLit: m(pal.steelLit),
    amber: pal.amber, amberDim: mix(pal.amberDeep, '#000000', 0.35), red: pal.red, cold: mix(pal.cold, pal.haze, 0.25), accent: pal.accent,
    fg: '#020305', fgEdge: '#0d131c',
  };
}

// ---------- light sprites ----------

export function lightTextures(scene) {
  const mk = (key, w, h, paint) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addCanvas(key, c);
  };
  mk('glow', 128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.12, 'rgba(255,255,255,0.75)');
    r.addColorStop(0.35, 'rgba(255,255,255,0.22)'); r.addColorStop(0.7, 'rgba(255,255,255,0.05)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  mk('cone', 128, 128, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const t = y / h, half = (0.07 + 0.43 * t) * w, a = 0.9 * Math.pow(1 - t, 1.6);
      const r = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0);
      r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, `rgba(255,255,255,${a})`); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(w / 2 - half, y, half * 2, 1);
    }
  });
  mk('streak', 32, 128, (g, w, h) => {
    for (let y = 0; y < h; y++) {
      const t = y / h, a = 0.9 * Math.pow(1 - t, 1.3) * Math.min(1, t * 12);
      const r = g.createLinearGradient(0, 0, w, 0);
      r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, `rgba(255,255,255,${a})`); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, y, w, 1);
    }
  });
  mk('drop', 2, 24, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
  mk('splash', 16, 8, (g, w, h) => {
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(w / 2, h - 1, w / 2 - 1, h - 2, 0, Math.PI, Math.PI * 2); g.stroke();
  });
  mk('px', 4, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); });
  mk('fadeDown', 4, 64, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, 'rgba(2,4,8,0.05)'); r.addColorStop(0.55, 'rgba(2,4,8,0.42)'); r.addColorStop(1, 'rgba(2,4,8,0.9)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

export { TILE };
