// How each place is drawn. One simple style everywhere (dark rock outside, a crust of chunky blocks with a lit rim
// along every edge, flat haze inside, a few props), and thirteen sets of colours and furniture so that one glance
// says where you are.
//
//   rock    the solid mass outside the room          crust  the block colour of the edge crust
//   rim     the lit line on the crust (the place's signature colour, or close to it)
//   haze    [top, bottom] of the air inside          sil    silhouettes standing in the haze
//   win     small lit windows in those silhouettes   trim   metal plates and brackets
//   lamp    lamp light                               glow   the place's own light (strands, crystals, tubes)
//   cap     a coat on every floor top (salt, frost, moss), or none
//   liquid  pools                                    spike  hazard teeth
//   back    what the silhouettes are                 hang   what hangs from ceilings: [kind, chance per tile]
//   props   what stands on floors: [kind, chance]    fx     what drifts through the air
//   gloom   how dark the room is away from her (0 none; unlit rooms are darker still)
export const STYLE = {
  intake: {
    rock: '#05080d', crust: '#2c3642', rim: '#c3ccd8', haze: ['#566170', '#39424f'], sil: '#2e3743', win: '#aebccc',
    trim: '#7d8896', lamp: '#d8e6ff', glow: '#9fb4cc', liquid: '#3f5a70', spike: '#d5dbe4',
    back: 'louvres', hang: [['chain', 0.04], ['cable', 0.05], ['lampH', 0.012]], props: [['lamp', 0.4], ['crate', 0.03], ['valve', 0.03]],
    fx: { kind: 'rain', n: 40, col: '#b9c6d8' }, plate: 0.2,
  },
  'relay-town': {
    rock: '#020b1d', crust: '#26304b', rim: '#93c1d7', haze: ['#6b5a75', '#4e435d'], sil: '#463d54', win: '#e8dcb9',
    trim: '#aa937c', lamp: '#ffb54a', glow: '#ffcf7a', liquid: '#3d5772', spike: '#cabfa0',
    back: 'towers', hang: [['chain', 0.04], ['cable', 0.05], ['bulb', 0.05]], props: [['lamp', 0.8], ['crate', 0.05], ['tank', 0.03], ['antenna', 0.02]],
    fx: { kind: 'mote', n: 16, col: '#ffcf7a' }, plate: 0.16,
  },
  trunkways: {
    rock: '#030714', crust: '#1c2a4a', rim: '#5b8def', haze: ['#27365c', '#161f3a'], sil: '#131b33', win: '#8fb4ff',
    trim: '#5d6f95', lamp: '#ffb54a', glow: '#5b8def', liquid: '#24457a', spike: '#ff5a4a',
    back: 'girders', hang: [['cable', 0.06], ['tube', 0.02], ['chain', 0.03]], props: [['lamp', 0.6], ['signal', 0.035], ['crate', 0.02]],
    fx: { kind: 'rain', n: 46, col: '#7fa2e8' }, plate: 0.12,
  },
  fiberwood: {
    rock: '#02100d', crust: '#17352e', rim: '#3ddc97', haze: ['#1f5148', '#0f2f2b'], sil: '#0b2420', win: '#8dffcb',
    trim: '#4d7a5c', lamp: '#b8ffd9', glow: '#3ddc97', cap: '#2a7a55', liquid: '#b88a2a', spike: '#e7ffb0',
    back: 'trunks', hang: [['strand', 0.28], ['cable', 0.04]], props: [['sprout', 0.3], ['lamp', 0.12], ['crystal', 0.015]],
    fx: { kind: 'mote', n: 34, col: '#8dffcb' }, plate: 0.03,
  },
  saltworks: {
    rock: '#0d0e10', crust: '#4a4a48', rim: '#e8e4c9', haze: ['#8a877a', '#5d5b55'], sil: '#4a4944', win: '#ffc46a',
    trim: '#8d8468', lamp: '#ffc46a', glow: '#fff6d8', cap: '#f2efe0', liquid: '#9fb86a', spike: '#ffffff',
    back: 'racks', hang: [['icicle', 0.3], ['chain', 0.02]], props: [['mound', 0.14], ['crystal', 0.05], ['lamp', 0.2]],
    fx: { kind: 'flake', n: 30, col: '#fffbe8' }, plate: 0.04,
  },
  driftyard: {
    rock: '#0c0806', crust: '#4a3528', rim: '#c9a078', haze: ['#7d6450', '#4f3d31'], sil: '#3a2c23', win: '#ffd28a',
    trim: '#8a5a36', lamp: '#ffd28a', glow: '#e0a060', liquid: '#5a4a2a', spike: '#e8c9a0',
    back: 'bales', hang: [['hook', 0.04], ['chain', 0.07], ['cable', 0.04]], props: [['heap', 0.12], ['crate', 0.08], ['lamp', 0.2], ['antenna', 0.02]],
    fx: { kind: 'dust', n: 46, col: '#e0c4a0' }, plate: 0.22,
  },
  galleria: {
    rock: '#0c0312', crust: '#3a1c40', rim: '#ff5fa2', haze: ['#5a2a5e', '#30153a'], sil: '#261030', win: '#7ae8ff',
    trim: '#8a5a8e', lamp: '#ff9ac8', glow: '#ff5fa2', liquid: '#3a2a6a', spike: '#ffd0e4',
    back: 'arcades', hang: [['tube', 0.07], ['cable', 0.03], ['bulb', 0.02]], props: [['kiosk', 0.05], ['lamp', 0.45], ['crate', 0.02]],
    fx: { kind: 'rain', n: 30, col: '#ff9ac8' }, plate: 0.1,
  },
  coldsink: {
    rock: '#01090d', crust: '#12303a', rim: '#35c9d6', haze: ['#134450', '#08242c'], sil: '#061c22', win: '#9ff4ff',
    trim: '#3e6a74', lamp: '#9ff4ff', glow: '#35c9d6', cap: '#bfeef2', liquid: '#1fb8c8', spike: '#d8fbff',
    back: 'pipes', hang: [['icicle', 0.16], ['drip', 0.05], ['cable', 0.03]], props: [['valve', 0.06], ['lamp', 0.12], ['tank', 0.03]],
    fx: { kind: 'drip', n: 22, col: '#9ff4ff' }, plate: 0.08, liquidGlow: 0.5,
  },
  chargeworks: {
    rock: '#0b0a03', crust: '#3a361c', rim: '#ffe14d', haze: ['#4a4424', '#2a2612'], sil: '#201d0d', win: '#ffe14d',
    trim: '#9a8a3a', lamp: '#fff2a0', glow: '#ffe14d', liquid: '#6a8a2a', spike: '#fff9c8',
    back: 'capacitors', hang: [['crystal', 0.07], ['cable', 0.07], ['tube', 0.015]], props: [['crystal', 0.1], ['signal', 0.03], ['lamp', 0.15]],
    fx: { kind: 'spark', n: 14, col: '#fff2a0' }, plate: 0.18,
  },
  blackout: {
    rock: '#020105', crust: '#1a1430', rim: '#7b61c9', haze: ['#1b1330', '#0b0716'], sil: '#08050f', win: '#b9a4ff',
    trim: '#3a2f5c', lamp: '#b9a4ff', glow: '#7b61c9', liquid: '#2a1c55', spike: '#c8b8ff',
    back: 'void', hang: [['strand', 0.1], ['chain', 0.03]], props: [['monolith', 0.03], ['sprout', 0.05], ['lamp', 0.05]],
    fx: { kind: 'mote', n: 10, col: '#b9a4ff' }, plate: 0.02, gloom: 0.55,
  },
  'furnace-rim': {
    rock: '#0a0302', crust: '#3a1f18', rim: '#ff7a3d', haze: ['#5e2616', '#2f120b'], sil: '#210c07', win: '#ffb04a',
    trim: '#8a4a2a', lamp: '#ffb04a', glow: '#ff7a3d', liquid: '#ff5a1a', spike: '#ffd0a0',
    back: 'stacks', hang: [['chain', 0.07], ['hook', 0.03], ['drip', 0.02]], props: [['vent', 0.08], ['heap', 0.05], ['lamp', 0.12]],
    fx: { kind: 'ember', n: 40, col: '#ffa24a' }, plate: 0.14, liquidGlow: 0.7,
  },
  'null-core': {
    rock: '#03040c', crust: '#232a52', rim: '#aab4ff', haze: ['#3d4470', '#1c2040'], sil: '#161a36', win: '#ffffff',
    trim: '#5a64a0', lamp: '#dfe4ff', glow: '#aab4ff', liquid: '#2a3270', spike: '#e8ecff',
    back: 'shards', hang: [['crystal', 0.02]], props: [['monolith', 0.09], ['crystal', 0.02]],
    fx: { kind: 'mote', n: 46, col: '#dfe4ff', up: true }, plate: 0, clean: true,
  },
  'proving-stack': {
    rock: '#0a0204', crust: '#33222a', rim: '#ff4d4d', haze: ['#42202a', '#200d12'], sil: '#180a0e', win: '#ff4d4d',
    trim: '#8a8a92', lamp: '#ffd0d0', glow: '#ff4d4d', liquid: '#7a1a2a', spike: '#ffe0e0',
    back: 'girders', hang: [['stripe', 0.05], ['lampH', 0.03], ['chain', 0.02]], props: [['post', 0.1], ['signal', 0.04], ['lamp', 0.1]],
    fx: { kind: 'scan', n: 3, col: '#ff4d4d' }, plate: 0.3, clean: true,
  },
};

