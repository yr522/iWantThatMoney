/**
 * What a player can do with their character outside of a fight: gear, shop, daily and one-time rewards.
 * Every function is pure. It returns the changed character, or null when the action is not possible, so a second click or
 * an outdated window can never charge, pay or copy anything twice.
 */
import { applyCosmetic, LEGACY_ACCESSORY_SLOT } from './cosmetics.js';
import {
  ATTENDANCE_REWARDS, BAG_MAX_SLOTS, BOSS_ROSTER, ENHANCE_TABLE, GEAR_SET_BY_ZONE, OFFLINE_REWARD_MAX_SEC, OFFLINE_REWARD_MIN_SEC, RARITY_META,
  WELCOME_MAIL, applyExpGain, appraiseMarketPrice, calculateOfflineReward, computeMarketNetGold, createEmptyGear, dismantleItems,
  getEffectiveEnhanceSuccessRate, getKstDateKey,
} from './gameData.js';
import { POTION_DEFS, POTION_MAX_STACK, adjustPotionStock, getPotionCount, type PotionId } from './potions.js';
import { canClaimWeeklyReward, getKstWeekKey, type QuestRewards } from './quests.js';
import {
  EQUIP_SLOTS, type AccessoryId, type BossId, type CharacterProfile, type DungeonZoneDef, type EquipSlot, type EquipmentItem, type ItemRarity,
  type OutfitId, type ShopItemDef, type WeaponId,
} from './types.js';

type Changed = CharacterProfile | null;

const RARITY_ORDER: readonly ItemRarity[] = ['common', 'uncommon', 'rare', 'epic'];
const isAtMost = (rarity: ItemRarity, max: ItemRarity) => RARITY_ORDER.indexOf(rarity) <= RARITY_ORDER.indexOf(max);
const gearOf = (p: CharacterProfile) => ({ ...createEmptyGear(), ...p.equippedGear });
const inBag = (p: CharacterProfile, itemId: string) => (p.inventory ?? []).find((i) => i.id === itemId);

// ---------- gear ----------

/** Puts on an item from the bag; what was worn there goes into the bag. */
export function equipItem(p: CharacterProfile, itemId: string): Changed {
  const item = inBag(p, itemId);
  if (!item || p.level < (item.levelReq ?? 1)) return null;
  const gear = gearOf(p);
  const old = gear[item.slot];
  const inventory = p.inventory!.filter((i) => i.id !== itemId);
  if (old) inventory.push(old);
  return { ...p, equippedGear: { ...gear, [item.slot]: item }, inventory };
}

/** Null also when the bag has no room for it. */
export function unequipSlot(p: CharacterProfile, slot: EquipSlot): Changed {
  const gear = gearOf(p);
  const item = gear[slot];
  const bag = p.inventory ?? [];
  if (!item || bag.length >= BAG_MAX_SLOTS) return null;
  return { ...p, equippedGear: { ...gear, [slot]: null }, inventory: [...bag, item] };
}

export type EnhanceRefusal = 'missing' | 'max' | 'cost';

/** One enhancement attempt. `roll` is a random number from 0 up to 1. */
export function enhanceItem(p: CharacterProfile, itemId: string, roll: number): { profile: CharacterProfile; item: EquipmentItem; success: boolean } | EnhanceRefusal {
  const gear = gearOf(p);
  const wornIn = EQUIP_SLOTS.find((s) => gear[s]?.id === itemId);
  const item = wornIn ? gear[wornIn] : inBag(p, itemId);
  if (!item) return 'missing';
  const next = ENHANCE_TABLE.find((r) => r.level === item.enhanceLevel + 1);
  if (!next) return 'max';
  if (p.gold < next.goldCost || (p.enhanceStones ?? 0) < next.stoneCost) return 'cost';

  const fails = item.enhanceFailCount ?? 0;
  const success = roll * 100 < getEffectiveEnhanceSuccessRate(next.successRate, fails);
  const tried: EquipmentItem = success
    ? { ...item, enhanceLevel: item.enhanceLevel + 1, enhanceFailCount: 0 }
    : { ...item, enhanceFailCount: fails + 1 };
  return {
    success,
    item: tried,
    profile: {
      ...p,
      gold: p.gold - next.goldCost,
      enhanceStones: (p.enhanceStones ?? 0) - next.stoneCost,
      ...(wornIn
        ? { equippedGear: { ...gear, [wornIn]: tried } }
        : { inventory: p.inventory!.map((i) => (i.id === itemId ? tried : i)) }),
    },
  };
}

