#!/usr/bin/env node
/**
 * Skill loadout + auto skill cycle checks (docs/13). Uses the real @moratorium/shared build.
 * Usage: npm run test:skills   (build shared first: npm run -s build -w packages/shared)
 */
import * as S from '@moratorium/shared';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b));

// --- loadout: legacy save gets classic Z/X/C ---
for (const cid of ['knight', 'healer', 'mage', 'swordsman']) {
  const ids = S.STARTER_CLASSES[cid].skills.map((s) => s.id);
  const n = S.computeSkillLoadout({ classId: cid, level: 20 });
  eq(n.skillLoadout, [ids[0], ids[1], ids[2], null, null], cid + ' legacy layout');
  eq(n.skillUnlocksSeen, ids, cid + ' seen');
  const p = S.normalizeSkillLoadout({ classId: cid, level: 20 });
  ok(S.normalizeSkillLoadout(p) === p, cid + ' idempotent (same object)');
}
// --- garbage input repaired ---
let n = S.computeSkillLoadout({ classId: 'knight', level: 5, skillLoadout: ['knight_e', 'knight_q', 'knight_q', 'mage_q', 42, 'x'], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_w', 'knight_q', 'knight_e', null, null], 'invalid slots dropped, damaged Z repaired with unequipped knight_w, ult refilled');
// player emptied a seen normal skill: stays empty
n = S.computeSkillLoadout({ classId: 'knight', level: 5, skillLoadout: ['knight_q', null, 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_q', null, 'knight_e', null, null], 'emptied slot preserved');
// ult slot cannot be emptied
n = S.computeSkillLoadout({ classId: 'knight', level: 5, skillLoadout: ['knight_q', 'knight_w', null, null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout[2], 'knight_e', 'ult slot always filled');
// short array / non-array
eq(S.computeSkillLoadout({ classId: 'mage', level: 1, skillLoadout: 'bad' }).skillLoadout, ['mage_q', 'mage_w', 'mage_e', null, null], 'non-array loadout');
// unknown class seen ids filtered
eq(S.computeSkillLoadout({ classId: 'mage', level: 1, skillLoadout: [], skillUnlocksSeen: ['knight_q'] }).skillUnlocksSeen, ['mage_q', 'mage_w', 'mage_e'], 'foreign seen filtered');
// newly unlocked skill auto-equips into first empty normal slot (simulate with fake future skill)
const knight = S.STARTER_CLASSES.knight;
const fake = { ...knight.skills[0], id: 'knight_fake', unlockLevel: 3 };
knight.skills.push(fake);
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout[3], null, 'locked skill not equipped');
n = S.computeSkillLoadout({ classId: 'knight', level: 3, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_q', 'knight_w', 'knight_e', 'knight_fake', null], 'new unlock auto-equipped into F');
n = S.computeSkillLoadout({ classId: 'knight', level: 3, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e', 'knight_fake'] });
eq(n.skillLoadout[3], null, 'seen skill not re-equipped');
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_w', 'knight_e', 'knight_fake', null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e', 'knight_fake'] });
eq(n.skillLoadout[3], null, 'equipped but locked (level rollback) removed');
knight.skills.pop();

// --- companions helpers ---
eq(S.getUltimateSkill('mage').id, 'mage_e', 'ultimate helper');
eq(S.getPrimarySkill('swordsman').id, 'sword_q', 'primary helper');

// --- auto cycle ---
const defs = (cid) => S.resolveLoadoutDefs({ classId: cid, level: 1 });
const ctx = (o = {}) => ({ mp: 200, hpRatio: 1, cooldowns: [0, 0, 0, 0, 0], readyAt: [0, 0, 0, 0, 0], enemiesInRange: () => 3, ...o });
eq(S.pickAutoSkill(defs('knight'), ctx()), 2, 'ultimate first');
eq(S.pickAutoSkill(defs('knight'), ctx({ cooldowns: [0, 0, 5, 0, 0] })), 0, 'then slot 0 (tie, same idle)');
eq(S.pickAutoSkill(defs('knight'), ctx({ cooldowns: [0, 0, 5, 0, 0], readyAt: [3, 1, 0, 0, 0] })), 1, 'longest idle wins');
// healer self-heal only under 72%
eq(S.pickAutoSkill(defs('healer'), ctx({ cooldowns: [2, 0, 5, 0, 0] })), null, 'healer heal skipped at full hp');
eq(S.pickAutoSkill(defs('healer'), ctx({ cooldowns: [0, 0, 5, 0, 0], hpRatio: 0.5, readyAt: [0, 9, 0, 0, 0] })), 1, 'heal (survival) beats offense under 72%');
// ult MP reservation: ult 1s away, mp 40, knight_q 15 → 40-15=25 < 35 → hold
eq(S.pickAutoSkill(defs('knight'), ctx({ mp: 40, cooldowns: [0, 0, 1, 0, 0] })), null, 'reserve MP for ultimate');
eq(S.pickAutoSkill(defs('knight'), ctx({ mp: 40, cooldowns: [0, 0, 5, 0, 0] })), 0, 'no reserve when ult far');
// healer heal ignores reservation
eq(S.pickAutoSkill(defs('healer'), ctx({ mp: 40, hpRatio: 0.3, cooldowns: [0, 0, 1, 0, 0] })), 1, 'survival ignores reservation');
// no MP for anything
eq(S.pickAutoSkill(defs('mage'), ctx({ mp: 5 })), null, 'basic attack when no mp');
// enemiesNear rule
const near = [{ ...defs('mage')[0], ai: { when: 'enemiesNear', value: 2, priority: 5 } }, defs('mage')[1], defs('mage')[2], null, null];
eq(S.pickAutoSkill(near, ctx({ cooldowns: [0, 0, 5, 0, 0], enemiesInRange: () => 1 })), 1, 'enemiesNear unmet → other skill');
eq(S.pickAutoSkill(near, ctx({ cooldowns: [0, 0, 5, 0, 0], enemiesInRange: () => 2 })), 0, 'enemiesNear met + higher priority');
// never rule
const nev = [{ ...defs('mage')[0], ai: { when: 'never', priority: 9 } }, null, null, null, null];
eq(S.pickAutoSkill(nev, ctx()), null, 'never skill not auto-cast');

// --- rotation simulation: 60s of knight, all equipped skills get cast ---
for (const cid of ['knight', 'healer', 'mage', 'swordsman']) {
  const slots = defs(cid);
  const maxMp = S.STARTER_CLASSES[cid].baseMp;
  const t = new S.SkillSlotTimers();
  let mp = maxMp, now = 0; const casts = [0, 0, 0, 0, 0];
  for (let step = 0; step < 600; step++) {
    const dt = 0.1; now += dt; t.tick(dt, now); mp = Math.min(maxMp, mp + 5 * dt);
    const hpRatio = cid === 'healer' && step % 100 > 70 ? 0.6 : 1;
    const s = S.pickAutoSkill(slots, { mp, hpRatio, cooldowns: t.cooldowns, readyAt: t.readyAt, enemiesInRange: () => 3 });
    if (s != null) { mp -= slots[s].mpCost; t.start(s, slots[s].cooldownSec); casts[s]++; }
  }
  console.log('60s', cid, 'casts per slot', casts);
  ok(casts[0] > 0 && casts[1] > 0 && casts[2] > 0, cid + ' all equipped skills cycle');
  if (cid !== 'healer') ok(Math.min(casts[0], casts[1]) / Math.max(casts[0], casts[1]) >= 0.5, cid + ' normal skills roughly balanced');
}
// --- Codex P1 QA regressions ---
// #4 duplicate id must not leave a permanently empty slot
n = S.computeSkillLoadout({ classId: 'knight', level: 5, skillLoadout: ['knight_q', 'knight_q', 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_q', 'knight_w', 'knight_e', null, null], 'duplicate slot repaired');
// #1 healer: survival heal under 72% is intentionally preferred over Z (docs/13 §5-4)
eq(S.pickAutoSkill(defs('healer'), ctx({ mp: 30, hpRatio: 0.7, cooldowns: [0, 0, 5, 0, 0] })), 1, 'healer heal first at 70% hp');
// #3 conditional ultimate that cannot fire must not reserve MP
{
  const m = defs('mage');
  const condUlt = [m[0], m[1], { ...m[2], ai: { when: 'enemiesNear', value: 2, priority: 9 } }, null, null];
  eq(S.pickAutoSkill(condUlt, ctx({ mp: 50, cooldowns: [0, 0, 0, 0, 0], enemiesInRange: () => 1 })), 0, 'no reservation for ult whose condition is unmet');
}
// #2 rotation waits for the next skill's MP (intended, docs/13 §5-5) and resumes once affordable
eq(S.pickAutoSkill(defs('mage'), ctx({ mp: 20, cooldowns: [0, 0, 5, 0, 0], readyAt: [5, 1, 0, 0, 0] })), null, 'waits for X MP instead of casting Z');
eq(S.pickAutoSkill(defs('mage'), ctx({ mp: 28, cooldowns: [0, 0, 5, 0, 0], readyAt: [5, 1, 0, 0, 0] })), 1, 'casts X once affordable');
// deadlock guard: reservation dropped when cost+ult exceeds the MP pool
eq(S.pickAutoSkill(defs('mage'), ctx({ mp: 30, maxMp: 60, cooldowns: [0, 0, 1, 0, 0], readyAt: [5, 1, 0, 0, 0] })), 1, 'reserve skipped when pool too small');
console.log(`pass ${pass} fail ${fail}`);
if (fail > 0) process.exit(1);