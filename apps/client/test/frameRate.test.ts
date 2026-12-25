import assert from 'node:assert/strict';
import test from 'node:test';
import { FrameCounter, markFrame, takeFrame } from '../src/game/frameRate';

/** Runs a screen for a second and returns every number shown. */
function run(counter: FrameCounter, refreshHz: number, drawEvery: number, from = 0): number[] {
  const shown: number[] = [];
  for (let i = 0; i <= refreshHz; i++) {
    const fps = counter.tick(from + (i * 1000) / refreshHz, i % drawEvery === 0);
    if (fps !== null) shown.push(fps);
  }
  return shown;
}
const near = (got: number[], want: number) => {
  assert.ok(got.length > 0);
  for (const fps of got) assert.ok(Math.abs(fps - want) <= 2, `${fps} is not about ${want}`);
};

test('counts the pictures, not the screen refreshes', () => {
  near(run(new FrameCounter(), 60, 1), 60);
  near(run(new FrameCounter(), 120, 2), 60);
  near(run(new FrameCounter(), 60, 2), 30);
});

test('shows a stall, but not the time spent in another tab', () => {
  const stalled = new FrameCounter();
  stalled.tick(0, true);
  assert.equal(stalled.tick(2000, true), 1);

  const left = new FrameCounter();
  left.tick(0, true);
  left.reset();
  near(run(left, 60, 1, 60_000), 60);
});

test('two layers drawn for one refresh are one picture', () => {
  takeFrame();
  markFrame();
  markFrame();
  assert.equal(takeFrame(), true);
  assert.equal(takeFrame(), false);
});
