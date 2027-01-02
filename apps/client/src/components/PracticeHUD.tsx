import { MOUSE_QUERY, ROOMY_QUERY, useMediaQuery } from './useMediaQuery';
import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
    Crosshair,
  Footprints,
  Image as ImageIcon,
  ImageOff,
  Keyboard,
  Mouse,
  RotateCcw,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { getSkillDef, type CharacterProfile } from '@moratorium/shared';
import type { PracticeHudSnapshot } from '../game/PracticeScene';
import { getRemakeSkillDef } from '../game/remakeSkills';
import { setCutInOn, useCutInOn } from '../game/combatPrefs';
import { SkillCutInOverlay } from './CombatHudShared';
import { DawnOrb } from './DawnOrb';
import { PriestScaleGauge } from './PriestScaleGauge';
import { KNIGHT_HORIZON } from '../game/knight/knightSkills';

/** What is left of a wait, drawn over a round button. */
const CooldownCover: React.FC<{ left: number; of: number }> = ({ left, of }) =>
  left > 0 ? (
    <span
      className="absolute inset-0 rounded-full flex items-center justify-center text-[11px] font-bold text-[#EADFC6] tabular-nums"
      style={{ background: `conic-gradient(rgba(6,10,24,0.84) ${Math.min(1, left / of) * 360}deg, rgba(6,10,24,0.4) 0deg)` }}
    >
      {left.toFixed(1)}
    </span>
  ) : null;

interface Props {
  profile: CharacterProfile;
  hud: PracticeHudSnapshot;
  onMoveDir: (dx: number, dy: number) => void;
  onSkill: (index: number, held?: boolean) => void;
  onSkillRelease: (index: number) => void;
  onBasicAttack: () => void;
  onToggleNoCooldown: () => void;
  onToggleShowHitboxes: () => void;
  onToggleEnemyAttack: () => void;
  onToggleMovingEnemies?: () => void;
  onToggleControls: () => void;
  onReset: () => void;
  onExit: () => void;
  /** only what fights: the skills and the stick, for a page with a top of its own */
  bare?: boolean;
  /** next to the turn button over the stick */
  beside?: React.ReactNode;
}

const KEY_LABELS = ['Z', 'X', 'C', 'F', 'G', 'H'] as const;
const JOY_MAX_R = 36;
/** 3D room buttons, row by row: Q E R / F C Space. */
const KEYED_ORDER = [0, 1, 5, 4, 2, 3] as const;
/** Keyboard alone: Q W E R Space / A S D F Z. A letter is a key with no skill on it yet; Z is the basic attack. */
const KEYBOARD_ORDER: readonly (number | string)[] = ['Q', 'W', 'E', 2, 3, 0, 1, 4, 5, 'Z'];

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.floor(n));
}

function shortSkillName(name: string): string {
  return name
    .replace('스테인드글라스의 개화', '개화(궁)')
    .replace('나비 떼 습격', '나비 떼')
    .replace('나비 흩어짐', '흩어짐')
    .replace('고목의 덩굴', '고목 덩굴')
    .replace('향기 웅덩이', '향기 장판')
    .replace('심장 관통: 매듭 절단', '심장 관통')
    .replace('붉은 매듭 화살', '매듭 화살')
    .replace('리본 휘감기', '리본 감기')
    .replace('피루엣 사격', '피루엣')
    .replace('성서의 구절', '성서 구절')
    .replace('악령의 손아귀', '악령 손아귀')
    .replace('금서의 봉인식', '봉인식(궁)')
    .replace('성서의 기도', '성서 기도')
    .replace('침묵의 성역', '침묵 성역');
}

