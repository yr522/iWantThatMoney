import type { ClassSkillDef, StarterClassId } from '@moratorium/shared';
import { ARCHER_CHARM } from './archer/archerCharm';
import { ARCHER_LEAP, ARCHER_SLIDE } from './archer/archerMove';
import { ARCHER_PIERCE_SKILL } from './archer/archerPierce';
import { ARCHER_RAIN_SKILL } from './archer/archerRain';
import { ARCHER_VOLLEY_SKILL } from './archer/archerVolley';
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
  cooldownSec: 25,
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

/** The star is drawn first; its first hit lands with the outpour. The effect keeps the same time. */
export const STAR_SCRAWL_POUR_SEC = 1.06;
/** It pours at most this long while the key stays down. */
export const STAR_SCRAWL_HOLD_SEC = 4;

export const MAGE_STAR_SCRAWL_SKILL: ClassSkillDef = {
  id: 'mage_star_scrawl',
  name: '별 마법',
  description:
    '바라보는 방향에 마법진을 띄우고 분필로 별을 그립니다. 다 그리면 별과 나비와 빛줄기가 뒤섞여 앞으로 쏟아져 6번 피해를 줍니다(총 ×2.0). 꾹 누르고 있으면 최대 4초까지 계속 쏟아집니다(0.2초마다 ×0.12).',
  mpCost: 22,
  cooldownSec: 20,
  powerMultiplier: 2.0,
  range: 260,
  kind: 'burst_aoe',
  color: '#C084FC',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'always', priority: 3 },
  // as long as 나비 떼 습격, which it replaces; as wide as the magic circle, whose size follows from this
  hitbox: { shape: 'box', rangeX: 260, minX: -24, halfZ: 52 },
  fx: {
    multiHit: { hits: 6, intervalSec: 0.1, startSec: STAR_SCRAWL_POUR_SEC, hold: { maxSec: STAR_SCRAWL_HOLD_SEC, intervalSec: 0.2, mult: 0.12 } },
    vfxId: 'mage_star_scrawl',
  },
};

const GIANT_BALL_SPEED = 90;
const GIANT_BALL_SEC = 3;
export const GIANT_BALL_BURST_RADIUS = 95;
/** The basic attack's ball, three times as large. */
export const GIANT_BALL_SCALE = 3;

export const MAGE_GIANT_BALL_SKILL: ClassSkillDef = {
  id: 'mage_giant_ball',
  name: '거대 매직 볼',
  description:
    '커다란 매직 볼이 바라보는 방향으로 3초 동안 천천히 나아갑니다. 닿아 있는 모든 적을 0.5초마다 때리고(×0.35) 맞혀도 사라지지 않으며, 시간이 다 되면 터져 주변에 피해를 줍니다(×0.7).',
  mpCost: 24,
  cooldownSec: 10,
  powerMultiplier: 0.35,
  // it starts 30 ahead of her
  range: 30 + GIANT_BALL_SPEED * GIANT_BALL_SEC,
  kind: 'projectile',
  color: '#A855F7',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'always', priority: 3 },
  fx: {
    projectiles: { count: 1, speed: GIANT_BALL_SPEED, pierce: true, radius: 15 * GIANT_BALL_SCALE, rehitSec: 0.5, burst: { radius: GIANT_BALL_BURST_RADIUS, mult: 0.7 } },
    vfxId: 'mage_giant_ball',
  },
};

/** Moments of 스테인드글라스의 개화: it has lit up, the pillars swell, it cracks, it starts to fade. */
export const ROSE_WINDOW_SEC = { built: 0.6, swell: 2.1, crack: 6.35, shatter: 6.85 };

export const MAGE_ROSE_CATHEDRAL_SKILL: ClassSkillDef = {
  id: 'mage_rose_cathedral',
  name: '스테인드글라스의 개화',
  description:
    '바닥에 꽃 모양 스테인드글라스가 나타납니다. 꽃잎마다 빛 기둥이 솟아 함께 돌며 범위 안의 적을 공격하고(×0.2씩 4번), 잠시 뒤 기둥이 굵어지며 4초 동안 더 세게 공격합니다(×0.35씩 8번). 총 ×3.60.',
  mpCost: 38,
  cooldownSec: 60,
  powerMultiplier: 3.6,
  range: 320,
  kind: 'zone',
  color: '#60A5FA',
  slotType: 'ultimate',
  unlockLevel: 1,
  aimMode: 'place',
  ai: { when: 'always', priority: 9 },
  hitbox: { shape: 'ellipse', offsetX: 170, rangeX: 185, halfZ: 137 },
  fx: {
    zone: {
      sec: ROSE_WINDOW_SEC.shatter,
      radius: 185,
      at: 'front',
      frontOffset: 170,
      strikes: [
        { at: 0.7, mult: 0.2, shake: 0.08 },
        { at: 1.05, mult: 0.2 },
        { at: 1.4, mult: 0.2 },
        { at: 1.75, mult: 0.2 },
        { at: 2.2, mult: 0.35, shake: 0.18 },
        { at: 2.7, mult: 0.35 },
        { at: 3.2, mult: 0.35 },
        { at: 3.7, mult: 0.35 },
        { at: 4.2, mult: 0.35 },
        { at: 4.7, mult: 0.35 },
        { at: 5.2, mult: 0.35 },
        { at: 5.7, mult: 0.35 },
      ],
    },
    vfxId: 'mage_rose_cathedral',
  },
};

