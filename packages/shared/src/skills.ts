/**
 * Class skill loadout + auto-hunt skill cycle (docs/13).
 *
 * - Casting is always by loadout SLOT (0..4) → skill id, never by `skills[]` array index.
 * - Slot 2 is the dedicated ultimate slot (keeps the legacy C/3 key for ultimates).
 * - Everything here is pure / scene-independent so DungeonScene, BossRaidScene and tests share it.
 */
import { STARTER_CLASSES } from './gameData.js';
import type { CharacterProfile, ClassSkillDef, SkillSlotType, StarterClassId } from './types.js';

export const SKILL_SLOT_COUNT = 5;
/** Auto-hunt equips this many normal skills; basic attack + ultimate are fixed (docs/13 §13). */
export const AUTO_SKILL_COUNT = 2;
/**
 * Auto-hunt carries two fewer normal skills than before, so the skills it does cast hit harder
 * (docs/13 §13). A damage bonus rather than more casts: MP and MP potion use stay as they are.
 */
export const AUTO_SKILL_POWER_BONUS = 1.3;
export const ULTIMATE_SLOT_INDEX = 2;
/** Fill order for newly unlocked normal skills (Z, X, F, G). */
const NORMAL_SLOT_ORDER = [0, 1, 3, 4] as const;
/** Ultimate MP reservation window (docs/13 §5-3). */
export const ULT_MP_RESERVE_WINDOW_SEC = 2;

export type SkillLoadout = (string | null)[];

export function slotTypeOf(slot: number): SkillSlotType {
  return slot === ULTIMATE_SLOT_INDEX ? 'ultimate' : 'normal';
}

export function getClassSkills(classId: StarterClassId): ClassSkillDef[] {
  return STARTER_CLASSES[classId]?.skills ?? [];
}

export function getSkillDef(classId: StarterClassId, skillId: string | null | undefined): ClassSkillDef | null {
  if (!skillId) return null;
  return getClassSkills(classId).find((s) => s.id === skillId) ?? null;
}

/** First ultimate of the class (used by AI companions). */
export function getUltimateSkill(classId: StarterClassId): ClassSkillDef {
  const skills = getClassSkills(classId);
  return skills.find((s) => s.slotType === 'ultimate') ?? skills[skills.length - 1];
}

/** First Lv.1 normal skill of the class (used by AI companions). */
export function getPrimarySkill(classId: StarterClassId): ClassSkillDef {
  const skills = getClassSkills(classId);
  return skills.find((s) => s.slotType === 'normal' && s.unlockLevel <= 1) ?? skills[0];
}

export function isSkillUnlocked(def: ClassSkillDef, level: number): boolean {
  return Math.floor(level || 1) >= def.unlockLevel;
}

/** Unlocked skills in deterministic auto-equip order (unlock level, then definition order). */
function unlockedInOrder(classId: StarterClassId, level: number): ClassSkillDef[] {
  return getClassSkills(classId)
    .map((def, i) => ({ def, i }))
    .filter(({ def }) => isSkillUnlocked(def, level))
    .sort((a, b) => a.def.unlockLevel - b.def.unlockLevel || a.i - b.i)
    .map(({ def }) => def);
}

export interface NormalizedSkillState {
  skillLoadout: SkillLoadout;
  autoSkillIds: SkillLoadout;
  skillUnlocksSeen: string[];
}

/**
 * Validates and repairs a loadout (idempotent):
 * - drops ids of another class, locked skills, duplicates and slot-type mismatches
 * - the ultimate slot is always filled when an ultimate is unlocked
 * - skills unlocked for the first time (not in `skillUnlocksSeen`) go into the first empty normal slot;
 *   slots the player deliberately emptied are never refilled with already-seen skills
 * Legacy saves (no loadout) get the classic Z/X/C layout.
 */
