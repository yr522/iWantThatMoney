/**
 * Single-player farm for the public demo (no private server): same rules as the server, state kept in localStorage.
 * Plot 1 starts as a neighbour's thirsty field so the "help water" flow can be tried alone.
 */
import {
  FARM_CROPS, FARM_HELPER_WATER_EXP, FARM_MAX_PLOTS_PER_PLAYER, FARM_PLOT_PRICES, FARM_TILES_PER_PLOT, FARM_TOTAL_WORLD_PLOTS,
  LIFE_MATERIAL_MAX_STACK, computeFarmHarvestExp, computeFarmHarvestYield, evaluateFarmTileState, farmingBonusHarvestAmount,
  farmingBonusHarvestChance, farmingSeedPrice, farmingTillUpgradeMult, isFarmCropId, gainLicenseExp, getLifeLicenses, normalizeLifeProfile,
  rollTileGradeUpgrade, type CharacterProfile, type FarmCropId, type FarmTileInput,
} from '@moratorium/shared';
import {
  FarmActionError, type FarmActionBody, type FarmActionName, type FarmActionResult, type FarmBackend, type FarmHarvestResult, type FarmHost,
  type FarmPlotView, type FarmStateView,
} from './farmTypes';

const STORAGE_KEY = 'moratorium_farm_demo_v1';
const NEIGHBOUR_NAME = '이웃 농부 보리';
const NEIGHBOUR_PLOT = 1;

interface DemoTile extends FarmTileInput {
  grade: number;
  failCount: number;
}
interface DemoPlot {
  owner: 'me' | 'npc' | null;
  lastActionAt: number;
  tiles: DemoTile[];
}

const emptyTile = (): DemoTile => ({ tilled: false, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0, grade: 0, failCount: 0 });
const emptyPlot = (): DemoPlot => ({ owner: null, lastActionAt: 0, tiles: Array.from({ length: FARM_TILES_PER_PLOT }, emptyTile) });

function seed(now: number): DemoPlot[] {
  const plots = Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, emptyPlot);
  plots[NEIGHBOUR_PLOT] = {
    owner: 'npc',
    lastActionAt: now,
    tiles: [
      { ...emptyTile(), tilled: true, cropId: 'sun_wheat', plantedAt: now - 3_600_000, grade: 1 },
      { ...emptyTile(), tilled: true, cropId: 'amber_carrot', plantedAt: now - 3_600_000 },
      { ...emptyTile(), tilled: true },
      emptyTile(),
    ],
  };
  return plots;
}

const isDemoPlot = (p: unknown): p is DemoPlot => Array.isArray((p as DemoPlot | null)?.tiles) && (p as DemoPlot).tiles.length === FARM_TILES_PER_PLOT;

function load(now: number): DemoPlot[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    // A save from before the meadow (24 plots) keeps every crop; only the new plots are added, empty.
    if (Array.isArray(raw) && raw.length > 0 && raw.length <= FARM_TOTAL_WORLD_PLOTS && raw.every(isDemoPlot)) {
      return [...raw, ...Array.from({ length: FARM_TOTAL_WORLD_PLOTS - raw.length }, emptyPlot)];
    }
  } catch {
    // Corrupt or blocked storage: start over below.
  }
  return seed(now);
}

