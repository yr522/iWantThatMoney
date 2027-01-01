import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import {
  STARTER_CLASSES, DUNGEON_SELECT_LIST, getRecommendedDungeonForLevel, applyExpGain,
  calculateOfflineReward, DAYLIGHT_BLESSING_DURATION_SEC, DAYLIGHT_BLESSING_MULT,
  drawDailies, questsOfPeriod, ATTENDANCE_REWARDS, ENHANCE_TABLE, getEffectiveEnhanceSuccessRate,
} from '@moratorium/shared';
import { sampleEconomy } from './skill-sim.mjs';

const classes = Object.keys(STARTER_CLASSES);
const cache = new Map();
export function rates(zone, classId, party) {
  const key = [zone.id, classId, party].join('/');
  if (!cache.has(key)) {
    // Shared gear rolls use Math.random. Scope the override to synchronous sampling.
    const original = Math.random;
    let state = 1000 + zone.index;
    let s;
    try {
      Math.random = () => (state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 2 ** 32;
      s = sampleEconomy(zone, { classId, party, rarity: 'rare', stage: 1 });
    } finally {
      Math.random = original;
    }
    cache.set(key, { zone: zone.id, classId, gold: s.income, loot: s.lootIncome,
      dismantle: s.dismantle, exp: s.exp, stones: s.stones, bosses: 3600 / s.cycleSec,
      hp: s.hpPots, mp: s.mpPots, cost: s.potCost, pct: 100 * s.potCost / s.income });
  }
  return cache.get(key);
}

// One day starts with online hunting and ends with one offline payout.
export function simulate({ classId, hours, party = 2, upkeep = 0, price = 1,
  offline = true, enhance = true, seed = 42 }) {
  const a = { online: 0, loot: 0, dismantle: 0, offline: 0, attendance: 0, quests: 0,
    hp: 0, mp: 0, potions: 0, offlinePotions: 0, upkeep: 0, enhancement: 0,
    stonesIn: 0, stonesUsed: 0, attempts: 0, bosses: 0, offlineHours: 0 };
  const income = () => a.online + a.offline + a.attendance + a.quests;
  const spent = () => a.potions + a.offlinePotions + a.upkeep + a.enhancement;
  const slots = Array.from({ length: 8 }, () => ({ plus: 0, fails: 0 }));
  const rows = [];
  let level = 1, exp = 0, week, minBalance = 0;
  function gain(x) {
    ({ level, exp } = applyExpGain(level, exp, Math.round(x)));
  }
  function reward(r, source) {
    a[source] += r.gold;
    a.stonesIn += r.stones;
  }
  for (let day = 1; day <= 30; day++) {
    if (day % 7 === 1) week = { attendance: 0, dungeon_clear: 0, enhance_attempt: 0 };
    reward(ATTENDANCE_REWARDS[(day - 1) % ATTENDANCE_REWARDS.length], 'attendance');
    const before = { ...a };
    for (let t = 0; t < hours * 3600; t += 300) {
      const h = Math.min(300, hours * 3600 - t) / 3600;
      const mult = t < DAYLIGHT_BLESSING_DURATION_SEC ? DAYLIGHT_BLESSING_MULT : 1;
      const r = rates(getRecommendedDungeonForLevel(level), classId, party);
      a.online += (r.gold * mult - r.dismantle * (mult - 1)) * h;
      a.loot += ((r.loot - r.dismantle) * mult + r.dismantle) * h;
      a.dismantle += r.dismantle * h;
      a.stonesIn += r.stones * h;
      a.hp += r.hp * h;
      a.mp += r.mp * h;
      a.potions += r.cost * price * h;
      a.upkeep += upkeep * h;
      a.bosses += r.bosses * h;
      gain(r.exp * h * mult);
      minBalance = Math.min(minBalance, income() - spent());
    }
    const daily = { attendance: 1, dungeon_clear: Math.floor(a.bosses - before.bosses + 1e-8), enhance_attempt: 0 };
    // Buy the next cheapest upgrade on a permanent reference set.
    while (enhance) {
      const slot = slots.reduce((x, y) => x.plus <= y.plus ? x : y);
      const next = ENHANCE_TABLE[slot.plus];
      if (!next || next.goldCost > income() - spent() || next.stoneCost > a.stonesIn - a.stonesUsed) break;
      a.attempts++;
      daily.enhance_attempt++;
      a.enhancement += next.goldCost;
      a.stonesUsed += next.stoneCost;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      if (seed / 2 ** 32 * 100 < getEffectiveEnhanceSuccessRate(next.successRate, slot.fails)) {
        slot.plus++;
        slot.fails = 0;
      } else slot.fails++;
    }
    const date = new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);
    const jobs = questsOfPeriod('daily', { dailyIds: drawDailies('sim', date, false) });
    for (const q of [...jobs, ...questsOfPeriod('weekly')]) {
      const count = daily[q.metric] ?? 0;
      const prev = q.period === 'weekly' ? week[q.metric] ?? 0 : 0;
      if (prev < q.target && prev + count >= q.target) reward(q.rewards, 'quests');
    }
    for (const k of Object.keys(week)) week[k] += daily[k];
    if (offline) {
      const o = calculateOfflineReward(level, (24 - hours) * 3600);
      a.offlineHours += o.clampedSec / 3600;
      a.offline += o.grossGold;
      a.offlinePotions += o.potionCost;
      a.stonesIn += o.enhanceStones;
      gain(o.exp);
    }
    if ([1, 7, 14, 30].includes(day)) {
      rows.push({ classId, hours, day, level, ...a, income: income(), spent: spent(),
        balance: income() - spent(), minBalance, stones: a.stonesIn - a.stonesUsed,
        plus: slots.map(s => s.plus), onlinePct: 100 * a.potions / a.online });
    }
  }
  return rows;
}

