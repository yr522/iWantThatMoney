#!/usr/bin/env node
/**
 * iWantThatMoney — Skill loadout combat simulation (docs/13 P4)
 *
 * Compares the classic 3-slot loadout (Lv.1 skills) with 5-slot loadouts per class × zone:
 * pack / boss TTK, kills & gold per hour, HP / MP potion use, potion share of income, deaths.
 *
 * Uses the real `@moratorium/shared` build (skill data, `pickAutoSkill`, gear, potions) and mirrors the
 * DungeonScene / skillRuntime rules that matter for throughput. It is an ESTIMATOR, not a replay:
 * geometry is abstracted (how many enemies an AoE of radius r reaches) and every assumption that is
 * not game data is a CLI flag printed in the header. Use it for RELATIVE comparisons (3 vs 5 slots).
 *
 * Usage:
 *   npm run sim:skills
 *   npm run sim:skills -- --zone zone3_wheat --class mage --hours 3
 *   npm run sim:skills -- --json
 */
import {
  ADVANCEMENT_META,
  BASE_CRIT_DAMAGE_MULT,
  DUNGEON_ZONES,
  RARITY_META,
  EQUIP_SLOTS,
  GEAR_SET_BY_ZONE,
  MP_REGEN_PER_SEC,
  POTION_COOLDOWN_SEC,
  STARTER_CLASSES,
  SkillSlotTimers,
  computeEquippedBonus,
  computeSkillLoadout,
  resolveAutoLoadoutDefs,
  boostForAutoHunt,
  createEmptyGear,
  getPrimarySkill,
  getSkillDef,
  getUltimateSkill,
  AUTO_STANDOFF_RANGED,
  AutoEngageGate,
  autoEngageDistance,
  pickAutoSkill,
  shopPotionsOfKind,
  rollEquipmentDropForZone,
  computeEnemyHitDamage,
  COMPANION_HEAL,
  stageScale,
  gearOrbChance,
  dismantleGoldFactor,
  LOOT_ORB_TABLE,
  MOB_LOOT_POOL_SIZE,
  BOSS_LOOT_POOL_START,
  MOB_LOOT_ORB_CHANCE,
  BOSS_LOOT_ORBS,
  GEAR_ORB_GOLD_WEIGHT,
  getZoneKillRewards,
} from '../packages/shared/dist/index.js';

// ---- Constants mirrored from DungeonScene / skillRuntime (keep in sync; docs/13 §12) ---------
const DT = 0.05;
const BASIC_CD = 0.28; // DungeonScene.triggerBasicAttack
const ENGAGE_WALK_SEC = 0.4; // ranged step-in walk before a short-reach skill (≈ 140 px at run speed)
const OUT_OF_POSITION_SEC = 0.5; // one re-approach burst (knockback / target switch)
const HIT_INVULN_SEC = 0.55; // DungeonScene: i-frames after taking a hit
const MOB_ATTACK_PERIOD = 2.2;
const MOB_WINDUP = 0.85;
const BOSS_PERIOD = [2.7, 2.0]; // phase 1 / phase 2 (< 50% HP)
const BOSS_WINDUP = 1.1;
const SHIELD_SEC = 4.5;
const BOSS_CC_MULT = 0.3;
const BOSS_STAGGER_SEC = 3;
const STAGGER_DMG = 1.15;
export const KILLS_PER_BOSS = 10;
const HP_THR = 0.4;
const MP_THR = 0.3;

