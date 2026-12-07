import React, { useState } from 'react';
import type { CharacterProfile } from '@moratorium/shared';
import { ADVANCEMENT_META, ATTENDANCE_REWARDS } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  currentChannel: number;
  offlineRewardAvailable: boolean;
  onClose: () => void;
  onClaimAttendance: () => void;
  onClaimOfflineReward: () => void;
  onAdvanceClass: () => void;
  onChangeChannel: (ch: number) => void;
  onUnblock: (id: string) => void;
}

export const SocialHubModal: React.FC<Props> = ({
  profile,
  offlineRewardAvailable,
  onClose,
  onClaimAttendance,
  onClaimOfflineReward,
  onAdvanceClass,
}) => {
  const [tab, setTab] = useState<'attendance' | 'advance'>('attendance');
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastAttendanceDate === today;
  const daysDone = profile.attendanceDays ?? 0;

  const advInfo = ADVANCEMENT_META[profile.classId];
  const canAdvance = !profile.advancedClass && profile.level >= 5;

  return (
    <DraggableModalShell
      eyebrow="Rewards"
      title="보상"
      variant="reward"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={() => {
            if (!claimedToday) onClaimAttendance();
            if (offlineRewardAvailable) onClaimOfflineReward();
          }}
          className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
        >
          모두 받기
        </button>
      }
    >
      {/* Segment Tabs */}
      <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5 mb-3.5">
        {(
          [
            { id: 'attendance', label: '출석 보상' },
            { id: 'advance', label: '업적 · 전직' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] cursor-pointer ${
              tab === t.id
                ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                : 'text-[#4A5170] font-semibold'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5">
            {ATTENDANCE_REWARDS.slice(0, 7).map((r, idx) => {
              const dayNum = idx + 1;
              const isDone = dayNum <= daysDone;
              const isNow = !claimedToday && dayNum === daysDone + 1;
              return (
                <button
                  key={r.day}
                  type="button"
                  disabled={!isNow}
                  onClick={onClaimAttendance}
                  className={`rounded-[10px] px-1 py-3 text-center transition ${
                    isDone
                      ? 'bg-[#EFE8DA] border border-[#EADFC8] text-[#8A8DA0]'
                      : isNow
                        ? 'bg-white border-2 border-[#E5A032] text-[#1A2238] cursor-pointer'
                        : 'bg-transparent border border-dashed border-[#D9C5A0] text-[#8A8DA0]'
                  }`}
                >
                  <div className="text-[11px] font-bold">{dayNum}일차</div>
                  <div className="text-[11px] font-bold my-2 leading-tight truncate">{r.label}</div>
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isNow ? 'bg-[#FBEBCB] text-[#7A4E08]' : 'bg-[#EFE8DA] text-[#8A8DA0]'
                    }`}
                  >
                    {isDone ? '완료' : isNow ? '수령' : '잠김'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-[#EADFC8] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <span className="text-[13px] font-bold tabular-nums">이번 주 출석 {Math.min(daysDone, 7)} / 7</span>
            <div className="flex-1 max-w-[220px] h-2 rounded-full bg-[#EADFC8] overflow-hidden">
              <div
                className="h-full bg-[#E5A032] rounded-full"
                style={{ width: `${Math.min(100, Math.round((daysDone / 7) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACHIEVEMENT / 2ND CLASS ADVANCEMENT */}
      {tab === 'advance' && (
        <div className="space-y-2.5">
          <div className="bg-white border border-[#EADFC8] rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-[#1A2238]">2차 전직 · {advInfo.name}</div>
              <div className="text-[12px] text-[#4A5170] mt-0.5">
                {advInfo.description} (ATK +{advInfo.bonusAtk} · HP +{advInfo.bonusHp} · DEF +{advInfo.bonusDef})
              </div>
              <div className="flex items-center gap-2 mt-2">
                <div className="w-[150px] h-2 rounded-full bg-[#EADFC8] overflow-hidden">
                  <div
                    className="h-full bg-[#E5A032] rounded-full"
                    style={{ width: `${Math.min(100, Math.round((profile.level / 5) * 100))}%` }}
                  />
                </div>
                <span className="text-[12px] font-bold tabular-nums">Lv.{profile.level} / 5</span>
              </div>
            </div>
            <button
              type="button"
              disabled={!canAdvance}
              onClick={onAdvanceClass}
              className={`px-3.5 py-2 rounded-lg text-[12px] font-bold shrink-0 cursor-pointer ${
                profile.advancedClass
                  ? 'bg-[#E3F1E9] text-[#2F7D5B] cursor-default'
                  : canAdvance
                    ? 'bg-[#E5A032] text-[#191610] hover:bg-[#F2D694]'
                    : 'bg-[#EFE8DA] text-[#8A8DA0] cursor-not-allowed'
              }`}
            >
              {profile.advancedClass ? '전직 완료' : '전직하기'}
            </button>
          </div>
        </div>
      )}

    </DraggableModalShell>
  );
};