export function computeSkillLoadout(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen' | 'autoSkillIds'>,
): NormalizedSkillState {
  const { classId } = profile;
  const level = Math.max(1, Math.floor(profile.level || 1));
  const raw = Array.isArray(profile.skillLoadout) ? profile.skillLoadout : null;
  const classIds = new Set(getClassSkills(classId).map((s) => s.id));
  const seen = new Set(
    raw && Array.isArray(profile.skillUnlocksSeen)
      ? profile.skillUnlocksSeen.filter((id): id is string => typeof id === 'string' && classIds.has(id))
      : [],
  );

  const slots: SkillLoadout = Array.from({ length: SKILL_SLOT_COUNT }, () => null);
  const used = new Set<string>();
  // Slots whose stored value was missing or invalid (vs. an explicit `null` the player chose).
  const damaged = new Set<number>();
  if (raw) {
    for (let i = 0; i < SKILL_SLOT_COUNT; i++) {
      if (raw[i] === null) continue;
      const def = getSkillDef(classId, typeof raw[i] === 'string' ? (raw[i] as string) : null);
      if (!def || used.has(def.id) || !isSkillUnlocked(def, level) || def.slotType !== slotTypeOf(i)) {
        damaged.add(i);
        continue;
      }
      slots[i] = def.id;
      used.add(def.id);
    }
  }

  for (const def of unlockedInOrder(classId, level)) {
    const firstTime = !seen.has(def.id);
    seen.add(def.id);
    if (used.has(def.id)) continue;
    if (def.slotType === 'ultimate') {
      if (slots[ULTIMATE_SLOT_INDEX] === null) {
        slots[ULTIMATE_SLOT_INDEX] = def.id;
        used.add(def.id);
      }
      continue;
    }
    if (!firstTime) continue;
    const empty = NORMAL_SLOT_ORDER.find((i) => slots[i] === null);
    if (empty === undefined) continue;
    slots[empty] = def.id;
    used.add(def.id);
  }

  // Repair damaged normal slots with unlocked, unequipped normal skills in default order
  // (e.g. a duplicated id dropped `knight_w` → it comes back instead of leaving X empty forever).
  for (const i of NORMAL_SLOT_ORDER) {
    if (!damaged.has(i) || slots[i] !== null) continue;
    const def = unlockedInOrder(classId, level).find((d) => d.slotType === 'normal' && !used.has(d.id));
    if (!def) break;
    slots[i] = def.id;
    used.add(def.id);
  }

  // Keep `seen` in definition order for stable saves.
  const skillUnlocksSeen = getClassSkills(classId)
    .map((s) => s.id)
    .filter((id) => seen.has(id));
  return { skillLoadout: slots, autoSkillIds: computeAutoSkillIds(classId, level, profile.autoSkillIds, slots), skillUnlocksSeen };
}

/**
 * Same repair rules as the manual loadout: an explicit `null` stays empty, an invalid entry (locked,
 * ultimate, duplicate…) is refilled. Saves without the field start from the manual bar's first skills.
 */
function computeAutoSkillIds(classId: StarterClassId, level: number, stored: unknown, manual: SkillLoadout): SkillLoadout {
  const raw = Array.isArray(stored) ? stored : null;
  const usable = (id: unknown): ClassSkillDef | null => {
    const def = getSkillDef(classId, typeof id === 'string' ? id : null);
    return def && def.slotType === 'normal' && isSkillUnlocked(def, level) ? def : null;
  };
  const out: SkillLoadout = Array.from({ length: AUTO_SKILL_COUNT }, () => null);
  const used = new Set<string>();
  const damaged: number[] = [];
  for (let i = 0; i < AUTO_SKILL_COUNT; i++) {
    if (raw && raw[i] === null) continue;
    const def = raw ? usable(raw[i]) : null;
    if (!def || used.has(def.id)) {
      damaged.push(i);
      continue;
    }
    out[i] = def.id;
    used.add(def.id);
  }
  const candidates = [...NORMAL_SLOT_ORDER.map((i) => manual[i]), ...unlockedInOrder(classId, level).map((d) => d.id)];
  for (const i of damaged) {
    const id = candidates.find((c) => !!c && !used.has(c) && !!usable(c));
    if (!id) break;
    out[i] = id;
    used.add(id);
  }
  return out;
}

