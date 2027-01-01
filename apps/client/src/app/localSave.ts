import {
  ADVANCEMENT_META, CLASS_REMAKE_VERSION, EQUIP_SLOTS, GEAR_BACKUP_STORAGE_KEY, GEAR_SCHEMA_VERSION, POTION_SCHEMA_VERSION, normalizeSkillLoadout,
  normalizePotionSettings, createEmptyGear, parseQuestState, DAYLIGHT_BLESSING_DURATION_SEC, SEASON_0_MAX_LEVEL, getKstDateKey, maxExpForLevel,
  rollEquipmentDropForZone, type CharacterProfile, type QuestState,
} from '@moratorium/shared';
import { upgradeProfile } from '../game/profileUpgrade';

export const STORAGE_PROFILE_KEY = 'moratorium_beta_profile_v1';
export const STORAGE_QUESTS_KEY = 'moratorium_beta_quests_v2';
export const STORAGE_WORLD_LIGHT_KEY = 'moratorium_beta_world_light_v1';

const POTION_BACKUP_STORAGE_KEY = 'moratorium_profile_backup_potion_v1';
/** The save as it was before the 2026-12-25 class change (swordsman → cupid, free class choice). */
export const CLASS_REMAKE_BACKUP_STORAGE_KEY = 'moratorium_profile_backup_class_remake_v1';

export function loadProfile(): CharacterProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as CharacterProfile;
    // One-time raw backups before destructive migrations (never overwrite an existing backup)
    const backup = (key: string) => {
      try {
        if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      } catch {
        // storage full / unavailable: the upgrade itself is pure and in-memory
      }
    };
    if ((saved.gearSchemaVersion ?? 1) < GEAR_SCHEMA_VERSION) backup(GEAR_BACKUP_STORAGE_KEY);
    if ((saved.potionSchemaVersion ?? 0) < POTION_SCHEMA_VERSION) backup(POTION_BACKUP_STORAGE_KEY);
    if ((saved.classRemakeVersion ?? 0) < CLASS_REMAKE_VERSION) backup(CLASS_REMAKE_BACKUP_STORAGE_KEY);
    return upgradeProfile(saved);
  } catch {
    return null;
  }
}

export function loadQuests(hasPet?: boolean): QuestState {
  try {
    const raw = localStorage.getItem(STORAGE_QUESTS_KEY);
    return parseQuestState(raw ? JSON.parse(raw) : null, Date.now(), hasPet);
  } catch {
    return parseQuestState(null);
  }
}

// Temporary sandbox. Never assign this profile to the saved character state.
export function masterPreview(base: CharacterProfile): CharacterProfile {
  const equippedGear = createEmptyGear();
  for (const slot of EQUIP_SLOTS) {
    const { item } = rollEquipmentDropForZone('zone5_iris', false, { slot, forceRarity: 'rare' });
    equippedGear[slot] = { ...item, enhanceLevel: 5 };
  }
  return normalizeSkillLoadout({
    ...base, level: SEASON_0_MAX_LEVEL, exp: 0, maxExp: maxExpForLevel(SEASON_0_MAX_LEVEL),
    advancedClass: ADVANCEMENT_META[base.classId].name,
    skillLoadout: undefined, skillUnlocksSeen: undefined, autoSkillIds: undefined,
    equippedGear, inventory: [], activeBuff: null, gold: 100000,
    potionStock: { hp_greater: 100, mp_greater: 100 },
    potionSettings: { ...normalizePotionSettings(base.potionSettings), autoBuy: true },
    bossEpicPityCount: 0, daylightBlessingSecUsed: DAYLIGHT_BLESSING_DURATION_SEC,
    daylightBlessingDate: getKstDateKey(),
  });
}
