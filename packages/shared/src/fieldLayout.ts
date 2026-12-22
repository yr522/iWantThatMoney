/**
 * Shape-authored field layouts (docs/29-field-quality.md).
 *
 * A field is written as lists of shapes per floor and compiled once into a 1 m grid. Colliders, walkable ground,
 * walls, water banks and navigation all come from that grid, so server and client can never disagree.
 *
 * Coordinates inside a floor are local (its centre is 0,0); `originX/originZ` place the floor in the field's world.
 * Floors never touch: players travel between them through `warps`, which the server confirms.
 */

import type {
  FieldBridgeDef, FieldCollider, FieldPlatformDef, FieldPoint, FieldPropDef, FieldRampDef,
} from './field25d.js';

export type FieldShape =
  | { t: 'rect'; x0: number; z0: number; x1: number; z1: number }
  | { t: 'ellipse'; x: number; z: number; rx: number; rz: number }
  | { t: 'path'; pts: readonly (readonly [number, number])[]; w: number };

export type TiledShape = FieldShape & { tile?: string };
export type WaterShape = FieldShape & { waterY?: number; name?: string; fish?: boolean };

export interface FieldLightDef {
  x: number;
  z: number;
  y?: number;
  color: string;
  /** Reach in metres. */
  r: number;
  /** Strength (1 = a torch). */
  i?: number;
  flicker?: boolean;
}

export interface FieldMoodDef {
  sky: string;
  fog: string;
  /** Colour of places no light reaches. */
  ambient: string;
  /** Colour and strength (0..1) of the even main light. */
  key: string;
  keyStrength: number;
}

export interface FieldPropKind {
  k: string;
  h: number;
  aspect: number;
  solid?: boolean;
  glow?: boolean;
}

export interface FieldGatherZone {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  max: number;
}

export interface FieldFloorLayout {
  id: string;
  name: string;
  originX: number;
  originZ: number;
  w: number;
  d: number;
  wall: string;
  ground: string;
  mood: FieldMoodDef;
  carve: readonly TiledShape[];
  solid?: readonly TiledShape[];
  paint?: readonly TiledShape[];
  water?: readonly WaterShape[];
  /** Areas whose walls use another tile than `wall`. */
  walls?: readonly TiledShape[];
  platforms?: readonly { id: string; x0: number; z0: number; x1: number; z1: number; y: number }[];
  ramps?: readonly { id: string; x0: number; z0: number; x1: number; z1: number; fromY: number; toY: number; axis: 'x' | 'z' }[];
  bridges?: readonly { id: string; x0: number; z0: number; x1: number; z1: number; axis: 'x' | 'z' }[];
  waterfalls?: readonly { x0: number; x1: number; z: number; topY: number; bottomY: number }[];
  gatherZones?: readonly FieldGatherZone[];
  plots?: readonly FieldPoint[];
  props?: readonly { k: string; x: number; z: number; flip?: boolean }[];
  lights?: readonly FieldLightDef[];
  particles?: readonly string[];
}

export interface FieldWarpEnd {
  floor: string;
  x: number;
  z: number;
}

/** One end of a passage. People coming out of it appear at `arrive`, which should lie on their way onward. */
export interface FieldPassageEnd extends FieldWarpEnd {
  /** Offset from the passage; defaults to 1.4 m south, in front of it. */
  arrive?: { dx: number; dz: number };
}

export interface FieldLayoutDef {
  floors: readonly FieldFloorLayout[];
  spawn: FieldWarpEnd;
  exit: FieldWarpEnd;
  warps: readonly { id: string; a: FieldPassageEnd; b: FieldPassageEnd; labelA: string; labelB: string }[];
  propKinds: readonly FieldPropKind[];
}

export const CELL_SOLID = 0;
export const CELL_WALK = 1;
export const CELL_WATER = 2;

export interface CompiledPassageEnd extends FieldPoint {
  landX: number;
  landZ: number;
}

export interface CompiledFloor {
  def: FieldFloorLayout;
  /** World coordinate of the grid's north-west corner. */
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  kind: Uint8Array;
  /** Index into `tiles` per cell. */
  tile: Uint8Array;
  tiles: string[];
  wall: Uint8Array;
  wallTiles: string[];
  waterY: Float32Array;
  /** Cells covered by a bridge deck (walkable, with water below). */
  bridge: Uint8Array;
}

/** A two-way passage in world units. */
export interface CompiledWarp {
  id: string;
  a: CompiledPassageEnd;
  b: CompiledPassageEnd;
  labelA: string;
  labelB: string;
}

