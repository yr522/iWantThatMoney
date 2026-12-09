import React, { useMemo, useState } from 'react';
import { Lock, X as XIcon } from 'lucide-react';
import type { CharacterProfile, ClassSkillDef } from '@moratorium/shared';
import {
  SKILL_SLOT_COUNT,
  ULTIMATE_SLOT_INDEX,
  computeSkillLoadout,
  getClassSkills,
  getSkillDef,
  isSkillUnlocked,
  slotTypeOf,
} from '@moratorium/shared';
import { COMBAT_KEYS } from '../game/combatKeys';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  /** ids that unlocked since the window was last opened and are still unequipped (shown as NEW) */
  newSkillIds: ReadonlySet<string>;
  onClose: () => void;
  onEquip: (slot: number, skillId: string | null) => void;
}

const SLOT_KEYS = COMBAT_KEYS.SKILL_LABELS;
const NORMAL_SLOTS = Array.from({ length: SKILL_SLOT_COUNT }, (_, i) => i).filter((i) => i !== ULTIMATE_SLOT_INDEX);

/** Player-facing summary of the auto-hunt rule (docs/13 §5). */
function autoRuleText(def: ClassSkillDef): string {
  const { when, value } = def.ai;
  switch (when) {
    case 'hpBelow':
      return `HP ${Math.round((value ?? 0.5) * 100)}% 미만일 때`;
    case 'enemiesNear':
      return (value ?? 1) <= 1 ? '사거리 안에 적이 있을 때' : `사거리 안에 적 ${value}명 이상일 때`;
    case 'incomingHit':
      return value != null
        ? `적 공격 직전 (또는 HP ${Math.round(value * 100)}% 미만)`
        : '적 공격이 닿기 직전';
    case 'never':
      return '자동 사용 안 함';
    default:
      return def.slotType === 'ultimate' ? '준비되면 바로' : '순서대로 사용';
  }
}

function defaultSlot(loadout: (string | null)[]): number {
  return NORMAL_SLOTS.find((i) => loadout[i] === null) ?? NORMAL_SLOTS[0];
}

