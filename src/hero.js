// Hero movement on the kit's 50 Hz step. Position is the centre of the feet, in tiles, y up.
// The numbers that decide where she can get to are the kit's. Everything else here is there to make her feel good
// to hold: presses are remembered for a moment, ledges and walls are forgiven for a moment, clipped corners are
// rounded off. `events` lists what happened this step, for the animation, the dust and the camera.
import { MOVE as M, ABIL } from './config.js';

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
    this.onGround = false; this.coyote = 0; this.buffer = 0; this.dashBuffer = 0;
    this.jumping = false; this.js = 0;
    this.dashing = 0; this.dashDir = 1; this.dashCd = 0; this.airDashed = false;
    this.wall = 0; this.wallStick = 0; this.wallCoyote = 0; this.wallSide = 0;   // wall: -1 left, 1 right, 0 none
    this.kick = 0; this.kickDir = 0;
    this.doubled = false; this.doubling = false; this.ds = 0;
    this.landed = 0;                             // steps since landing (drives the squash)
    this.falling = 0;                            // steps spent falling, for the hard landing
    this.events = [];
    this.exit = null;
  }

  touching(side) {
    const x = this.x + side * (M.HW + 0.04);
    return this.room.boxHit(x - 0.02, this.y + 0.35, x + 0.02, this.y + 1.0);
  }

  free(x, y) { return !this.room.boxHit(x - M.HW, y, x + M.HW, y + M.HT); }

  step(inp) {
    const r = this.room, ev = this.events;
    this.px = this.x; this.py = this.y;
    if (inp.jumpPressed) this.buffer = M.BUFFER + 1;
    if (inp.dashPressed) this.dashBuffer = M.DASH_BUFFER + 1;
    if (this.dashCd > 0) this.dashCd -= M.DT;

    // dash: off the ground, once in the air, away from a wall she is holding
    if (ABIL >= 1 && this.dashBuffer > 0 && this.dashing === 0 && this.dashCd <= 0 && (this.onGround || !this.airDashed)) {
      this.dashing = M.DASH_STEPS; this.dashDir = this.wall ? -this.wall : inp.dir || this.facing; this.facing = this.dashDir;
      if (!this.onGround) this.airDashed = true;
      this.jumping = false; this.doubling = false; this.kick = 0; this.wall = 0; this.dashCd = M.DASH_CD; this.dashBuffer = 0;
      ev.push('dash');
    }

    if (this.dashing > 0) {
      this.vx = this.dashDir * M.DASH; this.vy = 0; this.dashing--;
      if (this.dashing === 0) ev.push(this.onGround ? 'dashEnd' : 'dashEndAir');
    } else {
      // sideways: a wall kick carries her away from the wall for a moment, then the stick is hers again
      if (this.kick > 0) {
        const k = this.kick / M.KICK_STEPS, locked = M.KICK_STEPS - this.kick < M.KICK_LOCK;
        if (!locked && inp.dir !== this.kickDir) { this.kick = 0; this.vx = inp.dir * M.RUN; }
        else { this.vx = this.kickDir * (M.RUN + (M.KICK - M.RUN) * k); this.kick--; }
      } else this.vx = inp.dir * M.RUN;
      if (inp.dir && this.kick === 0) this.facing = inp.dir;

      // jump: from the ground (or just off it), off a wall (or just off it), or the second jump in the air
      if (this.buffer > 0) {
        if (this.onGround || this.coyote > 0) {
          this.jumping = true; this.js = 0; this.buffer = 0; this.coyote = 0; ev.push('jump');
        } else if (ABIL >= 2 && (this.wall || this.wallCoyote > 0)) {
          const side = this.wall || this.wallSide;
          this.jumping = true; this.js = 0; this.buffer = 0; this.wallCoyote = 0; this.wall = 0;
          this.kick = M.KICK_STEPS; this.kickDir = -side; this.facing = -side; this.vx = -side * M.KICK;
          this.doubling = false; ev.push('kick');
        } else if (ABIL >= 3 && !this.doubled && inp.jumpPressed && !(this.vy < 0 && !this.free(this.x, this.y + this.vy * M.DT * M.BUFFER))) {
          // (a press just above the ground is kept for the landing instead: the ground jump is the bigger one)
          this.doubled = true; this.doubling = true; this.ds = 0; this.jumping = false; this.buffer = 0; ev.push('double');
        }
      }
      if (this.jumping) {
        if (this.js >= M.JUMP_STEPS) this.jumping = false;
        else {
          this.vy = M.JUMP; this.js++;
          if (!inp.jumpHeld && this.js >= M.JUMP_MIN) { this.jumping = false; this.vy = 0; }
        }
      }
      // the second jump gathers for a few steps, hanging, then drives up
      if (this.doubling) {
        if (this.ds >= M.DOUBLE_STEPS) this.doubling = false;
        else {
          this.vy = this.ds < M.DOUBLE_WAIT ? -M.G * M.DT : M.JUMP * M.DOUBLE; this.ds++;
          if (!inp.jumpHeld && this.ds >= M.DOUBLE_WAIT + 2) { this.doubling = false; this.vy = 0; }
        }
      }
      this.vy += M.G * M.DT;
      if (this.vy < -M.FALL) this.vy = -M.FALL;

      // wall: push into it while falling to catch it; she lets go after holding away for a few steps
      if (ABIL >= 2 && !this.onGround && this.kick === 0) {
        if (this.wall) {
          if (!this.touching(this.wall)) this.wall = 0;
          else if (inp.dir === -this.wall) { if (++this.wallStick > M.WALL_STICK) { this.wall = 0; this.wallCoyote = M.WALL_COYOTE; } }
          else this.wallStick = 0;
        } else if (inp.dir && this.vy <= 0 && this.touching(inp.dir)) {
          this.wall = inp.dir; this.wallSide = inp.dir; this.wallStick = 0;
          this.airDashed = false; this.doubled = false; ev.push('wall');
        }
        if (this.wall) {
          this.wallCoyote = M.WALL_COYOTE; this.facing = this.wall;
          if (this.vy < -M.WALL_SLIDE) this.vy = -M.WALL_SLIDE;
          if (this.wallStick > 0) this.vx = 0;
        }
      } else this.wall = 0;
    }
    if (this.buffer > 0) this.buffer--;
    if (this.dashBuffer > 0) this.dashBuffer--;
    if (!this.wall && this.wallCoyote > 0) this.wallCoyote--;

    // sideways, stopping flush against the wall. A dash that clips the lip of a ledge is lifted onto it.
    let nx = this.x + this.vx * M.DT;
    if (!this.free(nx, this.y)) {
      const lip = Math.floor(this.y) + 1;
      if (this.dashing > 0 && lip - this.y <= M.NUDGE_LIP && this.free(nx, lip)) this.y = lip;
      else {
        nx = this.vx > 0 ? Math.floor(nx + M.HW) - M.HW : Math.ceil(nx - M.HW) + M.HW;
        if (!this.free(nx, this.y)) nx = this.x;
        if (this.dashing > 0) { this.dashing = 0; ev.push(this.onGround ? 'dashEnd' : 'dashEndAir'); }
        this.kick = 0;
      }
    }
    this.x = nx;

    // up and down. A head that clips a corner on the way up slides round it.
    const wasOnGround = this.onGround;
    let ny = this.y + this.vy * M.DT;
    this.onGround = false;
    if (!this.free(this.x, ny)) {
      let slid = false;
      if (this.vy > 0) {
        for (const d of [0.1, 0.2, M.NUDGE_HEAD]) {
          for (const s of this.vx < 0 ? [-1, 1] : [1, -1]) {
            if (!slid && this.free(this.x + s * d, ny) && this.free(this.x + s * d, this.y)) { this.x += s * d; slid = true; }
          }
        }
      }
      if (!slid) {
        if (this.vy < 0) {
          ny = Math.floor(ny) + 1; this.onGround = true;
          if (!wasOnGround) { this.landed = 0; ev.push(this.falling >= M.HARD_FALL ? 'hardLand' : 'land'); }
        } else { ny = Math.ceil(ny + M.HT) - 1 - M.HT; this.jumping = false; this.doubling = false; }
        if (!this.free(this.x, ny)) ny = this.y;
        this.vy = 0;
      }
    }
    this.y = ny;
    this.landed++;
    if (this.onGround) { this.airDashed = false; this.doubled = false; this.wall = 0; this.wallCoyote = 0; this.kick = 0; this.doubling = false; }
    this.falling = !this.onGround && this.vy < -1 && !this.wall ? this.falling + 1 : 0;
    this.coyote = this.onGround ? M.COYOTE : Math.max(0, this.coyote - 1);

    // left the room through a gate, or fell out of the world
    if (this.x < -0.5 || this.x > r.w + 0.5 || this.y < -2 || this.y > r.h + 1) {
      this.exit = r.gateAt(Math.floor(this.x), Math.floor(this.y + 0.5)) || { id: 'void' };
    }
  }
}
