#!/usr/bin/env node
/**
 * Auto skill choice and dungeon balance checks (docs/13, docs/11). Uses the real @moratorium/shared build.
 * Usage: npm run test:skills   (build shared first: npm run -s build -w packages/shared)
 */
import * as S from '@moratorium/shared';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b));
// --- class data: one bar for all, everything open from Lv.1 ---
for (const cid of ['knight', 'healer', 'mage', 'archer']) {
  const bar = S.getSkillBar(cid);
  eq(bar.length, 6, cid + ' six places');
  eq(bar.filter(Boolean).map((s) => s.unlockLevel), bar.filter(Boolean).map(() => 1), cid + ' open from Lv.1');
  eq(bar[2].slotType, 'ultimate', cid + ' ultimate on R');
  eq(bar[3].kind, 'reposition', cid + ' moves with Space');
  eq(bar.map((s) => s?.cooldownSec ?? null), [7, 20, 60, 5, 25, cid === 'healer' ? 8 : null], cid + ' cooldowns');
}
eq(S.dropOldSkillChoice({ a: 1, skillLoadout: ['knight_q'], autoSkillIds: [], skillUnlocksSeen: [], skillWindowSeenLevel: 3 }), { a: 1 }, 'old choices leave the save');
{ const p = { a: 1 }; ok(S.dropOldSkillChoice(p) === p, 'same object when nothing is old'); }

// --- auto choice, with skills made for the test ---
const sk = (id, when, priority, mpCost, more = {}) => ({ id, ai: { when, priority, ...(more.value != null ? { value: more.value } : {}) }, mpCost, cooldownSec: 5, range: 200, slotType: 'normal', fx: {}, ...more });
const ctx = (o = {}) => ({ mp: 200, maxMp: 200, hpRatio: 1, cooldowns: [0, 0, 0, 0, 0, 0], readyAt: [0, 0, 0, 0, 0, 0], enemiesInRange: () => 3, ...o });
const bar = [sk('a', 'always', 3, 10), sk('b', 'always', 3, 20), sk('ult', 'always', 9, 35, { slotType: 'ultimate' }), sk('dodge', 'incomingHit', 3, 10, { fx: { move: { invulnSec: 0.3 } } }), sk('near', 'enemiesNear', 2, 10, { value: 2 }), sk('heal', 'hpBelow', 3, 10, { value: 0.7 })];
const cd = (...on) => bar.map((_, i) => (on.includes(i) ? 9 : 0));
eq(S.pickAutoSkill(bar, ctx()), 2, 'ultimate first');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(2), hpRatio: 0.5 })), 5, 'heal when low');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(2), incomingHitSec: 0.25 })), 3, 'dodge in time');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(2), incomingHitSec: 0.4 })), 0, 'not before its i-frames cover the hit');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(2), readyAt: [5, 1, 0, 0, 0, 0] })), 1, 'longest idle of the same priority');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(0, 1, 2), enemiesInRange: () => 1 })), null, 'not enough enemies near');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: cd(0, 1, 2) })), 4, 'enough enemies near');
eq(S.pickAutoSkill(bar, ctx({ cooldowns: [0, 0, 1, 0, 0, 0], mp: 40, readyAt: [0, 1, 0, 0, 0, 0] })), null, 'MP kept for the ultimate');
eq(S.pickAutoSkill(bar, ctx({ survivalOnly: true })), null, 'on the way: no attack');
eq(S.pickAutoSkill(bar.map((s, i) => (i === 2 ? null : s)), ctx()), 0, 'empty places are skipped');
eq(S.autoEngageDistance(bar, ctx({ cooldowns: cd(2), enemiesInRange: () => 0 }), { standoff: 230, aliveEnemies: 3 }), 100, 'steps in for a short reach');
eq(S.autoEngageDistance(bar, ctx({ cooldowns: cd(2), enemiesInRange: () => 0 }), { standoff: 230, aliveEnemies: 1 }), null, 'not for too few');
{ const t = new S.SkillSlotTimers(); t.start(1, 20); t.hasten(1, 8, 0); eq(t.cooldowns[1], 12, 'hasten'); t.hasten(1, Infinity, 3); ok(t.isReady(1) && t.readyAt[1] === 3, 'hasten to ready'); t.hasten(-1, 5, 0); }

