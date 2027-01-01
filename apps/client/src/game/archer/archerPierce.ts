import { GROUND_DEPTH_RATIO, type ClassSkillDef } from '@moratorium/shared';

/**
 * 궁수 C: a great winged bow of light appears before the archer, its string is drawn by itself, and one large golden arrow goes
 * through everyone on its way. Every number is provisional.
 */
export const PIERCE = {
  /** from the press until the arrow is loose */
  drawSec: 0.9,
  speed: 1500,
  range: 960,
  /** it strikes this far to either side of its line, on the floor */
  halfWidth: 80,
};

export const ARCHER_PIERCE_SKILL: ClassSkillDef = {
  id: 'archer_heart_pierce',
  name: '심장 관통',
  description: '빛의 날개 활이 나타나 시위가 당겨집니다. 커다란 금빛 화살 한 발이 지나는 길의 모든 적을 꿰뚫습니다(×6). 화살이 떠날 때까지 움직일 수 없습니다.',
  mpCost: 34,
  cooldownSec: 60,
  powerMultiplier: 6,
  range: PIERCE.range,
  kind: 'projectile',
  color: '#FFD27A',
  slotType: 'ultimate',
  unlockLevel: 1,
  ai: { when: 'always', priority: 9 },
  hitbox: { shape: 'box', rangeX: PIERCE.range, minX: 0, halfZ: PIERCE.halfWidth / GROUND_DEPTH_RATIO },
  fx: {
    projectiles: { count: 1, speed: PIERCE.speed, halfWidth: PIERCE.halfWidth, windupSec: PIERCE.drawSec, pierce: true, shake: 0.3 },
    rootSec: PIERCE.drawSec + 0.1,
    vfxId: 'archer_pierce',
  },
};
