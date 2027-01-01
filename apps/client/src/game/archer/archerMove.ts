import { GROUND_DEPTH_RATIO, type ClassSkillDef, type GroundAim } from '@moratorium/shared';

/**
 * 궁수's Space, in two steps: a slide, and pressed again soon after, a leap that keeps the speed of the slide and flies the
 * way the arrow keys say, or on along the slide. Nothing here teleports. Distances are combat px; depth is stretched as on the 3D floor.
 */

/** px a second, both on the floor and in the air */
const SPEED = 560;
const SLIDE_SEC = 0.38;
/** The slide runs out over its last moments; a leap is at full speed again. */
const BRAKE_SEC = 0.12;
const LEAP_SEC = 0.52;
const LEAP_HEIGHT = 92;
/** The second press counts from here on, so that one press is never taken for two… */
const LEAP_FROM_SEC = 0.06;
/** …until this long after the slide. */
const LEAP_GRACE_SEC = 0.3;

const distanceAt = (time: number) => {
  const t = Math.min(time, SLIDE_SEC);
  const braked = Math.max(0, t - (SLIDE_SEC - BRAKE_SEC));
  return SPEED * (t - (braked * braked) / (2 * BRAKE_SEC));
};

/** How much of the slide is behind, 0 to 1. */
export const archerSlideReach = (time: number) => distanceAt(time) / distanceAt(SLIDE_SEC);

export const ARCHER_LEAP_SEC = LEAP_SEC;
export const ARCHER_SLIDE_SEC = SLIDE_SEC;

const base = {
  mpCost: 10,
  powerMultiplier: 0,
  range: 0,
  kind: 'reposition',
  color: '#FFF0C5',
  slotType: 'normal',
  unlockLevel: 1,
  ai: { when: 'never', priority: 0 },
} as const satisfies Partial<ClassSkillDef>;

export const ARCHER_SLIDE: ClassSkillDef = {
  ...base,
  id: 'archer_slide',
  name: '슬라이딩',
  description: '이동하는 방향으로 미끄러집니다. 미끄러지는 동안 공격을 받지 않습니다. 곧바로 한 번 더 누르면 그 속도 그대로 누르고 있는 방향키 쪽으로 뛰어오릅니다. 방향키를 누르지 않으면 미끄러지던 쪽으로 뜁니다.',
  cooldownSec: 5,
  fx: { move: { dist: Math.round(distanceAt(SLIDE_SEC)), dir: 'forward', invulnSec: SLIDE_SEC }, vfxId: 'archer_slide' },
};

/** What the Space key turns into while the leap can follow. It has no cooldown of its own. */
export const ARCHER_LEAP: ClassSkillDef = {
  ...base,
  id: 'archer_leap',
  name: '도약',
  description: '미끄러지던 속도 그대로 방향키 쪽으로 뛰어올라 날아갑니다. 방향키를 누르지 않으면 미끄러지던 쪽입니다.',
  mpCost: 0,
  cooldownSec: ARCHER_SLIDE.cooldownSec,
  fx: { move: { dist: Math.round(SPEED * LEAP_SEC), dir: 'forward' }, vfxId: 'archer_leap' },
};

export class ArcherMove {
  /** which way it goes, or last went */
  way: GroundAim = { x: 1, y: 0 };
  private time = 0;
  private state: 'none' | 'slide' | 'leap' = 'none';

  get sliding(): boolean {
    return this.state === 'slide' && this.time < SLIDE_SEC;
  }

  get leaping(): boolean {
    return this.state === 'leap';
  }

  get canLeap(): boolean {
    return this.state === 'slide' && this.time >= LEAP_FROM_SEC;
  }

  /** How high the feet are. */
  get height(): number {
    if (!this.leaping) return 0;
    const u = Math.min(1, this.time / LEAP_SEC);
    return 4 * LEAP_HEIGHT * u * (1 - u);
  }

  slide(way: GroundAim) {
    this.begin('slide', way);
  }

  leap(way: GroundAim) {
    this.begin('leap', way);
  }

  private begin(state: 'slide' | 'leap', way: GroundAim) {
    this.state = state;
    this.way = way;
    this.time = 0;
  }

  /** The ground covered in this frame, in the game's own depth; null when the archer walks on their own feet. */
  step(dt: number): GroundAim | null {
    if (this.state === 'none') return null;
    const before = this.time;
    this.time += dt;
    let far: number;
    if (this.state === 'slide') {
      far = distanceAt(this.time) - distanceAt(before);
      if (this.time >= SLIDE_SEC + LEAP_GRACE_SEC) this.state = 'none';
      if (before >= SLIDE_SEC) return null;
    } else {
      far = SPEED * (Math.min(this.time, LEAP_SEC) - before);
      if (this.time >= LEAP_SEC) this.state = 'none';
    }
    return { x: this.way.x * far, y: (this.way.y * far) / GROUND_DEPTH_RATIO };
  }

  clear() {
    this.state = 'none';
  }
}
