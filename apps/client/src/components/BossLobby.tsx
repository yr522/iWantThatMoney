import type { RaidRankEntry } from './BossRaidHUD';
import { BOSS_ROSTER, RARITY_META, RAID_REWARD, type BossId } from '@moratorium/shared';
import { useWindowEntry } from './windowStack';

/** Choosing a weekly boss before the raid. */
interface BossLobbyProps {
  bossId: BossId;
  /** This week's loot of this boss was taken already. */
  rewardTaken: boolean;
  leaderboard: RaidRankEntry[];
  online: boolean;
  /** The healer Sera comes along. */
  companion: boolean;
  onSelect: (bossId: BossId) => void;
  onCompanion: (on: boolean) => void;
  onClose: () => void;
  onStart: () => void;
}

export function BossLobby({ bossId, rewardTaken, leaderboard, online, companion, onSelect, onCompanion, onClose, onStart }: BossLobbyProps) {
  const win = useWindowEntry(undefined, onClose);
  return (
    // One of several windows: the layer lets presses through; only the panel takes them.
    <div className="pointer-events-none fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: win.zIndex }}>
      <div className="fantasy-panel pointer-events-auto w-full max-w-lg p-5 space-y-4" onPointerDownCapture={win.focus}>
        <div className="flex items-center justify-between border-b border-[#C2B59D] pb-2.5">
          <div>
            <div className="text-[11px] font-black text-[#C2410C]">수동 액션 · 주간 보스 로테이션 (2종)</div>
            <h2 className="font-serif-kr text-xl font-bold text-[#241C15]">{BOSS_ROSTER[bossId].name}</h2>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 rounded bg-[#EFE2C6] text-xs font-bold cursor-pointer"
          >
            닫기
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(['rubric', 'selene'] as BossId[]).map((bid) => {
            const b = BOSS_ROSTER[bid];
            const active = bossId === bid;
            return (
              <button
                key={bid}
                onClick={() => onSelect(bid)}
                className={`p-2.5 rounded border-2 text-left cursor-pointer ${
                  active ? 'bg-[#1E1E1E] text-white border-[#FACC15]' : 'bg-[#FBF9F4] border-[#C2B59D] text-[#241C15]'
                }`}
              >
                <div className="text-xs font-black">{b.name}</div>
                <div className={`text-[10px] mt-0.5 ${active ? 'text-[#FFE07A]' : 'text-[#6E6254]'}`}>
                  {b.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-[#FBF9F4] border border-[#C2B59D] rounded p-3 text-xs text-[#4A3D2F] space-y-1">
          <div>• <strong>보스 보상</strong>: 확정 {RARITY_META[RAID_REWARD.gearRarity].label} 장비 + {RAID_REWARD.gold}G + 강화석 {RAID_REWARD.enhanceStones}개 + 별조각 {RAID_REWARD.starShards}개 + 칭호 <strong>「{BOSS_ROSTER[bossId].rewardTitle}」</strong></div>
          {rewardTaken && (
            <div className="font-black text-[#C2410C]">이번 주 보상은 받았습니다. 월요일 0시(KST)까지는 기록 도전만 가능합니다.</div>
          )}
        </div>

        <label className="flex items-center justify-between bg-[#F1EBDF] border-2 border-[#B3262E] rounded p-3 cursor-pointer">
          <div>
            <div className="text-xs font-black text-[#1E1E1E]">동료 치유사 세라와 함께 입장 (AI 지원)</div>
            <div className="text-[11px] text-[#6E6254]">7초마다 체력을 회복해 주며, 솔로 도전 시 해제할 수 있습니다.</div>
          </div>
          <input
            type="checkbox"
            checked={companion}
            onChange={(e) => onCompanion(e.target.checked)}
            className="w-5 h-5 accent-[#B3262E]"
          />
        </label>

        <div className="bg-[#FBF9F4] border border-[#C2B59D] rounded p-3">
          <div className="text-xs font-black text-[#1E1E1E] mb-1.5">{online ? '🏆 주간 타임어택 랭킹 TOP 5' : '🏆 이번 주 내 기록'}</div>
          <div className="space-y-1">
            {!leaderboard.length && <div className="text-xs text-[#6E6254] px-2 py-1">이번 주 기록이 아직 없어요.</div>}
            {leaderboard.map((r, i) => (
              <div key={`${r.nickname}_${i}`} className="flex justify-between text-xs px-2 py-1 rounded bg-[#FAF4E8]">
                <span>
                  <strong>#{i + 1}</strong> {r.nickname} ({r.className})
                </span>
                <span className="font-mono font-bold">{r.clearTimeSec.toFixed(1)}초</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={onStart}
          className="fantasy-btn-gold w-full py-3 text-sm cursor-pointer"
        >
          🔥 보스 레이드 출격!
        </button>
      </div>
    </div>
  );
}
