import React, { useState } from 'react';
import { Download, Check } from 'lucide-react';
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
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onSave: (nextAppearance: AvatarAppearance, nextNickname: string, nextBio: string, didDye: boolean) => void;
}

type WardrobeTab = 'hair' | 'outfit' | 'weapon' | 'accessory' | 'dye' | 'profile';

export const WardrobeModal: React.FC<Props> = ({ profile, onClose, onSave }) => {
  const [draft, setDraft] = useState<AvatarAppearance>({ ...profile.appearance });
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio);
  const [tab, setTab] = useState<WardrobeTab>('hair');
  const [savedToast, setSavedToast] = useState(false);

  const cls = STARTER_CLASSES[profile.classId];
  const outfitBonus = OUTFIT_META[draft.outfit];
  const weaponBonus = WEAPON_META[draft.weapon];
  const totalHp = cls.baseHp + (profile.level - 1) * 22 + outfitBonus.hpBonus;
  const totalAtk = cls.baseAtk + (profile.level - 1) * 4 + weaponBonus.atkBonus;
  const totalDef = cls.baseDef + (profile.level - 1) * 2 + outfitBonus.defBonus;

  const hasChanges =
    JSON.stringify(draft) !== JSON.stringify(profile.appearance) ||
    nickname.trim() !== profile.nickname ||
    bio.trim() !== profile.bio;

  const handleReset = () => {
    setDraft({ ...profile.appearance });
    setNickname(profile.nickname);
    setBio(profile.bio);
  };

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
              {nickname || profile.nickname}
            </div>
          </div>
        </div>

        {/* Right Tabs + Tall Horizontal Cards / Dye */}
        <div className="flex-1 min-w-0 w-full">
          <div className="inline-flex flex-wrap bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5 mb-3">
            {(
              [
                { id: 'hair', label: '헤어' },
                { id: 'outfit', label: '의상' },
                { id: 'weapon', label: '무기' },
                { id: 'accessory', label: '장식' },
                { id: 'dye', label: '염색' },
                { id: 'profile', label: '프로필' },
              ] as const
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

          {tab === 'outfit' && (
            <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
              {profile.unlockedOutfits.map((oid) => {
                const meta = OUTFIT_META[oid];
                const active = draft.outfit === oid;
                return (
                  <button
                    key={oid}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, outfit: oid as OutfitId }))}
                    className={`relative flex-none w-[112px] h-[244px] rounded-xl bg-[#F3ECDD] overflow-hidden flex flex-col justify-between p-0 text-left cursor-pointer ${
                      active ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                    }`}
                  >
                    <div className="h-[3px] w-full bg-[#E5A032]" />
                    <div className="flex-1 flex items-center justify-center pointer-events-none">
                      <AvatarPreviewCanvas appearance={{ ...draft, outfit: oid as OutfitId }} scale={1.15} state="idle" />
                    </div>
                    <div className="bg-[#1A2238]/85 text-white px-2 py-2">
                      <div className="text-[12px] font-bold truncate">{meta.name}</div>
                      <div className="text-[11px] text-[#F2D694] mt-0.5">
                        {active ? '착용 중' : `HP+${meta.hpBonus} DEF+${meta.defBonus}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'weapon' && (
            <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
              {profile.unlockedWeapons.map((wid) => {
                const meta = WEAPON_META[wid];
                const active = draft.weapon === wid;
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, weapon: wid as WeaponId }))}
                    className={`relative flex-none w-[112px] h-[244px] rounded-xl bg-[#F3ECDD] overflow-hidden flex flex-col justify-between p-0 text-left cursor-pointer ${
                      active ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                    }`}
                  >
                    <div className="h-[3px] w-full bg-[#3B6FB6]" />
                    <div className="flex-1 flex items-center justify-center pointer-events-none">
                      <AvatarPreviewCanvas appearance={{ ...draft, weapon: wid as WeaponId }} scale={1.15} state="idle" />
                    </div>
                    <div className="bg-[#1A2238]/85 text-white px-2 py-2">
                      <div className="text-[12px] font-bold truncate">{meta.name}</div>
                      <div className="text-[11px] text-[#F2D694] mt-0.5">
                        {active ? '착용 중' : `ATK +${meta.atkBonus}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'accessory' && (
            <div className="flex flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
              {profile.unlockedAccessories.map((aid) => {
                const meta = ACCESSORY_META[aid];
                const active = draft.accessory === aid;
                return (
                  <button
                    key={aid}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, accessory: aid as AccessoryId }))}
                    className={`relative flex-none w-[112px] h-[244px] rounded-xl bg-[#F3ECDD] overflow-hidden flex flex-col justify-between p-0 text-left cursor-pointer ${
                      active ? 'border-2 border-[#E5A032]' : 'border border-[#EADFC8]'
                    }`}
                  >
                    <div className="h-[3px] w-full bg-[#7A4FB0]" />
                    <div className="flex-1 flex items-center justify-center pointer-events-none">
                      <AvatarPreviewCanvas appearance={{ ...draft, accessory: aid as AccessoryId }} scale={1.15} state="idle" />
                    </div>
                    <div className="bg-[#1A2238]/85 text-white px-2 py-2">
                      <div className="text-[12px] font-bold truncate">{meta.name}</div>
                      <div className="text-[11px] text-[#F2D694] mt-0.5">{active ? '착용 중' : '보유'}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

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

          {/* Profile Tab */}
          {tab === 'profile' && (
            <div className="bg-white border border-[#EADFC8] rounded-xl p-4 space-y-3 h-[244px]">
              <div>
                <label className="block text-[12px] font-bold text-[#4A5170] mb-1">캐릭터 이름</label>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={14}
                  className="w-full px-3 py-2 rounded-lg border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] font-semibold focus:outline-none focus:border-[#E5A032]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#4A5170] mb-1">자캐 한 줄 소개</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={80}
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] resize-none focus:outline-none focus:border-[#E5A032]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </DraggableModalShell>
  );
};
