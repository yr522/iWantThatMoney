/**
 * Pure geometry builders for the fishing field's terraced water features (no DOM, no materials).
 * Every function returns fresh BufferGeometries that the CALLER owns and must dispose().
 */
import * as THREE from 'three';

export interface XZ {
  x: number;
  z: number;
}

/** A recessed rect channel cut into a platform top. */
export interface ChannelRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  waterY: number;
  bottomY: number;
}

export interface PlatformRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  bevel?: number;
}

export interface ChanneledPlatformGeometry {
  /** Walkable top surface (y = platform.y) with the channels cut out. Uses `uvAt` UVs. */
  top: THREE.BufferGeometry;
  /** Outer cliff faces on the south (+Z, camera-facing) edge. */
  frontWalls: THREE.BufferGeometry;
  /** Outer cliff faces on the other edges. */
  sideWalls: THREE.BufferGeometry;
  /** Channel inner bank walls (u along the bank / 1.8 m, v = 1 at the lip -> 0 at the bed). */
  banks: THREE.BufferGeometry;
  /** Channel beds. */
  beds: THREE.BufferGeometry;
}

interface P3 {
  x: number;
  y: number;
  z: number;
}

class GeoBuilder {
  readonly pos: number[] = [];
  readonly uv: number[] = [];

  /** Two triangles a-b-c, a-c-d (pass corners in order around the quad). */
  quad(a: P3, b: P3, c: P3, d: P3, uvs?: readonly number[]) {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    const t = uvs ?? [0, 0, 0, 0, 0, 0, 0, 0];
    this.uv.push(t[0], t[1], t[2], t[3], t[4], t[5], t[0], t[1], t[4], t[5], t[6], t[7]);
  }

  tri(a: P3, b: P3, c: P3, uvs?: readonly number[]) {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    const t = uvs ?? [0, 0, 0, 0, 0, 0];
    this.uv.push(t[0], t[1], t[2], t[3], t[4], t[5]);
  }

