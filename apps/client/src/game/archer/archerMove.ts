import { ARCHER_MOVE, archerSlideDistance, GROUND_DEPTH_RATIO, type GroundAim } from '@moratorium/shared';

export { ARCHER_LEAP, ARCHER_SLIDE } from '@moratorium/shared';

/**
 * 궁수's Space, in two steps: a slide, and pressed again soon after, a leap that keeps the speed of the slide and flies the
 * way the arrow keys say, or on along the slide. Nothing here teleports. Distances are combat px; depth is stretched as on the 3D floor.
 */

const { speed: SPEED, slideSec: SLIDE_SEC, leapSec: LEAP_SEC } = ARCHER_MOVE;
const LEAP_HEIGHT = 92;
/** The second press counts from here on, so that one press is never taken for two… */
const LEAP_FROM_SEC = 0.06;
/** …until this long after the slide. */
const LEAP_GRACE_SEC = 0.3;

/** How much of the slide is behind, 0 to 1. */
export const archerSlideReach = (time: number) => archerSlideDistance(time) / archerSlideDistance(SLIDE_SEC);

export const ARCHER_LEAP_SEC = LEAP_SEC;
export const ARCHER_SLIDE_SEC = SLIDE_SEC;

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
      far = archerSlideDistance(this.time) - archerSlideDistance(before);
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
