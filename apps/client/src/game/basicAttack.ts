import { STARTER_CLASSES, type ClassSkillDef, type StarterClassId } from '@moratorium/shared';

/** Shared by the basic attack's hit queue and the descending mesh. */
export const CROSS_IMPACT_SEC = 0.5;

/** 궁수: the light gathers on the bow this long before the arrow comes loose. The effect keeps the same time. */
export const ARCHER_RELEASE_SEC = 0.2;

/** How far the left click reaches, in place of the skill's own range: the priest farthest, witch and cupid alike. */
const BASIC_RANGE: Partial<Record<StarterClassId, number>> = { healer: 440, mage: 400, archer: 400 };

/** The left click of the new controls: the class's first skill with its own reach, and a volley merged into one shot. */
export function basicAttackDef(classId: StarterClassId): ClassSkillDef {
  const def = STARTER_CLASSES[classId].skills[0];
  const range = BASIC_RANGE[classId] ?? def.range;
  const basic: ClassSkillDef = { ...def, range, hitbox: def.hitbox && { ...def.hitbox, rangeX: range } };
  if (classId === 'healer') {
    return { ...basic, fx: { ...def.fx, vfxId: 'priest_cross' } };
  }
  const volley = def.fx?.projectiles;
  if (!volley) return basic;
  const { markOnMultiHit } = volley;
  const isMage = classId === 'mage';
  const isArcher = classId === 'archer';
  return {
    ...basic,
    ...(isMage ? { name: '매직 볼', description: '중력의 영향을 받지 않는 영롱한 마법 구체를 전방으로 날립니다.' } : {}),
    ...(isArcher ? { name: '빛 화살', description: '활에 모은 빛을 화살로 쏘아 보냅니다. 파동을 뚫고 나온 화살이 적에게 곧게 날아갑니다.', color: '#FFC9A3' } : {}),
    // the one shot carries what the whole volley dealt
    powerMultiplier: volley.splitTotal ? def.powerMultiplier : def.powerMultiplier * volley.count,
    fx: {
      ...def.fx,
      ...(isMage ? { vfxId: 'mage_magic_ball' as const } : {}),
      ...(isArcher ? { vfxId: 'archer_shot' as const } : {}),
      projectiles: {
        ...volley,
        count: 1,
        ...(isMage ? { speed: 440, pierce: false } : {}),
        // faster than the volley was, so that with the draw it arrives when that did
        ...(isArcher ? { speed: 1100, windupSec: ARCHER_RELEASE_SEC } : {}),
        // it can no longer hit a second time, so what came with the later hits comes with this one
        markOnMultiHit: markOnMultiHit && { ...markOnMultiHit, atHits: [1] },
      },
    },
  };
}