function dismantleWhere(p: CharacterProfile, chosen: (item: EquipmentItem) => boolean): Changed {
  const gone = (p.inventory ?? []).filter(chosen);
  if (!gone.length) return null;
  const got = dismantleItems(gone);
  return {
    ...p,
    gold: p.gold + got.gold,
    enhanceStones: (p.enhanceStones ?? 0) + got.stones,
    inventory: p.inventory!.filter((i) => !chosen(i)),
  };
}

export const dismantleItem = (p: CharacterProfile, itemId: string): Changed => dismantleWhere(p, (i) => i.id === itemId);
/** Everything in the bag up to this rarity. */
export const dismantleUpTo = (p: CharacterProfile, max: ItemRarity): Changed => dismantleWhere(p, (i) => isAtMost(i.rarity, max));

/** Losing this one by a single misclick would hurt: ask before selling or dismantling it. */
export const isPreciousGear = (item: EquipmentItem): boolean => item.enhanceLevel > 0 || !isAtMost(item.rarity, 'uncommon');

/** Sells at the appraised price minus the fee. */
export function sellGear(p: CharacterProfile, itemId: string): { profile: CharacterProfile; item: EquipmentItem; netGold: number } | null {
  const item = inBag(p, itemId);
  if (!item) return null;
  const { netGold } = computeMarketNetGold(appraiseMarketPrice(item));
  return { item, netGold, profile: { ...p, gold: p.gold + netGold, inventory: p.inventory!.filter((i) => i.id !== itemId) } };
}

// ---------- shop ----------

/** Buys a look and puts it on. Null when it cannot be paid or is owned already. */
export function buyLook(p: CharacterProfile, item: ShopItemDef): Changed {
  if (p.gold < item.goldCost || p.starShards < item.shardCost) return null;
  const paid = { ...p, gold: p.gold - item.goldCost, starShards: p.starShards - item.shardCost };
  if (item.category === 'outfit') {
    const id = item.targetId as OutfitId;
    if (p.unlockedOutfits.includes(id)) return null;
    return { ...paid, unlockedOutfits: [...p.unlockedOutfits, id], appearance: applyCosmetic(p.appearance, 'top', id) };
  }
  if (item.category === 'weapon') {
    const id = item.targetId as WeaponId;
    if (p.unlockedWeapons.includes(id)) return null;
    return { ...paid, unlockedWeapons: [...p.unlockedWeapons, id], appearance: applyCosmetic(p.appearance, 'weapon', id) };
  }
  if (item.category === 'accessory') {
    const id = item.targetId as AccessoryId;
    if (p.unlockedAccessories.includes(id)) return null;
    const slot = LEGACY_ACCESSORY_SLOT[id];
    return { ...paid, unlockedAccessories: [...p.unlockedAccessories, id], appearance: slot ? applyCosmetic(p.appearance, slot, id) : p.appearance };
  }
  return null;
}

export function buyPotion(p: CharacterProfile, id: PotionId, qty: number): Changed {
  const def = POTION_DEFS[id];
  if (!Number.isInteger(qty) || qty < 1 || def.source !== 'shop' || p.level < def.minLevel) return null;
  const cost = def.price * qty;
  if (getPotionCount(p.potionStock, id) + qty > POTION_MAX_STACK || p.gold < cost) return null;
  return { ...adjustPotionStock(p, id, qty), gold: p.gold - cost };
}

// ---------- rewards ----------

export function attendanceState(p: CharacterProfile, now = Date.now()) {
  const claimedToday = p.lastAttendanceDate === getKstDateKey(now);
  const claimedDays = p.attendanceDays ?? 0;
  // After day 7 the cycle restarts, so an unclaimed day shows a fresh board
  const daysDone = !claimedToday && claimedDays >= 7 ? 0 : Math.min(claimedDays, 7);
  return { claimedToday, daysDone, claimable: !claimedToday };
}

/** Once per day in Korea, like every other daily reset. */
export function claimAttendance(p: CharacterProfile, now = Date.now()): Changed {
  if (!attendanceState(p, now).claimable) return null;
  const day = ((p.attendanceDays ?? 0) % 7) + 1;
  const reward = ATTENDANCE_REWARDS[day - 1];
  return {
    ...(reward.potions ? adjustPotionStock(p, 'hp_minor', reward.potions) : p),
    attendanceDays: day,
    lastAttendanceDate: getKstDateKey(now),
    gold: p.gold + reward.gold,
    enhanceStones: (p.enhanceStones ?? 0) + reward.stones,
    starShards: p.starShards + reward.shards,
  };
}

