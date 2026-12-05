import React, { useState } from 'react';
import { X, Backpack, Shield, Swords, Sparkles, Coins, Hammer, Trash2, KeyRound, Check, Copy } from 'lucide-react';
import type { CharacterProfile, EquipSlot, EquipmentItem } from '@moratorium/shared';
import {
  BAG_MAX_SLOTS,
  ENHANCE_TABLE,
  OUTFIT_META,
  RARITY_META,
  STARTER_CLASSES,
  WEAPON_META,
  computeEquippedBonus,
  getEffectiveItemStats,
} from '@moratorium/shared';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onEquip: (item: EquipmentItem) => void;
  onUnequip: (slot: EquipSlot) => void;
  onEnhance: (itemId: string, isEquipped: boolean) => { ok: boolean; success?: boolean; msg: string };
  onDismantleItem: (itemId: string) => void;
  onBulkDismantle: () => void;
  onRestoreCode: (code: string) => Promise<{ ok: boolean; msg: string }>;
}

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: '무기',
  armor: '방어구',
  ring: '반지',
  necklace: '목걸이',
};

export const InventoryModal: React.FC<Props> = ({
  profile,
  onClose,
  onEquip,
  onUnequip,
  onEnhance,
  onDismantleItem,
  onBulkDismantle,
  onRestoreCode,
}) => {
  const [selected, setSelected] = useState<{ item: EquipmentItem; equipped: boolean } | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [restoreInput, setRestoreInput] = useState('');
  const [copied, setCopied] = useState(false);

  const inventory = profile.inventory ?? [];
  const equipped = profile.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null };
  const stones = profile.enhanceStones ?? 0;

  const cls = STARTER_CLASSES[profile.classId];
  const outfitBonus = OUTFIT_META[profile.appearance.outfit];
  const weaponBonus = WEAPON_META[profile.appearance.weapon];
  const gearBonus = computeEquippedBonus(equipped);

  const totalHp = cls.baseHp + (profile.level - 1) * 22 + outfitBonus.hpBonus + gearBonus.hp;
  const totalAtk = cls.baseAtk + (profile.level - 1) * 4 + weaponBonus.atkBonus + gearBonus.atk;
  const totalDef = cls.baseDef + (profile.level - 1) * 2 + outfitBonus.defBonus + gearBonus.def;
  const totalCrit = 22 + gearBonus.critRate;
  const combatPower = Math.round(totalAtk * 5 + totalDef * 3.5 + totalHp * 0.45 + totalCrit * 4);

  // Keep selected item synced with latest profile state after enhance
  const activeSelected = selected
    ? selected.equipped
      ? (() => {
          const cur = equipped[selected.item.slot];
          return cur && cur.id === selected.item.id ? { item: cur, equipped: true } : null;
        })()
      : (() => {
          const cur = inventory.find((i) => i.id === selected.item.id);
          return cur ? { item: cur, equipped: false } : null;
        })()
    : null;

  const nextEnhanceRow = activeSelected
    ? ENHANCE_TABLE.find((r) => r.level === activeSelected.item.enhanceLevel + 1) ?? null
    : null;

  const handleDoEnhance = () => {
    if (!activeSelected) return;
    const res = onEnhance(activeSelected.item.id, activeSelected.equipped);
    setFeedback({ text: res.msg, good: Boolean(res.ok && res.success) });
  };

  const handleCopyCode = () => {
    if (!profile.recoveryCode) return;
    navigator.clipboard?.writeText(profile.recoveryCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreInput.trim()) return;
    const res = await onRestoreCode(restoreInput.trim());
    setFeedback({ text: res.msg, good: res.ok });
    if (res.ok) setRestoreInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-5">
      <div className="fantasy-panel w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b-2 border-[#C9963B]/50 bg-[#F3E6CC]">
          <div className="flex items-center gap-2">
            <Backpack className="w-5 h-5 text-[#8B6420]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#241C15]">장비 가방 &amp; 강화</h2>
            <span className="text-[11px] font-black px-2 py-0.5 bg-[#1E2944] text-[#FFE07A] rounded-[3px]">
              전투력 {combatPower.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="rpg-frame-dark px-2.5 py-1 text-xs font-black text-[#FFE07A] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-[#FACC15]" /> {profile.gold.toLocaleString()}G
            </div>
            <div className="rpg-frame-dark px-2.5 py-1 text-xs font-black text-[#93C5FD] flex items-center gap-1">
              <Hammer className="w-3.5 h-3.5 text-[#60A5FA]" /> 강화석 {stones}개
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-black/10 cursor-pointer">
              <X className="w-5 h-5 text-[#4A3D2F]" />
            </button>
          </div>
        </div>

        {/* Main 2-column content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 md:p-5 overflow-y-auto">
          {/* Left: Equipped 4 Slots + Stats + Recovery Code */}
          <div className="lg:col-span-5 space-y-3">
            {/* Equipped 4 Slots */}
            <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded-[5px] p-3">
              <div className="text-xs font-black text-[#8B6420] mb-2 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> 장착 중인 장비 (외형은 옷장에서 별도 유지)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['weapon', 'armor', 'ring', 'necklace'] as EquipSlot[]).map((slot) => {
                  const item = equipped[slot];
                  const isSel = activeSelected?.equipped && activeSelected.item.slot === slot;
                  return (
                    <button
                      key={slot}
                      onClick={() => item && setSelected({ item, equipped: true })}
                      className={`p-2.5 rounded-[4px] border-2 text-left transition cursor-pointer ${
                        isSel
                          ? 'bg-[#1E2944] text-white border-[#FACC15]'
                          : 'bg-[#F8F1E1] border-[#D4BA8B] hover:border-[#C9963B]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold opacity-80">
                        <span>{SLOT_LABELS[slot]}</span>
                        {item && item.enhanceLevel > 0 && (
                          <span className="text-[#D97706] font-black">+{item.enhanceLevel}</span>
                        )}
                      </div>
                      {item ? (
                        <div
                          className="text-xs font-black truncate mt-0.5"
                          style={{ color: isSel ? RARITY_META[item.rarity].color : '#241C15' }}
                        >
                          {item.name}
                        </div>
                      ) : (
                        <div className="text-xs text-[#9A8E7E] mt-0.5">비어 있음</div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total Combat Stats */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '공격력', val: totalAtk, cls: 'text-[#C94A5A]' },
                { label: '방어력', val: totalDef, cls: 'text-[#2A4B9B]' },
                { label: '체력', val: totalHp, cls: 'text-[#15803D]' },
                { label: '치명타', val: `${totalCrit}%`, cls: 'text-[#B45309]' },
              ].map((s) => (
                <div key={s.label} className="bg-[#FFFDF7] border border-[#D4BA8B] rounded-[4px] p-2 text-center">
                  <div className="text-[10px] font-bold text-[#6E6254]">{s.label}</div>
                  <div className={`text-sm font-black ${s.cls}`}>{s.val}</div>
                </div>
              ))}
            </div>

            {/* Selected Item Detail & Enhancement Box */}
            <div className="rpg-frame-dark p-3.5 text-white min-h-[175px] flex flex-col justify-between">
              {activeSelected ? (
                (() => {
                  const it = activeSelected.item;
                  const eff = getEffectiveItemStats(it);
                  const rMeta = RARITY_META[it.rarity];
                  const canEnhance =
                    nextEnhanceRow &&
                    profile.gold >= nextEnhanceRow.goldCost &&
                    stones >= nextEnhanceRow.stoneCost;
                  return (
                    <>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black" style={{ color: rMeta.color }}>
                            {it.enhanceLevel > 0 ? `+${it.enhanceLevel} ` : ''}
                            {it.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 bg-white/10 rounded font-bold">
                            {SLOT_LABELS[it.slot]} · {rMeta.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2.5 mt-2 text-xs font-bold text-[#E2E8F0]">
                          {eff.atk > 0 && <span>공격력 +{eff.atk}</span>}
                          {eff.def > 0 && <span>방어력 +{eff.def}</span>}
                          {eff.hp > 0 && <span>체력 +{eff.hp}</span>}
                          {eff.critRate > 0 && <span>치명타 +{eff.critRate}%</span>}
                        </div>

                        {nextEnhanceRow ? (
                          <div className="mt-2.5 p-2 bg-black/30 rounded border border-white/10 text-[11px] flex items-center justify-between">
                            <span>
                              다음 강화 <strong>+{nextEnhanceRow.level}</strong> (성공률{' '}
                              <strong className="text-[#4ADE80]">{nextEnhanceRow.successRate}%</strong> · 파괴 없음)
                            </span>
                            <span className="text-[#FFE07A] font-bold">
                              {nextEnhanceRow.goldCost}G + 석 {nextEnhanceRow.stoneCost}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-2 text-xs font-bold text-[#FFE07A]">★ 최대 강화(+10) 달성!</div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-3">
                        {activeSelected.equipped ? (
                          <button
                            onClick={() => {
                              onUnequip(it.slot);
                              setSelected(null);
                            }}
                            className="px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                          >
                            해제
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                onEquip(it);
                                setSelected({ item: it, equipped: true });
                              }}
                              className="fantasy-btn-navy px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Swords className="w-3.5 h-3.5 text-[#FFE07A]" /> 장착
                            </button>
                            <button
                              onClick={() => {
                                onDismantleItem(it.id);
                                setSelected(null);
                              }}
                              className="px-2.5 py-1.5 rounded bg-rose-900/70 hover:bg-rose-800 text-xs font-bold text-rose-100 cursor-pointer"
                              title={`분해 시 +${rMeta.dismantleGold}G, 강화석 +${rMeta.dismantleStones}`}
                            >
                              분해
                            </button>
                          </>
                        )}

                        {nextEnhanceRow && (
                          <button
                            disabled={!canEnhance}
                            onClick={handleDoEnhance}
                            className={`ml-auto px-3.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer ${
                              canEnhance ? 'fantasy-btn-gold' : 'bg-white/10 text-white/40 rounded cursor-not-allowed'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" /> +{nextEnhanceRow.level} 강화
                          </button>
                        )}
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="m-auto text-center text-xs text-[#A9A2B8]">
                  장착 장비나 가방 아이템을 클릭해<br />장착 · 강화(+1~+10) · 분해할 수 있습니다.
                </div>
              )}
            </div>

            {feedback && (
              <div
                className={`px-3 py-2 rounded-[4px] text-xs font-extrabold border ${
                  feedback.good
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-rose-50 border-rose-400 text-rose-800'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          {/* Right: 20-slot Equipment Bag + Recovery Code */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#8B6420]">
                  장비 가방 ({inventory.length} / {BAG_MAX_SLOTS})
                </span>
                <button
                  onClick={onBulkDismantle}
                  disabled={inventory.filter((i) => i.rarity === 'common' || i.rarity === 'uncommon').length === 0}
                  className="px-2.5 py-1 rounded-[4px] bg-[#EFE2C6] hover:bg-[#E5D3AD] border border-[#C9963B] text-[11px] font-black text-[#5C441E] flex items-center gap-1 cursor-pointer disabled:opacity-45"
                >
                  <Trash2 className="w-3.5 h-3.5" /> 일반·고급 일괄 분해
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {Array.from({ length: BAG_MAX_SLOTS }).map((_, idx) => {
                  const item = inventory[idx];
                  const isSel = item && activeSelected && !activeSelected.equipped && activeSelected.item.id === item.id;
                  if (!item) {
                    return (
                      <div
                        key={`empty_${idx}`}
                        className="h-20 rounded-[4px] bg-[#EBDDC0]/65 border-2 border-dashed border-[#D1BC95] flex items-center justify-center text-[10px] text-[#B3A182]"
                      >
                        빈 칸
                      </div>
                    );
                  }
                  const rMeta = RARITY_META[item.rarity];
                  return (
                    <button
                      key={item.id}
                      onClick={() => setSelected({ item, equipped: false })}
                      style={{ borderColor: isSel ? '#FACC15' : rMeta.color }}
                      className={`h-20 p-2 rounded-[4px] border-2 text-left flex flex-col justify-between transition cursor-pointer ${
                        isSel ? 'bg-[#1E2944] text-white' : 'bg-[#282535] text-white hover:brightness-115'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold opacity-75">{SLOT_LABELS[item.slot]}</span>
                        {item.enhanceLevel > 0 && <span className="text-[#FFE07A] font-black">+{item.enhanceLevel}</span>}
                      </div>
                      <div className="text-[11px] font-extrabold leading-tight line-clamp-2" style={{ color: rMeta.color }}>
                        {item.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Server Persistence & Recovery Code Card */}
            <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded-[5px] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#1E2944]">
                  <KeyRound className="w-4 h-4 text-[#C9963B]" />
                  서버 자동 저장 · 내 캐릭터 복구 코드
                </div>
                <div className="flex items-center gap-1.5">
                  <code className="px-2.5 py-1 bg-[#1E2944] text-[#FFE07A] rounded text-xs font-black tracking-wider">
                    {profile.recoveryCode ?? '서버 연결 시 자동 발급'}
                  </code>
                  {profile.recoveryCode && (
                    <button
                      onClick={handleCopyCode}
                      className="px-2 py-1 rounded bg-[#EFE2C6] border border-[#C9963B] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? '복사됨' : '복사'}
                    </button>
                  )}
                </div>
              </div>
              <form onSubmit={handleRestore} className="flex gap-1.5">
                <input
                  value={restoreInput}
                  onChange={(e) => setRestoreInput(e.target.value)}
                  placeholder="다른 기기/X 인앱 브라우저에서 복구 코드 입력 (예: SOL-XXXX-XXXX)"
                  className="flex-1 px-2.5 py-1.5 rounded-[4px] bg-white border border-[#C7B08A] text-xs font-semibold"
                />
                <button type="submit" className="fantasy-btn-navy px-3 py-1.5 text-xs cursor-pointer">
                  불러오기
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
