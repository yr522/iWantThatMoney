import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { before, describe, it } from 'node:test';
import {
  FARM_CROPS, FARM_CROP_IDS, FARM_PLOT_LAYOUT, FARM_TILE_GRADES, FARM_TILES_PER_PLOT, FARM_TILL_HITS_REQUIRED, FARM_TOTAL_WORLD_PLOTS,
  FARM_WATER_CAN_CAPACITY, FIELD_MAPS, PLANTABLE_FARM_CROP_IDS,
  LIFE_LICENSE_GRADES, LIFE_LICENSE_MASTER_NOTES, LIFE_LICENSE_MILESTONES, LIFE_MAX_LEVEL, LIFE_SKILL_IDS,
  computeFarmHarvestExp, createStarterProfile, farmingBonusHarvestAmount, farmingBonusHarvestChance, farmingSeedDiscountRate,
  farmingSeedPrice, farmingTillUpgradeMult, findStandingPointForNodeWorld, isFieldPointClear, lifeLicenseEffectText, lifeLicenseGrade,
  rollTileGradeUpgrade, spawnRandomGatherNodesWorld, type CharacterProfile, type FarmCropDef, type FieldMapDef,
} from '@moratorium/shared';

/** docs/31 §1-3: these 24 world positions hold live crops, so they may never move. */
const ORIGINAL_PLOTS: readonly (readonly [number, number])[] = [
  [-32, -5], [-27, -5], [-22, -5], [-32, 0], [-27, 0], [-22, 0],
  [-21, 16], [-16, 16], [-11, 16], [-21, 21], [-16, 21], [-11, 21],
  [14, -8], [19, -8], [24, -8], [14, -3], [19, -3], [24, -3],
  [21, 13], [26, 13], [31, 13], [21, 18], [26, 18], [31, 18],
].map(([x, z]) => [x - 44, z - 34] as const);

/** Plot frame half size (3 x 3 tiles of 1.32 x 1.08 m with gaps, see farmController FRAME_W/FRAME_D). */
const HALF_W = 4.23 / 2;
const HALF_D = 3.51 / 2;

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const clear = (map: FieldMapDef, x: number, z: number) => isFieldPointClear(map, Math.round(x * map.units), Math.round(z * map.units));

describe('farm meadow (56 plots)', () => {
  it('keeps plots 0..23 exactly where they were and adds 32 after them', () => {
    assert.equal(FARM_TOTAL_WORLD_PLOTS, 56);
    assert.equal(FARM_PLOT_LAYOUT.length, 56);
    FARM_PLOT_LAYOUT.forEach((p, i) => assert.equal(p.plotIndex, i));
    ORIGINAL_PLOTS.forEach(([x, z], i) => assert.deepEqual([FARM_PLOT_LAYOUT[i].x, FARM_PLOT_LAYOUT[i].z], [x, z], `plot ${i}`));
  });

  it('puts every plot on open ground and no two plots on each other', () => {
    const map = FIELD_MAPS.solaris_farm;
    for (const p of FARM_PLOT_LAYOUT) {
      for (const [dx, dz] of [[0, 0], [-HALF_W, -HALF_D], [HALF_W, -HALF_D], [-HALF_W, HALF_D], [HALF_W, HALF_D], [0, -HALF_D], [0, HALF_D]]) {
        assert.ok(clear(map, p.x + dx, p.z + dz), `plot ${p.plotIndex} at ${p.x + dx},${p.z + dz}`);
      }
      const ramp = map.terrain?.ramps.some((r) => p.x + HALF_W > r.minX / map.units && p.x - HALF_W < r.maxX / map.units && p.z + HALF_D > r.minZ / map.units && p.z - HALF_D < r.maxZ / map.units);
      assert.ok(!ramp, `plot ${p.plotIndex} is off ramps`);
    }
    for (let i = 0; i < FARM_PLOT_LAYOUT.length; i++) {
      for (let j = i + 1; j < FARM_PLOT_LAYOUT.length; j++) {
        const a = FARM_PLOT_LAYOUT[i];
        const b = FARM_PLOT_LAYOUT[j];
        assert.ok(Math.abs(a.x - b.x) >= HALF_W * 2 || Math.abs(a.z - b.z) >= HALF_D * 2, `plots ${i} and ${j} overlap`);
      }
    }
  });

  it('keeps the wider village floor clear of the cellar floor', () => {
    const [f1, f2] = FIELD_MAPS.solaris_farm.layout!.floors;
    assert.deepEqual([f1.def.originX, f1.def.originZ, f1.def.w, f1.def.d], [-44, -34, 92, 88]);
    assert.ok(f1.minX + f1.cols < f2.minX, 'f1 ends before f2 begins');
    assert.equal(FIELD_MAPS.solaris_farm.version, 3);
  });
});

