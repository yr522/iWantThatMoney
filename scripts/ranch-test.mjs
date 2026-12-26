// Rules of the shared ranch (docs/35-ranch-design.md): time, troughs, care, harvests, and where the animals walk.
import assert from 'node:assert/strict';
import * as S from '../packages/shared/dist/index.js';

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`PASS ${name}`);
};
const SEC = 1000;
const MIN = 60 * SEC;
const T0 = 1_800_000_000_000;
const AREA = S.RANCH_AREA;
const buy = (w, id, species = 'sheep', ownerId = 'me') =>
  ({ ...w, animals: [...w.animals, S.newRanchAnimal(w, { id, ownerId, ownerName: ownerId, species, name: '보리' }, AREA.gate)] });
const world = (n, species = 'sheep', food = 0) => {
  let w = S.emptyRanch(T0);
  for (let i = 0; i < n; i++) w = buy(w, `a${i}`, species, `p${Math.floor(i / 3)}`);
  return { ...w, food: { veggies: food, hay: food } };
};
const to = (w, ms) => S.advanceRanch(w, T0 + ms);

check('working out in one go or in many small steps gives the same ranch', () => {
  const start = world(20, 'sheep', 43);
  const once = to(start, 20 * MIN);
  let w = start;
  const deaths = [];
  for (let t = 700; t <= 20 * MIN; t += 700) {
    const r = to(w, t);
    w = r.world;
    deaths.push(...r.deaths);
  }
  w = to(w, 20 * MIN).world;
  assert.deepEqual(w, once.world);
  assert.deepEqual(deaths.map((d) => [d.animal.id, d.at]), once.deaths.map((d) => [d.animal.id, d.at]));
  assert.ok(deaths.length > 0);
});

check('hunger comes after 1-3 minutes, sickness 3 minutes later, death after 5', () => {
  for (let i = 0; i < 40; i++) {
    const w = buy(S.emptyRanch(T0), `x${i}`);
    const { fullUntil } = w.animals[0];
    assert.ok(fullUntil - T0 >= MIN && fullUntil - T0 <= 3 * MIN);
    assert.equal(S.ranchMood(w.animals[0], fullUntil - 1), 'full');
    assert.equal(S.ranchMood(w.animals[0], fullUntil), 'hungry');
    assert.equal(S.ranchMood(w.animals[0], fullUntil + 3 * MIN), 'sick');
    assert.equal(S.advanceRanch(w, fullUntil + 5 * MIN - 1).deaths.length, 0);
    assert.equal(S.advanceRanch(w, fullUntil + 5 * MIN).deaths[0].at, fullUntil + 5 * MIN);
  }
});

check('food poured later never feeds the past; death comes before a pour at the same moment', () => {
  const w = buy(S.emptyRanch(T0), 'late');
  const end = w.animals[0].fullUntil + 5 * MIN;
  const saved = S.pourFeed(S.advanceRanch(w, end - 1).world, 'hay', 10);
  assert.equal(saved.added, 10);
  assert.equal(saved.world.food.hay, 9);
  assert.ok(saved.world.animals[0].fullUntil >= end - 1 + 150 * SEC);
  assert.equal(S.pourFeed(S.advanceRanch(w, end).world, 'hay', 10).world.animals.length, 0);
});

check('the longest hungry eats first, and nobody eats the other feed', () => {
  let w = world(12);
  const last = Math.max(...w.animals.map((a) => a.fullUntil));
  w = S.advanceRanch(w, last).world;
  const order = [...w.animals].sort((a, b) => a.fullUntil - b.fullUntil).map((a) => a.id);
  const fed = S.pourFeed(w, 'hay', 4).world.animals.filter((a) => a.meals === 1).map((a) => a.id);
  assert.deepEqual(new Set(fed), new Set(order.slice(0, 4)));
  assert.equal(S.pourFeed(w, 'veggies', 4).world.animals.filter((a) => a.meals).length, 0);
});