function parseArgs(argv) {
  const o = {
    zone: 'all',
    classId: 'all',
    rarity: 'uncommon',
    hours: 2,
    seeds: 3,
    hit: 0.75, // P(a landed mob wind-up covers the player) — auto-hunt does not walk out
    bossHit: 0.85,
    engage: 0.6, // fraction of time a mob is in position to start an attack
    travel: 0.5, // seconds between encounters (measured live: ~0.5 s, docs/13 §12)
    party: 2, // player + AI companions (the dungeon default is 2P: one healer companion)
    companions: ['healer'],
    engageOk: 0.7, // share of ranged step-ins where the pack is tight enough (live-calibrated, docs/13 §12)
    zoneStay: 0.5, // share of a ground zone's life the player actually stands in a zone cast at the origin
    levelOffset: 3, // simulate at zone req level + offset (mid-zone)
    // Share of in-combat action opportunities where the player is actually in position (approach after
    // knockback / spawn walk-in, target switching). 0.8 reproduces the live Zone 3 Lv.16 measurements
    // (knight / mage / healer pack 2.4~3.0 s, boss 6~7 s, ~2,200~2,500 kills/h — docs/13 §12).
    uptime: 0.8,
    atkMult: 1, // what-if multiplier on zone mobBaseAtk/bossBaseAtk
    hpMult: 1, // what-if multiplier on zone mobBaseHp/bossBaseHp
    bossHpMult: null, // what-if boss-only HP multiplier (defaults to hpMult)
    rewardMult: 1, // what-if multiplier on per-kill EXP/gold
    lootScale: 1, // what-if multiplier on zone.lootGoldUnit (loot-orb gold)
    compHeal: { ...COMPANION_HEAL }, // what-if: --comp-heal pct,cooldownSec,hpBelow
    json: false,
  };
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const n = argv[i + 1];
    if (a === '--json') o.json = true;
    else if (a === '--zone' && n) { o.zone = n; i++; }
    else if (a === '--class' && n) { o.classId = n; i++; }
    else if (a === '--rarity' && n) { o.rarity = n; i++; }
    else if (a === '--hours') { o.hours = num(n, o.hours); i++; }
    else if (a === '--seeds') { o.seeds = Math.max(1, num(n, o.seeds)); i++; }
    else if (a === '--hit') { o.hit = num(n, o.hit); i++; }
    else if (a === '--boss-hit') { o.bossHit = num(n, o.bossHit); i++; }
    else if (a === '--engage') { o.engage = num(n, o.engage); i++; }
    else if (a === '--travel') { o.travel = num(n, o.travel); i++; }
    else if (a === '--engage-ok') { o.engageOk = num(n, o.engageOk); i++; }
    else if (a === '--zone-stay') { o.zoneStay = num(n, o.zoneStay); i++; }
    else if (a === '--level-offset') { o.levelOffset = num(n, o.levelOffset); i++; }
    else if (a === '--uptime') { o.uptime = num(n, o.uptime); i++; }
    else if (a === '--atk-mult') { o.atkMult = num(n, o.atkMult); i++; }
    else if (a === '--hp-mult') { o.hpMult = num(n, o.hpMult); i++; }
    else if (a === '--boss-hp-mult') { o.bossHpMult = num(n, o.hpMult); i++; }
    else if (a === '--reward-mult') { o.rewardMult = num(n, o.rewardMult); i++; }
    else if (a === '--loot-scale') { o.lootScale = num(n, o.lootScale); i++; }
    else if (a === '--comp-heal' && n) { const [p, c, b] = n.split(',').map(Number); o.compHeal = { pct: p, cooldownSec: c, hpBelow: Number.isFinite(b) ? b : o.compHeal.hpBelow }; i++; }
    else if (a === '--auto-bonus' && n) { o.autoBonus = num(n, 1); i++; } // compare the old 5-slot auto bar with the 2-skill auto bar
    else if (a === '--set' && n) { o.set = n; i++; } // what-if: --set healer_b.powerMultiplier=1.5,sword_c.mpCost=24
    else if (a === '--party') { o.party = Math.max(1, Math.min(4, num(n, o.party))); i++; }
    else if (a === '--companions' && n) { o.companions = n.split(','); i++; }
  }
  return o;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Player ---------------------------------------------------------------------------------
function playerStats(zone, classId, rarity, levelOffset, trials = 80) {
  const cls = STARTER_CLASSES[classId];
  const level = Math.min(30, GEAR_SET_BY_ZONE[zone.id].reqLevel + levelOffset);
  const adv = level >= 5 ? ADVANCEMENT_META[classId] : undefined;
  let hp = 0, atk = 0, def = 0, cr = 0, cd = 0;
  for (let t = 0; t < trials; t++) {
    const gear = createEmptyGear();
    const set = GEAR_SET_BY_ZONE[zone.id];
    for (const slot of set.dropSlots ?? EQUIP_SLOTS) {
      gear[slot] = rollEquipmentDropForZone(zone.id, false, { slot, forceRarity: set.fixedRarity ?? rarity }).item;
    }
    const b = computeEquippedBonus(gear, level);
    hp += cls.baseHp + (level - 1) * 22 + b.hp + (adv?.bonusHp ?? 0);
    atk += cls.baseAtk + (level - 1) * 4 + b.atk + (adv?.bonusAtk ?? 0);
    def += cls.baseDef + (level - 1) * 2 + b.def + (adv?.bonusDef ?? 0);
    cr += b.critRate;
    cd += b.critDamage;
  }
  return {
    level,
    maxHp: Math.round(hp / trials),
    atk: Math.round(atk / trials),
    def: def / trials,
    maxMp: cls.baseMp + (level - 1) * 10,
    critBonus: cr / trials / 100,
    critMult: BASE_CRIT_DAMAGE_MULT + cd / trials / 100,
    ranged: classId === 'mage' || classId === 'healer',
  };
}

function pickGrade(kind, level, maxValue, thr) {
  const typicalMissing = maxValue * (1 - thr);
  let pick = shopPotionsOfKind(kind)[0];
  for (const d of shopPotionsOfKind(kind)) if (d.minLevel <= level && d.amount <= typicalMissing) pick = d;
  return pick;
}

/** How many clustered pack members an AoE of `range` reaches (geometry abstraction). */
function reach(range, alive) {
  return Math.min(alive, 1 + Math.floor(range / 60));
}

