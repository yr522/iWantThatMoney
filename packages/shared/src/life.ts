/**
 * Life (생활) level, life materials and the compact mining field rules (docs: Life Level + solaris_mine plan).
 *
 * Everything here is pure and data-driven so the client scene, the private server and the tests share one source.
 * All mining distances are in WORLD units (wire units / `map.units`) unless a name says otherwise.
 */
import {
  decodeFieldCoord, encodeFieldCoord, getFieldGroundSample, isFieldPointClear,
  type FieldMapDef,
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

export const LIFE_SKILL_IDS = ['mining', 'logging', 'farming', 'fishing', 'ranching', 'cooking'] as const;
export type LifeSkillId = (typeof LIFE_SKILL_IDS)[number];
/** The licences that grew out of the one shared life level. Later ones start at Lv.1 for everybody. */
const SHARED_LEVEL_SKILLS: readonly LifeSkillId[] = ['mining', 'logging', 'farming', 'fishing'];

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
  ranching: { id: 'ranching', name: '목축', license: '목축 면허' },
  cooking: { id: 'cooking', name: '요리', license: '요리 면허' },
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
  kind: '채광' | '벌목' | '농사' | '낚시' | '목축';
  desc: string;
}

export const LIFE_MATERIALS = {
  copper_ore: { id: 'copper_ore', name: '구리 원석', rarity: 'common', color: '#D98A54', kind: '채광', desc: '광산의 구리 광맥에서 캐낸 기본 광석입니다.' },
  iron_ore: { id: 'iron_ore', name: '철 원석', rarity: 'uncommon', color: '#8FA3B8', kind: '채광', desc: '단단한 철 광맥에서 캐낸 제련용 광석입니다.' },
  amber_quartz: { id: 'amber_quartz', name: '잔광 석영', rarity: 'rare', color: '#E8B84B', kind: '채광', desc: '낮의 빛이 스며든 희귀 석영 원석입니다.' },
  salt: { id: 'salt', name: '소금', rarity: 'common', color: '#F0F2F6', kind: '채광', desc: '광산의 암염 광맥에서 캐낸 천연 소금입니다. 요리에 간을 맞출 때 씁니다.' },
  sun_crystal: { id: 'sun_crystal', name: '태양 결정석', rarity: 'epic', color: '#C97CF2', kind: '채광', desc: '깊은 광맥에서 드물게 발견되는 고순도 결정입니다.' },
  pine_log: { id: 'pine_log', name: '소나무 원목', rarity: 'common', color: '#B6834D', kind: '벌목', desc: '벌목장의 소나무에서 베어낸 기본 목재입니다.' },
  oak_log: { id: 'oak_log', name: '참나무 원목', rarity: 'uncommon', color: '#8A5B36', kind: '벌목', desc: '단단한 참나무에서 얻은 튼튼한 목재입니다.' },
  amber_sap: { id: 'amber_sap', name: '잔광 수액', rarity: 'rare', color: '#E3A43B', kind: '벌목', desc: '고목의 수피에서 채취한 황금빛 수액입니다.' },
  tomato: { id: 'tomato', name: '토마토', rarity: 'uncommon', color: '#cd3f2e', kind: '농사', desc: '농장에서 기른 토마토.' },
  potato: { id: 'potato', name: '감자', rarity: 'common', color: '#dba153', kind: '농사', desc: '농장에서 기른 감자.' },
  strawberry: { id: 'strawberry', name: '딸기', rarity: 'rare', color: '#f74763', kind: '농사', desc: '농장에서 기른 딸기.' },
  brown_cap: { id: 'brown_cap', name: '갈색송이', rarity: 'common', color: '#a5633a', kind: '벌목', desc: '벌목장 나무 그늘에서 채집한 갈색송이.' },
  milk_cap: { id: 'milk_cap', name: '우윳빛 버섯', rarity: 'uncommon', color: '#ffebc4', kind: '벌목', desc: '벌목장 나무 그늘에서 채집한 우윳빛 버섯.' },
  mackerel: { id: 'mackerel', name: '줄무늬 고등어', rarity: 'common', color: '#599dc9', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 줄무늬 고등어.' },
  jack_fish: { id: 'jack_fish', name: '푸른 전갱이', rarity: 'common', color: '#41bbc9', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 푸른 전갱이.' },
  red_bream: { id: 'red_bream', name: '붉은 도미', rarity: 'uncommon', color: '#fb8076', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 붉은 도미.' },
  tuna: { id: 'tuna', name: '은빛 참치', rarity: 'rare', color: '#567cc8', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 은빛 참치.' },
  moon_fish: { id: 'moon_fish', name: '달빛 개복치', rarity: 'epic', color: '#adabfe', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 달빛 개복치.' },
  star_jelly: { id: 'star_jelly', name: '유리별 해파리', rarity: 'epic', color: '#e593ff', kind: '낚시', desc: '솔라리스 연안에서 건져 올린 유리별 해파리.' },
  acorn: { id: 'acorn', name: '도토리', rarity: 'common', color: '#8C5A2B', kind: '벌목', desc: '벌목장의 참나무에서 떨어지는 통통한 도토리입니다. 다람쥐가 무척 좋아합니다.' },
  sun_heartwood: { id: 'sun_heartwood', name: '태양 심재', rarity: 'epic', color: '#D96B52', kind: '벌목', desc: '오래된 잔광 고목 깊은 곳에서 드물게 나오는 심재입니다.' },
  wheat_grain: { id: 'wheat_grain', name: '황금 밀알', rarity: 'common', color: '#E3B94E', kind: '농사', desc: '농장에서 키운 햇밀에서 털어 낸 황금빛 낟알입니다.' },
  amber_carrot: { id: 'amber_carrot', name: '호박빛 당근', rarity: 'uncommon', color: '#E57C3C', kind: '농사', desc: '농장 흙에서 뽑아낸 호박빛으로 익은 당근입니다.' },
  moon_berry: { id: 'moon_berry', name: '달빛 열매', rarity: 'rare', color: '#7C93E8', kind: '농사', desc: '농장에서 정성껏 키워야 맺히는 푸르스름한 열매입니다.' },
  silver_crucian: { id: 'silver_crucian', name: '은빛 붕어', rarity: 'common', color: '#8ECAE6', kind: '낚시', desc: '잔광 낚시터 호수에서 가장 흔히 낚이는 은빛 민물고기입니다.' },
  golden_carp: { id: 'golden_carp', name: '황금 잉어', rarity: 'uncommon', color: '#F4A261', kind: '낚시', desc: '햇살을 받아 비늘이 금빛으로 반짝이는 묵직한 잉어입니다.' },
  amber_trout: { id: 'amber_trout', name: '잔광 송어', rarity: 'rare', color: '#E9C46A', kind: '낚시', desc: '호수 깊은 물목에서 힘차게 입질하는 희귀한 송어입니다.' },
  sun_koi: { id: 'sun_koi', name: '태양 비단잉어', rarity: 'epic', color: '#E76F51', kind: '낚시', desc: '전설적인 붉은빛 지느러미를 지닌 진귀한 비단잉어입니다.' },
  rabbit_fur: { id: 'rabbit_fur', name: '토끼털', rarity: 'common', color: '#E9DCC9', kind: '목축', desc: '목장 토끼를 빗겨 모은 보드라운 털입니다. 목장지기가 사 갑니다.' },
  sheep_wool: { id: 'sheep_wool', name: '양털', rarity: 'common', color: '#F3EFE4', kind: '목축', desc: '구름마루 목장의 양에게서 깎은 폭신한 털입니다. 목장지기가 사 갑니다.' },
  fresh_milk: { id: 'fresh_milk', name: '신선한 우유', rarity: 'uncommon', color: '#FFFDF6', kind: '목축', desc: '목장 소에게서 갓 짠 고소한 우유입니다. 목장지기가 사 갑니다.' },
  fresh_egg: { id: 'fresh_egg', name: '달걀', rarity: 'common', color: '#FFF6E0', kind: '목축', desc: '목장의 닭이 낳은 따끈하고 신선한 달걀입니다. 목장지기가 사 갑니다.' },
  artisan_cheese: { id: 'artisan_cheese', name: '수제 치즈', rarity: 'rare', color: '#F2C14E', kind: '목축', desc: '신선한 우유를 정성껏 데우고 저어 만든 고소한 수제 치즈입니다.' },
  golden_butter: { id: 'golden_butter', name: '황금 버터', rarity: 'epic', color: '#FFD95A', kind: '목축', desc: '치즈 단계를 넘어 오래 저어 완성한 진하고 부드러운 황금빛 버터입니다.' },
} as const satisfies Record<string, LifeMaterialDef>;

/** One item at a time. Sea fish and lake fish with the same rarity fetch the same price. */
export const PRODUCE_PRICES:Partial<Record<keyof typeof LIFE_MATERIALS,number>>={
  tomato:20,potato:10,strawberry:35,brown_cap:3,milk_cap:6,
  silver_crucian:3,golden_carp:6,amber_trout:12,sun_koi:24,
  mackerel:3,jack_fish:3,red_bream:6,tuna:12,moon_fish:24,star_jelly:24,
};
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
 * The licences of a character. One saved before licences existed had a single shared life level: the four licences of
 * that time start from it, so nobody loses gathering power. A skill added later starts at Lv.1.
 */
export function getLifeLicenses(profile: LifeProfileFields): LifeLicenses {
  const saved = profile.lifeLicenses && typeof profile.lifeLicenses === 'object' ? profile.lifeLicenses : null;
  return Object.fromEntries(
    LIFE_SKILL_IDS.map((id) => [
      id,
      saved ? normalizeLicense(saved[id]?.level, saved[id]?.exp)
        : SHARED_LEVEL_SKILLS.includes(id) ? normalizeLicense(profile.lifeLevel, profile.lifeExp) : { level: 1, exp: 0 },
    ]),
  ) as LifeLicenses;
}

/** Adds EXP to one licence only; the others stay as they are. */
export function gainLicenseExp(licenses: LifeLicenses, skill: LifeSkillId, gainExp: number): { licenses: LifeLicenses; result: LifeExpResult } {
  const result = applyLifeExpGain(licenses[skill].level, licenses[skill].exp, gainExp);
  return { licenses: { ...licenses, [skill]: { level: result.lifeLevel, exp: result.lifeExp } }, result };
}

const totalLifeExp = (level: number, exp: number) => LIFE_EXP_TABLE.slice(0, level - 1).reduce((sum, need) => sum + need, exp);

/**
 * A page opened before licences existed still raises the old shared level and sends the licences back untouched.
 * What it earned goes to the four of that time, like the shared level itself did. Pages that know licences never raise the old
 * level, so nothing happens for them.
 */
export function carrySharedLifeExp<T extends LifeProfileFields>(stored: LifeProfileFields, incoming: T): T {
  const was = normalizeLicense(stored.lifeLevel, stored.lifeExp);
  const now = normalizeLicense(incoming.lifeLevel, incoming.lifeExp);
  const earned = totalLifeExp(now.level, now.exp) - totalLifeExp(was.level, was.exp);
  let licenses = getLifeLicenses(incoming);
  if (earned <= 0 || JSON.stringify(licenses) !== JSON.stringify(getLifeLicenses(stored))) return incoming;
  for (const id of SHARED_LEVEL_SKILLS) licenses = gainLicenseExp(licenses, id, earned).licenses;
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

export type OreVeinTier = 'copper_vein' | 'salt_vein' | 'iron_vein' | 'quartz_vein';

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
  /** Side drops, each rolled on its own after the primary, bonus and enhance stone. */
  extraDrops?: readonly GatherExtraDrop[];
}

/** One side drop: `chance` to drop `min`..`max` (both default 1). */
export interface GatherExtraDrop {
  mat: LifeMaterialId;
  chance: number;
  min?: number;
  max?: number;
}

export type LoggingTreeTier = 'pine_tree' | 'oak_tree' | 'sunwood_tree';
export type GatherNodeTier = OreVeinTier | LoggingTreeTier | 'brown_cap' | 'milk_cap';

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
    primaryMat: 'copper_ore', bonusMat: 'iron_ore', bonusChance: 0.15, enhanceStoneChance: 0, minDrops: 2, maxDrops: 3, baseWeight: 45,
  },
  salt_vein: {
    id: 'salt_vein', name: '암염 광맥', maxHp: 30, swingIntervalSec: 0.65, lifeExp: 20, color: '#EEF2F7',
    primaryMat: 'salt', bonusMat: 'salt', bonusChance: 0.2, enhanceStoneChance: 0, minDrops: 2, maxDrops: 3, baseWeight: 20,
  },
  iron_vein: {
    id: 'iron_vein', name: '철 광맥', maxHp: 50, swingIntervalSec: 0.7, lifeExp: 32, color: '#8FA3B8',
    primaryMat: 'iron_ore', bonusMat: 'amber_quartz', bonusChance: 0.2, enhanceStoneChance: 0.04, minDrops: 2, maxDrops: 3, baseWeight: 25,
  },
  quartz_vein: {
    id: 'quartz_vein', name: '잔광 석영맥', maxHp: 75, swingIntervalSec: 0.75, lifeExp: 55, color: '#E8B84B',
    primaryMat: 'amber_quartz', bonusMat: 'sun_crystal', bonusChance: 0.25, enhanceStoneChance: 0.12, minDrops: 2, maxDrops: 3, baseWeight: 10,
  },
};

/** The best tier stays last: bestGatherNodeChance reads the last entry. */
const ORE_TIERS: readonly OreVeinTier[] = ['copper_vein', 'salt_vein', 'iron_vein', 'quartz_vein'];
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
    extraDrops: [{ mat: 'acorn', chance: 0.6, min: 1, max: 1 }],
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
  copper_vein: miningNode('copper_vein', -15, 1.65),
  salt_vein: miningNode('salt_vein', -5, 1.7),
  iron_vein: miningNode('iron_vein', 8, 1.8),
  quartz_vein: miningNode('quartz_vein', 12, 1.95),
  ...LOGGING_TREES,
  brown_cap: mushroomNode('brown_cap', 14),
  milk_cap: mushroomNode('milk_cap', 6),
};

function mushroomNode(id: 'brown_cap' | 'milk_cap', baseWeight: number): GatherNodeDef {
  const { name, color } = LIFE_MATERIALS[id];
  return { id, name, color, activity: 'logging', primaryMat: id, maxHp: 1, swingIntervalSec: 0.65,
    lifeExp: 6, minDrops: 2, maxDrops: 2, bonusChance: 0, enhanceStoneChance: 0,
    baseWeight, levelShift: 0, heightWorld: 1.1 };
}

const TIERS_BY_ACTIVITY: Record<GatherActivity, readonly GatherNodeTier[]> = { mining: ORE_TIERS, logging: ['brown_cap', 'milk_cap', ...LOGGING_TIERS] };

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
  for (const extra of def.extraDrops ?? []) {
    if (!(rng() < extra.chance)) continue;
    const rawMin = typeof extra.min === 'number' && Number.isFinite(extra.min) ? extra.min : 1;
    const rawMax = typeof extra.max === 'number' && Number.isFinite(extra.max) ? extra.max : rawMin;
    const min = Math.max(1, Math.floor(rawMin));
    const max = Math.max(min, Math.floor(rawMax));
    // A fixed amount draws nothing more, so one extra entry costs exactly one roll.
    const amount = max === min ? min : min + Math.min(max - min, Math.floor(rng() * (max - min + 1)));
    drops.push(material(extra.mat, amount));
  }
  return { drops, lifeExp: def.lifeExp };
}

/** Backward-compatible mining wrapper. */
export function rollOreNodeDrops(tier: OreVeinTier, lifeLevel: number, rng: () => number = Math.random): { drops: MineDropItem[]; lifeExp: number } {
  return rollGatherNodeDrops(tier, lifeLevel, rng);
}

// ───────────────────────── Fishing ─────────────────────────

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
  waterfalls?: readonly FishingWaterfallDef[];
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
const SEA_VARIANTS = {
  silver_crucian: ['mackerel','jack_fish'], golden_carp: ['red_bream'], amber_trout: ['tuna'], sun_koi: ['moon_fish','star_jelly'],
} as const;

export function rollFishingCatch(
  lifeLevel: number,
  enhanceStoneChance = 0.05,
  rng: () => number = Math.random,
  sea = false,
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
  const variants = SEA_VARIANTS[picked.id];
  const materialId = sea ? variants[Math.floor(rng() * variants.length)] : picked.materialId;
  const { name, rarity, color } = LIFE_MATERIALS[materialId];
  return {
    materialId, name, rarity, color,
    lifeExp: picked.lifeExp,
    enhanceStone: enhanceStoneChance > 0 && rng() < enhanceStoneChance,
  };
}

// ───────────────────────── Licence effects & milestones (docs/31) ─────────────────────────

/** Linear licence effect: `atFirst` at Lv.1, `atMax` at the cap. The level is clamped to 1..LIFE_MAX_LEVEL. */
export function lifeLevelLerp(level: number, atFirst: number, atMax: number): number {
  const lv = clampInt(level, 1, LIFE_MAX_LEVEL, 1);
  return atFirst + ((atMax - atFirst) * (lv - 1)) / (LIFE_MAX_LEVEL - 1);
}

/** Lv.1 and Lv.30 ends of the farming licence effects. `farm.ts` turns them into rules. */
export const FARMING_LEVEL_CURVES = {
  /** Chance (0..1) that a harvest is bountiful. */
  bonusHarvestChance: [0.03, 0.25],
  /** Share (0..1) taken off the seed price. */
  seedDiscountRate: [0, 0.2],
  /** Multiplier on the chance that tilling lifts a tile grade. */
  tillUpgradeMult: [1, 1.5],
} as const satisfies Record<string, readonly [number, number]>;

export interface FarmingLevelEffects {
  bonusHarvestChance: number;
  seedDiscountRate: number;
  tillUpgradeMult: number;
}

export function getFarmingLevelEffects(level: number): FarmingLevelEffects {
  const c = FARMING_LEVEL_CURVES;
  return {
    bonusHarvestChance: lifeLevelLerp(level, ...c.bonusHarvestChance),
    seedDiscountRate: lifeLevelLerp(level, ...c.seedDiscountRate),
    tillUpgradeMult: lifeLevelLerp(level, ...c.tillUpgradeMult),
  };
}

const pct1 = (chance: number) => `${(chance * 100).toFixed(1)}%`;
/** `20%`, but `2.8%` when it is not a whole number. */
const pctTrim = (chance: number) => `${Number((chance * 100).toFixed(1))}%`;
const mult2 = (m: number) => `${m.toFixed(2)}×`;

/** Chance (0..1) of the rarest catch (태양 비단잉어). */
export function bestCatchChance(lifeLevel: number): number {
  return tierChances(FISHING_TIERS.map((id) => FISHING_CATCHES[id]), lifeLevel).at(-1)!;
}

/** The three farming numbers in the words the licence cards use. */
function farmingEffectParts(level: number): { harvest: string; seed: string; till: string } {
  const e = getFarmingLevelEffects(level);
  return { harvest: `풍작 ${pct1(e.bonusHarvestChance)}`, seed: `씨앗 할인 ${pctTrim(e.seedDiscountRate)}`, till: `쟁기질 보정 ${mult2(e.tillUpgradeMult)}` };
}

/** One line of what a licence level does right now (e.g. `풍작 9.8% · 씨앗 할인 6.2% · 쟁기질 보정 1.14×`). */
export function lifeLicenseEffectText(skill: LifeSkillId, level: number): string {
  switch (skill) {
    case 'mining':
      return `채굴력 ${gatherPowerForLifeLevel(level)} · 석영맥 ${pct1(bestGatherNodeChance('mining', level))}`;
    case 'logging':
      return `벌목력 ${gatherPowerForLifeLevel(level)} · 고목 ${pct1(bestGatherNodeChance('logging', level))}`;
    case 'farming': {
      const p = farmingEffectParts(level);
      return `${p.harvest} · ${p.seed} · ${p.till}`;
    }
    case 'fishing':
      return `희귀 이상 ${pct1(rareCatchChance(level))} · 비단잉어 ${pct1(bestCatchChance(level))}`;
    case 'ranching':
    case 'cooking':
      // Levels are kept but change nothing yet (docs/28 §1, docs/35 §6).
      return '레벨 효과 준비 중';
  }
}

/** Farming licence numbers and their card text at a level. */
export function getFarmingLicenseSummary(level: number): FarmingLevelEffects & { text: string } {
  return { ...getFarmingLevelEffects(level), text: lifeLicenseEffectText('farming', level) };
}

export const LIFE_LICENSE_MILESTONE_LEVELS = [1, 5, 10, 15, 20, 25, LIFE_MAX_LEVEL] as const;

export interface LifeLicenseMilestoneDef {
  level: number;
  /** `promotion` changes the licence grade (Lv.10/20/30); `proficiency` is a record on the way. */
  kind: 'promotion' | 'proficiency';
  title: string;
  /** Grade held from this level. */
  grade: string;
  /** What the licence does at this level, computed from the same rules the game uses. */
  effect: string;
}

const MILESTONE_TITLES: Record<LifeSkillId, readonly string[]> = {
  mining: ['갱도의 막내', '광맥을 좇는 이', '불씨 갱도의 광부', '잔광의 감별사', '광맥의 장인', '잠든 별을 깨우는 자', '솔라리스 채광 명장'],
  logging: ['숲길 견습생', '나뭇결을 읽는 이', '햇살톱니의 벌목꾼', '잔광 숲의 길잡이', '거목의 장인', '태양의 심재를 찾는 자', '솔라리스 벌목 명장'],
  farming: ['볕나루의 새내기 농부', '흙결을 읽는 이', '볕나루의 정식 농부', '황금 이랑의 경작자', '옥토를 일구는 장인', '풍년을 부르는 손', '솔라리스의 들녘 명장'],
  fishing: ['강가의 초보꾼', '물결을 읽는 이', '강나루의 낚시꾼', '깊은 물목의 낚시꾼', '물길의 장인', '비단잉어를 좇는 자', '솔라리스 낚시 명장'],
  ranching: ['목장의 새 일손', '울음소리를 듣는 이', '구름마루의 목동', '초원의 길잡이', '무리를 이끄는 손', '바람과 걷는 목자', '솔라리스 목축 명장'],
  cooking: ['주방의 새 일손', '불을 살피는 이', '광장의 정식 요리사', '간을 맞추는 이', '주방의 장인', '맛을 전하는 손', '솔라리스 요리 명장'],
};

/** Farming rows pick the numbers that moved most at that step (docs/31 §2-2). */
function farmingMilestoneEffect(level: number): string {
  const p = farmingEffectParts(level);
  if (level <= 1) return `햇밀 첫 이랑 · ${p.harvest}`;
  if (level >= LIFE_MAX_LEVEL) {
    // All three, in the short words of docs/31 so the row fits the page.
    const e = getFarmingLevelEffects(level);
    return `${p.harvest} · 씨앗 ${pctTrim(e.seedDiscountRate)} 할인 · 쟁기질 ${mult2(e.tillUpgradeMult)}`;
  }
  if (level === 5) return `${p.till} · ${p.seed}`;
  return level % 10 === 0 ? `${p.harvest} · ${p.seed}` : `${p.till} · ${p.harvest}`;
}

const milestonesOf = (skill: LifeSkillId): readonly LifeLicenseMilestoneDef[] =>
  LIFE_LICENSE_MILESTONE_LEVELS.map((level, i) => ({
    level,
    kind: level % 10 === 0 ? 'promotion' : 'proficiency',
    title: MILESTONE_TITLES[skill][i],
    grade: lifeLicenseGrade(level),
    effect: skill === 'farming' ? farmingMilestoneEffect(level) : lifeLicenseEffectText(skill, level),
  }));

/** Lv.1/5/10/15/20/25/30 of each licence. Built once from the live rules, so the numbers can never drift. */
export const LIFE_LICENSE_MILESTONES: Record<LifeSkillId, readonly LifeLicenseMilestoneDef[]> = {
  mining: milestonesOf('mining'),
  logging: milestonesOf('logging'),
  farming: milestonesOf('farming'),
  fishing: milestonesOf('fishing'),
  ranching: milestonesOf('ranching'),
  cooking: milestonesOf('cooking'),
};

export const LIFE_LICENSE_MASTER_NOTES: Record<LifeSkillId, { title: string; ledgerTitle: string; motto: string; masterNote: string }> = {
  mining: {
    title: '솔라리스 채광 명장', ledgerTitle: '채굴 인가 기록', motto: '불씨는 꺼져도 맥은 남는다.',
    masterNote: '불씨 갱도부터 잠든 별의 공동까지, 그대의 곡괭이가 닿지 않은 맥은 없다.',
  },
  logging: {
    title: '솔라리스 벌목 명장', ledgerTitle: '벌목 인가 기록', motto: '한 그루를 베면 한 그루를 기억한다.',
    masterNote: '거목이 쓰러질 때마다 햇살톱니 마을의 들보가 한 뼘씩 단단해진다.',
  },
  farming: {
    title: '솔라리스의 들녘 명장', ledgerTitle: '경작 인가 기록', motto: '흙은 들인 땀만큼 정직하게 돌려준다.',
    masterNote: '올해도 볕나루의 곡간이 가득 찼다. 마을 사람들은 그대의 손을 두 번째 햇살이라 부른다.',
  },
  fishing: {
    title: '솔라리스 낚시 명장', ledgerTitle: '어로 인가 기록', motto: '물결이 잔잔할 때 찌가 먼저 말한다.',
    masterNote: '햇살물결 계곡의 물고기들이 그대의 찌 그림자만 보아도 먼저 수면으로 오른다.',
  },
  ranching: {
    title: '솔라리스 목축 명장', ledgerTitle: '목축 인가 기록', motto: '먼저 배부른 것은 언제나 짐승이다.',
    masterNote: '구름마루의 짐승들은 그대의 발소리를 알아듣고 울타리 끝까지 마중을 나온다.',
  },
  cooking: {
    title: '솔라리스 요리 명장', ledgerTitle: '요리 인가 기록', motto: '좋은 한 끼는 서두르지 않는다.',
    masterNote: '광장에 저녁 냄새가 번지면 사람들은 그대의 주방부터 떠올린다.',
  },
};

/** The milestone a licence reaches next, or null at the cap. */
export function nextLifeLicenseMilestone(skill: LifeSkillId, level: number): LifeLicenseMilestoneDef | null {
  return LIFE_LICENSE_MILESTONES[skill].find((m) => m.level > level) ?? null;
}
