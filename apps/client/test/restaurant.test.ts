import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOOD_STACK, MEAL_MS, RESTAURANT_RECIPES, computeCharacterStats, createStarterProfile,
  foodChange, mailQuote, parcels, plateDish,
} from '@moratorium/shared';
import { Cooking, SHAKER, STEPS, TAU, vertical } from '../src/game/restaurantGame.ts';

const [bread, stew] = RESTAURANT_RECIPES;
const profile = {
  ...createStarterProfile({ id:'cook', nickname:'셰프', classId:'knight', bio:'', appearance:{} }),
  level: 30, gold: 1000, wheat: 9, lifeMaterials: { wheat_grain: 2, fresh_milk: 1, amber_carrot: 2, golden_butter: 1, salt: 1 },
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

import { ingredient, split, pieceGeometry } from '../src/game/kitchenCuts.ts';

test('finite diagonal strokes only split touched pieces, with closed cut faces',()=>{
  for (const butter of [true,false]) {
    const halves=split(ingredient(butter),{a:{x:-0.28,z:-0.6},b:{x:0.26,z:0.6}});
    assert.equal(halves.length,2);
    assert.equal(halves.flatMap(piece=>split(piece,{a:{x:0.51,z:0},b:{x:1.1,z:0}})).length,3);
    for (const piece of halves) {
      const {geo}=pieceGeometry(piece);
      assert.ok(geo.groups[1].count>0);
      assert.ok(geo.attributes.uv.array.every(Number.isFinite));
      geo.dispose();
    }
  }
});

function work(s: Cooking, times: number) {
  for (let i=0;i<times;i++) {
    assert.ok(s.press());
    s.tick(0.24);
  }
  for (let i=0;i<16;i++) s.tick(0.1);
}

function advance(s:Cooking, seconds:number) {
  for(let i=0;i<Math.round(seconds*50);i++) s.tick(0.02);
}

function finishHeat(s:Cooking) {
  assert.ok(s.press());
  advance(s,1.4);
  s.press();
  assert.ok(s.missed && s.heating && !s.ready);
  advance(s,2.38);
  assert.ok(s.press());
  assert.ok(s.ready && !s.heating);
  assert.equal(s.press(),false);
}

test('partial pour resumes, then knead, score and retrieve the loaf',()=>{
  const s=new Cooking(bread.id);
  s.press();
  advance(s,0.8);
  s.release();
  const partial=s.milk;
  advance(s,1);
  assert.ok(partial>0 && partial<1);
  assert.equal(s.milk,partial);
  s.press();
  advance(s,2.4);
  assert.equal(s.phase,'knead');
  work(s,5);
  assert.equal(s.phase,'score');
  for(const x of [0.53,-0.7,0.02,0.21,-0.22]) {
    assert.ok(s.press(vertical(x)));
    advance(s,0.28);
    assert.equal(s.press({a:{x,z:0},b:{x,z:0}}),false);
  }
  assert.equal(s.phase,'score');
  s.next();
  advance(s,1);
  assert.equal(s.marks.length,5);
  assert.equal(s.phase,'bake');
  s.drag={x:0,side:0,lift:0.8};
  s.press();
  s.release();
  assert.equal(s.ovenDepth,0.8);
  advance(s,0.2);
  assert.equal(s.ovenDepth,1);
  advance(s,5.8);
  assert.ok(Math.abs(s.heat-0.6125)<1e-6);
  assert.equal(s.burn,0);
  assert.ok(s.press() && s.ready);
  assert.equal(s.bakeResult,'노릇하게 잘 구워졌어요!');
});

test('oven holds at full char until removal and preserves the chosen result',()=>{
  for (const seconds of [2,8.6,12]) {
    const s=new Cooking(bread.id);
    s.index=3;
    s.drag={x:0,side:0,lift:1};
    s.press();
    s.release();
    assert.equal(s.ovenDepth,1);
    advance(s,seconds);
    if(seconds===2) assert.ok(s.heat<0.58 && !s.burn);
    if(seconds===8.6) assert.ok(s.burn>0 && s.burn<1);
    if(seconds===12) {
      advance(s,25);
      assert.equal(s.heat,1);
      assert.equal(s.burn,1);
      assert.ok(s.heating && !s.ready);
    }
    const at=s.heat;
    assert.ok(s.press() && s.ready);
    advance(s,2);
    assert.equal(s.heat,at);
    assert.equal(s.ovenDepth,0);
  }
});

test('there is no required count for decorative cuts or either ingredient',()=>{
  const s=new Cooking(stew.id);
  for(const phase of ['cut','second','butter']) {
    assert.equal(s.phase,phase);
    s.next();
    advance(s,0.45);
  }
  assert.equal(s.phase,'add');
});

test('two independent roots, butter, two separate bowls and stirring in either direction',()=>{
  for (const sign of [-1,1]) {
    const s=new Cooking(stew.id);
    for (const count of [10,4,3]) {
      assert.ok(s.slicing && s.canNext);
      work(s,count);
      assert.ok(s.canNext);
      s.next();
      advance(s,0.41);
    }
    assert.deepEqual(s.cuts.map(row=>row.length),[10,4,3]);
    assert.equal(s.phase,'add');
    work(s,1);
    assert.deepEqual(s.poured,[true,false]);
    work(s,1);
    assert.equal(s.phase,'season');
    s.next();
    advance(s,0.4);
    assert.equal(s.phase,'stir');
    for(let i=0;i<50;i++) {
      s.stir(0.7,0); s.stir(0.7,0.3); s.stir(0.7,0); s.release();
    }
    assert.ok(s.count<0.001);
    for(let i=0;i<=64;i++) s.stir(Math.cos(i*TAU/32)*0.7,sign*Math.sin(i*TAU/32)*0.7);
    advance(s,0.5);
    assert.equal(s.phase,'simmer');
    finishHeat(s);
    assert.deepEqual(new Cooking(stew.id).cuts,[[],[],[]]);
  }
});

function seasoning() {
  const s=new Cooking(stew.id);
  s.index=STEPS[stew.id].indexOf('season');
  assert.equal(s.phase,'season');
  return s;
}

test('the shaker lets out one clump when first tipped over the pot, and none away from it',()=>{
  const s=seasoning();
  assert.ok(s.canNext);
  s.holdShaker(SHAKER.home.x,SHAKER.home.y);
  s.holdShaker(2.35,2);
  advance(s,0.5);
  assert.equal(s.shakerTilt<0.01,true);
  assert.equal(s.sprinkles,0);
  s.holdShaker(0.3,2);
  advance(s,0.4);
  assert.ok(s.shakerTilt>0.95);
  assert.equal(s.sprinkles,1);
  assert.equal(s.saltBursts.length,1);
  const [b]=s.saltBursts;
  assert.ok(b.y>1.18 && Math.abs(b.x)<1.15);
  advance(s,0.5);
  assert.equal(s.sprinkles,1,'holding still lets no more out');
  assert.equal(s.saltBursts.length,0,'a clump is gone after it lands');
});

test('every shake back and forth is one discrete clump, at most one per 0.24s, with no upper limit',()=>{
  const s=seasoning();
  s.holdShaker(SHAKER.home.x,SHAKER.home.y);
  s.holdShaker(0.3,2);
  advance(s,0.4);
  assert.equal(s.sprinkles,1);
  // Slow shakes: each turn back lets out one clump.
  for (let i=0;i<20;i++) {
    s.holdShaker(0.3,i%2?2:2.2);
    s.tick(0.25);
  }
  assert.ok(s.sprinkles>=20,'20 shakes give 20 more clumps: '+s.sprinkles);
  const before=s.sprinkles;
  // Frantic shaking cannot make a stream: the cooldown spaces the clumps.
  for (let i=0;i<24;i++) {
    s.holdShaker(0.3,i%2?2:2.2);
    s.tick(0.05);
  }
  const fast=s.sprinkles-before;
  assert.ok(fast>=3 && fast<=Math.ceil(1.2/SHAKER.cooldown)+1,'clumps from 1.2s of frantic shaking: '+fast);
  // Small jiggles below a real stroke let nothing out.
  s.release();
  s.holdShaker(0.3,2);
  advance(s,0.3);
  const still=s.sprinkles;
  for (let i=0;i<10;i++) {
    s.holdShaker(0.3,2+(i%2)*0.05);
    s.tick(0.25);
  }
  assert.equal(s.sprinkles,still);
  assert.ok(s.saltBursts.length<=Math.ceil(SHAKER.life/SHAKER.cooldown)+1);
  s.release();
  advance(s,1.2);
  assert.ok(Math.abs(s.shaker.x-SHAKER.home.x)<0.01 && s.shaker.y<0.01 && s.shakerTilt<0.01);
  s.next();
  advance(s,0.4);
  assert.equal(s.phase,'stir');
  assert.deepEqual(s.saltBursts,[]);
  assert.deepEqual(s.shaker,{...SHAKER.home});
  assert.equal(s.shakerHeld,false);
});

test('Space carries the shaker over the pot for one clump, and seasoning can be skipped',()=>{
  const s=seasoning();
  assert.ok(s.press());
  advance(s,0.55);
  assert.equal(s.sprinkles,1);
  assert.ok(s.press(),'already tipped, another press shakes once more');
  assert.equal(s.sprinkles,2);
  assert.equal(s.press(),false,'too soon after the last clump');
  advance(s,1.5);
  assert.ok(s.shaker.x>2);
  const skip=seasoning();
  skip.next();
  advance(skip,0.4);
  assert.equal(skip.phase,'stir');
  assert.equal(skip.sprinkles,0);
});
