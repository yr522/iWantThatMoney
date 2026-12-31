/**
 * Social farm rules (docs/26-farm-design.md). Pure and data-driven: the server, the client scene and the tests share
 * one source. Crop state is never ticked; it is computed from stored timestamps (`evaluateFarmTileState`), so the
 * result is the same whether the player stayed online or not.
 */
import { FARM_PLOT_SPOTS } from './fieldMaps/index.js';
import { getFarmingLevelEffects, type LifeMaterialId } from './life.js';

export const FARM_MAX_PLOTS_PER_PLAYER = 4;
export const FARM_TILES_PER_PLOT = 9;
/** Successful tilling hits that fully till one tile. */
export const FARM_TILL_HITS_REQUIRED = 5;
/** Waterings one trip to the well fills the can for. */
export const FARM_WATER_CAN_CAPACITY = 3;
/** A tile is shown as one tile but harvested as if this many seeds had been planted. */
export const FARM_VIRTUAL_SLOTS_PER_TILE = 6;
/** Price of the 1st, 2nd, 3rd, 4th plot a player buys (gold). Provisional. */
export const FARM_PLOT_PRICES = [3000, 6000, 10000, 15000] as const;
/** Plots 0..23 are the first village fields; 24..55 the south meadow (docs/31). Raise only, never reorder. */
export const FARM_TOTAL_WORLD_PLOTS = 56;
/** Life EXP a neighbour gets for watering somebody else's thirsty crop. */
export const FARM_HELPER_WATER_EXP = 5;
/** Default of the server setting; the real value comes from the server config. */
export const FARM_DEFAULT_ABANDON_DAYS = 14;
export const FARM_WARN_BEFORE_DAYS = { warn3: 3, warn1: 1 } as const;

const MIN_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// ───────────────────────── Crops ─────────────────────────

export interface FarmCropDef {
  id: string;
  name: string;
  seedPrice: number;
  /** Number of growth stages. A crop needs `stages - 1` waterings. */
  stages: number;
  /** How long one stage takes before it needs water (or, in the last stage, before it is ripe). */
  stageMs: number;
  /** How long a thirsty crop survives without water. */
  waterGraceMs: number;
  materialId: LifeMaterialId;
  /** Harvested amount per virtual slot at tile grade 0. */
  baseYield: number;
  lifeExp: number;
  color: string;
  /** Cannot be planted any more; the data stays so existing crops and records still resolve. */
  disabled?: boolean;
}

export const FARM_CROPS = {
  sun_wheat: {
    id: 'sun_wheat', name: '햇밀', seedPrice: 30, stages: 3, stageMs: 100_000, waterGraceMs: 6 * HOUR_MS,
    materialId: 'wheat_grain', baseYield: 2, lifeExp: 20, color: '#E3B94E',
  },
  amber_carrot: {
    id: 'amber_carrot', name: '호박당근', seedPrice: 90, stages: 3, stageMs: 150_000, waterGraceMs: 8 * HOUR_MS,
    materialId: 'amber_carrot', baseYield: 2, lifeExp: 35, color: '#E57C3C',
  },
  tomato: {
    id: 'tomato', name: '토마토', seedPrice: 90, stages: 3, stageMs: 150_000, waterGraceMs: 8 * HOUR_MS,
    materialId: 'tomato', baseYield: 2, lifeExp: 35, color: '#cd3f2e',
  },
  potato: {
    id: 'potato', name: '감자', seedPrice: 45, stages: 3, stageMs: 110_000, waterGraceMs: 8 * HOUR_MS,
    materialId: 'potato', baseYield: 2, lifeExp: 24, color: '#dba153',
  },
  strawberry: {
    id: 'strawberry', name: '딸기', seedPrice: 165, stages: 3, stageMs: 240_000, waterGraceMs: 8 * HOUR_MS,
    materialId: 'strawberry', baseYield: 2, lifeExp: 50, color: '#f74763',
  },
  moon_berry: {
    id: 'moon_berry', name: '달빛 열매나무', seedPrice: 250, stages: 4, stageMs: 30 * MIN_MS, waterGraceMs: 12 * HOUR_MS,
    materialId: 'moon_berry', baseYield: 1, lifeExp: 60, color: '#7C93E8', disabled: true,
  },
} as const satisfies Record<string, FarmCropDef>;

