// Dressing for room R12 (Trunkways): what stands where, in tiles, y up. z is depth behind (+) or in front of (-)
// the play plane. Every entry is a placeholder shape now and a slot for a painting later.
// The main hall floor is at y = 2 from x = 22 to 57; its ceiling is at y = 11 (x < 42) and y = 13 (x 42..62).
const F = 2;
const HALL = [0, 5.8];   // camera heights while the hero is on the hall floor

export const spawn = [40, F];

// z, x, y are where the thing really is in space; w, h its real size.
export const props = [
  { kind: 'fence', x: 22, y: F, w: 36, h: 1.15, z: 3.0 },
  { kind: 'lampPost', x: 24.2, y: F, w: 1.9, h: 5.6, z: 2.7, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  { kind: 'booth', x: 26.2, y: F, w: 3.4, h: 3.5, z: 2.8, light: { dx: 1.2, dy: 1.6, color: 'cold', r: 2.6, a: 0.5, floor: F } },
  { kind: 'barrier', x: 27.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 28.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, floor: F } },
  { kind: 'barrier', x: 34.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 35.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, phase: 310, floor: F } },
  { kind: 'lampPost', x: 36.4, y: F, w: 1.9, h: 5.6, z: 2.7, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  { kind: 'apc', x: 39.4, y: F, w: 6.6, h: 2.75, z: 2.1, light: { dx: 5.7, dy: 1.25, color: 'amber', r: 1.6, a: 0.6, floor: F } },
  { kind: 'crates', x: 46.6, y: F, w: 2.5, h: 1.75, z: 1.5 },
  { kind: 'lampPost', x: 48.6, y: F, w: 1.9, h: 5.6, z: 2.7, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  { kind: 'truck', x: 50.6, y: F, w: 6.2, h: 2.9, z: 2.4, light: { dx: 0.05, dy: 0.9, color: 'red', r: 1.5, a: 0.7, floor: F } },
  // LED gantry hanging under the high part of the ceiling
  { kind: 'hanger', x: 45.2, y: 12.3, w: 0.18, h: 0.7, z: 1.6 },
  { kind: 'hanger', x: 58.6, y: 12.3, w: 0.18, h: 0.7, z: 1.6 },
  { kind: 'ticker', x: 44, y: 10.9, w: 16, h: 1.4, z: 1.6, text: 'TRUNK 4 SEALED  ·  ALL TRANSIT HELD', light: { dx: 8, dy: 0.7, color: 'red', r: 7, a: 0.5, sx: 2.6, floor: F } },
  // under-deck fixtures
  ...[23.5, 29.5, 35.5, 40.5].map(x => ({ kind: 'fixture', x, y: 10.72, w: 0.9, h: 0.28, z: 0.9, light: { dx: 0.45, dy: 0, color: 'amber', r: 2.0, a: 0.55, cone: [3.4, 3.6, 0.09] } })),
  { kind: 'neonSign', x: 22.6, y: 6.3, w: 3.6, h: 1.2, z: 2.95, text: 'GATE 12', light: { dx: 1.8, dy: 0.6, color: 'accent', r: 4.2, a: 0.6, floor: F } },
  // upper right ledges get a lamp so the climb is lit too
  { kind: 'lampPost', x: 69.2, y: 7, w: 1.9, h: 3.4, z: 1.2, light: { dx: 1.6, dy: 2.85, color: 'amber', r: 3.2, cone: [4, 3.0], floor: 7 } },
  { kind: 'lampPost', x: 12.2, y: 8, w: 1.9, h: 4.4, z: 1.2, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: 8 } },
  // ---- foreground stack, from just in front of the play plane to right up against the camera.
  // The scene darkens each layer by its depth: nearly full colour next to the play plane, a pure silhouette at z = -13.
  // The hall floor runs toward the camera as wet road and these stand on it. Anything wide stays low enough not to
  // hide the hero (the nearer the camera, the taller it may be); only thin uprights cross the hero's path.
  // z -1.2: on the lip of the deck
  { kind: 'fgDuct', x: 24.6, y: F, w: 5, h: 0.6, z: -1.2 },
  { kind: 'fgDuct', x: 50.2, y: F, w: 5, h: 0.6, z: -1.2 },
  // z -3.5: near kerb
  { kind: 'fgBarrier', x: 43.2, y: F, w: 2.4, h: 0.95, z: -3.5 },
  { kind: 'fgBarrier', x: 46.0, y: F, w: 2.4, h: 0.95, z: -3.5 },
  { kind: 'fgPole', x: 30.3, y: -4.3, w: 3.2, h: 16, z: -3.5 },
  { kind: 'fgPole', x: 52.6, y: -4.3, w: 3.2, h: 16, z: -3.5 },
  { kind: 'fgCable', x: 31.9, y: 9.25, w: 22.3, h: 1.6, z: -3.5 },
  // z -6.5: service level
  // overhead pieces carry `seen`: the camera heights (tiles) they belong to. They fade out when the camera climbs away.
  ...[14, 30, 46].map(x => ({ kind: 'fgGirder', x, y: 10.15, w: 16, h: 1.6, z: -6.5, seen: HALL })),
  { kind: 'fgLoom', x: 32.2, y: 5.2, w: 3, h: 6, z: -6.5, seen: HALL },
  { kind: 'fgLoom', x: 56.4, y: 5.2, w: 3, h: 6, z: -6.5, seen: HALL },
  { kind: 'fgPipes', x: 21.2, y: -2, w: 1.8, h: 12, z: -6.5 },
  { kind: 'fgBarrier', x: 34.2, y: F, w: 2.4, h: 0.95, z: -6.5 },
  { kind: 'fgVent', x: 26.2, y: F - 1.5, w: 3, h: 2.6, z: -6.5 },
  { kind: 'fgCabinet', x: 49.6, y: F - 1.35, w: 1.6, h: 2.4, z: -6.5 },
  { kind: 'fgMast', x: 62.4, y: F, w: 2.2, h: 7.5, z: -6.5 },
  // z -10: close. Uprights stand at the ends of the hall so the middle stays clear.
  { kind: 'fgPole', x: 17.4, y: -12.5, w: 3.2, h: 16, z: -10 },
  { kind: 'fgPole', x: 58.6, y: -12.5, w: 3.2, h: 16, z: -10 },
  { kind: 'fgRail', x: 21.6, y: F, w: 6, h: 1.25, z: -10 },
  { kind: 'fgRail', x: 47.4, y: F, w: 6, h: 1.25, z: -10 },
  { kind: 'fgCabinet', x: 36.4, y: F - 1.3, w: 1.6, h: 2.4, z: -10 },
  // z -13: against the lens, silhouette only
  ...[24, 40].map(x => ({ kind: 'fgGirder', x, y: 7.82, w: 16, h: 1.6, z: -13, seen: HALL })),
  { kind: 'fgBarrier', x: 41.4, y: F, w: 2.4, h: 0.95, z: -13 },
  { kind: 'fgVent', x: 30.2, y: F - 1.6, w: 3, h: 2.6, z: -13 },
  { kind: 'fgCabinet', x: 50.2, y: F - 1.5, w: 1.6, h: 2.4, z: -13 },
];
