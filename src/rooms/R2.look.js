// Dressing for room R2 (Relay Town): the Stacks. Tiles, y up; see R12.look.js for the rules.
//
// The place: Relay Town is built into the steel frame at the foot of the relay mast, on the roof of an older
// building. Every solid block is one of three things: the roof slab underfoot, container homes stacked on it and
// on each other, and the mast's own truss overhead, which roofs the lot.
//  - The lane (y 7) runs the width of the room under the homes: the west door to R3, the east door to the mast (R1).
//  - The stair gap (x 7..12) climbs between two stacks to the high walkway and the door to the trunk concourse (R4).
//  - The yard (x 44..57) is a gap in the stacks, open at the back: the mast stands in it.
//  - The cistern is the sunk floor in the middle of the lane, where the town's water is kept.
// Behind the openings stand the homes across the lane (the near band), then roofs and the mast, then the city.
import { still } from './still.js';
export { default as grid } from '../../world/rooms/R2.json';

const LANE = 7, PIT = 3, TRUSS = 35, BIG = 99;
export const spawn = [3, LANE];
export const eye = [30, 15];
const { wx, wy } = still(eye);

// What stands behind the room. The homes across the lane are near (5 tiles back); they are kept low behind the yard
// so the mast shows there.
export const ground = LANE;
export const backdrop = { near: 'shanty', mid: 'mast', z: { near: 5 }, clear: [45, 67], mast: [80.5, -4, 92] };
// The truss roofs the whole room: rain falls beyond it, not in it.
export const weather = 'beyond';

export const parts = [
  // the roof of the building underneath: a concrete slab with the old services along its edge
  { kind: 'deck', style: 'R', rect: [-BIG, -BIG, BIG, LANE], fit: [{ t: 'pipes', x: -BIG, y: 0.25, w: 2 * BIG, h: 0.75 }] },
  // the mast's truss, with sheet roofing on it
  { kind: 'frame', rect: [-BIG, TRUSS, BIG, BIG], depth: 3, bay: 3 },
  // a walkway plate bolted between two homes
  { kind: 'steel', rect: [5, 10, 9, 11] },
  // the homes: west stack, east stack, and the big middle stack with the town's name on it
  { kind: 'containers', rect: [-BIG, 11, 7, 31], base: 12, seed: 3 },
  { kind: 'containers', rect: [50, 6, BIG, 27], base: 6, seed: 5 },
  { kind: 'containers', rect: [13, 12, BIG, TRUSS], base: 12, seed: 8, fit: [
    { t: 'banner', x: 15.6, y: 24.35, w: 14.6, h: 2.3, text: 'RELAY TOWN' },
    { t: 'sign', x: 18.4, y: 12.5, w: 4.4, h: 1.0, text: 'NOODLE', color: 'red' },
    { t: 'sign', x: 34.6, y: 12.5, w: 4.2, h: 1.0, text: 'REPAIR', color: 'accent' },
    { t: 'stringLights', x: 13.4, y: 20.6, w: 30.4, h: 0.4, sag: 1.0 },
    { t: 'stringLights', x: 20, y: 29.8, w: 38, h: -0.6, sag: 1.2 },
  ] },
];

export const interiors = [
  { // the cistern: the sunk floor where the water is kept
    cells: [[31, 2, 46, 6]],
    zones: [{ style: 'wK', courses: [PIT + 1.6, 9], fit: [
      { t: 'trunk', x: wx(30), y: PIT + 0.35, w: 18, h: 0.9, n: 2 },
      { t: 'hazard', x: wx(41.6), y: 2, w: 5, h: 0.3 },
      { t: 'stencil', x: wx(35.2), y: PIT + 1.75, h: 0.55, text: 'WATER  03' },
    ] }],
  },
  { // the passage east to the mast
    cells: [[52, 2, BIG, 6]],
    zones: [{ style: 'wR', ribs: 0.5, fit: [
      { t: 'sign', x: wx(55.2), y: wy(4.45), w: 3.4, h: 0.8, text: 'MAST', color: 'accent' },
      { t: 'door', x: wx(52.4), y: 4, w: 1.0, h: 1.7, lamp: 'amber' },
    ] }],
  },
];

