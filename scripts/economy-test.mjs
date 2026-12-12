import assert from 'node:assert/strict';
import { STARTER_CLASSES, calculateOfflineReward } from '@moratorium/shared';
import { simulate } from './economy-sim.mjs';

for (const classId of Object.keys(STARTER_CLASSES)) {
  for (const hours of [.5, 2, 8, 24]) {
    const base = { classId, hours };
    const rows = simulate(base);
    assert.deepEqual(rows.map(r => r.day), [1,7,14,30]);
    for (const r of rows) {
      assert.ok(Object.values(r).filter(x => typeof x === 'number').every(Number.isFinite));
      assert.equal(r.offlineHours, Math.min(12,24-hours)*r.day);
      assert.equal(r.balance, r.income - r.spent);
      assert.ok(r.stones >= 0 && r.plus.every(x => x >= 0 && x <= 10));
      assert.ok(r.online >= r.loot && r.loot >= r.dismantle);
    }
    const simple = { ...base, enhance:false };
    const a = simulate(simple)[0];
    const b = simulate({ ...simple, offline:false })[0];
    const off = calculateOfflineReward(b.level,(24-hours)*3600);
    assert.ok(Math.abs(a.balance-b.balance-off.gold)<1e-6);
    assert.equal(a.enhancement,0);
    const c = simulate({ ...simple, price:0, upkeep:100 })[0];
    assert.ok(Math.abs(c.balance-a.balance-a.potions+hours*100)<1e-6);
  }
}
assert.ok(simulate({ classId:'knight',hours:2,upkeep:100000 })[0].minBalance < 0);
console.log('PASS: 64 snapshots, offline net, potion pricing, fixed upkeep, deficits and upgrades');