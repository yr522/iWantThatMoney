import assert from 'node:assert/strict';
import {
  FIELD_MAPS,
  LIFE_EXP_TABLE,
  LIFE_MATERIALS,
  LIFE_MATERIAL_IDS,
  LIFE_MATERIAL_MAX_STACK,
  LIFE_MAX_LEVEL,
  GATHER_NODES,
  LOGGING_TREES,
  ORE_VEINS,
  LIFE_SKILL_IDS,
  applyLifeExpGain,
  bestGatherNodeChance,
  gainLicenseExp,
  getLifeLicenses,
  lifeLicenseGrade,
  rareCatchChance,
  rollFishingCatch,
  applyOreNodeHit,
  createStarterProfile,
  decodeFieldCoord,
  encodeFieldCoord,
  findStandingPointForNodeWorld,
  isFieldPointClear,
  isLifeMaterialId,
  maxLifeExpForLevel,
  miningPowerForLifeLevel,
  normalizeLifeProfile,
  rollGatherNodeDrops,
  rollGatherNodeTier,
  rollOreNodeDrops,
  rollOreVeinTier,
  spawnRandomGatherNodesWorld,
  spawnRandomOreNodesWorld,
} from '../packages/shared/dist/index.js';

const map = FIELD_MAPS.solaris_mine;
const cfg = map.mining;
const u = map.units;
const RARITIES = new Set(['common', 'uncommon', 'rare', 'epic']);

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS ${name}`);
}

/** Deterministic seeded PRNG (mulberry32). */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Life level / EXP ──
check('LIFE_EXP_TABLE is strictly increasing with one entry per level-up', () => {
  assert.equal(LIFE_MAX_LEVEL, 30);
  assert.equal(LIFE_EXP_TABLE.length, LIFE_MAX_LEVEL - 1);
  for (let i = 1; i < LIFE_EXP_TABLE.length; i++) assert.ok(LIFE_EXP_TABLE[i] > LIFE_EXP_TABLE[i - 1], `index ${i}`);
  assert.equal(maxLifeExpForLevel(1), 60);
  assert.equal(maxLifeExpForLevel(29), 13800);
  assert.equal(maxLifeExpForLevel(0), 60, 'clamps below 1');
  assert.equal(maxLifeExpForLevel(99), 13800, 'clamps above the last bar');
});

check('applyLifeExpGain levels up once, keeps remainder, and never loses exp', () => {
  const none = applyLifeExpGain(1, 10, 20);
  assert.deepEqual(none, { lifeLevel: 1, lifeExp: 30, maxLifeExp: 60, leveledUp: false, levelsGained: 0 });
  const up = applyLifeExpGain(1, 0, 60);
  assert.deepEqual(up, { lifeLevel: 2, lifeExp: 0, maxLifeExp: 110, leveledUp: true, levelsGained: 1 });
  const rem = applyLifeExpGain(1, 50, 25);
  assert.equal(rem.lifeLevel, 2);
  assert.equal(rem.lifeExp, 15);
});

check('applyLifeExpGain supports multi-level-up and ignores bad gains', () => {
  const multi = applyLifeExpGain(1, 0, 60 + 110 + 175 + 7);
  assert.equal(multi.lifeLevel, 4);
  assert.equal(multi.lifeExp, 7);
  assert.equal(multi.levelsGained, 3);
  assert.equal(applyLifeExpGain(3, 5, -50).lifeExp, 5);
  assert.equal(applyLifeExpGain(3, 5, Number.NaN).lifeExp, 5);
});

check('Lv.29 -> Lv.30 overflow pins lifeExp = 0 at the cap', () => {
  const r = applyLifeExpGain(29, 13000, 5000);
  assert.equal(r.lifeLevel, LIFE_MAX_LEVEL);
  assert.equal(r.lifeExp, 0);
  assert.equal(r.leveledUp, true);
  const capped = applyLifeExpGain(LIFE_MAX_LEVEL, 0, 999_999);
  assert.equal(capped.lifeLevel, LIFE_MAX_LEVEL);
  assert.equal(capped.lifeExp, 0);
  assert.equal(capped.leveledUp, false);
  assert.equal(capped.levelsGained, 0);
});

check('miningPowerForLifeLevel is 10..24 and never one-hits a vein', () => {
  assert.equal(miningPowerForLifeLevel(1), 10);
  assert.equal(miningPowerForLifeLevel(30), 24);
  assert.equal(miningPowerForLifeLevel(0), 10);
  assert.equal(miningPowerForLifeLevel(999), 24);
  assert.equal(miningPowerForLifeLevel(Number.NaN), 10);
  for (let lv = 1; lv <= LIFE_MAX_LEVEL; lv++) {
    for (const def of Object.values(ORE_VEINS)) {
      assert.ok(miningPowerForLifeLevel(lv) < def.maxHp, `Lv.${lv} one-hits ${def.id}`);
    }
  }
});

// ── Profile normalization ──
check('normalizeLifeProfile defaults old profiles to Lv.1 / 0 / {}', () => {
  const n = normalizeLifeProfile({ gold: 5 });
  assert.equal(n.gold, 5);
  assert.equal(n.lifeLevel, 1);
  assert.equal(n.lifeExp, 0);
  assert.deepEqual(n.lifeMaterials, {});
  const starter = createStarterProfile({ id: 'x', nickname: 'n', bio: '', classId: 'knight', appearance: {} });
  assert.equal(starter.lifeLevel, 1);
  assert.equal(starter.lifeExp, 0);
  assert.deepEqual(starter.lifeMaterials, {});
});

check('normalizeLifeProfile clamps level/exp and strips bogus materials', () => {
  const n = normalizeLifeProfile({
    lifeLevel: 7.9,
    lifeExp: 99999,
    lifeMaterials: {
      copper_ore: 12.7,
      iron_ore: -4,
      amber_quartz: 1e9,
      sun_crystal: Number.NaN,
      fake_ore: 50,
      toString: 3,
      __proto__: 9,
    },
  });
  assert.equal(n.lifeLevel, 7);
  assert.equal(n.lifeExp, maxLifeExpForLevel(7) - 1);
  assert.deepEqual(n.lifeMaterials, { copper_ore: 12, amber_quartz: LIFE_MATERIAL_MAX_STACK });
  assert.equal(normalizeLifeProfile({ lifeLevel: 500 }).lifeLevel, LIFE_MAX_LEVEL);
  assert.equal(normalizeLifeProfile({ lifeLevel: LIFE_MAX_LEVEL, lifeExp: 400 }).lifeExp, 0);
  assert.equal(normalizeLifeProfile({ lifeLevel: -3, lifeExp: -9 }).lifeLevel, 1);
  assert.equal(normalizeLifeProfile({ lifeLevel: 'x', lifeExp: -9 }).lifeExp, 0);
  assert.deepEqual(normalizeLifeProfile({ lifeMaterials: null }).lifeMaterials, {});
});

// ── Licences ──
check('an old shared life level starts the four licences of that time; a missing licence of a new save starts at Lv.1', () => {
  assert.deepEqual(getLifeLicenses({}), Object.fromEntries(LIFE_SKILL_IDS.map((id) => [id, { level: 1, exp: 0 }])));
  const old = normalizeLifeProfile({ lifeLevel: 7, lifeExp: 40 });
  for (const id of LIFE_SKILL_IDS) assert.deepEqual(old.lifeLicenses[id], ['ranching', 'cooking'].includes(id) ? { level: 1, exp: 0 } : { level: 7, exp: 40 });
  // Once split, the old fields never touch the licences again.
  const split = normalizeLifeProfile({ lifeLevel: 20, lifeExp: 5, lifeLicenses: { mining: { level: 3, exp: 1 } } });
  assert.deepEqual(split.lifeLicenses, { mining: { level: 3, exp: 1 }, logging: { level: 1, exp: 0 }, farming: { level: 1, exp: 0 }, fishing: { level: 1, exp: 0 }, ranching: { level: 1, exp: 0 }, cooking: { level: 1, exp: 0 } });
  assert.deepEqual(normalizeLifeProfile(split), split, 'idempotent');
});

check('licences are clamped and unknown skills are dropped', () => {
  const l = getLifeLicenses({ lifeLicenses: { mining: { level: 99, exp: 5 }, logging: { level: 2, exp: 1e9 }, farming: { level: 'x', exp: -4 }, fishing: null, juggling: { level: 9, exp: 9 } } });
  assert.deepEqual(l, { mining: { level: LIFE_MAX_LEVEL, exp: 0 }, logging: { level: 2, exp: maxLifeExpForLevel(2) - 1 }, farming: { level: 1, exp: 0 }, fishing: { level: 1, exp: 0 }, ranching: { level: 1, exp: 0 }, cooking: { level: 1, exp: 0 } });
});

check('EXP raises only its own licence and does not change the input', () => {
  const before = getLifeLicenses({});
  const { licenses, result } = gainLicenseExp(before, 'fishing', 75);
  assert.equal(result.leveledUp, true);
  assert.deepEqual(licenses.fishing, { level: 2, exp: 15 });
  for (const id of ['mining', 'logging', 'farming']) assert.deepEqual(licenses[id], { level: 1, exp: 0 });
  assert.deepEqual(before.fishing, { level: 1, exp: 0 });
});

check('licence grades change at 10, 20 and 30', () => {
  assert.deepEqual([1, 9, 10, 19, 20, 29, 30].map(lifeLicenseGrade), ['견습', '견습', '정식', '정식', '전문', '전문', '명장']);
});

check('the chances shown on the card match what the rolls really give', () => {
  const N = 40_000;
  for (const lv of [1, 30]) {
    const rng = seeded(77 + lv);
    let quartz = 0, tree = 0, fish = 0;
    for (let i = 0; i < N; i++) {
      if (rollGatherNodeTier('mining', lv, rng) === 'quartz_vein') quartz++;
      if (rollGatherNodeTier('logging', lv, rng) === 'sunwood_tree') tree++;
      if (['rare', 'epic'].includes(rollFishingCatch(lv, 0, rng).rarity)) fish++;
    }
    assert.ok(Math.abs(quartz / N - bestGatherNodeChance('mining', lv)) < 0.01, `mining Lv.${lv}`);
    assert.ok(Math.abs(tree / N - bestGatherNodeChance('logging', lv)) < 0.01, `logging Lv.${lv}`);
    assert.ok(Math.abs(fish / N - rareCatchChance(lv)) < 0.01, `fishing Lv.${lv}`);
  }
});

check('life material registry is well formed', () => {
  assert.deepEqual([...LIFE_MATERIAL_IDS].sort(), ['acorn', 'amber_carrot', 'amber_quartz', 'amber_sap', 'amber_trout', 'artisan_cheese', 'copper_ore', 'fresh_egg', 'fresh_milk', 'golden_butter', 'golden_carp', 'iron_ore', 'moon_berry', 'oak_log', 'pine_log', 'rabbit_fur', 'salt', 'sheep_wool', 'silver_crucian', 'sun_crystal', 'sun_heartwood', 'sun_koi', 'wheat_grain', 'tomato', 'potato', 'strawberry', 'brown_cap', 'milk_cap', 'mackerel', 'jack_fish', 'red_bream', 'tuna', 'moon_fish', 'star_jelly'].sort());
  for (const id of LIFE_MATERIAL_IDS) {
    assert.equal(LIFE_MATERIALS[id].id, id);
    assert.ok(RARITIES.has(LIFE_MATERIALS[id].rarity));
  }
  assert.equal(isLifeMaterialId('copper_ore'), true);
  assert.equal(isLifeMaterialId('toString'), false);
  assert.equal(isLifeMaterialId(7), false);
});

// ── Ore node spawning ──
const standOffsets = [[0, 0.9], [0, -0.9], [0.9, 0], [-0.9, 0]];
function assertNodesValid(nodes, label, avoid) {
  const spawn = decodeFieldCoord(map.spawns.default.x, map.spawns.default.z, u);
  const loX = map.bounds.minX / u + cfg.paddingWorld;
  const hiX = map.bounds.maxX / u - cfg.paddingWorld;
  const loZ = map.bounds.minZ / u + cfg.paddingWorld;
  const hiZ = map.bounds.maxZ / u - cfg.paddingWorld;
  nodes.forEach((n, i) => {
    assert.ok(n.xWorld >= loX && n.xWorld <= hiX && n.zWorld >= loZ && n.zWorld <= hiZ, `${label}: node ${i} outside padded bounds`);
    const w = encodeFieldCoord(n.xWorld, n.zWorld, u);
    assert.equal(isFieldPointClear(map, w.x, w.z), true, `${label}: node ${i} center blocked`);
    const reachable = standOffsets.some(([ox, oz]) => {
      const o = encodeFieldCoord(n.xWorld + ox, n.zWorld + oz, u);
      return isFieldPointClear(map, o.x, o.z);
    });
    assert.ok(reachable, `${label}: node ${i} has no standing spot`);
    assert.ok(Math.hypot(n.xWorld - spawn.x, n.zWorld - spawn.z) >= cfg.spawnExclusionRadiusWorld, `${label}: node ${i} inside spawn exclusion`);
    if (avoid) assert.ok(Math.hypot(n.xWorld - avoid.x, n.zWorld - avoid.z) >= cfg.playerAvoidRadiusWorld, `${label}: node ${i} too close to player`);
    assert.equal(n.hp, n.maxHp);
    assert.equal(n.maxHp, ORE_VEINS[n.tier].maxHp);
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(n.xWorld - nodes[j].xWorld, n.zWorld - nodes[j].zWorld);
      assert.ok(d >= cfg.minNodeDistanceWorld, `${label}: nodes ${i}/${j} only ${d.toFixed(2)} apart`);
    }
  });
}

check('spawnRandomOreNodesWorld stays valid across 500 seeded runs', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const rng = seeded(seed);
    const lifeLevel = 1 + (seed % LIFE_MAX_LEVEL);
    const first = spawnRandomOreNodesWorld(map, cfg, [], 3, { rng, lifeLevel });
    const second = spawnRandomOreNodesWorld(map, cfg, first, cfg.maxNodes - first.length, { rng, lifeLevel });
    const all = [...first, ...second];
    assert.ok(all.length >= 1 && all.length <= cfg.maxNodes, `seed ${seed}: ${all.length} nodes`);
    assert.equal(new Set(all.map((n) => n.id)).size, all.length, `seed ${seed}: duplicate ids`);
    assertNodesValid(all, `seed ${seed}`);
  }
});

check('spawnRandomOreNodesWorld respects the avoid point and nearly fills the map', () => {
  const avoid = { x: 0, z: 0 };
  let filled = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const nodes = spawnRandomOreNodesWorld(map, cfg, [], cfg.maxNodes, { rng: seeded(seed), avoidPointWorld: avoid });
    assertNodesValid(nodes, `avoid seed ${seed}`, avoid);
    if (nodes.length >= cfg.maxNodes - 2) filled++;
  }
  assert.ok(filled >= 190, `all but two nodes must almost always fit, got ${filled}/200`);
});

check('spawnRandomOreNodesWorld is deterministic for the same seed', () => {
  const run = () => spawnRandomOreNodesWorld(map, cfg, [], 6, { rng: seeded(4242), lifeLevel: 12, avoidPointWorld: { x: 3, z: 2 } });
  assert.deepEqual(run(), run());
  assert.notDeepEqual(run(), spawnRandomOreNodesWorld(map, cfg, [], 6, { rng: seeded(4243), lifeLevel: 12, avoidPointWorld: { x: 3, z: 2 } }));
  let n = 0;
  const custom = spawnRandomOreNodesWorld(map, cfg, [], 2, { rng: seeded(1), nextId: () => `custom_${++n}` });
  assert.deepEqual(custom.map((x) => x.id), ['custom_1', 'custom_2']);
});

check('spawnRandomOreNodesWorld avoids ids already used by existing nodes', () => {
  const [first] = spawnRandomOreNodesWorld(map, cfg, [], 1, { rng: seeded(9) });
  const [second] = spawnRandomOreNodesWorld(map, cfg, [first], 1, { rng: seeded(10) });
  assert.notEqual(first.id, second.id);
});

check('findStandingPointForNodeWorld returns a clear, adjacent standing point for spawned nodes', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const n of spawnRandomOreNodesWorld(map, cfg, [], cfg.maxNodes, { rng: seeded(seed) })) {
      const p = findStandingPointForNodeWorld(map, n.xWorld, n.zWorld);
      assert.ok(p, 'spawned node must be reachable');
      assert.ok(Math.abs(Math.hypot(p.x - n.xWorld, p.z - n.zWorld) - 0.9) < 1e-9, 'offset is 0.9 world units');
      const wire = encodeFieldCoord(p.x, p.z, u);
      assert.ok(isFieldPointClear(map, wire.x, wire.z));
    }
  }
  const hi = map.bounds.maxX / u + 50;
  assert.equal(findStandingPointForNodeWorld(map, hi, hi), null, 'out-of-bounds node has no standing point');
});

check('spawnRandomOreNodesWorld terminates cleanly on a saturated map', () => {
  const dense = { ...cfg, minNodeDistanceWorld: 8 };
  const nodes = spawnRandomOreNodesWorld(map, dense, [], 500, { rng: seeded(7), maxAttemptsPerNode: 40 });
  assert.ok(nodes.length > 0 && nodes.length < 500, `got ${nodes.length}`);
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      assert.ok(Math.hypot(nodes[i].xWorld - nodes[j].xWorld, nodes[i].zWorld - nodes[j].zWorld) >= 8);
    }
  }
  const more = spawnRandomOreNodesWorld(map, dense, nodes, 50, { rng: seeded(8), maxAttemptsPerNode: 40 });
  assert.ok(more.length < 50);
  assert.deepEqual(spawnRandomOreNodesWorld(map, cfg, [], 0), []);
  assert.deepEqual(spawnRandomOreNodesWorld(map, cfg, [], -3), []);
  const huge = { ...cfg, paddingWorld: 99 };
  assert.deepEqual(spawnRandomOreNodesWorld(map, huge, [], 3, { rng: seeded(1) }), [], 'no padded area, no nodes');
});

// ── Hits and drops ──
check('applyOreNodeHit clamps HP at 0 and reports breaks', () => {
  const node = { id: 'a', tier: 'copper_vein', xWorld: 1, zWorld: 1, hp: 30, maxHp: 30 };
  const hit = applyOreNodeHit(node, 10);
  assert.deepEqual([hit.next.hp, hit.dealt, hit.broken], [20, 10, false]);
  assert.equal(node.hp, 30, 'input is not mutated');
  const over = applyOreNodeHit({ ...node, hp: 4 }, 24);
  assert.deepEqual([over.next.hp, over.dealt, over.broken], [0, 4, true]);
  const dead = applyOreNodeHit({ ...node, hp: 0 }, 10);
  assert.deepEqual([dead.next.hp, dead.dealt], [0, 0]);
  assert.equal(applyOreNodeHit(node, -5).next.hp, 30);
  assert.equal(applyOreNodeHit(node, Number.NaN).next.hp, 30);
  let n = { ...node };
  let swings = 0;
  while (!applyOreNodeHit(n, miningPowerForLifeLevel(1)).broken) {
    n = applyOreNodeHit(n, miningPowerForLifeLevel(1)).next;
    swings++;
  }
  assert.ok(swings >= 2, 'a Lv.1 miner needs several swings for copper');
});

check('rollOreNodeDrops is deterministic and only yields valid items', () => {
  for (const tier of Object.keys(ORE_VEINS)) {
    const def = ORE_VEINS[tier];
    assert.deepEqual(rollOreNodeDrops(tier, 10, seeded(5)), rollOreNodeDrops(tier, 10, seeded(5)));
    let sawBonus = false;
    let sawStone = false;
    for (let seed = 1; seed <= 400; seed++) {
      const { drops, lifeExp } = rollOreNodeDrops(tier, 1 + (seed % 30), seeded(seed));
      assert.equal(lifeExp, def.lifeExp);
      assert.ok(drops.length >= 1);
      const primary = drops[0];
      assert.equal(primary.materialId, def.primaryMat);
      assert.ok(primary.amount >= def.minDrops && primary.amount <= def.maxDrops);
      for (const d of drops) {
        assert.ok(RARITIES.has(d.rarity));
        assert.ok(Number.isInteger(d.amount) && d.amount > 0);
        assert.ok(typeof d.name === 'string' && d.name.length > 0 && /^#[0-9A-Fa-f]{6}$/.test(d.color));
        if (d.kind === 'life_material') assert.ok(LIFE_MATERIAL_IDS.includes(d.materialId));
        else assert.equal(d.kind, 'enhance_stone');
      }
      if (drops.some((d) => d.materialId === def.bonusMat)) sawBonus = true;
      if (drops.some((d) => d.kind === 'enhance_stone')) sawStone = true;
    }
    assert.equal(sawBonus, true, `${tier} never rolled its bonus material`);
    assert.equal(sawStone, def.enhanceStoneChance > 0, `${tier} enhance stone presence`);
  }
});

check('rollOreVeinTier keeps every tier reachable and shifts gently with level', () => {
  const tally = (lv) => {
    const counts = { copper_vein: 0, salt_vein: 0, iron_vein: 0, quartz_vein: 0 };
    const rng = seeded(99);
    for (let i = 0; i < 20000; i++) counts[rollOreVeinTier(lv, rng)]++;
    return counts;
  };
  const low = tally(1);
  const high = tally(LIFE_MAX_LEVEL);
  for (const c of [low, high]) for (const tier of Object.keys(c)) assert.ok(c[tier] > 0, tier);
  assert.ok(high.copper_vein < low.copper_vein);
  assert.ok(high.quartz_vein > low.quartz_vein);
  assert.ok(Math.abs(low.copper_vein / 20000 - 0.45) < 0.03);
  assert.equal(rollOreVeinTier(Number.NaN, () => 0), 'copper_vein');
  assert.equal(rollOreVeinTier(1, () => 0.999999), 'quartz_vein');
});

// ── Logging (벌목) ──
const lumber = FIELD_MAPS.solaris_lumber;
const TREE_TIERS = ['pine_tree', 'oak_tree', 'sunwood_tree'];
const ORE_TIER_IDS = ['copper_vein', 'salt_vein', 'iron_vein', 'quartz_vein'];

check('LIFE_MATERIALS holds 5 mining + 7 logging + 6 farming + 10 fishing + 6 ranch materials', () => {
  assert.equal(LIFE_MATERIAL_IDS.length, 34);
  assert.equal(LIFE_MATERIAL_IDS.filter((id) => LIFE_MATERIALS[id].kind === '목축').length, 6);
  assert.equal(LIFE_MATERIAL_IDS.filter((id) => LIFE_MATERIALS[id].kind === '농사').length, 6);
  const byKind = (k) => LIFE_MATERIAL_IDS.filter((id) => LIFE_MATERIALS[id].kind === k);
  assert.equal(byKind('채광').length, 5);
  assert.deepEqual(byKind('벌목'), ['pine_log', 'oak_log', 'amber_sap', 'brown_cap', 'milk_cap', 'acorn', 'sun_heartwood']);
  for (const id of LIFE_MATERIAL_IDS) {
    assert.equal(LIFE_MATERIALS[id].id, id);
    assert.ok(RARITIES.has(LIFE_MATERIALS[id].rarity));
    assert.ok(isLifeMaterialId(id));
  }
});

check('LOGGING_TREES and GATHER_NODES are consistent', () => {
  assert.deepEqual(Object.keys(LOGGING_TREES), TREE_TIERS);
  assert.equal(Object.keys(GATHER_NODES).length, 9);
  for (const t of TREE_TIERS) {
    const d = GATHER_NODES[t];
    assert.equal(d.id, t);
    assert.equal(d.activity, 'logging');
    assert.equal(LIFE_MATERIALS[d.primaryMat].kind, '벌목');
    assert.equal(LIFE_MATERIALS[d.bonusMat].kind, '벌목');
    assert.ok(d.maxHp > 0 && d.heightWorld > 0 && d.baseWeight + d.levelShift > 0);
  }
  for (const t of ORE_TIER_IDS) {
    assert.equal(GATHER_NODES[t].activity, 'mining');
    assert.equal(GATHER_NODES[t].maxHp, ORE_VEINS[t].maxHp);
    assert.equal(GATHER_NODES[t].primaryMat, ORE_VEINS[t].primaryMat);
  }
  assert.deepEqual([30, 50, 75], TREE_TIERS.map((t) => LOGGING_TREES[t].maxHp));
});

check('logging rolls only tree or mushroom tiers and mining rolls only ore tiers', () => {
  const rng = seeded(7);
  for (let i = 0; i < 3000; i++) {
    assert.ok([...TREE_TIERS,'brown_cap','milk_cap'].includes(rollGatherNodeTier('logging', 1 + (i % 30), rng)));
    assert.ok(ORE_TIER_IDS.includes(rollGatherNodeTier('mining', 1 + (i % 30), rng)));
  }
});

check('solaris_lumber fills its map with standing offsets across 500 seeded runs', () => {
  assert.equal(lumber.mining.activity, 'logging');
  for (let seed = 1; seed <= 500; seed++) {
    const nodes = spawnRandomGatherNodesWorld(lumber, lumber.mining, [], lumber.mining.maxNodes, { rng: seeded(seed), lifeLevel: 1 + (seed % 30) });
    assert.ok(nodes.length >= lumber.mining.maxNodes * 0.75, `seed ${seed}: ${nodes.length}`);
    for (const zone of lumber.mining.zones) {
      const inside = nodes.filter((n) => n.xWorld >= zone.x0 && n.xWorld <= zone.x1 && n.zWorld >= zone.z0 && n.zWorld <= zone.z1);
      assert.ok(inside.length <= zone.max, `seed ${seed}: a zone is overfull`);
    }
    for (const n of nodes) {
      assert.ok([...TREE_TIERS,'brown_cap','milk_cap'].includes(n.tier), `seed ${seed}: ${n.tier}`);
      assert.ok(n.id.startsWith('tree_'));
      assert.equal(n.maxHp, GATHER_NODES[n.tier].maxHp);
      assert.ok(findStandingPointForNodeWorld(lumber, n.xWorld, n.zWorld), `seed ${seed}: no standing point`);
      const w = encodeFieldCoord(n.xWorld, n.zWorld, lumber.units);
      assert.equal(isFieldPointClear(lumber, w.x, w.z), true);
    }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      assert.ok(Math.hypot(nodes[i].xWorld - nodes[j].xWorld, nodes[i].zWorld - nodes[j].zWorld) >= lumber.mining.minNodeDistanceWorld);
    }
  }
});

check('rollGatherNodeDrops works for all tree tiers', () => {
  for (const t of TREE_TIERS) {
    const def = LOGGING_TREES[t];
    const rng = seeded(31);
    for (let i = 0; i < 300; i++) {
      const { drops, lifeExp } = rollGatherNodeDrops(t, 1 + (i % 30), rng);
      assert.equal(lifeExp, def.lifeExp);
      assert.equal(drops[0].materialId, def.primaryMat);
      assert.ok(drops[0].amount >= def.minDrops && drops[0].amount <= def.maxDrops);
      const extraMats = (def.extraDrops ?? []).map((e) => e.mat);
      for (const d of drops.slice(1)) {
        if (d.kind === 'life_material') assert.ok(d.materialId === def.bonusMat || extraMats.includes(d.materialId), d.materialId);
        else assert.equal(def.enhanceStoneChance > 0, true);
      }
    }
  }
  assert.deepEqual(rollGatherNodeDrops('pine_tree', 1, () => 0.999).drops.map((d) => d.materialId), ['pine_log']);
  assert.equal(rollGatherNodeDrops('sunwood_tree', 1, () => 0).drops.at(-1).kind, 'enhance_stone');
});

check('oak trees drop an acorn 60% of the time on top of their usual loot; other trees never do', () => {
  const oak = LOGGING_TREES.oak_tree;
  assert.deepEqual(oak.extraDrops, [{ mat: 'acorn', chance: 0.6, min: 1, max: 1 }]);
  assert.deepEqual([oak.primaryMat, oak.bonusMat, oak.bonusChance, oak.enhanceStoneChance], ['oak_log', 'amber_sap', 0.2, 0.04]);
  assert.equal(LIFE_MATERIALS.acorn.rarity, 'common');
  // Every roll lands: the log, amber sap, the enhance stone, and the acorn after them.
  assert.deepEqual(rollGatherNodeDrops('oak_tree', 1, () => 0).drops.map((d) => d.materialId ?? d.kind), ['oak_log', 'amber_sap', 'enhance_stone', 'acorn']);
  assert.deepEqual(rollGatherNodeDrops('oak_tree', 1, () => 0.999).drops.map((d) => d.materialId), ['oak_log']);
  // The acorn is the fourth draw: just under and at 0.6.
  const seq = (...v) => { let i = 0; return () => v[i++] ?? 0.999; };
  assert.deepEqual(rollGatherNodeDrops('oak_tree', 1, seq(0.999, 0.999, 0.999, 0.599)).drops.map((d) => d.materialId), ['oak_log', 'acorn']);
  assert.deepEqual(rollGatherNodeDrops('oak_tree', 1, seq(0.999, 0.999, 0.999, 0.6)).drops.map((d) => d.materialId), ['oak_log']);
  const rng = seeded(77);
  const N = 20000;
  let acorns = 0;
  let sap = 0;
  for (let i = 0; i < N; i++) {
    const { drops } = rollGatherNodeDrops('oak_tree', 1, rng);
    assert.equal(drops[0].materialId, 'oak_log');
    const a = drops.filter((d) => d.materialId === 'acorn');
    assert.ok(a.length <= 1 && (a[0]?.amount ?? 1) === 1);
    acorns += a.length;
    if (drops.some((d) => d.materialId === 'amber_sap')) sap++;
  }
  assert.ok(Math.abs(acorns / N - 0.6) < 0.02, `acorn rate ${acorns / N}`);
  assert.ok(Math.abs(sap / N - 0.2) < 0.02, `sap rate ${sap / N}`);
  for (const t of ['pine_tree', 'sunwood_tree']) {
    assert.equal(LOGGING_TREES[t].extraDrops, undefined);
    const r = seeded(9);
    for (let i = 0; i < 2000; i++) assert.ok(!rollGatherNodeDrops(t, 1 + (i % 30), r).drops.some((d) => d.materialId === 'acorn'), t);
    assert.ok(!rollGatherNodeDrops(t, 1, () => 0).drops.some((d) => d.materialId === 'acorn'), t);
  }
  for (const t of ORE_TIER_IDS) assert.equal(GATHER_NODES[t].extraDrops, undefined);
  // Variable-quantity extraDrops: omitted/reversed/non-finite bounds and rng === 1 clamp safely.
  const oakExtra = LOGGING_TREES.oak_tree.extraDrops;
  try {
    LOGGING_TREES.oak_tree.extraDrops = [
      { mat: 'acorn', chance: 1 },
      { mat: 'acorn', chance: 1, min: 4, max: 2 },
      { mat: 'acorn', chance: 1, min: Number.NaN, max: 3 },
      { mat: 'acorn', chance: 1, min: 2, max: 5 },
    ];
    const r = seq(0.999, 0.999, 0.999, 0.5, 0.5, 0.5, 1, 0.5, 1);
    const got = rollGatherNodeDrops('oak_tree', 1, r).drops.filter((d) => d.materialId === 'acorn').map((d) => d.amount);
    assert.deepEqual(got, [1, 4, 3, 5]);
  } finally {
    LOGGING_TREES.oak_tree.extraDrops = oakExtra;
  }
});

check('solaris_mine stays backward compatible and deterministic', () => {
  assert.equal(cfg.activity, 'mining');
  const run = () => spawnRandomOreNodesWorld(map, cfg, [], 6, { rng: seeded(555), lifeLevel: 9 });
  const a = run();
  assert.deepEqual(a, run());
  assert.deepEqual(a, spawnRandomGatherNodesWorld(map, cfg, [], 6, { rng: seeded(555), lifeLevel: 9 }));
  for (const n of a) { assert.ok(ORE_TIER_IDS.includes(n.tier)); assert.ok(n.id.startsWith('ore_')); }
  assert.deepEqual(rollOreNodeDrops('iron_vein', 5, seeded(3)), rollGatherNodeDrops('iron_vein', 5, seeded(3)));
  assert.equal(rollOreVeinTier(10, seeded(8)), rollGatherNodeTier('mining', 10, seeded(8)));
});

console.log(`\nALL ${passed} life/mining tests PASSED.`);
