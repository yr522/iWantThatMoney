import type { ClassSkillDef, SkillVfxId, StarterClassId } from '@moratorium/shared';
import { KNIGHT_BASIC, KNIGHT_COMBO, KNIGHT_COMBO_RESET_SEC } from './knight/knightSkills';

/** Shared by the basic attack's hit queue and the descending mesh. */
export const CROSS_IMPACT_SEC = 0.5;

/** 궁수: the light gathers on the bow this long before the arrow comes loose. The effect keeps the same time. */
export const ARCHER_RELEASE_SEC = 0.2;

/** A basic attack of the priest, falling or swung: it never moves the scale. */
export const isPriestBasic = (vfxId?: SkillVfxId): boolean => vfxId === 'priest_cross' || vfxId === 'priest_cross_swing';

const BASE: Pick<ClassSkillDef, 'mpCost' | 'cooldownSec' | 'slotType' | 'unlockLevel' | 'ai'> = {
  mpCost: 0, cooldownSec: 0, slotType: 'normal', unlockLevel: 1, ai: { when: 'never', priority: 0 },
};

const BASIC: Record<StarterClassId, ClassSkillDef> = {
  knight: KNIGHT_BASIC,
  healer: {
    ...BASE,
    id: 'healer_basic',
    name: '십자가 낙하',
    description: '가장 가까운 적의 머리 위로 십자가가 떨어집니다.',
    powerMultiplier: 1.4,
    range: 440,
    kind: 'burst_aoe',
    color: '#D4B475',
    hitbox: { shape: 'box', rangeX: 440, minX: 0, halfZ: 60 },
    fx: { priestSchool: 'scripture', targetNearest: { radius: 70, fallbackDist: 185 }, multiHit: { hits: 2, intervalSec: 0.14 }, vfxId: 'priest_cross' },
  },
  mage: {
    ...BASE,
    id: 'mage_basic',
    name: '매직 볼',
    description: '중력의 영향을 받지 않는 영롱한 마법 구체를 전방으로 날립니다.',
    powerMultiplier: 1.8,
    range: 400,
    kind: 'projectile',
    color: '#C084FC',
    hitbox: { shape: 'box', rangeX: 400, minX: 0, halfZ: 52 },
    fx: { projectiles: { count: 1, splitTotal: true, speed: 440, halfZ: 52, staggerSec: 0.08, pierce: false }, vfxId: 'mage_magic_ball' },
  },
  archer: {
    ...BASE,
    id: 'archer_basic',
    name: '빛 화살',
    description: '활에 모은 빛을 화살로 쏘아 보냅니다. 파동을 뚫고 나온 화살이 적에게 곧게 날아갑니다.',
    powerMultiplier: 1.8,
    range: 400,
    kind: 'projectile',
    color: '#FFC9A3',
    hitbox: { shape: 'box', rangeX: 400, minX: 0, halfZ: 52 },
    fx: { projectiles: { count: 1, splitTotal: true, speed: 1100, windupSec: ARCHER_RELEASE_SEC, halfZ: 52, staggerSec: 0.07 }, vfxId: 'archer_shot' },
  },
};

/** What the basic attack of a class does; the first blow where it has a combo. */
export const basicAttackDef = (classId: StarterClassId): ClassSkillDef => BASIC[classId];

/** 성직자, an enemy right in front: the cross is swung across the front instead of falling. `near`: how close counts. */
export const CROSS_SWING = { near: 80, reach: 130, fanDeg: 65, hitSec: 0.15 };

/** The same damage as the falling cross, in one blow. */
export function crossSwingDef(): ClassSkillDef {
  const basic = basicAttackDef('healer');
  return {
    ...basic,
    name: '십자가 휘두르기',
    description: '바로 앞의 적에게 십자가를 부채꼴로 휘두릅니다.',
    range: CROSS_SWING.reach,
    hitbox: { shape: 'box', rangeX: CROSS_SWING.reach, minX: 0, halfZ: CROSS_SWING.reach, fanDeg: CROSS_SWING.fanDeg },
    fx: { ...basic.fx, targetNearest: undefined, multiHit: { hits: 1, startSec: CROSS_SWING.hitSec }, vfxId: 'priest_cross_swing' },
  };
}

/** 궁수, last of the combo: the second arrow leaves this long after the first. */
export const ARCHER_DOUBLE_SEC = 0.06;

/** How many basic attacks make a combo; the last one is `basicFinisherDef`. The knight's combo is in the knight's kit. */
export const BASIC_COMBO_HITS: Partial<Record<StarterClassId, number>> = { mage: 3, archer: 4 };
/** Until the next attack: cupid keeps the knight's beat, the witch is a touch slower. The last one leaves the same pause as the knight's heavy cut. */
export const BASIC_COMBO_WAIT_SEC: Partial<Record<StarterClassId, { quick: number; last: number }>> = {
  archer: { quick: KNIGHT_COMBO[0].cooldownSec, last: KNIGHT_COMBO[2].cooldownSec },
  mage: { quick: 0.4, last: KNIGHT_COMBO[2].cooldownSec },
};
/** Without an attack for this long, the combo starts over, as the knight's does. */
export const BASIC_COMBO_RESET_SEC = KNIGHT_COMBO_RESET_SEC;
/** 마법사, last of the combo: how much bigger the orb is, to look at and to touch. */
export const SEEKER_BALL_SCALE = 1.2;

export function basicFinisherDef(classId: StarterClassId): ClassSkillDef | null {
  const basic = basicAttackDef(classId);
  const shots = basic.fx?.projectiles;
  if (!shots) return null;
  if (classId === 'mage') {
    return { ...basic, name: '유도 마법구', description: '가까운 적을 짧은 거리만 따라가다 사라지는 마법구를 날립니다.', fx: { ...basic.fx, vfxId: 'mage_seeker_ball' } };
  }
  if (classId !== 'archer') return null;
  return {
    ...basic,
    name: '빛 화살 2연발',
    description: '빛 화살 2발을 거의 동시에 쏩니다.',
    // each arrow is a whole one
    fx: { ...basic.fx, vfxId: 'archer_double', projectiles: { ...shots, count: 2, staggerSec: ARCHER_DOUBLE_SEC, splitTotal: false } },
  };
}

/** Counts the basic attacks of the witch and cupid. */
export class BasicCombo {
  private done = 0;
  private left = 0;

  constructor(private readonly hits: number) {}

  /** Call for each attack; true when it is the last of the combo. */
  next(): boolean {
    const last = this.done === this.hits - 1;
    this.done = last ? 0 : this.done + 1;
    this.left = BASIC_COMBO_RESET_SEC;
    return last;
  }

  tick(dt: number) {
    this.left -= dt;
    if (this.left <= 0) this.done = 0;
  }

  clear() {
    this.done = 0;
  }
}
