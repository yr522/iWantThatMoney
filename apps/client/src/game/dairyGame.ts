/**
 * The dairy bench minigame (docs/35 §10): pour the milk, warm it, set it with rennet and cut the curd, salt it, then stir
 * until it is cheese or, stirred on, butter. Pure state and rules, no DOM: the window feeds it time and input,
 * `dairyScene` draws it. Positions are on the milk's surface in pot radii: the middle is 0, 0 and the wall is at 1;
 * x runs to the right and y towards the player.
 */
import { RANCH_CRAFT_RECIPES, type RanchCraftId } from '@moratorium/shared';

export const DAIRY_HEAT = {
  /** The golden range, in °C. */
  low: 32,
  high: 38,
  /** Kept in range this long, the milk is warm enough. */
  holdMs: 2500,
  start: 20,
  max: 62,
  /** °C per second with the fire on, and lost with it off. */
  rise: 8,
  fall: 4.5,
} as const;
/** Cuts the curd needs, and how long a cut must be in pot radii. */
export const DAIRY_CUTS = 3;
const CUT_MIN = 0.9;
/** Pouring the jug out, and strewing the salt. */
export const DAIRY_POUR_MS = 1900;
export const DAIRY_SALT_MS = 1700;
/** The rennet is poured in this long, and the milk has set this long after the bottle was picked up. */
export const DAIRY_RENNET_MS = 1300;
export const DAIRY_SET_MS = 2300;
/** Pause after the last cut, to see the whey come out. */
const AFTER_CUTS_MS = 900;
/** Stirring only counts this far out from the middle, in pot radii. */
export const DAIRY_STIR_MIN_R = 0.22;
/** Half a turn of the spoon is one stir. */
const STIR_RAD = Math.PI;
/** Turning back this far starts over, so rocking the spoon to and fro counts nothing. */
const TURN_BACK_RAD = 0.35;
/** A jump of the pointer larger than this is not a turn. */
const JUMP_RAD = 1.3;
/** The least time between two stirs by key. */
export const DAIRY_KEY_STIR_MS = 250;

export const CHEESE_STIRS = RANCH_CRAFT_RECIPES.artisan_cheese.minStirs;
export const BUTTER_STIRS = RANCH_CRAFT_RECIPES.golden_butter.minStirs;

export type DairyPhase = 'pour' | 'heat' | 'curd' | 'salt' | 'stir';

export interface DairyCut {
  x0: number; y0: number; x1: number; y1: number;
  at: number;
}

export interface DairyState {
  phase: DairyPhase;
  /** ms since the game began; everything below is measured on it. */
  t: number;
  /** When the jug was picked up; null while it stands there. */
  pouredAt: number | null;
  temp: number;
  flame: boolean;
  /** Time spent in the golden range; it drains when the milk leaves it. */
  zoneMs: number;
  /** When the rennet was picked up; null before. */
  setAt: number | null;
  /** When the salt was picked up; null before. */
  saltAt: number | null;
  cuts: DairyCut[];
  /** The cut being drawn. */
  knife: { x0: number; y0: number; x: number; y: number } | null;
  stirs: number;
  /** Spoon angle and distance from the middle (pot radii). The spoon eases to `spoonTo` after a key stir. */
  spoon: number;
  spoonTo: number;
  spoonR: number;
  /** How far the milk swirls, following the spoon; it eases to `swirlTo` like the spoon. */
  swirl: number;
  swirlTo: number;
  /** Turning so far in one direction, and how far it went back. */
  turned: number;
  back: number;
  lastAngle: number | null;
  lastKeyStir: number;
  /** When the phase ended; it moves on `AFTER_CUTS_MS` later. */
  doneAt: number | null;
}

export const newDairy = (): DairyState => ({
  phase: 'pour', t: 0, pouredAt: null, temp: DAIRY_HEAT.start, flame: false, zoneMs: 0, setAt: null, saltAt: null, cuts: [], knife: null,
  stirs: 0, spoon: -Math.PI / 4, spoonTo: -Math.PI / 4, spoonR: 0.62, swirl: 0, swirlTo: 0, turned: 0, back: 0, lastAngle: null, lastKeyStir: -Infinity, doneAt: null,
});

export const inGoldenRange = (temp: number) => temp >= DAIRY_HEAT.low && temp <= DAIRY_HEAT.high;
/** 0..1 of the curd having set. */
export const curdSet = (s: DairyState) => (s.setAt === null ? 0 : Math.min(1, (s.t - s.setAt) / DAIRY_SET_MS));
/** What the stirring has made so far; null before it is cheese. */
export const dairyMade = (stirs: number): RanchCraftId | null => (stirs >= BUTTER_STIRS ? 'golden_butter' : stirs >= CHEESE_STIRS ? 'artisan_cheese' : null);

/** How the pot is shown: from the side while something is lit or added, from above while the milk itself is worked. */
export const dairyView = (s: DairyState): 'side' | 'top' =>
  (s.phase === 'stir' || (s.phase === 'curd' && s.setAt !== null && s.t - s.setAt >= DAIRY_RENNET_MS) ? 'top' : 'side');

/** Angle and distance from the middle of a point on the milk. */
export const potPolar = (x: number, y: number): { angle: number; r: number } => ({ angle: Math.atan2(y, x), r: Math.hypot(x, y) });

const wrap = (a: number) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);

