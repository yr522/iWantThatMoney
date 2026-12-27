import type { BufferGeometry } from 'three';
import { hash2 } from './fieldTiles';
import { dots } from './kitchenScene';

const palette = [
  '#512323', '#762d20', '#9b3820', '#bb4820', '#d86122', '#e9812c',
  '#f9a43a', '#ffc452', '#ffdd75', '#ffed96', '#fff6bf', '#fffde1',
];
const w = 128, h = 88, rx = 48, rz = 32;
const halfPi = Math.PI / 2;
export const scores = [-0.6, 0, 0.6];
export const scoreLength = 0.615, scoreSlant = 0.19;

/** Unroll the dome from the crown so the pixels never pinch at the top.
 * Both the loaf and the raised cuts sample the same glaze. */
export function crustUV(geo: BufferGeometry, i: number, x: number, y: number, z: number) {
  const r = Math.hypot(x, z);
  const k = r > 1e-6 ? Math.atan2(r, y) / (halfPi * r) : 0;
  geo.attributes.uv.setXY(i, 0.5 + x * k * rx / w, 0.5 - z * k * rz / h);
}

// Highlights follow the four plump ridges between the diagonal cuts.
const gleams = [
  [-0.94, 0.29, 0.21, 0.135], [-0.33, 0.37, 0.21, 0.155],
  [0.27, 0.38, 0.205, 0.135], [0.84, 0.27, 0.166, 0.11],
];

export function paintCrust() {
  return dots(w, h, (x, y) => {
    const u = (x + 0.5 - w / 2) / rx, v = (y + 0.5 - h / 2) / rz;
    const r = Math.hypot(u, v);
    if (r >= 1.26) return palette[0];
    const k = Math.sin(r * halfPi) / r;
    const px = u * k * 1.42, z = v * k * 0.9, height = Math.cos(r * halfPi);
    const t = z / scoreLength, across = px - t * scoreSlant;
    const grain = hash2(x, y, 134);
    const fleck = (hash2(x >> 1, y >> 1, 74) - 0.5) * 0.72
      + (hash2(Math.floor(x / 5), Math.floor(y / 3), 65) - 0.5) * 0.74
      + (grain - 0.5) * 0.36;
    let shade = 1.6 + 6.1 * height - px * 0.7 + fleck;
    if (height > 0.32) {
      for (const [cx, cz, width, depth] of gleams) {
        const dx = (across - cx) / width;
        const dz = (z - cz + 0.04 * dx * dx) / depth;
        const shine = Math.max(0, 1 - (dx * dx + dz * dz) * 0.52);
        shade += shine * 2.85;
        if (shine > 0.54 && grain > 0.84) shade = 11;
      }
      for (const center of scores) {
        const dx = across - center;
        const edge = Math.abs(dx) - 0.138 * (1 - t*t);
        if (edge < 0.085 && Math.abs(t) < 1.08) {
          // Toasted lip, darker inner fold, pale crumb with a ragged edge.
          if (edge < -0.043 + fleck * 0.032) shade = 8.7 - dx * 11 + fleck;
          else if (edge < 0.012) shade = (dx > 0 ? 2.6 : 4.8) + fleck;
          else shade -= (1 - edge / 0.085) * 2.5;
        }
      }
    }
    if (grain < 0.021) shade -= 1.15;
    return palette[Math.min(palette.length - 1, Math.max(0, Math.round(shade)))];
  });
}
