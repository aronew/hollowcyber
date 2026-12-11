// Dressing for room R5 (Trunkways): Trunk 4 station, the room east of R12. Tiles, y up; see R12.look.js for the rules.
//
// The place: the inside of the station whose stair hall R12 climbs. The whole room is one building, so there is no
// sky in it: every opening shows the station's back wall, and each hall has its own stretch of that wall (`zones`).
//  - The west door (from R12) opens on a short passage; a shaft climbs out of it into the escalator hall.
//  - The escalator hall steps up to the right to the platform level (y 19). Its stopped escalators are on the wall.
//  - Along the back of the platform level, the whole length of the room, stands the train that never left.
//  - East of the platform block the floor drops to the ticket hall and the east door, on toward the concourse (R4).
//  - A lift well drops from the ticket hall to the cable vault under the station: the Trunk 4 feed, with a locked
//    hatch on down (R15). A vent shaft (to R6) and a locked lift shaft (to R16) go up through the roof.
import { still } from './still.js';
export { default as grid } from '../../world/rooms/R5.json';

const F = 2, PLAT = 19, HALL = 15, BIG = 99;
export const spawn = [3, 5];
// Where the still picture of the room is seen from. High enough that the platform level is seen level and the
// vault is looked down into.
export const eye = [37, 16];
const { wx, wy, kx: KX, ky: KY } = still(eye);
// All indoors: no rain.
export const weather = 'dry';

export const parts = [
  // the street deck the station stands on, with the cable trunk slung along its edge
  { kind: 'deck', rect: [-BIG, -BIG, BIG, F], fit: [{ t: 'pipes', x: -BIG, y: 0.22, w: 2 * BIG, h: 0.8 }] },
  // the station's brick base, either side of the vault
  { kind: 'building', style: 'B', rect: [-BIG, F, BIG, 8], base: F, windows: false, fit: [
    { t: 'louvre', x: 0.6, y: 2.7, w: 9, h: 1.1 },
    { t: 'shutter', x: 12.4, y: F, w: 2.8, h: 2.0 }, { t: 'shutter', x: 16.6, y: F, w: 2.8, h: 2.0 },
    { t: 'door', x: 70.4, y: F, w: 1.1, h: 1.8, lamp: 'cold' },
    { t: 'louvre', x: 69.6, y: 5.6, w: 5.2, h: 1.1 },
  ] },
  // the station block: steel cladding, ribbons of window, and the line's plates
  { kind: 'building', style: 'C', rect: [-BIG, 8, BIG, BIG], base: 8, windows: false, fit: [
    { t: 'strip', x: 23.5, y: 8.7, w: 24.4, h: 1.2, every: 1.02, lit: 0.4 },
    { t: 'plate', x: 60.4, y: 9.0, w: 7.2, h: 1.3, text: 'TRUNK 4' },
    { t: 'strip', x: 57.6, y: 11.2, w: 17.4, h: 1.2, every: 1.02, lit: 0.35 },
    { t: 'louvre', x: 57.6, y: 13.3, w: 17.4, h: 1.0 },
    { t: 'strip', x: 0.4, y: 12.6, w: 3.2, h: 1.2, every: 1.05, lit: 0.5 }, { t: 'strip', x: 0.4, y: 15.6, w: 3.2, h: 1.2, every: 1.05, lit: 0.3 },
    { t: 'strip', x: 0.4, y: 20.6, w: 9.2, h: 1.2, every: 1.02, lit: 0.4 }, { t: 'louvre', x: 0.4, y: 23.2, w: 9.2, h: 1.0 },
    { t: 'strip', x: 0.4, y: 25.6, w: 9.2, h: 1.2, every: 1.02, lit: 0.3 },
    { t: 'plate', x: 22.6, y: 23.0, w: 9.4, h: 1.3, text: 'PLATFORM 4' },
    { t: 'louvre', x: 18.6, y: 25.3, w: 18, h: 1.05 },
    { t: 'strip', x: 18.6, y: 27.4, w: 18, h: 1.25, every: 1.02, lit: 0.3 },
    { t: 'plate', x: 56.2, y: 24.7, w: 9.6, h: 1.3, text: 'UPPER RELAY' },
    { t: 'strip', x: 45.4, y: 27.4, w: 40, h: 1.25, every: 1.02, lit: 0.3 },
  ] },
];