export const SkillModal: React.FC<Props> = ({ profile, newSkillIds, onClose, onEquip }) => {
  const skills = getClassSkills(profile.classId);
  const loadout = useMemo(
    () => computeSkillLoadout(profile).skillLoadout,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [profile.classId, profile.level, JSON.stringify(profile.skillLoadout), JSON.stringify(profile.skillUnlocksSeen)],
  );
  const [selected, setSelected] = useState<number>(() => defaultSlot(loadout));
  const slotOf = (id: string) => loadout.indexOf(id);

  /** Where tapping this skill would put it (null = cannot equip from here). */
  const targetSlotFor = (def: ClassSkillDef): number | null => {
    if (!isSkillUnlocked(def, profile.level)) return null;
    if (def.slotType === 'ultimate') return ULTIMATE_SLOT_INDEX;
    return selected; // never the ultimate slot (C is not selectable)
  };

  const normals = skills.filter((s) => s.slotType === 'normal');
  const ults = skills.filter((s) => s.slotType === 'ultimate');

  const renderSkill = (def: ClassSkillDef) => {
    const unlocked = isSkillUnlocked(def, profile.level);
    const at = slotOf(def.id);
    const target = targetSlotFor(def);
    const isNew = newSkillIds.has(def.id) && at < 0;
    const inTarget = target !== null && at === target;
    let action: React.ReactNode;
    if (!unlocked) {
      action = (
        <span className="inline-flex items-center justify-center gap-1 w-[92px] py-1.5 rounded-lg bg-[#EFE8DA] text-[#8A8DA0] text-[12px] font-bold">
          <Lock className="w-3.5 h-3.5" /> Lv.{def.unlockLevel}
        </span>
      );
    } else if (def.slotType === 'ultimate') {
      action = (
        <span className="inline-block w-[92px] text-center py-1.5 rounded-lg bg-[#1E2944] text-[#F2D694] text-[12px] font-bold">
          {SLOT_KEYS[ULTIMATE_SLOT_INDEX]} 고정
        </span>
      );
    } else if (inTarget) {
      action = (
        <span className="inline-block w-[92px] text-center py-1.5 rounded-lg bg-[#E3F1E9] text-[#2F7D5B] text-[12px] font-bold">
          장착 중
        </span>
      );
    } else {
      action = (
        <button
          type="button"
          onClick={() => {
            if (target === null) return;
            onEquip(target, def.id);
            setSelected(target);
          }}
          className="w-[92px] py-1.5 rounded-lg bg-[#E5A032] text-[#191610] text-[12px] font-bold hover:bg-[#F2D694] cursor-pointer"
        >
          {at >= 0 ? `${SLOT_KEYS[target ?? 0]}로 옮기기` : `${SLOT_KEYS[target ?? 0]}에 장착`}
        </button>
      );
    }

    return (
      <div
        key={def.id}
        className={`bg-white border rounded-xl px-3.5 py-3 flex items-start gap-3 ${
          unlocked ? 'border-[#EADFC8]' : 'border-[#EFE8DA] opacity-70'
        }`}
      >
        <span
          className="mt-1 w-3 h-3 rounded-full shrink-0 border border-black/10"
          style={{ backgroundColor: def.color }}
          aria-hidden
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[14px] font-bold text-[#1A2238]">{def.name}</span>
            {def.slotType === 'ultimate' && (
              <span className="px-1.5 py-0.5 rounded bg-[#1E2944] text-[#F2D694] text-[10px] font-bold">궁극기</span>
            )}
            {at >= 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#EFE8DA] text-[#4A5170] text-[10px] font-bold">
                {SLOT_KEYS[at]} 슬롯
              </span>
            )}
            {isNew && <span className="px-1.5 py-0.5 rounded bg-[#E5A032] text-[#191610] text-[10px] font-bold">NEW</span>}
          </div>
          <div className="text-[12px] text-[#4A5170] mt-0.5 leading-snug">{def.description}</div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-[11px] font-semibold text-[#8A8DA0] tabular-nums">
            <span>MP {def.mpCost}</span>
            <span>쿨다운 {def.cooldownSec}초</span>
            {def.powerMultiplier > 0 && def.kind !== 'heal' && def.kind !== 'shield' && <span>위력 ×{def.powerMultiplier}</span>}
            <span>자동: {autoRuleText(def)}</span>
          </div>
        </div>
        <div className="shrink-0 self-center">{action}</div>
      </div>
    );
  };

  return (
    <DraggableModalShell eyebrow="Skill" title="스킬" onClose={onClose}>
      {/* Equipped slots */}
      <div className="bg-[#1E2944] rounded-xl px-3 py-3 mb-2">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: SKILL_SLOT_COUNT }, (_, i) => {
            const def = getSkillDef(profile.classId, loadout[i]);
            const isUlt = slotTypeOf(i) === 'ultimate';
            const isSel = selected === i;
            return (
              <div key={i} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (!isUlt) setSelected(i);
                  }}
                  aria-pressed={isUlt ? undefined : isSel}
                  aria-disabled={isUlt || undefined}
                  aria-label={`${SLOT_KEYS[i]} 슬롯: ${def ? def.name : '비어 있음'}${isUlt ? ' (궁극기 고정)' : ''}`}
                  className={`w-full h-[68px] rounded-xl border flex flex-col items-center justify-center px-1 transition ${
                    isUlt
                      ? 'border-[#E5A032]/40 bg-[#E5A032]/10 cursor-default'
                      : isSel
                        ? 'border-[#F2D694] bg-[#F2D694]/15 ring-2 ring-[#F2D694]/60 cursor-pointer'
                        : 'border-white/16 bg-white/5 hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center ${
                      isUlt ? 'bg-[#E5A032] text-[#191610]' : 'bg-[#FAF6EE] text-[#1A2238]'
                    }`}
                  >
                    {SLOT_KEYS[i]}
                  </span>
                  <span
                    className={`mt-1 text-[11px] font-bold leading-tight text-center line-clamp-2 ${
                      def ? 'text-white' : 'text-white/40'
                    }`}
                  >
                    {def ? def.name : '비어 있음'}
                  </span>
                </button>
                {def && !isUlt && (
                  <button
                    type="button"
                    onClick={() => onEquip(i, null)}
                    aria-label={`${SLOT_KEYS[i]} 슬롯 비우기`}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#FAF6EE] text-[#4A5170] border border-[#D9C5A0] flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    <XIcon className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-[12px] text-[#8A8DA0] mb-3 leading-snug">
        슬롯을 고른 뒤 아래 스킬의 장착 버튼을 누르세요. 이미 장착한 스킬은 자리를 바꿉니다. 궁극기는 {SLOT_KEYS[ULTIMATE_SLOT_INDEX]}{' '}
        슬롯에 고정되며, 자동사냥은 장착한 스킬만 사용합니다.
      </p>

      <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#8A8DA0] mb-1.5">일반 스킬</div>
      <div className="space-y-2 mb-4">{normals.map(renderSkill)}</div>
      <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#8A8DA0] mb-1.5">궁극기</div>
      <div className="space-y-2">{ults.map(renderSkill)}</div>
    </DraggableModalShell>
  );
};
