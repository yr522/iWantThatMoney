#!/usr/bin/env node
/**
 * iWantThatMoney — Recovery Potion (HP/MP) Consumption & Gold-Sink Simulation CLI
 *
 * Purpose: size potion price / heal % / cooldown / MP regen so that auto-used potions drain a target
 * share (default 10~15%) of hourly gold income per zone. Uses the real `@moratorium/shared` build.
 *
 * The model is intentionally an *estimator* (not a replay of DungeonScene). Every assumption that
 * is not read from game data is a CLI parameter and is printed in the report header.
 *
 * Usage:
 *   npm run sim:potion
 *   npm run sim:potion -- --class mage --party 1 --hit 0.6 --heal 0.4 --mp-regen 4
 *   npm run sim:potion -- --zone zone3_wheat --json
 */

import {
  ADVANCEMENT_META,
  MP_REGEN_PER_SEC,
  POTION_COOLDOWN_SEC,
  POTION_DEFS,
  shopPotionsOfKind,
  DUNGEON_ZONES,
  EQUIP_SLOTS,
  GEAR_SET_BY_ZONE,
  STARTER_CLASSES,
  computeEquippedBonus,
  createEmptyGear,
  rollEquipmentDropForZone,
  computeEnemyHitDamage,
  getZoneKillRewards,
} from '../packages/shared/dist/index.js';

// ---- Constants read from DungeonScene (kept in sync by hand; see docs/12 §4) ----------------
const CYCLE_SEC = 150; // doc 11 §5: 10 mobs + 1 boss ≈ 2.5 min incl. travel
const KILLS_PER_BOSS = 10;
const MOB_ATTACK_PERIOD = 2.2;
const BOSS_ATTACK_PERIOD_P1 = 2.7;
const BOSS_ATTACK_PERIOD_P2 = 2.0;
const CURRENT_MP_REGEN = 9.5; // per sec
const CURRENT_POTION_PRICE = 20; // shop_potion: 60G / 3
const CURRENT_POTION_HEAL = 0.5;
// doc 11 §3 target TTK midpoints (4P party basis), index = zone 1..5
const MOB_TTK = [4.0, 4.5, 5.0, 5.5, 6.0];
const BOSS_TTK = [22.5, 27.5, 31.5, 34.0, 40.0];

function parseArgs(argv) {
  const o = {
    zone: 'all',
    classId: 'knight',
    rarity: 'rare',
    party: 4, // 1..4
    hit: 0.75, // P(player is inside a landed telegraph) for mobs — auto-hunt does not dodge
    bossHit: 0.85,
    engage: 0.6, // fraction of a mob's lifetime it is close enough to attack
    heal: 0.5, // HP potion heal (fraction of max HP)
    mpHeal: 0.5, // MP potion restore (fraction of max MP)
    cd: POTION_COOLDOWN_SEC, // shared potion cooldown (sec)
    flat: false, // use real POTION_DEFS flat-amount grades & prices
    hpThr: 0.4,
    mpThr: 0.3,
    mpRegen: MP_REGEN_PER_SEC,
    damagedFrac: 0.35, // share of fighting time HP < 72% (gate of auto heal-skill)
    selfHealEff: 0.7, // share of class self-heal skill capacity that is actually useful
    stage: 1,
    atkMult: 1, // multiplier on mobBaseAtk/bossBaseAtk (what-if)
    knightHeal: null, // override knight shield heal ratio (current 0.25)
    solve: false, // solve atkMult per zone for target budget with a price ladder
    ladder: [5, 10, 18, 30, 45], // HP potion price per zone (solve mode)
    target: 0.12,
    hpShare: 0.65, // HP share of the potion budget (rest = MP)
    json: false,
    help: false,
  };
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const n = argv[i + 1];
    if (a === '--help' || a === '-h') o.help = true;
    else if (a === '--json') o.json = true;
    else if (a === '--zone' && n) { o.zone = n; i++; }
    else if (a === '--class' && n) { o.classId = n; i++; }
    else if (a === '--rarity' && n) { o.rarity = n; i++; }
    else if (a === '--party') { o.party = Math.max(1, Math.min(4, num(n, 4))); i++; }
    else if (a === '--hit') { o.hit = num(n, o.hit); i++; }
    else if (a === '--boss-hit') { o.bossHit = num(n, o.bossHit); i++; }
    else if (a === '--engage') { o.engage = num(n, o.engage); i++; }
    else if (a === '--heal') { o.heal = num(n, o.heal); i++; }
    else if (a === '--mp-heal') { o.mpHeal = num(n, o.mpHeal); i++; }
    else if (a === '--cd') { o.cd = num(n, o.cd); i++; }
    else if (a === '--hp-thr') { o.hpThr = num(n, o.hpThr); i++; }
    else if (a === '--mp-thr') { o.mpThr = num(n, o.mpThr); i++; }
    else if (a === '--mp-regen') { o.mpRegen = num(n, o.mpRegen); i++; }
    else if (a === '--damaged-frac') { o.damagedFrac = num(n, o.damagedFrac); i++; }
    else if (a === "--self-heal-eff") { o.selfHealEff = num(n, o.selfHealEff); i++; }
    else if (a === '--atk-mult') { o.atkMult = num(n, 1); i++; }
    else if (a === '--knight-heal') { o.knightHeal = num(n, 0.25); i++; }
    else if (a === '--solve') o.solve = true;
    else if (a === '--flat') o.flat = true;
    else if (a === '--ladder' && n) { o.ladder = n.split(',').map(Number); i++; }
    else if (a === '--target') { o.target = num(n, 0.12); i++; }
    else if (a === '--stage') { o.stage = Math.max(1, num(n, 1)); i++; }
    else if (a === '--hp-share') { o.hpShare = num(n, o.hpShare); i++; }
  }
  return o;
}

