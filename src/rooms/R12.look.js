// Dressing for room R12 (Trunkways): what stands where, in tiles, y up. z is depth behind (+) or in front of (-)
// the play plane. Every entry is a placeholder shape now and a slot for a painting later.
//
// The place: a street under the transit line. Every solid block of the room is one real thing.
//  - The street is an elevated deck. Its edge carries the cable trunk; the drops go through it to the rooms below.
//  - Over the street (y 19 and up) the sealed Trunk 4 line crosses on a viaduct. Four columns at the back of the
//    hero's lane carry it, and its ends rest on the buildings either side.
//  - Left of the street (x under 22) is a building. The passage through it is a shop arcade one floor up, and the
//    shaft above the arcade is the building's lightwell, climbing to the roof (the T gate).
//  - Right of the street the lower block is a building of terraces stepping up to the right, each one a storey. The
//    block over them is the line's station, jutting out storey by storey. The climb between the two is the
//    station's stair hall, up to the R gate.
// The sky shows only where there is nothing behind the hero: over the street. Air cut into a building has that
// building's back wall behind it (`interiors`).
// The main hall floor is at y = 2 from x = 22 to 57. The viaduct's deck over it is high: its underside is at y = 19 (x < 42) and
// y = 21 (x 42..62), so it is above the frame while the hero stands on the street and comes into view on a jump.
// The drop to the room below (x 30..33) is an open shaft in the hero's lane; the street carries on around it.
export { default as grid } from '../../world/rooms/R12.json';

const F = 2, DECK_LOW = 19, DECK_HIGH = 21;
const HANG = +(DECK_HIGH - 12.3).toFixed(2);   // from the top of the ticker up to the deck
const HALL = [0, 5.8];   // camera heights while the hero is on the hall floor

export const spawn = [40, F];

// Where a still picture of the room is seen from: the street camera. Paint guides draw the city and the street from
// here whichever window they show, so the windows' pictures agree.
export const eye = [41, 8];
// A building's own eye for those pictures, at the same height: its depth and its insides are seen from in front of
// it, not from down the street, and it owns the strip of the picture it stands in (x in tiles).
export const eyes = [{ x: [-99, 22], eye: 11.5 }, { x: [63, 99], eye: 73.5 }];

const BIG = 99;
// What each solid block is (look/structure.js). The first part that holds a cell owns it. `fit` lists fittings on
// the face, in tiles.
export const parts = [
  // the street's own deck, with the cable trunk slung along its edge
  { kind: 'deck', rect: [-BIG, -BIG, BIG, F], fit: [{ t: 'pipes', x: -BIG, y: 0.22, w: 2 * BIG, h: 0.8 }] },
  // the loading dock at the right end of the street
  { kind: 'dock', rect: [58, F, 66, 5], fit: [{ t: 'hazard', x: 58, y: F + 0.2, w: 8, h: 0.26 }] },
  // the viaduct. Its low span (x 22..41) carries a service gallery under the girder.
  { kind: 'viaduct', rect: [22, DECK_LOW, 63, BIG], flanges: [DECK_HIGH + 0.3, 24.2], fit: [
    { t: 'louvre', x: 22.4, y: DECK_LOW + 0.4, w: 19.2, h: 1.25 },
    { t: 'strip', x: 22, y: 22.3, w: 23, h: 1.25, lit: 0.3 },           // the concourse windows
    { t: 'plate', x: 45.6, y: 22.25, w: 6.8, h: 1.35, text: 'TRUNK 4' },
    { t: 'strip', x: 53, y: 22.3, w: 10, h: 1.25, lit: 0.3 },
  ] },
  // the left building: first the corner of it that carries the viaduct, then the rest
  { kind: 'building', style: 'A', rect: [17, 11, 22, BIG], base: 11, bay: 2.2, bay0: 17.3 },
  { kind: 'building', style: 'A', rect: [-BIG, F, 22, BIG], base: F, bay0: 0.5, windowsFrom: 11, pipes: [2.66], fit: [
    { t: 'shutter', x: 6.2, y: F, w: 2.8, h: 2.0 },
    { t: 'door', x: 10.2, y: F, w: 1.1, h: 1.75 },
    { t: 'shop', x: 12.4, y: F + 0.45, w: 3.8, h: 1.45, color: 'amber', awning: 'red' },
    { t: 'shutter', x: 17.3, y: F, w: 2.8, h: 2.0 },
    { t: 'sign', x: 10.4, y: 5.45, w: 5.2, h: 1.05, text: 'RELAY', color: 'accent' },
  ] },
  // the right building: terraces stepping up to the right, a storey each
  { kind: 'building', style: 'B', rect: [68, F, BIG, 15], base: 1, bay: 2.2, bay0: 70.3, windowsFrom: 4, lit: 0.22, fit: [
    { t: 'shutter', x: 72.4, y: F, w: 2.8, h: 1.55 },
    { t: 'door', x: 76.6, y: F, w: 1.1, h: 1.6, lamp: 'cold' },
    { t: 'shop', x: 79.0, y: F + 0.35, w: 3.9, h: 1.2, color: 'cold' },
  ] },
  // the station over the stairs: the head of the line, jutting out storey by storey
  { kind: 'building', style: 'C', rect: [63, 12, BIG, BIG], base: 12, windows: false, fit: [
    { t: 'strip', x: 63.4, y: 13.0, w: 4.2, h: 1.2, every: 1.05, lit: 0.5 },
    { t: 'strip', x: 63.4, y: 16.0, w: 9.2, h: 1.2, every: 1.02, lit: 0.4 },
    { t: 'louvre', x: 63.4, y: 18.5, w: 13.2, h: 1.05 },
    { t: 'plate', x: 64.4, y: 20.45, w: 7.2, h: 1.15, text: 'CONCOURSE' },
    { t: 'strip', x: 63, y: 22.3, w: 40, h: 1.25, lit: 0.3 },
  ] },
];

