/**
 * Rules of the shared ranch (docs/35-ranch-design.md). Pure and data-driven: the server, the client scene, the demo and
 * the tests share one source. Nothing is ticked: hunger, meals, growth and death follow from stored times, and
 * `advanceRanch` works them out up to any moment. Every change returns new objects, so what changed is what differs
 * by reference.
 */
import type { LifeMaterialId } from './life.js';

const SEC = 1000;
const MIN = 60 * SEC;

export const RANCH_FEEDS = {
  veggies: { id: 'veggies', name: '채소', trough: '채소통' },
  hay: { id: 'hay', name: '건초', trough: '건초통' },
} as const;
export type RanchFeedId = keyof typeof RANCH_FEEDS;
export const RANCH_FEED_IDS = Object.keys(RANCH_FEEDS) as RanchFeedId[];
export const isRanchFeedId = (v: unknown): v is RanchFeedId => typeof v === 'string' && Object.hasOwn(RANCH_FEEDS, v);

export interface RanchSpeciesDef {
  id: string;
  name: string;
  feed: RanchFeedId;
  product: LifeMaterialId;
  /** Gold for a young one. */
  price: number;
  /** Growing time of one harvest while fed. */
  growMs: number;
  harvestExp: number;
  /** Gold the ranch hand pays for one product. */
  productPrice: number;
  /** Walking speed in metres per second. */
  speed: number;
  /** Names suggested when buying. */
  names: readonly string[];
}

/**
 * To add an animal: a row here, its product in LIFE_MATERIALS and its sprite sheets (grown and young) in the client.
 * The first harvest takes `(1 + RANCH_MATURE_RATIO)` times `growMs` because the animal grows up meanwhile; every later
 * one takes `growMs`. Chickens are the cheap one to start with.
 */
export const RANCH_SPECIES = {
  chicken: { id: 'chicken', name: '닭', feed: 'veggies', product: 'fresh_egg', price: 30, growMs: 2.5 * MIN, harvestExp: 10, productPrice: 10, speed: 1.6, names: ['꼬꼬', '삐약이', '노랑이', '알순이'] },
  rabbit: { id: 'rabbit', name: '토끼', feed: 'veggies', product: 'rabbit_fur', price: 60, growMs: 3 * MIN, harvestExp: 14, productPrice: 16, speed: 1.7, names: ['콩이', '솜이', '당근', '깡총이'] },
  sheep: { id: 'sheep', name: '양', feed: 'hay', product: 'sheep_wool', price: 120, growMs: 3.8 * MIN, harvestExp: 18, productPrice: 30, speed: 1.1, names: ['구름이', '몽실이', '보리', '뭉치'] },
  cow: { id: 'cow', name: '소', feed: 'hay', product: 'fresh_milk', price: 200, growMs: 4.5 * MIN, harvestExp: 22, productPrice: 48, speed: 1, names: ['얼룩이', '음매', '초코', '우유'] },
} as const satisfies Record<string, RanchSpeciesDef>;
export type RanchSpeciesId = keyof typeof RANCH_SPECIES;
export const RANCH_SPECIES_IDS = Object.keys(RANCH_SPECIES) as RanchSpeciesId[];
export const isRanchSpeciesId = (v: unknown): v is RanchSpeciesId => typeof v === 'string' && Object.hasOwn(RANCH_SPECIES, v);

export const RANCH_MAX_PER_PLAYER = 5;
export const RANCH_MAX_TOTAL = 80;
/** Harvests until an animal retires. */
export const RANCH_HARVESTS = 3;
export const RANCH_SICK_MS = 3 * MIN;
export const RANCH_DEATH_MS = 5 * MIN;
export const RANCH_SACK_PORTIONS = 5;
/** Portions one trough holds, however many animals eat from it. Hungry animals eat from a sack before any is stored. */
export const RANCH_TROUGH_CAPACITY = 30;
export const RANCH_CARE_MAX = 2;
/** Products of one harvest by how often the animal was cared for. */
export const RANCH_YIELD = [2, 3, 4] as const;
export const RANCH_BUBBLE_MS = MIN;
export const RANCH_CARE_EXP = 2;
/** Life EXP per `RANCH_SACK_PORTIONS` portions that really went into a trough. */
export const RANCH_FEED_EXP = 2;
export const RANCH_GATHER_COOLDOWN_MS = 10 * SEC;
export const RANCH_GATHER_STAY_MS = 10 * SEC;
/** How long washing, petting and harvesting take. The animal stands still meanwhile. */
export const RANCH_CARE_MS = 2 * SEC;
export const RANCH_HARVEST_MS = 1.2 * SEC;
/** Back-and-forth rubs that make up a pat. */
export const RANCH_PET_STROKES = 12;
/** The longest a pat keeps an animal standing; it ends as soon as the rubbing is done. */
export const RANCH_PET_HOLD_MS = 20 * SEC;
/** How long a petted animal looks happy, on every page. */
export const RANCH_HAPPY_EFFECT_MS = 8 * SEC;
/** "Someone is bringing a sack" is shown at most this long. */
export const RANCH_CARRY_SHOWN_MS = 30 * SEC;
export const RANCH_RECORDS_MAX = 10;
export const RANCH_NEWS_MAX = 20;
export const RANCH_NAME_MAX = 8;
/** How close (metres) a player must be. The server allows a little more, because positions arrive late. */
export const RANCH_REACH = { animal: 2.2, trough: 4.4, storage: 3.2, keeper: 3.2, dairy: 3.2, serverSlack: 1.6 } as const;