describe('gather field density', () => {
  const cases = [
    { map: FIELD_MAPS.solaris_mine, total: 38, floors: [16, 14, 8], dist: 2.45 },
    { map: FIELD_MAPS.solaris_lumber, total: 42, floors: [24, 18], dist: 2.5 },
  ];
  for (const { map, total, floors, dist } of cases) {
    it(`${map.id}: ${total} nodes spread over its floors`, () => {
      const cfg = map.mining!;
      assert.equal(map.version, map.id === 'solaris_lumber' ? 4 : 3);
      assert.equal(cfg.maxNodes, total);
      assert.equal(cfg.minNodeDistanceWorld, dist);
      assert.equal(cfg.respawnSec, 4);
      assert.ok(cfg.minNodeDistanceWorld > cfg.interactRangeWorld, 'nodes stay wider apart than the swing reach');
      const perFloor = map.layout!.def.floors.map((f) => (f.gatherZones ?? []).reduce((n, g) => n + g.max, 0));
      assert.deepEqual(perFloor, floors);
    });

    it(`${map.id}: fills close to the target, every node reachable`, () => {
      const cfg = map.mining!;
      let sum = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const nodes = spawnRandomGatherNodesWorld(map, cfg, [], cfg.maxNodes, { rng: seeded(seed), lifeLevel: 1 + (seed % 30) });
        assert.ok(nodes.length >= cfg.maxNodes - 3, `seed ${seed}: only ${nodes.length}`);
        sum += nodes.length;
        for (const n of nodes) assert.ok(findStandingPointForNodeWorld(map, n.xWorld, n.zWorld), `seed ${seed}: ${n.id} has nowhere to stand`);
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            assert.ok(Math.hypot(nodes[i].xWorld - nodes[j].xWorld, nodes[i].zWorld - nodes[j].zWorld) >= cfg.minNodeDistanceWorld);
          }
        }
      }
      assert.ok(sum / 60 >= cfg.maxNodes * 0.97, `average ${(sum / 60).toFixed(1)}`);
    });
  }
});

