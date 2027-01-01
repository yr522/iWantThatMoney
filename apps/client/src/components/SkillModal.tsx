import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AdvancementCard } from './AdvancementCard';
import { createPortal } from 'react-dom';
import { Lock, X as XIcon } from 'lucide-react';
import type { CharacterProfile, ClassSkillDef, StarterClassId } from '@moratorium/shared';
import {
  AUTO_SKILL_POWER_BONUS,
  STARTER_CLASSES,
  ULTIMATE_SLOT_INDEX,
  computeSkillLoadout,
  getClassSkills,
  getSkillDef,
  isSkillUnlocked,
} from '@moratorium/shared';
import { COMBAT_KEYS } from '../game/combatKeys';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  /** ids that unlocked since the window was last opened and are still unequipped (shown as NEW) */
  newSkillIds: ReadonlySet<string>;
  onClose: () => void;
  /** manual-play loadout (slot = key binding); null empties the slot */
  onEquip: (slot: number, skillId: string | null) => void;
  /** auto-hunt loadout (index 0 or 1); null empties it */
  onEquipAuto: (index: number, skillId: string | null) => void;
  onAdvanceClass: () => void;
}

const SLOT_KEYS = COMBAT_KEYS.SKILL_LABELS;
/** Pointer travel before a press on a list tile becomes a drag (a shorter one stays a tap). */
const DRAG_THRESHOLD_PX = 6;
const CLASS_EMOJI: Record<StarterClassId, string> = { knight: '🛡️', healer: '✨', mage: '🔮', archer: '🏹' };
const pct = (v: number) => `${Math.round(v * 100)}%`;

function kindTag(def: ClassSkillDef): string {
  if (def.kind === 'heal') return '회복';
  if (def.kind === 'shield') return '보호';
  if (def.kind === 'reposition') return '기동';
  if (def.kind === 'zone' && !def.fx?.zone?.tickMult) return '지원';
  return '공격';
}

/** Numbers behind the description, mirroring `castSkill` (game/skillRuntime.ts). */
function effectLines(def: ClassSkillDef): string[] {
  const p = def.powerMultiplier;
  const { cc, move, zone, channel, nextSkillCritSec } = def.fx ?? {};
  const out: string[] = [];
  if (def.kind === 'heal') out.push(def.fx?.healFromAtk ? `회복 공격력 ${pct(p)}` : `회복 최대 HP ${pct(p)}`);
  else if (def.kind === 'shield') out.push('보호막 4.5초 (받는 피해 감소)');
  else if (def.kind === 'projectile') out.push(`마법탄 ${pct(p)} + ${pct(p * 0.65)}`);
  else if (def.kind === 'counter') out.push(`반격 ${pct(p)}`);
  else if (channel) out.push(`연타 ${pct(p / channel.hits)} × ${channel.hits}`);
  else if (p > 0 && def.kind !== 'zone' && def.kind !== 'reposition') out.push(`${def.name} ${pct(p)}`);
  if (zone) {
    out.push(`장판 ${zone.sec}초`);
    if (zone.tickSec && zone.tickMult) out.push(`지속 피해 ${pct(zone.tickMult)} × ${Math.floor(zone.sec / zone.tickSec)}`);
    if (zone.healPctPerSec) out.push(`초당 HP ${pct(zone.healPctPerSec)} 회복`);
    if (zone.dmgTakenMult) out.push(`받는 피해 -${pct(1 - zone.dmgTakenMult)}`);
    if (zone.atkMult) out.push(`공격력 +${pct(zone.atkMult - 1)}`);
  }
  if (cc) {
    const name = { stun: '기절', slow: '둔화', freeze: '빙결', launch: '띄우기' }[cc.type];
    out.push(`${name} ${cc.sec}초`);
  }
  if (move?.invulnSec) out.push(`무적 ${move.invulnSec}초`);
  if (nextSkillCritSec) out.push('다음 스킬 치명타');
  return out;
}

/** Player-facing summary of the auto-hunt rule (docs/13 §5). */
function autoRuleText(def: ClassSkillDef): string {
  const { when, value } = def.ai;
  switch (when) {
    case 'hpBelow':
      return `HP ${Math.round((value ?? 0.5) * 100)}% 미만일 때`;
    case 'enemiesNear':
      return (value ?? 1) <= 1 ? '사거리 안에 적이 있을 때' : `사거리 안에 적 ${value}명 이상일 때`;
    case 'incomingHit':
      return value != null ? `적 공격 직전 (또는 HP ${Math.round(value * 100)}% 미만)` : '적 공격이 닿기 직전';
    case 'never':
      return '자동 사용 안 함';
    default:
      return def.slotType === 'ultimate' ? '준비되면 바로' : '순서대로 사용';
  }
}

