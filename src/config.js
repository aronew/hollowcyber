// Shared numbers. World units are tiles with y up (the kit's convention); pixels only appear at draw time.
const q = new URLSearchParams(location.search);

export const TILE = Math.max(16, Math.min(64, +q.get('tile') || 32)); // pixels per tile in the render buffer
export const VIEW_TW = 30, VIEW_TH = 16.875;                           // view in tiles (kit: 29.2 x 16.6)
export const W = Math.round(VIEW_TW * TILE), H = Math.round(VIEW_TH * TILE);
export const BIOME = q.get('biome') || 'trunkways';
export const QUERY = q;

// Depth. The camera is a perspective camera that only slides: it sits CAM_D tiles in front of the play plane (z = 0).
// Anything at depth z is drawn at scale f(z) and scrolls at f(z). z > 0 is behind the play plane, z < 0 in front.
export const CAM_D = 20;
export const f = z => CAM_D / (CAM_D + z);

// Movement, from the kit's data/movement.json (50 Hz fixed step).
export const MOVE = {
  DT: 0.02, G: -47.4, RUN: 8.3, FALL: 20,
  JUMP: 16.65, JUMP_STEPS: 10, JUMP_MIN: 4, COYOTE: 2, BUFFER: 2,
  DASH: 20, DASH_STEPS: 13, DASH_CD: 0.6,
  HW: 0.25, HT: 1.28125,
};

// Camera follow (kit: damping 0.15, max speed 30).
export const CAM = { DAMP: 0.15, MAX: 30, LOOK_X: 1.6, LIFT: 3.0 };
