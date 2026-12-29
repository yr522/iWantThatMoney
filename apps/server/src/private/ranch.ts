import { lifeCommand } from './economy.js';
/**
 * The one shared ranch (docs/35-ranch-design.md §5). What is stored: the animals, the troughs and what each keeper is
 * told later. What only lives in memory: where animals were last put, who holds one still, and who carries a sack.
 *
 * Every write locks the `ranch_world` row after the character, so writes never cross. The stored ranch is kept in
 * memory with its version and read again only when another process changed it.
 */
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_AREA, RANCH_CARE_EXP, RANCH_CRAFT_RECIPES, RANCH_CRAFT_SLACK, RANCH_FEEDS, RANCH_FEED_EXP, RANCH_FEED_IDS, RANCH_GATHER_COOLDOWN_MS,
  RANCH_DEATH_MS, RANCH_HARVEST_MS, RANCH_NEWS_MAX, RANCH_REACH, RANCH_RECORDS_MAX, RANCH_SACK_PORTIONS, RANCH_SPECIES, RANCH_YIELD,
  advanceRanch, careFor, emptyRanch, gainLicenseExp, gatherAnimal, gatherSpots, getLifeLicenses, harvestAnimal, holdAnimal, inRanchPen, isRanchCraftId, isRanchFeedId,
  isRanchSpeciesId, newRanchAnimal, normalizeLifeProfile, normalizeRanchName, pourFeed, ranchBubble, ranchBuyRefusal, ranchClock, ranchGainMaterials, ranchGood,
  ranchHoldMs, ranchMood, ranchReady, ranchWhere, ranchYield, releaseAnimal, withAnimal, withoutAnimal,
  type LifeMaterialId, type RanchAnchor, type RanchAnimal, type RanchDeath, type RanchGain, type RanchGone, type RanchHarvestResult, type RanchHelper,
  type RanchHold, type RanchKeeperView, type RanchMessage, type RanchNews, type RanchPoint, type RanchSack, type RanchWorld,
} from '@moratorium/shared';
import { ApiError, type Tx } from './accounts.js';
import { withActiveLife, type LifeCharacter } from './characters.js';
import type { Database } from './db/client.js';
import { characters, farmActions, ranchAnimals, ranchKeepers, ranchWorld } from './db/schema.js';

const WORLD_ROW = 1;
/** A page finishes its request this long after the animal could be let go. */
const HOLD_GRACE_MS = 4_000;
/** A pat that was wished for is sent as soon as the rubbing is done: six quick rubs can take under a second. */
const WISHED_PAT_MIN_MS = 300;
const TICK_MS = 2_000;
/** How often a ranch with players online is compared with what is stored: the operator's commands run in another process. */
const WATCH_MS = 15_000;

interface Stored {
  version: number;
  world: RanchWorld;
}

/** When somebody put milk in the pot. What it becomes is decided when it is handed in, by how long that took. */
interface Crafting {
  stirs: number;
  startedAt: number;
}

// ───────────────────────── Storage ─────────────────────────

async function lockVersion(tx: Tx, now: number): Promise<{ version: number; row: typeof ranchWorld.$inferSelect }> {
  await tx.insert(ranchWorld).values({ id: WORLD_ROW, at: new Date(now), food: emptyRanch(now).food }).onConflictDoNothing();
  const [row] = await tx.select().from(ranchWorld).where(eq(ranchWorld.id, WORLD_ROW)).for('update');
  return { version: row.version, row };
}

async function readAnimals(tx: Tx): Promise<RanchAnimal[]> {
  const rows = await tx
    .select({ a: ranchAnimals, ownerName: characters.nickname })
    .from(ranchAnimals)
    .innerJoin(characters, eq(characters.id, ranchAnimals.ownerId))
    .orderBy(asc(ranchAnimals.boughtAt), asc(ranchAnimals.id));
  // A kind this build does not know (left by a newer one) stays stored and is not shown.
  return rows.filter(({ a }) => isRanchSpeciesId(a.species)).map(({ a, ownerName }) => ({
    id: a.id, ownerId: a.ownerId, ownerName, species: a.species, name: a.name, fullUntil: a.fullUntil.getTime(), meals: a.meals,
    grown: a.grown, grownAt: a.grownAt.getTime(), need: a.need, harvests: a.harvests, cared: [(a.cared & 1) > 0, (a.cared & 2) > 0], helpers: a.helpers,
  }));
}

/** Locks the ranch and returns it: from memory while nobody else changed it, else from the database. */
async function lockRanch(tx: Tx, now: number, known?: Stored): Promise<Stored & { reread: boolean }> {
  const { version, row } = await lockVersion(tx, now);
  if (known?.version === version) return { ...known, reread: false };
  const food = Object.fromEntries(RANCH_FEED_IDS.map((f) => [f, row.food[f] ?? 0])) as RanchWorld['food'];
  return { version, reread: true, world: { at: row.at.getTime(), pausedAt: row.pausedAt?.getTime() ?? null, food, animals: await readAnimals(tx) } };
}

