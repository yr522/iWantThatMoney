import assert from 'node:assert/strict';
import {
  FARM_CROPS, FARM_CROP_IDS, FARM_DEFAULT_ABANDON_DAYS, FARM_MAX_TILE_GRADE, FARM_PLOT_LAYOUT, FARM_PLOT_PRICES, FARM_TILE_GRADES,
  FARM_TILES_PER_PLOT, FARM_TILL_HITS_REQUIRED, FARM_TOTAL_WORLD_PLOTS, FARM_VIRTUAL_SLOTS_PER_TILE, FARM_WATER_CAN_CAPACITY, PLANTABLE_FARM_CROP_IDS, FIELD_MAPS, LIFE_MATERIALS,
  computeFarmHarvestYield, evaluateFarmTileState, evaluatePlotAbandonment, isFieldPointClear, rollTileGradeUpgrade,
} from '../packages/shared/dist/index.js';

const DAY = 86_400_000;
let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log(`ok - ${name}`); };

t('every crop yields a real, registered material', () => {
  for (const id of FARM_CROP_IDS) {
    const c = FARM_CROPS[id];
    assert.ok(LIFE_MATERIALS[c.materialId], id);
    assert.ok(c.stages >= 2 && c.stageMs > 0 && c.waterGraceMs > c.stageMs, id);
  }
});

t('plot prices rise and layout has one distinct anchor per plot', () => {
  assert.equal(FARM_PLOT_PRICES.length, 4);
  for (let i = 1; i < FARM_PLOT_PRICES.length; i++) assert.ok(FARM_PLOT_PRICES[i] > FARM_PLOT_PRICES[i - 1]);
  assert.equal(FARM_PLOT_LAYOUT.length, FARM_TOTAL_WORLD_PLOTS);
  assert.equal(new Set(FARM_PLOT_LAYOUT.map((p) => `${p.x},${p.z}`)).size, FARM_TOTAL_WORLD_PLOTS);
  assert.equal(FARM_TILES_PER_PLOT, 9);
});

t('yield is exact integer maths with no float overshoot', () => {
  assert.equal(computeFarmHarvestYield('sun_wheat', 0), FARM_VIRTUAL_SLOTS_PER_TILE * 2);
  assert.equal(computeFarmHarvestYield('sun_wheat', 1), 15); // 6 * 2 * 1.25
  assert.equal(computeFarmHarvestYield('moon_berry', 1), 8); // ceil(7.5)
  assert.equal(computeFarmHarvestYield('nope', 0), 0);
  for (const id of FARM_CROP_IDS) {
    let last = 0;
    for (const g of FARM_TILE_GRADES) {
      const y = computeFarmHarvestYield(id, g.grade);
      assert.ok(Number.isInteger(y) && y >= last, `${id} g${g.grade}`);
      last = y;
    }
  }
});

t('tile grade roll: pity guarantees an upgrade, top grade is never rolled', () => {
  const never = () => 0.999999;
  for (const def of FARM_TILE_GRADES.slice(0, -1)) {
    let g = def.grade, fails = 0, rolls = 0;
    while (g === def.grade) { ({ grade: g, failCount: fails } = rollTileGradeUpgrade(g, fails, never)); rolls++; assert.ok(rolls <= def.pityCap + 1); }
    assert.equal(g, def.grade + 1);
    assert.equal(fails, 0);
  }
  assert.deepEqual(rollTileGradeUpgrade(FARM_MAX_TILE_GRADE, 3, () => 0), { grade: FARM_MAX_TILE_GRADE, failCount: 0, upgraded: false });
  assert.equal(rollTileGradeUpgrade(0, 0, () => 0).upgraded, true);
});

