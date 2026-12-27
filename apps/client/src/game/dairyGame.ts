/**
 * The dairy bench minigame (docs/35 §10): pour the milk by hand, warm it, set it with rennet and cut the curd, salt it, then stir
 * until it is cheese or, stirred on, butter. Pure state and rules, no DOM: the window feeds it time and input,
 * `dairyScene` draws it. Positions are on the milk's surface in pot radii: the middle is 0, 0 and the wall is at 1;
 * x runs to the right and y towards the player.
 */
import { RANCH_CRAFT_RECIPES, type RanchCraftId } from '@moratorium/shared';

export const DAIRY_HEAT = {
  /** The golden range, in °C. */
  low: 32,
  high: 38,
  /** Five marks and the milk is warm enough: gold for this long inside the range, red for this long outside it once it was reached. */
  marks: 5,
  goldMs: 500,
  redMs: 700,
  start: 20,
  max: 62,
  /** °C per second with the fire on, and lost with it off. */
  rise: 8,
  fall: 4.5,
} as const;
/** A cut shorter than this, in pot radii, is a slip of the hand. */
const CUT_MIN = 0.15;
/** The jug's middle where it stands and where it pours best, across and above the stove's top in scene units. */
export const DAIRY_JUG = { home: { x: -2.35, y: 0.65 }, best: { x: -0.75, y: 2.2 }, spout: { x: 0.54, y: 0.65 } } as const;
/** Milk in the pot, as a part of the line drawn in it: this close to 1 is right, and the jug holds this much. */
export const DAIRY_LINE_SLACK = 0.05;
export const DAIRY_JUG_FULL = 1.15;
/** The line is reached after this long at full tilt. */
export const DAIRY_POUR_MS = 2200;
const JUG_TILT = 1.5;
/** Tipped less than this, no milk comes out. */
const JUG_DRY_TILT = 0.7;
/** Milk only falls while the spout is this close to the pot's middle, so none lands outside. */
const POT_MOUTH = 0.8;
/** Pause once the pouring is over, while the jug goes back. */
const AFTER_POUR_MS = 700;
/** Strewing the salt. */
export const DAIRY_SALT_MS = 1700;
/** The rennet is poured in this long, and the milk has set this long after the bottle was picked up. */
export const DAIRY_RENNET_MS = 1300;
export const DAIRY_SET_MS = 2300;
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

/** A line drawn through the curd: x, y, x, y … */
export interface DairyCut {
  points: number[];
  at: number;
}

export interface DairyState {
  phase: DairyPhase;
  /** ms since the game began; everything below is measured on it. */
  t: number;
  /** The jug's middle, where the hand holds it (null: it goes back to its place), and whether it pours by itself. */
  jug: { x: number; y: number };
  hold: { x: number; y: number } | null;
  autoPour: boolean;
  /** Milk in the pot: 1 is up to the line. */
  poured: number;
  temp: number;
  flame: boolean;
  /** Time towards the next gold mark, and since the milk left the range it had reached; the marks so far. */
  zoneMs: number;
  outMs: number;
  reached: boolean;
  marks: ('gold' | 'red')[];
  /** Steps done just right so far. */
  perfects: number;
  /** When the rennet was picked up; null before. */
  setAt: number | null;
  /** When the salt was picked up; null before. */
  saltAt: number | null;
  cuts: DairyCut[];
  /** The cut being drawn. */
  knife: number[] | null;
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
  /** When the pouring was over. */
  doneAt: number | null;
}

export const newDairy = (): DairyState => ({
  phase: 'pour', t: 0, jug: { ...DAIRY_JUG.home }, hold: null, autoPour: false, poured: 0, temp: DAIRY_HEAT.start, flame: false, zoneMs: 0, outMs: 0, reached: false, marks: [], perfects: 0, setAt: null, saltAt: null, cuts: [], knife: null,
  stirs: 0, spoon: -Math.PI / 4, spoonTo: -Math.PI / 4, spoonR: 0.62, swirl: 0, swirlTo: 0, turned: 0, back: 0, lastAngle: null, lastKeyStir: -Infinity, doneAt: null,
});

