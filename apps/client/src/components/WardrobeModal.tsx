import React, { useState } from 'react';
import { Download, Check } from 'lucide-react';
import type { AvatarAppearance, CharacterProfile, EquipSlot, HairStyleId } from '@moratorium/shared';
import {
  EQUIP_SLOTS,
  EYE_PRESETS,
  HAIR_PRESETS,
  HAIR_STYLES,
  OUTFIT_META,
  OUTFIT_PRESETS,
  SKIN_PRESETS,
  SLOT_DEFS,
  STARTER_CLASSES,
  WEAPON_META,
  applyCosmetic,
  getCosmeticName,
  getCosmeticsForSlot,
  resolveAvatarLayers,
} from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { renderShareCardPng } from '../game/avatarRenderer';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onSave: (nextAppearance: AvatarAppearance, didDye: boolean) => void;
}

type WardrobeTab = 'hair' | 'dye' | EquipSlot;

const SLOT_ACCENT: Record<EquipSlot, string> = {
  weapon: '#3B6FB6',
  head: '#7A4FB0',
  face: '#B04F8A',
  neck: '#B0714F',
  top: '#E5A032',
  bottom: '#4F9E78',
  gloves: '#4F86B0',
  shoes: '#8A6B3C',
};

/** Whether a cosmetic id is owned. Outfits/weapons/legacy accessories use the profile unlock lists; newer cosmetics are open. */
function isCosmeticUnlocked(profile: CharacterProfile, slot: EquipSlot, id: string): boolean {
  if (slot === 'top') return profile.unlockedOutfits.includes(id as never);
  if (slot === 'weapon') return profile.unlockedWeapons.includes(id as never);
  if (profile.unlockedAccessories.includes(id as never)) return true;
  return !['sun_halo', 'blue_ribbon', 'royal_cape', 'dawn_scarf'].includes(id);
}

