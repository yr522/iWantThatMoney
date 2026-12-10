import React, { useState } from 'react';
import { Sparkles, Shield, Heart, Wand2, Swords, ArrowRight, RotateCcw } from 'lucide-react';
import type { AvatarAppearance, CharacterProfile, HairStyleId, StarterClassId } from '@moratorium/shared';
import {
  EYE_PRESETS,
  DEFAULT_POTION_SETTINGS,
  GEAR_SCHEMA_VERSION,
  POTION_SCHEMA_VERSION,
  createEmptyGear,
  migrateAppearanceCosmetics,
  HAIR_PRESETS,
  HAIR_STYLES,
  OUTFIT_PRESETS,
  SKIN_PRESETS,
  STARTER_CLASSES,
  maxExpForLevel,
  resolveLoadoutDefs,
} from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { COMBAT_KEYS } from '../game/combatKeys';

interface Props {
  existingProfile: CharacterProfile | null;
  onContinue: () => void;
  onCreate: (profile: CharacterProfile) => void;
}

const CLASS_ICONS: Record<StarterClassId, React.ReactNode> = {
  knight: <Shield className="w-4 h-4" />,
  healer: <Heart className="w-4 h-4" />,
  mage: <Wand2 className="w-4 h-4" />,
  swordsman: <Swords className="w-4 h-4" />,
};

