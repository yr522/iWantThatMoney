import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_HEAT, DAIRY_JUG, DAIRY_JUG_FULL, DAIRY_KEY_STIR_MS, DAIRY_POUR_MS, DAIRY_SALT_MS, DAIRY_SET_MS, DAIRY_STIR_MIN_R, addRennet, addSalt, cutByKey,
  dairyMade, dairyView, dropJug, endCutting, holdJug, jugPose, knifeDown, knifeMove, knifeUp, newDairy, pourByKey, stepDairy, stirByKey, stirTo, type DairyState,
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

test('the jug pours only over the pot, faster the better it is held, and keeps what was poured', () => {
  const s = newDairy();
  assert.equal(run(s, 5000), null);
  assert.equal(stirByKey(s), false);
  assert.equal(jugPose(s).tilt, 0);
  const { home, best } = DAIRY_JUG;
  let last = -1;
  for (let i = 0; i <= 10; i++) {
    const { tilt } = jugPose({ jug: { x: home.x + ((best.x - home.x) * i) / 10, y: best.y }, poured: 0 });
    assert.ok(tilt >= last, 'it leans further on the way to the pot');
    last = tilt;
  }
  // Wherever milk comes out, it falls into the pot.
  for (let x = -2.9; x <= 0.4; x += 0.05) for (let y = 0.6; y <= 3; y += 0.1) {
    const pose = jugPose({ jug: { x, y }, poured: 0 });
    if (pose.flow > 0) assert.ok(Math.abs(pose.x) < 0.95, `spout at ${pose.x}`);
  }
  // Pushed at the pot it is held above the rim.
  holdJug(s, best.x, 0);
  assert.ok(s.hold!.y > 1.9);
  run(s, 900);
  const half = s.poured;
  assert.ok(half > 0.1 && half < 1);
  dropJug(s);
  run(s, 3000);
  assert.ok(s.poured >= half && s.poured < 1 && s.phase === 'pour');
  // Let go at the line it is just right.
  holdJug(s, best.x, best.y);
  while (s.poured < 0.98) stepDairy(s, 16);
  assert.equal(s.phase, 'pour');
  dropJug(s);
  assert.equal(run(s, 1000), 'heat');
  assert.ok(s.poured < 1.03);
  assert.equal(s.perfects, 1);
  assert.equal(holdJug(s, 0, 0), false);
  // Held on, the jug empties itself past the line.
  const t = newDairy();
  assert.equal(pourByKey(t), true);
  assert.equal(run(t, DAIRY_POUR_MS + 3000), 'heat');
  assert.equal(t.poured, DAIRY_JUG_FULL);
  assert.equal(t.perfects, 0);
});

test('the milk moves on after being kept in the golden range, not before', () => {
  const s = newDairy();
  s.phase = 'heat';
  s.flame = true;
  // Straight through the range with the fire on: it overheats before the time is up.
  run(s, 3100);
  assert.equal(s.phase, 'heat');
  assert.ok(s.temp > DAIRY_HEAT.high);
  assert.ok(s.marks.includes('red'), 'out of the range again');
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
  assert.equal(s.marks.length, DAIRY_HEAT.marks);
  assert.equal(s.perfects, 0);
});

test('kept in the golden range from the first time it is reached, all marks are gold', () => {
  const s = newDairy();
  s.phase = 'heat';
  let moved = null;
  for (let t = 0; t < 9000 && !moved; t += 16) {
    s.flame = s.temp < 35;
    moved = stepDairy(s, 16);
    if (s.temp < DAIRY_HEAT.low) assert.equal(s.marks.length, 0, 'cold milk is no mistake');
  }
  assert.equal(moved, 'curd');
  assert.deepEqual(s.marks, Array(DAIRY_HEAT.marks).fill('gold'));
  assert.equal(s.perfects, 1);
});

test('the curd is cut after it has set, as often as one likes, then it is salted and stirring starts', () => {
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
  assert.equal(endCutting(s), false, 'not without a cut');
  // Too short a line is no cut.
  knifeDown(s, left.x, left.y);
  knifeMove(s, left.x + 0.1, left.y);
  assert.equal(knifeUp(s), false);
  knifeDown(s, left.x, left.y);
  knifeMove(s, right.x, right.y);
  assert.equal(knifeUp(s), true);
  for (let i = 0; i < 30; i++) assert.equal(cutByKey(s), true);
  assert.equal(s.cuts.length, 31);
  assert.equal(run(s, 5000), null, 'the player says when it is enough');
  assert.equal(endCutting(s), true);
  assert.equal(s.phase, 'salt');
  assert.equal(run(s, 3000), null, 'it waits for the salt');
  assert.equal(dairyView(s), 'near');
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
