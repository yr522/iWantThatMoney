/** Turns one compiled floor into meshes: ground, ledges, walls and water. Built when the player first arrives there. */
import * as THREE from 'three';
import { CELL_SOLID, CELL_WALK, CELL_WATER, floorEdges, floorHeightAt, type CompiledFloor } from '@moratorium/shared';
import { TILE_M, bakeGround, hash2, pixelTexture, wallStyle, wallTexture } from './fieldTiles';
import { buildFences } from './fieldFences';
import type { FieldLight } from './fieldLight';
import { MIRROR_LAYER, PlanarMirror } from './planarMirror';

const WATER_DEPTH = 0.45;
const DECK_Y = 0.03;
/** Rock farther than this from any walkable cell is never in view and is not built. */
const ROCK_REACH = 13;
/** Lowest wall on the camera side of a path, and how fast it may rise away from it (just under the camera's slope). */
const CUT_BASE = 0.45;
const CUT_RISE = 0.42;

export interface BuiltFloor {
  group: THREE.Group;
  /** Clickable ground. */
  walkable: THREE.Mesh[];
  water: THREE.Mesh[];
  /** Solid parts that hide water behind them. */
  solid: THREE.Mesh[];
  /** Planar water reflections owned by this floor. */
  mirrors: PlanarMirror[];
  /** Where plants can stand on top of walls: world position, wall height there, and room for tall ones. */
  perches: { x: number; y: number; z: number; room: number; wall: string; edge: number }[];
  dispose(): void;
}

class Quads {
  pos: number[] = [];
  uv: number[] = [];
  shade: number[] = [];
  index: number[] = [];

  /** Corners in order around the quad; `shade` darkens per corner. */
  add(p: readonly [number, number, number][], uv: readonly [number, number][], shade: readonly number[]) {
    const base = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      this.pos.push(...p[i]);
      this.uv.push(...uv[i]);
      this.shade.push(shade[i], shade[i], shade[i]);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.shade, 3));
    g.setIndex(this.index);
    return g;
  }
}

/** Steps to the nearest walkable or water cell, capped at `ROCK_REACH + 1`. */
function distanceToOpen(f: CompiledFloor): Uint8Array {
  const d = new Uint8Array(f.kind.length).fill(ROCK_REACH + 1);
  let front: number[] = [];
  f.kind.forEach((k, i) => {
    if (k !== CELL_SOLID) {
      d[i] = 0;
      front.push(i);
    }
  });
  for (let step = 1; step <= ROCK_REACH && front.length; step++) {
    const next: number[] = [];
    for (const i of front) {
      const c = i % f.cols;
      const r = Math.floor(i / f.cols);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cc = c + dc;
        const rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= f.cols || rr >= f.rows) continue;
        const j = rr * f.cols + cc;
        if (d[j] <= step) continue;
        d[j] = step;
        next.push(j);
      }
    }
    front = next;
  }
  return d;
}

const MAX_SHORE_M = 6;

/**
 * Encodes distance (0..MAX_SHORE_M metres, normalized 0..255) from each cell to the nearest dry bank or waterfall drop.
 * Bridges over water are treated as open water so they do not generate shoreline foam underneath.
 */