export const inGoldenRange = (temp: number) => temp >= DAIRY_HEAT.low && temp <= DAIRY_HEAT.high;
/** 0..1 of the curd having set. */
export const curdSet = (s: DairyState) => (s.setAt === null ? 0 : Math.min(1, (s.t - s.setAt) / DAIRY_SET_MS));
/** What the stirring has made so far; null before it is cheese. */
export const dairyMade = (stirs: number): RanchCraftId | null => (stirs >= BUTTER_STIRS ? 'golden_butter' : stirs >= CHEESE_STIRS ? 'artisan_cheese' : null);

/** How the pot is shown: close by to add something, with the stove for the fire, from above while the milk itself is worked. */
export const dairyView = (s: DairyState): 'near' | 'fire' | 'top' =>
  (s.phase === 'heat' ? 'fire' : s.phase === 'stir' || (s.phase === 'curd' && s.setAt !== null && s.t - s.setAt >= DAIRY_RENNET_MS) ? 'top' : 'near');

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** The lowest the jug can be held: over the stove, and clear of the pot's rim. */
const jugFloor = (x: number) => DAIRY_JUG.home.y + (2.05 - DAIRY_JUG.home.y) * clamp01((x + 2.2) / 0.4);

/**
 * How the jug leans where it is held, where its spout is, and how fast it pours (0..1). It leans by itself: the nearer it is
 * to the right place over the pot, the further it tips and the faster the milk comes.
 */
export function jugPose({ jug, poured }: Pick<DairyState, 'jug' | 'poured'>) {
  const { best, spout } = DAIRY_JUG;
  const dx = Math.max(0, Math.abs(jug.x - best.x) - 0.15) / 1.3;
  const dy = (jug.y - best.y) / (jug.y > best.y ? 1.7 : 1.2);
  const near = clamp01(1 - Math.hypot(dx, dy));
  const tilt = JUG_TILT * near * near * (3 - 2 * near);
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const x = jug.x + spout.x * cos + spout.y * sin;
  const y = jug.y + spout.y * cos - spout.x * sin;
  const flow = poured < DAIRY_JUG_FULL && Math.abs(x) < POT_MOUTH ? clamp01((tilt - JUG_DRY_TILT) / (JUG_TILT - JUG_DRY_TILT)) : 0;
  return { tilt, flow, x, y };
}

/** Angle and distance from the middle of a point on the milk. */
export const potPolar = (x: number, y: number): { angle: number; r: number } => ({ angle: Math.atan2(y, x), r: Math.hypot(x, y) });

const wrap = (a: number) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);

/** Milk only runs while the jug is held, so letting go stops it at once. */
export const milkFlow = (s: DairyState) => (s.phase === 'pour' && s.doneAt === null && (s.hold || s.autoPour) ? jugPose(s).flow : 0);
export const atPourLine = (poured: number) => Math.abs(poured - 1) <= DAIRY_LINE_SLACK;