check('capacity follows the eaters; what does not fit is not taken', () => {
  assert.equal(S.ranchCapacity(world(0), 'hay'), 10);
  assert.equal(S.ranchCapacity(world(10), 'hay'), 10);
  assert.equal(S.ranchCapacity(world(11), 'hay'), 20);
  assert.equal(S.ranchCapacity(world(60), 'hay'), 60);
  const w = { ...world(3), food: { veggies: 0, hay: 6 } };
  const r = S.pourFeed(w, 'hay', 10);
  assert.equal(r.added, 4);
  assert.equal(S.pourFeed(r.world, 'hay', 10).added, 0);
  assert.equal(S.pourFeed({ ...w, food: { veggies: 0, hay: 40 } }, 'hay', 10).world.food.hay, 40);
});

check('the trough warns: enough, short within 3 minutes, within 1, already starving', () => {
  const w = world(10, 'sheep', 0);
  const first = Math.min(...w.animals.map((a) => a.fullUntil));
  assert.equal(S.troughOutlook({ ...w, food: { veggies: 0, hay: 40 } }, 'hay', T0).level, 'ok');
  assert.equal(S.troughOutlook(w, 'hay', first - 90 * SEC).level, 'low');
  assert.equal(S.troughOutlook(w, 'hay', first - 30 * SEC).level, 'urgent');
  assert.equal(S.troughOutlook(S.advanceRanch(w, first).world, 'hay', first).level, 'starving');
  const o = S.troughOutlook({ ...w, food: { veggies: 0, hay: 3 } }, 'hay', T0);
  assert.equal(T0 + o.shortInMs, [...w.animals].map((a) => a.fullUntil).sort((a, b) => a - b)[3]);
});

check('growing and wishes stop while hungry', () => {
  const w = buy(S.emptyRanch(T0), 'g');
  const a = w.animals[0];
  const full = a.fullUntil - T0;
  assert.equal(S.ranchGrowth(a, a.fullUntil + 2 * MIN), full);
  assert.equal(S.ranchBubble(a, a.fullUntil + 1), null);
  const later = a.fullUntil + 2 * MIN;
  const fed = S.pourFeed(S.advanceRanch(w, later).world, 'hay', 1).world.animals[0];
  assert.equal(S.ranchGrowth(fed, later), full);
  assert.equal(S.ranchGrowth(fed, later + 1000), full + 1000);
});

check('two wishes per harvest, each open for a minute; answering them raises the yield', () => {
  for (const species of S.RANCH_SPECIES_IDS) for (let i = 0; i < 20; i++) {
    let a = { ...buy(S.emptyRanch(T0), `${species}${i}`, species).animals[0], fullUntil: T0 + 60 * MIN };
    const open = [0, 0];
    for (let t = 0; t < a.need; t += SEC) {
      const b = S.ranchBubble(a, T0 + t);
      if (b) open[b.n]++;
    }
    assert.ok(open.every((n) => n >= 59 && n <= 61), `${open}`);
    assert.equal(S.ranchYield(a), 2);
    a = S.careFor(a, 0, { id: 'n', name: '이웃' });
    assert.equal(S.ranchYield(a), 3);
    a = S.careFor(a, 1, { id: 'me', name: '나' });
    assert.equal(S.ranchYield(a), 4);
    assert.deepEqual(a.helpers, [{ id: 'n', name: '이웃' }]);
    assert.equal(S.ranchBubble(a, T0 + a.need / 2), null);
  }
});

check('a harvest starts over, waits to be taken, and the fifth retires the animal', () => {
  let a = { ...buy(S.emptyRanch(T0), 'h').animals[0], fullUntil: T0 + 999 * MIN };
  let now = T0;
  for (let n = 1; n <= S.RANCH_HARVESTS; n++) {
    assert.ok(!S.ranchReady(a, now + a.need - 1));
    now += a.need + MIN;
    assert.ok(S.ranchReady(a, now));
    const base = S.RANCH_SPECIES.sheep.growMs;
    assert.ok(a.need >= base * 0.63 && a.need <= base * 1.151);
    const next = S.harvestAnimal(S.careFor(a, 0, { id: 'x', name: 'x' }), now);
    if (n === S.RANCH_HARVESTS) assert.equal(next, null);
    else {
      assert.equal(S.ranchGrowth(next, now), 0);
      assert.equal(S.ranchCare(next), 0);
      a = next;
    }
  }
});