// ---- Player stat model ----------------------------------------------------------------------
function buildGear(zoneId, rarity) {
  const gear = createEmptyGear();
  for (const slot of EQUIP_SLOTS) {
    gear[slot] = rollEquipmentDropForZone(zoneId, false, { slot, forceRarity: rarity }).item;
  }
  return gear;
}

function playerStats(zone, classId, rarity, trials = 120) {
  const cls = STARTER_CLASSES[classId];
  const level = GEAR_SET_BY_ZONE[zone.id].reqLevel;
  const adv = level >= 5 ? ADVANCEMENT_META[classId] : undefined;
  let hp = 0, def = 0;
  for (let t = 0; t < trials; t++) {
    const b = computeEquippedBonus(buildGear(zone.id, rarity), level);
    hp += cls.baseHp + (level - 1) * 22 + b.hp + (adv?.bonusHp ?? 0);
    def += cls.baseDef + (level - 1) * 2 + b.def + (adv?.bonusDef ?? 0);
  }
  return { level, maxHp: Math.round(hp / trials), def: def / trials, maxMp: cls.baseMp + (level - 1) * 10, cls };
}

// ---- HP intake model ------------------------------------------------------------------------
function packSizes(party) {
  const size = 2 + party;
  const out = [];
  let left = KILLS_PER_BOSS;
  while (left > 0) { out.push(Math.min(size, left)); left -= size; }
  return out;
}

function incomingDamagePerCycle(zone, st, o) {
  const zi = zone.index - 1;
  const scale = 1 + (o.stage - 1) * 0.06;
  const partyAtk = 1 + (o.party - 1) * 0.14;
  const avgW = zone.mobs.reduce((s, m) => s + (m.atkWeight ?? 1), 0) / zone.mobs.length;
  const mobHit = computeEnemyHitDamage(Math.round(zone.mobBaseAtk * o.atkMult * avgW * scale * partyAtk), st.def);
  const bossHit = computeEnemyHitDamage(Math.round(zone.bossBaseAtk * o.atkMult * scale * partyAtk), st.def);

  // mobs are killed one after another inside a pack: mob k is alive for k*TTK seconds
  let mobSeconds = 0;
  for (const k of packSizes(o.party)) mobSeconds += MOB_TTK[zi] * (k * (k + 1)) / 2;
  const mobDmg = mobSeconds * o.engage * (o.hit * mobHit) / MOB_ATTACK_PERIOD;

  const bossRate = 0.5 / BOSS_ATTACK_PERIOD_P1 + 0.5 / BOSS_ATTACK_PERIOD_P2;
  const bossDmg = BOSS_TTK[zi] * o.bossHit * bossHit * bossRate;

  const sf = shieldDamageFactor(st);
  return { mobHit, bossHit, mobDmg: mobDmg * sf, bossDmg: bossDmg * sf, total: (mobDmg + bossDmg) * sf };
}

function skillPower(st, o) {
  const sk = st.cls.skills[1];
  return sk.kind === 'shield' && o.knightHeal != null ? o.knightHeal : sk.powerMultiplier;
}

// Shield halves incoming damage while active (DungeonScene shieldTimer 4.5s) -> uptime = duration / cooldown
function shieldDamageFactor(st) {
  const sk = st.cls.skills[1];
  return sk.kind === 'shield' ? 1 - 0.5 * Math.min(1, 4.5 / sk.cooldownSec) : 1;
}

