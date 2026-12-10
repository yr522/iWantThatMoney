import type { CharacterProfile } from './types.js';

/**
 * Recovery potions (HP / MP) — single source of truth for the gold sink around auto-hunt.
 * Design record: docs/12-quest-potion-consumable-spec.md (§3 decisions, §8 package v1).
 *
 * - Flat heal amounts per grade (not %), so cheap grades fall behind as max HP/MP grows and the
 *   player naturally moves up a grade; gold spent therefore scales with damage actually taken.
 * - Each potion kind (hp / mp) shares one cooldown across manual and auto use.
 */

export type PotionKind = 'hp' | 'mp';
export type PotionGrade = 'minor' | 'standard' | 'greater' | 'supreme';
export type ShopPotionId = 'hp_minor' | 'hp_standard' | 'hp_greater' | 'mp_minor' | 'mp_standard' | 'mp_greater';
/** Refined potions are obtained only by crafting (potion tab of the crafting window) */
export type CraftedPotionId = `${PotionKind}_refined_${PotionGrade}`;
export type PotionId = ShopPotionId | CraftedPotionId;
export type PotionSource = 'shop' | 'craft';
export type PotionStock = Partial<Record<PotionId, number>>;

export interface PotionDef {
  id: PotionId;
  kind: PotionKind;
  grade: PotionGrade;
  source: PotionSource;
  name: string;
  /** Flat HP or MP restored on use */
  amount: number;
  /** Shop price per single potion (gold); 0 for crafted potions, which the shop never sells */
  price: number;
  /** Lowest character level allowed to buy / use */
  minLevel: number;
  description: string;
}

export interface PotionSettings {
  /** Auto-use HP potion when HP ratio drops below this (only while AUTO hunt is ON) */
  hpThreshold: number;
  /** Auto-use MP potion when MP ratio drops below this (only while AUTO hunt is ON) */
  mpThreshold: number;
  /** Refill stock with gold automatically when it runs low */
  autoBuy: boolean;
}

export const POTION_SCHEMA_VERSION = 1;
export const POTION_COOLDOWN_SEC = 8;
/** Natural MP regeneration per second while fighting (was 9.5 before potion v1) */
export const MP_REGEN_PER_SEC = 5;
/** Max stack per potion id */
export const POTION_MAX_STACK = 999;
/** Auto-buy refills when total owned of the chosen grade drops below MIN, up to TARGET */
export const AUTO_BUY_MIN_STOCK = 3;
export const AUTO_BUY_TARGET_STOCK = 15;
/** One-time MP potion grant for saves migrated from the single-potion system */
export const MIGRATION_MP_POTION_GIFT = 5;

export const DEFAULT_POTION_SETTINGS: PotionSettings = {
  hpThreshold: 0.4,
  mpThreshold: 0.3,
  autoBuy: false,
};

export const HP_THRESHOLD_OPTIONS = [0.3, 0.4, 0.5, 0.6] as const;
export const MP_THRESHOLD_OPTIONS = [0.2, 0.3, 0.4, 0.5] as const;