// ───────────────────────── Growing up ─────────────────────────

export type RanchStage = 'baby' | 'teen' | 'adult';
/** Growing up, in shares of `growMs` at the start of the first harvest: this long a baby, then this long half grown. */
export const RANCH_BABY_RATIO = 0.6;
export const RANCH_TEEN_RATIO = 0.6;
/** What growing up adds to the first harvest, in `growMs`: baby and half grown together. */
export const RANCH_MATURE_RATIO = RANCH_BABY_RATIO + RANCH_TEEN_RATIO;
/** All the harvests of one animal together take at least and at most this long while it is fed. */
export const RANCH_LIFE_MS = [10 * MIN, 20 * MIN] as const;
export const RANCH_STAGE_NAMES: Record<RanchStage, string> = { baby: '아기', teen: '자라는 중', adult: '성체' };

// ───────────────────────── Dairy ─────────────────────────

export interface RanchCraftRecipe {
  id: LifeMaterialId;
  input: LifeMaterialId;
  inputAmount: number;
  output: LifeMaterialId;
  /** Gold the ranch hand pays for one. */
  price: number;
  exp: number;
  /** Stirs the page asks for. The server checks the count the page reports, and the time itself. */
  minStirs: number;
  /** Time from putting the milk in until this can be handed in. Cheese and butter come from the same start. */
  minCraftMs: number;
}

/** What the dairy bench makes from milk. To add one: a row here and its material in LIFE_MATERIALS. */
export const RANCH_CRAFT_RECIPES = {
  artisan_cheese: { id: 'artisan_cheese', input: 'fresh_milk', inputAmount: 1, output: 'artisan_cheese', price: 88, exp: 10, minStirs: 22, minCraftMs: 8 * SEC },
  golden_butter: { id: 'golden_butter', input: 'fresh_milk', inputAmount: 1, output: 'golden_butter', price: 112, exp: 14, minStirs: 38, minCraftMs: 12 * SEC },
} as const satisfies Record<string, RanchCraftRecipe>;
export type RanchCraftId = keyof typeof RANCH_CRAFT_RECIPES;
export const RANCH_CRAFT_IDS = Object.keys(RANCH_CRAFT_RECIPES) as RanchCraftId[];
export const isRanchCraftId = (v: unknown): v is RanchCraftId => typeof v === 'string' && Object.hasOwn(RANCH_CRAFT_RECIPES, v);
/** The server lets a craft finish a little early, for clocks and messages that are late. */
export const RANCH_CRAFT_SLACK = 0.75;

/** One thing the ranch hand buys. */
export interface RanchGood {
  material: LifeMaterialId;
  price: number;
  /** The animal it comes from, or the recipe that makes it. */
  from: { species: RanchSpeciesId } | { craft: RanchCraftId };
}

/** Everything the ranch hand buys: every animal's product, then everything the dairy makes. */
export const RANCH_GOODS: readonly RanchGood[] = [
  ...RANCH_SPECIES_IDS.map((species) => ({ material: RANCH_SPECIES[species].product, price: RANCH_SPECIES[species].productPrice, from: { species } })),
  ...RANCH_CRAFT_IDS.map((craft) => ({ material: RANCH_CRAFT_RECIPES[craft].output, price: RANCH_CRAFT_RECIPES[craft].price, from: { craft } })),
];
export const ranchGood = (material: unknown): RanchGood | null => RANCH_GOODS.find((g) => g.material === material) ?? null;

const FIRST_MEAL_MS = [MIN, 3 * MIN] as const;
const MEAL_MS = [150 * SEC, 210 * SEC] as const;
/**
 * Each harvest takes the table's time, up to this much shorter or longer. Small enough that a chicken's whole life
 * (4.2 × growMs = 10.5 min) stays above `RANCH_LIFE_MS[0]` and a cow's (18.9 min) below `RANCH_LIFE_MS[1]`.
 */
const GROW_SPREAD = 0.04;
/** Harvests of one owner closer together than this are moved apart when an animal is bought. */
const CLASH_MS = 45 * SEC;
const CLASH_CUT_MAX = 0.25;
const BUBBLE_SPREAD_MS = 10 * SEC;

export interface RanchPoint {
  x: number;
  z: number;
}

/** Where an animal was last put (bought, stopped, gathered). It stays there until `until`, then walks on. */
export interface RanchAnchor extends RanchPoint {
  at: number;
  until: number;
}

export interface RanchHelper {
  id: string;
  name: string;
}

export type RanchCareKind = 'wash' | 'pet';

export interface RanchAnimal {
  id: string;
  ownerId: string;
  ownerName: string;
  species: RanchSpeciesId;
  name: string;
  /** Hungry from this moment on. */
  fullUntil: number;
  /** Meals eaten; picks the length of the next one. */
  meals: number;
  /** Growth of this harvest up to `grownAt`. It goes on from there while the animal is full. */
  grown: number;
  grownAt: number;
  /** Growth this harvest needs. */
  need: number;
  harvests: number;
  /** Which of the two bubbles of this harvest were answered. */
  cared: [boolean, boolean];
  /** Neighbours who answered them. */
  helpers: RanchHelper[];
  /** Kept in memory only; without one the animal is simply around its trough. */
  anchor?: RanchAnchor;
}

