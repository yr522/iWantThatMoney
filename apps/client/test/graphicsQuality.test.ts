import assert from 'node:assert/strict';
import test from 'node:test';
import {
  QUALITY_LOCKED,
  QUALITY_PRESETS,
  defaultQuality,
  graphicsPreset,
  storeQuality,
  storedQuality,
} from '../src/game/graphicsQuality';

function withMockWindow(coarse: boolean, fn: (store: Map<string, string>) => void) {
  const prev = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window: unknown }).window = {
    matchMedia: (q: string) => ({ matches: q.includes('coarse') ? coarse : false }),
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };
  try {
    fn(store);
  } finally {
    if (prev === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window: unknown }).window = prev;
  }
}

test('graphics quality is unlocked and presets scale monotonically', () => {
  assert.equal(QUALITY_LOCKED, false);
  const { low, mid, high } = QUALITY_PRESETS;
  assert.ok(low.maxPixelRatio < mid.maxPixelRatio && mid.maxPixelRatio < high.maxPixelRatio);
  assert.ok(low.lamps < mid.lamps && mid.lamps < high.lamps);
  assert.ok(low.particles < mid.particles && mid.particles < high.particles);
  assert.equal(low.shadows, false);
  assert.equal(mid.shadows, true);
  assert.equal(high.shadows, true);
  assert.equal(low.mirror, 0);
  assert.ok(mid.mirror > 0 && high.mirror > mid.mirror);
  assert.equal(low.everyFrame, false);
  assert.equal(mid.everyFrame, false);
  assert.equal(high.everyFrame, true);
});

test('defaultQuality and storedQuality fall back to high on desktop and mid on coarse pointer', () => {
  withMockWindow(false, () => {
    assert.equal(defaultQuality(), 'high');
    assert.equal(storedQuality(), 'high');
    assert.deepEqual(graphicsPreset(), QUALITY_PRESETS.high);
  });
  withMockWindow(true, () => {
    assert.equal(defaultQuality(), 'mid');
    assert.equal(storedQuality(), 'mid');
    assert.deepEqual(graphicsPreset(), QUALITY_PRESETS.mid);
  });
});

test('storeQuality persists user selection for storedQuality and graphicsPreset', () => {
  withMockWindow(false, () => {
    storeQuality('low');
    assert.equal(storedQuality(), 'low');
    assert.deepEqual(graphicsPreset(), QUALITY_PRESETS.low);
    storeQuality('mid');
    assert.equal(storedQuality(), 'mid');
    assert.deepEqual(graphicsPreset(), QUALITY_PRESETS.mid);
  });
});
