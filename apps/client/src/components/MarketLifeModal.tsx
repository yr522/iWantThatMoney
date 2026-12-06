import React, { useState } from 'react';
import { X, Store, Leaf, UtensilsCrossed, Coins, Sparkles, Tag, Check } from 'lucide-react';
import type { CharacterProfile, EquipmentItem, MarketListing } from '@moratorium/shared';
import { COOKING_RECIPES, MARKET_FEE_RATE, RARITY_META } from '@moratorium/shared';

interface Props {
  profile: CharacterProfile;
  listings: MarketListing[];
  onClose: () => void;
  onBuyListing: (listingId: string) => { ok: boolean; msg: string };
  onSellEquipment: (item: EquipmentItem, price: number) => { ok: boolean; msg: string };
  onGather: () => { msg: string };
  onCookFood: (recipeId: string) => { ok: boolean; msg: string };
}

export const MarketLifeModal: React.FC<Props> = ({
  profile,
  listings,
  onClose,
  onBuyListing,
  onSellEquipment,
  onGather,
  onCookFood,
}) => {
  const [tab, setTab] = useState<'market' | 'life'>('market');
  const [sellPrice, setSellPrice] = useState(180);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  const inventory = profile.inventory ?? [];
  const herbs = profile.herbs ?? 0;
  const wheat = profile.wheat ?? 0;
  const berries = profile.starBerries ?? 0;
  const activeBuff = profile.activeBuff && profile.activeBuff.expiresAt > Date.now() ? profile.activeBuff : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-5">
      <div className="fantasy-panel w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b-2 border-[#C9963B]/50 bg-[#F3E6CC]">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#8B6420]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#241C15]">유저 거래소 &amp; 생활 채집·요리</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="rpg-frame-dark px-2.5 py-1 text-xs font-black text-[#FFE07A] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#FACC15]" /> {profile.gold.toLocaleString()}G
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-black/10 cursor-pointer">
              <X className="w-5 h-5 text-[#4A3D2F]" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3 pb-2 flex gap-2 border-b border-[#E5D4B3]">
          <button
            onClick={() => setTab('market')}
            className={`px-3.5 py-1.5 rounded-[4px] text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              tab === 'market' ? 'bg-[#1E2944] text-[#FFE07A]' : 'bg-[#EFE2C6] text-[#4A3D2F]'
            }`}
          >
            <Store className="w-3.5 h-3.5" /> 유저 거래소 (수수료 7%)
          </button>
          <button
            onClick={() => setTab('life')}
            className={`px-3.5 py-1.5 rounded-[4px] text-xs font-black flex items-center gap-1.5 cursor-pointer ${
              tab === 'life' ? 'bg-[#1E2944] text-[#FFE07A]' : 'bg-[#EFE2C6] text-[#4A3D2F]'
            }`}
          >
            <UtensilsCrossed className="w-3.5 h-3.5" /> 생활 채집 &amp; 전투 버프 요리
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {toast && (
            <div
              className={`px-3 py-2 rounded text-xs font-black border flex items-center gap-1.5 ${
                toast.ok ? 'bg-emerald-50 border-emerald-400 text-emerald-900' : 'bg-rose-50 border-rose-400 text-rose-900'
              }`}
            >
              <Check className="w-4 h-4" /> {toast.text}
            </div>
          )}

          {/* TAB 1: EXCHANGE MARKET */}
          {tab === 'market' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Listings */}
              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-black text-[#8B6420]">등록된 거래소 매물 ({listings.length})</div>
                {listings.map((l) => {
                  const canAfford = profile.gold >= l.price;
                  const rarityColor = l.equipment ? RARITY_META[l.equipment.rarity].color : '#FFE07A';
                  return (
                    <div
                      key={l.id}
                      className="rpg-frame-dark p-3 text-white flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black truncate" style={{ color: rarityColor }}>
                          {l.itemName}
                        </div>
                        <div className="text-[11px] text-[#CBD8F5]">
                          판매자: {l.sellerName}
                          {l.equipment && ` · 공격+${l.equipment.atk} 방어+${l.equipment.def} 체력+${l.equipment.hp}`}
                        </div>
                      </div>
                      <button
                        disabled={!canAfford}
                        onClick={() => {
                          const res = onBuyListing(l.id);
                          setToast({ text: res.msg, ok: res.ok });
                        }}
                        className={`px-3 py-1.5 text-xs shrink-0 cursor-pointer ${
                          canAfford ? 'fantasy-btn-gold' : 'bg-white/10 text-white/40 rounded cursor-not-allowed'
                        }`}
                      >
                        {l.price.toLocaleString()}G 구매
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Sell from Bag (7% Fee Sink) */}
              <div className="lg:col-span-5 bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3.5 space-y-2.5">
                <div className="text-xs font-black text-[#1E2944] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#C9963B]" /> 내 가방 장비 즉시 판매 (수수료 {Math.round(MARKET_FEE_RATE * 100)}%)
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#6E6254]">판매 희망가</span>
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    step={10}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(Math.max(50, Math.min(5000, Number(e.target.value) || 100)))}
                    className="w-24 px-2 py-1 rounded border border-[#C7B08A] text-right font-black"
                  />
                </div>
                <div className="text-[11px] text-[#6E6254]">
                  정산 수령액: <strong className="text-[#8B6420]">{Math.floor(sellPrice * (1 - MARKET_FEE_RATE))}G</strong> (수수료{' '}
                  {Math.ceil(sellPrice * MARKET_FEE_RATE)}G 소각)
                </div>

                <div className="space-y-1.5 max-h-52 overflow-y-auto pt-1">
                  {inventory.length === 0 ? (
                    <div className="text-xs text-[#9A8E7E] py-4 text-center">판매할 가방 장비가 없습니다.</div>
                  ) : (
                    inventory.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between bg-[#FAF4E8] border border-[#DFC79A] rounded px-2.5 py-1.5 text-xs"
                      >
                        <span className="font-bold text-[#241C15] truncate">{item.name}</span>
                        <button
                          onClick={() => {
                            const res = onSellEquipment(item, sellPrice);
                            setToast({ text: res.msg, ok: res.ok });
                          }}
                          className="fantasy-btn-navy px-2.5 py-1 text-[11px] shrink-0 cursor-pointer"
                        >
                          판매
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GATHERING & COOKING */}
          {tab === 'life' && (
            <div className="space-y-4">
              {/* Active Buff Status + Gather Box */}
              <div className="rpg-frame-dark p-4 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-black text-[#4ADE80] flex items-center gap-1.5">
                    <Leaf className="w-4 h-4" /> 솔라리스 외곽 채집터
                  </div>
                  <div className="text-xs text-[#DCE6FA]">
                    보유 재료: 🌿 여명 허브 <strong>{herbs}</strong> · 🌾 황금 밀 <strong>{wheat}</strong> · 🫐 별빛 열매{' '}
                    <strong>{berries}</strong>
                  </div>
                  {activeBuff && (
                    <div className="text-xs font-black text-[#FFE07A]">
                      ✨ 적용 중인 요리 버프: {activeBuff.name} (공격+{activeBuff.atkBonusPct}% / 체력+{activeBuff.hpBonusPct}% / 치명타+{activeBuff.critBonusPct}%)
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    const res = onGather();
                    setToast({ text: res.msg, ok: true });
                  }}
                  className="fantasy-btn-gold px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> 재료 채집하기
                </button>
              </div>

              {/* Cooking Recipes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {COOKING_RECIPES.map((rec) => {
                  const canCook = wheat >= rec.wheatCost && herbs >= rec.herbCost && berries >= rec.berryCost;
                  return (
                    <div
                      key={rec.id}
                      className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-black text-[#241C15]">{rec.name}</div>
                        <p className="text-xs text-[#6E6254] mt-1">{rec.description}</p>
                        <div className="flex flex-wrap gap-2 mt-2 text-[11px] font-bold text-[#8B6420]">
                          {rec.wheatCost > 0 && <span>🌾 밀 {rec.wheatCost}</span>}
                          {rec.herbCost > 0 && <span>🌿 허브 {rec.herbCost}</span>}
                          {rec.berryCost > 0 && <span>🫐 열매 {rec.berryCost}</span>}
                        </div>
                      </div>
                      <button
                        disabled={!canCook}
                        onClick={() => {
                          const res = onCookFood(rec.id);
                          setToast({ text: res.msg, ok: res.ok });
                        }}
                        className={`w-full py-2 text-xs cursor-pointer ${
                          canCook ? 'fantasy-btn-gold' : 'bg-[#E5D7BC] text-[#8A7D6A] rounded font-bold cursor-not-allowed'
                        }`}
                      >
                        요리 제작 &amp; 즉시 섭취
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