export interface RanchWorld {
  /** Everything before this moment is worked out. */
  at: number;
  /** Set while the operator has stopped the ranch: no time passes. */
  pausedAt: number | null;
  food: Record<RanchFeedId, number>;
  animals: RanchAnimal[];
}

/** One animal that retired after its last harvest. */
export interface RanchRecord {
  name: string;
  species: RanchSpeciesId;
  at: number;
}

/** Told to the owner on their next visit. */
export type RanchNews =
  | { kind: 'death'; at: number; name: string; species: RanchSpeciesId; harvests: number }
  | { kind: 'help'; at: number; name: string; care: RanchCareKind; by: RanchHelper };

export interface RanchKeeperView {
  retired: number;
  records: RanchRecord[];
  news: RanchNews[];
}

// ── What the server tells pages in the ranch ──

/** Someone washing, petting or harvesting an animal right now. */
export interface RanchHold {
  animalId: string;
  by: string;
  act: RanchAct;
  /** The wish being answered; absent for a harvest or a pat without a reason. */
  care?: RanchCareKind;
  until: number;
}
export type RanchAct = 'care' | 'pet' | 'harvest';

/** A sack on somebody's shoulder. */
export interface RanchSack {
  by: string;
  feed: RanchFeedId;
  left: number;
  at: number;
}

export type RanchMessage =
  | { type: 'ranch_state'; now: number; world: RanchWorld; holds: RanchHold[]; sacks: RanchSack[] }
  /** `world` without the animals that stayed as they were. */
  | { type: 'ranch_change'; now: number; at: number; pausedAt: number | null; food: Record<RanchFeedId, number>; animals: RanchAnimal[]; gone: { id: string; why: RanchGone }[] }
  | { type: 'ranch_anchor'; now: number; anchors: Record<string, RanchAnchor>; gathered?: boolean }
  | { type: 'ranch_hold'; now: number; hold: RanchHold }
  | { type: 'ranch_sack'; now: number; by: string; sack: RanchSack | null }
  | { type: 'ranch_refused'; what: 'hold' | 'sack' | 'gather' | 'craft'; message: string }
  /** Also reaches owners who are somewhere else. */
  | { type: 'ranch_alert'; kind: 'sick'; name: string; species: RanchSpeciesId; /** Seconds until it dies. */ leftSec: number }
  | { type: 'ranch_alert'; kind: 'dead'; name: string; species: RanchSpeciesId }
  | { type: 'ranch_helped'; name: string; care: RanchCareKind; by: RanchHelper }
  | { type: 'ranch_thanked'; by: string }
  /** Whether thanks reached the neighbour. */
  | { type: 'ranch_thank_result'; to: string; ok: boolean };
export type RanchGone = 'dead' | 'retired' | 'released';

/** What an action changed on the character; the page adds it to the character it has. */
export interface RanchGain {
  gold?: number;
  exp?: number;
  /** One material; kept for the actions that change only one. */
  material?: LifeMaterialId;
  amount?: number;
  /** Several materials at once (a craft takes milk and gives cheese). Added on top of `material`. */
  materials?: Partial<Record<LifeMaterialId, number>>;
}

/** Every material a gain changes, `material` and `materials` together. */
export function ranchGainMaterials(g: RanchGain): Partial<Record<LifeMaterialId, number>> {
  const out: Partial<Record<LifeMaterialId, number>> = { ...g.materials };
  if (g.material && g.amount) out[g.material] = (out[g.material] ?? 0) + g.amount;
  return out;
}

export interface RanchHarvestResult {
  amount: number;
  /** How many of them came from care, and who gave it. */
  fromCare: number;
  helpers: string[];
  retired: boolean;
}

export interface RanchDeath {
  animal: RanchAnimal;
  at: number;
}

export const emptyRanch = (now: number): RanchWorld => ({ at: now, pausedAt: null, food: { veggies: 0, hay: 0 }, animals: [] });
export const ranchClock = (w: Pick<RanchWorld, 'pausedAt'>, now: number): number => w.pausedAt ?? now;

