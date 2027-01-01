import React, { useState } from 'react';
import { AdvancementCard } from './AdvancementCard';
import type { CharacterProfile, ClassSkillDef, StarterClassId } from '@moratorium/shared';
import {
  KNIGHT_HORIZON,
  STARTER_CLASSES,
  getClassSkills,
  getSkillDef,
  getSkillBar,
} from '@moratorium/shared';
import { COMBAT_KEYS } from '../game/combatKeys';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onAdvanceClass: () => void;
}

const SLOT_KEYS = COMBAT_KEYS.SKILL_LABELS;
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
  if (def.id === KNIGHT_HORIZON.id) return '여명 단계일 때';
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

export const SkillModal: React.FC<Props> = ({ profile, onClose, onAdvanceClass }) => {
  const bar = getSkillBar(profile.classId);
  const skills = getClassSkills(profile.classId);
  const [selectedId, setSelectedId] = useState(skills[0].id);
  const selected = getSkillDef(profile.classId, selectedId) ?? skills[0];

  return (
    <DraggableModalShell title="스킬" variant="skill" onClose={onClose}>
      <div className="mb-3">
        <AdvancementCard profile={profile} onAdvance={onAdvanceClass} />
      </div>
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        {/* Left: the skills, each with its key */}
        <div className="contents sm:flex sm:w-[calc(6*2.5rem+5*0.375rem)] shrink-0 sm:flex-col sm:gap-3">
          <div className="order-1 sm:order-none flex items-center justify-between">
            <span className="text-[14px] font-extrabold text-[#1E1E1E]">
              {CLASS_EMOJI[profile.classId]} {STARTER_CLASSES[profile.classId].name}
            </span>
          </div>
          <div className="order-2 sm:order-none grid grid-cols-3 gap-2 sm:grid-cols-[repeat(3,68px)] sm:justify-between sm:gap-x-0 content-start">
            {bar.map((def, slot) =>
              def ? (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => setSelectedId(def.id)}
                  aria-pressed={selected.id === def.id}
                  aria-label={`${def.name} (${SLOT_KEYS[slot]})`}
                  className={`relative w-full h-[60px] sm:w-[68px] sm:h-[68px] rounded-xl overflow-hidden border-2 select-none cursor-pointer ${
                    selected.id === def.id ? 'border-[#9A2129] shadow-[inset_0_0_0_1px_#9A2129]' : 'border-[#E3DCCD]'
                  }`}
                >
                  <Thumb def={def} textClass="text-[10.5px] pt-2.5" />
                  <span className="absolute top-0 right-0 px-1 rounded-bl-md bg-[#1E1E1E] text-[10px] leading-[14px] font-extrabold text-[#F4F1EA]">
                    {SLOT_KEYS[slot]}
                  </span>
                  {def.slotType === 'ultimate' && <span className="absolute top-0 left-0.5 text-[11px] text-[#9A2129]">✦</span>}
                </button>
              ) : null,
            )}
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
                <span className="px-1.5 py-px rounded bg-[#1E1E1E] text-[10.5px] font-bold text-[#F4F1EA]">{SLOT_KEYS[skills.indexOf(selected)]}</span>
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
                <Thumb def={selected} textClass="text-[12px] sm:text-[16px]" />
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

        </div>
      </div>
    </DraggableModalShell>
  );
};
