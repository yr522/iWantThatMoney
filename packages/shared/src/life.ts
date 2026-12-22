/**
 * Life (생활) level, life materials and the compact mining field rules (docs: Life Level + solaris_mine plan).
 *
 * Everything here is pure and data-driven so the client scene, the private server and the tests share one source.
 * All mining distances are in WORLD units (wire units / `map.units`) unless a name says otherwise.
 */
import {
  decodeFieldCoord, encodeFieldCoord, getFieldGroundSample, isFieldPointClear,
  type FieldBridgeDef, type FieldMapDef,
} from './field25d.js';
import { warpNear, type FieldGatherZone } from './fieldLayout.js';
import type { ItemRarity } from './types.js';

export const LIFE_MAX_LEVEL = 30;
export const LIFE_MATERIAL_MAX_STACK = 9999;

/** EXP needed to go from level (index + 1) to the next one. Length = LIFE_MAX_LEVEL - 1. */
export const LIFE_EXP_TABLE: readonly number[] = [
  60, 110, 175, 260, 360, 480, 620, 780, 960, 1170, 1410, 1680, 1980, 2320, 2700,
  3120, 3580, 4090, 4650, 5260, 5930, 6660, 7450, 8310, 9240, 10250, 11340, 12520, 13800,
];

const clampInt = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fallback;
  return Math.max(min, Math.min(max, n));
};

/** EXP bar size for a life level (clamped to the table, so the cap level reuses the last entry). */
export function maxLifeExpForLevel(lv: number): number {
  const level = clampInt(lv, 1, LIFE_MAX_LEVEL - 1, 1);
  return LIFE_EXP_TABLE[level - 1];
}

// ───────────────────────── Licences (one level per life skill) ─────────────────────────

export const LIFE_SKILL_IDS = ['mining', 'logging', 'farming', 'fishing'] as const;
export type LifeSkillId = (typeof LIFE_SKILL_IDS)[number];

export interface LifeLicense {
  level: number;
  exp: number;
}
export type LifeLicenses = Record<LifeSkillId, LifeLicense>;

export const LIFE_SKILLS: Record<LifeSkillId, { id: LifeSkillId; name: string; license: string }> = {
  mining: { id: 'mining', name: '채광', license: '채광 면허' },
  logging: { id: 'logging', name: '벌목', license: '벌목 면허' },
  farming: { id: 'farming', name: '농사', license: '농사 면허' },
  fishing: { id: 'fishing', name: '낚시', license: '낚시 면허' },
};

/** Licence grades are a name for a level range; they change no number. Highest first. */
export const LIFE_LICENSE_GRADES: readonly { minLevel: number; name: string }[] = [
  { minLevel: LIFE_MAX_LEVEL, name: '명장' },
  { minLevel: 20, name: '전문' },
  { minLevel: 10, name: '정식' },
  { minLevel: 1, name: '견습' },
];

export function lifeLicenseGrade(level: number): string {
  return (LIFE_LICENSE_GRADES.find((g) => level >= g.minLevel) ?? LIFE_LICENSE_GRADES[LIFE_LICENSE_GRADES.length - 1]).name;
}

export interface LifeExpResult {
  lifeLevel: number;
  lifeExp: number;
  maxLifeExp: number;
  leveledUp: boolean;
  levelsGained: number;
}

/** Adds EXP, handling multi-level-ups. At the cap the bar is pinned to 0. */
export function applyLifeExpGain(currentLevel: number, currentExp: number, gainExp: number): LifeExpResult {
  let level = clampInt(currentLevel, 1, LIFE_MAX_LEVEL, 1);
  const startLevel = level;
  let exp = level >= LIFE_MAX_LEVEL ? 0 : Math.max(0, Math.floor(Number.isFinite(currentExp) ? currentExp : 0));
  if (level < LIFE_MAX_LEVEL) exp += Math.max(0, Math.floor(Number.isFinite(gainExp) ? gainExp : 0));
  while (level < LIFE_MAX_LEVEL && exp >= maxLifeExpForLevel(level)) {
    exp -= maxLifeExpForLevel(level);
    level++;
  }
  if (level >= LIFE_MAX_LEVEL) exp = 0;
  return {
    lifeLevel: level,
    lifeExp: exp,
    maxLifeExp: maxLifeExpForLevel(level),
    leveledUp: level > startLevel,
    levelsGained: level - startLevel,
  };
}

/** Damage per pickaxe swing. Lv.1 = 10, Lv.30 = 24. */
export function miningPowerForLifeLevel(lifeLevel: number): number {
  return 10 + Math.floor((Math.max(1, Math.min(LIFE_MAX_LEVEL, Math.floor(lifeLevel || 1))) - 1) * 0.5);
}

export type GatherActivity = 'mining' | 'logging';

export interface LifeMaterialDef {
  id: string;
  name: string;
  rarity: ItemRarity;
  color: string;
  kind: '채광' | '벌목' | '농사' | '낚시';
  desc: string;
}

