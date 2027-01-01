import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isTargetInHitbox25D, SkillMarkTracker, type SkillHitbox25D } from '@moratorium/shared';

describe('isTargetInHitbox25D', () => {
  const o = { x: 500, y: 420 };
  const box: SkillHitbox25D = { shape: 'box', rangeX: 260, minX: -24, halfZ: 85 };

  it('box: forward reach, rear grace and depth', () => {
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 760, y: 420 }), true, 'X edge');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 761, y: 420 }), false, 'past X');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 476, y: 420 }), true, 'rear grace -24');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 475, y: 420 }), false, 'behind grace');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 505 }), true, 'Z edge');
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 506 }), false, 'past Z');
    assert.equal(isTargetInHitbox25D(o, 1, { shape: 'box', rangeX: 100, halfZ: 10 }, { x: 477, y: 420 }), true, 'default minX is -24');
  });

  it('box: facing left mirrors X', () => {
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 240, y: 420 }), true);
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 760, y: 420 }), false);
    assert.equal(isTargetInHitbox25D(o, -1, box, { x: 524, y: 420 }), true, 'rear grace is behind (to the right)');
  });

  it('bodyRadius widens X by r and Z by r × 0.7', () => {
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 790, y: 420 }, 36), true);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 797, y: 420 }, 36), false);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 420 + 85 + 25 }, 36), true);
    assert.equal(isTargetInHitbox25D(o, 1, box, { x: 600, y: 420 + 85 + 26 }, 36), false);
  });

  it("lane: halfZ 'ignore' hits the full depth", () => {
    const lane: SkillHitbox25D = { shape: 'lane', rangeX: 300, minX: -40, halfZ: 'ignore' };
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 700, y: 9999 }), true);
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 460, y: -500 }), true, 'rear -40');
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 459, y: 420 }), false);
    assert.equal(isTargetInHitbox25D(o, 1, lane, { x: 801, y: 420 }), false);
  });

  it('ellipse: forward-offset centre, normalised ellipse', () => {
    const ell: SkillHitbox25D = { shape: 'ellipse', offsetX: 130, rangeX: 130, halfZ: 96 };
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 630, y: 420 }), true, 'centre');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 760, y: 420 }), true, 'X rim');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 630, y: 516 }), true, 'Z rim');
    assert.equal(isTargetInHitbox25D(o, 1, ell, { x: 740, y: 500 }), false, 'outside the diagonal');
    assert.equal(isTargetInHitbox25D(o, -1, ell, { x: 370, y: 420 }), true, 'mirrored centre');
    assert.equal(isTargetInHitbox25D(o, 1, { ...ell, halfZ: 'ignore' }, { x: 760, y: 5000 }), true, 'ellipse ignoring Z');
  });
});

// ---------------------------------------------------------------- marks

describe('SkillMarkTracker', () => {
  const frag: SkillMarkApply = { id: 'fragrance', delta: 1, max: 3, durationSec: 8 };

  it('caps at max and expires after its duration', () => {
    const m = new SkillMarkTracker();
    assert.equal(m.add('a', frag), 1);
    assert.equal(m.add('a', frag), 2);
    assert.equal(m.add('a', frag), 3);
    assert.equal(m.add('a', frag), 3, 'max 3');
    m.tick(7.9);
    assert.equal(m.get('a', 'fragrance'), 3);
    m.tick(0.2);
    assert.equal(m.get('a', 'fragrance'), 0, 'expired');
    assert.deepEqual(m.entries(), []);
  });

  it('refreshes the duration on each application', () => {
    const m = new SkillMarkTracker();
    m.add('a', frag);
    m.tick(6);
    m.add('a', frag);
    m.tick(6);
    assert.equal(m.get('a', 'fragrance'), 2);
  });

  it('capBelow: the pool alone stops at 2, and never refreshes or lowers higher stacks', () => {
    const m = new SkillMarkTracker();
    const pool = { ...frag, capBelow: 2 };
    for (let i = 0; i < 5; i++) m.add('a', pool);
    assert.equal(m.get('a', 'fragrance'), 2);
    m.add('a', frag);
    assert.equal(m.add('a', pool), 3, 'stays at 3');
  });

  it('consume returns the stacks and removes the mark; forget / clear', () => {
    const m = new SkillMarkTracker();
    m.add('a', frag);
    m.add('a', frag);
    m.add('b', frag);
    assert.equal(m.consume('a', 'fragrance'), 2);
    assert.equal(m.get('a', 'fragrance'), 0);
    assert.equal(m.consume('a', 'fragrance'), 0);
    assert.deepEqual(m.entries().map((e) => [e.targetId, e.stacks]), [['b', 1]]);
    m.forget('b');
    assert.equal(m.size, 0);
    m.add('c', frag);
    m.clear();
    assert.equal(m.size, 0);
  });
});
