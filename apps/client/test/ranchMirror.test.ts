import assert from 'node:assert/strict';
import test from 'node:test';
import { RANCH_AREA, advanceRanch, emptyRanch, newRanchAnimal, pourFeed } from '@moratorium/shared';
import { RanchMirror } from '../src/game/ranchMirror.ts';

const T0 = 1_800_000_000_000;

function setUp() {
  let clock = 0;
  const mirror = new RanchMirror(() => clock);
  const start = emptyRanch(T0);
  const sheep = newRanchAnimal(start, { id: 'a', ownerId: 'me', ownerName: '나', species: 'sheep', name: '보리' }, RANCH_AREA.gate);
  const world = { ...start, animals: [sheep], food: { veggies: 0, hay: 1 } };
  mirror.apply({ type: 'ranch_state', now: T0, world, holds: [], sacks: [] });
  return { mirror, world, sheep, at: (ms: number) => { clock = ms; } };
}

test('a change told just before a meal and arriving after it does not bring the eaten food back', () => {
  const { mirror, world, sheep, at } = setUp();
  const meal = sheep.fullUntil - T0;
  const sent = advanceRanch(world, T0 + meal - 50).world;
  at(meal + 250);
  assert.equal(mirror.world().food.hay, 0);
  mirror.apply({ type: 'ranch_change', now: T0 + meal - 50, at: sent.at, pausedAt: null, food: sent.food, animals: [], gone: [] });
  at(meal + 500);
  assert.equal(mirror.world().food.hay, 0);
  assert.deepEqual(mirror.world().animals[0].fullUntil, advanceRanch(world, T0 + meal + 500).world.animals[0].fullUntil);
});

test('shows the same ranch as the server through pours and gathers', () => {
  const { mirror, world, sheep, at } = setUp();
  const when = sheep.fullUntil - T0 + 60_000;
  at(when);
  mirror.world();
  const fed = pourFeed(advanceRanch(world, T0 + when).world, 'hay', 10).world;
  mirror.apply({ type: 'ranch_change', now: T0 + when, at: fed.at, pausedAt: null, food: fed.food, animals: fed.animals.filter((a) => a !== world.animals[0]), gone: [] });
  mirror.apply({ type: 'ranch_anchor', now: T0 + when, anchors: { a: { x: 1, z: 2, at: T0 + when, until: T0 + when + 10_000 } } });
  at(when + 400_000);
  const { anchor, ...mine } = mirror.world().animals[0];
  const { anchor: _a, ...theirs } = advanceRanch(fed, T0 + when + 400_000).world.animals[0];
  assert.deepEqual(mine, theirs);
  assert.equal(anchor?.x, 1);
  assert.deepEqual(mirror.world().food, advanceRanch(fed, T0 + when + 400_000).world.food);
});
