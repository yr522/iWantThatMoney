import type { ClassSkillDef, StarterClassId } from '@moratorium/shared';
import { KNIGHT_SLOT_SKILLS } from './knight/knightSkills';

/**
 * 4-class base (노전직) remake skills introduced during `work/four-class-remake`.
 * Kept separate from legacy `STARTER_CLASSES[*].skills` so existing class kits and tests remain intact
 * while new remake skills occupy empty practice slots (e.g. Q).
 */

export const MAGE_POTION_TOSS_SKILL: ClassSkillDef = {
  id: 'mage_potion_toss',
  name: '시약 투척',
  description:
    '작은 마법 물약병을 포물선으로 던집니다. 착탄 즉시 반짝이는 실험실 연기가 중간 범위로 뭉게뭉게 솟아오르며(×1.55), 같은 색 계열의 약병 물 웅덩이가 바닥에 고입니다.',
  mpCost: 16,
  cooldownSec: 5.0,
  powerMultiplier: 1.55,
  range: 340,
  kind: 'burst_aoe',
  color: '#C084FC',
  slotType: 'normal',
  unlockLevel: 1,
  aimMode: 'place',
  placeRadius: 110,
  ai: { when: 'always', priority: 3 },
  hitbox: { shape: 'ellipse', offsetX: 170, rangeX: 110, halfZ: 82 },
  fx: {
    lob: {
      arcHeight: 128,
      speed: 740,
      minSec: 0.34,
      maxSec: 0.54,
      colorVariants: 3,
    },
    zone: {
      sec: 3.6,
      radius: 110,
      at: 'front',
      frontOffset: 170,
      tickSec: 0.9,
      tickMult: 0.22,
    },
    vfxId: 'mage_potion_toss',
  },
};

const REMAKE_SKILLS_BY_CLASS: Partial<Record<StarterClassId, readonly ClassSkillDef[]>> = {
  mage: [MAGE_POTION_TOSS_SKILL],
  knight: KNIGHT_SLOT_SKILLS.filter((s) => s !== null),
};

/** Optional remake skill assigned to a 3D practice room slot (0 = Q, 5 = R). */
export function remakePracticeSlotSkill(classId: StarterClassId, slotIndex: number): ClassSkillDef | null {
  if (classId === 'mage' && slotIndex === 0) return MAGE_POTION_TOSS_SKILL;
  if (classId === 'knight') return KNIGHT_SLOT_SKILLS[slotIndex] ?? null;
  return null;
}

/** Lookup for remake skills not yet merged into `STARTER_CLASSES`. */
export function getRemakeSkillDef(classId: StarterClassId, skillId: string | null | undefined): ClassSkillDef | null {
  if (!skillId) return null;
  return REMAKE_SKILLS_BY_CLASS[classId]?.find((s) => s.id === skillId) ?? null;
}
