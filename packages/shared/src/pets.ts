/**
 * Pets (docs/40-pets.md). A wild squirrel roams a small zone of the lumber yard; a player holds it, keeps the timing
 * and strokes it until it trusts them, and from then on it hops after them in every 2.5D field.
 *
 * Wild pets live in server memory only; an owned pet is a row of `character_pets`. Everything here is pure, so the
 * server, the client and the tests share one picture of where a wild pet is at any moment.
 */
import { floorIndexAt, type CompiledFieldLayout } from './fieldLayout.js';
import type { CharacterProfile } from './types.js';

export const PET_SPECIES_IDS = ['squirrel', 'fox', 'gecko', 'collie', 'frog', 'cat', 'hamster', 'corgi', 'tanuki'] as const;
export type PetSpeciesId = (typeof PET_SPECIES_IDS)[number];

export const PET_COLOR_IDS = ['chestnut', 'cream', 'gray', 'red', 'brown', 'silver', 'black', 'amber', 'panda', 'leaf', 'ginger', 'honey', 'pearl', 'smoke', 'fawn', 'walnut', 'ash', 'snow'] as const;
export type PetColorId = (typeof PET_COLOR_IDS)[number];

/** Pets one character may keep. */
export const MAX_OWNED_PETS = 3;
export const PET_NAME_MAX_LEN = 12;
/** How close (metres) a player must stand to a wild pet to hold it. The server allows a little more. */
export const PET_TAME_REACH_WORLD = 2.6;
/** A hold nobody finishes lets the pet go after this long. */
export const PET_HOLD_TTL_MS = 28_000;
/** No taming can be finished sooner after the hold than this; the timing and the strokes take longer by hand. */
export const PET_TAME_MIN_HOLD_MS = 1500;
/** An owned pet starts after its owner once they are this far away (metres)… */
export const PET_FOLLOW_TRIGGER_DIST = 1.85;
/** …after this little pause… */
export const PET_FOLLOW_DELAY_SEC = 0.28;
/** …and stops this close behind them. */
export const PET_FOLLOW_STOP_DIST = 1.05;
/** Strokes that win a wild pet's trust. */
export const PET_STROKE_NEED = 5;
/** Ground a wild pet covers with one hop (metres). */
export const PET_HOP_LENGTH = 0.55;

/**
 * Following speed (m/s) by distance to the owner. Slower than a walking owner (4.5 m/s) close by, so the pet falls
 * a little behind, then it speeds up the farther it is and slows down again as it closes in. A running owner
 * (7.4 m/s) is caught at about 6 m.
 */
export const PET_FOLLOW_SPEED = {
  /** At PET_FOLLOW_STOP_DIST… */
  near: 2.15,
  /** …up to this at `cruiseDist`… */
  cruise: 2.75,
  cruiseDist: 2.4,
  /** …then easing in up to this at `burstDist`… */
  burst: 8.8,
  burstDist: 6.5,
  /** …and on to this at `maxDist` and beyond. */
  max: 9.8,
  maxDist: 8,
} as const;
/** How fast the pet's speed changes toward its target (m/s per second): up, and down. */
export const PET_FOLLOW_ACCEL = 4.2;
export const PET_FOLLOW_DECEL = 5.8;

const smooth01 = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** The speed (m/s) a following pet wants at `dist` metres from its owner. Continuous and never falling with distance. */
export function petFollowTargetSpeed(dist: number): number {
  const s = PET_FOLLOW_SPEED;
  const d = Number.isFinite(dist) ? Math.max(0, dist) : 0;
  if (d <= s.cruiseDist) return s.near + (s.cruise - s.near) * smooth01((d - PET_FOLLOW_STOP_DIST) / (s.cruiseDist - PET_FOLLOW_STOP_DIST));
  if (d <= s.burstDist) {
    const t = (d - s.cruiseDist) / (s.burstDist - s.cruiseDist);
    return s.cruise + (s.burst - s.cruise) * t * t;
  }
  return s.burst + (s.max - s.burst) * smooth01((d - s.burstDist) / (s.maxDist - s.burstDist));
}

/** One frame of the pet's speed moving toward `target`, at PET_FOLLOW_ACCEL up and PET_FOLLOW_DECEL down. */
export function stepPetFollowSpeed(current: number, target: number, dt: number): number {
  const step = Math.max(0, dt);
  return target >= current ? Math.min(target, current + PET_FOLLOW_ACCEL * step) : Math.max(target, current - PET_FOLLOW_DECEL * step);
}

/** Gathering help (mine and lumber yard only): fixed damage per headbutt, credited to the owner. */
export const PET_GATHER_DAMAGE = 3;
/** Seconds between two headbutts; slower than any player swing (0.65–0.75 s). */
export const PET_GATHER_INTERVAL_SEC = 1.45;
/** Pause after the pet reaches its spot by the node before the first headbutt. */
export const PET_GATHER_FIRST_DELAY_SEC = 0.55;
/** Share of the interval the server makes a pet wait between two headbutts (network jitter). */
export const PET_GATHER_COOLDOWN_SHARE = 0.85;
/** The server takes a headbutt only while its owner hit the same node themselves this recently. */
export const PET_GATHER_OWNER_ACTIVE_SEC = 3;

export interface PetColorDef {
  name: string;
  hex: string;
}

export interface PetSpeciesDef {
  id: PetSpeciesId;
  name: string;
  defaultName: string;
  /** Height of the sprite in metres. */
  heightWorld: number;
  /** Width / height of one sprite frame. */
  aspect: number;
  /** How fast a wild one hops between its waypoints (metres per second). */
  roamSpeed: number;
  colors: Partial<Record<PetColorId, PetColorDef>>;
  /** Food ids (PET_FOODS) it loves: those give PET_FAVORITE_BOND_MULTIPLIER times the bond EXP. */
  favoriteFoodIds: readonly string[];
}

function single(id: PetSpeciesId, name: string, defaultName: string, heightWorld: number, roamSpeed: number, color: PetColorId, label: string, hex: string): PetSpeciesDef {
  return { id, name, defaultName, heightWorld, aspect: 36 / 34, roamSpeed, colors: { [color]: { name: label, hex } }, favoriteFoodIds: [] };
}