export type FarmCropId = keyof typeof FARM_CROPS;
export const FARM_CROP_IDS = Object.keys(FARM_CROPS) as FarmCropId[];
/** Crops a player may plant now. */
export const PLANTABLE_FARM_CROP_IDS = FARM_CROP_IDS.filter((id) => !(FARM_CROPS[id] as FarmCropDef).disabled);

export function isFarmCropId(v: unknown): v is FarmCropId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(FARM_CROPS, v);
}

// ───────────────────────── Tile grades ─────────────────────────

export interface FarmTileGradeDef {
  grade: number;
  name: string;
  /** Yield multiplier in thousandths (1000 = x1.0). Integers keep the yield maths exact. */
  yieldPermille: number;
  /** Chance (0..1) that tilling lifts this grade by one. */
  upgradeChance: number;
  /** Chance added per failed roll in a row. */
  pityStep: number;
  /** After this many failed rolls the next one always succeeds. 0 on the top grade (never rolled). */
  pityCap: number;
}

export const FARM_TILE_GRADES: readonly FarmTileGradeDef[] = [
  { grade: 0, name: '보통', yieldPermille: 1000, upgradeChance: 0.06, pityStep: 0.01, pityCap: 30 },
  { grade: 1, name: '양호', yieldPermille: 1250, upgradeChance: 0.035, pityStep: 0.006, pityCap: 50 },
  { grade: 2, name: '우수', yieldPermille: 1500, upgradeChance: 0.018, pityStep: 0.004, pityCap: 75 },
  { grade: 3, name: '명당', yieldPermille: 2000, upgradeChance: 0.009, pityStep: 0.002, pityCap: 125 },
  { grade: 4, name: '대명당', yieldPermille: 2500, upgradeChance: 0, pityStep: 0, pityCap: 0 },
];
export const FARM_MAX_TILE_GRADE = FARM_TILE_GRADES.length - 1;

export function isFarmTileGrade(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= FARM_MAX_TILE_GRADE;
}

// ───────────────────────── Plot layout ─────────────────────────

export interface FarmPlotAnchor {
  plotIndex: number;
  /** World units (not wire units), the plot's centre in `solaris_farm`. */
  x: number;
  z: number;
}

/** Plot positions come from the farm's layout. A plot keeps its index, so moving it never touches anyone's crops. */
export const FARM_PLOT_LAYOUT: readonly FarmPlotAnchor[] = FARM_PLOT_SPOTS.slice(0, FARM_TOTAL_WORLD_PLOTS).map((p, plotIndex) => ({ plotIndex, x: p.x, z: p.z }));

// ───────────────────────── Pure rules ─────────────────────────

/**
 * Harvest amount of one tile: `ceil(slots * baseYield * grade multiplier)` done in integers, so there is no
 * float error (e.g. 6 * 2 * 1.25 must be exactly 15, never 15.000000000000002 -> 16).
 */
export function computeFarmHarvestYield(cropId: string, grade: number): number {
  if (!isFarmCropId(cropId)) return 0;
  const gradeDef = FARM_TILE_GRADES[isFarmTileGrade(grade) ? grade : 0];
  const crop = FARM_CROPS[cropId];
  return Math.floor((FARM_VIRTUAL_SLOTS_PER_TILE * crop.baseYield * gradeDef.yieldPermille + 999) / 1000);
}

export interface FarmGradeRoll {
  grade: number;
  failCount: number;
  upgraded: boolean;
}

/**
 * One tilling roll. Chance = base * chanceMult (farming licence) + failCount * pityStep; once `failCount` reaches the cap the roll always
 * succeeds. An upgrade resets the fail counter, a miss adds one. The top grade is never rolled.
 */