export const LIFE_MATERIALS = {
  copper_ore: { id: 'copper_ore', name: '구리 원석', rarity: 'common', color: '#D98A54', kind: '채광', desc: '광산의 구리 광맥에서 캐낸 기본 광석입니다.' },
  iron_ore: { id: 'iron_ore', name: '철 원석', rarity: 'uncommon', color: '#8FA3B8', kind: '채광', desc: '단단한 철 광맥에서 캐낸 제련용 광석입니다.' },
  amber_quartz: { id: 'amber_quartz', name: '잔광 석영', rarity: 'rare', color: '#E8B84B', kind: '채광', desc: '낮의 빛이 스며든 희귀 석영 원석입니다.' },
  sun_crystal: { id: 'sun_crystal', name: '태양 결정석', rarity: 'epic', color: '#C97CF2', kind: '채광', desc: '깊은 광맥에서 드물게 발견되는 고순도 결정입니다.' },
  pine_log: { id: 'pine_log', name: '소나무 원목', rarity: 'common', color: '#B6834D', kind: '벌목', desc: '벌목장의 소나무에서 베어낸 기본 목재입니다.' },
  oak_log: { id: 'oak_log', name: '참나무 원목', rarity: 'uncommon', color: '#8A5B36', kind: '벌목', desc: '단단한 참나무에서 얻은 튼튼한 목재입니다.' },
  amber_sap: { id: 'amber_sap', name: '잔광 수액', rarity: 'rare', color: '#E3A43B', kind: '벌목', desc: '고목의 수피에서 채취한 황금빛 수액입니다.' },
  sun_heartwood: { id: 'sun_heartwood', name: '태양 심재', rarity: 'epic', color: '#D96B52', kind: '벌목', desc: '오래된 잔광 고목 깊은 곳에서 드물게 나오는 심재입니다.' },
  wheat_grain: { id: 'wheat_grain', name: '황금 밀알', rarity: 'common', color: '#E3B94E', kind: '농사', desc: '농장에서 키운 햇밀에서 털어 낸 황금빛 낟알입니다.' },
  amber_carrot: { id: 'amber_carrot', name: '호박빛 당근', rarity: 'uncommon', color: '#E57C3C', kind: '농사', desc: '농장 흙에서 뽑아낸 호박빛으로 익은 당근입니다.' },
  moon_berry: { id: 'moon_berry', name: '달빛 열매', rarity: 'rare', color: '#7C93E8', kind: '농사', desc: '농장에서 정성껏 키워야 맺히는 푸르스름한 열매입니다.' },
  silver_crucian: { id: 'silver_crucian', name: '은빛 붕어', rarity: 'common', color: '#8ECAE6', kind: '낚시', desc: '잔광 낚시터 호수에서 가장 흔히 낚이는 은빛 민물고기입니다.' },
  golden_carp: { id: 'golden_carp', name: '황금 잉어', rarity: 'uncommon', color: '#F4A261', kind: '낚시', desc: '햇살을 받아 비늘이 금빛으로 반짝이는 묵직한 잉어입니다.' },
  amber_trout: { id: 'amber_trout', name: '잔광 송어', rarity: 'rare', color: '#E9C46A', kind: '낚시', desc: '호수 깊은 물목에서 힘차게 입질하는 희귀한 송어입니다.' },
  sun_koi: { id: 'sun_koi', name: '태양 비단잉어', rarity: 'epic', color: '#E76F51', kind: '낚시', desc: '전설적인 붉은빛 지느러미를 지닌 진귀한 비단잉어입니다.' },
} as const satisfies Record<string, LifeMaterialDef>;

export type LifeMaterialId = keyof typeof LIFE_MATERIALS;
export const LIFE_MATERIAL_IDS = Object.keys(LIFE_MATERIALS) as LifeMaterialId[];

export function isLifeMaterialId(v: unknown): v is LifeMaterialId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(LIFE_MATERIALS, v);
}

interface LifeProfileFields {
  lifeLevel?: number;
  lifeExp?: number;
  lifeLicenses?: Partial<LifeLicenses>;
  lifeMaterials?: Record<string, number>;
}

function normalizeLicense(level: unknown, exp: unknown): LifeLicense {
  const lv = clampInt(level, 1, LIFE_MAX_LEVEL, 1);
  return { level: lv, exp: lv >= LIFE_MAX_LEVEL ? 0 : clampInt(exp, 0, maxLifeExpForLevel(lv) - 1, 0) };
}

/**
 * The four licences of a character. One saved before licences existed had a single shared life level: every
 * licence starts from it, so nobody loses gathering power. A skill added later starts at Lv.1.
 */
export function getLifeLicenses(profile: LifeProfileFields): LifeLicenses {
  const saved = profile.lifeLicenses && typeof profile.lifeLicenses === 'object' ? profile.lifeLicenses : null;
  return Object.fromEntries(
    LIFE_SKILL_IDS.map((id) => [id, saved ? normalizeLicense(saved[id]?.level, saved[id]?.exp) : normalizeLicense(profile.lifeLevel, profile.lifeExp)]),
  ) as LifeLicenses;
}

/** Adds EXP to one licence only; the other three stay as they are. */
export function gainLicenseExp(licenses: LifeLicenses, skill: LifeSkillId, gainExp: number): { licenses: LifeLicenses; result: LifeExpResult } {
  const result = applyLifeExpGain(licenses[skill].level, licenses[skill].exp, gainExp);
  return { licenses: { ...licenses, [skill]: { level: result.lifeLevel, exp: result.lifeExp } }, result };
}

const totalLifeExp = (level: number, exp: number) => LIFE_EXP_TABLE.slice(0, level - 1).reduce((sum, need) => sum + need, exp);

/**
 * A page opened before licences existed still raises the old shared level and sends the licences back untouched.
 * What it earned goes to all four, like the shared level itself did. Pages that know licences never raise the old
 * level, so nothing happens for them.
 */
export function carrySharedLifeExp<T extends LifeProfileFields>(stored: LifeProfileFields, incoming: T): T {
  const was = normalizeLicense(stored.lifeLevel, stored.lifeExp);
  const now = normalizeLicense(incoming.lifeLevel, incoming.lifeExp);
  const earned = totalLifeExp(now.level, now.exp) - totalLifeExp(was.level, was.exp);
  let licenses = getLifeLicenses(incoming);
  if (earned <= 0 || JSON.stringify(licenses) !== JSON.stringify(getLifeLicenses(stored))) return incoming;
  for (const id of LIFE_SKILL_IDS) licenses = gainLicenseExp(licenses, id, earned).licenses;
  return { ...incoming, lifeLicenses: licenses };
}