export const POTION_DEFS: Record<PotionId, PotionDef> = {
  hp_minor: { id: 'hp_minor', kind: 'hp', grade: 'minor', source: 'shop', name: '하급 회복 물약', amount: 150, price: 2, minLevel: 1, description: '체력을 150 회복합니다.' },
  hp_standard: { id: 'hp_standard', kind: 'hp', grade: 'standard', source: 'shop', name: '중급 회복 물약', amount: 500, price: 8, minLevel: 7, description: '체력을 500 회복합니다.' },
  hp_greater: { id: 'hp_greater', kind: 'hp', grade: 'greater', source: 'shop', name: '상급 회복 물약', amount: 1200, price: 20, minLevel: 19, description: '체력을 1,200 회복합니다.' },
  mp_minor: { id: 'mp_minor', kind: 'mp', grade: 'minor', source: 'shop', name: '하급 마나 물약', amount: 100, price: 1, minLevel: 1, description: '마나를 100 회복합니다.' },
  mp_standard: { id: 'mp_standard', kind: 'mp', grade: 'standard', source: 'shop', name: '중급 마나 물약', amount: 180, price: 3, minLevel: 7, description: '마나를 180 회복합니다.' },
  mp_greater: { id: 'mp_greater', kind: 'mp', grade: 'greater', source: 'shop', name: '상급 마나 물약', amount: 260, price: 6, minLevel: 19, description: '마나를 260 회복합니다.' },
  hp_refined_minor: { id: 'hp_refined_minor', kind: 'hp', grade: 'minor', source: 'craft', name: '정제된 하급 회복 물약', amount: 150, price: 0, minLevel: 1, description: '체력을 150 회복합니다.' },
  hp_refined_standard: { id: 'hp_refined_standard', kind: 'hp', grade: 'standard', source: 'craft', name: '정제된 중급 회복 물약', amount: 500, price: 0, minLevel: 7, description: '체력을 500 회복합니다.' },
  hp_refined_greater: { id: 'hp_refined_greater', kind: 'hp', grade: 'greater', source: 'craft', name: '정제된 상급 회복 물약', amount: 1200, price: 0, minLevel: 19, description: '체력을 1,200 회복합니다.' },
  hp_refined_supreme: { id: 'hp_refined_supreme', kind: 'hp', grade: 'supreme', source: 'craft', name: '정제된 최상급 회복 물약', amount: 2500, price: 0, minLevel: 25, description: '체력을 2,500 회복합니다.' },
  mp_refined_minor: { id: 'mp_refined_minor', kind: 'mp', grade: 'minor', source: 'craft', name: '정제된 하급 마나 물약', amount: 100, price: 0, minLevel: 1, description: '마나를 100 회복합니다.' },
  mp_refined_standard: { id: 'mp_refined_standard', kind: 'mp', grade: 'standard', source: 'craft', name: '정제된 중급 마나 물약', amount: 180, price: 0, minLevel: 7, description: '마나를 180 회복합니다.' },
  mp_refined_greater: { id: 'mp_refined_greater', kind: 'mp', grade: 'greater', source: 'craft', name: '정제된 상급 마나 물약', amount: 260, price: 0, minLevel: 19, description: '마나를 260 회복합니다.' },
  mp_refined_supreme: { id: 'mp_refined_supreme', kind: 'mp', grade: 'supreme', source: 'craft', name: '정제된 최상급 마나 물약', amount: 340, price: 0, minLevel: 25, description: '마나를 340 회복합니다.' },
};

export const POTION_IDS = Object.keys(POTION_DEFS) as PotionId[];

/** Every potion of one kind from smallest to largest; crafted comes before shop at the same amount */
export function potionsOfKind(kind: PotionKind): PotionDef[] {
  return POTION_IDS.map((id) => POTION_DEFS[id])
    .filter((d) => d.kind === kind)
    .sort((a, b) => a.amount - b.amount || Number(a.source === 'shop') - Number(b.source === 'shop'));
}

/** Potions the shop (and auto-buy) can sell, smallest to largest */
export function shopPotionsOfKind(kind: PotionKind): PotionDef[] {
  return potionsOfKind(kind).filter((d) => d.source === 'shop');
}

