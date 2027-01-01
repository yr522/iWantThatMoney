import assert from 'node:assert/strict';
import { it } from 'node:test';
import type { StarterClassId } from '@moratorium/shared';
import { getSkillBar } from '@moratorium/shared';

it('every class has the same cooldown on the same key', () => {
  // slots in the order of the keys A S D F R Space
  const secs = (id: StarterClassId) =>
    [0, 1, 4, 5, 2, 3].map((slot) => getSkillBar(id)[slot]?.cooldownSec ?? null);
  for (const id of ['knight', 'mage', 'archer'] as const) assert.deepEqual(secs(id), [7, 20, 25, null, 60, 5], id);
  // 성서의 기도 has no match in the other classes
  assert.deepEqual(secs('healer'), [7, 20, 25, 8, 60, 5]);
});
