// Dressing for room R2 (Relay Town): the Stacks. Tiles, y up; see R12.look.js for the rules.
//
// The place: Relay Town is built into the steel frame at the foot of the relay mast, on the roof of an older
// building: container homes stacked on the roof slab, under the mast's truss.
// The room is drawn to be read at a glance. What is solid is plain dark mass with a lit edge on every floor, and
// floors are flat edges (`flat`: no tops seen in depth). The background is simple silhouettes. Its colour is warm lantern amber, and it is dry.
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

// What stands behind the room is kept plain: a smooth dusk sky and three rows of flat silhouettes, with the mast
// as the one landmark, seen through the yard.
export const ground = 1;
export const backdrop = { far: 'silFar', mid: 'silMid', near: 'silNear', z: { near: 6 }, mast: [80.5, -4, 92] };
export const weather = 'dry';
export const flat = true;

export const parts = [{ kind: 'mass', rect: [-BIG, -BIG, BIG, BIG] }];

const sign = (x, y, w, text) => ({ kind: 'neonSign', x, y, w, h: 1.0, z: 0.6, text, light: { dx: w / 2, dy: 0.5, color: 'accent', r: 3.4, a: 0.5 } });
export const props = [
  { kind: 'lampPost', x: 25.6, y: LANE - 1, w: 1.9, h: 4.4, z: 1.2, light: { dx: 1.6, dy: 3.85, color: 'amber', r: 3.4, cone: [4, 4.0], floor: LANE - 1 } },
  sign(19.4, 9.7, 6.6, 'RELAY TOWN'),
  sign(13.6, 32.3, 5.8, 'CONCOURSE'),
  sign(54.4, 4.3, 3.4, 'MAST'),
];