/** Clamps life fields to valid ranges and strips unknown/invalid material entries. Pure; never throws. */
export function normalizeLifeProfile<T extends LifeProfileFields>(profile: T): T {
  const { level: lifeLevel, exp: lifeExp } = normalizeLicense(profile.lifeLevel, profile.lifeExp);
  const lifeLicenses = getLifeLicenses(profile);
  const lifeMaterials: Record<string, number> = {};
  const source = profile.lifeMaterials && typeof profile.lifeMaterials === 'object' ? profile.lifeMaterials : {};
  for (const id of LIFE_MATERIAL_IDS) {
    if (!Object.prototype.hasOwnProperty.call(source, id)) continue;
    const raw = source[id];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
    const count = clampInt(raw, 0, LIFE_MATERIAL_MAX_STACK, 0);
    if (count > 0) lifeMaterials[id] = count;
  }
  return { ...profile, lifeLevel, lifeExp, lifeLicenses, lifeMaterials } as T;
}

// ───────────────────────── Ore veins ─────────────────────────

export type OreVeinTier = 'copper_vein' | 'iron_vein' | 'quartz_vein';

export interface OreVeinDef {
  id: OreVeinTier;
  name: string;
  maxHp: number;
  swingIntervalSec: number;
  lifeExp: number;
  color: string;
  primaryMat: LifeMaterialId;
  bonusMat?: LifeMaterialId;
  bonusChance: number;
  enhanceStoneChance: number;
  minDrops: number;
  maxDrops: number;
  baseWeight: number;
}

export type LoggingTreeTier = 'pine_tree' | 'oak_tree' | 'sunwood_tree';
export type GatherNodeTier = OreVeinTier | LoggingTreeTier;

/** Canonical gather node definition shared by mining veins and logging trees. */
export interface GatherNodeDef extends Omit<OreVeinDef, 'id'> {
  id: GatherNodeTier;
  activity: GatherActivity;
  /** Weight shift applied linearly from life level 1 to the cap (see rollGatherNodeTier). */
  levelShift: number;
  /** Rendered node height in world units. */
  heightWorld: number;
}

export const ORE_VEINS: Record<OreVeinTier, OreVeinDef> = {
  copper_vein: {
    id: 'copper_vein', name: '구리 광맥', maxHp: 30, swingIntervalSec: 0.65, lifeExp: 18, color: '#D98A54',
    primaryMat: 'copper_ore', bonusMat: 'iron_ore', bonusChance: 0.15, enhanceStoneChance: 0, minDrops: 2, maxDrops: 3, baseWeight: 60,
  },
  iron_vein: {
    id: 'iron_vein', name: '철 광맥', maxHp: 50, swingIntervalSec: 0.7, lifeExp: 32, color: '#8FA3B8',
    primaryMat: 'iron_ore', bonusMat: 'amber_quartz', bonusChance: 0.2, enhanceStoneChance: 0.04, minDrops: 2, maxDrops: 3, baseWeight: 30,
  },
  quartz_vein: {
    id: 'quartz_vein', name: '잔광 석영맥', maxHp: 75, swingIntervalSec: 0.75, lifeExp: 55, color: '#E8B84B',
    primaryMat: 'amber_quartz', bonusMat: 'sun_crystal', bonusChance: 0.25, enhanceStoneChance: 0.12, minDrops: 2, maxDrops: 3, baseWeight: 10,
  },
};

const ORE_TIERS: readonly OreVeinTier[] = ['copper_vein', 'iron_vein', 'quartz_vein'];
const LOGGING_TIERS: readonly LoggingTreeTier[] = ['pine_tree', 'oak_tree', 'sunwood_tree'];

export const LOGGING_TREES: Record<LoggingTreeTier, GatherNodeDef> = {
  pine_tree: {
    id: 'pine_tree', name: '소나무', activity: 'logging', maxHp: 30, swingIntervalSec: 0.65, lifeExp: 18, color: '#6E9A54',
    primaryMat: 'pine_log', bonusMat: 'oak_log', bonusChance: 0.15, enhanceStoneChance: 0, minDrops: 2, maxDrops: 3,
    baseWeight: 60, levelShift: -20, heightWorld: 4.9,
  },
  oak_tree: {
    id: 'oak_tree', name: '참나무', activity: 'logging', maxHp: 50, swingIntervalSec: 0.7, lifeExp: 32, color: '#4E7D4A',
    primaryMat: 'oak_log', bonusMat: 'amber_sap', bonusChance: 0.2, enhanceStoneChance: 0.04, minDrops: 2, maxDrops: 3,
    baseWeight: 30, levelShift: 8, heightWorld: 5.3,
  },
  sunwood_tree: {
    id: 'sunwood_tree', name: '잔광 고목', activity: 'logging', maxHp: 75, swingIntervalSec: 0.75, lifeExp: 55, color: '#D9A641',
    primaryMat: 'amber_sap', bonusMat: 'sun_heartwood', bonusChance: 0.25, enhanceStoneChance: 0.12, minDrops: 2, maxDrops: 3,
    baseWeight: 10, levelShift: 12, heightWorld: 5.9,
  },
};

const miningNode = (id: OreVeinTier, levelShift: number, heightWorld: number): GatherNodeDef =>
  ({ ...ORE_VEINS[id], activity: 'mining', levelShift, heightWorld });

