/**
 * Combat power (전투력) — single source of truth for character stats and the power score.
 *
 * - `computeCharacterStats` is the ONE place that turns a profile into final combat stats
 *   (class base + level growth + cosmetic weapon/outfit + gear + advancement + optional food buff).
 *   DungeonScene / BossRaidScene read it, so the score always matches what combat actually uses.
 * - `computeCombatPower` collapses those stats into one comparable number (docs/11 §13).
 * - `findBestGearLoadout` picks the highest-power gear from equipped + bag (auto-equip).
 */
import {
  ADVANCEMENT_META,
  BASE_CRIT_DAMAGE_MULT,
  MAX_EQUIP_CRIT_DAMAGE,
  MAX_EQUIP_CRIT_RATE,
  OUTFIT_META,
  STARTER_CLASSES,
  WEAPON_META,
  computeEquippedBonus,
  createEmptyGear,
} from './gameData.js';
import type { CharacterProfile, EquipSlot, EquipmentItem, EquippedGear, GearSetId } from './types.js';
import { EQUIP_SLOTS, SET_SLOTS } from './types.js';

/** Base crit chance of a normal (non-heavy) hit, mirrored from DungeonScene/BossRaidScene damageEnemy. */
export const BASE_CRIT_CHANCE = 0.22;

/** Per-level growth (class base stats + (level - 1) × growth). */
export const LEVEL_GROWTH = { hp: 22, mp: 10, atk: 4, def: 2 } as const;

/**
 * Power weights (docs/11 §13). Offense = ATK × expected crit multiplier, so crit rate / crit damage
 * are valued exactly by how much average damage they add.
 */
export const COMBAT_POWER_WEIGHTS = { offense: 10, hp: 1, def: 8 } as const;

export interface CharacterStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  /** Bonus crit chance as a fraction (gear + buff), added on top of the per-hit base chance. */
  critBonus: number;
  /** Crit damage multiplier (1.5 base + gear). */
  critDamageMult: number;
}

export interface CharacterStatsOptions {
  /** Override the equipped gear (used to evaluate hypothetical loadouts). */
  gear?: EquippedGear;
  /** Apply an active food buff. Default false: power is a stable spec number, not a timed one. */
  includeBuff?: boolean;
  now?: number;
}

type StatsSource = Pick<CharacterProfile, 'classId' | 'level' | 'appearance' | 'advancedClass' | 'equippedGear' | 'activeBuff'>;

export function computeCharacterStats(profile: StatsSource, opts: CharacterStatsOptions = {}): CharacterStats {
  const cls = STARTER_CLASSES[profile.classId];
  const lv = Math.max(1, profile.level);
  const outfit = OUTFIT_META[profile.appearance.outfit] ?? { hpBonus: 0, defBonus: 0 };
  const weapon = WEAPON_META[profile.appearance.weapon] ?? { atkBonus: 0 };
  const gear = computeEquippedBonus(opts.gear ?? profile.equippedGear, lv);
  const adv = profile.advancedClass ? ADVANCEMENT_META[profile.classId] : null;
  const now = opts.now ?? Date.now();
  const buff = opts.includeBuff && profile.activeBuff && profile.activeBuff.expiresAt > now ? profile.activeBuff : null;

  const baseHp = cls.baseHp + (lv - 1) * LEVEL_GROWTH.hp + outfit.hpBonus + gear.hp + (adv?.bonusHp ?? 0);
  const baseAtk = cls.baseAtk + (lv - 1) * LEVEL_GROWTH.atk + weapon.atkBonus + gear.atk + (adv?.bonusAtk ?? 0);
  return {
    maxHp: Math.round(baseHp * (1 + (buff?.hpBonusPct ?? 0) / 100)),
    maxMp: cls.baseMp + (lv - 1) * LEVEL_GROWTH.mp,
    atk: Math.round(baseAtk * (1 + (buff?.atkBonusPct ?? 0) / 100)),
    def: cls.baseDef + (lv - 1) * LEVEL_GROWTH.def + outfit.defBonus + gear.def + (adv?.bonusDef ?? 0),
    critBonus: (gear.critRate + (buff?.critBonusPct ?? 0)) / 100,
    critDamageMult: BASE_CRIT_DAMAGE_MULT + gear.critDamage / 100,
  };
}

export type StatKey = 'atk' | 'hp' | 'def' | 'mp' | 'critRate' | 'critDamage';
export type StatSource = 'base' | 'level' | 'advancement' | 'look' | 'gear' | 'set' | 'food';

export interface StatBreakdown {
  key: StatKey;
  /** What combat uses. critRate / critDamage are whole percentages (22 = 22%, 150 = ×1.5). */
  total: number;
  /** Non-zero parts in a fixed order; they always add up to `total`. */
  parts: { source: StatSource; value: number }[];
  /** The equipment cap of this stat is reached: more of it on gear does nothing. */
  capped: boolean;
}