const Thumb: React.FC<{ def: ClassSkillDef; className?: string; textClass: string }> = ({ def, className = '', textClass }) => (
  <span
    className={`w-full h-full flex items-center justify-center text-center font-extrabold leading-tight break-keep px-0.5 text-[#1E1E1E] bg-[#EFE9DD] ${textClass} ${className}`}
    
  >
    {def.name}
  </span>
);

interface SlotProps {
  def: ClassSkillDef | null;
  keyLabel?: string;
  /** shown instead of a skill (basic attack) */
  label?: string;
  fixed?: boolean;
  /** the selected skill can go here */
  target?: boolean;
  onClick?: () => void;
  onClear?: () => void;
  aria: string;
  /** set on slots a dragged skill may be dropped into */
  dropId?: string;
  /** a dragged skill is hovering this slot */
  over?: boolean;
}

const LoadoutSlot: React.FC<SlotProps> = ({ def, keyLabel, label, fixed, target, onClick, onClear, aria, dropId, over }) => (
  <div className="relative w-full h-12 sm:w-10 sm:h-10 shrink-0" data-skill-drop={dropId}>
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={`${aria}: ${label ?? def?.name ?? '비어 있음'}${fixed ? ' (고정)' : ''}`}
      title={label ?? def?.name}
      className={`w-full h-full rounded-lg overflow-hidden border flex items-center justify-center ${
        target ? 'border-dashed border-[#9A2129]' : fixed ? 'border-[#E3DCCD]' : 'border-[#E3DCCD]'
      } ${onClick ? 'cursor-pointer' : 'cursor-default'} ${over ? 'bg-[#F4F1EA] ring-2 ring-[#9A2129]' : 'bg-[#EFE9DD]'}`}
    >
      {label ? (
        <span className="text-[11px] font-extrabold text-[#1E1E1E]">{label}</span>
      ) : def ? (
        <Thumb def={def} textClass="text-[10px] sm:text-[8.5px]" />
      ) : (
        <span className="text-[14px] text-[#6E685E]">+</span>
      )}
    </button>
    {keyLabel && (
      <span className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1 rounded bg-[#1E1E1E] text-[#F4F1EA] text-[9px] leading-[13px] font-black">
        {keyLabel}
      </span>
    )}
    {onClear && def && (
      <button
        type="button"
        onClick={onClear}
        aria-label={`${aria} 비우기`}
        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#F4F1EA] text-[#1E1E1E] border border-[#E3DCCD] flex items-center justify-center cursor-pointer"
      >
        <XIcon className="w-2.5 h-2.5" />
      </button>
    )}
  </div>
);

export const SkillModal: React.FC<Props> = ({ profile, newSkillIds, onClose, onEquip, onEquipAuto, onAdvanceClass }) => {
  const skills = getClassSkills(profile.classId);
  const { skillLoadout, autoSkillIds } = useMemo(
    () => computeSkillLoadout(profile),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      profile.classId,
      profile.level,
      JSON.stringify(profile.skillLoadout),
      JSON.stringify(profile.autoSkillIds),
      JSON.stringify(profile.skillUnlocksSeen),
    ],
  );
  const [selectedId, setSelectedId] = useState(() => (skills.find((s) => newSkillIds.has(s.id)) ?? skills[0]).id);
  const selected = getSkillDef(profile.classId, selectedId) ?? skills[0];
  const unlocked = isSkillUnlocked(selected, profile.level);
  const skillIn = (id: string | null | undefined) => getSkillDef(profile.classId, id);
  const ultimate = skillIn(skillLoadout[ULTIMATE_SLOT_INDEX]);

  // Drag a list tile onto a loadout slot. Pointer events (not HTML5 DnD) so it works with touch too.
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: string | null } | null>(null);
  const pressRef = useRef<{ id: string; pointerId: number; x: number; y: number; active: boolean } | null>(null);
  const dropRef = useRef<(dropId: string, skillId: string) => void>(() => {});
  dropRef.current = (dropId, skillId) => {
    const [bar, index] = dropId.split(':');
    (bar === 'auto' ? onEquipAuto : onEquip)(Number(index), skillId);
  };
  useEffect(() => {
    const dropAt = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-skill-drop]')?.dataset.skillDrop ?? null;
    const move = (e: PointerEvent) => {
      const p = pressRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      if (!p.active) {
        if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_THRESHOLD_PX) return;
        p.active = true;
        setSelectedId(p.id); // lights up every slot that accepts this skill
      }
      setDrag({ id: p.id, x: e.clientX, y: e.clientY, over: dropAt(e.clientX, e.clientY) });
    };
    const end = (e: PointerEvent) => {
      const p = pressRef.current;
      if (!p || e.pointerId !== p.pointerId) return;
      pressRef.current = null;
      if (!p.active) return;
      setDrag(null);
      const dropId = e.type === 'pointerup' ? dropAt(e.clientX, e.clientY) : null;
      if (dropId) dropRef.current(dropId, p.id);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, []);
  const dragged = drag ? getSkillDef(profile.classId, drag.id) : null;

  /** A normal slot: equips the selected skill when it can, otherwise shows what the slot holds. */
  const normalSlot = (dropId: string, current: string | null, equip: (id: string) => void) => {
    const canEquip = unlocked && selected.slotType === 'normal' && current !== selected.id;
    return {
      def: skillIn(current),
      dropId,
      over: drag?.over === dropId,
      target: canEquip,
      onClick: canEquip ? () => equip(selected.id) : current ? () => setSelectedId(current) : undefined,
    };
  };
  const ultimateSlot = {
    def: ultimate,
    fixed: true,
    onClick: ultimate ? () => setSelectedId(ultimate.id) : undefined,
  };

  return (
    <DraggableModalShell title="스킬" variant="skill" onClose={onClose}>
      <div className="mb-3">
        <AdvancementCard profile={profile} onAdvance={onAdvanceClass} />
      </div>
      {/* phones: list → detail → loadouts (the left column dissolves so its parts can be reordered) */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        {/* Left: skill list + the two loadouts */}
        {/* exactly as wide as the manual loadout row (6 slots + 5 gaps); the detail pane gets the rest */}
        <div className="contents sm:flex sm:w-[calc(6*2.5rem+5*0.375rem)] shrink-0 sm:flex-col sm:gap-3">
          <div className="order-1 sm:order-none flex items-center justify-between">
            <span className="text-[14px] font-extrabold text-[#1E1E1E]">
              {CLASS_EMOJI[profile.classId]} {STARTER_CLASSES[profile.classId].name}
            </span>
            <span className="text-[11px] font-bold text-[#6E685E] tabular-nums">
              해금 {skills.filter((d) => isSkillUnlocked(d, profile.level)).length}/{skills.length}
            </span>
          </div>
          <div className="order-2 sm:order-none grid grid-cols-3 gap-2 sm:grid-cols-[repeat(3,68px)] sm:justify-between sm:gap-x-0 content-start">
            {skills.map((def) => {
              const open = isSkillUnlocked(def, profile.level);
              const draggable = open && def.slotType === 'normal';
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => setSelectedId(def.id)}
                  onPointerDown={(e) => {
                    if (draggable && e.button === 0) {
                      pressRef.current = { id: def.id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, active: false };
                    }
                  }}
                  aria-pressed={selected.id === def.id}
                  aria-label={`${def.name}${open ? '' : ` (Lv.${def.unlockLevel} 필요)`}`}
                  className={`relative w-full h-[60px] sm:w-[68px] sm:h-[68px] rounded-xl overflow-hidden border-2 select-none ${
                    draggable ? 'cursor-grab touch-none' : 'cursor-pointer'
                  } ${
                    selected.id === def.id ? 'border-[#9A2129] shadow-[inset_0_0_0_1px_#9A2129]' : 'border-[#E3DCCD] hover:border-[#E3DCCD]'
                  }`}
                >
                  <Thumb def={def} textClass="text-[10.5px] pt-2.5" className={open ? '' : 'grayscale opacity-45'} />
                  <span
                    className={`absolute top-0 right-0 px-1 rounded-bl-md bg-[#F4F1EA] text-[10px] leading-[14px] font-extrabold tabular-nums ${
                      open ? 'text-[#1E1E1E]' : 'text-[#6E685E]'
                    }`}
                  >
                    Lv.{def.unlockLevel}
                  </span>
                  {def.slotType === 'ultimate' && (
                    <span className="absolute top-0 left-0.5 text-[11px] text-[#9A2129]">✦</span>
                  )}
                  {newSkillIds.has(def.id) && !skillLoadout.includes(def.id) && (
                    <span className="absolute bottom-0 inset-x-0 bg-[#9A2129] text-[#F4F1EA] text-[9px] font-black">NEW</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="order-4 sm:order-none border-t border-[#E3DCCD] pt-2.5">
            <div className="text-[11px] font-extrabold text-[#6E685E] tracking-[0.02em] mb-1.5 flex justify-between">
              <span>자동 사냥</span>
              <span className="text-[#9A2129]">· 스킬 피해 +{Math.round((AUTO_SKILL_POWER_BONUS - 1) * 100)}%</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5 sm:flex">
              <LoadoutSlot def={null} label="기본" fixed aria="자동 기본 공격" />
              {autoSkillIds.map((id, i) => (
                <LoadoutSlot
                  key={i}
                  {...normalSlot(`auto:${i}`, id, (skillId) => onEquipAuto(i, skillId))}
                  onClear={() => onEquipAuto(i, null)}
                  aria={`자동 스킬 ${i + 1}`}
                />
              ))}
              <LoadoutSlot {...ultimateSlot} aria="자동 필살기" />
            </div>
          </div>
          <div className="order-4 sm:order-none border-t border-[#E3DCCD] pt-2.5">
            <div className="text-[11px] font-extrabold text-[#6E685E] tracking-[0.02em] mb-1.5">수동 던전 · 보스</div>
            <div className="grid grid-cols-6 gap-1.5 pb-1.5 sm:flex">
              <LoadoutSlot def={null} label="기본" keyLabel={COMBAT_KEYS.BASIC_ATTACK_LABEL} fixed aria="수동 기본 공격" />
              {skillLoadout.map((id, i) => (
                <LoadoutSlot
                  key={i}
                  {...(i === ULTIMATE_SLOT_INDEX
                    ? ultimateSlot
                    : normalSlot(`manual:${i}`, id, (skillId) => onEquip(i, skillId)))}
                  onClear={i === ULTIMATE_SLOT_INDEX ? undefined : () => onEquip(i, null)}
                  keyLabel={SLOT_KEYS[i]}
                  aria={`${SLOT_KEYS[i]} 슬롯`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: the selected skill */}
        <div className="order-3 sm:order-none flex-1 min-w-0 sm:border-l sm:border-[#E3DCCD] sm:pl-4 flex flex-col">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="px-1.5 py-px rounded bg-[#EFE9DD] text-[10.5px] font-bold text-[#6E685E]">{kindTag(selected)}</span>
                {selected.slotType === 'ultimate' && (
                  <span className="px-1.5 py-px rounded bg-[#9A2129] text-[10.5px] font-bold text-[#F4F1EA]">필살기</span>
                )}
                <span className={`text-[10.5px] font-bold tabular-nums ${unlocked ? 'text-[#6E685E]' : 'text-[#6E685E]'}`}>
                  Lv.{selected.unlockLevel}
                </span>
              </div>
              <div className="text-[22px] font-extrabold text-[#1E1E1E] leading-tight">{selected.name}</div>
              <div className="flex gap-1.5 mt-2 tabular-nums">
                <span className="px-2 py-0.5 rounded-md bg-[#EFE9DD] text-[12px] font-bold text-[#1E1E1E]">MP {selected.mpCost}</span>
                <span className="px-2 py-0.5 rounded-md bg-[#EFE9DD] text-[12px] font-bold text-[#1E1E1E]">쿨다운 {selected.cooldownSec}초</span>
              </div>
              <p className="text-[13px] leading-relaxed text-[#1E1E1E] mt-2.5 break-keep">{selected.description}</p>
            </div>
            <div className="w-20 sm:w-32 shrink-0">
              <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border border-[#E3DCCD]">
                <Thumb def={selected} textClass="text-[12px] sm:text-[16px]" className={unlocked ? '' : 'grayscale opacity-50'} />
              </div>
            </div>
          </div>

          <div className="mt-3.5 rounded-xl bg-[#EFE9DD] px-3.5 py-3">
            <div className="text-[11px] font-extrabold text-[#6E685E] tracking-[0.02em] mb-1.5">효과</div>
            <div className="space-y-1 text-[13px] font-bold text-[#1E1E1E] tabular-nums">
              {effectLines(selected).map((line) => (
                <div key={line} className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-[#9A2129] shrink-0" />
                  {line}
                </div>
              ))}
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#E3DCCD] flex justify-between gap-2 text-[12px]">
              <span className="font-bold text-[#6E685E] shrink-0">자동 사용</span>
              <span className="font-semibold text-[#1E1E1E] text-right">{autoRuleText(selected)}</span>
            </div>
          </div>

          <p className="mt-auto pt-3 text-[11px] text-[#6E685E] leading-snug">
            {!unlocked ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#6E685E]">
                <Lock className="w-3 h-3" /> Lv.{selected.unlockLevel}에 해금됩니다.
              </span>
            ) : selected.slotType === 'ultimate' ? (
              '필살기는 자동·수동 모두에 고정 장착됩니다.'
            ) : (
              '스킬을 장착 칸으로 끌어다 놓거나, 점선 칸을 누르면 장착합니다.'
            )}
          </p>
        </div>
      </div>
      {drag &&
        dragged &&
        createPortal(
          <div
            className="fixed z-[70] w-14 h-14 rounded-xl overflow-hidden border border-[#9A2129] shadow-lg pointer-events-none opacity-90"
            style={{ left: drag.x - 28, top: drag.y - 28 }}
          >
            <Thumb def={dragged} textClass="text-[10px]" />
          </div>,
          document.body
        )}
    </DraggableModalShell>
  );
};