// ---- Loot-orb gold (expected value of DungeonScene.spawnLootDrop, pity ignored) -------------------
const avgWeight = (rows) => rows.reduce((a, r) => a + r.goldWeight, 0) / rows.length;
const MOB_ORB_W = avgWeight(LOOT_ORB_TABLE.slice(0, MOB_LOOT_POOL_SIZE));
const BOSS_ORB_W = avgWeight(LOOT_ORB_TABLE.slice(BOSS_LOOT_POOL_START));
// Rarity odds of rollEquipmentDropForZone (mob / boss tables) × RARITY_META.dismantleGold
const MOB_GEAR_DISMANTLE = 0.72 * 25 + 0.22 * 48 + 0.058 * 95 + 0.002 * 180;
const BOSS_GEAR_DISMANTLE = 0.1 * 25 + 0.35 * 48 + 0.42 * 95 + 0.13 * 180;
/** Gear is counted at its kept-orb gold + eventual dismantle value (dismantle is not stage-scaled). */
function expectedLootGold(zone, isBoss, sc, lootScale) {
  const unit = zone.lootGoldUnit * lootScale * sc;
  const dis = dismantleGoldFactor({ ilvl: GEAR_SET_BY_ZONE[zone.id].ilvl }) * (zone.isStarter ? RARITY_META.common.dismantleGold : isBoss ? BOSS_GEAR_DISMANTLE : MOB_GEAR_DISMANTLE);
  const p = gearOrbChance(isBoss, sc);
  const gearOrb = GEAR_ORB_GOLD_WEIGHT * unit + dis;
  if (!isBoss) return MOB_LOOT_ORB_CHANCE * (p * gearOrb + (1 - p) * MOB_ORB_W * unit);
  return p * gearOrb + (1 - p) * BOSS_ORB_W * unit + (BOSS_LOOT_ORBS - 1) * BOSS_ORB_W * unit;
}

