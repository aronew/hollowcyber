// Hero movement on the kit's 50 Hz step. Position is the centre of the feet, in tiles, y up.
import { MOVE as M } from './config.js';

export class Hero {
  constructor(room, x, y) {
    this.room = room;
    this.spawn = [x, y];
    this.reset();
  }

  reset() {
    [this.x, this.y] = this.spawn;
    this.px = this.x; this.py = this.y;         // previous step, for drawing between steps
    this.vx = 0; this.vy = 0; this.facing = 1;
    this.onGround = false; this.coyote = 0; this.buffer = 0;
    this.jumping = false; this.js = 0;
    this.dashing = 0; this.dashDir = 1; this.dashCd = 0; this.airDashed = false;
    this.landed = 0;                             // steps since landing (drives the squash)
    this.exit = null;
  }

  step(inp) {
    const r = this.room;
    this.px = this.x; this.py = this.y;
    if (inp.jumpPressed) this.buffer = M.BUFFER + 1;
    if (this.dashCd > 0) this.dashCd -= M.DT;

    if (inp.dashPressed && this.dashing === 0 && this.dashCd <= 0 && (this.onGround || !this.airDashed)) {
      this.dashing = M.DASH_STEPS; this.dashDir = inp.dir || this.facing; this.facing = this.dashDir;
      if (!this.onGround) this.airDashed = true;
      this.jumping = false; this.dashCd = M.DASH_CD;
    }

    if (this.dashing > 0) { this.vx = this.dashDir * M.DASH; this.vy = 0; this.dashing--; }
    else {
      this.vx = inp.dir * M.RUN;
      if (inp.dir) this.facing = inp.dir;
      if (this.buffer > 0 && (this.onGround || this.coyote > 0)) {
        this.jumping = true; this.js = 0; this.buffer = 0; this.coyote = 0;
      }
      if (this.jumping) {
        if (this.js >= M.JUMP_STEPS) this.jumping = false;
        else {
          this.vy = M.JUMP; this.js++;
          if (!inp.jumpHeld && this.js >= M.JUMP_MIN) { this.jumping = false; this.vy = 0; }
        }
      }
      if (this.vy < -M.FALL) this.vy = -M.FALL;
      this.vy += M.G * M.DT;
    }
    if (this.buffer > 0) this.buffer--;

    // sideways, stopping flush against the wall
    let nx = this.x + this.vx * M.DT;
    if (r.boxHit(nx - M.HW, this.y, nx + M.HW, this.y + M.HT)) {
      nx = this.vx > 0 ? Math.floor(nx + M.HW) - M.HW : Math.ceil(nx - M.HW) + M.HW;
      if (r.boxHit(nx - M.HW, this.y, nx + M.HW, this.y + M.HT)) nx = this.x;
      this.dashing = 0;
    }
    this.x = nx;

    // up and down
    const wasOnGround = this.onGround;
    let ny = this.y + this.vy * M.DT;
    this.onGround = false;
    if (r.boxHit(this.x - M.HW, ny, this.x + M.HW, ny + M.HT)) {
      if (this.vy < 0) { ny = Math.floor(ny) + 1; this.onGround = true; this.airDashed = false; if (!wasOnGround) this.landed = 0; }
      else { ny = Math.ceil(ny + M.HT) - 1 - M.HT; this.jumping = false; }
      if (r.boxHit(this.x - M.HW, ny, this.x + M.HW, ny + M.HT)) ny = this.y;
      this.vy = 0;
    }
    this.y = ny;
    this.landed++;
    this.coyote = this.onGround ? M.COYOTE : Math.max(0, this.coyote - 1);

    // left the room through a gate, or fell out of the world
    if (this.x < -0.5 || this.x > r.w + 0.5 || this.y < -2 || this.y > r.h + 1) {
      this.exit = r.gateAt(Math.floor(this.x), Math.floor(this.y + 0.5)) || { id: 'void' };
    }
  }
}
