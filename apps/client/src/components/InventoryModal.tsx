import React, { useState } from 'react';
import { X, Shield, Swords, Sparkles, Coins, Hammer, Trash2, KeyRound, Check, Copy } from 'lucide-react';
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

const rarityVar = (color: string) => ({ ['--rarity' as string]: color }) as React.CSSProperties;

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
    <div className="fixed inset-0 z-50 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-3 md:p-5 max-md:items-end max-md:p-0">
      <div className="fantasy-panel ui-sheet relative w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden max-md:max-h-[92dvh] max-md:rounded-t-2xl">
        {/* Mobile drag handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="sheet-handle" />
        </div>

        {/* Editorial masthead */}
        <div className="editorial-header shrink-0 px-5 md:px-7 pt-2 md:pt-5 pb-3 md:pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="eyebrow">Inventory · Enhance</div>
              <h2 className="font-serif-kr text-xl md:text-2xl font-bold text-[#1A2238] mt-1">장비 가방 &amp; 강화</h2>
            </div>
            <button onClick={onClose} aria-label="닫기" className="icon-btn w-10 h-10 shrink-0 flex items-center justify-center text-[#1A2238] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="h-8 px-3 rounded-full bg-[#1A2238] text-[#F2D694] text-xs font-bold flex items-center tabular-nums">
              전투력 {combatPower.toLocaleString()}
            </span>
            <span className="h-8 px-3 rounded-full bg-white border border-[#EADFC8] text-xs font-semibold text-[#1A2238] flex items-center gap-1 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#B98A36]" /> {profile.gold.toLocaleString()}G
            </span>
            <span className="h-8 px-3 rounded-full bg-white border border-[#EADFC8] text-xs font-semibold text-[#1A2238] flex items-center gap-1 tabular-nums">
              <Hammer className="w-3.5 h-3.5 text-[#2F5BD3]" /> 강화석 {stones}개
            </span>
          </div>
        </div>

        {/* Main 2-column content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 p-4 md:p-6 overflow-y-auto overscroll-contain">
          {/* Left: equipped slots + stats + detail */}
          <div className="lg:col-span-5 space-y-3">
            {/* Equipped 4 slots as trading cards */}
            <div className="editorial-card p-3.5">
              <div className="text-xs font-semibold text-[#4A5170] mb-2.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#B98A36]" /> 장착 중인 장비 (외형은 옷장에서 별도 유지)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['weapon', 'armor', 'ring', 'necklace'] as EquipSlot[]).map((slot) => {
                  const item = equipped[slot];
                  const isSel = activeSelected?.equipped && activeSelected.item.slot === slot;
                  if (!item) {
                    return (
                      <div
                        key={slot}
                        className="min-h-[64px] rounded-[14px] border border-dashed border-[#D9C5A0] bg-[#FAF6EE] p-2.5"
                      >
                        <div className="text-[10px] font-semibold text-[#8A8DA0]">{SLOT_LABELS[slot]}</div>
                        <div className="text-xs text-[#B5AE9C] mt-0.5">비어 있음</div>
                      </div>
                    );
                  }
                  const rMeta = RARITY_META[item.rarity];
                  return (
                    <button
                      key={slot}
                      onClick={() => setSelected({ item, equipped: true })}
                      style={rarityVar(rMeta.color)}
                      className={`rarity-card relative overflow-hidden min-h-[64px] pt-3 pb-2.5 px-2.5 text-left cursor-pointer ${isSel ? 'is-selected' : ''}`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-semibold text-[#8A8DA0]">
                        <span>{SLOT_LABELS[slot]}</span>
                        {item.enhanceLevel > 0 && <span className="text-[#B98A36] font-bold tabular-nums">+{item.enhanceLevel}</span>}
                      </div>
                      <div className="text-xs font-bold truncate mt-0.5 text-[#1A2238]">{item.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Total combat stats */}
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '공격력', val: totalAtk, cls: 'text-[#C2344F]' },
                { label: '방어력', val: totalDef, cls: 'text-[#2F5BD3]' },
                { label: '체력', val: totalHp, cls: 'text-[#15803D]' },
                { label: '치명타', val: `${totalCrit}%`, cls: 'text-[#B98A36]' },
              ].map((s) => (
                <div key={s.label} className="editorial-card p-2 text-center">
                  <div className="text-[10px] font-semibold text-[#8A8DA0]">{s.label}</div>
                  <div className={`text-sm font-bold tabular-nums ${s.cls}`}>{s.val}</div>
                </div>
              ))}
            </div>

            {/* Selected item detail & enhancement — navy ink card */}
            <div className="ink-card p-4 min-h-[175px] flex flex-col justify-between">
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
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold" style={{ color: rMeta.color }}>
                            {it.enhanceLevel > 0 ? `+${it.enhanceLevel} ` : ''}
                            {it.name}
                          </span>
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full font-semibold border shrink-0"
                            style={{ borderColor: rMeta.color, color: rMeta.color }}
                          >
                            {SLOT_LABELS[it.slot]} · {rMeta.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2.5 text-[11px] font-semibold text-[#E2E6F2] tabular-nums">
                          {eff.atk > 0 && <span className="px-2 py-0.5 rounded-full bg-white/8">공격력 +{eff.atk}</span>}
                          {eff.def > 0 && <span className="px-2 py-0.5 rounded-full bg-white/8">방어력 +{eff.def}</span>}
                          {eff.hp > 0 && <span className="px-2 py-0.5 rounded-full bg-white/8">체력 +{eff.hp}</span>}
                          {eff.critRate > 0 && <span className="px-2 py-0.5 rounded-full bg-white/8">치명타 +{eff.critRate}%</span>}
                        </div>

                        {nextEnhanceRow ? (
                          <div className="mt-3 px-3 py-2 bg-white/6 rounded-xl border border-white/10 text-[11px] flex flex-wrap items-center justify-between gap-1">
                            <span>
                              다음 강화 <strong>+{nextEnhanceRow.level}</strong> (성공률{' '}
                              <strong className="text-[#86EFAC] tabular-nums">{nextEnhanceRow.successRate}%</strong> · 파괴 없음)
                            </span>
                            <span className="text-[#F2D694] font-semibold tabular-nums">
                              {nextEnhanceRow.goldCost}G + 석 {nextEnhanceRow.stoneCost}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-2.5 text-xs font-semibold text-[#F2D694]">★ 최대 강화(+10) 달성!</div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-3.5">
                        {activeSelected.equipped ? (
                          <button
                            onClick={() => {
                              onUnequip(it.slot);
                              setSelected(null);
                            }}
                            className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold cursor-pointer"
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
                              className="h-10 px-4 rounded-full bg-white text-[#1A2238] hover:bg-[#FBF3DF] text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Swords className="w-3.5 h-3.5 text-[#B98A36]" /> 장착
                            </button>
                            <button
                              onClick={() => {
                                onDismantleItem(it.id);
                                setSelected(null);
                              }}
                              className="h-10 px-3.5 rounded-full bg-[#F2496B]/15 hover:bg-[#F2496B]/25 border border-[#F2496B]/40 text-xs font-semibold text-[#FFC2CD] cursor-pointer"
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
                            className={`ml-auto h-10 px-4 text-xs flex items-center gap-1 cursor-pointer ${
                              canEnhance ? 'fantasy-btn-gold' : 'rounded-full bg-white/8 text-white/40 cursor-not-allowed'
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
                <div className="m-auto text-center text-xs text-[#AEB4CB] leading-relaxed">
                  <span className="block text-[#F2D694] mb-1">✦</span>
                  장착 장비나 가방 아이템을 클릭해
                  <br />
                  장착 · 강화(+1~+10) · 분해할 수 있습니다.
                </div>
              )}
            </div>

            {feedback && (
              <div
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border ${
                  feedback.good
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-rose-50 border-rose-300 text-rose-800'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          {/* Right: 20-slot bag + recovery code */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="eyebrow tabular-nums">
                  장비 가방 ({inventory.length} / {BAG_MAX_SLOTS})
                </span>
                <button
                  onClick={onBulkDismantle}
                  disabled={inventory.filter((i) => i.rarity === 'common' || i.rarity === 'uncommon').length === 0}
                  className="btn-ghost h-9 px-3.5 text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-45"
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
                        className="h-[84px] rounded-[14px] bg-[#F4EEE1] border border-dashed border-[#DCCDAE] flex items-center justify-center text-[10px] text-[#B5AE9C]"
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
                      style={rarityVar(rMeta.color)}
                      className={`rarity-card relative overflow-hidden h-[84px] pt-3 pb-2 px-2 text-left flex flex-col justify-between cursor-pointer ${
                        isSel ? 'is-selected' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-[#8A8DA0]">{SLOT_LABELS[item.slot]}</span>
                        {item.enhanceLevel > 0 && <span className="text-[#B98A36] font-bold tabular-nums">+{item.enhanceLevel}</span>}
                      </div>
                      <div className="text-[11px] font-bold leading-tight line-clamp-2 text-[#1A2238]">{item.name}</div>
                      <span
                        className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: rMeta.color, boxShadow: `0 0 6px ${rMeta.color}` }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Server persistence & recovery code */}
            <div className="editorial-card p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A2238]">
                  <KeyRound className="w-4 h-4 text-[#B98A36]" />
                  서버 자동 저장 · 내 캐릭터 복구 코드
                </div>
                <div className="flex items-center gap-1.5">
                  <code className="h-8 px-3 flex items-center bg-[#1A2238] text-[#F2D694] rounded-full text-xs font-bold tracking-wider">
                    {profile.recoveryCode ?? '서버 연결 시 자동 발급'}
                  </code>
                  {profile.recoveryCode && (
                    <button
                      onClick={handleCopyCode}
                      className="btn-ghost h-8 px-3 text-[11px] flex items-center gap-1 cursor-pointer"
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
                  className="editorial-input flex-1 min-w-0 h-10 px-3.5 text-xs font-medium"
                />
                <button type="submit" className="fantasy-btn-navy h-10 px-4 text-xs shrink-0 cursor-pointer">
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