/**
 * Temperament of an owned pet. The server rolls it when the taming is stored, never before: a wild pet has none, so
 * nobody can look for a particular one.
 */
export const PET_TEMPERAMENT_IDS = ['cuddly', 'foodie', 'timid', 'genius'] as const;
export type PetTemperamentId = (typeof PET_TEMPERAMENT_IDS)[number];

export const PET_TEMPERAMENTS: Record<PetTemperamentId, { name: string; effect: string; habit: string }> = {
  cuddly: { name: '애교쟁이', effect: '쓰다듬기 친밀도 +30%', habit: '가끔 주인에게 다가와 폴짝폴짝 뛰어요.' },
  foodie: { name: '먹보', effect: '먹이 친밀도 +30%', habit: '음식만 보면 달려와요.' },
  timid: { name: '겁쟁이', effect: '함께 걸은 거리만큼 친밀도 상승', habit: '낯선 사람이 오면 주인 뒤에 숨어요.' },
  genius: { name: '천재', effect: '펫의 채광·벌목 데미지 +30%', habit: '캘 것을 보면 먼저 달려가요.' },
};
/** What a cuddly pet's strokes, a foodie's meals and a genius' headbutts are multiplied by. */
export const PET_TEMPERAMENT_BONUS = 1.3;
/** A timid pet gains one bond EXP for every this many metres walked together. */
export const PET_TIMID_METRES_PER_BOND = 500;

/** The following pet may be stroked this often; a new pet's clock starts at its taming (it was just stroked). */
export const PET_STROKE_COOLDOWN_MS = 2 * 60 * 60 * 1000;
/** Bond EXP of one stroking, before the temperament. */
export const PET_STROKE_BOND_EXP = 10;

export const isPetTemperamentId = (v: unknown): v is PetTemperamentId => (PET_TEMPERAMENT_IDS as readonly unknown[]).includes(v);

/** Every temperament is equally likely. */
export function pickPetTemperament(rng: () => number): PetTemperamentId {
  return PET_TEMPERAMENT_IDS[Math.min(PET_TEMPERAMENT_IDS.length - 1, Math.floor(rng() * PET_TEMPERAMENT_IDS.length))];
}

/** For a pet saved in the demo before temperaments existed: always the same one for the same pet. */
function temperamentOfId(id: string): PetTemperamentId {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PET_TEMPERAMENT_IDS[h % PET_TEMPERAMENT_IDS.length];
}

/** Damage of one headbutt. Node HP takes fractions, so the genius' 30% is exact. */
export const petGatherDamage = (temperament: PetTemperamentId | null | undefined): number =>
  temperament === 'genius' ? PET_GATHER_DAMAGE * PET_TEMPERAMENT_BONUS : PET_GATHER_DAMAGE;

/** Bond EXP times this for a species' favorite food. */
export const PET_FAVORITE_BOND_MULTIPLIER = 2;

export const PET_SPECIES: Record<PetSpeciesId, PetSpeciesDef> = {
  hamster: {
    id: 'hamster', name: '햄스터', defaultName: '콩떡이', heightWorld: 0.72, aspect: 36 / 34, roamSpeed: 1.65,
    colors: {
      honey: { name: '꿀빛', hex: '#EFA84E' }, pearl: { name: '진주빛', hex: '#FFF5DD' },
      smoke: { name: '잿빛', hex: '#9091AA' },
    },
    favoriteFoodIds: [],
  },
  corgi: single('corgi', '웰시코기', '식빵이', 0.95, 2, 'fawn', '황갈색 · 희귀', '#E89544'),
  tanuki: {
    id: 'tanuki', name: '너구리', defaultName: '구름이', heightWorld: 0.98, aspect: 36 / 34, roamSpeed: 1.55,
    colors: {
      walnut: { name: '호두색', hex: '#996547' }, ash: { name: '회갈색', hex: '#807882' },
      snow: { name: '눈꽃색', hex: '#E9D9C8' },
    },
    favoriteFoodIds: [],
  },
  fox: {
    id: 'fox', name: '여우', defaultName: '여울이', heightWorld: 0.94, aspect: 36 / 34, roamSpeed: 1.9,
    colors: {
      red: { name: '붉은색', hex: '#DC6027' }, brown: { name: '갈색', hex: '#995735' },
      silver: { name: '은색', hex: '#B5C0D3' }, black: { name: '흑색 · 희귀', hex: '#323044' },
    },
    favoriteFoodIds: [],
  },
  gecko: single('gecko', '동굴 게코', '꼬미', 0.76, 1.6, 'amber', '호박색', '#DC9C43'),
  collie: single('collie', '보더콜리', '보리', 1.02, 2.1, 'panda', '흑백', '#363442'),
  frog: single('frog', '청개구리', '초록이', 0.64, 1.4, 'leaf', '연두색', '#82B751'),
  cat: single('cat', '고양이', '나비', 0.83, 1.7, 'ginger', '치즈태비', '#E99D4B'),
  squirrel: {
    id: 'squirrel',
    name: '다람쥐',
    defaultName: '다람이',
    heightWorld: 0.72,
    aspect: 36 / 34,
    roamSpeed: 1.55,
    colors: {
      chestnut: { name: '밤색', hex: '#B46936' },
      cream: { name: '크림', hex: '#E8C58E' },
      gray: { name: '회색', hex: '#8E93A0' },
    },
    favoriteFoodIds: ['acorn'],
  },
};

/** Whether `species` loves `foodId`. False for an unknown species or food. */
export function isPetFavoriteFood(species: PetSpeciesId, foodId: string): boolean {
  return Object.prototype.hasOwnProperty.call(PET_SPECIES, species) && PET_SPECIES[species].favoriteFoodIds.includes(foodId);
}

/**
 * Shared by local fields and the server. Black foxes are 5% of foxes.
 */
