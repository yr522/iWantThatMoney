import React from 'react';
import { Check, Coins, FlaskConical, Gem, Sparkles, type LucideIcon } from 'lucide-react';
import { ATTENDANCE_REWARDS, POTION_DEFS, type AttendanceRewardKind } from '@moratorium/shared';

const REWARD_META: Record<AttendanceRewardKind, { name: string; Icon: LucideIcon; tile: string }> = {
  gold: { name: '골드', Icon: Coins, tile: 'from-[#F7CF6B] to-[#C97F14]' },
  stones: { name: '강화석', Icon: Gem, tile: 'from-[#8FD3E8] to-[#2F6F9E]' },
  shards: { name: '별빛 조각', Icon: Sparkles, tile: 'from-[#C9AEF5] to-[#6B3FB0]' },
  potions: { name: POTION_DEFS.hp_minor.name, Icon: FlaskConical, tile: 'from-[#F7A1A1] to-[#B83A4B]' },
};

/** Main reward first, then everything else the day grants */
function rewardLines(reward: (typeof ATTENDANCE_REWARDS)[number]) {
  const kinds: AttendanceRewardKind[] = ['gold', 'stones', 'shards', 'potions'];
  return [reward.main, ...kinds.filter((k) => k !== reward.main)]
    .map((kind) => ({ kind, amount: reward[kind] ?? 0 }))
    .filter((line) => line.amount > 0);
}

interface Props {
  daysDone: number;
  claimedToday: boolean;
  onClaim: () => void;
}

/** 7-day board: days 1–6 in a 3×2 block, day 7 as a tall card on the right */
export const AttendanceGrid: React.FC<Props> = ({ daysDone, claimedToday, onClaim }) => (
  <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.68fr)] gap-1.5 sm:gap-2 pt-2">
    {ATTENDANCE_REWARDS.map((reward) => {
      const isDone = reward.day <= daysDone;
      const isNext = reward.day === daysDone + 1;
      const isClaimable = isNext && !claimedToday;
      const isFinal = reward.day === 7;
      const { Icon, tile } = REWARD_META[reward.main];

      return (
        <button
          key={reward.day}
          type="button"
          disabled={!isClaimable}
          onClick={onClaim}
          className={`relative flex flex-col rounded-[10px] border text-center transition ${
            isFinal ? 'col-start-4 row-start-1 row-span-2' : ''
          } ${
            isNext
              ? 'border-2 border-[#E5A032] bg-white'
              : isFinal
                ? 'border-[#C9AEF5] bg-white'
                : 'border-[#EADFC8] bg-white'
          } ${isClaimable ? 'cursor-pointer hover:bg-[#FFF8E8]' : ''}`}
        >
          {isNext && (
            <span className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-full bg-[#E5A032] px-2 text-[10px] leading-4 font-extrabold text-[#191610]">
              {isClaimable ? '받기' : 'NEXT'}
            </span>
          )}
          <span
            className={`block w-full rounded-t-[8px] py-1 text-[12px] font-extrabold ${
              isFinal ? 'bg-[#6B3FB0] text-white' : 'bg-[#EFE8DA] text-[#4A5170]'
            }`}
          >
            {reward.day}일
          </span>
          <span
            className={`flex flex-1 flex-col items-center justify-center gap-1 px-0.5 py-1.5 ${
              isDone ? 'opacity-35' : ''
            }`}
          >
            <span
              className={`flex items-center justify-center bg-gradient-to-br text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] ${tile} ${
                isFinal ? 'size-16 sm:size-24 rounded-2xl mb-1' : 'size-11 rounded-xl'
              }`}
            >
              <Icon className={isFinal ? 'size-9 sm:size-12' : 'size-6'} strokeWidth={1.8} />
            </span>
            <span className="flex flex-col break-keep leading-tight">
              {rewardLines(reward).map(({ kind, amount }) => (
                <span
                  key={kind}
                  className={`tabular-nums ${
                    kind === reward.main
                      ? `font-extrabold text-[#1A2238] ${isFinal ? 'text-[13px]' : 'text-[11px]'}`
                      : `font-semibold text-[#6B7280] ${isFinal ? 'text-[12px]' : 'text-[10px]'}`
                  }`}
                >
                  {REWARD_META[kind].name} {amount.toLocaleString()}
                </span>
              ))}
            </span>
          </span>
          {isDone && (
            <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span
                aria-label="수령 완료"
                className="flex size-12 items-center justify-center rounded-full border-[3px] border-[#C98A1D] text-[#C98A1D]"
              >
                <Check className="size-7" strokeWidth={3.5} />
              </span>
            </span>
          )}
        </button>
      );
    })}
  </div>
);