export function rollTileGradeUpgrade(grade: number, failCount: number, rng: () => number = Math.random, chanceMult = 1): FarmGradeRoll {
  const g = isFarmTileGrade(grade) ? grade : 0;
  const fails = Number.isFinite(failCount) ? Math.max(0, Math.floor(failCount)) : 0;
  if (g >= FARM_MAX_TILE_GRADE) return { grade: g, failCount: 0, upgraded: false };
  const def = FARM_TILE_GRADES[g];
  const mult = Number.isFinite(chanceMult) && chanceMult > 0 ? chanceMult : 1;
  const chance = Math.min(1, def.upgradeChance * mult + fails * def.pityStep);
  if (fails >= def.pityCap || rng() < chance) return { grade: g + 1, failCount: 0, upgraded: true };
  return { grade: g, failCount: fails + 1, upgraded: false };
}

// ───────────────────────── Farming licence effects (docs/31 §2-1) ─────────────────────────

/** Chance (0..1) that a harvest is bountiful: Lv.1 3% -> Lv.30 25%. */
export function farmingBonusHarvestChance(level: number): number {
  return getFarmingLevelEffects(level).bonusHarvestChance;
}

/** Extra crops of a bountiful harvest: +25% of the tile's yield, rounded up, at least 2. */
export function farmingBonusHarvestAmount(baseYield: number): number {
  const base = Number.isFinite(baseYield) ? Math.max(0, baseYield) : 0;
  return Math.max(2, Math.ceil(base * 0.25));
}

/** Share (0..1) taken off seed prices: Lv.1 0% -> Lv.30 20%. */
export function farmingSeedDiscountRate(level: number): number {
  return getFarmingLevelEffects(level).seedDiscountRate;
}

/** Seed price after the licence discount, rounded down, never below 1G. Unknown crops cost 0 (they cannot be planted). */
export function farmingSeedPrice(cropId: string, level: number): number {
  if (!isFarmCropId(cropId)) return 0;
  return Math.max(1, Math.floor(FARM_CROPS[cropId].seedPrice * (1 - farmingSeedDiscountRate(level))));
}

/** Multiplier on the tilling upgrade chance: Lv.1 x1.00 -> Lv.30 x1.50 (pity steps are not multiplied). */
export function farmingTillUpgradeMult(level: number): number {
  return getFarmingLevelEffects(level).tillUpgradeMult;
}

/** Farming EXP of harvesting one's own tile: the crop's EXP times the tile grade's yield multiplier, rounded. */
export function computeFarmHarvestExp(cropId: string, grade: number): number {
  if (!isFarmCropId(cropId)) return 0;
  const gradeDef = FARM_TILE_GRADES[isFarmTileGrade(grade) ? grade : 0];
  return Math.round((FARM_CROPS[cropId].lifeExp * gradeDef.yieldPermille) / 1000);
}

/** Timestamps are epoch milliseconds. */
export interface FarmTileInput {
  tilled: boolean;
  /** Tilling hits so far (0..FARM_TILL_HITS_REQUIRED). Defaults to full when `tilled`, else 0. */
  tillProgress?: number;
  cropId: string | null;
  plantedAt: number | null;
  lastWateredAt: number | null;
  waterCount: number;
}

export type FarmTileStatus = 'untilled' | 'tilled' | 'growing' | 'needs_water' | 'withered' | 'ready';

export interface FarmTileState {
  status: FarmTileStatus;
  /** Tilling hits so far, 0..FARM_TILL_HITS_REQUIRED. */
  tillProgress: number;
  /** 0-based growth stage shown on screen. */
  stage: number;
  totalStages: number;
  /** When the crop is (or was) ripe, assuming every following watering happens the moment it is needed. */
  readyAtMs: number | null;
  /** The next moment the status changes by itself (growing -> needs_water/ready, needs_water -> withered). */
  nextEventAtMs: number | null;
  /** When a thirsty crop dies (or died). */
  witherAtMs: number | null;
}

const EMPTY_STATE: FarmTileState = { status: 'untilled', tillProgress: 0, stage: 0, totalStages: 0, readyAtMs: null, nextEventAtMs: null, witherAtMs: null };

/**
 * Where a crop is, computed from stored timestamps only. Stage k starts at the k-th watering (stage 0 at planting)
 * and lasts `stageMs`. When a non-final stage ends the crop needs water; waiting longer than `waterGraceMs` kills it.
 * The final stage needs no water and ends in `ready`.
 */
