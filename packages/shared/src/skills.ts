/**
 * Skill bar + auto-hunt skill choice (docs/13).
 *
 * - Every class has one fixed bar; a skill's key is its place on it, the same in every fight. All of it is open from Lv.1.
 * - Casting is always by bar SLOT (0..5).
 * - Everything here is pure / scene-independent.
 */
import { STARTER_CLASSES } from './gameData.js';
import type { ClassSkillDef, StarterClassId } from './types.js';

/** Keys A, S, R, Space, D, F. */
export const SKILL_SLOT_COUNT = 6;
export const ULTIMATE_SLOT_INDEX = 2;
/** The skill that moves. */
export const MOVE_SLOT_INDEX = 3;
/** Ultimate MP reservation window (docs/13 §5-3). */
export const ULT_MP_RESERVE_WINDOW_SEC = 2;

export function getClassSkills(classId: StarterClassId): ClassSkillDef[] {
  return STARTER_CLASSES[classId]?.skills ?? [];
}

export function getSkillDef(classId: StarterClassId, skillId: string | null | undefined): ClassSkillDef | null {
  if (!skillId) return null;
  return getClassSkills(classId).find((s) => s.id === skillId) ?? null;
}

/** The skills of a class by slot; null where it has none. */
export function getSkillBar(classId: StarterClassId): (ClassSkillDef | null)[] {
  const skills = getClassSkills(classId);
  return Array.from({ length: SKILL_SLOT_COUNT }, (_, i) => skills[i] ?? null);
}

export function getUltimateSkill(classId: StarterClassId): ClassSkillDef {
  return getClassSkills(classId)[ULTIMATE_SLOT_INDEX];
}

/** Saves from when skills were picked by hand still name what was equipped. */
export function dropOldSkillChoice<T extends object>(profile: T): T {
  const old = ['skillLoadout', 'autoSkillIds', 'skillUnlocksSeen', 'skillWindowSeenLevel'];
  if (!old.some((key) => key in profile)) return profile;
  return Object.fromEntries(Object.entries(profile).filter(([key]) => !old.includes(key))) as T;
}

/**
 * Per-slot cooldown timers that also remember WHEN each slot became ready,
 * so the auto cycle can rotate "longest idle first" (docs/13 §5-5).
 */
export class SkillSlotTimers {
  readonly cooldowns: number[];
  readonly readyAt: number[];

  constructor(slotCount = SKILL_SLOT_COUNT) {
    this.cooldowns = Array.from({ length: slotCount }, () => 0);
    this.readyAt = Array.from({ length: slotCount }, () => 0);
  }

  tick(dt: number, now: number) {
    for (let i = 0; i < this.cooldowns.length; i++) {
      if (this.cooldowns[i] <= 0) continue;
      this.cooldowns[i] = Math.max(0, this.cooldowns[i] - dt);
      if (this.cooldowns[i] === 0) this.readyAt[i] = now;
    }
  }

  start(slot: number, cooldownSec: number) {
    this.cooldowns[slot] = Math.max(0, cooldownSec);
  }

  reset() {
    this.cooldowns.fill(0);
    this.readyAt.fill(0);
  }

  isReady(slot: number): boolean {
    return (this.cooldowns[slot] ?? 0) <= 0;
  }

  /** Takes time off a cooldown. */
  hasten(slot: number, sec: number, now: number) {
    if (!(this.cooldowns[slot] > 0)) return;
    this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - sec);
    if (this.cooldowns[slot] === 0) this.readyAt[slot] = now;
  }
}

export interface AutoSkillContext {
  mp: number;
  /** MP pool size; lets the selector skip waits that could never be satisfied. */
  maxMp?: number;
  /** current HP / max HP (0..1) */
  hpRatio: number;
  cooldowns: readonly number[];
  /** scene time when each slot last became ready (SkillSlotTimers.readyAt) */
  readyAt: readonly number[];
  /** number of living enemies within `range` of the player (scene supplies geometry) */
  enemiesInRange: (range: number) => number;
  /** seconds until a telegraphed enemy hit lands on the player; null/undefined when none */
  incomingHitSec?: number | null;
  /** while still approaching: only survival skills (hpBelow / incomingHit) may fire */
  survivalOnly?: boolean;
}

/** Upper bound of the window in which an `incomingHit` skill (counter / evade) is worth casting. */
export const INCOMING_HIT_WINDOW_SEC = 0.45;

/**
 * Per-skill reaction window: a dodge only helps if its i-frames still cover the hit when it lands
 * (점멸 0.3s, 그림자 회피 0.35s), a counter only while its stance lasts. Capped by INCOMING_HIT_WINDOW_SEC.
 */
