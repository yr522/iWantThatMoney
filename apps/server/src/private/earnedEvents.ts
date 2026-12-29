import { randomUUID } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import {
  BOSS_EPIC_PITY_THRESHOLD, BOSS_LOOT_ORBS, BOSS_LOOT_POOL_START, DAYLIGHT_BLESSING_MULT,
  DUNGEON_ZONES, GEAR_ORB_GOLD_WEIGHT, LIFE_MATERIAL_MAX_STACK, LOOT_ORB_TABLE, MOB_LOOT_ORB_CHANCE,
  MOB_LOOT_POOL_SIZE, PARTY_EXP_BONUS, claimRaidReward, getKstWeekKey, type BossId, type EquipmentItem, applyHuntGain, applyQuestEvent, dismantleItems, emptyHuntGain,
  gainLicenseExp, gearOrbChance, getLifeLicenses, getKstDateKey, getRemainingDaylightBlessingSec, getZoneKillRewards,
  parseQuestState, rollEquipmentDropForZone, trimKillSummary,
  type AutoKillSummary, type CharacterProfile, type HuntPaidMark, type LifeSkillId, type MineDropItem,
} from '@moratorium/shared';
import type { Character, Tx } from './accounts.js';
import { markHuntPaid } from './characters.js';
import type { Database } from './db/client.js';
import { characters, earnedEvents, settlements } from './db/schema.js';

type Event = { kind: 'raid'; at: number; bossId: BossId; drop: EquipmentItem | null } | { kind: 'chat' } | { kind: 'life'; activity: LifeSkillId; drops: MineDropItem[]; lifeExp: number };

/** Only the server's field controller produces these events. A disconnected player collects on the next login. */
export async function earn(db: Database, characterId: string, payload: Event) {
  const id = randomUUID();
  await db.transaction(async tx => {
    const [owner] = await tx.select({ deleted: characters.deletedAt }).from(characters)
      .where(eq(characters.id, characterId)).for('key share');
    if (!owner || owner.deleted) return;
    await tx.insert(earnedEvents).values({ id, characterId, payload });
  });
}

function lifeReward(p: CharacterProfile, event: Extract<Event, { kind: 'life' }>) {
  const lifeMaterials = { ...p.lifeMaterials };
  let enhanceStones = p.enhanceStones ?? 0;
  for (const drop of event.drops) {
    if (drop.kind === 'enhance_stone') enhanceStones += drop.amount;
    else if (drop.materialId) {
      lifeMaterials[drop.materialId] = Math.min(LIFE_MATERIAL_MAX_STACK, (lifeMaterials[drop.materialId] ?? 0) + drop.amount);
    }
  }
  const { licenses } = gainLicenseExp(getLifeLicenses(p), event.activity, event.lifeExp);
  return { ...p, lifeMaterials, enhanceStones, lifeLicenses: licenses };
}

/** Roll from a server-created interval. No kill counts, rolls or item attributes come from the HTTP request. */
function huntReward(p: CharacterProfile, summary: AutoKillSummary, seconds: number, now: number, previousMicros: number) {
  const zone = DUNGEON_ZONES[summary.zoneId];
  const rates = getZoneKillRewards(zone, p.level);
  const gain = emptyHuntGain();
  const left = getRemainingDaylightBlessingSec(p.daylightBlessingSecUsed, p.daylightBlessingDate);
  gain.blessingSec = Math.min(left, seconds);
  let pity = p.bossEpicPityCount ?? 0;
  let index = 0;
  for (const { count, isBoss, size, rewardScale } of summary.buckets) {
    for (let n = 0; n < count; n++) {
      const elapsed = seconds * index++ / (summary.toN - summary.fromN + 1);
      const blessing = elapsed < left ? DAYLIGHT_BLESSING_MULT : 1;
      const scale = rewardScale * blessing;
      gain.kills++;
      gain.exp += Math.round((isBoss ? rates.bossExp : rates.mobExp) * (1 + PARTY_EXP_BONUS[size] / 100) * scale);
      gain.gold += (isBoss ? rates.bossGold : rates.mobGold) * scale;
      if (isBoss) gain.bossKills++;
      else if (Math.random() >= MOB_LOOT_ORB_CHANCE) continue;
      let epic = false;
      for (let orb = 0; orb < (isBoss ? BOSS_LOOT_ORBS : 1); orb++) {
        const force = isBoss && !zone.isStarter && pity >= BOSS_EPIC_PITY_THRESHOLD - 1;
        if (orb === 0 && (force || Math.random() < gearOrbChance(isBoss, rewardScale))) {
          const { item } = rollEquipmentDropForZone(zone.id, isBoss, { forceRarity: force ? 'epic' : undefined });
          item.id = randomUUID();
          gain.light += 8;
          if (p.autoDismantleBelowRare && (item.rarity === 'common' || item.rarity === 'uncommon')) {
            const converted = dismantleItems([item]);
            gain.gold += converted.gold * blessing;
            gain.stones += converted.stones;
          } else {
            gain.items.push(item);
            gain.stones += isBoss ? 2 : 1;
            gain.gold += GEAR_ORB_GOLD_WEIGHT * zone.lootGoldUnit * scale;
            if (item.rarity === 'epic') { epic = true; pity = 0; }
          }
        } else {
          const pool = isBoss ? LOOT_ORB_TABLE.slice(BOSS_LOOT_POOL_START) : LOOT_ORB_TABLE.slice(0, MOB_LOOT_POOL_SIZE);
          const drop = pool[Math.floor(Math.random() * pool.length)];
          gain.gold += drop.goldWeight * zone.lootGoldUnit * scale;
          gain.shards += drop.shards;
          gain.light += drop.light;
          if (Math.random() < 0.4) gain.stones++;
        }
      }
      if (isBoss && !zone.isStarter && !epic) pity++;
    }
  }
  gain.epicPity = pity;
  const micros = previousMicros + Math.round(gain.gold * 1_000_000);
  gain.gold = Math.floor(micros / 1_000_000);
  return { ...applyHuntGain(p, gain, now), gain, remainder: micros % 1_000_000 };
}

