import React from 'react';
import type { CharacterProfile } from '@moratorium/shared';
import { ADVANCEMENT_META } from '@moratorium/shared';

export const ADVANCEMENT_LEVEL = 5;

export function canAdvanceClass(profile: CharacterProfile): boolean {
  return !profile.advancedClass && profile.level >= ADVANCEMENT_LEVEL;
}

interface Props {
  profile: CharacterProfile;
  onAdvance: () => void;
}

/** 2nd class advancement — part of the skill window since it is character growth */
export const AdvancementCard: React.FC<Props> = ({ profile, onAdvance }) => {
  const info = ADVANCEMENT_META[profile.classId];
  const canAdvance = canAdvanceClass(profile);
  const pct = Math.min(100, Math.round((profile.level / ADVANCEMENT_LEVEL) * 100));

  return (
    <div className="bg-white border border-[#EADFC8] rounded-xl px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[13px] font-bold text-[#1A2238]">2차 전직 · {info.name}</div>
        <div className="text-[11px] text-[#4A5170] mt-0.5">
          {info.description} (ATK +{info.bonusAtk} · HP +{info.bonusHp} · DEF +{info.bonusDef})
        </div>
        {!profile.advancedClass && (
          <div className="flex items-center gap-2 mt-1.5">
            <div className="w-[120px] h-1.5 rounded-full bg-[#EADFC8] overflow-hidden">
              <div className="h-full bg-[#E5A032] rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] font-bold tabular-nums">
              Lv.{profile.level} / {ADVANCEMENT_LEVEL}
            </span>
          </div>
        )}
      </div>
      <button
        type="button"
        disabled={!canAdvance}
        onClick={onAdvance}
        className={`relative px-3 py-1.5 rounded-lg text-[12px] font-bold shrink-0 ${
          profile.advancedClass
            ? 'bg-[#E3F1E9] text-[#2F7D5B] cursor-default'
            : canAdvance
              ? 'bg-[#E5A032] text-[#191610] hover:bg-[#F2D694] cursor-pointer'
              : 'bg-[#EFE8DA] text-[#8A8DA0] cursor-not-allowed'
        }`}
      >
        {profile.advancedClass ? '전직 완료' : '전직하기'}
        {canAdvance && <span className="ui-dot absolute -top-1 -right-1" />}
      </button>
    </div>
  );
};