/** Returns the same object when nothing changed (cheap to call on every load / level-up). */
export function normalizeSkillLoadout<T extends CharacterProfile>(profile: T): T {
  const next = computeSkillLoadout(profile);
  const same =
    Array.isArray(profile.skillLoadout) &&
    Array.isArray(profile.skillUnlocksSeen) &&
    JSON.stringify(profile.skillLoadout) === JSON.stringify(next.skillLoadout) &&
    JSON.stringify(profile.autoSkillIds) === JSON.stringify(next.autoSkillIds) &&
    JSON.stringify(profile.skillUnlocksSeen) === JSON.stringify(next.skillUnlocksSeen);
  return same ? profile : { ...profile, ...next };
}

export type EquipSkillError = 'badSlot' | 'unknownSkill' | 'locked' | 'wrongSlotType' | 'ultimateRequired';
export type EquipSkillResult = { ok: true; skillLoadout: SkillLoadout } | { ok: false; error: EquipSkillError };

/**
 * Skill window action (docs/13 §6 P3): put `skillId` into `slot`, or empty the slot with `null`.
 * - A skill already equipped elsewhere swaps places with the slot's current skill.
 * - Normal skills only go into normal slots (Z X F G); the ultimate stays in C and cannot be emptied.
 * Works on the normalized loadout, so the result is always a valid, idempotent loadout.
 */
export function equipSkill(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen'>,
  slot: number,
  skillId: string | null,
): EquipSkillResult {
  if (!Number.isInteger(slot) || slot < 0 || slot >= SKILL_SLOT_COUNT) return { ok: false, error: 'badSlot' };
  const slots = [...computeSkillLoadout(profile).skillLoadout];
  if (skillId === null) {
    if (slotTypeOf(slot) === 'ultimate') return { ok: false, error: 'ultimateRequired' };
    slots[slot] = null;
    return { ok: true, skillLoadout: slots };
  }
  const def = getSkillDef(profile.classId, skillId);
  if (!def) return { ok: false, error: 'unknownSkill' };
  if (!isSkillUnlocked(def, profile.level)) return { ok: false, error: 'locked' };
  if (def.slotType !== slotTypeOf(slot)) return { ok: false, error: 'wrongSlotType' };
  const from = slots.indexOf(def.id);
  if (from !== slot) {
    if (from >= 0) slots[from] = slots[slot];
    slots[slot] = def.id;
  }
  return { ok: true, skillLoadout: slots };
}

/** Skill window action for the auto-hunt bar: equip into (or empty) one of its two normal slots, swapping like equipSkill. */
export function equipAutoSkill(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen' | 'autoSkillIds'>,
  index: number,
  skillId: string | null,
): { ok: true; autoSkillIds: SkillLoadout } | { ok: false; error: EquipSkillError } {
  if (!Number.isInteger(index) || index < 0 || index >= AUTO_SKILL_COUNT) return { ok: false, error: 'badSlot' };
  const ids = [...computeSkillLoadout(profile).autoSkillIds];
  if (skillId !== null) {
    const def = getSkillDef(profile.classId, skillId);
    if (!def) return { ok: false, error: 'unknownSkill' };
    if (!isSkillUnlocked(def, profile.level)) return { ok: false, error: 'locked' };
    if (def.slotType !== 'normal') return { ok: false, error: 'wrongSlotType' };
    const from = ids.indexOf(def.id);
    if (from >= 0 && from !== index) ids[from] = ids[index];
  }
  ids[index] = skillId;
  return { ok: true, autoSkillIds: ids };
}

/**
 * Auto-hunt bar as scene slots (same length and ultimate index as the manual loadout, so timers,
 * HUD and pickAutoSkill work on either): [skill, skill, ultimate, empty, empty].
 */