const bulb = { color: 'amber', r: 2.6, a: 0.45 };
export const props = [
  // the lane: what a town keeps at its door
  { kind: 'crates', x: 9.6, y: LANE, w: 2.5, h: 1.75, z: 1.4 },
  { kind: 'waterTank', x: 15.6, y: LANE, w: 2.6, h: 4.3, z: 2.2 },
  { kind: 'drums', x: 19.6, y: LANE, w: 2.4, h: 1.25, z: 1.5 },
  { kind: 'lampPost', x: 25.6, y: LANE - 1, w: 1.9, h: 4.4, z: 1.2, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: LANE - 1 } },
  { kind: 'lights', x: 13.6, y: 10.5, w: 9.4, h: 1.2, z: 0.6, light: { dx: 4.7, dy: 0.3, ...bulb } },
  { kind: 'lights', x: 24.4, y: 10.4, w: 8.4, h: 1.3, z: 0.6, light: { dx: 4.2, dy: 0.3, ...bulb } },
  { kind: 'lights', x: 34.4, y: 10.5, w: 9.2, h: 1.2, z: 0.6, light: { dx: 4.6, dy: 0.3, ...bulb } },
  // the cistern: the big tank stands in the sunk floor and rises into the lane
  { kind: 'waterTank', x: 33.0, y: PIT, w: 3.6, h: 6.6, z: 2.0 },
  { kind: 'drums', x: 37.6, y: PIT, w: 1.6, h: 1.25, z: 1.6 },
  { kind: 'ladder', x: 30.3, y: PIT, w: 0.7, h: 3.2, z: 0.3 },
  // the stair gap: steel stairs between the stacks, and washing across it
  { kind: 'stairs', x: 7.3, y: 12, w: 5.4, h: 18, z: 1.8 },
  { kind: 'washing', x: 7.1, y: 15.3, w: 5.8, h: 1.5, z: 0.5 },
  { kind: 'washing', x: 7.1, y: 23.3, w: 5.8, h: 1.5, z: 0.5 },
  { kind: 'lights', x: 7.1, y: 28.2, w: 5.8, h: 1.0, z: 0.5, light: { dx: 2.9, dy: 0.2, ...bulb } },
  // the high walkway to the concourse door
  { kind: 'neonSign', x: 13.6, y: 32.3, w: 5.8, h: 1.0, z: 0.6, text: 'CONCOURSE', light: { dx: 2.9, dy: 0.5, color: 'accent', r: 3.4, a: 0.5 } },
  { kind: 'drums', x: 1.2, y: 31, w: 1.6, h: 1.25, z: 1.3 },
  { kind: 'lights', x: 0.4, y: 33.2, w: 12.4, h: 0.9, z: 0.7, light: { dx: 6.2, dy: 0.2, ...bulb } },
  // the yard: lights strung across it under the mast, and the ledge someone uses as a store
  { kind: 'lights', x: 44.2, y: 23.4, w: 13.6, h: 1.8, z: 0.8, light: { dx: 6.8, dy: 0.4, ...bulb } },
  { kind: 'lights', x: 44.2, y: 13.8, w: 7.6, h: 1.2, z: 0.8, light: { dx: 3.8, dy: 0.3, ...bulb } },
  { kind: 'washing', x: 44.2, y: 19.4, w: 7.8, h: 1.5, z: 0.6 },
  { kind: 'crates', x: 54.6, y: 17, w: 2.5, h: 1.75, z: 0.9 },
  { kind: 'drums', x: 47.2, y: 6, w: 2.4, h: 1.25, z: 1.4 },
];