/** Moves time on. Returns the phase it moved to, if it did. */
export function stepDairy(s: DairyState, dtMs: number): DairyPhase | null {
  const dt = Math.min(dtMs, 100);
  s.t += dt;
  const sec = dt / 1000;
  // The spoon and the milk calm down after a key stir.
  const ease = Math.min(1, sec * 9);
  s.spoon += (s.spoonTo - s.spoon) * ease;
  s.swirl += (s.swirlTo - s.swirl) * ease;
  const to = s.hold ?? (s.autoPour ? DAIRY_JUG.best : DAIRY_JUG.home);
  const pull = Math.min(1, sec * (s.hold ? 16 : 6));
  s.jug.x += (to.x - s.jug.x) * pull;
  s.jug.y = Math.max(jugFloor(s.jug.x), s.jug.y + (to.y - s.jug.y) * pull);
  if (s.phase === 'pour') {
    s.poured = Math.min(DAIRY_JUG_FULL, s.poured + (milkFlow(s) * dt) / DAIRY_POUR_MS);
    if (s.doneAt === null) {
      // Over once the jug is let go with enough in the pot, or is empty.
      const empty = s.poured >= DAIRY_JUG_FULL;
      if (!empty && (s.hold || s.autoPour || s.poured < 1 - DAIRY_LINE_SLACK)) return null;
      s.hold = null;
      s.autoPour = false;
      s.doneAt = s.t;
      if (atPourLine(s.poured)) s.perfects++;
    }
    if (s.t - s.doneAt < AFTER_POUR_MS) return null;
    s.doneAt = null;
    s.phase = 'heat';
    return 'heat';
  }
  if (s.phase === 'heat') {
    s.temp = Math.max(DAIRY_HEAT.start, Math.min(DAIRY_HEAT.max, s.temp + (s.flame ? DAIRY_HEAT.rise : -DAIRY_HEAT.fall) * sec));
    if (inGoldenRange(s.temp)) {
      s.reached = true;
      s.outMs = 0;
      if ((s.zoneMs += dt) >= DAIRY_HEAT.goldMs) {
        s.zoneMs -= DAIRY_HEAT.goldMs;
        s.marks.push('gold');
      }
    } else if (s.reached && (s.outMs += dt) >= DAIRY_HEAT.redMs) {
      s.outMs -= DAIRY_HEAT.redMs;
      s.marks.push('red');
    }
    if (s.marks.length >= DAIRY_HEAT.marks) {
      if (!s.marks.includes('red')) s.perfects++;
      s.phase = 'curd';
      s.flame = false;
      return 'curd';
    }
  } else {
    // Kept warm on a low fire, cooling slowly towards the golden range.
    s.temp += (35 - s.temp) * Math.min(1, sec * 0.8);
  }
  if (s.phase === 'salt' && s.saltAt !== null && s.t - s.saltAt >= DAIRY_SALT_MS) {
    s.phase = 'stir';
    return 'stir';
  }
  return null;
}

/** Holds the jug at a point; it cannot be pushed through the stove or the pot. */
export function holdJug(s: DairyState, x: number, y: number): boolean {
  if (s.phase !== 'pour' || s.doneAt !== null) return false;
  const at = Math.max(-2.9, Math.min(0.4, x));
  s.hold = { x: at, y: Math.max(jugFloor(at), Math.min(3, y)) };
  s.autoPour = false;
  return true;
}
/** Let go, the jug goes back; what was poured stays poured. */
export function dropJug(s: DairyState) {
  s.hold = null;
  s.autoPour = false;
}
/** The key for those who cannot drag: it pours while held. */
export function pourByKey(s: DairyState): boolean {
  if (s.phase !== 'pour' || s.doneAt !== null) return false;
  s.autoPour = true;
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

export const curdReady = (s: DairyState) => s.phase === 'curd' && curdSet(s) >= 1;

export function knifeDown(s: DairyState, x: number, y: number) {
  if (curdReady(s) && potPolar(x, y).r <= 1.05) s.knife = [x, y];
}
export function knifeMove(s: DairyState, x: number, y: number) {
  const k = s.knife;
  if (k && Math.hypot(x - k[k.length - 2], y - k[k.length - 1]) > 0.02) k.push(x, y);
}
/** The knife is lifted: its line stays in the curd. As many as the player likes. */
export function knifeUp(s: DairyState): boolean {
  const k = s.knife;
  s.knife = null;
  if (!k || !curdReady(s)) return false;
  let len = 0;
  for (let i = 2; i < k.length; i += 2) len += Math.hypot(k[i] - k[i - 2], k[i + 1] - k[i - 1]);
  if (len < CUT_MIN) return false;
  s.cuts.push({ points: k, at: s.t });
  return true;
}
/** The key for those who cannot drag: straight cuts, down and across in turn. */
export function cutByKey(s: DairyState): boolean {
  if (!curdReady(s)) return false;
  const n = s.cuts.length;
  const off = [0, -0.4, 0.4, -0.2, 0.2, -0.6, 0.6][(n >> 1) % 7];
  s.cuts.push({ points: n % 2 ? [-0.95, off, 0.95, off] : [off, -0.95, off, 0.95], at: s.t });
  return true;
}
/** The player has cut enough. */
export function endCutting(s: DairyState): boolean {
  if (!curdReady(s) || !s.cuts.length) return false;
  s.knife = null;
  s.phase = 'salt';
  return true;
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
