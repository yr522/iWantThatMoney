import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Wind,
  Swords,
  Trophy,
  RotateCcw,
  Clock,
  Sparkles,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { RARITY_META, getSkillDef } from '@moratorium/shared';
import type { BossRaidHudSnapshot } from '../game/BossRaidScene';
import { SEAT_ART } from '../game/customArt';
import { COMBAT_KEYS } from '../game/combatKeys';
import { PartyPortraitCard, PotionButton, SkillCutInOverlay, type PartyMemberDisplay } from './CombatHudShared';

export interface RaidRankEntry {
  nickname: string;
  className: string;
  clearTimeSec: number;
  isSelf?: boolean;
}

interface Props {
  profile: CharacterProfile;
  /** Where leaving leads, e.g. '광장' or the name of a life field. */
  outside: string;
  hud: BossRaidHudSnapshot;
  leaderboard: RaidRankEntry[];
  /** This victory paid no loot: this week's was taken before it. */
  rewardLocked: boolean;
  /** The bag was full, so the piece of gear became gold and stones. */
  dropDismantled: boolean;
  onMoveDir: (dx: number, dy: number) => void;
  onBasicAttack: () => void;
  /** Loadout slot index (docs/13 §2). */
  onSkill: (slot: number) => void;
  onDash: () => void;
  onPotion: () => void;
  onMpPotion: () => void;
  onExitPlaza: () => void;
  onRetry: () => void;
  onInputLock?: (locked: boolean) => void;
}