export const PracticeHUD: React.FC<Props> = ({
  profile,
  hud,
  onMoveDir,
  onSkill,
  onSkillRelease,
  onBasicAttack,
  onToggleNoCooldown,
  onToggleShowHitboxes,
  onToggleEnemyAttack,
  onToggleMovingEnemies,
  onToggleControls,
  onReset,
  onExit,
  bare = false,
  beside,
}) => {
  const cutInOn = useCutInOn();
  /** A computer walks with the keys; the stick is for fingers. */
  const hasMouse = useMediaQuery(MOUSE_QUERY);
  /** Wide enough for something between the chat and the skills. */
  const roomy = useMediaQuery(ROOMY_QUERY);
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const skillKey = hud.skillIds.join('|');
  const skills = useMemo(
    () => hud.skillIds.map((id) => getSkillDef(profile.classId, id) ?? getRemakeSkillDef(profile.classId, id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile.classId, skillKey],
  );

  /** A skill that goes on while held. The button is disabled once it is cast, so letting go is heard on the window. */
  const holdSkill = (e: React.PointerEvent, index: number) => {
    if (e.button !== 0) return;
    onSkill(index, true);
    const { pointerId } = e;
    const letGo = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      window.removeEventListener('pointerup', letGo);
      window.removeEventListener('pointercancel', letGo);
      onSkillRelease(index);
    };
    window.addEventListener('pointerup', letGo);
    window.addEventListener('pointercancel', letGo);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const scale = dist > JOY_MAX_R ? JOY_MAX_R / dist : 1;
    const kx = rawX * scale;
    const ky = rawY * scale;
    setKnob({ x: kx, y: ky });
    onMoveDir(kx / JOY_MAX_R, ky / JOY_MAX_R);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMoveDir(0, 0);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* Ultimate Cut-In */}
      <SkillCutInOverlay cutIn={cutInOn ? hud.activeCutIn : null} />

      {/* ================= TOP BAR + LAST SKILL CHIP ================= */}
      {!bare && <div className="pointer-events-none absolute inset-x-2 top-[max(0.5rem,env(safe-area-inset-top))] md:inset-x-4 md:top-4 flex flex-col gap-1.5 z-30">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* Left: title + damage + cut-in */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <div className="glass glass-pill h-9 px-3 flex items-center gap-1.5 text-xs font-extrabold text-[#EADFC6] whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 text-[#D8B4FE]" />
              <span>{hud.className} 스킬 연습장</span>
            </div>
            <div className="glass rounded-xl h-9 px-2.5 flex items-center gap-1.5 text-[11px] font-bold text-white tabular-nums whitespace-nowrap">
              <span className="text-[#EADFC6]/75">누적 피해</span>
              <span className="text-[#FDE68A]">{formatCompact(hud.totalDamage)}</span>
            </div>
            <button
              type="button"
              onClick={() => setCutInOn(!cutInOn)}
              aria-pressed={cutInOn}
              className={`glass h-9 px-2.5 rounded-xl flex items-center gap-1 text-[11px] font-bold cursor-pointer transition whitespace-nowrap ${
                cutInOn ? 'text-[#EADFC6]' : 'text-white/50'
              }`}
            >
              {cutInOn ? <ImageIcon className="w-3.5 h-3.5" /> : <ImageOff className="w-3.5 h-3.5" />}
              <span>컷인</span>
            </button>
          </div>

          {/* Right: toggles + reset + exit */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={onToggleNoCooldown}
              aria-pressed={hud.noCooldown}
              className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                hud.noCooldown
                  ? 'bg-[#B3262E] border-[#FBF5EE] text-[#FBF5EE] shadow-[0_0_12px_rgba(179,38,46,0.5)]'
                  : 'glass text-white/75'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>노쿨</span>
            </button>
            <button
              type="button"
              onClick={onToggleShowHitboxes}
              aria-pressed={hud.showHitboxes}
              className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                hud.showHitboxes
                  ? 'bg-[#6D28D9] border-[#E9D5FF] text-white shadow-[0_0_12px_rgba(139,92,246,0.5)]'
                  : 'glass text-white/75'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>범위</span>
            </button>
            {hud.keyboard !== undefined && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur(); // or Space would press it again
                  onToggleControls();
                }}
                className="glass h-9 px-2.5 rounded-xl text-[11px] font-bold text-white/85 hidden md:flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {hud.keyboard ? <Keyboard className="w-3.5 h-3.5" /> : <Mouse className="w-3.5 h-3.5" />}
                <span>{hud.keyboard ? '키보드 조작' : '마우스 조작'}</span>
              </button>
            )}
            {hud.enemyAttack !== undefined && (
              <button
                type="button"
                onClick={onToggleEnemyAttack}
                aria-pressed={hud.enemyAttack}
                title="가까운 허수아비가 바닥에 빨간 원을 띄우고 공격합니다"
                className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                  hud.enemyAttack
                    ? 'bg-[#B3262E] border-[#FBF5EE] text-[#FBF5EE] shadow-[0_0_12px_rgba(179,38,46,0.5)]'
                    : 'glass text-white/75'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>적 공격</span>
              </button>
            )}
            {hud.movingEnemies !== undefined && onToggleMovingEnemies && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur(); // or Space would press it again
                  onToggleMovingEnemies();
                }}
                aria-pressed={hud.movingEnemies}
                className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                  hud.movingEnemies
                    ? 'bg-[#C2570C] border-[#FDE6C8] text-[#FFF7ED] shadow-[0_0_12px_rgba(234,120,32,0.55)]'
                    : 'glass text-white/75'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>움직이는 적</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="glass h-9 px-2.5 rounded-xl text-[11px] font-bold text-white/85 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>리셋</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="fantasy-btn-gold h-9 px-3 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>나가기</span>
            </button>
          </div>
        </div>

        {hud.keyLabels && (
          <div className="hidden md:flex justify-center">
            <div className="glass glass-pill px-3 py-1 text-[11px] font-bold text-[#EADFC6] whitespace-nowrap">
              {hud.keyboard
                ? '방향키 이동·조준(8방향) · Z 기본 공격 · Space 이동기 · 스킬 A S D F · 궁극기 R'
                : 'WASD 이동 · 마우스 조준 · 좌클릭 락온 공격(우클릭 해제) · Space 이동기 · 스킬 Q E F · 궁극기 C (누르면 범위, 떼면 발동, 우클릭 취소)'}
            </div>
          </div>
        )}

        {hud.lastSkillName && (
          <div className="flex justify-center">
            <div className="glass glass-pill px-3 py-1 text-[11px] font-bold text-[#E9D5FF] whitespace-nowrap">
              최근 시전: {hud.lastSkillName}
            </div>
          </div>
        )}
      </div>}

      {beside && roomy && <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-6 z-30">{beside}</div>}

      {/* ================= BOTTOM-LEFT: ANALOG TOUCH JOYSTICK ================= */}
      <div className="pointer-events-none absolute left-3 md:left-6 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+0.5rem)] md:bottom-6 flex flex-col items-start gap-2 z-30">
        {beside && !roomy && <div className="pointer-events-auto max-md:mb-1">{beside}</div>}
        {!hasMouse && <div
          ref={padRef}
          onPointerDown={(e) => {
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          aria-label="이동 조이스틱"
          className="pointer-events-auto relative w-[112px] h-[112px] rounded-full border border-[#EADFC6]/35 bg-[rgba(17,23,41,0.48)] backdrop-blur-md touch-none flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          <div className="w-16 h-16 rounded-full border border-white/10" />
          <div
            className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-[#EADFC6] to-[#B9A785] border-2 border-[#1E1E1E] shadow-[0_4px_12px_rgba(0,0,0,0.5)] pointer-events-none"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>}
      </div>

      {/* ================= BOTTOM-RIGHT: 6-SKILL MOBILE PAD (3x2) ================= */}
      <div className="pointer-events-auto absolute right-3 md:right-6 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+0.5rem)] md:bottom-6 z-30 flex items-center gap-3">
        <div>
        {hud.keyLabels && (
          <div className="flex justify-end items-center gap-1.5 mb-1.5">
            {hud.dawn && (
              <div className="sm:hidden mr-1">
                <DawnOrb {...hud.dawn} size={52} />
              </div>
            )}
            {hud.scale && (
              <div className="sm:hidden mr-1">
                <PriestScaleGauge {...hud.scale} size={76} />
              </div>
            )}
            <button type="button" onClick={onBasicAttack} className="glass h-9 px-3 rounded-xl text-[11px] font-bold text-white cursor-pointer md:hidden">
              공격
            </button>
          </div>
        )}
        <div className={`glass rounded-3xl p-2.5 grid gap-x-2.5 gap-y-3.5 ${hud.keyboard ? 'grid-cols-5' : 'grid-cols-3'}`}>
          {(hud.keyboard ? KEYBOARD_ORDER : hud.keyLabels ? KEYED_ORDER : skills.map((_, i) => i)).map((idx) => {
            if (idx === 'Z') {
              return (
                <div key={idx} className="relative flex flex-col items-center">
                  <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 h-4 min-w-4 px-0.5 rounded bg-[#F4F1EA] text-[#1E1E1E] text-[9px] font-black flex items-center justify-center shadow">
                    Z
                  </span>
                  <button type="button" onClick={onBasicAttack} className="glass-circle relative overflow-hidden w-[52px] h-[52px] sm:w-14 sm:h-14 text-[9.5px] font-extrabold text-[#FBF5EE] cursor-pointer active:scale-95">
                    <span className={hud.basicWait?.left ? 'opacity-20' : ''}>공격</span>
                    {hud.basicWait && <CooldownCover {...hud.basicWait} />}
                  </button>
                </div>
              );
            }
            const sk = typeof idx === 'number' ? skills[idx] : undefined;
            if (!sk || typeof idx === 'string') {
              const label = typeof idx === 'string' ? idx : hud.keyLabels?.[idx];
              if (!label) return null;
              return (
                <div key={label} className="relative flex flex-col items-center">
                  <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 h-4 min-w-4 px-0.5 rounded bg-[#F4F1EA]/60 text-[#1E1E1E] text-[9px] font-black flex items-center justify-center">
                    {label}
                  </span>
                  <div aria-label={`빈 칸 (${label})`} className="glass-circle w-[52px] h-[52px] sm:w-14 sm:h-14 opacity-50" />
                </div>
              );
            }
            const cd = hud.cooldowns[idx] ?? 0;
            const maxCd = hud.noCooldown ? 0.15 : Math.max(0.1, sk.cooldownSec);
            // 지평선 가르기 needs at least 월야
            const isReady = cd <= 0 && !(hud.dawn?.stage === 0 && sk.id === KNIGHT_HORIZON.id);
            const isUlt = sk.slotType === 'ultimate';
            const canHold = !!sk.fx?.multiHit?.hold;
            const keyLabel = (hud.keyLabels ?? KEY_LABELS)[idx] ?? String(idx + 1);
            return (
              <div key={sk.id} className="relative flex flex-col items-center">
                <span className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 h-4 min-w-4 px-0.5 rounded bg-[#F4F1EA] text-[#1E1E1E] text-[9px] font-black flex items-center justify-center shadow">
                  {keyLabel}
                </span>
                <button
                  type="button"
                  onPointerDown={canHold ? (e) => holdSkill(e, idx) : undefined}
                  onContextMenu={canHold ? (e) => e.preventDefault() : undefined}
                  // a held skill starts on the press; `detail` 0 = pressed with the keyboard
                  onClick={(e) => (!canHold || e.detail === 0) && onSkill(idx)}
                  style={canHold ? { touchAction: 'none' } : undefined}
                  disabled={!isReady}
                  className={`glass-circle relative w-[52px] h-[52px] sm:w-14 sm:h-14 flex flex-col items-center justify-center overflow-hidden cursor-pointer touch-manipulation transition active:scale-95 ${
                    isUlt ? 'ult-ring' : ''
                  } ${
                    isReady
                      ? '!bg-gradient-to-b !from-[#9A2129] !to-[#7C1920] !border-[#FBF5EE] !text-[#FBF5EE] shadow-[0_0_14px_rgba(179,38,46,0.55)]'
                      : 'text-white/55'
                  }`}
                  title={`${sk.name} [${keyLabel}] - ${sk.description}`}
                  aria-label={`${sk.name} (${keyLabel})`}
                >
                  <span className={`text-[9px] font-extrabold leading-none ${isReady ? 'text-[#FDE68A]' : 'text-[#EADFC6]/75'}`}>
                    {isUlt ? '✦' : 'SKILL'}
                  </span>
                  <span className="text-[9.5px] font-extrabold leading-tight text-center mt-0.5 px-0.5 break-keep line-clamp-2">
                    {shortSkillName(sk.name)}
                  </span>
                  <CooldownCover left={cd} of={maxCd} />
                </button>
              </div>
            );
          })}
        </div>
        </div>
        {hud.dawn && (
          <div className="hidden sm:block">
            <DawnOrb {...hud.dawn} size={104} />
          </div>
        )}
        {hud.scale && (
          <div className="hidden sm:block">
            <PriestScaleGauge {...hud.scale} size={150} />
          </div>
        )}
      </div>
    </div>
  );
};