describe('farming licence effects', () => {
  const close = (a: number, b: number, msg?: string) => assert.ok(Math.abs(a - b) < 1e-9, `${msg ?? ''} ${a} != ${b}`);

  it('runs from Lv.1 to Lv.30 in a straight line and clamps outside it', () => {
    close(farmingBonusHarvestChance(1), 0.03);
    close(farmingBonusHarvestChance(30), 0.25);
    close(farmingSeedDiscountRate(1), 0);
    close(farmingSeedDiscountRate(30), 0.2);
    close(farmingTillUpgradeMult(1), 1);
    close(farmingTillUpgradeMult(30), 1.5);
    close(farmingBonusHarvestChance(0), 0.03);
    close(farmingBonusHarvestChance(99), 0.25);
    close(farmingTillUpgradeMult(Number.NaN), 1);
    assert.equal(farmingBonusHarvestChance(10).toFixed(3), '0.098');
    assert.equal(farmingSeedDiscountRate(5).toFixed(3), '0.028');
    for (let lv = 2; lv <= LIFE_MAX_LEVEL; lv++) assert.ok(farmingBonusHarvestChance(lv) > farmingBonusHarvestChance(lv - 1));
  });

  it('adds 25% (rounded up, at least 2) on a bountiful harvest', () => {
    assert.equal(farmingBonusHarvestAmount(6), 2);
    assert.equal(farmingBonusHarvestAmount(12), 3);
    assert.equal(farmingBonusHarvestAmount(15), 4);
    assert.equal(farmingBonusHarvestAmount(30), 8);
    assert.equal(farmingBonusHarvestAmount(0), 2);
  });

  it('discounts seeds, rounding down and never below 1G', () => {
    for (const id of FARM_CROP_IDS) assert.equal(farmingSeedPrice(id, 1), FARM_CROPS[id].seedPrice);
    assert.deepEqual(FARM_CROP_IDS.map((id) => farmingSeedPrice(id, 30)), [24, 72, 72, 36, 132, 200]);
    assert.equal(farmingSeedPrice('sun_wheat', 10), Math.floor(30 * (1 - farmingSeedDiscountRate(10))));
    assert.equal(farmingSeedPrice('nothing', 30), 0);
    for (const id of FARM_CROP_IDS) for (let lv = 1; lv <= LIFE_MAX_LEVEL; lv++) assert.ok(farmingSeedPrice(id, lv) >= 1);
  });

  it('pays harvest EXP by tile grade (x1.0 .. x2.5)', () => {
    assert.equal(computeFarmHarvestExp('sun_wheat', 0), 20);
    assert.equal(computeFarmHarvestExp('sun_wheat', 1), 25);
    assert.equal(computeFarmHarvestExp('amber_carrot', 3), 70);
    assert.equal(computeFarmHarvestExp('moon_berry', 4), 150);
    assert.equal(computeFarmHarvestExp('moon_berry', 99), 60, 'an unknown grade counts as 보통');
    assert.equal(computeFarmHarvestExp('nothing', 2), 0);
  });

  it('multiplies only the base tilling chance and keeps the old default', () => {
    const top = FARM_TILE_GRADES[3]; // 명당 -> 대명당
    const just = (p: number) => () => p - 1e-9;
    assert.equal(rollTileGradeUpgrade(3, 0, just(top.upgradeChance)).upgraded, true);
    assert.equal(rollTileGradeUpgrade(3, 0, () => top.upgradeChance).upgraded, false, 'chanceMult defaults to 1');
    const boosted = top.upgradeChance * 1.5;
    assert.equal(rollTileGradeUpgrade(3, 0, just(boosted), farmingTillUpgradeMult(30)).upgraded, true, 'x 1.5');
    assert.equal(rollTileGradeUpgrade(3, 0, () => boosted, farmingTillUpgradeMult(30)).upgraded, false);
    assert.equal(rollTileGradeUpgrade(3, 2, just(boosted + 2 * top.pityStep), 1.5).upgraded, true, 'pity is added, not multiplied');
    assert.equal(rollTileGradeUpgrade(3, top.pityCap, () => 0.999, 1.5).upgraded, true, 'the pity cap still guarantees it');
    assert.equal(rollTileGradeUpgrade(0, 0, () => 0.999, 1e9).upgraded, true, 'a huge multiplier is a sure upgrade, capped at 100%');
    assert.equal(rollTileGradeUpgrade(4, 0, () => 0, 1.5).upgraded, false, 'the top grade is never rolled');
  });
});

describe('licence milestones', () => {
  it('has a picture for every licence', () => {
    assert.deepEqual(LIFE_SKILL_IDS.filter((id) => !existsSync(new URL(`../public/assets/ui/my-info/${id}.webp`, import.meta.url))), []);
  });

  it('lists Lv.1/5/10/15/20/25/30 with promotions at 10, 20, 30', () => {
    for (const skill of LIFE_SKILL_IDS) {
      const rows = LIFE_LICENSE_MILESTONES[skill];
      assert.deepEqual(rows.map((m) => m.level), [1, 5, 10, 15, 20, 25, 30], skill);
      assert.deepEqual(rows.map((m) => m.kind), ['proficiency', 'proficiency', 'promotion', 'proficiency', 'promotion', 'proficiency', 'promotion'], skill);
      for (const m of rows) {
        assert.equal(m.grade, lifeLicenseGrade(m.level));
        assert.ok(m.title.length > 0 && m.effect.length > 0);
      }
      assert.equal(new Set(rows.map((m) => m.title)).size, rows.length, `${skill}: titles are unique`);
      assert.deepEqual(rows.filter((m) => m.kind === 'promotion').map((m) => m.grade), LIFE_LICENSE_GRADES.slice(0, 3).map((g) => g.name).reverse());
      const notes = LIFE_LICENSE_MASTER_NOTES[skill];
      assert.equal(notes.title, rows.at(-1)!.title);
      assert.ok(notes.ledgerTitle.endsWith('인가 기록') && notes.motto && notes.masterNote);
    }
  });

  it('shows the real farming numbers', () => {
    const farm = LIFE_LICENSE_MILESTONES.farming;
    assert.equal(farm[0].effect, '햇밀 첫 이랑 · 풍작 3.0%');
    assert.equal(farm[1].effect, '쟁기질 보정 1.07× · 씨앗 할인 2.8%');
    assert.equal(farm[2].effect, '풍작 9.8% · 씨앗 할인 6.2%');
    assert.equal(farm[6].effect, '풍작 25.0% · 씨앗 20% 할인 · 쟁기질 1.50×');
    assert.equal(lifeLicenseEffectText('farming', 30), '풍작 25.0% · 씨앗 할인 20% · 쟁기질 보정 1.50×');
    assert.equal(lifeLicenseEffectText('mining', 1), '채굴력 10 · 석영맥 10.0%');
  });
});