t('crop state is computed from timestamps only', () => {
  const c = FARM_CROPS.sun_wheat; // 3 stages
  const base = { tilled: true, cropId: 'sun_wheat', plantedAt: 1000, lastWateredAt: null, waterCount: 0 };
  assert.equal(evaluateFarmTileState({ ...base, tilled: false }, 0).status, 'untilled');
  assert.equal(evaluateFarmTileState({ ...base, cropId: null, plantedAt: null }, 0).status, 'tilled');
  assert.equal(evaluateFarmTileState(base, 1000 + c.stageMs - 1).status, 'growing');
  assert.equal(evaluateFarmTileState(base, 1000 + c.stageMs).status, 'needs_water');
  assert.equal(evaluateFarmTileState(base, 1000 + c.stageMs + c.waterGraceMs).status, 'withered');
  const watered2 = { ...base, waterCount: 2, lastWateredAt: 50_000 };
  assert.equal(evaluateFarmTileState(watered2, 50_000 + c.stageMs - 1).status, 'growing');
  assert.equal(evaluateFarmTileState(watered2, 50_000 + c.stageMs).status, 'ready');
  assert.equal(evaluateFarmTileState(watered2, 50_000 + 30 * DAY).status, 'ready'); // ripe crops never rot
});

t('abandonment: only owner actions count, warnings fire once in order', () => {
  const plot = { ownerId: 'a', lastOwnerActionAt: 0, warn3SentAt: null, warn1SentAt: null };
  const d = FARM_DEFAULT_ABANDON_DAYS;
  assert.deepEqual(evaluatePlotAbandonment({ ...plot, ownerId: null }, [], 99 * DAY, d).abandoned, false);
  assert.equal(evaluatePlotAbandonment(plot, [], (d - 4) * DAY, d).warning, null);
  assert.equal(evaluatePlotAbandonment(plot, [], (d - 3) * DAY, d).warning, 'warn3');
  assert.equal(evaluatePlotAbandonment({ ...plot, warn3SentAt: 1 }, [], (d - 2) * DAY, d).warning, null);
  assert.equal(evaluatePlotAbandonment({ ...plot, warn3SentAt: 1 }, [], (d - 1) * DAY, d).warning, 'warn1');
  assert.equal(evaluatePlotAbandonment({ ...plot, warn3SentAt: 1, warn1SentAt: 2 }, [], (d - 1) * DAY, d).warning, null);
  assert.equal(evaluatePlotAbandonment(plot, [], d * DAY, d).abandoned, true);
  assert.equal(evaluatePlotAbandonment(plot, [], d * DAY - 1, d).abandoned, false);
});

t('solaris_farm map: exit collider, bounds and walkability', () => {
  const map = FIELD_MAPS.solaris_farm;
  assert.ok(map);
  const exit = map.colliders.find((c) => c.id === 'exit');
  assert.ok(exit, 'exit collider exists');
  assert.ok(map.props.some((p) => p.colliderId === 'exit' && p.action === 'leave_mine'), 'exit gate prop links the collider and leaves the field');
  assert.ok(exit.x - exit.halfX >= map.bounds.minX && exit.x + exit.halfX <= map.bounds.maxX, 'exit collider inside X bounds');
  assert.ok(exit.z - exit.halfZ >= map.bounds.minZ && exit.z + exit.halfZ <= map.bounds.maxZ, 'exit collider inside Z bounds');
  assert.equal(isFieldPointClear(map, exit.x, exit.z), false, 'the gate itself is solid');
  assert.ok(isFieldPointClear(map, exit.x, exit.z + exit.halfZ + map.actorRadius.halfZ + 1), 'a player can stand right in front of the gate');
  const spawn = map.spawns.default;
  assert.ok(isFieldPointClear(map, spawn.x, spawn.z), 'spawn is walkable');
  assert.ok(isFieldPointClear(map, map.spawns.fromInn.x, map.spawns.fromInn.z), 'fromInn spawn is walkable');
  for (const p of FARM_PLOT_LAYOUT) {
    const cx = p.x * map.units;
    const cz = p.z * map.units;
    // A plot frame is about 4.23 x 3.51 m: the centre and every corner must be inside bounds and walkable.
    for (const [dx, dz] of [[0, 0], [-212, -176], [212, -176], [-212, 176], [212, 176]]) {
      assert.ok(isFieldPointClear(map, cx + dx, cz + dz), `plot ${p.plotIndex} point ${dx},${dz} walkable and in bounds`);
    }
    assert.ok(Math.hypot(cx - spawn.x, cz - spawn.z) > 150, `plot ${p.plotIndex} clear of spawn`);
    assert.ok(Math.hypot(cx - exit.x, cz - exit.z) > 150, `plot ${p.plotIndex} clear of exit gate`);
  }
});

