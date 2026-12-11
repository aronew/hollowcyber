// Her attacks. Times are the game's 50 Hz ticks; lengths are tiles.
//   startup / active / recovery   the three parts of a move; it can hit only while active
//   lunge                         how far she steps forward through startup and active
//   box                           the hit area: centre offset from her feet (cx forward, cy up) and half sizes
//   power                         0..2: how big the effects, the freeze and the shake are
//   hitstop                       ticks the game holds still when it lands
//   next                          the move a further press chains into
// The drawings for these are timed to the same numbers (tools/hero/motion.cjs): change both together.
export const MOVES = {
  jab1: { name: 'jab1', startup: 2, active: 3, recovery: 6, lunge: 0.35, box: { cx: 0.95, cy: 0.95, hw: 0.8, hh: 0.5 }, power: 0, hitstop: 3, dmg: 3, next: 'jab2' },
  jab2: { name: 'jab2', startup: 2, active: 3, recovery: 6, lunge: 0.4, box: { cx: 1.0, cy: 0.9, hw: 0.85, hh: 0.5 }, power: 0, hitstop: 3, dmg: 3, next: 'kick3' },
  kick3: { name: 'kick3', startup: 4, active: 3, recovery: 10, lunge: 0.9, box: { cx: 1.1, cy: 0.9, hw: 1.0, hh: 0.75 }, power: 2, hitstop: 7, dmg: 6 },
  // down + attack on the ground: a rising kick that takes her off the floor with it
  riser: { name: 'riser', startup: 3, active: 6, recovery: 9, lunge: 0.2, rise: 11, box: { cx: 0.6, cy: 1.7, hw: 0.9, hh: 1.4 }, power: 2, hitstop: 7, dmg: 6 },
  airKick: { name: 'airKick', air: true, startup: 2, active: 6, recovery: 5, box: { cx: 0.7, cy: 0.7, hw: 1.05, hh: 0.8 }, power: 1, hitstop: 4, dmg: 4 },
  // down + attack in the air: hangs a moment, then drives down and forward until she meets something
  dive: { name: 'dive', air: true, startup: 4, active: 999, recovery: 6, vx: 9, vy: -22, bounce: 12, box: { cx: 0.3, cy: 0.25, hw: 0.7, hh: 0.8 }, power: 2, hitstop: 6, dmg: 6 },
};
// down + dash on the ground. She is lower while it lasts, and it trips what it meets.
export const SLIDE = { name: 'slide', steps: 18, v0: 15, v1: 9, ht: 0.7, box: { cx: 0.6, cy: 0.3, hw: 0.75, hh: 0.35 }, power: 1, hitstop: 3, dmg: 3 };
export const ATTACK_BUFFER = 6, CHAIN_KEEP = 12;      // ticks a press is remembered; ticks a string stays open after a move
