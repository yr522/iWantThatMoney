/** Walking routes over a compiled field layout, so a click behind a wall leads around it. */

import { isFieldPointClear, isFieldSegmentClear, stepFieldMove, type FieldMapDef, type FieldPoint } from './field25d.js';
import { floorIndexAt, WARP_STEP_IN } from './fieldLayout.js';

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
  // Open plazas use the same half-metre routing grid without a multi-storey layout.
  const {bounds:b,units:u}=map;
  const f = map.layout?.floors[floor] ?? {
    minX: b.minX/u, minZ: b.minZ/u,
    cols: Math.ceil((b.maxX-b.minX)/u), rows: Math.ceil((b.maxZ-b.minZ)/u),
  };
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

function distanceToLine(p: FieldPoint, a: FieldPoint, b: FieldPoint): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
}

function nearestOpen(g: NavGrid, x: number, z: number, reach: number, accept: (p: FieldPoint) => boolean = () => true): number {
  const c0 = Math.floor((x - g.minX) / NAV_STEP);
  const r0 = Math.floor((z - g.minZ) / NAV_STEP);
  let best = -1;
  let bestD = Infinity;
  for (let dr = -reach; dr <= reach; dr++) {
    for (let dc = -reach; dc <= reach; dc++) {
      const c = c0 + dc;
      const r = r0 + dr;
      if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || !g.open[r * g.cols + c]) continue;
      const p = { x: g.minX + (c + 0.5) * NAV_STEP, z: g.minZ + (r + 0.5) * NAV_STEP };
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD && accept(p)) {
        bestD = d;
        best = r * g.cols + c;
      }
    }
  }
  return best;
}

/**
 * Corner points to walk through, ending at the goal (or the closest open spot near it). Returns null when the field
 * has no layout, both points are on different floors, or nothing connects them. Routes stay off passages they do not
 * lead to.
 */
export function findFieldPath(map: FieldMapDef, from: FieldPoint, goal: FieldPoint): FieldPoint[] | null {
  if (!map.layout) return map.id==='solaris_plaza' ? findRoute(map,0,from,goal,()=>true) : null;
  const floor = floorIndexAt(map.layout, from.x, from.z);
  if (floor < 0 || floor !== floorIndexAt(map.layout, goal.x, goal.z)) return null;
  const near = WARP_STEP_IN + 0.1;
  const pads = map.layout.warps.flatMap((w): FieldPoint[] => [w.a, w.b])
    .filter((p) => floorIndexAt(map.layout!, p.x, p.z) === floor && [from, goal].every((o) => Math.hypot(o.x - p.x, o.z - p.z) > near));
  return findRoute(map, floor, from, goal, (a, b) => pads.every((p) => distanceToLine(p, a, b) > near));
}

function findRoute(map: FieldMapDef, floor: number, from: FieldPoint, goal: FieldPoint, allowed: (a: FieldPoint, b: FieldPoint) => boolean): FieldPoint[] | null {
  const clear = (a: FieldPoint, b: FieldPoint) => allowed(a, b) && clearLine(map, a, b);
  const roomy = (a: FieldPoint, b: FieldPoint) => allowed(a, b) && roomyLine(map, a, b);
  if (roomy(from, goal)) return [goal];
  const straight = clear(from, goal) ? [goal] : null;
  const g = gridOf(map, floor);
  const reachable = nearestOpen(g, from.x, from.z, 2, (p) => clear(from, p));
  const start = reachable < 0 ? nearestOpen(g, from.x, from.z, 2) : reachable;
  const end = nearestOpen(g, goal.x, goal.z, 5, (p) => allowed(p, p));
  if (start < 0 || end < 0) return straight;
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
        if (next >= cost[j] || !clear(at(i), at(j))) continue;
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
  if (!done[end]) return straight;

  const cells: FieldPoint[] = [];
  for (let i = end; i >= 0; i = prev[i]) cells.push(at(i));
  cells.reverse();
  if (clear(cells[cells.length - 1], goal)) cells.push(goal);
  // Keep only the corners: walk straight to the farthest point still in sight.
  const out: FieldPoint[] = [];
  let here = from;
  for (let i = 0; i < cells.length;) {
    let far = i;
    for (let j = i + 1; j < cells.length && j < i + 60; j++) if (roomy(here, cells[j])) far = j;
    out.push(cells[far]);
    here = cells[far];
    i = far + 1;
  }
  return out;
}

/**
 * One frame of walking along a route. Corners are met exactly before the next leg begins, because a leg is only known
 * to be clear from its own start. Removes the points passed from `route`.
 */
export function followRoute(map: FieldMapDef, at: FieldPoint, route: FieldPoint[], reach: number): { x: number; z: number; stuck: boolean } {
  // Snap the last centimetres: a hair off a corner that touches a wall is already inside the wall's reach.
  while (route.length && Math.hypot(route[0].x - at.x, route[0].z - at.z) < 0.02) {
    const corner = route.shift()!;
    if (clearLine(map, at, corner)) at = corner;
  }
  if (!route.length) return { x: at.x, z: at.z, stuck: false };
  const dx = route[0].x - at.x;
  const dz = route[0].z - at.z;
  const d = Math.hypot(dx, dz);
  const k = Math.min(1, reach / d);
  const to = stepFieldMove(map, at.x, at.z, dx * k, dz * k);
  return { x: to.x, z: to.z, stuck: Math.hypot(to.x - at.x, to.z - at.z) < Math.min(d, reach) * 0.1 };
}