export function pickPetColor(species: PetSpeciesId, rng: () => number): PetColorId {
  const roll = rng();
  if (species === 'fox') return roll < 0.4 ? 'red' : roll < 0.75 ? 'brown' : roll < 0.95 ? 'silver' : 'black';
  const colors = Object.keys(PET_SPECIES[species].colors) as PetColorId[];
  return colors[Math.min(colors.length - 1, Math.floor(roll * colors.length))];
}

/**
 * A pet someone keeps. `tamedAt` is epoch milliseconds.
 *
 * Fullness is `fullness` as of `fullnessAt` (epoch ms) and falls by one whole point every
 * PET_FULLNESS_DECAY_MS_PER_POINT after that (evaluatePetFullness). `rev` grows with every stored change, so an older
 * message about the pet never overwrites a newer one.
 */
export interface OwnedPet {
  id: string;
  species: PetSpeciesId;
  color: PetColorId;
  name: string;
  tamedAt: number;
  fullness: number;
  fullnessAt: number;
  bondLevel: number;
  bondExp: number;
  temperament: PetTemperamentId;
  /** Epoch ms of the last stroking; 0: never, so it may be stroked now. */
  strokedAt: number;
  rev: number;
}

/**
 * What others see of the pet that follows a player. Never its fullness or bond: only `hungryAt`, the epoch ms from
 * which it looks hungry (0: not known, never hungry), so every screen darkens it at the same moment without news.
 */
export interface ActivePetSnapshot {
  species: PetSpeciesId;
  color: PetColorId;
  name: string;
  hungryAt: number;
  /** Only how it behaves on screen; null when not known. */
  temperament: PetTemperamentId | null;
}

/** A rectangle (world metres) a wild pet is born in and never leaves. */
export interface WildPetZoneDef {
  id: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  species: readonly PetSpeciesId[];
  /** For a pair, probability of the second species once this zone is selected. */
  secondChance?: number;
  /** Wild pets this zone holds at most at once. */
  maxCount: number;
  /** Chance (0..1) per respawn check that a free zone gets a new one. */
  spawnChance: number;
}

export interface FieldWildPetConfig {
  /** Wild pets of the whole field (per channel) at most. */
  maxTotal: number;
  /** Placed in different zones when the field starts (with the server, or when the demo opens it). */
  initialCount: number;
  respawnCheckSec: number;
  /** How long one stays before it wanders off by itself (seconds): shortest, longest. */
  staySec: readonly [number, number];
  zones: readonly WildPetZoneDef[];
}

/**
 * One wild pet. It hops from `from` to `to` starting at `moveStartMs` (the sender's clock) for `moveDurationMs`, then
 * sits until the next waypoint. While someone holds it, `from` and `to` are where it sits.
 */
export interface WildPetState {
  id: string;
  species: PetSpeciesId;
  color: PetColorId;
  zoneId: string;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  moveStartMs: number;
  moveDurationMs: number;
  facing: 1 | -1;
  heldBy: string | null;
}

/** Roaming of a wild pet, the same on the server and in the offline demo. Rest between two hops (ms): shortest, longest. */
export const WILD_PET_REST_MS: readonly [number, number] = [1800, 5500];
/** A waypoint is at least this far from where the pet sits, and at most this far (metres). */
export const WILD_PET_STEP_M: readonly [number, number] = [0.8, 3.6];
/** One let go when its time was already up still stays this long, so whoever missed may try once more. */
export const WILD_PET_LEAVE_GRACE_MS = 10_000;
/** Waypoints and spawn points keep this far inside their zone (metres). */
export const WILD_PET_PICK_MARGIN = 0.25;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const isPetSpeciesId = (v: unknown): v is PetSpeciesId => (PET_SPECIES_IDS as readonly unknown[]).includes(v);
export const isPetColorId = (v: unknown): v is PetColorId => (PET_COLOR_IDS as readonly unknown[]).includes(v);

/** Control, zero-width and direction characters, which would hide or reorder what a name shows. */
const isHiddenChar = (c: number) =>
  c < 0x20 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff;

/**
 * A usable pet name: NFKC-normalised, inner whitespace collapsed, control characters dropped, 1 to 12 characters
 * (counted as the player sees them). Otherwise `fallback`.
 */