export interface CompiledFieldLayout {
  def: FieldLayoutDef;
  floors: CompiledFloor[];
  warps: CompiledWarp[];
}

export interface CompiledLayoutParts {
  layout: CompiledFieldLayout;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: FieldCollider[];
  platforms: FieldPlatformDef[];
  ramps: FieldRampDef[];
  bridges: FieldBridgeDef[];
  props: FieldPropDef[];
  spawn: FieldPoint;
  gatherZones: FieldGatherZone[];
  plots: FieldPoint[];
}

/** How close (metres) a player must stand to a passage to use it. */
export const WARP_RANGE = 2.6;
/** Tallest step a character walks over without a ramp. */
const STEP_HEIGHT = 0.35;
const EDGE_HALF = 4;

function inShape(s: FieldShape, x: number, z: number): boolean {
  if (s.t === 'rect') return x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1;
  if (s.t === 'ellipse') return ((x - s.x) / s.rx) ** 2 + ((z - s.z) / s.rz) ** 2 <= 1;
  const r = s.w / 2;
  for (let i = 0; i + 1 < s.pts.length; i++) {
    const [ax, az] = s.pts[i];
    const [bx, bz] = s.pts[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) <= r) return true;
  }
  return false;
}

function compileFloor(def: FieldFloorLayout): CompiledFloor {
  const cols = Math.round(def.w);
  const rows = Math.round(def.d);
  const n = cols * rows;
  const f: CompiledFloor = {
    def, cols, rows,
    minX: def.originX - cols / 2,
    minZ: def.originZ - rows / 2,
    kind: new Uint8Array(n), tile: new Uint8Array(n), tiles: [def.ground],
    wall: new Uint8Array(n), wallTiles: [def.wall],
    waterY: new Float32Array(n), bridge: new Uint8Array(n),
  };
  const indexOf = (list: string[], key: string) => {
    const at = list.indexOf(key);
    return at >= 0 ? at : list.push(key) - 1;
  };
  const each = (shapes: readonly FieldShape[] | undefined, run: (i: number, s: never) => void) => {
    for (const s of shapes ?? []) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (inShape(s, c + 0.5 - cols / 2, r + 0.5 - rows / 2)) run(r * cols + c, s as never);
        }
      }
    }
  };
  each(def.carve, (i, s: TiledShape) => {
    f.kind[i] = CELL_WALK;
    if (s.tile) f.tile[i] = indexOf(f.tiles, s.tile);
  });
  each(def.solid, (i, s: TiledShape) => {
    f.kind[i] = CELL_SOLID;
    if (s.tile) f.wall[i] = indexOf(f.wallTiles, s.tile);
  });
  each(def.paint, (i, s: TiledShape) => { if (s.tile) f.tile[i] = indexOf(f.tiles, s.tile); });
  each(def.walls, (i, s: TiledShape) => { if (s.tile) f.wall[i] = indexOf(f.wallTiles, s.tile); });
  each(def.water, (i, s: WaterShape) => {
    f.kind[i] = CELL_WATER;
    f.waterY[i] = s.waterY ?? -0.4;
  });
  each((def.bridges ?? []).map((b) => ({ t: 'rect' as const, ...b })), (i) => {
    if (f.kind[i] === CELL_WATER) {
      f.bridge[i] = 1;
      f.tile[i] = indexOf(f.tiles, 'plank');
    }
    f.kind[i] = CELL_WALK;
  });
  // The rim is always solid, so nothing ever opens onto the void between floors.
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) f.kind[r * cols + c] = CELL_SOLID;
  return f;
}

/** Ground height of one cell at a point of it, from the floor's own ramps and platforms (local coordinates). */
export function floorHeightAt(def: FieldFloorLayout, cellX: number, cellZ: number, x: number, z: number): number {
  for (const r of def.ramps ?? []) {
    if (cellX > r.x0 && cellX < r.x1 && cellZ > r.z0 && cellZ < r.z1) {
      const t = r.axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0);
      return r.fromY + (r.toY - r.fromY) * Math.max(0, Math.min(1, t));
    }
  }
  for (const p of def.platforms ?? []) if (cellX > p.x0 && cellX < p.x1 && cellZ > p.z0 && cellZ < p.z1) return p.y;
  return 0;
}

export interface FloorEdge {
  /** Cells on both sides and the edge's two ends (local coordinates). */
  a: number;
  b: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** Ground heights of side a and side b at both ends. */
  a0: number;
  a1: number;
  b0: number;
  b1: number;
}

