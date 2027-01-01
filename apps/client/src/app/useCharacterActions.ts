import {
  ADVANCEMENT_META, POTION_DEFS, craftPotion, normalizePotionSettings, findBestGearLoadout, COOKING_RECIPES, foodChange, FOOD_STACK,
  MARKET_FEE_RATE, buyLook, buyPotion, claimAttendance, claimOfflineReward, claimWelcomeMail, dismantleItem, dismantleUpTo, enhanceItem,
  ENHANCE_FAIL_PITY_STEP, equipItem, sellGear, unequipSlot, HUNTING_REFUSAL, type AvatarAppearance, type EquipSlot, type EquipmentItem,
  type ItemRarity, type PotionId, type CraftedPotionId, type PotionSettings, type ShopItemDef, type MealAction, type EnhanceRefusal,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import type { GameCore } from './core';

const ENHANCE_REFUSALS: Record<EnhanceRefusal, string> = {
  missing: '대상 장비를 찾을 수 없습니다.',
  max: '이미 최대 강화입니다!',
  cost: '골드 또는 강화석이 부족합니다.',
};

/**
 * Everything a player does to their character by hand. The rules are pure functions in shared/characterActions.ts;
 * here is whether it is allowed right now, the sound and the message.
 */
export function useCharacterActions({ profile, profileRef, setProfile, act, mayDo, addNotice, reportQuest }: GameCore) {
  const handleBuyItem = (item: ShopItemDef) => {
    if (mayDo('shop') && act((p) => buyLook(p, item))) audioManager.playCoin();
  };

  const handleBuyPotion = (id: PotionId, qty: number) => {
    if (mayDo('shop') && act((p) => buyPotion(p, id, qty))) audioManager.playCoin();
  };

  const handleCraftPotion = (id: CraftedPotionId, qty: number): { ok: boolean; msg: string } => {
    if (!mayDo('craft')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!profile || craftPotion(profile, id, qty) === profile) return { ok: false, msg: '제작할 수 없습니다.' };
    setProfile((prev) => (prev ? craftPotion(prev, id, qty) : prev));
    reportQuest('craft',qty);
    audioManager.play('forge');
    return { ok: true, msg: `「${POTION_DEFS[id].name}」 ×${qty} 제작 완료!` };
  };

  const handleChangePotionSettings = (patch: Partial<PotionSettings>) => {
    if (!mayDo('changeHuntSettings')) return;
    setProfile((prev) =>
      prev ? { ...prev, potionSettings: normalizePotionSettings({ ...prev.potionSettings, ...patch }) } : prev,
    );
  };

  const handleEquipItem = (item: EquipmentItem) => {
    if (!mayDo('equip')) return;
    if (act((p) => equipItem(p, item.id))) audioManager.play('equip');
    else audioManager.play('reject');
  };

  /** Equip the highest combat-power loadout from equipped + bag (pure search in shared/combatPower.ts). null: refused, and already said so. */
  const handleAutoEquip = (): { changed: number; before: number; after: number } | null => {
    if (!mayDo('equip')) return null;
    if (!profile) return { changed: 0, before: 0, after: 0 };
    const r = findBestGearLoadout(profile);
    if (r.changedSlots.length > 0) {
      setProfile((prev) => {
        if (!prev) return prev;
        // Recompute from the latest state so a queued update is never overwritten with stale gear.
        const latest = findBestGearLoadout(prev);
        if (latest.changedSlots.length === 0) return prev;
        return { ...prev, equippedGear: latest.gear, inventory: latest.inventory };
      });
      audioManager.play('equip');
    }
    return { changed: r.changedSlots.length, before: r.powerBefore, after: r.powerAfter };
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    if (!mayDo('equip')) return;
    if (act((p) => unequipSlot(p, slot))) audioManager.play('equip',0.85,0.88);
    else {
      addNotice('가방이 가득 차서 해제할 수 없어요.');
      audioManager.play('reject');
    }
  };

  const handleEnhanceItem = (itemId: string): { ok: boolean; success?: boolean; msg: string } => {
    if (!mayDo('enhance')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!profileRef.current) return { ok: false, msg: ENHANCE_REFUSALS.missing };
    const tried = enhanceItem(profileRef.current, itemId, Math.random());
    if (typeof tried === 'string') return { ok: false, msg: ENHANCE_REFUSALS[tried] };
    setProfile(tried.profile);
    reportQuest('enhance_attempt');
    if (tried.success) {
      audioManager.play('forge');
      return { ok: true, success: true, msg: `✨ 강화 성공! ${tried.item.name} (+${tried.item.enhanceLevel})` };
    }
    audioManager.play('reject');
    return { ok: true, success: false, msg: `강화에 실패했지만 장비는 안전합니다. (다음 시도 성공률 +${ENHANCE_FAIL_PITY_STEP}% 보정 누적)` };
  };

  const handleDismantleItem = (itemId: string) => {
    if (mayDo('dismantle') && act((p) => dismantleItem(p, itemId))) audioManager.play('stone',0.7);
  };

  const handleBulkDismantle = (maxRarity: ItemRarity) => {
    if (mayDo('dismantle') && act((p) => dismantleUpTo(p, maxRarity))) audioManager.play('stone',0.7);
  };

  const handleToggleAutoDismantle = (enabled: boolean) => {
    if (!mayDo('changeHuntSettings')) return;
    setProfile((prev) => (prev ? { ...prev, autoDismantleBelowRare: enabled } : prev));
  };

  const handleSellEquipment = (item: EquipmentItem): { ok: boolean; msg: string } => {
    if (!mayDo('sellGear')) return { ok: false, msg: HUNTING_REFUSAL };
    const sold = profileRef.current && sellGear(profileRef.current, item.id);
    if (!sold) return { ok: false, msg: '이미 가방에 없는 장비입니다.' };
    setProfile(sold.profile);
    audioManager.playCoin();
    return { ok: true, msg: `「${item.name}」 판매 완료! 수수료 ${Math.round(MARKET_FEE_RATE * 100)}% 제외 +${sold.netGold}G 수령.` };
  };

  const handleGatherMaterials = (): { msg: string } => {
    if (!mayDo('gather')) return { msg: HUNTING_REFUSAL };
    const gHerb = 1 + Math.floor(Math.random() * 2);
    const gWheat = 1 + Math.floor(Math.random() * 2);
    const gBerry = Math.random() < 0.65 ? 1 : 0;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            herbs: (prev.herbs ?? 0) + gHerb,
            wheat: (prev.wheat ?? 0) + gWheat,
            starBerries: (prev.starBerries ?? 0) + gBerry,
          }
        : prev,
    );
    audioManager.play('harvest');
    return { msg: `🌿 여명 허브 +${gHerb}, 🌾 황금 밀 +${gWheat}${gBerry ? `, 🫐 별빛 열매 +${gBerry}` : ''} 채집!` };
  };

  const handleMeal = (action: MealAction, id: string, qty: number, replace = false) => {
    if (!mayDo(action === 'eat' ? 'useFood' : action === 'cook' ? 'craft' : 'shop')) return false;
    const now = Date.now();
    if (!profile || !foodChange(profile, action, id, qty, now, replace)) return false;
    setProfile(prev => prev ? foodChange(prev, action, id, qty, now, replace) ?? prev : prev);
    if (action === 'cook') reportQuest('cook');
    if (action === 'buy') audioManager.playCoin();
    else audioManager.playHeal();
    return true;
  };

  const handleCookFood = (id: string) => {
    const rec = COOKING_RECIPES.find(r => r.id === id);
    if (!mayDo('craft')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!rec || !profile) return { ok: false, msg: '레시피를 찾을 수 없습니다.' };
    if ((profile.foodStock?.[id] ?? 0) >= FOOD_STACK) return { ok: false, msg: '요리 보관 한도에 도달했습니다.' };
    return handleMeal('cook', id, 1)
      ? { ok: true, msg: rec.name + ' 1개를 가방에 담았습니다. 소비 탭에서 먹을 수 있어요.' }
      : { ok: false, msg: '채집 재료가 부족합니다.' };
  };

  const handleSaveWardrobe = (
    nextAppearance: AvatarAppearance,
    didDye: boolean,
  ) => {
    if (!mayDo('changeLook')) return;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            appearance: nextAppearance,
          }
        : prev,
    );
    if (didDye) reportQuest('dye');
    audioManager.play('equip');
  };

  const handleClaimAttendance = () => {
    if (!mayDo('claimReward') || !act((p) => claimAttendance(p))) return;
    reportQuest('attendance');
    audioManager.play('reward');
  };

  const handleClaimOfflineReward = () => {
    if (mayDo('claimReward') && act(claimOfflineReward)) audioManager.play('reward');
  };

  const handleClaimWelcomeMail = () => {
    if (mayDo('claimReward') && act(claimWelcomeMail)) audioManager.playCoin();
  };

  const handleAdvanceClass = () => {
    if (!mayDo('advanceClass')) return;
    setProfile((prev) => {
      if (!prev || prev.advancedClass || prev.level < 5) return prev;
      const adv = ADVANCEMENT_META[prev.classId];
      audioManager.playHeal();
      return {
        ...prev,
        advancedClass: adv.name,
        title: adv.title,
      };
    });
  };

  return {
    handleSaveWardrobe,
    handleBuyItem,
    handleBuyPotion,
    handleCraftPotion,
    handleChangePotionSettings,
    handleEquipItem,
    handleAutoEquip,
    handleUnequipSlot,
    handleEnhanceItem,
    handleDismantleItem,
    handleBulkDismantle,
    handleToggleAutoDismantle,
    handleClaimAttendance,
    handleClaimOfflineReward,
    handleClaimWelcomeMail,
    handleAdvanceClass,
    handleSellEquipment,
    handleGatherMaterials,
    handleMeal,
    handleCookFood,
  };
}