  build(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
}

const v3 = (x: number, y: number, z: number): P3 => ({ x, y, z });

/**
 * Splits a platform into a grid at every channel edge, so each cell is either solid ground or channel.
 * Solid cells become the walkable top; channel cells become a recessed bed + bank walls where they meet solid
 * cells. Outer cliff faces stop at the water line under channels so rivers can spill over the edge.
 * Grid decomposition never triangulates holes, so it cannot fail for channels that touch the platform edge.
 */
export function buildChanneledPlatformGeometry(
  p: PlatformRect,
  channels: readonly ChannelRect[],
  uvAt: (x: number, z: number) => readonly [number, number],
): ChanneledPlatformGeometry {
  const clampX = (v: number) => Math.max(p.minX, Math.min(p.maxX, v));
  const clampZ = (v: number) => Math.max(p.minZ, Math.min(p.maxZ, v));
  const uniq = (vs: number[]) => Array.from(new Set(vs.map((v) => Math.round(v * 1e6) / 1e6))).sort((a, b) => a - b);
  const b = Math.max(0, p.bevel ?? 0);
  const bevelXs = b > 0 ? [p.minX + b, p.maxX - b] : [];
  const bevelZs = b > 0 ? [p.minZ + b, p.maxZ - b] : [];
  const xs = uniq([p.minX, p.maxX, ...bevelXs, ...channels.flatMap((c) => [clampX(c.minX), clampX(c.maxX)])]);
  const zs = uniq([p.minZ, p.maxZ, ...bevelZs, ...channels.flatMap((c) => [clampZ(c.minZ), clampZ(c.maxZ)])]);
  const nx = xs.length - 1;
  const nz = zs.length - 1;
  const cellChannel: (ChannelRect | null)[] = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2;
      const mz = (zs[j] + zs[j + 1]) / 2;
      cellChannel.push(channels.find((c) => mx > c.minX && mx < c.maxX && mz > c.minZ && mz < c.maxZ) ?? null);
    }
  }
  const at = (i: number, j: number): ChannelRect | null | undefined =>
    i < 0 || j < 0 || i >= nx || j >= nz ? undefined : cellChannel[j * nx + i];

  const top = new GeoBuilder();
  const beds = new GeoBuilder();
  const banks = new GeoBuilder();
  const front = new GeoBuilder();
  const side = new GeoBuilder();

  const wall = (b: GeoBuilder, ax: number, az: number, bx: number, bz: number, y0: number, y1: number, bank: boolean) => {
    if (!(y1 > y0)) return;
    const len = Math.hypot(bx - ax, bz - az);
    const u0 = (ax + az) / 1.8;
    const u1 = u0 + len / 1.8;
    b.quad(v3(ax, y0, az), v3(bx, y0, bz), v3(bx, y1, bz), v3(ax, y1, az), bank ? [u0, 0, u1, 0, u1, 1, u0, 1] : undefined);
  };

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x0 = xs[i];
      const x1 = xs[i + 1];
      const z0 = zs[j];
      const z1 = zs[j + 1];
      const ch = at(i, j) ?? null;
      const y = ch ? ch.bottomY : p.y;
      const target = ch ? beds : top;
      const uv00 = uvAt(x0, z0);
      const uv01 = uvAt(x0, z1);
      const uv11 = uvAt(x1, z1);
      const uv10 = uvAt(x1, z0);

      // Clip 45-degree corner bevels when `p.bevel` is set (corners are always solid, never channel).
      const isNW = b > 0 && !ch && x1 <= p.minX + b + 1e-6 && z1 <= p.minZ + b + 1e-6;
      const isNE = b > 0 && !ch && x0 >= p.maxX - b - 1e-6 && z1 <= p.minZ + b + 1e-6;
      const isSW = b > 0 && !ch && x1 <= p.minX + b + 1e-6 && z0 >= p.maxZ - b - 1e-6;
      const isSE = b > 0 && !ch && x0 >= p.maxX - b - 1e-6 && z0 >= p.maxZ - b - 1e-6;
      if (isNW) {
        target.tri(v3(x1, y, z0), v3(x0, y, z1), v3(x1, y, z1), [...uv10, ...uv01, ...uv11]);
        wall(side, x0, z1, x1, z0, 0, p.y, false);
        continue;
      }
      if (isNE) {
        target.tri(v3(x0, y, z0), v3(x0, y, z1), v3(x1, y, z1), [...uv00, ...uv01, ...uv11]);
        wall(side, x0, z0, x1, z1, 0, p.y, false);
        continue;
      }
      if (isSW) {
        target.tri(v3(x0, y, z0), v3(x1, y, z1), v3(x1, y, z0), [...uv00, ...uv11, ...uv10]);
        wall(front, x0, z0, x1, z1, 0, p.y, false);
        continue;
      }
      if (isSE) {
        target.tri(v3(x0, y, z0), v3(x0, y, z1), v3(x1, y, z0), [...uv00, ...uv01, ...uv10]);
        wall(front, x0, z1, x1, z0, 0, p.y, false);
        continue;
      }

      // Upward-facing winding: (x0,z0) -> (x0,z1) -> (x1,z1) -> (x1,z0)
      target.quad(v3(x0, y, z0), v3(x0, y, z1), v3(x1, y, z1), v3(x1, y, z0), [...uv00, ...uv01, ...uv11, ...uv10]);

      const edges: readonly { n: ChannelRect | null | undefined; ax: number; az: number; bx: number; bz: number; south: boolean }[] = [
        { n: at(i, j - 1), ax: x0, az: z0, bx: x1, bz: z0, south: false },
        { n: at(i, j + 1), ax: x0, az: z1, bx: x1, bz: z1, south: true },
        { n: at(i - 1, j), ax: x0, az: z0, bx: x0, bz: z1, south: false },
        { n: at(i + 1, j), ax: x1, az: z0, bx: x1, bz: z1, south: false },
      ];
      for (const e of edges) {
        if (e.n === undefined) {
          // Outer cliff face: full height, except a channel's south edge, which drops to the water line where the
          // river spills over as a (south-facing) waterfall. Other channel ends (e.g. a spring at the west cliff) stay sealed.
          wall(e.south ? front : side, e.ax, e.az, e.bx, e.bz, 0, ch && e.south ? ch.waterY : p.y, false);
        } else if (ch && e.n === null) {
          wall(banks, e.ax, e.az, e.bx, e.bz, ch.bottomY, p.y, true);
        } else if (ch && e.n && e.n !== ch && e.n.bottomY < ch.bottomY) {
          wall(banks, e.ax, e.az, e.bx, e.bz, e.n.bottomY, ch.bottomY, true);
        }
      }
    }
  }

  return { top: top.build(), frontWalls: front.build(), sideWalls: side.build(), banks: banks.build(), beds: beds.build() };
}

