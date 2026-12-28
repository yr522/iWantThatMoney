/** Geometry of the waterfall sheets. */
import * as THREE from 'three';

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
 * `forward` pushes the drop toward the viewer (south) for a highlight layer drawn just in front of the main sheet.
 */
export function buildWaterfallGeometry(w: WaterfallSpec, forward = 0): THREE.BufferGeometry {
  const lipOut = 0.2 + forward;
  const rows = [
    { y: w.topY + 0.012, z: w.z - 0.06 + forward * 0.5 },
    { y: w.topY - 0.1, z: w.z + lipOut },
    { y: w.bottomY + 0.01, z: w.z + lipOut },
  ];
  const s: number[] = [0];
  for (let r = 1; r < rows.length; r++) s.push(s[r - 1] + Math.hypot(rows[r].y - rows[r - 1].y, rows[r].z - rows[r - 1].z));
  const total = s[s.length - 1];
  const width = w.maxX - w.minX;
  const pos: number[] = [];
  const uv: number[] = [];
  for (let r = 0; r < rows.length - 1; r++) {
    const a = rows[r];
    const c = rows[r + 1];
    const va = (total - s[r]) / WATERFALL_UV_LENGTH;
    const vc = (total - s[r + 1]) / WATERFALL_UV_LENGTH;
    // Two triangles per band: lower left, lower right, upper right / lower left, upper right, upper left.
    for (const [x, row, u, v] of [[w.minX, c, 0, vc], [w.maxX, c, width, vc], [w.maxX, a, width, va], [w.minX, c, 0, vc], [w.maxX, a, width, va], [w.minX, a, 0, va]] as const) {
      pos.push(x, row.y, row.z);
      uv.push(u, v);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}
