// Painting -> pixel art. A picture is shrunk to the exact number of screen pixels it will cover, sharpened a little,
// given hard edges, and every pixel is snapped to one shared palette with a light ordered dither. The result is drawn
// 1:1, so a painted layer sits on the same pixel grid as everything else in the game.
let PAL = null, LUT = null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function setPalette(hexes) {
  PAL = [...new Set(hexes.map(h => h.toLowerCase()))].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  LUT = new Uint8Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4; let best = 0, bd = 1e9;
    for (let i = 0; i < PAL.length; i++) {
      const dr = R - PAL[i][0], dg = G - PAL[i][1], db = B - PAL[i][2], d = dr * dr * 3 + dg * dg * 5 + db * db * 2;
      if (d < bd) { bd = d; best = i; }
    }
    LUT[r << 10 | g << 5 | b] = best;
  }
}
export const hasPalette = () => !!PAL;

// Shrink by halves, then to size, so thin shapes average out instead of breaking up.
export function shrink(src, w, h) {
  let cur = src, cw = src.width, ch = src.height;
  while (cw > w * 2 && ch > h * 2) {
    const c = document.createElement('canvas'); c.width = cw = Math.ceil(cw / 2); c.height = ch = Math.ceil(ch / 2);
    const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, cw, ch); cur = c;
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, w, h);
  return c;
}

// shade: 1 keeps the colours, 0 turns the picture into a silhouette. lift brightens midtones before snapping.
export function pixelize(src, w, h, { hard = true, dither = 5, sharpen = 0.55, shade = 1, lift = 1, cut = 120 } = {}) {
  const c = shrink(src, w, h), g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, o = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = o[i + 3];
    if (hard) { if (a < cut) { d[i + 3] = 0; continue; } d[i + 3] = 255; }
    const t = (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.47) * dither;
    for (let k = 0; k < 3; k++) {
      let v = o[i + k];
      if (sharpen && x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        const n = (o[i + k - 4] + o[i + k + 4] + o[i + k - w * 4] + o[i + k + w * 4] + v) / 5;
        v += (v - n) * sharpen * 2.2;
      }
      v = v * lift * shade + [2, 3, 6][k] * (1 - shade) + t;
      d[i + k] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    if (PAL) { const q = PAL[LUT[d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3]]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
  }
  g.putImageData(im, 0, 0);
  return c;
}
