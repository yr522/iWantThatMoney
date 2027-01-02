import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SkillVfxEvent } from '../src/game/skillRuntime';
import {
  MAX_ACTIVE_DIMS,
  ULTIMATE_DIM_DEDUPE_SEC,
  ULTIMATE_DIM_FADE_IN,
  ULTIMATE_DIM_FADE_OUT,
  ULTIMATE_DIM_RANGE,
  UltimateStageDim,
  isWithinUltimateDimRange,
  ultimateDimDuration,
  ultimateDimDurationBySkillId,
} from '../src/game/vfx/stageDim';

const hitbox = { shape: 'circle', radius: 100 } as never;
const cast = (vfxId: string): SkillVfxEvent => ({ kind: 'cast', vfxId: vfxId as never, x: 0, y: 0, facing: 1, hitbox, hits: 1, intervalSec: 0, color: 0 });
const zone = (vfxId: string): SkillVfxEvent => ({ kind: 'zone', vfxId: vfxId as never, x: 0, y: 0, radius: 100, radiusZ: 70, sec: 3 });

/** runs `sec` in steps of `step`, returning every level seen */
function run(dim: UltimateStageDim, sec: number, step = 1 / 120): number[] {
  const seen: number[] = [];
  for (let t = 0; t < sec - 1e-9; t += step) {
    dim.update(step);
    seen.push(dim.level);
  }
  return seen;
}

describe('ultimateDimDuration', () => {
  it('knows the four ultimates by the event that starts them', () => {
    assert.equal(ultimateDimDuration(cast('knight_sunrise')), 3.7);
    assert.equal(ultimateDimDuration(zone('mage_rose_cathedral')), 3.6);
    assert.equal(ultimateDimDuration(cast('archer_pierce')), 1.55);
    assert.equal(ultimateDimDuration(zone('priest_soul_judgment')), 4.1);
  });

  it('ignores the arrow and the hits of the heart pierce, other kinds and other skills', () => {
    assert.equal(ultimateDimDuration({ kind: 'projectile', vfxId: 'archer_pierce', x: 0, y: 0, groundY: 0, vx: 900, life: 1, facing: 1 }), 0);
    assert.equal(ultimateDimDuration({ kind: 'impact', vfxId: 'archer_pierce', x: 0, y: 0 }), 0);
    assert.equal(ultimateDimDuration(zone('knight_sunrise')), 0);
    assert.equal(ultimateDimDuration(cast('mage_rose_cathedral')), 0);
    assert.equal(ultimateDimDuration(cast('knight_slash')), 0);
    assert.equal(ultimateDimDuration(zone('priest_holy_ground')), 0);
    assert.equal(ultimateDimDuration({ kind: 'bloom', x: 0, y: 0, stacks: 1, resonance: false }), 0);
  });
});

describe('ultimateDimDurationBySkillId', () => {
  it('matches the effect durations for the four ultimate skills', () => {
    assert.equal(ultimateDimDurationBySkillId('knight_sunrise'), ultimateDimDuration(cast('knight_sunrise')));
    assert.equal(ultimateDimDurationBySkillId('mage_rose_cathedral'), ultimateDimDuration(zone('mage_rose_cathedral')));
    assert.equal(ultimateDimDurationBySkillId('archer_heart_pierce'), ultimateDimDuration(cast('archer_pierce')));
    assert.equal(ultimateDimDurationBySkillId('priest_soul_judgment'), ultimateDimDuration(zone('priest_soul_judgment')));
    for (const id of ['knight_sunrise', 'mage_rose_cathedral', 'archer_heart_pierce', 'priest_soul_judgment']) assert.ok(ultimateDimDurationBySkillId(id) > 0);
  });

  it('is 0 for anything else', () => {
    assert.equal(ultimateDimDurationBySkillId('archer_pierce'), 0); // the effect id, not the skill's
    assert.equal(ultimateDimDurationBySkillId('knight_first_light'), 0);
    assert.equal(ultimateDimDurationBySkillId(''), 0);
    assert.equal(ultimateDimDurationBySkillId('nope'), 0);
  });
});

describe('isWithinUltimateDimRange', () => {
  it('reaches as far as the range across the floor', () => {
    assert.ok(isWithinUltimateDimRange(0, 0, ULTIMATE_DIM_RANGE, 0));
    assert.ok(!isWithinUltimateDimRange(0, 0, ULTIMATE_DIM_RANGE + 1, 0));
  });

  it('stretches depth', () => {
    const y = ULTIMATE_DIM_RANGE / 1.35;
    assert.ok(isWithinUltimateDimRange(0, 0, 0, y - 1));
    assert.ok(!isWithinUltimateDimRange(0, 0, 0, y + 1));
    assert.ok(isWithinUltimateDimRange(0, 0, 0, ULTIMATE_DIM_RANGE, 1));
    assert.ok(!isWithinUltimateDimRange(0, 0, 0, ULTIMATE_DIM_RANGE, 2));
  });
});

