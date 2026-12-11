// Shared numbers. World units are tiles with y up (the kit's convention); pixels only appear at draw time.
const q = new URLSearchParams(location.search);
// The room, the look, the scene and the biome can also ride after '#', where a hosted copy of the page still sees
// them: "#R5", "#painted", "#layers", "#galleria", or several joined in that order: "#R5-painted-layers-galleria".
// What the '#' part names wins over ?room=, ?px=, ?scene= and ?biome=.
let hashRest = decodeURIComponent(location.hash.slice(1));
// Two things live on this page. The world (default): every room, drawn in the simple style, walked through gate by
// gate; "#R57" starts in that room. The street look test, the older one-room study with depth, rain and paintings:
// "#street", "#street-R5-painted", or any of its own query words (?room=, ?guide, ?look=street).
const hashStreet = /^street(-|$)/.test(hashRest);
if (hashStreet) hashRest = hashRest.slice(7);
export const WORLD = !hashStreet && !['guide', 'room', 'biome', 'scene', 'paint'].some(k => q.has(k)) && q.get('look') !== 'street';
const hashRoom = (hashRest.match(/^R\d+(?=-|$)/) || [''])[0];
if (hashRoom) hashRest = hashRest.slice(hashRoom.length + 1);
const take = word => { const hit = hashRest === word || hashRest.startsWith(word + '-'); if (hit) hashRest = hashRest.slice(word.length + 1); return hit; };
const hashPainted = take('painted'), hashLayers = take('layers'), hashBiome = hashRest;

export const GUIDE = q.has('guide');   // flat clay colours, no weather or light: the picture a painter works over

// Two ways to show the same room.
//  pixel (default): the game is drawn at 640 x 360 and scaled up with hard pixels; every painting is redrawn on that
//    grid with one shared palette. 22 px per tile keeps the kit's view (29.1 x 16.4 tiles; the kit measured 29.2 x 16.6).
//  painted (?px=0): 960 x 540 with the paintings shown smooth.
export const PIXEL = WORLD ? q.get('px') !== '0' : !hashPainted && q.get('px') !== '0' && !GUIDE;
const clampTile = v => Math.max(16, Math.min(64, v));
export const TILE = clampTile(+q.get('tile') || (PIXEL ? 22 : 32));    // pixels per tile in the render buffer
const GW = PIXEL ? 640 : Math.round(30 * TILE), GH = PIXEL ? 360 : Math.round(16.875 * TILE);
export const VIEW_TW = GW / TILE, VIEW_TH = GH / TILE;                 // the game's view in tiles
// A paint guide can be drawn through a bigger window than the game's: ?guide&view=42x18 (tiles), with the camera held
// on one point, &cam=41,8 (tiles, y up). Only the canvas grows. The room is still dressed for the game's own view, so
// the picture is the scene the game shows, seen wider.
const pair = (s, sep) => { const v = (s || '').split(sep).map(Number); return v.length === 2 && v.every(Number.isFinite) ? v : null; };
const SHOT_VIEW = GUIDE ? pair(q.get('view'), 'x') : null;
export const SHOT_CAM = GUIDE ? pair(q.get('cam'), ',') : null;
// Such a picture is still, so each thing in it is drawn where a fixed eye sees it, not where the camera does
// (RoomScene.place): any window onto the room is then a piece of one picture, and the paintings made over them join.
export const W = SHOT_VIEW ? Math.round(SHOT_VIEW[0] * TILE) : GW, H = SHOT_VIEW ? Math.round(SHOT_VIEW[1] * TILE) : GH;   // canvas, pixels
// How far the camera may look below the room's bottom edge. Ground floors run toward the camera as wet road, and this
// is what puts that road in the bottom of the frame.
export let APRON = GUIDE ? 0 : Math.max(0, Math.min(6, +(q.get('apron') ?? 3)));
// Two ways to put a room's paintings on screen.
//  scene (default when the room has one): the terrain paintings are whole scenes, so they are laid together into one
//    picture of the room and that picture is the scene. Nothing behind it moves on its own; only what is drawn in
//    front of it (the hero, rain, the foreground) does. The camera stays on the picture, which ends one tile below
//    the room.
//  layers (#layers or ?scene=0): the city bands, the structure and the props are separate pictures at their own
//    depths, each sliding at its own speed.
const noScene = hashLayers || q.get('scene') === '0';
export const WANT_SCENE = !GUIDE && !noScene;
export let SCENE = false;
export function useScene() { SCENE = true; APRON = 1; }
// Which room is shown: any room that has a look file (src/rooms/<id>.look.js).
export const ROOM = hashRoom || q.get('room') || 'R12';
// The accent and weather of another place, to try them on this room. Empty: the room's own place.
export const BIOME = hashBiome || q.get('biome') || '';
export const QUERY = q;
// Open the page again with another room, look, scene or biome (the N, P, L and B keys).
export function reopen({ pixel = PIXEL, biome = BIOME, scene = !noScene, room = ROOM }) {
  const u = new URL(location.href), keys = ['px', 'biome', 'scene', 'room'];
  const inQuery = keys.some(k => u.searchParams.has(k));
  for (const k of keys) u.searchParams.delete(k);
  u.hash = ['street', room === 'R12' ? '' : room, pixel ? '' : 'painted', scene ? '' : 'layers', biome].filter(Boolean).join('-');
  if (inQuery) { location.href = u.toString(); return; }
  location.hash = u.hash; location.reload();
}
// Depth. The camera is a perspective camera that only slides: it sits CAM_D tiles in front of the play plane (z = 0).
// Anything at depth z is drawn at scale f(z) and scrolls at f(z). z > 0 is behind the play plane, z < 0 in front.
export const CAM_D = 20;
export const f = z => CAM_D / (CAM_D + z);

// Movement. The reach numbers are the kit's (data/movement.json, 50 Hz fixed step): run, jump, dash, wall and double
// jump are exactly its envelope, so the rooms the kit proved stay proven. What is added on top only forgives: longer
// coyote time and input buffers, and nudges round corners. None of it lets the hero reach further.
export const MOVE = {
  DT: 0.02, G: -47.4, RUN: 8.3, FALL: 20,
  JUMP: 16.65, JUMP_STEPS: 10, JUMP_MIN: 4,
  COYOTE: 5, BUFFER: 6,                          // kit: 2 and 2. 100 ms and 120 ms feel fair and reach no further
  DASH: 20, DASH_STEPS: 13, DASH_CD: 0.6, DASH_BUFFER: 10,
  WALL_SLIDE: 8, WALL_STICK: 3, WALL_COYOTE: 5, KICK: 16, KICK_LOCK: 5, KICK_STEPS: 10,
  DOUBLE: 1.1, DOUBLE_WAIT: 4, DOUBLE_STEPS: 10,
  HARD_FALL: 40,                                  // steps of falling (0.8 s) that make a landing a hard one
  NUDGE_HEAD: 0.3, NUDGE_LIP: 0.35,              // how far a clipped corner is forgiven, tiles
  HW: 0.25, HT: 1.28125,
};
// Abilities the hero has: 0 none, 1 dash, 2 + wall cling, 3 + double jump (the kit's ladder). The look test has all.
export const ABIL = Math.max(0, Math.min(3, +(q.get('abil') ?? 3)));

// Camera follow (kit: damping 0.15, max speed 30).
export const CAM = { DAMP: 0.15, MAX: 30, LOOK_X: 1.6, LIFT: 3.0, FALL_LOOK: 2.2 };
