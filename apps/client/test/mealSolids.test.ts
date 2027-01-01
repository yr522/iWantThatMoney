import test from 'node:test';
import assert from 'node:assert/strict';
import { cut, middleOf, solidGeometry, whole, type Produce } from '../src/game/mealSolids.ts';

const KINDS: Produce[] = ['tomato', 'strawberry', 'potato', 'cap', 'stem', 'mozzarella'];
/** Volume from the triangles; only right when the shape is closed and every face looks outwards. */
function volume(kind: Produce, piece: ReturnType<typeof whole>) {
  const geo = solidGeometry(kind, piece), p = geo.attributes.position.array;
  let sum = 0;
  for (let i = 0; i < p.length; i += 9) {
    sum += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) + p[i + 1] * (p[i + 5] * p[i + 6] - p[i + 3] * p[i + 8]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  }
  geo.dispose();
  return sum / 6;
}

test('every fruit is a closed solid, and the knife loses none of it', () => {
  for (const kind of KINDS) {
    const all = whole(kind), before = volume(kind, all);
    assert.ok(before > 0.005, `${kind} faces outwards`);
    const halves = cut([all], { a: { x: 0.03, z: -1 }, b: { x: 0.05, z: 1 } });
    assert.equal(halves.length, 2, kind);
    const { z } = middleOf(all), quarters = cut(halves, { a: { x: -1, z: z + 0.02 }, b: { x: 1, z: z - 0.03 } });
    assert.equal(quarters.length, 4, kind);
    const after = quarters.reduce((sum, piece) => sum + volume(kind, piece), 0);
    assert.ok(Math.abs(after - before) < before * 0.001, `${kind}: ${before} → ${after}`);
  }
});

test('a stroke beside the fruit leaves it whole', () => {
  assert.equal(cut([whole('potato')], { a: { x: 0.9, z: -1 }, b: { x: 0.9, z: 1 } }).length, 1);
});

test('only cut faces are flesh, and every normal has length one', () => {
  const [half] = cut([whole('tomato')], { a: { x: 0, z: -1 }, b: { x: 0, z: 1 } });
  const geo = solidGeometry('tomato', half), { flesh, normal, position } = geo.attributes;
  assert.ok(Math.abs(middleOf(half).x) > 0.1);
  for (let i = 0; i < flesh.count; i++) {
    assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-3);
    if (flesh.getX(i)) assert.ok(Math.abs(position.getX(i)) < 1e-6);
  }
});