function selfHealPerCycle(st, o) {
  // Only the "heal"/"shield" skill (slot 2) heals; AI casts it on cooldown (shield) or when HP<72% (heal)
  const sk = st.cls.skills[1];
  if (sk.kind !== 'heal' && sk.kind !== 'shield') return 0;
  const fighting = CYCLE_SEC * 0.75;
  const gate = sk.kind === 'heal' ? o.damagedFrac : 1;
  const casts = (fighting * gate) / sk.cooldownSec;
  return casts * skillPower(st, o) * st.maxHp * o.selfHealEff;
}

// ---- MP economy model (time-stepped, mirrors the AI skill priority 3 > 1 > 2) ---------------
function simulateMp(st, o, withPotion, fightFrac, seconds = 3600, restoreAbs = null) {
  const dt = 0.1;
  const sk = st.cls.skills;
  const cds = [0, 0, 0];
  let mp = st.maxMp;
  let potCd = 0;
  let potions = 0;
  let casts = 0;
  let t = 0;
  while (t < seconds) {
    const fighting = (t % CYCLE_SEC) < CYCLE_SEC * fightFrac;
    for (let i = 0; i < 3; i++) cds[i] = Math.max(0, cds[i] - dt);
    potCd = Math.max(0, potCd - dt);
    mp = Math.min(st.maxMp, mp + o.mpRegen * dt);
    if (fighting) {
      const tryCast = (i, gated = true) => {
        if (cds[i] <= 0 && mp >= sk[i].mpCost && gated) {
          mp -= sk[i].mpCost; cds[i] = sk[i].cooldownSec; casts++; return true;
        }
        return false;
      };
      const healGate = sk[1].kind !== 'heal' || ((t * 7919) % 1) < o.damagedFrac;
      if (!tryCast(2)) if (!tryCast(0)) tryCast(1, healGate);
      if (withPotion && potCd <= 0 && mp < st.maxMp * o.mpThr) {
        mp = Math.min(st.maxMp, mp + (restoreAbs ?? st.maxMp * o.mpHeal));
        potCd = o.cd; potions++;
      }
    }
    t += dt;
  }
  const perHour = 3600 / seconds;
  return { castsPerHour: casts * perHour, potionsPerHour: potions * perHour };
}

// ---- Report ---------------------------------------------------------------------------------
function analyseZone(zone, o) {
  const st = playerStats(zone, o.classId, o.rarity);
  const cyclesPerHour = 3600 / CYCLE_SEC;
  const dmg = incomingDamagePerCycle(zone, st, o);
  const heal = selfHealPerCycle(st, o);
  const netPerCycle = Math.max(0, dmg.total - heal);
  const hpPotionsPerHour = (cyclesPerHour * netPerCycle) / (o.heal * st.maxHp);
  // cooldown ceiling: potions can never be drunk faster than 1 per cooldown while fighting
  const cdCeiling = (3600 * 0.75) / o.cd;
  const hpPotions = Math.min(hpPotionsPerHour, cdCeiling);

  const fightFrac = Math.min(0.95, (KILLS_PER_BOSS * MOB_TTK[zone.index - 1] * 0.55 + BOSS_TTK[zone.index - 1]) / CYCLE_SEC + 0.05);
  const mpNo = simulateMp(st, o, false, fightFrac);
  const mpYes = simulateMp(st, o, true, fightFrac);
  const mpPotions = mpYes.potionsPerHour;

  const kr = getZoneKillRewards(zone, st.level); // same under-level cap as DungeonScene
  const income = cyclesPerHour * (KILLS_PER_BOSS * kr.mobGold + kr.bossGold);
  const budget = (r) => r * income;
  const priceFor = (r) => ({
    hp: hpPotions > 0 ? (budget(r) * o.hpShare) / hpPotions : null,
    mp: mpPotions > 0 ? (budget(r) * (1 - o.hpShare)) / mpPotions : null,
  });
  return {
    zone: zone.id,
    name: zone.name,
    level: st.level,
    maxHp: st.maxHp,
    def: +st.def.toFixed(1),
    maxMp: st.maxMp,
    income: Math.round(income),
    incomeCheck: zone.targetGoldPerHour,
    mobHit: dmg.mobHit,
    bossHit: dmg.bossHit,
    dmgPerCycle: Math.round(dmg.total),
    dmgPctMaxHp: +((dmg.total / st.maxHp) * 100).toFixed(0),
    selfHealPerCycle: Math.round(heal),
    hpPotionsPerHour: +hpPotions.toFixed(1),
    cdCeilingPerHour: Math.round(cdCeiling),
    mpCastsNoPotion: Math.round(mpNo.castsPerHour),
    mpCastsWithPotion: Math.round(mpYes.castsPerHour),
    mpPotionsPerHour: +mpPotions.toFixed(1),
    currentCostPerHour: Math.round(hpPotions * CURRENT_POTION_PRICE * (CURRENT_POTION_HEAL / o.heal)),
    price10: priceFor(0.10),
    price12: priceFor(0.12),
    price15: priceFor(0.15),
  };
}

