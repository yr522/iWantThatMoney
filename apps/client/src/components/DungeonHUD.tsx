import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Shield,
  Heart,
  Swords,
  Flame,
  FlaskConical,
  RotateCcw,
  FastForward,
  Backpack,
  Clock,
  Send,
  MessageSquare,
  Users,
  Sparkles,
} from 'lucide-react';
import type { CharacterProfile, StarterClassId } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import type { DungeonHudSnapshot, DungeonPartyMemberSnapshot } from '../game/DungeonScene';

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
  onSetPartySize: (size: 1 | 2 | 3 | 4) => void;
  onSendPartyChat: (text: string) => void;
}

const PARTY_SIZES: ReadonlyArray<1 | 2 | 3 | 4> = [1, 2, 3, 4];
const DUNGEON_NAME = '잔광의 숲';
const SKILL_KEYS: ReadonlyArray<string> = ['Z', 'X', 'C'];

const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));

function formatCompactNum(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.floor(n));
}

const ClassIcon: React.FC<{ classId: StarterClassId }> = ({ classId }) => {
  switch (classId) {
    case 'knight':
      return <Shield className="w-3.5 h-3.5 text-[#F2D694] shrink-0" />;
    case 'healer':
      return <Heart className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />;
    case 'mage':
      return <Sparkles className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />;
    case 'swordsman':
      return <Swords className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />;
  }
};

