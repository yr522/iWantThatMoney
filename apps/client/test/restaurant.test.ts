import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOOD_STACK, INGREDIENT_GROUPS, LIFE_MATERIALS, MEAL_MS, RESTAURANT_RECIPES, computeCharacterStats, createStarterProfile,
  dishCost, fillPicks, foodChange, mailQuote, parcels, plateDish,
} from '@moratorium/shared';
import { Cooking, GOLD, GRILL, SCALES, SHAKER, STEPS, TAU, vertical } from '../src/game/restaurantGame.ts';

const [bread, stew, fish] = RESTAURANT_RECIPES;
const profile = {
  ...createStarterProfile({ id:'cook', nickname:'셰프', classId:'knight', bio:'', appearance:{} }),
  level: 30, gold: 1000, wheat: 9, lifeMaterials: { wheat_grain: 2, fresh_milk: 1, amber_carrot: 1, golden_butter: 1, salt: 1, amber_trout: 1, oak_log: 1 },
};

const starterStock = profile;
test('one serving uses farm and ranch stock, never gathered wheat, gold or quick crafting', () => {
  for (const recipe of RESTAURANT_RECIPES) {
    const id = recipe.id;
    const picks = fillPicks(starterStock, recipe);
    const cost = dishCost(recipe, picks)!;
    const profile = { ...starterStock, lifeMaterials: Object.fromEntries(cost) };
    assert.equal(foodChange(profile,'buy',id,1,0), null);
    assert.equal(foodChange(profile,'cook',id,1,0), null);
    assert.equal(plateDish({ ...profile,foodStock:{ [id]: FOOD_STACK } }, id, picks), null);
    for (const [key] of cost) {
      const short = { ...profile,lifeMaterials:{ ...profile.lifeMaterials, [key]:0 } };
      assert.equal(plateDish(short,id,picks), null);
    }
    const made = plateDish(profile,id,picks)!;
    assert.equal(made.foodStock?.[id], 1);
    assert.equal(made.gold,profile.gold);
    assert.equal(made.wheat,9);
    for (const [key,n] of cost) {
      assert.equal(made.lifeMaterials?.[key],0);
      assert.equal(profile.lifeMaterials[key],n);
    }
    assert.equal(plateDish(made,id,picks),null);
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

test('open slots start on the most common fish and wood in the bag and follow the cook\'s choice',()=>{
  for (const { ids } of Object.values(INGREDIENT_GROUPS)) {
    const ranks=ids.map(id=>['common','uncommon','rare','epic'].indexOf(LIFE_MATERIALS[id].rarity));
    assert.ok(ranks.every((r,i)=>r>=0 && (!i || r>=ranks[i-1])),ids.join());
  }
  const bag={ lifeMaterials:{ salt:3, golden_carp:1, sun_koi:9, oak_log:2, sun_heartwood:5 } };
  assert.deepEqual(fillPicks(bag,fish),{ fish:'golden_carp', wood:'oak_log' });
  assert.deepEqual(fillPicks(bag,fish,{ fish:'sun_koi' }),{ fish:'sun_koi', wood:'oak_log' });
  // A pick that has run out falls back; an empty bag still names what is missing.
  assert.deepEqual(fillPicks(bag,fish,{ fish:'amber_trout' }),{ fish:'golden_carp', wood:'oak_log' });
  assert.deepEqual(fillPicks({},fish),{ fish:'silver_crucian', wood:'pine_log' });
  assert.deepEqual(fillPicks(bag,bread),{});
  const p={ ...profile, lifeMaterials:bag.lifeMaterials };
  const made=plateDish(p,fish.id,{ fish:'sun_koi', wood:'sun_heartwood' })!;
  assert.deepEqual(made.lifeMaterials,{ salt:2, golden_carp:1, sun_koi:8, oak_log:2, sun_heartwood:4 });
  assert.equal(plateDish(p,fish.id),null);
  assert.equal(plateDish(p,fish.id,{ fish:'sun_koi' }),null);
  assert.equal(plateDish(p,fish.id,{ fish:'oak_log' as never, wood:'oak_log' }),null);
});

import * as THREE from 'three';
import { floating, ingredient, split, pieceGeometry, softPiece } from '../src/game/kitchenCuts.ts';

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

/** Volume of a closed mesh, and how round it is: 1 is a ball. */
function solid(at: THREE.BufferGeometry['attributes'][string], index: THREE.BufferAttribute) {
  const [a,b,c]=[0,1,2].map(()=>new THREE.Vector3());
  let volume=0, area=0;
  for (let i=0;i<index.count;i+=3) {
    [a,b,c].forEach((v,k)=>v.fromBufferAttribute(at as THREE.BufferAttribute,index.getX(i+k)));
    volume+=a.dot(b.clone().cross(c))/6;
    area+=b.clone().sub(a).cross(c.clone().sub(a)).length()/2;
  }
  volume=Math.abs(volume);
  return { volume, round:Math.cbrt(36*Math.PI*volume**2)/area };
}

test('carrot in the soup keeps to its cut shape, and only its corners wear away',()=>{
  const pieces=[-0.7,0,0.6].map(vertical).reduce((all,line)=>all.flatMap(p=>split(p,line)),[ingredient(false)]);
  assert.equal(pieces.length,4);
  const sizes=pieces.map(piece=>{
    const {geo,reach}=softPiece(piece);
    const { position, soft, normal, softNormal, root }=geo.attributes;
    for (const a of [position,soft,normal,softNormal,root]) assert.ok(a.array.every(Number.isFinite));
    const [cut,cooked]=[position,soft].map(shape=>solid(shape,geo.index!));
    // A chunk rounds off; the thin tail has hardly any corners to lose.
    const chunky=reach.x<1.5*Math.max(reach.y,reach.z);
    assert.ok(cooked.round>cut.round+(chunky?0.01:-0.005),`${cut.round} to ${cooked.round}`);
    assert.ok(cooked.volume<cut.volume && cooked.volume>cut.volume*0.7,`${cut.volume} to ${cooked.volume}`);
    geo.dispose();
    return Math.max(reach.x,reach.z)*0.6;
  });
  const seats=floating(sizes);
  seats.forEach((p,i)=>{
    assert.ok(Math.hypot(p.x,p.z)<=0.951-sizes[i]);
    seats.slice(0,i).forEach((q,j)=>assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>0.7*(sizes[i]+sizes[j])));
  });
  assert.deepEqual(floating([0.8]),[{x:0,z:0}]);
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

test('there is no required count for decorative cuts or for the carrot and butter',()=>{
  const s=new Cooking(stew.id);
  for(const phase of ['cut','butter']) {
    assert.equal(s.phase,phase);
    s.next();
    advance(s,0.45);
  }
  assert.equal(s.phase,'add');
});

test('one carrot, butter, two separate bowls and stirring in either direction',()=>{
  for (const sign of [-1,1]) {
    const s=new Cooking(stew.id);
    for (const count of [10,3]) {
      assert.ok(s.slicing && s.canNext);
      work(s,count);
      assert.ok(s.canNext);
      s.next();
      advance(s,0.41);
    }
    assert.deepEqual(s.cuts.map(row=>row.length),[10,3]);
    assert.equal(s.phase,'add');
    assert.equal(s.tender,0);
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
    assert.ok(s.tender>0 && s.tender<1);
    finishHeat(s);
    assert.equal(s.tender,1);
    assert.deepEqual(new Cooking(stew.id).cuts,[[],[]]);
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

/** A fish lying above the fire, scaled and salted. */
function grilling() {
  const s=new Cooking(fish.id);
  s.index=STEPS[fish.id].indexOf('grill');
  return s;
}

test('the knife takes the scales off where it passes, then scores the skin as often as the cook likes',()=>{
  const s=new Cooking(fish.id);
  assert.ok(s.scraping && !s.cutting && !s.canNext);
  assert.equal(s.scrape({a:{x:-2,z:1.5},b:{x:-1.6,z:1.5}}),false,'off the fish');
  const row={a:{x:SCALES.x+SCALES.rx,z:0},b:{x:SCALES.x-SCALES.rx,z:0}};
  assert.ok(s.scrape(row));
  const once=s.scraped;
  assert.ok(once>0.2 && once<0.7,'one pass is not enough: '+once);
  assert.equal(s.scrape(row),false,'nothing left there');
  assert.equal(s.scraped,once);
  s.next();
  advance(s,0.5);
  assert.equal(s.phase,'clean','cannot leave with scales on');
  for (const z of [-0.26,0.26]) s.scrape({a:{x:row.a.x,z},b:{x:row.b.x,z}});
  assert.ok(s.scaled && s.cutting && s.canNext);
  assert.equal(s.scraped,1);
  for (const x of [-0.4,0.1,0.5]) { assert.ok(s.press(vertical(x))); advance(s,0.3); }
  assert.equal(s.marks.length,3);
  s.next();
  advance(s,0.4);
  assert.equal(s.phase,'salt');
});

test('Space alone cleans the fish',()=>{
  const s=new Cooking(fish.id);
  for (let i=0;i<3;i++) { assert.ok(s.press()); assert.equal(s.press(),false); advance(s,0.4); }
  assert.ok(s.scaled);
});

test('salt lands on the fish clump by clump and none is lost by moving on early',()=>{
  const s=new Cooking(fish.id);
  s.index=1;
  assert.ok(s.press());
  advance(s,0.4);
  assert.equal(s.sprinkles,1);
  assert.equal(s.salted.length,0,'still falling');
  advance(s,0.5);
  assert.equal(s.salted.length,1);
  assert.ok(s.press());
  advance(s,0.4);
  const out=s.sprinkles;
  s.next();
  advance(s,0.4);
  assert.equal(s.phase,'grill');
  assert.equal(s.salted.length,out);
  assert.ok(s.salted.every(x=>Math.abs(x)<1.6));
});

test('the fish is grilled on both sides, each from cold, and turned only once',()=>{
  const s=grilling();
  assert.ok(s.press());
  assert.equal(s.press(),false,'still being laid down');
  advance(s,GRILL.lay+0.7/GRILL.rate);
  assert.ok(Math.abs(s.heat-0.7)<0.01);
  assert.equal(s.turned,0);
  assert.ok(s.press());
  assert.equal(s.side,1);
  assert.equal(s.heat,0);
  assert.ok(s.heating && !s.ready,'turning does not take it off');
  assert.equal(s.press(),false,'still turning');
  advance(s,GRILL.flip+0.8/GRILL.rate);
  assert.equal(s.turned,1);
  assert.ok(s.press() && s.ready);
  assert.ok(Math.abs(s.toast[0]-0.7)<0.01 && Math.abs(s.toast[1]-0.8)<0.01);
  assert.equal(s.press(),false);
  advance(s,2);
  assert.equal(s.turned,2);
  assert.equal(s.laid,0);
  assert.ok(s.toast.every(h=>h>GOLD[0] && h<GOLD[1]));
});

test('each side tells how it came out',()=>{
  const cook=(a:number,b:number)=>{
    const s=grilling();
    s.press(); advance(s,GRILL.lay+a/GRILL.rate);
    s.press(); advance(s,GRILL.flip+b/GRILL.rate);
    s.press();
    return s.bakeResult;
  };
  assert.equal(cook(0.7,0.7),'앞뒤로 노릇노릇하게 잘 구워졌어요!');
  assert.equal(cook(0.3,0.7),'한쪽이 아직 덜 익었어요.');
  assert.equal(cook(0.2,0.3),'앞뒤가 모두 아직 덜 익었어요.');
  assert.equal(cook(0.7,0.94),'한쪽이 조금 탔어요.');
  assert.equal(cook(2,0.7),'한쪽이 새까맣게 탔어요!');
  assert.equal(cook(2,2),'앞뒤가 모두 새까맣게 탔어요!');
});