// What stands behind the air cut into the buildings: one wall each, at the back of the structure's depth, with its
// own fittings. `rect` is the wall, which ends where its building ends; `over` is how far a paint guide seen from
// inside the building draws it on past those ends (left, bottom, right, top); `cells` is the air in front of it.
// Floors run level to the wall, so whatever stands on a floor has its foot at the floor's own height.
export const interiors = [
  { // the left building: the shop arcade, and above it the lightwell
    rect: [-6, -4, 22, 34], over: [0, 0, 3, 0], cells: [[3, 3, 22, 11], [9, 11, 17, BIG]], open: [[9, 11, 17, BIG]],
    zones: [
      { style: 'wS', rect: [-6, 11, 25, 34], courses: [11, 3], fit: [
        { t: 'windows', xs: [9.3, 15.3], y: 11.85, n: 7, storey: 3, win: [1.2, 1.45], lit: 0.3 },
        { t: 'pipeV', x: 11.1, y: 11, h: 23 }, { t: 'pipeV', x: 14.5, y: 11, h: 23, w: 0.22 },
        { t: 'ladder', x: 12.5, y: 11, w: 0.8, h: 23, cage: true },
        { t: 'cable', x: 8.5, y: 19.4, w: 9.5, h: -1.2, sag: 1.2 }, { t: 'cable', x: 8.5, y: 15.2, w: 9.5, h: 0.9, sag: 0.9 },
      ] },
      // floors: 3 in the sunk pocket at the far end, 6 at x 5, 7 to x 8, 8 to x 16, 7 to x 19, 6 at the mouth
      { style: 'wA', rect: [-6, -4, 25, 11], fit: [
        { t: 'door', x: 3.5, y: 3, w: 1.0, h: 1.7, lamp: 'red' },
        { t: 'shutter', x: 5.9, y: 7, w: 2.4, h: 2.0 },
        { t: 'pilaster', x: 8.6, y: 3, w: 0.45, h: 8 },
        { t: 'door', x: 9.4, y: 8, w: 1.0, h: 1.65, lamp: false },
        { t: 'shop', x: 11.0, y: 8.45, w: 3.2, h: 1.3, color: 'amber' },
        { t: 'sign', x: 11.0, y: 10.05, w: 3.2, h: 0.7, text: 'RELAY', color: 'accent' },
        { t: 'vending', x: 14.7, y: 8, w: 0.8, h: 1.5, color: 'cold' }, { t: 'vending', x: 15.6, y: 8, w: 0.8, h: 1.5, color: 'red' },
        { t: 'pilaster', x: 16.6, y: 3, w: 0.45, h: 8 },
        { t: 'shutter', x: 17.4, y: 7, w: 2.4, h: 2.0 },
        { t: 'board', x: 20.3, y: 7.3, w: 1.3, h: 1.1 },
        { t: 'tube', x: 6.2, y: 10.6, w: 1.6 }, { t: 'tube', x: 17.8, y: 10.6, w: 1.6 },
      ] },
    ],
  },
  { // the right building: the station's stair hall, with its stopped escalators on the back wall
    rect: [63, -6, 96, 30], over: [3, 0, 0, 0],
    cells: [[63, 3, 68, 12], [66, -BIG, 70, 6], [68, 7, 73, 15], [73, 10, 77, 18], [77, 13, BIG, 20]],
    zones: [{ style: 'wC', rect: [60, -6, 96, 30], tiles: 1.5, fit: [
      { t: 'escalator', x: 64.6, y: 5.3, w: 21.4, h: 12.2, thick: 1.5 },
      { t: 'sign', x: 63.5, y: 9.3, w: 3.7, h: 0.8, text: 'UPPER RELAY', color: 'accent' },
      { t: 'panel', x: 68.9, y: 11.3, w: 2.4, h: 1.5, color: 'cold' },
      { t: 'panel', x: 73.6, y: 14.3, w: 2.4, h: 1.5, color: 'amber' },
      { t: 'panel', x: 78.4, y: 17.0, w: 2.4, h: 1.5, color: 'accent' },
      { t: 'tube', x: 64.2, y: 11.55, w: 2.2 }, { t: 'tube', x: 69.2, y: 14.55, w: 2.2 }, { t: 'tube', x: 73.8, y: 17.55, w: 2.2 }, { t: 'tube', x: 78, y: 19.55, w: 2.2 },
      { t: 'sign', x: 66.3, y: 3.6, w: 3.3, h: 0.8, text: 'EXCHANGE', color: 'red' },
      { t: 'ladder', x: 68.9, y: -6, w: 0.7, h: 9 },
    ] }],
  },
];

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
  { kind: 'lampPost', x: 50.9, y: F, w: 1.9, h: 5.6, z: 5.6, light: { dx: 1.6, dy: 5.05, color: 'amber', r: 3.4, a: 0.8, cone: [5.8, 5.0], floor: F } },
  // in the far lane
  { kind: 'barrier', x: 27.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 28.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, floor: F } },
  { kind: 'barrier', x: 34.4, y: F, w: 1.9, h: 1.0, z: 1.1 },
  { kind: 'beacon', x: 35.1, y: F + 1.0, w: 0.5, h: 0.5, z: 1.1, light: { dx: 0.25, dy: 0.34, color: 'red', r: 1.6, blink: 620, phase: 310, floor: F } },
  { kind: 'apc', x: 39.4, y: F, w: 6.6, h: 2.75, z: 2.1, light: { dx: 5.7, dy: 1.25, color: 'amber', r: 1.6, a: 0.6, floor: F } },
  { kind: 'crates', x: 46.6, y: F, w: 2.5, h: 1.75, z: 1.5 },
  { kind: 'truck', x: 50.6, y: F, w: 6.2, h: 2.9, z: 2.4, light: { dx: 0.05, dy: 0.9, color: 'red', r: 1.5, a: 0.7, floor: F } },
  // the columns that carry the viaduct, at the back of the hero's lane; the last one stands on the dock
  ...[[23.2, DECK_LOW], [34.6, DECK_LOW], [46.9, DECK_HIGH]].map(([x, top]) => ({ kind: 'column', x, y: F, w: 1.8, h: top - F, z: 3 })),
  { kind: 'column', x: 58.9, y: F + 1, w: 1.8, h: DECK_HIGH - F - 1, z: 3 },
  // the way up from the street to the arcade, for people who cannot jump four tiles
  { kind: 'ladder', x: 22.05, y: F, w: 0.7, h: 4.3, z: 0.3 },
  // LED gantry on long hangers from the high part of the deck
  { kind: 'hanger', x: 45.2, y: 12.3, w: 0.18, h: HANG, z: 1.6 },
  { kind: 'hanger', x: 58.6, y: 12.3, w: 0.18, h: HANG, z: 1.6 },
  { kind: 'ticker', x: 44, y: 10.9, w: 16, h: 1.4, z: 1.6, text: 'TRUNK 4 SEALED  ·  ALL TRANSIT HELD', light: { dx: 8, dy: 0.7, color: 'red', r: 7, a: 0.5, sx: 2.6, floor: F } },
  // fixtures under the low part of the deck
  ...[23.5, 29.5, 35.5, 40.5].map(x => ({ kind: 'fixture', x, y: DECK_LOW - 0.28, w: 0.9, h: 0.28, z: 0.9, light: { dx: 0.45, dy: 0, color: 'amber', r: 2.0, a: 0.55, cone: [3.4, 3.6, 0.09] } })),
  // the stair hall and the arcade get a lamp each, so the climbs are lit too. `inside`: they stand in a building
  { kind: 'lampPost', x: 69.2, y: 7, w: 1.9, h: 3.4, z: 1.2, inside: true, light: { dx: 1.6, dy: 2.85, color: 'amber', r: 3.2, cone: [4, 3.0], floor: 7 } },
  { kind: 'lampPost', x: 12.2, y: 8, w: 1.9, h: 4.4, z: 1.2, inside: true, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: 8 } },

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