export function sanitizePetName(raw: unknown): string | null;
export function sanitizePetName(raw: unknown, fallback: string): string;
export function sanitizePetName(raw: unknown, fallback: string | null = null): string | null {
  if (typeof raw !== 'string') return fallback;
  const name = [...raw.normalize('NFKC')].filter((ch) => !isHiddenChar(ch.codePointAt(0) ?? 0)).join('').replace(/\s+/g, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= PET_NAME_MAX_LEN ? name : fallback;
}

const finiteInt = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : fallback;

/**
 * Owned pets as stored or received; anything broken is dropped, and never more than MAX_OWNED_PETS. Pets from before
 * fullness and bond existed get the starting values (fullness PET_FULLNESS_INITIAL, its clock not started yet).
 */
export function sanitizeOwnedPets(raw: unknown): OwnedPet[] {
  if (!Array.isArray(raw)) return [];
  const out: OwnedPet[] = [];
  for (const p of raw) {
    if (out.length >= MAX_OWNED_PETS) break;
    if (!isRecord(p) || typeof p.id !== 'string' || !p.id || p.id.length > 64) continue;
    if (!isPetSpeciesId(p.species) || !isPetColorId(p.color) || !PET_SPECIES[p.species].colors[p.color]) continue;
    if (out.some((o) => o.id === p.id)) continue;
    const bondLevel = finiteInt(p.bondLevel, 1, PET_BOND_MAX_LEVEL, 1);
    out.push({
      id: p.id,
      species: p.species,
      color: p.color,
      name: sanitizePetName(p.name, PET_SPECIES[p.species].defaultName),
      tamedAt: typeof p.tamedAt === 'number' && Number.isFinite(p.tamedAt) && p.tamedAt > 0 ? p.tamedAt : 0,
      fullness: finiteInt(p.fullness, 0, PET_FULLNESS_MAX, PET_FULLNESS_INITIAL),
      fullnessAt: typeof p.fullnessAt === 'number' && Number.isFinite(p.fullnessAt) && p.fullnessAt > 0 ? p.fullnessAt : 0,
      bondLevel,
      bondExp: bondLevel >= PET_BOND_MAX_LEVEL ? 0 : finiteInt(p.bondExp, 0, maxPetBondExp(bondLevel) - 1, 0),
      temperament: isPetTemperamentId(p.temperament) ? p.temperament : temperamentOfId(p.id),
      strokedAt: typeof p.strokedAt === 'number' && Number.isFinite(p.strokedAt) && p.strokedAt > 0 ? p.strokedAt : 0,
      rev: finiteInt(p.rev, 0, Number.MAX_SAFE_INTEGER, 0),
    });
  }
  return out;
}

/**
 * The kept pet after news of it that may come late or out of order (a feeding or renaming answered, `pet_sync`): only
 * a newer or equal `rev` of the pet still kept counts. News never brings back a pet already let go (`cur` none), never
 * replaces another pet, and `next` null (the pet of that news is gone) keeps what is known. Taming and the server's
 * snapshot on connecting are the whole truth and replace the pet directly instead.
 */
export function applyPetUpdate(cur: OwnedPet | null | undefined, next: OwnedPet | null | undefined): OwnedPet | null {
  if (!cur) return null;
  if (!next || next.id !== cur.id || next.rev < cur.rev) return cur;
  return next;
}

/**
 * The kept pet after the server's snapshot on connecting: it decides whether there is a pet and which, so a pet let go
 * or tamed elsewhere shows at once. Only the same pet already known at a higher `rev` (an answer that overtook the
 * snapshot) stays as it is.
 */
export function adoptServerPet(cur: OwnedPet | null | undefined, snapshot: OwnedPet | null | undefined): OwnedPet | null {
  if (!snapshot) return null;
  return cur && cur.id === snapshot.id && cur.rev > snapshot.rev ? cur : snapshot;
}

/** The pet of a remote player's snapshot; null when there is none or it cannot be drawn. */
export function sanitizeActivePet(raw: unknown): ActivePetSnapshot | null {
  if (!isRecord(raw) || !isPetSpeciesId(raw.species) || !isPetColorId(raw.color) || !PET_SPECIES[raw.species].colors[raw.color]) return null;
  const hungryAt = typeof raw.hungryAt === 'number' && Number.isFinite(raw.hungryAt) && raw.hungryAt > 0 ? raw.hungryAt : 0;
  return { species: raw.species, color: raw.color, name: sanitizePetName(raw.name, PET_SPECIES[raw.species].defaultName), hungryAt, temperament: isPetTemperamentId(raw.temperament) ? raw.temperament : null };
}

/** What others see of the first pet, at `nowMs` (epoch ms). */
export const activePetOf = (pets: readonly OwnedPet[] | undefined, nowMs: number): ActivePetSnapshot | null => {
  const p = pets?.[0];
  return p ? { species: p.species, color: p.color, name: p.name, hungryAt: petHungryAtOf(p, nowMs), temperament: p.temperament } : null;
};

// ─── Fullness and bond (docs/40-pets.md) ─────────────────────────────────────────────────────────────────────────

export const PET_FULLNESS_MAX = 100;
/** A newly tamed pet. */
export const PET_FULLNESS_INITIAL = 80;
/** Below this the pet is hungry and drawn darker. */
export const PET_HUNGRY_THRESHOLD = 30;
/** One point every two minutes: 30 an hour. */
export const PET_FULLNESS_DECAY_MS_PER_POINT = 120_000;
/** Each headbutt that lands while gathering. */
export const PET_GATHER_FULLNESS_COST = 1;
export const PET_BOND_MAX_LEVEL = 10;
/** EXP from level N to N+1, for N = 1..9. */
export const PET_BOND_EXP_TABLE: readonly number[] = [20, 40, 65, 95, 130, 175, 230, 300, 390];
/** Bond EXP for the fullness one feeding really added: the first tier whose `upTo` holds it. */
export const PET_BOND_GAIN_TIERS: readonly { upTo: number; exp: number }[] = [
  { upTo: 5, exp: 1 },
  { upTo: 10, exp: 3 },
  { upTo: 20, exp: 6 },
  { upTo: 35, exp: 11 },
  { upTo: 55, exp: 18 },
  { upTo: 80, exp: 26 },
  { upTo: 100, exp: 35 },
];

export type PetFoodKind = 'lifeMaterial' | 'foodStock' | 'legacy';
export type PetFoodStage = 0 | 1 | 2;
/** Old gathering stock kept as plain profile fields. */
export type PetLegacyFoodField = 'herbs' | 'wheat' | 'starBerries';

export interface PetFoodDef {
  /** Sent as `foodId`; the key in its bucket (a life material, a dish, or the legacy field's name). */
  id: string;
  name: string;
  kind: PetFoodKind;
  /** 0: raw (0차), 1: made once (1차), 2: made from something made (2차). */
  stage: PetFoodStage;
  fullness: number;
  /** For ItemIcon. */
  iconId: string;
}

export const PET_FOOD_STAGE_NAMES: Record<PetFoodStage, string> = { 0: '0차', 1: '1차', 2: '2차' };
/** Every 1차 dish fills the same, and every 2차 one: what counts is the work in it, not which dish. */
export const PET_FOOD_STAGE_FULLNESS = { 1: 28, 2: 50 } as const;

const rawFood = (kind: 'lifeMaterial' | 'legacy', id: string, name: string, fullness: number, iconId = id): PetFoodDef => ({ id, name, kind, stage: 0, fullness, iconId });
const madeFood = (kind: 'lifeMaterial' | 'foodStock', stage: 1 | 2, id: string, name: string): PetFoodDef => ({ id, name, kind, stage, fullness: PET_FOOD_STAGE_FULLNESS[stage], iconId: id });

/** What a pet eats. Ores, logs, sap, heartwood, fur and wool are not food and never here. */
export const PET_FOODS: readonly PetFoodDef[] = [
  rawFood('lifeMaterial', 'salt', '소금', 3),
  rawFood('legacy', 'herbs', '여명 허브', 4),
  rawFood('lifeMaterial', 'wheat_grain', '황금 밀알', 6),
  rawFood('legacy', 'wheat', '황금 밀', 6),
  rawFood('lifeMaterial', 'fresh_egg', '달걀', 8),
  rawFood('lifeMaterial', 'tomato', '토마토', 10),
  rawFood('lifeMaterial', 'potato', '감자', 8),
  rawFood('lifeMaterial', 'strawberry', '딸기', 14),
  rawFood('lifeMaterial', 'brown_cap', '갈색송이', 8),
  rawFood('lifeMaterial', 'milk_cap', '우윳빛 버섯', 12),
  rawFood('lifeMaterial', 'mackerel', '줄무늬 고등어', 8),
  rawFood('lifeMaterial', 'jack_fish', '푸른 전갱이', 8),
  rawFood('lifeMaterial', 'red_bream', '붉은 도미', 12),
  rawFood('lifeMaterial', 'tuna', '은빛 참치', 16),
  rawFood('lifeMaterial', 'moon_fish', '달빛 개복치', 20),
  rawFood('lifeMaterial', 'acorn', '도토리', 8),
  rawFood('lifeMaterial', 'silver_crucian', '은빛 붕어', 8),
  rawFood('lifeMaterial', 'amber_carrot', '호박빛 당근', 10),
  rawFood('lifeMaterial', 'fresh_milk', '신선한 우유', 12),
  rawFood('lifeMaterial', 'golden_carp', '황금 잉어', 12),
  rawFood('lifeMaterial', 'moon_berry', '달빛 열매', 14),
  rawFood('legacy', 'starBerries', '별빛 열매', 14, 'berries'),
  rawFood('lifeMaterial', 'amber_trout', '잔광 송어', 16),
  rawFood('lifeMaterial', 'sun_koi', '태양 비단잉어', 20),
  madeFood('lifeMaterial', 1, 'artisan_cheese', '수제 치즈'),
  madeFood('lifeMaterial', 1, 'golden_butter', '황금 버터'),
  madeFood('foodStock', 1, 'food_milk_bread', '우유빵'),
  madeFood('foodStock', 1, 'food_grilled_fish', '생선구이'),
  madeFood('foodStock', 1, 'food_croissant', '황금 크루아상'),
  madeFood('foodStock', 1, 'food_herbtea', '별빛 허브티'),
  madeFood('foodStock', 1, 'food_stew', '기사단 특제 스튜'),
  madeFood('foodStock', 2, 'food_pasta', '크림 파스타'),
  madeFood('foodStock', 2, 'food_omelet', '오믈렛'),
  madeFood('foodStock', 2, 'food_pizza', '토마토 치즈 피자'),
  madeFood('foodStock', 2, 'food_cake', '딸기 케이크'),
  madeFood('foodStock', 2, 'food_gratin', '버섯 감자 그라탕'),
  madeFood('foodStock', 2, 'food_carrot_stew', '당근 스튜'),
];

const PET_FOOD_BY_ID = new Map(PET_FOODS.map((f) => [f.id, f]));
export const petFoodOf = (id: unknown): PetFoodDef | null => (typeof id === 'string' && PET_FOOD_BY_ID.get(id)) || null;

/** The parts of a character that hold pet food. */
export type PetFoodHolder = Pick<CharacterProfile, 'lifeMaterials' | 'foodStock' | PetLegacyFoodField>;

/** How many of `food` the character has. */
export function petFoodCount(p: Partial<PetFoodHolder>, food: PetFoodDef): number {
  const n = food.kind === 'lifeMaterial' ? p.lifeMaterials?.[food.id]
    : food.kind === 'foodStock' ? p.foodStock?.[food.id]
      : p[food.id as PetLegacyFoodField];
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/**
 * The fields that change when one `food` is eaten, to merge into the character (`{ ...p, ...patch }` here, jsonb `||`
 * on the server). null when there is none. A material used up leaves its bucket, as on the ranch.
 */
export function petFoodSpendPatch(p: Partial<PetFoodHolder>, food: PetFoodDef): Partial<PetFoodHolder> | null {
  const have = petFoodCount(p, food);
  if (have < 1) return null;
  const left = have - 1;
  if (food.kind === 'lifeMaterial') {
    const lifeMaterials = { ...p.lifeMaterials };
    if (left > 0) lifeMaterials[food.id] = left;
    else delete lifeMaterials[food.id];
    return { lifeMaterials };
  }
  if (food.kind === 'foodStock') return { foodStock: { ...p.foodStock, [food.id]: left } };
  return { [food.id as PetLegacyFoodField]: left };
}

/** Foods the character has: raw first, then made once, then twice; inside a stage by how much they fill. */
export function ownedPetFoods(p: Partial<PetFoodHolder>): Array<{ food: PetFoodDef; qty: number }> {
  return PET_FOODS.map((food) => ({ food, qty: petFoodCount(p, food) }))
    .filter((f) => f.qty > 0)
    .sort((a, b) => a.food.stage - b.food.stage || a.food.fullness - b.food.fullness);
}

export interface PetFullnessNow {
  fullness: number;
  /** The new starting point: `fullnessAt` moved on by the whole points that fell, never by part of one. */
  fullnessAt: number;
  hungry: boolean;
  /** Epoch ms from which the pet is hungry; at or before `nowMs` when it already is. */
  hungryAt: number;
}

/**
 * Fullness at `nowMs`. Only whole points fall, and the clock moves on by exactly that many steps, so asking again and
 * again never loses the part of a step already gone by. At zero the clock is `nowMs`. A pet whose clock has not
 * started (`fullnessAt` 0, kept from before fullness existed) starts it now. The server's SQL
 * (drainOwnedPetFullness) follows the same rule.
 */
export function evaluatePetFullness(pet: Pick<OwnedPet, 'fullness' | 'fullnessAt'>, nowMs: number): PetFullnessNow {
  const D = PET_FULLNESS_DECAY_MS_PER_POINT;
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const start = Number.isFinite(pet.fullnessAt) && pet.fullnessAt > 0 ? pet.fullnessAt : now;
  const fullness = Number.isFinite(pet.fullness) ? Math.floor(pet.fullness) : PET_FULLNESS_INITIAL;
  const steps = Math.floor(Math.max(0, now - start) / D);
  if (fullness - steps <= 0) return { fullness: 0, fullnessAt: now, hungry: true, hungryAt: Math.max(1, now) };
  const next = Math.min(PET_FULLNESS_MAX, fullness - steps);
  const at = start + steps * D;
  const hungry = next < PET_HUNGRY_THRESHOLD;
  // The point that takes it under the threshold falls `next - (threshold - 1)` steps after `at`.
  // Already hungry: never later than now, even when `fullnessAt` lies in the future (another clock, a skewed save).
  const hungryAt = hungry ? Math.max(1, Math.min(at, now)) : at + (next - (PET_HUNGRY_THRESHOLD - 1)) * D;
  return { fullness: next, fullnessAt: at, hungry, hungryAt };
}

/** Hungry at `nowMs`: from its own fullness for a kept pet, from `hungryAt` for someone else's. */
export function isPetHungry(pet: Pick<OwnedPet, 'fullness' | 'fullnessAt'> | Pick<ActivePetSnapshot, 'hungryAt'>, nowMs: number): boolean {
  if ('fullness' in pet) return evaluatePetFullness(pet, nowMs).hungry;
  return pet.hungryAt > 0 && nowMs >= pet.hungryAt;
}

/** Epoch ms from which the pet is hungry (> 0). */
export const petHungryAtOf = (pet: Pick<OwnedPet, 'fullness' | 'fullnessAt'>, nowMs: number): number => evaluatePetFullness(pet, nowMs).hungryAt;

/** EXP from `level` to the next; 0 at PET_BOND_MAX_LEVEL. */
export function maxPetBondExp(level: number): number {
  const l = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1));
  return l >= PET_BOND_MAX_LEVEL ? 0 : PET_BOND_EXP_TABLE[l - 1] ?? 0;
}