check('a harvest taken from a hungry animal grows only after it eats', () => {
  const w = buy(S.emptyRanch(T0), 'hh');
  const now = w.animals[0].fullUntil + MIN;
  const next = S.harvestAnimal(w.animals[0], now);
  assert.equal(S.ranchGrowth(next, now + MIN), 0);
  const fed = S.pourFeed(S.advanceRanch(S.withAnimal(w, next), now + MIN).world, 'hay', 1).world.animals[0];
  assert.equal(S.ranchGrowth(fed, now + 2 * MIN), MIN);
});

check('three of a kind bought together do not all come due at once', () => {
  let close = 0;
  for (let i = 0; i < 200; i++) {
    let w = S.emptyRanch(T0);
    for (let k = 0; k < 3; k++) w = buy(w, `t${i}-${k}`);
    const due = w.animals.map((a) => a.need).sort((a, b) => a - b);
    if (due[1] - due[0] < 15 * SEC || due[2] - due[1] < 15 * SEC) close++;
  }
  assert.ok(close < 30, `${close} of 200`);
});

check('stopping the ranch stops hunger and growth', () => {
  const w = world(6, 'cow', 5);
  const paused = S.pauseRanch(w, T0 + MIN);
  const still = S.advanceRanch(paused, T0 + 500 * MIN);
  assert.equal(still.deaths.length, 0);
  assert.deepEqual(still.world, paused);
  const on = S.resumeRanch(still.world, T0 + 500 * MIN);
  const plain = S.advanceRanch(w, T0 + MIN).world;
  on.animals.forEach((a, i) => {
    assert.equal(a.fullUntil - on.at, plain.animals[i].fullUntil - plain.at);
    assert.equal(S.ranchGrowth(a, on.at), S.ranchGrowth(plain.animals[i], plain.at));
  });
});

check('limits and names', () => {
  assert.equal(S.ranchBuyRefusal(world(2), 'p0'), null);
  assert.match(S.ranchBuyRefusal(world(3), 'p0'), /3마리/);
  assert.match(S.ranchBuyRefusal(world(60), 'new'), /가득/);
  assert.equal(S.normalizeRanchName(' 몽실이 '), '몽실이');
  for (const bad of ['', '아홉글자가넘는이름', '<b>', 'a b', null]) assert.equal(S.normalizeRanchName(bad), null);
});

// ── Where they walk ──
const herd = S.RANCH_SPECIES_IDS.flatMap((s) => Array.from({ length: 20 }, (_, i) => ({ ...buy(S.emptyRanch(T0), `${s}-${i}`, s).animals[0], anchor: undefined, fullUntil: T0 + 999 * MIN, meals: 0 })));
const homeOf = (a) => AREA.troughs[S.RANCH_SPECIES[a.species].feed];
const inBlock = (p) => AREA.blocks.some((b) => ((p.x - b.x) / b.rx) ** 2 + ((p.z - b.z) / b.rz) ** 2 < 0.98);

check('animals stay in the fence, around their own trough and out of the pond', () => {
  for (const a of herd) for (let t = 0; t < 30 * MIN; t += 1700) {
    const p = S.ranchWhere(AREA, a, T0 + t);
    assert.ok(S.inRanchPen(AREA, p));
    assert.ok(!inBlock(p), `${p.x},${p.z}`);
    const h = homeOf(a);
    assert.ok(Math.hypot((p.x - h.x) / AREA.home.rx, (p.z - h.z) / AREA.home.rz) <= 1.12);
  }
});

check('they walk instead of jumping, and rest in between', () => {
  for (const a of herd) {
    const speed = S.RANCH_SPECIES[a.species].speed;
    let still = 0;
    let last = S.ranchWhere(AREA, a, T0);
    for (let t = 100; t < 10 * MIN; t += 100) {
      const p = S.ranchWhere(AREA, a, T0 + t);
      const d = Math.hypot(p.x - last.x, p.z - last.z);
      assert.ok(d < 0.75, `${a.id} moved ${d} m in 0.1 s`);
      if (d < 0.001) still++;
      last = p;
    }
    assert.ok(still > 1200, `${a.id} rests ${still} of 6000 (${speed} m/s)`);
  }
});