export function getPotionCount(stock: PotionStock | undefined, id: PotionId): number {
  const n = stock?.[id] ?? 0;
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

export function countPotionsOfKind(stock: PotionStock | undefined, kind: PotionKind): number {
  return potionsOfKind(kind).reduce((s, d) => s + getPotionCount(stock, d.id), 0);
}

/**
 * Which owned potion to drink: the largest one (usable at this level) whose amount fits the missing
 * HP/MP with no waste; if none fits, the smallest owned one. At equal amounts the crafted potion is
 * drunk first. Returns null when nothing usable is owned.
 */
export function choosePotionToUse(kind: PotionKind, stock: PotionStock | undefined, level: number, missing: number): PotionId | null {
  const owned = potionsOfKind(kind).filter((d) => d.minLevel <= level && getPotionCount(stock, d.id) > 0);
  if (owned.length === 0) return null;
  let best: PotionDef | null = null;
  for (const d of owned) {
    if (d.amount <= missing && (!best || d.amount > best.amount)) best = d;
  }
  return (best ?? owned[0]).id;
}

/** Potion the auto-buy routine refills: the largest unlocked shop grade that fits a typical refill need */
export function chooseAutoBuyPotion(kind: PotionKind, level: number, maxValue: number, thresholdRatio: number): ShopPotionId {
  const typicalMissing = maxValue * (1 - thresholdRatio);
  const shop = shopPotionsOfKind(kind);
  let pick = shop[0];
  for (const d of shop) {
    if (d.minLevel <= level && d.amount <= typicalMissing) pick = d;
  }
  return pick.id as ShopPotionId;
}

/**
 * Pure auto-buy planner. Buys up to AUTO_BUY_TARGET_STOCK of `id` once owned stock of that kind falls
 * below AUTO_BUY_MIN_STOCK, limited by gold. Returns quantity to buy (0 if nothing to do).
 */
export function planAutoBuy(kind: PotionKind, id: ShopPotionId, stock: PotionStock | undefined, gold: number): number {
  if (countPotionsOfKind(stock, kind) >= AUTO_BUY_MIN_STOCK) return 0;
  const price = POTION_DEFS[id].price;
  const want = AUTO_BUY_TARGET_STOCK - getPotionCount(stock, id);
  const affordable = Math.floor(Math.max(0, gold) / price);
  return Math.max(0, Math.min(want, affordable, POTION_MAX_STACK - getPotionCount(stock, id)));
}

export interface PotionRecipe {
  potionId: CraftedPotionId;
  herbCost: number;
  wheatCost: number;
  berryCost: number;
}

/** Material cost per single potion. Placeholder values using the cooking materials (docs/11 §12). */
export const POTION_RECIPES: readonly PotionRecipe[] = [
  { potionId: 'hp_refined_minor', herbCost: 1, wheatCost: 0, berryCost: 0 },
  { potionId: 'hp_refined_standard', herbCost: 2, wheatCost: 1, berryCost: 0 },
  { potionId: 'hp_refined_greater', herbCost: 3, wheatCost: 2, berryCost: 1 },
  { potionId: 'hp_refined_supreme', herbCost: 5, wheatCost: 3, berryCost: 3 },
  { potionId: 'mp_refined_minor', herbCost: 1, wheatCost: 0, berryCost: 0 },
  { potionId: 'mp_refined_standard', herbCost: 2, wheatCost: 1, berryCost: 0 },
  { potionId: 'mp_refined_greater', herbCost: 3, wheatCost: 2, berryCost: 1 },
  { potionId: 'mp_refined_supreme', herbCost: 5, wheatCost: 3, berryCost: 3 },
];

export type PotionCraftBlock = 'level' | 'materials' | 'full';

/** Why `qty` potions cannot be crafted right now, or null when they can */
export function getPotionCraftBlock(profile: CharacterProfile, recipe: PotionRecipe, qty: number): PotionCraftBlock | null {
  if (profile.level < POTION_DEFS[recipe.potionId].minLevel) return 'level';
  if (getPotionCount(profile.potionStock, recipe.potionId) + qty > POTION_MAX_STACK) return 'full';
  const enough =
    (profile.herbs ?? 0) >= recipe.herbCost * qty &&
    (profile.wheat ?? 0) >= recipe.wheatCost * qty &&
    (profile.starBerries ?? 0) >= recipe.berryCost * qty;
  return enough ? null : 'materials';
}

/** Pure crafting step: spends materials and adds potions. Returns the input unchanged when blocked. */
export function craftPotion(profile: CharacterProfile, potionId: CraftedPotionId, qty: number): CharacterProfile {
  const recipe = POTION_RECIPES.find((r) => r.potionId === potionId);
  if (!recipe || !Number.isInteger(qty) || qty <= 0 || getPotionCraftBlock(profile, recipe, qty)) return profile;
  return adjustPotionStock(
    {
      ...profile,
      herbs: (profile.herbs ?? 0) - recipe.herbCost * qty,
      wheat: (profile.wheat ?? 0) - recipe.wheatCost * qty,
      starBerries: (profile.starBerries ?? 0) - recipe.berryCost * qty,
    },
    potionId,
    qty,
  );
}

/**
 * Expected potion gold spent per hour of online auto-hunt, per zone index (1..5).
 * Source (zone rebalance 2026-12-11, docs/11 §15; first set in P4 2026-12-10): `npm run sim:skills` 4-class average, default 5-slot loadout, uncommon gear, 2P
 * (dungeon default: one healer companion), 1 h session incl. stage growth — calibrated against live play
 * (docs/13 §12, docs/11 §11). Nearly all of it is MP potions. Zone 1 keeps the pre-P4 190 G (Lv.1~6 run
 * 3~4 skills; protects new players from the 1 G MP-potion floor).
 * Offline rewards deduct `hours * cost * OFFLINE_REWARD_RATE` so the sink holds while idle.
 */
export const EXPECTED_POTION_COST_PER_HOUR: readonly number[] = [190, 305, 405, 515, 670];

export function estimateOfflinePotionCost(zoneIndex: number, hours: number, offlineRate: number): number {
  const perHour = EXPECTED_POTION_COST_PER_HOUR[Math.max(0, Math.min(EXPECTED_POTION_COST_PER_HOUR.length - 1, zoneIndex - 1))] ?? 0;
  return Math.max(0, Math.round(perHour * Math.max(0, hours) * offlineRate));
}

export function normalizePotionSettings(raw: Partial<PotionSettings> | undefined): PotionSettings {
  const clamp = (v: unknown, d: number) => (typeof v === 'number' && v >= 0.1 && v <= 0.9 ? v : d);
  return {
    hpThreshold: clamp(raw?.hpThreshold, DEFAULT_POTION_SETTINGS.hpThreshold),
    mpThreshold: clamp(raw?.mpThreshold, DEFAULT_POTION_SETTINGS.mpThreshold),
    autoBuy: Boolean(raw?.autoBuy),
  };
}

/**
 * Idempotent save migration: legacy single `potions` count -> HP minor potions, plus a one-time MP gift.
 * Pure (never mutates input). Safe to run on already-migrated profiles.
 */
export function migratePotionsV1(profile: CharacterProfile): CharacterProfile {
  if ((profile.potionSchemaVersion ?? 0) >= POTION_SCHEMA_VERSION) {
    return { ...profile, potionStock: { ...profile.potionStock }, potionSettings: normalizePotionSettings(profile.potionSettings) };
  }
  const legacy = Math.max(0, Math.floor(Number(profile.potions ?? 0)) || 0);
  const stock: PotionStock = { ...profile.potionStock };
  stock.hp_minor = getPotionCount(stock, 'hp_minor') + legacy;
  stock.mp_minor = Math.min(POTION_MAX_STACK, getPotionCount(stock, 'mp_minor') + MIGRATION_MP_POTION_GIFT);
  const { potions: _legacy, ...rest } = profile;
  void _legacy;
  return {
    ...rest,
    potionStock: stock,
    potionSettings: normalizePotionSettings(profile.potionSettings),
    potionSchemaVersion: POTION_SCHEMA_VERSION,
  };
}

/** Pure stock adjustment (clamped to 0..POTION_MAX_STACK). Never mutates the input profile. */
export function adjustPotionStock(profile: CharacterProfile, id: PotionId, delta: number): CharacterProfile {
  const stock: PotionStock = { ...profile.potionStock };
  stock[id] = Math.max(0, Math.min(POTION_MAX_STACK, getPotionCount(stock, id) + Math.trunc(delta)));
  return { ...profile, potionStock: stock };
}