function pickGrade(kind, level, maxValue, thr) {
  const typicalMissing = maxValue * (1 - thr);
  let pick = shopPotionsOfKind(kind)[0];
  for (const d of shopPotionsOfKind(kind)) if (d.minLevel <= level && d.amount <= typicalMissing) pick = d;
  return pick;
}

function analyseFlat(zone, o) {
  const st = playerStats(zone, o.classId, o.rarity);
  const cyclesPerHour = 3600 / CYCLE_SEC;
  const dmg = incomingDamagePerCycle(zone, st, o);
  const net = Math.max(0, dmg.total - selfHealPerCycle(st, o));
  const hp = pickGrade('hp', st.level, st.maxHp, o.hpThr);
  const mp = pickGrade('mp', st.level, st.maxMp, o.mpThr);
  const hpPotions = Math.min((cyclesPerHour * net) / hp.amount, (3600 * 0.75) / o.cd);
  const fightFrac = Math.min(0.95, (KILLS_PER_BOSS * MOB_TTK[zone.index - 1] * 0.55 + BOSS_TTK[zone.index - 1]) / CYCLE_SEC + 0.05);
  const mpSim = simulateMp(st, o, true, fightFrac, 3600, mp.amount);
  const kr = getZoneKillRewards(zone, st.level); // same under-level cap as DungeonScene
  const income = cyclesPerHour * (KILLS_PER_BOSS * kr.mobGold + kr.bossGold);
  const hpCost = hpPotions * hp.price;
  const mpCost = mpSim.potionsPerHour * mp.price;
  return { zone: zone.id, cls: o.classId, hpGrade: hp.grade, mpGrade: mp.grade, hpPotions: +hpPotions.toFixed(1), mpPotions: +mpSim.potionsPerHour.toFixed(1), hpCost: Math.round(hpCost), mpCost: Math.round(mpCost), income: Math.round(income), pct: +(((hpCost + mpCost) / income) * 100).toFixed(1), hpPct: +((hpCost / income) * 100).toFixed(1), mpPct: +((mpCost / income) * 100).toFixed(1) };
}