/** 0..1 from an animal, a purpose and a number: the same on every machine and after every restart. */
export function ranchRoll(id: string, purpose: string, n: number): number {
  let h = 2166136261;
  const text = `${id}/${purpose}/${n}`;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const between = ([a, b]: readonly [number, number], t: number) => Math.round(a + (b - a) * t);

const feedOf = (a: RanchAnimal): RanchFeedId => RANCH_SPECIES[a.species].feed;
const mealMs = (a: RanchAnimal) => between(MEAL_MS, ranchRoll(a.id, 'meal', a.meals));
/** When it last ate. Only meaningful once `meals` is above 0. */
const lastMeal = (a: RanchAnimal) => a.fullUntil - mealMs(a);
/** The first harvest also has the animal grow up. */
const growNeed = (id: string, species: RanchSpeciesId, harvests: number) =>
  Math.round(RANCH_SPECIES[species].growMs * (harvests === 0 ? 1 + RANCH_MATURE_RATIO : 1) * (1 - GROW_SPREAD + 2 * GROW_SPREAD * ranchRoll(id, 'grow', harvests)));

// ───────────────────────── Time ─────────────────────────

/** Growth of the current harvest at a moment the world has been worked out to. */
export function ranchGrowth(a: RanchAnimal, now: number): number {
  return Math.min(a.need, a.grown + Math.max(0, Math.min(now, a.fullUntil) - a.grownAt));
}

/**
 * A meal that starts at `arriveAt`: the animal grows again from then on. `at` is when it was decided, at least as early;
 * the animal walks to its trough in between and does not grow.
 */
const eat = (a: RanchAnimal, arriveAt: number, at = arriveAt): RanchAnimal => {
  const fed = { ...a, grown: ranchGrowth(a, at), grownAt: arriveAt, meals: a.meals + 1 };
  return { ...fed, fullUntil: arriveAt + mealMs(fed) };
};

/** First hungry, first fed. Equal moments are settled by a roll that changes with every meal. */
const eatsBefore = (a: RanchAnimal, b: RanchAnimal) =>
  a.fullUntil - b.fullUntil || ranchRoll(a.id, 'turn', a.meals) - ranchRoll(b.id, 'turn', b.meals) || (a.id < b.id ? -1 : 1);

/**
 * Works the ranch out up to `now`: animals eat when they get hungry while there is food, and those without any for five
 * minutes die. While food is left nobody waits, so meals come first and deaths only after the last portion.
 */
export function advanceRanch(w: RanchWorld, now: number): { world: RanchWorld; deaths: RanchDeath[] } {
  const to = ranchClock(w, now);
  if (to <= w.at) return { world: w, deaths: [] };
  const food = { ...w.food };
  const current = new Map(w.animals.map((a) => [a.id, a]));
  const deaths: RanchDeath[] = [];
  for (const feed of RANCH_FEED_IDS) {
    const eaters = w.animals.filter((a) => feedOf(a) === feed);
    while (food[feed] > 0 && eaters.length) {
      let next = 0;
      for (let i = 1; i < eaters.length; i++) if (eatsBefore(eaters[i], eaters[next]) < 0) next = i;
      const a = eaters[next];
      if (a.fullUntil > to) break;
      food[feed]--;
      eaters[next] = eat(a, Math.max(a.fullUntil, w.at));
      current.set(a.id, eaters[next]);
    }
    for (const a of eaters) {
      const at = a.fullUntil + RANCH_DEATH_MS;
      if (at > to) continue;
      current.delete(a.id);
      deaths.push({ animal: a, at });
    }
  }
  deaths.sort((p, q) => p.at - q.at);
  return { world: { ...w, at: to, food, animals: w.animals.flatMap((a) => current.get(a.id) ?? []) }, deaths };
}

/** Stops the clock, or lets it go on as if the time in between had not passed. */
export function pauseRanch(w: RanchWorld, now: number): RanchWorld {
  return w.pausedAt === null ? { ...advanceRanch(w, now).world, pausedAt: now } : w;
}
export function resumeRanch(w: RanchWorld, now: number): RanchWorld {
  if (w.pausedAt === null) return w;
  const by = Math.max(0, now - w.pausedAt);
  return {
    ...w, at: now, pausedAt: null,
    animals: w.animals.map(({ anchor: _anchor, ...a }) => ({ ...a, fullUntil: a.fullUntil + by, grownAt: a.grownAt + by })),
  };
}

// ───────────────────────── What an animal is up to ─────────────────────────

export type RanchMood = 'full' | 'hungry' | 'sick';

export function ranchMood(a: RanchAnimal, now: number): RanchMood {
  // Fed, but still on its way to the trough.
  if (a.meals > 0 && now < lastMeal(a)) return 'hungry';
  const waited = now - a.fullUntil;
  return waited < 0 ? 'full' : waited < RANCH_SICK_MS ? 'hungry' : 'sick';
}

export const ranchReady = (a: RanchAnimal, now: number) => ranchGrowth(a, now) >= a.need;
/** Harvests still to come; never below zero, also for animals stored before there were fewer. */
export const ranchHarvestsLeft = (a: Pick<RanchAnimal, 'harvests'>) => Math.max(0, RANCH_HARVESTS - a.harvests);
/**
 * What the windows say about `ranchHarvestsLeft`. None left only happens to animals stored when there were more
 * harvests: they still have one, after which they retire.
 */
export const ranchHarvestsText = (left: number) => (left > 0 ? `남은 수확 ${left}/${RANCH_HARVESTS}` : '마지막 수확 (은퇴 예정)');

/** How grown up an animal is. Only the first harvest has it grow; after that it is grown. */
export function ranchStage(a: RanchAnimal, now: number): RanchStage {
  if (a.harvests > 0) return 'adult';
  const ratio = ranchGrowth(a, now) / Math.max(1, a.need);
  if (ratio < RANCH_BABY_RATIO / (1 + RANCH_MATURE_RATIO)) return 'baby';
  if (ratio < RANCH_MATURE_RATIO / (1 + RANCH_MATURE_RATIO)) return 'teen';
  return 'adult';
}
/** Size against the grown picture. Babies have their own pictures. */
export const ranchStageScale = (stage: RanchStage): number => (stage === 'teen' ? 0.72 : 1);
export const ranchCare = (a: RanchAnimal) => Number(a.cared[0]) + Number(a.cared[1]);
export const ranchYield = (a: RanchAnimal) => RANCH_YIELD[ranchCare(a)];

/** Growth at which a bubble opens. */
function bubbleOpens(a: RanchAnimal, n: 0 | 1): number {
  const spread = (ranchRoll(a.id, 'bubble', a.harvests * 2 + n) * 2 - 1) * BUBBLE_SPREAD_MS;
  return (a.need * (n + 1)) / 3 + spread;
}

export interface RanchBubble {
  n: 0 | 1;
  kind: RanchCareKind;
  /** Growing time left until it closes. */
  leftMs: number;
}

/** The wish an animal has right now. It waits while the animal is hungry, like growing does. */
export function ranchBubble(a: RanchAnimal, now: number): RanchBubble | null {
  if (ranchMood(a, now) !== 'full') return null;
  const grown = ranchGrowth(a, now);
  if (grown >= a.need) return null;
  for (const n of [0, 1] as const) {
    const since = grown - bubbleOpens(a, n);
    if (a.cared[n] || since < 0 || since >= RANCH_BUBBLE_MS) continue;
    return { n, kind: ranchRoll(a.id, 'wish', a.harvests * 2 + n) < 0.5 ? 'wash' : 'pet', leftMs: RANCH_BUBBLE_MS - since };
  }
  return null;
}

// ───────────────────────── Troughs ─────────────────────────

export const ranchEaters = (w: RanchWorld, feed: RanchFeedId) => w.animals.filter((a) => feedOf(a) === feed);
/** The same for every trough and herd size; a function so callers need not change if a trough ever differs. */
export const ranchCapacity = (_w: RanchWorld, _feed: RanchFeedId): number => RANCH_TROUGH_CAPACITY;

export type TroughLevel = 'ok' | 'low' | 'urgent' | 'starving';

export interface TroughOutlook {
  food: number;
  capacity: number;
  eaters: number;
  level: TroughLevel;
  /** Time until the first animal finds nothing; null when that is more than three minutes away. */
  shortInMs: number | null;
  /** Portions missing within those three minutes, or right now when animals already wait. */
  missing: number;
}

export function troughOutlook(w: RanchWorld, feed: RanchFeedId, now: number): TroughOutlook {
  const eaters = ranchEaters(w, feed);
  const base = { food: w.food[feed], capacity: ranchCapacity(w, feed), eaters: eaters.length };
  const waiting = eaters.filter((a) => a.fullUntil <= now).length;
  if (waiting && base.food <= 0) return { ...base, level: 'starving', shortInMs: 0, missing: waiting };
  // Who eats within three minutes, including those who get hungry a second time.
  const ahead = now + 3 * MIN;
  const meals: number[] = [];
  for (let a of eaters) while (a.fullUntil <= ahead) {
    meals.push(a.fullUntil);
    a = eat(a, a.fullUntil);
  }
  meals.sort((p, q) => p - q);
  const missing = meals.length - base.food;
  if (missing <= 0) return { ...base, level: 'ok', shortInMs: null, missing: 0 };
  const shortInMs = Math.max(0, meals[base.food] - now);
  return { ...base, level: shortInMs <= MIN ? 'urgent' : 'low', shortInMs, missing };
}

/** Closer than this to its place at the trough, a fed animal eats at once. */
const EATS_AT_ONCE_M = 2.2;
const ARRIVE_MS = [1200, 8000] as const;

/**
 * Pours up to `portions`. Waiting animals get theirs at once; the rest is kept up to the capacity. `at` must be worked
 * out. With `area` an animal that is away from its trough (called somewhere) first walks there and starts eating on
 * arrival; it starts from where it stands, which is what its new anchor says. One in `held` (being washed, petted or
 * harvested right now) eats where it stands and keeps its anchor, so it does not walk out of somebody's hands.
 */
export function pourFeed(
  w: RanchWorld, feed: RanchFeedId, portions: number, area?: RanchArea, held?: ReadonlySet<string>,
): { world: RanchWorld; added: number } {
  const waiting = ranchEaters(w, feed).filter((a) => a.fullUntil <= w.at).sort(eatsBefore);
  const eatNow = new Set(waiting.slice(0, portions).map((a) => a.id));
  const stored = Math.max(0, Math.min(portions - eatNow.size, ranchCapacity(w, feed) - w.food[feed]));
  const added = eatNow.size + stored;
  if (!added) return { world: w, added };
  const fed = (a: RanchAnimal): RanchAnimal => {
    if (!area || held?.has(a.id)) return eat(a, w.at);
    const pos = ranchWhere(area, a, w.at);
    const seat = eatingSpot(area, a);
    const d = Math.hypot(seat.x - pos.x, seat.z - pos.z);
    const travel = d <= EATS_AT_ONCE_M ? 0 : clamp(Math.round((d / RANCH_SPECIES[a.species].speed) * SEC), ARRIVE_MS[0], ARRIVE_MS[1]);
    return { ...eat(a, w.at + travel, w.at), anchor: { x: pos.x, z: pos.z, at: w.at, until: w.at } };
  };
  return {
    added,
    world: { ...w, food: { ...w.food, [feed]: w.food[feed] + stored }, animals: w.animals.map((a) => (eatNow.has(a.id) ? fed(a) : a)) },
  };
}

// ───────────────────────── Owning ─────────────────────────

/** `1` to `8` letters or digits; null when the name cannot be used. */
export function normalizeRanchName(raw: unknown): string | null {
  const name = typeof raw === 'string' ? raw.normalize('NFC').trim() : '';
  return new RegExp(`^[가-힣a-zA-Z0-9]{1,${RANCH_NAME_MAX}}$`).test(name) ? name : null;
}

/** Why this player cannot buy one more, or null. */
export function ranchBuyRefusal(w: RanchWorld, ownerId: string): string | null {
  if (w.animals.filter((a) => a.ownerId === ownerId).length >= RANCH_MAX_PER_PLAYER) return `가축은 한 사람이 ${RANCH_MAX_PER_PLAYER}마리까지 키울 수 있어요.`;
  if (w.animals.length >= RANCH_MAX_TOTAL) return '목장이 가득 찼어요. 자리가 나면 다시 와 주세요.';
  return null;
}

const readyAt = (a: RanchAnimal) => a.grownAt + a.need - a.grown;

/**
 * A new animal. When its first harvest would come together with another of the same owner, it grows up to 25% faster,
 * but never so much that all its harvests together take less than `RANCH_LIFE_MS[0]`.
 */
export function newRanchAnimal(
  w: RanchWorld, o: { id: string; ownerId: string; ownerName: string; species: RanchSpeciesId; name: string }, gate: RanchPoint,
): RanchAnimal {
  const { at } = w;
  const others = w.animals.filter((a) => a.ownerId === o.ownerId && !ranchReady(a, at)).map(readyAt);
  const full = growNeed(o.id, o.species, 0);
  // Later harvests follow from the id alone, so the shortest first one that keeps the whole life long enough is known.
  let later = 0;
  for (let n = 1; n < RANCH_HARVESTS; n++) later += growNeed(o.id, o.species, n);
  const least = RANCH_LIFE_MS[0] - later;
  const gap = (need: number) => Math.min(Infinity, ...others.map((t) => Math.abs(t - at - need)));
  let need = full;
  for (let cut = 0.01; gap(need) < CLASH_MS && cut <= CLASH_CUT_MAX; cut += 0.01) {
    const shorter = Math.round(full * (1 - cut));
    if (shorter < least) break;
    if (gap(shorter) > gap(need)) need = shorter;
  }
  return {
    ...o, fullUntil: at + between(FIRST_MEAL_MS, ranchRoll(o.id, 'first', 0)), meals: 0,
    grown: 0, grownAt: at, need, harvests: 0, cared: [false, false], helpers: [],
    anchor: { x: gate.x + (ranchRoll(o.id, 'gate', 0) - 0.5) * 3, z: gate.z, at, until: at + SEC },
  };
}

export const withAnimal = (w: RanchWorld, a: RanchAnimal): RanchWorld => ({ ...w, animals: w.animals.map((o) => (o.id === a.id ? a : o)) });
export const withoutAnimal = (w: RanchWorld, id: string): RanchWorld => ({ ...w, animals: w.animals.filter((a) => a.id !== id) });

/** Answers a bubble. A neighbour is remembered for the harvest. */
export function careFor(a: RanchAnimal, n: 0 | 1, by: RanchHelper): RanchAnimal {
  const cared: [boolean, boolean] = [...a.cared];
  cared[n] = true;
  return { ...a, cared, helpers: by.id === a.ownerId ? a.helpers : [...a.helpers, by] };
}

/** Starts the next harvest. Null when this was the last one and the animal retires. */
export function harvestAnimal(a: RanchAnimal, now: number): RanchAnimal | null {
  const harvests = a.harvests + 1;
  if (harvests >= RANCH_HARVESTS) return null;
  // Growing goes on only while full, so a hungry animal starts from the moment it eats.
  return { ...a, harvests, grown: 0, grownAt: now, need: growNeed(a.id, a.species, harvests), cared: [false, false], helpers: [] };
}

// ───────────────────────── Where an animal is ─────────────────────────

export interface RanchArea {
  pen: { x0: number; z0: number; x1: number; z1: number };
  troughs: Record<RanchFeedId, RanchPoint>;
  seats: { rx: number; rz: number };
  home: { rx: number; rz: number };
  blocks: readonly { x: number; z: number; rx: number; rz: number }[];
}

export type RanchPose = 'stand' | 'walk' | 'graze' | 'eat' | 'sick';

export interface RanchWhere extends RanchPoint {
  pose: RanchPose;
  facing: 1 | -1;
}

/** An animal picks a new spot this often. */
const STEP_MS = 9 * SEC;
/** Farthest it walks at one go. From far away it comes back to its trough in a few of these. */
const STEP_MAX_M = 9;
/** After this many steps from an anchor every animal has long caught up with its usual round. */
const ANCHOR_STEPS = 24;
const FENCE_GAP = 0.9;
const TO_TROUGH_MS = 9 * SEC;
const AT_TROUGH_MS = 4 * SEC;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

const inPen = (area: RanchArea, p: RanchPoint): RanchPoint => ({
  x: clamp(p.x, area.pen.x0 + FENCE_GAP, area.pen.x1 - FENCE_GAP),
  z: clamp(p.z, area.pen.z0 + FENCE_GAP, area.pen.z1 - FENCE_GAP),
});

/** Moves a point out of the troughs and the pond, `room` times their size away from the middle. */
function clearOf(area: RanchArea, p: RanchPoint, room = 1): RanchPoint {
  let { x, z } = p;
  for (const block of area.blocks) {
    const b = { ...block, rx: block.rx * room, rz: block.rz * room };
    const dx = (x - b.x) / b.rx;
    const dz = (z - b.z) / b.rz;
    const d = Math.hypot(dx, dz);
    if (d >= 1) continue;
    if (d < 1e-3) z = b.z + b.rz;
    else {
      x = b.x + (dx / d) * b.rx;
      z = b.z + (dz / d) * b.rz;
    }
  }
  return inPen(area, { x, z });
}

/** Resting places keep this far from the middle of a block, in its own size. A walk starts to bend at the same distance. */
const BLOCK_ROOM = 1.7;

/** A point of the walk from `a` to `b`, bent around whatever stands in the way. Starts and ends exactly on them. */
function walkPoint(area: RanchArea, a: RanchPoint, b: RanchPoint, t: number): RanchPoint {
  let p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  const ends = smooth(Math.hypot(p.x - a.x, p.z - a.z) / 1.2) * smooth(Math.hypot(b.x - p.x, b.z - p.z) / 1.2);
  if (!ends) return p;
  for (const o of area.blocks) {
    // Measured in the block's own size, where it is a circle around zero.
    const [ax, az] = [(a.x - o.x) / o.rx, (a.z - o.z) / o.rz];
    const [ux, uz] = [(b.x - o.x) / o.rx - ax, (b.z - o.z) / o.rz - az];
    const len = Math.hypot(ux, uz);
    if (len < 1e-3) continue;
    const [dx, dz] = [ux / len, uz / len];
    const along = ((p.x - o.x) / o.rx) * dx + ((p.z - o.z) / o.rz) * dz;
    const aside = ax * -dz + az * dx;
    const bend = 1.04 * (1 - smooth((Math.abs(along) - 0.6) / (BLOCK_ROOM - 0.7)));
    if (Math.abs(aside) >= bend) continue;
    const off = aside + ((aside < 0 ? -bend : bend) - aside) * ends;
    p = { x: o.x + (along * dx - off * dz) * o.rx, z: o.z + (along * dz + off * dx) * o.rz };
  }
  return p;
}

/** The round an animal makes: a new corner of its home every third step, halts in between. Always near its trough. */
function homeSpot(area: RanchArea, a: RanchAnimal, step: number): RanchPoint {
  const trough = area.troughs[feedOf(a)];
  const corner = (n: number): RanchPoint => {
    const angle = ranchRoll(a.id, 'angle', n) * Math.PI * 2;
    // Square root: evenly spread over the area instead of crowded in the middle.
    const reach = 0.3 + 0.7 * Math.sqrt(ranchRoll(a.id, 'reach', n));
    return { x: trough.x + Math.cos(angle) * reach * area.home.rx, z: trough.z + Math.sin(angle) * reach * area.home.rz };
  };
  const n = Math.floor(step / 3);
  const t = (step - n * 3) / 3;
  const [p, q] = [corner(n), corner(n + 1)];
  return clearOf(area, { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }, BLOCK_ROOM);
}

/** Its own place at the trough, so sixty of them do not stand on one spot. */
function eatingSpot(area: RanchArea, a: RanchAnimal): RanchPoint {
  const trough = area.troughs[feedOf(a)];
  const angle = ranchRoll(a.id, 'seat', 0) * Math.PI * 2;
  const ring = 1 + ranchRoll(a.id, 'ring', 0) * 0.8;
  return inPen(area, { x: trough.x + Math.cos(angle) * area.seats.rx * ring, z: trough.z + Math.sin(angle) * area.seats.rz * ring });
}

function strideOf(area: RanchArea, a: RanchAnimal, at: number): { from: RanchPoint; to: RanchPoint; step: number; into: number } {
  const shifted = at + Math.floor(ranchRoll(a.id, 'phase', 0) * STEP_MS);
  const step = Math.floor(shifted / STEP_MS);
  const into = shifted - step * STEP_MS;
  const anchor = a.anchor;
  if (anchor) {
    const first = Math.floor((anchor.until + shifted - at) / STEP_MS) + 1;
    if (step < first) return { from: anchor, to: anchor, step, into };
    if (step - first < ANCHOR_STEPS) {
      let from: RanchPoint = anchor;
      for (let s = first; ; s++) {
        const goal = homeSpot(area, a, s + 1);
        const far = Math.hypot(goal.x - from.x, goal.z - from.z);
        const share = STEP_MAX_M / far;
        const to = share >= 1 ? goal : clearOf(area, { x: from.x + (goal.x - from.x) * share, z: from.z + (goal.z - from.z) * share }, BLOCK_ROOM);
        if (s === step) return { from, to, step, into };
        from = to;
      }
    }
  }
  return { from: homeSpot(area, a, step), to: homeSpot(area, a, step + 1), step, into };
}

/** Its everyday round, without the trips to the trough. */
function roundAt(area: RanchArea, a: RanchAnimal, at: number): RanchPoint {
  const { from, to, step, into } = strideOf(area, a, at);
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  // Unhurried when it can be; a long way home takes the whole step.
  const walkMs = Math.min(STEP_MS * 0.96, (far / RANCH_SPECIES[a.species].speed) * SEC);
  const wait = (STEP_MS - walkMs) * ranchRoll(a.id, 'wait', step);
  return walkPoint(area, from, to, walkMs > 0 ? clamp((into - wait) / walkMs, 0, 1) : 1);
}

/**
 * Shortly before it gets hungry an animal goes to its trough, waits there while there is nothing, and leaves after
 * eating. Every trip is one line between two fixed points. Put somewhere meanwhile, it stays until its time there is
 * over and hurries to the trough from there; fed where it was put, it has no reason to go.
 */
function spotAt(area: RanchArea, a: RanchAnimal, at: number): RanchPoint & { atTrough: number } {
  const put = a.anchor;
  const goes = a.fullUntil - TO_TROUGH_MS;
  const ate = a.meals ? lastMeal(a) : -Infinity;
  const leaves = ate + AT_TROUGH_MS;
  // Fed away from the trough (`pourFeed` with an area): a start without a stay, and the meal begins on arrival.
  const walkedIn = put !== undefined && put.at === put.until && put.until < ate;
  let from: RanchPoint;
  let atTrough = 0;
  if (walkedIn && at < ate) {
    from = put;
    atTrough = smooth((at - put.until) / (ate - put.until));
  } else if (at > goes) {
    const there = a.fullUntil - 1.5 * SEC;
    const called = put !== undefined && put.until > goes;
    from = called ? put : roundAt(area, a, goes);
    atTrough = called ? smooth((at - put.until) / Math.max(AT_TROUGH_MS, there - put.until)) : smooth((at - goes) / (there - goes));
  } else if (at < leaves + TO_TROUGH_MS && !(put && put.until > ate)) {
    // Still hurrying when it was fed. It arrives before it leaves again.
    const late = put !== undefined && !walkedIn && at < put.until + AT_TROUGH_MS;
    from = late ? put : roundAt(area, a, leaves + TO_TROUGH_MS);
    atTrough = late ? smooth((at - put.until) / AT_TROUGH_MS) : 1 - smooth((at - leaves) / TO_TROUGH_MS);
  } else from = roundAt(area, a, at);
  return { ...clearOf(area, atTrough > 0 ? walkPoint(area, from, eatingSpot(area, a), atTrough) : from), atTrough };
}

/** Where an animal is and what it does, from its state and the time alone. */
export function ranchWhere(area: RanchArea, a: RanchAnimal, at: number): RanchWhere {
  const p = spotAt(area, a, at);
  const soon = spotAt(area, a, at + 200);
  const dx = soon.x - p.x;
  const moving = Math.hypot(dx, soon.z - p.z) > 0.03;
  const mood = ranchMood(a, at);
  const seated = p.atTrough > 0.98;
  const facing: 1 | -1 = moving && Math.abs(dx) > 0.005 ? (dx > 0 ? 1 : -1)
    : seated ? (area.troughs[feedOf(a)].x >= p.x ? 1 : -1)
      : ranchRoll(a.id, 'face', Math.floor(at / (4 * STEP_MS))) < 0.5 ? 1 : -1;
  const pose: RanchPose = mood === 'sick' && !moving ? 'sick'
    : moving ? 'walk'
      : seated ? (mood === 'full' && a.meals > 0 && at - lastMeal(a) < AT_TROUGH_MS + SEC ? 'eat' : 'stand')
        : ranchRoll(a.id, 'idle', Math.floor(at / (5 * SEC))) < 0.55 ? 'graze' : 'stand';
  return { x: p.x, z: p.z, pose, facing };
}

/** Stops an animal where it stands (being washed, petted or harvested). */
export function holdAnimal(area: RanchArea, a: RanchAnimal, at: number, ms: number): RanchAnimal {
  const { x, z } = ranchWhere(area, a, at);
  return { ...a, anchor: { x, z, at, until: at + ms } };
}

/** Lets a held animal go at once, from where it stands: it walks on, to its trough or to whoever called it. */
export function releaseAnimal(area: RanchArea, a: RanchAnimal, at: number): RanchAnimal {
  const { x, z } = ranchWhere(area, a, at);
  return { ...a, anchor: { x, z, at, until: at } };
}

/** How long a hold keeps an animal standing. A pat, wished for or not, lasts until the rubbing is done. */
export function ranchHoldMs(hold: Pick<RanchHold, 'act' | 'care'>): number {
  if (hold.act === 'harvest') return RANCH_HARVEST_MS;
  return hold.act === 'pet' || hold.care === 'pet' ? RANCH_PET_HOLD_MS : RANCH_CARE_MS;
}

export const inRanchPen = (area: Pick<RanchArea, 'pen'>, p: RanchPoint) =>
  p.x > area.pen.x0 && p.x < area.pen.x1 && p.z > area.pen.z0 && p.z < area.pen.z1;

/** Free places around the owner inside the fence, one per animal, for the gather button. */
export function gatherSpots(area: RanchArea, owner: RanchPoint, count: number): RanchPoint[] {
  const out: RanchPoint[] = [];
  for (let ring = 1.7; out.length < count && ring < 12; ring += 1.1) {
    // Front and sides first: straight behind the owner an animal would hide.
    for (const deg of [150, 30, 90, 200, -20, 240, -60, 270]) {
      const p = { x: owner.x + Math.cos((deg * Math.PI) / 180) * ring * 1.15, z: owner.z + Math.sin((deg * Math.PI) / 180) * ring * 0.8 };
      const free = clearOf(area, p, 1.15);
      if (Math.hypot(free.x - p.x, free.z - p.z) > 0.05 || out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.4)) continue;
      out.push(p);
      if (out.length === count) break;
    }
  }
  return out;
}

export function gatherAnimal(a: RanchAnimal, spot: RanchPoint, at: number): RanchAnimal {
  return { ...a, anchor: { x: spot.x, z: spot.z, at, until: at + RANCH_GATHER_STAY_MS } };
}
