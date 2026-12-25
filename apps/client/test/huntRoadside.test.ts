import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { DUNGEON_ZONES } from '@moratorium/shared';
import { banksOf, CELL, rainAt, Roadside, wetAt } from '../src/game/hunt3d/roadside';
import { CLOUDS, cloudSrc, stageOf, stagePictures } from '../src/game/hunt3d/stage';

for (const zone of Object.values(DUNGEON_ZONES)) {
  const stage = stageOf(zone.id);
  const road = new Roadside(stage, 7919);

  test(`${zone.id}: knows everything it places, and all its pictures are there`, () => {
    const named = [...stage.vignettes.flatMap((v) => v.items.map((i) => i.k)), ...stage.singles.map((s) => s.k), ...stage.landmarks.map((l) => l.k)];
    assert.deepEqual(named.filter((k) => !stage.props[k]), []);
    const pictures = [...stagePictures(zone), ...CLOUDS.map(cloudSrc)];
    assert.deepEqual(pictures.filter((src) => !existsSync(new URL(`../public/${src}`, import.meta.url))), []);
  });

  test(`${zone.id}: the road is the same however the stretch is cut`, () => {
    const key = (p: { k: string; x: number; y: number; z: number }) => `${p.k} ${p.x.toFixed(3)} ${p.y.toFixed(3)} ${p.z.toFixed(3)}`;
    // Asked for in another order, the heights must not differ either.
    for (let x = 400; x < 560; x++) road.heightAt(x, -25);
    const whole = road.between(400, 560).map(key).sort();
    const parts = [...new Roadside(stage, 7919).between(480, 560), ...road.between(400, 480)].map(key).sort();
    assert.deepEqual(parts, whole);
    const kept = Array.from({ length: 160 / CELL }, (_, i) => road.cell(400 / CELL + i)).flat().map(key).sort();
    assert.deepEqual(kept, whole);
  });

  test(`${zone.id}: the road is free, level and never bare`, () => {
    const all = road.between(0, 2000);
    assert.deepEqual(all.filter((p) => Math.abs(p.z) < 2.6), []);
    for (let x = 0; x < 2000; x += 40) assert.ok(all.filter((p) => p.x >= x && p.x < x + 40 && p.z < 0).length > 8, `bare at ${x} m`);
    // Things right in front stay low enough to see the fighters' feet over them.
    assert.deepEqual(all.filter((p) => !p.close && p.z > 0 && p.z < 4.6 && stage.props[p.k].h * p.s > 1.1), []);
    for (let x = 0; x < 600; x += 7) for (const z of [-2.5, 0, 2.5]) assert.ok(Math.abs(road.heightAt(x, z)) < 0.01);
  });
}

test('the road is wet wherever it rains, and dry again between showers', () => {
  let dry = 0;
  for (let x = 0; x < 5000; x++) {
    assert.ok(wetAt(x) >= rainAt(x), `rain on a dry road at ${x} m`);
    if (wetAt(x) === 0) dry++;
  }
  assert.ok(dry > 500 && dry < 4500, `dry for ${dry} m of 5000`);
});

test('banks lie where the ground crosses the water', () => {
  const z = [0, -4, -6, -20, -22, -30];
  const y = [0, 0, -2, -2, 0, 1];
  assert.deepEqual(banksOf(z.length, (r) => z[r], (r) => y[r], -1), [-5, -21]);
  // Never comes out again: water to the end.
  assert.deepEqual(banksOf(4, (r) => z[r], (r) => y[r], -1), [-5, -20]);
});