check('put far away, an animal walks back to its own trough within a minute and a half and joins its usual round', () => {
  for (const a of herd) {
    const h = homeOf(a);
    const far = { x: h.x > 0 ? -26 : 26, z: 20 };
    const moved = S.gatherAnimal(a, far, T0);
    for (let t = 0; t < 10; t++) assert.deepEqual([S.ranchWhere(AREA, moved, T0 + t * SEC).x], [far.x]);
    let last = S.ranchWhere(AREA, moved, T0);
    let home = null;
    for (let t = 100; t < 6 * MIN; t += 100) {
      const p = S.ranchWhere(AREA, moved, T0 + t);
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.75, `${a.id} jumped at ${t}`);
      if (home === null && Math.hypot((p.x - h.x) / AREA.home.rx, (p.z - h.z) / AREA.home.rz) <= 1.12) home = t;
      last = p;
    }
    assert.ok(home !== null && home < 90 * SEC, `${a.id} home after ${home}`);
    assert.deepEqual(S.ranchWhere(AREA, moved, T0 + 6 * MIN), S.ranchWhere(AREA, a, T0 + 6 * MIN));
  }
});

check('when hungry they stand at their trough, and sit there when sick', () => {
  for (const base of herd) {
    const a = { ...base, fullUntil: T0 + 5 * MIN };
    const h = homeOf(a);
    const p = S.ranchWhere(AREA, a, a.fullUntil);
    assert.ok(Math.hypot(p.x - h.x, p.z - h.z) < 6.2);
    assert.equal(S.ranchWhere(AREA, a, a.fullUntil + 3 * MIN).pose, 'sick');
    const w = { ...S.emptyRanch(T0), animals: [a], food: { veggies: 1, hay: 1 } };
    const fed = S.advanceRanch(w, a.fullUntil + SEC).world.animals[0];
    assert.equal(S.ranchWhere(AREA, fed, a.fullUntil + SEC).pose, 'eat');
  }
});

check('called around a meal, an animal stays where it was put, then walks on without jumping', () => {
  for (const base of herd) {
    const ate = T0 + MIN;
    const w = { ...S.emptyRanch(T0), animals: [{ ...base, fullUntil: ate }], food: { veggies: 9, hay: 9 } };
    for (const calledAt of [-9, -6, -3, -1, 0.5, 2, 5, 8, 12].map((s) => ate + s * SEC)) {
      const spot = { x: 2, z: 0 };
      const at = (t) => S.advanceRanch(w, t).world.animals[0];
      let last = spot;
      for (let t = calledAt; t < calledAt + MIN; t += 100) {
        const p = S.ranchWhere(AREA, S.gatherAnimal(at(t), spot, calledAt), t);
        const moved = Math.hypot(p.x - last.x, p.z - last.z);
        if (t <= calledAt + 10 * SEC) assert.ok(Math.hypot(p.x - spot.x, p.z - spot.z) < 0.01, `${base.id} left its place at ${(t - calledAt) / SEC}`);
        // Fifteen metres to the trough in a few seconds is a run, not a jump.
        assert.ok(moved < 1.2, `${base.id} jumped ${moved} m at ${(t - calledAt) / SEC}, called ${(calledAt - ate) / SEC} from its meal`);
        last = p;
      }
    }
  }
});

check('gathered animals get their own free place around the owner, inside the fence', () => {
  for (const o of [{ x: 0, z: 0 }, { x: -27.5, z: 21.5 }, { x: 27.5, z: -7.5 }, { x: 0, z: 19 }, { x: -14, z: 7.5 }]) {
    const spots = S.gatherSpots(AREA, o, 3);
    assert.equal(spots.length, 3);
    spots.forEach((p, i) => {
      assert.ok(S.inRanchPen(AREA, p) && !inBlock(p));
      assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 9);
      for (const q of spots.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 1.4);
    });
  }
});

console.log(`ranch: ${passed} checks passed`);