export function incomingHitWindowOf(def: ClassSkillDef): number {
  const cover = def.fx?.move?.invulnSec ?? def.fx?.counterWindowSec ?? INCOMING_HIT_WINDOW_SEC;
  return Math.min(INCOMING_HIT_WINDOW_SEC, cover);
}

function isSurvivalTriggered(def: ClassSkillDef, ctx: AutoSkillContext): boolean | null {
  const { when, value } = def.ai;
  if (when === 'hpBelow') return ctx.hpRatio < (value ?? 0.5);
  if (when === 'incomingHit') {
    if (ctx.incomingHitSec != null && ctx.incomingHitSec >= 0 && ctx.incomingHitSec <= incomingHitWindowOf(def)) return true;
    // Fallback until the scene supplies telegraph timing (docs/13 §5): behave as an HP-threshold skill.
    return value != null ? ctx.hpRatio < value : false;
  }
  return null; // not a survival skill
}

/**
 * Auto-hunt skill choice (docs/13 §5). Returns the loadout slot to cast, or null for basic attack.
 * 1) ultimate first  2) survival skills  3) ultimate MP reservation  4) priority, then longest idle.
 */
export function pickAutoSkill(slots: readonly (ClassSkillDef | null)[], ctx: AutoSkillContext): number | null {
  const ready = (i: number, def: ClassSkillDef) => (ctx.cooldowns[i] ?? 0) <= 0 && ctx.mp >= def.mpCost;

  const ultIdx = slots.findIndex((d) => d?.slotType === 'ultimate');
  const ult = ultIdx >= 0 ? slots[ultIdx] : null;
  // Same trigger condition gates both casting and MP reservation, so an ultimate that cannot fire
  // (e.g. `enemiesNear` unmet) never locks MP away from normal skills.
  const ultWanted = !!ult && conditionMet(ult, ctx);
  if (ult && ultWanted && !ctx.survivalOnly && ready(ultIdx, ult)) return ultIdx;

  let survival: { i: number; def: ClassSkillDef } | null = null;
  let best: { i: number; def: ClassSkillDef } | null = null;
  for (let i = 0; i < slots.length; i++) {
    const def = slots[i];
    if (!def || i === ultIdx || def.ai.when === 'never' || (ctx.cooldowns[i] ?? 0) > 0) continue;
    const surv = isSurvivalTriggered(def, ctx);
    if (surv === true) {
      // Same ordering as offense: priority, then longest idle — so two dodges/peels on one trigger alternate.
      if (ctx.mp >= def.mpCost && (!survival || outranks(i, def, survival, ctx))) survival = { i, def };
      continue;
    }
    if (surv === false) continue;
    if (def.ai.when === 'enemiesNear' && ctx.enemiesInRange(def.range) < (def.ai.value ?? 1)) continue;
    // Offense target is chosen BEFORE the MP check: priority, then longest idle since its cooldown ended.
    if (!best || outranks(i, def, best, ctx)) best = { i, def };
  }
  if (survival) return survival.i;
  if (!best || ctx.survivalOnly) return null;

  // If the next skill in the rotation is not affordable yet, bank MP (basic attack) instead of letting a
  // cheaper skill jump the queue — otherwise the cheapest skill monopolizes MP and the cycle collapses.
  if (ctx.maxMp != null && best.def.mpCost > ctx.maxMp) return null;
  return affordableWithReserve(slots, best.def, ctx) ? best.i : null;
}

/**
 * MP check shared by casting and stepping in: the skill's cost plus the ultimate's cost while the ultimate is
 * wanted and ≤ ULT_MP_RESERVE_WINDOW_SEC from ready. The reserve is dropped when the pool can't hold both
 * (would stall the rotation forever).
 */
function affordableWithReserve(slots: readonly (ClassSkillDef | null)[], def: ClassSkillDef, ctx: AutoSkillContext): boolean {
  const ultIdx = slots.findIndex((d) => d?.slotType === 'ultimate');
  const ult = ultIdx >= 0 ? slots[ultIdx] : null;
  let reserve =
    ult && ult !== def && conditionMet(ult, ctx) && (ctx.cooldowns[ultIdx] ?? 0) <= ULT_MP_RESERVE_WINDOW_SEC ? ult.mpCost : 0;
  if (ctx.maxMp != null && def.mpCost + reserve > ctx.maxMp) reserve = 0;
  return ctx.mp >= def.mpCost + reserve;
}

/** Rotation order: higher `ai.priority` first, then the skill that has been ready the longest. */
function outranks(i: number, def: ClassSkillDef, other: { i: number; def: ClassSkillDef }, ctx: AutoSkillContext): boolean {
  if (def.ai.priority !== other.def.ai.priority) return def.ai.priority > other.def.ai.priority;
  return (ctx.readyAt[i] ?? 0) < (ctx.readyAt[other.i] ?? 0);
}

