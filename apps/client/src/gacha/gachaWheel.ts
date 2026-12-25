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
  /** Share of the way done at each of SAMPLES + 1 even moments. */
  travel: number[];
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

// Speed over the run: it keeps the push of the hand, races, then slows to the pace of the first light.
const START_SPEED = 0.35;
const RISE = 0.16;
const FALL_FROM = 0.42;
const SAMPLES = 240;
const speedAt = (u: number, last: number): number => {
  if (u < RISE) return START_SPEED + (1 - START_SPEED) * (u / RISE);
  if (u < FALL_FROM) return 1;
  const left = (1 - u) / (1 - FALL_FROM);
  return last + (1 - last) * left * left;
};
const travelTable = (last: number): number[] => {
  const table = [0];
  for (let i = 1; i <= SAMPLES; i++) table.push(table[i - 1] + (speedAt((i - 1) / SAMPLES, last) + speedAt(i / SAMPLES, last)) / 2);
  return table;
};

/** Ends with a socket exactly at twelve o'clock, still moving at `endSpeed` degrees a second. */
export function planSpin(from: number, direction: 1 | -1, endSpeed: number, seconds = 2.1, turns = 4): SpinPlan {
  const end = Math.round((from + direction * turns * 360) / SOCKET_STEP) * SOCKET_STEP;
  const turn = end - from;
  // The average speed grows evenly with the last speed, so the right one follows from two samples.
  const mean = (last: number) => travelTable(last)[SAMPLES] / SAMPLES;
  const wanted = (endSpeed * seconds) / Math.abs(turn);
  const still = mean(0);
  const last = (wanted * still) / (1 - wanted * (mean(1) - still));
  const table = travelTable(last);
  return { from, turn, seconds, travel: table.map((v) => v / table[SAMPLES]) };
}

export function spinAngle(plan: SpinPlan, t: number): number {
  const x = Math.min(1, Math.max(0, t / plan.seconds)) * SAMPLES;
  const i = Math.min(SAMPLES - 1, Math.floor(x));
  return plan.from + plan.turn * (plan.travel[i] + (plan.travel[i + 1] - plan.travel[i]) * (x - i));
}

/** Which socket sits at twelve o'clock. */
export const socketAtTop = (angle: number): number => mod(Math.round(-angle / SOCKET_STEP), RING_SOCKETS);

/** The shorter way from one pointer angle to the next. */
export const angleDelta = (from: number, to: number): number => mod(to - from + 180, 360) - 180;

/** One notch of the ring; its socket lights on arrival. Speeds are degrees a second at both ends. */
export interface RevealStep {
  seconds: number;
  enter: number;
  leave: number;
}

/** `before`: extra seconds creeping up to a good one, `after`: extra seconds leaving it, `speed`: share of the pace kept while it lights. */
const ACCENT: Record<ItemRarity, { before: number; after: number; speed: number }> = {
  common: { before: 0, after: 0, speed: 1 },
  uncommon: { before: 0, after: 0.04, speed: 0.9 },
  rare: { before: 0.12, after: 0.4, speed: 0.3 },
  epic: { before: 0.5, after: 0.95, speed: 0.04 },
};
const FIRST_NOTCH_S = 0.2;
const LAST_NOTCH_S = 0.36;

/** The ring never stops between lights: it goes on slowing from the spin, and lingers on the good ones. */
export function planReveal(ring: readonly ItemRarity[]): RevealStep[] {
  const pace = (i: number) => FIRST_NOTCH_S + (LAST_NOTCH_S - FIRST_NOTCH_S) * (i / Math.max(1, ring.length - 1));
  const seconds = ring.map((rarity, i) => pace(i) + ACCENT[rarity].before + (i > 0 ? ACCENT[ring[i - 1]].after : 0));
  // Entering a long notch too fast would mean overshooting it, so the ring eases off one notch earlier.
  const limit = (i: number) => (3 * SOCKET_STEP) / seconds[i];
  let enter = Math.min(SOCKET_STEP / FIRST_NOTCH_S, limit(0));
  return ring.map((rarity, i) => {
    const leave = i === ring.length - 1 ? 0 : Math.min((SOCKET_STEP / pace(i)) * ACCENT[rarity].speed, limit(i), limit(i + 1));
    const step = { seconds: seconds[i], enter, leave };
    enter = leave;
    return step;
  });
}

/** How far into the notch the ring is after `t` seconds, 0 to 1. Joins the steps without a jerk and never turns back. */
export function notchShare({ seconds, enter, leave }: RevealStep, t: number): number {
  const u = Math.min(1, Math.max(0, t / seconds));
  // A curve through both ends with the given slopes; planReveal keeps them at 3 or less, above that it would overshoot.
  const a = (enter * seconds) / SOCKET_STEP, b = (leave * seconds) / SOCKET_STEP;
  return a * u + (3 - 2 * a - b) * u * u + (a + b - 2) * u * u * u;
}
