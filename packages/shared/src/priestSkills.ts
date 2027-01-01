import type { ClassSkillDef } from './types.js';

/** 성직자's skills. All numbers are drafts. */

/** The spirit hand rises first; the hit lands as it rakes past the front. The effect keeps the same time. */
export const SPIRIT_REND_HIT_SEC = 0.37;

export const PRIEST_SPIRIT_REND_SKILL: ClassSkillDef = {
  id: 'priest_spirit_rend',
  name: '사령 할퀴기',
  description: '손목부터 붕대가 풀린 사령의 손이 떠올라 바로 앞의 좁은 범위를 한 번 할큅니다(×1.3). 저울이 악령 쪽으로 기웁니다.',
  mpCost: 12,
  cooldownSec: 7,
  powerMultiplier: 1.3,
  range: 135,
  kind: 'burst_aoe',
  color: '#34D399',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'enemiesNear', value: 1, priority: 3 },
  hitbox: { shape: 'box', rangeX: 135, minX: -10, halfZ: 62 },
  fx: {
    priestSchool: 'spirit',
    multiHit: { hits: 1, startSec: SPIRIT_REND_HIT_SEC },
    vfxId: 'priest_spirit_rend',
  },
};

export const PRIEST_PRAYER_SKILL: ClassSkillDef = {
  id: 'priest_prayer',
  name: '성서의 기도',
  description: '나를 포함해 파티에서 체력이 가장 낮은 한 명의 체력을 회복합니다(공격력의 60%, 소수점 올림). 저울이 성스러움 쪽으로 기웁니다.',
  mpCost: 14,
  cooldownSec: 8,
  powerMultiplier: 0.6,
  range: 240,
  kind: 'heal',
  color: '#E5D3A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'hpBelow', value: 0.8, priority: 3 },
  hitbox: { shape: 'lane', rangeX: 240, minX: -120, halfZ: 'ignore' },
  fx: { priestSchool: 'scripture', healsWeakest: true, healFromAtk: true, vfxId: 'priest_scripture' },
};

/** Moments of 영혼의 심판: the ground tears, the hand grabs it, the fist comes down, the cross lands. The effect keeps the same time. */
export const SOUL_JUDGMENT_SEC = { tear: 1.2, grab: 1.68, fist: 2.98, cross: 4.05 };

export const PRIEST_SOUL_JUDGMENT_SKILL: ClassSkillDef = {
  id: 'priest_soul_judgment',
  name: '영혼의 심판',
  description:
    '바닥이 눈처럼 찢어지고 거대한 사령의 손이 기어 나옵니다. 손은 틈의 가장자리를 붙잡고(×0.4) 주먹으로 내려친 뒤(×0.7), 떨어지는 날개 달린 십자가에 퇴마됩니다(×1.8). 총 ×2.9. 악령과 신성을 함께 써서 저울을 움직이지 않습니다.',
  mpCost: 38,
  cooldownSec: 60,
  powerMultiplier: 2.9,
  range: 300,
  kind: 'zone',
  color: '#C5A96A',
  slotType: 'ultimate',
  unlockLevel: 1,
  aimMode: 'place',
  ai: { when: 'always', priority: 9 },
  hitbox: { shape: 'ellipse', offsetX: 170, rangeX: 180, halfZ: 133 },
  fx: {
    priestSchool: 'hybrid',
    zone: {
      sec: 4.25,
      radius: 180,
      at: 'front',
      frontOffset: 170,
      strikes: [
        { at: SOUL_JUDGMENT_SEC.grab, mult: 0.4, shake: 0.14 },
        { at: SOUL_JUDGMENT_SEC.fist, mult: 0.7, shake: 0.22 },
        { at: SOUL_JUDGMENT_SEC.cross, mult: 1.8, shake: 0.36 },
      ],
    },
    vfxId: 'priest_soul_judgment',
  },
};

export const PRIEST_HOLY_GROUND_SKILL: ClassSkillDef = {
  id: 'priest_holy_ground',
  name: '빛의 성역',
  description: '발밑에 6초 동안 빛의 마법진을 내립니다. 그 위에 있는 나와 파티원은 1초마다 체력을 회복하고(공격력의 15%씩 6번, 소수점 올림), 위에 선 플레이어의 피해가 20% 늘어납니다. 저울이 성스러움 쪽으로 기웁니다.',
  mpCost: 22,
  cooldownSec: 25,
  powerMultiplier: 0,
  range: 150,
  kind: 'zone',
  color: '#E5D3A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'enemiesNear', value: 1, priority: 3 },
  fx: {
    priestSchool: 'scripture',
    zone: { sec: 6, radius: 150, at: 'self', atkMult: 1.2, healTick: { everySec: 1, mult: 0.15 } },
    vfxId: 'priest_holy_ground',
  },
};

/** The priest's Space: it only moves. Distance, invulnerability and MP are those of 붕대 결박, which it replaces. */
export const PRIEST_LIGHT_STEP_SKILL: ClassSkillDef = {
  id: 'priest_light_step',
  name: '빛의 발걸음',
  description: '빛이 되어 140만큼 순간이동합니다(무적 0.25초). 움직이는 방향으로 가고, 서 있으면 가장 가까운 적의 반대쪽으로 갑니다.',
  mpCost: 12,
  cooldownSec: 5,
  powerMultiplier: 0,
  range: 140,
  kind: 'reposition',
  color: '#E5D3A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'incomingHit', priority: 3 },
  fx: { move: { dist: 140, dir: 'awayFromNearest', invulnSec: 0.25 }, vfxId: 'priest_light_step' },
};

export const PRIEST_GRASP_SKILL: ClassSkillDef = {
  id: 'healer_w',
  aimMode: 'place',
  placeRadius: 135,
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'always', priority: 3 },
  name: '악령의 손아귀',
  description: '붕대 속 녹색 악령이 바닥에서 세 번 솟아오릅니다(총 ×1.7). 저울이 악령 쪽으로 기웁니다.',
  mpCost: 18,
  cooldownSec: 20,
  powerMultiplier: 1.7,
  range: 230,
  kind: 'burst_aoe',
  color: '#34D399',
  hitbox: { shape: 'box', rangeX: 230, minX: -24, halfZ: 85 },
  fx: {
    priestSchool: 'spirit',
    multiHit: { hits: 3, intervalSec: 0.11 },
    vfxId: 'priest_grasp',
  },
};

/** In the order of the keys A S R Space D F. */
export const PRIEST_SKILLS: ClassSkillDef[] = [PRIEST_SPIRIT_REND_SKILL, PRIEST_GRASP_SKILL, PRIEST_SOUL_JUDGMENT_SKILL, PRIEST_LIGHT_STEP_SKILL, PRIEST_HOLY_GROUND_SKILL, PRIEST_PRAYER_SKILL];
