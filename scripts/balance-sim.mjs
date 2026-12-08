#!/usr/bin/env node
/**
 * iWantThatMoney — Season 0 Balance & Gear Simulation CLI
 *
 * Imports the real `@moratorium/shared` build so simulation results always match
 * production game formulas 1:1.
 *
 * Usage:
 *   npm run sim:balance
 *   npm run sim:balance -- --zone zone5_iris --rarity epic --enhance 9 --samples 5000
 *   npm run sim:balance -- --zone all --rarity rare --enhance 5 --crit all --json
 */

import {
  BASE_CRIT_DAMAGE_MULT,
  DUNGEON_ZONES,
  EQUIP_SLOTS,
  GEAR_SET_BY_ZONE,
  MAX_EQUIP_CRIT_DAMAGE,
  MAX_EQUIP_CRIT_RATE,
  SLOT_DEFS,
  STARTER_CLASSES,
  computeEquippedBonus,
  createEmptyGear,
  rollEquipmentDropForZone,
} from '../packages/shared/dist/index.js';

const RARITIES = ['common', 'uncommon', 'rare', 'epic'];

function parseArgs(argv) {
  const opts = {
    zone: 'all',
    rarity: 'rare',
    enhance: 0,
    classId: 'knight',
    samples: 2000,
    boss: false,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--boss') opts.boss = true;
    else if (arg === '--zone' && next) { opts.zone = next; i++; }
    else if (arg === '--rarity' && next) { opts.rarity = next; i++; }
    else if (arg === '--enhance' && next) { opts.enhance = Math.max(0, Math.min(10, Number(next) || 0)); i++; }
    else if (arg === '--class' && next) { opts.classId = next; i++; }
    else if (arg === '--samples' && next) { opts.samples = Math.max(100, Number(next) || 2000); i++; }
  }
  return opts;
}

function buildLoadout(zoneId, rarity, enhanceLevel, critMode) {
  const gear = createEmptyGear();
  for (const slot of EQUIP_SLOTS) {
    let forceCritStat;
    if (SLOT_DEFS[slot].critStatPool) {
      if (critMode === 'rate') forceCritStat = 'critRate';
      else if (critMode === 'damage') forceCritStat = 'critDamage';
      else forceCritStat = slot === 'face' ? 'critRate' : 'critDamage';
    }
    const { item } = rollEquipmentDropForZone(zoneId, false, {
      slot,
      forceRarity: rarity,
      forceCritStat,
    });
    item.enhanceLevel = enhanceLevel;
    gear[slot] = item;
  }
  return gear;
}

function evaluateBuild(zoneId, level, classId, rarity, enhanceLevel, critMode, trials = 200) {
  const cls = STARTER_CLASSES[classId] ?? STARTER_CLASSES.knight;
  let sumAtk = 0;
  let sumDef = 0;
  let sumHp = 0;
  let sumCritRate = 0;
  let sumCritDmg = 0;
  let sumLightDps = 0;
  let sumHeavyDps = 0;
  let sumEhp = 0;

  for (let t = 0; t < trials; t++) {
    const gear = buildLoadout(zoneId, rarity, enhanceLevel, critMode);
    const bonus = computeEquippedBonus(gear, level);
    const totalAtk = cls.baseAtk + (level - 1) * 4 + bonus.atk;
    const totalDef = cls.baseDef + (level - 1) * 2 + bonus.def;
    const totalHp = cls.baseHp + (level - 1) * 22 + bonus.hp;

    const critMult = BASE_CRIT_DAMAGE_MULT + bonus.critDamage / 100;
    const lightCrit = Math.min(1, 0.22 + bonus.critRate / 100);
    const heavyCrit = Math.min(1, 0.35 + bonus.critRate / 100);

    const lightExpMult = (1 - lightCrit) * 1.0 + lightCrit * critMult;
    const heavyExpMult = (1 - heavyCrit) * 1.0 + heavyCrit * critMult;
    // Effective HP approximation (matching typical DEF mitigation scale)
    const ehp = totalHp * (1 + totalDef / 100);

    sumAtk += totalAtk;
    sumDef += totalDef;
    sumHp += totalHp;
    sumCritRate += bonus.critRate;
    sumCritDmg += bonus.critDamage;
    sumLightDps += totalAtk * lightExpMult;
    sumHeavyDps += totalAtk * heavyExpMult;
    sumEhp += ehp;
  }

  return {
    atk: +(sumAtk / trials).toFixed(1),
    def: +(sumDef / trials).toFixed(1),
    hp: Math.round(sumHp / trials),
    critRate: +(sumCritRate / trials).toFixed(1),
    critDamage: +(sumCritDmg / trials).toFixed(1),
    lightExpectedDmg: +(sumLightDps / trials).toFixed(1),
    heavyExpectedDmg: +(sumHeavyDps / trials).toFixed(1),
    ehp: Math.round(sumEhp / trials),
  };
}

