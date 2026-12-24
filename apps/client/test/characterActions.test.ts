import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  ATTENDANCE_REWARDS, BAG_MAX_SLOTS, BOSS_ROSTER, DUNGEON_SELECT_LIST, ENHANCE_TABLE, OFFLINE_REWARD_MAX_SEC, QUESTS, RAID_REWARD, SHOP_ITEMS, WELCOME_MAIL,
  addTimeAway, attendanceState, buyLook, buyPotion, calculateOfflineReward, claimAttendance, claimOfflineReward, claimRaidReward, claimWelcomeMail,
  createEmptyGear, createStarterProfile, dismantleItem, dismantleItems, dismantleUpTo, enhanceItem, equipItem, isPreciousGear, payQuest, pendingOfflineReward,
  rollEquipmentDropForZone, sellGear, unequipSlot, zoneDropNames,
  type CharacterProfile, type EquipmentItem, type ItemRarity, type ShopItemDef,
} from '@moratorium/shared';

const KST_NOON = Date.UTC(2026, 11, 24, 3);
const HOUR = 3600_000;
let ids = 0;

const gear = (rarity: ItemRarity = 'common', extra: Partial<EquipmentItem> = {}): EquipmentItem => ({
  ...rollEquipmentDropForZone('zone1_forest', false, { slot: 'weapon', forceRarity: rarity }).item, id: `g${++ids}`, ...extra,
});
const hero = (extra: Partial<CharacterProfile> = {}): CharacterProfile => ({
  ...createStarterProfile({ id: 'x', nickname: 'n', bio: '', classId: 'knight', appearance: {} as CharacterProfile['appearance'] }),
  gold: 10_000, starShards: 100, enhanceStones: 100, inventory: [], equippedGear: createEmptyGear(), ...extra,
});
const allIds = (p: CharacterProfile) => [...(p.inventory ?? []), ...Object.values(p.equippedGear ?? {})].flatMap((g) => (g ? [g.id] : [])).sort();
const full = (n = BAG_MAX_SLOTS) => Array.from({ length: n }, () => gear());

describe('gear', () => {
  it('swaps without losing or copying anything, also on a second click', () => {
    const [a, b] = [gear(), gear()];
    const one = equipItem(hero({ inventory: [a, b] }), a.id)!;
    assert.equal(equipItem(one, a.id), null);
    const two = equipItem(one, b.id)!;
    assert.equal(two.equippedGear!.weapon!.id, b.id);
    assert.deepEqual(allIds(two), [a.id, b.id].sort());
  });
  it('refuses gear above the level and taking off into a full bag', () => {
    const high = gear('common', { levelReq: 20 });
    assert.equal(equipItem(hero({ inventory: [high] }), high.id), null);
    const worn = hero({ equippedGear: { ...createEmptyGear(), weapon: gear() }, inventory: full() });
    assert.equal(unequipSlot(worn, 'weapon'), null);
    assert.equal(unequipSlot(worn, 'head'), null);
    assert.equal(unequipSlot({ ...worn, inventory: [] }, 'weapon')!.inventory!.length, 1);
  });
  it('enhances worn and carried gear at the listed price', () => {
    const item = gear();
    for (const p of [hero({ inventory: [item] }), hero({ equippedGear: { ...createEmptyGear(), weapon: item } })]) {
      const tried = enhanceItem(p, item.id, 0.5);
      assert.ok(typeof tried !== 'string' && tried.success);
      assert.equal(tried.profile.gold, p.gold - ENHANCE_TABLE[0].goldCost);
      assert.equal(tried.profile.enhanceStones, p.enhanceStones! - ENHANCE_TABLE[0].stoneCost);
      const now = [...tried.profile.inventory!, tried.profile.equippedGear!.weapon].filter((g) => g?.id === item.id);
      assert.deepEqual(now.map((g) => g!.enhanceLevel), [1]);
    }
  });
  it('never spends what is not there, and a failure raises the next chance', () => {
    const item = gear('common', { enhanceLevel: 4 });
    const p = hero({ inventory: [item] });
    const failed = enhanceItem(p, item.id, 0.999);
    assert.ok(typeof failed !== 'string' && !failed.success);
    assert.deepEqual([failed.item.enhanceLevel, failed.item.enhanceFailCount], [4, 1]);
    assert.equal(enhanceItem({ ...p, gold: 0 }, item.id, 0), 'cost');
    assert.equal(enhanceItem({ ...p, enhanceStones: 0 }, item.id, 0), 'cost');
    assert.equal(enhanceItem(p, 'gone', 0), 'missing');
    assert.equal(enhanceItem(hero({ inventory: [{ ...item, enhanceLevel: ENHANCE_TABLE.length }] }), item.id, 0), 'max');
  });
  it('pays once for gear that is sold or dismantled', () => {
    const items = [gear('common'), gear('uncommon'), gear('rare'), gear('epic')];
    const p = hero({ inventory: items });
    const less = dismantleUpTo(p, 'uncommon')!;
    assert.deepEqual(less.inventory!.map((i) => i.rarity), ['rare', 'epic']);
    assert.equal(less.gold - p.gold, dismantleItems(items.slice(0, 2)).gold);
    assert.equal(dismantleUpTo(less, 'uncommon'), null);
    assert.equal(dismantleItem(dismantleItem(p, items[3].id)!, items[3].id), null);
    const sold = sellGear(p, items[0].id)!;
    assert.equal(sold.profile.gold, p.gold + sold.netGold);
    assert.equal(sellGear(sold.profile, items[0].id), null);
  });
  it('asks before giving up gear worth keeping', () => {
    assert.deepEqual((['common', 'uncommon', 'rare', 'epic'] as const).map((r) => isPreciousGear(gear(r))), [false, false, true, true]);
    assert.ok(isPreciousGear(gear('common', { enhanceLevel: 1 })));
  });
});

