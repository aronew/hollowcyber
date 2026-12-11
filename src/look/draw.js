// Placeholder shapes. Everything is drawn on a canvas in tiles with y up, so the same code can draw a shape at any
// depth: a far layer just gets fewer pixels per tile. Each canvas is kept in `registry` so it can be exported as a
// paint guide later.
import { TILE, f, GUIDE } from '../config.js';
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
export const hazeAt = z => GUIDE ? 0 : Math.min(0.85, 1 - Math.pow(f(Math.max(0, z)), 0.9));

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
  column(g, w, h, c) {                                                  // a riveted steel column with a haunched head
    const cx = w / 2, sw = 0.9;
    box(g, cx - 0.8, 0, 1.6, 0.45, c.body2); box(g, cx - 0.8, 0.45, 1.6, 0.06, c.rim);
    box(g, cx - sw / 2, 0.45, sw, h - 0.45, c.body); box(g, cx - sw / 2, 0.45, 0.1, h - 0.45, c.rim); box(g, cx + sw / 2 - 0.14, 0.45, 0.14, h - 0.45, c.body2);
    box(g, cx - 0.05, 1.2, 0.1, h - 3, c.body2);
    for (let y = 2.6; y < h - 2; y += 2.4) { box(g, cx - sw / 2 - 0.05, y, sw + 0.1, 0.16, c.body2); box(g, cx - sw / 2 - 0.05, y + 0.16, sw + 0.1, 0.03, c.rim); }
    poly(g, [[cx - sw / 2, h - 1.7], [0, h - 0.35], [0, h], [w, h], [w, h - 0.35], [cx + sw / 2, h - 1.7]], c.body);
    box(g, 0, h - 0.14, w, 0.14, c.body2); poly(g, [[cx - sw / 2, h - 1.7], [0, h - 0.35], [0, h - 0.28], [cx - sw / 2 + 0.1, h - 1.6]], c.rim);
    g.save(); g.beginPath(); g.rect(cx - sw / 2, 0.6, sw, 0.5); g.clip();
    for (let x = cx - sw; x < cx + sw; x += 0.36) poly(g, [[x, 0.6], [x + 0.18, 0.6], [x + 0.42, 1.1], [x + 0.24, 1.1]], c.amberDim);
    g.restore();
  },
  ladder(g, w, h, c) { box(g, 0, 0, 0.08, h, c.steelLit); box(g, w - 0.08, 0, 0.08, h, c.steel); for (let y = 0.22; y < h; y += 0.36) box(g, 0, y, w, 0.05, c.steel); },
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
  // ---- the station
  bench(g, w, h, c) { box(g, 0, h * 0.42, w, 0.14, c.rim); box(g, 0, h * 0.42 + 0.14, w, 0.07, c.body2); box(g, 0.05, h * 0.6, w - 0.1, h * 0.4, c.body); box(g, 0.05, h - 0.06, w - 0.1, 0.06, c.rim); for (const x of [0.2, w - 0.34]) box(g, x, 0, 0.14, h * 0.42, c.body2); },
  turnstiles(g, w, h, c) {                                              // a row of gates: posts with a red lamp and an arm
    const n = Math.max(1, Math.round(w / 1.6)), step = (w - 0.5) / n;
    for (let i = 0; i <= n; i++) { const x = i * step; box(g, x, 0, 0.5, h, c.body); box(g, x, h - 0.1, 0.5, 0.1, c.rim); box(g, x, 0, 0.08, h, c.rim); box(g, x + 0.17, h * 0.62, 0.16, 0.16, c.red); }
    for (let i = 0; i < n; i++) box(g, i * step + 0.5, h * 0.5, step - 0.5, 0.1, c.steelLit);
  },
  ticketMachine(g, w, h, c) { box(g, 0, 0, w, h, c.body); box(g, 0, h - 0.1, w, 0.1, c.rim); box(g, 0, 0, 0.08, h, c.rim); box(g, w * 0.14, h * 0.5, w * 0.72, h * 0.34, c.cold); box(g, w * 0.14, h * 0.28, w * 0.4, h * 0.12, c.dark); box(g, w * 0.62, h * 0.28, w * 0.24, h * 0.12, c.amber); box(g, w * 0.2, h * 0.08, w * 0.6, h * 0.1, c.dark); },
  cart(g, w, h, c) {                                                    // a flat service cart with a cable drum on it
    for (const x of [0.5, w - 0.5]) { disc(g, x, 0.3, 0.3, c.dark); disc(g, x, 0.3, 0.12, c.body2); }
    box(g, 0, 0.45, w, 0.3, c.body); box(g, 0, 0.72, w, 0.04, c.rim); box(g, 0, 0.75, 0.1, h * 0.5, c.steel); box(g, 0, 0.75 + h * 0.5 - 0.06, 0.5, 0.06, c.steelLit);
    disc(g, w * 0.55, 0.75 + (h - 0.75) / 2, (h - 0.75) / 2, c.body2); disc(g, w * 0.55, 0.75 + (h - 0.75) / 2, (h - 0.75) / 2 - 0.16, c.amberDim); disc(g, w * 0.55, 0.75 + (h - 0.75) / 2, 0.2, c.dark);
  },
  // ---- the rooftop town
  waterTank(g, w, h, c) {
    const leg = Math.min(1.4, h * 0.3);
    for (const x of [0.15, w - 0.3]) box(g, x, 0, 0.15, leg, c.steel);
    g.strokeStyle = c.steel; g.lineWidth = 0.07; g.beginPath(); g.moveTo(0.22, 0); g.lineTo(w - 0.22, leg); g.moveTo(w - 0.22, 0); g.lineTo(0.22, leg); g.stroke();
    box(g, 0, leg, w, h - leg - 0.5, c.body); box(g, 0, leg, 0.12, h - leg - 0.5, c.rim);
    for (let y = leg + 0.5; y < h - 0.7; y += 0.75) box(g, 0, y, w, 0.08, c.body2);
    poly(g, [[0, h - 0.5], [w, h - 0.5], [w / 2, h]], c.body2); box(g, w * 0.7, leg - 0.5, 0.1, 0.5, c.steelLit);
  },
  stairs(g, w, h, c) {                                                  // steel stairs zigzagging up, a flight every 3 tiles
    const rise = 3, n = Math.round(h / rise);
    for (let i = 0; i < n; i++) {
      const y = i * rise, [a, b] = i % 2 ? [w - 1, 1] : [1, w - 1];
      g.strokeStyle = c.body; g.lineWidth = 0.32; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y + rise); g.stroke();
      g.strokeStyle = c.rim; g.lineWidth = 0.06; g.beginPath(); g.moveTo(a, y + 1); g.lineTo(b, y + rise + 1); g.stroke();
      const lx = i % 2 ? 0 : w - 1; box(g, lx, y + rise - 0.14, 1, 0.14, c.body2); if (i < n - 1) { box(g, lx, y + rise + 0.95, 1, 0.06, c.rim); box(g, i % 2 ? 0 : w - 0.06, y + rise, 0.06, 1, c.rim); }
    }
  },
  lights(g, w, h, c) {                                                  // a sagging cable of bulbs
    g.strokeStyle = c.dark; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w / 2, -h, w, h); g.stroke();
    const n = Math.max(3, Math.round(w / 0.9));
    for (let i = 1; i < n; i++) { const u = i / n, y = h - 2 * h * 2 * u * (1 - u); box(g, w * u - 0.09, y - 0.24, 0.18, 0.22, [c.amber, c.amber, c.cold, c.amber, c.red][i % 5]); }
  },
  washing(g, w, h, c) {
    g.strokeStyle = c.dark; g.lineWidth = 0.04; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w / 2, h - 0.5, w, h); g.stroke();
    let n = 7; const rnd = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let x = 0.4; x < w - 0.8; x += 0.8 + rnd() * 0.5) { const u = x / w, y = h - u * (1 - u), cw = 0.45 + rnd() * 0.35, chh = 0.6 + rnd() * 0.5; box(g, x, y - chh, cw, chh, [c.rim, c.accent, c.cold, c.body, c.amberDim][Math.floor(rnd() * 5)]); }
  },
  drums(g, w, h, c) { for (let i = 0; i < Math.floor(w / 0.8); i++) { const x = i * 0.8, hh = i % 3 === 1 ? h * 0.9 : h; box(g, x + 0.05, 0, 0.7, hh, i % 2 ? c.body2 : c.body); box(g, x + 0.05, hh * 0.3, 0.7, 0.06, c.rim); box(g, x + 0.05, hh * 0.68, 0.7, 0.06, c.rim); box(g, x + 0.05, hh - 0.05, 0.7, 0.05, c.rim); } },
  // ---- the scrapyard
  hookLoad(g, w, h, c) {                                                // a crane cable, its magnet and the car it holds
    const cx = w / 2;
    box(g, cx - 0.07, 3.6, 0.14, h - 3.6, c.steel); box(g, cx + 0.25, 3.6, 0.08, h - 3.6, c.steel);
    box(g, cx - 0.5, 3.3, 1.0, 0.5, c.body2);
    poly(g, [[cx - w * 0.36, 2.6], [cx + w * 0.36, 2.6], [cx + w * 0.3, 3.3], [cx - w * 0.3, 3.3]], c.amberDim); box(g, cx - w * 0.36, 2.6, w * 0.72, 0.1, c.rim);
    poly(g, [[0.1, 0.9], [w * 0.2, 0.2], [w - 0.5, 0], [w - 0.1, 0.8], [w - 0.4, 1.7], [w * 0.72, 2.6], [w * 0.3, 2.6], [0.3, 1.8]], c.body);
    box(g, w * 0.32, 1.7, w * 0.16, 0.7, c.dark); box(g, w * 0.52, 1.7, w * 0.16, 0.7, c.dark); disc(g, w * 0.25, 0.45, 0.42, c.dark); disc(g, w * 0.78, 0.4, 0.42, c.dark);
  },
  carHulk(g, w, h, c) {                                                 // a stripped car body on its belly
    poly(g, [[0, 0.1], [w, 0.1], [w - 0.1, h * 0.55], [w * 0.74, h * 0.6], [w * 0.62, h], [w * 0.26, h], [w * 0.14, h * 0.6], [0.1, h * 0.5]], c.body);
    poly(g, [[w * 0.3, h * 0.62], [w * 0.44, h * 0.62], [w * 0.44, h * 0.92], [w * 0.31, h * 0.92]], c.dark); poly(g, [[w * 0.48, h * 0.62], [w * 0.68, h * 0.62], [w * 0.6, h * 0.92], [w * 0.48, h * 0.92]], c.dark);
    box(g, 0, 0.1, w, 0.08, c.rim); disc(g, w * 0.2, 0.28, 0.3, c.dark); disc(g, w * 0.8, 0.28, 0.3, c.dark);
  },
  tyres(g, w, h, c) { for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - i; k++) { const x = 0.1 + k * (w / 3) + i * (w / 6), y = i * (h / 3); box(g, x, y, w / 3 - 0.12, h / 3 - 0.05, c.dark); box(g, x + 0.12, y + h / 9, w / 3 - 0.36, 0.05, c.body2); } },
  crusherLamp(g, w, h, c) { box(g, w * 0.44, 0, w * 0.12, h * 0.6, c.steel); box(g, 0, h * 0.6, w, h * 0.4, c.body2); box(g, w * 0.15, h * 0.52, w * 0.7, h * 0.12, c.amber); },
  // foreground silhouettes: nearly black, read as shapes only
  // ---- foreground: things between the play plane and the camera. Drawn in full material colours; the scene
  // darkens them by depth, down to a pure silhouette for the layer nearest the camera.
  fgPole(g, w, h, c) {
    const cx = w / 2, sw = 0.5;
    box(g, cx - 0.55, 0, 1.1, 0.35, c.body2);
    box(g, cx - sw / 2, 0, sw, h, c.body); box(g, cx - sw / 2, 0, 0.1, h, c.rim);
    for (let y = 2.2; y < h - 7; y += 2.6) box(g, cx - sw / 2 - 0.06, y, sw + 0.12, 0.2, c.body2);
    for (const [dy, half] of [[1.1, w / 2], [2.9, w / 2 - 0.35]]) {     // crossarms with insulators
      const y = h - dy;
      poly(g, [[cx - half * 0.7, y], [cx - sw / 2, y - 0.8], [cx - sw / 2, y]], c.body2);
      poly(g, [[cx + half * 0.7, y], [cx + sw / 2, y - 0.8], [cx + sw / 2, y]], c.body2);
      box(g, cx - half, y, half * 2, 0.24, c.body2); box(g, cx - half, y + 0.2, half * 2, 0.05, c.rim);
      for (const x of [cx - half + 0.12, cx - half * 0.5, cx + half * 0.5 - 0.2, cx + half - 0.32]) box(g, x, y + 0.24, 0.2, 0.34, c.steelLit);
    }
    box(g, cx + sw / 2, h - 6.4, 0.95, 1.5, c.body); box(g, cx + sw / 2, h - 4.95, 0.95, 0.08, c.rim);    // transformer can
    box(g, cx + sw / 2 + 0.2, h - 4.9, 0.12, 0.5, c.steelLit); box(g, cx + sw / 2 + 0.6, h - 4.9, 0.12, 0.5, c.steelLit);
    box(g, cx - sw / 2 - 0.8, 3.4, 0.8, 1.1, c.body2); box(g, cx - sw / 2 - 0.8, 4.45, 0.8, 0.06, c.rim); // junction box
    box(g, cx - sw / 2 - 0.45, 0.35, 0.1, 3.05, c.steel);
  },
  fgPipes(g, w, h, c) {
    box(g, 0.1, 0, 0.6, h, c.body); box(g, 0.1, 0, 0.12, h, c.rim);
    box(g, 0.85, 0, 0.36, h, c.body2); box(g, 0.85, 0, 0.07, h, c.rim);
    box(g, 1.36, 0, 0.26, h * 0.82, c.body); box(g, 1.36, 0, 0.05, h * 0.82, c.rim);
    box(g, 1.21, h * 0.82, 0.41, 0.26, c.body);                        // elbow into the middle pipe
    for (let y = 1.2; y < h; y += 2.8) { box(g, 0, y, w, 0.22, c.body2); box(g, 0, y + 0.18, w, 0.04, c.rim); }
    box(g, 0.02, h * 0.45, 0.76, 0.5, c.body2);
    disc(g, 0.4, h * 0.45 + 0.95, 0.42, c.steelLit); disc(g, 0.4, h * 0.45 + 0.95, 0.27, c.body2);    // valve wheel
  },
  fgLoom(g, w, h, c) {                                                  // cables hanging from a bracket at the top
    const top = h - 0.3;
    const drop = (x0, x1, sag, lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, top); g.bezierCurveTo(x0, top - sag, x1, top - sag, x1, top); g.stroke(); };
    drop(0.5, 2.5, 5.4, 0.16, c.body); drop(0.8, 2.2, 3.6, 0.11, c.body2); drop(0.6, 1.4, 7.2, 0.09, c.body); drop(1.7, 2.4, 2.4, 0.07, c.body2);
    box(g, 1.9, top - 3.3, 0.07, 3.3, c.body2);
    box(g, 1.62, top - 4.2, 0.62, 0.9, c.body); box(g, 1.62, top - 3.36, 0.62, 0.06, c.rim);           // hanging junction box
    box(g, 0.3, top, w - 0.6, 0.3, c.body2); box(g, 0.3, h - 0.06, w - 0.6, 0.06, c.rim);
  },
  fgGirder(g, w, h, c) {
    box(g, 0, 0, w, h, c.body);
    for (let x = 2; x < w - 1; x += 4) box(g, x - 0.45, h * 0.36, 0.9, h * 0.28, c.dark);                // web openings
    for (let x = 1; x < w; x += 2) box(g, x - 0.07, 0.26, 0.14, h - 0.5, c.body2);                       // stiffeners
    for (const x of [0, w - 0.5]) box(g, x, 0.26, 0.5, h - 0.5, c.body2);                                // splice plates
    box(g, 0, h - 0.24, w, 0.24, c.body2); box(g, 0, h - 0.05, w, 0.05, c.rim);
    box(g, 0, 0, w, 0.26, c.body2); box(g, 0, 0.22, w, 0.04, c.rim);
  },
  fgRail(g, w, h, c) {
    g.strokeStyle = c.body2; g.lineWidth = 0.035;
    for (let x = 0.3; x < w; x += 0.3) { g.beginPath(); g.moveTo(x, 0.12); g.lineTo(x, h * 0.5); g.stroke(); }
    for (const x of [0, w / 2 - 0.08, w - 0.16]) { box(g, x, 0, 0.16, h, c.body); box(g, x, 0, 0.04, h, c.rim); }
    box(g, 0, h - 0.14, w, 0.14, c.body); box(g, 0, h - 0.04, w, 0.04, c.rim);
    box(g, 0, h * 0.5, w, 0.08, c.body2); box(g, 0, 0, w, 0.12, c.body2);
  },
  fgBarrier(g, w, h, c) {
    poly(g, [[0, 0], [w, 0], [w - 0.1, 0.3], [w - 0.35, h], [0.35, h], [0.1, 0.3]], c.body);
    for (let x = 0.5; x < w - 0.8; x += 0.5) poly(g, [[x, h * 0.48], [x + 0.22, h * 0.48], [x + 0.42, h * 0.8], [x + 0.2, h * 0.8]], c.amberDim);
    box(g, 0.35, h - 0.06, w - 0.7, 0.06, c.rim);
  },
  fgDuct(g, w, h, c) {
    for (let x = 0.3; x < w; x += 1.5) box(g, x, 0, 0.2, h * 0.4, c.body2);
    box(g, 0, h * 0.36, w, h * 0.36, c.body); box(g, 0, h * 0.66, w, 0.045, c.rim);
    box(g, w * 0.55, h * 0.28, 0.3, h * 0.52, c.body2);
    box(g, w * 0.3, h * 0.72, 0.1, h * 0.2, c.steel); box(g, w * 0.3 - 0.2, h - 0.07, 0.5, 0.07, c.steelLit);  // valve handle
  },
  fgCabinet(g, w, h, c) {
    box(g, 0.1, 0, w - 0.2, 0.3, c.body2);
    box(g, 0, 0.3, w, h - 0.3, c.body);
    box(g, 0, h - 0.18, w, 0.18, c.body2); box(g, 0, h - 0.04, w, 0.04, c.rim);
    box(g, w / 2 - 0.02, 0.4, 0.04, h - 0.75, c.dark);
    for (let y = h - 0.75; y > h - 1.4; y -= 0.16) box(g, 0.18, y, w / 2 - 0.36, 0.07, c.dark);          // vent slots
    box(g, w / 2 + 0.14, h * 0.5, 0.08, 0.3, c.rim); box(g, w - 0.34, h - 0.5, 0.12, 0.12, c.cold);
  },
  fgMast(g, w, h, c) {                                                  // lattice signal mast with two dead heads
    const x0 = w / 2 - 0.3, x1 = w / 2 + 0.3;
    box(g, w / 2 - 0.6, 0, 1.2, 0.3, c.body2);
    g.strokeStyle = c.body2; g.lineWidth = 0.07;
    for (let y = 0.3; y < h - 1.4; y += 0.9) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y + 0.9); g.moveTo(x1, y); g.lineTo(x0, y + 0.9); g.stroke(); }
    box(g, x0 - 0.06, 0, 0.12, h - 0.4, c.body); box(g, x1 - 0.06, 0, 0.12, h - 0.4, c.body); box(g, x0 - 0.06, 0, 0.03, h - 0.4, c.rim);
    box(g, 0.1, h - 1.5, w - 0.2, 0.16, c.body2);
    for (const x of [0.1, w - 0.8]) { box(g, x, h - 2.9, 0.7, 1.4, c.body); box(g, x, h - 1.54, 0.7, 0.05, c.rim); disc(g, x + 0.35, h - 1.95, 0.2, c.dark); disc(g, x + 0.35, h - 2.5, 0.2, c.dark); }
    box(g, w / 2 - 0.05, h - 0.4, 0.1, 0.4, c.steelLit);
  },
  fgVent(g, w, h, c) {                                                  // rooftop fan unit
    box(g, 0.2, 0, 0.2, 0.4, c.body2); box(g, w - 0.4, 0, 0.2, 0.4, c.body2);
    box(g, 0, 0.4, w, h - 1.0, c.body); box(g, 0, h - 0.64, w, 0.05, c.rim);
    disc(g, w * 0.32, 0.4 + (h - 1.0) / 2, 0.66, c.dark); disc(g, w * 0.32, 0.4 + (h - 1.0) / 2, 0.5, c.body2); disc(g, w * 0.32, 0.4 + (h - 1.0) / 2, 0.12, c.rim);
    for (let y = 0.62; y < h - 0.85; y += 0.22) box(g, w * 0.6, y, w * 0.32, 0.1, c.dark);
    box(g, w * 0.7, h - 0.6, 0.5, 0.6, c.body2); box(g, w * 0.7, h - 0.05, 0.5, 0.05, c.rim);
  },
  fgCable(g, w, h, c) {
    g.strokeStyle = c.body2; g.lineWidth = 0.16; g.beginPath();
    g.moveTo(0, h); g.quadraticCurveTo(w * 0.5, -h * 0.9, w, h * 0.8); g.stroke();
    g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, h * 0.8); g.quadraticCurveTo(w * 0.45, -h * 0.3, w, h); g.stroke();
  },
};

