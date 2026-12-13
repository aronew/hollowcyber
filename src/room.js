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
