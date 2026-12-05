import React from 'react';
import { X, ScrollText, Sun, CheckCircle2, Sparkles } from 'lucide-react';
import type { QuestProgress } from '@moratorium/shared';
import { DAILY_QUESTS } from '@moratorium/shared';

interface Props {
  worldLight: number;
  questProgress: Record<string, QuestProgress>;
  onClose: () => void;
  onClaim: (questId: string) => void;
}

export const QuestModal: React.FC<Props> = ({ worldLight, questProgress, onClose, onClaim }) => {
  const targetLight = 10000;
  const pct = Math.min(100, Math.round((worldLight / targetLight) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-[#141A2E]/65 backdrop-blur-sm flex items-center justify-center p-3 md:p-6">
      <div className="fantasy-panel w-full max-w-2xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#DFC79A] bg-[#F6EEDC]/80">
          <div className="flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-[#C9963B]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#2A231D]">일일 퀘스트 &amp; 세계의 빛 회복</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer">
            <X className="w-5 h-5 text-[#5C4E3E]" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* World Debt / Borrowed Noon Progress */}
          <div className="rounded-xl bg-gradient-to-r from-[#1E2944] to-[#2F416D] text-[#FFFDF8] p-4 border border-[#C9963B]">
            <div className="flex items-center justify-between text-xs font-bold text-[#F3D17A] mb-1.5">
              <span className="flex items-center gap-1.5">
                <Sun className="w-4 h-4" />
                탐욕의 신에게 빚진 낮 · 서버 전체 상환 게이지
              </span>
              <span>{worldLight.toLocaleString()} / {targetLight.toLocaleString()} 잔광 ({pct}%)</span>
            </div>
            <div className="w-full h-3 rounded-full bg-black/40 overflow-hidden border border-[#F3D17A]/35">
              <div
                className="h-full bg-gradient-to-r from-[#E5A032] via-[#F7D782] to-[#FFF6CC] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#DCE6FA] mt-2">
              던전을 클리어하고 일일 퀘스트를 달성해 모은 <strong>잔광 에너지</strong>가 하늘의 낮 시간을 연장합니다.
            </p>
          </div>

          {/* Quest List */}
          <div className="space-y-2.5">
            {DAILY_QUESTS.map((q) => {
              const prog = questProgress[q.id] ?? { questId: q.id, current: 0, claimed: false };
              const done = prog.current >= q.target;
              return (
                <div
                  key={q.id}
                  className="bg-[#FFFDF8] border border-[#DFC79A] rounded-xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#2A231D]">{q.title}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#F3EAD8] text-[#8B6420]">
                        {Math.min(prog.current, q.target)} / {q.target}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6254] mt-0.5">{q.description}</p>
                    <div className="flex items-center gap-2.5 mt-1.5 text-[11px] font-bold text-[#8B6420]">
                      <span>💰 {q.rewardGold}G</span>
                      <span>☀️ 잔광 +{q.rewardLight}</span>
                      <span>✨ 별빛 조각 +{q.rewardShards}</span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {prog.claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
                        <CheckCircle2 className="w-4 h-4" /> 완료
                      </span>
                    ) : done ? (
                      <button
                        onClick={() => onClaim(q.id)}
                        className="fantasy-btn-gold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> 보상 받기
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#9A8E7E] px-3 py-1.5 rounded-lg bg-[#F3EAD8]">
                        진행중
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
