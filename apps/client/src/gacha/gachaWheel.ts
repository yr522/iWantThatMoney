/** How the ring turns. Angles are degrees, clockwise positive, 0 = socket 0 at twelve o'clock. No drawing here. */
import type { ItemRarity } from '@moratorium/shared';
import { RING_SOCKETS } from './gachaRules';

export const SOCKET_STEP = 360 / RING_SOCKETS;
/** A pull this long starts the machine, so a small nudge is enough. */
export const LAUNCH_DEG = 12;

export interface SpinPlan {
  from: number;
  /** Signed total turn. */
  turn: number;
  seconds: number;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

// Speed over the run: it keeps the push of the hand, races, then winds down.
const START_SPEED = 0.35;
const RISE = 0.16;
const FALL_FROM = 0.42;
const speedAt = (u: number): number => {
  if (u < RISE) return START_SPEED + (1 - START_SPEED) * (u / RISE);
  if (u < FALL_FROM) return 1;
  const left = (1 - u) / (1 - FALL_FROM);
  return left * left;
};
const SAMPLES = 240;
const TRAVEL = (() => {
  const table = [0];
  for (let i = 1; i <= SAMPLES; i++) table.push(table[i - 1] + (speedAt((i - 1) / SAMPLES) + speedAt(i / SAMPLES)) / 2);
  return table.map((v) => v / table[SAMPLES]);
})();

/** Always stops with a socket exactly under the pointer at twelve o'clock. */
export function planSpin(from: number, direction: 1 | -1, seconds = 2.5, turns = 4): SpinPlan {
  const rough = from + direction * turns * 360;
  const end = Math.round(rough / SOCKET_STEP) * SOCKET_STEP;
  return { from, turn: end - from, seconds };
}

export function spinAngle(plan: SpinPlan, t: number): number {
  const x = Math.min(1, Math.max(0, t / plan.seconds)) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(x));
  return plan.from + plan.turn * (TRAVEL[i] + (TRAVEL[i + 1] - TRAVEL[i]) * (x - i));
}

/** Which socket sits at twelve o'clock. */
export const socketAtTop = (angle: number): number => mod(Math.round(-angle / SOCKET_STEP), RING_SOCKETS);

/** The shorter way from one pointer angle to the next. */
export const angleDelta = (from: number, to: number): number => mod(to - from + 180, 360) - 180;

/** Seconds for one click of the ring: `hold` is the dark wait before a good one, `after` the time to enjoy it. */
export interface RevealBeat {
  hold: number;
  turn: number;
  after: number;
}

export const REVEAL_BEATS: Record<ItemRarity, RevealBeat> = {
  common: { hold: 0, turn: 0.2, after: 0.1 },
  uncommon: { hold: 0, turn: 0.2, after: 0.16 },
  rare: { hold: 0.08, turn: 0.24, after: 0.34 },
  epic: { hold: 0.42, turn: 0.34, after: 0.85 },
};

/** Runs a little past the notch and settles, like a ratchet. */
export function ratchet(u: number): number {
  const x = Math.min(1, Math.max(0, u)) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
}
