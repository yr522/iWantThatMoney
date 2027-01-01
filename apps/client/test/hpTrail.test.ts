import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HP_TRAIL_HOLD_SEC, HpTrail } from '../src/game/hpTrail';

describe('HpTrail', () => {
  it('waits a moment after a loss, then drains to it', () => {
    const t = new HpTrail(1);
    assert.equal(t.step(0.5, 0, false), 1);
    assert.equal(t.step(0.5, HP_TRAIL_HOLD_SEC - 0.01, false), 1);
    const v = t.step(0.5, 0.05, false);
    assert.ok(v < 1 && v > 0.5);
    for (let i = 0; i < 60; i++) t.step(0.5, 1 / 60, false);
    assert.equal(t.shown, 0.5);
  });

  it('a flurry of losses does not keep restarting the wait', () => {
    const t = new HpTrail(1);
    let hp = 1;
    t.step(hp, 0, false);
    // a blow every 50 ms, each shorter than the wait
    for (let i = 0; i < 6; i++) {
      hp -= 0.05;
      t.step(hp, 0.05, false);
    }
    assert.ok(t.shown < 0.95, `drained to ${t.shown}`);
  });

  it('a rise and reduced motion show at once', () => {
    const t = new HpTrail(0.4);
    assert.equal(t.step(0.8, 0.01, false), 0.8);
    assert.equal(t.step(0.2, 0.01, true), 0.2);
    // a heal while it drains: it only drains to the new hp, never below it
    const d = new HpTrail(1);
    d.step(0.3, 0.2, false);
    for (let i = 0; i < 60; i++) d.step(0.6, 1 / 60, false);
    assert.equal(d.shown, 0.6);
  });
});