/** Where an animal was put stays in memory; everything else is stored. The same object comes back when there is nothing to take off. */
function withoutAnchor(a: RanchAnimal): RanchAnimal {
  if (!a.anchor) return a;
  const { anchor: _anchor, ...rest } = a;
  return rest;
}

const animalRow = (a: RanchAnimal) => ({
  id: a.id, ownerId: a.ownerId, species: a.species, name: a.name, fullUntil: new Date(a.fullUntil), meals: a.meals, grown: a.grown, grownAt: new Date(a.grownAt),
  need: a.need, harvests: a.harvests, cared: Number(a.cared[0]) + 2 * Number(a.cared[1]), helpers: a.helpers,
});

/** Writes what differs from the stored ranch. */
async function storeRanch(tx: Tx, before: Stored, world: RanchWorld): Promise<Stored> {
  const old = new Map(before.world.animals.map((a) => [a.id, a]));
  const changed = world.animals.filter((a) => old.get(a.id) !== a);
  const kept = new Set(world.animals.map((a) => a.id));
  const gone = before.world.animals.filter((a) => !kept.has(a.id)).map((a) => a.id);
  if (gone.length) await tx.delete(ranchAnimals).where(inArray(ranchAnimals.id, gone));
  if (changed.length) {
    const from = (column: string) => sql.raw(`excluded.${column}`);
    await tx.insert(ranchAnimals).values(changed.map(animalRow)).onConflictDoUpdate({
      target: ranchAnimals.id,
      set: {
        fullUntil: from('full_until'), meals: from('meals'), grown: from('grown'), grownAt: from('grown_at'), need: from('need'),
        harvests: from('harvests'), cared: from('cared'), helpers: from('helpers'),
      },
    });
  }
  const version = before.version + 1;
  await tx.update(ranchWorld).set({ version, at: new Date(world.at), pausedAt: world.pausedAt === null ? null : new Date(world.pausedAt), food: world.food }).where(eq(ranchWorld.id, WORLD_ROW));
  return { version, world };
}

/** Leaves news for owners, newest last. Runs under the ranch lock, so two writes never overwrite each other. */
async function leaveNews(tx: Tx, news: Map<string, RanchNews[]>): Promise<void> {
  for (const [characterId, added] of [...news].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [row] = await tx.select({ news: ranchKeepers.news }).from(ranchKeepers).where(eq(ranchKeepers.characterId, characterId));
    const all = [...(row?.news ?? []), ...added].slice(-RANCH_NEWS_MAX);
    await tx.insert(ranchKeepers).values({ characterId, news: all }).onConflictDoUpdate({ target: ranchKeepers.characterId, set: { news: all } });
  }
}

const deathNews = (deaths: readonly RanchDeath[]) => {
  const news = new Map<string, RanchNews[]>();
  for (const { animal: a, at } of deaths) news.set(a.ownerId, [...(news.get(a.ownerId) ?? []), { kind: 'death', at, name: a.name, species: a.species, harvests: a.harvests }]);
  return news;
};

/** Counts portions towards the next reward and returns the EXP that became due. Runs under the ranch lock. */
async function countPoured(tx: Tx, characterId: string, added: number): Promise<number> {
  const [{ poured }] = await tx.insert(ranchKeepers).values({ characterId, poured: added })
    .onConflictDoUpdate({ target: ranchKeepers.characterId, set: { poured: sql`${ranchKeepers.poured} + ${added}` } })
    .returning({ poured: ranchKeepers.poured });
  const whole = Math.floor(poured / RANCH_SACK_PORTIONS);
  if (whole) await tx.update(ranchKeepers).set({ poured: poured % RANCH_SACK_PORTIONS }).where(eq(ranchKeepers.characterId, characterId));
  return whole * RANCH_FEED_EXP;
}

/** Takes every animal of a deleted or blocked character off the ranch. What they ate until now is worked out first. */
export async function removeAnimalsOf(tx: Tx, ownerId: string, now = Date.now()): Promise<void> {
  const before = await lockRanch(tx, now);
  if (!before.world.animals.some((a) => a.ownerId === ownerId)) return;
  const { world, deaths } = advanceRanch(before.world, now);
  await storeRanch(tx, before, { ...world, animals: world.animals.filter((a) => a.ownerId !== ownerId) });
  await leaveNews(tx, deathNews(deaths.filter((d) => d.animal.ownerId !== ownerId)));
}

/** Operator: stops or continues all time on the ranch, for maintenance longer than a restart. */
export async function setRanchPaused(db: Database, change: (w: RanchWorld, now: number) => RanchWorld, now = Date.now()): Promise<void> {
  await db.transaction(async (tx) => {
    const before = await lockRanch(tx, now);
    const { world, deaths } = advanceRanch(before.world, now);
    await storeRanch(tx, before, change(world, now));
    await leaveNews(tx, deathNews(deaths));
  });
}

// ───────────────────────── The running ranch ─────────────────────────

