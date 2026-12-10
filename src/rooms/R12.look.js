// Dressing for room R12 (Trunkways): what stands where, in tiles, y up. z is depth behind (+) or in front of (-)
// the play plane. Every entry is a placeholder shape now and a slot for a painting later.
// The main hall floor is at y = 2 from x = 22 to 57. The deck over it is high: its underside is at y = 19 (x < 42) and
// y = 21 (x 42..62), so it is above the frame while the hero stands on the street and comes into view on a jump.
// The drop to the room below (x 30..33) is an open shaft in the hero's lane; the street carries on around it.
const F = 2, DECK_LOW = 19, DECK_HIGH = 21;
const HANG = +(DECK_HIGH - 12.3).toFixed(2);   // from the top of the ticker up to the deck
const HALL = [0, 5.8];   // camera heights while the hero is on the hall floor

export const spawn = [40, F];

// The hall is a street under an overpass. From the back: building fronts (the near city band) at z = 8, a pavement,
// the kerb at z = 5, the far lane where vehicles stand, the hero's lane at z = 0, and the road on toward the camera.
export const street = {
  kerbFar: 5,
  crossing: { x: [36.4, 39.0], z: [4.3, -11.5] },
  lines: [{ z: -2.4, dz: 0.4, dash: 1.6, gap: 1.6 }, { z: -7.4, dz: 0.45, dash: 1.6, gap: 1.6, a: 0.45 }],
};

