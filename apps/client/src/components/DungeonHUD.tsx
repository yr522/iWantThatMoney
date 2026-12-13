import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  RotateCcw,
  FastForward,
  Backpack,
  Clock,
  Send,
  MessageSquare,
  Users,
  Sparkles,
  Image as ImageIcon,
  ImageOff,
} from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { getSkillDef } from '@moratorium/shared';
import type { DungeonHudSnapshot } from '../game/DungeonScene';
import { setCutInOn, useCutInOn } from '../game/combatPrefs';
import { COMBAT_KEYS } from '../game/combatKeys';
import { PartyPortraitCard, PotionButton, SkillCutInOverlay } from './CombatHudShared';

interface Props {
  profile: CharacterProfile;
  hud: DungeonHudSnapshot;
  onBasicAttack: () => void;
  /** Loadout slot index (docs/13 §2). */
  onSkill: (slot: number) => void;
  onDash: () => void;
  onPotion: () => void;
  onMpPotion: () => void;
  onToggleAuto: () => void;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onExitPlaza: (claimReward: boolean) => void;
  onRetry: () => void;
  onSetPartySize: (size: 1 | 2 | 3 | 4) => void;
  onSendPartyChat: (text: string) => void;
  onInputLock?: (locked: boolean) => void;
  /** Hides the whole HUD, skill cut-ins included (Tab during auto hunt). */
  hidden?: boolean;
  preview?: boolean;
}

const PARTY_SIZES: ReadonlyArray<1 | 2 | 3 | 4> = [1, 2, 3, 4];
const DUNGEON_NAME = '잔광의 숲';
const SKILL_KEYS = COMBAT_KEYS.SKILL_LABELS;

const pct = (v: number, max: number) => Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));

function formatCompactNum(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.floor(n));
}