// ---- One simulated run ----------------------------------------------------------------------
function simulate(zone, st, slots, o, seed, uptime) {
  const rnd = mulberry32(seed);
  const party = o.party;
  const mobAvg = zone.mobs.reduce((s, m) => s + (m.hpWeight ?? 1), 0) / zone.mobs.length;
  const atkAvg = zone.mobs.reduce((s, m) => s + (m.atkWeight ?? 1), 0) / zone.mobs.length;
  // DungeonScene.spawnEncounterPack: stage +6 %/boss on HP & ATK, party HP ×(1+0.55(p-1)), ATK ×(1+0.14(p-1))
  const partyHp = 1 + (party - 1) * 0.55;
  const partyAtk = 1 + (party - 1) * 0.14;
  let stage = o.fixedStage ?? 1;
  let mobHit = 0, bossHit = 0;
  const hpPot = pickGrade('hp', st.level, st.maxHp, HP_THR);
  const mpPot = pickGrade('mp', st.level, st.maxMp, MP_THR);

  const timers = new SkillSlotTimers();
  let t = 0;
  const end = o.hours * 3600;
  let hp = st.maxHp, mp = st.maxMp;
  let basicCd = 0, invuln = 0, shield = 0, hpPotCd = 0, mpPotCd = 0;
  let counter = null, counterLeft = 0, primed = 0;
  let channel = null;
  const zones = [];
  let owner = 'player';
  let closeIn = false; // ranged player currently stepped in for a short-reach skill
  let engageOk = true; // this step-in actually gets the pack inside the reach
  let walk = 0; // seconds of step-in walk left (survival skills only)
  let outLeft = 0; // seconds left of an out-of-position burst
  const outRate = (DT * (1 - uptime)) / (OUT_OF_POSITION_SEC * Math.max(0.01, uptime));
  const engageGate = new AutoEngageGate();
  /** Enemies inside `r` seen from the ranged stand-off (≈230): only long reaches touch the cluster
   *  (live: ≤1 enemy inside 230 in ~85 % of frames). */
  const countAtStandoff = (r, a) => {
    if (a[0]?.boss) return r >= AUTO_STANDOFF_RANGED ? 1 : 0;
    return r < AUTO_STANDOFF_RANGED ? 0 : Math.min(a.length, 1 + Math.floor((r - AUTO_STANDOFF_RANGED) / 60));
  };
  /** Enemies the AI sees inside `r` from where the player stands now. */
  const countNear = (r, a) => {
    if (!st.ranged) return a[0]?.boss ? 1 : reach(r, a.length);
    if (!closeIn || walk > 0) return countAtStandoff(r, a);
    if (a[0]?.boss) return 1;
    return engageOk ? reach(r, a.length) : Math.min(1, reach(r, a.length)); // spread pack: only the front enemy
  };
  const m = { mobUnits: 0, bossUnits: 0, lootGold: 0, stepIns: 0, compDmg: 0, kills: 0, bosses: 0, deaths: 0, hpPots: 0, mpPots: 0, dmg: 0, packTime: 0, bossTime: 0, packs: 0, casts: [0, 0, 0, 0, 0], dodged: 0, countered: 0, cancelled: 0 };

  let enemies = [];
  let killsToBoss = KILLS_PER_BOSS;
  let travel = 0;
  let encounterStart = 0;
  let encounterIsBoss = false;

  const spawn = () => {
    encounterStart = t;
    const scale = stageScale(stage);
    mobHit = computeEnemyHitDamage(Math.round(zone.mobBaseAtk * o.atkMult * atkAvg * scale * partyAtk), st.def);
    bossHit = computeEnemyHitDamage(Math.round(zone.bossBaseAtk * o.atkMult * scale * partyAtk), st.def);
    if (killsToBoss <= 0) {
      encounterIsBoss = true;
      const bhp = Math.round(zone.bossBaseHp * (o.bossHpMult ?? o.hpMult) * scale * partyHp);
      enemies = [{ boss: true, hp: bhp, maxHp: bhp, atkTimer: BOSS_PERIOD[0] * rnd(), wind: 0, willHit: false, cc: newCc() }];
      return;
    }
    encounterIsBoss = false;
    const n = Math.min(2 + party, killsToBoss);
    const mhp = Math.round(zone.mobBaseHp * o.hpMult * mobAvg * scale * partyHp);
    enemies = Array.from({ length: n }, () => ({ boss: false, hp: mhp, maxHp: mhp, atkTimer: MOB_ATTACK_PERIOD * (0.5 + rnd()), wind: 0, willHit: false, cc: newCc() }));
  };
  // AI companions (DungeonScene "Update AI Party Companions"): damage scales off the PLAYER's atk.
  const comps = Array.from({ length: party - 1 }, (_, i) => ({
    cls: o.companions[i % o.companions.length], slot: i + 1, atkCd: 0.4 + i * 0.25, skillCd: 2.2 + i * 1.5, ultCd: 5.5 + i * 4.2, healCd: 0,
  }));
  const tickCompanions = (a) => {
    for (const c of comps) {
      c.atkCd -= DT; c.skillCd -= DT; c.ultCd -= DT; c.healCd -= DT;
      if (!a.length || rnd() >= uptime) continue; // same positioning gate as the player
      const ranged = c.cls === 'mage' || c.cls === 'healer';
      if (c.ultCd <= 0) {
        const ult = getUltimateSkill(c.cls);
        c.ultCd = Math.max(12, ult.cooldownSec + c.slot * 2.2); c.atkCd = 0.65;
        if (ult.kind === 'heal' || ult.kind === 'shield') { hp = Math.min(st.maxHp, hp + st.maxHp * 0.28); aoe(ult.range, st.atk * 1.6, true, null, false); }
        else aoe(ult.range, st.atk * ult.powerMultiplier * 0.85, true, null, false);
      } else if (c.skillCd <= 0) {
        const sk = getPrimarySkill(c.cls);
        c.skillCd = Math.max(4.5, sk.cooldownSec + c.slot * 0.9); c.atkCd = 0.52;
        if (ranged) hitEnemy(a[0], st.atk * sk.powerMultiplier * 0.8, false, false);
        else aoe(sk.range, st.atk * sk.powerMultiplier * 0.8, false, null, false);
      } else if (c.cls === 'healer' && c.healCd <= 0 && c.atkCd <= 0 && hp < st.maxHp * o.compHeal.hpBelow) {
        c.healCd = o.compHeal.cooldownSec; c.atkCd = 0.72;
        hp = Math.min(st.maxHp, hp + st.maxHp * o.compHeal.pct);
      } else if (c.atkCd <= 0) {
        c.atkCd = ranged ? 0.72 : 0.56;
        if (ranged) hitEnemy(a[0], st.atk * 0.78, false, false);
        else aoe(95, st.atk * 0.78, false, null, false);
      }
    }
  };
  function newCc() { return { stun: 0, freeze: 0, launch: 0, slow: 0, stagger: 0 }; }
  const canAct = (e) => e.cc.stun <= 0 && e.cc.freeze <= 0 && e.cc.launch <= 0;
  const alive = () => enemies.filter((e) => e.hp > 0);

  const zoneMult = (key, pick) => {
    let v = 1;
    for (const z of zones) if (z.fx[key] != null && z.self) v = pick(v, z.fx[key]);
    return v;
  };

  const hitEnemy = (e, base, heavy, forceCrit) => {
    const p = forceCrit ? 1 : Math.min(1, (heavy ? 0.35 : 0.22) + st.critBonus);
    const critF = p * st.critMult + (1 - p) * 1.0;
    const dmg = base * critF * zoneMult('atkMult', Math.max) * (e.cc.stagger > 0 ? STAGGER_DMG : 1);
    const dealt = Math.min(e.hp, dmg);
    e.hp -= dmg;
    if (owner === 'comp') m.compDmg += dealt; else m.dmg += dealt;
  };
  const applyCc = (e, cc) => {
    if (!cc || e.hp <= 0) return;
    if (e.boss) {
      if (cc.type === 'launch') e.cc.stagger = Math.max(e.cc.stagger, BOSS_STAGGER_SEC);
      else if (cc.type === 'stun') e.cc.stun = Math.max(e.cc.stun, cc.sec * BOSS_CC_MULT);
      else if (cc.type === 'freeze') e.cc.freeze = Math.max(e.cc.freeze, cc.sec * BOSS_CC_MULT);
      else e.cc.slow = Math.max(e.cc.slow, cc.sec);
    } else {
      e.cc[cc.type] = Math.max(e.cc[cc.type], cc.sec);
    }
    if (!canAct(e) && !e.boss && e.wind > 0) { e.wind = 0; e.atkTimer = Math.max(e.atkTimer, 0.6); m.cancelled++; }
  };
  /** AoE on the front `reach(range)` targets */
  const aoe = (range, base, heavy, cc, forceCrit) => {
    const a = alive();
    const n = a[0]?.boss ? 1 : reach(range, a.length);
    for (let i = 0; i < n; i++) { hitEnemy(a[i], base, heavy, forceCrit); applyCc(a[i], cc); }
  };

  const cast = (def) => {
    const fx = def.fx ?? {};
    const base = st.atk * def.powerMultiplier;
    const crit = def.kind !== 'reposition' && primed > 0;
    if (crit) primed = 0;
    switch (def.kind) {
      case 'heal':
      case 'shield':
        hp = Math.min(st.maxHp, hp + st.maxHp * def.powerMultiplier);
        if (def.kind === 'shield') shield = SHIELD_SEC;
        break;
      case 'projectile': {
        const a = alive();
        if (a[0]) { hitEnemy(a[0], base, true, crit); hitEnemy(a[0], st.atk * def.powerMultiplier * 0.65, true, crit); }
        break;
      }
      case 'dash_slash':
      case 'dash_stun':
        invuln = Math.max(invuln, fx.move?.invulnSec ?? 0.38);
        aoe(def.range * 0.9, base, true, fx.cc, crit);
        break;
      case 'pull':
        aoe(def.range, base, false, fx.cc, crit);
        break;
      case 'counter':
        counter = def;
        counterLeft = fx.counterWindowSec ?? 0.6;
        break;
      case 'reposition':
        if (fx.move?.invulnSec) invuln = Math.max(invuln, fx.move.invulnSec);
        if (fx.zone) zones.push({ left: fx.zone.sec, fx: fx.zone, self: false, origin: true, tickLeft: 0, ticks: 0 });
        if (fx.nextSkillCritSec) primed = fx.nextSkillCritSec;
        break;
      case 'zone': {
        const z = fx.zone;
        const ticks = z.tickSec && z.tickMult ? Math.round(z.sec / z.tickSec) : 0;
        zones.push({ left: z.sec, fx: z, self: z.at === 'self', origin: false, tickLeft: 0, ticks });
        break;
      }
      case 'channel':
        channel = { def, left: fx.channel.hits, interval: fx.channel.sec / fx.channel.hits, timer: fx.channel.sec / fx.channel.hits, dmg: (st.atk * def.powerMultiplier) / fx.channel.hits, crit };
        break;
      default: // melee_aoe, burst_aoe, nova, launch
        aoe(def.range, base, true, fx.cc, crit);
    }
  };

  const incomingHitSec = () => {
    let best = null;
    for (const e of enemies) if (e.hp > 0 && e.wind > 0 && e.willHit && (best === null || e.wind < best)) best = e.wind;
    return best;
  };

  spawn();
  while (t < end) {
    t += DT;
    timers.tick(DT, t);
    mp = Math.min(st.maxMp, mp + MP_REGEN_PER_SEC * DT);
    basicCd = Math.max(0, basicCd - DT);
    invuln = Math.max(0, invuln - DT);
    shield = Math.max(0, shield - DT);
    hpPotCd = Math.max(0, hpPotCd - DT);
    mpPotCd = Math.max(0, mpPotCd - DT);
    primed = Math.max(0, primed - DT);
    counterLeft = Math.max(0, counterLeft - DT);
    if (counterLeft <= 0) counter = null;

    // auto potions (AUTO on)
    if (hp < st.maxHp * HP_THR && hpPotCd <= 0) { hp = Math.min(st.maxHp, hp + hpPot.amount); hpPotCd = POTION_COOLDOWN_SEC; m.hpPots++; }
    if (mp < st.maxMp * MP_THR && mpPotCd <= 0) { mp = Math.min(st.maxMp, mp + mpPot.amount); mpPotCd = POTION_COOLDOWN_SEC; m.mpPots++; }

    if (travel > 0) {
      travel -= DT;
      if (travel <= 0) spawn();
      continue;
    }

    // enemies
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      for (const k of Object.keys(e.cc)) e.cc[k] = Math.max(0, e.cc[k] - DT);
      if (e.wind > 0) {
        e.wind -= DT;
        if (e.wind <= 0 && e.willHit) {
          const raw = e.boss ? bossHit : mobHit;
          if (invuln > 0) m.dodged++;
          else if (counter) {
            m.countered++;
            const c = counter; counter = null; counterLeft = 0;
            invuln = Math.max(invuln, 0.35);
            aoe(c.range, st.atk * c.powerMultiplier, true, null, false);
          } else {
            const taken = Math.max(1, Math.round((shield > 0 ? raw * 0.5 : raw) * zoneMult('dmgTakenMult', Math.min)));
            hp -= taken;
            invuln = Math.max(invuln, HIT_INVULN_SEC);
            // Defeat ends the run (DungeonScene status 'defeat'); model an immediate re-entry: stage resets to 1.
            if (hp <= 0) { m.deaths++; hp = st.maxHp; mp = st.maxMp; stage = o.fixedStage ?? 1; killsToBoss = KILLS_PER_BOSS; enemies = []; travel = o.travel; break; }
          }
        }
        continue;
      }
      if (!canAct(e)) continue;
      const slow = e.cc.slow > 0 ? 0.6 : 1;
      e.atkTimer -= DT * (e.boss ? 1 : o.engage * slow);
      if (e.atkTimer <= 0) {
        const phase2 = e.boss && e.hp < e.maxHp * 0.5;
        e.wind = e.boss ? BOSS_WINDUP : MOB_WINDUP;
        e.willHit = rnd() < (e.boss ? o.bossHit : o.hit);
        e.atkTimer = e.boss ? BOSS_PERIOD[phase2 ? 1 : 0] : MOB_ATTACK_PERIOD;
      }
    }

    // ground zones
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i];
      z.left -= DT;
      if (z.ticks > 0) {
        z.tickLeft -= DT;
        while (z.tickLeft <= 0 && z.ticks > 0) {
          z.tickLeft += z.fx.tickSec;
          z.ticks--;
          const a = alive();
          const n = a[0]?.boss ? 1 : reach(z.fx.radius, a.length);
          for (let k = 0; k < n; k++) hitEnemy(a[k], st.atk * z.fx.tickMult, false, false);
        }
      }
      if (z.fx.healPctPerSec) hp = Math.min(st.maxHp, hp + st.maxHp * z.fx.healPctPerSec * DT * (z.origin ? o.zoneStay : 1));
      if (z.left <= 0) zones.splice(i, 1);
    }

    // channel
    if (channel) {
      channel.timer -= DT;
      while (channel.timer <= 0 && channel.left > 0) {
        channel.timer += channel.interval;
        channel.left--;
        aoe(channel.def.range, channel.dmg, channel.left === 0, null, channel.crit);
      }
      if (channel.left <= 0) channel = null;
    }

    // companions, then player action
    owner = 'comp';
    tickCompanions(alive());
    owner = 'player';
    const a = alive();
    // Positioning: short out-of-position bursts (knockback re-approach, target switch) at a rate that gives `uptime`.
    if (outLeft > 0) outLeft -= DT;
    else if (rnd() < outRate) outLeft = OUT_OF_POSITION_SEC;
    walk = Math.max(0, walk - DT);
    if (a.length > 0 && !channel) {
      const approaching = outLeft > 0 || walk > 0;
      const ctx = {
        mp, maxMp: st.maxMp, hpRatio: hp / st.maxHp, cooldowns: timers.cooldowns, readyAt: timers.readyAt,
        enemiesInRange: (r) => countNear(r, a), incomingHitSec: incomingHitSec(),
        survivalOnly: approaching,
      };
      // Ranged stand-off (DungeonScene): step in while a short-reach enemiesNear skill waits — evaluated from the
      // stand-off like the scene does each frame, guarded by the same AutoEngageGate (give up 1.5 s, retry 3 s).
      if (st.ranged) {
        const want = autoEngageDistance(slots, { ...ctx, enemiesInRange: (r) => countAtStandoff(r, a) }, { standoff: AUTO_STANDOFF_RANGED, aliveEnemies: a.length });
        if (engageGate.filter(t, want) === null) closeIn = false;
        else if (!closeIn) {
          closeIn = true;
          walk = ENGAGE_WALK_SEC;
          engageOk = rnd() < o.engageOk; // pack tight enough to satisfy the skill once stepped in (live-calibrated)
          m.stepIns++;
        }
      }
      // Skills are picked every tick (no global cooldown in DungeonScene.triggerSkill); 0.28 s gates basic attacks only.
      const slot = pickAutoSkill(slots, ctx);
      if (slot !== null) {
        const def = slots[slot];
        mp -= def.mpCost;
        timers.start(slot, def.cooldownSec);
        m.casts[slot]++;
        cast(def);
      } else if (!approaching && basicCd <= 0) {
        basicCd = BASIC_CD;
        if (st.ranged) hitEnemy(a[0], st.atk * 1.05, false, false);
        else { const n = a[0].boss ? 1 : reach(118, a.length); for (let k = 0; k < n; k++) hitEnemy(a[k], st.atk * 1.15, false, false); }
      }
    }

    // encounter end
    if (enemies.length > 0 && alive().length === 0) {
      const dur = t - encounterStart;
      // DungeonScene: every reward of a kill × stageScale(stage at spawn) (docs/11 §15)
      const sc = stageScale(stage);
      const rewardScale = o.rewardMult * sc;
      m.lootGold += encounterIsBoss ? expectedLootGold(zone, true, sc, o.lootScale) : enemies.length * expectedLootGold(zone, false, sc, o.lootScale);
      if (encounterIsBoss) { m.bossUnits += rewardScale; m.bosses++; m.bossTime += dur; killsToBoss = KILLS_PER_BOSS; if (!o.fixedStage) stage++; }
      else { m.mobUnits += enemies.length * rewardScale; m.kills += enemies.length; m.packTime += dur; m.packs++; killsToBoss -= enemies.length; }
      enemies = [];
      channel = null;
      closeIn = false;
      travel = o.travel;
    }
  }
  const kr = getZoneKillRewards(zone, st.level); // same under-level cap as DungeonScene
  const gold = m.mobUnits * kr.mobGold + m.bossUnits * kr.bossGold + m.lootGold;
  // DungeonScene PARTY_EXP_BONUS (1P 0 / 2P 15 / 3P 30 / 4P 50 %), no Daylight Blessing
  const exp = (m.mobUnits * kr.mobExp + m.bossUnits * kr.bossExp) * (1 + [0, 0, 0.15, 0.3, 0.5][party]);
  const potCost = m.hpPots * hpPot.price + m.mpPots * mpPot.price;
  return { ...m, stageEnd: stage, gold, exp, potCost, hpGrade: hpPot.grade, mpGrade: mpPot.grade };
}