// ---- the silhouette look -------------------------------------------------------------------------------------
// The rule (after Motion Twin's notes on Dead Cells): what she can walk on must contrast as hard as possible with
// what is behind it, the background's colours must run into each other without a break, and threats are the
// brightest, most saturated things on screen. So the ground is a near-black silhouette that keeps only its lit
// rim, and the air behind it is a saturated gradient in the place's own hue and its neighbours.
// Each place's colours above are turned into that here; `?flat` in the address shows them as written.
const toHsl = hex => {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo;
  if (!d) return [0, 0, l];
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
};
const fromHsl = (h, s, l) => {
  h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
};
function silhouette(S) {
  let [h, s] = toHsl(S.rim); if (s < 0.1) [h, s] = toHsl(S.glow);
  const sat = Math.max(0.42, Math.min(0.78, s)), dim = S.gloom ? 0.55 : 1, ground = fromHsl(h, 0.42, 0.05);
  const blend = (a, b, t) => { const [h1, s1, l1] = toHsl(a), [h2, s2, l2] = toHsl(b); return fromHsl(h1, s1 + (s2 - s1) * t, l1 + (l2 - l1) * t); };
  return {
    ...S, mass: true, ...(S.cap ? { cap: blend(S.cap, ground, 0.78) } : {}), rock: ground, crust: ground, trim: blend(S.trim, ground, 0.6),
    haze: [fromHsl(h + 16, sat * 0.92, 0.43 * dim), fromHsl(h - 26, sat, 0.2 * dim)],     // neighbouring hues, lighter above
    sil: fromHsl(h - 12, sat * 0.85, 0.1 * dim),
  };
}
const FLAT = typeof location !== 'undefined' && new URLSearchParams(location.search).has('flat'), made = {};
export const styleOf = id => { const S = STYLE[id] || STYLE.trunkways; return FLAT ? S : made[id] || (made[id] = silhouette(S)); };

