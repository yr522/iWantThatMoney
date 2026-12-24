/**
 * 2.5D skill hitboxes (belt-scroll ground plane): X = along the road (facing-relative), Z = ground depth,
 * stored as world Y. Pure geometry shared by the dungeon, the boss raid and tests.
 *
 * `bodyRadius` widens the box by the target's body so large targets (bosses, seals) are hit fairly when only the
 * edge of their body overlaps. Depth uses 70 % of the radius, matching the ground squash of every other AoE.
 */
export interface SkillHitbox25D {
  shape: 'box' | 'ellipse' | 'lane';
  /** forward X reach for 'box' / 'lane'; X radius for 'ellipse' */
  rangeX: number;
  /** rear grace for 'box' / 'lane' (negative = behind the caster), default -24 */
  minX?: number;
  /** ground-depth half width in px, or 'ignore' to hit the whole lane depth */
  halfZ: number | 'ignore';
  /** forward offset of the centre for 'ellipse' */
  offsetX?: number;
}

export const HITBOX_DEFAULT_MIN_X = -24;
/** Share of the body radius added to the depth check (ground plane squash). */
export const HITBOX_BODY_Z_RATIO = 0.7;

export function isTargetInHitbox25D(
  origin: { x: number; y: number },
  facing: 1 | -1,
  box: SkillHitbox25D,
  target: { x: number; y: number },
  bodyRadius = 0,
): boolean {
  const bodyZ = bodyRadius * HITBOX_BODY_Z_RATIO;
  if (box.shape === 'ellipse') {
    const cx = origin.x + facing * (box.offsetX ?? 0);
    if (box.halfZ === 'ignore') return Math.abs(target.x - cx) <= box.rangeX + bodyRadius;
    const nx = (target.x - cx) / Math.max(1e-6, box.rangeX + bodyRadius);
    const nz = (target.y - origin.y) / Math.max(1e-6, box.halfZ + bodyZ);
    return nx * nx + nz * nz <= 1;
  }
  const dx = (target.x - origin.x) * facing;
  if (dx < (box.minX ?? HITBOX_DEFAULT_MIN_X) - bodyRadius || dx > box.rangeX + bodyRadius) return false;
  if (box.halfZ === 'ignore') return true;
  return Math.abs(target.y - origin.y) <= box.halfZ + bodyZ;
}