/** Adds `gain` bond EXP, over as many levels as it reaches. At the top level the bar stays empty. */
export function applyPetBondExp(level: number, exp: number, gain: number): { bondLevel: number; bondExp: number; leveledUp: boolean } {
  let bondLevel = Math.max(1, Math.min(PET_BOND_MAX_LEVEL, Math.floor(Number.isFinite(level) ? level : 1)));
  const start = bondLevel;
  let bondExp = Math.max(0, Math.floor(Number.isFinite(exp) ? exp : 0)) + Math.max(0, Math.floor(Number.isFinite(gain) ? gain : 0));
  while (bondLevel < PET_BOND_MAX_LEVEL && bondExp >= maxPetBondExp(bondLevel)) {
    bondExp -= maxPetBondExp(bondLevel);
    bondLevel++;
  }
  if (bondLevel >= PET_BOND_MAX_LEVEL) bondExp = 0;
  return { bondLevel, bondExp, leveledUp: bondLevel > start };
}

/** Bond EXP for the fullness one feeding really added (after the cap); nothing for nothing. */
export function bondExpForFullnessGain(gained: number): number {
  if (!(gained > 0)) return 0;
  return PET_BOND_GAIN_TIERS.find((t) => gained <= t.upTo)?.exp ?? PET_BOND_GAIN_TIERS[PET_BOND_GAIN_TIERS.length - 1].exp;
}

