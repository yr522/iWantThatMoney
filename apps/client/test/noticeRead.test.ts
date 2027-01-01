import assert from 'node:assert/strict';
import test from 'node:test';
import { hasUnseen, parseSeen, withSeen } from '../src/app/noticeRead';

const first = { no: 1, version: 1 };
const second = { no: 2, version: 1 };

test('a notice is unseen until looked at, and again after it was changed', () => {
  assert.equal(hasUnseen([], {}), false);
  assert.equal(hasUnseen([first], {}), true);
  const seen = withSeen({}, [first, second]);
  assert.equal(hasUnseen([first, second], seen), false);
  assert.equal(hasUnseen([{ no: 1, version: 2 }, second], seen), true);
  assert.equal(hasUnseen([{ no: 3, version: 1 }, first], seen), true);
});

test('taking a notice down leaves nothing unseen, and an older list never forgets a newer version', () => {
  const seen = withSeen({}, [{ no: 1, version: 3 }, second]);
  assert.equal(hasUnseen([second], seen), false);
  assert.deepEqual(withSeen(seen, [first]), seen);
});

test('notices read before versions were kept stay read unless they were changed', () => {
  assert.equal(hasUnseen([first, second], {}, 2), false);
  assert.equal(hasUnseen([first, second], {}, 1), true);
  assert.equal(hasUnseen([{ no: 1, version: 2 }], {}, 2), true);
});

test('a broken record counts as nothing seen', () => {
  for (const raw of [null, '', '{', '3', '[1]', 'null']) assert.deepEqual(parseSeen(raw), {});
  assert.deepEqual(parseSeen('{"1":2,"2":"x"}'), { 1: 2 });
});