/** What the ranch needs of the plaza, which knows who is where. */
export interface RanchCrowd {
  /** Where a character stands on the ranch in metres; null anywhere else. */
  whereIs(characterId: string): RanchPoint | null;
  toRanch(message: RanchMessage): void;
  /** False when that character is not connected. */
  toCharacter(characterId: string, message: RanchMessage): boolean;
  anyone(): boolean;
}

export interface RanchRequest {
  playId: string;
  /** Client-chosen UUID; a repeat answers with the first result and changes nothing. */
  actionId: string;
}

/** The part of a character the ranch changes, as numbers to add. */
export interface RanchReply {
  version: number;
  gain: RanchGain;
  harvest?: RanchHarvestResult;
  /** Portions that went into the trough, and what is left in the sack. */
  added?: number;
  left?: number;
  animalId?: string;
}

const refuse = (message: string) => new ApiError(409, 'ranch_refused', message);
const invalid = () => new ApiError(400, 'invalid_request', '입력 내용을 확인해 주세요.');
const near = (a: RanchPoint, b: RanchPoint, reach: number) => Math.hypot(a.x - b.x, a.z - b.z) <= reach + RANCH_REACH.serverSlack;

interface Outcome {
  world: RanchWorld;
  gain: RanchGain;
  reply?: Omit<RanchReply, 'version' | 'gain'>;
  gone?: Record<string, RanchGone>;
  news?: Map<string, RanchNews[]>;
  retired?: RanchAnimal;
  /** Portions poured; they earn EXP by the sack. */
  poured?: number;
}

