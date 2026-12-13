// A kit room: tile grid (row 0 = top), gates on the room's edges. Coordinates are tiles, y up.
const SOLID = new Set(['#', 'p', 'N', 'C', 'B', 'T', 'S', 'D']);
const HAZARD = new Set(['^', '~']);

export class Room {
  constructor(json) {
    Object.assign(this, json);
  }

  ch(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return null;
    return this.grid[this.h - 1 - y][x];
  }

  // Outside the grid everything is rock except the corridor behind each gate.
  gateAt(x, y) {
    for (const g of this.gates) {
      const [x0, y0, x1, y1] = g.box;
      if ((g.side === 'L' && x < 0 || g.side === 'R' && x >= this.w) && y >= y0 && y < y1) return g;
      if ((g.side === 'B' && y < 0 || g.side === 'T' && y >= this.h) && x >= x0 && x < x1) return g;
    }
    return null;
  }

  solid(x, y) {
    const c = this.ch(x, y);
    if (c === null) { const g = this.gateAt(x, y); return !g || !!(this.shut && this.shut.has(g.id)); }
    return SOLID.has(c);
  }

  hazard(x, y) { const c = this.ch(x, y); return c !== null && HAZARD.has(c); }

  boxHit(x0, y0, x1, y1) {
    for (let y = Math.floor(y0); y <= Math.ceil(y1) - 1; y++)
      for (let x = Math.floor(x0); x <= Math.ceil(x1) - 1; x++)
        if (this.solid(x, y)) return true;
    return false;
  }

  // Walkable top surfaces: runs of solid tiles with air above. `y` is the standing height, `depth` how many solid
  // tiles sit under the surface (capped), which is how much face there is to put a wet lip on.
  floorRuns(maxDepth = 2) {
    const runs = [];
    for (let ty = 0; ty < this.h - 1; ty++) {
      let run = null;
      for (let x = 0; x <= this.w; x++) {
        const isFloor = x < this.w && this.solid(x, ty) && !this.solid(x, ty + 1);
        let depth = 0;
        if (isFloor) { while (depth < maxDepth && this.solid(x, ty - depth)) depth++; }
        if (isFloor && run && run.depth === depth) { run.x1 = x + 1; continue; }
        if (run) { runs.push(run); run = null; }
        if (isFloor) run = { x0: x, x1: x + 1, y: ty + 1, depth };
      }
    }
    return runs;
  }
}

// The world's rooms. Only rock and platforms are solid: the builder's barrier cells (T, B, D, S) stand open, because
// what is sealed is sealed at the gate (src/game.js sets `shut`, the ids of the gates that are rock for now).
// Acid stops being a hazard once she wears the coat (`coat`).
// A sealed gate in the floor is plugged at the top of its shaft, not the bottom, so the shaft is not a pit she can
// fall into and never leave (`lid` is the row of each plug, by gate id).
export class WorldRoom extends Room {
  solid(x, y) { const c = this.ch(x, y); if (c === null) { const g = this.gateAt(x, y); return !g || !!(this.shut && this.shut.has(g.id)); } return c === '#' || c === 'p' || !!(this.plug && this.plug.has(y * this.w + x)); }
  seal(ids) {
    this.shut = new Set(ids); this.plug = new Set(); this.lid = {};
    const rock = (x, y) => { const c = this.ch(x, y); return c === null || c === '#' || c === 'p'; };
    for (const g of this.gates) {
      if (!this.shut.has(g.id) || g.side !== 'B') continue;
      const x0 = Math.floor(g.box[0]), x1 = Math.ceil(g.box[2]), shaft = y => rock(x0 - 1, y) && rock(x1, y) && Array.from({ length: x1 - x0 }, (_, i) => !rock(x0 + i, y)).every(Boolean);
      if (!shaft(0)) continue; let y = 0; while (y < this.h - 4 && shaft(y + 1)) y++;
      this.lid[g.id] = y; for (let x = x0; x < x1; x++) this.plug.add(y * this.w + x);
    }
  }
  hazard(x, y) { const c = this.ch(x, y); return c === '^' || (c === '~' && !this.coat); }
}

// Where she stands when she comes in through a gate (or starts in a room with no gate named).
export function arrive(room, gateId) {
  const g = room.gates.find(x => x.id === gateId), stand = (x, y) => room.solid(Math.floor(x), Math.floor(y) - 1) && !room.boxHit(x - 0.3, y, x + 0.3, y + 1.4);
  const near = (x, y, reach = 8) => {
    let best = null;
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const sx = Math.floor(x) + dx + 0.5, sy = Math.floor(y) + dy, far = Math.abs(dx) + Math.abs(dy) * 1.5;
      if (sx > 1 && sx < room.w - 1 && sy >= 0 && sy < room.h - 2 && stand(sx, sy) && !room.hazard(Math.floor(sx), sy) && (!best || far < best.far)) best = { x: sx, y: sy, far };
    }
    return best;
  };
  if (!g && room.startAt) return { x: room.startAt[0], y: room.startAt[1], vy: -2 };          // where a run begins: she drops in
  if (!g) { const r = room.respawns?.[0]; return (r && near(r[0], r[1], 3)) || near(room.w / 2, room.h / 2, 40) || { x: 2, y: 2 }; }
  const [x0, y0, x1, y1] = g.box;
  if (g.side === 'L') return { x: 0.9, y: y0, facing: 1 };
  if (g.side === 'R') return { x: room.w - 0.9, y: y0, facing: -1 };
  if (g.side === 'T') return { x: (x0 + x1) / 2, y: room.h - 1.6, vy: -4 };
  if (g.side === 'B') return near(x0 - 1, 2, 7) || near((x0 + x1) / 2, 3, 12) || { x: (x0 + x1) / 2, y: 1 };
  return { x: (x0 + x1) / 2, y: y0 };
}
