import React, { useMemo, useState } from 'react';
import {
  DUNGEON_ZONE_LIST,
  SEASON_0_MAX_LEVEL,
  getRecommendedZoneForLevel,
  getZoneKillRewards,
  type DungeonZoneDef,
  type DungeonZoneId,
} from '@moratorium/shared';
import { Clock, Coins, Compass, Crown, ShieldAlert, Sparkles, Swords } from 'lucide-react';
import { DraggableModalShell } from './DraggableModalShell';

/** Below this share of the recommended power the zone is flagged as a strong warning. */
const POWER_DANGER_RATIO = 0.7;

type PowerTier = 'ok' | 'low' | 'danger';

function powerTier(power: number, zone: DungeonZoneDef): PowerTier {
  if (zone.recommendedPower <= 0 || power >= zone.recommendedPower) return 'ok';
  return power >= zone.recommendedPower * POWER_DANGER_RATIO ? 'low' : 'danger';
}

interface DungeonSelectModalProps {
  playerLevel: number;
  /** Current combat power (computeCombatPower) — compared with each zone's recommendedPower. */
  combatPower: number;
  selectedZoneId: DungeonZoneId;
  gold: number;
  starShards: number;
  onSelectAndEnter: (zoneId: DungeonZoneId) => void;
  onClose: () => void;
}

