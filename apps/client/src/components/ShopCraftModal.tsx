import React, { useState } from 'react';
import { X, ShoppingBag, Coins, Sparkles, CheckCircle2 } from 'lucide-react';
import type { AccessoryId, CharacterProfile, OutfitId, ShopItemDef, WeaponId } from '@moratorium/shared';
import { SHOP_ITEMS } from '@moratorium/shared';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onBuyItem: (item: ShopItemDef) => void;
}

export const ShopCraftModal: React.FC<Props> = ({ profile, onClose, onBuyItem }) => {
  const [filter, setFilter] = useState<'all' | 'outfit' | 'accessory' | 'weapon' | 'consumable'>('all');

  const isOwned = (item: ShopItemDef) => {
    if (item.category === 'outfit') return profile.unlockedOutfits.includes(item.targetId as OutfitId);
    if (item.category === 'weapon') return profile.unlockedWeapons.includes(item.targetId as WeaponId);
    if (item.category === 'accessory') return profile.unlockedAccessories.includes(item.targetId as AccessoryId);
    return false;
  };

  const filtered = SHOP_ITEMS.filter((i) => filter === 'all' || i.category === filter);

  return (
    <div className="fixed inset-0 z-50 bg-[#141A2E]/65 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="fantasy-panel w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DFC79A] bg-[#F6EEDC]/80">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#C9963B]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#2A231D]">상점 &amp; 의상 제작 공방</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF8] border border-[#C9963B] text-xs font-extrabold text-[#8B6420]">
              <Coins className="w-3.5 h-3.5 text-[#D49A35]" />
              {profile.gold.toLocaleString()} G
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E2944] border border-[#C9963B] text-xs font-extrabold text-[#F3D17A]">
              <Sparkles className="w-3.5 h-3.5" />
              별빛 조각 {profile.starShards}개
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer">
              <X className="w-5 h-5 text-[#5C4E3E]" />
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="px-5 pt-3 pb-2 flex flex-wrap gap-1.5 border-b border-[#EFE3CA]">
          {[
            { id: 'all', label: '전체' },
            { id: 'outfit', label: '의상 제작' },
            { id: 'accessory', label: '헤일로 · 장식' },
            { id: 'weapon', label: '무기' },
            { id: 'consumable', label: '회복 물약' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setFilter(c.id as typeof filter)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                filter === c.id ? 'bg-[#1E2944] text-[#F3D17A]' : 'bg-[#F3EAD8] text-[#5C4E3E]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto">
          {filtered.map((item) => {
            const owned = isOwned(item);
            const canAfford = profile.gold >= item.goldCost && profile.starShards >= item.shardCost;
            return (
              <div
                key={item.id}
                className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-4 flex flex-col justify-between gap-3 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm text-[#2A231D] flex items-center gap-1.5">
                      {item.name}
                      {item.badge && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#C94A5A] text-white font-bold">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {owned && (
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> 보유중
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6E6254] mt-1 leading-relaxed">{item.description}</p>
                  {(item.atkBonus || item.defBonus || item.hpBonus) && (
                    <div className="flex gap-2 mt-2 text-[11px] font-bold text-[#2A4B9B]">
                      {item.atkBonus && <span>공격력 +{item.atkBonus}</span>}
                      {item.hpBonus && <span>체력 +{item.hpBonus}</span>}
                      {item.defBonus && <span>방어력 +{item.defBonus}</span>}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F0E4CC]">
                  <div className="flex items-center gap-2 text-xs font-extrabold">
                    <span className={profile.gold >= item.goldCost ? 'text-[#8B6420]' : 'text-rose-600'}>
                      {item.goldCost} G
                    </span>
                    {item.shardCost > 0 && (
                      <span className={profile.starShards >= item.shardCost ? 'text-[#2A4B9B]' : 'text-rose-600'}>
                        + 별빛 조각 {item.shardCost}
                      </span>
                    )}
                  </div>

                  <button
                    disabled={owned || !canAfford}
                    onClick={() => onBuyItem(item)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      owned
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : canAfford
                          ? 'fantasy-btn-gold'
                          : 'bg-[#E8DFCE] text-[#9A8E7E] cursor-not-allowed'
                    }`}
                  >
                    {owned ? '보유 완료' : item.shardCost > 0 ? '제작 & 착용' : '구매'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