export const TitleCreateScreen: React.FC<Props> = ({ existingProfile, onContinue, onCreate }) => {
  const [classId, setClassId] = useState<StarterClassId>('knight');
  const [nickname, setNickname] = useState('세라핀');
  const [bio, setBio] = useState('사라진 낮을 되찾기 위해 광장에 들른 모험가');
  const [hairStyle, setHairStyle] = useState<HairStyleId>('long_straight');
  const [skinColor, setSkinColor] = useState(SKIN_PRESETS[0]);
  const [hairColor, setHairColor] = useState(HAIR_PRESETS[0]);
  const [eyeColor, setEyeColor] = useState(EYE_PRESETS[0]);
  const [outfitPrimary, setOutfitPrimary] = useState(STARTER_CLASSES.knight.defaultPrimary);
  const [outfitSecondary, setOutfitSecondary] = useState(STARTER_CLASSES.knight.defaultSecondary);
  const [accentColor, setAccentColor] = useState(STARTER_CLASSES.knight.defaultAccent);

  const selectedClass = STARTER_CLASSES[classId];

  const handleSelectClass = (id: StarterClassId) => {
    setClassId(id);
    const def = STARTER_CLASSES[id];
    setOutfitPrimary(def.defaultPrimary);
    setOutfitSecondary(def.defaultSecondary);
    setAccentColor(def.defaultAccent);
  };

  const previewAppearance: AvatarAppearance = {
    hairStyle,
    outfit: selectedClass.defaultOutfit,
    weapon: selectedClass.defaultWeapon,
    accessory: classId === 'healer' ? 'sun_halo' : classId === 'knight' ? 'royal_cape' : 'blue_ribbon',
    skinColor,
    hairColor,
    eyeColor,
    outfitPrimary,
    outfitSecondary,
    accentColor,
  };

  const handleStart = () => {
    const cleanName = nickname.trim() || '모험가';
    const profile: CharacterProfile = {
      id: `plr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nickname: cleanName.slice(0, 12),
      title: '빌린 낮의 여행자',
      bio: bio.trim().slice(0, 64),
      classId,
      level: 1,
      exp: 0,
      maxExp: maxExpForLevel(1),
      gold: 180,
      residualLight: 50,
      starShards: 2,
      potionStock: { hp_minor: 5, mp_minor: 5 },
      potionSettings: { ...DEFAULT_POTION_SETTINGS },
      potionSchemaVersion: POTION_SCHEMA_VERSION,
      appearance: migrateAppearanceCosmetics(previewAppearance),
      gearSchemaVersion: GEAR_SCHEMA_VERSION,
      equippedGear: createEmptyGear(),
      inventory: [],
      unlockedOutfits: [selectedClass.defaultOutfit],
      unlockedWeapons: [selectedClass.defaultWeapon],
      unlockedAccessories: ['none', previewAppearance.accessory],
    };
    onCreate(profile);
  };

  return (
    <div
      // own scroll area (the page itself never scrolls); the child is centred with my-auto so its top is never clipped
      className="relative h-dvh w-full overflow-y-auto overscroll-contain touch-pan-y bg-gradient-to-b from-[#233258] via-[#415382] to-[#D89A6A] flex justify-center p-4 md:p-8"
      style={{ fontFamily: 'var(--font-editorial)' }}
    >
      {/* Subtle sunlit halo backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 28% 22%, rgba(255, 241, 194, 0.85) 0%, rgba(255, 214, 130, 0.25) 32%, transparent 65%)',
        }}
      />

      <div className="relative z-10 w-full max-w-5xl my-auto h-fit">
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFDF8]/90 border border-[#C9963B] text-xs font-bold text-[#8B6420] mb-2 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#C9963B]" />
              BETA PROTOTYPE · 무료 자유 염색 &amp; 실시간 광장 · 던전 액션
            </div>
            <h1 className="font-serif-kr text-3xl md:text-4xl font-bold text-[#FFFDF8] drop-shadow-[0_3px_10px_rgba(20,26,46,0.55)]">
              모라토리엄 <span className="text-[#F7D782]">: 빌린 낮의 도시</span>
            </h1>
            <p className="text-sm text-[#FFF4DC]/90 mt-1">
              탐욕의 신에게 낮을 빚진 중세 판타지 도시 — 던전에서 빛을 되찾고, 나만의 캐릭터로 광장에서 만나세요.
            </p>
          </div>

          {existingProfile && (
            <button
              onClick={onContinue}
              className="fantasy-btn-gold px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              기존 캐릭터로 이어하기 ({existingProfile.nickname} · Lv.{existingProfile.level})
            </button>
          )}
        </div>

        {/* Main Fantasy Parchment Card */}
        <div className="fantasy-panel p-5 md:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Live 3.5x Pixel Avatar Stage */}
          <div className="lg:col-span-5 flex flex-col items-center justify-between rounded-xl bg-gradient-to-b from-[#2A3A63] via-[#4A5E8F] to-[#E6C596] p-5 border-2 border-[#C9963B]/70 shadow-inner relative overflow-hidden">
            <div className="w-full flex items-center justify-between text-xs text-[#FFF8E7]/90 font-semibold z-10">
              <span className="px-2.5 py-1 rounded-md bg-[#1E2944]/70 border border-[#F3D17A]/40">
                {selectedClass.name} · {selectedClass.role}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#1E2944]/70 border border-[#F3D17A]/40">
                실시간 HEX 염색
              </span>
            </div>

            <div className="my-3 relative flex items-center justify-center">
              <div className="absolute w-44 h-44 rounded-full bg-[#FFE9A3]/25 blur-xl" />
              <AvatarPreviewCanvas appearance={previewAppearance} scale={3.1} state="idle" className="relative z-10" />
            </div>

            <div className="w-full bg-[#FFFDF8]/95 rounded-xl p-3.5 border border-[#C9963B]/60 z-10">
              <div className="text-xs font-bold text-[#8B6420] mb-1">{selectedClass.name} 핵심 스킬</div>
              <div className="grid grid-cols-3 gap-1.5">
                {resolveLoadoutDefs({ classId: selectedClass.id, level: 1 }).map((sk, slot) =>
                  sk ? (
                    <div key={sk.id} className="bg-[#F6EEDC] rounded-lg px-2 py-1.5 text-center border border-[#DFC79A]">
                      <div className="text-[10px] font-extrabold text-[#8B6420]">{COMBAT_KEYS.SKILL_LABELS[slot]} 키</div>
                      <div className="text-[11px] font-bold text-[#2A231D] truncate">{sk.name}</div>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          </div>

          {/* Right: Customization Controls */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            {/* Step 1: Class */}
            <div>
              <label className="block text-xs font-bold text-[#8B6420] uppercase tracking-wider mb-2">
                1. 시작 직업 선택 (직관적 RPG 클래스)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(STARTER_CLASSES) as StarterClassId[]).map((id) => {
                  const def = STARTER_CLASSES[id];
                  const active = classId === id;
                  return (
                    <button
                      key={id}
                      onClick={() => handleSelectClass(id)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#1E2944] text-[#FFFDF8] border-[#C9963B] shadow-md'
                          : 'bg-[#FFFDF8] text-[#2A231D] border-[#DFC79A] hover:border-[#C9963B]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-sm">
                        <span className={active ? 'text-[#F3D17A]' : 'text-[#8B6420]'}>{CLASS_ICONS[id]}</span>
                        {def.name}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${active ? 'text-[#D6E0F5]' : 'text-[#6E6254]'}`}>
                        {def.role}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#6E6254] mt-1.5">{selectedClass.tagline}</p>
            </div>

            {/* Step 2: Nickname & Bio */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#8B6420] mb-1">2. 캐릭터 이름</label>
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={12}
                  placeholder="닉네임 입력 (최대 12자)"
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] border border-[#D4BA8B] text-sm font-semibold focus:outline-none focus:border-[#C9963B]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8B6420] mb-1">한 줄 소개 (자캐 프로필)</label>
                <input
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={60}
                  placeholder="광장 프로필에 표시될 한 마디"
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFDF8] border border-[#D4BA8B] text-sm focus:outline-none focus:border-[#C9963B]"
                />
              </div>
            </div>

            {/* Step 3: Hair & Free HEX Dyeing */}
            <div className="bg-[#F6EEDC]/75 rounded-xl p-3.5 border border-[#DFC79A] space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#8B6420] mb-1.5">3. 헤어스타일</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {HAIR_STYLES.map((h) => (
                    <button
                      key={h.id}
                      onClick={() => setHairStyle(h.id)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        hairStyle === h.id
                          ? 'bg-[#1E2944] text-[#F3D17A] border-[#C9963B]'
                          : 'bg-[#FFFDF8] text-[#2A231D] border-[#DFC79A]'
                      }`}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: '헤어 색', val: hairColor, set: setHairColor, presets: HAIR_PRESETS },
                  { label: '눈동자 색', val: eyeColor, set: setEyeColor, presets: EYE_PRESETS },
                  { label: '피부 톤', val: skinColor, set: setSkinColor, presets: SKIN_PRESETS },
                  { label: '의상 메인', val: outfitPrimary, set: setOutfitPrimary, presets: OUTFIT_PRESETS },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-[#5C4E3E]">{item.label}</span>
                      <input
                        type="color"
                        value={item.val}
                        onChange={(e) => item.set(e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer border border-[#C9963B]"
                        title="자유 HEX 색상 선택"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {item.presets.slice(0, 5).map((hex) => (
                        <button
                          key={hex}
                          onClick={() => item.set(hex)}
                          style={{ backgroundColor: hex }}
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            item.val.toLowerCase() === hex.toLowerCase()
                              ? 'border-[#1E2944] ring-2 ring-[#C9963B]'
                              : 'border-black/20'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Start CTA */}
            <button
              onClick={handleStart}
              className="fantasy-btn-gold w-full py-3.5 rounded-xl text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              광장으로 바로 입장하기 (게스트 즉시 시작)
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