export const DungeonSelectModal: React.FC<DungeonSelectModalProps> = ({
  playerLevel,
  combatPower,
  selectedZoneId,
  gold,
  starShards,
  onSelectAndEnter,
  onClose,
}) => {
  const recommendedId = useMemo<DungeonZoneId>(() => {
    const found = DUNGEON_ZONE_LIST.find((z) => playerLevel >= z.minLevel && playerLevel <= z.maxLevel);
    if (found) return found.id;
    return playerLevel > SEASON_0_MAX_LEVEL ? 'zone5_iris' : 'zone1_forest';
  }, [playerLevel]);

  const [activeId, setActiveId] = useState<DungeonZoneId>(selectedZoneId || recommendedId);
  const activeZone: DungeonZoneDef =
    DUNGEON_ZONE_LIST.find((z) => z.id === activeId) ?? DUNGEON_ZONE_LIST[0];

  // Same capped per-kill values DungeonScene uses (docs/11 §14); PARTY_EXP_BONUS[4] (+50%) with per-kill rounding
  const rewards = getZoneKillRewards(activeZone, playerLevel);
  const cycleExp4P = 10 * Math.round(rewards.mobExp * 1.5) + Math.round(rewards.bossExp * 1.5);
  const cycleGold = Math.round(10 * rewards.mobGold + rewards.bossGold); // kill gold only (loot orbs extra)
  const capZone = rewards.capped ? getRecommendedZoneForLevel(playerLevel) : activeZone;
  const expPerMin = Math.min(activeZone.targetExpPerMin, capZone.targetExpPerMin);
  const goldPerHour = Math.min(activeZone.targetGoldPerHour, capZone.targetGoldPerHour);
  const isOverLevel = playerLevel < activeZone.minLevel;
  const activeTier = powerTier(combatPower, activeZone);

  return (
    <DraggableModalShell
      eyebrow="SEASON 0 · DAILY DUNGEON"
      title="일일 던전 선택"
      onClose={onClose}
      currencies={{ gold, starShards }}
      footer={
        <div className="flex items-center justify-between gap-2 w-full text-[11px] font-semibold text-[#5C667E]">
          <span>시즌 0 레벨 상한: Lv.{SEASON_0_MAX_LEVEL} · 4인 자동사냥 1사이클 약 2분 30초</span>
          <span className="text-[#1B2233] font-bold">현재 Lv.{playerLevel}</span>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-[248px_1fr] gap-3.5 items-stretch">
        {/* Left: 5-Zone List */}
        <div className="flex flex-col gap-1.5 no-scrollbar overflow-y-auto max-h-[380px]">
          {DUNGEON_ZONE_LIST.map((zone) => {
            const isSelected = zone.id === activeZone.id;
            const isRec = zone.id === recommendedId;
            const isHard = playerLevel < zone.minLevel || powerTier(combatPower, zone) === 'danger';
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setActiveId(zone.id)}
                className={`text-left px-3 py-2.5 rounded-[10px] border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1E2438] border-[#E5A032] text-[#FAF6EE]'
                    : 'bg-[#F3ECE0] border-[#D9C5A0] text-[#1B2233] hover:bg-[#ECE3D3]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold tracking-wider uppercase ${
                      isSelected ? 'text-[#E5A032]' : 'text-[#7A6A52]'
                    }`}
                  >
                    ZONE {zone.index}
                  </span>
                  <div className="flex items-center gap-1">
                    {isRec && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-[#E5A032] text-[#1B2233]">
                        추천
                      </span>
                    )}
                    {isHard && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          isSelected
                            ? 'bg-[#3C2A3E] text-[#F5A8B8]'
                            : 'bg-[#EADAD8] text-[#8E354A]'
                        }`}
                      >
                        고난도
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-bold tabular-nums ${
                        isSelected ? 'text-[#D6DCEB]' : 'text-[#5C667E]'
                      }`}
                    >
                      Lv.{zone.minLevel}~{zone.maxLevel}
                    </span>
                  </div>
                </div>
                <div className="mt-0.5 text-[13px] font-extrabold leading-tight truncate">
                  {zone.name}
                </div>
                <div
                  className={`mt-0.5 text-[10px] truncate ${
                    isSelected ? 'text-[#A6B2CB]' : 'text-[#6A7389]'
                  }`}
                >
                  {zone.timeTag} · 보스: {zone.bossTitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Zone Detail Card */}
        <div className="ink-card rounded-[12px] p-3.5 flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-2.5">
            {/* Backdrop Preview Banner */}
            <div className="relative h-[132px] rounded-[9px] overflow-hidden border border-[#343E5C] bg-[#141928]">
              <img
                src={activeZone.assets.bg}
                alt={activeZone.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.opacity = '0';
                }}
              />
              <div className="absolute inset-x-0 bottom-0 bg-[#0F1422]/84 px-3 py-2 flex items-center justify-between gap-2 border-t border-white/10">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-[#E5A032] tracking-wide">
                    {activeZone.subtitle}
                  </div>
                  <div className="text-[15px] font-extrabold text-[#FAF6EE] truncate">
                    {activeZone.name}
                  </div>
                </div>
                <span className="shrink-0 px-2 py-1 rounded-md bg-[#242D45] border border-[#3F4D73] text-[11px] font-extrabold text-[#F3D58A] tabular-nums">
                  적정 Lv.{activeZone.minLevel}~{activeZone.maxLevel}
                </span>
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-[#CBD4E6]">
              {activeZone.description}
            </p>

            {/* Boss & Cycle Info Grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[8px] bg-[#141928] border border-[#2D3652] px-2.5 py-2 flex items-center gap-2">
                <div className="w-10 h-10 rounded-[7px] bg-[#1E2438] border border-[#364163] flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={activeZone.boss.spriteUrl}
                    alt={activeZone.bossTitle}
                    className="w-9 h-9 object-contain"
                    style={{ imageRendering: 'pixelated' }}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold text-[#E5A032] flex items-center gap-1">
                    <Crown className="w-3 h-3" />
                    구역 보스
                  </div>
                  <div className="text-[11.5px] font-extrabold text-[#FAF6EE] truncate">
                    {activeZone.bossTitle}
                  </div>
                </div>
              </div>

              <div className="rounded-[8px] bg-[#141928] border border-[#2D3652] px-2.5 py-2 flex flex-col justify-center">
                <div className="text-[9.5px] font-bold text-[#9AA8C7] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#7DC6E8]" />
                  4인 1사이클 (10킬+보스)
                </div>
                <div className="text-[11.5px] font-extrabold text-[#FAF6EE] tabular-nums">
                  {expPerMin.toLocaleString()} EXP/분 · {cycleExp4P.toLocaleString()}/사이클
                </div>
              </div>
            </div>

            {/* Recommended combat power (informational — never blocks entry or scales combat) */}
            <div
              className={`rounded-[8px] border px-3 py-2 flex items-center justify-between gap-2 text-[11px] ${
                activeTier === 'ok'
                  ? 'bg-[#141928] border-[#2D3652]'
                  : activeTier === 'low'
                    ? 'bg-[#2E2718] border-[#7A6230]'
                    : 'bg-[#331F2C] border-[#7C3A52]'
              }`}
            >
              <span className="flex items-center gap-1.5 text-[#D6DCEB] font-semibold">
                <Swords className="w-3.5 h-3.5 text-[#E5A032]" />
                권장 전투력
                <b className="text-[#FAF6EE] font-extrabold tabular-nums">
                  {activeZone.recommendedPower > 0 ? activeZone.recommendedPower.toLocaleString() : '제한 없음'}
                </b>
              </span>
              <span
                className={`font-extrabold tabular-nums ${
                  activeTier === 'ok' ? 'text-[#8EE3B0]' : activeTier === 'low' ? 'text-[#F3D58A]' : 'text-[#F7B6C8]'
                }`}
              >
                내 전투력 {combatPower.toLocaleString()}
              </span>
            </div>

            {/* Rewards & Drops */}
            <div className="rounded-[8px] bg-[#141928] border border-[#2D3652] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 text-[#D6DCEB] font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#E5A032]" />
                {activeZone.dropSummary}
              </span>
              <span className="flex items-center gap-1 text-[#F3D58A] font-extrabold tabular-nums">
                <Coins className="w-3.5 h-3.5" />
                ~{goldPerHour.toLocaleString()}G/시간 ({cycleGold}G/사이클)
              </span>
            </div>

            {(activeTier !== 'ok' || isOverLevel) && (
              <div
                className={`rounded-[8px] border px-3 py-1.5 text-[11px] font-semibold flex items-start gap-1.5 ${
                  activeTier === 'low' && !isOverLevel
                    ? 'bg-[#2E2718] border-[#7A6230] text-[#F3D58A]'
                    : 'bg-[#331F2C] border-[#7C3A52] text-[#F7B6C8]'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-[1px]" />
                <span className="flex flex-col gap-0.5">
                  {activeTier === 'danger' && <span>전투력이 권장치보다 크게 낮아 몬스터에게 빠르게 쓰러질 수 있습니다.</span>}
                  {activeTier === 'low' && <span>전투력이 권장치보다 조금 낮습니다. 물약을 넉넉히 챙기세요.</span>}
                  {isOverLevel && (
                    <span>
                      권장 레벨(Lv.{activeZone.minLevel}) 미달 · 처치 보상(EXP·골드)이 {capZone.name} 수준으로 제한됩니다.
                    </span>
                  )}
                  <span className="opacity-80">입장은 언제든 가능합니다.</span>
                </span>
              </div>
            )}
          </div>

          {/* Action CTA */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSelectAndEnter(activeZone.id)}
              className="flex-1 h-[40px] rounded-[9px] fantasy-btn-gold text-[13px] font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>{activeZone.name} 입장하기</span>
            </button>
            {activeZone.id !== recommendedId && (
              <button
                type="button"
                onClick={() => setActiveId(recommendedId)}
                className="h-[40px] px-3 rounded-[9px] bg-[#242D45] border border-[#3B486B] text-[#E6ECF8] text-[11.5px] font-bold flex items-center gap-1.5 hover:bg-[#2E3856] cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#E5A032]" />
                <span>추천 구역</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </DraggableModalShell>
  );
};