/** Every border between two walkable or water cells whose ground does not meet: ledges, ramp sides, river steps. */
export function floorEdges(f: CompiledFloor): FloorEdge[] {
  const out: FloorEdge[] = [];
  const { cols, rows, def } = f;
  const add = (a: number, b: number, x0: number, z0: number, x1: number, z1: number) => {
    if (f.kind[a] === CELL_SOLID || f.kind[b] === CELL_SOLID) return;
    const centre = (i: number) => [(i % cols) + 0.5 - cols / 2, Math.floor(i / cols) + 0.5 - rows / 2] as const;
    const [ax, az] = centre(a);
    const [bx, bz] = centre(b);
    const e = {
      a, b, x0, z0, x1, z1,
      a0: floorHeightAt(def, ax, az, x0, z0), a1: floorHeightAt(def, ax, az, x1, z1),
      b0: floorHeightAt(def, bx, bz, x0, z0), b1: floorHeightAt(def, bx, bz, x1, z1),
    };
    if (Math.abs(e.a0 - e.b0) > 1e-3 || Math.abs(e.a1 - e.b1) > 1e-3) out.push(e);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const x = c - cols / 2;
      const z = r - rows / 2;
      if (c + 1 < cols) add(i, i + 1, x + 1, z, x + 1, z + 1);
      if (r + 1 < rows) add(i, i + cols, x, z + 1, x + 1, z + 1);
    }
  }
  return out;
}

/** Merges blocked cells into as few rectangles as a greedy sweep finds. Cells no player can reach are skipped. */
function solidColliders(f: CompiledFloor, units: number): FieldCollider[] {
  const { cols, rows } = f;
  const blocked = (i: number) => f.kind[i] !== CELL_WALK;
  const needed = new Uint8Array(cols * rows);
  for (let i = 0; i < needed.length; i++) {
    if (!blocked(i)) continue;
    const c = i % cols;
    const r = Math.floor(i / cols);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const cc = c + dc;
      const rr = r + dr;
      if (cc >= 0 && rr >= 0 && cc < cols && rr < rows && !blocked(rr * cols + cc)) needed[i] = 1;
    }
  }
  const used = new Uint8Array(cols * rows);
  const out: FieldCollider[] = [];
  for (let i = 0; i < used.length; i++) {
    if (!needed[i] || used[i]) continue;
    const c = i % cols;
    const r = Math.floor(i / cols);
    let w = 1;
    while (c + w < cols && blocked(i + w) && !used[i + w]) w++;
    let h = 1;
    const rowFree = (rr: number) => {
      for (let k = 0; k < w; k++) if (!blocked(rr * cols + c + k) || used[rr * cols + c + k]) return false;
      return true;
    };
    while (r + h < rows && rowFree(r + h)) h++;
    for (let dr = 0; dr < h; dr++) for (let dc = 0; dc < w; dc++) used[(r + dr) * cols + c + dc] = 1;
    out.push({
      id: `${f.def.id}_wall_${out.length + 1}`,
      x: Math.round((f.minX + c + w / 2) * units), z: Math.round((f.minZ + r + h / 2) * units),
      halfX: (w * units) / 2, halfZ: (h * units) / 2,
    });
  }
  return out;
}

function ledgeColliders(f: CompiledFloor, units: number): FieldCollider[] {
  const tall = floorEdges(f).filter((e) =>
    f.kind[e.a] === CELL_WALK && f.kind[e.b] === CELL_WALK && Math.max(Math.abs(e.a0 - e.b0), Math.abs(e.a1 - e.b1)) > STEP_HEIGHT);
  const out: FieldCollider[] = [];
  const run = (list: FloorEdge[], along: 'x' | 'z') => {
    const from = (e: FloorEdge) => (along === 'x' ? e.x0 : e.z0);
    const line = (e: FloorEdge) => (along === 'x' ? e.z0 : e.x0);
    list.sort((p, q) => line(p) - line(q) || from(p) - from(q));
    for (let i = 0; i < list.length;) {
      let j = i + 1;
      while (j < list.length && line(list[j]) === line(list[i]) && from(list[j]) === from(list[j - 1]) + 1) j++;
      const mid = (from(list[i]) + from(list[j - 1]) + 1) / 2;
      const half = ((j - i) * units) / 2;
      const [x, z] = along === 'x' ? [mid, line(list[i])] : [line(list[i]), mid];
      out.push({
        id: `${f.def.id}_ledge_${along}${out.length + 1}`,
        x: Math.round((x + f.def.originX) * units), z: Math.round((z + f.def.originZ) * units),
        halfX: along === 'x' ? half : EDGE_HALF, halfZ: along === 'x' ? EDGE_HALF : half,
      });
      i = j;
    }
  };
  run(tall.filter((e) => e.z0 === e.z1), 'x');
  run(tall.filter((e) => e.x0 === e.x1), 'z');
  return out;
}

