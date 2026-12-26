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

// Speed over the run: it keeps the push of the hand, races, then slows until the first click takes over.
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
export function planSpin(from: number, direction: 1 | -1, endSpeed: number, seconds = 1.75, turns = 4): SpinPlan {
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

/** Seconds for one click of the ring: `hold` is the dark wait before a good one, `after` the time to enjoy it. */
export interface RevealBeat {
  hold: number;
  turn: number;
  after: number;
  /** Share of the turn at which the socket lights. */
  lit: number;
}

const BEATS: Record<ItemRarity, RevealBeat> = {
  common: { hold: 0, turn: 0.18, after: 0.085, lit: 0.57 },
  uncommon: { hold: 0, turn: 0.19, after: 0.105, lit: 0.57 },
  rare: { hold: 0.14, turn: 0.21, after: 0.33, lit: 0.57 },
  epic: { hold: 0.4, turn: 0.24, after: 0.68, lit: 0.57 },
};

/** The clicks begin while the ring still slows down, at this many degrees a second. Higher = sooner. */
export const REVEAL_SPEED = 420;
const OVERSHOOT = 1.4;

// Match the incoming speed. The first socket must light before the first rebound.
const FIRST_TURN = ((3 + OVERSHOOT) * SOCKET_STEP) / REVEAL_SPEED;
export const revealBeat = (rarity: ItemRarity, first: boolean): RevealBeat => {
  const beat = BEATS[rarity];
  if (!first) return beat;
  return { hold: 0, turn: FIRST_TURN, lit: 0.34, after: Math.max(0.045, beat.after - 0.12) };
};

// Later clicks start against a spring instead of inheriting the spin's momentum.
export const clickTravel = (u: number, first: boolean) => {
  const t = Math.max(0, Math.min(1, u));
  return ratchet(first ? t : t * t * (1.65 - 0.65 * t));
};

// Keep the trigger in finger space as the spring stiffens.
export const pullAngle = (turned: number) => {
  const t = Math.min(1, Math.abs(turned) / LAUNCH_DEG);
  return Math.sign(turned) * LAUNCH_DEG * t * (1 - 0.35 * t);
};

/** Runs a little past the notch and settles, like a ratchet. */
export function ratchet(u: number): number {
  const x = Math.min(1, Math.max(0, u)) - 1;
  return 1 + (1 + OVERSHOOT) * x * x * x + OVERSHOOT * x * x;
}
