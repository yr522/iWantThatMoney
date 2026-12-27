import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOOD_STACK, MEAL_MS, RESTAURANT_RECIPES, computeCharacterStats, createStarterProfile,
  foodChange, mailQuote, parcels, plateDish,
} from '@moratorium/shared';
import { Cooking, TAU } from '../src/game/restaurantGame.ts';

const [bread, stew] = RESTAURANT_RECIPES;
const profile = {
  ...createStarterProfile({ id:'cook', nickname:'셰프', classId:'knight', bio:'', appearance:{} }),
  level: 30, gold: 1000, wheat: 9, lifeMaterials: { wheat_grain: 2, fresh_milk: 1, amber_carrot: 2, golden_butter: 1 },
};

test('one serving uses farm and ranch stock, never gathered wheat, gold or quick crafting', () => {
  for (const recipe of RESTAURANT_RECIPES) {
    const id = recipe.id;
    assert.equal(foodChange(profile,'buy',id,1,0), null);
    assert.equal(foodChange(profile,'cook',id,1,0), null);
    assert.equal(plateDish({ ...profile,foodStock:{ [id]: FOOD_STACK } }, id), null);
    for (const [key] of recipe.ingredients) {
      const short = { ...profile,lifeMaterials:{ ...profile.lifeMaterials, [key]:0 } };
      assert.equal(plateDish(short,id), null);
    }
    const made = plateDish(profile,id)!;
    assert.equal(made.foodStock?.[id], 1);
    assert.equal(made.gold,profile.gold);
    assert.equal(made.wheat,9);
    for (const [key,n] of recipe.ingredients) {
      assert.equal(made.lifeMaterials?.[key],0);
      assert.equal(profile.lifeMaterials[key],n);
    }
    assert.equal(plateDish(made,id),null);
    assert.equal(mailQuote(parcels(made),[{ key:id, qty:1 }])?.fee,recipe.price/20);
  }
  assert.equal(plateDish(profile,'food_stew'),null);
});

test('restaurant food shares the single buff slot, expiry and replacement rules', () => {
  const both = plateDish(plateDish(profile,bread.id)!,stew.id)!;
  const ate = foodChange(both,'eat',bread.id,1,100)!;
  assert.equal(ate.activeBuff?.expiresAt,100+MEAL_MS);
  const base = computeCharacterStats(profile);
  const stats = computeCharacterStats(ate,{ includeBuff:true,now:101 });
  assert.equal(stats.maxHp,Math.round(base.maxHp*1.1));
  assert.equal(stats.atk,Math.round(base.atk*1.08));
  assert.equal(foodChange(ate,'eat',stew.id,1,101),null);
  const replaced = foodChange(ate,'eat',stew.id,1,101,true)!;
  assert.equal(computeCharacterStats(replaced,{includeBuff:true,now:102}).critBonus,base.critBonus+0.05);
  assert.deepEqual(computeCharacterStats(replaced,{includeBuff:true,now:101+MEAL_MS}),base);
});

function work(s: Cooking, times: number) {
  for (let i=0;i<times;i++) {
    assert.ok(s.press());
    s.tick(0.24);
  }
  for (let i=0;i<16;i++) s.tick(0.1);
}

test('bread requires the milk, five presses, three scores and a release in the gold band', () => {
  const s = new Cooking(bread.id);
  work(s,1);
  assert.equal(s.phase,'knead');
  work(s,5);
  assert.equal(s.phase,'score');
  work(s,3);
  assert.equal(s.phase,'bake');
  for (const [seconds,cancel] of [[0.1,false],[1.12,true],[1.6,false]] as const) {
    s.press(); s.tick(seconds); s.release(cancel);
    assert.equal(s.ready,false);
  }
  s.press(); s.tick(1.15); s.release();
  assert.ok(s.ready);
  assert.equal(s.press(),false);
});

test('stew counts two turns in either direction, ignoring lifts and backtracking', () => {
  for (const sign of [-1,1]) {
    const s = new Cooking(stew.id);
    work(s,6);
    assert.equal(s.phase,'butter');
    work(s,1);
    assert.equal(s.phase,'stir');
    for (let i=0;i<50;i++) {
      s.stir(0.7,0); s.stir(0.7,0.3); s.stir(0.7,0); s.release();
    }
    assert.ok(s.count<0.001);
    for (let i=0;i<=64;i++) s.stir(Math.cos(i*TAU/32)*0.7,sign*Math.sin(i*TAU/32)*0.7);
    s.tick(0.5);
    assert.equal(s.phase,'simmer');
    s.press(); s.tick(1.12); s.release();
    assert.ok(s.ready);
  }
});