function main() {
  const options = Object.fromEntries(['party','class','upkeep','price','seed'].map(k => [k, { type: 'string' }]));
  for (const k of ['json','no-offline','no-enhance']) options[k] = { type: 'boolean' };
  const { values: v } = parseArgs({ options });
  const config = { party: Number(v.party ?? 2), upkeep: Number(v.upkeep ?? 0),
    price: Number(v.price ?? 1), seed: Number(v.seed ?? 42),
    offline: !v['no-offline'], enhance: !v['no-enhance'] };
  const ids = v.class ? [v.class] : classes;
  if (!ids.every(id => classes.includes(id)) || ![1,2,3,4].includes(config.party) ||
      ![config.price, config.upkeep].every(x => Number.isFinite(x) && x >= 0 && x <= 1e9) ||
      !Number.isSafeInteger(config.seed)) throw Error('Invalid class, party, seed, price or upkeep');
  const hourly = ids.flatMap(id => DUNGEON_SELECT_LIST.map(z => rates(z, id, config.party)));
  const rows = ids.flatMap(classId => [0.5,2,8,24].flatMap(hours => simulate({ ...config, classId, hours })));
  if (v.json) return console.log(JSON.stringify({ config, hourly, rows }, null, 2));
  console.log('시간당 기본값 (가호 제외, 상점 원가)', config);
  const n = Math.round;
  console.table(hourly.map(r => ({ 직업:r.classId, 구역:r.zone, 수입:n(r.gold), HP:n(r.hp), MP:n(r.mp),
    물약비:n(r.cost), '비율%':+r.pct.toFixed(1), 순익:n(r.gold-r.cost) })));
  console.log('누적 기대값 (G), 마지막 열은 8부위 강화 단계');
  console.table(rows.map(r => ({ 직업:r.classId, 시간:r.hours, 일:r.day, Lv:r.level, 사냥:n(r.online),
    방치:n(r.offline), 보상:r.attendance+r.quests, 물약:n(r.potions), 방치비:r.offlinePotions,
    고정:n(r.upkeep), 강화비:r.enhancement, 잔액:n(r.balance), 최저:n(r.minBalance), 장비:r.plus.join('/') })));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
