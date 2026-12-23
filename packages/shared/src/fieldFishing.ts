/** Where a fishing line can land on a layout field: decided by the water grid itself, for the button and the cast alike. */

import { getFieldGroundY, type FieldMapDef } from './field25d.js';
import { CELL_SOLID, CELL_WATER, floorIndexAt } from './fieldLayout.js';

export interface CastSpot {
  x: number;
  z: number;
  waterY: number;
}

/** How far a cast from the button lands at most, and how far one aimed by a click does (metres). */
export const CAST_REACH = 4.6;
export const AIMED_CAST_REACH = 7;

/**
 * The spot a float lands on, or null when no water can be fished from here. Only open water about a step below the
 * player's feet counts (not a river on the hill above), and nothing may stand in the way. Without an aim the float
 * goes a rod's length away, on the camera's side if there is any; with one, as close to it as the line reaches.
 */
export function castSpot(map: FieldMapDef, x: number, z: number, aim?: { x: number; z: number }): CastSpot | null {
  const f = map.layout?.floors[floorIndexAt(map.layout, x, z)];
  if (!f) return null;
  const playerY = getFieldGroundY(map, x, z);
  const cell = (c: number, r: number) => (c >= 0 && r >= 0 && c < f.cols && r < f.rows ? r * f.cols + c : -1);
  const open = (c: number, r: number) => {
    const i = cell(c, r);
    return i >= 0 && f.kind[i] === CELL_WATER && !f.bridge[i];
  };
  const inTheWay = (tx: number, tz: number) => {
    const steps = Math.ceil(Math.hypot(tx - x, tz - z) / 0.1);
    for (let s = 1; s < steps; s++) {
      const px = x + ((tx - x) * s) / steps;
      const pz = z + ((tz - z) * s) / steps;
      if (f.kind[cell(Math.floor(px - f.minX), Math.floor(pz - f.minZ))] === CELL_SOLID || getFieldGroundY(map, px, pz) > playerY + 0.6) return true;
    }
    return false;
  };
  const reach = aim ? AIMED_CAST_REACH : CAST_REACH;
  let want = { x, z };
  if (aim) {
    const k = Math.min(1, (reach - 0.5) / Math.max(0.01, Math.hypot(aim.x - x, aim.z - z)));
    want = { x: x + (aim.x - x) * k, z: z + (aim.z - z) * k };
  }
  const c0 = Math.floor(x - f.minX);
  const r0 = Math.floor(z - f.minZ);
  const span = Math.ceil(reach);
  const found: (CastSpot & { score: number })[] = [];
  for (let r = r0 - span; r <= r0 + span; r++) {
    for (let c = c0 - span; c <= c0 + span; c++) {
      if (!open(c, r)) continue;
      const waterY = f.waterY[cell(c, r)];
      const spot = { x: f.minX + c + 0.5, z: f.minZ + r + 0.5, waterY };
      const d = Math.hypot(spot.x - x, spot.z - z);
      if (d > reach || playerY < waterY || playerY - waterY > 1) continue;
      // Away from banks and decks, where the float would be half hidden.
      const tight = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dc, dr]) => !open(c + dc, r + dr)).length;
      const off = aim ? Math.hypot(spot.x - want.x, spot.z - want.z) : Math.abs(d - 2.6) + (r < r0 ? 1.4 : 0);
      if (aim && off > 2.5) continue;
      found.push({ ...spot, score: off + tight * (aim ? 0.15 : 0.5) });
    }
  }
  found.sort((a, b) => a.score - b.score);
  const best = found.find((s) => !inTheWay(s.x, s.z));
  return best ? { x: best.x, z: best.z, waterY: best.waterY } : null;
}