/** Caller holds the character lock. Advancing the cursor and deleting events rolls back with payment. */
export async function collectEvents(tx: Tx, c: Character, now: number) {
  const rows = await tx.select().from(earnedEvents).where(eq(earnedEvents.characterId, c.id)).orderBy(earnedEvents.createdAt);
  let quests = parseQuestState(c.profile.quests, now);
  let p: CharacterProfile = { ...c.profile, id: c.id, nickname: c.nickname };
  for (const row of rows) {
    const event = row.payload as Event;
    if (event.kind === 'raid') {
      if (event.drop) p = claimRaidReward(p, event.bossId, event.drop, event.at) ?? p;
      if (getKstWeekKey(event.at) === quests.weeklyKey) quests = applyQuestEvent(quests, 'boss_raid_clear', 1, now);
    } else if (event.kind === 'life') p = lifeReward(p, event);
    else if (event.kind === 'chat' && getKstDateKey(row.createdAt.getTime()) === quests.dailyKey) {
      quests = applyQuestEvent(quests, 'chat', 1, now);
    }
  }
  if (rows.length) await tx.delete(earnedEvents).where(inArray(earnedEvents.id, rows.map(r => r.id)));
  const marks: HuntPaidMark[] = [];
  let kills = 0;
  let huntGoldMicros = c.huntGoldMicros;
  const gain = emptyHuntGain();
  // A checkpoint may contain overlapping or out-of-order ranges. Never advance over a gap.
  const pending = [...(c.activeHunt?.unpaidSummaries ?? [])].sort((a, b) => a.fromN - b.fromN);
  for (const told of pending) {
    const source = 'hunt/' + told.huntId;
    const [old] = await tx.select().from(settlements)
      .where(and(eq(settlements.characterId, c.id), eq(settlements.source, source)));
    const paid = old?.through ?? (c.activeHunt?.huntId === told.huntId ? c.activeHunt.paidKillN : 0);
    const summary = trimKillSummary(told, paid);
    if (!summary) { marks.push({ huntId: told.huntId, n: paid }); continue; }
    if (summary.fromN !== paid + 1) continue;
    const since = old?.createdAt.getTime() ?? c.activeHunt?.startedAt ?? now;
    const end = Math.min(now, c.activeHunt?.endedAt ?? now);
    const reward = huntReward(p, summary, Math.max(0, (end - since) / 1000), now, huntGoldMicros);
    huntGoldMicros = reward.remainder;
    p = reward.profile;
    kills += reward.gain.kills;
    for (const k of ['kills','bossKills','exp','gold','light','stones','shards'] as const) gain[k] += reward.gain[k];
    gain.stones += reward.dismantled.stones;
    gain.gold += reward.dismantled.gold;
    gain.items.push(...reward.gain.items);
    quests = applyQuestEvent(quests, 'dungeon_clear', reward.gain.bossKills, now);
    marks.push({ huntId: summary.huntId, n: summary.toN });
    await tx.insert(settlements).values({ characterId: c.id, source, through: summary.toN })
      .onConflictDoUpdate({ target: [settlements.characterId, settlements.source], set: { through: summary.toN, createdAt: sql`now()` } });
  }
  if (!rows.length && !marks.length) return { profile: c.profile, result: { amount: 0 } };
  if (marks.length) await tx.update(characters).set({ huntGoldMicros, activeHunt: markHuntPaid(c.activeHunt, marks) }).where(eq(characters.id, c.id));
  const { id: _id, nickname: _nickname, ...profile } = p;
  return { profile: { ...profile, quests }, result: { amount: kills, marks, gain } };
}