/** `amount` points less (a headbutt), never under zero. The clock keeps the part of a step gone by, unless it is empty. */
export function drainPetFullness(pet: OwnedPet, amount: number, nowMs: number): OwnedPet {
  const cur = evaluatePetFullness(pet, nowMs);
  const fullness = Math.max(0, cur.fullness - Math.max(0, Math.floor(amount)));
  return { ...pet, fullness, fullnessAt: fullness === 0 ? nowMs : cur.fullnessAt, rev: pet.rev + 1 };
}

export interface PetFeedOutcome {
  pet: OwnedPet;
  /** Fullness really added (the cap cuts the rest). */
  gained: number;
  bondGained: number;
  leveledUp: boolean;
  food: PetFoodDef;
  /** The species loves this food (bond EXP × PET_FAVORITE_BOND_MULTIPLIER). */
  favorite: boolean;
}

/**
 * One `foodId` fed at `nowMs`. null for an unknown food or a full pet. The fullness clock starts over at `nowMs`: a
 * fed pet counts as this full from now on, so the part of a step gone by before is forgiven.
 */
export function feedPetState(pet: OwnedPet, foodId: string, nowMs: number): PetFeedOutcome | null {
  const food = petFoodOf(foodId);
  if (!food) return null;
  const cur = evaluatePetFullness(pet, nowMs);
  if (cur.fullness >= PET_FULLNESS_MAX) return null;
  const gained = Math.min(PET_FULLNESS_MAX, cur.fullness + food.fullness) - cur.fullness;
  const favorite = isPetFavoriteFood(pet.species, food.id);
  const baseBond = bondExpForFullnessGain(gained);
  const bondGained = Math.round(baseBond * (favorite ? PET_FAVORITE_BOND_MULTIPLIER : 1) * (pet.temperament === 'foodie' ? PET_TEMPERAMENT_BONUS : 1));
  const bond = applyPetBondExp(pet.bondLevel, pet.bondExp, bondGained);
  return {
    pet: { ...pet, fullness: cur.fullness + gained, fullnessAt: nowMs, bondLevel: bond.bondLevel, bondExp: bond.bondExp, rev: pet.rev + 1 },
    gained,
    bondGained,
    leveledUp: bond.leveledUp,
    food,
    favorite,
  };
}

/** Milliseconds until the pet may be stroked again; 0 when it may be now. */
export function petStrokeWaitMs(pet: Pick<OwnedPet, 'strokedAt'>, nowMs: number): number {
  return pet.strokedAt > 0 ? Math.max(0, pet.strokedAt + PET_STROKE_COOLDOWN_MS - nowMs) : 0;
}

