import type { ClassSkillDef } from '@moratorium/shared';

/** The effect keeps the same time. */
export const ARCHER_VOLLEY = { count: 5, windupSec: 0.14, staggerSec: 0.09 };

/** 궁수 E: five arrows of light, one after another. Numbers are provisional. */
export const ARCHER_VOLLEY_SKILL: ClassSkillDef = {
  id: 'archer_volley',
  name: '빛 화살 연사',
  description: '빛 화살 5발을 빠르게 이어 쏩니다(총 ×2.6). 화살은 처음 맞은 적에게서 멈춥니다.',
  mpCost: 18,
  cooldownSec: 5.5,
  powerMultiplier: 2.6,
  range: 400,
  kind: 'projectile',
  color: '#FFC9A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'always', priority: 4 },
  hitbox: { shape: 'box', rangeX: 400, minX: 0, halfZ: 52 },
  fx: { projectiles: { ...ARCHER_VOLLEY, splitTotal: true, speed: 1100, halfZ: 52 }, vfxId: 'archer_volley' },
};
