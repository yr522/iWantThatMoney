import type { ClassSkillDef, SkillHitbox25D } from '@moratorium/shared';
import type { DawnStage } from './dawnGauge';

/**
 * 기사 (노전직) remake skills, 3D practice room only for now. All names and numbers are drafts
 * (docs/temp-four-class-remake.md). The legacy `knight_*` skills stay as they are for hunt and raid.
 */

const NEVER_AUTO = { when: 'never', priority: 0 } as const;

export interface KnightSwing {
  powerMultiplier: number;
  /** from the press to the hit */
  hitDelaySec: number;
  /** until the next swing */
  cooldownSec: number;
  hitbox: SkillHitbox25D;
}

/** Left click: two quick cuts, then a heavy downward one that fills the gauge when it lands. */
export const KNIGHT_COMBO: readonly KnightSwing[] = [
  { powerMultiplier: 1.2, hitDelaySec: 0.07, cooldownSec: 0.34, hitbox: { shape: 'box', rangeX: 150, minX: -20, halfZ: 64 } },
  { powerMultiplier: 1.2, hitDelaySec: 0.07, cooldownSec: 0.34, hitbox: { shape: 'box', rangeX: 150, minX: -20, halfZ: 64 } },
  { powerMultiplier: 2.0, hitDelaySec: 0.16, cooldownSec: 0.8, hitbox: { shape: 'box', rangeX: 172, minX: -10, halfZ: 48 } },
];
/** Without a swing for this long, the combo starts over. */
export const KNIGHT_COMBO_RESET_SEC = 0.8;

export const KNIGHT_GAUGE_GAIN = { finisher: 5, skill: 5, parry: 20 } as const;

/** Stands for the left click where a skill is asked for (its range decides how far the lock-on reaches). */
export const KNIGHT_BASIC: ClassSkillDef = {
  id: 'knight_combo',
  name: '검격 3연타',
  description: '두 번 빠르게 베고 세 번째에 묵직하게 내려벱니다(×1.2 / ×1.2 / ×2.0). 세 번째가 적중하면 여명 게이지가 찹니다.',
  mpCost: 0,
  cooldownSec: KNIGHT_COMBO[0].cooldownSec,
  powerMultiplier: KNIGHT_COMBO[0].powerMultiplier,
  range: 140,
  kind: 'melee_aoe',
  color: '#F7B439',
  slotType: 'normal',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  hitbox: KNIGHT_COMBO[0].hitbox,
};

export const KNIGHT_FIRST_LIGHT: ClassSkillDef = {
  id: 'knight_first_light',
  name: '첫빛 베기',
  description: '앞을 넓게 쓸어 베어 피해를 줍니다(×2.4). 쓰면 여명 게이지가 찹니다.',
  mpCost: 14,
  cooldownSec: 7,
  powerMultiplier: 2.4,
  range: 195,
  kind: 'burst_aoe',
  color: '#F7B439',
  slotType: 'normal',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  hitbox: { shape: 'box', rangeX: 195, minX: -20, halfZ: 98 },
};

/** How long the shield is up; a hit in that time is parried. */
export const KNIGHT_PARRY_WINDOW_SEC = 0.5;
export const KNIGHT_PARRY_STUN_SEC = 1.2;
/** A parry that worked takes this much off its own cooldown, once per cast. */
export const KNIGHT_PARRY_REFUND_SEC = 8;

export const KNIGHT_PARRY: ClassSkillDef = {
  id: 'knight_parry',
  name: '패링',
  description: '0.5초간 방패를 세웁니다. 그 사이 들어온 공격을 튕겨내 피해를 받지 않고, 공격한 적에게 ×2.4 피해와 기절 1.2초를 줍니다. 성공하면 여명 게이지가 크게 차고 패링의 재사용 대기시간이 8초 줄어듭니다.',
  mpCost: 10,
  cooldownSec: 25,
  powerMultiplier: 2.4,
  range: 120,
  kind: 'counter',
  color: '#FFE3A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  fx: { counterWindowSec: KNIGHT_PARRY_WINDOW_SEC, cc: { type: 'stun', sec: KNIGHT_PARRY_STUN_SEC } },
};

export const KNIGHT_SLIDE_SEC = 0.36;