// One wall for the whole building. Its zones tile it: each hall shows its own stretch, and the seams between
// stretches lie behind the floors and piers between the halls.
export const interiors = [{
  cells: [[-BIG, -BIG, BIG, BIG]],
  zones: [
    { // the escalator hall: two stopped escalators climb its back wall to the platform level
      style: 'wC', rect: [-8, wy(11), wx(36.5), 40], tiles: 1.5, fit: [
        { t: 'escalator', x: wx(10.5), y: wy(11.3), w: 26 / KX, h: 8 / KY, thick: 1.5 },
        { t: 'panel', x: wx(5.3), y: wy(13.6), w: 2.4, h: 1.5, color: 'cold' },
        { t: 'panel', x: wx(13.4), y: wy(16.0), w: 2.4, h: 1.5, color: 'amber' },
        { t: 'sign', x: wx(24.4), y: wy(13.6), w: 4.8, h: 0.9, text: 'PLATFORM 4', color: 'accent' },
        { t: 'tube', x: wx(5.2), y: wy(18.5), w: 2.4 }, { t: 'tube', x: wx(19.6), y: wy(15.4), w: 2.2 }, { t: 'tube', x: wx(29.4), y: wy(18.6), w: 2.2 },
      ] },
    { // the passage in from R12
      style: 'wC', rect: [-8, -8, wx(21.5), wy(11)], tiles: 1.5, dado: 6.2, fit: [
        { t: 'door', x: wx(1.4), y: 5, w: 1.0, h: 1.7, lamp: 'red' },
        { t: 'sign', x: wx(0.5), y: wy(7.5), w: 4.0, h: 0.85, text: 'TRUNK 4', color: 'accent' },
        { t: 'ladder', x: wx(5.4), y: 5, w: 0.8, h: 8.4 },
        { t: 'vending', x: wx(8.2), y: 5, w: 0.85, h: 1.6, color: 'cold' },
        { t: 'pipes', x: wx(10), y: wy(5.25), w: 11, h: 0.6 },
      ] },
    { // the cable vault under the station
      style: 'wV', rect: [wx(21.5), -8, 84, wy(8)], courses: [F + 2.6, 9], fit: [
        { t: 'trunk', x: wx(22), y: 5.0, w: 50, h: 1.7, n: 4 },
        { t: 'cabinet', x: wx(25.6), y: F, w: 5.5, h: 2.3 },
        { t: 'stencil', x: wx(33.4), y: 3.0, h: 0.6, text: 'TRUNK 4 FEED' },
        { t: 'cabinet', x: wx(41.2), y: F, w: 4.4, h: 2.3 },
        { t: 'ladder', x: wx(49.6), y: F, w: 0.8, h: 6 },
        { t: 'hazard', x: wx(52.6), y: F, w: 8.4, h: 0.3 },
        { t: 'cabinet', x: wx(61.4), y: F, w: 3.3, h: 2.3 },
        { t: 'door', x: wx(66.2), y: F, w: 1.1, h: 1.8, lamp: 'amber' },
        { t: 'tube', x: wx(28), y: 4.55, w: 2.4 }, { t: 'tube', x: wx(36.5), y: 4.55, w: 2.4 }, { t: 'tube', x: wx(45), y: 4.55, w: 2.4 }, { t: 'tube', x: wx(62.5), y: 4.55, w: 2.4 },
      ] },
    { // the lift well between the vault and the ticket hall
      style: 'wL', rect: [wx(46.5), wy(8), wx(57.3), wy(HALL)], ribs: 2, fit: [
        { t: 'rails', x: wx(50.6), y: wy(8), w: 3.4, h: 9 },
        { t: 'ladder', x: wx(49.6), y: wy(8), w: 0.8, h: 9, cage: true },
        { t: 'band', x: wx(46.5), y: wy(8), w: 12, h: 0.3, tone: 'trim' },
        { t: 'hazard', x: wx(46.5), y: wy(14.45), w: 12, h: 0.32 },
      ] },
    { // the ticket hall, and the way east to the concourse
      style: 'wC', rect: [wx(44.5), wy(HALL), 84, wy(PLAT)], tiles: 1.5, dado: HALL + 1.1, fit: [
        { t: 'clock', x: wx(55.9), y: wy(17.5), w: 1.1, drop: 0.5 },
        { t: 'gate', x: wx(60.2), y: HALL, w: 3.0, h: 2.5, text: '4' },
        { t: 'board', x: wx(64.6), y: wy(16.6), w: 1.9, h: 1.3 },
        { t: 'sign', x: wx(67.6), y: wy(17.6), w: 5.4, h: 0.9, text: 'CONCOURSE', color: 'accent' },
        { t: 'vending', x: wx(73.2), y: HALL, w: 0.85, h: 1.6, color: 'red' },
      ] },
    { // the platform track: the train that never left, the whole length of the room
      style: 'wL', rect: [wx(19.5), wy(PLAT), 84, 40], ribs: 3, fit: [
        { t: 'trunk', x: wx(19.5), y: wy(23.0), w: 60, h: 0.7, n: 2 },
        { t: 'tube', x: wx(51), y: wy(22.6), w: 2.6, color: 'cold' }, { t: 'tube', x: wx(60), y: wy(22.6), w: 2.6, color: 'cold' }, { t: 'tube', x: wx(69), y: wy(22.6), w: 2.6, color: 'cold' },
        { t: 'train', x: wx(20.2), y: wy(PLAT + 0.05), w: 58, h: 3.3, car: 15.5, text: '4', lit: 0.14 },
      ] },
    { // the vent shaft up to the roof
      style: 'wS', rect: [wx(9.5), wy(PLAT), wx(18.5), 40], fit: [
        { t: 'pipeV', x: wx(10.5), y: wy(PLAT), h: 14 }, { t: 'pipeV', x: wx(16.9), y: wy(PLAT), h: 14, w: 0.22 },
        { t: 'louvre', x: wx(11.6), y: wy(24.6), w: 4.6, h: 1.3 },
        { t: 'ladder', x: wx(13.6), y: wy(PLAT), w: 0.8, h: 14, cage: true },
        { t: 'band', x: wx(9.5), y: wy(PLAT), w: 10, h: 0.3, tone: 'trim' },
      ] },
    { // the lift shaft, locked off at its hatch
      style: 'wL', rect: [wx(36.5), wy(22), wx(45.5), 40], ribs: 2, fit: [
        { t: 'rails', x: wx(38.8), y: wy(22), w: 4.4, h: 12 },
        { t: 'plate', x: wx(39.3), y: wy(23.2), w: 3.4, h: 0.95, text: 'LIFT' },
        { t: 'band', x: wx(36.5), y: wy(22), w: 10, h: 0.25, tone: 'trim' },
      ] },
  ],
}];

