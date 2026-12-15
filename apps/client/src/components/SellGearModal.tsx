import React, { useState } from 'react';
import { Check } from 'lucide-react';
import type { CharacterProfile, EquipmentItem } from '@moratorium/shared';
import { MARKET_FEE_RATE, RARITY_META, appraiseMarketPrice, computeMarketNetGold } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onSellEquipment: (item: EquipmentItem) => { ok: boolean; msg: string };
}

export const SellGearModal: React.FC<Props> = ({ profile, onClose, onSellEquipment }) => {
  /** Enhanced or rare+ gear needs a second click: selling cannot be undone. */
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const inventory = profile.inventory ?? [];

  return (
    <DraggableModalShell
      eyebrow="Sell"
      title="장비 판매"
      onClose={onClose}
      currencies={{ gold: profile.gold, starShards: profile.starShards }}
    >
      {toast && (
        <div className={`mb-2 text-[12px] font-bold flex items-center gap-1 ${toast.ok ? 'text-[#2F7D5B]' : 'text-[#B5483F]'}`}>
          <Check className="w-3.5 h-3.5" /> {toast.text}
        </div>
      )}

      <div className="space-y-3">
        <div className="bg-white border border-[#E3DCCD] rounded-xl p-3 text-[12px] text-[#4A453D]">
          장비는 감정가에 바로 팔립니다. 수수료 {Math.round(MARKET_FEE_RATE * 100)}%를 뺀 골드를 받으며, 강화 단계는 가격에 반영되지 않습니다.
        </div>
        <div className="max-h-[240px] overflow-y-auto no-scrollbar space-y-2">
          {inventory.length === 0 ? (
            <div className="bg-white border border-[#E3DCCD] rounded-xl p-8 text-center text-[13px] text-[#6E685E]">
              판매할 장비가 가방에 없습니다.
            </div>
          ) : (
            inventory.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E3DCCD] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-[13px] font-bold">
                    {item.name} +{item.enhanceLevel}
                  </div>
                  <div className="text-[11px] text-[#6E685E]">{RARITY_META[item.rarity].label}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const risky = item.enhanceLevel > 0 || item.rarity === 'rare' || item.rarity === 'epic';
                    if (risky && confirmSellId !== item.id) {
                      setConfirmSellId(item.id);
                      return;
                    }
                    setConfirmSellId(null);
                    const res = onSellEquipment(item);
                    setToast({ text: res.msg, ok: res.ok });
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#B3262E] text-[#FBF5EE] text-[12px] font-bold hover:bg-[#9A2129] cursor-pointer"
                >
                  {confirmSellId === item.id
                    ? '한 번 더 눌러 판매'
                    : `${computeMarketNetGold(appraiseMarketPrice(item)).netGold.toLocaleString()}G에 판매`}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </DraggableModalShell>
  );
};