/** Moves time on. Returns the phase it moved to, if it did. */
export function stepDairy(s: DairyState, dtMs: number): DairyPhase | null {
  const dt = Math.min(dtMs, 100);
  s.t += dt;
  const sec = dt / 1000;
  // The spoon and the milk calm down after a key stir.
  const ease = Math.min(1, sec * 9);
  s.spoon += (s.spoonTo - s.spoon) * ease;
  s.swirl += (s.swirlTo - s.swirl) * ease;
  if (s.phase === 'pour') {
    if (s.pouredAt === null || s.t - s.pouredAt < DAIRY_POUR_MS) return null;
    s.phase = 'heat';
    return 'heat';
  }
  if (s.phase === 'heat') {
    s.temp = Math.max(DAIRY_HEAT.start, Math.min(DAIRY_HEAT.max, s.temp + (s.flame ? DAIRY_HEAT.rise : -DAIRY_HEAT.fall) * sec));
    s.zoneMs = inGoldenRange(s.temp) ? s.zoneMs + dt : Math.max(0, s.zoneMs - dt * 2);
    if (s.zoneMs >= DAIRY_HEAT.holdMs) {
      s.phase = 'curd';
      s.flame = false;
      return 'curd';
    }
  } else {
    // Kept warm on a low fire, cooling slowly towards the golden range.
    s.temp += (35 - s.temp) * Math.min(1, sec * 0.8);
  }
  if (s.phase === 'curd' && s.doneAt !== null && s.t - s.doneAt >= AFTER_CUTS_MS) {
    s.phase = 'salt';
    s.doneAt = null;
    return 'salt';
  }
  if (s.phase === 'salt' && s.saltAt !== null && s.t - s.saltAt >= DAIRY_SALT_MS) {
    s.phase = 'stir';
    return 'stir';
  }
  return null;
}

export function pourMilk(s: DairyState): boolean {
  if (s.phase !== 'pour' || s.pouredAt !== null) return false;
  s.pouredAt = s.t;
  return true;
}

export function addSalt(s: DairyState): boolean {
  if (s.phase !== 'salt' || s.saltAt !== null) return false;
  s.saltAt = s.t;
  return true;
}

export function addRennet(s: DairyState): boolean {
  if (s.phase !== 'curd' || s.setAt !== null) return false;
  s.setAt = s.t;
  return true;
}

const curdReady = (s: DairyState) => s.phase === 'curd' && curdSet(s) >= 1 && s.cuts.length < DAIRY_CUTS;

function addCut(s: DairyState, cut: Omit<DairyCut, 'at'>): boolean {
  s.cuts.push({ ...cut, at: s.t });
  if (s.cuts.length >= DAIRY_CUTS) s.doneAt = s.t;
  return true;
}

export function knifeDown(s: DairyState, x: number, y: number) {
  if (curdReady(s) && potPolar(x, y).r <= 1.05) s.knife = { x0: x, y0: y, x, y };
}
export function knifeMove(s: DairyState, x: number, y: number) {
  if (s.knife) Object.assign(s.knife, { x, y });
}
/** The knife is lifted: a long enough line across the curd is a cut. */
export function knifeUp(s: DairyState): boolean {
  const k = s.knife;
  s.knife = null;
  if (!k || !curdReady(s)) return false;
  const len = Math.hypot(k.x - k.x0, k.y - k.y0);
  return len >= CUT_MIN && addCut(s, { x0: k.x0, y0: k.y0, x1: k.x, y1: k.y });
}
/** The cuts that are asked for, in order: x0, y0, x1, y1. */
export const DAIRY_CUT_LINES = [[-0.33, -0.85, -0.33, 0.85], [0.33, -0.85, 0.33, 0.85], [-0.9, 0, 0.9, 0]] as const;
/** The key for those who cannot drag: the next line of the grid. */
export function cutByKey(s: DairyState): boolean {
  if (!curdReady(s)) return false;
  const [x0, y0, x1, y1] = DAIRY_CUT_LINES[s.cuts.length % DAIRY_CUT_LINES.length];
  return addCut(s, { x0, y0, x1, y1 });
}

/**
 * The spoon follows the pointer. Turning counts only away from the middle and in one direction: half a turn is one stir.
 * Returns the stirs added.
 */
export function stirTo(s: DairyState, x: number, y: number): number {
  if (s.phase !== 'stir') return 0;
  const { angle, r } = potPolar(x, y);
  if (r > 1.25) {
    s.lastAngle = null;
    return 0;
  }
  s.spoon = s.spoonTo = angle;
  s.spoonR = Math.max(0.12, Math.min(0.9, r));
  const last = s.lastAngle;
  s.lastAngle = angle;
  if (r < DAIRY_STIR_MIN_R) {
    // Round the middle nothing counts, and what was turned so far is lost.
    s.turned = 0;
    s.back = 0;
    return 0;
  }
  if (last === null) return 0;
  const step = wrap(angle - last);
  if (Math.abs(step) > JUMP_RAD) return 0;
  s.swirl += step;
  s.swirlTo += step;
  if (s.turned === 0 || Math.sign(step) === Math.sign(s.turned)) {
    s.turned += step;
    s.back = 0;
  } else if ((s.back += Math.abs(step)) > TURN_BACK_RAD) {
    s.turned = 0;
    s.back = 0;
  }
  let added = 0;
  while (Math.abs(s.turned) >= STIR_RAD) {
    s.turned -= Math.sign(s.turned) * STIR_RAD;
    added++;
  }
  s.stirs += added;
  return added;
}

export function stirLift(s: DairyState) {
  s.lastAngle = null;
}

/** Space or Z: one stir, at most every `DAIRY_KEY_STIR_MS`. */
export function stirByKey(s: DairyState): boolean {
  if (s.phase !== 'stir' || s.t - s.lastKeyStir < DAIRY_KEY_STIR_MS) return false;
  s.lastKeyStir = s.t;
  s.spoonTo = s.spoon + STIR_RAD;
  s.spoonR = 0.62;
  s.swirlTo += STIR_RAD;
  s.stirs++;
  return true;
}