export const GATHER_NODES: Record<GatherNodeTier, GatherNodeDef> = {
  copper_vein: miningNode('copper_vein', -20, 1.65),
  iron_vein: miningNode('iron_vein', 8, 1.8),
  quartz_vein: miningNode('quartz_vein', 12, 1.95),
  ...LOGGING_TREES,
};

const TIERS_BY_ACTIVITY: Record<GatherActivity, readonly GatherNodeTier[]> = { mining: ORE_TIERS, logging: LOGGING_TIERS };

export interface GatherNodeState {
  id: string;
  tier: GatherNodeTier;
  xWorld: number;
  zWorld: number;
  hp: number;
  maxHp: number;
}

export interface OreNodeState {
  id: string;
  tier: OreVeinTier;
  xWorld: number;
  zWorld: number;
  hp: number;
  maxHp: number;
}

export interface FieldMiningConfig {
  /** Which gather activity this field hosts. Defaults to 'mining'. */
  activity?: GatherActivity;
  maxNodes: number;
  minNodeDistanceWorld: number;
  paddingWorld: number;
  spawnExclusionRadiusWorld: number;
  playerAvoidRadiusWorld: number;
  interactRangeWorld: number;
  firstSwingDelaySec: number;
  respawnSec: number;
  respawnRetrySec: number;
  /** Optional central north-south road exclusion half-width (splits spawns into left/right zones). */
  roadHalfWidthWorld?: number;
  /** Areas nodes grow in, each with its own cap. Without them nodes grow anywhere inside the bounds. */
  zones?: readonly FieldGatherZone[];
}

export const gatherPowerForLifeLevel = miningPowerForLifeLevel;

export interface MineDropItem {
  kind: 'life_material' | 'enhance_stone';
  materialId?: LifeMaterialId;
  name: string;
  rarity: ItemRarity;
  color: string;
  amount: number;
}

/** Chance (0..1) of each entry of a weighted table at a life level. The rolls and the profile card share it. */
function tierChances(defs: readonly { baseWeight: number; levelShift: number }[], lifeLevel: number): number[] {
  const t = (clampInt(lifeLevel, 1, LIFE_MAX_LEVEL, 1) - 1) / (LIFE_MAX_LEVEL - 1);
  const weights = defs.map((d) => d.baseWeight + d.levelShift * t);
  const total = weights.reduce((sum, w) => sum + w, 0);
  return weights.map((w) => w / total);
}

/** Chance (0..1) that a new node is the best tier (quartz vein, sunwood tree). */
export function bestGatherNodeChance(activity: GatherActivity, lifeLevel: number): number {
  return tierChances(TIERS_BY_ACTIVITY[activity].map((id) => GATHER_NODES[id]), lifeLevel).at(-1)!;
}

/** Chance (0..1) that a catch is rare or better. */
export function rareCatchChance(lifeLevel: number): number {
  const defs = FISHING_TIERS.map((id) => FISHING_CATCHES[id]);
  return tierChances(defs, lifeLevel).reduce((sum, c, i) => (defs[i].rarity === 'rare' || defs[i].rarity === 'epic' ? sum + c : sum), 0);
}

/** Weighted tier pick. Higher life levels shift weight gently toward rarer tiers; every weight stays > 0. */
export function rollGatherNodeTier(activity: GatherActivity, lifeLevel: number, rng: () => number = Math.random): GatherNodeTier {
  const tiers = TIERS_BY_ACTIVITY[activity] ?? ORE_TIERS;
  const chances = tierChances(tiers.map((tier) => GATHER_NODES[tier]), lifeLevel);
  let roll = rng();
  for (let i = 0; i < tiers.length; i++) {
    roll -= chances[i];
    if (roll < 0) return tiers[i];
  }
  return tiers[tiers.length - 1];
}

/** Backward-compatible mining wrapper. */
export function rollOreVeinTier(lifeLevel: number, rng: () => number = Math.random): OreVeinTier {
  return rollGatherNodeTier('mining', lifeLevel, rng) as OreVeinTier;
}

/** Standing offsets (world units) tried around a node; at least one must be walkable so it can be mined. */
const STAND_OFFSETS_WORLD: readonly (readonly [number, number])[] = [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]];

/** First clear standing point (world units) beside a node, or null when the node cannot be reached. */
export function findStandingPointForNodeWorld(map: FieldMapDef, xWorld: number, zWorld: number): { x: number; z: number } | null {
  const u = map.units;
  for (const [ox, oz] of STAND_OFFSETS_WORLD) {
    const x = xWorld + ox;
    const z = zWorld + oz;
    const wire = encodeFieldCoord(x, z, u);
    if (isFieldPointClear(map, wire.x, wire.z)) return { x, z };
  }
  return null;
}

const inZone = (g: FieldGatherZone, n: GatherNodeState) => n.xWorld >= g.x0 && n.xWorld <= g.x1 && n.zWorld >= g.z0 && n.zWorld <= g.z1;

function emptiestZone(zones: readonly FieldGatherZone[], nodes: readonly GatherNodeState[], rng: () => number): FieldGatherZone | null {
  let best: FieldGatherZone | null = null;
  let bestShare = 1;
  const offset = Math.floor(rng() * zones.length);
  for (let i = 0; i < zones.length; i++) {
    const g = zones[(i + offset) % zones.length];
    const share = nodes.reduce((sum, n) => sum + (inZone(g, n) ? 1 : 0), 0) / g.max;
    if (share < bestShare) {
      best = g;
      bestShare = share;
    }
  }
  return best;
}

