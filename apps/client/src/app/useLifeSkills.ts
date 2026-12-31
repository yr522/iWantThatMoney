import { useRef } from 'react';
import { LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, gainLicenseExp, getLifeLicenses, LIFE_SKILLS, type LifeLicenses, type LifeSkillId } from '@moratorium/shared';
import type { MineLootReward } from '../game/mineController';
import { audioManager } from '../game/audioManager';
import type { GameCore } from './core';

/** What gathering earns: materials, enhancement stones and licence EXP. */
export function useLifeSkills({ profile, setProfile, addNotice, reportQuest }: GameCore) {
  // Latest life progress, mutated synchronously so rapid EXP gains never read a stale render.
  const lifeRef = useRef<LifeLicenses>(getLifeLicenses({}));
  const lifeMatsRef = useRef<Record<string, number>>({});
  lifeMatsRef.current = profile?.lifeMaterials ?? {};
  const lifeSyncKey = profile ? `${profile.id}:${JSON.stringify(getLifeLicenses(profile))}` : '';
  const lifeSyncedRef = useRef('');
  if (profile && lifeSyncedRef.current !== lifeSyncKey) {
    lifeSyncedRef.current = lifeSyncKey;
    lifeRef.current = getLifeLicenses(profile);
  }

  /** Called when a vein breaks. Returns what was really credited so the pickup toast can be honest. */
  const handleMiningLoot = (reward: MineLootReward): { credited: number; capped: boolean } => {
    if (reward.kind === 'enhance_stone') {
      setProfile((prev) => (prev ? { ...prev, enhanceStones: (prev.enhanceStones ?? 0) + reward.amount } : prev));
      return { credited: reward.amount, capped: false };
    }
    const id = reward.materialId;
    if (!id) return { credited: 0, capped: false };
    const have = lifeMatsRef.current[id] ?? 0;
    const credited = Math.max(0, Math.min(reward.amount, LIFE_MATERIAL_MAX_STACK - have));
    const capped = credited < reward.amount;
    if (credited > 0) {
      const kind=LIFE_MATERIALS[id].kind;
      if(kind==='채광')reportQuest('ore',credited);
      if(id==='pine_log'||id==='oak_log')reportQuest('logs',credited);
      if(id==='milk_cap'||id==='brown_cap')reportQuest('caps',credited);
      if(kind==='낚시'){
        reportQuest('fish',credited);
        reportQuest(['silver_crucian','golden_carp','amber_trout','sun_koi'].includes(id)?'lake':'sea',credited);
      }
      lifeMatsRef.current = { ...lifeMatsRef.current, [id]: have + credited };
      setProfile((prev) => {
        if (!prev) return prev;
        const cur = prev.lifeMaterials?.[id] ?? 0;
        return { ...prev, lifeMaterials: { ...prev.lifeMaterials, [id]: Math.min(LIFE_MATERIAL_MAX_STACK, cur + credited) } };
      });
    }
    if (capped) addNotice('재료 보관함이 가득 찼어요.');
    return { credited, capped };
  };

  const handleLifeExp = (skill: LifeSkillId, gainExp: number) => {
    if(skill==='mining')reportQuest('vein');
    if(skill==='logging'&&gainExp>6)reportQuest('trees');
    const { licenses, result } = gainLicenseExp(lifeRef.current, skill, gainExp);
    lifeRef.current = licenses;
    if (result.leveledUp) {
      audioManager.playHeal();
      addNotice(`${LIFE_SKILLS[skill].license}가 Lv.${result.lifeLevel}로 올랐어요!`);
    }
    setProfile((prev) => (prev ? { ...prev, lifeLicenses: gainLicenseExp(getLifeLicenses(prev), skill, gainExp).licenses } : prev));
  };

  return { handleMiningLoot, handleLifeExp };
}
