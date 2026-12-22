import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  ADVANCEMENT_META, EQUIP_SLOTS, STARTER_CLASSES, computeCharacterStats, computeStatBreakdown, createEmptyGear, createStarterProfile,
  rollEquipmentDropForZone, BASE_CRIT_CHANCE, type CharacterProfile, type StarterClassId,
} from '@moratorium/shared';

const NOW = 1_800_000_000_000;

function sample(classId: StarterClassId, i: number): CharacterProfile {
  const p = createStarterProfile({ id: 'x', nickname: 'n', bio: '', classId, appearance: {} as CharacterProfile['appearance'] });
  const gear = createEmptyGear();
  for (const slot of EQUIP_SLOTS) {
    if ((i + slot.length) % 5 === 0) continue;
    const { item } = rollEquipmentDropForZone('zone5_iris', false, { slot, forceRarity: 'epic' });
    gear[slot] = { ...item, id: slot, enhanceLevel: i % 11 };
  }
  return {
    ...p,
    level: 1 + (i % 30),
    equippedGear: gear,
    advancedClass: i % 2 ? ADVANCEMENT_META[classId].name : null,
    activeBuff: i % 3 ? { id: 'b', name: 'b', atkBonusPct: 12, hpBonusPct: 7, critBonusPct: 3, expiresAt: NOW + (i % 2 ? 1000 : -1000) } : null,
  };
}

describe('stat breakdown on the 내 정보 card', () => {
  it('always adds up to what combat uses', () => {
    for (const classId of Object.keys(STARTER_CLASSES) as StarterClassId[]) {
      for (let i = 0; i < 120; i++) {
        const p = sample(classId, i);
        const opts = { includeBuff: true, now: NOW };
        const stats = computeCharacterStats(p, opts);
        const rows = Object.fromEntries(computeStatBreakdown(p, opts).map((r) => [r.key, r]));
        assert.equal(rows.atk.total, stats.atk);
        assert.equal(rows.hp.total, stats.maxHp);
        assert.equal(rows.def.total, stats.def);
        assert.equal(rows.mp.total, stats.maxMp);
        assert.ok(Math.abs(rows.critRate.total / 100 - (BASE_CRIT_CHANCE + stats.critBonus)) < 0.001);
        assert.ok(Math.abs(rows.critDamage.total / 100 - stats.critDamageMult) < 0.001);
        for (const r of Object.values(rows)) {
          const sum = r.parts.reduce((n, part) => n + part.value, 0);
          assert.ok(Math.abs(sum - r.total) < 0.051, `${classId} #${i} ${r.key}: ${sum} vs ${r.total}`);
        }
      }
    }
  });

  it('marks a crit stat whose equipment cap is reached', () => {
    const p = sample('knight', 1);
    p.equippedGear!.gloves = { ...p.equippedGear!.gloves!, levelReq: 1, critRate: 500 };
    const crit = computeStatBreakdown(p, { now: NOW }).find((r) => r.key === 'critRate')!;
    assert.equal(crit.capped, true);
    assert.equal(crit.total, 67, '22% base + 45% cap');
  });
});