function loadoutsFor(classId, level) {
  const ids = STARTER_CLASSES[classId].skills.map((s) => s.id);
  const [q, w, e, A, B, C] = ids;
  const defs = (arr) => arr.map((id) => (id ? getSkillDef(classId, id) : null));
  const out = [{ name: '3슬롯(Lv.1)', slots: defs([q, w, e, null, null]) }];
  const auto = computeSkillLoadout({ classId, level }).skillLoadout;
  if (auto.filter(Boolean).length > 3) out.push({ name: '5슬롯(기본)', slots: defs(auto) });
  // Lv.13 swap choice: the three ways to fit A/B/C into the two extra slots
  if (level >= 13) out.push({ name: '5슬롯(C+B)', slots: defs([q, w, e, C, B]) });
  if (level >= 13) out.push({ name: '5슬롯(A+C)', slots: defs([q, w, e, A, C]) });
  return out;
}

/** Old auto-hunt (whole manual bar) vs the 2-skill auto bar with a damage bonus (docs/13 §13). */
function autoCompare(classId, level, bonus) {
  const old = computeSkillLoadout({ classId, level }).skillLoadout.map((id) => (id ? getSkillDef(classId, id) : null));
  const now = resolveAutoLoadoutDefs({ classId, level }).map((d) => d && boostForAutoHunt(getSkillDef(classId, d.id), bonus));
  return [{ name: '3:old', slots: old }, { name: 'auto', slots: now }];
}

