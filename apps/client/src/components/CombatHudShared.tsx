import React from 'react';
import { Droplet, Heart, Shield, Sparkles } from 'lucide-react';
import type { Seat, StarterClassId } from '@moratorium/shared';
import { CUSTOM_ART_SPECS, useCustomArt } from '../game/customArt';

export interface SkillCutInData {
  id: number;
  slot: Seat;
  isSelf: boolean;
  speakerName: string;
  skillName: string;
  accentColor: string;
  cutInUrl: string;
}

export interface PartyMemberDisplay {
  slot: Seat;
  nickname: string;
  classId: StarterClassId;
  isSelf: boolean;
  portraitUrl: string;
  bubbleText: string | null;
}

export const ClassIcon: React.FC<{ classId: StarterClassId }> = ({ classId }) => {
  switch (classId) {
    case 'knight':
      return <Shield className="w-3.5 h-3.5 text-[#EADFC6] shrink-0" />;
    case 'healer':
      return <Heart className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />;
    case 'mage':
      return <Sparkles className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />;
    case 'archer':
      return <Heart className="w-3.5 h-3.5 text-[#FB7185] shrink-0" />;
  }
};

export const PartyPortraitCard: React.FC<{
  member: PartyMemberDisplay;
  shieldActive: boolean;
  isRecentSpeaker?: boolean;
  /** 'a' = 2:2 split (Idle Dungeon), 'b' = compact left-only 4P stack (Manual Boss Raid) */
  layout?: 'a' | 'b';
  /** What is left of them, 0 to 1, where the card shows it. */
  hp?: number;
  hpText?: string;
  /** Something the others should know of, e.g. 쓰러짐. */
  status?: string;
}> = ({ member, shieldActive, isRecentSpeaker = false, layout = 'a', hp, hpText, status }) => {
  const art = useCustomArt();
  const portraitUrl = (member.isSelf && art.portrait) || member.portraitUrl;
  const isRight = layout === 'a' && member.slot >= 2;
  const sizeCls =
    layout === 'b'
      ? 'w-[56px] h-[76px] md:w-[80px] md:h-[108px]'
      : 'w-[96px] h-[130px] max-sm:w-[56px]! max-sm:h-[76px]! md:w-[150px] md:h-[204px] short:w-[72px]! short:h-[98px]!';
  const slideCls = isRecentSpeaker
    ? isRight
      ? '-translate-x-5 md:-translate-x-9'
      : 'translate-x-5 md:translate-x-9'
    : 'translate-x-0';

  return (
    <div
      className={`pointer-events-none flex items-start gap-2 md:gap-2.5 transition-transform duration-500 ease-out ${slideCls} ${
        isRight ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      <div className="relative shrink-0">
        <div
          className={`${sizeCls} rounded-2xl p-[1.5px] bg-gradient-to-b from-[#F5DC9F] via-[#D9B15F] to-[#8C6D32] shadow-[0_8px_24px_rgba(4,8,22,0.65)]`}
        >
          <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#12192E] relative">
            <img
              src={portraitUrl}
              alt={member.nickname}
              draggable={false}
              className="w-full h-full object-cover object-top select-none"
            />
            <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#090E1E]/80 to-transparent" />
          </div>
        </div>
        <span className={`party-badge absolute -top-1.5 ${isRight ? '-right-1.5' : '-left-1.5'}`}>
          {member.slot + 1}P
        </span>
      </div>

      <div className={`flex flex-col gap-1.5 md:gap-2 pt-0.5 md:pt-1 ${isRight ? 'items-end' : 'items-start'}`}>
        <div className="glass glass-pill px-2 py-0.5 md:px-2.5 md:py-1 flex items-center gap-1.5 max-w-[130px] md:max-w-[170px]">
          <ClassIcon classId={member.classId} />
          <span className="text-[11px] md:text-[13px] font-bold text-white truncate">{member.nickname}</span>
          {member.isSelf && shieldActive && <Shield className="w-3 h-3 text-sky-300 shrink-0" />}
        </div>

        {hp !== undefined && (
          <div className="relative capsule-track w-[84px] md:w-[112px] h-3 md:h-3.5">
            <div className="capsule-fill fill-hp" style={{ width: `${Math.max(0, Math.min(1, hp)) * 100}%` }} />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] md:text-[10px] font-bold text-white tabular-nums rpg-text-outline">{status ?? hpText}</span>
          </div>
        )}

        {member.bubbleText && (
          <div
            key={member.bubbleText}
            className={`cream-bubble relative px-4 py-2.5 md:px-5 md:py-3 w-max max-w-[200px] md:max-w-[300px] text-xs md:text-[13.5px] font-semibold leading-relaxed break-words ${
              isRight ? 'tail-right' : 'tail-left'
            }`}
            style={{ ['--bubble-origin' as string]: isRight ? 'right center' : 'left center' }}
          >
            {member.bubbleText}
          </div>
        )}
      </div>
    </div>
  );
};

export const SkillCutInOverlay: React.FC<{ cutIn: SkillCutInData | null }> = ({ cutIn }) => {
  const art = useCustomArt();
  if (!cutIn) return null;
  const cutInUrl = (cutIn.isSelf && art.cutIn) || cutIn.cutInUrl;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden" aria-hidden>
      <div key={`bg-${cutIn.id}`} className="cutin-backdrop absolute inset-0 bg-black/45" />
      <div className="relative w-[130%] shrink-0" style={{ transform: 'rotate(-5deg)' }}>
        <div key={cutIn.id} className="skill-cutin relative">
          <div className="cutin-goldline cutin-goldline-top" />
          <div className="relative overflow-hidden bg-black flex items-center justify-center">
            <img
              src={cutInUrl}
              alt=""
              draggable={false}
              className="cutin-art shrink-0 object-cover object-center select-none"
              // Always 4:1 (the crop ratio); only very narrow screens lose the faded sides.
              style={{ aspectRatio: CUSTOM_ART_SPECS.cutIn.ratio, width: 'clamp(480px, 101vw, min(1040px, 160vh))' }}
            />
            <div className="absolute left-[22%] md:left-[24%] top-1/2 -translate-y-1/2 flex flex-col items-start gap-1">
              <span className="party-badge">{cutIn.slot + 1}P</span>
              <div className="relative">
                <span className="cutin-text-echo pointer-events-none absolute inset-0 font-editorial text-3xl md:text-5xl font-extrabold text-[#EADFC6] whitespace-nowrap">
                  {cutIn.speakerName}
                </span>
                <span className="relative font-editorial text-3xl md:text-5xl font-extrabold text-white rpg-text-outline whitespace-nowrap">
                  {cutIn.speakerName}
                </span>
              </div>
            </div>
            <div className="absolute right-[22%] md:right-[24%] top-1/2 -translate-y-1/2 flex flex-col items-end gap-1">
              <span className="eyebrow !text-[#EADFC6] tracking-[0.3em]">✦ ULTIMATE</span>
              <div className="relative">
                <span
                  className="cutin-text-echo pointer-events-none absolute inset-0 font-editorial text-3xl md:text-5xl text-[#FFF7D6] whitespace-nowrap"
                  style={{ textShadow: `0 0 24px ${cutIn.accentColor}` }}
                >
                  {cutIn.skillName}
                </span>
                <span
                  className="relative font-editorial text-3xl md:text-5xl text-[#F5EEE4] whitespace-nowrap"
                  style={{ textShadow: `0 0 18px ${cutIn.accentColor}, 0 2px 4px rgba(0,0,0,0.85)` }}
                >
                  {cutIn.skillName}
                </span>
              </div>
            </div>
          </div>
          <div className="cutin-goldline cutin-goldline-bottom" />
        </div>
      </div>
    </div>
  );
};