// --- zone balance (docs/11 §14): enemy hit mitigation, recommended power, under-level reward cap ---
{
  eq(S.computeEnemyHitDamage(100, 0), 100, 'hit: no DEF → full ATK');
  eq(S.computeEnemyHitDamage(100, 100), 50, 'hit: DEF = K halves damage');
  eq(S.computeEnemyHitDamage(3, 10000), 1, 'hit: floor 1 (DEF never zeroes damage)');
  eq(S.computeEnemyHitDamage(NaN, -5), 1, 'hit: garbage input stays safe');
  ok(S.computeEnemyHitDamage(228, 297) > 5, 'hit: Z5 mob still hurts an end-of-zone epic+5 build (old floor was 5)');

  // recommendedPower = previous zone maxLv + previous-zone epic set +3 (lowest class) × 0.8, ±5 % of the stored value.
  // Affix rolls use Math.random inside the generator: swap in a seeded PRNG for this block so the
  // result is identical on every run (a gear-curve change still trips it on purpose).
  const outfit = Object.fromEntries(Object.entries(S.STARTER_CLASSES).map(([id, c]) => [id, c.defaultOutfit]));
  const weapon = Object.fromEntries(Object.entries(S.STARTER_CLASSES).map(([id, c]) => [id, c.defaultWeapon]));
  const avgPower = (cls, level, zoneId, rarity, enh, n = 30) => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const gear = S.createEmptyGear();
      for (const slot of S.EQUIP_SLOTS) {
        const it = S.rollEquipmentDropForZone(zoneId, false, { forceRarity: rarity, slot }).item;
        it.enhanceLevel = enh;
        gear[slot] = it;
      }
      sum += S.computeCombatPower({ classId: cls, level, appearance: { outfit: outfit[cls], weapon: weapon[cls] }, equippedGear: gear });
    }
    return sum / n;
  };
  const realRandom = Math.random;
  let seed = 0x5eed1234;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = seed;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  try {
    const Z = S.DUNGEON_ZONE_LIST;
    eq(Z[0].recommendedPower, 0, 'power: zone 1 has no recommendation');
    for (let i = 1; i < Z.length; i++) {
      const prev = Z[i - 1];
      const want = Math.min(...Object.keys(S.STARTER_CLASSES).map((c) => avgPower(c, prev.maxLevel, prev.id, 'epic', 3))) * 0.8;
      const got = Z[i].recommendedPower;
      ok(Math.abs(got - want) / want <= 0.05, `power: ${Z[i].id} recommendedPower ${got} within 5% of formula ${Math.round(want)}`);
      // a normal player arriving with previous-zone rare +3 already meets it (no "1 short" punishment path)
      ok(avgPower('healer', Z[i].minLevel, prev.id, 'rare', 3) >= got, `power: ${Z[i].id} reachable with previous-zone rare +3`);
    }
    ok(avgPower('knight', 6, 'zone1_forest', 'epic', 0) < Z[4].recommendedPower * 0.5, 'power: Lv.6 zone-1 epic set is far below zone 5');
  } finally {
    Math.random = realRandom;
  }

  // under-level reward cap
  const z5 = S.DUNGEON_ZONES.zone5_iris;
  const z1 = S.DUNGEON_ZONES.zone1_forest;
  const capped = S.getZoneKillRewards(z5, 6);
  eq([capped.mobExp, capped.bossExp, capped.mobGold, capped.bossGold, capped.capped], [z1.mobExp, z1.bossExp, z1.mobGold, z1.bossGold, true], 'reward: Lv.6 in zone 5 capped to zone 1');
  const own = S.getZoneKillRewards(z5, 25);
  eq([own.mobExp, own.capped], [z5.mobExp, false], 'reward: at minLevel uncapped');
  eq(S.getZoneKillRewards(z1, 30).mobExp, z1.mobExp, 'reward: over-level in a lower zone keeps that zone values');
  eq(S.getZoneKillRewards(z5, NaN).mobExp, z1.mobExp, 'reward: garbage level treated as Lv.1');
}