export const DungeonHUD: React.FC<Props> = ({
  profile,
  hud,
  onSkill,
  onPotion,
  onMpPotion,
  onToggleAuto,
  onToggleSpeed,
  onExitPlaza,
  onRetry,
  onSetPartySize,
  onSendPartyChat,
  onInputLock,
  hidden,
  preview,
}) => {
  const cutInOn = useCutInOn();
  const [chat, setChat] = useState('');
  const [partyPopupOpen, setPartyPopupOpen] = useState(false);
  const [partyHovered, setPartyHovered] = useState(false);
  const [isHoverDevice, setIsHoverDevice] = useState(true);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  useEffect(() => {
    onInputLock?.(exitConfirmOpen || hud.status !== 'fighting');
  }, [exitConfirmOpen, hud.status, onInputLock]);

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

  // Equipped loadout (slot index = key binding); empty slots are hidden.
  const skillKey = hud.skillIds.join('|');
  const skillSlots = useMemo(() => hud.skillIds.map((id) => getSkillDef(profile.classId, id)), [profile.classId, skillKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, '0');
  const ss = String(hud.elapsedSec % 60).padStart(2, '0');
  const stageLabel = hud.bossName ? 'BOSS' : `${hud.stage}회차`;
  const leftMembers = hud.partyMembers.filter((m) => m.slot < 2);
  const rightMembers = hud.partyMembers.filter((m) => m.slot >= 2);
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
    <div className={`pointer-events-none absolute inset-0 z-20 ${hidden ? 'invisible' : ''}`}>
      {/* ================= ULTIMATE CUT-IN ================= */}
      <SkillCutInOverlay cutIn={cutInOn ? hud.activeCutIn : null} />

      {/* ================= HUD CONTROLS ================= */}
      <div className="absolute inset-0 z-20" inert={exitConfirmOpen || hud.status !== 'fighting' ? true : undefined}>
        {/* ---- Top-left: skill cut-ins on/off ---- */}
        <button
          type="button"
          onClick={() => setCutInOn(!cutInOn)}
          aria-pressed={cutInOn}
          aria-label="스킬 컷인 연출"
          title={cutInOn ? '스킬 컷인 끄기' : '스킬 컷인 켜기'}
          className={`glass pointer-events-auto absolute left-2 top-[max(0.5rem,env(safe-area-inset-top))] md:left-4 md:top-4 z-30 h-9 md:h-10 w-9 sm:w-auto sm:px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition ${
            cutInOn ? 'text-[#F2D694]' : 'text-white/55'
          }`}
        >
          {cutInOn ? <ImageIcon className="w-3.5 h-3.5 shrink-0" /> : <ImageOff className="w-3.5 h-3.5 shrink-0" />}
          <span className="max-sm:hidden">컷인 {cutInOn ? 'ON' : 'OFF'}</span>
        </button>

        {/* ---- Left vertically-centered column (1P & 2P — locked A-layout for Idle Dungeon) ---- */}
        {leftMembers.length > 0 && (
          <div className="pointer-events-none absolute left-2 md:left-4 top-1/2 -translate-y-1/2 max-sm:top-28 max-sm:translate-y-0 max-sm:gap-3! flex flex-col items-start gap-10 md:gap-[76px] short:gap-8!">
            {leftMembers.map((m) => (
              <PartyPortraitCard
                key={m.slot}
                member={m}
                shieldActive={hud.shieldActive}
                isRecentSpeaker={hud.lastSpeakerSlot === m.slot}
                layout="a"
              />
            ))}
          </div>
        )}

        {/* ---- Right vertically-centered column (3P & 4P in 2:2 split) ---- */}
        {rightMembers.length > 0 && (
          <div className="pointer-events-none absolute right-2 md:right-4 top-1/2 -translate-y-1/2 max-sm:top-28 max-sm:translate-y-0 max-sm:gap-3! flex flex-col items-end gap-10 md:gap-[76px] short:gap-8!">
            {rightMembers.map((m) => (
              <PartyPortraitCard
                key={m.slot}
                member={m}
                shieldActive={hud.shieldActive}
                isRecentSpeaker={hud.lastSpeakerSlot === m.slot}
                layout="a"
              />
            ))}
          </div>
        )}

        {/* ---- Top-right: 3-section rounded-rectangle status card (Time | Gold | EXP) + Exit to Plaza ---- */}
        <div className="pointer-events-auto absolute right-2 top-[max(0.5rem,env(safe-area-inset-top))] md:right-4 md:top-4 flex items-center gap-2 z-30">
          <div className="glass rounded-xl px-3 h-9 md:h-10 flex items-center gap-2.5 text-xs font-bold tabular-nums">
            {hud.blessingActive && (
              <>
                <div
                  className="flex items-center gap-1 text-[#FFE07A]"
                  title="낮의 가호: 일일 첫 90분 EXP·골드 150%"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F2D694]" />
                  <span>150% · {Math.ceil(hud.blessingRemainingSec / 60)}m</span>
                </div>
                <span className="w-px h-4 bg-white/15" />
              </>
            )}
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
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[max(0.5rem,env(safe-area-inset-top))] max-sm:top-[calc(max(0.5rem,env(safe-area-inset-top))+2.75rem)] md:top-4 flex flex-col items-center gap-2 z-30">
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Dungeon title + stage or BOSS */}
            <div className="glass glass-pill relative flex items-center gap-2.5 px-4 md:px-5 h-9 md:h-11">
              <span className="text-xs md:text-sm font-bold text-[#DCE3F5] whitespace-nowrap">
                <span className="text-[#F2D694] mr-1">Z{hud.zoneIndex}</span>
                {preview ? '치트 Lv.30 · 미저장' : hud.zoneName}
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
                  {!hud.matched && <div className="pt-2 border-t border-white/10">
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
                  </div>}
                </div>
              )}
            </div>
          </div>

          {hud.reconnecting && (
            <div role="status" className="glass glass-pill px-4 py-1.5 text-xs font-bold text-[#FFE07A] whitespace-nowrap">
              파티와 다시 연결하는 중이에요
            </div>
          )}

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
        </div>

        {/* ---- Bottom-right: Live loot toast (short slide-up -> hold -> fade-out, no bounce) ---- */}
        {hud.recentLoot && (
          <div className="pointer-events-none absolute right-2 md:right-4 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+0.75rem)] max-sm:bottom-48 md:bottom-5 z-20">
            <div
              key={hud.recentLoot.id}
              className="loot-toast glass glass-sparkle relative pl-1.5 pr-3.5 py-1.5 flex items-center gap-2"
            >
              <span
                className="w-7 h-7 rounded-lg border border-white/30 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                style={{ backgroundColor: hud.recentLoot.iconColor }}
              />
              <span className="text-xs font-bold text-white">{hud.recentLoot.name} 획득!</span>
            </div>
          </div>
        )}

        {/* ---- Bottom-center: Raised ~1.5x dock height; Bag outside top-right; Order: Skills(Z,X,C) -> Potion(V) -> AUTO/2x -> Chat ---- */}
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+2.5rem)] md:bottom-20 short:bottom-2! flex flex-col items-end gap-1.5 w-max max-w-[calc(100vw-1rem)] md:max-w-[calc(100vw-24rem)] short:max-w-[calc(100vw-12rem)]!">
          {/* Bag UI positioned outside the top-right corner of the bottom dock */}
          <div className="pointer-events-auto glass glass-pill h-7 px-3 flex items-center gap-1.5 text-[11px] font-bold text-[#F2D694] tabular-nums mr-1">
            {preview && <span>처치 {hud.sessionKills} · 보스 {hud.bossDefeatedCount} · 물약 구매 {hud.potionGoldSpent}G</span>}
            <Backpack className="w-3.5 h-3.5" />
            <span>{hud.bagCount}/{hud.bagMax}</span>
          </div>

          {/* Wraps instead of overflowing: phones (< sm) always use two rows (5 skill slots on top); tablets and short
              landscape screens wrap the chat / controls onto a second row only when the full loadout does not fit (docs/13 P3). */}
          <div className="pointer-events-auto glass glass-pill glass-sparkle relative flex items-center gap-2 md:gap-2.5 pl-3 pr-2.5 pt-3 pb-2 overflow-visible max-w-full flex-wrap justify-center gap-y-3.5 max-sm:rounded-[22px] short:rounded-[22px] max-sm:w-[calc(100vw-1rem)]">
            {/* 1. Skills (Z X C F G) on the far left — gold interior when ready, cream keycap on top edge */}
            <div className="flex items-center gap-2 md:gap-2.5 shrink-0 max-sm:basis-full max-sm:justify-center">
            {skillSlots.map((sk, idx) => {
            if (!sk) return null;
              const cd = hud.cooldowns[idx] ?? 0;
              const ratio = cd > 0 ? Math.min(1, cd / Math.max(0.1, sk.cooldownSec)) : 0;
              const noMp = hud.mp < sk.mpCost;
              const isReady = cd <= 0 && !noMp;
              const isUlt = sk.slotType === 'ultimate';
              const keyLabel = SKILL_KEYS[idx];
              return (
                <div key={sk.id} className="relative shrink-0">
                  <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-5 h-5 rounded-md bg-[#FAF6EE] text-[#1A2238] text-[10px] font-black flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                    {keyLabel}
                  </span>
                  <button
                    onClick={() => onSkill(idx)}
                    disabled={!isReady}
                    className={`glass-circle relative w-12 h-12 md:w-[54px] md:h-[54px] short:w-11! short:h-11! flex flex-col items-center justify-center overflow-hidden cursor-pointer transition ${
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
            </div>

            {/* 2. Potions: HP (V) / MP (B) with cooldown veil */}
            <PotionButton
              kind="hp"
              keyLabel={COMBAT_KEYS.POTION_LABEL}
              count={hud.hpPotions}
              cooldown={hud.hpPotionCd}
              cooldownMax={hud.potionCdMax}
              onClick={onPotion}
              sizeClass="w-12 h-12 md:w-[54px] md:h-[54px] short:w-11! short:h-11!"
            />
            <PotionButton
              kind="mp"
              keyLabel={COMBAT_KEYS.MP_POTION_LABEL}
              count={hud.mpPotions}
              cooldown={hud.mpPotionCd}
              cooldownMax={hud.potionCdMax}
              onClick={onMpPotion}
              sizeClass="w-12 h-12 md:w-[54px] md:h-[54px] short:w-11! short:h-11!"
            />

            <span className="hidden sm:inline text-[#F2D694] text-[10px]">✦</span>

            {/* 3. AUTO & Speed */}
            <button
              onClick={onToggleAuto}
              aria-pressed={hud.autoHunt}
              className={`h-10 md:h-11 short:h-9! px-3.5 rounded-full border text-xs font-bold tracking-wider flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                hud.autoHunt ? 'auto-on bg-[#0E2A3A]/70' : 'border-white/15 bg-white/5 text-white/55'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${hud.autoHunt ? 'bg-[#7CE0FF] animate-ping' : 'bg-white/35'}`} />
              AUTO
            </button>

            <button
              onClick={onToggleSpeed}
              aria-pressed={hud.speedMult === 2}
              className={`h-10 md:h-11 short:h-9! px-3 rounded-full border text-xs font-bold flex items-center gap-1 shrink-0 tabular-nums cursor-pointer transition ${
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
              className="flex items-center gap-1 h-10 md:h-11 pl-2.5 pr-1 rounded-full bg-[#060A18]/55 border border-[#F2D694]/25 min-w-0 w-32 sm:w-44 md:w-56 short:w-40! short:h-9! shrink max-sm:flex-1 max-sm:w-auto short:grow"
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
              {preview ? '치트 전투 기록은 저장되지 않으며 원래 캐릭터로 돌아갑니다.' : <>지금까지 <strong className="text-[#1A2238]">{hud.zoneName} ({stageLabel})</strong>에서 획득한 전리품을 정산하고 광장으로 돌아갑니다.</>}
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
            {hud.potionGoldSpent > 0 && (
              <div className="text-[11px] font-bold text-[#6B7280] mb-3 text-right tabular-nums">
                물약 자동 구매 −{hud.potionGoldSpent.toLocaleString()}G (구매 즉시 차감)
              </div>
            )}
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
                {preview ? '치트 종료' : '정산 후 퇴장'}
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
              {preview ? '치트 전리품은 저장되지 않습니다. 재도전하면 테스트 소지품이 초기화됩니다.' : '지금까지 모은 전리품을 정산하고 광장으로 돌아가거나 같은 던전에 다시 도전합니다.'}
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
            {hud.potionGoldSpent > 0 && (
              <div className="text-[11px] font-bold text-[#6B7280] mb-3 text-right tabular-nums">
                물약 자동 구매 −{hud.potionGoldSpent.toLocaleString()}G (구매 즉시 차감)
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={() => onExitPlaza(true)} className="flex-1 fantasy-btn-navy h-12 text-sm cursor-pointer">
                {preview ? '치트 종료' : '보상 정산 후 광장'}
              </button>
              <button
                onClick={onRetry}
                className="flex-1 fantasy-btn-gold h-12 text-sm flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> {preview ? '치트 재도전' : '정산 후 재도전'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
