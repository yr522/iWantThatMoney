import {
  AIMED_LANE_HALF_Z,
  aimedGroundPoint,
  aimedOffset,
  GROUND_DEPTH_RATIO,
  groundCircle,
  isTargetInAimedHitbox25D,
  isTargetInHitbox25D,
  type ClassSkillDef,
  type GroundAim,
  type SkillHitbox25D,
} from '@moratorium/shared';

/**
 * Where an aimed skill lands on the floor: what the player is shown while holding the key, and whom it would hit.
 * The rules mirror `castSkill` with a free aim, so the two must change together (test/skillAim.test.ts compares them).
 */

interface GroundPoint {
  x: number;
  y: number;
}

export interface SkillAimArea {
  /** 'box' points along `aim`; 'circle' is round on the 3D floor */
  shape: 'box' | 'circle';
  center: GroundPoint;
  aim: GroundAim;
  /** half length along the aim (or the radius) and half width across it, both in X px */
  halfLength: number;
  halfWidth: number;
  /** how far from the caster a placed or targeted skill can go */
  reach?: number;
  hits(target: GroundPoint & { bodyRadius: number }): boolean;
}

export interface SkillAimInput {
  caster: GroundPoint;
  aim: GroundAim;
  /** where an `aimMode: 'place'` skill would land */
  place?: GroundPoint;
  shotRadius: number;
}

const BURST_AHEAD = 115;
const PULL_BOX: SkillHitbox25D = { shape: 'box', rangeX: 0, minX: -20, halfZ: 95 };
const SHOT_START = 30;
/** how far before and behind itself a wide shot strikes */
export const WIDE_SHOT_HALF_LENGTH = 24;

/** Skills whose direction or place the player picks. The others (heal, shield, counter, self zone, movement) fire on press. */
export function isAimedSkill(def: ClassSkillDef): boolean {
  // a circle around the caster has no direction (해돋이)
  if (def.hitbox?.shape === 'ellipse' && !def.hitbox.offsetX && !def.aimMode) return false;
  switch (def.kind) {
    case 'projectile':
    case 'burst_aoe':
    case 'nova':
    case 'channel':
    case 'pull':
      return true;
    case 'zone':
      return def.aimMode === 'place';
    default:
      return false;
  }
}

function circle(center: GroundPoint, radius: number, aim: GroundAim): SkillAimArea {
  return {
    shape: 'circle',
    center,
    aim,
    halfLength: radius,
    halfWidth: radius,
    hits: (t) => Math.hypot(t.x - center.x, (t.y - center.y) * GROUND_DEPTH_RATIO) <= radius + t.bodyRadius,
  };
}

function box(from: GroundPoint, aim: GroundAim, hitbox: SkillHitbox25D, hits: SkillAimArea['hits'], reach?: number): SkillAimArea {
  const minX = hitbox.minX ?? -24;
  return {
    shape: 'box',
    center: aimedGroundPoint(from, aim, (minX + hitbox.rangeX) / 2),
    aim,
    halfLength: (hitbox.rangeX - minX) / 2,
    halfWidth: (hitbox.halfZ === 'ignore' ? AIMED_LANE_HALF_Z : hitbox.halfZ) * GROUND_DEPTH_RATIO,
    reach,
    hits,
  };
}

export function skillAimArea(def: ClassSkillDef, { caster, aim, place = caster, shotRadius }: SkillAimInput): SkillAimArea | null {
  if (!isAimedSkill(def)) return null;
  if (def.aimMode === 'place') {
    const radius = def.fx?.zone?.radius ?? def.placeRadius ?? 0;
    const round = groundCircle(radius);
    return { ...circle(place, radius, aim), reach: def.range, hits: (t) => isTargetInHitbox25D(place, 1, round, t, t.bodyRadius) };
  }
  if (def.kind === 'projectile') {
    const reach = def.hitbox?.rangeX ?? def.range;
    const wide = def.fx?.projectiles?.halfWidth;
    const radius = wide ?? def.fx?.projectiles?.radius ?? shotRadius;
    const lane: SkillHitbox25D = { shape: 'box', minX: 0, rangeX: reach, halfZ: radius / GROUND_DEPTH_RATIO };
    return box(caster, aim, lane, (t) => {
      const { along, side } = aimedOffset(caster, aim, t);
      const past = along - Math.max(SHOT_START, Math.min(reach, along));
      if (wide) return Math.abs(past) <= WIDE_SHOT_HALF_LENGTH + t.bodyRadius && Math.abs(side) <= wide + t.bodyRadius;
      return Math.hypot(past, side) <= radius + t.bodyRadius;
    });
  }
  if (def.kind === 'pull') {
    const hitbox = { ...PULL_BOX, rangeX: def.range };
    return box(caster, aim, hitbox, (t) => isTargetInAimedHitbox25D(caster, aim, hitbox, t));
  }
  const { hitbox } = def;
  if (hitbox) {
    return box(caster, aim, hitbox, (t) => isTargetInAimedHitbox25D(caster, aim, hitbox, t, t.bodyRadius), def.aimMode && def.range);
  }
  return circle(aimedGroundPoint(caster, aim, BURST_AHEAD), def.range, aim);
}
