import React from 'react';
import type { QuestProgress } from '@moratorium/shared';
import { DAILY_QUESTS } from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  worldLight: number;
  questProgress: Record<string, QuestProgress>;
  onClose: () => void;
  onClaim: (questId: string) => void;
}

export const QuestModal: React.FC<Props> = ({ worldLight, questProgress, onClose, onClaim }) => {
  const targetLight = 10000;
  const pct = Math.min(100, Math.round((worldLight / targetLight) * 100));
  const completedCount = DAILY_QUESTS.filter((q) => {
    const p = questProgress[q.id];
    return p && (p.claimed || p.current >= q.target);
  }).length;

  return (
    <DraggableModalShell eyebrow="Quest" title="퀘스트" onClose={onClose}>
      {/* Flat Navy Summary Card (Zero Gradients) */}
      <div className="bg-[#1E2944] text-white rounded-xl px-4 py-3.5 mb-4 flex items-center gap-5">
        <div className="shrink-0">
          <div className="text-[12px] font-bold text-[#F2D694]">일일 달성도</div>
          <div className="text-[24px] font-extrabold text-[#F2D694] leading-tight tabular-nums">
            {completedCount} / {DAILY_QUESTS.length}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[12px] text-[#DDE1EE] mb-1.5 tabular-nums">
            <span>세계의 빛 상환</span>
            <span>{worldLight.toLocaleString()} / {targetLight.toLocaleString()} ({pct}%)</span>
          </div>
          <div className="h-2 rounded-full bg-[#34406A] overflow-hidden">
            <div className="h-full bg-[#E5A032] rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Quest List */}
      <div className="space-y-2">
        {DAILY_QUESTS.map((q) => {
          const prog = questProgress[q.id] ?? { questId: q.id, current: 0, claimed: false };
          const cur = Math.min(prog.current, q.target);
          const done = prog.current >= q.target;
          const barPct = Math.round((cur / Math.max(1, q.target)) * 100);
          return (
            <div
              key={q.id}
              className="bg-white border border-[#EADFC8] rounded-xl px-3.5 py-3 flex items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-[#1A2238] truncate">{q.title}</div>
                <div className="text-[12px] text-[#8A8DA0] truncate mt-0.5">{q.description}</div>
                <div className="flex items-center gap-2.5 mt-2">
                  <div className="w-[150px] h-2 rounded-full bg-[#EADFC8] overflow-hidden">
                    <div className="h-full bg-[#E5A032] rounded-full" style={{ width: `${barPct}%` }} />
                  </div>
                  <span className="text-[12px] font-bold tabular-nums">{cur}/{q.target}</span>
                </div>
              </div>

              <div className="text-right shrink-0 text-[12px] font-bold text-[#4A5170] tabular-nums">
                <div>{q.rewardGold}G</div>
                {q.rewardShards > 0 && <div className="text-[11px] text-[#8A8DA0]">별조각 +{q.rewardShards}</div>}
              </div>

              <div className="shrink-0">
                {prog.claimed ? (
                  <span className="inline-block w-[88px] text-center py-1.5 rounded-lg bg-[#E3F1E9] text-[#2F7D5B] text-[12px] font-bold">
                    완료
                  </span>
                ) : done ? (
                  <button
                    type="button"
                    onClick={() => onClaim(q.id)}
                    className="w-[88px] py-1.5 rounded-lg bg-[#E5A032] text-[#191610] text-[12px] font-bold hover:bg-[#F2D694] cursor-pointer"
                  >
                    보상 받기
                  </button>
                ) : (
                  <span className="inline-block w-[88px] text-center py-1.5 rounded-lg bg-[#EFE8DA] text-[#8A8DA0] text-[12px] font-semibold">
                    진행 중
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DraggableModalShell>
  );
};
