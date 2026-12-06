import React, { useMemo, useState } from 'react';
import { Check, Leaf, UtensilsCrossed } from 'lucide-react';
import type { CharacterProfile, EquipmentItem, MarketListing } from '@moratorium/shared';
import { COOKING_RECIPES, MARKET_FEE_RATE, RARITY_META } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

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
  const [tab, setTab] = useState<'market' | 'sell' | 'life'>('market');
  const [query, setQuery] = useState('');
  const [sellPrice, setSellPrice] = useState(180);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  const inventory = profile.inventory ?? [];
  const herbs = profile.herbs ?? 0;
  const wheat = profile.wheat ?? 0;
  const berries = profile.starBerries ?? 0;
  const activeBuff = profile.activeBuff && profile.activeBuff.expiresAt > Date.now() ? profile.activeBuff : null;

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(
      (l) => l.itemName.toLowerCase().includes(q) || l.sellerName.toLowerCase().includes(q)
    );
  }, [listings, query]);

  return (
    <DraggableModalShell
      eyebrow="Market"
      title="거래소"
      onClose={onClose}
      currencies={{ gold: profile.gold, starShards: profile.starShards }}
      footer={
        tab === 'market' ? (
          <>
            <span className="mr-auto text-[12px] text-[#4A5170]">
              수수료 {Math.round(MARKET_FEE_RATE * 100)}% 차감 후 정산됩니다.
            </span>
            <button
              type="button"
              onClick={() => setTab('sell')}
              className="px-4 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
            >
              내 물품 등록
            </button>
          </>
        ) : undefined
      }
    >
      {/* Fixed Search & Tabs */}
      {tab === 'market' && (
        <div className="flex gap-2 mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="아이템 이름 또는 판매자 검색"
            className="flex-1 px-3.5 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] text-[#1A2238] placeholder:text-[#8A8DA0] focus:outline-none focus:border-[#E5A032]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="px-3.5 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold cursor-pointer"
            >
              초기화
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5">
          {(
            [
              { id: 'market', label: '거래소' },
              { id: 'sell', label: '내 물품 등록' },
              { id: 'life', label: '채집 · 요리' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                  : 'text-[#4A5170] font-semibold'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {toast && (
          <span
            className={`text-[12px] font-bold flex items-center gap-1 ${
              toast.ok ? 'text-[#2F7D5B]' : 'text-[#B5483F]'
            }`}
          >
            <Check className="w-3.5 h-3.5" /> {toast.text}
          </span>
        )}
      </div>

      {/* TAB 1: MARKET TABLE (Scroll isolated to table area only) */}
      {tab === 'market' && (
        <div className="bg-white border border-[#EADFC8] rounded-xl overflow-hidden">
          <div className="max-h-[252px] overflow-y-auto no-scrollbar">
            <table className="w-full border-collapse text-[13px] tabular-nums">
              <thead>
                <tr className="bg-[#EFE8DA] text-[#8A8DA0] text-[12px] font-bold sticky top-0 z-10">
                  <th className="text-left px-3 py-2">아이템</th>
                  <th className="text-left px-3 py-2">판매자</th>
                  <th className="text-right px-3 py-2">등급</th>
                  <th className="text-right px-3 py-2">가격</th>
                  <th className="text-right px-3 py-2 w-[78px]" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADFC8]">
                {filteredListings.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#8A8DA0]">
                      등록된 매물이 없습니다.
                    </td>
                  </tr>
                ) : (
                  filteredListings.map((l) => {
                    const isMine = Boolean(l.isMine) || l.sellerName === profile.nickname;
                    const rarity = l.equipment ? RARITY_META[l.equipment.rarity] : null;
                    return (
                      <tr key={l.id}>
                        <td className="px-3 py-2.5 font-bold text-[#1A2238]">
                          {l.itemName}
                          {l.equipment ? ` +${l.equipment.enhanceLevel}` : l.amount ? ` x${l.amount}` : ''}
                        </td>
                        <td className="px-3 py-2.5 text-[#4A5170]">{l.sellerName}</td>
                        <td className="px-3 py-2.5 text-right">
                          {rarity ? (
                            <span
                              className="inline-block px-2 py-0.5 rounded text-[11px] font-bold text-white"
                              style={{ backgroundColor: rarity.color }}
                            >
                              {rarity.label}
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-[#EFE8DA] text-[#4A5170]">
                              재료
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold">{l.price.toLocaleString()} G</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            disabled={isMine}
                            onClick={() => {
                              const res = onBuyListing(l.id);
                              setToast({ text: res.msg, ok: res.ok });
                            }}
                            className={`px-3 py-1 rounded-lg text-[12px] font-bold cursor-pointer ${
                              isMine
                                ? 'bg-[#EFE8DA] text-[#8A8DA0] cursor-default'
                                : 'bg-[#E5A032] text-[#191610] hover:bg-[#F2D694]'
                            }`}
                          >
                            {isMine ? '내 매물' : '구매'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SELL EQUIPMENT */}
      {tab === 'sell' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#EADFC8] rounded-xl p-3 flex items-center justify-between gap-3">
            <span className="text-[13px] font-bold text-[#4A5170]">등록 희망가 (G)</span>
            <input
              type="number"
              min={10}
              max={999999}
              value={sellPrice}
              onChange={(e) => setSellPrice(Math.max(10, Number(e.target.value) || 10))}
              className="w-32 px-3 py-1.5 rounded-lg border border-[#D9C5A0] bg-[#FAF6EE] text-right text-[13px] font-bold tabular-nums"
            />
          </div>
          <div className="max-h-[240px] overflow-y-auto no-scrollbar space-y-2">
            {inventory.length === 0 ? (
              <div className="bg-white border border-[#EADFC8] rounded-xl p-8 text-center text-[13px] text-[#8A8DA0]">
                판매할 장비가 가방에 없습니다.
              </div>
            ) : (
              inventory.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#EADFC8] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[13px] font-bold">
                      {item.name} +{item.enhanceLevel}
                    </div>
                    <div className="text-[11px] text-[#8A8DA0]">{RARITY_META[item.rarity].label}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = onSellEquipment(item, sellPrice);
                      setToast({ text: res.msg, ok: res.ok });
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#E5A032] text-[#191610] text-[12px] font-bold hover:bg-[#F2D694] cursor-pointer"
                  >
                    {sellPrice.toLocaleString()}G 등록
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GATHER & COOK */}
      {tab === 'life' && (
        <div className="space-y-3">
          <div className="bg-[#1E2944] text-white rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold text-[#F2D694] flex items-center gap-1.5">
                <Leaf className="w-4 h-4" /> 보유 채집 재료
              </div>
              <div className="text-[13px] font-bold mt-1 tabular-nums">
                허브 {herbs} · 밀 {wheat} · 별열매 {berries}
              </div>
              {activeBuff && (
                <div className="text-[11px] text-[#F2D694] mt-1">적용 중인 버프: {activeBuff.name}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const res = onGather();
                setToast({ text: res.msg, ok: true });
              }}
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[#191610] text-[13px] font-bold hover:bg-[#F2D694] cursor-pointer shrink-0"
            >
              채집하기
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {COOKING_RECIPES.map((rec) => (
              <div
                key={rec.id}
                className="bg-white border border-[#EADFC8] rounded-xl p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold flex items-center gap-1.5 truncate">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-[#E5A032] shrink-0" />
                    {rec.name}
                  </div>
                  <div className="text-[11px] text-[#4A5170] mt-0.5 truncate">
                    허브 {rec.herbCost} · 밀 {rec.wheatCost} · 별열매 {rec.berryCost}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = onCookFood(rec.id);
                    setToast({ text: res.msg, ok: res.ok });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#E5A032] text-[#191610] text-[12px] font-bold hover:bg-[#F2D694] cursor-pointer shrink-0"
                >
                  요리
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </DraggableModalShell>
  );
};
