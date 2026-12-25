/**
 * Pure rules of the life-content minigames (gather timing bar, fishing reel). No DOM, no network:
 * the client drives the visuals, the server re-derives damage from the reported grade.
 */
import { lifeLevelLerp } from './life.js';
import type { ItemRarity } from './types.js';

// ───────────────────────── Gather timing (mining / logging) ─────────────────────────

export type GatherTimingGrade = 'perfect' | 'good' | 'ok';

export const GATHER_TIMING_MULT: Record<GatherTimingGrade, number> = { ok: 1.0, good: 1.35, perfect: 1.75 };

const TARGET_MIN = 0.28;
const TARGET_MAX = 0.8;

/** Rolls where the target zone sits on the 0..1 bar for the next swing. */
export function rollGatherTargetCenter(rng: () => number = Math.random): number {
  return TARGET_MIN + rng() * (TARGET_MAX - TARGET_MIN);
}

/** Half widths (0..1 bar units) of the perfect and good zones; they grow with the licence level. */
export function gatherTimingZone(lifeLevel: number): { perfectHalf: number; goodHalf: number } {
  return { perfectHalf: lifeLevelLerp(lifeLevel, 0.055, 0.075), goodHalf: lifeLevelLerp(lifeLevel, 0.13, 0.165) };
}

export function isGatherTimingGrade(v: unknown): v is GatherTimingGrade {
  return v === 'perfect' || v === 'good' || v === 'ok';
}

/** A missing or out-of-range cursor (no input, or the cursor ran off the bar) is a plain 'ok'. */
export function judgeGatherTiming(
  cursor01: number | null,
  center01: number,
  lifeLevel: number,
): { grade: GatherTimingGrade; mult: number } {
  const ok = { grade: 'ok' as const, mult: GATHER_TIMING_MULT.ok };
  if (cursor01 === null || !Number.isFinite(cursor01) || cursor01 < 0 || cursor01 > 1) return ok;
  const { perfectHalf, goodHalf } = gatherTimingZone(lifeLevel);
  const d = Math.abs(cursor01 - center01);
  if (d <= perfectHalf) return { grade: 'perfect', mult: GATHER_TIMING_MULT.perfect };
  if (d <= goodHalf) return { grade: 'good', mult: GATHER_TIMING_MULT.good };
  return ok;
}

// ───────────────────────── Fishing reel (rare / epic) ─────────────────────────

export function isRareFishingCatch(rarity: ItemRarity): boolean {
  return rarity === 'rare' || rarity === 'epic';
}

export interface FishingReelState {
  progress: number;
  fishPos: number;
  fishVel: number;
  fishTarget: number;
  fishNextMoveIn: number;
  barPos: number;
  barVel: number;
  barSize: number;
  holding: boolean;
  rarity: 'rare' | 'epic';
}

export function createFishingReelState(
  rarity: 'rare' | 'epic',
  lifeLevel: number,
  rng: () => number = Math.random,
): FishingReelState {
  return {
    progress: 0.28,
    fishPos: 0.5,
    fishVel: 0,
    fishTarget: 0.35 + rng() * 0.3,
    fishNextMoveIn: 0.45,
    barPos: 0.36,
    barVel: 0,
    barSize: lifeLevelLerp(lifeLevel, 0.28, 0.36),
    holding: false,
    rarity,
  };
}

const REEL_GRAVITY = 1.5;
const REEL_LIFT = 2.4;
const REEL_BOUNCE = 0.25;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function stepFishingReel(
  state: FishingReelState,
  dt: number,
  rng: () => number = Math.random,
): 'playing' | 'caught' | 'escaped' {
  const step = Number.isFinite(dt) ? Math.min(0.05, Math.max(0, dt)) : 0;

  // The bar rises while held and falls otherwise; the walls soak up speed.
  state.barVel += (state.holding ? REEL_LIFT : -REEL_GRAVITY) * step;
  state.barPos += state.barVel * step;
  const maxBar = Math.max(0, 1 - state.barSize);
  if (state.barPos < 0) { state.barPos = 0; state.barVel = state.barVel < 0 ? -state.barVel * REEL_BOUNCE : state.barVel; }
  else if (state.barPos > maxBar) { state.barPos = maxBar; state.barVel = state.barVel > 0 ? -state.barVel * REEL_BOUNCE : state.barVel; }

  // Epic fish dart more often and farther; rare fish drift calmly.
  const epic = state.rarity === 'epic';
  state.fishNextMoveIn -= step;
  if (state.fishNextMoveIn <= 0) {
    state.fishTarget = clamp(0.08 + rng() * 0.84, 0.08, 0.92);
    state.fishNextMoveIn = epic ? 0.3 + rng() * 0.4 : 0.7 + rng() * 0.7;
  }
  const follow = epic ? 7 : 3.6;
  const maxSpeed = epic ? 1.1 : 0.55;
  state.fishVel = clamp((state.fishTarget - state.fishPos) * follow, -maxSpeed, maxSpeed);
  state.fishPos = clamp(state.fishPos + state.fishVel * step, 0.04, 0.96);

  const inside = state.fishPos >= state.barPos && state.fishPos <= state.barPos + state.barSize;
  state.progress += inside ? step * 0.34 : -step * 0.14;
  if (state.progress >= 1) { state.progress = 1; return 'caught'; }
  if (state.progress <= 0) { state.progress = 0; return 'escaped'; }
  return 'playing';
}
