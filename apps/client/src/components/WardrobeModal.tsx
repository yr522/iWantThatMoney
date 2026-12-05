import React, { useState } from 'react';
import { X, Download, Palette, Sparkles, Check } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 bg-[#141A2E]/65 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="fantasy-panel w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DFC79A] bg-[#F6EEDC]/70">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#C9963B]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#2A231D]">옷장 &amp; 자유 염색</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#1E2944] text-[#F3D17A] font-semibold">
              무료 HEX 염색
            </span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer">
            <X className="w-5 h-5 text-[#5C4E3E]" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 p-5 overflow-y-auto">
          {/* Left Preview + Stats */}
          <div className="md:col-span-5 flex flex-col items-center gap-3">
            <div className="w-full rounded-xl bg-gradient-to-b from-[#2A3A63] via-[#4C6196] to-[#E5C293] p-4 border-2 border-[#C9963B]/70 flex flex-col items-center">
              <AvatarPreviewCanvas appearance={draft} scale={3} state="idle" />
              <div className="mt-2 text-center">
                <div className="text-sm font-extrabold text-[#FFFDF8] drop-shadow">
                  Lv.{profile.level} {nickname || profile.nickname}
                </div>
                <div className="text-[11px] text-[#FFF3C4]">{cls.name} · {profile.title}</div>
              </div>
            </div>

            {/* Combat Stats */}
            <div className="w-full grid grid-cols-3 gap-2">
              <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-lg p-2 text-center">
                <div className="text-[10px] font-bold text-[#8B6420]">최대 체력</div>
                <div className="text-sm font-extrabold text-[#2A231D]">{totalHp}</div>
              </div>
              <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-lg p-2 text-center">
                <div className="text-[10px] font-bold text-[#8B6420]">공격력</div>
                <div className="text-sm font-extrabold text-[#C94A5A]">{totalAtk}</div>
              </div>
              <div className="bg-[#FFFDF8] border border-[#DFC79A] rounded-lg p-2 text-center">
                <div className="text-[10px] font-bold text-[#8B6420]">방어력</div>
                <div className="text-sm font-extrabold text-[#2A4B9B]">{totalDef}</div>
              </div>
            </div>

            <button
              onClick={handleDownloadCard}
              className="fantasy-btn-navy w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#F3D17A]" />
              X(트위터) 공유용 자캐 프로필 카드 PNG 저장
            </button>
          </div>

          {/* Right Controls */}
          <div className="md:col-span-7 flex flex-col gap-4">
            {/* Tabs */}
            <div className="flex gap-2 border-b border-[#DFC79A] pb-2">
              {[
                { id: 'dye', label: '자유 염색 (HEX)' },
                { id: 'equip', label: '의상 · 무기 · 장식' },
                { id: 'profile', label: '프로필 편집' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as 'dye' | 'equip' | 'profile')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    tab === t.id
                      ? 'bg-[#1E2944] text-[#F3D17A]'
                      : 'bg-[#F3EAD8] text-[#5C4E3E] hover:bg-[#EAE0CB]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'dye' && (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-bold text-[#8B6420] mb-1.5">헤어스타일</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {HAIR_STYLES.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setDraft({ ...draft, hairStyle: h.id as HairStyleId })}
                        className={`py-1.5 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                          draft.hairStyle === h.id
                            ? 'bg-[#1E2944] text-[#F3D17A] border-[#C9963B]'
                            : 'bg-[#FFFDF8] border-[#DFC79A]'
                        }`}
                      >
                        {h.name}
                      </button>
                    ))}
                  </div>
                </div>

                {[
                  { label: '헤어 색상', key: 'hairColor' as const, presets: HAIR_PRESETS },
                  { label: '눈동자 색상', key: 'eyeColor' as const, presets: EYE_PRESETS },
                  { label: '피부 톤', key: 'skinColor' as const, presets: SKIN_PRESETS },
                  { label: '의상 메인 색상', key: 'outfitPrimary' as const, presets: OUTFIT_PRESETS },
                  { label: '의상 서브 색상', key: 'outfitSecondary' as const, presets: OUTFIT_PRESETS },
                  { label: '금장 · 포인트 색상', key: 'accentColor' as const, presets: ['#F3C65F', '#7CC6FE', '#F472B6', '#68D391', '#E86A42'] },
                ].map((row) => (
                  <div key={row.key} className="flex items-center justify-between gap-2 bg-[#FFFDF8] px-3 py-2 rounded-lg border border-[#E6D5B3]">
                    <span className="text-xs font-bold text-[#3C332B]">{row.label}</span>
                    <div className="flex items-center gap-1.5">
                      {row.presets.slice(0, 6).map((hex) => (
                        <button
                          key={hex}
                          onClick={() => setDraft({ ...draft, [row.key]: hex })}
                          style={{ backgroundColor: hex }}
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            draft[row.key].toLowerCase() === hex.toLowerCase()
                              ? 'ring-2 ring-[#C9963B] border-[#1E2944]'
                              : 'border-black/20'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={draft[row.key]}
                        onChange={(e) => setDraft({ ...draft, [row.key]: e.target.value })}
                        className="w-6 h-6 rounded cursor-pointer border border-[#C9963B] ml-1"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'equip' && (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-bold text-[#8B6420] mb-1.5">보유 의상 ({profile.unlockedOutfits.length})</div>
                  <div className="grid grid-cols-2 gap-2">
                    {profile.unlockedOutfits.map((id: OutfitId) => {
                      const meta = OUTFIT_META[id];
                      const active = draft.outfit === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, outfit: id })}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                            active ? 'bg-[#1E2944] text-[#FFFDF8] border-[#C9963B]' : 'bg-[#FFFDF8] border-[#DFC79A]'
                          }`}
                        >
                          <div className="text-xs font-bold">{meta.name}</div>
                          <div className={`text-[11px] ${active ? 'text-[#F3D17A]' : 'text-[#6E6254]'}`}>
                            체력 +{meta.hpBonus} · 방어 +{meta.defBonus}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-[#8B6420] mb-1.5">보유 무기 ({profile.unlockedWeapons.length})</div>
                  <div className="grid grid-cols-2 gap-2">
                    {profile.unlockedWeapons.map((id: WeaponId) => {
                      const meta = WEAPON_META[id];
                      const active = draft.weapon === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, weapon: id })}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                            active ? 'bg-[#1E2944] text-[#FFFDF8] border-[#C9963B]' : 'bg-[#FFFDF8] border-[#DFC79A]'
                          }`}
                        >
                          <div className="text-xs font-bold">{meta.name}</div>
                          <div className={`text-[11px] ${active ? 'text-[#F3D17A]' : 'text-[#6E6254]'}`}>
                            공격력 +{meta.atkBonus}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-[#8B6420] mb-1.5">보유 장식 / 헤일로 / 망토</div>
                  <div className="flex flex-wrap gap-2">
                    {profile.unlockedAccessories.map((id: AccessoryId) => {
                      const active = draft.accessory === id;
                      return (
                        <button
                          key={id}
                          onClick={() => setDraft({ ...draft, accessory: id })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            active ? 'bg-[#1E2944] text-[#F3D17A] border-[#C9963B]' : 'bg-[#FFFDF8] border-[#DFC79A]'
                          }`}
                        >
                          {ACCESSORY_META[id].name}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-[#6E6254] mt-2">
                    💡 새 의상과 헤일로, 무기는 <strong>상점 &amp; 의상 제작</strong>에서 던전 골드로 해금할 수 있습니다!
                  </p>
                </div>
              </div>
            )}

            {tab === 'profile' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#8B6420] mb-1">캐릭터 이름</label>
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={12}
                    className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] border border-[#D4BA8B] text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#8B6420] mb-1">자캐 한 줄 소개</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={64}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] border border-[#D4BA8B] text-sm resize-none"
                  />
                </div>
              </div>
            )}

            <div className="mt-auto pt-2 flex items-center justify-end gap-2">
              {savedToast && (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 mr-auto">
                  <Check className="w-4 h-4" /> 광장 캐릭터에 즉시 반영되었습니다!
                </span>
              )}
              <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-[#EFE5D1] text-[#5C4E3E] cursor-pointer">
                닫기
              </button>
              <button onClick={handleSave} className="fantasy-btn-gold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
                <Sparkles className="w-4 h-4" />
                변경사항 적용하기
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
