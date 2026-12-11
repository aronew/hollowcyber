// Dressing for room R61 (Driftyard): the way in. Tiles, y up; see R12.look.js for the rules.
//
// The place: the scrap tip. Every solid block is scrap that has been stacked: walls of crushed-metal bales, dead
// transit cars laid like logs, and the packed dirt they stand on. Over the top runs the girder of a gantry crane.
//  - Three ways in: the west door and the high east door along the top of the stacks, and the low east door (from
//    the Trunkways) through the press shed.
//  - Two gaps between the stacks drop from the top to the bottom: the west one to the low yard, the middle one to
//    the press shed.
// It is open to the sky everywhere but the shed. Behind the gaps: more stacks, then loose heaps and the great magnet
// crane, then cranes in the haze.
// The plan gives the Driftyard a dry haze (design/locations.md). The room's painting came back as a wet, rainy
// night, and the room rains to match it until that is settled.
import { still } from './still.js';
export { default as grid } from '../../world/rooms/R61.json';

const BIG = 99, TOP = 31, YARD = 11, SHED = 13;
export const spawn = [2, TOP];
export const eye = [25, 20];
const { wx, wy } = still(eye);

export const weather = 'rain';
export const ground = 8;
// The great magnet crane stands where its cable drops down the middle gap.
export const backdrop = { far: 'yardFar', mid: 'yardMid', near: 'yardNear', crane: [-2, 50, 82.5] };

export const parts = [
  // the gantry crane's girder, with its trolley and cab hung under it
  { kind: 'crane', rect: [-BIG, 35, BIG, BIG], at: 35, depth: 5, fit: [
    { t: 'plate', x: 7.4, y: 36.9, w: 8.2, h: 1.3, text: 'DRIFT 02' },
    { t: 'strip', x: 37.4, y: 35.35, w: 5.2, h: 1.1, every: 1.3, lit: 0.7 },
  ] },
  // packed dirt, with scrap trodden into it
  { kind: 'ground', rect: [-BIG, -BIG, BIG, 5] },
  { kind: 'ground', rect: [32, 5, BIG, 8] },
  // loose bales left on top of the car stack
  { kind: 'bales', rect: [21, TOP, 30, TOP + 1], base: TOP, bh: 1, bw: 2, seed: 9 },
  // the west wall of bales
  { kind: 'bales', rect: [-BIG, 5, 5, TOP], base: 5, seed: 2 },
  // dead transit cars stacked like logs, between the two gaps
  { kind: 'hulks', rect: [11, 13, 32, TOP], base: 13, seed: 6 },
  // the low yard's floor: bales trodden into steps
  { kind: 'bales', rect: [7, 5, 32, 11], base: 5, seed: 5 },
  // more cars under the press shed, and the east wall of bales over it
  { kind: 'hulks', rect: [32, 8, BIG, 17], base: 8, seed: 3 },
  { kind: 'bales', rect: [30, 17, BIG, 33], base: 17, seed: 4 },
];

export const interiors = [
  { // the press shed: sheet iron, and the baling press that made every block in the room
    cells: [[37, SHED, BIG, 21]],
    zones: [{ style: 'wP', ribs: 0.5, courses: [SHED + 4.4, 9], fit: [
      { t: 'press', x: wx(40.4), y: SHED, w: 5.2, h: 6.6 },
      { t: 'cabinet', x: wx(46.6), y: SHED, w: 2.2, h: 2.2 },
      { t: 'stencil', x: wx(46.4), y: SHED + 3.0, h: 0.6, text: 'PRESS 2' },
      { t: 'heap', x: wx(37), y: 16, w: 3.2, h: 1.6 },
      { t: 'lamp', x: wx(38.6), y: wy(20.4), drop: 0.5 }, { t: 'lamp', x: wx(47.6), y: wy(16.6), drop: 0.5 },
    ] }],
  },
];

const flood = (x, y, h = 3.4) => ({ kind: 'lampPost', x, y, w: 1.9, h, z: 1.3, light: { dx: 1.6, dy: h - 0.55, color: 'amber', r: 3.2, cone: [4, h - 0.4], floor: y } });
export const props = [
  // along the top of the stacks
  { kind: 'carHulk', x: 14.4, y: TOP, w: 4.4, h: 1.5, z: 1.4 },
  { kind: 'tyres', x: 1.2, y: TOP, w: 2.4, h: 1.5, z: 1.2 },
  flood(44.6, 33),
  { kind: 'drums', x: 46.8, y: 33, w: 2.4, h: 1.25, z: 1.0 },
  // the west gap: a load left hanging on the crane's hook, and the ladder down
  { kind: 'hookLoad', x: 6.2, y: 20.5, w: 5.2, h: 14.5, z: 1.0 },
  { kind: 'ladder', x: 5.05, y: YARD, w: 0.7, h: TOP - YARD, z: 0.3 },
  // the low yard
  { kind: 'barrier', x: 7.4, y: YARD, w: 1.9, h: 1.0, z: 0.8 },
  { kind: 'carHulk', x: 14.9, y: 8, w: 4.0, h: 1.5, z: 1.2 },
  { kind: 'tyres', x: 21.4, y: 9, w: 2.4, h: 1.5, z: 1.3 },
  flood(26.6, 10),
  { kind: 'drums', x: 29.2, y: 10, w: 1.6, h: 1.25, z: 1.0 },
  // the middle gap
  { kind: 'ladder', x: 36.25, y: 18, w: 0.7, h: 15, z: 0.3 },
];
