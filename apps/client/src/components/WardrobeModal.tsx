import React, { useState } from 'react';
import { X, Download, Sparkles, Check } from 'lucide-react';
import type { AccessoryId, AvatarAppearance, CharacterProfile, HairStyleId, OutfitId, WeaponId } from '@moratorium/shared';
import {
  ACCESSORY_META,
  EYE_PRESETS,
  HAIR_PRESETS,
  HAIR_STYLES,
  OUTFIT_META,
  OUTFIT_PRESETS,
  SKIN_PRESETS,
  STARTER_CLASSES,
  WEAPON_META,
} from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { renderShareCardPng } from '../game/avatarRenderer';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onSave: (nextAppearance: AvatarAppearance, nextNickname: string, nextBio: string, didDye: boolean) => void;
}

/* Trading-card top-bar colours per collection (outfit / weapon / accessory) */
const CARD_TONE = {
  outfit: '#E2B865',
  weapon: '#5B8CFF',
  accessory: '#B57BFF',
} as const;

const cardStyle = (tone: string) => ({ ['--rarity' as string]: tone }) as React.CSSProperties;

export const WardrobeModal: React.FC<Props> = ({ profile, onClose, onSave }) => {
  const [draft, setDraft] = useState<AvatarAppearance>({ ...profile.appearance });
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio);
  const [tab, setTab] = useState<'dye' | 'equip' | 'profile'>('dye');
  const [savedToast, setSavedToast] = useState(false);

  const cls = STARTER_CLASSES[profile.classId];
  const outfitBonus = OUTFIT_META[draft.outfit];
  const weaponBonus = WEAPON_META[draft.weapon];
  const totalHp = cls.baseHp + (profile.level - 1) * 22 + outfitBonus.hpBonus;
  const totalAtk = cls.baseAtk + (profile.level - 1) * 4 + weaponBonus.atkBonus;
  const totalDef = cls.baseDef + (profile.level - 1) * 2 + outfitBonus.defBonus;

  const handleSave = () => {
    const didDye =
      draft.hairColor !== profile.appearance.hairColor ||
      draft.eyeColor !== profile.appearance.eyeColor ||
      draft.outfitPrimary !== profile.appearance.outfitPrimary ||
      draft.outfitSecondary !== profile.appearance.outfitSecondary ||
      draft.accentColor !== profile.appearance.accentColor;

    onSave(draft, nickname.trim() || profile.nickname, bio.trim(), didDye);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleDownloadCard = () => {
    const tempProfile: CharacterProfile = {
      ...profile,
      nickname: nickname.trim() || profile.nickname,
      bio: bio.trim(),
      appearance: draft,
    };
    const dataUrl = renderShareCardPng(tempProfile);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `moratorium_${tempProfile.nickname}_card.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1020]/55 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 max-md:items-end max-md:p-0">
      <div className="fantasy-panel ui-sheet relative w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden max-md:max-h-[92dvh] max-md:rounded-t-2xl">
        {/* Mobile drag handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="sheet-handle" />
        </div>

        {/* Editorial masthead */}
        <div className="editorial-header shrink-0 px-5 md:px-7 pt-2 md:pt-6 pb-3 md:pb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-3">
              <h2 className="font-editorial text-[30px] md:text-[44px] text-[#1A2238]">WARDROBE</h2>
              <span className="hidden sm:inline text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#1A2238] text-[#F2D694] whitespace-nowrap">
                무료 HEX 염색
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#4A5170]">
              <span className="font-serif-kr italic text-[13px] text-[#1A2238]">옷장 &amp; 자유 염색</span>
              <span className="text-[#D9C5A0]">·</span>
              <span className="truncate">
                Lv.{profile.level} {nickname || profile.nickname}
              </span>
            </div>
          </div>
          <button onClick={onClose} aria-label="닫기" className="icon-btn w-10 h-10 shrink-0 flex items-center justify-center text-[#1A2238] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body (scrolls) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 px-4 md:px-7 py-4 md:py-5 overflow-y-auto overscroll-contain">
          {/* Left: showcase preview + stats */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#D9C5A0] bg-[radial-gradient(120%_90%_at_50%_10%,#FFFFFF_0%,#F3ECDD_55%,#E6D9BF_100%)] p-4 flex flex-col items-center">
              <span className="absolute top-3 left-3 eyebrow">Showcase</span>
              <span className="absolute top-3 right-3 text-[10px] font-semibold text-[#8A8DA0]">{cls.name}</span>
              <div className="mt-4 relative">
                <div className="absolute left-1/2 -translate-x-1/2 bottom-1 w-28 h-4 rounded-[50%] bg-[#1A2238]/12 blur-[2px]" />
                <div className="relative">
                  <AvatarPreviewCanvas appearance={draft} scale={3} state="idle" />
                </div>
              </div>
              <div className="mt-1 text-center">
                <div className="text-sm font-bold text-[#1A2238]">
                  Lv.{profile.level} {nickname || profile.nickname}
                </div>
                <div className="text-[11px] text-[#4A5170]">
                  {cls.name} · {profile.title}
                </div>
              </div>
              {/* Quick swatch strip of the current palette */}
              <div className="mt-3 flex items-center gap-1.5">
                {[draft.hairColor, draft.eyeColor, draft.outfitPrimary, draft.outfitSecondary, draft.accentColor].map((hex, i) => (
                  <span key={`${hex}_${i}`} className="w-5 h-5 rounded-full border-2 border-white shadow-[0_0_0_1px_#D9C5A0]" style={{ backgroundColor: hex }} />
                ))}
              </div>
            </div>

            {/* Combat stats */}
            <div className="w-full grid grid-cols-3 gap-2">
              {[
                { label: '최대 체력', val: totalHp, cls: 'text-[#1A2238]' },
                { label: '공격력', val: totalAtk, cls: 'text-[#C2344F]' },
                { label: '방어력', val: totalDef, cls: 'text-[#2F5BD3]' },
              ].map((s) => (
                <div key={s.label} className="editorial-card p-2.5 text-center">
                  <div className="text-[10px] font-semibold text-[#8A8DA0]">{s.label}</div>
                  <div className={`text-base font-bold tabular-nums ${s.cls}`}>{s.val}</div>
                </div>
              ))}
            </div>

            <button
              onClick={handleDownloadCard}
              className="btn-ghost w-full min-h-11 py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#B98A36]" />
              X(트위터) 공유용 자캐 프로필 카드 PNG 저장
            </button>
          </div>

          {/* Right: controls */}
          <div className="md:col-span-7 flex flex-col gap-4 min-w-0">
            {/* Segmented tabs */}
            <div className="seg-tabs self-start max-w-full overflow-x-auto no-scrollbar">
              {[
                { id: 'dye', label: '자유 염색 (HEX)' },
                { id: 'equip', label: '의상 · 무기 · 장식' },
                { id: 'profile', label: '프로필 편집' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as 'dye' | 'equip' | 'profile')}
                  className={`seg-tab shrink-0 h-9 px-4 text-xs font-semibold whitespace-nowrap cursor-pointer ${tab === t.id ? 'is-active' : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'dye' && (
              <div className="space-y-3">
                <div>
                  <div className="eyebrow mb-2">헤어스타일</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {HAIR_STYLES.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setDraft({ ...draft, hairStyle: h.id as HairStyleId })}
                        className={`h-10 px-2 rounded-full text-xs font-semibold border cursor-pointer transition ${
                          draft.hairStyle === h.id
                            ? 'bg-[#1A2238] text-white border-[#1A2238]'
                            : 'bg-white text-[#1A2238] border-[#EADFC8] hover:border-[#D9C5A0]'
                        }`}
                      >
                        {h.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="editorial-card divide-y divide-[#F1EADB]">
                  {[
                    { label: '헤어 색상', key: 'hairColor' as const, presets: HAIR_PRESETS },
                    { label: '눈동자 색상', key: 'eyeColor' as const, presets: EYE_PRESETS },
                    { label: '피부 톤', key: 'skinColor' as const, presets: SKIN_PRESETS },
                    { label: '의상 메인 색상', key: 'outfitPrimary' as const, presets: OUTFIT_PRESETS },
                    { label: '의상 서브 색상', key: 'outfitSecondary' as const, presets: OUTFIT_PRESETS },
                    { label: '금장 · 포인트 색상', key: 'accentColor' as const, presets: ['#F3C65F', '#7CC6FE', '#F472B6', '#68D391', '#E86A42'] },
                  ].map((row) => (
                    <div key={row.key} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-[#1A2238]">{row.label}</span>
                      <div className="flex items-center gap-1.5">
                        {row.presets.slice(0, 6).map((hex) => {
                          const on = draft[row.key].toLowerCase() === hex.toLowerCase();
                          return (
                            <button
                              key={hex}
                              onClick={() => setDraft({ ...draft, [row.key]: hex })}
                              style={{ backgroundColor: hex }}
                              aria-label={`${row.label} ${hex}`}
                              className={`w-7 h-7 rounded-full border-2 border-white cursor-pointer transition ${
                                on ? 'shadow-[0_0_0_2px_#1A2238] scale-105' : 'shadow-[0_0_0_1px_#D9C5A0] hover:scale-105'
                              }`}
                            />
                          );
                        })}
                        <input
                          type="color"
                          value={draft[row.key]}
                          onChange={(e) => setDraft({ ...draft, [row.key]: e.target.value })}
                          aria-label={`${row.label} 직접 선택`}
                          className="w-8 h-8 rounded-full cursor-pointer border border-[#D9C5A0] bg-white p-0.5 ml-1"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'equip' && (
              <div className="space-y-4">
                <div>
                  <div className="eyebrow mb-2">보유 의상 ({profile.unlockedOutfits.length})</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {profile.unlockedOutfits.map((id: OutfitId) => {
                      const meta = OUTFIT_META[id];
                      const active = draft.outfit === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, outfit: id })}
                          style={cardStyle(CARD_TONE.outfit)}
                          className={`rarity-card relative overflow-hidden pt-4 pb-3 px-3 text-left cursor-pointer ${active ? 'is-selected' : ''}`}
                        >
                          {active && <Check className="absolute top-2.5 right-2.5 w-4 h-4 text-[#1A2238]" />}
                          <div className="text-xs font-bold text-[#1A2238] pr-4">{meta.name}</div>
                          <div className="mt-1.5 flex flex-wrap gap-1 text-[10px] font-semibold tabular-nums">
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F7F2E7] text-[#4A5170]">체력 +{meta.hpBonus}</span>
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F7F2E7] text-[#4A5170]">방어 +{meta.defBonus}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="eyebrow mb-2">보유 무기 ({profile.unlockedWeapons.length})</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {profile.unlockedWeapons.map((id: WeaponId) => {
                      const meta = WEAPON_META[id];
                      const active = draft.weapon === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, weapon: id })}
                          style={cardStyle(CARD_TONE.weapon)}
                          className={`rarity-card relative overflow-hidden pt-4 pb-3 px-3 text-left cursor-pointer ${active ? 'is-selected' : ''}`}
                        >
                          {active && <Check className="absolute top-2.5 right-2.5 w-4 h-4 text-[#1A2238]" />}
                          <div className="text-xs font-bold text-[#1A2238] pr-4">{meta.name}</div>
                          <div className="mt-1.5 text-[10px] font-semibold tabular-nums">
                            <span className="px-1.5 py-0.5 rounded-md bg-[#F7F2E7] text-[#4A5170]">공격력 +{meta.atkBonus}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="eyebrow mb-2">보유 장식 / 헤일로 / 망토</div>
                  <div className="flex flex-wrap gap-2">
                    {profile.unlockedAccessories.map((id: AccessoryId) => {
                      const active = draft.accessory === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, accessory: id })}
                          style={cardStyle(CARD_TONE.accessory)}
                          className={`rarity-card relative overflow-hidden min-h-11 pt-2.5 pb-2 px-3.5 text-xs font-semibold text-[#1A2238] cursor-pointer ${
                            active ? 'is-selected' : ''
                          }`}
                        >
                          {ACCESSORY_META[id].name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#4A5170] mt-3 leading-relaxed">
                    💡 새 의상과 헤일로, 무기는 <strong className="text-[#1A2238]">상점 &amp; 의상 제작</strong>에서 던전 골드로 해금할 수 있습니다!
                  </p>
                </div>
              </div>
            )}

            {tab === 'profile' && (
              <div className="space-y-3">
                <div>
                  <label className="block eyebrow mb-1.5">캐릭터 이름</label>
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={12}
                    className="editorial-input w-full h-11 px-3.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block eyebrow mb-1.5">자캐 한 줄 소개</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={64}
                    rows={3}
                    className="editorial-input w-full px-3.5 py-2.5 text-sm resize-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky footer CTA */}
        <div className="shrink-0 border-t border-[#D9C5A0] bg-[#FAF6EE] px-4 md:px-7 py-3 flex items-center justify-end gap-2">
          {savedToast && (
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 mr-auto">
              <Check className="w-4 h-4" /> 광장 캐릭터에 즉시 반영되었습니다!
            </span>
          )}
          <button onClick={onClose} className="btn-ghost h-11 px-5 text-xs cursor-pointer">
            닫기
          </button>
          <button
            onClick={handleSave}
            className="fantasy-btn-navy h-11 px-6 text-sm flex items-center gap-1.5 cursor-pointer max-md:flex-1 max-md:justify-center"
          >
            <Sparkles className="w-4 h-4 text-[#F2D694]" />
            변경사항 적용하기
          </button>
        </div>
      </div>
    </div>
  );
};
