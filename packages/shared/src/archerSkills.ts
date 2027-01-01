import type { ClassSkillDef } from './types.js';
import { GROUND_DEPTH_RATIO } from './hitbox25d.js';

/** 궁수's skills. All numbers are drafts. */

/** The effect keeps the same time. */
export const ARCHER_VOLLEY = { count: 5, windupSec: 0.14, staggerSec: 0.09 };

/** 궁수 E: five arrows of light, one after another. Numbers are provisional. */
export const ARCHER_VOLLEY_SKILL: ClassSkillDef = {
  id: 'archer_volley',
  name: '빛 화살 연사',
  description: '빛 화살 5발을 빠르게 이어 쏩니다(총 ×2.6). 화살은 처음 맞은 적에게서 멈춥니다.',
  mpCost: 18,
  cooldownSec: 7,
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

export const RAIN = {
  /** from the press to the first arrows over the place */
  drawSec: 0.5,
  heldSec: 1.8,
  sec: 3,
  radius: 120,
  tickSec: 0.3,
  tickMult: 0.42,
};

export const ARCHER_RAIN_SKILL: ClassSkillDef = {
  id: 'archer_rain',
  name: '빛 화살비',
  description: `하늘로 화살을 쏘아 올립니다. 고른 자리에 ${RAIN.sec}초 동안 빛 화살이 쏟아집니다(${RAIN.tickSec}초마다 ×${RAIN.tickMult}, 총 ×${((RAIN.sec / RAIN.tickSec) * RAIN.tickMult).toFixed(1)}). 쏟아지기 시작하고 ${RAIN.heldSec}초가 지날 때까지 움직일 수 없습니다.`,
  mpCost: 22,
  cooldownSec: 20,
  powerMultiplier: 0,
  range: 380,
  kind: 'burst_aoe',
  color: '#FFC9A3',
  slotType: 'normal',
  unlockLevel: 1,
  aimMode: 'place',
  placeRadius: RAIN.radius,
  ai: { when: 'enemiesNear', value: 1, priority: 3 },
  fx: {
    // the same time to everywhere: the arrows go up first
    lob: { arcHeight: 0, minSec: RAIN.drawSec, maxSec: RAIN.drawSec },
    zone: { sec: RAIN.sec, radius: RAIN.radius, at: 'front', frontOffset: 200, tickSec: RAIN.tickSec, tickMult: RAIN.tickMult },
    rootSec: RAIN.drawSec + RAIN.heldSec,
    vfxId: 'archer_rain',
  },
};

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

export const CHARM = {
  /** the archer stands still while the bow is drawn */
  drawSec: 0.55,
  speed: 900,
  sec: 6,
  radius: 120,
  /** the heart's health: this much of the player's own, rounded up */
  hpMult: 2.5,
};

export const ARCHER_CHARM: ClassSkillDef = {
  id: 'archer_charm',
  name: '매혹의 화살',
  description: `활을 잠시 당겼다가 매혹의 화살을 쏩니다. 도착한 곳에 하트가 나타나 ${CHARM.sec}초 동안 머뭅니다. 구역 안의 적은 매혹되어 하트만 공격합니다. 하트의 체력은 내 최대 체력의 ${CHARM.hpMult * 100}%입니다(소수점 올림).`,
  mpCost: 20,
  cooldownSec: 25,
  powerMultiplier: 0,
  range: 380,
  kind: 'zone',
  color: '#FF5A7A',
  slotType: 'normal',
  unlockLevel: 1,
  aimMode: 'place',
  ai: { when: 'enemiesNear', value: 2, priority: 2 },
  fx: { zone: { sec: CHARM.sec, radius: CHARM.radius, at: 'front', frontOffset: 200 }, vfxId: 'archer_charm' },
};

/** 궁수 Space: how the slide goes. px a second, both on the floor and in the air */
export const ARCHER_MOVE = { speed: 560, slideSec: 0.38, brakeSec: 0.12, leapSec: 0.52 };

/** How far the slide has come. It runs out over its last moments. */
export const archerSlideDistance = (time: number) => {
  const { speed, slideSec, brakeSec } = ARCHER_MOVE;
  const t = Math.min(time, slideSec);
  const braked = Math.max(0, t - (slideSec - brakeSec));
  return speed * (t - (braked * braked) / (2 * brakeSec));
};

const move = {
  mpCost: 10,
  powerMultiplier: 0,
  range: 0,
  kind: 'reposition',
  color: '#FFF0C5',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'incomingHit', priority: 3 },
} as const satisfies Partial<ClassSkillDef>;

export const ARCHER_SLIDE: ClassSkillDef = {
  ...move,
  id: 'archer_slide',
  name: '슬라이딩',
  description: '이동하는 방향으로 미끄러집니다. 미끄러지는 동안 공격을 받지 않습니다. 곧바로 한 번 더 누르면 그 속도 그대로 누르고 있는 방향키 쪽으로 뛰어오릅니다. 방향키를 누르지 않으면 미끄러지던 쪽으로 뜁니다.',
  cooldownSec: 5,
  fx: { move: { dist: Math.round(archerSlideDistance(ARCHER_MOVE.slideSec)), dir: 'forward', invulnSec: ARCHER_MOVE.slideSec }, vfxId: 'archer_slide' },
};

/** What the Space key turns into while the leap can follow. It has no cooldown of its own. */
export const ARCHER_LEAP: ClassSkillDef = {
  ...move,
  id: 'archer_leap',
  name: '도약',
  description: '미끄러지던 속도 그대로 방향키 쪽으로 뛰어올라 날아갑니다. 방향키를 누르지 않으면 미끄러지던 쪽입니다.',
  mpCost: 0,
  cooldownSec: ARCHER_SLIDE.cooldownSec,
  fx: { move: { dist: Math.round(ARCHER_MOVE.speed * ARCHER_MOVE.leapSec), dir: 'forward' }, vfxId: 'archer_leap' },
};

/** In the order of the keys A S R Space D. */
export const ARCHER_SKILLS: ClassSkillDef[] = [ARCHER_VOLLEY_SKILL, ARCHER_RAIN_SKILL, ARCHER_PIERCE_SKILL, ARCHER_SLIDE, ARCHER_CHARM];