/** Where every final stat comes from. Totals are taken from computeCharacterStats, so the card cannot drift from combat. */
export function computeStatBreakdown(profile: StatsSource, opts: CharacterStatsOptions = {}): StatBreakdown[] {
  const cls = STARTER_CLASSES[profile.classId];
  const lv = Math.max(1, profile.level);
  const gear = computeEquippedBonus(opts.gear ?? profile.equippedGear, lv);
  const adv = profile.advancedClass ? ADVANCEMENT_META[profile.classId] : null;
  const outfit = OUTFIT_META[profile.appearance.outfit];
  const plain = computeCharacterStats(profile, { ...opts, includeBuff: false });
  const final = computeCharacterStats(profile, opts);
  const pct = (fraction: number) => Math.round(fraction * 1000) / 10;

  const row = (key: StatKey, total: number, plainTotal: number, parts: Partial<Record<StatSource, number>>, capped = false): StatBreakdown => ({
    key,
    total,
    capped,
    parts: (['base', 'level', 'advancement', 'look', 'gear', 'set', 'food'] as const)
      .map((source) => ({ source, value: source === 'food' ? Math.round((total - plainTotal) * 10) / 10 : (parts[source] ?? 0) }))
      .filter((p) => p.value !== 0),
  });
  /** Gear gets what is left of a capped total after the set bonus. */
  const split = (total: number, set: number) => ({ set: Math.min(set, total), gear: total - Math.min(set, total) });
  const grown = (perLevel: number) => (lv - 1) * perLevel;

  return [
    row('atk', final.atk, plain.atk, {
      base: cls.baseAtk, level: grown(LEVEL_GROWTH.atk), advancement: adv?.bonusAtk, look: WEAPON_META[profile.appearance.weapon]?.atkBonus,
      ...split(gear.atk, gear.fromSets.atk),
    }),
    row('hp', final.maxHp, plain.maxHp, {
      base: cls.baseHp, level: grown(LEVEL_GROWTH.hp), advancement: adv?.bonusHp, look: outfit?.hpBonus, ...split(gear.hp, gear.fromSets.hp),
    }),
    row('def', final.def, plain.def, {
      base: cls.baseDef, level: grown(LEVEL_GROWTH.def), advancement: adv?.bonusDef, look: outfit?.defBonus, ...split(gear.def, gear.fromSets.def),
    }),
    row('mp', final.maxMp, plain.maxMp, { base: cls.baseMp, level: grown(LEVEL_GROWTH.mp) }),
    row('critRate', pct(BASE_CRIT_CHANCE + final.critBonus), pct(BASE_CRIT_CHANCE + plain.critBonus), {
      base: pct(BASE_CRIT_CHANCE), ...split(gear.critRate, gear.fromSets.critRate),
    }, gear.critRate >= MAX_EQUIP_CRIT_RATE),
    row('critDamage', pct(final.critDamageMult), pct(plain.critDamageMult), {
      base: pct(BASE_CRIT_DAMAGE_MULT), ...split(gear.critDamage, gear.fromSets.critDamage),
    }, gear.critDamage >= MAX_EQUIP_CRIT_DAMAGE),
  ];
}

/** Expected damage multiplier from crits on a normal hit (1 = no crit value). */
export function expectedCritMultiplier(stats: Pick<CharacterStats, 'critBonus' | 'critDamageMult'>): number {
  const chance = Math.min(1, Math.max(0, BASE_CRIT_CHANCE + stats.critBonus));
  return 1 + chance * (stats.critDamageMult - 1);
}

export function computeCombatPowerFromStats(stats: CharacterStats): number {
  const offense = stats.atk * expectedCritMultiplier(stats);
  const w = COMBAT_POWER_WEIGHTS;
  return Math.max(0, Math.round(offense * w.offense + stats.maxHp * w.hp + stats.def * w.def));
}

export function computeCombatPower(profile: StatsSource, opts: CharacterStatsOptions = {}): number {
  return computeCombatPowerFromStats(computeCharacterStats(profile, opts));
}

/** Power change if `item` replaced whatever is in its slot (positive = upgrade). Ignores level locks. */
export function combatPowerDeltaForItem(profile: StatsSource, item: EquipmentItem): number {
  const cur: EquippedGear = { ...createEmptyGear(), ...profile.equippedGear };
  const next: EquippedGear = { ...cur, [item.slot]: item };
  return computeCombatPower(profile, { gear: next }) - computeCombatPower(profile, { gear: cur });
}

export interface BestGearResult {
  gear: EquippedGear;
  inventory: EquipmentItem[];
  /** Slots whose item changed. */
  changedSlots: EquipSlot[];
  powerBefore: number;
  powerAfter: number;
}

const MAX_REFINE_PASSES = 6;

