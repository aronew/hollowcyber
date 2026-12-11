// A room's still picture (the paint guide, and the painting made over it) is seen from one eye (RoomScene.place).
// What is fixed to a back wall, 3 tiles behind the play plane, shows a little nearer that eye than it is. These give
// where on the wall a thing must be to show at a chosen place in the picture: x by `wx`, height by `wy`.
// Things that stand on a floor keep the floor's own height; they then stand at the back of it.
import { f } from '../config.js';

export function still(eye, soft = 0.3, z = 3) {
  const ky = f(z), kx = 1 - soft * (1 - ky), r = v => +v.toFixed(2);
  return { wx: x => r(eye[0] + (x - eye[0]) / kx), wy: y => r(eye[1] + (y - eye[1]) / ky), kx, ky };
}