// The colour of the small lights in a place's painted backdrop: indoors the opposite of the air's colour, which
// closes a space in; outdoors a neighbour of it, which gives distance.
const INDOOR = new Set(['intake', 'trunkways', 'saltworks', 'galleria', 'coldsink', 'chargeworks', 'furnace-rim', 'proving-stack']);
// Which rooms are enclosed, with a wall close behind them instead of open distance. Indoors most rooms are, apart
// from the great halls; outdoors only the small ones. `wallPlates` says which places build in steel, not blocks.
export const enclosed = (zone, room, id) => {
  const area = room.w * room.h, n = parseInt(String(id).replace(/\D/g, ''), 10) || 0;
  return INDOOR.has(zone) ? area < 9000 && n % 5 !== 0 : area <= 1500;
};
export const wallPlates = zone => ['intake', 'chargeworks', 'proving-stack', 'null-core', 'coldsink', 'trunkways'].includes(zone);
// How much mist hangs in each place (0 to 1).
export const MIST = { fiberwood: 0.6, driftyard: 0.7, coldsink: 0.6, saltworks: 0.35, 'furnace-rim': 0.45, blackout: 0.35, galleria: 0.3, trunkways: 0.3, 'relay-town': 0.25, intake: 0.2, chargeworks: 0.15, 'null-core': 0.4, 'proving-stack': 0.15 };
export const backLight = id => { const [h] = toHsl(styleOf(id).haze[0]); return INDOOR.has(id) ? fromHsl(h + 180, 0.95, 0.62) : fromHsl(h + 40, 0.9, 0.78); };