export interface SpawnOreOptions {
  lifeLevel?: number;
  rng?: () => number;
  avoidPointWorld?: { x: number; z: number };
  nextId?: () => string;
  maxAttemptsPerNode?: number;
}

/**
 * Picks up to `countToAdd` new node positions. Bounded (never loops forever): when the field is too crowded
 * fewer nodes than requested are returned. Positions are snapped to wire resolution so server and client agree.
 */
export function spawnRandomGatherNodesWorld(
  map: FieldMapDef,
  cfg: FieldMiningConfig,
  existingNodes: readonly GatherNodeState[],
  countToAdd: number,
  opts: SpawnOreOptions = {},
): GatherNodeState[] {
  const rng = opts.rng ?? Math.random;
  const lifeLevel = opts.lifeLevel ?? 1;
  const attempts = Math.max(1, Math.floor(opts.maxAttemptsPerNode ?? 80));
  const u = map.units;
  const loX = map.bounds.minX / u + cfg.paddingWorld;
  const hiX = map.bounds.maxX / u - cfg.paddingWorld;
  const loZ = map.bounds.minZ / u + cfg.paddingWorld;
  const hiZ = map.bounds.maxZ / u - cfg.paddingWorld;
  if (!(hiX > loX) || !(hiZ > loZ)) return [];

  const spawn = decodeFieldCoord(map.spawns.default.x, map.spawns.default.z, u);
  const usedIds = new Set(existingNodes.map((n) => n.id));
  const activity = cfg.activity ?? 'mining';
  const idPrefix = activity === 'logging' ? 'tree_' : 'ore_';
  let idSeq = 0;
  const nextId =
    opts.nextId ??
    (() => {
      let id: string;
      do id = `${idPrefix}${++idSeq}`;
      while (usedIds.has(id));
      return id;
    });

  const placed: GatherNodeState[] = [];
  const total = Math.max(0, Math.floor(countToAdd));
  for (let n = 0; n < total; n++) {
    // The emptiest area (by share of its cap) gets the next node, so every corner of a big field stays worth a visit.
    const area = cfg.zones && emptiestZone(cfg.zones, [...existingNodes, ...placed], rng);
    if (cfg.zones && !area) break;
    for (let attempt = 0; attempt < attempts; attempt++) {
      const wire = area
        ? encodeFieldCoord(area.x0 + rng() * (area.x1 - area.x0), area.z0 + rng() * (area.z1 - area.z0), u)
        : encodeFieldCoord(loX + rng() * (hiX - loX), loZ + rng() * (hiZ - loZ), u);
      const x = wire.x / u;
      const z = wire.z / u;
      if (x < loX || x > hiX || z < loZ || z > hiZ) continue;
      if (!isFieldPointClear(map, wire.x, wire.z)) continue;
      if (cfg.roadHalfWidthWorld && Math.abs(x) < cfg.roadHalfWidthWorld) continue;
      if (getFieldGroundSample(map, x, z).onRamp) continue;
      if (map.layout && warpNear(map.layout, x, z)) continue;
      if (!findStandingPointForNodeWorld(map, x, z)) continue;
      if (Math.hypot(x - spawn.x, z - spawn.z) < cfg.spawnExclusionRadiusWorld) continue;
      if (opts.avoidPointWorld && Math.hypot(x - opts.avoidPointWorld.x, z - opts.avoidPointWorld.z) < cfg.playerAvoidRadiusWorld) continue;
      const crowded = existingNodes.some((o) => Math.hypot(x - o.xWorld, z - o.zWorld) < cfg.minNodeDistanceWorld)
        || placed.some((o) => Math.hypot(x - o.xWorld, z - o.zWorld) < cfg.minNodeDistanceWorld);
      if (crowded) continue;
      const tier = rollGatherNodeTier(activity, lifeLevel, rng);
      const maxHp = GATHER_NODES[tier].maxHp;
      placed.push({ id: nextId(), tier, xWorld: x, zWorld: z, hp: maxHp, maxHp });
      break;
    }
  }
  return placed;
}

/** Backward-compatible mining wrapper (guarantees mining-only tiers). */
export function spawnRandomOreNodesWorld(
  map: FieldMapDef,
  cfg: FieldMiningConfig,
  existingNodes: readonly OreNodeState[],
  countToAdd: number,
  opts: SpawnOreOptions = {},
): OreNodeState[] {
  return spawnRandomGatherNodesWorld(map, { ...cfg, activity: 'mining' }, existingNodes, countToAdd, opts) as OreNodeState[];
}

/** Applies one swing. HP never drops below 0 and `dealt` is the HP actually removed. */
export function applyOreNodeHit<T extends GatherNodeState>(node: T, damage: number): { next: T; dealt: number; broken: boolean } {
  const dmg = Number.isFinite(damage) ? Math.max(0, damage) : 0;
  const hp = Math.max(0, node.hp - dmg);
  return { next: { ...node, hp }, dealt: node.hp - hp, broken: hp <= 0 };
}

const ENHANCE_STONE_DROP = { name: '강화석', rarity: 'rare', color: '#7FD6C2' } as const satisfies Pick<MineDropItem, 'name' | 'rarity' | 'color'>;
/** Extra bonus-drop chance per life level above 1, capped so it stays a gentle nudge. */
const BONUS_CHANCE_PER_LEVEL = 0.002;
const BONUS_CHANCE_CAP = 0.06;

