import React, { useEffect, useState } from 'react';
import type { QuestDef, QuestPeriod, QuestState } from '@moratorium/shared';
import {
  POTION_DEFS,
  countClaimableQuests,
  isQuestClaimable,
  msUntilQuestReset,
  questsOfPeriod,
} from '@moratorium/shared';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  worldLight: number;
  questState: QuestState;
  onClose: () => void;
  onClaim: (questId: string) => void;
}

const PERIOD_LABEL: Record<QuestPeriod, string> = { daily: '일일', weekly: '주간' };

function formatRemaining(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  return d > 0 ? `${d}일 ${h}시간` : `${h}시간 ${m}분`;
}

function rewardText(q: QuestDef): string {
  const r = q.rewards;
  const parts = [`${r.gold}G`];
  if (r.stones > 0) parts.push(`강화석 +${r.stones}`);
  if (r.shards > 0) parts.push(`별조각 +${r.shards}`);
  for (const p of r.potions ?? []) parts.push(`${POTION_DEFS[p.id].name} ×${p.qty}`);
  return parts.join(' · ');
}

export const QuestModal: React.FC<Props> = ({ worldLight, questState, onClose, onClaim }) => {
  const [period, setPeriod] = useState<QuestPeriod>('daily');
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const targetLight = 10000;
  const pct = Math.min(100, Math.round((worldLight / targetLight) * 100));
  const list = questsOfPeriod(period);
  const completedCount = list.filter((q) => {
    const p = questState.progress[q.id];
    return p && (p.claimed || p.current >= q.target);
  }).length;

  return (
    <DraggableModalShell eyebrow="Quest" title="퀘스트" onClose={onClose}>
      <div className="bg-[#1E2944] text-white rounded-xl px-4 py-3.5 mb-3 flex items-center gap-5">
        <div className="shrink-0">
          <div className="text-[12px] font-bold text-[#F2D694]">{PERIOD_LABEL[period]} 달성도</div>
          <div className="text-[24px] font-extrabold text-[#F2D694] leading-tight tabular-nums">
            {completedCount} / {list.length}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between text-[12px] text-[#DDE1EE] mb-1.5 tabular-nums">
            <span>세계의 빛 상환</span>
            <span>
              {worldLight.toLocaleString()} / {targetLight.toLocaleString()} ({pct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#34406A] overflow-hidden">
            <div className="h-full bg-[#E5A032] rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <div className="inline-flex p-1 rounded-xl bg-[#EFE8DA] gap-1" role="tablist">
          {(['daily', 'weekly'] as const).map((p) => {
            const badge = countClaimableQuests(questState, p);
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={period === p}
                onClick={() => setPeriod(p)}
                className={`relative px-4 py-1.5 rounded-lg text-[13px] font-bold cursor-pointer ${
                  period === p ? 'bg-white text-[#1A2238] shadow-sm' : 'text-[#8A8DA0]'
                }`}
              >
                {PERIOD_LABEL[p]}
                {badge > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#E5A032]" />}
              </button>
            );
          })}
        </div>
        <div className="text-[12px] font-semibold text-[#8A8DA0] tabular-nums">
          초기화까지 {formatRemaining(msUntilQuestReset(period, now))}
          <span className="ml-1 text-[11px]">({period === 'daily' ? '매일 0시' : '매주 월요일 0시'})</span>
        </div>
      </div>

      <div className="space-y-2">
        {list.map((q) => {
          const prog = questState.progress[q.id] ?? { questId: q.id, current: 0, claimed: false };
          const cur = Math.min(prog.current, q.target);
          const barPct = Math.round((cur / Math.max(1, q.target)) * 100);
          return (
            <div key={q.id} className="bg-white border border-[#EADFC8] rounded-xl px-3.5 py-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold text-[#1A2238] truncate">{q.title}</div>
                <div className="text-[12px] text-[#8A8DA0] truncate mt-0.5">{q.description}</div>
                <div className="flex items-center gap-2.5 mt-2">
                  <div className="w-[130px] h-2 rounded-full bg-[#EADFC8] overflow-hidden">
                    <div className="h-full bg-[#E5A032] rounded-full" style={{ width: `${barPct}%` }} />
                  </div>
                  <span className="text-[12px] font-bold tabular-nums">
                    {cur}/{q.target}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0 max-w-[150px] text-[11px] font-bold text-[#4A5170] leading-snug">
                {rewardText(q)}
              </div>

              <div className="shrink-0">
                {prog.claimed ? (
                  <span className="inline-block w-[88px] text-center py-1.5 rounded-lg bg-[#E3F1E9] text-[#2F7D5B] text-[12px] font-bold">
                    완료
                  </span>
                ) : isQuestClaimable(questState, q) ? (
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