/** One stroking at `nowMs`. null while the pet does not want another yet. */
export function strokePetState(pet: OwnedPet, nowMs: number): { pet: OwnedPet; bondGained: number; leveledUp: boolean } | null {
  if (petStrokeWaitMs(pet, nowMs) > 0) return null;
  const bondGained = Math.round(PET_STROKE_BOND_EXP * (pet.temperament === 'cuddly' ? PET_TEMPERAMENT_BONUS : 1));
  const { bondLevel, bondExp, leveledUp } = applyPetBondExp(pet.bondLevel, pet.bondExp, bondGained);
  return { pet: { ...pet, bondLevel, bondExp, strokedAt: nowMs, rev: pet.rev + 1 }, bondGained, leveledUp };
}

/** Adds bond EXP earned by walking (timid pets). */
export function walkPetState(pet: OwnedPet, gain: number): OwnedPet {
  const { bondLevel, bondExp } = applyPetBondExp(pet.bondLevel, pet.bondExp, gain);
  return { ...pet, bondLevel, bondExp, rev: pet.rev + 1 };
}

/** The same species roll for the demo and the server, including initial spawns. */
export function pickWildSpecies(zone: WildPetZoneDef, rng: () => number): PetSpeciesId {
  const roll = rng();
  if (zone.secondChance !== undefined) return zone.species[roll < zone.secondChance ? 1 : 0];
  return zone.species[Math.min(zone.species.length - 1, Math.floor(roll * zone.species.length))];
}

/** A random point at least `margin` metres inside the zone. */
export function pickPointInZone(zone: Pick<WildPetZoneDef, 'x0' | 'z0' | 'x1' | 'z1'>, rng: () => number, margin = 0.25): { x: number; z: number } {
  const m = Math.max(0, Math.min(margin, (zone.x1 - zone.x0) / 2, (zone.z1 - zone.z0) / 2));
  return {
    x: zone.x0 + m + rng() * Math.max(0, zone.x1 - zone.x0 - 2 * m),
    z: zone.z0 + m + rng() * Math.max(0, zone.z1 - zone.z0 - 2 * m),
  };
}

/** Fisher-Yates, in place. */
export function shuffleInPlace<T>(list: T[], rng: () => number): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** A random rest between two hops (ms). */
export const wildPetRestMs = (rng: () => number) => WILD_PET_REST_MS[0] + rng() * (WILD_PET_REST_MS[1] - WILD_PET_REST_MS[0]);

/** How long a new wild pet stays (ms). */
export const wildPetStayMs = (cfg: Pick<FieldWildPetConfig, 'staySec'>, rng: () => number) =>
  (cfg.staySec[0] + rng() * (cfg.staySec[1] - cfg.staySec[0])) * 1000;

/**
 * True for zones on the floor people arrive on (the floor of the default spawn). Without floors every zone is.
 * Spawns are wire coordinates (world × units), as in FieldMapDef.
 */
export function wildPetHomeZoneTest(map: {
  layout?: CompiledFieldLayout;
  units: number;
  spawns: { default: { x: number; z: number } };
}): (zone: WildPetZoneDef) => boolean {
  const layout = map.layout;
  if (!layout) return () => true;
  const home = floorIndexAt(layout, map.spawns.default.x / map.units, map.spawns.default.z / map.units);
  return (z) => floorIndexAt(layout, (z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2) === home;
}

/**
 * The zones the first wild pets go to: different zones in random order, the first of them on the home floor when
 * one is there, so whoever arrives meets a pet without looking for it.
 */
export function pickInitialWildPetZones(
  cfg: Pick<FieldWildPetConfig, 'initialCount' | 'maxTotal' | 'zones'>, isHome: (zone: WildPetZoneDef) => boolean, rng: () => number,
): WildPetZoneDef[] {
  const order = shuffleInPlace([...cfg.zones], rng);
  const first = order.findIndex(isHome);
  if (first > 0) order.unshift(...order.splice(first, 1));
  return order.slice(0, Math.max(0, Math.min(cfg.initialCount, cfg.maxTotal)));
}

/**
 * One respawn check: below `maxTotal`, the open zones (under their `maxCount`) are tried in random order and the
 * first that rolls under its `spawnChance` gets a pet. null when none does. One at a time, so a field fills up
 * slowly again after people tamed its pets.
 */
export function pickRespawnZone(
  cfg: Pick<FieldWildPetConfig, 'maxTotal' | 'zones'>, countIn: (zoneId: string) => number, total: number, rng: () => number,
): WildPetZoneDef | null {
  if (total >= cfg.maxTotal) return null;
  const open = shuffleInPlace(cfg.zones.filter((z) => countIn(z.id) < z.maxCount), rng);
  return open.find((z) => rng() < z.spawnChance) ?? null;
}

/**
 * The next waypoint from `from` (a point of the zone): a point of the zone, keeping `margin` inside, between
 * WILD_PET_STEP_M[0] and [1] away. A few random points are tried first. Failing that, it heads for a random corner of
 * the zone's inner rectangle that lies far enough, and stops at a random distance within the range; the whole line
 * stays inside because the rectangle is convex. null when no point is far enough (a zone smaller than one step):
 * the pet then stays put, so the rule always holds.
 */
export function pickWildPetWaypoint(
  zone: Pick<WildPetZoneDef, 'x0' | 'z0' | 'x1' | 'z1'>, from: { x: number; z: number }, rng: () => number, margin = WILD_PET_PICK_MARGIN,
): { x: number; z: number } | null {
  const [min, max] = WILD_PET_STEP_M;
  for (let i = 0; i < 8; i++) {
    const to = pickPointInZone(zone, rng, margin);
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    if (d >= min && d <= max) return to;
  }
  const m = Math.max(0, Math.min(margin, (zone.x1 - zone.x0) / 2, (zone.z1 - zone.z0) / 2));
  const [x0, z0, x1, z1] = [zone.x0 + m, zone.z0 + m, zone.x1 - m, zone.z1 - m];
  const corners = [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x0, z: z1 }, { x: x1, z: z1 }]
    .map((c) => ({ ...c, d: Math.hypot(c.x - from.x, c.z - from.z) }))
    .filter((c) => c.d >= min);
  if (!corners.length) return null;
  const c = corners[Math.min(corners.length - 1, Math.floor(rng() * corners.length))];
  const step = min + rng() * (Math.min(max, c.d) - min);
  return { x: from.x + ((c.x - from.x) / c.d) * step, z: from.z + ((c.z - from.z) / c.d) * step };
}

