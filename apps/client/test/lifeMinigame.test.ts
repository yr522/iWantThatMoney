import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GATHER_TIMING_MULT, createFishingReelState, gatherTimingZone, isRareFishingCatch, judgeGatherTiming, rollGatherTargetCenter,
  stepFishingReel,
} from '@moratorium/shared';

test('the timing target stays inside 0.28..0.80', () => {
  assert.equal(rollGatherTargetCenter(() => 0), 0.28);
  assert.ok(Math.abs(rollGatherTargetCenter(() => 1) - 0.8) < 1e-9);
  for (let i = 0; i <= 20; i++) {
    const c = rollGatherTargetCenter(() => i / 20);
    assert.ok(c >= 0.28 && c <= 0.8);
  }
});

test('the zones widen with the licence level', () => {
  const lo = gatherTimingZone(1);
  const hi = gatherTimingZone(30);
  assert.ok(Math.abs(lo.perfectHalf - 0.055) < 1e-9 && Math.abs(hi.perfectHalf - 0.075) < 1e-9);
  assert.ok(Math.abs(lo.goodHalf - 0.13) < 1e-9 && Math.abs(hi.goodHalf - 0.165) < 1e-9);
});

test('judging gives perfect, good, ok by distance, and ok without a valid cursor', () => {
  const c = 0.5;
  assert.deepEqual(judgeGatherTiming(0.5, c, 1), { grade: 'perfect', mult: GATHER_TIMING_MULT.perfect });
  assert.equal(judgeGatherTiming(0.5 + 0.054, c, 1).grade, 'perfect');
  assert.equal(judgeGatherTiming(0.5 + 0.1, c, 1).grade, 'good');
  assert.equal(judgeGatherTiming(0.5 + 0.2, c, 1).grade, 'ok');
  assert.deepEqual(judgeGatherTiming(null, c, 30), { grade: 'ok', mult: 1 });
  assert.equal(judgeGatherTiming(1.2, 1.1, 30).grade, 'ok');
  assert.equal(judgeGatherTiming(-0.1, 0, 30).grade, 'ok');
  assert.equal(judgeGatherTiming(Number.NaN, 0.5, 30).grade, 'ok');
  assert.deepEqual(GATHER_TIMING_MULT, { ok: 1, good: 1.35, perfect: 1.75 });
});

test('only rare and epic fish need reeling', () => {
  assert.deepEqual((['common', 'uncommon', 'rare', 'epic'] as const).map(isRareFishingCatch), [false, false, true, true]);
});

test('a new reel starts as the rules say', () => {
  const s = createFishingReelState('rare', 1, () => 0.5);
  assert.equal(s.progress, 0.28);
  assert.equal(s.fishPos, 0.5);
  assert.equal(s.barPos, 0.36);
  assert.ok(Math.abs(s.barSize - 0.28) < 1e-9);
  assert.ok(Math.abs(s.fishTarget - 0.5) < 1e-9);
  assert.equal(s.fishNextMoveIn, 0.45);
  assert.equal(s.holding, false);
  assert.ok(Math.abs(createFishingReelState('epic', 30).barSize - 0.36) < 1e-9);
});

test('the fish is landed when the bar keeps up with it, and escapes when it does not', () => {
  const calm = () => 0.5;
  // The fish rests near the middle; hold the bar there by tapping it up and down.
  const catching = createFishingReelState('rare', 30, calm);
  let result: string = 'playing';
  for (let i = 0; i < 2000 && result === 'playing'; i++) {
    catching.holding = catching.barPos + catching.barSize / 2 < catching.fishPos;
    result = stepFishingReel(catching, 0.016, calm);
  }
  assert.equal(result, 'caught');
  assert.equal(catching.progress, 1);

  const losing = createFishingReelState('epic', 1, calm);
  result = 'playing';
  for (let i = 0; i < 2000 && result === 'playing'; i++) result = stepFishingReel(losing, 0.016, calm); // never held: the bar sits at the bottom
  assert.equal(result, 'escaped');
  assert.equal(losing.progress, 0);
});

test('the reel keeps everything inside its bounds, even with huge or bad time steps', () => {
  const s = createFishingReelState('epic', 10);
  s.holding = true;
  for (let i = 0; i < 400; i++) {
    stepFishingReel(s, i % 7 === 0 ? 10 : Number.NaN);
    assert.ok(s.barPos >= 0 && s.barPos <= 1 - s.barSize + 1e-9);
    assert.ok(s.fishPos >= 0.04 && s.fishPos <= 0.96);
    assert.ok(s.progress >= 0 && s.progress <= 1);
    if (s.progress <= 0 || s.progress >= 1) break;
  }
});