/**
 * Highest-power loadout from equipped + bag items the character can wear.
 *
 * Set bonuses make slots interdependent, so a plain per-slot max can miss a 2/4-piece bonus.
 * Search: for the current gear and for each set's "all best pieces of this set" seed, run
 * coordinate ascent (re-pick each slot against the full loadout until nothing improves), then keep
 * the best result. Equipped items are never dropped into an empty slot (all stats are ≥ 0).
 * Items are only moved between gear and bag, so the bag never grows past what it held + equipped.
 */
export function findBestGearLoadout(profile: CharacterProfile): BestGearResult {
  const current: EquippedGear = { ...createEmptyGear(), ...profile.equippedGear };
  const bag = profile.inventory ?? [];
  const lv = profile.level;
  const wearable = (it: EquipmentItem) => (it.levelReq ?? 1) <= lv;

  const candidates = new Map<EquipSlot, EquipmentItem[]>();
  for (const slot of EQUIP_SLOTS) candidates.set(slot, []);
  for (const slot of EQUIP_SLOTS) {
    const eq = current[slot];
    if (eq && wearable(eq)) candidates.get(slot)!.push(eq);
  }
  for (const it of bag) if (wearable(it) && candidates.has(it.slot)) candidates.get(it.slot)!.push(it);

  const power = (g: EquippedGear) => computeCombatPower(profile, { gear: g });

  const refine = (seed: EquippedGear): { gear: EquippedGear; power: number } => {
    let gear = { ...seed };
    let best = power(gear);
    for (let pass = 0; pass < MAX_REFINE_PASSES; pass++) {
      let improved = false;
      for (const slot of EQUIP_SLOTS) {
        for (const cand of candidates.get(slot)!) {
          if (gear[slot]?.id === cand.id) continue;
          const trial = { ...gear, [slot]: cand };
          const p = power(trial);
          if (p > best) {
            best = p;
            gear = trial;
            improved = true;
          }
        }
      }
      if (improved) continue;
      // Single swaps stalled: try two slots at once (e.g. trading a 4-set for two 2-set bonuses,
      // where neither half alone is an upgrade). Bounded by bag size² / 2 evaluations.
      outer: for (let a = 0; a < EQUIP_SLOTS.length; a++) {
        const sa = EQUIP_SLOTS[a];
        for (let b = a + 1; b < EQUIP_SLOTS.length; b++) {
          const sb = EQUIP_SLOTS[b];
          for (const ca of candidates.get(sa)!) {
            if (gear[sa]?.id === ca.id) continue;
            for (const cb of candidates.get(sb)!) {
              if (gear[sb]?.id === cb.id) continue;
              const trial = { ...gear, [sa]: ca, [sb]: cb };
              const p = power(trial);
              if (p > best) {
                best = p;
                gear = trial;
                improved = true;
                break outer;
              }
            }
          }
        }
      }
      if (!improved) break;
    }
    return { gear, power: best };
  };

  // Seed 0: current gear. Extra seeds: every set with 2+ wearable pieces, each slot filled with its best piece.
  const seeds: EquippedGear[] = [current];
  const setIds = new Set<GearSetId>();
  for (const list of candidates.values()) for (const it of list) if (it.setId) setIds.add(it.setId);
  for (const setId of setIds) {
    const seed = { ...current };
    let pieces = 0;
    for (const slot of SET_SLOTS) {
      let bestPiece: EquipmentItem | null = null;
      let bestP = -1;
      for (const cand of candidates.get(slot)!) {
        if (cand.setId !== setId) continue;
        const p = power({ ...seed, [slot]: cand });
        if (p > bestP) {
          bestP = p;
          bestPiece = cand;
        }
      }
      if (bestPiece) {
        seed[slot] = bestPiece;
        pieces++;
      }
    }
    if (pieces >= 2) seeds.push(seed);
  }

  const powerBefore = power(current);
  let winner = { gear: current, power: powerBefore };
  for (const seed of seeds) {
    const r = refine(seed);
    if (r.power > winner.power) winner = r;
  }

  const changedSlots = EQUIP_SLOTS.filter((s) => (current[s]?.id ?? null) !== (winner.gear[s]?.id ?? null));
  if (changedSlots.length === 0) {
    return { gear: current, inventory: bag, changedSlots, powerBefore, powerAfter: powerBefore };
  }
  const nowEquipped = new Set(EQUIP_SLOTS.map((s) => winner.gear[s]?.id).filter((id): id is string => Boolean(id)));
  const nextBag = bag.filter((it) => !nowEquipped.has(it.id));
  for (const slot of changedSlots) {
    const old = current[slot];
    if (old && !nowEquipped.has(old.id)) nextBag.push(old);
  }
  return { gear: winner.gear, inventory: nextBag, changedSlots, powerBefore, powerAfter: winner.power };
}