/** Adds the rewards of a quest that was just marked as claimed. */
export function payQuest(p: CharacterProfile, rewards: QuestRewards): CharacterProfile {
  const paid: CharacterProfile = {
    ...p,
    gold: p.gold + rewards.gold,
    residualLight: p.residualLight + rewards.light,
    starShards: p.starShards + rewards.shards,
    enhanceStones: (p.enhanceStones ?? 0) + rewards.stones,
  };
  return (rewards.potions ?? []).reduce((next, potion) => adjustPotionStock(next, potion.id, potion.qty), paid);
}

export function claimWelcomeMail(p: CharacterProfile): Changed {
  if (p.claimedMailIds?.includes(WELCOME_MAIL.id)) return null;
  return { ...p, starShards: p.starShards + WELCOME_MAIL.starShards, claimedMailIds: [...(p.claimedMailIds ?? []), WELCOME_MAIL.id] };
}

/**
 * Remembers time spent away until its reward is taken. It belongs to the character: a visit that never opens the mailbox
 * must not cost it. Never grows beyond what one reward can pay.
 */
export function addTimeAway(p: CharacterProfile, sec: number): CharacterProfile {
  const before = p.offlinePendingSec ?? 0;
  const total = Math.min(OFFLINE_REWARD_MAX_SEC, before + (sec >= OFFLINE_REWARD_MIN_SEC ? Math.floor(sec) : 0));
  return total === before ? p : { ...p, offlinePendingSec: total };
}

/** What waits in the mailbox for the time away, or null when there is none. */
export function pendingOfflineReward(p: CharacterProfile): ReturnType<typeof calculateOfflineReward> | null {
  const sec = p.offlinePendingSec ?? 0;
  return sec >= OFFLINE_REWARD_MIN_SEC ? calculateOfflineReward(p.level, sec) : null;
}

export function claimOfflineReward(p: CharacterProfile): Changed {
  const reward = pendingOfflineReward(p);
  if (!reward) return null;
  const { level, exp, maxExp, honorPoints } = applyExpGain(p.level, p.exp, reward.exp, p.honorPoints);
  return {
    ...p, level, exp, maxExp, honorPoints,
    offlinePendingSec: 0,
    gold: p.gold + reward.gold,
    enhanceStones: (p.enhanceStones ?? 0) + reward.enhanceStones,
  };
}

/** Boss loot (weekly boss, every clear of 수동 던전) besides the piece of gear. Shown before the fight and paid after it. */
export const RAID_REWARD = { gold: 500, exp: 240, starShards: 6, enhanceStones: 10, gearRarity: 'epic' } as const;

/** Once per boss per week; 수동 던전 (`forest`) gives it on every clear, and no title. With a full bag the gear is dismantled. */
export function claimRaidReward(p: CharacterProfile, bossId: BossId | 'forest', drop: EquipmentItem, now = Date.now()): Changed {
  if (bossId !== 'forest' && !canClaimWeeklyReward(p.raidRewardWeeks?.[bossId], now)) return null;
  const { level, exp, maxExp, honorPoints } = applyExpGain(p.level, p.exp, RAID_REWARD.exp, p.honorPoints);
  const bag = p.inventory ?? [];
  const fits = bag.length < BAG_MAX_SLOTS;
  const overflow = fits ? { gold: 0, stones: 0 } : dismantleItems([drop]);
  return {
    ...p, level, exp, maxExp, honorPoints,
    ...(bossId !== 'forest' && {
      title: BOSS_ROSTER[bossId].rewardTitle,
      raidRewardWeeks: { ...p.raidRewardWeeks, [bossId]: getKstWeekKey(now) },
    }),
    gold: p.gold + RAID_REWARD.gold + overflow.gold,
    starShards: p.starShards + RAID_REWARD.starShards,
    enhanceStones: (p.enhanceStones ?? 0) + RAID_REWARD.enhanceStones + overflow.stones,
    inventory: fits ? [...bag, drop] : bag,
  };
}

// ---------- what a dungeon drops ----------

/** Lines for the dungeon window, made from the drop rules themselves so they cannot promise something else. */
export function zoneDropNames(zone: DungeonZoneDef): string[] {
  const set = GEAR_SET_BY_ZONE[zone.id];
  const rarity = set.fixedRarity ? RARITY_META[set.fixedRarity].label : `${RARITY_META.common.label}~${RARITY_META.epic.label}`;
  return [`${set.name.replace(/ 세트$/, '')} 장비 (${rarity})`, '별빛 조각', '강화석'];
}