export const BossRaidHUD: React.FC<Props> = ({
  profile,
  outside,
  hud,
  leaderboard,
  rewardLocked,
  dropDismantled,
  onMoveDir,
  onBasicAttack,
  onSkill,
  onDash,
  onPotion,
  onMpPotion,
  onExitPlaza,
  onRetry,
  onInputLock,
}) => {
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  useEffect(() => {
    const locked = exitConfirmOpen || hud.status !== 'fighting';
    onInputLock?.(locked);
  }, [exitConfirmOpen, hud.status, onInputLock]);

  useEffect(() => {
    if (hud.status !== 'fighting' && exitConfirmOpen) {
      setExitConfirmOpen(false);
    }
  }, [hud.status, exitConfirmOpen]);

  // Equipped loadout (slot index = key binding); empty slots are hidden.
  const skillKey = hud.skillIds.join('|');
  const skillSlots = useMemo(() => hud.skillIds.map((id) => getSkillDef(profile.classId, id)), [profile.classId, skillKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const bossPct = Math.max(0, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));

  const formatTime = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = (sec % 60).toFixed(1).padStart(4, '0');
    return `${m}:${s}`;
  };

  const partyMembers: PartyMemberDisplay[] = [
    {
      slot: 0,
      nickname: profile.nickname,
      classId: profile.classId,
      isSelf: true,
      portraitUrl: SEAT_ART[0].portrait,
      bubbleText: null,
    },
  ];
  if (hud.hasAiCompanion) {
    partyMembers.push({
      slot: 1,
      nickname: '치유사 세라',
      classId: 'healer',
      isSelf: false,
      portraitUrl: SEAT_ART[1].portrait,
      bubbleText: null,
    });
  }

  const handleRequestExit = () => {
    if (hud.status === 'fighting') {
      setExitConfirmOpen(true);
    } else {
      onExitPlaza();
    }
  };

  const dpadBtn = (dx: number, dy: number, icon: React.ReactNode, label: string) => (
    <button
      onPointerDown={() => onMoveDir(dx, dy)}
      onPointerUp={() => onMoveDir(0, 0)}
      onPointerLeave={() => onMoveDir(0, 0)}
      aria-label={label}
      className="glass-circle w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center text-white active:bg-[#9A2129]/25 cursor-pointer touch-none"
    >
      {icon}
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* ================= ULTIMATE CUT-IN (z-30) ================= */}
      <SkillCutInOverlay cutIn={hud.activeCutIn} />

      <div className="absolute inset-0 z-20" inert={exitConfirmOpen || hud.status !== 'fighting' ? true : undefined}>
      {/* ================= B-LAYOUT: LEFT-STACKED PARTY PORTRAITS ================= */}
      <div className="pointer-events-none absolute left-2 md:left-4 top-[42%] -translate-y-1/2 flex flex-col items-start gap-2.5 md:gap-4 z-20">
        {partyMembers.map((m) => (
          <PartyPortraitCard key={m.slot} member={m} shieldActive={hud.shieldActive} layout="b" />
        ))}
      </div>

      {/* ================= TOP-CENTER: GIANT BOSS HP CAPSULE + PATTERN ALERT ================= */}
      <div className="pointer-events-auto absolute top-[max(0.5rem,env(safe-area-inset-top))] md:top-4 left-1/2 -translate-x-1/2 w-[min(46vw,460px)] max-sm:left-2 max-sm:translate-x-0 max-sm:w-[calc(100vw-11.5rem)] flex flex-col items-center gap-1.5 z-20">
        <div className="w-full glass glass-sparkle relative px-4 py-2">
          <div className="flex items-center justify-between text-xs font-bold mb-1">
            <span className="text-[#EADFC6] flex items-center gap-1.5 truncate">
              <Flame className="w-4 h-4 text-[#FF9B7A] shrink-0" />
              <span className="truncate">{hud.bossName}</span>
            </span>
            <span className={`tabular-nums shrink-0 ml-2 ${hud.bossPhase === 2 ? 'text-[#FF8FA3] animate-pulse' : 'text-[#DCE3F5]'}`}>
              {hud.bossPhase === 2 ? '🔥 2페이즈 광폭화' : `HP ${bossPct}%`}
            </span>
          </div>
          <div className="relative capsule-track w-full h-3.5 md:h-4">
            <div className="capsule-fill fill-boss" style={{ width: `${bossPct}%` }} />
            <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white tabular-nums rpg-text-outline">
              {hud.bossHp.toLocaleString()} / {hud.bossMaxHp.toLocaleString()}
            </div>
          </div>
          {hud.sealsAlive > 0 && (
            <div className="text-[11px] font-semibold text-[#EADFC6] mt-1 text-center">
              🛡️ 황금 수호석 {hud.sealsAlive}개 생존 — 파괴 시 보스 피해 증가!
            </div>
          )}
        </div>

        {hud.patternAlert && (
          <div className="px-4 py-1.5 rounded-full bg-[#5B1420]/85 border border-[#EADFC6]/60 backdrop-blur-md text-xs font-bold text-[#FFE7B0] shadow-[0_0_24px_rgba(242,73,107,0.45)] animate-pulse text-center">
            {hud.patternAlert}
          </div>
        )}
      </div>

      {/* ================= TOP-RIGHT: TIME + EXIT TO PLAZA ================= */}
      <div className="pointer-events-auto absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] md:right-4 md:top-4 flex items-center gap-2 z-30">
        <div className="glass rounded-xl px-3 h-9 md:h-10 flex items-center gap-1.5 text-xs font-bold text-white tabular-nums">
          <Clock className="w-3.5 h-3.5 text-[#EADFC6]" />
          <span>{formatTime(hud.elapsedSec)}</span>
        </div>
        <button
          onClick={handleRequestExit}
          className="glass glass-pill h-9 md:h-10 px-3 md:px-3.5 text-xs font-bold text-[#EADFC6] flex items-center gap-1 cursor-pointer hover:bg-[#1E2744]/85"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {outside === '광장' ? '광장 복귀' : '밖으로'}
        </button>
      </div>

      {/* ================= BOTTOM BAR ================= */}
      <div className="pointer-events-none absolute inset-x-2 md:inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] md:bottom-6 flex items-end justify-between gap-1.5 sm:gap-2 z-20">
        {/* Compact Glass D-pad (touch & mouse) */}
        <div className="pointer-events-auto relative w-[94px] h-[94px] sm:w-[122px] sm:h-[122px] shrink-0 select-none">
          <div className="absolute inset-2 rounded-full border border-[#EADFC6]/25 bg-[rgba(17,23,41,0.38)] backdrop-blur-md" />
          <div className="relative grid grid-cols-3 place-items-center w-full h-full">
            <div />
            {dpadBtn(0, -1, <ChevronUp className="w-4 h-4" />, '위로 이동')}
            <div />
            {dpadBtn(-1, 0, <ChevronLeft className="w-4 h-4" />, '왼쪽 이동')}
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-[8.5px] sm:text-[9px] font-bold text-white/55">
              이동
            </div>
            {dpadBtn(1, 0, <ChevronRight className="w-4 h-4" />, '오른쪽 이동')}
            <div />
            {dpadBtn(0, 1, <ChevronDown className="w-4 h-4" />, '아래로 이동')}
            <div />
          </div>
        </div>

        {/* Unified Action Dock: Skills (Z, X, C) -> Potion (V) -> Dash (Space) -> Basic Attack (J) */}
        <div className="pointer-events-auto glass rounded-3xl sm:glass-pill glass-sparkle relative flex flex-wrap sm:flex-nowrap items-center justify-end gap-1.5 md:gap-2.5 pl-2.5 pr-2 sm:pl-3 sm:pr-2.5 pt-3 pb-2 overflow-visible max-w-[calc(100vw-110px)] sm:max-w-full">
          {skillSlots.map((sk, idx) => {
            if (!sk) return null;
            const cd = hud.cooldowns[idx] ?? 0;
            const ratio = cd > 0 ? Math.min(1, cd / Math.max(0.1, sk.cooldownSec)) : 0;
            const noMp = hud.mp < sk.mpCost;
            const isReady = cd <= 0 && !noMp;
            const isUlt = sk.slotType === 'ultimate';
            const keyLabel = COMBAT_KEYS.SKILL_LABELS[idx];
            return (
              <div key={sk.id} className="relative shrink-0">
                <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#F4F1EA] text-[#1E1E1E] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                  {keyLabel}
                </span>
                <button
                  onClick={() => onSkill(idx)}
                  disabled={!isReady}
                  title={`${sk.name} [${keyLabel}] (MP ${sk.mpCost})`}
                  aria-label={`${sk.name} (${keyLabel})`}
                  className={`glass-circle relative w-11 h-11 md:w-[52px] md:h-[52px] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition ${
                    isUlt ? 'ult-ring' : ''
                  } ${
                    isReady
                      ? '!bg-gradient-to-b !from-[#9A2129] !to-[#8A1C23] !border-[#FBF5EE] !text-[#FBF5EE] shadow-[0_0_14px_rgba(179,38,46,0.55)]'
                      : 'text-white/55'
                  }`}
                >
                  <span className={`text-[9px] font-extrabold leading-none ${isReady ? 'text-[#5C3D0C]' : 'text-[#EADFC6]'}`}>
                    {isUlt ? '✦' : 'SKILL'}
                  </span>
                  <span className="text-[9.5px] font-extrabold leading-tight text-center mt-0.5 px-0.5 line-clamp-2">
                    {sk.name}
                  </span>
                  {cd > 0 && (
                    <span
                      className="absolute inset-0 rounded-full flex items-center justify-center text-[11px] font-bold text-[#EADFC6] tabular-nums"
                      style={{
                        background: `conic-gradient(rgba(6,10,24,0.84) ${ratio * 360}deg, rgba(6,10,24,0.4) 0deg)`,
                      }}
                    >
                      {cd.toFixed(1)}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Potions: HP (V) / MP (B) */}
          <PotionButton
            kind="hp"
            keyLabel={COMBAT_KEYS.POTION_LABEL}
            count={hud.hpPotions}
            cooldown={hud.hpPotionCd}
            cooldownMax={hud.potionCdMax}
            onClick={onPotion}
            sizeClass="w-11 h-11 md:w-[50px] md:h-[50px]"
          />
          <PotionButton
            kind="mp"
            keyLabel={COMBAT_KEYS.MP_POTION_LABEL}
            count={hud.mpPotions}
            cooldown={hud.mpPotionCd}
            cooldownMax={hud.potionCdMax}
            onClick={onMpPotion}
            sizeClass="w-11 h-11 md:w-[50px] md:h-[50px]"
          />

          {/* Dash (Space) */}
          <div className="relative shrink-0">
            <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 px-1.5 h-5 rounded-md bg-[#F4F1EA] text-[#1E1E1E] text-[8.5px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
              {COMBAT_KEYS.DASH_LABEL}
            </span>
            <button
              onClick={onDash}
              disabled={hud.dashCooldown > 0}
              aria-label="회피 대시 (Space)"
              className="glass-circle relative w-11 h-11 md:w-[50px] md:h-[50px] text-[#EADFC6] flex flex-col items-center justify-center cursor-pointer"
            >
              <Wind className="w-4 h-4" />
              <span className="text-[9px] font-bold leading-none text-white mt-0.5">회피</span>
              {hud.dashCooldown > 0 && (
                <span className="cooldown-veil absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#EADFC6] tabular-nums">
                  {hud.dashCooldown.toFixed(1)}
                </span>
              )}
            </button>
          </div>

          <span className="w-px h-8 bg-white/15 shrink-0" />

          {/* Basic Attack (J) — fixed key label so it never conflicts with Z skill */}
          <div className="relative shrink-0">
            <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#F4F1EA] text-[#1E1E1E] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
              {COMBAT_KEYS.BASIC_ATTACK_LABEL}
            </span>
            <button
              onClick={onBasicAttack}
              aria-label={`일반 공격 (${COMBAT_KEYS.BASIC_ATTACK_LABEL})`}
              className="glass-circle glass-circle-primary w-12 h-12 md:w-14 md:h-14 flex flex-col items-center justify-center cursor-pointer"
            >
              <Swords className="w-5 h-5" />
              <span className="text-[9.5px] font-extrabold leading-none mt-0.5">공격</span>
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* ================= EARLY EXIT CONFIRMATION MODAL ================= */}
      {exitConfirmOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121212]/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-sm p-6 text-center space-y-4">
            <div className="eyebrow">Boss Raid Exit</div>
            <h3 className="font-editorial text-2xl text-[#1E1E1E]">중도 퇴장하시겠습니까?</h3>
            <p className="text-xs text-[#4A453D] leading-relaxed">
              보스 레이드 토벌 중 퇴장하면 클리어 보상을 받을 수 없으며, 있던 곳으로 돌아갑니다({outside}).
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setExitConfirmOpen(false)}
                className="flex-1 fantasy-btn-navy h-11 text-sm cursor-pointer"
              >
                계속 싸우기
              </button>
              <button
                onClick={() => {
                  setExitConfirmOpen(false);
                  onExitPlaza();
                }}
                className="flex-1 fantasy-btn-gold h-11 text-sm cursor-pointer"
              >
                {outside === '광장' ? '광장 복귀' : '밖으로'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= VICTORY & TIME-ATTACK RANKING ================= */}
      {hud.status === 'victory' && hud.reward && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121212]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-lg p-6 space-y-4 overflow-y-auto">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#1E1E1E] border border-[#EADFC6] flex items-center justify-center mb-3 shadow-[0_0_0_4px_rgba(242,214,148,0.25)]">
                <Trophy className="w-7 h-7 text-[#EADFC6]" />
              </div>
              <div className="eyebrow">주간 보스 레이드 토벌 성공!</div>
              <h3 className="font-editorial text-3xl text-[#1E1E1E] mt-1.5 tabular-nums">
                클리어 타임 {formatTime(hud.clearTimeSec ?? hud.elapsedSec)}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="editorial-card p-3">
                <div className="text-[10px] font-bold text-[#6E685E] uppercase tracking-wider">획득 재화</div>
                <div className="font-bold text-[#1E1E1E] mt-1 tabular-nums">
                  {rewardLocked ? '이번 주 보상 수령 완료' : <>+{hud.reward.gold}G · 강화석 +{hud.reward.enhanceStones} · 조각 +{hud.reward.starShards}</>}
                </div>
              </div>
              {!rewardLocked && <div
                className="rarity-card relative overflow-hidden p-3"
                style={{ ['--rarity' as string]: RARITY_META[hud.reward.epicDrop.rarity].color } as React.CSSProperties}
              >
                <div className="text-[10px] font-bold text-[#8A1C23] uppercase tracking-wider">확정 보스 장비 드랍!</div>
                <div className="font-bold mt-1" style={{ color: RARITY_META[hud.reward.epicDrop.rarity].color }}>
                  {hud.reward.epicDrop.name}
                </div>
                {dropDismantled && <div className="mt-1 text-[#4A453D]">가방이 가득 차서 골드와 강화석으로 분해했어요.</div>}
              </div>}
            </div>

            <div className="editorial-card p-3.5">
              <div className="text-xs font-bold text-[#1E1E1E] mb-2">🏆 주간 보스 타임어택 랭킹 TOP 5</div>
              <div className="divide-y divide-[#E3DCCD]">
                {!leaderboard.length && <div className="text-xs text-[#4A453D] px-2.5 py-2">이번 주 기록이 아직 없어요.</div>}
                {leaderboard.slice(0, 5).map((r, i) => (
                  <div
                    key={`${r.nickname}_${i}`}
                    className={`flex items-center justify-between text-xs px-2.5 py-2 ${
                      r.isSelf ? 'bg-[#F5EEE4] rounded-lg font-bold text-[#7A5714]' : 'text-[#4A453D]'
                    }`}
                  >
                    <span>
                      <strong className="text-[#1E1E1E] tabular-nums">#{i + 1}</strong> {r.nickname}{' '}
                      <span className="opacity-70">({r.className})</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatTime(r.clearTimeSec)}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => onExitPlaza()}
              className="fantasy-btn-gold w-full h-12 text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" /> {rewardLocked ? '기록 남기고 ' : '보상 챙겨서 '}{outside === '광장' ? '광장으로 귀환' : '돌아가기'}
            </button>
          </div>
        </div>
      )}

      {/* ================= DEFEAT OVERLAY ================= */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#121212]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <div className="eyebrow">Raid Failed</div>
            <h3 className="font-editorial text-3xl text-[#1E1E1E]">보스 공략 실패</h3>
            <p className="text-xs text-[#4A453D] leading-relaxed">
              가방에서 장비를 장착·강화하거나, <strong className="text-[#1E1E1E]">동료 치유사 세라</strong>와 함께 다시 도전해 보세요!
            </p>
            <div className="flex gap-2">
              <button onClick={() => onExitPlaza()} className="flex-1 fantasy-btn-navy h-12 text-sm cursor-pointer">
                {outside === '광장' ? '광장으로' : '밖으로'}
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
