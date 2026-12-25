#!/usr/bin/env node
/**
 * Skill loadout + auto skill cycle checks (docs/13). Uses the real @moratorium/shared build.
 * Usage: npm run test:skills   (build shared first: npm run -s build -w packages/shared)
 */
import * as S from '@moratorium/shared';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' got=' + JSON.stringify(a) + ' want=' + JSON.stringify(b));

// --- loadout: legacy save keeps classic Z/X/C; Lv.3/8 unlocks fill F/G, Lv.13 has no free slot ---
for (const cid of ['knight', 'healer', 'mage', 'archer']) {
  const ids = S.STARTER_CLASSES[cid].skills.map((s) => s.id);
  const n = S.computeSkillLoadout({ classId: cid, level: 20 });
  eq(n.skillLoadout, [ids[0], ids[1], ids[2], ids[3], ids[4]], cid + ' legacy layout');
  eq(S.computeSkillLoadout({ classId: cid, level: 1 }).skillLoadout, [ids[0], ids[1], ids[2], null, null], cid + ' Lv.1 layout');
  eq(n.skillUnlocksSeen, ids, cid + ' seen');
  const p = S.normalizeSkillLoadout({ classId: cid, level: 20 });
  ok(S.normalizeSkillLoadout(p) === p, cid + ' idempotent (same object)');
}
// --- garbage input repaired ---
let n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_e', 'knight_q', 'knight_q', 'mage_q', 42, 'x'], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_w', 'knight_q', 'knight_e', null, null], 'invalid slots dropped, damaged Z repaired with unequipped knight_w, ult refilled');
// player emptied a seen normal skill: stays empty
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', null, 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_q', null, 'knight_e', null, null], 'emptied slot preserved');
// ult slot cannot be emptied
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_w', null, null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout[2], 'knight_e', 'ult slot always filled');
// short array / non-array
eq(S.computeSkillLoadout({ classId: 'mage', level: 1, skillLoadout: 'bad' }).skillLoadout, ['mage_q', 'mage_w', 'mage_e', null, null], 'non-array loadout');
// unknown class seen ids filtered
eq(S.computeSkillLoadout({ classId: 'mage', level: 1, skillLoadout: [], skillUnlocksSeen: ['knight_q'] }).skillUnlocksSeen, ['mage_q', 'mage_w', 'mage_e'], 'foreign seen filtered');
// newly unlocked skill auto-equips into first empty normal slot (real knight_a, Lv.3)
const seen3 = ['knight_q', 'knight_w', 'knight_e'];
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: seen3 });
eq(n.skillLoadout[3], null, 'locked skill not equipped');
n = S.computeSkillLoadout({ classId: 'knight', level: 3, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: seen3 });
eq(n.skillLoadout, ['knight_q', 'knight_w', 'knight_e', 'knight_a', null], 'new unlock auto-equipped into F');
n = S.computeSkillLoadout({ classId: 'knight', level: 3, skillLoadout: ['knight_q', 'knight_w', 'knight_e', null, null], skillUnlocksSeen: [...seen3, 'knight_a'] });
eq(n.skillLoadout[3], null, 'seen skill not re-equipped');
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_w', 'knight_e', 'knight_a', null], skillUnlocksSeen: [...seen3, 'knight_a'] });
eq(n.skillLoadout[3], null, 'equipped but locked (level rollback) removed');
// Lv.13: 5 normal skills > 4 normal slots → existing build kept, knight_c waits for the player's choice
n = S.computeSkillLoadout({ classId: 'knight', level: 13, skillLoadout: ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b'], skillUnlocksSeen: [...seen3, 'knight_a', 'knight_b'] });
eq(n.skillLoadout, ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b'], 'Lv.13 keeps current build');
ok(n.skillUnlocksSeen.includes('knight_c'), 'Lv.13 skill marked seen');

// --- companions helpers ---
eq(S.getUltimateSkill('mage').id, 'mage_e', 'ultimate helper');
eq(S.getPrimarySkill('archer').id, 'archer_q', 'primary helper');

// --- auto cycle ---
const defs = (cid) => S.resolveLoadoutDefs({ classId: cid, level: 1 });
// The selector / step-in checks below were written against the pre-마녀 mage numbers. 마녀 v3 (2026-12-25) changed
// costs, priorities and 고목의 덩굴's reach, so those numbers are pinned here: the checks keep testing pickAutoSkill /
// autoEngageDistance, not the class data (witchCombat.test.ts covers the Witch itself).
const LEGACY_MAGE = {
  mage_q: { mpCost: 16, cooldownSec: 2.5, ai: { when: 'always', priority: 2 } },
  mage_w: { mpCost: 28, cooldownSec: 6.5, ai: { when: 'always', priority: 2 } },
  mage_e: { mpCost: 42, cooldownSec: 12 },
  mage_b: { mpCost: 20, range: 170, ai: { when: 'enemiesNear', value: 2, priority: 3 } },
};
const legacyMage = (id) => ({ ...S.getSkillDef('mage', id), ...(LEGACY_MAGE[id] ?? {}) });
const legacyMageDefs = () => [legacyMage('mage_q'), legacyMage('mage_w'), legacyMage('mage_e'), null, null];
const ctx = (o = {}) => ({ mp: 200, hpRatio: 1, cooldowns: [0, 0, 0, 0, 0], readyAt: [0, 0, 0, 0, 0], enemiesInRange: () => 3, ...o });
eq(S.pickAutoSkill(defs('knight'), ctx()), 2, 'ultimate first');
eq(S.pickAutoSkill(defs('knight'), ctx({ cooldowns: [0, 0, 5, 0, 0] })), 0, 'then slot 0 (tie, same idle)');
eq(S.pickAutoSkill(defs('knight'), ctx({ cooldowns: [0, 0, 5, 0, 0], readyAt: [3, 1, 0, 0, 0] })), 1, 'longest idle wins');
// healer self-heal only under 72%. Since the 봉인 사제 remake (2026-12-25) the heal is 성서의 기도 (healer_b, Lv.8, slot G);
// healer_a (붕대 결박) is kept on cooldown so only the heal's own rule is tested.
const healerDefs = () => S.resolveLoadoutDefs({ classId: 'healer', level: 8 });
eq(healerDefs().map((d) => d?.id), ['healer_q', 'healer_w', 'healer_e', 'healer_a', 'healer_b'], 'healer Lv.8 bar');
eq(S.pickAutoSkill(healerDefs(), ctx({ cooldowns: [2, 2, 5, 2, 0] })), null, 'healer heal skipped at full hp');
eq(S.pickAutoSkill(healerDefs(), ctx({ cooldowns: [0, 0, 5, 2, 0], hpRatio: 0.5, readyAt: [0, 0, 0, 0, 9] })), 4, 'heal (survival) beats offense under 72%');
// ult MP reservation: ult 1s away, mp 40, knight_q 15 → 40-15=25 < 35 → hold
eq(S.pickAutoSkill(defs('knight'), ctx({ mp: 40, cooldowns: [0, 0, 1, 0, 0] })), null, 'reserve MP for ultimate');
eq(S.pickAutoSkill(defs('knight'), ctx({ mp: 40, cooldowns: [0, 0, 5, 0, 0] })), 0, 'no reserve when ult far');
// healer heal ignores reservation
eq(S.pickAutoSkill(healerDefs(), ctx({ mp: 40, hpRatio: 0.3, cooldowns: [0, 0, 1, 2, 0] })), 4, 'survival ignores reservation');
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
for (const cid of ['knight', 'healer', 'mage', 'archer']) {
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
n = S.computeSkillLoadout({ classId: 'knight', level: 2, skillLoadout: ['knight_q', 'knight_q', 'knight_e', null, null], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e'] });
eq(n.skillLoadout, ['knight_q', 'knight_w', 'knight_e', null, null], 'duplicate slot repaired');
// #1 healer: survival heal under 72% is intentionally preferred over Z (docs/13 §5-4)
eq(S.pickAutoSkill(healerDefs(), ctx({ mp: 30, hpRatio: 0.7, cooldowns: [0, 0, 5, 2, 0] })), 4, 'healer heal first at 70% hp');
// #3 conditional ultimate that cannot fire must not reserve MP
{
  const m = defs('mage');
  const condUlt = [m[0], m[1], { ...m[2], ai: { when: 'enemiesNear', value: 2, priority: 9 } }, null, null];
  eq(S.pickAutoSkill(condUlt, ctx({ mp: 50, cooldowns: [0, 0, 0, 0, 0], enemiesInRange: () => 1 })), 0, 'no reservation for ult whose condition is unmet');
}
// #2 rotation waits for the next skill's MP (intended, docs/13 §5-5) and resumes once affordable
eq(S.pickAutoSkill(legacyMageDefs(), ctx({ mp: 20, cooldowns: [0, 0, 5, 0, 0], readyAt: [5, 1, 0, 0, 0] })), null, 'waits for X MP instead of casting Z');
eq(S.pickAutoSkill(legacyMageDefs(), ctx({ mp: 28, cooldowns: [0, 0, 5, 0, 0], readyAt: [5, 1, 0, 0, 0] })), 1, 'casts X once affordable');
// deadlock guard: reservation dropped when cost+ult exceeds the MP pool
eq(S.pickAutoSkill(legacyMageDefs(), ctx({ mp: 30, maxMp: 60, cooldowns: [0, 0, 1, 0, 0], readyAt: [5, 1, 0, 0, 0] })), 1, 'reserve skipped when pool too small');
// --- P2 data sanity: 6 skills per class, 1 ultimate, unlock 1/1/1/3/8/13, kind-specific fx present ---
for (const cid of ['knight', 'healer', 'mage', 'archer']) {
  const sk = S.STARTER_CLASSES[cid].skills;
  eq(sk.length, 6, cid + ' has 6 skills');
  eq(sk.filter((s) => s.slotType === 'ultimate').length, 1, cid + ' one ultimate');
  eq(sk.map((s) => s.unlockLevel).sort((a, b) => a - b), [1, 1, 1, 3, 8, 13], cid + ' unlock levels');
  for (const s of sk) {
    const fx = s.fx ?? {};
    const need = { dash_stun: fx.cc && fx.move, pull: fx.pull, counter: fx.counterWindowSec, reposition: fx.move, nova: fx.cc, zone: fx.zone, launch: fx.cc, channel: fx.channel }[s.kind];
    if (need !== undefined) ok(!!need, s.id + ' has fx for ' + s.kind);
    ok(s.mpCost > 0 && s.cooldownSec > 0, s.id + ' cost/cd');
  }
}
// survivalOnly (still approaching): offense + ultimate suppressed, survival allowed
{
  const k = S.resolveLoadoutDefs({ classId: 'mage', level: 8 }); // mage_q, mage_w, mage_e, mage_a(blink), mage_b
  eq(S.pickAutoSkill(k, ctx({ survivalOnly: true })), null, 'survivalOnly blocks ult/offense');
  eq(S.pickAutoSkill(k, ctx({ survivalOnly: true, incomingHitSec: 0.25 })), 3, 'survivalOnly allows blink on incoming hit');
  eq(S.pickAutoSkill(k, ctx({ survivalOnly: true, incomingHitSec: 0.4 })), null, 'blink waits until its 0.3s i-frames cover the hit');
  eq(S.pickAutoSkill(k, ctx({ survivalOnly: true, incomingHitSec: 0.9 })), null, 'incoming hit too far → no blink');
}
// counter (knight_c) only on an incoming hit, never as filler
{
  const k = [S.getSkillDef('knight', 'knight_c'), null, null, null, null];
  eq(S.pickAutoSkill(k, ctx()), null, 'counter not used without incoming hit');
  eq(S.pickAutoSkill(k, ctx({ incomingHitSec: 0.4 })), 0, 'counter on incoming hit (stance 0.6s, window capped 0.45s)');
  eq(S.incomingHitWindowOf(S.getSkillDef('archer', 'archer_a')), 0.28, 'dodge window = i-frames');
}
// full 5-slot rotation at Lv.13 (default build): every equipped skill fires in 60s of engaged combat
for (const cid of ['knight', 'healer', 'mage', 'archer']) {
  const slots = S.resolveLoadoutDefs({ classId: cid, level: 13 });
  const maxMp = S.STARTER_CLASSES[cid].baseMp + 12 * 10;
  const t = new S.SkillSlotTimers();
  let mp = maxMp, now = 0; const casts = [0, 0, 0, 0, 0];
  for (let step = 0; step < 600; step++) {
    const dt = 0.1; now += dt; t.tick(dt, now); mp = Math.min(maxMp, mp + 5 * dt);
    const hpRatio = step % 100 > 70 ? 0.4 : 1;
    const incomingHitSec = step % 25 === 0 ? 0.2 : null;
    const s = S.pickAutoSkill(slots, { mp, maxMp, hpRatio, cooldowns: t.cooldowns, readyAt: t.readyAt, enemiesInRange: () => 3, incomingHitSec });
    if (s != null) { mp -= slots[s].mpCost; t.start(s, slots[s].cooldownSec); casts[s]++; }
  }
  console.log('60s Lv13', cid, slots.map((d) => d?.id), casts);
  ok(casts.every((c) => c > 0), cid + ' Lv13 all 5 slots cycle');
}
// --- P3 skill window: equip / swap / unequip ---
{
  const base = { classId: 'knight', level: 13, skillLoadout: ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b'], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b', 'knight_c'] };
  let r = S.equipSkill(base, 3, 'knight_c');
  eq(r.ok && r.skillLoadout, ['knight_q', 'knight_w', 'knight_e', 'knight_c', 'knight_b'], 'equip C-skill into F replaces knight_a');
  r = S.equipSkill(base, 0, 'knight_b');
  eq(r.ok && r.skillLoadout, ['knight_b', 'knight_w', 'knight_e', 'knight_a', 'knight_q'], 'equipped skill swaps places');
  r = S.equipSkill(base, 1, null);
  eq(r.ok && r.skillLoadout, ['knight_q', null, 'knight_e', 'knight_a', 'knight_b'], 'unequip normal slot');
  const after = S.normalizeSkillLoadout({ ...base, skillLoadout: r.skillLoadout });
  eq(after.skillLoadout[1], null, 'unequipped slot stays empty after normalize');
  eq(S.equipSkill(base, 2, null), { ok: false, error: 'ultimateRequired' }, 'ultimate cannot be emptied');
  eq(S.equipSkill(base, 2, 'knight_q'), { ok: false, error: 'wrongSlotType' }, 'normal skill not allowed in C');
  eq(S.equipSkill(base, 0, 'knight_e'), { ok: false, error: 'wrongSlotType' }, 'ultimate not allowed in Z');
  eq(S.equipSkill({ ...base, level: 12 }, 3, 'knight_c'), { ok: false, error: 'locked' }, 'locked skill refused');
  eq(S.equipSkill(base, 3, 'mage_q'), { ok: false, error: 'unknownSkill' }, 'foreign skill refused');
  eq(S.equipSkill(base, 7, 'knight_q'), { ok: false, error: 'badSlot' }, 'bad slot refused');
  eq(S.equipSkill(base, 0, 'knight_q').skillLoadout, base.skillLoadout, 'equip into own slot is a no-op');
  // new-skill badge
  eq(S.newUnequippedSkills(base).map((s) => s.id), ['knight_c'], 'Lv.13 unequipped skill is NEW');
  eq(S.newUnequippedSkills({ ...base, skillWindowSeenLevel: 13 }).map((s) => s.id), [], 'badge cleared after opening window');
  eq(S.newUnequippedSkills({ ...base, skillLoadout: ['knight_q', null, 'knight_e', 'knight_a', 'knight_b'], skillWindowSeenLevel: 13 }).map((s) => s.id), [], 'manually unequipped old skill is not NEW');
  eq(S.unequippedUnlockedSkills(base).map((s) => s.id), ['knight_c'], 'unequipped list');
  eq(S.newUnequippedSkills({ ...base, skillWindowSeenLevel: 'bad' }).map((s) => s.id), ['knight_c'], 'garbage seen level = never opened');
  eq(S.newUnequippedSkills({ ...base, skillWindowSeenLevel: 99 }).map((s) => s.id), [], 'seen level clamps to current level');
}
// ---- P4: ranged step-in (autoEngageDistance) & survival tie-break ----------------------------
{
  const mage = ['mage_q', 'mage_w', 'mage_e', 'mage_a', 'mage_b'].map(legacyMage);
  const base = { mp: 300, maxMp: 300, hpRatio: 1, cooldowns: [0, 0, 0, 0, 0], readyAt: [0, 0, 0, 0, 0] };
  const farCtx = { ...base, enemiesInRange: (r) => (r >= 230 ? 1 : 0) };
  const R = { standoff: S.AUTO_STANDOFF_RANGED, aliveEnemies: 4 };
  // 서리 고리 (nova 170, needs 2) is ready but nobody is inside 170 → step in to 170 × ratio
  eq(S.autoEngageDistance(mage, farCtx, R), 170 * S.AUTO_ENGAGE_RANGE_RATIO, 'engage: ranged steps in for a ready nova');
  eq(S.autoEngageDistance(mage, farCtx, { ...R, aliveEnemies: 1 }), null, 'engage: not enough enemies alive → keep stand-off');
  eq(S.autoEngageDistance(mage, { ...farCtx, cooldowns: [0, 0, 0, 0, 3] }, R), null, 'engage: nova on cooldown → keep stand-off');
  eq(S.autoEngageDistance(mage, { ...farCtx, mp: 10 }, R), null, 'engage: nova unaffordable → keep stand-off');
  eq(S.autoEngageDistance(mage, { ...base, enemiesInRange: () => 3 }, R), null, 'engage: already satisfied → no step-in');
  // Codex P4 #1: spread pack — the 2nd enemy 300 px behind the 1st can't fit a 170 reach → don't step in
  eq(S.autoEngageDistance(mage, farCtx, { ...R, clusterSpan: (n) => (n <= 1 ? 0 : 300) }), null, 'engage: spread pack → keep stand-off');
  eq(S.autoEngageDistance(mage, farCtx, { ...R, clusterSpan: (n) => (n <= 1 ? 0 : 60) }), 85, 'engage: tight pack → step in');
  // Codex P4 #2: same ultimate MP reserve as pickAutoSkill (ult 42 MP, ready in 1 s; nova 20 → needs 62)
  eq(S.autoEngageDistance(mage, { ...farCtx, mp: 50, cooldowns: [0, 0, 1, 0, 0] }, R), null, 'engage: ultimate MP reserve respected');
  eq(S.autoEngageDistance(mage, { ...farCtx, mp: 70, cooldowns: [0, 0, 1, 0, 0] }, R), 85, 'engage: enough MP for nova + reserve');
  // melee at its stand-off (105) already has the target inside 방패 돌진 (150); 빛의 사슬's step-in point is
  // beyond the stand-off, so it never pulls the knight closer than it already stands
  const knight = ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b'].map((id) => S.getSkillDef('knight', id));
  eq(S.autoEngageDistance(knight, { ...base, enemiesInRange: (r) => (r >= 105 ? 1 : 0) }, { standoff: S.AUTO_STANDOFF_MELEE, aliveEnemies: 4 }), null, 'engage: melee at contact needs no step-in');
  // AutoEngageGate: give up after AUTO_ENGAGE_GIVE_UP_SEC, then hold the stand-off for AUTO_ENGAGE_RETRY_SEC
  const gate = new S.AutoEngageGate();
  eq(gate.filter(0, 85), 85, 'gate: step-in allowed');
  eq(gate.filter(1.0, 85), 85, 'gate: still trying');
  eq(gate.filter(1.6, 85), null, 'gate: gave up after 1.5 s');
  eq(gate.filter(3.0, 85), null, 'gate: retry suppressed');
  eq(gate.filter(4.7, 85), 85, 'gate: retry after the hold');
  eq(gate.filter(5.0, null), null, 'gate: cast happened → resets');
  eq(gate.filter(5.1, 85), 85, 'gate: fresh step-in after a reset');
  // once stepped in, pickAutoSkill fires the nova (priority 3 beats the rotation)
  const nearCtx = { ...base, enemiesInRange: () => 3 };
  eq(S.pickAutoSkill(mage, nearCtx), 2, 'engage: ultimate still first when ready');
  eq(S.pickAutoSkill(mage, { ...nearCtx, cooldowns: [0, 0, 5, 0, 0] }), 4, 'engage: stepped-in nova fires next');

  // survival tie-break: two incomingHit skills of equal priority alternate by longest idle
  const healer = ['healer_q', 'healer_w', 'healer_e', 'healer_a', null].map((id) => (id ? S.getSkillDef('healer', id) : null));
  const sw = ['archer_q', 'archer_w', 'archer_e', 'archer_a', null].map((id) => (id ? S.getSkillDef('archer', id) : null));
  ok(S.getSkillDef('healer', 'healer_a').ai.when === 'incomingHit', 'healer_a dodges on an incoming hit (P4)');
  const hit = { ...base, cooldowns: [0, 0, 9, 0, 0], enemiesInRange: () => 1, incomingHitSec: 0.2 };
  eq(S.pickAutoSkill(healer, hit), 3, 'healer_a: fires on an incoming hit');
  eq(S.pickAutoSkill(healer, { ...hit, incomingHitSec: null, hpRatio: 0.5 }), 3, 'healer_a: HP 60 % fallback kept');
  const two = [sw[0], sw[1], sw[2], sw[3], { ...sw[3], id: 'archer_a2' }];
  eq(S.pickAutoSkill(two, { ...hit, readyAt: [0, 0, 0, 5, 1] }), 4, 'survival tie: longest-idle survival skill wins');
  eq(S.pickAutoSkill(two, { ...hit, readyAt: [0, 0, 0, 1, 5] }), 3, 'survival tie: order flips with idle time');
}

// --- zone balance (docs/11 §14): enemy hit mitigation, recommended power, under-level reward cap ---
{
  eq(S.computeEnemyHitDamage(100, 0), 100, 'hit: no DEF → full ATK');
  eq(S.computeEnemyHitDamage(100, 100), 50, 'hit: DEF = K halves damage');
  eq(S.computeEnemyHitDamage(3, 10000), 1, 'hit: floor 1 (DEF never zeroes damage)');
  eq(S.computeEnemyHitDamage(NaN, -5), 1, 'hit: garbage input stays safe');
  ok(S.computeEnemyHitDamage(228, 297) > 5, 'hit: Z5 mob still hurts an end-of-zone epic+5 build (old floor was 5)');

  // recommendedPower = previous zone maxLv + previous-zone epic set +3 (lowest class) × 0.8, ±5 % of the stored value.
  // Affix rolls use Math.random inside the generator: swap in a seeded PRNG for this block so the
  // result is identical on every run (a gear-curve change still trips it on purpose).
  const outfit = Object.fromEntries(Object.entries(S.STARTER_CLASSES).map(([id, c]) => [id, c.defaultOutfit]));
  const weapon = Object.fromEntries(Object.entries(S.STARTER_CLASSES).map(([id, c]) => [id, c.defaultWeapon]));
  const avgPower = (cls, level, zoneId, rarity, enh, n = 30) => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const gear = S.createEmptyGear();
      for (const slot of S.EQUIP_SLOTS) {
        const it = S.rollEquipmentDropForZone(zoneId, false, { forceRarity: rarity, slot }).item;
        it.enhanceLevel = enh;
        gear[slot] = it;
      }
      sum += S.computeCombatPower({ classId: cls, level, appearance: { outfit: outfit[cls], weapon: weapon[cls] }, equippedGear: gear });
    }
    return sum / n;
  };
  const realRandom = Math.random;
  let seed = 0x5eed1234;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = seed;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  try {
    const Z = S.DUNGEON_ZONE_LIST;
    eq(Z[0].recommendedPower, 0, 'power: zone 1 has no recommendation');
    for (let i = 1; i < Z.length; i++) {
      const prev = Z[i - 1];
      const want = Math.min(...Object.keys(S.STARTER_CLASSES).map((c) => avgPower(c, prev.maxLevel, prev.id, 'epic', 3))) * 0.8;
      const got = Z[i].recommendedPower;
      ok(Math.abs(got - want) / want <= 0.05, `power: ${Z[i].id} recommendedPower ${got} within 5% of formula ${Math.round(want)}`);
      // a normal player arriving with previous-zone rare +3 already meets it (no "1 short" punishment path)
      ok(avgPower('healer', Z[i].minLevel, prev.id, 'rare', 3) >= got, `power: ${Z[i].id} reachable with previous-zone rare +3`);
    }
    ok(avgPower('knight', 6, 'zone1_forest', 'epic', 0) < Z[4].recommendedPower * 0.5, 'power: Lv.6 zone-1 epic set is far below zone 5');
  } finally {
    Math.random = realRandom;
  }

  // under-level reward cap
  const z5 = S.DUNGEON_ZONES.zone5_iris;
  const z1 = S.DUNGEON_ZONES.zone1_forest;
  const capped = S.getZoneKillRewards(z5, 6);
  eq([capped.mobExp, capped.bossExp, capped.mobGold, capped.bossGold, capped.capped], [z1.mobExp, z1.bossExp, z1.mobGold, z1.bossGold, true], 'reward: Lv.6 in zone 5 capped to zone 1');
  const own = S.getZoneKillRewards(z5, 25);
  eq([own.mobExp, own.capped], [z5.mobExp, false], 'reward: at minLevel uncapped');
  eq(S.getZoneKillRewards(z1, 30).mobExp, z1.mobExp, 'reward: over-level in a lower zone keeps that zone values');
  eq(S.getZoneKillRewards(z5, NaN).mobExp, z1.mobExp, 'reward: garbage level treated as Lv.1');
}

// --- zone pacing (docs/11 §15): fixed cycle rewards, zone gold units, loot orbs, dismantle by ilvl ---
{
  eq(S.stageScale(1), 1, 'stage: stage 1 = ×1');
  for (const cycle of [2, 14, 100, 10000]) {
    const scale = S.stageScale(cycle);
    eq(scale, 1, 'fixed zone stats and kill rewards at cycle ' + cycle);
    eq(S.gearOrbChance(false, scale), 0.05, 'fixed mob gear odds');
    eq(S.gearOrbChance(true, scale), 0.2, 'fixed boss gear odds before pity');
  }
  eq(S.stageScale(NaN), 1, 'stage: garbage → ×1');
  eq(S.gearOrbChance(false, 1), 0.05, 'gear: mob orb 5 % at stage 1');
  eq(S.gearOrbChance(false, 100), 0.5, 'gear: mob orb capped at 50 %');
  eq(S.gearOrbChance(true, 1), 0.2, 'gear: boss first orb 20 % at stage 1');
  eq(S.gearOrbChance(true, 9), 1, 'gear: boss first orb capped at 100 %');
  const mobPool = S.LOOT_ORB_TABLE.slice(0, S.MOB_LOOT_POOL_SIZE);
  ok(Math.abs(mobPool.reduce((a, r) => a + r.goldWeight, 0) / mobPool.length - 1) < 0.01, 'loot: mob orb gold weights average 1.0 (= zone.lootGoldUnit)');

  const Z = S.DUNGEON_ZONE_LIST;
  for (let i = 0; i < Z.length; i++) {
    const z = Z[i];
    ok(z.mobGold === z.lootGoldUnit && Math.abs(z.bossGold - z.mobGold * 6) < 1e-9, `gold: ${z.id} kill gold = 1 unit (boss 6)`);
    if (i > 0) {
      const p = Z[i - 1];
      for (const k of ['mobBaseHp', 'bossBaseHp', 'mobExp', 'bossExp', 'lootGoldUnit', 'targetExpPerMin', 'targetGoldPerHour']) {
        ok(z[k] > p[k], `pacing: ${z.id} ${k} grows over ${p.id}`);
      }
    }
  }

  const item = (ilvl, rarity = 'common') => ({ id: 'x', name: 'x', slot: 'head', rarity, levelReq: 1, ilvl, affixes: [], enhanceLevel: 0, enhanceFailCount: 0, atk: 0, def: 0, hp: 0, critRate: 0 });
  eq(S.dismantleItems([item(16)]).gold, 25, 'dismantle: zone 3 gear keeps the rarity base (×1.0)');
  eq(S.dismantleItems([item(4)]).gold, Math.round(25 * (28 / 76)), 'dismantle: zone 1 gear ×0.37');
  eq(S.dismantleItems([item(28, 'epic')]).gold, Math.round(180 * (124 / 76)), 'dismantle: zone 5 epic ×1.63');
  eq(S.dismantleItems([{ ...item(undefined), levelReq: 25 }]).gold, Math.round(25 * (124 / 76)), 'dismantle: legacy item without ilvl uses its set ilvl');
  eq(S.dismantleItems([item(4)]).stones, 1, 'dismantle: stones unchanged');
}

// --- healer sustain (docs/11 §16): no infinite heal cadence ---
{
  const w = S.STARTER_CLASSES.healer.skills.find((k) => k.kind === 'heal');
  ok(w.powerMultiplier / w.cooldownSec <= 0.03, `healer: ${w.name} sustained heal ≤ 3 % max HP/s`);
  ok(w.description.includes(`${Math.round(w.powerMultiplier * 100)}%`), `healer: ${w.name} description matches heal %`);
  const c = S.COMPANION_HEAL;
  ok(c.cooldownSec >= 5 && c.pct / c.cooldownSec <= 0.03, 'companion heal: own cooldown, ≤ 3 % max HP/s');
  ok(c.hpBelow > 0 && c.hpBelow < 1, 'companion heal: HP threshold in (0, 1)');
}

// --- reward guards (docs/11 §17): market appraisal, weekly boss loot ---
{
  const gear = (rarity, ilvl, enhanceLevel = 0) => ({ id: 'x', rarity, ilvl, enhanceLevel });
  eq(S.appraiseMarketPrice(gear('epic', 16)), 360, 'market: price = dismantle gold x2');
  eq(S.appraiseMarketPrice(gear('epic', 16, 10)), 360, 'market: enhancement adds no value');
  ok(S.computeMarketNetGold(S.appraiseMarketPrice(gear('epic', 16))).netGold < 420, 'market: resale below the 420G listing (no buy-sell loop)');
  const mon = Date.parse('2026-12-07T00:00:00+09:00');
  const key = S.getKstWeekKey(mon);
  ok(S.canClaimWeeklyReward(undefined, mon), 'raid: first clear pays');
  ok(!S.canClaimWeeklyReward(key, mon + 6 * 86400000), 'raid: same KST week pays once');
  ok(S.canClaimWeeklyReward(key, mon + 7 * 86400000), 'raid: reopens next Monday');
  ok(!S.canClaimWeeklyReward(key, mon - 86400000), 'raid: rewound clock stays locked');
}

// --- starter dungeon (docs/11 §18): easy Lv.1–3 zone outside the progression, beginner set drops ---
{
  const z0 = S.DUNGEON_ZONES.zone0_meadow;
  const z1 = S.DUNGEON_ZONES.zone1_forest;
  ok(z0.isStarter && !S.DUNGEON_ZONE_LIST.includes(z0), 'starter: kept out of the progression list');
  eq(S.DUNGEON_SELECT_LIST[0].id, 'zone0_meadow', 'starter: listed first in dungeon select');
  ok(z0.mobBaseHp < z1.mobBaseHp && z0.bossBaseHp < z1.bossBaseHp && z0.mobBaseAtk < z1.mobBaseAtk && z0.bossBaseAtk < z1.bossBaseAtk, 'starter: easier than zone 1');
  eq([1, 3].map((l) => S.getRecommendedDungeonForLevel(l).id), ['zone0_meadow', 'zone0_meadow'], 'starter: recommended at Lv.1–3');
  eq(S.getRecommendedDungeonForLevel(4).id, 'zone1_forest', 'starter: Lv.4 moves on to zone 1');
  eq(S.getRecommendedZoneForLevel(1).id, 'zone1_forest', 'starter: offline income / reward caps still use zone 1');
  const set = S.GEAR_SETS.novice_meadow;
  const allowed = new Set(['weapon', 'head', 'top', 'bottom', 'shoes']);
  const slots = new Set();
  let allCommon = true;
  let pityKept = true;
  let weaker = true;
  for (let i = 0; i < 400; i++) {
    const { item, nextBossEpicPityCount } = S.rollEquipmentDropForZone('zone0_meadow', i % 2 === 0, { bossEpicPityCount: 3 });
    slots.add(item.slot);
    if (item.rarity !== 'common' || item.affixes.length > 0) allCommon = false;
    if (nextBossEpicPityCount !== 3) pityKept = false;
    const ref = S.rollEquipmentDropForZone('zone1_forest', false, { slot: item.slot, forceRarity: 'common', forceCritStat: 'critRate' }).item;
    const sum = (x) => x.atk + x.def + x.hp;
    if (sum(item) > sum(ref)) weaker = false;
  }
  eq([...slots].sort(), [...allowed].sort(), 'starter: drops weapon / head / top / bottom / shoes only');
  ok(allCommon, 'starter: every drop is common with no affixes');
  ok(pityKept, 'starter: boss drops leave the epic pity counter alone');
  ok(weaker, 'starter: beginner gear is weaker than zone 1 gear');
  ok(set.bonus4.atk < S.GEAR_SETS.dawn_forest.bonus4.atk && set.bonus2.hp < S.GEAR_SETS.dawn_forest.bonus2.hp, 'starter: set bonus lighter than zone 1');
}

// --- auto / manual loadouts (docs/13 §13) ---
{
  const base = { classId: 'knight', level: 13, skillLoadout: ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b'], skillUnlocksSeen: ['knight_q', 'knight_w', 'knight_e', 'knight_a', 'knight_b', 'knight_c'] };
  eq(S.computeSkillLoadout(base).autoSkillIds, ['knight_q', 'knight_w'], 'auto: legacy save takes the first two manual skills');
  eq(S.computeSkillLoadout({ ...base, autoSkillIds: ['knight_c', null] }).autoSkillIds, ['knight_c', null], 'auto: stored choice and emptied slot kept');
  eq(S.computeSkillLoadout({ ...base, autoSkillIds: ['knight_e', 'knight_q'] }).autoSkillIds, ['knight_w', 'knight_q'], 'auto: ultimate in a normal slot repaired');
  eq(S.computeSkillLoadout({ classId: 'mage', level: 1, autoSkillIds: 'bad' }).autoSkillIds, ['mage_q', 'mage_w'], 'auto: garbage → default');
  const p = S.normalizeSkillLoadout(base);
  ok(S.normalizeSkillLoadout(p) === p, 'auto: normalize idempotent');
  eq(S.resolveAutoLoadoutDefs(base).map((d) => d?.id ?? null), ['knight_q', 'knight_w', 'knight_e', null, null], 'auto: 2 skills + ultimate');
  const [aq, aw] = S.resolveAutoLoadoutDefs(base);
  const q = S.getSkillDef('knight', 'knight_q');
  ok(Math.abs(aq.powerMultiplier - q.powerMultiplier * S.AUTO_SKILL_POWER_BONUS) < 1e-9, 'auto: damage bonus applied');
  eq(S.getSkillDef('knight', 'knight_q').powerMultiplier, 1.9, 'auto: bonus does not mutate skill data');
  eq([aw.mpCost, aq.mpCost, aq.cooldownSec], [22, q.mpCost, q.cooldownSec], 'auto: MP and cooldown unchanged');
  const heal = Object.values(S.STARTER_CLASSES.healer.skills).find((d) => d.kind === 'heal');
  eq(S.boostForAutoHunt(heal).powerMultiplier, heal.powerMultiplier, 'auto: heals are not boosted');
  eq(S.equipAutoSkill(base, 0, 'knight_c').autoSkillIds, ['knight_c', 'knight_w'], 'auto: equip');
  eq(S.equipAutoSkill(base, 0, 'knight_w').autoSkillIds, ['knight_w', 'knight_q'], 'auto: equipped skill swaps');
  eq(S.equipAutoSkill(base, 1, null).autoSkillIds, ['knight_q', null], 'auto: empty');
  eq(S.equipAutoSkill(base, 0, 'knight_e'), { ok: false, error: 'wrongSlotType' }, 'auto: ultimate refused');
  eq(S.equipAutoSkill(base, 2, 'knight_q'), { ok: false, error: 'badSlot' }, 'auto: only two slots');

  const timers = new S.SkillSlotTimers();
  const manual = S.resolveLoadoutDefs(base);
  const auto = S.resolveAutoLoadoutDefs({ ...base, autoSkillIds: ['knight_a', 'knight_q'] });
  timers.start(0, 10); // knight_q on the manual bar
  timers.rebind(manual, auto, 100);
  eq([timers.cooldowns[0], timers.cooldowns[1]], [0, 10], 'rebind: cooldown follows the skill');
  timers.tick(4, 104);
  timers.rebind(auto, manual, 104);
  eq(timers.cooldowns[0], 6, 'rebind: toggling back never resets');
  timers.start(4, 10); // knight_b is only on the manual bar
  timers.rebind(manual, auto, 104);
  timers.rebind(auto, manual, 120);
  eq(timers.cooldowns[4], 0, 'rebind: cooldown keeps running off the bar');
}

console.log(`pass ${pass} fail ${fail}`);
if (fail > 0) process.exit(1);