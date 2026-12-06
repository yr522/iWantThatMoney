import React from 'react';
import {
  ArrowLeft,
  Flame,
  Shield,
  Wind,
  FlaskConical,
  Swords,
  Trophy,
  RotateCcw,
  Clock,
  Sparkles,
  Heart,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { RARITY_META, STARTER_CLASSES } from '@moratorium/shared';
import type { BossRaidHudSnapshot } from '../game/BossRaidScene';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

export interface RaidRankEntry {
  nickname: string;
  className: string;
  clearTimeSec: number;
  isSelf?: boolean;
}

interface Props {
  profile: CharacterProfile;
  hud: BossRaidHudSnapshot;
  leaderboard: RaidRankEntry[];
  onMoveDir: (dx: number, dy: number) => void;
  onBasicAttack: () => void;
  onSkill: (idx: 0 | 1 | 2) => void;
  onDash: () => void;
  onPotion: () => void;
  onExitPlaza: (claimReward: boolean) => void;
  onRetry: () => void;
}

export const BossRaidHUD: React.FC<Props> = ({
  profile,
  hud,
  leaderboard,
  onMoveDir,
  onBasicAttack,
  onSkill,
  onDash,
  onPotion,
  onExitPlaza,
  onRetry,
}) => {
  const cls = STARTER_CLASSES[profile.classId];
  const hpPct = Math.max(0, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.round((hud.mp / Math.max(1, hud.maxMp)) * 100));
  const bossPct = Math.max(0, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));

  const formatTime = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = (sec % 60).toFixed(1).padStart(4, '0');
    return `${m}:${s}`;
  };

  const dpadBtn = (dx: number, dy: number, icon: React.ReactNode, label: string) => (
    <button
      onPointerDown={() => onMoveDir(dx, dy)}
      onPointerUp={() => onMoveDir(0, 0)}
      onPointerLeave={() => onMoveDir(0, 0)}
      aria-label={label}
      className="glass-circle w-11 h-11 flex items-center justify-center text-white active:bg-[#F2D694]/25 cursor-pointer touch-none"
    >
      {icon}
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] md:p-4">
      {/* ================= TOP BAR ================= */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: portrait + capsule HP/MP */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="glass glass-sparkle relative pl-2 pr-3 py-2 flex items-center gap-3 min-w-[230px] md:min-w-[260px]">
            <div className="relative shrink-0">
              <div className="gold-ring w-12 h-12 md:w-14 md:h-14 relative">
                <div className="absolute -top-2 -left-4 md:-top-1 md:-left-3">
                  <AvatarPreviewCanvas appearance={profile.appearance} scale={1.25} state="idle" />
                </div>
              </div>
              <span className="level-chip absolute -bottom-1.5 left-1/2 -translate-x-1/2">Lv.{profile.level}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span className="text-[13px] font-bold text-white truncate">{profile.nickname}</span>
                {hud.shieldActive && <Shield className="w-3.5 h-3.5 text-sky-300" />}
              </div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-5 text-[10px] font-bold text-[#FFB3BF]">HP</span>
                <div className="relative capsule-track flex-1 h-3.5">
                  <div className="capsule-fill fill-hp" style={{ width: `${hpPct}%` }} />
                  <div className="absolute inset-0 flex items-center justify-center text-[9.5px] font-bold text-white tabular-nums rpg-text-outline">
                    {hud.hp}/{hud.maxHp}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 text-[10px] font-bold text-[#A9D4FF]">MP</span>
                <div className="relative capsule-track flex-1 h-2.5">
                  <div className="capsule-fill fill-mp" style={{ width: `${mpPct}%` }} />
                  <div className="absolute inset-0 flex items-center justify-center text-[8.5px] font-bold text-white tabular-nums rpg-text-outline">
                    {hud.mp}/{hud.maxMp}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {hud.hasAiCompanion && (
              <div className="glass glass-pill h-8 px-3 text-[11px] font-semibold text-[#86EFAC] flex items-center gap-1">
                <Heart className="w-3 h-3" /> 동료 세라 지원중
              </div>
            )}
            {hud.comboCount >= 2 && (
              <div className="h-8 px-3 rounded-full flex items-center bg-gradient-to-r from-[#F2496B] to-[#F2D694] text-xs font-extrabold text-white tabular-nums shadow-[0_0_16px_rgba(242,73,107,0.45)] rpg-text-outline">
                {hud.comboCount} HIT!
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: stopwatch + retreat */}
        <div className="pointer-events-auto flex items-center gap-1.5 md:order-3">
          <div className="glass glass-pill h-10 px-3.5 text-xs font-bold text-white flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#9CC3FF]" />
            <span>{formatTime(hud.elapsedSec)}</span>
          </div>
          <button
            onClick={() => onExitPlaza(false)}
            className="glass glass-pill h-10 px-3.5 text-xs font-bold text-[#F2D694] flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 후퇴
          </button>
        </div>

        {/* Top-Center: giant boss HP capsule + pattern warning */}
        <div className="pointer-events-auto w-full md:w-auto md:flex-1 md:max-w-lg md:mx-auto md:order-2 flex flex-col items-center gap-1.5">
          <div className="w-full glass glass-sparkle relative px-4 py-2.5">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-[#F2D694] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#FF9B7A]" />
                {hud.bossName}
              </span>
              <span className={`tabular-nums ${hud.bossPhase === 2 ? 'text-[#FF8FA3] animate-pulse' : 'text-[#DCE3F5]'}`}>
                {hud.bossPhase === 2 ? '🔥 2페이즈 광폭화' : `HP ${bossPct}%`}
              </span>
            </div>
            <div className="relative capsule-track w-full h-4">
              <div className="capsule-fill fill-boss" style={{ width: `${bossPct}%` }} />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white tabular-nums rpg-text-outline">
                {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
              </div>
            </div>
            {hud.sealsAlive > 0 && (
              <div className="text-[11px] font-semibold text-[#F2D694] mt-1.5 text-center">
                🛡️ 황금 수호석 {hud.sealsAlive}개 생존 — 파괴 시 보스 피해 증가!
              </div>
            )}
          </div>

          {hud.patternAlert && (
            <div className="px-4 py-2 rounded-full bg-[#5B1420]/80 border border-[#F2D694]/60 backdrop-blur-md text-xs font-bold text-[#FFE7B0] shadow-[0_0_24px_rgba(242,73,107,0.45)] animate-pulse">
              {hud.patternAlert}
            </div>
          )}
        </div>
      </div>

      {/* ================= BOTTOM BAR ================= */}
      <div className="flex items-end justify-between gap-1.5 sm:gap-3">
        {/* Glass D-pad (touch & remote play) — 44px buttons, compact box on phones */}
        <div className="pointer-events-auto relative w-[120px] h-[120px] sm:w-[136px] sm:h-[136px] shrink-0 select-none">
          <div className="absolute inset-3 rounded-full border border-[#F2D694]/25 bg-[rgba(17,23,41,0.35)] backdrop-blur-md" />
          <div className="relative grid grid-cols-3 place-items-center w-full h-full">
            <div />
            {dpadBtn(0, -1, <ChevronUp className="w-5 h-5" />, '위로 이동')}
            <div />
            {dpadBtn(-1, 0, <ChevronLeft className="w-5 h-5" />, '왼쪽 이동')}
            <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[9px] font-bold text-white/55">
              이동
            </div>
            {dpadBtn(1, 0, <ChevronRight className="w-5 h-5" />, '오른쪽 이동')}
            <div />
            {dpadBtn(0, 1, <ChevronDown className="w-5 h-5" />, '아래로 이동')}
            <div />
          </div>
        </div>

        {/* Circular glass action cluster */}
        <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
          <div className="flex flex-col gap-2">
            <button
              onClick={onPotion}
              disabled={hud.potions <= 0}
              aria-label="회복 물약"
              className="glass-circle w-11 h-11 sm:w-12 sm:h-12 text-[#86EFAC] flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
            >
              <FlaskConical className="w-4 h-4" />
              <span className="text-[10px] font-bold leading-none text-white tabular-nums">{hud.potions}</span>
            </button>
            <button
              onClick={onDash}
              disabled={hud.dashCooldown > 0}
              aria-label="회피 대시"
              className="glass-circle relative w-11 h-11 sm:w-12 sm:h-12 text-[#9CC3FF] flex flex-col items-center justify-center cursor-pointer"
            >
              <Wind className="w-4 h-4" />
              <span className="text-[9px] font-bold leading-none text-white">회피</span>
              {hud.dashCooldown > 0 && (
                <span className="cooldown-veil absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#F2D694] tabular-nums">
                  {hud.dashCooldown.toFixed(1)}
                </span>
              )}
            </button>
          </div>

          {/* Skills: arc on mobile (2-row), row on desktop */}
          <div className="grid grid-cols-2 sm:flex items-end gap-1.5">
            {cls.skills.map((sk, idx) => {
              const cd = hud.cooldowns[idx];
              const disabled = cd > 0 || hud.mp < sk.mpCost;
              return (
                <button
                  key={sk.id}
                  onClick={() => onSkill(idx as 0 | 1 | 2)}
                  disabled={disabled}
                  title={`${sk.name} (MP ${sk.mpCost})`}
                  className={`glass-circle relative w-12 h-12 sm:w-14 sm:h-14 flex flex-col items-center justify-center px-1 cursor-pointer ${
                    disabled ? 'text-white/45' : 'text-white'
                  } ${idx === 2 ? 'col-span-2 justify-self-center sm:col-span-1' : ''}`}
                >
                  <span className={`text-[9px] font-bold text-[#F2D694] leading-none ${cd > 0 ? 'opacity-0' : ''}`}>{sk.key}</span>
                  <span className={`text-[9.5px] sm:text-[10px] font-semibold leading-tight text-center mt-0.5 line-clamp-2 ${cd > 0 ? 'opacity-0' : ''}`}>
                    {sk.name}
                  </span>
                  {cd > 0 && (
                    <span className="cooldown-veil absolute inset-0 flex items-center justify-center text-xs font-bold text-[#F2D694] tabular-nums">
                      {cd.toFixed(1)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={onBasicAttack}
            className="glass-circle glass-circle-primary w-16 h-16 sm:w-[72px] sm:h-[72px] flex flex-col items-center justify-center cursor-pointer"
          >
            <Swords className="w-7 h-7" />
            <span className="text-[10px] font-bold leading-none mt-0.5">공격 (Z)</span>
          </button>
        </div>
      </div>

      {/* Victory & time-attack ranking (cream editorial) */}
      {hud.status === 'victory' && hud.reward && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-lg p-6 space-y-4 overflow-y-auto">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#1A2238] border border-[#F2D694] flex items-center justify-center mb-3 shadow-[0_0_0_4px_rgba(242,214,148,0.25)]">
                <Trophy className="w-7 h-7 text-[#F2D694]" />
              </div>
              <div className="eyebrow">주간 보스 레이드 토벌 성공!</div>
              <h3 className="font-editorial text-3xl text-[#1A2238] mt-1.5 tabular-nums">
                클리어 타임 {formatTime(hud.clearTimeSec ?? hud.elapsedSec)}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="editorial-card p-3">
                <div className="text-[10px] font-bold text-[#8A8DA0] uppercase tracking-wider">획득 재화</div>
                <div className="font-bold text-[#1A2238] mt-1 tabular-nums">
                  +{hud.reward.gold}G · 강화석 +{hud.reward.enhanceStones} · 조각 +{hud.reward.starShards}
                </div>
              </div>
              <div
                className="rarity-card relative overflow-hidden p-3"
                style={{ ['--rarity' as string]: RARITY_META[hud.reward.epicDrop.rarity].color } as React.CSSProperties}
              >
                <div className="text-[10px] font-bold text-[#B98A36] uppercase tracking-wider">확정 보스 장비 드랍!</div>
                <div className="font-bold mt-1" style={{ color: RARITY_META[hud.reward.epicDrop.rarity].color }}>
                  {hud.reward.epicDrop.name}
                </div>
              </div>
            </div>

            <div className="editorial-card p-3.5">
              <div className="text-xs font-bold text-[#1A2238] mb-2">🏆 주간 보스 타임어택 랭킹 TOP 5</div>
              <div className="divide-y divide-[#EADFC8]">
                {leaderboard.slice(0, 5).map((r, i) => (
                  <div
                    key={`${r.nickname}_${i}`}
                    className={`flex items-center justify-between text-xs px-2.5 py-2 ${
                      r.isSelf ? 'bg-[#FBF3DF] rounded-lg font-bold text-[#7A5714]' : 'text-[#4A5170]'
                    }`}
                  >
                    <span>
                      <strong className="text-[#1A2238] tabular-nums">#{i + 1}</strong> {r.nickname}{' '}
                      <span className="opacity-70">({r.className})</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatTime(r.clearTimeSec)}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => onExitPlaza(true)}
              className="fantasy-btn-gold w-full h-12 text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> 보상 수령 &amp; 광장으로 귀환
            </button>
          </div>
        </div>
      )}

      {/* Defeat overlay */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <div className="eyebrow">Raid Failed</div>
            <h3 className="font-editorial text-3xl text-[#1A2238]">보스 공략 실패</h3>
            <p className="text-xs text-[#4A5170] leading-relaxed">
              가방에서 장비를 장착·강화하거나, <strong className="text-[#1A2238]">동료 치유사 세라</strong>와 함께 다시 도전해 보세요!
            </p>
            <div className="flex gap-2">
              <button onClick={() => onExitPlaza(false)} className="flex-1 fantasy-btn-navy h-12 text-sm cursor-pointer">
                광장으로
              </button>
              <button onClick={onRetry} className="flex-1 fantasy-btn-gold h-12 text-sm flex items-center justify-center gap-1 cursor-pointer">
                <RotateCcw className="w-4 h-4" /> 다시 도전
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