/** Rolls the loot and life EXP of a fully harvested node. */
export function rollGatherNodeDrops(tier: GatherNodeTier, lifeLevel: number, rng: () => number = Math.random): { drops: MineDropItem[]; lifeExp: number } {
  const def = GATHER_NODES[tier];
  const lv = clampInt(lifeLevel, 1, LIFE_MAX_LEVEL, 1);
  const material = (id: LifeMaterialId, amount: number): MineDropItem => {
    const m = LIFE_MATERIALS[id];
    return { kind: 'life_material', materialId: id, name: m.name, rarity: m.rarity, color: m.color, amount };
  };
  const span = def.maxDrops - def.minDrops + 1;
  const primary = def.minDrops + Math.min(span - 1, Math.floor(rng() * span));
  const drops: MineDropItem[] = [material(def.primaryMat, primary)];
  const bonusChance = def.bonusChance + Math.min(BONUS_CHANCE_CAP, (lv - 1) * BONUS_CHANCE_PER_LEVEL);
  if (def.bonusMat && rng() < bonusChance) drops.push(material(def.bonusMat, 1));
  if (def.enhanceStoneChance > 0 && rng() < def.enhanceStoneChance) drops.push({ kind: 'enhance_stone', ...ENHANCE_STONE_DROP, amount: 1 });
  return { drops, lifeExp: def.lifeExp };
}

/** Backward-compatible mining wrapper. */
export function rollOreNodeDrops(tier: OreVeinTier, lifeLevel: number, rng: () => number = Math.random): { drops: MineDropItem[]; lifeExp: number } {
  return rollGatherNodeDrops(tier, lifeLevel, rng);
}

// ───────────────────────── Fishing ─────────────────────────

/** Beveled octagon (world units). `bevel` defaults to LAKE_OCTAGON_BEVEL. */
export interface FishingOctagonShape {
  kind: 'octagon';
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  bevel?: number;
}

