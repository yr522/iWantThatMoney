import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_GROWTH, NO_GROWTH, chatFontStep, clampGrowth } from '../src/components/chatSize';

test('the chat box never goes below its default size or past its maximum', () => {
  assert.deepEqual(clampGrowth({ dw: -50, dh: -1 }), NO_GROWTH);
  assert.deepEqual(clampGrowth({ dw: 9999, dh: 9999 }), MAX_GROWTH);
  assert.deepEqual(clampGrowth({ dw: Number.NaN, dh: Number.NaN }), NO_GROWTH);
});

test('a small screen lowers the maximum, and no room at all means the default size', () => {
  assert.deepEqual(clampGrowth(MAX_GROWTH, { dw: 40, dh: 60 }), { dw: 40, dh: 60 });
  assert.deepEqual(clampGrowth(MAX_GROWTH, { dw: -10, dh: -10 }), NO_GROWTH);
});

test('the text grows in single steps and stops at three', () => {
  const at = (share: number) => chatFontStep({ dw: MAX_GROWTH.dw * share, dh: MAX_GROWTH.dh * share });
  assert.deepEqual([0, 0.29, 0.31, 0.59, 0.61, 0.89, 0.91, 1].map(at), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(chatFontStep({ dw: MAX_GROWTH.dw, dh: 0 }), 1); // stretched one way only
});