describe('demo farm save', () => {
  type DemoPlot = { owner: 'me' | 'npc' | null; lastActionAt: number; tiles: Record<string, unknown>[] };
  const KEY = 'moratorium_farm_demo_v1';
  const store = new Map<string, string>();
  let createDemoFarm: typeof import('../src/game/farmDemo').createDemoFarm;

  before(async () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    ({ createDemoFarm } = await import('../src/game/farmDemo'));
  });

  const tile = (extra: Record<string, unknown> = {}) => ({ tilled: false, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0, grade: 0, failCount: 0, ...extra });
  const plotOf = (owner: DemoPlot['owner'], tiles = Array.from({ length: FARM_TILES_PER_PLOT }, () => tile())): DemoPlot => ({ owner, lastActionAt: 1, tiles });
  const hostWith = (patch: Partial<CharacterProfile> = {}) => {
    let profile: CharacterProfile = {
      ...createStarterProfile({ id: 'd', nickname: '데모', bio: '', classId: 'knight', appearance: {} as CharacterProfile['appearance'] }),
      ...patch,
    };
    return { getProfile: () => profile, patchProfile: (fn: (p: CharacterProfile) => CharacterProfile) => void (profile = fn(profile)) };
  };

  it('keeps a 24-plot save and adds the meadow plots empty', async () => {
    const old = Array.from({ length: 24 }, () => plotOf(null));
    old[5] = plotOf('me', [tile({ tilled: true, cropId: 'sun_wheat', plantedAt: Date.now(), grade: 3 }), tile(), tile(), tile()]);
    store.set(KEY, JSON.stringify(old));
    const state = await createDemoFarm(hostWith()).fetchState();
    assert.equal(state.plots.length, FARM_TOTAL_WORLD_PLOTS);
    assert.equal(state.plots[5].isMine, true);
    assert.deepEqual([state.plots[5].tiles[0].cropId, state.plots[5].tiles[0].grade], ['sun_wheat', 3]);
    assert.ok(state.plots.slice(24).every((p) => p.ownerNickname === null && p.tiles.every((t) => t.status === 'untilled')));
  });

  it('starts over from a save it cannot read', async () => {
    store.set(KEY, JSON.stringify(Array.from({ length: FARM_TOTAL_WORLD_PLOTS + 1 }, () => plotOf('me'))));
    const state = await createDemoFarm(hostWith()).fetchState();
    assert.equal(state.plots.length, FARM_TOTAL_WORLD_PLOTS);
    assert.equal(state.myPlotCount, 0);
    assert.equal(state.plots[1].ownerNickname, '이웃 농부 보리');
  });

  it('charges the discounted seed price and pays graded EXP', async () => {
    const plots = Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, () => plotOf(null));
    plots[2] = plotOf('me', [tile({ tilled: true, grade: 4 }), tile({ tilled: true, cropId: 'sun_wheat', plantedAt: 0, lastWateredAt: 0, waterCount: 2, grade: 4 }), tile(), tile()]);
    store.set(KEY, JSON.stringify(plots));
    const licences = { mining: { level: 1, exp: 0 }, logging: { level: 1, exp: 0 }, farming: { level: 30, exp: 0 }, fishing: { level: 1, exp: 0 } };
    const host = hostWith({ gold: 1000, lifeLicenses: licences });
    const farm = createDemoFarm(host);
    await farm.act('plant', { plotIndex: 2, tileIndex: 0, cropId: 'amber_carrot' });
    assert.equal(host.getProfile().gold, 928, '90G - 20%');
    const done = await farm.act('harvest', { plotIndex: 2, tileIndex: 1 });
    const base = 30; // 6 slots x 2 x 2.5 (대명당)
    assert.ok(done.harvest && (done.harvest.bonus === 0 || done.harvest.bonus === 8));
    assert.equal(done.harvest!.amount, base + done.harvest!.bonus);
    assert.equal(done.harvest!.exp, 50);
    assert.equal(host.getProfile().lifeMaterials?.wheat_grain, done.harvest!.amount);
  });

  it('turns a 2x2 save into a 3x3 one: old tiles stay, tilled ones count as fully tilled, five empty ones are added', async () => {
    const old = Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, () => plotOf(null, [tile(), tile(), tile(), tile()]));
    old[3] = plotOf('me', [tile({ tilled: true, grade: 2 }), tile({ tilled: true, cropId: 'sun_wheat', plantedAt: Date.now(), grade: 1 }), tile(), tile()]);
    store.set(KEY, JSON.stringify(old));
    const state = await createDemoFarm(hostWith()).fetchState();
    const tiles = state.plots[3].tiles;
    assert.equal(tiles.length, FARM_TILES_PER_PLOT);
    assert.deepEqual(tiles.slice(0, 2).map((t) => [t.tillProgress, t.grade]), [[FARM_TILL_HITS_REQUIRED, 2], [FARM_TILL_HITS_REQUIRED, 1]]);
    assert.equal(tiles[1].cropId, 'sun_wheat');
    assert.ok(tiles.slice(2).every((t) => t.status === 'untilled' && t.tillProgress === 0));
  });

  it('needs five tilling hits, refuses a disabled crop and spends the watering can', async () => {
    const plots = Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, () => plotOf(null));
    plots[4] = plotOf('me', Array.from({ length: FARM_TILES_PER_PLOT }, () => tile()));
    store.set(KEY, JSON.stringify(plots));
    store.delete('moratorium_farm_water_demo_v1');
    const host = hostWith({ gold: 5000 });
    const farm = createDemoFarm(host);
    for (let hit = 1; hit < FARM_TILL_HITS_REQUIRED; hit++) {
      const r = await farm.act('till', { plotIndex: 4, tileIndex: 0 });
      assert.deepEqual([r.tillResult!.tillProgress, r.tillResult!.completed], [hit, false]);
      assert.equal(r.plot!.tiles[0].status, 'untilled');
    }
    const last = await farm.act('till', { plotIndex: 4, tileIndex: 0 });
    assert.deepEqual([last.tillResult!.tillProgress, last.tillResult!.completed, last.plot!.tiles[0].status], [FARM_TILL_HITS_REQUIRED, true, 'tilled']);
    await assert.rejects(farm.act('till', { plotIndex: 4, tileIndex: 0 }));
    await assert.rejects(farm.act('plant', { plotIndex: 4, tileIndex: 0, cropId: 'moon_berry' }), /심을 수 없는/);
    await farm.act('plant', { plotIndex: 4, tileIndex: 0, cropId: 'sun_wheat' });
    assert.equal((await farm.fetchState()).waterLeft, 0);
    assert.equal((await farm.fetchState()).waterCap, FARM_WATER_CAN_CAPACITY);
    await assert.rejects(farm.act('water', { plotIndex: 4, tileIndex: 0 }), /물뿌리개가 비었/);
    assert.equal((await farm.act('well', {})).waterLeft, FARM_WATER_CAN_CAPACITY);
    assert.equal(store.get('moratorium_farm_water_demo_v1'), String(FARM_WATER_CAN_CAPACITY));
  });
});

describe('farm crops', () => {
  it('keeps the disabled moon berry data but never offers it for planting', () => {
    assert.equal((FARM_CROPS.moon_berry as FarmCropDef).disabled, true);
    assert.equal(FARM_CROPS.moon_berry.name, '달빛 열매나무');
    assert.ok(FARM_CROP_IDS.includes('moon_berry'));
    assert.deepEqual([...PLANTABLE_FARM_CROP_IDS], ['sun_wheat', 'amber_carrot', 'tomato', 'potato', 'strawberry']);
  });
});
