// The look in colours. Dark base, amber light, red warnings, and one neon accent that changes with the biome.
import plan from '../../design/biomes.json';

export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function rgbToHex([r, g, b]) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); }
export const num = h => parseInt(h.slice(1), 16);

export function biomeInfo(id) {
  for (const t of plan.tiers) for (const b of t.biomes) if (b.id === id) return b;
  return plan.tiers[0].biomes[2];
}
export const biomeIds = plan.tiers.flatMap(t => t.biomes.map(b => b.id));

export function palette(biomeId) {
  const accent = biomeInfo(biomeId).color;
  return {
    accent,
    skyTop: '#04060b', skyMid: '#0a1320', skyLow: '#182234', skyGlow: '#2b2233',
    haze: '#22324a',
    far: '#14202f', mid: '#0d1622', near: '#080d15',
    win: '#1b2838',
    face: '#0b0f16', seam: '#131a25', panel: '#080b11', kerb: '#55647c', under: '#1d2636', side: '#1e2737',
    bandTop: '#33435c', bandSide: '#161e2b', bandUnder: '#0b0f17', bandFill: '#07090e',
    steel: '#222c3b', steelLit: '#5a6c88', dark: '#05070b',
    amber: '#ffb54a', amberDeep: '#ff8a1f', red: '#ff3a2f', cold: '#a9dcff',
    hero: '#eef1f5', heroShade: '#aeb7c6', heroDark: '#222a38', scarf: '#ff3fa4',
  };
}
