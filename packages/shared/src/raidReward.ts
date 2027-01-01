import { getRemainingDaylightBlessingSec, getZoneKillRewards, gearOrbChance, rollEquipmentDropForLevel, rollEquipmentDropForZone, BOSS_EPIC_PITY_THRESHOLD, BOSS_LOOT_ORBS, BOSS_LOOT_POOL_START, DAYLIGHT_BLESSING_MULT, DUNGEON_ZONES, GEAR_ORB_GOLD_WEIGHT, LOOT_ORB_TABLE, MOB_LOOT_ORB_CHANCE, MOB_LOOT_POOL_SIZE, dismantleItems } from './gameData.js';
import { RAID_REWARD, claimRaidReward } from './characterActions.js';
import { PARTY_EXP_BONUS, type PartySize } from './dungeonWorld.js';
import { RAID_STAGES, RAID_ZONE_ID } from './forestRaid.js';
import { applyHuntGain, emptyHuntGain, type HuntGain } from './huntGain.js';
import { addPaidMark, paidUpTo } from './partyWire.js';
import { canClaimWeeklyReward } from './quests.js';
import type { CharacterProfile, EquipmentItem } from './types.js';

/**
 * What clearing 수동 던전 brings (docs/41-forest-raid.md): the kills by the very rules of the automatic dungeon in that
 * zone, all at once at the end, and once a week what the weekly boss paid before it was put away.
 */

export const RAID_KILLS = RAID_STAGES.reduce((n, stage) => n + stage.spawns.length, 0);

/** As shown on the result. */
export interface RaidReward {
  exp: number;
  gold: number;
  shards: number;
  stones: number;
  light: number;
  kills: number;
  items: EquipmentItem[];
  /** how many of `items`, the last ones, no longer fit and became gold and stones, already in the sums */
  dismantled: number;
  /** this week's was in it */
  weekly: boolean;
}

/** The loot of every enemy of the trail. `sec`: how long it took, which uses up the day's blessing. */
function rollKills(p: CharacterProfile, size: PartySize, sec: number): HuntGain {
  const zone = DUNGEON_ZONES[RAID_ZONE_ID];
  const per = getZoneKillRewards(zone, p.level);
  const gain = emptyHuntGain();
  const blessingLeft = getRemainingDaylightBlessingSec(p.daylightBlessingSecUsed, p.daylightBlessingDate);
  // it counts for as much of the run as was left of it
  gain.blessingSec = Math.min(blessingLeft, Math.max(1, Math.round(sec)));
  const blessing = 1 + (DAYLIGHT_BLESSING_MULT - 1) * (gain.blessingSec / Math.max(1, Math.round(sec)));
  let gold = 0;

  const loot = (isBoss: boolean, mayBeGear: boolean, forceEpic = false) => {
    if (!forceEpic && !(mayBeGear && Math.random() < gearOrbChance(isBoss, 1))) {
      const pool = isBoss ? LOOT_ORB_TABLE.slice(BOSS_LOOT_POOL_START) : LOOT_ORB_TABLE.slice(0, MOB_LOOT_POOL_SIZE);
      const orb = pool[Math.floor(Math.random() * pool.length)];
      gold += orb.goldWeight * zone.lootGoldUnit * blessing;
      gain.shards += orb.shards;
      gain.light += orb.light;
      gain.stones += Math.random() < 0.4 ? 1 : 0;
      return;
    }
    const { item } = rollEquipmentDropForZone(zone.id, isBoss, { forceRarity: forceEpic ? 'epic' : undefined });
    gain.light += 8;
    if (p.autoDismantleBelowRare && (item.rarity === 'common' || item.rarity === 'uncommon')) {
      const got = dismantleItems([item]);
      gold += got.gold * blessing;
      gain.stones += got.stones;
      return;
    }
    gold += GEAR_ORB_GOLD_WEIGHT * zone.lootGoldUnit * blessing;
    gain.stones += isBoss ? 2 : 1;
    gain.items.push(item);
  };

  for (const [kind] of RAID_STAGES.flatMap((stage) => stage.spawns)) {
    const isBoss = kind === 'boar';
    gain.exp += Math.round((isBoss ? per.bossExp : per.mobExp) * (1 + PARTY_EXP_BONUS[size] / 100) * blessing);
    gold += (isBoss ? per.bossGold : per.mobGold) * blessing;
    gain.kills += 1;
    if (!isBoss) {
      if (Math.random() < MOB_LOOT_ORB_CHANCE) loot(false, true);
      continue;
    }
    gain.bossKills += 1;
    const pity = Math.max(0, Math.floor(p.bossEpicPityCount ?? 0));
    for (let i = 0; i < BOSS_LOOT_ORBS; i++) loot(true, i === 0, i === 0 && !zone.isStarter && pity >= BOSS_EPIC_PITY_THRESHOLD - 1);
    if (!zone.isStarter) gain.epicPity = gain.items.some((it) => it.rarity === 'epic') ? 0 : pity + 1;
  }
  gain.gold = Math.floor(gold + 1e-6);
  return gain;
}

/** Adds the reward of the run `runId` to a character, once: null when that was done before. */
export function payRaidReward(p: CharacterProfile, runId: string, size: PartySize, sec: number, now = Date.now()): { profile: CharacterProfile; reward: RaidReward } | null {
  if (paidUpTo(p.huntPaid, runId) > 0) return null;
  const gain = rollKills(p, size, sec);
  const before = p.inventory?.length ?? 0;
  const { profile: grown, dismantled } = applyHuntGain(p, gain, now);
  const kept = (grown.inventory?.length ?? 0) - before;
  const reward: RaidReward = {
    exp: gain.exp, gold: gain.gold + dismantled.gold, shards: gain.shards, stones: gain.stones + dismantled.stones, light: gain.light,
    kills: gain.kills, items: gain.items, dismantled: gain.items.length - kept, weekly: false,
  };
  let profile: CharacterProfile = { ...grown, huntPaid: addPaidMark(p.huntPaid, runId, 1) };
  if (canClaimWeeklyReward(profile.raidRewardWeeks?.forest, now)) {
    const drop = rollEquipmentDropForLevel(Math.max(1, profile.level), true, { forceRarity: RAID_REWARD.gearRarity });
    const bag = profile.inventory?.length ?? 0;
    const paid = claimRaidReward(profile, 'forest', drop, now)!;
    const fits = (paid.inventory?.length ?? 0) > bag;
    reward.weekly = true;
    reward.exp += RAID_REWARD.exp;
    reward.gold += paid.gold - profile.gold;
    reward.shards += RAID_REWARD.starShards;
    reward.stones += (paid.enhanceStones ?? 0) - (profile.enhanceStones ?? 0);
    // what was dismantled stays at the end of the list
    if (fits) reward.items = [drop, ...reward.items];
    else {
      reward.items = [...reward.items, drop];
      reward.dismantled += 1;
    }
    profile = paid;
  }
  return { profile, reward };
}
