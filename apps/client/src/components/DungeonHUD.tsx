import React, { useState } from 'react';
import {
  ArrowLeft,
  Shield,
  Flame,
  FlaskConical,
  RotateCcw,
  Pause,
  Play,
  FastForward,
  Skull,
  Backpack,
  Clock,
  Send,
  MessageSquare,
  Users,
} from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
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

/* slot 0 = top-left, 1 = bottom-left, 2 = top-right, 3 = bottom-right.
   Bottom cards sit above the dock on narrow screens, at the corners from md+. */
const CORNER_POS: Record<0 | 1 | 2 | 3, string> = {
  0: 'left-2 top-[max(0.5rem,env(safe-area-inset-top))] md:left-4 md:top-4',
  1: 'left-2 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] md:left-4 md:bottom-4',
  2: 'right-2 top-[max(0.5rem,env(safe-area-inset-top))] md:right-4 md:top-4',
  3: 'right-2 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+4.75rem)] md:right-4 md:bottom-4',
};

const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));

const PartyCard: React.FC<{ member: DungeonPartyMemberSnapshot; shieldActive: boolean }> = ({ member, shieldActive }) => {
  const isRight = member.slot >= 2;

  const portrait = (
    <div className="relative shrink-0">
      <div className="hex-frame hex-cut w-14 h-14 md:w-[84px] md:h-[84px]">
        <div className="hex-inner hex-cut">
          <img
            src={member.portraitUrl}
            alt={member.nickname}
            draggable={false}
            className="w-full h-full object-cover object-top select-none"
          />
        </div>
      </div>
      <span className={`party-badge absolute -top-1 ${isRight ? '-right-1' : '-left-1'}`}>{member.slot + 1}P</span>

      {/* Cream editorial speech bubble — attached beside the portrait */}
      {member.bubbleText && (
        <div
          key={member.bubbleText}
          className={`cream-bubble absolute top-1/2 -translate-y-1/2 px-3 py-1.5 w-max max-w-[150px] md:max-w-[220px] text-[11px] md:text-[13px] font-semibold leading-snug break-words ${
            isRight ? 'tail-right right-[calc(100%+12px)]' : 'tail-left left-[calc(100%+12px)]'
          }`}
          style={{ ['--bubble-origin' as string]: isRight ? 'right center' : 'left center' }}
        >
          {member.bubbleText}
        </div>
      )}
    </div>
  );

  const stats = (
    <div className="glass glass-strong relative px-2.5 py-1.5 w-[132px] md:w-[188px]">
      <div className={`flex items-center gap-1 mb-1 ${isRight ? 'justify-end' : ''}`}>
        <span className="text-[11px] md:text-xs font-bold text-white truncate">{member.nickname}</span>
        {member.isSelf && shieldActive && <Shield className="w-3 h-3 text-sky-300 shrink-0" />}
        <span className="hidden md:inline text-[10px] text-[#F2D694]/80 truncate">{member.className}</span>
      </div>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-5 text-[9px] md:text-[10px] font-bold text-[#F2D694]">HP</span>
        <div className="relative capsule-track flex-1 h-3 md:h-3.5">
          <div className="capsule-fill fill-hp-gold" style={{ width: `${pct(member.hp, member.maxHp)}%` }} />
          <div className="absolute inset-0 flex items-center justify-center text-[8.5px] md:text-[9.5px] font-bold text-white tabular-nums rpg-text-outline">
            {member.hp.toLocaleString()}/{member.maxHp.toLocaleString()}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-5 text-[9px] md:text-[10px] font-bold text-[#A9D4FF]">MP</span>
        <div className="relative capsule-track flex-1 h-3 md:h-3.5">
          <div className="capsule-fill fill-mp-blue" style={{ width: `${pct(member.mp, member.maxMp)}%` }} />
          <div className="absolute inset-0 flex items-center justify-center text-[8.5px] md:text-[9.5px] font-bold text-white tabular-nums rpg-text-outline">
            {member.mp.toLocaleString()}/{member.maxMp.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`pointer-events-none absolute flex flex-col gap-1 ${isRight ? 'items-end' : 'items-start'} ${CORNER_POS[member.slot]}`}
    >
      {portrait}
      {stats}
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
  onTogglePause,
  onExitPlaza,
  onRetry,
  onSetPartySize,
  onSendPartyChat,
}) => {
  const [chat, setChat] = useState('');
  const cls = STARTER_CLASSES[profile.classId];
  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, '0');
  const ss = String(hud.elapsedSec % 60).padStart(2, '0');
  const stageLabel = String(hud.stage).padStart(2, '0');
  const members = hud.partyMembers.filter((m) => m.slot < hud.partySize);

  const submitChat = () => {
    const text = chat.trim();
    if (!text) return;
    onSendPartyChat(text);
    setChat('');
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* ================= ULTIMATE CUT-IN (canvas 위 · HUD 컨트롤 아래) ================= */}
      {hud.activeCutIn && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden" aria-hidden>
          <div className="w-[130%] shrink-0" style={{ transform: 'rotate(-5deg)' }}>
            <div key={hud.activeCutIn.id} className="skill-cutin relative">
              <div className="cutin-goldline" />
              <div className="relative h-[24vh] min-h-[120px] max-h-[260px] overflow-hidden bg-[#111729]">
                <img
                  src={hud.activeCutIn.cutInUrl}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover object-center select-none"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(90deg, rgba(11,16,32,0.85) 0%, rgba(11,16,32,0) 28%, rgba(11,16,32,0) 72%, rgba(11,16,32,0.85) 100%), linear-gradient(90deg, ${hud.activeCutIn.accentColor}33, transparent 40%, transparent 60%, ${hud.activeCutIn.accentColor}33)`,
                  }}
                />
                {/* Caster name (left) */}
                <div className="absolute left-[14%] top-1/2 -translate-y-1/2 flex flex-col items-start gap-1">
                  <span className="party-badge">{hud.activeCutIn.slot + 1}P</span>
                  <span className="font-editorial text-xl md:text-4xl text-white rpg-text-outline">
                    {hud.activeCutIn.speakerName}
                  </span>
                </div>
                {/* Skill name (right) */}
                <div className="absolute right-[14%] top-1/2 -translate-y-1/2 flex flex-col items-end gap-1">
                  <span className="eyebrow !text-[#F2D694] tracking-[0.3em]">✦ ULTIMATE</span>
                  <span
                    className="font-editorial text-2xl md:text-5xl text-[#FBF3DF]"
                    style={{ textShadow: `0 0 18px ${hud.activeCutIn.accentColor}, 0 2px 4px rgba(4,8,22,0.7)` }}
                  >
                    {hud.activeCutIn.skillName}
                  </span>
                </div>
              </div>
              <div className="cutin-goldline" />
            </div>
          </div>
        </div>
      )}

      {/* ================= HUD CONTROLS ================= */}
      <div className="absolute inset-0 z-20">
        {/* ---- 4-corner party cards (empty slots not rendered) ---- */}
        {members.map((m) => (
          <PartyCard key={m.slot} member={m} shieldActive={hud.shieldActive} />
        ))}

        {/* ---- Top-center: STAGE & party bar ---- */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[max(0.5rem,env(safe-area-inset-top))] md:top-4 flex flex-col items-center gap-1.5 w-[min(calc(100vw-19rem),560px)] md:w-[min(calc(100vw-28rem),560px)] min-w-[200px]">
          <div className="pointer-events-auto glass glass-pill glass-sparkle relative flex items-center gap-2 md:gap-3 px-3 md:px-5 h-9 md:h-11">
            <span className="font-editorial text-sm md:text-xl text-white whitespace-nowrap">
              <span className="text-[#F2D694]">✦</span> STAGE {stageLabel}
            </span>
            <span className="w-px h-4 bg-[#F2D694]/40" />
            <span className="text-[10px] md:text-xs font-bold tracking-wide text-white/80 whitespace-nowrap">
              PARTY EXP <span className="font-editorial text-sm md:text-lg text-[#F2D694]">+{hud.expBonusPct}%</span>
            </span>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            {/* Party size toggle */}
            <div className="glass glass-pill h-8 pl-2 pr-1 flex items-center gap-0.5" role="group" aria-label="파티 인원">
              <Users className="w-3.5 h-3.5 text-[#F2D694] mr-0.5" />
              {PARTY_SIZES.map((n) => (
                <button
                  key={n}
                  onClick={() => onSetPartySize(n)}
                  aria-pressed={hud.partySize === n}
                  className={`h-6 min-w-7 px-1.5 rounded-full text-[10.5px] font-bold cursor-pointer transition ${
                    hud.partySize === n
                      ? 'bg-[#F2D694] text-[#1A2238] shadow-[0_0_10px_rgba(242,214,148,0.5)]'
                      : 'text-white/65 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {n}P
                </button>
              ))}
            </div>

            <div className="glass glass-pill h-8 px-3 flex items-center gap-1.5 text-[11px] font-bold text-white tabular-nums">
              <Skull className="w-3.5 h-3.5 text-[#F2D694]" />
              <span>{hud.bossName ? 'BOSS 출현!' : `${hud.bossCountdown} BOSS`}</span>
            </div>

            <button
              onClick={onTogglePause}
              className="glass glass-pill w-8 h-8 flex items-center justify-center text-white cursor-pointer"
              title={hud.paused ? '계속하기' : '일시정지'}
              aria-label={hud.paused ? '계속하기' : '일시정지'}
            >
              {hud.paused ? <Play className="w-3.5 h-3.5 text-[#86EFAC]" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => onExitPlaza(true)}
              className="fantasy-btn-gold h-8 px-3 text-[11px] flex items-center gap-1 cursor-pointer"
              title="지금까지 자동사냥으로 모은 보상을 모두 정산하고 광장으로 돌아갑니다"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              광장 복귀
            </button>
          </div>

          {/* Session info chips */}
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="glass glass-pill h-7 px-2.5 flex items-center gap-1 text-[10.5px] font-bold text-[#F2D694] tabular-nums">
              <Backpack className="w-3 h-3" />
              {hud.bagCount}/{hud.bagMax}
            </div>
            <div className="glass glass-pill h-7 px-2.5 flex items-center gap-1 text-[10.5px] font-bold text-white tabular-nums">
              <Clock className="w-3 h-3 text-[#9CC3FF]" />
              {mm}:{ss}
            </div>
            <div className="glass glass-pill h-7 px-2.5 flex items-center gap-2 text-[10.5px] font-semibold text-[#DCE3F5] tabular-nums">
              <span>+{hud.sessionGold}G</span>
              <span>EXP +{hud.sessionExp}</span>
              <span className="text-[#F2D694]">잔광 +{hud.sessionLight}</span>
            </div>
            {hud.comboCount >= 2 && (
              <div className="h-7 px-2.5 rounded-full flex items-center bg-gradient-to-r from-[#F2496B] to-[#F2D694] text-[11px] font-extrabold text-white tabular-nums shadow-[0_0_16px_rgba(242,73,107,0.45)] rpg-text-outline animate-pulse">
                {hud.comboCount} HIT!
              </div>
            )}
          </div>

          {/* Boss HP */}
          {hud.bossName && (
            <div className="glass px-4 py-2 w-full max-w-[360px]">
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

        {/* ---- Bottom-center: single-row Astral Glass dock ---- */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] md:bottom-4 w-max max-w-[calc(100vw-1rem)] md:max-w-[calc(100vw-30rem)]">
          <div className="pointer-events-auto glass glass-pill glass-sparkle relative flex items-center gap-1.5 md:gap-2 pl-2 pr-2 py-1.5 overflow-x-auto no-scrollbar">
            {/* Party chat */}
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
                maxLength={42}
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

            <span className="hidden sm:inline text-[#F2D694] text-[10px]">✦</span>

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

            {/* 3 class skills — conic cooldown, #3 = ultimate gold ring */}
            {cls.skills.map((sk, idx) => {
              const cd = hud.cooldowns[idx] ?? 0;
              const ratio = cd > 0 ? Math.min(1, cd / Math.max(0.1, sk.cooldownSec)) : 0;
              const noMp = hud.mp < sk.mpCost;
              const disabled = cd > 0 || noMp;
              const isUlt = idx === 2;
              return (
                <button
                  key={sk.id}
                  onClick={() => onSkill(idx as 0 | 1 | 2)}
                  disabled={disabled}
                  className={`glass-circle relative shrink-0 w-11 h-11 md:w-12 md:h-12 flex flex-col items-center justify-center overflow-hidden cursor-pointer ${
                    isUlt ? 'ult-ring' : ''
                  } ${noMp && cd <= 0 ? 'text-white/45' : 'text-white'}`}
                  title={`${sk.name} (MP ${sk.mpCost}) - ${sk.description}`}
                  aria-label={`${sk.name}${isUlt ? ' (필살기)' : ''}`}
                >
                  <span className={`text-[9px] font-bold leading-none ${isUlt ? 'text-[#FBE7B0]' : 'text-[#F2D694]'}`}>
                    {isUlt ? '✦' : sk.key}
                  </span>
                  <span className="text-[9px] font-semibold leading-tight text-center mt-0.5 px-0.5 line-clamp-2">{sk.name}</span>
                  {cd > 0 && (
                    <span
                      className="absolute inset-0 rounded-full flex items-center justify-center text-[11px] font-bold text-[#F2D694] tabular-nums"
                      style={{
                        background: `conic-gradient(rgba(6,10,24,0.78) ${ratio * 360}deg, rgba(6,10,24,0.2) 0deg)`,
                      }}
                    >
                      {cd.toFixed(1)}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Potion */}
            <button
              onClick={onPotion}
              disabled={hud.potions <= 0}
              className="glass-circle relative shrink-0 w-11 h-11 md:w-12 md:h-12 text-[#86EFAC] flex flex-col items-center justify-center cursor-pointer disabled:opacity-45"
              title="회복 물약 (R)"
              aria-label="회복 물약"
            >
              <FlaskConical className="w-4 h-4" />
              <span className="text-[10px] font-bold leading-none text-white tabular-nums">{hud.potions}</span>
            </button>
          </div>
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