export function evaluateFarmTileState(tile: FarmTileInput, nowMs: number): FarmTileState {
  const raw = tile.tillProgress ?? (tile.tilled ? FARM_TILL_HITS_REQUIRED : 0);
  const tillProgress = Math.max(0, Math.min(FARM_TILL_HITS_REQUIRED, Math.floor(Number.isFinite(raw) ? raw : 0)));
  if (!tile.tilled) return { ...EMPTY_STATE, tillProgress };
  const done = { ...EMPTY_STATE, tillProgress: FARM_TILL_HITS_REQUIRED };
  if (!tile.cropId || tile.plantedAt == null) return { ...done, status: 'tilled' };
  if (!isFarmCropId(tile.cropId)) return { ...done, status: 'withered', witherAtMs: tile.plantedAt };

  const crop: FarmCropDef = FARM_CROPS[tile.cropId];
  const lastStage = crop.stages - 1;
  const waters = Math.max(0, Math.min(lastStage, Math.floor(tile.waterCount) || 0));
  const stageStart = waters === 0 ? tile.plantedAt : (tile.lastWateredAt ?? tile.plantedAt);
  const stageEnd = stageStart + crop.stageMs;
  const base = { stage: waters, totalStages: crop.stages, tillProgress: FARM_TILL_HITS_REQUIRED };

  if (waters >= lastStage) {
    // Last stage: nothing left to water.
    return nowMs >= stageEnd
      ? { ...base, status: 'ready', readyAtMs: stageEnd, nextEventAtMs: null, witherAtMs: null }
      : { ...base, status: 'growing', readyAtMs: stageEnd, nextEventAtMs: stageEnd, witherAtMs: null };
  }
  const witherAtMs = stageEnd + crop.waterGraceMs;
  const readyAtMs = stageEnd + (lastStage - waters) * crop.stageMs;
  if (nowMs < stageEnd) return { ...base, status: 'growing', readyAtMs, nextEventAtMs: stageEnd, witherAtMs };
  if (nowMs < witherAtMs) return { ...base, status: 'needs_water', readyAtMs: nowMs + (lastStage - waters) * crop.stageMs, nextEventAtMs: witherAtMs, witherAtMs };
  return { ...base, status: 'withered', readyAtMs: null, nextEventAtMs: null, witherAtMs };
}

export type FarmWarning = 'warn3' | 'warn1';

export interface FarmPlotInput {
  ownerId: string | null;
  lastOwnerActionAt: number | null;
  warn3SentAt: number | null;
  warn1SentAt: number | null;
}

export interface FarmAbandonment {
  abandoned: boolean;
  /** The warning mail that is due and has not been sent yet. */
  warning: FarmWarning | null;
  /** When the plot is taken back. */
  reclaimAtMs: number | null;
}

/**
 * Whether an owned plot has been left alone too long, and which warning mail is due. Only the owner's own actions
 * (`lastOwnerActionAt`) count: a neighbour's watering never keeps a plot alive.
 * `_tiles` is accepted so a later rule (e.g. counting from the moment a crop was ripe) needs no signature change.
 */
export function evaluatePlotAbandonment(
  plot: FarmPlotInput,
  _tiles: readonly FarmTileInput[],
  nowMs: number,
  abandonDays: number,
): FarmAbandonment {
  if (!plot.ownerId || plot.lastOwnerActionAt == null) return { abandoned: false, warning: null, reclaimAtMs: null };
  const days = Number.isFinite(abandonDays) && abandonDays > 0 ? abandonDays : FARM_DEFAULT_ABANDON_DAYS;
  const reclaimAtMs = plot.lastOwnerActionAt + days * DAY_MS;
  if (nowMs >= reclaimAtMs) return { abandoned: true, warning: null, reclaimAtMs };
  let warning: FarmWarning | null = null;
  if (plot.warn1SentAt == null && nowMs >= reclaimAtMs - FARM_WARN_BEFORE_DAYS.warn1 * DAY_MS) warning = 'warn1';
  else if (plot.warn3SentAt == null && plot.warn1SentAt == null && nowMs >= reclaimAtMs - FARM_WARN_BEFORE_DAYS.warn3 * DAY_MS) warning = 'warn3';
  return { abandoned: false, warning, reclaimAtMs };
}