// --- zone pacing (docs/11 §15): fixed cycle rewards, zone gold units, loot orbs, dismantle by ilvl ---
{
  eq(S.stageScale(1), 1, 'stage: stage 1 = ×1');
  for (const cycle of [2, 14, 100, 10000]) {
    const scale = S.stageScale(cycle);
    eq(scale, 1, 'fixed zone stats and kill rewards at cycle ' + cycle);
    eq(S.gearOrbChance(false, scale), 0.05, 'fixed mob gear odds');
    eq(S.gearOrbChance(true, scale), 0.2, 'fixed boss gear odds before pity');
  }
  eq(S.stageScale(NaN), 1, 'stage: garbage → ×1');
  eq(S.gearOrbChance(false, 1), 0.05, 'gear: mob orb 5 % at stage 1');
  eq(S.gearOrbChance(false, 100), 0.5, 'gear: mob orb capped at 50 %');
  eq(S.gearOrbChance(true, 1), 0.2, 'gear: boss first orb 20 % at stage 1');
  eq(S.gearOrbChance(true, 9), 1, 'gear: boss first orb capped at 100 %');
  const mobPool = S.LOOT_ORB_TABLE.slice(0, S.MOB_LOOT_POOL_SIZE);
  ok(Math.abs(mobPool.reduce((a, r) => a + r.goldWeight, 0) / mobPool.length - 1) < 0.01, 'loot: mob orb gold weights average 1.0 (= zone.lootGoldUnit)');

  const Z = S.DUNGEON_ZONE_LIST;
  for (let i = 0; i < Z.length; i++) {
    const z = Z[i];
    ok(z.mobGold === z.lootGoldUnit && Math.abs(z.bossGold - z.mobGold * 6) < 1e-9, `gold: ${z.id} kill gold = 1 unit (boss 6)`);
    if (i > 0) {
      const p = Z[i - 1];
      for (const k of ['mobBaseHp', 'bossBaseHp', 'mobExp', 'bossExp', 'lootGoldUnit', 'targetExpPerMin', 'targetGoldPerHour']) {
        ok(z[k] > p[k], `pacing: ${z.id} ${k} grows over ${p.id}`);
      }
    }
  }

  const item = (ilvl, rarity = 'common') => ({ id: 'x', name: 'x', slot: 'head', rarity, levelReq: 1, ilvl, affixes: [], enhanceLevel: 0, enhanceFailCount: 0, atk: 0, def: 0, hp: 0, critRate: 0 });
  eq(S.dismantleItems([item(16)]).gold, 25, 'dismantle: zone 3 gear keeps the rarity base (×1.0)');
  eq(S.dismantleItems([item(4)]).gold, Math.round(25 * (28 / 76)), 'dismantle: zone 1 gear ×0.37');
  eq(S.dismantleItems([item(28, 'epic')]).gold, Math.round(180 * (124 / 76)), 'dismantle: zone 5 epic ×1.63');
  eq(S.dismantleItems([{ ...item(undefined), levelReq: 25 }]).gold, Math.round(25 * (124 / 76)), 'dismantle: legacy item without ilvl uses its set ilvl');
  eq(S.dismantleItems([item(4)]).stones, 1, 'dismantle: stones unchanged');
}

// --- healer sustain (docs/11 §16): no infinite heal cadence ---
{
  const w = S.STARTER_CLASSES.healer.skills.find((k) => k.kind === 'heal');
  const c = S.STARTER_CLASSES.healer; // the prayer heals by attack
  ok((w.powerMultiplier * c.baseAtk) / c.baseHp / w.cooldownSec <= 0.03, `healer: ${w.name} sustained heal ≤ 3 % max HP/s`);
  ok(w.description.includes(`${Math.round(w.powerMultiplier * 100)}%`), `healer: ${w.name} description matches heal %`);
  const heal = S.COMPANION_HEAL;
  ok(heal.cooldownSec >= 5 && heal.pct / heal.cooldownSec <= 0.03, 'companion heal: own cooldown, ≤ 3 % max HP/s');
  ok(heal.hpBelow > 0 && heal.hpBelow < 1, 'companion heal: HP threshold in (0, 1)');
}

