// The play plane. Two sets of textures are made from the tile grid:
//  - "face": the front face of the structure at z = 0, cut exactly along the collision. What a block's face shows
//    comes from the room's `parts` (look/structure.js); a block no part owns is a bare slab.
//  - "band": the same silhouette with only its edges coloured by which way they face. Copies of it are stacked
//    behind the face at growing depth, so floors get a top you can see, ceilings an underside and walls a side.
import { TILE, GUIDE } from '../config.js';
import { layer, addTexture, box } from './draw.js';
import { rng } from '../rng.js';
import { drawParts, partIndex } from './structure.js';

const MARGIN = 3, CHUNK = 32;

export function buildTerrain(scene, room, pal, parts = []) {
  const chunks = [];
  const y0 = -MARGIN, y1 = room.h + MARGIN;
  for (let x0 = -MARGIN; x0 < room.w + MARGIN; x0 += CHUNK) {
    const x1 = Math.min(room.w + MARGIN, x0 + CHUNK), rect = [x0, y0, x1, y1];
    const face = layer(`terrain_face_${x0}`, rect, TILE), band = layer(`terrain_band_${x0}`, rect, TILE);
    drawFace(face.g, room, pal, rect, parts);
    drawBand(band.g, room, pal, rect);
    chunks.push({ x0, x1, y1, face: addTexture(scene, face), band: addTexture(scene, band) });
  }
  return chunks;
}

function drawFace(g, room, pal, [x0, y0, x1, y1], parts) {
  const S = (x, y) => room.solid(x, y), px = 1 / TILE;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!S(x, y) || partIndex(parts, x, y) >= 0) continue;
    box(g, x, y, 1, 1, pal.face);
    const r = rng((x * 7349 + y * 9151) ^ 0x51ed);
    if (((x % 4) + 4) % 4 === 0) box(g, x, y, px * 1.5, 1, pal.seam);
    if (((y % 3) + 3) % 3 === 0) box(g, x, y, 1, px * 1.5, pal.seam);
    if (r.chance(0.07) && S(x + 1, y) && S(x - 1, y) && S(x, y + 1) && S(x, y - 1)) {
      box(g, x + 0.18, y + 0.2, 0.64, 0.6, pal.panel);
      for (let k = 0; k < 3; k++) box(g, x + 0.24, y + 0.3 + k * 0.16, 0.52, 0.05, pal.seam);
    }
  }
  drawParts(g, room, parts, pal, [x0, y0, x1, y1], px);
  // what the grid itself names: 'p' is a loose platform (a steel grating), 'T' a trapdoor that a lever opens
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ch = room.ch(x, y);
    if (ch === 'p') {
      box(g, x, y, 1, 1, pal.steel); box(g, x, y, 1, 0.45, pal.dark);
      for (let k = 0.1; k < 1; k += 0.2) box(g, x + k, y + 0.45, 0.08, 0.33, pal.dark);
    } else if (ch === 'T') {
      box(g, x, y, 1, 1, GUIDE ? '#d2b84e' : '#8a7526');
      for (const k of [0, 0.5]) { g.fillStyle = GUIDE ? '#1c232e' : '#05070b'; g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k + 0.25, y); g.lineTo(x + k + 0.5, y + 1); g.lineTo(x + k + 0.25, y + 1); g.closePath(); g.fill(); }
    }
  }
  // edges second, so they sit on top of the seams
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!S(x, y)) continue;
    if (!S(x - 1, y)) box(g, x, y, 0.08, 1, pal.side);
    if (!S(x + 1, y)) box(g, x + 0.92, y, 0.08, 1, pal.side);
    if (!S(x, y - 1)) {                                               // underside of a ceiling: girder line and rivets
      box(g, x, y, 1, 0.2, pal.under); box(g, x, y, 1, 0.05, pal.kerb + '66');
      box(g, x + 0.2, y + 0.08, 0.08, 0.06, pal.face); box(g, x + 0.7, y + 0.08, 0.08, 0.06, pal.face);
    }
    if (!S(x, y + 1)) { box(g, x, y + 0.5, 1, 0.5, pal.under); box(g, x, y + 0.9, 1, 0.1, pal.kerb); }
  }
}

function drawBand(g, room, pal, [x0, y0, x1, y1]) {
  const S = (x, y) => room.solid(x, y), T = 0.55;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (S(x, y)) box(g, x, y, 1, 1, pal.bandFill);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!S(x, y)) continue;
    if (!S(x - 1, y)) box(g, x, y, T, 1, pal.bandSide);
    if (!S(x + 1, y)) box(g, x + 1 - T, y, T, 1, pal.bandSide);
  }
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (!S(x, y)) continue;
    if (!S(x, y - 1)) box(g, x, y, 1, T, pal.bandUnder);
    if (!S(x, y + 1)) box(g, x, y + 1 - T, 1, T, pal.bandTop);
  }
}