function runDropSimulation(zoneId, samples, isBoss) {
  const slotCounts = Object.fromEntries(EQUIP_SLOTS.map((s) => [s, 0]));
  const rarityCounts = Object.fromEntries(RARITIES.map((r) => [r, 0]));
  const critSplit = {
    face: { critRate: 0, critDamage: 0 },
    gloves: { critRate: 0, critDamage: 0 },
  };
  let pity = 0;

  for (let i = 0; i < samples; i++) {
    const res = rollEquipmentDropForZone(zoneId, isBoss, { bossEpicPityCount: pity });
    pity = res.nextBossEpicPityCount;
    const { item } = res;
    slotCounts[item.slot]++;
    rarityCounts[item.rarity]++;
    if (item.slot === 'face' || item.slot === 'gloves') {
      // Base stat check: critDamage > 0 indicates critDamage main roll (affixes never roll critDamage)
      if ((item.critDamage ?? 0) > 0) critSplit[item.slot].critDamage++;
      else critSplit[item.slot].critRate++;
    }
  }

  return { slotCounts, rarityCounts, critSplit };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`
iWantThatMoney Balance Simulation CLI

Options:
  --zone <id|all>       zone1_forest .. zone5_iris | all (default: all)
  --rarity <r>          common | uncommon | rare | epic (default: rare)
  --enhance <0..10>     enhance level for all 8 slots (default: 0)
  --class <id>          knight | healer | mage | swordsman (default: knight)
  --samples <n>         Monte Carlo drop sample count (default: 2000)
  --boss                use boss drop table (+5-pity) for drop simulation
  --json                output raw JSON
`);
    process.exit(0);
  }

  const allZones = Array.isArray(DUNGEON_ZONES) ? DUNGEON_ZONES : Object.values(DUNGEON_ZONES);
  const zones = opts.zone === 'all'
    ? allZones
    : allZones.filter((z) => z.id === opts.zone);

  if (zones.length === 0) {
    console.error(`Unknown zone: ${opts.zone}`);
    process.exit(1);
  }

  const budgetSum = EQUIP_SLOTS.reduce((acc, s) => acc + SLOT_DEFS[s].budgetMult, 0);
  const zoneReports = zones.map((z) => {
    const setDef = GEAR_SET_BY_ZONE[z.id];
    const level = setDef.reqLevel;
    return {
      zoneId: z.id,
      name: z.name,
      reqLevel: level,
      ilvl: setDef.ilvl,
      builds: {
        rate: evaluateBuild(z.id, level, opts.classId, opts.rarity, opts.enhance, 'rate'),
        damage: evaluateBuild(z.id, level, opts.classId, opts.rarity, opts.enhance, 'damage'),
        mixed: evaluateBuild(z.id, level, opts.classId, opts.rarity, opts.enhance, 'mixed'),
      },
    };
  });

  const targetZone = zones[zones.length - 1];
  const rarityGap = RARITIES.map((r) => ({
    rarity: r,
    ...evaluateBuild(targetZone.id, GEAR_SET_BY_ZONE[targetZone.id].reqLevel, opts.classId, r, opts.enhance, 'mixed', 150),
  }));

  const dropSim = runDropSimulation(targetZone.id, opts.samples, opts.boss);

  const report = {
    params: opts,
    budgetSum: +budgetSum.toFixed(4),
    caps: { MAX_EQUIP_CRIT_RATE, MAX_EQUIP_CRIT_DAMAGE, BASE_CRIT_DAMAGE_MULT },
    zoneReports,
    rarityGap,
    dropSim,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`\n=== Season 0 Balance Sim (class=${opts.classId}, rarity=${opts.rarity}, enhance=+${opts.enhance}) ===`);
  console.log(`Slot budget sum: ${report.budgetSum} | Caps: critRate <= ${MAX_EQUIP_CRIT_RATE}%, critDmg <= +${MAX_EQUIP_CRIT_DAMAGE}% (base ${BASE_CRIT_DAMAGE_MULT}x)\n`);

  console.log('--- 1. Zone Progression: Crit Rate vs Crit Damage vs Mixed (8-slot full gear, 5pc set) ---');
  for (const zr of zoneReports) {
    console.log(`\n[${zr.zoneId}] ${zr.name} (Lv.${zr.reqLevel}, ilvl ${zr.ilvl})`);
    console.table({
      '치확 몰빵 (rate)': zr.builds.rate,
      '치피 몰빵 (damage)': zr.builds.damage,
      '혼합 (mixed)': zr.builds.mixed,
    });
  }

  console.log(`\n--- 2. Rarity Gap at ${targetZone.id} (+${opts.enhance}, mixed crit) ---`);
  console.table(Object.fromEntries(rarityGap.map(({ rarity, ...rest }) => [rarity, rest])));

  console.log(`\n--- 3. Drop Monte Carlo (${opts.samples} rolls, ${opts.boss ? 'BOSS + 5-pity' : 'MOB'}) ---`);
  const slotPct = Object.fromEntries(
    EQUIP_SLOTS.map((s) => [s, `${dropSim.slotCounts[s]} (${((dropSim.slotCounts[s] / opts.samples) * 100).toFixed(1)}%)`]),
  );
  console.log('Slot distribution:', slotPct);
  const rarityPct = Object.fromEntries(
    RARITIES.map((r) => [r, `${dropSim.rarityCounts[r]} (${((dropSim.rarityCounts[r] / opts.samples) * 100).toFixed(2)}%)`]),
  );
  console.log('Rarity distribution:', rarityPct);
  for (const s of ['face', 'gloves']) {
    const c = dropSim.critSplit[s];
    const total = c.critRate + c.critDamage || 1;
    console.log(
      `${s} 50/50 split: critRate=${c.critRate} (${((c.critRate / total) * 100).toFixed(1)}%) / critDamage=${c.critDamage} (${((c.critDamage / total) * 100).toFixed(1)}%)`,
    );
  }
}

main();