// --- reward guards (docs/11 §17): market appraisal, weekly boss loot ---
{
  const gear = (rarity, ilvl, enhanceLevel = 0) => ({ id: 'x', rarity, ilvl, enhanceLevel });
  eq(S.appraiseMarketPrice(gear('epic', 16)), 360, 'market: price = dismantle gold x2');
  eq(S.appraiseMarketPrice(gear('epic', 16, 10)), 360, 'market: enhancement adds no value');
  ok(S.computeMarketNetGold(S.appraiseMarketPrice(gear('epic', 16))).netGold < 420, 'market: resale below the 420G listing (no buy-sell loop)');
  const mon = Date.parse('2026-12-07T00:00:00+09:00');
  const key = S.getKstWeekKey(mon);
  ok(S.canClaimWeeklyReward(undefined, mon), 'raid: first clear pays');
  ok(!S.canClaimWeeklyReward(key, mon + 6 * 86400000), 'raid: same KST week pays once');
  ok(S.canClaimWeeklyReward(key, mon + 7 * 86400000), 'raid: reopens next Monday');
  ok(!S.canClaimWeeklyReward(key, mon - 86400000), 'raid: rewound clock stays locked');
}

// --- starter dungeon (docs/11 §18): easy Lv.1–3 zone outside the progression, beginner set drops ---
{
  const z0 = S.DUNGEON_ZONES.zone0_meadow;
  const z1 = S.DUNGEON_ZONES.zone1_forest;
  ok(z0.isStarter && !S.DUNGEON_ZONE_LIST.includes(z0), 'starter: kept out of the progression list');
  eq(S.DUNGEON_SELECT_LIST[0].id, 'zone0_meadow', 'starter: listed first in dungeon select');
  ok(z0.mobBaseHp < z1.mobBaseHp && z0.bossBaseHp < z1.bossBaseHp && z0.mobBaseAtk < z1.mobBaseAtk && z0.bossBaseAtk < z1.bossBaseAtk, 'starter: easier than zone 1');
  eq([1, 3].map((l) => S.getRecommendedDungeonForLevel(l).id), ['zone0_meadow', 'zone0_meadow'], 'starter: recommended at Lv.1–3');
  eq(S.getRecommendedDungeonForLevel(4).id, 'zone1_forest', 'starter: Lv.4 moves on to zone 1');
  eq(S.getRecommendedZoneForLevel(1).id, 'zone1_forest', 'starter: offline income / reward caps still use zone 1');
  const set = S.GEAR_SETS.novice_meadow;
  const allowed = new Set(['weapon', 'head', 'top', 'bottom', 'shoes']);
  const slots = new Set();
  let allCommon = true;
  let pityKept = true;
  let weaker = true;
  for (let i = 0; i < 400; i++) {
    const { item, nextBossEpicPityCount } = S.rollEquipmentDropForZone('zone0_meadow', i % 2 === 0, { bossEpicPityCount: 3 });
    slots.add(item.slot);
    if (item.rarity !== 'common' || item.affixes.length > 0) allCommon = false;
    if (nextBossEpicPityCount !== 3) pityKept = false;
    const ref = S.rollEquipmentDropForZone('zone1_forest', false, { slot: item.slot, forceRarity: 'common', forceCritStat: 'critRate' }).item;
    const sum = (x) => x.atk + x.def + x.hp;
    if (sum(item) > sum(ref)) weaker = false;
  }
  eq([...slots].sort(), [...allowed].sort(), 'starter: drops weapon / head / top / bottom / shoes only');
  ok(allCommon, 'starter: every drop is common with no affixes');
  ok(pityKept, 'starter: boss drops leave the epic pity counter alone');
  ok(weaker, 'starter: beginner gear is weaker than zone 1 gear');
  ok(set.bonus4.atk < S.GEAR_SETS.dawn_forest.bonus4.atk && set.bonus2.hp < S.GEAR_SETS.dawn_forest.bonus2.hp, 'starter: set bonus lighter than zone 1');
}


console.log(`pass ${pass} fail ${fail}`);
if (fail > 0) process.exit(1);