export const KNIGHT_SLIDE: ClassSkillDef = {
  id: 'knight_slide',
  name: '슬라이딩',
  description: '이동하는 방향으로 바닥을 미끄러집니다. 미끄러지는 동안 공격을 받지 않습니다. 쓰면 여명 게이지가 찹니다.',
  mpCost: 8,
  cooldownSec: 5,
  powerMultiplier: 0,
  range: 0,
  kind: 'reposition',
  color: '#FFE3A3',
  slotType: 'normal',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  fx: { move: { dist: 215, dir: 'forward', invulnSec: KNIGHT_SLIDE_SEC } },
};

export const KNIGHT_HORIZON: ClassSkillDef = {
  id: 'knight_horizon',
  name: '지평선 가르기',
  description: '모은 여명 게이지를 써서 앞으로 길게 가릅니다. 월야면 ×2.0, 여명이면 더 길고 넓게 솟구친 빛이 세 번 연달아 터져 모두 ×5.0 피해를 줍니다.',
  mpCost: 18,
  cooldownSec: 20,
  powerMultiplier: 2.0,
  range: 270,
  kind: 'burst_aoe',
  color: '#5F93FF',
  slotType: 'normal',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  hitbox: { shape: 'box', rangeX: 270, minX: 0, halfZ: 38 },
};

const HORIZON_DAWN: ClassSkillDef = {
  ...KNIGHT_HORIZON,
  powerMultiplier: 5.0,
  range: 390,
  color: '#FF9D66',
  hitbox: { shape: 'box', rangeX: 390, minX: 0, halfZ: 60 },
};

/** 지평선 가르기 as it would go off with this much gauge. */
export function horizonAt(stage: DawnStage): ClassSkillDef {
  return stage === 2 ? HORIZON_DAWN : KNIGHT_HORIZON;
}

export const KNIGHT_SUNRISE_RADIUS = 240;

export const KNIGHT_SUNRISE: ClassSkillDef = {
  id: 'knight_sunrise',
  name: '해돋이',
  description: '주변을 밤으로 덮고 해를 띄웁니다. 해가 뜨는 동안 다섯 번(각 ×0.5), 다 뜬 뒤 크게 한 번(×4.5) 피해를 줍니다. 여명 게이지가 가득 차고 지평선 가르기를 바로 다시 쓸 수 있습니다.',
  mpCost: 38,
  cooldownSec: 60,
  powerMultiplier: 4.5,
  range: KNIGHT_SUNRISE_RADIUS,
  kind: 'nova',
  color: '#FFB35C',
  slotType: 'ultimate',
  unlockLevel: 1,
  ai: NEVER_AUTO,
  hitbox: { shape: 'ellipse', rangeX: KNIGHT_SUNRISE_RADIUS, halfZ: KNIGHT_SUNRISE_RADIUS / 1.35, offsetX: 0 },
};

/** From the cast to the blow; the effects keep the same time. */
export const FIRST_LIGHT_HIT_SEC = 0.12;
export const HORIZON_CUT_SEC = 0.1;
/** At 여명 the light leaps up once and then goes off in three blasts on each other's heels, which share the damage. */
export const HORIZON_RISE_SEC = 0.2;
export const HORIZON_BURSTS = [
  { at: 0.44, share: 0.3 },
  { at: 0.54, share: 0.3 },
  { at: 0.68, share: 0.4 },
] as const;
export const HORIZON_DAWN_SEC = 1.5;

/**
 * 해돋이 from the cast, in seconds. The sun climbs from `rise` to `full` and strikes on the way at even steps; it hangs there
 * for a moment before the great blow. The knight stands still only for `root`, while night falls, and is free after that; sun
 * and blows stay where they were called. `safe`: how long the knight cannot be hurt.
 */
export const SUNRISE = { root: 0.45, safe: 1.15, rise: 0.45, full: 2.95, strike: 3.45, beats: 5, firstBeat: 0.85, beatEvery: 0.5, beatPower: 0.5 } as const;
export const sunriseBeatAt = (i: number) => SUNRISE.firstBeat + i * SUNRISE.beatEvery;

/** By practice key slot: A S R Space D F (with the mouse Q E C Space F R). */
export const KNIGHT_SLOT_SKILLS: readonly (ClassSkillDef | null)[] = [
  KNIGHT_FIRST_LIGHT,
  KNIGHT_HORIZON,
  KNIGHT_SUNRISE,
  KNIGHT_SLIDE,
  KNIGHT_PARRY,
  null,
];
