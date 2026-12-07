import React, { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import type { CharacterProfile, EquipSlot, EquipmentItem } from '@moratorium/shared';
import {
  BAG_MAX_SLOTS,
  ENHANCE_FAIL_PITY_STEP,
  ENHANCE_TABLE,
  RARITY_META,
  computeEquippedBonus,
  getEffectiveEnhanceSuccessRate,
  getEffectiveItemStats,
} from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { GearIcon } from './GameIcon';

interface Props {
  initialTab?: 'bag' | 'enhance';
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

const SLOT_LIST: EquipSlot[] = ['weapon', 'armor', 'ring', 'necklace'];

export const InventoryModal: React.FC<Props> = ({
  initialTab = 'bag',
  profile,
  onClose,
  onEquip,
  onUnequip,
  onEnhance,
  onDismantleItem,
  onBulkDismantle,
  onRestoreCode,
}) => {
  const [tab, setTab] = useState<'bag' | 'enhance' | 'backup'>(initialTab);
  const [selected, setSelected] = useState<{ item: EquipmentItem; equipped: boolean } | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
  const [restoreInput, setRestoreInput] = useState('');
  const [copied, setCopied] = useState(false);

  const inventory = profile.inventory ?? [];
  const equipped = profile.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null };
  const stones = profile.enhanceStones ?? 0;
  const equippedSummary = useMemo(
    () => computeEquippedBonus(equipped, profile.level),
    [equipped, profile.level],
  );

  // All gear candidates for Enhance tab (equipped first, then bag)
  const enhanceCandidates = useMemo(() => {
    const list: { item: EquipmentItem; equipped: boolean }[] = [];
    SLOT_LIST.forEach((s) => {
      if (equipped[s]) list.push({ item: equipped[s]!, equipped: true });
    });
    inventory.forEach((item) => list.push({ item, equipped: false }));
    return list;
  }, [equipped, inventory]);

  // Keep selected item synced with latest state; default to first available item
  const activeSelected = useMemo(() => {
    if (selected) {
      if (selected.equipped) {
        const cur = equipped[selected.item.slot];
        if (cur && cur.id === selected.item.id) return { item: cur, equipped: true };
      } else {
        const cur = inventory.find((i) => i.id === selected.item.id);
        if (cur) return { item: cur, equipped: false };
      }
    }
    return enhanceCandidates[0] ?? null;
  }, [selected, equipped, inventory, enhanceCandidates]);

  const nextEnhanceRow = activeSelected
    ? ENHANCE_TABLE.find((r) => r.level === activeSelected.item.enhanceLevel + 1) ?? null
    : null;

  const activeStats = activeSelected ? getEffectiveItemStats(activeSelected.item) : null;
  const nextStats =
    activeSelected && nextEnhanceRow
      ? getEffectiveItemStats({ ...activeSelected.item, enhanceLevel: activeSelected.item.enhanceLevel + 1 })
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

  // Pad to 18 tiles (6x3) for clean grid
  const bagGridSlots = Array.from({ length: Math.max(18, inventory.length) }, (_, idx) => inventory[idx] ?? null);

  return (
    <DraggableModalShell
      eyebrow={tab === 'enhance' ? 'Enhance' : 'Inventory'}
      title={tab === 'enhance' ? '강화' : tab === 'backup' ? '계정 복구' : '가방'}
      onClose={onClose}
      currencies={{ gold: profile.gold, starShards: profile.starShards }}
      footer={
        tab === 'enhance' ? (
          <>
            <span className="mr-auto text-[12px] text-[#4A5170]">
              {feedback ? (
                <span className={feedback.good ? 'text-[#2F7D5B] font-bold' : 'text-[#B5483F] font-bold'}>
                  {feedback.text}
                </span>
              ) : (
                `보유 강화석 ${stones}개`
              )}
            </span>
            <button
              type="button"
              disabled={!activeSelected || !nextEnhanceRow}
              onClick={handleDoEnhance}
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] disabled:bg-[#EFE8DA] disabled:text-[#8A8DA0] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer disabled:cursor-not-allowed"
            >
              강화 실행
            </button>
          </>
        ) : undefined
      }
    >
      {/* Top Segment Tabs */}
      <div className="flex items-center justify-between mb-3.5 gap-2">
        <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5">
          {(
            [
              { id: 'bag', label: '가방' },
              { id: 'enhance', label: '강화' },
              { id: 'backup', label: '복구 코드' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setFeedback(null);
              }}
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

        {tab === 'bag' && inventory.length > 0 && (
          <button
            type="button"
            onClick={onBulkDismantle}
            className="px-3 py-1.5 rounded-lg border border-[#D9C5A0] bg-white text-[12px] font-semibold text-[#4A5170] hover:bg-[#EFE8DA] cursor-pointer"
          >
            일반 일괄 분해
          </button>
        )}
      </div>

      {/* TAB 1: BAG (6x3 image tiles, zero inner padding, full-height right ink card) */}
      {tab === 'bag' && (
        <div className="flex flex-col sm:flex-row gap-4 items-stretch">
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-extrabold text-[#4A5170] mb-2">장착 중</div>
            <div className="grid grid-cols-4 gap-1.5 mb-3.5">
              {SLOT_LIST.map((slot) => {
                const eq = equipped[slot];
                const isSel = activeSelected?.equipped && activeSelected.item.slot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => eq && setSelected({ item: eq, equipped: true })}
                    className={`relative h-[54px] rounded-[10px] flex flex-col items-center justify-center text-[12px] font-bold cursor-pointer ${
                      eq
                        ? isSel
                          ? 'bg-white border-2 border-[#E5A032] text-[#1A2238]'
                          : 'bg-white border border-[#EADFC8] text-[#1A2238]'
                        : 'bg-[#F3ECDD] border border-dashed border-[#D9C5A0] text-[#8A8DA0] cursor-default'
                    }`}
                  >
                    {eq && (
                      <div
                        className="absolute inset-x-0 top-0 h-[3px] rounded-t-[10px]"
                        style={{ backgroundColor: RARITY_META[eq.rarity].color }}
                      />
                    )}
                    <div className="flex items-center gap-1.5">
                      {eq ? (
                        <span className="text-[#2C334D] flex items-center justify-center">
                          <GearIcon slot={slot} itemName={eq.name} className="w-6 h-6" alt={eq.name} />
                        </span>
                      ) : null}
                      <div className="flex flex-col items-start leading-tight">
                        <span>{SLOT_LABELS[slot]}</span>
                        <span className="text-[11px] font-semibold text-[#8A8DA0]">
                          {eq ? `+${eq.enhanceLevel}` : '비어 있음'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="text-[12px] font-extrabold text-[#4A5170] mb-2">
              보유 아이템 ({inventory.length}/{BAG_MAX_SLOTS})
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {bagGridSlots.slice(0, 18).map((item, idx) => {
                if (!item) {
                  return (
                    <div
                      key={`empty_${idx}`}
                      className="aspect-square rounded-[10px] bg-[#EFE8DA]/60 border border-dashed border-[#D9C5A0]/70"
                    />
                  );
                }
                const isSel = !activeSelected?.equipped && activeSelected?.item.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected({ item, equipped: false })}
                    title={item.name}
                    className={`relative aspect-square rounded-[10px] bg-[#F3ECDD] overflow-hidden flex items-center justify-center p-0 cursor-pointer ${
                      isSel ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                    }`}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-[3px]"
                      style={{ backgroundColor: RARITY_META[item.rarity].color }}
                    />
                    <span className="text-[#2C334D] flex items-center justify-center">
                      <GearIcon slot={item.slot} itemName={item.name} className="w-6 h-6 sm:w-8 sm:h-8" alt={item.name} />
                    </span>
                    <span className="absolute top-1 right-1 text-[11px] font-extrabold text-[#1A2238] bg-[#FAF6EE]/90 px-1 rounded leading-tight tabular-nums">
                      +{item.enhanceLevel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Full-Height Ink Detail Card */}
          <div className="w-full sm:w-[224px] shrink-0 flex flex-col">
            <div className="flex-1 bg-[#1E2944] text-white rounded-xl p-4 flex flex-col">
              {activeSelected && activeStats ? (
                <>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-11 h-11 rounded-[10px] bg-[#FAF6EE] border border-[#EADFC8] flex items-center justify-center text-[#2C334D] shrink-0">
                      <GearIcon
                        slot={activeSelected.item.slot}
                        itemName={activeSelected.item.name}
                        className="w-8 h-8"
                        alt={activeSelected.item.name}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#F2D694]">
                        {RARITY_META[activeSelected.item.rarity].label} · {SLOT_LABELS[activeSelected.item.slot]}
                      </div>
                      <h3 className="text-[15px] font-extrabold leading-snug truncate">
                        {activeSelected.item.name} +{activeSelected.item.enhanceLevel}
                      </h3>
                      <div className="text-[11px] font-semibold mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={
                            profile.level < (activeSelected.item.levelReq ?? 1)
                              ? 'text-[#FCA5A5] font-bold'
                              : 'text-[#A9D4FF]'
                          }
                        >
                          요구 Lv.{activeSelected.item.levelReq ?? 1}
                        </span>
                        {activeSelected.item.setName && (
                          <span className="text-[#E5C882] truncate">· {activeSelected.item.setName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#DDE1EE]">
                    {activeSelected.equipped ? '현재 캐릭터에 장착 중인 장비입니다.' : '가방에 보관 중인 장비입니다.'}
                  </p>

                  {activeSelected.item.affixes && activeSelected.item.affixes.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {activeSelected.item.affixes.map((af, idx) => (
                        <div
                          key={`${af.kind}_${idx}`}
                          className="text-[11px] font-semibold text-[#C7D2FE] flex items-center justify-between bg-[#141D34] rounded-md px-2 py-1"
                        >
                          <span>
                            {af.kind === 'unique' ? '★' : '✦'} {af.label}
                          </span>
                          <span className="text-[#F2D694] tabular-nums">
                            {[
                              af.atk ? `공+${af.atk}` : '',
                              af.def ? `방+${af.def}` : '',
                              af.hp ? `HP+${af.hp}` : '',
                              af.critRate ? `치명+${af.critRate}%` : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {equippedSummary.activeSets.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-[#34406A] space-y-1">
                      {equippedSummary.activeSets.map((s) => (
                        <div key={s.set.id} className="text-[11px] leading-snug">
                          <div className="font-bold text-[#F2D694]">
                            {s.set.name} ({s.count}/4)
                          </div>
                          <div className={s.has2 ? 'text-[#86EFAC]' : 'text-[#8A8DA0]'}>
                            2세트: {s.set.bonus2.summary}
                          </div>
                          <div className={s.has4 ? 'text-[#86EFAC]' : 'text-[#8A8DA0]'}>
                            4세트: {s.set.bonus4.summary}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="my-3 text-[13px] tabular-nums">
                    {activeStats.atk > 0 && (
                      <div className="flex justify-between py-1.5 border-t border-[#34406A]">
                        <span className="text-[#DDE1EE]">공격력</span>
                        <b className="text-[#F2D694]">+{activeStats.atk}</b>
                      </div>
                    )}
                    {activeStats.def > 0 && (
                      <div className="flex justify-between py-1.5 border-t border-[#34406A]">
                        <span className="text-[#DDE1EE]">방어력</span>
                        <b className="text-[#F2D694]">+{activeStats.def}</b>
                      </div>
                    )}
                    {activeStats.hp > 0 && (
                      <div className="flex justify-between py-1.5 border-t border-[#34406A]">
                        <span className="text-[#DDE1EE]">최대 HP</span>
                        <b className="text-[#F2D694]">+{activeStats.hp}</b>
                      </div>
                    )}
                    {activeStats.critRate > 0 && (
                      <div className="flex justify-between py-1.5 border-t border-[#34406A]">
                        <span className="text-[#DDE1EE]">치명타율</span>
                        <b className="text-[#F2D694]">+{activeStats.critRate}%</b>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 mt-auto">
                    {activeSelected.equipped ? (
                      <button
                        type="button"
                        onClick={() => onUnequip(activeSelected.item.slot)}
                        className="flex-1 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[#1A2238] text-[13px] font-bold cursor-pointer"
                      >
                        해제
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={profile.level < (activeSelected.item.levelReq ?? 1)}
                          onClick={() => onEquip(activeSelected.item)}
                          className="flex-1 py-2 rounded-[10px] bg-[#E5A032] disabled:bg-[#3A4360] disabled:text-[#9AA4BE] text-[#191610] text-[13px] font-bold hover:bg-[#F2D694] cursor-pointer disabled:cursor-not-allowed"
                        >
                          {profile.level < (activeSelected.item.levelReq ?? 1)
                            ? `Lv.${activeSelected.item.levelReq} 필요`
                            : '장착'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismantleItem(activeSelected.item.id)}
                          className="flex-1 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[#1A2238] text-[13px] font-bold hover:bg-[#EFE8DA] cursor-pointer"
                        >
                          판매
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-[13px] text-[#8A8DA0] text-center">
                  선택한 아이템이 없습니다.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ENHANCE */}
      {tab === 'enhance' && (
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-full sm:w-[206px] shrink-0 space-y-2 max-h-[340px] overflow-y-auto no-scrollbar">
            {enhanceCandidates.length === 0 ? (
              <div className="bg-white border border-[#EADFC8] rounded-xl p-4 text-[12px] text-[#8A8DA0] text-center">
                강화할 장비가 없습니다.
              </div>
            ) : (
              enhanceCandidates.map((entry) => {
                const isSel =
                  activeSelected?.item.id === entry.item.id && activeSelected.equipped === entry.equipped;
                return (
                  <button
                    key={`${entry.equipped ? 'eq' : 'bag'}_${entry.item.id}`}
                    type="button"
                    onClick={() => setSelected(entry)}
                    className={`w-full text-left bg-white rounded-xl flex items-center gap-2.5 cursor-pointer ${
                      isSel
                        ? 'border-2 border-[#E5A032] px-3 py-2.5'
                        : 'border border-[#EADFC8] px-[13px] py-[11px]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#F3ECDD] border border-[#EADFC8] flex items-center justify-center text-[#2C334D] shrink-0">
                      <GearIcon slot={entry.item.slot} itemName={entry.item.name} className="w-6 h-6" alt={entry.item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold truncate">{entry.item.name}</div>
                      <div className="text-[11px] text-[#8A8DA0]">
                        {SLOT_LABELS[entry.item.slot]} {entry.equipped ? '· 장착' : ''}
                      </div>
                    </div>
                    <span
                      className={`text-[12px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                        isSel ? 'bg-[#FBEBCB] text-[#7A4E08]' : 'bg-[#EFE8DA] text-[#4A5170]'
                      }`}
                    >
                      +{entry.item.enhanceLevel}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex-1 min-w-0 w-full space-y-3">
            {activeSelected && activeStats ? (
              <>
                <div className="bg-white border border-[#EADFC8] rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#8A8DA0]">선택 장비</div>
                      <div className="text-[16px] font-extrabold">{activeSelected.item.name}</div>
                    </div>
                    <div className="text-[20px] font-extrabold tabular-nums">
                      +{activeSelected.item.enhanceLevel}{' '}
                      {nextEnhanceRow && (
                        <>
                          <span className="text-[#8A8DA0]">→</span>{' '}
                          <span className="text-[#B87510]">+{nextEnhanceRow.level}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-[#EADFC8] text-[13px] tabular-nums">
                    {activeStats.atk > 0 && (
                      <div className="flex items-center py-2">
                        <span className="flex-1 text-[#4A5170] font-semibold">공격력</span>
                        <span className="text-[#4A5170] w-14 text-right">{activeStats.atk}</span>
                        <span className="w-7 text-center text-[#8A8DA0]">→</span>
                        <span className="w-14 text-right font-extrabold">{nextStats?.atk ?? activeStats.atk}</span>
                      </div>
                    )}
                    {activeStats.def > 0 && (
                      <div className="flex items-center py-2">
                        <span className="flex-1 text-[#4A5170] font-semibold">방어력</span>
                        <span className="text-[#4A5170] w-14 text-right">{activeStats.def}</span>
                        <span className="w-7 text-center text-[#8A8DA0]">→</span>
                        <span className="w-14 text-right font-extrabold">{nextStats?.def ?? activeStats.def}</span>
                      </div>
                    )}
                    {activeStats.hp > 0 && (
                      <div className="flex items-center py-2">
                        <span className="flex-1 text-[#4A5170] font-semibold">최대 HP</span>
                        <span className="text-[#4A5170] w-14 text-right">{activeStats.hp}</span>
                        <span className="w-7 text-center text-[#8A8DA0]">→</span>
                        <span className="w-14 text-right font-extrabold">{nextStats?.hp ?? activeStats.hp}</span>
                      </div>
                    )}
                  </div>
                </div>

                {nextEnhanceRow ? (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-white border border-[#EADFC8] rounded-xl p-3.5">
                        <div className="text-[12px] font-bold text-[#4A5170]">성공 확률</div>
                        {(() => {
                          const fails = activeSelected.item.enhanceFailCount ?? 0;
                          const effRate = getEffectiveEnhanceSuccessRate(nextEnhanceRow.successRate, fails);
                          const bonusPct = Math.max(0, effRate - nextEnhanceRow.successRate);
                          return (
                            <>
                              <div className="text-[20px] font-extrabold my-1 tabular-nums flex items-baseline gap-1.5">
                                <span>{effRate}%</span>
                                {bonusPct > 0 && (
                                  <span className="text-[11px] font-bold text-[#2F7D5B]">
                                    (+{bonusPct}% 보정)
                                  </span>
                                )}
                              </div>
                              <div className="h-2 rounded-full bg-[#EADFC8] overflow-hidden">
                                <div
                                  className="h-full bg-[#E5A032] rounded-full"
                                  style={{ width: `${effRate}%` }}
                                />
                              </div>
                              {fails > 0 && (
                                <div className="text-[11px] text-[#8A8DA0] mt-1 tabular-nums">
                                  실패 {fails}회 누적 (+{ENHANCE_FAIL_PITY_STEP}%/회)
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      <div className="bg-white border border-[#EADFC8] rounded-xl p-3.5">
                        <div className="text-[12px] font-bold text-[#4A5170]">소모 골드</div>
                        <div className="text-[20px] font-extrabold my-1 tabular-nums">
                          {nextEnhanceRow.goldCost.toLocaleString()} G
                        </div>
                        <div className="text-[12px] text-[#8A8DA0] tabular-nums">
                          보유 {profile.gold.toLocaleString()} G
                        </div>
                      </div>
                    </div>
                    <div className="bg-white border border-[#EADFC8] rounded-xl p-3.5 flex items-center justify-between text-[13px] tabular-nums">
                      <span className="text-[#4A5170] font-semibold">필요 강화석</span>
                      <span className={stones >= nextEnhanceRow.stoneCost ? 'font-extrabold' : 'font-extrabold text-[#B5483F]'}>
                        {stones} / {nextEnhanceRow.stoneCost}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="bg-white border border-[#EADFC8] rounded-xl p-4 text-[13px] font-bold text-[#2F7D5B] text-center">
                    최대 강화 단계에 도달했습니다.
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white border border-[#EADFC8] rounded-xl p-6 text-[13px] text-[#8A8DA0] text-center">
                강화할 장비를 선택해 주세요.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RECOVERY CODE */}
      {tab === 'backup' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#EADFC8] rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold text-[#4A5170]">내 계정 복구 코드</div>
              <div className="text-[16px] font-extrabold tracking-wider mt-1">
                {profile.recoveryCode ?? '생성 중'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-[10px] border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#2F7D5B]" /> : <Copy className="w-4 h-4" />}
              {copied ? '복사됨' : '복사'}
            </button>
          </div>
          <form onSubmit={handleRestore} className="bg-white border border-[#EADFC8] rounded-xl p-4 flex gap-2">
            <input
              value={restoreInput}
              onChange={(e) => setRestoreInput(e.target.value)}
              placeholder="복구 코드 입력"
              className="flex-1 px-3 py-2 rounded-[10px] border border-[#D9C5A0] bg-[#FAF6EE] text-[13px]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[#191610] text-[13px] font-bold cursor-pointer"
            >
              불러오기
            </button>
          </form>
          {feedback && (
            <div className={`text-[12px] font-bold ${feedback.good ? 'text-[#2F7D5B]' : 'text-[#B5483F]'}`}>
              {feedback.text}
            </div>
          )}
        </div>
      )}
    </DraggableModalShell>
  );
};
