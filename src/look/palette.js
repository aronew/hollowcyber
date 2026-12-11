// The look in colours. Dark base, amber light, red warnings, and one neon accent that changes with the biome.
import plan from '../../design/biomes.json';
import { GUIDE } from '../config.js';

export function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function rgbToHex([r, g, b]) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); }
export const num = h => parseInt(h.slice(1), 16);

export function biomeInfo(id) {
  for (const t of plan.tiers) for (const b of t.biomes) if (b.id === id) return b;
  return plan.tiers[0].biomes[2];
}
export const biomeIds = plan.tiers.flatMap(t => t.biomes.map(b => b.id));

// Guide colours are mid-tone and clearly apart, so a painter (or an image model) can tell every shape from its
// neighbours. They carry layout, not mood.
function guidePalette(accent) {
  return {
    accent,
    skyTop: '#151c29', skyMid: '#1b2433', skyLow: '#232e40', skyGlow: '#2a3447',
    haze: '#6f809c',
    far: '#55657f', mid: '#44536b', near: '#333f52',
    win: '#2b3546',
    face: '#59667a', seam: '#4b5769', panel: '#3e4958', kerb: '#b9c4d4', under: '#3a4454', side: '#7a879a',
    bandTop: '#8f9bae', bandSide: '#6b778a', bandUnder: '#2f3846', bandFill: '#3a4454',
    steel: '#4a566a', steelLit: '#a9b6c8', dark: '#1c232e',
    amber: '#ffb54a', amberDeep: '#ff8a1f', red: '#ff3a2f', cold: '#a9dcff',
    hero: '#eef1f5', heroShade: '#aeb7c6', heroDark: '#222a38', scarf: '#ff3fa4',
  };
}

// A place whose sky is not the city's rain: the scrapyard lies under a flat brown haze.
const SKIES = {
  // Relay Town is lantern light under a roof: warm amber dusk, not the city's blue rain.
  'relay-town': {
    guide: { skyTop: '#3a2a22', skyMid: '#5a3e28', skyLow: '#8a5c30', skyGlow: '#c08a40', haze: '#b98a52' },
    game: { skyTop: '#0c0806', skyMid: '#1a100a', skyLow: '#2c1a0c', skyGlow: '#3e2610', haze: '#3a2a18' },
  },
  driftyard: {
    guide: { skyTop: '#2a2a30', skyMid: '#3a3836', skyLow: '#4b4640', skyGlow: '#5a5148', haze: '#8f8577' },
    game: { skyTop: '#08080a', skyMid: '#141312', skyLow: '#231f1b', skyGlow: '#2e2620', haze: '#3a322a' },
  },
};

export function palette(biomeId) {
  const accent = biomeInfo(biomeId).color, sky = SKIES[biomeId]?.[GUIDE ? 'guide' : 'game'];
  if (GUIDE) return { ...guidePalette(accent), ...sky };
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
    ...sky,
  };
}