export function resolveAutoLoadoutDefs(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen' | 'autoSkillIds'>,
): (ClassSkillDef | null)[] {
  const { skillLoadout, autoSkillIds } = computeSkillLoadout(profile);
  const ids = [autoSkillIds[0], autoSkillIds[1], skillLoadout[ULTIMATE_SLOT_INDEX], null, null];
  return ids.map((id) => {
    const def = getSkillDef(profile.classId, id);
    return def && boostForAutoHunt(def);
  });
}

/**
 * Damage ×bonus (direct, riposte, zone ticks and mark blooms). Heals and shields use powerMultiplier as HP %, so
 * they are left alone.
 */
export function boostForAutoHunt(def: ClassSkillDef, bonus: number = AUTO_SKILL_POWER_BONUS): ClassSkillDef {
  if (def.kind === 'heal' || def.kind === 'shield') return def;
  const zone = def.fx?.zone;
  const bloom = def.fx?.markBloom;
  const boostZone = !!zone?.tickMult;
  return {
    ...def,
    powerMultiplier: def.powerMultiplier * bonus,
    ...(boostZone || bloom
      ? {
          fx: {
            ...def.fx,
            ...(boostZone ? { zone: { ...zone!, tickMult: zone!.tickMult! * bonus } } : {}),
            ...(bloom ? { markBloom: { ...bloom, bonusMultPerStack: bloom.bonusMultPerStack * bonus } } : {}),
          },
        }
      : {}),
  };
}

/** Unlocked normal skills that are not in any slot (candidates for the skill window). */
export function unequippedUnlockedSkills(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen'>,
): ClassSkillDef[] {
  const equipped = new Set(computeSkillLoadout(profile).skillLoadout.filter((id): id is string => !!id));
  return unlockedInOrder(profile.classId, profile.level).filter((d) => !equipped.has(d.id));
}

/**
 * Skills that unlocked after the player last opened the skill window and are not equipped
 * (e.g. the Lv.13 skill when all 4 normal slots are full). Drives the menu badge + chat notice.
 */
export function newUnequippedSkills(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen' | 'skillWindowSeenLevel'>,
): ClassSkillDef[] {
  // Saved / restored data is untrusted: non-numbers count as "never opened", values clamp to 1..level.
  const raw = Number(profile.skillWindowSeenLevel);
  const level = Math.max(1, Math.floor(profile.level || 1));
  const seenLevel = Number.isFinite(raw) ? Math.min(level, Math.max(1, Math.floor(raw))) : 1;
  return unequippedUnlockedSkills(profile).filter((d) => d.unlockLevel > seenLevel);
}

/** Skill defs per slot (null = empty slot). */
export function resolveLoadoutDefs(
  profile: Pick<CharacterProfile, 'classId' | 'level' | 'skillLoadout' | 'skillUnlocksSeen'>,
): (ClassSkillDef | null)[] {
  const { skillLoadout } = computeSkillLoadout(profile);
  return skillLoadout.map((id) => getSkillDef(profile.classId, id));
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

  isReady(slot: number): boolean {
    return (this.cooldowns[slot] ?? 0) <= 0;
  }

  /** Cooldowns of skills that left the bar, kept as absolute scene times so they keep running off-bar. */
  private readonly offBar = new Map<string, { until: number; readyAt: number }>();

  /**
   * Re-keys the timers when the bar changes (auto ↔ manual). Cooldowns follow the SKILL, not the slot,
   * so toggling AUTO can never reset a cooldown.
   */
  rebind(from: readonly (ClassSkillDef | null)[], to: readonly (ClassSkillDef | null)[], now: number) {
    from.forEach((d, i) => {
      if (d) this.offBar.set(d.id, { until: now + this.cooldowns[i], readyAt: this.readyAt[i] });
    });
    for (let i = 0; i < this.cooldowns.length; i++) {
      const kept = to[i] ? this.offBar.get(to[i]!.id) : undefined;
      const left = kept ? Math.max(0, kept.until - now) : 0;
      this.cooldowns[i] = left;
      this.readyAt[i] = !kept ? 0 : kept.until <= now ? Math.max(kept.readyAt, kept.until) : kept.readyAt;
    }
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