describe('UltimateStageDim', () => {
  it('fades in from 0, holds at 1, fades out and ends at 0', () => {
    const dim = new UltimateStageDim();
    dim.trigger(3.7);
    assert.equal(dim.level, 0);
    const rising = run(dim, ULTIMATE_DIM_FADE_IN);
    for (let i = 1; i < rising.length; i++) assert.ok(rising[i] >= rising[i - 1]);
    assert.ok(rising[0] > 0 && rising[0] < 0.2);
    const held = run(dim, 3.7 - ULTIMATE_DIM_FADE_IN - ULTIMATE_DIM_FADE_OUT - 0.02);
    for (const v of held) assert.ok(v > 0.999, `held at ${v}`);
    const falling = run(dim, ULTIMATE_DIM_FADE_OUT + 0.1);
    for (let i = 1; i < falling.length; i++) assert.ok(falling[i] <= falling[i - 1] + 1e-12);
    assert.equal(dim.level, 0);
    assert.equal(dim.active, false);
  });

  it('never jumps, even when shorter than both fades', () => {
    for (const d of [0.05, 0.3, 0.62]) {
      const dim = new UltimateStageDim();
      dim.trigger(d);
      const seen = run(dim, d + 0.1, Math.min(1 / 240, d / 200));
      let peak = 0;
      for (let i = 0; i < seen.length; i++) {
        assert.ok(seen[i] >= 0 && seen[i] <= 1);
        if (i > 0) assert.ok(Math.abs(seen[i] - seen[i - 1]) < 0.25, `step ${seen[i - 1]} -> ${seen[i]} at ${d}`);
        peak = Math.max(peak, seen[i]);
      }
      assert.ok(peak > 0.9, `peak ${peak} at ${d}`);
      assert.equal(dim.level, 0);
    }
  });

  it('is as dark as the darkest of overlapping ultimates, and stays until the last has faded', () => {
    const dim = new UltimateStageDim();
    dim.trigger(3.6);
    run(dim, 1);
    dim.trigger(4.1);
    run(dim, 1);
    dim.trigger(1.55);
    // the one started at 1 s ends last, at 5.1 s; it is still whole until its own fade begins at 4.65 s
    for (const v of run(dim, 2.6)) assert.ok(v > 0.999 && v <= 1, `kept dark: ${v}`);
    const fading = run(dim, ULTIMATE_DIM_FADE_OUT + 0.1);
    for (const v of fading) assert.ok(v >= 0 && v <= 1);
    assert.equal(dim.level, 0);
  });

  it('lets go at once when cleared', () => {
    const dim = new UltimateStageDim();
    dim.trigger(4);
    run(dim, 1);
    assert.ok(dim.level > 0.99);
    dim.clear();
    assert.equal(dim.level, 0);
    run(dim, 0.5);
    assert.equal(dim.level, 0);
  });

  it('ignores times and lengths that are not real', () => {
    const dim = new UltimateStageDim();
    for (const d of [NaN, Infinity, -Infinity, 0, -1]) dim.trigger(d);
    assert.equal(dim.active, false);
    dim.trigger(2);
    run(dim, 0.5);
    const before = dim.level;
    for (const dt of [NaN, Infinity, -Infinity, 0, -0.1]) dim.update(dt);
    assert.equal(dim.level, before);
    assert.ok(Number.isFinite(dim.level));
  });

  it('keeps following a flood of ultimates without growing', () => {
    const dim = new UltimateStageDim();
    for (let i = 0; i < 100; i++) dim.trigger(3);
    assert.ok(dim.activeCount <= MAX_ACTIVE_DIMS);
    run(dim, 1);
    assert.ok(dim.activeCount <= MAX_ACTIVE_DIMS);
    assert.ok(dim.level <= 1 && dim.level > 0.99);
    run(dim, 2.1);
    assert.equal(dim.level, 0);
    assert.equal(dim.activeCount, 0);
  });

  it('keeps a veil already whole when a flood of new ones pushes in', () => {
    const dim = new UltimateStageDim();
    dim.trigger(4);
    run(dim, 0.5);
    assert.equal(dim.level, 1);
    for (let i = 0; i < MAX_ACTIVE_DIMS + 4; i++) dim.trigger(3);
    assert.equal(dim.activeCount, MAX_ACTIVE_DIMS);
    // no dip while the newcomers are still rising
    for (const v of run(dim, ULTIMATE_DIM_FADE_IN + 0.1)) assert.ok(v > 0.999, `dipped to ${v}`);
  });

  it('darkens once for the same key, twice for different keys or once the window has passed', () => {
    const dim = new UltimateStageDim();
    dim.trigger(3.6, 'seat1');
    run(dim, 0.4);
    dim.trigger(3.6, 'seat1'); // the effect after its cut-in
    assert.equal(dim.activeCount, 1);
    dim.trigger(4.1, 'seat2');
    dim.trigger(1.55);
    dim.trigger(1.55);
    assert.equal(dim.activeCount, 4);
    run(dim, ULTIMATE_DIM_DEDUPE_SEC);
    dim.trigger(3.6, 'seat1');
    assert.equal(dim.activeCount, 3); // the two short unkeyed ones are over
  });
});
