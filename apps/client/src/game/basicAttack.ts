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
  const isMage = classId === 'mage';
  return {
    ...basic,
    ...(isMage ? { name: '매직 볼', description: '중력의 영향을 받지 않는 영롱한 마법 구체를 전방으로 날립니다.' } : {}),
    // the one shot carries what the whole volley dealt
    powerMultiplier: volley.splitTotal ? def.powerMultiplier : def.powerMultiplier * volley.count,
    fx: {
      ...def.fx,
      ...(isMage ? { vfxId: 'mage_magic_ball' as const } : {}),
      projectiles: {
        ...volley,
        count: 1,
        ...(isMage ? { speed: 520, pierce: false } : {}),
        // it can no longer hit a second time, so what came with the later hits comes with this one
        markOnMultiHit: markOnMultiHit && { ...markOnMultiHit, atHits: [1] },
      },
    },
  };
}