t('3x3 plots, 5 tilling hits, crop times and the disabled moon berry', () => {
  assert.equal(FARM_TILES_PER_PLOT, 9);
  assert.equal(FARM_TILL_HITS_REQUIRED, 5);
  assert.equal(FARM_WATER_CAN_CAPACITY, 3);
  assert.equal(FARM_CROPS.sun_wheat.stages * FARM_CROPS.sun_wheat.stageMs, 300_000, 'wheat: 5:00');
  assert.equal(FARM_CROPS.amber_carrot.stages * FARM_CROPS.amber_carrot.stageMs, 450_000, 'carrot: 7:30');
  assert.equal(FARM_CROPS.moon_berry.disabled, true);
  assert.equal(FARM_CROPS.moon_berry.name, '달빛 열매나무');
  assert.deepEqual([...PLANTABLE_FARM_CROP_IDS], ['sun_wheat', 'amber_carrot', 'tomato', 'potato', 'strawberry']);
});

t('grade chances after the 5-rolls-per-tile change', () => {
  const rows = FARM_TILE_GRADES.map((g) => [g.yieldPermille, g.upgradeChance, g.pityStep, g.pityCap]);
  assert.deepEqual(rows, [[1000, 0.06, 0.01, 30], [1250, 0.035, 0.006, 50], [1500, 0.018, 0.004, 75], [2000, 0.009, 0.002, 125], [2500, 0, 0, 0]]);
});

t('tilling progress is carried by the tile state', () => {
  const base = { tilled: false, cropId: null, plantedAt: null, lastWateredAt: null, waterCount: 0 };
  assert.equal(evaluateFarmTileState({ ...base, tillProgress: 3 }, 0).tillProgress, 3);
  assert.equal(evaluateFarmTileState({ ...base, tillProgress: 3 }, 0).status, 'untilled');
  assert.equal(evaluateFarmTileState({ ...base, tilled: true }, 0).tillProgress, FARM_TILL_HITS_REQUIRED, 'legacy tilled tile is full');
  assert.equal(evaluateFarmTileState({ ...base, tillProgress: 99 }, 0).tillProgress, FARM_TILL_HITS_REQUIRED, 'clamped');
  assert.equal(evaluateFarmTileState(base, 0).tillProgress, 0);
});

t('56 plots of 4.23 x 3.51 do not overlap and stay inside the map', () => {
  const [w, d] = [4.23, 3.51];
  const map = FIELD_MAPS.solaris_farm;
  for (let i = 0; i < FARM_PLOT_LAYOUT.length; i++) {
    for (let j = i + 1; j < FARM_PLOT_LAYOUT.length; j++) {
      const a = FARM_PLOT_LAYOUT[i], b = FARM_PLOT_LAYOUT[j];
      assert.ok(Math.abs(a.x - b.x) >= w || Math.abs(a.z - b.z) >= d, `plots ${i} and ${j} overlap`);
    }
    const p = FARM_PLOT_LAYOUT[i];
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      assert.ok(isFieldPointClear(map, Math.round((p.x + sx * w / 2) * map.units), Math.round((p.z + sz * d / 2) * map.units)), `plot ${i} corner`);
    }
  }
});

console.log(`\nfarm tests: ${passed} passed`);