// Colours for a prop at depth z: the further back, the more it takes on the haze.
export function propColours(pal, z) {
  const hz = hazeAt(z) * 0.9, m = col => mix(col, pal.haze, hz);
  if (GUIDE) return {
    body: '#6f7c90', body2: '#515d70', rim: '#b4c0d0', dark: '#1f2631',
    steel: pal.steel, steelLit: pal.steelLit,
    amber: pal.amber, amberDim: '#b9781f', red: pal.red, cold: pal.cold, accent: pal.accent,
  };
  return {
    body: m('#141d2b'), body2: m('#0c131d'), rim: m('#506480'), dark: m('#04060a'),
    steel: m(pal.steel), steelLit: m(pal.steelLit),
    amber: pal.amber, amberDim: mix(pal.amberDeep, '#000000', 0.35), red: pal.red, cold: mix(pal.cold, pal.haze, 0.25), accent: pal.accent,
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
  mk('fadeRoad', 4, 64, (g, w, h) => {                                 // the road darkens as it nears the camera
    const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, 'rgba(2,4,8,0.12)'); r.addColorStop(0.5, 'rgba(2,4,8,0.38)'); r.addColorStop(1, 'rgba(2,4,8,0.62)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
  mk('fadeDown', 4, 64, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, 0, h);
    r.addColorStop(0, 'rgba(2,4,8,0.05)'); r.addColorStop(0.55, 'rgba(2,4,8,0.42)'); r.addColorStop(1, 'rgba(2,4,8,0.9)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
}

export { TILE };