/** The spirit hand rises first; the hit lands as it rakes past the front. The effect keeps the same time. */
export const SPIRIT_REND_HIT_SEC = 0.37;

export const PRIEST_SPIRIT_REND_SKILL: ClassSkillDef = {
  id: 'priest_spirit_rend',
  name: '사령 할퀴기',
  description: '손목부터 붕대가 풀린 사령의 손이 떠올라 바로 앞의 좁은 범위를 한 번 할큅니다(×1.3). 저울이 악령 쪽으로 기웁니다.',
  mpCost: 12,
  cooldownSec: 10,
  powerMultiplier: 1.3,
  range: 135,
  kind: 'burst_aoe',
  color: '#34D399',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'always', priority: 3 },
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
  ai: { when: 'incomingHit', value: 0.6, priority: 3 },
  fx: { move: { dist: 140, dir: 'awayFromNearest', invulnSec: 0.25 }, vfxId: 'priest_light_step' },
};

const REMAKE_SKILLS_BY_CLASS: Partial<Record<StarterClassId, readonly ClassSkillDef[]>> = {
  mage: [MAGE_POTION_TOSS_SKILL, MAGE_STAR_SCRAWL_SKILL, MAGE_ROSE_CATHEDRAL_SKILL, MAGE_GIANT_BALL_SKILL],
  healer: [PRIEST_SPIRIT_REND_SKILL, PRIEST_PRAYER_SKILL, PRIEST_SOUL_JUDGMENT_SKILL, PRIEST_HOLY_GROUND_SKILL, PRIEST_LIGHT_STEP_SKILL],
  archer: [ARCHER_CHARM, ARCHER_VOLLEY_SKILL, ARCHER_PIERCE_SKILL, ARCHER_RAIN_SKILL, ARCHER_SLIDE, ARCHER_LEAP],
  knight: KNIGHT_SLOT_SKILLS.filter((s) => s !== null),
};

/** Cooldowns in the practice room of skills it shares with hunt and raid, which keep their own. */
const PRACTICE_COOLDOWN_SEC: Readonly<Record<string, number>> = {
  healer_w: 20, // 악령의 손아귀
  mage_a: 5, // 나비 흩어짐
};

export function practiceCooldownSec(def: ClassSkillDef): number {
  return PRACTICE_COOLDOWN_SEC[def.id] ?? def.cooldownSec;
}

/** Optional remake skill assigned to a 3D practice room slot (0 = Q, 1 = E, 2 = C ultimate, 3 = Space, 4 = F, 5 = R). */
export function remakePracticeSlotSkill(classId: StarterClassId, slotIndex: number): ClassSkillDef | null {
  if (classId === 'mage' && slotIndex === 0) return MAGE_POTION_TOSS_SKILL;
  if (classId === 'mage' && slotIndex === 1) return MAGE_STAR_SCRAWL_SKILL;
  if (classId === 'mage' && slotIndex === 2) return MAGE_ROSE_CATHEDRAL_SKILL;
  if (classId === 'mage' && slotIndex === 4) return MAGE_GIANT_BALL_SKILL;
  if (classId === 'healer' && slotIndex === 0) return PRIEST_SPIRIT_REND_SKILL;
  if (classId === 'healer' && slotIndex === 3) return PRIEST_LIGHT_STEP_SKILL;
  if (classId === 'healer' && slotIndex === 4) return PRIEST_PRAYER_SKILL;
  if (classId === 'healer' && slotIndex === 2) return PRIEST_SOUL_JUDGMENT_SKILL;
  if (classId === 'healer' && slotIndex === 5) return PRIEST_HOLY_GROUND_SKILL;
  if (classId === 'archer' && slotIndex === 0) return ARCHER_CHARM;
  if (classId === 'archer' && slotIndex === 1) return ARCHER_VOLLEY_SKILL;
  if (classId === 'archer' && slotIndex === 2) return ARCHER_PIERCE_SKILL;
  if (classId === 'archer' && slotIndex === 4) return ARCHER_RAIN_SKILL;
  if (classId === 'archer' && slotIndex === 3) return ARCHER_SLIDE;
  if (classId === 'knight') return KNIGHT_SLOT_SKILLS[slotIndex] ?? null;
  return null;
}

/** Lookup for remake skills not yet merged into `STARTER_CLASSES`. */
export function getRemakeSkillDef(classId: StarterClassId, skillId: string | null | undefined): ClassSkillDef | null {
  if (!skillId) return null;
  return REMAKE_SKILLS_BY_CLASS[classId]?.find((s) => s.id === skillId) ?? null;
}