/** Whole hops a move takes, so the pet always lands at the end of one. */
export const wildPetHops = (pet: Pick<WildPetState, 'fromX' | 'fromZ' | 'toX' | 'toZ'>): number =>
  Math.max(1, Math.round(Math.hypot(pet.toX - pet.fromX, pet.toZ - pet.fromZ) / PET_HOP_LENGTH));

/**
 * Where a wild pet is at `nowMs` (same clock as its `moveStartMs`). `hopPhase` counts hops done; the height of the
 * arc is `|sin(hopPhase·π)|` times the hop height, so it is on the ground between two hops and at the end.
 */
export function sampleWildPetPosition(pet: WildPetState, nowMs: number): { x: number; z: number; moving: boolean; hopPhase: number } {
  const dur = pet.moveDurationMs;
  if (!(dur > 0) || pet.heldBy !== null) return { x: pet.toX, z: pet.toZ, moving: false, hopPhase: 0 };
  const t = Math.max(0, Math.min(1, (nowMs - pet.moveStartMs) / dur));
  const moving = t > 0 && t < 1;
  return {
    x: pet.fromX + (pet.toX - pet.fromX) * t,
    z: pet.fromZ + (pet.toZ - pet.fromZ) * t,
    moving,
    hopPhase: moving ? t * wildPetHops(pet) : 0,
  };
}

/** A wild pet as received; null when it is broken. Only finite numbers, known kinds and a sane move. */
export function sanitizeWildPetState(raw: unknown): WildPetState | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || raw.id.length > 32 || typeof raw.zoneId !== 'string') return null;
  if (!isPetSpeciesId(raw.species) || !isPetColorId(raw.color) || !PET_SPECIES[raw.species].colors[raw.color]) return null;
  const nums = [raw.fromX, raw.fromZ, raw.toX, raw.toZ, raw.moveStartMs, raw.moveDurationMs];
  if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  if ((raw.moveDurationMs as number) < 0 || (raw.moveDurationMs as number) > 60_000) return null;
  return {
    id: raw.id,
    species: raw.species,
    color: raw.color,
    zoneId: raw.zoneId.slice(0, 64),
    fromX: raw.fromX as number,
    fromZ: raw.fromZ as number,
    toX: raw.toX as number,
    toZ: raw.toZ as number,
    moveStartMs: raw.moveStartMs as number,
    moveDurationMs: raw.moveDurationMs as number,
    facing: raw.facing === -1 ? -1 : 1,
    heldBy: typeof raw.heldBy === 'string' && raw.heldBy.length <= 128 ? raw.heldBy : null,
  };
}

/** Sample spacing (metres) when a zone is checked. Finer than the thinnest collider (a fence, 0.2 m plus the body). */
const ZONE_CHECK_STEP = 0.25;

/**
 * Throws when a field's wild-pet zones are unusable: bad numbers, duplicate ids, or a spot inside a zone (with the
 * pick margin) that is blocked, sloped or at another height than the rest. A pet then never stands in a wall or
 * hops through one, because every straight line between two points of a clear rectangle stays inside it.
 * `isClear` takes wire coordinates (world × units); `groundSample` takes metres.
 */
export function validateWildPetZones(
  map: { id: string; units: number; wildPets?: FieldWildPetConfig },
  isClear: (ix: number, iz: number) => boolean,
  groundSample: (x: number, z: number) => { y: number; onRamp: boolean },
): void {
  const cfg = map.wildPets;
  if (!cfg) return;
  const fail = (what: string): never => {
    throw new Error(`[pets] invalid wildPets.${what} in map "${map.id}"`);
  };
  const count = (v: number, min: number) => Number.isSafeInteger(v) && v >= min;
  if (!count(cfg.maxTotal, 1)) fail('maxTotal');
  if (!count(cfg.initialCount, 0) || cfg.initialCount > cfg.maxTotal) fail('initialCount');
  if (!(cfg.respawnCheckSec > 0) || !Number.isFinite(cfg.respawnCheckSec)) fail('respawnCheckSec');
  if (!cfg.staySec.every(Number.isFinite) || !(cfg.staySec[0] > 0) || cfg.staySec[1] < cfg.staySec[0]) fail('staySec');
  if (!cfg.zones.length) fail('zones (empty)');
  if (cfg.initialCount > cfg.zones.length) fail('initialCount (more than zones)');
  const ids = new Set<string>();
  for (const z of cfg.zones) {
    const where = `zones["${z.id}"]`;
    if (!z.id || ids.has(z.id)) fail(`${where} (duplicate id)`);
    ids.add(z.id);
    if (![z.x0, z.z0, z.x1, z.z1].every(Number.isFinite) || !(z.x1 - z.x0 >= 1) || !(z.z1 - z.z0 >= 1)) fail(`${where} (rectangle)`);
    if (!z.species.length || !z.species.every(isPetSpeciesId)) fail(`${where}.species`);
    if (!count(z.maxCount, 1)) fail(`${where}.maxCount`);
    if (z.secondChance !== undefined && (z.species.length !== 2 || !(z.secondChance > 0 && z.secondChance < 1))) fail(where + '.secondChance');
    if (!(z.spawnChance > 0 && z.spawnChance <= 1)) fail(`${where}.spawnChance`);
    const height = groundSample((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2).y;
    for (let x = z.x0; x <= z.x1 + 1e-9; x += ZONE_CHECK_STEP) {
      for (let zz = z.z0; zz <= z.z1 + 1e-9; zz += ZONE_CHECK_STEP) {
        const g = groundSample(x, zz);
        if (g.onRamp || Math.abs(g.y - height) > 1e-3) fail(`${where} (not flat at ${x.toFixed(2)},${zz.toFixed(2)})`);
        if (!isClear(Math.round(x * map.units), Math.round(zz * map.units))) fail(`${where} (blocked at ${x.toFixed(2)},${zz.toFixed(2)})`);
      }
    }
  }
}
