import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EightWay, SLANT_KEEP_SEC, snapEightWay } from '../src/game/eightWay.ts';

describe('Eight directions without a mouse', () => {
  it('snaps a stick to the nearest of the eight', () => {
    assert.deepEqual(snapEightWay(1, 0.2), { x: 1, y: 0 });
    assert.deepEqual(snapEightWay(0.5, -0.6), { x: 1, y: -1 });
    assert.equal(snapEightWay(0.01, 0), null);
  });

  it('keeps looking the last way walked, as a unit vector on the floor', () => {
    const eye = new EightWay(240, 189);
    assert.deepEqual(eye.way, { x: 1, y: 0 });
    eye.update(-Math.SQRT1_2, Math.SQRT1_2, 1 / 60);
    const { x, y } = eye.way;
    assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-9);
    assert.ok(Math.abs(y / -x - 189 / 240) < 1e-9);
    eye.update(0, 0, 1);
    assert.deepEqual(eye.way, { x, y });
  });

  it('does not lose a slanted direction to the first of two keys let go, but turns when one stays down', () => {
    const eye = new EightWay(1, 1);
    eye.update(1, -1, 1 / 60);
    const slant = eye.way;
    eye.update(1, 0, SLANT_KEEP_SEC / 2);
    assert.deepEqual(eye.way, slant);
    eye.update(0, 0, 1);
    assert.deepEqual(eye.way, slant);
    eye.update(1, 0, SLANT_KEEP_SEC / 2);
    eye.update(1, 0, SLANT_KEEP_SEC);
    assert.deepEqual(eye.way, { x: 1, y: 0 });
    // the other way round turns at once
    eye.update(-1, 0, 1 / 60);
    assert.equal(eye.way.x, -1);
  });
});
