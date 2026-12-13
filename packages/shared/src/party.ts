import { getSkillDef } from './skills.js';
import type { StarterClassId } from './types.js';

export const PARTY_MAX = 4;
export const PARTY_CHAT_MAX = 65;

/** Pictures a player chooses for their party card and ultimate. Pixel size of the stored JPEG. */
export const CUSTOM_ART_SIZES = {
  portrait: { width: 450, height: 612 },
  cutIn: { width: 1560, height: 390 },
} as const;
export type CustomArtKind = keyof typeof CUSTOM_ART_SIZES;
export const CUSTOM_ART_KINDS = Object.keys(CUSTOM_ART_SIZES) as CustomArtKind[];

/** The ultimate a party member says they used, if their class has it. */
export function partyUltimate(classId: StarterClassId, skillId: unknown) {
  const skill = typeof skillId === 'string' ? getSkillDef(classId, skillId) : null;
  return skill?.slotType === 'ultimate' ? skill : null;
}