/** Applies `--set id.field=value` overrides to the in-memory skill data (what-if tuning, game data untouched). */
function applyOverrides(spec) {
  if (!spec) return [];
  const applied = [];
  for (const part of spec.split(',')) {
    const m = part.match(/^(\w+)\.(mpCost|cooldownSec|powerMultiplier|range)=([\d.]+)$/);
    if (!m) throw new Error(`bad --set entry: ${part}`);
    const [, id, field, value] = m;
    const cls = Object.keys(STARTER_CLASSES).find((c) => STARTER_CLASSES[c].skills.some((s) => s.id === id));
    if (!cls) throw new Error(`unknown skill id: ${id}`);
    getSkillDef(cls, id)[field] = Number(value);
    applied.push(`${id}.${field}=${value}`);
  }
  return applied;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const overrides = applyOverrides(o.set);
  if (overrides.length) console.log(`what-if: ${overrides.join(', ')}`);
  const zones = Object.values(DUNGEON_ZONES).filter((z) => o.zone === 'all' || z.id === o.zone);
  const classes = Object.keys(STARTER_CLASSES).filter((c) => o.classId === 'all' || c === o.classId);
  const rows = [];
  for (const zone of zones) {
    const stats = Object.fromEntries(Object.keys(STARTER_CLASSES).map((c) => [c, playerStats(zone, c, o.rarity, o.levelOffset)]));
    const uptime = o.uptime;
    for (const cid of classes) {
      const st = stats[cid];
      for (const lo of o.autoBonus ? autoCompare(cid, st.level, o.autoBonus) : loadoutsFor(cid, st.level)) {
        const agg = [];
        for (let s = 0; s < o.seeds; s++) agg.push(simulate(zone, st, lo.slots, o, 1000 + s * 7919 + zone.index * 31, uptime));
        const avg = (k) => agg.reduce((a, r) => a + r[k], 0) / agg.length;
        const perH = (k) => avg(k) / o.hours;
        const income = perH('gold');
        rows.push({
          zone: zone.id, cls: cid, lv: st.level, loadout: lo.name,
          packTTK: +(avg('packTime') / Math.max(1, avg('packs'))).toFixed(1),
          bossTTK: +(avg('bossTime') / Math.max(1, avg('bosses'))).toFixed(1),
          killsH: Math.round(perH('kills')),
          stageEnd: Math.round(avg('stageEnd')),
          compShare: +((avg('compDmg') / Math.max(1, avg('dmg') + avg('compDmg'))) * 100).toFixed(0),
          dps: Math.round(avg('dmg') / (o.hours * 3600)),
          hpPotH: +perH('hpPots').toFixed(1),
          mpPotH: +perH('mpPots').toFixed(1),
          goldH: Math.round(income),
          expMin: Math.round(perH('exp') / 60),
          potPct: +((perH('potCost') / Math.max(1, income)) * 100).toFixed(1),
          netH: Math.round(income - perH('potCost')),
          deathsH: +perH('deaths').toFixed(2),
          dodgedH: Math.round(perH('dodged')),
          counteredH: Math.round(perH('countered')),
          cancelledH: Math.round(perH('cancelled')),
          castsH: agg[0].casts.map((c) => Math.round(c / o.hours)).join('/'),
          stepInsH: Math.round(perH('stepIns')),
        });
      }
    }
  }
  if (o.json) { console.log(JSON.stringify({ params: o, rows }, null, 2)); return; }
  console.log(`\n=== Skill loadout sim | rarity=${o.rarity} ${o.party}P(동료 ${o.companions.join(',')}), DPS = 플레이어 본인 | ${o.hours}h × ${o.seeds} seeds ===`);
  console.log(`가정: 피격률 몹 ${o.hit} / 보스 ${o.bossHit}, 교전 ${o.engage}, 이동 ${o.travel}s, 원위치 장판 체류 ${o.zoneStay}, 레벨 = 구역 요구 +${o.levelOffset}`);
  console.log(`교전 위치 유지율(uptime) ${o.uptime} — 실기 계측 보정값(docs/13 §12). 단계(stage)는 보스마다 +1, 적 HP·공격 +6 %/단계\n`);
  console.table(rows.map((r) => ({
    존: r.zone.replace(/_.*/, ''), 직업: r.cls, Lv: r.lv, 로드아웃: r.loadout, '팩TTK': r.packTTK, '보스TTK': r.bossTTK, '킬/h': r.killsH, '종료단계': r.stageEnd, DPS: r.dps, '동료%': r.compShare,
    'HP물약/h': r.hpPotH, 'MP물약/h': r.mpPotH, '물약%': r.potPct, '순골드/h': r.netH, '사망/h': r.deathsH, '회피/반격/취소': `${r.dodgedH}/${r.counteredH}/${r.cancelledH}`, '시전/h': r.castsH, '접근/h': r.stepInsH,
  })));
  // deltas vs 3-slot
  const base = new Map(rows.filter((r) => r.loadout.startsWith('3')).map((r) => [`${r.zone}|${r.cls}`, r]));
  const d = rows.filter((r) => !r.loadout.startsWith('3')).map((r) => {
    const b = base.get(`${r.zone}|${r.cls}`);
    const pct = (x, y) => +(((x - y) / Math.max(1e-9, y)) * 100).toFixed(1);
    return { 존: r.zone.replace(/_.*/, ''), 직업: r.cls, 로드아웃: r.loadout, 'DPS Δ%': pct(r.dps, b.dps), '킬/h Δ%': pct(r.killsH, b.killsH), '물약% Δpp': +(r.potPct - b.potPct).toFixed(1), '순골드 Δ%': pct(r.netH, b.netH), '사망/h Δ': +(r.deathsH - b.deathsH).toFixed(2) };
  });
  console.log('--- 3슬롯 대비 변화 ---');
  console.table(d);
}