export const WardrobeModal: React.FC<Props> = ({ profile, onClose, onSave }) => {
  const [draft, setDraft] = useState<AvatarAppearance>({ ...profile.appearance });
  const [tab, setTab] = useState<WardrobeTab>('hair');
  const [savedToast, setSavedToast] = useState(false);

  const cls = STARTER_CLASSES[profile.classId];
  const outfitBonus = OUTFIT_META[draft.outfit];
  const weaponBonus = WEAPON_META[draft.weapon];
  const totalHp = cls.baseHp + (profile.level - 1) * 22 + outfitBonus.hpBonus;
  const totalAtk = cls.baseAtk + (profile.level - 1) * 4 + weaponBonus.atkBonus;
  const totalDef = cls.baseDef + (profile.level - 1) * 2 + outfitBonus.defBonus;

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(profile.appearance);

  const handleReset = () => {
    setDraft({ ...profile.appearance });
  };

  const handleSave = () => {
    const didDye =
      draft.hairColor !== profile.appearance.hairColor ||
      draft.eyeColor !== profile.appearance.eyeColor ||
      draft.outfitPrimary !== profile.appearance.outfitPrimary ||
      draft.outfitSecondary !== profile.appearance.outfitSecondary ||
      draft.accentColor !== profile.appearance.accentColor;

    onSave(draft, didDye);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleDownloadCard = () => {
    const tempProfile: CharacterProfile = {
      ...profile,
      appearance: draft,
    };
    const dataUrl = renderShareCardPng(tempProfile);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `moratorium_${tempProfile.nickname}_card.png`;
    a.click();
  };

  return (
    <DraggableModalShell
      eyebrow="Wardrobe"
      title="옷장"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[12px] text-[#4A5170] flex items-center gap-2">
            {savedToast ? (
              <span className="text-[#2F7D5B] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> 저장되었습니다
              </span>
            ) : (
              <span>{hasChanges ? '변경 사항 있음' : `HP ${totalHp} · ATK ${totalAtk} · DEF ${totalDef}`}</span>
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="px-3 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 카드 저장
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
          >
            적용
          </button>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        {/* Left Avatar Preview (flat #F3ECDD, zero gradient) */}
        <div className="w-full sm:w-[196px] shrink-0">
          <div className="h-[296px] bg-[#F3ECDD] border border-[#D9C5A0] rounded-xl relative flex flex-col items-center justify-center overflow-hidden">
            <AvatarPreviewCanvas appearance={draft} scale={1.9} state="idle" />
            <div className="absolute inset-x-0 bottom-3 text-center text-[12px] font-bold text-[#4A5170]">
              {profile.nickname}
            </div>
          </div>
        </div>

        {/* Right Tabs + Tall Horizontal Cards / Dye */}
        <div className="flex-1 min-w-0 w-full">
          <div className="inline-flex flex-wrap bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5 mb-3">
            {(
              [
                { id: 'hair', label: '헤어' },
                ...EQUIP_SLOTS.map((s) => ({ id: s, label: SLOT_DEFS[s].label })),
                { id: 'dye', label: '염색' },
              ] as { id: WardrobeTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-[13px] cursor-pointer ${
                  tab === t.id
                    ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                    : 'text-[#4A5170] font-semibold'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Hair / Outfit / Weapon / Accessory: Tall Vertical Image Cards in 1-row Horizontal Scroll */}
          {tab === 'hair' && (
            <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
              {HAIR_STYLES.map((hs) => {
                const active = draft.hairStyle === hs.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, hairStyle: hs.id as HairStyleId }))}
                    className={`relative flex-none w-[112px] h-[244px] rounded-xl bg-[#F3ECDD] overflow-hidden flex flex-col justify-between p-0 text-left cursor-pointer ${
                      active ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                    }`}
                  >
                    <div className="h-[3px] w-full bg-[#8A8DA0]" />
                    <div className="flex-1 flex items-center justify-center pointer-events-none">
                      <AvatarPreviewCanvas appearance={{ ...draft, hairStyle: hs.id as HairStyleId }} scale={1.15} state="idle" />
                    </div>
                    <div className="bg-[#1A2238]/85 text-white px-2 py-2">
                      <div className="text-[12px] font-bold truncate">{hs.name}</div>
                      <div className="text-[11px] text-[#F2D694] mt-0.5">{active ? '착용 중' : '보유'}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* 8-slot cosmetic tabs (data-driven from EQUIP_SLOTS / COSMETIC_DEFS) */}
          {tab !== 'hair' && tab !== 'dye' && (() => {
            const slot: EquipSlot = tab;
            const layers = resolveAvatarLayers(draft);
            const currentId = draft.cosmetics?.[slot] ?? layers.slots[slot];
            const canClear = slot !== 'top' && slot !== 'weapon';
            const options = getCosmeticsForSlot(slot).filter((c) => isCosmeticUnlocked(profile, slot, c.id));
            const isHidden = Boolean(draft.hiddenCosmetics?.[slot]);
            const subLabel = (id: string) => {
              if (slot === 'top') return `HP+${OUTFIT_META[id as keyof typeof OUTFIT_META]?.hpBonus ?? 0} DEF+${OUTFIT_META[id as keyof typeof OUTFIT_META]?.defBonus ?? 0}`;
              if (slot === 'weapon') return `ATK +${WEAPON_META[id as keyof typeof WEAPON_META]?.atkBonus ?? 0}`;
              return '보유';
            };
            const cards: { id: string | null; name: string }[] = [
              ...(canClear ? [{ id: null, name: '착용 안 함' }] : []),
              ...options.map((c) => ({ id: c.id, name: c.name })),
            ];
            return (
              <div>
                {SLOT_DEFS[slot].hideable && (
                  <label className="flex items-center gap-2 mb-2 text-[12px] font-semibold text-[#4A5170] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isHidden}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          hiddenCosmetics: { ...(d.hiddenCosmetics ?? {}), [slot]: e.target.checked },
                        }))
                      }
                      className="w-4 h-4 accent-[#E5A032]"
                    />
                    {SLOT_DEFS[slot].label} 외형 숨기기
                    {(slot === 'top' || slot === 'bottom') && (
                      <span className="text-[11px] text-[#8A8DA0]">(기본 의상으로 표시)</span>
                    )}
                  </label>
                )}
                <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
                  {cards.map((card) => {
                    const active = (card.id ?? null) === (currentId ?? null);
                    return (
                      <button
                        key={card.id ?? 'none'}
                        type="button"
                        onClick={() =>
                          setDraft((d) => {
                            const next = applyCosmetic(d, slot, card.id);
                            if (d.hiddenCosmetics?.[slot]) {
                              return {
                                ...next,
                                hiddenCosmetics: { ...(next.hiddenCosmetics ?? {}), [slot]: false },
                              };
                            }
                            return next;
                          })
                        }
                        className={`relative flex-none w-[112px] h-[220px] rounded-xl bg-[#F3ECDD] overflow-hidden flex flex-col justify-between p-0 text-left cursor-pointer ${
                          active ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                        }`}
                      >
                        <div className="h-[3px] w-full" style={{ backgroundColor: SLOT_ACCENT[slot] }} />
                        <div className="flex-1 flex items-center justify-center pointer-events-none">
                          <AvatarPreviewCanvas
                            appearance={{
                              ...applyCosmetic(draft, slot, card.id),
                              hiddenCosmetics: { ...(draft.hiddenCosmetics ?? {}), [slot]: false },
                            }}
                            scale={1.05}
                            state="idle"
                          />
                        </div>
                        <div className="bg-[#1A2238]/85 text-white px-2 py-2">
                          <div className="text-[12px] font-bold truncate">{card.name}</div>
                          <div className="text-[11px] text-[#F2D694] mt-0.5">
                            {active ? (isHidden ? '숨김 중' : '착용 중') : card.id ? subLabel(card.id) : getCosmeticName(slot, null)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Dye Tab: Flat Color Swatches */}
          {tab === 'dye' && (
            <div className="space-y-3 h-[244px] overflow-y-auto no-scrollbar pr-1">
              {[
                { label: '머리색', key: 'hairColor' as const, presets: HAIR_PRESETS },
                { label: '눈동자', key: 'eyeColor' as const, presets: EYE_PRESETS },
                { label: '의상 주색', key: 'outfitPrimary' as const, presets: OUTFIT_PRESETS },
                { label: '의상 보조', key: 'outfitSecondary' as const, presets: OUTFIT_PRESETS },
                { label: '피부색', key: 'skinColor' as const, presets: SKIN_PRESETS },
              ].map((row) => (
                <div key={row.key} className="bg-white border border-[#EADFC8] rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#4A5170] w-16 shrink-0">{row.label}</span>
                  <div className="flex items-center gap-1.5 flex-wrap flex-1">
                    {row.presets.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, [row.key]: hex }))}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full cursor-pointer ${
                          draft[row.key].toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-[#E5A032] ring-offset-1'
                            : 'border border-[#D9C5A0]'
                        }`}
                        title={hex}
                      />
                    ))}
                  </div>
                  <input
                    type="color"
                    value={draft[row.key]}
                    onChange={(e) => setDraft((d) => ({ ...d, [row.key]: e.target.value }))}
                    className="w-7 h-7 rounded border border-[#D9C5A0] bg-white cursor-pointer shrink-0"
                    title="커스텀 HEX 선택"
                  />
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </DraggableModalShell>
  );
};