const PartyCard: React.FC<{
  member: DungeonPartyMemberSnapshot;
  shieldActive: boolean;
  isRecentSpeaker: boolean;
}> = ({ member, shieldActive, isRecentSpeaker }) => {
  const isRight = member.slot >= 2;
  const sizeCls = 'w-[96px] h-[130px] md:w-[150px] md:h-[204px]';
  const slideCls = isRecentSpeaker
    ? isRight
      ? '-translate-x-5 md:-translate-x-9'
      : 'translate-x-5 md:translate-x-9'
    : 'translate-x-0';

  return (
    <div
      className={`pointer-events-none flex items-start gap-2.5 transition-transform duration-500 ease-out ${slideCls} ${
        isRight ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Tall vertical rectangular portrait (1.5x scale for 2:2 split, or fitted for 4-left stack) */}
      <div className="relative shrink-0">
        <div className={`${sizeCls} rounded-2xl p-[1.5px] bg-gradient-to-b from-[#F5DC9F] via-[#D9B15F] to-[#8C6D32] shadow-[0_8px_24px_rgba(4,8,22,0.65)]`}>
          <div className="w-full h-full rounded-[14px] overflow-hidden bg-[#12192E] relative">
            <img
              src={member.portraitUrl}
              alt={member.nickname}
              draggable={false}
              className="w-full h-full object-cover object-top select-none"
            />
            <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#090E1E]/80 to-transparent" />
          </div>
        </div>
        <span className={`party-badge absolute -top-1.5 ${isRight ? '-right-1.5' : '-left-1.5'}`}>
          {member.slot + 1}P
        </span>
      </div>

      {/* Beside portrait: Class icon + Nickname (NO HP/MP bars, NO class name text) + Speech bubble */}
      <div className={`flex flex-col gap-2 pt-1 ${isRight ? 'items-end' : 'items-start'}`}>
        <div className="glass glass-pill px-2.5 py-1 flex items-center gap-1.5 max-w-[140px] md:max-w-[170px]">
          <ClassIcon classId={member.classId} />
          <span className="text-xs md:text-[13px] font-bold text-white truncate">{member.nickname}</span>
          {member.isSelf && shieldActive && <Shield className="w-3 h-3 text-sky-300 shrink-0" />}
        </div>

        {/* Flat cream speech bubble (no border, generous padding, up to 300px wide) */}
        {member.bubbleText && (
          <div
            key={member.bubbleText}
            className={`cream-bubble relative px-4 py-2.5 md:px-5 md:py-3 w-max max-w-[200px] md:max-w-[300px] text-xs md:text-[13.5px] font-semibold leading-relaxed break-words ${
              isRight ? 'tail-right' : 'tail-left'
            }`}
            style={{ ['--bubble-origin' as string]: isRight ? 'right center' : 'left center' }}
          >
            {member.bubbleText}
          </div>
        )}
      </div>
    </div>
  );
};

export const DungeonHUD: React.FC<Props> = ({
  profile,
  hud,
  onSkill,
  onPotion,
  onToggleAuto,
  onToggleSpeed,
  onExitPlaza,
  onRetry,
  onSetPartySize,
  onSendPartyChat,
}) => {
  const [chat, setChat] = useState('');
  const [partyPopupOpen, setPartyPopupOpen] = useState(false);
  const [partyHovered, setPartyHovered] = useState(false);
  const [isHoverDevice, setIsHoverDevice] = useState(true);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  // Distinguish PC (hover-only) vs Mobile/Touch (tap-toggle only)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => {
      setIsHoverDevice(mq.matches);
      setPartyPopupOpen(false);
      setPartyHovered(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const cls = STARTER_CLASSES[profile.classId];
  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, '0');
  const ss = String(hud.elapsedSec % 60).padStart(2, '0');
  const stageLabel = hud.bossName ? 'BOSS' : `STAGE ${String(hud.stage).padStart(2, '0')}`;
  const members = hud.partyMembers.filter((m) => m.slot < hud.partySize);
  const leftMembers = members.filter((m) => m.slot === 0 || m.slot === 1);
  const rightMembers = members.filter((m) => m.slot === 2 || m.slot === 3);
  const isPartyBuffActive = hud.partySize >= 2;
  const showPartyPopup = isHoverDevice ? partyHovered : partyPopupOpen;

  const submitChat = () => {
    const text = chat.trim();
    if (!text) return;
    onSendPartyChat(text);
    setChat('');
  };

  const handleRequestExit = () => {
    if (hud.status === 'fighting') {
      setExitConfirmOpen(true);
    } else {
      onExitPlaza(true);
    }
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* ================= ULTIMATE CUT-IN (프로필 UI보다 윗 레이어 z-30 · 순수 검정 배경 · 좌우 페이드 일러스트 슬라이드 · 잔상 글씨 · 방향성 발광 테두리) ================= */}
      {hud.activeCutIn && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden" aria-hidden>
          <div className="w-[130%] shrink-0" style={{ transform: 'rotate(-5deg)' }}>
            <div key={hud.activeCutIn.id} className="skill-cutin relative">
              <div className="cutin-goldline cutin-goldline-top" />
              <div className="relative h-[24vh] min-h-[120px] max-h-[260px] overflow-hidden bg-black flex items-center justify-center">
                {/* Centered eye-crop illustration with subtle left/right alpha fade & right->left slide-in */}
                <img
                  src={hud.activeCutIn.cutInUrl}
                  alt=""
                  draggable={false}
                  className="cutin-art h-full w-[78%] max-w-[1040px] object-cover object-center select-none"
                />
                {/* Caster name (pulled closer to center, larger size) with ghost echo burst */}
                <div className="absolute left-[22%] md:left-[24%] top-1/2 -translate-y-1/2 flex flex-col items-start gap-1">
                  <span className="party-badge">{hud.activeCutIn.slot + 1}P</span>
                  <div className="relative">
                    <span className="cutin-text-echo pointer-events-none absolute inset-0 font-editorial text-3xl md:text-5xl font-extrabold text-[#F2D694] whitespace-nowrap">
                      {hud.activeCutIn.speakerName}
                    </span>
                    <span className="relative font-editorial text-3xl md:text-5xl font-extrabold text-white rpg-text-outline whitespace-nowrap">
                      {hud.activeCutIn.speakerName}
                    </span>
                  </div>
                </div>
                {/* Skill name (pulled closer to center) with ghost echo burst */}
                <div className="absolute right-[22%] md:right-[24%] top-1/2 -translate-y-1/2 flex flex-col items-end gap-1">
                  <span className="eyebrow !text-[#F2D694] tracking-[0.3em]">✦ ULTIMATE</span>
                  <div className="relative">
                    <span
                      className="cutin-text-echo pointer-events-none absolute inset-0 font-editorial text-3xl md:text-5xl text-[#FFF7D6] whitespace-nowrap"
                      style={{ textShadow: `0 0 24px ${hud.activeCutIn.accentColor}` }}
                    >
                      {hud.activeCutIn.skillName}
                    </span>
                    <span
                      className="relative font-editorial text-3xl md:text-5xl text-[#FBF3DF] whitespace-nowrap"
                      style={{ textShadow: `0 0 18px ${hud.activeCutIn.accentColor}, 0 2px 4px rgba(0,0,0,0.85)` }}
                    >
                      {hud.activeCutIn.skillName}
                    </span>
                  </div>
                </div>
              </div>
              <div className="cutin-goldline cutin-goldline-bottom" />
            </div>
          </div>
        </div>
      )}

      {/* ================= HUD CONTROLS ================= */}
      <div className="absolute inset-0 z-20">
        {/* ---- Left vertically-centered column (1P & 2P — locked A-layout for Idle Dungeon) ---- */}
        {leftMembers.length > 0 && (
          <div className="pointer-events-none absolute left-2 md:left-4 top-1/2 -translate-y-1/2 flex flex-col items-start gap-10 md:gap-[76px]">
            {leftMembers.map((m) => (
              <PartyCard
                key={m.slot}
                member={m}
                shieldActive={hud.shieldActive}
                isRecentSpeaker={hud.lastSpeakerSlot === m.slot}
              />
            ))}
          </div>
        )}

        {/* ---- Right vertically-centered column (3P & 4P in 2:2 split) ---- */}
        {rightMembers.length > 0 && (
          <div className="pointer-events-none absolute right-2 md:right-4 top-1/2 -translate-y-1/2 flex flex-col items-end gap-10 md:gap-[76px]">
            {rightMembers.map((m) => (
              <PartyCard
                key={m.slot}
                member={m}
                shieldActive={hud.shieldActive}
                isRecentSpeaker={hud.lastSpeakerSlot === m.slot}
              />
            ))}
          </div>
        )}

        {/* ---- Top-right: 3-section rounded-rectangle status card (Time | Gold | EXP) + Exit to Plaza ---- */}
        <div className="pointer-events-auto absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] md:right-4 md:top-4 flex items-center gap-2 z-30">
          <div className="glass rounded-xl px-3 h-9 md:h-10 flex items-center gap-2.5 text-xs font-bold tabular-nums">
            <div className="flex items-center gap-1 text-white" title="소요 시간">
              <Clock className="w-3.5 h-3.5 text-[#9CC3FF]" />
              <span>{mm}:{ss}</span>
            </div>
            <span className="w-px h-4 bg-white/15" />
            <div className="flex items-center gap-1 text-[#F2D694]" title="획득 골드">
              <span className="text-[10px] font-extrabold text-[#F2D694]/75">G</span>
              <span>{formatCompactNum(hud.sessionGold)}</span>
            </div>
            <span className="w-px h-4 bg-white/15" />
            <div className="flex items-center gap-1 text-[#A9D4FF]" title="획득 경험치">
              <span className="text-[10px] font-extrabold text-[#A9D4FF]/75">EXP</span>
              <span>{formatCompactNum(hud.sessionExp)}</span>
            </div>
          </div>
          <button
            onClick={handleRequestExit}
            className="fantasy-btn-gold h-9 md:h-10 px-3 text-xs flex items-center gap-1 cursor-pointer"
            title="광장으로 돌아갑니다"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            광장 복귀
          </button>
        </div>

        {/* ---- Top-center: Minimal Dungeon Name + Stage/BOSS & Party Count Badge ---- */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[max(0.5rem,env(safe-area-inset-top))] md:top-4 flex flex-col items-center gap-2 z-30">
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Dungeon title + stage or BOSS */}
            <div className="glass glass-pill glass-sparkle relative flex items-center gap-2.5 px-4 md:px-5 h-9 md:h-11">
              <span className="text-xs md:text-sm font-bold text-[#DCE3F5] whitespace-nowrap">
                <span className="text-[#F2D694] mr-1">✦</span>
                {DUNGEON_NAME}
              </span>
              <span className="w-px h-4 bg-[#F2D694]/40" />
              <span
                className={`font-editorial text-sm md:text-lg whitespace-nowrap ${
                  hud.bossName ? 'text-[#FF9B7A]' : 'text-[#F2D694]'
                }`}
              >
                {stageLabel}
              </span>
            </div>

            {/* Party count badge (1/4 ~ 4/4): PC = hover-only, Mobile = tap-toggle only */}
            <div
              className="relative"
              onMouseEnter={() => {
                if (isHoverDevice) setPartyHovered(true);
              }}
              onMouseLeave={() => {
                if (isHoverDevice) setPartyHovered(false);
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!isHoverDevice) setPartyPopupOpen((v) => !v);
                }}
                aria-expanded={showPartyPopup}
                className={`glass glass-pill h-9 md:h-11 px-3.5 flex items-center gap-1.5 text-xs md:text-sm font-extrabold tabular-nums cursor-pointer transition ${
                  isPartyBuffActive
                    ? '!border-[#F2D694] text-[#FBF3DF] shadow-[0_0_16px_rgba(242,214,148,0.48),inset_0_0_10px_rgba(242,214,148,0.18)]'
                    : 'text-white/80 hover:text-white'
                }`}
                title="파티 버프 보기"
              >
                <Users className={`w-4 h-4 ${isPartyBuffActive ? 'text-[#F2D694]' : 'text-white/70'}`} />
                <span>{hud.partySize}/4</span>
              </button>

              {showPartyPopup && (
                <div className="glass glass-strong absolute left-1/2 -translate-x-1/2 md:left-[calc(100%+10px)] md:translate-x-0 top-[calc(100%+8px)] md:top-0 w-56 p-3 rounded-2xl border !border-[#F2D694]/50 shadow-[0_12px_36px_rgba(4,8,22,0.7)] text-left z-40">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F2D694] mb-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>파티 협동 버프 ({hud.partySize}/4)</span>
                  </div>
                  {isPartyBuffActive ? (
                    <ul className="space-y-1 text-[11px] text-[#E6ECFA] leading-snug mb-2.5">
                      <li>• 획득 경험치 <strong className="text-[#F2D694]">+{hud.expBonusPct}%</strong></li>
                      <li>• 파티원 협동 화력 &amp; 자동 지원 활성화</li>
                      <li>• 몬스터 출현 증가 (전리품 파밍 유리)</li>
                    </ul>
                  ) : (
                    <p className="text-[11px] text-white/70 leading-snug mb-2.5">
                      2인 이상 파티 입장 시 <strong className="text-[#F2D694]">경험치 최대 +50%</strong>와 협동 버프가 적용됩니다.
                    </p>
                  )}
                  <div className="pt-2 border-t border-white/10">
                    <div className="text-[10px] font-bold text-white/55 mb-1">파티 인원 전환 (테스트)</div>
                    <div className="grid grid-cols-4 gap-1">
                      {PARTY_SIZES.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onSetPartySize(n)}
                          className={`h-6 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                            hud.partySize === n
                              ? 'bg-[#F2D694] text-[#1A2238]'
                              : 'bg-white/10 text-white/75 hover:bg-white/20'
                          }`}
                        >
                          {n}P
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Boss HP (only while Boss is active) */}
          {hud.bossName && (
            <div className="glass px-4 py-2 w-[280px] md:w-[360px]">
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
                <div className="capsule-fill fill-boss" style={{ width: `${pct(hud.bossHp, hud.bossMaxHp)}%` }} />
              </div>
            </div>
          )}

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
        </div>

        {/* ---- Bottom-center: Raised ~1.5x dock height; Bag outside top-right; Order: Skills(Z,X,C) -> Potion(V) -> AUTO/2x -> Chat ---- */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+2.5rem)] md:bottom-20 flex flex-col items-end gap-1.5 w-max max-w-[calc(100vw-1rem)] md:max-w-[calc(100vw-24rem)]">
          {/* Bag UI positioned outside the top-right corner of the bottom dock */}
          <div className="pointer-events-auto glass glass-pill h-7 px-3 flex items-center gap-1.5 text-[11px] font-bold text-[#F2D694] tabular-nums mr-1">
            <Backpack className="w-3.5 h-3.5" />
            <span>{hud.bagCount}/{hud.bagMax}</span>
          </div>

          <div className="pointer-events-auto glass glass-pill glass-sparkle relative flex items-center gap-2 md:gap-2.5 pl-3 pr-2.5 pt-3 pb-2 overflow-visible max-w-full">
            {/* 1. Skills (Z, X, C) on the far left — gold interior when ready, cream keycap on top edge */}
            {cls.skills.map((sk, idx) => {
              const cd = hud.cooldowns[idx] ?? 0;
              const ratio = cd > 0 ? Math.min(1, cd / Math.max(0.1, sk.cooldownSec)) : 0;
              const noMp = hud.mp < sk.mpCost;
              const isReady = cd <= 0 && !noMp;
              const isUlt = idx === 2;
              const keyLabel = SKILL_KEYS[idx];
              return (
                <div key={sk.id} className="relative shrink-0">
                  <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#FAF6EE] text-[#1A2238] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    {keyLabel}
                  </span>
                  <button
                    onClick={() => onSkill(idx as 0 | 1 | 2)}
                    disabled={!isReady}
                    className={`glass-circle relative w-12 h-12 md:w-[54px] md:h-[54px] flex flex-col items-center justify-center overflow-hidden cursor-pointer transition ${
                      isUlt ? 'ult-ring' : ''
                    } ${
                      isReady
                        ? '!bg-gradient-to-b !from-[#FBE7B0] !via-[#E5BA64] !to-[#B98A36] !border-[#FFF5D6] !text-[#1A2238] shadow-[0_0_16px_rgba(242,214,148,0.55)]'
                        : 'text-white/55'
                    }`}
                    title={`${sk.name} [${keyLabel}] (MP ${sk.mpCost}) - ${sk.description}`}
                    aria-label={`${sk.name} (${keyLabel})${isUlt ? ' 필살기' : ''}`}
                  >
                    <span className={`text-[9px] font-extrabold leading-none ${isReady ? 'text-[#5C3D0C]' : 'text-[#F2D694]'}`}>
                      {isUlt ? '✦' : 'SKILL'}
                    </span>
                    <span className="text-[9.5px] font-extrabold leading-tight text-center mt-0.5 px-0.5 line-clamp-2">
                      {sk.name}
                    </span>
                    {cd > 0 && (
                      <span
                        className="absolute inset-0 rounded-full flex items-center justify-center text-[11px] font-bold text-[#F2D694] tabular-nums"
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

            {/* 2. Potion (V) with cream keycap */}
            <div className="relative shrink-0">
              <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#FAF6EE] text-[#1A2238] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                V
              </span>
              <button
                onClick={onPotion}
                disabled={hud.potions <= 0}
                className="glass-circle relative w-12 h-12 md:w-[54px] md:h-[54px] text-[#86EFAC] flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
                title="회복 물약 (V)"
                aria-label="회복 물약 (V)"
              >
                <FlaskConical className="w-4 h-4" />
                <span className="text-[10px] font-bold leading-none text-white tabular-nums">{hud.potions}</span>
              </button>
            </div>

            <span className="hidden sm:inline text-[#F2D694] text-[10px]">✦</span>

            {/* 3. AUTO & Speed */}
            <button
              onClick={onToggleAuto}
              aria-pressed={hud.autoHunt}
              className={`h-10 md:h-11 px-3.5 rounded-full border text-xs font-bold tracking-wider flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                hud.autoHunt ? 'auto-on bg-[#0E2A3A]/70' : 'border-white/15 bg-white/5 text-white/55'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${hud.autoHunt ? 'bg-[#7CE0FF] animate-ping' : 'bg-white/35'}`} />
              AUTO
            </button>

            <button
              onClick={onToggleSpeed}
              aria-pressed={hud.speedMult === 2}
              className={`h-10 md:h-11 px-3 rounded-full border text-xs font-bold flex items-center gap-1 shrink-0 tabular-nums cursor-pointer transition ${
                hud.speedMult === 2
                  ? 'border-[#F2D694]/70 bg-[#F2D694]/15 text-[#F2D694]'
                  : 'border-white/15 bg-white/5 text-white/80'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              {hud.speedMult}x
            </button>

            {/* 4. Party chat input on the right (up to 65 chars) */}
            <form
              className="flex items-center gap-1 h-10 md:h-11 pl-2.5 pr-1 rounded-full bg-[#060A18]/55 border border-[#F2D694]/25 min-w-0 w-32 sm:w-44 md:w-56 shrink"
              onSubmit={(e) => {
                e.preventDefault();
                submitChat();
              }}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#F2D694]/80 shrink-0" />
              <input
                value={chat}
                onChange={(e) => setChat(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                maxLength={65}
                placeholder="Party chat"
                aria-label="파티 채팅"
                className="flex-1 min-w-0 bg-transparent outline-none text-xs md:text-[13px] text-white placeholder:text-white/40"
              />
              <button
                type="submit"
                className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[#F2D694] hover:bg-white/10 cursor-pointer"
                aria-label="전송"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Early Exit Confirmation Modal (shows accumulated rewards before returning to Plaza) */}
      {exitConfirmOpen && hud.status === 'fighting' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <div className="eyebrow">Exit Dungeon</div>
            <h3 className="font-editorial text-2xl md:text-3xl text-[#1A2238]">중도 퇴장하시겠습니까?</h3>
            <p className="text-xs text-[#4A5170] leading-relaxed">
              지금까지 <strong className="text-[#1A2238]">{DUNGEON_NAME} ({stageLabel})</strong>에서 획득한 전리품을 정산하고 광장으로 돌아갑니다.
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/80 border border-[#D9C7A3]/60 p-3 text-xs">
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">획득 골드</div>
                <div className="font-extrabold text-[#B45309] tabular-nums">+{hud.sessionGold.toLocaleString()}G</div>
              </div>
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">획득 경험치</div>
                <div className="font-extrabold text-[#1D4ED8] tabular-nums">+{hud.sessionExp.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">잔광 / 강화석</div>
                <div className="font-extrabold text-[#1A2238] tabular-nums">
                  +{hud.sessionLight} / +{hud.sessionStones}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setExitConfirmOpen(false)}
                className="flex-1 fantasy-btn-navy h-11 text-sm cursor-pointer"
              >
                계속 사냥
              </button>
              <button
                onClick={() => {
                  setExitConfirmOpen(false);
                  onExitPlaza(true);
                }}
                className="flex-1 fantasy-btn-gold h-11 text-sm cursor-pointer"
              >
                정산 후 퇴장
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Defeat overlay (cream editorial, with full reward summary) */}
      {hud.status === 'defeat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#0B1020]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-md p-6 text-center space-y-4">
            <div className="eyebrow">Defeated</div>
            <h3 className="font-editorial text-3xl text-[#1A2238]">전투 불능</h3>
            <p className="text-xs text-[#4A5170] leading-relaxed">
              지금까지 모은 전리품을 정산하고 광장으로 돌아가거나 다시 도전할 수 있습니다.
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/80 border border-[#D9C7A3]/60 p-3 text-xs">
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">획득 골드</div>
                <div className="font-extrabold text-[#B45309] tabular-nums">+{hud.sessionGold.toLocaleString()}G</div>
              </div>
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">획득 경험치</div>
                <div className="font-extrabold text-[#1D4ED8] tabular-nums">+{hud.sessionExp.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#6B7280] font-bold">잔광 / 강화석</div>
                <div className="font-extrabold text-[#1A2238] tabular-nums">
                  +{hud.sessionLight} / +{hud.sessionStones}
                </div>
              </div>
            </div>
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