/**
 * Circular potion button shared by dungeon and boss raid docks: keycap, owned count and a
 * cooldown veil that drains from the top while the potion is recharging.
 */
export const PotionButton: React.FC<{
  kind: 'hp' | 'mp';
  keyLabel: string;
  count: number;
  cooldown: number;
  cooldownMax: number;
  onClick: () => void;
  sizeClass: string;
}> = ({ kind, keyLabel, count, cooldown, cooldownMax, onClick, sizeClass }) => {
  const label = kind === 'hp' ? '회복 물약' : '마나 물약';
  const ready = cooldown <= 0;
  const veil = Math.round(Math.min(1, cooldown / Math.max(0.1, cooldownMax)) * 100);
  return (
    <div className="relative shrink-0">
      <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#F4F1EA] text-[#1E1E1E] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
        {keyLabel}
      </span>
      <button
        type="button"
        onClick={onClick}
        disabled={count <= 0}
        title={`${label} (${keyLabel})`}
        aria-label={`${label} (${keyLabel}) ${count}개`}
        className={`glass-circle relative overflow-hidden flex flex-col items-center justify-center cursor-pointer disabled:opacity-45 ${sizeClass} ${
          kind === 'hp' ? 'text-[#86EFAC]' : 'text-[#93C5FD]'
        }`}
      >
        <Droplet className="w-4 h-4" fill={ready && count > 0 ? 'currentColor' : 'none'} />
        <span className="text-[10px] font-bold leading-none text-white tabular-nums mt-0.5">{count}</span>
        {!ready && <span className="absolute inset-x-0 top-0 bg-black/55" style={{ height: `${veil}%` }} />}
      </button>
    </div>
  );
};
