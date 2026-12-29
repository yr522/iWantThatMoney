import React, { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import type { CharacterProfile, EquipSlot, EquipmentItem, ItemRarity } from '@moratorium/shared';
import {
  BAG_MAX_SLOTS,
  ENHANCE_FAIL_PITY_STEP,
  ENHANCE_TABLE,
  EQUIP_SLOTS,
  RARITY_META,
  SET_PIECE_COUNT,
  SLOT_DEFS,
  combatPowerDeltaForItem,
  computeCombatPower,
  computeEquippedBonus,
  createEmptyGear,
  getEffectiveEnhanceSuccessRate,
  getEffectiveItemStats,
  isPreciousGear,
} from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';
import { GearIcon } from './GameIcon';
import { DetailStrip, EmptyCell, ItemCell, bagCard, gridBox, gridCols } from './BagParts';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { DismantleBar } from './DismantleBar';

import { BagContents, type BagActions } from './BagContents';

const sections = ['장비', '소비', '재료', '아바타'] as const;
interface Props extends BagActions {
  initialTab?: 'bag' | 'enhance';
  profile: CharacterProfile;
  onClose: () => void;
  onEquip: (item: EquipmentItem) => void;
  onUnequip: (slot: EquipSlot) => void;
  /** Equip the highest combat-power loadout; returns how many slots changed and the power before/after. */
  onAutoEquip: () => { changed: number; before: number; after: number } | null | Promise<{ changed: number; before: number; after: number } | null>;
  onEnhance: (itemId: string) => { ok: boolean; success?: boolean; msg: string } | Promise<{ ok: boolean; success?: boolean; msg: string }>;
  onDismantleItem: (itemId: string) => void;
  onBulkDismantle: (maxRarity: ItemRarity) => void;
  onToggleAutoDismantle: (enabled: boolean) => void;
}

// Labels / set-vs-standalone come from the single SLOT_DEFS table (no local slot constants)
const SLOT_LIST = EQUIP_SLOTS;
const slotLabel = (slot: EquipSlot) => SLOT_DEFS[slot].label;

/** 세트/단품 tag — neutral outline so rarity colors stay the only colored accents. */
const SlotKindBadge: React.FC<{ slot: EquipSlot }> = ({ slot }) => (
  <span className="text-[10px] font-bold px-1 rounded border border-ui-line-strong text-ui-text-2 leading-tight">
    {SLOT_DEFS[slot].isSetSlot ? '세트' : '단품'}
  </span>
);

/** Small rarity dot (desaturated by the panel, never a full colored surface). */
const RarityDot: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => (
  <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${className}`} style={{ backgroundColor: color }} />
);

/** Stat rows shared by the bag detail strip and the enhance preview. */
function statRows(s: ReturnType<typeof getEffectiveItemStats>): { label: string; value: string; key: keyof typeof s }[] {
  const rows: { label: string; value: string; key: keyof typeof s }[] = [];
  if (s.atk > 0) rows.push({ key: 'atk', label: '공격력', value: `+${s.atk}` });
  if (s.def > 0) rows.push({ key: 'def', label: '방어력', value: `+${s.def}` });
  if (s.hp > 0) rows.push({ key: 'hp', label: '최대 HP', value: `+${s.hp}` });
  if (s.critRate > 0) rows.push({ key: 'critRate', label: '치명타 확률', value: `+${s.critRate}%` });
  if (s.critDamage > 0) rows.push({ key: 'critDamage', label: '치명타 피해', value: `+${s.critDamage}%` });
  return rows;
}

const card = bagCard;

const slotTip = (item: EquipmentItem) =>
  `${item.name} +${item.enhanceLevel} · ${RARITY_META[item.rarity].label} · ${slotLabel(item.slot)}`;

export const InventoryModal: React.FC<Props> = ({
  initialTab = 'bag',
  profile,
  onClose,
  onEquip,
  onUnequip,
  onAutoEquip,
  onEnhance,
  onDismantleItem,
  onBulkDismantle,
  onToggleAutoDismantle, onEat, onWear, onLook,
}) => {
  const tab = initialTab;
  const [section, setSection] = useState<typeof sections[number]>('장비');
  const [filter, setFilter] = useState('전체');
  const [selected, setSelected] = useState<{ item: EquipmentItem; equipped: boolean } | null>(null);
  const [clearTick, setClearTick] = useState(0);
  /** Enhanced or rare+ gear needs a second click: dismantling cannot be undone. */
  const [confirmDismantleId, setConfirmDismantleId] = useState<string | null>(null);
  useEffect(() => setConfirmDismantleId(null), [selected]);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);

  const inventory = profile.inventory ?? [];
  const gearItems = useMemo(() => inventory.filter(item => {
    const group = item.slot === 'weapon' ? '무기' : SLOT_DEFS[item.slot].isSetSlot ? '방어구' : '장신구';
    return tab === 'enhance' || filter === '전체' || group === filter;
  }), [inventory, filter, tab]);
  const equipped = useMemo(() => ({ ...createEmptyGear(), ...profile.equippedGear }), [profile.equippedGear]);
  const stones = profile.enhanceStones ?? 0;
  const equippedSummary = useMemo(() => computeEquippedBonus(equipped, profile.level), [equipped, profile.level]);
  const combatPower = useMemo(() => computeCombatPower(profile), [profile]);
  // Power change per bag item if it replaced its slot (only wearable items get an upgrade marker)
  const bagDeltas = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of inventory) m.set(it.id, combatPowerDeltaForItem(profile, it));
    return m;
  }, [profile, inventory]);
  const [bagNotice, setBagNotice] = useState<{ text: string; good: boolean; id: number } | null>(null);

  const handleAutoEquip = async () => {
    const r = await onAutoEquip();
    if (!r) return;
    setBagNotice(
      r.changed > 0
        ? { text: `${r.changed}개 부위 교체 · 전투력 ${r.before.toLocaleString()} → ${r.after.toLocaleString()}`, good: true, id: Date.now() }
        : { text: "이미 가장 강한 장비를 장착 중입니다.", good: false, id: Date.now() },
    );
  };

  // All gear candidates for Enhance tab (equipped first, then bag)
  const enhanceCandidates = useMemo(() => {
    const list: { item: EquipmentItem; equipped: boolean }[] = [];
    SLOT_LIST.forEach((s) => {
      if (equipped[s]) list.push({ item: equipped[s]!, equipped: true });
    });
    gearItems.forEach((item) => list.push({ item, equipped: false }));
    return list;
  }, [equipped, gearItems]);

  // Keep selected item synced with latest state; default to first available item
  const activeSelected = useMemo(() => {
    if (selected) {
      if (selected.equipped) {
        const cur = equipped[selected.item.slot];
        if (cur && cur.id === selected.item.id) return { item: cur, equipped: true };
      } else {
        const cur = gearItems.find((i) => i.id === selected.item.id);
        if (cur) return { item: cur, equipped: false };
      }
    }
    return enhanceCandidates[0] ?? null;
  }, [selected, equipped, gearItems, enhanceCandidates]);

  // 가방 탭은 기본 선택이 없다(선택 안 함 = 상세 칸 없음). 강화 탭만 첫 장비를 기본으로 쓴다.
  const bagSel = useMemo(() => {
    if (!selected) return null;
    if (selected.equipped) {
      const cur = equipped[selected.item.slot];
      return cur && cur.id === selected.item.id ? { item: cur, equipped: true } : null;
    }
    const cur = gearItems.find((i) => i.id === selected.item.id);
    return cur ? { item: cur, equipped: false } : null;
  }, [selected, equipped, gearItems]);

  const nextEnhanceRow = activeSelected ? (ENHANCE_TABLE.find((r) => r.level === activeSelected.item.enhanceLevel + 1) ?? null) : null;

  const activeStats = activeSelected ? getEffectiveItemStats(activeSelected.item) : null;
  const nextStats =
    activeSelected && nextEnhanceRow
      ? getEffectiveItemStats({ ...activeSelected.item, enhanceLevel: activeSelected.item.enhanceLevel + 1 })
      : null;

  const handleDoEnhance = async () => {
    if (!activeSelected) return;
    const res = await onEnhance(activeSelected.item.id);
    setFeedback({ text: res.msg, good: Boolean(res.ok && res.success) });
  };

  // 칸 56개(8열×7줄)를 모두 그린다. 예전 저장본이 더 들고 있으면 그만큼 늘려 보여준다.
  const bagGridSlots = Array.from({ length: Math.max(BAG_MAX_SLOTS, gearItems.length) }, (_, idx) => gearItems[idx] ?? null);

  const sel = tab === 'enhance' ? activeSelected : bagSel;
  const levelLocked = sel ? profile.level < (sel.item.levelReq ?? 1) : false;

  return (
    <DraggableModalShell
      tone="theme"
      variant="default"
      eyebrow={tab === 'enhance' ? 'Enhance' : 'Inventory'}
      title={tab === 'enhance' ? '강화' : '가방'}
      onClose={onClose}
      currencies={{ gold: profile.gold, starShards: profile.starShards }}
      footer={
        tab === 'enhance' ? (
          <>
            <span className="mr-auto text-[13px] text-ui-text-2">
              {feedback ? (
                <span className={`font-bold ${feedback.good ? 'text-ui-success' : 'text-ui-danger'}`}>{feedback.text}</span>
              ) : (
                `보유 강화석 ${stones}개`
              )}
            </span>
            <button
              type="button"
              disabled={!sel || !nextEnhanceRow}
              onClick={handleDoEnhance}
              className="ui-btn-point px-5 h-10 text-[14px]"
            >
              강화 실행
            </button>
          </>
        ) : undefined
      }
    >
      {/* ================= BAG ================= */}
      {tab === 'bag' && (
        <div
          className="flex flex-col sm:flex-row gap-4 text-ui-text md:min-h-[420px]"
          onClick={(e) => {
            // 버튼·입력·팝업·상세 칸 안을 누른 게 아니면(빈 곳) 선택 취소
            if ((e.target as HTMLElement).closest('button, input, label, [role=dialog], [role=listbox], section[aria-label="선택한 아이템"]')) return;
            setSelected(null);
            setClearTick((t) => t + 1);
          }}
        >
            {/* 왼쪽: 캐릭터와 좌우 4칸씩. 장착 중은 보관 칸보다 크게 */}
            <section className="sm:w-[300px] shrink-0 flex flex-col gap-3" aria-label="장착 중">
              <div className="flex items-stretch gap-2">
                {[SLOT_LIST.slice(0, 4), SLOT_LIST.slice(4)].map((col, ci) => (
                  <React.Fragment key={ci}>
                    {ci === 1 && (
                      <div className="flex-1 min-w-0 max-sm:h-[242px] rounded-[10px] bg-ui-sunken border border-ui-line flex items-center justify-center overflow-hidden relative">
                        <div className="absolute inset-0 flex items-center justify-center"><AvatarPreviewCanvas appearance={profile.appearance} scale={3} state="idle" /></div>
                        <div className="absolute inset-x-0 bottom-1.5 text-center text-[11px] font-bold text-ui-text-2 truncate px-1">{profile.nickname}</div>
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      {col.map((slot) => {
                        const eq = equipped[slot];
                        const isSel = Boolean(section === '장비' && sel?.equipped && sel.item.slot === slot);
                        const size = 'w-14 h-14 sm:w-[60px] sm:h-[60px]';
                        return eq ? (
                          <ItemCell
                            key={slot}
                            className={size}
                            selected={isSel}
                            title={slotTip(eq)}
                            onClick={() => {
                              if (isSel) return setSelected(null);
                              setSection('장비');
                              setSelected({ item: eq, equipped: true });
                            }}
                            bar={RARITY_META[eq.rarity].color}
                            topRight={`+${eq.enhanceLevel}`}
                          >
                            <GearIcon slot={slot} itemName={eq.name} className="w-10 h-10" alt={eq.name} />
                          </ItemCell>
                        ) : (
                          <ItemCell key={slot} className={size} empty title={`${slotLabel(slot)} · 비어 있음`}>
                            <GearIcon slot={slot} className="w-8 h-8 opacity-40" alt="" />
                          </ItemCell>
                        );
                      })}
                    </div>
                  </React.Fragment>
                ))}
              </div>

              {/* 전투력 · 자동 장착: 캐릭터 바로 밑, 눈이 한 군데서 끝나도록 */}
              <div className={`${card} flex-1 min-h-[72px] flex flex-col items-center justify-center gap-2 px-3 py-3`}>
                <span className="text-[12px] font-bold text-ui-text-2">전투력</span>
                <span className="text-[32px] font-extrabold tabular-nums leading-none">{combatPower.toLocaleString()}</span>
                <div className="relative">
                  <button type="button" onClick={handleAutoEquip} className="ui-btn-point ui-btn-square h-9 px-4 text-[13px] mt-1">
                    최적 장비 자동 장착
                  </button>
                  {bagNotice && (
                    <span
                      key={bagNotice.id}
                      role="status"
                      onAnimationEnd={() => setBagNotice(null)}
                      className={`ui-float-note pointer-events-none absolute left-1/2 top-1 z-20 whitespace-nowrap rounded-md border border-ui-line-strong bg-ui-panel-solid px-2.5 py-1 text-[12px] font-bold shadow ${bagNotice.good ? 'text-ui-success' : 'text-ui-text-2'}`}
                    >
                      {bagNotice.text}
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="flex-1 min-w-0 flex flex-col gap-3" aria-label="가방">
              {/* 분류 탭: 예전 전체/무기/방어구/장신구 필터 자리. 오른쪽 ≡ 는 분류 옵션 자리(기능은 아직 없음) */}
              <div className="flex items-center gap-1.5">
                <nav className="flex-1 grid grid-cols-4 gap-1 bg-ui-sunken p-1 rounded-xl" aria-label="가방 분류">
                  {sections.map(s => (
                    <button key={s} type="button" aria-pressed={section === s} onClick={() => setSection(s)}
                      className={'h-8 rounded-lg font-bold text-[13px] cursor-pointer ' + (section === s
                        ? 'bg-ui-text text-ui-panel-solid shadow-sm' : 'text-ui-text-2')}>{s}</button>
                  ))}
                </nav>
                <button type="button" disabled title="분류 옵션 (준비 중)" aria-label="분류 옵션"
                  className="ui-btn-sub w-8 h-8 shrink-0 flex items-center justify-center">
                  <Menu className="w-4 h-4" />
                </button>
              </div>
              {section === '장비' ? (
                <>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-h-7">
                <span className="text-[12px] font-bold text-ui-text-2 tabular-nums">장비 보관 ({inventory.length}/{BAG_MAX_SLOTS})</span>
                <DismantleBar
                  items={inventory}
                  autoOn={Boolean(profile.autoDismantleBelowRare)}
                  onToggleAuto={onToggleAutoDismantle}
                  onBulk={onBulkDismantle}
                />
              </div>
              <div className={gridBox(Boolean(sel))}>
              <div className={gridCols}>
                {bagGridSlots.map((item, idx) => {
                  if (!item) return <EmptyCell key={`empty_${idx}`} />;
                  const isSel = Boolean(!sel?.equipped && sel?.item.id === item.id);
                  const up = (bagDeltas.get(item.id) ?? 0) > 0 && profile.level >= (item.levelReq ?? 1);
                  return (
                    <ItemCell
                      key={item.id}
                      selected={isSel}
                      title={slotTip(item)}
                      onClick={() => setSelected(isSel ? null : { item, equipped: false })}
                      bar={RARITY_META[item.rarity].color}
                      topLeft={up ? <span className="text-ui-success text-[9px]" aria-label="전투력 상승">▲</span> : undefined}
                    >
                      <GearIcon slot={item.slot} itemName={item.name} className="w-5 h-5" alt={item.name} />
                    </ItemCell>
                  );
                })}
              </div>
              </div>

              {/* 상세 띠 */}
              {sel && (
<div className="flex-1 flex flex-col [&>section]:flex-1">
              <DetailStrip
                stacked
                empty="선택한 아이템이 없습니다."
                icon={sel && <GearIcon slot={sel.item.slot} itemName={sel.item.name} className="w-8 h-8" alt={sel.item.name} />}
                head={sel && (<>
                  <RarityDot color={RARITY_META[sel.item.rarity].color} />
                  {RARITY_META[sel.item.rarity].label} · {slotLabel(sel.item.slot)}
                  <SlotKindBadge slot={sel.item.slot} />
                </>)}
                title={sel && `${sel.item.name} +${sel.item.enhanceLevel}`}
                sub={sel && (<>
                  <span className={levelLocked ? 'text-ui-danger font-bold' : 'text-ui-text-2'}>요구 Lv.{sel.item.levelReq ?? 1}</span>
                  {sel.item.setName && <span className="text-ui-text-2 truncate">· {sel.item.setName}</span>}
                  <span className="text-ui-text-3">· {sel.equipped ? '장착 중' : '가방 보관'}</span>
                </>)}
                body={sel && activeStats && (<>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                    {!sel.equipped && (() => {
                      const d = bagDeltas.get(sel.item.id) ?? 0;
                      return (
                        <span className="text-ui-text-2">
                          장착 시 전투력{' '}
                          <b className={d > 0 ? 'text-ui-success' : d < 0 ? 'text-ui-danger' : 'text-ui-text'}>
                            {d > 0 ? '+' : d < 0 ? '−' : '±'}{Math.abs(d).toLocaleString()}
                          </b>
                        </span>
                      );
                    })()}
                    {statRows(activeStats).map((r) => (
                      <span key={r.key} className="text-ui-text-2">{r.label} <b className="text-ui-text">{r.value}</b></span>
                    ))}
                  </div>
                  {sel.item.affixes && sel.item.affixes.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {sel.item.affixes.map((af, idx) => (
                        <span key={`${af.kind}_${idx}`} className="text-[11px] font-semibold bg-ui-sunken rounded-md px-2 py-0.5 tabular-nums">
                          {af.kind === 'unique' ? '★' : '✦'} {af.label}{' '}
                          <span className="text-ui-point">
                            {[
                              af.atk ? `공+${af.atk}` : '',
                              af.def ? `방+${af.def}` : '',
                              af.hp ? `HP+${af.hp}` : '',
                              af.critRate ? `치확+${af.critRate}%` : '',
                              af.critDamage ? `치피+${af.critDamage}%` : '',
                            ].filter(Boolean).join(' ')}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                  {equippedSummary.activeSets.map((s) => (
                    <div key={s.set.id} className="text-[11px] leading-snug">
                      <b>{s.set.name} ({s.count}/{SET_PIECE_COUNT})</b>{' '}
                      <span className={s.has2 ? 'text-ui-success' : 'text-ui-text-3'}>2세트: {s.set.bonus2.summary}</span>{' '}
                      <span className={s.has4 ? 'text-ui-success' : 'text-ui-text-3'}>4세트: {s.set.bonus4.summary}</span>
                    </div>
                  ))}
                </>)}
                actions={sel && (sel.equipped ? (
                  <button type="button" onClick={() => onUnequip(sel.item.slot)} className="ui-btn-sub flex-1 h-9 text-[13px]">해제</button>
                ) : (<>
                  <button type="button" disabled={levelLocked} onClick={() => onEquip(sel.item)} className="ui-btn-point ui-btn-square flex-[3] h-9 text-[13px]">
                    {levelLocked ? `Lv.${sel.item.levelReq} 필요` : '장착'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isPreciousGear(sel.item) && confirmDismantleId !== sel.item.id) return setConfirmDismantleId(sel.item.id);
                      onDismantleItem(sel.item.id);
                    }}
                    className="ui-btn-sub flex-[2] h-8 text-[12px]"
                  >
                    {confirmDismantleId === sel.item.id ? '정말 분해?' : '분해'}
                  </button>
                </>))}
              />
              </div>
)}
                </>
              ) : (
                <BagContents key={section} section={section} profile={profile} clearTick={clearTick} onEat={onEat} onWear={onWear} onLook={onLook} />
              )}
            </section>
        </div>
      )}

      {/* ================= ENHANCE ================= */}
      {tab === 'enhance' && (
        <div className="flex flex-col sm:flex-row gap-4 items-start text-ui-text">
          <div className="w-full sm:w-[216px] shrink-0 space-y-1.5 max-h-[360px] overflow-y-auto ui-scroll pr-0.5">
            {enhanceCandidates.length === 0 ? (
              <div className={`${card} p-4 text-[13px] text-ui-text-3 text-center`}>강화할 장비가 없습니다.</div>
            ) : (
              enhanceCandidates.map((entry) => {
                const isSel = sel?.item.id === entry.item.id && sel.equipped === entry.equipped;
                return (
                  <button
                    key={`${entry.equipped ? 'eq' : 'bag'}_${entry.item.id}`}
                    type="button"
                    onClick={() => setSelected(entry)}
                    className={`w-full text-left rounded-xl flex items-center gap-2.5 px-3 py-2.5 cursor-pointer transition border ${
                      isSel ? 'bg-ui-point-soft border-ui-point' : 'bg-ui-raised border-ui-line hover:border-ui-line-strong'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-ui-sunken border border-ui-line flex items-center justify-center shrink-0">
                      <GearIcon slot={entry.item.slot} itemName={entry.item.name} className="w-6 h-6" alt={entry.item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold truncate">{entry.item.name}</div>
                      <div className="flex items-center gap-1 text-[11px] text-ui-text-3">
                        <RarityDot color={RARITY_META[entry.item.rarity].color} />
                        {slotLabel(entry.item.slot)} {entry.equipped ? '· 장착' : ''}
                      </div>
                    </div>
                    <span className={`text-[12px] font-bold tabular-nums ${isSel ? 'text-ui-point' : 'text-ui-text-2'}`}>
                      +{entry.item.enhanceLevel}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex-1 min-w-0 w-full space-y-2.5">
            {sel && activeStats ? (
              <>
                <div className={`${card} p-4`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-ui-text-3">선택 장비</div>
                      <div className="text-[16px] font-extrabold truncate">{sel.item.name}</div>
                    </div>
                    <div className="text-[20px] font-extrabold tabular-nums shrink-0">
                      +{sel.item.enhanceLevel}{' '}
                      {nextEnhanceRow && (
                        <>
                          <span className="text-ui-text-3">→</span> <span className="text-ui-point">+{nextEnhanceRow.level}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="divide-y divide-ui-line text-[13px] tabular-nums">
                    {statRows(activeStats).map((r) => {
                      const pct = r.key === 'critRate' || r.key === 'critDamage';
                      const cur = activeStats[r.key];
                      const nxt = nextStats?.[r.key] ?? cur;
                      return (
                        <div key={r.key} className="flex items-center py-2">
                          <span className="flex-1 text-ui-text-2 font-semibold">{r.label}</span>
                          <span className="text-ui-text-2 w-14 text-right">{pct ? `+${cur}%` : cur}</span>
                          <span className="w-7 text-center text-ui-text-3">→</span>
                          <span className={`w-14 text-right font-extrabold ${nxt !== cur ? 'text-ui-point' : ''}`}>
                            {pct ? `+${nxt}%` : nxt}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {nextEnhanceRow ? (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className={`${card} p-3.5`}>
                        <div className="text-[12px] font-bold text-ui-text-2">성공 확률</div>
                        {(() => {
                          const fails = sel.item.enhanceFailCount ?? 0;
                          const effRate = getEffectiveEnhanceSuccessRate(nextEnhanceRow.successRate, fails);
                          const bonusPct = Math.max(0, effRate - nextEnhanceRow.successRate);
                          return (
                            <>
                              <div className="text-[20px] font-extrabold my-1 tabular-nums flex items-baseline gap-1.5">
                                <span>{effRate}%</span>
                                {bonusPct > 0 && <span className="text-[11px] font-bold text-ui-success">(+{bonusPct}% 보정)</span>}
                              </div>
                              <div className="ui-track h-2">
                                <span style={{ width: `${effRate}%` }} />
                              </div>
                              {fails > 0 && (
                                <div className="text-[11px] text-ui-text-3 mt-1 tabular-nums">
                                  실패 {fails}회 누적 (+{ENHANCE_FAIL_PITY_STEP}%/회)
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      <div className={`${card} p-3.5`}>
                        <div className="text-[12px] font-bold text-ui-text-2">소모 골드</div>
                        <div className="text-[20px] font-extrabold my-1 tabular-nums">{nextEnhanceRow.goldCost.toLocaleString()} G</div>
                        <div className="text-[12px] text-ui-text-3 tabular-nums">보유 {profile.gold.toLocaleString()} G</div>
                      </div>
                    </div>
                    <div className={`${card} p-3.5 flex items-center justify-between text-[13px] tabular-nums`}>
                      <span className="text-ui-text-2 font-semibold">필요 강화석</span>
                      <span className={`font-extrabold ${stones >= nextEnhanceRow.stoneCost ? '' : 'text-ui-danger'}`}>
                        {stones} / {nextEnhanceRow.stoneCost}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className={`${card} p-4 text-[13px] font-bold text-ui-success text-center`}>최대 강화 단계에 도달했습니다.</div>
                )}
              </>
            ) : (
              <div className={`${card} p-6 text-[13px] text-ui-text-3 text-center`}>강화할 장비를 선택해 주세요.</div>
            )}
          </div>
        </div>
      )}
    </DraggableModalShell>
  );
};
