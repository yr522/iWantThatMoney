/** How the ring turns. Angles are degrees, clockwise positive, 0 = socket 0 at twelve o'clock. No drawing here. */
import type { ItemRarity } from '@moratorium/shared';
import { RING_SOCKETS } from './gachaRules';

export const SOCKET_STEP = 360 / RING_SOCKETS;
/** A pull this long starts the machine, so a small nudge is enough. */
export const LAUNCH_DEG = 12;

/** The ring races at this many degrees a second until the player stops it. */
export const CRUISE_SPEED = 1170;
/** The push of the hand grows into the race over this long. */
export const RISE_SECONDS = 0.28;
/** A run-out from full speed takes about this long, a little more or less so it ends on a notch. */
const STOP_SECONDS = 1.02;

export interface StopPlan {
  from: number;
  /** Signed total turn. */
  turn: number;
  seconds: number;
  /** Speeds at the start and the end, degrees a second. */
  fast: number;
  slow: number;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Degrees turned since the launch. */
export function cruiseTurn(t: number, speed: number): number {
  const start = 0.35 * speed;
  const x = Math.min(t, RISE_SECONDS);
  return start * x + ((speed - start) * x * x) / (2 * RISE_SECONDS) + speed * Math.max(0, t - RISE_SECONDS);
}

/** Slows from `fast` and ends with a socket exactly at twelve o'clock, still moving at `slow`. */
export function planStop(from: number, direction: 1 | -1, fast: number, slow: number): StopPlan {
  // Speed falls with the square of the time left, so this is the average.
  const mean = slow + (fast - slow) / 3;
  const end = Math.round((from + direction * mean * STOP_SECONDS) / SOCKET_STEP) * SOCKET_STEP;
  return { from, turn: end - from, seconds: Math.abs(end - from) / mean, fast, slow };
}

export function stopAngle(plan: StopPlan, t: number): number {
  const u = Math.min(1, Math.max(0, t / plan.seconds));
  const gone = plan.slow * u + ((plan.fast - plan.slow) * (1 - (1 - u) ** 3)) / 3;
  return plan.from + (plan.turn * gone) / (plan.slow + (plan.fast - plan.slow) / 3);
}

/** Which socket sits at twelve o'clock. */
export const socketAtTop = (angle: number): number => mod(Math.round(-angle / SOCKET_STEP), RING_SOCKETS);

/** The shorter way from one pointer angle to the next. */
export const angleDelta = (from: number, to: number): number => mod(to - from + 180, 360) - 180;

/** Seconds for one click of the ring: `hold` is the dark wait before a good one. */
export interface RevealBeat {
  hold: number;
  turn: number;
  /** Share of the turn at which the socket lights. */
  lit: number;
}

const BEATS: Record<ItemRarity, RevealBeat> = {
  common: { hold: 0, turn: 0.2, lit: 0.8 },
  uncommon: { hold: 0, turn: 0.2, lit: 0.8 },
  rare: { hold: 0.08, turn: 0.24, lit: 0.8 },
  epic: { hold: 0.42, turn: 0.34, lit: 0.8 },
};

/** The clicks begin while the ring still slows down, at this many degrees a second. Higher = sooner. */
export const REVEAL_SPEED = 420;
const OVERSHOOT = 1.4;

/** The first click catches the ring in motion: no wait, and just as long as it takes to start at the ring's own speed.
 *  Its light comes as the socket reaches the top, before the ring has settled. */
export const revealBeat = (rarity: ItemRarity, first: boolean): RevealBeat =>
  first ? { ...BEATS[rarity], hold: 0, turn: ((3 + OVERSHOOT) * SOCKET_STEP) / REVEAL_SPEED, lit: 0.35 } : BEATS[rarity];

/** Runs a little past the notch and settles, like a ratchet. */
export function ratchet(u: number): number {
  const x = Math.min(1, Math.max(0, u)) - 1;
  return 1 + (1 + OVERSHOOT) * x * x * x + OVERSHOOT * x * x;
}
