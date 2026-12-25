import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BAG_MAX_SLOTS, COOKING_RECIPES, FOOD_STACK, POTION_DEFS, POTION_MAX_STACK, createStarterProfile, isAllowedWhileHunting, mergeClaimedMail,
  type EquipmentItem, type Letter, type Parcel,
} from '@moratorium/shared';

function makeGear(id: string, enhanceLevel = 0): EquipmentItem {
  return {
    id,
    name: `테스트 검 ${id}`,
    slot: 'weapon',
    rarity: 'common',
    levelReq: 1,
    atkBonus: 5,
    defBonus: 0,
    hpBonus: 0,
    enhanceLevel,
  };
}

describe('hunt policy and mail claim merge', () => {
  it('allows reward claims and mail claims during combat while keeping sendMail, farm, and equip blocked', () => {
    assert.equal(isAllowedWhileHunting('claimReward'), true);
    assert.equal(isAllowedWhileHunting('claimMail'), true);
    assert.equal(isAllowedWhileHunting('sendMail'), false);
    assert.equal(isAllowedWhileHunting('farm'), false);
    assert.equal(isAllowedWhileHunting('equip'), false);
  });

  it('preserves concurrent hunt progress while merging claimed resources, food, potions, and gear', () => {
    const serverProfile = createStarterProfile({ id: 'p1', nickname: '테스터', bio: '', classId: 'mage' });
    const midDrop = makeGear('hunt_drop_1');
    const live = {
      ...serverProfile,
      gold: serverProfile.gold + 1500,
      exp: serverProfile.exp + 420,
      level: serverProfile.level + 1,
      huntPaid: [{ huntId: 'h1', n: 12 }],
      potionStock: { ...serverProfile.potionStock, hp_minor: 3 },
      inventory: [midDrop],
    };
    const foodId = COOKING_RECIPES[0].id;
    const mailGear = makeGear('mail_gear_1', 2);
    const items: Parcel[] = [
      { key: 'enhanceStones', name: '강화석', qty: 5 },
      { key: 'starShards', name: '별조각', qty: 3 },
      { key: 'hp_minor', name: '하급 체력 물약', qty: 4 },
      { key: foodId, name: COOKING_RECIPES[0].name, qty: 2 },
      { key: 'gear/mail_gear_1', name: '테스트 검 +2', qty: 1, gear: mailGear },
    ];
    const letters: Letter[] = [
      { id: 'l1', from: '친구', to: '테스터', title: '선물', body: '힘내', paper: 'plain', items, at: 1, claimed: true },
    ];

    const merged = mergeClaimedMail(live, serverProfile, letters, items, true);
    assert.equal(merged.gold, live.gold);
    assert.equal(merged.exp, live.exp);
    assert.equal(merged.level, live.level);
    assert.deepEqual(merged.huntPaid, live.huntPaid);
    assert.equal(merged.enhanceStones, (live.enhanceStones ?? 0) + 5);
    assert.equal(merged.starShards, live.starShards + 3);
    assert.equal(merged.potionStock?.hp_minor, 7);
    assert.equal(merged.foodStock?.[foodId], 2);
    assert.deepEqual(merged.inventory?.map((g) => g.id), ['hunt_drop_1', 'mail_gear_1']);
    assert.equal(merged.letters?.length, 1);
  });

  it('dismantles excess mid-request hunt drops into gold and stones when mail gear hits bag limit', () => {
    const serverBag = Array.from({ length: BAG_MAX_SLOTS - 1 }, (_, i) => makeGear(`srv_${i}`));
    const serverProfile = { ...createStarterProfile({ id: 'p1', nickname: '테스터', bio: '', classId: 'mage' }), inventory: serverBag };
    const midDrop = makeGear('mid_drop');
    const live = { ...serverProfile, inventory: [...serverBag, midDrop] };
    assert.equal(live.inventory.length, BAG_MAX_SLOTS);

    const mailGear = makeGear('mail_gear_overflow');
    const items: Parcel[] = [{ key: 'gear/mail_gear_overflow', name: '우편 검', qty: 1, gear: mailGear }];
    const merged = mergeClaimedMail(live, serverProfile, [], items, true);

    assert.equal(merged.inventory?.length, BAG_MAX_SLOTS);
    assert.ok(merged.inventory?.some((g) => g.id === 'mail_gear_overflow'));
    assert.ok(!merged.inventory?.some((g) => g.id === 'mid_drop'));
    assert.ok(merged.gold > live.gold);
    assert.ok((merged.enhanceStones ?? 0) >= (live.enhanceStones ?? 0));
  });

  it('refreshes letters without duplicating items when applied is false, and clamps potion/food stacks', () => {
    const base = createStarterProfile({ id: 'p1', nickname: '테스터', bio: '', classId: 'mage' });
    const foodId = COOKING_RECIPES[0].id;
    const live = {
      ...base,
      gold: 9999,
      potionStock: { hp_minor: POTION_MAX_STACK - 1 },
      foodStock: { [foodId]: FOOD_STACK - 1 },
    };
    const items: Parcel[] = [
      { key: 'enhanceStones', name: '강화석', qty: 10 },
      { key: 'hp_minor', name: '하급 체력 물약', qty: 5 },
      { key: foodId, name: COOKING_RECIPES[0].name, qty: 5 },
    ];
    const letters: Letter[] = [
      { id: 'l1', from: '친구', to: '테스터', title: '선물', body: '힘내', paper: 'plain', items, at: 1, claimed: true },
    ];

    const noop = mergeClaimedMail(live, base, letters, items, false);
    assert.equal(noop.gold, 9999);
    assert.equal(noop.enhanceStones ?? 0, base.enhanceStones ?? 0);
    assert.equal(noop.letters?.length, 1);

    const clamped = mergeClaimedMail(live, base, letters, items, true);
    assert.equal(clamped.potionStock?.hp_minor, POTION_MAX_STACK);
    assert.equal(clamped.foodStock?.[foodId], FOOD_STACK);
    // Overflow of 4 hp_minor potions from concurrent auto-buy is refunded at shop price.
    assert.equal(clamped.gold, live.gold + 4 * POTION_DEFS.hp_minor.price);
  });
});
