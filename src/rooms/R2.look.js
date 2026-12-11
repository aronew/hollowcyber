// Dressing for room R2 (Relay Town): the Stacks. Tiles, y up; see R12.look.js for the rules.
//
// The place: Relay Town is built into the steel frame at the foot of the relay mast, on the roof of an older
// building: container homes stacked on the roof slab, under the mast's truss.
// The room is drawn to be read at a glance. What is solid is plain dark mass with a lit edge on every floor, and
// floors are flat edges (`flat`: no tops seen in depth). The town itself, its homes, lights and mast, is the picture
// behind the air. Its colour is warm lantern amber, and it is dry.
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

// What stands behind the room: container homes stacked to the roof, kept low behind the yard so the mast shows.
export const ground = 1;   // the homes behind stand lower than the lane, so the sunk floors have them behind too
export const backdrop = { near: 'shanty', mid: 'mast', z: { near: 4 }, rows: [8, 11], clear: [45, 67], mast: [80.5, -4, 92] };
export const weather = 'dry';
export const flat = true;

export const parts = [{ kind: 'mass', rect: [-BIG, -BIG, BIG, BIG] }];

const bulb = { color: 'amber', r: 2.6, a: 0.45 };
const sign = (x, y, w, text) => ({ kind: 'neonSign', x, y, w, h: 1.0, z: 0.6, text, light: { dx: w / 2, dy: 0.5, color: 'accent', r: 3.4, a: 0.5 } });
export const props = [
  // the lane
  { kind: 'waterTank', x: 15.6, y: LANE, w: 2.6, h: 4.3, z: 2.2 },
  { kind: 'lampPost', x: 25.6, y: LANE - 1, w: 1.9, h: 4.4, z: 1.2, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: LANE - 1 } },
  { kind: 'lights', x: 13.6, y: 10.5, w: 9.4, h: 1.2, z: 0.6, light: { dx: 4.7, dy: 0.3, ...bulb } },
  { kind: 'lights', x: 24.4, y: 10.4, w: 8.4, h: 1.3, z: 0.6, light: { dx: 4.2, dy: 0.3, ...bulb } },
  { kind: 'lights', x: 34.4, y: 10.5, w: 9.2, h: 1.2, z: 0.6, light: { dx: 4.6, dy: 0.3, ...bulb } },
  sign(19.4, 9.7, 6.6, 'RELAY TOWN'),
  // the cistern
  { kind: 'waterTank', x: 33.0, y: PIT, w: 3.6, h: 6.6, z: 2.0 },
  { kind: 'ladder', x: 30.3, y: PIT, w: 0.7, h: 3.2, z: 0.3 },
  // the stair gap
  { kind: 'stairs', x: 7.3, y: 12, w: 5.4, h: 18, z: 1.8 },
  { kind: 'washing', x: 7.1, y: 23.3, w: 5.8, h: 1.5, z: 0.5 },
  { kind: 'lights', x: 7.1, y: 28.2, w: 5.8, h: 1.0, z: 0.5, light: { dx: 2.9, dy: 0.2, ...bulb } },
  // the high walkway to the concourse door
  sign(13.6, 32.3, 5.8, 'CONCOURSE'),
  { kind: 'lights', x: 0.4, y: 33.2, w: 12.4, h: 0.9, z: 0.7, light: { dx: 6.2, dy: 0.2, ...bulb } },
  // the yard, under the mast
  { kind: 'lights', x: 44.2, y: 23.4, w: 13.6, h: 1.8, z: 0.8, light: { dx: 6.8, dy: 0.4, ...bulb } },
  { kind: 'lights', x: 44.2, y: 13.8, w: 7.6, h: 1.2, z: 0.8, light: { dx: 3.8, dy: 0.3, ...bulb } },
  sign(54.4, 4.3, 3.4, 'MAST'),
];
