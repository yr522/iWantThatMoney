import React, { useState } from 'react';
import { Mail } from 'lucide-react';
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

interface MailEntry {
  id: string;
  from: string;
  title: string;
  reward: string;
  exp: string;
  date: string;
  msg: string;
  isOffline?: boolean;
}

export const SocialHubModal: React.FC<Props> = ({
  profile,
  offlineRewardAvailable,
  onClose,
  onClaimAttendance,
  onClaimOfflineReward,
  onAdvanceClass,
}) => {
  const [tab, setTab] = useState<'attendance' | 'advance' | 'mail'>('attendance');
  const [selectedMailIdx, setSelectedMailIdx] = useState(0);
  const [claimedMailIds, setClaimedMailIds] = useState<string[]>([]);

  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = profile.lastAttendanceDate === today;
  const daysDone = profile.attendanceDays ?? 0;

  const advInfo = ADVANCEMENT_META[profile.classId];
  const canAdvance = !profile.advancedClass && profile.level >= 5;

  const mails: MailEntry[] = [
    ...(offlineRewardAvailable
      ? [
          {
            id: 'offline_reward',
            from: '시스템',
            title: '오프라인 방치 수확 보상',
            reward: '180G · 강화석 x3',
            exp: 'D-7',
            date: today,
            msg: '접속하지 않은 동안 모험가가 자동으로 모아둔 전리품입니다. 지금 바로 수령할 수 있습니다.',
            isOffline: true,
          },
        ]
      : []),
    {
      id: 'welcome_mail',
      from: '운영팀',
      title: '솔라리스 광장 환영 선물',
      reward: '별조각 10',
      exp: 'D-13',
      date: today,
      msg: '모라토리엄 : 빌린 낮의 도시에 오신 것을 환영합니다. 즐거운 모험 되세요!',
    },
  ];

  const curMail = mails[Math.min(selectedMailIdx, Math.max(0, mails.length - 1))] ?? null;

  const handleClaimMail = (m: MailEntry) => {
    if (m.isOffline) {
      onClaimOfflineReward();
    } else {
      setClaimedMailIds((prev) => (prev.includes(m.id) ? prev : [...prev, m.id]));
    }
  };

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
            { id: 'mail', label: '우편함' },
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

      {/* TAB 3: 2-COLUMN MAILBOX (Left List + Right Selected Detail) */}
      {tab === 'mail' && (
        <div className="flex gap-3 items-stretch h-[230px]">
          <div className="flex-1 min-w-0 space-y-2 overflow-y-auto no-scrollbar">
            {mails.map((m, idx) => {
              const active = idx === selectedMailIdx;
              const isClaimed = !m.isOffline && claimedMailIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedMailIdx(idx)}
                  className={`bg-white rounded-xl flex items-center gap-2.5 cursor-pointer ${
                    active
                      ? 'border-2 border-[#E5A032] px-3 py-2.5'
                      : 'border border-[#EADFC8] px-[13px] py-[11px]'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-[#F3ECDD] border border-[#EADFC8] flex items-center justify-center text-[#4A5170] shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold truncate">{m.title}</div>
                    <div className="text-[11px] text-[#8A8DA0] truncate">
                      {m.from} · 만료 {m.exp}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isClaimed}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClaimMail(m);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                      isClaimed
                        ? 'bg-[#EFE8DA] text-[#8A8DA0] cursor-default'
                        : 'border border-[#D9C5A0] bg-white hover:bg-[#EFE8DA]'
                    }`}
                  >
                    {isClaimed ? '완료' : '받기'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="w-[216px] shrink-0 flex flex-col">
            {curMail && (
              <div className="flex-1 bg-[#1E2944] text-white rounded-xl p-3.5 flex flex-col">
                <div className="text-[11px] font-bold text-[#F2D694]">
                  {curMail.from} · 만료 {curMail.exp}
                </div>
                <h3 className="text-[14px] font-extrabold mt-1 mb-1.5 leading-snug">{curMail.title}</h3>
                <p className="text-[12px] leading-relaxed text-[#DDE1EE] line-clamp-3">{curMail.msg}</p>
                <div className="my-2.5 text-[12px]">
                  <div className="flex justify-between py-1.5 border-t border-[#34406A]">
                    <span className="text-[#DDE1EE]">첨부 보상</span>
                    <b className="text-[#F2D694]">{curMail.reward}</b>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!curMail.isOffline && claimedMailIds.includes(curMail.id)}
                  onClick={() => handleClaimMail(curMail)}
                  className="mt-auto w-full py-2 rounded-[10px] bg-[#E5A032] disabled:bg-[#34406A] disabled:text-[#8A8DA0] text-[#191610] text-[12px] font-bold hover:bg-[#F2D694] cursor-pointer"
                >
                  {!curMail.isOffline && claimedMailIds.includes(curMail.id) ? '수령 완료' : '보상 받기'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </DraggableModalShell>
  );
};