/** Axis-aligned rectangle (world units). */
export interface FishingRectShape {
  kind: 'rect';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type FishingWaterShape = FishingOctagonShape | FishingRectShape;

/**
 * One fishable body of water. Zones may overlap in X/Z (e.g. a river mouth inside a lake) and may sit at
 * different heights; every zone shares the same catch table (FISHING_CATCHES).
 */
export interface FishingWaterZone {
  id: string;
  name: string;
  shape: FishingWaterShape;
  /** World Y of the water surface (bobber / splash / bite UI height). */
  waterY: number;
  /** World Y of the walkable shore a player must stand on to fish this zone. */
  shoreY: number;
  /** Channel floor Y for recessed rect channels cut into a platform. Defaults to waterY - 0.36. */
  bottomY?: number;
  /** Terrain platform this zone is recessed into (2F rivers). Omit for zones cut into the 1F floor. */
  platformId?: string;
}

/** Continuous 1F floor cutout (lake + river channel) rendered as one recessed basin. Render-only. */
export interface FishingBasinDef {
  id: string;
  /** Simple polygon (world X/Z), any winding, strictly inside the 1F floor rectangle. */
  outline: readonly { x: number; z: number }[];
  waterY: number;
  bottomY: number;
}

/** South-facing waterfall dropping from an upper zone edge into lower water. Render-only. */
export interface FishingWaterfallDef {
  id: string;
  minX: number;
  maxX: number;
  /** World Z of the cliff edge the water spills over. */
  z: number;
  topY: number;
  bottomY: number;
}

export interface FieldFishingConfig {
  waterZones: readonly FishingWaterZone[];
  basins?: readonly FishingBasinDef[];
  waterfalls?: readonly FishingWaterfallDef[];
  castRangeWorld: number;
  minWaitSec: number;
  maxWaitSec: number;
  biteWindowSec: number;
  enhanceStoneChance: number;
}

export type FishingCatchTier = 'silver_crucian' | 'golden_carp' | 'amber_trout' | 'sun_koi';

export interface FishingCatchDef {
  id: FishingCatchTier;
  materialId: LifeMaterialId;
  name: string;
  rarity: ItemRarity;
  color: string;
  lifeExp: number;
  baseWeight: number;
  levelShift: number;
}

export const FISHING_CATCHES: Record<FishingCatchTier, FishingCatchDef> = {
  silver_crucian: {
    id: 'silver_crucian', materialId: 'silver_crucian', name: '은빛 붕어', rarity: 'common', color: '#8ECAE6',
    lifeExp: 16, baseWeight: 55, levelShift: -18,
  },
  golden_carp: {
    id: 'golden_carp', materialId: 'golden_carp', name: '황금 잉어', rarity: 'uncommon', color: '#F4A261',
    lifeExp: 30, baseWeight: 28, levelShift: 4,
  },
  amber_trout: {
    id: 'amber_trout', materialId: 'amber_trout', name: '잔광 송어', rarity: 'rare', color: '#E9C46A',
    lifeExp: 52, baseWeight: 13, levelShift: 8,
  },
  sun_koi: {
    id: 'sun_koi', materialId: 'sun_koi', name: '태양 비단잉어', rarity: 'epic', color: '#E76F51',
    lifeExp: 80, baseWeight: 4, levelShift: 6,
  },
};

const FISHING_TIERS: readonly FishingCatchTier[] = ['silver_crucian', 'golden_carp', 'amber_trout', 'sun_koi'];

export interface FishingCatchRoll {
  materialId: LifeMaterialId;
  name: string;
  rarity: ItemRarity;
  color: string;
  lifeExp: number;
  enhanceStone: boolean;
}

/** Weighted fish catch roll; higher life levels gently favor rarer fish. */
export function rollFishingCatch(
  lifeLevel: number,
  enhanceStoneChance = 0.05,
  rng: () => number = Math.random,
): FishingCatchRoll {
  const chances = tierChances(FISHING_TIERS.map((tier) => FISHING_CATCHES[tier]), lifeLevel);
  let roll = rng();
  let picked = FISHING_CATCHES[FISHING_TIERS[FISHING_TIERS.length - 1]];
  for (let i = 0; i < FISHING_TIERS.length; i++) {
    roll -= chances[i];
    if (roll < 0) {
      picked = FISHING_CATCHES[FISHING_TIERS[i]];
      break;
    }
  }
  return {
    materialId: picked.materialId,
    name: picked.name,
    rarity: picked.rarity,
    color: picked.color,
    lifeExp: picked.lifeExp,
    enhanceStone: enhanceStoneChance > 0 && rng() < enhanceStoneChance,
  };
}

export const LAKE_OCTAGON_BEVEL = 0.34;
/** Max |playerGroundY - zone.shoreY| for a player to count as standing on that zone's shore. */
export const FISHING_SHORE_Y_TOLERANCE = 0.5;
/** Default water depth of recessed rect channels when `bottomY` is omitted. */
export const FISHING_DEFAULT_CHANNEL_DEPTH = 0.36;
/** Max |clickWaterY - zone.waterY| when matching a raycast water hit to a zone. */
const WATER_Y_MATCH_TOLERANCE = 0.35;

export interface FishingWaterPoint {
  x: number;
  z: number;
}

/** Channel floor Y of a zone. */
export function getWaterZoneBottomY(zone: FishingWaterZone): number {
  return zone.bottomY ?? zone.waterY - FISHING_DEFAULT_CHANNEL_DEPTH;
}

/** Outline vertices (world X/Z) of a water shape, optionally inset inward. */
export function getWaterShapeOutline(shape: FishingWaterShape, inset = 0): FishingWaterPoint[] {
  if (shape.kind === 'rect') {
    const i = Math.max(0, Math.min(inset, (shape.maxX - shape.minX) / 2 - 0.05, (shape.maxZ - shape.minZ) / 2 - 0.05));
    return [
      { x: shape.minX + i, z: shape.minZ + i },
      { x: shape.maxX - i, z: shape.minZ + i },
      { x: shape.maxX - i, z: shape.maxZ - i },
      { x: shape.minX + i, z: shape.maxZ - i },
    ];
  }
  const rx = Math.max(0.2, shape.radiusX - inset);
  const rz = Math.max(0.2, shape.radiusZ - inset);
  const cx = shape.centerX;
  const cz = shape.centerZ;
  const b = shape.bevel ?? LAKE_OCTAGON_BEVEL;
  const kx = rx * (1 - b);
  const kz = rz * (1 - b);
  return [
    { x: cx + kx, z: cz - rz },
    { x: cx + rx, z: cz - kz },
    { x: cx + rx, z: cz + kz },
    { x: cx + kx, z: cz + rz },
    { x: cx - kx, z: cz + rz },
    { x: cx - rx, z: cz + kz },
    { x: cx - rx, z: cz - kz },
    { x: cx - kx, z: cz - rz },
  ];
}

function octagonNorm(s: FishingOctagonShape, x: number, z: number): number {
  const ax = Math.abs(x - s.centerX) / Math.max(0.01, s.radiusX);
  const az = Math.abs(z - s.centerZ) / Math.max(0.01, s.radiusZ);
  return Math.max(ax, az, (ax + az) / (2 - (s.bevel ?? LAKE_OCTAGON_BEVEL)));
}

/** True when (x, z) lies inside (or on the edge of) the shape. */
export function isPointInWaterShape(shape: FishingWaterShape, x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (shape.kind === 'rect') return x >= shape.minX && x <= shape.maxX && z >= shape.minZ && z <= shape.maxZ;
  return octagonNorm(shape, x, z) <= 1;
}

function distanceToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/** Euclidean distance from (x, z) to the shape (0 when inside). */
export function distanceToWaterShape(shape: FishingWaterShape, x: number, z: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return Infinity;
  if (isPointInWaterShape(shape, x, z)) return 0;
  if (shape.kind === 'rect') {
    const dx = Math.max(shape.minX - x, 0, x - shape.maxX);
    const dz = Math.max(shape.minZ - z, 0, z - shape.maxZ);
    return Math.hypot(dx, dz);
  }
  const verts = getWaterShapeOutline(shape);
  let best = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % verts.length];
    best = Math.min(best, distanceToSegment(x, z, a.x, a.z, b.x, b.z));
  }
  return best;
}

function shoreMatches(zone: FishingWaterZone, playerY?: number): boolean {
  return typeof playerY !== 'number' || !Number.isFinite(playerY) || Math.abs(zone.shoreY - playerY) <= FISHING_SHORE_Y_TOLERANCE;
}

/**
 * Zone containing (x, z). When `waterY` is given (a raycast hit height), only zones whose surface is within
 * tolerance of it match and the closest surface wins; otherwise the first containing zone in list order wins.
 */
export function findWaterZoneAt(cfg: FieldFishingConfig, x: number, z: number, waterY?: number): FishingWaterZone | null {
  const useY = typeof waterY === 'number' && Number.isFinite(waterY);
  let best: FishingWaterZone | null = null;
  let bestDy = Infinity;
  for (const zone of cfg.waterZones) {
    if (!isPointInWaterShape(zone.shape, x, z)) continue;
    if (!useY) return zone;
    const dy = Math.abs(zone.waterY - (waterY as number));
    if (dy <= WATER_Y_MATCH_TOLERANCE && dy < bestDy) {
      best = zone;
      bestDy = dy;
    }
  }
  return best;
}

/**
 * Nearest zone the player can fish from where they stand: within `castRangeWorld` of the water and, when
 * `playerY` is known, standing on that zone's shore level (so 1F players never fish the 2F river and vice versa).
 * Ties keep list order.
 */
