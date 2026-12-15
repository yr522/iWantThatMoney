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
    <div className="bg-white border border-[#E3DCCD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[13px] font-bold text-[#1E1E1E]">2차 전직 · {info.name}</div>
        <div className="text-[11px] text-[#4A453D] mt-0.5">
          {info.description} (ATK +{info.bonusAtk} · HP +{info.bonusHp} · DEF +{info.bonusDef})
        </div>
        {!profile.advancedClass && (
          <div className="flex items-center gap-2 mt-1.5">
            <div className="w-[120px] h-1.5 rounded-full bg-[#E3DCCD] overflow-hidden">
              <div className="h-full bg-[#B3262E] rounded-full" style={{ width: `${pct}%` }} />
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
              ? 'bg-[#B3262E] text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer'
              : 'bg-[#ECE6DA] text-[#6E685E] cursor-not-allowed'
        }`}
      >
        {profile.advancedClass ? '전직 완료' : '전직하기'}
        {canAdvance && <span className="ui-dot absolute -top-1 -right-1" />}
      </button>
    </div>
  );
};
