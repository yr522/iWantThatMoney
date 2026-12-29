import { STARTER_CLASSES, type ClassSkillDef, type StarterClassId } from '@moratorium/shared';

/** How far the left click reaches, in place of the skill's own range: the priest farthest, witch and cupid alike. */
const BASIC_RANGE: Partial<Record<StarterClassId, number>> = { healer: 440, mage: 400, archer: 400 };

/** The left click of the new controls: the class's first skill with its own reach, and a volley merged into one shot. */
export function basicAttackDef(classId: StarterClassId): ClassSkillDef {
  const def = STARTER_CLASSES[classId].skills[0];
  const range = BASIC_RANGE[classId] ?? def.range;
  const basic: ClassSkillDef = { ...def, range, hitbox: def.hitbox && { ...def.hitbox, rangeX: range } };
  const volley = def.fx?.projectiles;
  if (!volley) return basic;
  const { markOnMultiHit } = volley;
  return {
    ...basic,
    // the one shot carries what the whole volley dealt
    powerMultiplier: volley.splitTotal ? def.powerMultiplier : def.powerMultiplier * volley.count,
    fx: {
      ...def.fx,
      projectiles: {
        ...volley,
        count: 1,
        // it can no longer hit a second time, so what came with the later hits comes with this one
        markOnMultiHit: markOnMultiHit && { ...markOnMultiHit, atHits: [1] },
      },
    },
  };
}
