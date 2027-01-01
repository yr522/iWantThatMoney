import assert from 'node:assert/strict';
import { it } from 'node:test';
import { STARTER_CLASSES, type StarterClassId } from '@moratorium/shared';
import { practiceCooldownSec, remakePracticeSlotSkill } from '../src/game/remakeSkills.ts';

it('practice room cooldowns are the ones the user set: by slot, ultimate 60, Space 5', () => {
  const secs = (id: StarterClassId, shared: Record<number, string> = {}) =>
    [0, 1, 4, 5, 2, 3].map((slot) => {
      const def = remakePracticeSlotSkill(id, slot) ?? STARTER_CLASSES[id].skills.find((s) => s.name === shared[slot]);
      return def ? practiceCooldownSec(def) : null;
    });
  assert.deepEqual(secs('knight'), [10, 25, 20, null, 60, 5]);
  assert.deepEqual(secs('mage', { 3: '나비 흩어짐' }), [25, 20, 10, null, 60, 5]);
  assert.deepEqual(secs('archer'), [25, 10, 20, null, 60, 5]);
  // 성서의 기도 (8) was left as it was
  assert.deepEqual(secs('healer', { 1: '악령의 손아귀' }), [10, 20, 8, 25, 60, 5]);
});
