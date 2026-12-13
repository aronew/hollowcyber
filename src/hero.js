// Hero movement on the kit's 50 Hz step. Position is the centre of the feet, in tiles, y up.
// The numbers that decide where she can get to are the kit's. Everything else here is there to make her feel good
// to hold: presses are remembered for a moment, ledges and walls are forgiven for a moment, clipped corners are
// rounded off. `events` lists what happened this step, for the animation, the dust and the camera.
import { MOVE as M, ABIL } from './config.js';
import { MOVES, SLIDE, ATTACK_BUFFER, CHAIN_KEEP } from './moves.js';
import { GUN } from './gun.js';
import { GRAPPLE as GR, clear } from './grapple.js';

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
    this.atk = null; this.atkBuffer = 0; this.atkW = 'fist'; this.downT = 0; this.chain = null; this.chainT = 0; this.swings = 0;   // atk: { m, t, id, hit }
    this.sliding = 0; this.ht = M.HT;
    // the gun: shots left, the wait before it refills, ticks until it can fire again, ticks the firing pose is held,
    // ticks the button has been held since the last shot, and what was fired this step (the scene takes these)
    this.cell = GUN.cell; this.regenT = 0; this.regenC = 0; this.gunCd = 0; this.gunPose = 0; this.gunKind = 'shot'; this.gunDir = 1;
    // the grapple: the anchors in this room (the scene sets them), the one in reach, and the hold on one
    this.anchors = this.anchors || []; this.aim = null; this.grap = null; this.grapBuffer = 0; this.grapCd = 0;   // grap: { a, phase, t, v }
    this.shootBuffer = 0; this.charge = 0; this.recoilT = 0; this.recoilDir = 0; this.shots = [];
    this.landed = 0;                             // steps since landing (drives the squash)
    this.falling = 0;                            // steps spent falling, for the hard landing
    this.events = [];
    this.exit = null;
    this.has = this.has || { dash: ABIL >= 1, wall: ABIL >= 2, doublejump: ABIL >= 3 };
  }

  touching(side) {
    const x = this.x + side * (M.HW + 0.04);
    return this.room.boxHit(x - 0.02, this.y + 0.35, x + 0.02, this.y + 1.0);
  }

  free(x, y, ht = this.ht) { return !this.room.boxHit(x - M.HW, y, x + M.HW, y + ht); }

  // The area her attack covers this step, in tiles, or null. `id` is new for every swing, so a target is hit once.
  hitbox() {
    const a = this.atk, m = this.sliding > 0 ? SLIDE : a && a.t > a.m.startup && a.t <= a.m.startup + a.m.active ? a.m : null;
    if (!m) return null;
    const b = m.box, cx = this.x + this.facing * b.cx, cy = this.y + b.cy;
    return { x0: cx - b.hw, x1: cx + b.hw, y0: cy - b.hh, y1: cy + b.hh, m, id: this.sliding > 0 ? this.slideId : a.id, dir: this.facing };
  }

  // The scene calls this when the box above met something.
  landedHit(m) {
    if (this.atk) this.atk.hit = true;
    if (m.w !== 'sword' && this.cell < GUN.cell) { this.cell = Math.min(GUN.cell, this.cell + GUN.meleeGain); this.events.push('cellUp'); }
    if (m.bounce) { this.vy = m.bounce; this.atk = null; this.airDashed = false; this.doubled = false; this.falling = 0; this.events.push('pogo'); }
  }

  // The anchor a press would take: the nearest in range that she can see, leaning toward the way she faces and upward.
  pickAnchor(dir) {
    let best = null, bs = 1e9;
    const hx = this.x, hy = this.y + 1.2, f = dir || this.facing;
    for (const a of this.anchors) {
      const dx = a.x - hx, dy = a.y - hy, d = Math.hypot(dx, dy);
      if (d > GR.range || d < GR.min || dx * f < -1.5) continue;
      const score = d - (dx * f > 0 ? 2 : 0) - (dy > 0 ? 1 : 0);
      if (score < bs && clear(this.room, hx, hy, a.x, a.y)) { best = a; bs = score; }
    }
    return best;
  }

  // One step on the line. Returns false when she is off it again.
  grapple(inp, ev) {
    const g = this.grap, a = g.a, tx = a.x, ty = a.y - GR.hang;
    g.t++;
    this.jumping = false; this.doubling = false; this.kick = 0; this.wall = 0; this.falling = 0;
    if (g.phase === 'throw') {
      this.vx *= 0.6; this.vy = 0;
      if (g.t >= GR.throw) { g.phase = 'reel'; g.t = 0; g.v = GR.v0; g.stuck = 0; ev.push('grapCatch'); }
      return true;
    }
    if (g.phase === 'reel') {
      const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
      g.v = Math.min(GR.v1, g.v + GR.accel);
      g.stuck = g.t > 1 && Math.hypot(this.x - g.lx, this.y - g.ly) < g.v * M.DT * 0.3 ? g.stuck + 1 : 0; g.lx = this.x; g.ly = this.y;
      if (this.dashBuffer > 0 || g.stuck > 3) { this.vx = 0; this.vy = 0; ev.push('grapOff'); return false; }      // a dash lets go; so does a wall in the way
      if (d <= g.v * M.DT || this.buffer > 0) {
        const ux = dx / d, uy = dy / d;
        if (inp.grappleHeld && this.buffer === 0) {                               // still holding: stop on it and hang
          this.vx = dx / M.DT; this.vy = dy / M.DT; g.phase = 'hang'; g.t = 0; this.airDashed = false; this.doubled = false; ev.push('grapHang');
          return true;
        }
        // let go (or jumped) on the way: thrown on past it
        this.vy = Math.min(GR.flingMax, Math.max(GR.flingUp, uy * g.v * 0.6)) - M.G * M.DT;
        if (Math.abs(ux) > 0.25) { this.kick = M.KICK_STEPS; this.kickDir = Math.sign(ux); this.facing = this.kickDir; }
        this.vx = Math.abs(ux) > 0.25 ? Math.sign(ux) * M.KICK : 0;
        this.airDashed = false; this.doubled = false; this.buffer = 0; this.onGround = false; this.coyote = 0; ev.push('fling');
        return false;
      }
      this.vx = dx / d * g.v; this.vy = dy / d * g.v;
      if (Math.abs(dx) > 0.3) this.facing = Math.sign(dx);
      return true;
    }
    // hanging: a jump springs off it, letting go of the button drops her, a dash leaves sideways
    this.vx = (tx - this.x) / M.DT * 0.5; this.vy = (ty - this.y) / M.DT * 0.5;
    if (inp.dir) this.facing = inp.dir;
    if (this.buffer > 0) { this.jumping = true; this.js = 0; this.buffer = 0; this.vx = 0; ev.push('jump'); ev.push('grapOff'); return false; }
    if (!inp.grappleHeld || this.dashBuffer > 0) { this.vx = 0; this.vy = 0; ev.push('grapOff'); return false; }
    return true;
  }

  // Where the bolt leaves the gun, in tiles. Off a wall she fires away from it.
  // The offsets are where the barrel's tip is in her drawings (sheets H13 to H15), pose by pose.
  muzzle(kind) {
    const dir = this.wall ? -this.wall : this.facing, blast = kind === 'blast', still = Math.abs(this.vx) < 0.1;
    const o = this.sliding > 0 ? [1.0, 0.4] : this.wall ? [1.45, 1.1] : !this.onGround ? (blast ? [0.8, 1.05] : [0.95, 1.25])
      : !still ? [1.0, 1.23] : blast ? [0.8, 1.48] : this.charge >= GUN.chargeFrom ? [1.1, 1.4] : [0.9, 1.48];
    return { x: this.x + dir * o[0], y: this.y + o[1], dir, reach: o[0] };
  }

  fire(kind) {
    const g = GUN[kind], mz = this.muzzle(kind);
    if (this.atk) { this.atk = null; this.chainT = CHAIN_KEEP; }
    this.cell -= g.cost; this.regenT = GUN.regenWait; this.regenC = 0; this.gunCd = g.cd; this.gunPose = g.pose; this.gunKind = kind; this.gunDir = mz.dir;
    this.shots.push({ kind, x: mz.x, y: mz.y, dir: mz.dir, back: mz.reach - 0.3 });
    this.lastMuzzle = mz;
    if (g.recoil && !this.wall) { this.recoilT = g.recoilSteps; this.recoilDir = -mz.dir; }
    this.events.push(kind);
  }

  startAttack(name) {
    const m = MOVES[name];
    this.atk = { m, t: 0, id: ++this.swings, hit: false }; this.atkBuffer = 0;
    this.chain = m.next || null; this.jumping = false; this.doubling = false;
    this.events.push('swing:' + name);
  }

  step(inp) {
    const r = this.room, ev = this.events;
    this.px = this.x; this.py = this.y;
    if (inp.jumpPressed) this.buffer = M.BUFFER + 1;
    if (inp.dashPressed) this.dashBuffer = M.DASH_BUFFER + 1;
    if (inp.attackPressed) { this.atkBuffer = ATTACK_BUFFER + 1; this.atkW = 'fist'; }
    if (inp.swordPressed) { this.atkBuffer = ATTACK_BUFFER + 1; this.atkW = 'sword'; }
    // down counts for a few steps after it is let go, so down + attack need not land on the same step
    if (inp.down) this.downT = 5; else if (this.downT > 0) this.downT--;
    const dn = this.downT > 0;
    if (this.chainT > 0 && --this.chainT === 0) this.chain = null;

    // attacks. A move can be left for a jump or a dash once it has hit or its active part is over.
    const a0 = this.atk, open = !a0 || a0.hit || a0.t > a0.m.startup + a0.m.active;
    if (a0 && !open) { inp = { ...inp, dir: a0.m.air ? inp.dir : 0, jumpPressed: false, dashPressed: false }; this.buffer = Math.min(this.buffer, 1); this.dashBuffer = Math.min(this.dashBuffer, 1); }
    else if (a0 && (this.buffer > 0 || this.dashBuffer > 0) && !(a0.m.name === 'dive')) { this.atk = null; this.chainT = CHAIN_KEEP; }
    const sword = this.atkW === 'sword';
    if (this.atkBuffer > 0 && this.dashing > 0 && sword && !this.atk && !this.grap) this.startAttack('dashSlash');
    if (this.atkBuffer > 0 && !this.grap && this.dashing === 0 && this.sliding === 0 && !this.wall) {
      // a further press of the same weapon goes on down its string; the other weapon can cut in on any move but a finisher
      const a = this.atk, past = a && a.t > a.m.startup + a.m.active + 1, same = a && (a.m.w === 'sword') === sword;
      const next = past && same ? this.chain : null, cut = past && !same && a.m.next;
      if (!a || next || cut) {
        if (inp.dir) this.facing = inp.dir;
        const kept = this.chainT > 0 && this.chain && (MOVES[this.chain].w === 'sword') === sword && this.chain;
        if (sword) this.startAttack(!this.onGround ? 'airSlash' : next || kept || 'slash1');
        else this.startAttack(!this.onGround ? (dn ? 'dive' : 'airKick') : dn ? 'riser' : next || kept || 'jab1');
      }
    }
    // attack a moment before down: a jab or air kick still in its wind-up turns into the riser or the dive
    const a1 = this.atk;
    if (a1 && inp.down && a1.t <= 2 && !a1.hit && (a1.m.name === 'jab1' || a1.m.name === 'airKick')) { if (ev.length && ev[ev.length - 1].startsWith('swing:')) ev.pop(); this.startAttack(this.onGround ? 'riser' : 'dive'); }
    if (this.atkBuffer > 0) this.atkBuffer--;

    // the grapple: a press takes the anchor in reach. Not in a dash or a slide; it breaks off a punch or a cut.
    if (inp.grapplePressed) this.grapBuffer = GR.buffer + 1;
    if (this.grapCd > 0) this.grapCd--;
    this.aim = this.has.dash && !this.grap ? this.pickAnchor(inp.dir) : null;
    if (this.grapBuffer > 0 && this.aim && this.grapCd === 0 && this.dashing === 0 && this.sliding === 0) {
      this.grap = { a: this.aim, phase: 'throw', t: 0, v: 0 }; this.grapBuffer = 0; this.atk = null; this.charge = 0; this.recoilT = 0;
      this.facing = this.aim.x >= this.x ? 1 : -1; this.onGround = false; this.coyote = 0; this.aim = null; ev.push('grapThrow');
    }
    if (this.grapBuffer > 0) this.grapBuffer--;
    if (this.grap) { this.atkBuffer = 0; this.shootBuffer = 0; inp = { ...inp, shootHeld: false }; }

    // the gun. A tap fires; holding on after it gathers the blast, which goes when the button is let go.
    if (inp.shootPressed) this.shootBuffer = GUN.buffer + 1;
    if (this.gunCd > 0) this.gunCd--;
    if (this.gunPose > 0) this.gunPose--;
    const a2 = this.atk, canGun = this.dashing === 0 && !this.grap && (!a2 || a2.hit || a2.t > a2.m.startup + a2.m.active);
    if (this.shootBuffer > 0 && canGun && this.gunCd === 0) {
      this.shootBuffer = 0;
      if (this.cell >= GUN.shot.cost) { this.fire('shot'); this.charge = 1; }
      else { this.gunCd = GUN.shot.cd; this.regenT = Math.min(this.regenT, 20); ev.push('dry'); }
    }
    if (this.shootBuffer > 0) this.shootBuffer--;
    if (this.charge > 0) {
      if (!canGun || this.cell < GUN.blast.cost) this.charge = 0;
      else if (inp.shootHeld) {
        this.charge++; this.regenT = GUN.regenWait;
        if (this.charge === GUN.chargeFrom) ev.push('chargeStart');
        if (this.charge === GUN.blast.hold) ev.push('charged');
      } else { if (this.charge >= GUN.blast.hold) this.fire('blast'); this.charge = 0; }
    }
    if (this.regenT > 0) this.regenT--;
    else if (this.cell < GUN.cell && ++this.regenC >= GUN.regenEvery) { this.cell++; this.regenC = 0; ev.push('cellUp'); }

    // slide: down + dash on the ground. Lower while it lasts; it runs on until there is room to stand.
    if (this.has.dash && dn && !this.grap && this.dashBuffer > 0 && this.onGround && this.sliding === 0 && this.dashing === 0 && this.dashCd <= 0 && (!this.atk || open)) {
      this.sliding = SLIDE.steps; this.slideId = ++this.swings; this.facing = inp.dir || this.facing; this.dashBuffer = 0; this.dashCd = M.DASH_CD;
      this.atk = null; this.ht = SLIDE.ht; ev.push('slide');
    }
    if (this.dashCd > 0) this.dashCd -= M.DT;

    // dash: off the ground, once in the air, away from a wall she is holding
    if (this.grap && !this.grapple(inp, ev)) { this.grap = null; this.grapCd = GR.cd; }
    if (this.has.dash && this.dashBuffer > 0 && !this.grap && this.dashing === 0 && this.sliding === 0 && this.dashCd <= 0 && (this.onGround || !this.airDashed)) {
      this.dashing = M.DASH_STEPS; this.dashDir = this.wall ? -this.wall : inp.dir || this.facing; this.facing = this.dashDir;
      if (!this.onGround) this.airDashed = true;
      this.jumping = false; this.doubling = false; this.kick = 0; this.wall = 0; this.dashCd = M.DASH_CD; this.dashBuffer = 0; this.atk = null;
      ev.push('dash');
    }

    if (this.grap) { /* the line has her: grapple() set her speed */ }
    else if (this.dashing > 0) {
      this.vx = this.dashDir * M.DASH; this.vy = 0; this.dashing--;
      if (this.atk && ++this.atk.t >= this.atk.m.startup + this.atk.m.active + this.atk.m.recovery) this.atk = null;
      if (this.dashing === 0) ev.push(this.onGround ? 'dashEnd' : 'dashEndAir');
    } else if (this.sliding > 0) {
      const k = this.sliding / SLIDE.steps;
      this.vx = this.facing * (SLIDE.v1 + (SLIDE.v0 - SLIDE.v1) * k); this.vy += M.G * M.DT;
      const room = this.free(this.x, this.y, M.HT);
      if (this.sliding > 1 || room) this.sliding--;
      if (this.buffer > 0 && room && this.onGround) { this.sliding = 0; }                 // jump out of it
      if (!this.onGround && room) this.sliding = 0;
      if (this.sliding === 0) { this.ht = M.HT; ev.push('slideEnd'); }
    } else {
      // sideways: a wall kick carries her away from the wall for a moment, then the stick is hers again
      if (this.kick > 0) {
        const k = this.kick / M.KICK_STEPS, locked = M.KICK_STEPS - this.kick < M.KICK_LOCK;
        if (!locked && inp.dir !== this.kickDir) { this.kick = 0; this.vx = inp.dir * M.RUN; }
        else { this.vx = this.kickDir * (M.RUN + (M.KICK - M.RUN) * k); this.kick--; }
      } else this.vx = inp.dir * M.RUN;
      if (inp.dir && this.kick === 0 && !this.atk) this.facing = inp.dir;
      // the blast shoves her back, slower than she runs
      if (this.recoilT > 0) { if (!this.wall) this.vx = this.recoilDir * GUN.blast.recoil * this.recoilT / GUN.blast.recoilSteps; this.recoilT--; }

      // an attack on the ground roots her but for its own step forward; the dive drives her down
      const a = this.atk;
      if (a) {
        const m = a.m, swingT = m.startup + m.active;
        a.t++;
        if (m.name === 'dive') {
          if (a.t <= m.startup) { this.vx = 0; this.vy = -M.G * M.DT; }
          else if (this.onGround) { if (a.t < 1000) { a.t = 1000; ev.push('diveLand'); } this.vx = 0; if (a.t >= 1000 + m.recovery) this.atk = null; }
          else { this.vx = this.facing * m.vx; this.vy = m.vy - M.G * M.DT; }
        } else {
          if (!m.air) this.vx = a.t <= swingT ? this.facing * (m.lunge || 0) / (swingT * M.DT) : 0;
          if (m.rise && a.t === m.startup + 1) { this.vy = m.rise; this.onGround = false; this.coyote = 0; }
          if (a.t >= swingT + m.recovery) { this.atk = null; this.chainT = CHAIN_KEEP; }
        }
      }
      // jump: from the ground (or just off it), off a wall (or just off it), or the second jump in the air
      if (this.buffer > 0) {
        if (this.onGround || this.coyote > 0) {
          this.jumping = true; this.js = 0; this.buffer = 0; this.coyote = 0; ev.push('jump');
        } else if (this.has.wall && (this.wall || this.wallCoyote > 0)) {
          const side = this.wall || this.wallSide;
          this.jumping = true; this.js = 0; this.buffer = 0; this.wallCoyote = 0; this.wall = 0;
          this.kick = M.KICK_STEPS; this.kickDir = -side; this.facing = -side; this.vx = -side * M.KICK;
          this.doubling = false; ev.push('kick');
        } else if (this.has.doublejump && !this.doubled && inp.jumpPressed && !(this.vy < 0 && !this.free(this.x, this.y + this.vy * M.DT * M.BUFFER))) {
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
      if (this.has.wall && !this.onGround && this.kick === 0 && !this.atk) {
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
          if (!wasOnGround) { this.landed = 0; if (!(this.atk && this.atk.m.name === 'dive')) ev.push(this.falling >= M.HARD_FALL ? 'hardLand' : 'land'); if (this.atk && (this.atk.m.name === 'airKick' || this.atk.m.name === 'airSlash')) this.atk = null; }
        } else { ny = Math.ceil(ny + this.ht) - 1 - this.ht; this.jumping = false; this.doubling = false; }
        if (!this.free(this.x, ny)) ny = this.y;
        this.vy = 0;
      }
    }
    this.y = ny;
    this.landed++;
    if (this.onGround) { this.airDashed = false; this.doubled = false; this.wall = 0; this.wallCoyote = 0; this.kick = 0; this.doubling = false; }
    this.falling = !this.onGround && this.vy < -1 && !this.wall ? this.falling + 1 : 0;
    this.coyote = this.onGround ? M.COYOTE : Math.max(0, this.coyote - 1);

    // left the room through a gate, or fell out of the world. A gate in the ceiling is taken as her head goes up into
    // it, which is how the builder proved those gates can be reached.
    const up = this.vy > 0 && this.y + this.ht > r.h - 0.2 && r.gateAt ? r.gateAt(Math.floor(this.x), r.h) : null;
    if (up && !(r.shut && r.shut.has(up.id))) this.exit = up;
    else if (this.x < -0.5 || this.x > r.w + 0.5 || this.y < -2 || this.y > r.h + 1) {
      this.exit = r.gateAt(Math.floor(this.x), Math.floor(this.y + 0.5)) || { id: 'void' };
    }
  }
}
