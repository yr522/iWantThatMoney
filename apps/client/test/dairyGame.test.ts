import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_CUTS, DAIRY_HEAT, DAIRY_KEY_STIR_MS, DAIRY_POUR_MS, DAIRY_SALT_MS, DAIRY_SET_MS, DAIRY_STIR_MIN_R, addRennet, addSalt, cutByKey,
  dairyMade, dairyView, knifeDown, knifeMove, knifeUp, newDairy, pourMilk, stepDairy, stirByKey, stirTo, type DairyState,
} from '../src/game/dairyGame.ts';

const run = (s: DairyState, ms: number, every = 16) => {
  let moved = null;
  for (let t = 0; t < ms; t += every) moved = stepDairy(s, every) ?? moved;
  return moved;
};
/** A point on the milk, `r` pot radii from the middle. */
const at = (angle: number, r: number) => ({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
/** Turns the spoon by `turn` radians in small steps, `r` radii out. */
function turn(s: DairyState, from: number, by: number, r: number) {
  let added = 0;
  const steps = Math.ceil(Math.abs(by) / 0.1);
  for (let i = 0; i <= steps; i++) {
    const p = at(from + (by * i) / steps, r);
    added += stirTo(s, p.x, p.y);
  }
  return added;
}
function toStir(): DairyState {
  const s = newDairy();
  s.phase = 'stir';
  return s;
}

test('nothing happens until the jug is poured out, once', () => {
  const s = newDairy();
  assert.equal(run(s, 5000), null);
  assert.equal(stirByKey(s), false);
  assert.equal(pourMilk(s), true);
  assert.equal(pourMilk(s), false);
  assert.equal(run(s, DAIRY_POUR_MS + 50), 'heat');
  assert.equal(pourMilk(s), false);
});

test('the milk moves on after being kept in the golden range, not before', () => {
  const s = newDairy();
  s.phase = 'heat';
  s.flame = true;
  // Straight through the range with the fire on: it overheats before the time is up.
  run(s, 4000);
  assert.equal(s.phase, 'heat');
  assert.ok(s.temp > DAIRY_HEAT.high);
  // Let it cool back into the range and hold it there with the fire off and on.
  s.flame = false;
  while (s.temp > DAIRY_HEAT.high - 1) stepDairy(s, 16);
  let moved = null;
  for (let t = 0; t < 6000 && !moved; t += 16) {
    s.flame = s.temp < (DAIRY_HEAT.low + DAIRY_HEAT.high) / 2;
    moved = stepDairy(s, 16);
  }
  assert.equal(moved, 'curd');
  assert.equal(s.flame, false);
});

test('the curd is cut after it has set, by long drags or the button, then it is salted and stirring starts', () => {
  const s = newDairy();
  s.phase = 'curd';
  const left = at(Math.PI, 0.7);
  const right = at(0, 0.7);
  knifeDown(s, left.x, left.y);
  knifeMove(s, right.x, right.y);
  assert.equal(knifeUp(s), false, 'not before the rennet');
  assert.equal(addRennet(s), true);
  assert.equal(addRennet(s), false);
  run(s, DAIRY_SET_MS + 50);
  // Too short a line is no cut.
  knifeDown(s, left.x, left.y);
  knifeMove(s, left.x + 0.1, left.y);
  assert.equal(knifeUp(s), false);
  knifeDown(s, left.x, left.y);
  knifeMove(s, right.x, right.y);
  assert.equal(knifeUp(s), true);
  assert.equal(cutByKey(s), true);
  assert.equal(cutByKey(s), true);
  assert.equal(s.cuts.length, DAIRY_CUTS);
  assert.equal(cutByKey(s), false, 'three cuts and no more');
  assert.equal(run(s, 1000), 'salt');
  assert.equal(run(s, 3000), null, 'it waits for the salt');
  assert.equal(dairyView(s), 'side');
  assert.equal(addSalt(s), true);
  assert.equal(addSalt(s), false);
  assert.equal(run(s, DAIRY_SALT_MS + 50), 'stir');
  assert.equal(dairyView(s), 'top');
});

test('half a turn round the outside is one stir, either way round', () => {
  const s = toStir();
  assert.equal(turn(s, 0, Math.PI * 2 + 0.2, 0.6), 2);
  const t = toStir();
  assert.equal(turn(t, 0, -Math.PI * 3 - 0.2, 0.8), 3);
});

test('turning round the middle or rocking the spoon counts nothing', () => {
  const s = toStir();
  assert.equal(turn(s, 0, Math.PI * 6, DAIRY_STIR_MIN_R * 0.8), 0, 'too close to the middle');
  const t = toStir();
  for (let i = 0; i < 40; i++) {
    turn(t, 0, 2.5, 0.6);
    turn(t, 2.5, -2.5, 0.6);
  }
  assert.equal(t.stirs, 0, 'to and fro');
});

test('jumping across the pot is not a turn', () => {
  const s = toStir();
  const a = at(0, 0.6);
  const b = at(Math.PI * 0.95, 0.6);
  for (let i = 0; i < 10; i++) {
    stirTo(s, a.x, a.y);
    stirTo(s, b.x, b.y);
  }
  assert.equal(s.stirs, 0);
});

test('keys stir at most every quarter second', () => {
  const s = toStir();
  assert.equal(stirByKey(s), true);
  assert.equal(stirByKey(s), false);
  run(s, DAIRY_KEY_STIR_MS);
  assert.equal(stirByKey(s), true);
  assert.equal(s.stirs, 2);
});

test('cheese at its stirs, butter at more', () => {
  assert.equal(dairyMade(CHEESE_STIRS - 1), null);
  assert.equal(dairyMade(CHEESE_STIRS), 'artisan_cheese');
  assert.equal(dairyMade(BUTTER_STIRS - 1), 'artisan_cheese');
  assert.equal(dairyMade(BUTTER_STIRS), 'golden_butter');
});