export interface AutoEngageOptions {
  /** horizontal distance auto-hunt normally keeps to the nearest enemy */
  standoff: number;
  aliveEnemies: number;
  /**
   * Distance from the nearest enemy to the farthest of the `count` enemies closest to it (0 for count ≤ 1).
   * Omit to assume a tight pack.
   */
  clusterSpan?: (count: number) => number;
}

/**
 * Ranged auto-hunt keeps a stand-off distance (≈230), so an `enemiesNear` skill with a shorter reach
 * (정화의 종 150, 서리 고리 170 …) would never meet its condition. Returns how close the player should step in
 * while such a skill is ready, affordable (incl. the ultimate MP reserve, same rule as `pickAutoSkill`) and
 * actually satisfiable — enough enemies alive and packed tightly enough that standing at the step-in
 * distance puts them all inside the reach; null = keep the stand-off. The scene walks in, the skill fires
 * through `pickAutoSkill`, then the stand-off resumes. Pair with `AutoEngageGate` so a pack that shifts
 * mid-approach can't hold the player in close forever. (docs/13 §12)
 */
export function autoEngageDistance(
  slots: readonly (ClassSkillDef | null)[],
  ctx: AutoSkillContext,
  opts: AutoEngageOptions,
): number | null {
  let dist: number | null = null;
  for (let i = 0; i < slots.length; i++) {
    const def = slots[i];
    if (!def || def.ai.when !== 'enemiesNear' || (ctx.cooldowns[i] ?? 0) > 0) continue;
    const need = def.ai.value ?? 1;
    if (opts.aliveEnemies < need || ctx.enemiesInRange(def.range) >= need) continue;
    const d = def.range * AUTO_ENGAGE_RANGE_RATIO;
    if (d >= opts.standoff) continue;
    // Worst case the pack lines up behind its front enemy: step-in distance + span must fit the reach.
    if (opts.clusterSpan && d + opts.clusterSpan(need) > def.range) continue;
    if (!affordableWithReserve(slots, def, ctx)) continue;
    if (dist === null || d < dist) dist = d;
  }
  return dist;
}

/** Step in to this share of the skill's range; the rest of the reach must cover the pack's span. */
export const AUTO_ENGAGE_RANGE_RATIO = 0.5;
/** Give up a step-in that hasn't produced the cast within this many seconds… */
export const AUTO_ENGAGE_GIVE_UP_SEC = 1.5;
/** …and keep the stand-off for this long before trying again. */
export const AUTO_ENGAGE_RETRY_SEC = 3;

/**
 * Time guard around `autoEngageDistance` (pure function → stateful scene). A step-in that keeps being
 * requested without the skill firing (pack drifted apart, MP drained by a dodge…) is abandoned after
 * AUTO_ENGAGE_GIVE_UP_SEC and suppressed for AUTO_ENGAGE_RETRY_SEC, so the player never parks in melee range.
 */
export class AutoEngageGate {
  private since: number | null = null;
  private blockedUntil = 0;

  /** `now` in scene seconds; `distance` = this frame's autoEngageDistance. Returns the distance to use. */
  filter(now: number, distance: number | null): number | null {
    if (distance === null || now < this.blockedUntil) {
      this.since = null;
      return null;
    }
    if (this.since === null) this.since = now;
    if (now - this.since > AUTO_ENGAGE_GIVE_UP_SEC) {
      this.since = null;
      this.blockedUntil = now + AUTO_ENGAGE_RETRY_SEC;
      return null;
    }
    return distance;
  }

  reset() {
    this.since = null;
    this.blockedUntil = 0;
  }
}
/** Auto-hunt horizontal distance kept to the nearest enemy (DungeonScene). */
export const AUTO_STANDOFF_RANGED = 230;
export const AUTO_STANDOFF_MELEE = 105;

/** Auto-use condition only (ignores cooldown / MP). */
function conditionMet(def: ClassSkillDef, ctx: AutoSkillContext): boolean {
  if (def.ai.when === 'never') return false;
  if (def.ai.when === 'enemiesNear') return ctx.enemiesInRange(def.range) >= (def.ai.value ?? 1);
  return isSurvivalTriggered(def, ctx) ?? true;
}

/**
 * The player's damage in a hunt, times this: the new skills are made for the practice room and the manual dungeon; here
 * they come out as strong as the ones before (docs/11). Healing is left alone.
 */
export const HUNT_DAMAGE: Record<StarterClassId, number> = { knight: 1.4, healer: 4, mage: 1.7, archer: 1.6 };