/** Fixed-stage sample for the potion model. Keep combat, party and loot rules in one place. */
export function sampleEconomy(zone, options) {
  const { classId, rarity, party, stage, hit, bossHit, engage } = { ...parseArgs([]), ...options };
  const o = { ...parseArgs([]), party, fixedStage: stage, hit, bossHit, engage, hours: 0.25 };
  const st = playerStats(zone, classId, rarity, 0);
  const slots = loadoutsFor(classId, st.level)[0].slots;
  const runs = Array.from({ length: o.seeds }, (_, i) =>
    simulate(zone, st, slots, o, 1000 + i * 7919 + zone.index * 31, o.uptime));
  const total = key => runs.reduce((sum, run) => sum + run[key], 0);
  const bosses = total('bosses');
  if (!bosses) throw new Error(zone.id + ': no boss kills in sample, lower --stage or check gear');
  const seconds = o.hours * 3600 * runs.length;
  const perHour = key => total(key) * 3600 / seconds;
  const hourly = Object.fromEntries(['exp','hpPots','mpPots','potCost'].map(k => [k, perHour(k)]));
  hourly.dismantle = 0;
  hourly.stones = 0;
  // Same kept gear and eventual dismantle assumption as expectedLootGold.
  for (const boss of [false, true]) {
    const drops = boss ? perHour('bosses') : perHour('kills') * MOB_LOOT_ORB_CHANCE;
    const gear = drops * gearOrbChance(boss, stageScale(stage));
    const weights = zone.isStarter ? [1,0,0,0] : boss ? [.1,.35,.42,.13] : [.72,.22,.058,.002];
    const stones = ['common','uncommon','rare','epic'].reduce((sum,k,i) =>
      sum + weights[i] * RARITY_META[k].dismantleStones, 0);
    hourly.stones += gear * (stones + (boss ? 2 : 1)) + .4 * (drops * (boss ? BOSS_LOOT_ORBS : 1) - gear);
    hourly.dismantle += gear * dismantleGoldFactor({ ilvl: GEAR_SET_BY_ZONE[zone.id].ilvl }) *
      (zone.isStarter ? RARITY_META.common.dismantleGold : boss ? BOSS_GEAR_DISMANTLE : MOB_GEAR_DISMANTLE);
  }
  return {
    st: { ...st, cls: STARTER_CLASSES[classId] },
    ...hourly,
    cycleSec: seconds / bosses,
    mobSec: total('packTime') / total('kills'),
    bossSec: total('bossTime') / bosses,
    fightFrac: (total('packTime') + total('bossTime')) / seconds,
    income: total('gold') * 3600 / seconds,
    lootIncome: total('lootGold') * 3600 / seconds,
  };
}

import { pathToFileURL } from 'node:url';
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