export function findNearestFishableZone(
  cfg: FieldFishingConfig,
  x: number,
  z: number,
  playerY?: number,
  accept?: (zone: FishingWaterZone) => boolean,
): { zone: FishingWaterZone; distance: number } | null {
  let best: { zone: FishingWaterZone; distance: number } | null = null;
  for (const zone of cfg.waterZones) {
    if (!shoreMatches(zone, playerY)) continue;
    if (accept && !accept(zone)) continue;
    const distance = distanceToWaterShape(zone.shape, x, z);
    if (distance > cfg.castRangeWorld) continue;
    if (!best || distance < best.distance) best = { zone, distance };
  }
  return best;
}

/** True when world coordinate (x, z) lies inside any water zone (any height). */
export function isPointInLake(cfg: FieldFishingConfig, x: number, z: number): boolean {
  return cfg.waterZones.some((zone) => isPointInWaterShape(zone.shape, x, z));
}

/** True when the player is within `castRangeWorld` of any zone fishable from their shore level. */
export function isNearLakeShore(cfg: FieldFishingConfig, x: number, z: number, playerY?: number): boolean {
  return findNearestFishableZone(cfg, x, z, playerY) !== null;
}

export interface FishingCastTarget {
  x: number;
  z: number;
  zoneId: string;
  waterY: number;
}

/** Pulls a point that is already inside the shape away from its edges so the bobber never sits on the bank. */
function castPointInsideShape(shape: FishingWaterShape, x: number, z: number): FishingWaterPoint {
  if (shape.kind === 'rect') {
    const mx = Math.min(0.6, (shape.maxX - shape.minX) * 0.25);
    const mz = Math.min(0.6, (shape.maxZ - shape.minZ) * 0.25);
    return {
      x: Math.max(shape.minX + mx, Math.min(shape.maxX - mx, x)),
      z: Math.max(shape.minZ + mz, Math.min(shape.maxZ - mz, z)),
    };
  }
  const norm = octagonNorm(shape, x, z);
  const scale = norm > 0.8 ? 0.8 / norm : 1;
  return { x: shape.centerX + (x - shape.centerX) * scale, z: shape.centerZ + (z - shape.centerZ) * scale };
}

/** Bobber landing point for a cast thrown from the shore toward the water. */
function castPointFromShore(shape: FishingWaterShape, px: number, pz: number): FishingWaterPoint {
  if (shape.kind === 'rect') return castPointInsideShape(shape, px, pz);
  const norm = octagonNorm(shape, px, pz);
  if (norm < 1e-4) return { x: shape.centerX, z: shape.centerZ + shape.radiusZ * 0.45 };
  const shoreX = shape.centerX + (px - shape.centerX) / norm;
  const shoreZ = shape.centerZ + (pz - shape.centerZ) / norm;
  const dirX = shape.centerX - shoreX;
  const dirZ = shape.centerZ - shoreZ;
  const len = Math.max(0.01, Math.hypot(dirX, dirZ));
  const castIn = Math.min(2.0, len * 0.55);
  return { x: shoreX + (dirX / len) * castIn, z: shoreZ + (dirZ / len) * castIn };
}

/** Northernmost world Z of a water shape. */
function waterShapeMinZ(shape: FishingWaterShape): number {
  return shape.kind === 'rect' ? shape.minZ : shape.centerZ - shape.radiusZ;
}

/**
 * Auto-cast filter for a player standing on an X-axis bridge deck: the camera looks north from the south, so water
 * north of the deck is drawn under the planks. Only zones entirely south of the deck (camera side) are accepted.
 * Returns undefined when the player is not on such a bridge.
 */
function bridgeCameraSideFilter(
  bridges: readonly FieldBridgeDef[] | undefined,
  x: number,
  z: number,
): ((zone: FishingWaterZone) => boolean) | undefined {
  const deck = bridges?.find((b) => b.axis === 'x' && x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
  if (!deck) return undefined;
  return (zone) => waterShapeMinZ(zone.shape) >= deck.maxZ - 1e-6;
}

/**
 * Bobber target for a cast, or null when no water is fishable from where the player stands.
 * A click inside a zone the player can fish lands there (kept off the bank); otherwise the cast goes into the
 * nearest fishable zone. When `bridges` is given and the player stands on an X-axis deck, the automatic cast
 * prefers water on the camera (south) side of the deck so the bobber is never hidden under the planks.
 * The result carries the matched zone's surface height.
 */
export function computeCastTarget(
  cfg: FieldFishingConfig,
  playerX: number,
  playerZ: number,
  clickWorld?: { x: number; z: number; waterY?: number },
  playerY?: number,
  bridges?: readonly FieldBridgeDef[],
): FishingCastTarget | null {
  if (clickWorld) {
    const zone = findWaterZoneAt(cfg, clickWorld.x, clickWorld.z, clickWorld.waterY);
    if (zone && shoreMatches(zone, playerY) && distanceToWaterShape(zone.shape, playerX, playerZ) <= cfg.castRangeWorld) {
      const p = castPointInsideShape(zone.shape, clickWorld.x, clickWorld.z);
      return { x: p.x, z: p.z, zoneId: zone.id, waterY: zone.waterY };
    }
  }
  const cameraSide = bridgeCameraSideFilter(bridges, playerX, playerZ);
  const near =
    (cameraSide && findNearestFishableZone(cfg, playerX, playerZ, playerY, cameraSide)) ||
    findNearestFishableZone(cfg, playerX, playerZ, playerY);
  if (!near) return null;
  const p = castPointFromShore(near.zone.shape, playerX, playerZ);
  return { x: p.x, z: p.z, zoneId: near.zone.id, waterY: near.zone.waterY };
}
