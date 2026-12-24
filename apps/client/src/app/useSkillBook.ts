import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  normalizeSkillLoadout, equipSkill, equipAutoSkill, computeSkillLoadout, newUnequippedSkills, getClassSkills, type ChatMessage,
} from '@moratorium/shared';
import { COMBAT_KEYS } from '../game/combatKeys';
import type { GameCore } from './core';

/** Which skills are equipped, and which are new (docs/13 P3). */
export function useSkillBook({ profile, setProfile, mayDo }: GameCore, setChats: Dispatch<SetStateAction<ChatMessage[]>>) {
  // Skill loadout follows level / class: auto-equips newly unlocked skills (new character, level-up, restore).
  // normalizeSkillLoadout returns the same object when nothing changes, so this never loops.
  useEffect(() => {
    setProfile((prev) => (prev ? normalizeSkillLoadout(prev) : prev));
  }, [profile?.level, profile?.classId]);
  const newSkills = useMemo(
    () => (profile ? newUnequippedSkills(profile) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      profile?.classId,
      profile?.level,
      profile?.skillWindowSeenLevel,
      profile?.skillLoadout?.join('|'),
      profile?.skillUnlocksSeen?.join('|'),
      profile?.autoSkillIds?.join('|'),
    ],
  );
  // NEW badges captured when the window opens (opening marks them seen, but they stay visible while it is open).
  const [skillModalNewIds, setSkillModalNewIds] = useState<ReadonlySet<string>>(() => new Set());
  const markSkillsSeen = useCallback(() => {
    setSkillModalNewIds(new Set(newSkills.map((s) => s.id)));
    setProfile((prev) =>
      prev && prev.skillWindowSeenLevel !== prev.level ? { ...prev, skillWindowSeenLevel: prev.level } : prev,
    );
  }, [newSkills]);
  const handleEquipSkill = useCallback((slot: number, skillId: string | null) => {
    if (!mayDo('changeSkills')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      // Normalize first so the unlock record (skillUnlocksSeen) travels with the edited loadout:
      // a just-auto-equipped skill that the player removes must not be re-added by a later normalize.
      const base = normalizeSkillLoadout(prev);
      const r = equipSkill(base, slot, skillId);
      return r.ok ? normalizeSkillLoadout({ ...base, skillLoadout: r.skillLoadout }) : base;
    });
  }, []);

  const handleEquipAutoSkill = useCallback((index: number, skillId: string | null) => {
    if (!mayDo('changeSkills')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      const base = normalizeSkillLoadout(prev);
      const r = equipAutoSkill(base, index, skillId);
      return r.ok ? normalizeSkillLoadout({ ...base, autoSkillIds: r.autoSkillIds }) : base;
    });
  }, []);

  // Level-up notice for newly unlocked skills: auto-equipped → which key; no free slot → where to equip.
  // Keyed by character id + class: loading / restoring another character resets the baseline (no false "level-up").
  const prevSkillLevelRef = useRef<{ id: string; classId: string; level: number } | null>(null);
  useEffect(() => {
    if (!profile) return;
    const prev = prevSkillLevelRef.current;
    prevSkillLevelRef.current = { id: profile.id, classId: profile.classId, level: profile.level };
    if (!prev || prev.id !== profile.id || prev.classId !== profile.classId || profile.level <= prev.level) return;
    const unlockedNow = getClassSkills(profile.classId).filter(
      (s) => s.unlockLevel > prev.level && s.unlockLevel <= profile.level,
    );
    if (unlockedNow.length === 0) return;
    // normalize effect may not have committed yet: use the loadout it will produce
    const loadout = computeSkillLoadout(profile).skillLoadout;
    const lines = unlockedNow.map((s) => {
      const slot = loadout.indexOf(s.id);
      return slot >= 0
        ? `새 스킬 「${s.name}」 해금! 수동 ${COMBAT_KEYS.SKILL_LABELS[slot]} 키에 장착되었습니다.`
        : `새 스킬 「${s.name}」 해금! 슬롯이 가득 차 있어요 — 메뉴 › 스킬에서 교체할 수 있습니다.`;
    });
    setChats((c) => [
      ...c.slice(-(40 - lines.length)),
      ...lines.map((text, i) => ({
        id: `skill_${Date.now()}_${i}`,
        senderId: 'system',
        senderName: '안내',
        senderClass: 'knight' as const,
        text,
        timestamp: Date.now(),
        system: true,
      })),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.level, profile?.classId]);

  return { newSkills, skillModalNewIds, markSkillsSeen, handleEquipSkill, handleEquipAutoSkill };
}
