import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assistedEnemy, EightWay, SLANT_KEEP_SEC, snapEightWay } from '../src/game/eightWay.ts';

describe('Aim assist of a thin shot', () => {
  const at = (along: number, side: number, bodyRadius = 16) => ({ along, side, bodyRadius });

  it('bends to the nearest enemy right beside the line, on either side', () => {
    const near = at(200, -40);
    assert.equal(assistedEnemy([at(300, 40), near], 400), near);
  });

  it('reaches no further to the side at a distance than close by', () => {
    assert.equal(assistedEnemy([at(150, 50)], 400), null);
    assert.equal(assistedEnemy([at(380, 50)], 400), null);
    assert.ok(assistedEnemy([at(380, 44)], 400));
  });

  it('flies straight when somebody stands on the line', () => {
    assert.equal(assistedEnemy([at(300, 10), at(200, 40)], 400), null);
  });

  it('leaves alone what is at the side, behind or out of reach', () => {
    assert.equal(assistedEnemy([at(50, 40), at(-100, 0), at(430, 40)], 400), null);
  });
});

describe('Eight directions without a mouse', () => {
  it('snaps a stick to the nearest of the eight', () => {
    assert.deepEqual(snapEightWay(1, 0.2), { x: 1, y: 0 });
    assert.deepEqual(snapEightWay(0.5, -0.6), { x: 1, y: -1 });
    assert.equal(snapEightWay(0.01, 0), null);
  });

  it('looks the way walked, as a unit vector on the floor, and standing still keeps only the four straight ways', () => {
    const eye = new EightWay(240, 189);
    assert.deepEqual(eye.way, { x: 1, y: 0 });
    eye.update(-Math.SQRT1_2, Math.SQRT1_2, 1 / 60);
    const { x, y } = eye.way;
    assert.ok(Math.abs(Math.hypot(x, y) - 1) < 1e-9);
    assert.ok(Math.abs(y / -x - 189 / 240) < 1e-9);
    eye.update(0, 0, 1 / 60);
    assert.deepEqual(eye.way, { x: -1, y: 0 });
    eye.update(0, -1, 1 / 60);
    eye.update(0, 0, 1);
    assert.deepEqual(eye.way, { x: 0, y: -1 });
  });

  it('goes left or right when two keys are let go almost at once, but turns when one stays down', () => {
    const eye = new EightWay(1, 1);
    eye.update(1, -1, 1 / 60);
    const slant = eye.way;
    eye.update(1, 0, SLANT_KEEP_SEC / 2);
    assert.deepEqual(eye.way, slant);
    eye.update(0, -1, SLANT_KEEP_SEC / 4);
    eye.update(0, 0, 1 / 60);
    assert.deepEqual(eye.way, { x: 1, y: 0 });
    eye.update(1, -1, 1 / 60);
    eye.update(1, 0, SLANT_KEEP_SEC / 2);
    eye.update(1, 0, SLANT_KEEP_SEC);
    assert.deepEqual(eye.way, { x: 1, y: 0 });
    // the other way round turns at once
    eye.update(-1, 0, 1 / 60);
    assert.equal(eye.way.x, -1);
  });
});
