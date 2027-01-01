import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getQuestDef, applyQuestEvent, assignDailies, claimQuestEntry, createQuestState, drawDailies, parseQuestState,
  questsOfPeriod, rolloverQuestState, FIELD_MAPS, castSpot, rollFishingCatch, PRODUCE_PRICES,
  keepDailies, petFoodOf, rollGatherNodeDrops, FOOD_DEFS, INGREDIENT_GROUPS, LIFE_MATERIALS, FARM_CROPS, RESTAURANT_RECIPES,
} from '@moratorium/shared';
import { CHOPS, Cooking, cookingHeat, FEAST, GRATER, POT_LIFT, type DishId, type Step } from '../src/game/restaurantGame.ts';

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
test('a day begun with the old five dailies is finished with them, at their old rewards', () => {
  const now = Date.parse('2027-01-01T12:00:00Z'), old = createQuestState(now);
  old.progress.dq_dungeon = { questId: 'dq_dungeon', current: 1, claimed: false };
  const today = assignDailies(parseQuestState(JSON.parse(JSON.stringify(old)), now, false), 'p1', false, now);
  assert.deepEqual(questsOfPeriod('daily', today).map(q => q.id), ['dq_chat', 'dq_dye', 'dq_dungeon', 'dq_enhance', 'dq_cook']);
  assert.equal(getQuestDef('dq_dungeon', today)!.rewards.gold, 150);
  const paid = claimQuestEntry(today, 'dq_dungeon')!;
  assert.ok(paid);
  assert.equal(applyQuestEvent(paid, 'ore', 99, now), paid, 'new jobs wait for the next day');
  const next = assignDailies(paid, 'p1', false, now + 4 * 3600_000);
  assert.equal(questsOfPeriod('daily', next).length, 3);
  assert.equal(next.progress.dq_dungeon.claimed, false);
});
test('a save from an old page cannot wipe what was claimed today', () => {
  const now = Date.parse('2027-01-02T12:00:00Z');
  let mine = assignDailies(createQuestState(now), 'p1', false, now);
  const [job] = questsOfPeriod('daily', mine);
  mine = claimQuestEntry(applyQuestEvent(mine, job.metric, job.target, now), job.id)!;
  const old = applyQuestEvent(createQuestState(now), 'cook', 1, now);
  const kept = keepDailies(JSON.parse(JSON.stringify(mine)), old, now);
  assert.equal(kept.progress[job.id].claimed, true);
  assert.deepEqual(kept.dailyIds, mine.dailyIds);
  assert.deepEqual(kept.progress.wq_cook, old.progress.wq_cook);
  assert.equal(keepDailies(mine, mine, now), mine);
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
const wait = (cook: Cooking, seconds: number) => { for (let t = 0; t < seconds; t += 0.05) cook.tick(0.05); };
/** Does one step with presses alone, as Space and Enter do. */
function byKeys(cook: Cooking) {
  const { phase, index } = cook;
  if (cookingHeat(phase)) {
    cook.press();
    assert.equal(cook.press(), false);
    wait(cook, 5);
    assert.ok(cook.heat > 0.58 && cook.heat < 0.88);
    cook.press();
  } else if (cook.tipping) {
    cook.press();
    wait(cook, 4);
  } else if (phase === 'egg' || phase === 'eggs') {
    for (let n = 0; n < cook.target; n++) { cook.press(); wait(cook, 0.6); cook.press(); }
  } else for (let n = 0; n < cook.target; n++) assert.ok(cook.press());
  if (cook.index === index && !cook.ready) {
    wait(cook, POT_LIFT);
    assert.ok(cook.canNext);
    cook.next();
  }
}
const upTo = (id: DishId, step: Step) => {
  const cook = new Cooking(id);
  while (cook.phase !== step) byKeys(cook);
  return cook;
};
for (const id of Object.keys(FEAST) as DishId[]) test(id + ' can be completed without a pointer and keeps no strokes next time', () => {
  const cook = new Cooking(id);
  for (let k = 0; k < 12 && !cook.ready; k++) {
    assert.ok(!cook.canNext);
    byKeys(cook);
  }
  assert.ok(cook.ready);
  assert.equal(cook.press(), false);
  assert.deepEqual(new Cooking(id).strokes, {});
});
test('an egg is taken up first and breaks on the second press', () => {
  const cook = new Cooking('food_pasta');
  assert.ok(cook.press());
  assert.equal(cook.count, 0);
  assert.equal(cook.press(), false, 'it is still rising');
  wait(cook, 0.6);
  assert.equal(cook.hover, 1);
  assert.ok(cook.press());
  assert.equal(cook.count, 1);
  assert.ok(cook.canNext);
  assert.equal(cook.press(), false);
});
test('the noodle knife cuts straight from edge to edge wherever the pointer went', () => {
  const cook = upTo('food_pasta', 'noodle');
  cook.press({ a: { x: -0.4, z: 0.1 }, b: { x: 0.3, z: 0.2 } });
  const [{ a, b }] = cook.strokes.noodle!;
  assert.equal(a.x, 0.3);
  assert.equal(b.x, 0.3);
  assert.ok(a.z < -1.6 && b.z > 1.6);
});
test('the pot is lifted off the fire before the next step can start', () => {
  const cook = upTo('food_pasta', 'boil');
  cook.press(); wait(cook, 5); cook.press();
  assert.ok(cook.lifted && !cook.heating);
  assert.equal(cook.phase, 'boil');
  assert.ok(!cook.canNext);
  const { heat } = cook;
  wait(cook, POT_LIFT + 0.1);
  assert.equal(cook.heat, heat, 'it stops cooking');
  cook.next();
  assert.equal(cook.phase, 'milk');
});
for (const [id, step, then] of [['food_pizza', 'roast', 'basil'], ['food_cake', 'roast', 'cream'], ['food_gratin', 'roast', 'served'], ['food_omelet', 'fry', 'fold']] as const)
  test(id + ' comes off the fire and waits there until the cook goes on', () => {
    const cook = upTo(id, step);
    cook.press(); wait(cook, 5); cook.press();
    const { heat } = cook;
    wait(cook, 30);
    assert.ok(cook.lifted && !cook.heating && !cook.ready && cook.canNext);
    assert.equal(cook.phase, step);
    assert.equal(cook.heat, heat, 'it stops cooking');
    assert.equal(cook.press(), false, 'it does not go back in');
    cook.next();
    assert.equal(cook.ready ? 'served' : cook.phase, then);
  });
test('milk runs only while the jug is held over the pan, and tips by degrees', () => {
  const cook = upTo('food_pasta', 'milk');
  cook.drag = { side: 0, x: -1.2, lift: 1 };
  wait(cook, 1);
  assert.ok(cook.tilt > 0.1 && cook.tilt < 0.3);
  assert.equal(cook.milk, 0);
  cook.drag = { side: 0, x: 0, lift: 1 };
  wait(cook, 0.8);
  const some = cook.milk;
  assert.ok(some > 0.2 && some < 0.8);
  cook.release();
  wait(cook, 1);
  assert.equal(cook.milk, some);
  cook.drag = { side: 0, x: 0, lift: 1 };
  wait(cook, 2);
  assert.equal(cook.phase, 'grate');
});
test('the cheese never runs out, and what is grated never moves or disappears', () => {
  for (const id of ['food_pasta', 'food_gratin'] as const) {
    const cook = upTo(id, 'grate');
    cook.holdCheese(0, 0);
    cook.holdCheese(1, 0);
    cook.holdCheese(1, 0.9);
    assert.equal(cook.count, 0, 'beside the grater nothing comes off');
    cook.holdCheese(0, 0);
    let first = '';
    for (let n = 0; n < 400; n++) {
      cook.holdCheese(0, n % 2 ? 0.5 : -0.5);
      cook.tick(0.02);
      if (cook.count >= 20) first ||= JSON.stringify(cook.strokes.grate!.slice(0, 20));
    }
    assert.ok(cook.count > 1000);
    assert.ok(cook.strokes.grate!.length < 200, 'a full heap stops growing');
    assert.equal(JSON.stringify(cook.strokes.grate!.slice(0, 20)), first);
    cook.release();
    wait(cook, 1);
    assert.ok(cook.settled);
    assert.ok(Math.abs(cook.cheese.z) <= GRATER.face.z);
  }
});
test('the grater follows the pointer inside the dish, holds still while rubbed, and cheese lands under it', () => {
  const cook = upTo('food_pasta', 'grate');
  cook.moveGrater(9, GRATER.mid);
  wait(cook, 1);
  assert.ok(Math.abs(cook.grater.x - GRATER.range.x) < 0.01);
  const { x, z } = cook.grater;
  cook.holdCheese(0, 0);
  cook.moveGrater(-9, 0);
  for (let n = 0; n < 30; n++) { cook.holdCheese(0, n % 2 ? 0.4 : -0.4); cook.tick(0.05); }
  assert.deepEqual(cook.grater, { x, z });
  assert.ok(cook.strokes.grate!.length > 5 && cook.strokes.grate!.every(({ b }) => b.x > 0.4));
  cook.release();
  cook.moveGrater(-9, 0);
  wait(cook, 1);
  assert.ok(cook.grater.x < -0.7);
});
test('every tomato, potato, mushroom and strawberry of a recipe is cut in a step of its own', () => {
  const chopped = (id: keyof typeof FEAST, kind: string) => FEAST[id].filter((step) => (CHOPS as Partial<Record<Step, string>>)[step] === kind).length;
  const need = (id: keyof typeof FEAST, what: string) => {
    const recipe = RESTAURANT_RECIPES.find((r) => r.id === id)!;
    return [...recipe.ingredients, ...recipe.choices].find(([name]) => name === what)![1];
  };
  assert.equal(chopped('food_pizza', 'tomato'), need('food_pizza', 'tomato'));
  assert.equal(chopped('food_gratin', 'potato'), need('food_gratin', 'potato'));
  assert.equal(chopped('food_gratin', 'cap'), need('food_gratin', 'mushroom'));
  assert.equal(chopped('food_cake', 'strawberry'), need('food_cake', 'strawberry'));
});
