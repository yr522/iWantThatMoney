/** Walking routes over a compiled field layout, so a click behind a wall leads around it. */

import { isFieldPointClear, isFieldSegmentClear, type FieldMapDef, type FieldPoint } from './field25d.js';
import { floorIndexAt } from './fieldLayout.js';

interface NavGrid {
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  open: Uint8Array;
}

/** Half-metre cells: fine enough to slip past props that stand in the middle of a metre. */
const NAV_STEP = 0.5;
const ELBOW = 0.14;
const grids = new WeakMap<FieldMapDef, (NavGrid | undefined)[]>();

function gridOf(map: FieldMapDef, floor: number): NavGrid {
  const f = map.layout!.floors[floor];
  const cached = grids.get(map) ?? [];
  grids.set(map, cached);
  if (cached[floor]) return cached[floor];
  const cols = f.cols / NAV_STEP;
  const rows = f.rows / NAV_STEP;
  const open = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      open[r * cols + c] = isFieldPointClear(map, Math.round((f.minX + (c + 0.5) * NAV_STEP) * map.units), Math.round((f.minZ + (r + 0.5) * NAV_STEP) * map.units)) ? 1 : 0;
    }
  }
  return (cached[floor] = { minX: f.minX, minZ: f.minZ, cols, rows, open });
}

/** Prepares a floor's grid ahead of the first click. */
export function warmFieldPath(map: FieldMapDef, floor: number): void {
  if (map.layout?.floors[floor]) gridOf(map, floor);
}

function clearLine(map: FieldMapDef, a: FieldPoint, b: FieldPoint): boolean {
  const u = map.units;
  return isFieldSegmentClear(map, Math.round(a.x * u), Math.round(a.z * u), Math.round(b.x * u), Math.round(b.z * u));
}

/** Clear with elbow room: walkers turn a little before or after each corner. */
function roomyLine(map: FieldMapDef, a: FieldPoint, b: FieldPoint): boolean {
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const nx = (-(b.z - a.z) / d) * ELBOW;
  const nz = ((b.x - a.x) / d) * ELBOW;
  return clearLine(map, a, b)
    && clearLine(map, { x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz })
    && clearLine(map, { x: a.x - nx, z: a.z - nz }, { x: b.x - nx, z: b.z - nz });
}

function nearestOpen(g: NavGrid, x: number, z: number, reach: number): number {
  const c0 = Math.floor((x - g.minX) / NAV_STEP);
  const r0 = Math.floor((z - g.minZ) / NAV_STEP);
  let best = -1;
  let bestD = Infinity;
  for (let dr = -reach; dr <= reach; dr++) {
    for (let dc = -reach; dc <= reach; dc++) {
      const c = c0 + dc;
      const r = r0 + dr;
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || !g.open[r * g.cols + c]) continue;
      const d = Math.hypot(g.minX + (c + 0.5) * NAV_STEP - x, g.minZ + (r + 0.5) * NAV_STEP - z);
      if (d < bestD) {
        bestD = d;
        best = r * g.cols + c;
      }
    }
  }
  return best;
}

/**
 * Corner points to walk through, ending at the goal (or the closest open spot near it). Returns null when the field
 * has no layout, both points are on different floors, or nothing connects them.
 */
export function findFieldPath(map: FieldMapDef, from: FieldPoint, goal: FieldPoint): FieldPoint[] | null {
  if (!map.layout) return null;
  const floor = floorIndexAt(map.layout, from.x, from.z);
  if (floor < 0 || floor !== floorIndexAt(map.layout, goal.x, goal.z)) return null;
  if (clearLine(map, from, goal)) return [goal];
  const g = gridOf(map, floor);
  const start = nearestOpen(g, from.x, from.z, 2);
  const end = nearestOpen(g, goal.x, goal.z, 5);
  if (start < 0 || end < 0) return null;
  const at = (i: number): FieldPoint => ({ x: g.minX + ((i % g.cols) + 0.5) * NAV_STEP, z: g.minZ + (Math.floor(i / g.cols) + 0.5) * NAV_STEP });
  const endC = end % g.cols;
  const endR = Math.floor(end / g.cols);
  const guess = (i: number) => {
    const dx = Math.abs((i % g.cols) - endC);
    const dz = Math.abs(Math.floor(i / g.cols) - endR);
    return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz);
  };

  // A* with a binary heap.
  const cost = new Float32Array(g.open.length).fill(Infinity);
  const prev = new Int32Array(g.open.length).fill(-1);
  const done = new Uint8Array(g.open.length);
  const heap: [number, number][] = [];
  const push = (p: number, i: number) => {
    let k = heap.push([p, i]) - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (heap[up][0] <= heap[k][0]) break;
      [heap[up], heap[k]] = [heap[k], heap[up]];
      k = up;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top[1];
  };
  cost[start] = 0;
  push(guess(start), start);
  while (heap.length) {
    const i = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === end) break;
    const c = i % g.cols;
    const r = Math.floor(i / g.cols);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= g.cols || rr >= g.rows) continue;
        const j = rr * g.cols + cc;
        if (!g.open[j] || done[j]) continue;
        let next = cost[i] + (dr && dc ? 1.4142 : 1);
        // Thin ledges can run between two open cells, so each step is checked against the real colliders.
        if (next >= cost[j] || !clearLine(map, at(i), at(j))) continue;
        // Tight squeezes are a last resort.
        if (!roomyLine(map, at(i), at(j))) {
          if (next + 3 >= cost[j]) continue;
          next += 3;
        }
        cost[j] = next;
        prev[j] = i;
        push(next + guess(j), j);
      }
    }
  }
  if (!done[end]) return null;

  const cells: FieldPoint[] = [];
  for (let i = end; i >= 0; i = prev[i]) cells.push(at(i));
  cells.reverse();
  if (clearLine(map, cells[cells.length - 1], goal)) cells.push(goal);
  // Keep only the corners: walk straight to the farthest point still in sight.
  const out: FieldPoint[] = [];
  let here = from;
  for (let i = 0; i < cells.length;) {
    let far = i;
    for (let j = i + 1; j < cells.length && j < i + 60; j++) if (roomyLine(map, here, cells[j])) far = j;
    out.push(cells[far]);
    here = cells[far];
    i = far + 1;
  }
  return out;
}
