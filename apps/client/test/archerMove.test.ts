import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ARCHER_LEAP, ARCHER_LEAP_SEC, ARCHER_SLIDE, ARCHER_SLIDE_SEC, ArcherMove } from '../src/game/archer/archerMove';
import { getRemakeSkillDef, remakePracticeSlotSkill } from '../src/game/remakeSkills';

const DT = 1 / 120;
/** Runs until `sec` or until nothing moves any more. */
function run(move: ArcherMove, sec: number) {
  let x = 0, y = 0, top = 0;
  for (let t = 0; t < sec - 1e-9; t += DT) {
    const step = move.step(DT);
    x += step?.x ?? 0;
    y += step?.y ?? 0;
    top = Math.max(top, move.height);
  }
  return { x, y, top };
}

describe('궁수 Space', () => {
  it('slides across the floor, never jumping ahead', () => {
    const move = new ArcherMove();
    move.slide({ x: -1, y: 0 });
    assert.ok(Math.abs(move.step(DT)!.x) < 6);
    const { x, top } = run(move, 1);
    assert.ok(Math.abs(x + ARCHER_SLIDE.fx!.move!.dist) < 7, `${x}`);
    assert.equal(top, 0);
  });

  it('leaps on a second press, as fast as it slid, the way it is told', () => {
    const move = new ArcherMove();
    move.slide({ x: 1, y: 0 });
    run(move, 0.1);
    const slideSpeed = move.step(DT)!.x;
    assert.ok(move.canLeap);
    move.leap({ x: 0, y: -1 });
    assert.ok(move.leaping && !move.canLeap);
    const first = move.step(DT)!;
    assert.ok(Math.abs(first.x) < 1e-9 && first.y < 0);
    move.leap({ x: 1, y: 0 });
    assert.ok(Math.abs(move.step(DT)!.x - slideSpeed) < 1e-6);
    move.leap({ x: 1, y: 0 });
    const { x, top } = run(move, 2);
    assert.ok(Math.abs(x - ARCHER_LEAP.fx!.move!.dist) < 1, `${x}`);
    assert.ok(top > 80);
    assert.equal(move.height, 0);
  });

  it('takes the second press only soon after the slide, and no leap follows a leap', () => {
    const move = new ArcherMove();
    assert.equal(move.canLeap, false);
    move.slide({ x: 1, y: 0 });
    assert.equal(move.canLeap, false);
    run(move, ARCHER_SLIDE_SEC + 0.2);
    assert.ok(move.canLeap && !move.sliding);
    run(move, 0.2);
    assert.equal(move.canLeap, false);
    move.leap({ x: 1, y: 0 });
    run(move, ARCHER_LEAP_SEC + 0.05);
    assert.equal(move.canLeap, false);
    assert.equal(move.leaping, false);
  });

  it('sits on the Space key, and the key can show the leap', () => {
    assert.equal(remakePracticeSlotSkill('archer', 3), ARCHER_SLIDE);
    assert.equal(getRemakeSkillDef('archer', 'archer_leap'), ARCHER_LEAP);
  });
});