const inside = true;
const lamp = (x, y, cone = 3.2) => ({ kind: 'fixture', x, y: y - 0.28, w: 0.9, h: 0.28, z: 0.9, inside, light: { dx: 0.45, dy: 0, color: 'amber', r: 2.0, a: 0.55, cone: [3.4, cone, 0.09] } });
export const props = [
  // the vault: the columns that carry the station, a service cart, and lamps under the slab
  ...[30.2, 44.6, 63.4].map(x => ({ kind: 'column', x, y: F, w: 1.8, h: 8 - F, z: 2.4, inside })),
  { kind: 'cart', x: 34.2, y: F, w: 3.6, h: 1.9, z: 1.3, inside },
  { kind: 'crates', x: 24.2, y: F, w: 2.5, h: 1.75, z: 1.5, inside },
  ...[27, 37.5, 47, 59, 66.5].map(x => lamp(x, 8)),
  // the escalator hall and the passage
  lamp(6.6, PLAT), lamp(2.6, 9, 2.6),
  // the platform level
  { kind: 'bench', x: 39.2, y: PLAT, w: 2.8, h: 1.15, z: 0.9, inside },
  ...[23.5, 30, 46.5].map(x => lamp(x, 22, 2.4)),
  { kind: 'hanger', x: 58.4, y: 23.3, w: 0.18, h: 0.7, z: 1.2, inside },
  { kind: 'hanger', x: 69.4, y: 23.3, w: 0.18, h: 0.7, z: 1.2, inside },
  { kind: 'ticker', x: 57.6, y: 22.3, w: 12.8, h: 1.0, z: 1.2, inside, text: 'TRUNK 4  ·  NO SERVICE', light: { dx: 6.4, dy: 0.5, color: 'red', r: 5, a: 0.4, sx: 2.4 } },
  // the ticket hall
  { kind: 'ticketMachine', x: 57.6, y: HALL, w: 1.1, h: 1.9, z: 1.7, inside, light: { dx: 0.55, dy: 1.3, color: 'cold', r: 1.8, a: 0.4 } },
  { kind: 'ticketMachine', x: 58.9, y: HALL, w: 1.1, h: 1.9, z: 1.7, inside },
  { kind: 'turnstiles', x: 67.6, y: HALL, w: 5.3, h: 1.15, z: 1.2, inside },
];