// z, x, y are where the thing really is in space; w, h its real size.
export const props = [
  // on the far pavement
  { kind: 'lampPost', x: 24.2, y: F, w: 1.9, h: 5.6, z: 5.6, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  { kind: 'booth', x: 26.2, y: F, w: 3.4, h: 3.5, z: 6.0, light: { dx: 1.2, dy: 1.6, color: 'cold', r: 2.6, a: 0.5, floor: F } },
  { kind: 'lampPost', x: 36.4, y: F, w: 1.9, h: 5.6, z: 5.6, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  { kind: 'lampPost', x: 48.6, y: F, w: 1.9, h: 5.6, z: 5.6, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  // in the far lane
  { kind: 'barrier', x: 27.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 28.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, floor: F } },
  { kind: 'barrier', x: 34.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 35.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, phase: 310, floor: F } },
  { kind: 'apc', x: 39.4, y: F, w: 6.6, h: 2.75, z: 2.1, light: { dx: 5.7, dy: 1.25, color: 'amber', r: 1.6, a: 0.6, floor: F } },
  { kind: 'crates', x: 46.6, y: F, w: 2.5, h: 1.75, z: 1.5 },
  { kind: 'truck', x: 50.6, y: F, w: 6.2, h: 2.9, z: 2.4, light: { dx: 0.05, dy: 0.9, color: 'red', r: 1.5, a: 0.7, floor: F } },
  // LED gantry on long hangers from the high part of the deck
  { kind: 'hanger', x: 45.2, y: 12.3, w: 0.18, h: HANG, z: 1.6 },
  { kind: 'hanger', x: 58.6, y: 12.3, w: 0.18, h: HANG, z: 1.6 },
  { kind: 'ticker', x: 44, y: 10.9, w: 16, h: 1.4, z: 1.6, text: 'TRUNK 4 SEALED  ·  ALL TRANSIT HELD', light: { dx: 8, dy: 0.7, color: 'red', r: 7, a: 0.5, sx: 2.6, floor: F } },
  // fixtures under the low part of the deck
  ...[23.5, 29.5, 35.5, 40.5].map(x => ({ kind: 'fixture', x, y: DECK_LOW - 0.28, w: 0.9, h: 0.28, z: 0.9, light: { dx: 0.45, dy: 0, color: 'amber', r: 2.0, a: 0.55, cone: [3.4, 3.6, 0.09] } })),
  // upper ledges get a lamp so the climbs are lit too
  { kind: 'lampPost', x: 69.2, y: 7, w: 1.9, h: 3.4, z: 1.2, light: { dx: 1.6, dy: 2.85, color: 'amber', r: 3.2, cone: [4, 3.0], floor: 7 } },
  { kind: 'lampPost', x: 12.2, y: 8, w: 1.9, h: 4.4, z: 1.2, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: 8 } },

  // ---- foreground stack, from just in front of the play plane to right up against the camera.
  // The scene darkens each layer by its depth: nearly full colour next to the play plane, a pure silhouette at z = -13.
  // Rule: a foreground piece never shows its loose end. It either rises from below the bottom of the frame or hangs
  // (`hang`) from above the top; the scene grows any piece that falls short. So y here is not "standing on the
  // street": it is how high the piece reaches. Tall thin pieces may cross the hero; bulky ones stay below the feet
  // (with the hall camera a piece at depth z may reach y = 5.18 - 3.18 / f(z) before it covers them).
  // z -3.5: nearest the play plane, almost full colour
  { kind: 'fgPole', x: 25.4, y: -4.3, w: 3.2, h: 16, z: -3.5 },
  { kind: 'fgPole', x: 52.6, y: -4.3, w: 3.2, h: 16, z: -3.5 },
  { kind: 'fgCable', x: 27.0, y: 9.25, w: 27.2, h: 1.6, z: -3.5, tied: true },
  { kind: 'fgCabinet', x: 44.4, y: -2.2, w: 1.6, h: 2.4, z: -3.5 },
  { kind: 'fgRail', x: 23.0, y: -2.2, w: 6, h: 1.25, z: -3.5 },
  // z -6.5
  // overhead pieces carry `seen`: the camera heights (tiles) they belong to. They fade out when the camera climbs away.
  ...[14, 30, 46].map(x => ({ kind: 'fgGirder', x, y: 10.15, w: 16, h: 1.6, z: -6.5, hang: true, seen: HALL })),
  { kind: 'fgLoom', x: 32.2, y: 5.2, w: 3, h: 6, z: -6.5, tied: true, seen: HALL },
  { kind: 'fgLoom', x: 56.4, y: 5.2, w: 3, h: 6, z: -6.5, tied: true, seen: HALL },
  { kind: 'fgPipes', x: 21.2, y: -2, w: 1.8, h: 12, z: -6.5 },
  { kind: 'fgCabinet', x: 49.6, y: -1.0, w: 1.6, h: 2.4, z: -6.5 },
  { kind: 'fgRail', x: 37.0, y: -1.0, w: 6, h: 1.25, z: -6.5 },
  { kind: 'fgMast', x: 62.4, y: -1.6, w: 2.2, h: 7.5, z: -6.5 },
  // z -10: close. Poles stand toward the ends of the hall so the middle stays clear; their arms are above the frame.
  // The right one stays clear of the dock: from up there its transformer would sit at the hero's height.
  { kind: 'fgPole', x: 17.4, y: -3.5, w: 3.2, h: 16, z: -10 },
  { kind: 'fgPole', x: 49.6, y: -3.5, w: 3.2, h: 16, z: -10 },
  { kind: 'fgRail', x: 21.6, y: 0.45, w: 6, h: 1.25, z: -10 },
  { kind: 'fgRail', x: 41.6, y: 0.45, w: 6, h: 1.25, z: -10 },
  { kind: 'fgCabinet', x: 36.4, y: 0.45, w: 1.6, h: 2.4, z: -10 },
  { kind: 'fgBarrier', x: 28.6, y: 0.45, w: 2.4, h: 0.95, z: -10 },
  // z -13: against the lens, silhouette only
  ...[24, 40].map(x => ({ kind: 'fgGirder', x, y: 7.82, w: 16, h: 1.6, z: -13, hang: true, seen: HALL })),
  { kind: 'fgBarrier', x: 41.4, y: 1.7, w: 2.4, h: 0.95, z: -13 },
  { kind: 'fgVent', x: 30.2, y: 0.4, w: 3, h: 2.6, z: -13 },
  { kind: 'fgCabinet', x: 50.2, y: 0.5, w: 1.6, h: 2.4, z: -13 },
  { kind: 'fgDuct', x: 18.6, y: 2.1, w: 5, h: 0.6, z: -13 },
];