/** Twice the signed area of a polygon in the X/Z plane. */
function signedArea2(poly: readonly XZ[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.z - q.x * p.z;
  }
  return a;
}

/** Miter-offsets a simple polygon inward by `inset` (any winding). Fine for the small bank insets used here. */
export function insetPolygon(poly: readonly XZ[], inset: number): XZ[] {
  const n = poly.length;
  if (n < 3 || inset === 0) return poly.map((p) => ({ x: p.x, z: p.z }));
  const sign = signedArea2(poly) > 0 ? 1 : -1;
  const normals: XZ[] = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const len = Math.max(1e-9, Math.hypot(b.x - a.x, b.z - a.z));
    // Left normal of a->b is (-dz, dx); interior is on the left for positive area.
    normals.push({ x: (-(b.z - a.z) / len) * sign, z: ((b.x - a.x) / len) * sign });
  }
  return poly.map((p, i) => {
    const n0 = normals[(i - 1 + n) % n];
    const n1 = normals[i];
    const denom = Math.max(0.2, 1 + n0.x * n1.x + n0.z * n1.z);
    return { x: p.x + ((n0.x + n1.x) * inset) / denom, z: p.z + ((n0.z + n1.z) * inset) / denom };
  });
}

/** Flat polygon surface at height `y` (ShapeGeometry, any winding) with world-scaled UVs. */
export function buildFlatPolygonGeometry(poly: readonly XZ[], y: number, uvScale: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  poly.forEach((v, i) => (i === 0 ? shape.moveTo(v.x, -v.z) : shape.lineTo(v.x, -v.z)));
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) / uvScale;
    uvs[i * 2 + 1] = pos.getZ(i) / uvScale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/** Sloped bank ring from the rim outline (y = rimY) down to the inset outline (y = bottomY). */
export function buildBasinBankGeometry(outline: readonly XZ[], inset: number, rimY: number, bottomY: number): THREE.BufferGeometry {
  const inner = insetPolygon(outline, inset);
  const b = new GeoBuilder();
  let u = 0;
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const o0 = outline[i];
    const o1 = outline[j];
    const len = Math.hypot(o1.x - o0.x, o1.z - o0.z) / 1.8;
    b.quad(v3(o0.x, rimY, o0.z), v3(o1.x, rimY, o1.z), v3(inner[j].x, bottomY, inner[j].z), v3(inner[i].x, bottomY, inner[i].z), [
      u, 1, u + len, 1, u + len, 0, u, 0,
    ]);
    u += len;
  }
  return b.build();
}

export interface WaterfallSpec {
  minX: number;
  maxX: number;
  z: number;
  topY: number;
  bottomY: number;
}

/** UV repeat length (world units) of the waterfall texture along the fall. */
export const WATERFALL_UV_LENGTH = 1.6;

/**
 * South-facing waterfall sheet: a short lip curling over the cliff edge, then a vertical drop that ends on the
 * lower water surface. v runs along the arc length so a downward UV scroll reads as falling water.
 */
export function buildWaterfallGeometry(w: WaterfallSpec): THREE.BufferGeometry {
  const lipOut = 0.2;
  const rows = [
    { y: w.topY + 0.012, z: w.z - 0.06 },
    { y: w.topY - 0.1, z: w.z + lipOut },
    { y: w.bottomY + 0.01, z: w.z + lipOut },
  ];
  const s: number[] = [0];
  for (let r = 1; r < rows.length; r++) s.push(s[r - 1] + Math.hypot(rows[r].y - rows[r - 1].y, rows[r].z - rows[r - 1].z));
  const total = s[s.length - 1];
  const width = w.maxX - w.minX;
  const b = new GeoBuilder();
  for (let r = 0; r < rows.length - 1; r++) {
    const a = rows[r];
    const c = rows[r + 1];
    const va = (total - s[r]) / WATERFALL_UV_LENGTH;
    const vc = (total - s[r + 1]) / WATERFALL_UV_LENGTH;
    b.quad(v3(w.minX, c.y, c.z), v3(w.maxX, c.y, c.z), v3(w.maxX, a.y, a.z), v3(w.minX, a.y, a.z), [
      0, vc, width, vc, width, va, 0, va,
    ]);
  }
  return b.build();
}
