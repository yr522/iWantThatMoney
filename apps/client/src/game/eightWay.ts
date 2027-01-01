import type { GroundAim } from '@moratorium/shared';

/** Two arrow keys are never let go at once: one held no longer than this after the other does not turn the player. */
export const SLANT_KEEP_SEC = 0.09;

/** -1, 0 or 1 on each axis; a stick is snapped to the nearest of the eight directions. */
export function snapEightWay(x: number, y: number): { x: number; y: number } | null {
  if (Math.hypot(x, y) <= 0.08) return null;
  const step = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * (Math.PI / 4);
  return { x: Math.round(Math.cos(step)), y: Math.round(Math.sin(step)) };
}

/** How far beside the line of a thin shot an enemy's body may stand for the shot to bend to it. */
export const AIM_ASSIST_SIDE = 30;

/** An enemy as seen along the way looked: `along` ahead, `side` to either side, on the floor. */
export interface SeenEnemy {
  along: number;
  side: number;
  bodyRadius: number;
}

/**
 * Whom a thin shot bends to: the nearest enemy right beside its straight line, the same width near and far.
 * Null when somebody already stands on the line (it flies straight to them) or nobody is beside it.
 */
export function assistedEnemy<T extends SeenEnemy>(enemies: readonly T[], range: number): T | null {
  const ahead = enemies.filter((e) => e.along > 0 && Math.hypot(e.along, e.side) <= range + e.bodyRadius);
  if (ahead.some((e) => Math.abs(e.side) <= e.bodyRadius)) return null;
  return ahead
    // one almost at the player's side would turn the shot too sharply
    .filter((e) => Math.abs(e.side) <= e.bodyRadius + AIM_ASSIST_SIDE && e.along >= Math.abs(e.side) * 2)
    .reduce<T | null>((a, b) => (!a || b.along < a.along ? b : a), null);
}

/**
 * Which way a player without a mouse looks: the last one walked. The four slanted ways last only while
 * their keys are held; standing still, it is left or right of them.
 */
export class EightWay {
  private keys: { x: number; y: number };
  private waited = 0;

  /** `speedX`, `speedY`: floor covered per second along each axis, so that a slanted shot goes where a slanted walk goes. */
  constructor(private readonly speedX: number, private readonly speedY: number, facing: 1 | -1 = 1) {
    this.keys = { x: facing, y: 0 };
  }

  /** Unit vector on the floor. */
  get way(): GroundAim {
    const x = this.keys.x * this.speedX;
    const y = this.keys.y * this.speedY;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  look(facing: 1 | -1) {
    this.keys = { x: facing, y: 0 };
    this.waited = 0;
  }

  /** Call every frame with the keys held, also while the player cannot walk. */
  update(x: number, y: number, dt: number) {
    const next = snapEightWay(x, y);
    const { keys } = this;
    const slanted = keys.x !== 0 && keys.y !== 0;
    const letGoOfOne = next !== null && slanted && ((next.x === keys.x && next.y === 0) || (next.x === 0 && next.y === keys.y));
    if (!next) {
      if (slanted) this.keys = { x: keys.x, y: 0 };
      this.waited = 0;
      return;
    }
    if (next.x === keys.x && next.y === keys.y) {
      this.waited = 0;
      return;
    }
    if (letGoOfOne) {
      this.waited += dt;
      if (this.waited < SLANT_KEEP_SEC) return;
    }
    this.keys = next;
    this.waited = 0;
  }
}
