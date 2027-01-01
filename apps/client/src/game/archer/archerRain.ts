import type { ClassSkillDef } from '@moratorium/shared';

/**
 * 궁수 F: circles of light open over the archer's head, and arrows pour down on the picked place. The archer stands still
 * from the draw until `heldSec` into the rain, which goes on without them. Every number but the two times the user gave
 * (`heldSec`, `sec`) is provisional.
 */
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
