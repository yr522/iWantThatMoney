import { lifeCommand } from './economy.js';
import { randomUUID } from 'node:crypto';
import { and, count, eq, gte, isNotNull, isNull, lt, sql } from 'drizzle-orm';
import {
  FARM_CROPS, FARM_HELPER_WATER_EXP, FARM_MAX_PLOTS_PER_PLAYER, FARM_PLOT_PRICES, FARM_TILES_PER_PLOT, FARM_TILL_HITS_REQUIRED,
  FARM_TOTAL_WORLD_PLOTS, FARM_WATER_CAN_CAPACITY,
  LIFE_MATERIAL_MAX_STACK, computeFarmHarvestExp, computeFarmHarvestYield, evaluateFarmTileState, evaluatePlotAbandonment,
  farmingBonusHarvestAmount, farmingBonusHarvestChance, farmingSeedPrice, farmingTillUpgradeMult,
  gainLicenseExp, getLifeLicenses, isFarmCropId, normalizeLifeProfile, rollTileGradeUpgrade,
  type FarmCropDef, type FarmCropId, type FarmTileState, type FarmWarning,
} from '@moratorium/shared';
import { ApiError, type Character, type Tx } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characters, farmActions, farmPlots, farmTiles, letters, type StoredProfile } from './db/schema.js';
import { KeyedLimiter } from './rateLimit.js';

type TileRow = typeof farmTiles.$inferSelect;
type PlotRow = typeof farmPlots.$inferSelect;

export interface FarmTileView extends FarmTileState {
  tileIndex: number;
  grade: number;
  cropId: string | null;
  /** Only sent for the viewer's own plots. */
  failCount?: number;
}

export interface FarmPlotView {
  plotIndex: number;
  /** Never the raw character id. */
  ownerNickname: string | null;
  isMine: boolean;
  tiles: FarmTileView[];
}

export interface FarmStateView {
  serverNow: number;
  myPlotCount: number;
  /** Price of the next plot this player may buy; null at the cap. */
  nextPlotPrice: number | null;
  /** The viewer's watering can: waterings left and the most it holds. */
  waterLeft: number;
  waterCap: number;
  plots: FarmPlotView[];
}

/** What a harvest actually paid (docs/31): `amount` includes `bonus`, which is above 0 only on a bountiful harvest. */
export interface FarmHarvestResult {
  amount: number;
  bonus: number;
  exp: number;
}

export interface FarmActionResult {
  character: Character;
  /** Set by `harvest`. */
  harvest?: FarmHarvestResult;
  /** Not set by `well`, which touches no plot. */
  plot?: FarmPlotView;
  /** Set by `water` and `well`: waterings left in the can. */
  waterLeft?: number;
  /** Set by `till`: where this hit left the tile. */
  tillResult?: { tillProgress: number; completed: boolean; upgraded: boolean; newGrade: number };
  /** Neighbour watering: Life EXP granted (0 when the rate limit ate it). */
  helperExp?: number;
  /** Set by `buy` so the client can fix its price display at once. */
  myPlotCount?: number;
  nextPlotPrice?: number | null;
}

export interface FarmRequest {
  playId: string;
  plotIndex: number;
  tileIndex?: number;
  cropId?: string;
  /** Client-chosen UUID; a repeat answers with the first result and changes nothing. */
  actionId: string;
  /** `buy` only: the price the player saw. */
  expectedPrice?: number;
}

/** Runs a write once per (character, actionId); a repeat returns the stored answer untouched. */
function playOnce(
  db: Database, token: string | undefined, req: FarmRequest, action: string, run: (tx: Tx, me: Character) => Promise<FarmActionResult>,
): Promise<FarmActionResult> {
  return withActivePlay(db, token, req.playId, async (tx, me) => {
    const [seen] = await tx
      .select({ response: farmActions.response })
      .from(farmActions)
      .where(and(eq(farmActions.characterId, me.id), eq(farmActions.actionId, req.actionId)));
    const replay = await lifeCommand(tx, me.id, action, req);
    if (seen && replay) return { ...(seen.response as FarmActionResult), character: me };
    if (seen || replay) throw new ApiError(409, 'action_conflict', '요청을 다시 시작해 주세요.');
    const out = await run(tx, me);
    const { character: _character, ...response } = out;
    await tx.insert(farmActions).values({ characterId: me.id, actionId: req.actionId, response });
    return out;
  });
}

