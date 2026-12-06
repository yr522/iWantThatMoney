import React from 'react';
import {
  ArrowLeft,
  Shield,
  Flame,
  Wind,
  FlaskConical,
  RotateCcw,
  Pause,
  Play,
  FastForward,
  Sparkles,
  Skull,
  Backpack,
  Clock,
  Swords,
  Coins,
} from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import type { DungeonHudSnapshot } from '../game/DungeonScene';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

interface Props {
  profile: CharacterProfile;
  hud: DungeonHudSnapshot;
  onBasicAttack: () => void;
  onSkill: (idx: 0 | 1 | 2) => void;
  onDash: () => void;
  onPotion: () => void;
  onToggleAuto: () => void;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onExitPlaza: (claimReward: boolean) => void;
  onRetry: () => void;
}

export const DungeonHUD: React.FC<Props> = ({
  profile,
  hud,
  onBasicAttack,
  onSkill,
  onDash,
  onPotion,
  onToggleAuto,
  onToggleSpeed,
  onTogglePause,
  onExitPlaza,
  onRetry,
}) => {
  const cls = STARTER_CLASSES[profile.classId];
  const hpPct = Math.max(0, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100));
  const mpPct = Math.max(0, Math.round((hud.mp / Math.max(1, hud.maxMp)) * 100));
  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, '0');
  const ss = String(hud.elapsedSec % 60).padStart(2, '0');

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] md:p-4">
      {/* ================= TOP BAR ================= */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: gold-ring portrait + capsule HP/MP + boss counter */}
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
                {hud.shieldActive && <Shield className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
              </div>

              {/* HP capsule */}
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-5 text-[10px] font-bold text-[#FFB3BF]">HP</span>
                <div className="relative capsule-track flex-1 h-3.5">
                  <div className="capsule-fill fill-hp" style={{ width: `${hpPct}%` }} />
                  <div className="absolute inset-0 flex items-center justify-center text-[9.5px] font-bold text-white tabular-nums rpg-text-outline">
                    {hud.hp}/{hud.maxHp}
                  </div>
                </div>
              </div>

              {/* MP capsule */}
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

          {/* Boss counter + stage + combo */}
          <div className="flex items-center gap-1.5">
            <div className="glass glass-pill h-8 px-3 flex items-center gap-1.5 text-[11px] font-bold text-white tabular-nums">
              <Skull className="w-3.5 h-3.5 text-[#F2D694]" />
              <span>{hud.bossName ? 'BOSS 출현!' : `${hud.bossCountdown} BOSS`}</span>
            </div>
            <div className="glass glass-pill h-8 px-3 flex items-center text-[11px] font-bold text-[#F2D694] tabular-nums">
              STAGE {hud.stage}
            </div>
            {hud.comboCount >= 2 && (
              <div className="h-8 px-3 rounded-full flex items-center bg-gradient-to-r from-[#F2496B] to-[#F2D694] text-xs font-extrabold text-white tabular-nums shadow-[0_0_16px_rgba(242,73,107,0.45)] rpg-text-outline animate-pulse">
                {hud.comboCount} HIT!
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: currency + pause + settle */}
        <div className="pointer-events-auto flex items-center gap-1.5 md:order-3">
          <div className="hidden sm:flex glass glass-pill h-10 px-3 items-center gap-1.5 text-xs font-semibold text-[#F2D694] tabular-nums">
            <Coins className="w-3.5 h-3.5" />
            <span>{(profile.gold + hud.sessionGold).toLocaleString()}</span>
          </div>
          <div className="hidden sm:flex glass glass-pill h-10 px-3 items-center gap-1.5 text-xs font-semibold text-[#9CC3FF] tabular-nums">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{profile.starShards + hud.sessionShards}</span>
          </div>
          <button
            onClick={onTogglePause}
            className="glass glass-pill w-10 h-10 flex items-center justify-center text-white cursor-pointer"
            title={hud.paused ? '계속하기' : '일시정지'}
            aria-label={hud.paused ? '계속하기' : '일시정지'}
          >
            {hud.paused ? <Play className="w-4 h-4 text-[#86EFAC]" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onExitPlaza(true)}
            className="fantasy-btn-gold h-10 px-3.5 text-xs flex items-center gap-1 cursor-pointer"
            title="지금까지 자동사냥으로 모은 보상을 모두 정산하고 광장으로 돌아갑니다"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            정산·귀환
          </button>
        </div>

        {/* Top-Center: bag + timer + loot toast + boss HP */}
        <div className="pointer-events-auto w-full md:w-auto md:order-2 flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="glass glass-pill h-8 px-3 flex items-center gap-1.5 text-[11px] font-bold text-[#F2D694] tabular-nums">
              <Backpack className="w-3.5 h-3.5" />
              <span>
                {hud.bagCount}/{hud.bagMax}
              </span>
            </div>
            <div className="glass glass-pill h-8 px-3 flex items-center gap-1.5 text-[11px] font-bold text-white tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#9CC3FF]" />
              <span>
                TIME {mm}:{ss}
              </span>
            </div>
          </div>

          {/* Live loot banner */}
          {hud.recentLoot && (
            <div className="glass glass-sparkle relative pl-1.5 pr-3.5 py-1.5 flex items-center gap-2 animate-bounce">
              <span
                className="w-7 h-7 rounded-lg border border-white/30 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                style={{ backgroundColor: hud.recentLoot.iconColor }}
              />
              <span className="text-xs font-bold text-white">{hud.recentLoot.name} 획득!</span>
            </div>
          )}

          {/* Boss HP capsule */}
          {hud.bossName && (
            <div className="glass px-4 py-2.5 w-full max-w-[360px] md:min-w-[340px]">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                <span className="text-[#F2D694] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#FF9B7A]" />
                  {hud.bossName}
                </span>
                <span className="text-[#FFB3BF] tabular-nums">
                  {hud.bossPhase === 2 ? '광폭화!' : `${hud.bossHp}/${hud.bossMaxHp}`}
                </span>
              </div>
              <div className="capsule-track w-full h-2.5">
                <div
                  className="capsule-fill fill-boss"
                  style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= BOTTOM BAR ================= */}
      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        {/* Auto-hunt controls + session summary */}
        <div className="pointer-events-auto flex flex-col gap-1.5 self-start">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleAuto}
              aria-pressed={hud.autoHunt}
              className={`h-10 px-4 rounded-full text-xs font-bold tracking-wide flex items-center gap-1.5 cursor-pointer transition ${
                hud.autoHunt ? 'fantasy-btn-gold' : 'glass glass-pill text-white/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${hud.autoHunt ? 'bg-emerald-600 animate-ping' : 'bg-white/35'}`} />
              AUTO {hud.autoHunt ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={onToggleSpeed}
              aria-pressed={hud.speedMult === 2}
              className={`h-10 px-3.5 rounded-full text-xs font-bold flex items-center gap-1 tabular-nums cursor-pointer ${
                hud.speedMult === 2 ? 'fantasy-btn-navy' : 'glass glass-pill text-white/80'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              {hud.speedMult}x
            </button>
          </div>

          <div className="glass glass-pill h-8 px-3 text-[11px] font-semibold text-[#DCE3F5] flex items-center gap-2.5 tabular-nums">
            <span>획득 +{hud.sessionGold}G</span>
            <span>EXP +{hud.sessionExp}</span>
            <span className="text-[#F2D694]">잔광 +{hud.sessionLight}</span>
          </div>
        </div>

        {/* Circular glass action cluster */}
        <div className="pointer-events-auto flex items-end gap-2 self-end">
          <div className="flex flex-col gap-2">
            <button
              onClick={onPotion}
              disabled={hud.potions <= 0}
              className="glass-circle w-12 h-12 text-[#86EFAC] flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
              title="회복 물약 (R)"
              aria-label="회복 물약"
            >
              <FlaskConical className="w-4 h-4" />
              <span className="text-[10px] font-bold leading-none text-white tabular-nums">{hud.potions}</span>
            </button>
            <button
              onClick={onDash}
              disabled={hud.dashCooldown > 0}
              className="glass-circle relative w-12 h-12 text-[#9CC3FF] flex flex-col items-center justify-center cursor-pointer"
              title="회피 대시 (Space)"
              aria-label="회피 대시"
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

          {/* 3 class skills */}
          <div className="flex items-end gap-1.5">
            {cls.skills.map((sk, idx) => {
              const cd = hud.cooldowns[idx];
              const noMp = hud.mp < sk.mpCost;
              const disabled = cd > 0 || noMp;
              return (
                <button
                  key={sk.id}
                  onClick={() => onSkill(idx as 0 | 1 | 2)}
                  disabled={disabled}
                  className={`glass-circle relative w-14 h-14 flex flex-col items-center justify-center px-1 cursor-pointer ${
                    disabled ? 'text-white/45' : 'text-white'
                  }`}
                  title={`${sk.name} (MP ${sk.mpCost}) - ${sk.description}`}
                >
                  <span className={`text-[9px] font-bold text-[#F2D694] leading-none ${cd > 0 ? 'opacity-0' : ''}`}>{sk.key}</span>
                  <span className={`text-[10px] font-semibold leading-tight text-center mt-0.5 line-clamp-2 ${cd > 0 ? 'opacity-0' : ''}`}>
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

          {/* Primary basic attack — champagne glass orb */}
          <button
            onClick={onBasicAttack}
            className="glass-circle glass-circle-primary w-[72px] h-[72px] flex flex-col items-center justify-center cursor-pointer"
            title="기본 공격 (Z)"
          >
            <Swords className="w-7 h-7" />
            <span className="text-[10px] font-bold leading-none mt-0.5">공격 (Z)</span>
          </button>
        </div>
      </div>

      {/* Defeat overlay (cream editorial) */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <div className="eyebrow">Defeated</div>
            <h3 className="font-editorial text-3xl text-[#1A2238]">전투 불능</h3>
            <p className="text-xs text-[#4A5170] leading-relaxed">
              지금까지 모은 전리품(<strong className="text-[#1A2238]">+{hud.sessionGold}G · 잔광 +{hud.sessionLight}</strong>)을 챙겨 광장으로 돌아가거나 다시 도전할 수 있습니다!
            </p>
            <div className="flex gap-2">
              <button onClick={() => onExitPlaza(true)} className="flex-1 fantasy-btn-navy h-12 text-sm cursor-pointer">
                보상 정산 후 광장
              </button>
              <button
                onClick={onRetry}
                className="flex-1 fantasy-btn-gold h-12 text-sm flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> 다시 도전
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
