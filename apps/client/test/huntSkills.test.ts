import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DUNGEON_ZONES, createEmptyGear, emptyHuntGain, getSkillBar, STARTER_CLASSES, type CharacterProfile, type DungeonZoneId, type StarterClassId } from '@moratorium/shared';

Object.assign(globalThis, { window: globalThis, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, removeEventListener() {} });
const { HuntEngine } = await import('../src/hunt/huntEngine.ts');
const { skillSlotForCode } = await import('../src/game/combatKeys.ts');

const CLASSES = Object.keys(STARTER_CLASSES) as StarterClassId[];

/** A new character of level 1 with everything it earns thrown away. */
function hunt(classId: StarterClassId) {
  const profile = {
    id: 'me', nickname: '나', title: '', classId, level: 1, exp: 0, maxExp: 1e12, gold: 0, residualLight: 0, starShards: 0, inventory: [],
    equippedGear: createEmptyGear(), potionStock: {}, appearance: {},
  } as unknown as CharacterProfile;
  void emptyHuntGain;
  return new HuntEngine(Object.keys(DUNGEON_ZONES)[0] as DungeonZoneId, {
    profile: () => profile, gain: () => ({ profile, dismantled: { gold: 0, stones: 0 } }) as never, usePotion() {}, buyPotions() {}, send: () => true, onPartyLost() {},
  });
}

describe('the hunt with the remade skills', () => {
  it('A S R Space D F are the six places of the bar', () => {
    assert.deepEqual(['KeyA', 'KeyS', 'KeyR', 'Space', 'KeyD', 'KeyF', 'KeyX'].map(skillSlotForCode), [0, 1, 2, 3, 4, 5, null]);
  });

  for (const classId of CLASSES) {
    it(`${classId}: AUTO uses every skill at level 1`, () => {
      const engine = hunt(classId);
      const used = new Set<number>();
      const before = engine.triggerSkill.bind(engine);
      engine.triggerSkill = (slot, fromUser) => {
        const cds = engine.snapshot().cooldowns[slot];
        before(slot, fromUser);
        if (engine.snapshot().cooldowns[slot] > cds) used.add(slot);
      };
      for (let t = 0; t <= 300_000; t += 33) engine.advance(t);
      const all = getSkillBar(classId).flatMap((s, i) => (s ? [i] : []));
      assert.deepEqual([...used].sort(), all);
      assert.ok(engine.totals.kills > 10);
    });

    it(`${classId}: every skill can be used by hand at level 1`, () => {
      for (const [slot, def] of getSkillBar(classId).entries()) {
        if (!def || def.id === 'knight_horizon') continue;
        const engine = hunt(classId);
        engine.setAutoHunt(false);
        engine.advance(0);
        engine.triggerSkill(slot);
        assert.equal(engine.snapshot().cooldowns[slot], def.cooldownSec, def.id);
        for (let t = 33; t <= 9000; t += 33) engine.advance(t);
      }
    });
  }

  it('지평선 가르기 needs the gauge', () => {
    const engine = hunt('knight');
    engine.setAutoHunt(false);
    engine.triggerSkill(1);
    assert.equal(engine.snapshot().cooldowns[1], 0);
  });

  it('궁수 leaps on a second press of Space', () => {
    const engine = hunt('archer');
    engine.setAutoHunt(false);
    engine.advance(0);
    engine.triggerSkill(3);
    for (let t = 20; t <= 200; t += 20) engine.advance(t);
    engine.triggerSkill(3);
    for (let t = 220; t <= 400; t += 20) engine.advance(t);
    assert.ok(engine.height > 0);
  });
});