const tileInput = (t: TileRow) => ({
  tilled: t.tilled, tillProgress: t.tillProgress, cropId: t.cropId, plantedAt: t.plantedAt?.getTime() ?? null, lastWateredAt: t.lastWateredAt?.getTime() ?? null, waterCount: t.waterCount,
});

function tileView(t: TileRow, now: number, withFails: boolean): FarmTileView {
  const view: FarmTileView = { tileIndex: t.tileIndex, grade: t.grade, cropId: t.cropId, ...evaluateFarmTileState(tileInput(t), now) };
  if (withFails) view.failCount = t.failCount;
  return view;
}

/** Creates every plot (FARM_TOTAL_WORLD_PLOTS) with FARM_TILES_PER_PLOT tiles each; plots added later are filled in on the next start. Safe to call on every start and from several servers. */
export async function ensureFarmPlotsInitialized(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(720_502)`);
    const plots = Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, (_, plotIndex) => ({ plotIndex }));
    await tx.insert(farmPlots).values(plots).onConflictDoNothing();
    const tiles = plots.flatMap(({ plotIndex }) => Array.from({ length: FARM_TILES_PER_PLOT }, (_, tileIndex) => ({ plotIndex, tileIndex })));
    await tx.insert(farmTiles).values(tiles).onConflictDoNothing();
  });
}

async function loadPlotView(db: Database | Tx, plotIndex: number, viewerId: string, now: number): Promise<FarmPlotView> {
  const [row] = await db
    .select({ plot: farmPlots, nickname: characters.nickname })
    .from(farmPlots)
    .leftJoin(characters, eq(characters.id, farmPlots.ownerId))
    .where(eq(farmPlots.plotIndex, plotIndex));
  if (!row) throw new ApiError(404, 'no_plot', '그런 농장 부지는 없습니다.');
  const tiles = await db.select().from(farmTiles).where(eq(farmTiles.plotIndex, plotIndex)).orderBy(farmTiles.tileIndex);
  const isMine = row.plot.ownerId === viewerId;
  return { plotIndex, ownerNickname: row.nickname, isMine, tiles: tiles.map((t) => tileView(t, now, isMine)) };
}

export async function getFarmState(db: Database, viewerId: string, now = Date.now()): Promise<FarmStateView> {
  // One snapshot, so plots and tiles can never disagree with each other.
  const { plotRows, tileRows, waterLeft } = await db.transaction(
    async (tx) => {
      const plotRows = await tx
        .select({ plot: farmPlots, nickname: characters.nickname })
        .from(farmPlots)
        .leftJoin(characters, eq(characters.id, farmPlots.ownerId))
        .orderBy(farmPlots.plotIndex);
      const tileRows = await tx.select().from(farmTiles).orderBy(farmTiles.plotIndex, farmTiles.tileIndex);
      const [me] = await tx.select({ farmWater: characters.farmWater }).from(characters).where(eq(characters.id, viewerId));
      return { plotRows, tileRows, waterLeft: me?.farmWater ?? 0 };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
  const byPlot = new Map<number, TileRow[]>();
  for (const t of tileRows) byPlot.set(t.plotIndex, [...(byPlot.get(t.plotIndex) ?? []), t]);
  // A plot row beyond the layout (e.g. left by a newer build) has no place on the map, so it is never sent.
  const plots = plotRows.filter(({ plot }) => plot.plotIndex < FARM_TOTAL_WORLD_PLOTS).map(({ plot, nickname }): FarmPlotView => {
    const isMine = plot.ownerId === viewerId;
    return { plotIndex: plot.plotIndex, ownerNickname: nickname, isMine, tiles: (byPlot.get(plot.plotIndex) ?? []).map((t) => tileView(t, now, isMine)) };
  });
  const myPlotCount = plots.filter((p) => p.isMine).length;
  return { serverNow: now, myPlotCount, nextPlotPrice: myPlotCount < FARM_MAX_PLOTS_PER_PLAYER ? FARM_PLOT_PRICES[myPlotCount] : null, waterLeft, waterCap: FARM_WATER_CAN_CAPACITY, plots };
}

/** Replaces the stored profile. Clearing `lastSaveId` makes an older client save a conflict, as mail does. */
async function storeProfile(tx: Tx, current: Character, profile: StoredProfile): Promise<Character> {
  const [saved] = await tx
    .update(characters)
    .set({ profile, version: current.version + 1, lastSaveId: null, updatedAt: sql`now()`, lastSeenAt: sql`now()` })
    .where(eq(characters.id, current.id))
    .returning();
  return saved;
}

const gone = () => new ApiError(409, 'farm_changed', '그 사이 밭 상태가 바뀌었어요. 다시 확인해 주세요.');
const badState = (msg: string) => new ApiError(400, 'farm_bad_state', msg);

async function loadTile(tx: Tx, plotIndex: number, tileIndex: number | undefined): Promise<TileRow> {
  if (tileIndex === undefined) throw new ApiError(400, 'invalid_request', '입력 내용을 확인해 주세요.');
  const [tile] = await tx.select().from(farmTiles).where(and(eq(farmTiles.plotIndex, plotIndex), eq(farmTiles.tileIndex, tileIndex)));
  if (!tile) throw new ApiError(404, 'no_plot', '그런 밭은 없습니다.');
  return tile;
}

/** The tile row must still look like the one that was read, else another request changed it first. */
const sameTile = (t: TileRow) =>
  and(
    eq(farmTiles.plotIndex, t.plotIndex), eq(farmTiles.tileIndex, t.tileIndex),
    eq(farmTiles.tilled, t.tilled), eq(farmTiles.tillProgress, t.tillProgress), eq(farmTiles.waterCount, t.waterCount),
    t.cropId === null ? isNull(farmTiles.cropId) : eq(farmTiles.cropId, t.cropId),
    t.plantedAt === null ? isNull(farmTiles.plantedAt) : eq(farmTiles.plantedAt, t.plantedAt),
  );

/**
 * Owner actions first touch the plot row: it proves ownership, refreshes `lastOwnerActionAt`, clears the abandonment
 * warnings and takes the row lock, so a sweep running at the same moment either sees the fresh time or runs first.
 */
async function touchOwnPlot(tx: Tx, plotIndex: number, ownerId: string, now: number): Promise<void> {
  const touched = await tx
    .update(farmPlots)
    .set({ lastOwnerActionAt: new Date(now), warn3SentAt: null, warn1SentAt: null })
    .where(and(eq(farmPlots.plotIndex, plotIndex), eq(farmPlots.ownerId, ownerId)))
    .returning({ plotIndex: farmPlots.plotIndex });
  if (!touched.length) throw new ApiError(403, 'not_owner', '내 농장 부지가 아닙니다.');
}

const resetTiles = (tx: Tx, plotIndex: number) =>
  tx.update(farmTiles)
    .set({ tilled: false, tillProgress: 0, grade: 0, failCount: 0, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 })
    .where(eq(farmTiles.plotIndex, plotIndex));

/** Gives back every plot of a character that is being deleted. */
export async function releasePlots(tx: Tx, ownerId: string): Promise<void> {
  const freed = await tx
    .update(farmPlots)
    .set({ ownerId: null, purchasedAt: null, lastOwnerActionAt: null, warn3SentAt: null, warn1SentAt: null })
    .where(eq(farmPlots.ownerId, ownerId))
    .returning({ plotIndex: farmPlots.plotIndex });
  for (const { plotIndex } of freed) await resetTiles(tx, plotIndex);
}

/** The farming licence level of a stored profile (old shared-level profiles included). */
const farmingLevelOf = (profile: StoredProfile) => getLifeLicenses(normalizeLifeProfile(profile)).farming.level;

export function createFarm(options: { rng?: () => number } = {}) {
  const rng = options.rng ?? Math.random;
  /** Helper EXP: a burst of 20 waterings, then one per 30 s. Waterings beyond that still work but give no EXP. */
  const helperExpLimiter = new KeyedLimiter(1 / 30, 20);

  return {
    async buy(db: Database, token: string | undefined, req: FarmRequest, now = Date.now()): Promise<FarmActionResult> {
      return playOnce(db, token, req, 'farm/buy', async (tx, me) => {
        // The character row is locked: a second buy by the same player waits here and then sees the new count.
        const [{ owned }] = await tx.select({ owned: count() }).from(farmPlots).where(eq(farmPlots.ownerId, me.id));
        if (owned >= FARM_MAX_PLOTS_PER_PLAYER) throw badState(`농장 부지는 최대 ${FARM_MAX_PLOTS_PER_PLAYER}곳까지 살 수 있어요.`);
        const price = FARM_PLOT_PRICES[owned];
        if (typeof req.expectedPrice !== 'number' || !Number.isInteger(req.expectedPrice) || req.expectedPrice < 0) {
          throw new ApiError(400, 'invalid_request', '부지 가격을 확인해 주세요.');
        }
        if (req.expectedPrice !== price) throw new ApiError(409, 'price_changed', '부지 가격이 바뀌었어요. 다시 확인해 주세요.');
        if ((me.profile.gold ?? 0) < price) throw badState('골드가 부족합니다.');
        const claimed = await tx
          .update(farmPlots)
          .set({ ownerId: me.id, purchasedAt: new Date(now), lastOwnerActionAt: new Date(now), warn3SentAt: null, warn1SentAt: null })
          .where(and(eq(farmPlots.plotIndex, req.plotIndex), isNull(farmPlots.ownerId)))
          .returning({ plotIndex: farmPlots.plotIndex });
        if (!claimed.length) throw new ApiError(409, 'plot_taken', '이미 다른 분이 산 부지입니다.');
        await resetTiles(tx, req.plotIndex);
        const character = await storeProfile(tx, me, { ...me.profile, gold: me.profile.gold - price });
        const myPlotCount = owned + 1;
        return {
          character,
          plot: await loadPlotView(tx, req.plotIndex, me.id, now),
          myPlotCount,
          nextPlotPrice: myPlotCount < FARM_MAX_PLOTS_PER_PLAYER ? FARM_PLOT_PRICES[myPlotCount] : null,
        };
      });
    },

    async till(db: Database, token: string | undefined, req: FarmRequest, now = Date.now()): Promise<FarmActionResult> {
      return playOnce(db, token, req, 'farm/till', async (tx, me) => {
        await touchOwnPlot(tx, req.plotIndex, me.id, now);
        const tile = await loadTile(tx, req.plotIndex, req.tileIndex);
        const status = evaluateFarmTileState(tileInput(tile), now).status;
        if (status !== 'untilled' && status !== 'withered') throw badState('이미 갈아 둔 밭이에요.');
        // A withered tile is broken up again from the start; its dead crop is cleared below.
        const prevProgress = status === 'withered' ? 0 : tile.tillProgress;
        const nextProgress = Math.min(FARM_TILL_HITS_REQUIRED, prevProgress + 1);
        const completed = nextProgress >= FARM_TILL_HITS_REQUIRED;
        // Every hit rolls the grade, so one tile gets FARM_TILL_HITS_REQUIRED rolls.
        const roll = rollTileGradeUpgrade(tile.grade, tile.failCount, rng, farmingTillUpgradeMult(farmingLevelOf(me.profile)));
        const done = await tx
          .update(farmTiles)
          .set({ tilled: completed, tillProgress: nextProgress, grade: roll.grade, failCount: roll.failCount, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 })
          .where(sameTile(tile))
          .returning({ tileIndex: farmTiles.tileIndex });
        if (!done.length) throw gone();
        return {
          character: me,
          plot: await loadPlotView(tx, req.plotIndex, me.id, now),
          tillResult: { tillProgress: nextProgress, completed, upgraded: roll.upgraded, newGrade: roll.grade },
        };
      });
    },

    async plant(db: Database, token: string | undefined, req: FarmRequest, now = Date.now()): Promise<FarmActionResult> {
      return playOnce(db, token, req, 'farm/plant', async (tx, me) => {
        if (!isFarmCropId(req.cropId)) throw new ApiError(400, 'invalid_request', '심을 수 없는 작물입니다.');
        const crop = FARM_CROPS[req.cropId as FarmCropId];
        if ((crop as FarmCropDef).disabled) throw badState('지금은 심을 수 없는 작물이에요.');
        await touchOwnPlot(tx, req.plotIndex, me.id, now);
        const tile = await loadTile(tx, req.plotIndex, req.tileIndex);
        if (evaluateFarmTileState(tileInput(tile), now).status !== 'tilled') throw badState('먼저 밭을 갈아야 해요.');
        const price = farmingSeedPrice(crop.id, farmingLevelOf(me.profile));
        if ((me.profile.gold ?? 0) < price) throw badState('골드가 부족합니다.');
        const done = await tx
          .update(farmTiles)
          .set({ cropId: crop.id, plantedAt: new Date(now), lastWateredAt: null, waterCount: 0 })
          .where(sameTile(tile))
          .returning({ tileIndex: farmTiles.tileIndex });
        if (!done.length) throw gone();
        const character = await storeProfile(tx, me, { ...me.profile, gold: me.profile.gold - price });
        return { character, plot: await loadPlotView(tx, req.plotIndex, me.id, now) };
      });
    },

    /** The owner or any neighbour may water a crop, but only while it is thirsty. A neighbour never counts as owner activity. */
    async water(db: Database, token: string | undefined, req: FarmRequest, now = Date.now()): Promise<FarmActionResult> {
      return playOnce(db, token, req, 'farm/water', async (tx, me) => {
        if (me.farmWater <= 0) throw badState('물뿌리개가 비었어요. 농장 중앙 우물에서 물을 길어 와 주세요.');
        const [plot] = await tx.select().from(farmPlots).where(eq(farmPlots.plotIndex, req.plotIndex));
        if (!plot) throw new ApiError(404, 'no_plot', '그런 농장 부지는 없습니다.');
        if (!plot.ownerId) throw badState('주인이 없는 부지예요.');
        const mine = plot.ownerId === me.id;
        if (mine) await touchOwnPlot(tx, req.plotIndex, me.id, now);
        const tile = await loadTile(tx, req.plotIndex, req.tileIndex);
        if (evaluateFarmTileState(tileInput(tile), now).status !== 'needs_water') throw badState('지금은 물이 필요하지 않아요.');
        const done = await tx
          .update(farmTiles)
          .set({ lastWateredAt: new Date(now), waterCount: tile.waterCount + 1 })
          .where(sameTile(tile))
          .returning({ tileIndex: farmTiles.tileIndex });
        if (!done.length) throw gone();
        // The character row is locked, so this only fails if the can really is empty. Done before storeProfile, which
        // returns the whole row and so carries the new water count.
        const [spent] = await tx
          .update(characters)
          .set({ farmWater: sql`${characters.farmWater} - 1` })
          .where(and(eq(characters.id, me.id), gte(characters.farmWater, 1)))
          .returning();
        if (!spent) throw badState('물뿌리개가 비었어요. 농장 중앙 우물에서 물을 길어 와 주세요.');
        let character: Character = spent;
        let helperExp = 0;
        if (!mine && helperExpLimiter.take(me.id, now)) {
          helperExp = FARM_HELPER_WATER_EXP;
          const base = normalizeLifeProfile(me.profile);
          character = await storeProfile(tx, spent, { ...base, lifeLicenses: gainLicenseExp(getLifeLicenses(base), 'farming', helperExp).licenses });
        }
        return { character, plot: await loadPlotView(tx, req.plotIndex, me.id, now), helperExp: mine ? undefined : helperExp, waterLeft: character.farmWater };
      });
    },

    /** Fills the watering can at the well. Touches no plot, so it needs no plot index; repeating it is harmless. */
    async well(db: Database, token: string | undefined, req: Pick<FarmRequest, 'playId' | 'actionId'>): Promise<FarmActionResult> {
      return playOnce(db, token, { ...req, plotIndex: 0 }, 'farm/well', async (tx, me) => {
        const [character] = await tx.update(characters).set({ farmWater: FARM_WATER_CAN_CAPACITY }).where(eq(characters.id, me.id)).returning();
        return { character, waterLeft: FARM_WATER_CAN_CAPACITY };
      });
    },

    /** Owner only: a neighbour can never take somebody else's crop. */
    async harvest(db: Database, token: string | undefined, req: FarmRequest, now = Date.now()): Promise<FarmActionResult> {
      return playOnce(db, token, req, 'farm/harvest', async (tx, me) => {
        await touchOwnPlot(tx, req.plotIndex, me.id, now);
        const tile = await loadTile(tx, req.plotIndex, req.tileIndex);
        if (evaluateFarmTileState(tileInput(tile), now).status !== 'ready' || !isFarmCropId(tile.cropId)) throw badState('아직 수확할 수 없어요.');
        const crop = FARM_CROPS[tile.cropId];
        const yieldAmount = computeFarmHarvestYield(crop.id, tile.grade);
        const base = normalizeLifeProfile(me.profile);
        const have = base.lifeMaterials?.[crop.materialId] ?? 0;
        // Only the plain yield can refuse a harvest; a bountiful extra is paid up to the cap.
        if (have + yieldAmount > LIFE_MATERIAL_MAX_STACK) {
          throw new ApiError(409, 'inventory_full', `재료 보유 상한(${LIFE_MATERIAL_MAX_STACK.toLocaleString('en-US')})을 초과해 수확할 수 없습니다.`);
        }
        const done = await tx
          .update(farmTiles)
          .set({ tilled: false, tillProgress: 0, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 })
          .where(sameTile(tile))
          .returning({ tileIndex: farmTiles.tileIndex });
        if (!done.length) throw gone();
        const licenses = getLifeLicenses(base);
        const extra = rng() < farmingBonusHarvestChance(licenses.farming.level) ? farmingBonusHarvestAmount(yieldAmount) : 0;
        const total = Math.min(LIFE_MATERIAL_MAX_STACK, have + yieldAmount + extra);
        const exp = computeFarmHarvestExp(crop.id, tile.grade);
        const character = await storeProfile(tx, me, {
          ...base,
          lifeLicenses: gainLicenseExp(licenses, 'farming', exp).licenses,
          lifeMaterials: { ...base.lifeMaterials, [crop.materialId]: total },
        });
        const amount = total - have;
        return { character, plot: await loadPlotView(tx, req.plotIndex, me.id, now), harvest: { amount, bonus: amount - yieldAmount, exp } };
      });
    },
  };
}

export type Farm = ReturnType<typeof createFarm>;

const WARNING_TEXT: Record<FarmWarning, { title: string; days: number }> = {
  warn3: { title: '[농장] 부지 회수까지 3일 남았어요', days: 3 },
  warn1: { title: '[농장] 부지 회수까지 하루 남았어요', days: 1 },
};

/**
 * A stored answer only serves a tab repeating a request whose reply was lost, which it does within seconds of being
 * online again. Each one holds a whole character, so keeping them all would fill the database.
 */
const FARM_ACTION_KEEP_MS = 3 * 86_400_000;

export async function forgetOldFarmActions(db: Database, nowMs: number): Promise<void> {
  await db.delete(farmActions).where(and(lt(farmActions.createdAt, new Date(nowMs - FARM_ACTION_KEEP_MS)),
    sql`not exists (select from economy_commands e where e.character_id = ${farmActions.characterId} and e.command_key = ${farmActions.actionId})`));
}

export interface FarmSweepResult {
  reclaimed: number;
  warned: number;
}

/**
 * Takes back plots whose owner has been away too long (no refund) and mails the 3-day / 1-day warnings.
 * Every change is a conditional UPDATE inside one transaction per plot, so a sweep that overlaps an owner action
 * or another server's sweep neither reclaims an active plot nor mails twice.
 */
export async function sweepFarm(db: Database, nowMs: number, abandonDays: number): Promise<FarmSweepResult> {
  const owned = await db.select().from(farmPlots).where(and(isNotNull(farmPlots.ownerId), isNotNull(farmPlots.lastOwnerActionAt)));
  const result: FarmSweepResult = { reclaimed: 0, warned: 0 };
  for (const plot of owned) {
    const verdict = evaluatePlotAbandonment(
      { ownerId: plot.ownerId, lastOwnerActionAt: plot.lastOwnerActionAt?.getTime() ?? null, warn3SentAt: plot.warn3SentAt?.getTime() ?? null, warn1SentAt: plot.warn1SentAt?.getTime() ?? null },
      [],
      nowMs,
      abandonDays,
    );
    if (!verdict.abandoned && !verdict.warning) continue;
    await db.transaction(async (tx) => {
      const ownerId = plot.ownerId!;
      if (verdict.abandoned) {
        const taken = await tx
          .update(farmPlots)
          .set({ ownerId: null, purchasedAt: null, lastOwnerActionAt: null, warn3SentAt: null, warn1SentAt: null })
          .where(and(eq(farmPlots.plotIndex, plot.plotIndex), eq(farmPlots.ownerId, ownerId), eq(farmPlots.lastOwnerActionAt, plot.lastOwnerActionAt!)))
          .returning({ plotIndex: farmPlots.plotIndex });
        if (!taken.length) return;
        await resetTiles(tx, plot.plotIndex);
        result.reclaimed++;
        return;
      }
      const warning = verdict.warning!;
      // Same lock as sending mail. System warnings deliberately ignore INBOX_MAX: a full inbox must never hide the warning.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`inbox:${ownerId}`}, 0))`);
      const column = warning === 'warn3' ? farmPlots.warn3SentAt : farmPlots.warn1SentAt;
      const marked = await tx
        .update(farmPlots)
        .set(warning === 'warn3' ? { warn3SentAt: new Date(nowMs) } : { warn1SentAt: new Date(nowMs) })
        .where(and(eq(farmPlots.plotIndex, plot.plotIndex), eq(farmPlots.ownerId, ownerId), eq(farmPlots.lastOwnerActionAt, plot.lastOwnerActionAt!), isNull(column)))
        .returning({ plotIndex: farmPlots.plotIndex });
      if (!marked.length) return;
      const { title, days } = WARNING_TEXT[warning];
      await tx.insert(letters).values({
        senderId: ownerId,
        recipientId: ownerId,
        sendKey: randomUUID(),
        title,
        body: `${plot.plotIndex + 1}번 농장 부지를 ${days}일 안에 돌보지 않으면 부지가 회수되고, 심어 둔 작물도 사라집니다. 밭을 갈거나 물을 주면 기간이 새로 시작돼요.`,
        paper: 'plain',
        items: [],
      });
      result.warned++;
    });
  }
  return result;
}