describe('shop', () => {
  it('sells a look once', () => {
    for (const item of SHOP_ITEMS.filter((i: ShopItemDef) => i.category !== 'consumable')) {
      const p = hero({ unlockedOutfits: [], unlockedWeapons: [], unlockedAccessories: [] });
      const bought = buyLook(p, item)!;
      assert.equal(bought.gold, p.gold - item.goldCost);
      assert.equal(buyLook(bought, item), null, item.id);
      assert.equal(buyLook({ ...p, gold: item.goldCost - 1 }, item), null);
    }
  });
  it('sells potions only for enough gold and a whole number', () => {
    const p = hero({ potionStock: {} });
    const bought = buyPotion(p, 'hp_minor', 5)!;
    assert.equal(bought.potionStock!.hp_minor, 5);
    assert.ok(bought.gold < p.gold);
    for (const qty of [0, -1, 1.5, 1e6]) assert.equal(buyPotion(p, 'hp_minor', qty), null);
    assert.equal(buyPotion({ ...p, gold: 0 }, 'hp_minor', 1), null);
  });
});

describe('rewards', () => {
  it('attendance changes days at midnight in Korea', () => {
    const at = (kstHour: number, day = 24) => Date.UTC(2026, 11, day, kstHour - 9);
    const first = claimAttendance(hero({ attendanceDays: 0 }), at(8))!;
    assert.equal(first.gold, 10_000 + ATTENDANCE_REWARDS[0].gold);
    assert.equal(claimAttendance(first, at(10)), null, '09:00 in Korea is not a new day');
    assert.equal(claimAttendance(first, at(23.9)), null);
    assert.ok(claimAttendance(first, at(0, 25)));
  });
  it('attendance starts again after a week', () => {
    let p = hero({ attendanceDays: 0 });
    for (let d = 0; d < 8; d++) p = claimAttendance(p, KST_NOON + d * 24 * HOUR)!;
    assert.equal(p.attendanceDays, 1);
    assert.equal(attendanceState({ ...p, attendanceDays: 7 }, KST_NOON + 20 * 24 * HOUR).daysDone, 0);
  });
  it('time away waits until it is taken, over several visits', () => {
    const p = addTimeAway(addTimeAway(hero(), 2 * 3600), 3600);
    assert.equal(p.offlinePendingSec, 3 * 3600);
    assert.equal(addTimeAway(p, 30), p, 'a quick reload changes nothing');
    assert.equal(addTimeAway(p, 1e9).offlinePendingSec, OFFLINE_REWARD_MAX_SEC);
    const paid = claimOfflineReward(p)!;
    assert.equal(paid.gold - p.gold, calculateOfflineReward(p.level, 3 * 3600).gold);
    assert.equal(pendingOfflineReward(paid), null);
    assert.equal(claimOfflineReward(paid), null);
  });
  it('the welcome gift comes once', () => {
    const p = claimWelcomeMail(hero({ claimedMailIds: [] }))!;
    assert.equal(p.starShards, 100 + WELCOME_MAIL.starShards);
    assert.equal(claimWelcomeMail(p), null);
  });
  it('every quest reward arrives whole', () => {
    for (const { rewards } of QUESTS) {
      const p = hero({ potionStock: {} });
      const paid = payQuest(p, rewards);
      assert.deepEqual(
        [paid.gold - p.gold, paid.residualLight - p.residualLight, paid.starShards - p.starShards, paid.enhanceStones! - p.enhanceStones!],
        [rewards.gold, rewards.light, rewards.shards, rewards.stones],
      );
      for (const potion of rewards.potions ?? []) assert.equal(paid.potionStock![potion.id], potion.qty);
    }
  });
  it('each weekly boss gives its own title, once per week', () => {
    for (const bossId of ['rubric', 'selene'] as const) {
      const paid = claimRaidReward(hero(), bossId, gear(RAID_REWARD.gearRarity), KST_NOON)!;
      assert.equal(paid.title, BOSS_ROSTER[bossId].rewardTitle);
      assert.equal(paid.inventory!.length, 1);
      assert.equal(claimRaidReward(paid, bossId, gear('epic'), KST_NOON + HOUR), null);
      assert.ok(claimRaidReward(paid, bossId, gear('epic'), KST_NOON + 7 * 24 * HOUR));
      assert.ok(claimRaidReward(paid, bossId === 'rubric' ? 'selene' : 'rubric', gear('epic'), KST_NOON));
    }
  });
  it('raid loot is dismantled when the bag is full', () => {
    const drop = gear('epic');
    const p = hero({ inventory: full() });
    const paid = claimRaidReward(p, 'rubric', drop, KST_NOON)!;
    assert.equal(paid.inventory!.length, BAG_MAX_SLOTS);
    assert.equal(paid.gold - p.gold, RAID_REWARD.gold + dismantleItems([drop]).gold);
  });
});

it('the dungeon window lists the gear each dungeon really drops', () => {
  for (const zone of DUNGEON_SELECT_LIST) {
    const [line] = zoneDropNames(zone);
    const { item } = rollEquipmentDropForZone(zone.id, false, { slot: 'head' });
    assert.ok(line.startsWith(item.setName!.replace(' 세트', '')), `${line} / ${item.setName}`);
    assert.equal(line.includes('영웅'), !zone.isStarter);
  }
});