export function createRanch(db: Database, crowd: RanchCrowd, now: () => number = Date.now) {
  let stored: Stored | undefined;
  const anchors = new Map<string, RanchAnchor>();
  const holds = new Map<string, RanchHold & { startedAt: number; harvests: number; wish?: 0 | 1 }>();
  /** Who started cheese or butter at the dairy bench, and when. */
  const crafting = new Map<string, Crafting>();
  const sacks = new Map<string, RanchSack>();
  const gatheredAt = new Map<string, number>();
  /** Animals called while someone was busy with them. */
  const calledLater: { at: number; animalId: string; spot: RanchPoint }[] = [];
  const alerted = new Set<string>();
  let lastTick = 0;
  let lastWatch = now();
  let queue: Promise<unknown> = Promise.resolve();

  /** One write at a time, so what is in memory is never older than what the next write starts from. */
  function serial<T>(run: () => Promise<T>): Promise<T> {
    const next = queue.then(run);
    queue = next.catch(() => {});
    return next;
  }

  const clock = () => (stored ? ranchClock(stored.world, now()) : now());
  const dressed = (a: RanchAnimal): RanchAnimal => (anchors.has(a.id) ? { ...a, anchor: anchors.get(a.id) } : a);
  /** The ranch as it is right now; not stored. */
  const present = () => (stored ? advanceRanch(stored.world, now()).world : emptyRanch(now()));
  const publicHold = ({ startedAt: _s, harvests: _h, wish: _w, ...hold }: RanchHold & { startedAt: number; harvests: number; wish?: 0 | 1 }): RanchHold => hold;
  /** Still taken a moment after it is over: the page's request that finishes it is on its way. A pat has none. */
  const holdOf = (animalId: string) => {
    const hold = holds.get(animalId);
    return hold && hold.until + (hold.act === 'pet' ? 0 : HOLD_GRACE_MS) > now() ? hold : undefined;
  };
  type Held = NonNullable<ReturnType<typeof holdOf>>;
  /** Only the hold that was used up: a repeated request must not take the animal out of somebody else's hands. */
  const letGo = (used: Held | undefined) => {
    if (!used || holds.get(used.animalId) !== used) return;
    holds.delete(used.animalId);
    release([used]);
  };

  function stateMessage(): RanchMessage {
    const world = present();
    return {
      type: 'ranch_state', now: now(), world: { ...world, animals: world.animals.map(dressed) },
      holds: [...holds.values()].filter((h) => h.until > now()).map(publicHold), sacks: [...sacks.values()],
    };
  }

  /** Takes over what was stored and tells the pages in the ranch what is different. */
  function publish(next: Stored, reread: boolean, gone: Record<string, RanchGone> = {}) {
    const before = stored;
    stored = next;
    const alive = new Set(next.world.animals.map((a) => a.id));
    for (const id of [...anchors.keys(), ...holds.keys()]) {
      if (alive.has(id)) continue;
      anchors.delete(id);
      holds.delete(id);
    }
    if (!before || reread) return crowd.toRanch(stateMessage());
    const old = new Map(before.world.animals.map((a) => [a.id, a]));
    const { at, pausedAt, food, animals } = next.world;
    crowd.toRanch({
      type: 'ranch_change', now: now(), at, pausedAt, food,
      animals: animals.filter((a) => old.get(a.id) !== a).map(dressed),
      gone: before.world.animals.filter((a) => !alive.has(a.id)).map(({ id }) => ({ id, why: gone[id] ?? 'dead' })),
    });
  }

  function tellDeaths(deaths: readonly RanchDeath[]) {
    for (const { animal: a } of deaths) crowd.toCharacter(a.ownerId, { type: 'ranch_alert', kind: 'dead', name: a.name, species: a.species });
  }

  /** Stores the ranch as it is now when something died, so its owner reads about it later. */
  const settle = () => serial(async () => {
    const result = await db.transaction(async (tx) => {
      const before = await lockRanch(tx, now(), stored);
      const { world, deaths } = advanceRanch(before.world, now());
      if (!deaths.length) return { next: { version: before.version, world: before.world }, reread: before.reread, deaths };
      const next = await storeRanch(tx, before, world);
      await leaveNews(tx, deathNews(deaths));
      return { next, reread: before.reread, deaths };
    });
    if (result.reread || result.deaths.length) publish(result.next, result.reread);
    tellDeaths(result.deaths);
  });

  /**
   * One stored action: the character first, then the ranch, worked out up to this moment before the action counts.
   * Gold, EXP, material and the ranch are written together.
   */
  function act(token: string | undefined, req: RanchRequest, action: string, run: (world: RanchWorld, me: LifeCharacter, at: RanchPoint) => Outcome): Promise<RanchReply> {
    return serial(async () => {
      const result = await withActiveLife(db, token, req.playId, async (tx, me, change) => {
        const [seen] = await tx.select({ response: farmActions.response }).from(farmActions)
          .where(and(eq(farmActions.characterId, me.id), eq(farmActions.actionId, req.actionId)));
        const replay = await lifeCommand(tx, me.id, action, req);
        if (seen && replay) return { reply: { ...(seen.response as RanchReply), version: me.version } };
        if (seen || replay) throw refuse('요청을 다시 시작해 주세요.');
        const spot = crowd.whereIs(me.id);
        if (!spot) throw refuse('목장 안에서만 할 수 있어요.');
        const before = await lockRanch(tx, now(), stored);
        if (before.world.pausedAt !== null) throw refuse('목장이 점검 중이에요. 그동안 동물들은 배고파지지 않아요.');
        const { world, deaths } = advanceRanch(before.world, now());
        const out = run(world, me, spot);
        const next = await storeRanch(tx, before, { ...out.world, animals: out.world.animals.map(withoutAnchor) });
        const news = deathNews(deaths);
        for (const [id, list] of out.news ?? []) news.set(id, [...(news.get(id) ?? []), ...list]);
        await leaveNews(tx, news);
        if (out.retired) await keepRecord(tx, me.id, out.retired);
        const gain: RanchGain = out.poured ? { ...out.gain, exp: await countPoured(tx, me.id, out.poured) } : out.gain;
        const { gold = 0, exp = 0 } = gain;
        const materials = Object.entries(ranchGainMaterials(gain)).filter(([, n]) => n) as [LifeMaterialId, number][];
        let version = me.version;
        if (gold || exp || materials.length) {
          const life = normalizeLifeProfile(me.life);
          version = await change({
            ...(gold && { gold: me.gold + gold }),
            ...(exp && { lifeLicenses: gainLicenseExp(getLifeLicenses(life), 'ranching', exp).licenses }),
            ...(materials.length && { lifeMaterials: materials.reduce((have, [id, n]) => withMaterial(have, id, n), life.lifeMaterials ?? {}) }),
          });
        }
        const reply: RanchReply = { version, gain, ...out.reply };
        await tx.insert(farmActions).values({ characterId: me.id, actionId: req.actionId, response: reply });
        return { reply, done: { next, reread: before.reread, out, deaths } };
      });
      if (result.done) {
        const { next, reread, out, deaths } = result.done;
        for (const a of out.world.animals) if (a.anchor) anchors.set(a.id, a.anchor);
        publish(next, reread, out.gone);
        tellDeaths(deaths);
      }
      return result.reply;
    });
  }

  const own = (world: RanchWorld, me: LifeCharacter, animalId: string) => {
    const a = world.animals.find((o) => o.id === animalId);
    if (!a) throw refuse('그 동물은 이제 목장에 없어요.');
    if (a.ownerId !== me.id) throw refuse('내 동물이 아니에요.');
    return a;
  };
  const atKeeper = (at: RanchPoint) => {
    if (!near(at, RANCH_AREA.keeper, RANCH_REACH.keeper)) throw refuse('목장지기 하루 앞에서 해 주세요.');
  };
  const have = (me: LifeCharacter, id: LifeMaterialId) => me.life.lifeMaterials?.[id] ?? 0;
  /** The hold a page finishes, held long enough and by the one who asks. */
  function finished(me: LifeCharacter, animalId: string, act: 'care' | 'harvest') {
    const hold = holdOf(animalId);
    if (!hold || hold.by !== me.id || hold.act !== act) throw refuse('동물 곁에서 다시 해 주세요.');
    const least = act === 'care' && hold.care === 'pet' ? WISHED_PAT_MIN_MS : ranchHoldMs(hold) * 0.8;
    if (now() - hold.startedAt < least) throw refuse('조금만 더 해 주세요.');
    return hold;
  }

  return {
    async load() {
      await settle();
    },
    settle,
    /** Reads the ranch again after something outside the actions changed it (a deleted or blocked character). */
    async reload() {
      stored = undefined;
      await settle();
    },
    stateMessage,

    buy: (token: string | undefined, req: RanchRequest & { species: string; name: string; expectedPrice: number }, id: string) =>
      act(token, req, 'ranch/buy', (world, me, at) => {
        atKeeper(at);
        if (!isRanchSpeciesId(req.species)) throw invalid();
        const name = normalizeRanchName(req.name);
        if (!name) throw new ApiError(400, 'invalid_name', '이름은 한글·영문·숫자 1~8자로 정해 주세요.');
        const kind = RANCH_SPECIES[req.species];
        if (req.expectedPrice !== kind.price) throw new ApiError(409, 'price_changed', '가격이 바뀌었어요. 다시 확인해 주세요.');
        const why = ranchBuyRefusal(world, me.id);
        if (why) throw refuse(why);
        if (me.gold < kind.price) throw refuse('골드가 부족해요.');
        const animal = newRanchAnimal(world, { id, ownerId: me.id, ownerName: me.nickname, species: kind.id, name }, RANCH_AREA.gate);
        return { world: { ...world, animals: [...world.animals, animal] }, gain: { gold: -kind.price }, reply: { animalId: id } };
      }),

    /** Empties the sack on the player's shoulder into its trough. */
    async feed(token: string | undefined, req: RanchRequest & { feed: string }) {
      let used: { by: string; left: number } | undefined;
      const reply = await act(token, req, 'ranch/feed', (world, me, at) => {
        if (!isRanchFeedId(req.feed)) throw invalid();
        const sack = sacks.get(me.id);
        if (!sack || sack.feed !== req.feed) throw refuse(`창고에서 ${RANCH_FEEDS[req.feed].name} 자루를 먼저 들어 주세요.`);
        if (!near(at, RANCH_AREA.troughs[req.feed], RANCH_REACH.trough)) throw refuse('먹이통에 더 가까이 가 주세요.');
        // Where the animals were put decides how far they walk to eat. Those that do not eat stay the stored objects.
        const seen = world.animals.map(dressed);
        // Animals in somebody's hands eat where they stand instead of walking off.
        const held = new Set([...holds.values()].filter((h) => h.until > now()).map((h) => h.animalId));
        const { world: fed, added } = pourFeed({ ...world, animals: seen }, req.feed, sack.left, RANCH_AREA, held);
        if (!added) throw refuse('먹이통이 가득 찼어요.');
        const plain = new Map(seen.map((a, i) => [a, world.animals[i]]));
        used = { by: me.id, left: sack.left - added };
        return { world: { ...fed, animals: fed.animals.map((a) => plain.get(a) ?? a) }, gain: {}, poured: added, reply: { added, left: sack.left - added } };
      });
      const sack = used && sacks.get(used.by);
      if (used && sack) setSack(used.by, used.left > 0 ? { ...sack, left: used.left } : null);
      return reply;
    },

    async care(token: string | undefined, req: RanchRequest & { animalId: string }) {
      let used: Held | undefined;
      let helped: { ownerId: string; name: string; care: 'wash' | 'pet'; by: RanchHelper } | undefined;
      const reply = await act(token, req, 'ranch/care', (world, me) => {
        const hold = (used = finished(me, req.animalId, 'care'));
        const a = world.animals.find((o) => o.id === req.animalId);
        if (!a) throw refuse('그 동물은 이제 목장에 없어요.');
        if (hold.wish === undefined || !hold.care || a.harvests !== hold.harvests || a.cared[hold.wish]) throw refuse('이미 다른 분이 돌봐 줬어요.');
        const by = { id: me.id, name: me.nickname };
        const news = new Map<string, RanchNews[]>();
        if (a.ownerId !== me.id) {
          helped = { ownerId: a.ownerId, name: a.name, care: hold.care, by };
          news.set(a.ownerId, [{ kind: 'help', at: world.at, name: a.name, care: hold.care, by }]);
        }
        return { world: withAnimal(world, careFor(a, hold.wish, by)), gain: { exp: RANCH_CARE_EXP }, news };
      });
      letGo(used);
      if (helped) crowd.toCharacter(helped.ownerId, { type: 'ranch_helped', name: helped.name, care: helped.care, by: helped.by });
      return reply;
    },

    async harvest(token: string | undefined, req: RanchRequest & { animalId: string }) {
      let used: Held | undefined;
      const reply = await act(token, req, 'ranch/harvest', (world, me) => {
        const a = own(world, me, req.animalId);
        used = finished(me, req.animalId, 'harvest');
        if (!ranchReady(a, world.at)) throw refuse('아직 수확할 수 없어요.');
        const kind = RANCH_SPECIES[a.species];
        const amount = ranchYield(a);
        if (have(me, kind.product) + amount > LIFE_MATERIAL_MAX_STACK) throw new ApiError(409, 'inventory_full', '가방에 자리가 없어요. 목장지기에게 팔고 다시 와 주세요.');
        const next = harvestAnimal(a, world.at);
        return {
          world: next ? withAnimal(world, next) : withoutAnimal(world, a.id),
          gain: { exp: kind.harvestExp, material: kind.product, amount },
          reply: { harvest: { amount, fromCare: amount - RANCH_YIELD[0], helpers: [...new Set(a.helpers.map((h) => h.name))], retired: !next } },
          ...(!next && { gone: { [a.id]: 'retired' as const }, retired: a }),
        };
      });
      letGo(used);
      return reply;
    },

    /** Produce and everything the dairy makes (`RANCH_GOODS`). */
    sell: (token: string | undefined, req: RanchRequest & { material: string; amount: number; expectedPrice: number }) =>
      act(token, req, 'ranch/sell', (world, me, at) => {
        atKeeper(at);
        const good = ranchGood(req.material);
        if (!good) throw invalid();
        if (req.expectedPrice !== good.price) throw new ApiError(409, 'price_changed', '가격이 바뀌었어요. 다시 확인해 주세요.');
        if (have(me, good.material) < req.amount) throw refuse('가진 것보다 많이 팔 수는 없어요.');
        return { world, gain: { gold: good.price * req.amount, material: good.material, amount: -req.amount } };
      }),

    /**
     * Finishes cheese or butter at the dairy bench, started there by a `ranch_craft_start` message. One start becomes
     * either: cheese once its time has passed, butter once the longer one has. The server counts turns received at the bench.
     */
    async craft(token: string | undefined, req: RanchRequest & { output: string; stirs?: number }) {
      let done: { by: string; started: Crafting } | undefined;
      const reply = await act(token, req, 'ranch/craft', (world, me, at) => {
        if (!isRanchCraftId(req.output)) throw invalid();
        const recipe = RANCH_CRAFT_RECIPES[req.output];
        if (!near(at, RANCH_AREA.dairy, RANCH_REACH.dairy)) throw refuse('유제품 작업대 앞에서 해 주세요.');
        const started = crafting.get(me.id);
        if (!started) throw refuse('작업대에서 처음부터 다시 해 주세요.');
        const wait = recipe.minCraftMs * RANCH_CRAFT_SLACK - (now() - started.startedAt);
        if (wait > 0) throw refuse(`조금만 더 저어 주세요. ${Math.ceil(wait / 1000)}초 남았어요.`);
        if (started.stirs < recipe.minStirs) throw refuse(`${recipe.minStirs}번은 저어야 해요.`);
        if (have(me, recipe.input) < recipe.inputAmount) throw refuse(`재료(${LIFE_MATERIALS[recipe.input].name})가 부족해요.`);
        if (have(me, recipe.output) + 1 > LIFE_MATERIAL_MAX_STACK) throw new ApiError(409, 'inventory_full', '가방에 자리가 없어요. 목장지기에게 팔고 다시 와 주세요.');
        done = { by: me.id, started };
        return { world, gain: { exp: recipe.exp, materials: { [recipe.input]: -recipe.inputAmount, [recipe.output]: 1 } } };
      });
      if (done && crafting.get(done.by) === done.started) crafting.delete(done.by);
      return reply;
    },

    /** Gives up an animal: no refund, no reward. */
    release: (token: string | undefined, req: RanchRequest & { animalId: string }) =>
      act(token, req, 'ranch/release', (world, me, at) => {
        atKeeper(at);
        const a = own(world, me, req.animalId);
        return { world: withoutAnimal(world, a.id), gain: {}, gone: { [a.id]: 'released' } };
      }),

    async keeper(characterId: string): Promise<RanchKeeperView> {
      if (stored && advanceRanch(stored.world, now()).deaths.length) await settle();
      const [row] = await db.select().from(ranchKeepers).where(eq(ranchKeepers.characterId, characterId));
      return { retired: row?.retired ?? 0, records: row?.records ?? [], news: row?.news ?? [] };
    },

    /** Messages that change nothing stored. */
    onMessage(me: RanchHelper, msg: Record<string, unknown>) {
      const at = crowd.whereIs(me.id);
      if (!at || !stored) return;
      const no = (what: 'hold' | 'sack' | 'gather' | 'craft', message: string) => crowd.toCharacter(me.id, { type: 'ranch_refused', what, message });
      if (stored.world.pausedAt !== null) return no('hold', '목장이 점검 중이에요. 그동안 동물들은 배고파지지 않아요.');
      if (msg.type === 'ranch_sack') {
        if (msg.feed === null) return setSack(me.id, null);
        if (!isRanchFeedId(msg.feed)) return;
        if (!near(at, RANCH_AREA.storage, RANCH_REACH.storage)) return no('sack', '창고 앞에서 들 수 있어요.');
        setSack(me.id, { by: me.id, feed: msg.feed, left: RANCH_SACK_PORTIONS, at: now() });
      } else if (msg.type === 'ranch_hold') {
        // Nothing named: the player stopped before it was done.
        if (msg.animalId === null) dropHolds(me.id);
        else hold(me, at, msg, (message) => no('hold', message));
      } else if (msg.type === 'ranch_gather') {
        gather(me, at, (message) => no('gather', message));
      } else if (msg.type === 'ranch_craft_start') {
        // An `output` sent by an older page is ignored: what the milk becomes is chosen when it is handed in.
        if (!near(at, RANCH_AREA.dairy, RANCH_REACH.dairy)) return no('craft', '유제품 작업대 앞에서 할 수 있어요.');
        crafting.set(me.id, { startedAt: now(), stirs: 0 });
      } else if (msg.type === 'ranch_stir') {
        const started = crafting.get(me.id);
        if (started && near(at, RANCH_AREA.dairy, RANCH_REACH.dairy)) started.stirs++;
      } else if (msg.type === 'ranch_thank' && typeof msg.to === 'string' && msg.to !== me.id) {
        void thank(me, msg.to).catch((err: unknown) => console.error('[ranch] thanks not sent:', (err as Error)?.name));
      }
    },

    /** The player left the ranch or the game: the sack stays behind and the animal is let go. */
    left(characterId: string) {
      setSack(characterId, null);
      dropHolds(characterId);
      crafting.delete(characterId);
    },

    renamed(characterId: string, ownerName: string) {
      if (!stored?.world.animals.some((a) => a.ownerId === characterId && a.ownerName !== ownerName)) return;
      publish({ ...stored, world: { ...stored.world, animals: stored.world.animals.map((a) => (a.ownerId === characterId ? { ...a, ownerName } : a)) } }, false);
    },

    /** Called often by the plaza. Brings called animals over and looks for sick and dead ones. */
    tick() {
      const t = now();
      for (let i = calledLater.length - 1; i >= 0; i--) {
        const { at, animalId, spot } = calledLater[i];
        // Comes as soon as whoever held it is done, at the latest when the hold runs out.
        if (at > t && holdOf(animalId)) continue;
        calledLater.splice(i, 1);
        const a = stored?.world.animals.find((o) => o.id === animalId);
        if (a) place({ [animalId]: gatherAnimal(a, spot, t).anchor! }, true);
      }
      if (t - lastTick < TICK_MS || !stored) return;
      lastTick = t;
      for (const [id, at] of gatheredAt) if (t - at >= RANCH_GATHER_COOLDOWN_MS) gatheredAt.delete(id);
      if (t - lastWatch >= WATCH_MS && crowd.anyone()) {
        lastWatch = t;
        void watch().catch((err: unknown) => console.error('[ranch] not compared:', (err as Error)?.name));
      }
      const { world, deaths } = advanceRanch(stored.world, t);
      if (deaths.length) void settle().catch((err: unknown) => console.error('[ranch] not stored:', (err as Error)?.name));
      const sick = world.animals.filter((a) => ranchMood(a, world.at) === 'sick');
      const keys = new Set(sick.map((a) => `${a.id}:${a.meals}`));
      for (const key of alerted) if (!keys.has(key)) alerted.delete(key);
      for (const a of sick) {
        const key = `${a.id}:${a.meals}`;
        if (alerted.has(key)) continue;
        // Somebody who is away is told as soon as they are back.
        const leftSec = Math.ceil((a.fullUntil + RANCH_DEATH_MS - world.at) / 1000);
        if (crowd.toCharacter(a.ownerId, { type: 'ranch_alert', kind: 'sick', name: a.name, species: a.species, leftSec })) alerted.add(key);
      }
    },
  };

  /** Takes over what another process wrote: a blocked player's animals, or the ranch stopped by the operator. */
  async function watch() {
    const [row] = await db.select({ version: ranchWorld.version }).from(ranchWorld).where(eq(ranchWorld.id, WORLD_ROW));
    if (row && row.version !== stored?.version) await settle();
  }

  /** Only to somebody who really helped, and the sender hears whether it arrived. */
  async function thank(me: RanchHelper, to: string) {
    const [row] = await db.select({ news: ranchKeepers.news }).from(ranchKeepers).where(eq(ranchKeepers.characterId, me.id));
    const ok = (row?.news.some((n) => n.kind === 'help' && n.by.id === to) ?? false) && crowd.toCharacter(to, { type: 'ranch_thanked', by: me.name });
    crowd.toCharacter(me.id, { type: 'ranch_thank_result', to, ok });
  }

  /** Lets go of everything this character holds; the animals walk on from where they stand at once. */
  function dropHolds(characterId: string) {
    const freed: Held[] = [];
    for (const [id, h] of holds) {
      if (h.by !== characterId) continue;
      holds.delete(id);
      freed.push(h);
    }
    release(freed);
  }

  /**
   * Holds that ended early: pages hear that they are over, and the animals walk on now instead of standing out the
   * rest of them.
   */
  function release(ended: readonly Held[]) {
    const t = clock();
    const moved: Record<string, RanchAnchor> = {};
    for (const h of ended) {
      if (h.until > now()) crowd.toRanch({ type: 'ranch_hold', now: now(), hold: { ...publicHold(h), until: now() } });
      const put = anchors.get(h.animalId);
      const a = put && put.until > t ? stored?.world.animals.find((o) => o.id === h.animalId) : undefined;
      if (a) moved[h.animalId] = releaseAnimal(RANCH_AREA, dressed(a), t).anchor!;
    }
    if (Object.keys(moved).length) place(moved);
  }

  function setSack(characterId: string, sack: RanchSack | null) {
    if (!sack && !sacks.has(characterId)) return;
    if (sack) sacks.set(characterId, sack);
    else sacks.delete(characterId);
    crowd.toRanch({ type: 'ranch_sack', now: now(), by: characterId, sack });
  }

  function place(moved: Record<string, RanchAnchor>, gathered = false) {
    for (const [id, anchor] of Object.entries(moved)) anchors.set(id, anchor);
    crowd.toRanch({ type: 'ranch_anchor', now: now(), anchors: moved, ...(gathered && { gathered }) });
  }

  function hold(me: RanchHelper, at: RanchPoint, msg: Record<string, unknown>, no: (message: string) => void) {
    const { animalId, act } = msg;
    if (typeof animalId !== 'string' || (act !== 'care' && act !== 'pet' && act !== 'harvest')) return;
    const world = present();
    const found = world.animals.find((a) => a.id === animalId);
    if (!found) return no('그 동물은 이제 목장에 없어요.');
    const a = dressed(found);
    const t = clock();
    const other = holdOf(animalId);
    // A pat for its own sake gives way to a wish or a harvest, so nobody keeps an animal from those.
    if (other && other.by !== me.id && !(other.act === 'pet' && act !== 'pet')) return no('다른 분이 돌보고 있어요.');
    if (!near(at, ranchWhere(RANCH_AREA, a, t), RANCH_REACH.animal)) return no('동물에게 더 가까이 가 주세요.');
    const wish = ranchBubble(a, t);
    if (act === 'care' && !wish) return no('지금은 바라는 게 없어요.');
    if (act === 'harvest' && (a.ownerId !== me.id || !ranchReady(a, t))) return no(a.ownerId === me.id ? '아직 수확할 수 없어요.' : '수확은 주인만 할 수 있어요.');
    // One animal at a time, so nobody can keep the whole herd standing.
    dropHolds(me.id);
    const care: Pick<Held, 'care' | 'wish'> = act === 'care' && wish ? { care: wish.kind, wish: wish.n } : {};
    const ms = ranchHoldMs({ act, ...care });
    const held: Held = { animalId, by: me.id, act, ...care, until: now() + ms, startedAt: now(), harvests: a.harvests };
    holds.set(animalId, held);
    place({ [animalId]: holdAnimal(RANCH_AREA, a, t, ms + 1_000).anchor! });
    crowd.toRanch({ type: 'ranch_hold', now: now(), hold: publicHold(held) });
  }

  /** The gather button: only inside the fence, only one's own animals. Nothing about hunger or growth changes. */
  function gather(me: RanchHelper, at: RanchPoint, no: (message: string) => void) {
    if (!inRanchPen(RANCH_AREA, at)) return no('울타리 안에서만 부를 수 있어요.');
    if (now() - (gatheredAt.get(me.id) ?? -Infinity) < RANCH_GATHER_COOLDOWN_MS) return no('잠시 뒤에 다시 부를 수 있어요.');
    const mine = present().animals.filter((a) => a.ownerId === me.id);
    if (!mine.length) return no('부를 동물이 없어요.');
    gatheredAt.set(me.id, now());
    const spots = gatherSpots(RANCH_AREA, at, mine.length);
    const moved: Record<string, RanchAnchor> = {};
    mine.forEach((a, i) => {
      const spot = spots[i] ?? at;
      const busy = holds.get(a.id);
      if (busy && busy.until > now()) calledLater.push({ at: busy.until + 200, animalId: a.id, spot });
      else moved[a.id] = gatherAnimal(a, spot, clock()).anchor!;
    });
    if (Object.keys(moved).length) place(moved, true);
  }
}

export type Ranch = ReturnType<typeof createRanch>;

function withMaterial(have: Record<string, number>, id: LifeMaterialId, add: number): Record<string, number> {
  const next = { ...have, [id]: (have[id] ?? 0) + add };
  if (next[id] <= 0) delete next[id];
  return next;
}

async function keepRecord(tx: Tx, characterId: string, a: RanchAnimal): Promise<void> {
  const [row] = await tx.select({ retired: ranchKeepers.retired, records: ranchKeepers.records }).from(ranchKeepers).where(eq(ranchKeepers.characterId, characterId));
  const records = [...(row?.records ?? []), { name: a.name, species: a.species, at: Date.now() }].slice(-RANCH_RECORDS_MAX);
  const retired = (row?.retired ?? 0) + 1;
  await tx.insert(ranchKeepers).values({ characterId, retired, records }).onConflictDoUpdate({ target: ranchKeepers.characterId, set: { retired, records } });
}