function fmt(n) { return n == null ? 'n/a(소모 0)' : `${Math.round(n)}G`; }

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.help) {
    console.log(`
Potion Sink Simulation CLI
  --zone <id|all> --class <knight|healer|mage|swordsman> --rarity <r> --party <1..4>
  --hit <0..1>        mob telegraph hit rate (default ${o.hit})     --boss-hit <0..1> (default ${o.bossHit})
  --engage <0..1>     mob engaged fraction (default ${o.engage})
  --heal <0..1>       HP potion heal ratio (default ${o.heal})      --mp-heal <0..1> (default ${o.mpHeal})
  --cd <sec>          shared potion cooldown (default ${o.cd})
  --hp-thr / --mp-thr auto-use thresholds (default ${o.hpThr} / ${o.mpThr})
  --mp-regen <n/sec>  MP natural regen (current ${CURRENT_MP_REGEN})
  --hp-share <0..1>   HP share of potion budget (default ${o.hpShare})
  --stage <n>         dungeon stage scaling (default 1)  --json
`);
    return;
  }
  const all = Object.values(DUNGEON_ZONES);
  const zones = o.zone === 'all' ? all : all.filter((z) => z.id === o.zone);
  if (zones.length === 0) { console.error(`Unknown zone: ${o.zone}`); process.exit(1); }
  if (!STARTER_CLASSES[o.classId]) { console.error(`Unknown class: ${o.classId}`); process.exit(1); }

  if (o.flat) {
    const classes = Object.keys(STARTER_CLASSES);
    const per = zones.map((z) => classes.map((c) => analyseFlat(z, { ...o, classId: c })));
    console.log('\n=== FLAT potion cost (package v1 prices) | rarity=' + o.rarity + ' party=' + o.party + 'P regen=' + o.mpRegen + ' ===');
    console.table(per.flat().map((r) => ({ 존: r.zone, 클래스: r.cls, 'HP등급': r.hpGrade, 'MP등급': r.mpGrade, 'HP/h': r.hpPotions, 'MP/h': r.mpPotions, 'HP비용': r.hpCost, 'MP비용': r.mpCost, '소득': r.income, 'HP%': r.hpPct, 'MP%': r.mpPct, '합계%': r.pct })));
    console.log('--- 구역 평균 (오프라인 차감표용: EXPECTED_POTION_COST_PER_HOUR) ---');
    console.table(per.map((rows) => ({ 존: rows[0].zone, '평균 비용/h': Math.round(rows.reduce((a, r) => a + r.hpCost + r.mpCost, 0) / rows.length), '평균 %': +(rows.reduce((a, r) => a + r.pct, 0) / rows.length).toFixed(1) })));
    return;
  }

  if (o.solve) {
    const out = zones.map((z) => {
      const price = o.ladder[z.index - 1];
      let lo = 0.5, hi = 60;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        const r = analyseZone(z, { ...o, atkMult: mid });
        if ((r.hpPotionsPerHour * price) / r.income < o.target * o.hpShare) lo = mid; else hi = mid;
      }
      const m = (lo + hi) / 2;
      const r = analyseZone(z, { ...o, atkMult: m });
      return {
        존: z.id, '단가(G)': price, 'ATK 배수': +m.toFixed(2), '몹ATK→': Math.round(z.mobBaseAtk * m), '보스ATK→': Math.round(z.bossBaseAtk * m),
        '몹 1타': r.mobHit, '보스 1타': r.bossHit, 'HP물약/h': r.hpPotionsPerHour, '피해/최대HP %': r.dmgPctMaxHp,
        'HP물약비 %소득': +(((r.hpPotionsPerHour * price) / r.income) * 100).toFixed(1),
      };
    });
    console.log(`
=== SOLVE atk multiplier | class=${o.classId} rarity=${o.rarity} knightHeal=${o.knightHeal ?? 'current'} target=${o.target * 100}% x HPshare ${o.hpShare} ladder=${o.ladder.join('/')} ===`);
    console.table(out);
    return;
  }

  const rows = zones.map((z) => analyseZone(z, o));
  if (o.json) { console.log(JSON.stringify({ params: o, rows }, null, 2)); return; }

  console.log(`\n=== Potion Sink Sim | class=${o.classId} rarity=${o.rarity} party=${o.party}P stage=${o.stage} ===`);
  console.log(`가정: hit=${o.hit} bossHit=${o.bossHit} engage=${o.engage} heal=${o.heal} cd=${o.cd}s thr(HP/MP)=${o.hpThr}/${o.mpThr} mpRegen=${o.mpRegen}/s selfHealEff=${o.selfHealEff}\n`);

  console.log('--- 1. 소득 검증 & 피해 모델 ---');
  console.table(rows.map((r) => ({
    존: r.zone, Lv: r.level, HP: r.maxHp, DEF: r.def, '골드/h(계산)': r.income, '골드/h(목표)': r.incomeCheck,
    '몹 1타': r.mobHit, '보스 1타': r.bossHit, '사이클 피해': r.dmgPerCycle, '피해/최대HP %': r.dmgPctMaxHp, '자힐/사이클': r.selfHealPerCycle,
  })));

  console.log('--- 2. 소모량 (시간당) ---');
  console.table(rows.map((r) => ({
    존: r.zone, 'HP물약/h': r.hpPotionsPerHour, '쿨다운 상한/h': r.cdCeilingPerHour,
    'MP물약/h': r.mpPotionsPerHour, '캐스트/h(MP물약X)': r.mpCastsNoPotion, '캐스트/h(MP물약O)': r.mpCastsWithPotion,
    '현행(20G,50%) 물약비/h': r.currentCostPerHour, '현행 비중 %': +((r.currentCostPerHour / r.income) * 100).toFixed(1),
  })));

  console.log(`--- 3. 목표 비중별 필요 단가 (HP:MP 예산 = ${Math.round(o.hpShare * 100)}:${Math.round((1 - o.hpShare) * 100)}) ---`);
  console.table(rows.map((r) => ({
    존: r.zone,
    '10% HP': fmt(r.price10.hp), '10% MP': fmt(r.price10.mp),
    '12% HP': fmt(r.price12.hp), '12% MP': fmt(r.price12.mp),
    '15% HP': fmt(r.price15.hp), '15% MP': fmt(r.price15.mp),
  })));
}

main();
