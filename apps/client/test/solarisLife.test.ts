import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getQuestDef, applyQuestEvent, assignDailies, claimQuestEntry, createQuestState, drawDailies, parseQuestState,
  questsOfPeriod, rolloverQuestState, FIELD_MAPS, castSpot, rollFishingCatch, PRODUCE_PRICES,
  petFoodOf, rollGatherNodeDrops, FOOD_DEFS, INGREDIENT_GROUPS, LIFE_MATERIALS, FARM_CROPS,
} from '@moratorium/shared';
import { Cooking, cookingHeat, FEAST, type DishId } from '../src/game/restaurantGame.ts';

test('KST rollover, active claims only, weekly continuity and stable player draws', () => {
  const now = Date.parse('2027-01-01T14:59:59Z');
  let state = assignDailies(createQuestState(now), 'p1', false, now);
  const adopted = parseQuestState(state, now, true);
  assert.deepEqual(adopted.dailyIds, state.dailyIds);
  assert.equal(adopted.hasPet, false);
  assert.equal(parseQuestState(adopted, now + 1000, true).hasPet, true);
  assert.equal(assignDailies(adopted, 'p1', true, now + 1000).hasPet, true);
  const jobs = questsOfPeriod('daily', state);
  assert.equal(jobs.length, 3);
  assert.equal(jobs.reduce((n, q) => n + q.rewards.gold, 0), 510);
  assert.equal(jobs.reduce((n, q) => n + q.rewards.stones, 0), 4);
  assert.equal(jobs.reduce((n, q) => n + q.rewards.shards, 0), 6);
  assert.equal(jobs.reduce((n, q) => n + q.rewards.light, 0), 205);
  assert.deepEqual(jobs.flatMap(q => q.rewards.potions ?? []), [{ id: 'mp_minor', qty: 5 }]);
  for (const job of jobs) assert.deepEqual(getQuestDef(job.id, state)?.rewards, job.rewards);
  assert.notDeepEqual(state.dailyIds, drawDailies('p2', state.dailyKey, false));
  const q = jobs[0];
  state = applyQuestEvent(state, q.metric, q.target, now);
  const paid = claimQuestEntry(state, q.id)!;
  assert.ok(paid);
  assert.equal(claimQuestEntry(parseQuestState(JSON.parse(JSON.stringify(paid)), now), q.id), null);
  const other = questsOfPeriod('daily').find(t => !state.dailyIds!.includes(t.id))!;
  assert.equal(claimQuestEntry(applyQuestEvent(state, other.metric, 999, now), other.id), null);
  const weekly = applyQuestEvent(paid, 'cook', 1, now);
  const tomorrow = rolloverQuestState(weekly, now + 1000);
  assert.notEqual(tomorrow.dailyKey, paid.dailyKey);
  assert.deepEqual(tomorrow.progress.wq_cook, weekly.progress.wq_cook);
  assert.equal(tomorrow.progress[q.id].claimed, false);
  for (let i = 0; i < 500; i++) {
    const ids = drawDailies(String(i), state.dailyKey, false);
    assert.equal(new Set(ids).size, 3);
    assert.ok(!ids.some(id => id === 'dq_petMeal' || id === 'dq_stroke'));
  }
});
test('deck is fishable, pools do not cross, same payout for the same rarity', () => {
  const map = FIELD_MAPS.solaris_fishing;
  const ferry = map.layout!.warps.find(w => w.id === 'coastal_ferry')!;
  assert.ok(castSpot(map, ferry.b.landX, ferry.b.landZ));
  const sea = new Set();
  for (const lv of [1, 30]) for (let n = 0; n < 200; n++)for (const sub of [.1, .9]) {
    const rng = () => { let i = 0; return () => i++ === 0 ? n / 200 : sub };
    const lake = rollFishingCatch(lv, 0, rng()), salt = rollFishingCatch(lv, 0, rng(), true);
    assert.equal(lake.rarity, salt.rarity);
    assert.equal(lake.lifeExp, salt.lifeExp);
    assert.equal(PRODUCE_PRICES[lake.materialId], PRODUCE_PRICES[salt.materialId]);
    assert.ok(!(INGREDIENT_GROUPS.fish.ids as readonly string[]).includes(salt.materialId));
    sea.add(salt.materialId);
  }
  assert.equal(sea.size, 6);
});
test('new crops, both mushroom varieties and prepared foods have feeding values', () => {
  for (const id of ['tomato', 'potato', 'strawberry'] as const) {
    assert.equal(FARM_CROPS[id].materialId, id);
    assert.equal(petFoodOf(id)?.stage, 0);
  }
  for (const id of INGREDIENT_GROUPS.mushroom.ids) {
    assert.equal(rollGatherNodeDrops(id, 1).drops[0].amount, 2);
    assert.equal(petFoodOf(id)?.name, LIFE_MATERIALS[id].name);
  }
  for (const id of Object.keys(FEAST)) {
    assert.ok(FOOD_DEFS.some(item => item.id === id));
    assert.equal(petFoodOf(id)?.fullness, 50);
  }
});
for (const id of Object.keys(FEAST) as DishId[]) test(id + ' can be completed without a pointer and keeps no strokes next time', () => {
  const cook = new Cooking(id);
  for (let k = 0; k < 12 && !cook.ready; k++) {
    assert.ok(!cook.canNext);
    if (cookingHeat(cook.phase)) {
      cook.press(); assert.equal(cook.press(), false);
      for (let t = 0; t < 50; t++)cook.tick(.1);
      assert.ok(cook.heat > .58 && cook.heat < .88);
      cook.press();
    } else {
      for (let n = 0; n < cook.target; n++)assert.ok(cook.press());
      assert.ok(cook.canNext);
      cook.next();
    }
  }
  assert.ok(cook.ready);
  assert.equal(cook.press(), false);
  assert.deepEqual(new Cooking(id).strokes, {});
});
