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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 md:p-4">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: Player Portrait + HP/MP */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="rpg-frame-dark p-1.5 flex items-center gap-2.5 min-w-[230px]">
            <div className="w-12 h-12 bg-gradient-to-b from-[#3B4C7A] to-[#232D49] border-2 border-[#C9963B] rounded-[3px] overflow-hidden relative shrink-0">
              <div className="absolute -top-2 -left-4">
                <AvatarPreviewCanvas appearance={profile.appearance} scale={1.25} state="idle" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="px-1.5 py-0.5 bg-[#4B8B3B] border border-[#181622] text-[10px] font-black text-white rounded-[2px] leading-none">
                  {profile.level}
                </span>
                <span className="text-xs font-extrabold text-white truncate rpg-text-outline">
                  {profile.nickname}
                </span>
                {hud.shieldActive && <Shield className="w-3.5 h-3.5 text-sky-400" />}
              </div>
              <div className="relative h-4 w-full bg-[#181522] border border-[#0E0C14] overflow-hidden mb-1">
                <div className="h-full bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#F97316]" style={{ width: `${hpPct}%` }} />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white rpg-text-outline">
                  {hud.hp}/{hud.maxHp}
                </div>
              </div>
              <div className="relative h-2 w-full bg-[#181522] border border-[#0E0C14] overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA]" style={{ width: `${mpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {hud.hasAiCompanion && (
              <div className="rpg-frame-dark px-2.5 py-1 text-[11px] font-extrabold text-[#86EFAC] flex items-center gap-1">
                <Heart className="w-3 h-3" /> 동료 세라 지원중
              </div>
            )}
            {hud.comboCount >= 2 && (
              <div className="px-2.5 py-1 bg-gradient-to-r from-[#EA580C] to-[#FACC15] border-2 border-[#181622] rounded-[4px] text-xs font-black text-white rpg-text-outline">
                {hud.comboCount} HIT!
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Giant Boss HP Bar + Pattern Warning */}
        <div className="pointer-events-auto flex-1 max-w-lg mx-auto flex flex-col items-center gap-1.5">
          <div className="w-full rpg-frame-dark px-4 py-2.5">
            <div className="flex items-center justify-between text-xs font-black mb-1">
              <span className="text-[#FFE07A] flex items-center gap-1.5 rpg-text-outline">
                <Flame className="w-4 h-4 text-orange-400" />
                {hud.bossName}
              </span>
              <span className={hud.bossPhase === 2 ? 'text-rose-400 animate-pulse' : 'text-[#DCE6FA]'}>
                {hud.bossPhase === 2 ? '🔥 2페이즈 광폭화' : `HP ${bossPct}%`}
              </span>
            </div>
            <div className="relative w-full h-4 bg-[#14121C] border border-[#0B0910] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#B91C1C] via-[#F97316] to-[#FACC15] transition-all duration-100"
                style={{ width: `${bossPct}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white rpg-text-outline">
                {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
              </div>
            </div>
            {hud.sealsAlive > 0 && (
              <div className="text-[11px] font-black text-[#FFE07A] mt-1 text-center">
                🛡️ 황금 수호석 {hud.sealsAlive}개 생존 — 파괴 시 보스 피해 증가!
              </div>
            )}
          </div>

          {hud.patternAlert && (
            <div className="px-4 py-1.5 bg-[#7C2D12]/95 border-2 border-[#FACC15] rounded-[4px] text-xs font-black text-[#FEF08A] shadow-lg animate-pulse">
              {hud.patternAlert}
            </div>
          )}
        </div>

        {/* Top-Right: Stopwatch + Exit */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="rpg-frame-dark px-3 py-1.5 text-xs font-black text-white flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#93C5FD]" />
            <span>{formatTime(hud.elapsedSec)}</span>
          </div>
          <button
            onClick={() => onExitPlaza(false)}
            className="rpg-frame-dark px-3 py-1.5 text-xs font-black text-[#FFE07A] flex items-center gap-1 hover:brightness-125 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 후퇴
          </button>
        </div>
      </div>

      {/* BOTTOM BAR — Touch D-Pad (Left) + Circular RPG Action Cluster (Right) */}
      <div className="flex items-end justify-between gap-3">
        {/* Touch / Click D-Pad for Mobile & Remote Play! */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1 w-[124px] h-[124px] select-none">
          <div />
          <button
            onPointerDown={() => onMoveDir(0, -1)}
            onPointerUp={() => onMoveDir(0, 0)}
            onPointerLeave={() => onMoveDir(0, 0)}
            className="rpg-frame-dark flex items-center justify-center text-white active:bg-[#4A5D94] cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <div />
          <button
            onPointerDown={() => onMoveDir(-1, 0)}
            onPointerUp={() => onMoveDir(0, 0)}
            onPointerLeave={() => onMoveDir(0, 0)}
            className="rpg-frame-dark flex items-center justify-center text-white active:bg-[#4A5D94] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="rpg-frame-dark/50 rounded-full flex items-center justify-center text-[9px] font-black text-white/50">
            이동
          </div>
          <button
            onPointerDown={() => onMoveDir(1, 0)}
            onPointerUp={() => onMoveDir(0, 0)}
            onPointerLeave={() => onMoveDir(0, 0)}
            className="rpg-frame-dark flex items-center justify-center text-white active:bg-[#4A5D94] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div />
          <button
            onPointerDown={() => onMoveDir(0, 1)}
            onPointerUp={() => onMoveDir(0, 0)}
            onPointerLeave={() => onMoveDir(0, 0)}
            className="rpg-frame-dark flex items-center justify-center text-white active:bg-[#4A5D94] cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <div />
        </div>

        {/* Circular RPG Action Cluster */}
        <div className="pointer-events-auto flex items-end gap-2">
          <div className="flex flex-col gap-2">
            <button
              onClick={onPotion}
              disabled={hud.potions <= 0}
              className="rpg-circle-btn w-12 h-12 bg-gradient-to-b from-[#34D399] to-[#059669] text-white flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
            >
              <FlaskConical className="w-4 h-4" />
              <span className="text-[10px] font-black leading-none">{hud.potions}</span>
            </button>
            <button
              onClick={onDash}
              disabled={hud.dashCooldown > 0}
              className="rpg-circle-btn relative w-12 h-12 bg-gradient-to-b from-[#60A5FA] to-[#2563EB] text-white flex flex-col items-center justify-center cursor-pointer disabled:opacity-55"
            >
              <Wind className="w-4 h-4" />
              <span className="text-[9px] font-black leading-none">회피</span>
              {hud.dashCooldown > 0 && (
                <span className="absolute inset-0 rounded-full bg-black/75 flex items-center justify-center text-[11px] font-black text-[#FFE07A]">
                  {hud.dashCooldown.toFixed(1)}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-end gap-1.5">
            {cls.skills.map((sk, idx) => {
              const cd = hud.cooldowns[idx];
              const disabled = cd > 0 || hud.mp < sk.mpCost;
              return (
                <button
                  key={sk.id}
                  onClick={() => onSkill(idx as 0 | 1 | 2)}
                  disabled={disabled}
                  className={`rpg-circle-btn relative w-14 h-14 flex flex-col items-center justify-center px-1 cursor-pointer ${
                    disabled ? 'bg-[#363245] text-[#9A92A8]' : 'bg-gradient-to-b from-[#455A91] to-[#233056] text-white'
                  }`}
                >
                  <span className={`text-[9px] font-black text-[#FFE07A] leading-none ${cd > 0 ? 'opacity-0' : ''}`}>{sk.key}</span>
                  <span className={`text-[10px] font-extrabold leading-tight text-center mt-0.5 line-clamp-2 ${cd > 0 ? 'opacity-0' : ''}`}>
                    {sk.name}
                  </span>
                  {cd > 0 && (
                    <span className="absolute inset-0 rounded-full bg-black/75 flex items-center justify-center text-xs font-black text-[#FFE07A]">
                      {cd.toFixed(1)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={onBasicAttack}
            className="rpg-circle-btn w-[70px] h-[70px] bg-gradient-to-b from-[#FFE07A] via-[#E5A436] to-[#B87616] text-[#261806] flex flex-col items-center justify-center cursor-pointer"
          >
            <Swords className="w-7 h-7" />
            <span className="text-[10px] font-black leading-none mt-0.5">공격 (Z)</span>
          </button>
        </div>
      </div>

      {/* Victory & Time-Attack Ranking Overlay */}
      {hud.status === 'victory' && hud.reward && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-lg p-6 space-y-4">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-xl bg-[#1E2944] border-2 border-[#FACC15] flex items-center justify-center mb-2">
                <Trophy className="w-8 h-8 text-[#FFE07A]" />
              </div>
              <div className="text-xs font-black text-[#B45309]">주간 보스 레이드 토벌 성공!</div>
              <h3 className="font-serif-kr text-2xl font-bold text-[#241C15]">
                클리어 타임 {formatTime(hud.clearTimeSec ?? hud.elapsedSec)}
              </h3>
            </div>

            {/* Guaranteed Epic Loot + Rewards */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-2.5">
                <div className="text-[10px] font-bold text-[#6E6254]">획득 재화</div>
                <div className="font-black text-[#241C15] mt-0.5">
                  +{hud.reward.gold}G · 강화석 +{hud.reward.enhanceStones} · 조각 +{hud.reward.starShards}
                </div>
              </div>
              <div className="rpg-frame-dark p-2.5 text-white">
                <div className="text-[10px] font-bold text-[#FFE07A]">확정 보스 장비 드랍!</div>
                <div className="font-black mt-0.5" style={{ color: RARITY_META[hud.reward.epicDrop.rarity].color }}>
                  {hud.reward.epicDrop.name}
                </div>
              </div>
            </div>

            {/* Weekly Time-Attack Ranking */}
            <div className="bg-[#FFFDF7] border-2 border-[#D4BA8B] rounded p-3">
              <div className="text-xs font-black text-[#1E2944] mb-1.5">🏆 주간 보스 타임어택 랭킹 TOP 5</div>
              <div className="space-y-1">
                {leaderboard.slice(0, 5).map((r, i) => (
                  <div
                    key={`${r.nickname}_${i}`}
                    className={`flex items-center justify-between text-xs px-2 py-1 rounded ${
                      r.isSelf ? 'bg-[#FEF3C7] font-black text-[#92400E]' : 'text-[#3C332B]'
                    }`}
                  >
                    <span>
                      <strong>#{i + 1}</strong> {r.nickname} <span className="opacity-70">({r.className})</span>
                    </span>
                    <span className="font-mono font-bold">{formatTime(r.clearTimeSec)}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => onExitPlaza(true)}
              className="fantasy-btn-gold w-full py-3 text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> 보상 수령 &amp; 광장으로 귀환
            </button>
          </div>
        </div>
      )}

      {/* Defeat Overlay */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <h3 className="font-serif-kr text-2xl font-bold text-[#C94A5A]">보스 공략 실패</h3>
            <p className="text-xs text-[#5C4E3E]">
              가방에서 장비를 장착·강화하거나, <strong>동료 치유사 세라</strong>와 함께 다시 도전해 보세요!
            </p>
            <div className="flex gap-2">
              <button onClick={() => onExitPlaza(false)} className="flex-1 fantasy-btn-navy py-2.5 text-xs cursor-pointer">
                광장으로
              </button>
              <button onClick={onRetry} className="flex-1 fantasy-btn-gold py-2.5 text-xs flex items-center justify-center gap-1 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> 다시 도전
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
