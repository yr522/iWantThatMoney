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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 md:p-4">
      {/* TOP BAR — Authentic Pixel-RPG Layout (inspired by Final Destiny) */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: Portrait + Chunky HP/MP + Boss Counter */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="rpg-frame-dark p-1.5 flex items-center gap-2.5 min-w-[235px]">
            {/* Pixel Portrait Frame */}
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
                <span className="text-xs font-extrabold text-[#FFFDF8] truncate rpg-text-outline">
                  {profile.nickname}
                </span>
                {hud.shieldActive && <Shield className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
              </div>

              {/* Chunky HP Bar */}
              <div className="relative h-4 w-full bg-[#181522] border border-[#0E0C14] overflow-hidden mb-1">
                <div
                  className="h-full bg-gradient-to-r from-[#DC2626] via-[#EF4444] to-[#F97316] transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white rpg-text-outline">
                  {hud.hp}/{hud.maxHp}
                </div>
              </div>

              {/* Segmented MP Bar */}
              <div className="relative h-2 w-full bg-[#181522] border border-[#0E0C14] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] transition-all duration-100"
                  style={{ width: `${mpPct}%` }}
                />
                <div className="absolute inset-0 grid grid-cols-4 pointer-events-none">
                  <div className="border-r border-[#181522]/70" />
                  <div className="border-r border-[#181522]/70" />
                  <div className="border-r border-[#181522]/70" />
                </div>
              </div>
            </div>
          </div>

          {/* Boss Kill Counter + Stage Pill */}
          <div className="flex items-center gap-1.5">
            <div className="rpg-frame-dark px-2.5 py-1 flex items-center gap-1.5 text-xs font-black text-white">
              <Skull className="w-3.5 h-3.5 text-[#FDE047]" />
              <span className="rpg-text-outline">
                {hud.bossName ? 'BOSS 출현!' : `${hud.bossCountdown} BOSS`}
              </span>
            </div>
            <div className="rpg-frame-dark px-2.5 py-1 text-[11px] font-extrabold text-[#FFE07A]">
              STAGE {hud.stage}
            </div>
            {hud.comboCount >= 2 && (
              <div className="px-2.5 py-1 bg-gradient-to-r from-[#EA580C] to-[#FACC15] border-2 border-[#181622] rounded-[4px] text-xs font-black text-white rpg-text-outline animate-pulse">
                {hud.comboCount} HIT!
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Bag Counter + Timer + Floating Loot Toast */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2">
            <div className="rpg-frame-dark px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-black text-[#FFE07A]">
              <Backpack className="w-4 h-4 text-[#D89E38]" />
              <span>{hud.bagCount}/{hud.bagMax}</span>
            </div>
            <div className="rpg-frame-dark px-3 py-1.5 flex items-center gap-1.5 text-xs font-black text-white">
              <Clock className="w-3.5 h-3.5 text-[#93C5FD]" />
              <span>TIME {mm}:{ss}</span>
            </div>
          </div>

          {/* Live Loot Acquisition Banner */}
          {hud.recentLoot && (
            <div className="rpg-frame-dark px-3 py-1.5 flex items-center gap-2 animate-bounce">
              <span
                className="w-4 h-4 rounded-[2px] border border-black shrink-0"
                style={{ backgroundColor: hud.recentLoot.iconColor }}
              />
              <span className="text-xs font-extrabold text-white rpg-text-outline">
                {hud.recentLoot.name} 획득!
              </span>
            </div>
          )}

          {/* Boss HP Bar */}
          {hud.bossName && (
            <div className="rpg-frame-dark px-3.5 py-2 min-w-[270px] md:min-w-[340px]">
              <div className="flex items-center justify-between text-[11px] font-black mb-1">
                <span className="text-[#FFE07A] flex items-center gap-1 rpg-text-outline">
                  <Flame className="w-3.5 h-3.5 text-orange-400" />
                  {hud.bossName}
                </span>
                <span className="text-rose-300">
                  {hud.bossPhase === 2 ? '광폭화!' : `${hud.bossHp}/${hud.bossMaxHp}`}
                </span>
              </div>
              <div className="w-full h-3 bg-[#14121C] border border-[#0B0910] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#DC2626] via-[#F97316] to-[#FACC15] transition-all duration-100"
                  style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Currency Counters + Pause + Settle/Return */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="rpg-frame-dark px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-black text-[#FFE07A]">
            <Coins className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>{(profile.gold + hud.sessionGold).toLocaleString()}</span>
          </div>
          <div className="rpg-frame-dark px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-black text-[#93C5FD]">
            <Sparkles className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{profile.starShards + hud.sessionShards}</span>
          </div>
          <button
            onClick={onTogglePause}
            className="rpg-frame-dark p-2 text-white hover:brightness-125 cursor-pointer"
            title={hud.paused ? '계속하기' : '일시정지'}
          >
            {hud.paused ? <Play className="w-4 h-4 text-[#4ADE80]" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onExitPlaza(true)}
            className="fantasy-btn-gold px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
            title="지금까지 자동사냥으로 모은 보상을 모두 정산하고 광장으로 돌아갑니다"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            정산·귀환
          </button>
        </div>
      </div>

      {/* BOTTOM BAR — Auto-Hunt Controls (Left) + Circular RPG Action Cluster (Right) */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left: AUTO Toggle + 2x Speed + Live Farmed Summary */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleAuto}
              className={`px-3.5 py-2 text-xs font-black tracking-wide flex items-center gap-1.5 cursor-pointer border-2 border-[#181622] rounded-[4px] shadow-md transition ${
                hud.autoHunt
                  ? 'bg-gradient-to-b from-[#FFE07A] to-[#D89E38] text-[#241706]'
                  : 'bg-[#2C2838] text-[#B8B0C8]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${hud.autoHunt ? 'bg-emerald-600 animate-ping' : 'bg-slate-500'}`} />
              AUTO {hud.autoHunt ? 'ON' : 'OFF'}
            </button>

            <button
              onClick={onToggleSpeed}
              className={`px-3 py-2 text-xs font-black flex items-center gap-1 cursor-pointer border-2 border-[#181622] rounded-[4px] shadow-md ${
                hud.speedMult === 2
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#2C2838] text-[#E2DCEB]'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              {hud.speedMult}x
            </button>
          </div>

          <div className="rpg-frame-dark px-2.5 py-1 text-[11px] font-bold text-[#DCE6FA] flex items-center gap-2.5">
            <span>획득 +{hud.sessionGold}G</span>
            <span>EXP +{hud.sessionExp}</span>
            <span className="text-[#FFE07A]">잔광 +{hud.sessionLight}</span>
          </div>
        </div>

        {/* Bottom-Right: Circular RPG Action Cluster (Final Destiny style!) */}
        <div className="pointer-events-auto flex items-end gap-2">
          {/* Utility Row: Dash + Potion */}
          <div className="flex flex-col gap-2">
            <button
              onClick={onPotion}
              disabled={hud.potions <= 0}
              className="rpg-circle-btn w-12 h-12 bg-gradient-to-b from-[#34D399] to-[#059669] text-white flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
              title="회복 물약 (R)"
            >
              <FlaskConical className="w-4 h-4" />
              <span className="text-[10px] font-black leading-none">{hud.potions}</span>
            </button>
            <button
              onClick={onDash}
              disabled={hud.dashCooldown > 0}
              className="rpg-circle-btn relative w-12 h-12 bg-gradient-to-b from-[#60A5FA] to-[#2563EB] text-white flex flex-col items-center justify-center cursor-pointer disabled:opacity-55"
              title="회피 대시 (Space)"
            >
              <Wind className="w-4 h-4" />
              <span className="text-[9px] font-black leading-none">회피</span>
              {hud.dashCooldown > 0 && (
                <span className="absolute inset-0 rounded-full bg-black/70 flex items-center justify-center text-[11px] font-black text-[#FFE07A]">
                  {hud.dashCooldown.toFixed(1)}
                </span>
              )}
            </button>
          </div>

          {/* 3 Class Skills Arc */}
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
                  className={`rpg-circle-btn relative w-14 h-14 flex flex-col items-center justify-center px-1 cursor-pointer ${
                    disabled
                      ? 'bg-[#363245] text-[#9A92A8]'
                      : 'bg-gradient-to-b from-[#455A91] to-[#233056] text-white hover:brightness-110'
                  }`}
                  title={`${sk.name} (MP ${sk.mpCost}) - ${sk.description}`}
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

          {/* Big Prominent Gold-Rimmed Basic Attack Button */}
          <button
            onClick={onBasicAttack}
            className="rpg-circle-btn w-[70px] h-[70px] bg-gradient-to-b from-[#FFE07A] via-[#E5A436] to-[#B87616] text-[#261806] flex flex-col items-center justify-center cursor-pointer hover:brightness-105"
            title="기본 공격 (Z)"
          >
            <Swords className="w-7 h-7" />
            <span className="text-[10px] font-black leading-none mt-0.5">공격 (Z)</span>
          </button>
        </div>
      </div>

      {/* Defeat Overlay */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#14121E]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <h3 className="font-serif-kr text-2xl font-bold text-[#C94A5A]">전투 불능</h3>
            <p className="text-xs text-[#5C4E3E]">
              지금까지 모은 전리품(<strong>+{hud.sessionGold}G · 잔광 +{hud.sessionLight}</strong>)을 챙겨 광장으로 돌아가거나 다시 도전할 수 있습니다!
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => onExitPlaza(true)}
                className="flex-1 fantasy-btn-navy py-2.5 text-xs cursor-pointer"
              >
                보상 정산 후 광장
              </button>
              <button
                onClick={onRetry}
                className="flex-1 fantasy-btn-gold py-2.5 text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 다시 도전
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