export interface LayoutArt {
  /** Texture folder of the props, e.g. `./assets/maps/mine/`. */
  propTex: (kind: string) => string;
  exitProp: Omit<FieldPropDef, 'x' | 'z' | 'colliderId'>;
}

export function compileFieldLayout(def: FieldLayoutDef, units: number, art: LayoutArt): CompiledLayoutParts {
  const floors = def.floors.map(compileFloor);
  const floorOf = (id: string) => {
    const f = def.floors.find((o) => o.id === id);
    if (!f) throw new Error(`[fieldLayout] unknown floor "${id}"`);
    return f;
  };
  const world = (e: FieldWarpEnd): FieldPoint => {
    const f = floorOf(e.floor);
    return { x: e.x + f.originX, z: e.z + f.originZ };
  };
  const passage = (e: FieldPassageEnd): CompiledPassageEnd => {
    const p = world(e);
    return { ...p, landX: p.x + (e.arrive?.dx ?? 0), landZ: p.z + (e.arrive?.dz ?? 1.4) };
  };
  const colliders: FieldCollider[] = [];
  const props: FieldPropDef[] = [];
  const kinds = new Map(def.propKinds.map((k) => [k.k, k]));
  for (const f of floors) {
    colliders.push(...solidColliders(f, units), ...ledgeColliders(f, units));
    (f.def.props ?? []).forEach((p, n) => {
      const kind = kinds.get(p.k);
      if (!kind) throw new Error(`[fieldLayout] unknown prop kind "${p.k}" on floor "${f.def.id}"`);
      const id = `${f.def.id}_${p.k}_${n + 1}`;
      const x = p.x + f.def.originX;
      const z = p.z + f.def.originZ;
      const width = kind.h * kind.aspect;
      props.push({
        id, tex: art.propTex(p.k), x, z, height: kind.h, aspect: kind.aspect, flip: p.flip,
        shadowRx: width * 0.42, shadowRz: Math.min(0.7, width * 0.2),
        occludePlayer: kind.h > 1.6,
        ...(kind.solid && { colliderId: id }),
      });
      if (kind.solid) {
        colliders.push({
          id, x: Math.round(x * units), z: Math.round(z * units),
          halfX: Math.max(12, Math.round(width * 0.34 * units)), halfZ: Math.round(Math.min(0.45, 0.14 + width * 0.12) * units),
        });
      }
    });
  }
  const exit = world(def.exit);
  colliders.push({ id: 'exit', x: Math.round(exit.x * units), z: Math.round(exit.z * units), halfX: 140, halfZ: 40 });
  // Stands just clear of the uneven wall behind it.
  props.push({ ...art.exitProp, x: exit.x, z: exit.z + 0.45, colliderId: 'exit' });

  const spawn = world(def.spawn);
  const shift = <T extends { x0: number; z0: number; x1: number; z1: number }>(f: FieldFloorLayout, r: T) => ({
    minX: r.x0 + f.originX, maxX: r.x1 + f.originX, minZ: r.z0 + f.originZ, maxZ: r.z1 + f.originZ,
  });
  const all = <T, U>(pick: (f: FieldFloorLayout) => readonly T[] | undefined, map: (f: FieldFloorLayout, v: T) => U): U[] =>
    def.floors.flatMap((f) => (pick(f) ?? []).map((v) => map(f, v)));
  return {
    layout: { def, floors, warps: def.warps.map((w) => ({ id: w.id, a: passage(w.a), b: passage(w.b), labelA: w.labelA, labelB: w.labelB })) },
    bounds: {
      minX: Math.round(Math.min(...floors.map((f) => f.minX)) * units),
      maxX: Math.round(Math.max(...floors.map((f) => f.minX + f.cols)) * units),
      minZ: Math.round(Math.min(...floors.map((f) => f.minZ)) * units),
      maxZ: Math.round(Math.max(...floors.map((f) => f.minZ + f.rows)) * units),
    },
    colliders, props,
    platforms: all((f) => f.platforms, (f, p) => ({ id: `${f.id}_${p.id}`, ...shift(f, p), y: p.y })),
    ramps: all((f) => f.ramps, (f, r) => ({ id: `${f.id}_${r.id}`, ...shift(f, r), fromY: r.fromY, toY: r.toY, axis: r.axis })),
    bridges: all((f) => f.bridges, (f, b) => ({ id: `${f.id}_${b.id}`, ...shift(f, b), deckY: 0.03, axis: b.axis })),
    spawn: { x: Math.round(spawn.x * units), z: Math.round(spawn.z * units) },
    gatherZones: all((f) => f.gatherZones, (f, g) => ({ x0: g.x0 + f.originX, x1: g.x1 + f.originX, z0: g.z0 + f.originZ, z1: g.z1 + f.originZ, max: g.max })),
    plots: all((f) => f.plots, (f, p) => ({ x: p.x + f.originX, z: p.z + f.originZ })),
  };
}