export function buildShoreDistanceData(f: CompiledFloor): Uint8Array<ArrayBuffer> {
  const { cols, rows } = f;
  const n = cols * rows;
  const dist = new Float32Array(n).fill(MAX_SHORE_M);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (f.kind[i] !== CELL_WATER && !f.bridge[i]) {
        dist[i] = 0;
        continue;
      }
      if (f.kind[i] === CELL_WATER) {
        const wy = f.waterY[i];
        if (
          (c > 0 && f.kind[i - 1] === CELL_WATER && Math.abs(f.waterY[i - 1] - wy) > 0.2) ||
          (c + 1 < cols && f.kind[i + 1] === CELL_WATER && Math.abs(f.waterY[i + 1] - wy) > 0.2) ||
          (r > 0 && f.kind[i - cols] === CELL_WATER && Math.abs(f.waterY[i - cols] - wy) > 0.2) ||
          (r + 1 < rows && f.kind[i + cols] === CELL_WATER && Math.abs(f.waterY[i + cols] - wy) > 0.2)
        ) {
          dist[i] = 0;
        }
      }
    }
  }
  const diag = Math.SQRT2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      let d = dist[i];
      if (c > 0) d = Math.min(d, dist[i - 1] + 1);
      if (r > 0) d = Math.min(d, dist[i - cols] + 1);
      if (c > 0 && r > 0) d = Math.min(d, dist[i - cols - 1] + diag);
      if (c + 1 < cols && r > 0) d = Math.min(d, dist[i - cols + 1] + diag);
      dist[i] = d;
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      const i = r * cols + c;
      let d = dist[i];
      if (c + 1 < cols) d = Math.min(d, dist[i + 1] + 1);
      if (r + 1 < rows) d = Math.min(d, dist[i + cols] + 1);
      if (c + 1 < cols && r + 1 < rows) d = Math.min(d, dist[i + cols + 1] + diag);
      if (c > 0 && r + 1 < rows) d = Math.min(d, dist[i + cols - 1] + diag);
      dist[i] = d;
    }
  }
  const out = new Uint8Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const v = Math.round(Math.min(1, dist[i] / MAX_SHORE_M) * 255);
    out[i * 4] = v;
    out[i * 4 + 1] = v;
    out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function buildFloor(
  f: CompiledFloor,
  light: FieldLight,
  opts?: { renderer?: THREE.WebGLRenderer; mirrorShare?: number },
): BuiltFloor {
  const { cols, rows, def } = f;
  const group = new THREE.Group();
  const owned: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(o: T): T => {
    owned.push(o);
    return o;
  };
  const kind = (c: number, r: number) => (c < 0 || r < 0 || c >= cols || r >= rows ? CELL_SOLID : f.kind[r * cols + c]);
  const wallOf = (c: number, r: number) => f.wallTiles[f.wall[Math.max(0, Math.min(rows - 1, r)) * cols + Math.max(0, Math.min(cols - 1, c))]];
  const open = distanceToOpen(f);
  const lx = (c: number) => c - cols / 2;
  const lz = (r: number) => r - rows / 2;
  const cornerIndex = (c: number, r: number) => r * (cols + 1) + c;
  const nCorners = (cols + 1) * (rows + 1);

  // Corner offsets: borders between ground, rock and water are rounded and roughened, except around built walls and ledges.
  const offX = new Float32Array(nCorners);
  const offZ = new Float32Array(nCorners);
  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      const around = [[c - 1, r - 1], [c, r - 1], [c - 1, r], [c, r]] as const;
      const kinds = around.map(([a, b]) => kind(a, b));
      if (kinds.every((k) => k === kinds[0])) continue;
      if (around.some(([a, b]) => kind(a, b) === CELL_SOLID && wallStyle(wallOf(a, b)).crisp)) continue;
      if (around.some(([a, b]) => f.bridge[b * cols + a] || floorHeightAt(def, lx(a) + 0.5, lz(b) + 0.5, lx(c), lz(r)) !== 0)) continue;
      let nx = 0;
      let nz = 0;
      let n = 0;
      const link = (split: boolean, dx: number, dz: number) => {
        if (!split) return;
        nx += dx;
        nz += dz;
        n++;
      };
      link(kinds[0] !== kinds[1], 0, -1);
      link(kinds[2] !== kinds[3], 0, 1);
      link(kinds[0] !== kinds[2], -1, 0);
      link(kinds[1] !== kinds[3], 1, 0);
      const i = cornerIndex(c, r);
      offX[i] = (n ? nx / n : 0) * 0.55 + (hash2(c, r, 3) - 0.5) * 0.3;
      offZ[i] = (n ? nz / n : 0) * 0.55 + (hash2(c, r, 5) - 0.5) * 0.3;
    }
  }
  const px = (c: number, r: number) => lx(c) + offX[cornerIndex(c, r)];
  const pz = (c: number, r: number) => lz(r) + offZ[cornerIndex(c, r)];

  // Wall top per corner. South of a path it starts low and climbs away, so nothing ever stands before the player.
  const topY = new Float32Array(nCorners);
  for (let c = 0; c <= cols; c++) {
    let sinceOpen = 99;
    for (let r = 0; r <= rows; r++) {
      if (r > 0) sinceOpen = kind(c - 1, r - 1) !== CELL_SOLID || kind(c, r - 1) !== CELL_SOLID ? 0 : sinceOpen + 1;
      const styles = [[c - 1, r - 1], [c, r - 1], [c - 1, r], [c, r]].filter(([a, b]) => kind(a, b) === CELL_SOLID).map(([a, b]) => wallStyle(wallOf(a, b)));
      if (!styles.length) continue;
      const base = Math.min(...styles.map((s) => s.height));
      const rough = styles.some((s) => s.crisp) ? 0 : (hash2(c, r, 11) - 0.5) * Math.min(1.1, base * 0.35);
      topY[cornerIndex(c, r)] = Math.max(0.3, Math.min(base + rough, CUT_BASE + sinceOpen * CUT_RISE + (hash2(c, r, 13) - 0.5) * 0.12));
    }
  }

  const ground = new Quads();
  const decks = new Quads();
  const ledges = new Quads();
  const faces = new Map<string, Quads>();
  const tops = new Map<string, Quads>();
  const water = new Map<number, Quads>();
  const waterBounds = new Map<number, { minX: number; maxX: number; minZ: number; maxZ: number }>();
  const pick = <K>(m: Map<K, Quads>, k: K) => m.get(k) ?? m.set(k, new Quads()).get(k)!;
  const groundUv = (x: number, z: number): [number, number] => [(x + cols / 2) / cols, 1 - (z + rows / 2) / rows];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const k = f.kind[i];
      const corners = [[c, r], [c, r + 1], [c + 1, r + 1], [c + 1, r]] as const;
      const isWaterish = k === CELL_WATER || f.bridge[i] === 1;
      if (!isWaterish && (k === CELL_WALK || open[i] <= 3)) {
        const y = (cx: number, cz: number) => (k === CELL_WALK ? floorHeightAt(def, lx(c) + 0.5, lz(r) + 0.5, cx, cz) : 0);
        ground.add(corners.map(([a, b]) => [px(a, b), y(lx(a), lz(b)), pz(a, b)] as [number, number, number]), corners.map(([a, b]) => groundUv(px(a, b), pz(a, b))), [1, 1, 1, 1]);
      }
      // Water runs one cell under its banks, which hides its square edge behind the rounded one.
      if (f.bridge[i]) decks.add(corners.map(([a, b]) => [lx(a), DECK_Y, lz(b)] as [number, number, number]), corners.map(([a, b]) => groundUv(lx(a), lz(b))), [1, 1, 1, 1]);
      let level = isWaterish ? f.waterY[i] : NaN;
      if (!isWaterish) {
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          if (kind(c + dc, r + dr) === CELL_WATER) {
            const w = f.waterY[(r + dr) * cols + c + dc];
            const here = k === CELL_WALK ? floorHeightAt(def, lx(c) + 0.5, lz(r) + 0.5, lx(c) + 0.5, lz(r) + 0.5) : 0;
            if (w < here - 0.05) level = Number.isNaN(level) ? w : Math.min(level, w);
          }
        }
      }
      if (!Number.isNaN(level)) {
        const y = level;
        pick(water, y).add(corners.map(([a, b]) => [lx(a), y, lz(b)] as [number, number, number]), corners.map(([a, b]) => [lx(a) / TILE_M, -lz(b) / TILE_M]), [1, 1, 1, 1]);
        const wb = waterBounds.get(y);
        const x0 = lx(c) + def.originX;
        const x1 = lx(c + 1) + def.originX;
        const z0 = lz(r) + def.originZ;
        const z1 = lz(r + 1) + def.originZ;
        if (!wb) waterBounds.set(y, { minX: x0, maxX: x1, minZ: z0, maxZ: z1 });
        else {
          if (x0 < wb.minX) wb.minX = x0;
          if (x1 > wb.maxX) wb.maxX = x1;
          if (z0 < wb.minZ) wb.minZ = z0;
          if (z1 > wb.maxZ) wb.maxZ = z1;
        }
      }
      if (k === CELL_SOLID && open[i] <= ROCK_REACH) {
        const far = Math.max(0.25, 1 - Math.max(0, open[i] - 2) * 0.09);
        pick(tops, wallOf(c, r)).add(
          corners.map(([a, b]) => [px(a, b), topY[cornerIndex(a, b)], pz(a, b)] as [number, number, number]),
          corners.map(([a, b]) => [px(a, b) / TILE_M, -pz(a, b) / TILE_M]), [far, far, far, far],
        );
      }
      // Wall faces on this cell's south and east borders.
      for (const [c2, r2, a, b] of [[c, r + 1, [c, r + 1], [c + 1, r + 1]], [c + 1, r, [c + 1, r], [c + 1, r + 1]]] as const) {
        const k2 = kind(c2, r2);
        if ((k === CELL_SOLID) === (k2 === CELL_SOLID)) continue;
        const [rc, rr, oc, or] = k === CELL_SOLID ? [c, r, c2, r2] : [c2, r2, c, r];
        const key = wallOf(rc, rr);
        const low = kind(oc, or) === CELL_WATER ? f.waterY[or * cols + oc] - WATER_DEPTH : 0;
        const alongX = r2 !== r;
        const towardCamera = alongX && k === CELL_SOLID;
        const lit = towardCamera ? 1 : alongX ? 0.5 : 0.74;
        const [ax, az, bx, bz] = [px(a[0], a[1]), pz(a[0], a[1]), px(b[0], b[1]), pz(b[0], b[1])];
        const [ta, tb] = [topY[cornerIndex(a[0], a[1])], topY[cornerIndex(b[0], b[1])]];
        const ua = (alongX ? ax : az) / TILE_M;
        const ub = (alongX ? bx : bz) / TILE_M;
        pick(faces, key).add(
          [[ax, low, az], [bx, low, bz], [bx, tb, bz], [ax, ta, az]],
          [[ua, low / TILE_M], [ub, low / TILE_M], [ub, tb / TILE_M], [ua, ta / TILE_M]],
          [lit * 0.62, lit * 0.62, lit, lit],
        );
      }
    }
  }

  // Ledges and river banks, down from the higher side to the lower one (or to the bed when that side is water).
  const bank = (x0: number, z0: number, x1: number, z1: number, hi0: number, hi1: number, lo0: number, lo1: number, lit: number) => {
    const u0 = (x0 === x1 ? z0 : x0) / TILE_M;
    const u1 = (x0 === x1 ? z1 : x1) / TILE_M;
    ledges.add([[x0, lo0, z0], [x1, lo1, z1], [x1, hi1, z1], [x0, hi0, z0]], [[u0, lo0 / TILE_M], [u1, lo1 / TILE_M], [u1, hi1 / TILE_M], [u0, hi0 / TILE_M]], [lit * 0.62, lit * 0.62, lit, lit]);
  };
  for (const e of floorEdges(f)) {
    if (f.kind[e.a] === CELL_WATER || f.kind[e.b] === CELL_WATER) continue;
    const facesCamera = e.z0 === e.z1 && e.a0 + e.a1 > e.b0 + e.b1;
    bank(e.x0, e.z0, e.x1, e.z1, Math.max(e.a0, e.b0), Math.max(e.a1, e.b1), Math.min(e.a0, e.b0), Math.min(e.a1, e.b1), facesCamera ? 1 : 0.72);
  }
  // Raised ground next to rock that was cut lower than it: close the gap down to the rock.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (kind(c, r) !== CELL_WALK) continue;
      for (const [dc, dr, a, b] of [[0, 1, [c, r + 1], [c + 1, r + 1]], [0, -1, [c, r], [c + 1, r]], [1, 0, [c + 1, r], [c + 1, r + 1]], [-1, 0, [c, r], [c, r + 1]]] as const) {
        if (kind(c + dc, r + dr) !== CELL_SOLID) continue;
        const h0 = floorHeightAt(def, lx(c) + 0.5, lz(r) + 0.5, lx(a[0]), lz(a[1]));
        const h1 = floorHeightAt(def, lx(c) + 0.5, lz(r) + 0.5, lx(b[0]), lz(b[1]));
        const t0 = Math.min(h0, topY[cornerIndex(a[0], a[1])]);
        const t1 = Math.min(h1, topY[cornerIndex(b[0], b[1])]);
        if (h0 - t0 + h1 - t1 > 0.05) bank(px(a[0], a[1]), pz(a[0], a[1]), px(b[0], b[1]), pz(b[0], b[1]), h0, h1, t0, t1, dr > 0 ? 1 : 0.72);
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [c2, r2, a, b] of [[c, r + 1, [c, r + 1], [c + 1, r + 1]], [c + 1, r, [c + 1, r], [c + 1, r + 1]]] as const) {
        if (c2 >= cols || r2 >= rows) continue;
        const i = r * cols + c;
        const j = r2 * cols + c2;
        const wetI = f.kind[i] === CELL_WATER || f.bridge[i] === 1;
        const wetJ = f.kind[j] === CELL_WATER || f.bridge[j] === 1;
        const span = [px(a[0], a[1]), pz(a[0], a[1]), px(b[0], b[1]), pz(b[0], b[1])] as const;
        if (wetI && wetJ) {
          const hi = Math.max(f.waterY[i], f.waterY[j]);
          const lo = Math.min(f.waterY[i], f.waterY[j]);
          if (hi - lo > 0.2) bank(...span, hi - 0.06, hi - 0.06, lo - WATER_DEPTH, lo - WATER_DEPTH, r2 !== r ? 1 : 0.7);
          continue;
        }
        if (wetI === wetJ || f.kind[wetI ? j : i] !== CELL_WALK) continue;
        const [dry, dc, dr] = wetI ? [j, c2, r2] : [i, c, r];
        const wet = wetI ? i : j;
        const h0 = floorHeightAt(def, lx(dc) + 0.5, lz(dr) + 0.5, lx(a[0]), lz(a[1]));
        const h1 = floorHeightAt(def, lx(dc) + 0.5, lz(dr) + 0.5, lx(b[0]), lz(b[1]));
        const bed = Math.min(f.waterY[wet] - WATER_DEPTH, Math.min(h0, h1) - 0.1);
        bank(...span, h0, h1, bed, bed, r2 !== r && dry === i ? 0.9 : 0.62);
      }
    }
  }

  const add = (q: Quads, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(own(q.geometry()), mat);
    group.add(mesh);
    return mesh;
  };
  const groundMat = own(light.patch(new THREE.MeshBasicMaterial({ map: own(pixelTexture(bakeGround(f))), side: THREE.DoubleSide }), { ground: true }));
  const walkable = [add(ground, groundMat)];
  if (decks.index.length) {
    const deckMesh = add(decks, groundMat);
    deckMesh.layers.enable(MIRROR_LAYER);
    walkable.push(deckMesh);
  }
  const solid: THREE.Mesh[] = [];
  const wallMat = (key: string, part: 'face' | 'top') =>
    own(light.patch(new THREE.MeshBasicMaterial({ map: own(wallTexture(key, part)), vertexColors: true, side: THREE.DoubleSide }), { cutaway: true }));
  for (const [key, q] of faces) {
    const mesh = add(q, wallMat(key, 'face'));
    mesh.layers.enable(MIRROR_LAYER);
    solid.push(mesh);
  }
  for (const [key, q] of tops) solid.push(add(q, wallMat(key, 'top')));
  if (ledges.index.length) {
    const mesh = add(ledges, wallMat(def.wall === 'hedge' ? 'stone_wall' : def.wall === 'forest' ? 'mossy_rock' : def.wall, 'face'));
    mesh.layers.enable(MIRROR_LAYER);
    solid.push(mesh);
  }
  const waterMeshes: THREE.Mesh[] = [];
  const mirrors: PlanarMirror[] = [];
  if (water.size) {
    const shoreTex = own(new THREE.DataTexture(buildShoreDistanceData(f), cols, rows, THREE.RGBAFormat));
    shoreTex.magFilter = THREE.LinearFilter;
    shoreTex.minFilter = THREE.LinearFilter;
    shoreTex.wrapS = THREE.ClampToEdgeWrapping;
    shoreTex.wrapT = THREE.ClampToEdgeWrapping;
    shoreTex.needsUpdate = true;
    const floorOrigin: readonly [number, number] = [def.originX - cols / 2, def.originZ - rows / 2];
    const floorSize: readonly [number, number] = [cols, rows];
    const share = opts?.mirrorShare ?? 0;
    for (const [y, q] of water) {
      const bounds = waterBounds.get(y);
      const mirror = opts?.renderer && share > 0 && bounds
        ? own(new PlanarMirror(opts.renderer, { y, bounds, spread: 0.06 }, share))
        : null;
      if (mirror) mirrors.push(mirror);
      const mat = own(light.waterMaterial(def, { mirror, shoreTex, floorOrigin, floorSize }));
      const mesh = add(q, mat);
      mesh.renderOrder = 1;
      mesh.userData.waterY = y;
      waterMeshes.push(mesh);
    }
  }

  // Railings stand only where a deck meets open water, so piers and crossings join without a gate.
  const rails: [x: number, z: number, alongX: boolean][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!f.bridge[r * cols + c]) continue;
      if (kind(c, r - 1) === CELL_WATER) rails.push([lx(c) + 0.5, lz(r) + 0.06, true]);
      if (kind(c, r + 1) === CELL_WATER) rails.push([lx(c) + 0.5, lz(r) + 0.94, true]);
      if (kind(c - 1, r) === CELL_WATER) rails.push([lx(c) + 0.06, lz(r) + 0.5, false]);
      if (kind(c + 1, r) === CELL_WATER) rails.push([lx(c) + 0.94, lz(r) + 0.5, false]);
    }
  }
  if (rails.length) {
    const wood = own(light.patch(new THREE.MeshBasicMaterial({ color: 0x8a6440 }), {}));
    const dark = own(light.patch(new THREE.MeshBasicMaterial({ color: 0x5a3d26 }), {}));
    const parts: [THREE.BufferGeometry, THREE.Material, number][] = [
      [own(new THREE.BoxGeometry(1, 0.08, 0.08)), wood, 0.62], [own(new THREE.BoxGeometry(1, 0.06, 0.06)), wood, 0.34],
      [own(new THREE.BoxGeometry(0.12, 0.72, 0.12)), dark, 0.36], [own(new THREE.BoxGeometry(1, 0.2, 0.12)), dark, -0.08],
    ];
    const m = new THREE.Matrix4();
    for (const [geo, mat, y] of parts) {
      const mesh = own(new THREE.InstancedMesh(geo, mat, rails.length));
      rails.forEach(([x, z, alongX], n) => mesh.setMatrixAt(n, (alongX ? m.identity() : m.makeRotationY(Math.PI / 2)).setPosition(x, y, z)));
      mesh.computeBoundingSphere();
      mesh.layers.enable(MIRROR_LAYER);
      group.add(mesh);
      solid.push(mesh);
    }
  }

  if (def.fences?.length) {
    for (const mesh of buildFences(def, light, own)) {
      group.add(mesh);
      solid.push(mesh);
    }
  }

  const perches: BuiltFloor['perches'] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (f.kind[i] !== CELL_SOLID || open[i] > ROCK_REACH) continue;
      let room = 0;
      while (room < 16 && kind(c, r - 1 - room) === CELL_SOLID) room++;
      const y = (topY[cornerIndex(c, r)] + topY[cornerIndex(c + 1, r)] + topY[cornerIndex(c, r + 1)] + topY[cornerIndex(c + 1, r + 1)]) / 4;
      perches.push({ x: lx(c) + 0.5 + def.originX, y, z: lz(r) + 0.5 + def.originZ, room, wall: wallOf(c, r), edge: open[i] });
    }
  }

  group.position.set(def.originX, 0, def.originZ);
  group.updateMatrixWorld(true);
  return { group, walkable, water: waterMeshes, solid, mirrors, perches, dispose: () => { group.removeFromParent(); for (const o of owned) o.dispose(); } };
}
