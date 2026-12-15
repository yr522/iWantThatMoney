import React, { useState } from 'react';
import { Mail } from 'lucide-react';
import { WELCOME_MAIL } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  /** Pending idle reward, or null when there is none. */
  offlineReward: { gold: number; enhanceStones: number } | null;
  welcomeClaimed: boolean;
  onClaimOfflineReward: () => void;
  onClaimWelcome: () => void;
  onClose: () => void;
  onLetters: () => void;
}

interface MailEntry {
  id: string;
  from: string;
  title: string;
  reward: string;
  exp: string;
  msg: string;
  isOffline?: boolean;
}

export const MailModal: React.FC<Props> = ({
  offlineReward,
  welcomeClaimed,
  onClaimOfflineReward,
  onClaimWelcome,
  onClose, onLetters,
}) => {
  const [selectedMailIdx, setSelectedMailIdx] = useState(0);

  const mails: MailEntry[] = [
    ...(offlineReward
      ? [
          {
            id: 'offline_reward',
            from: '시스템',
            title: '오프라인 방치 수확 보상',
            reward: `${offlineReward.gold.toLocaleString()}G · 강화석 x${offlineReward.enhanceStones}`,
            exp: 'D-7',
            msg: '접속하지 않은 동안 모험가가 자동으로 모아둔 전리품입니다. 사냥 중 쓴 물약 비용(예상치)을 뺀 순수익이 지급됩니다.',
            isOffline: true,
          },
        ]
      : []),
    {
      id: WELCOME_MAIL.id,
      from: '운영팀',
      title: '솔라리스 광장 환영 선물',
      reward: `별조각 ${WELCOME_MAIL.starShards}`,
      exp: 'D-13',
      msg: '모라토리엄 : 빌린 낮의 도시에 오신 것을 환영합니다. 즐거운 모험 되세요!',
    },
  ];

  const curMail = mails[Math.min(selectedMailIdx, Math.max(0, mails.length - 1))] ?? null;
  const isClaimed = (m: MailEntry) => !m.isOffline && welcomeClaimed;
  const handleClaimMail = (m: MailEntry) => {
    if (m.isOffline) onClaimOfflineReward();
    else onClaimWelcome();
  };

  return (
    <DraggableModalShell eyebrow="Mail" title="보상 우편" variant="reward" onClose={onClose}>
      <button className="mb-3 text-sm font-bold" onClick={onLetters}>← 받은 편지</button>
      <div className="flex gap-3 items-stretch h-[230px]">
        <div className="flex-1 min-w-0 space-y-2 overflow-y-auto no-scrollbar">
          {mails.map((m, idx) => {
            const active = idx === selectedMailIdx;
            const claimed = isClaimed(m);
            return (
              <div
                key={m.id}
                onClick={() => setSelectedMailIdx(idx)}
                className={`bg-white rounded-xl flex items-center gap-2.5 cursor-pointer ${
                  active ? 'border-2 border-[#B3262E] px-3 py-2.5' : 'border border-[#E3DCCD] px-[13px] py-[11px]'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-[#EFE9DD] border border-[#E3DCCD] flex items-center justify-center text-[#4A453D] shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold truncate">{m.title}</div>
                  <div className="text-[11px] text-[#6E685E] truncate">
                    {m.from} · 만료 {m.exp}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={claimed}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClaimMail(m);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                    claimed ? 'bg-[#ECE6DA] text-[#6E685E] cursor-default' : 'border border-[#C9BFAC] bg-white hover:bg-[#ECE6DA]'
                  }`}
                >
                  {claimed ? '완료' : '받기'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="w-[216px] shrink-0 flex flex-col">
          {curMail && (
            <div className="flex-1 bg-[#1E1E1E] text-white rounded-xl p-3.5 flex flex-col">
              <div className="text-[11px] font-bold text-[#EADFC6]">
                {curMail.from} · 만료 {curMail.exp}
              </div>
              <h3 className="text-[14px] font-extrabold mt-1 mb-1.5 leading-snug">{curMail.title}</h3>
              <p className="text-[12px] leading-relaxed text-[#DDE1EE] line-clamp-3">{curMail.msg}</p>
              <div className="my-2.5 text-[12px]">
                <div className="flex justify-between py-1.5 border-t border-[#3A3A3A]">
                  <span className="text-[#DDE1EE]">첨부 보상</span>
                  <b className="text-[#EADFC6]">{curMail.reward}</b>
                </div>
              </div>
              <button
                type="button"
                disabled={isClaimed(curMail)}
                onClick={() => handleClaimMail(curMail)}
                className="mt-auto w-full py-2 rounded-[10px] bg-[#B3262E] disabled:bg-[#3A3A3A] disabled:text-[#6E685E] text-[#FBF5EE] text-[12px] font-bold hover:bg-[#9A2129] cursor-pointer"
              >
                {isClaimed(curMail) ? '수령 완료' : '보상 받기'}
              </button>
            </div>
          )}
        </div>
      </div>
    </DraggableModalShell>
  );
};