/** Index of the floor a world point belongs to, or -1 between floors. */
export function floorIndexAt(layout: CompiledFieldLayout, x: number, z: number): number {
  return layout.floors.findIndex((f) => x >= f.minX && x <= f.minX + f.cols && z >= f.minZ && z <= f.minZ + f.rows);
}

/**
 * Where a float goes when nobody pointed at the water: open water a rod's length away, on the camera's side if there is any.
 * Only water at the feet of whoever stands there counts, not a river on the hill above.
 */
export function castSpotNear(layout: CompiledFieldLayout, x: number, z: number, playerY: number): { x: number; z: number; waterY: number } | null {
  const f = layout.floors[floorIndexAt(layout, x, z)];
  if (!f) return null;
  const at = (c: number, r: number) => c >= 0 && r >= 0 && c < f.cols && r < f.rows && f.kind[r * f.cols + c] === CELL_WATER && !f.bridge[r * f.cols + c];
  const c0 = Math.floor(x - f.minX);
  const r0 = Math.floor(z - f.minZ);
  let best: { x: number; z: number; waterY: number } | null = null;
  let bestScore = Infinity;
  for (let r = r0 - 5; r <= r0 + 5; r++) {
    for (let c = c0 - 5; c <= c0 + 5; c++) {
      if (!at(c, r)) continue;
      const waterY = f.waterY[r * f.cols + c];
      const d = Math.hypot(f.minX + c + 0.5 - x, f.minZ + r + 0.5 - z);
      if (d > 4.6 || playerY - waterY < 0 || playerY - waterY > 1) continue;
      // Away from banks and decks, where the float would be half hidden.
      const tight = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => !at(c + dc, r + dr)).length;
      const score = Math.abs(d - 2.6) + tight * 0.5 + (r < r0 ? 1.4 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = { x: f.minX + c + 0.5, z: f.minZ + r + 0.5, waterY };
      }
    }
  }
  return best;
}

/** Middle of the open water cell nearest to a point (never under a deck), within a few metres. */
export function openWaterNear(layout: CompiledFieldLayout, x: number, z: number, reach = 4): FieldPoint | null {
  const f = layout.floors[floorIndexAt(layout, x, z)];
  if (!f) return null;
  const at = (c: number, r: number) => c >= 0 && r >= 0 && c < f.cols && r < f.rows && f.kind[r * f.cols + c] === CELL_WATER && !f.bridge[r * f.cols + c];
  const c0 = Math.floor(x - f.minX);
  const r0 = Math.floor(z - f.minZ);
  if (at(c0, r0)) return { x, z };
  let best: FieldPoint | null = null;
  let bestD = reach;
  for (let r = r0 - Math.ceil(reach); r <= r0 + reach; r++) {
    for (let c = c0 - Math.ceil(reach); c <= c0 + reach; c++) {
      const p = { x: f.minX + c + 0.5, z: f.minZ + r + 0.5 };
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD && at(c, r)) {
        best = p;
        bestD = d;
      }
    }
  }
  return best;
}

/** The passage within reach of a world point, with the spot people arrive at. */
export function warpNear(layout: CompiledFieldLayout, x: number, z: number, id?: string): { id: string; label: string; from: FieldPoint; to: FieldPoint } | null {
  for (const w of layout.warps) {
    if (id !== undefined && w.id !== id) continue;
    if (Math.hypot(x - w.a.x, z - w.a.z) <= WARP_RANGE) return { id: w.id, label: w.labelA, from: w.a, to: { x: w.b.landX, z: w.b.landZ } };
    if (Math.hypot(x - w.b.x, z - w.b.z) <= WARP_RANGE) return { id: w.id, label: w.labelB, from: w.b, to: { x: w.a.landX, z: w.a.landZ } };
  }
  return null;
}
