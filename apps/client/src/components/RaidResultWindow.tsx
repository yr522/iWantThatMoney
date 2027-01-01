import React from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { DUNGEON_ZONES, RARITY_META, STARTER_CLASSES } from '@moratorium/shared';
import type { RaidOutcome, raidPeople } from '../app/useRaid';
import { SEAT_ART, useCustomArt, type CustomArt } from '../game/customArt';
import { GearIcon } from './GameIcon';
import { formatHuntTime } from './HuntStatus';

interface Props {
  outcome: RaidOutcome;
  people: ReturnType<typeof raidPeople>;
  art: Record<string, CustomArt>;
  outside: string;
  onLeave: () => void;
}

const Amount: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="editorial-card px-2 py-2.5 text-center">
    <div className="text-[10px] font-bold text-[#6E685E]">{label}</div>
    <div className="text-sm font-bold text-[#1E1E1E] tabular-nums mt-0.5">+{value.toLocaleString()}</div>
  </div>
);

/** After the boss of 수동 던전 fell: who did the most, and what it brought. */
export const RaidResultWindow: React.FC<Props> = ({ outcome: { result, reward }, people, art, outside, onLeave }) => {
  const own = useCustomArt();
  const total = Math.max(1, result.dealt.reduce((n, d) => n + d.damage, 0));
  const rows = [...result.dealt].sort((a, b) => b.damage - a.damage).flatMap(({ seat, damage }) => {
    const who = people.find((p) => p.seat === seat);
    return who ? [{ ...who, damage }] : [];
  });
  const mvp = people.find((p) => p.seat === result.mvp);
  const best = mvp && result.dealt.find((d) => d.seat === mvp.seat)?.damage;
  const portrait = mvp && ((mvp.isSelf ? own.portrait : art[mvp.id]?.portrait) ?? SEAT_ART[mvp.seat].portrait);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121212]/60 backdrop-blur-sm flex items-center justify-center p-4">
      <section aria-label="던전 결과" className="fantasy-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] p-5 md:p-6 space-y-4 overflow-y-auto">
        <div className="text-center">
          <div className="eyebrow">{DUNGEON_ZONES.zone1_forest.name}</div>
          <h3 className="font-editorial text-3xl text-[#1E1E1E] mt-1">던전 클리어</h3>
          <div className="text-xs font-bold text-[#6E685E] mt-1 tabular-nums">{formatHuntTime(Math.floor(result.sec))}</div>
        </div>

        {mvp && (
          <div className="editorial-card p-3 flex items-center gap-3.5">
            <div className="shrink-0 w-[62px] h-[84px] rounded-2xl p-[1.5px] bg-gradient-to-b from-[#F5DC9F] via-[#D9B15F] to-[#8C6D32]">
              <img src={portrait} alt="" draggable={false} className="w-full h-full rounded-[14px] object-cover object-top bg-[#12192E]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[#8A1C23] text-sm font-black"><Crown className="w-4 h-4" /> MVP</div>
              <div className="font-editorial text-2xl text-[#1E1E1E] truncate">{mvp.nickname}</div>
              <div className="text-xs font-bold text-[#6E685E] tabular-nums">{STARTER_CLASSES[mvp.classId].name} · 피해 {(best ?? 0).toLocaleString()}</div>
            </div>
          </div>
        )}

        {rows.length > 1 && (
          <ul className="editorial-card p-3 space-y-2.5">
            {rows.map((r) => (
              <li key={r.seat} className="text-xs text-[#4A453D]">
                <div className="flex justify-between gap-2 font-bold">
                  <span className={`truncate ${r.isSelf ? 'text-[#8A1C23]' : 'text-[#1E1E1E]'}`}>{r.nickname}</span>
                  <span className="tabular-nums shrink-0">{r.damage.toLocaleString()} · {Math.round((r.damage / total) * 100)}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-[#E3DCCD] overflow-hidden">
                  <div className="h-full rounded-full bg-[#B3262E]" style={{ width: `${(r.damage / Math.max(1, rows[0].damage)) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {reward ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#1E1E1E]">
              <span>보상</span>
              {reward.weekly && <span className="text-[#8A1C23]">주간 보상 포함</span>}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <Amount label="경험치" value={reward.exp} />
              <Amount label="골드" value={reward.gold} />
              <Amount label="강화석" value={reward.stones} />
              <Amount label="별조각" value={reward.shards} />
            </div>
            {reward.items.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {reward.items.map((item, i) => (
                  <li key={item.id} className="rarity-card relative overflow-hidden px-3 py-2 text-xs flex items-center gap-2" style={{ ['--rarity' as string]: RARITY_META[item.rarity].color } as React.CSSProperties}>
                    <GearIcon slot={item.slot} itemName={item.name} className="w-7 h-7 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-[#6E685E]">{RARITY_META[item.rarity].label}{i >= reward.items.length - reward.dismantled && ' · 가방 가득, 분해'}</div>
                      <div className="font-bold truncate" style={{ color: RARITY_META[item.rarity].color }}>{item.name}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="editorial-card p-3 text-center text-xs font-bold text-[#4A453D]">보상 수령 완료</div>
        )}

        <button type="button" onClick={onLeave} title={outside} className="fantasy-btn-gold w-full h-12 text-sm flex items-center justify-center gap-1.5 cursor-pointer">
          <Sparkles className="w-4 h-4" /> 나가기
        </button>
      </section>
    </div>
  );
};