export function createDemoFarm(host: Pick<FarmHost, 'getProfile' | 'patchProfile'>): FarmBackend {
  let plots = load(Date.now());
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(plots));
    } catch {
      // Storage full or disabled: the session still plays, it just will not survive a refresh.
    }
  };
  const mineCount = () => plots.filter((p) => p.owner === 'me').length;
  const farmingLevel = (p: CharacterProfile = host.getProfile()) => getLifeLicenses(normalizeLifeProfile(p)).farming.level;

  const view = (plotIndex: number, now: number): FarmPlotView => {
    const p = plots[plotIndex];
    const isMine = p.owner === 'me';
    return {
      plotIndex,
      ownerNickname: p.owner === 'npc' ? NEIGHBOUR_NAME : p.owner === 'me' ? host.getProfile().nickname : null,
      isMine,
      tiles: p.tiles.map((t, tileIndex) => ({
        tileIndex, grade: t.grade, cropId: t.cropId, ...evaluateFarmTileState(t, now), ...(isMine ? { failCount: t.failCount } : {}),
      })),
    };
  };

  const state = (now: number): FarmStateView => {
    const owned = mineCount();
    return {
      serverNow: now,
      myPlotCount: owned,
      nextPlotPrice: owned < FARM_MAX_PLOTS_PER_PLAYER ? FARM_PLOT_PRICES[owned] : null,
      plots: plots.map((_, i) => view(i, now)),
    };
  };

  const bad = (msg: string) => new FarmActionError(msg);

  return {
    async fetchState() {
      return state(Date.now());
    },

    async act(action: FarmActionName, body: FarmActionBody): Promise<FarmActionResult> {
      const now = Date.now();
      const plot = plots[body.plotIndex];
      if (!plot) throw bad('그런 농장 부지는 없습니다.');
      const gold = host.getProfile().gold ?? 0;
      const tile = body.tileIndex === undefined ? undefined : plot.tiles[body.tileIndex];
      const status = tile ? evaluateFarmTileState(tile, now).status : null;
      let helperExp: number | undefined;
      let harvest: FarmHarvestResult | undefined;

      if (action === 'buy') {
        if (plot.owner) throw bad('이미 다른 분이 산 부지입니다.');
        const owned = mineCount();
        if (owned >= FARM_MAX_PLOTS_PER_PLAYER) throw bad(`농장 부지는 최대 ${FARM_MAX_PLOTS_PER_PLAYER}곳까지 살 수 있어요.`);
        const price = FARM_PLOT_PRICES[owned];
        if (body.expectedPrice !== undefined && body.expectedPrice !== price) throw bad('부지 가격이 바뀌었어요. 다시 확인해 주세요.');
        if (gold < price) throw bad('골드가 부족합니다.');
        plots[body.plotIndex] = { ...emptyPlot(), owner: 'me', lastActionAt: now };
        host.patchProfile((p) => ({ ...p, gold: (p.gold ?? 0) - price }));
      } else {
        if (!tile) throw bad('그런 밭은 없습니다.');
        const mine = plot.owner === 'me';
        if (action === 'water') {
          if (!plot.owner) throw bad('주인이 없는 부지예요.');
          if (status !== 'needs_water') throw bad('지금은 물이 필요하지 않아요.');
          tile.lastWateredAt = now;
          tile.waterCount += 1;
          if (mine) plot.lastActionAt = now;
          else {
            helperExp = FARM_HELPER_WATER_EXP;
            host.patchProfile((p) => {
              const base = normalizeLifeProfile(p);
              return { ...base, lifeLicenses: gainLicenseExp(getLifeLicenses(base), 'farming', FARM_HELPER_WATER_EXP).licenses };
            });
          }
        } else {
          if (!mine) throw bad('내 농장 부지가 아닙니다.');
          plot.lastActionAt = now;
          if (action === 'till') {
            if (status !== 'untilled' && status !== 'withered') throw bad('이미 갈아 둔 밭이에요.');
            const roll = rollTileGradeUpgrade(tile.grade, tile.failCount, Math.random, farmingTillUpgradeMult(farmingLevel()));
            Object.assign(tile, { tilled: true, grade: roll.grade, failCount: roll.failCount, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 });
          } else if (action === 'plant') {
            if (!isFarmCropId(body.cropId)) throw bad('심을 수 없는 작물입니다.');
            const crop = FARM_CROPS[body.cropId as FarmCropId];
            if (status !== 'tilled') throw bad('먼저 밭을 갈아야 해요.');
            const price = farmingSeedPrice(crop.id, farmingLevel());
            if (gold < price) throw bad('골드가 부족합니다.');
            Object.assign(tile, { cropId: crop.id, plantedAt: now, lastWateredAt: null, waterCount: 0 });
            host.patchProfile((p) => ({ ...p, gold: (p.gold ?? 0) - price }));
          } else {
            if (status !== 'ready' || !isFarmCropId(tile.cropId)) throw bad('아직 수확할 수 없어요.');
            const crop = FARM_CROPS[tile.cropId];
            // Same rules as the server: only the plain yield can refuse, a bountiful extra is paid up to the cap.
            const yieldAmount = computeFarmHarvestYield(crop.id, tile.grade);
            const profile = normalizeLifeProfile(host.getProfile());
            const have = profile.lifeMaterials?.[crop.materialId] ?? 0;
            if (have + yieldAmount > LIFE_MATERIAL_MAX_STACK) throw bad(`재료 보유 상한(${LIFE_MATERIAL_MAX_STACK.toLocaleString('en-US')})을 초과해 수확할 수 없습니다.`);
            const extra = Math.random() < farmingBonusHarvestChance(farmingLevel(profile)) ? farmingBonusHarvestAmount(yieldAmount) : 0;
            const amount = Math.min(LIFE_MATERIAL_MAX_STACK, have + yieldAmount + extra) - have;
            const exp = computeFarmHarvestExp(crop.id, tile.grade);
            harvest = { amount, bonus: amount - yieldAmount, exp };
            Object.assign(tile, { tilled: false, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 });
            host.patchProfile((p) => {
              const base = normalizeLifeProfile(p);
              const held = base.lifeMaterials?.[crop.materialId] ?? 0;
              return {
                ...base,
                lifeLicenses: gainLicenseExp(getLifeLicenses(base), 'farming', exp).licenses,
                lifeMaterials: { ...base.lifeMaterials, [crop.materialId]: Math.min(LIFE_MATERIAL_MAX_STACK, held + amount) },
              };
            });
          }
        }
      }
      save();
      const owned = mineCount();
      return {
        plot: view(body.plotIndex, now),
        helperExp,
        harvest,
        ...(action === 'buy' ? { myPlotCount: owned, nextPlotPrice: owned < FARM_MAX_PLOTS_PER_PLAYER ? FARM_PLOT_PRICES[owned] : null } : {}),
      };
    },
  };
}
