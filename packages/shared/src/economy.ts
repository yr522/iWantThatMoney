import type { CharacterProfile, EquipSlot, ItemRarity } from './types.js';
import type { MealAction } from './food.js';
import type { PotionId } from './potions.js';

/** The only attributes accepted by the preference endpoint. */
export const preferenceKeys = [
  'bio', 'bookmarkedOcs', 'blockedIds', 'potionSettings', 'autoDismantleBelowRare',
  'skillLoadout', 'autoSkillIds', 'skillUnlocksSeen', 'skillWindowSeenLevel',
] as const satisfies readonly (keyof CharacterProfile)[];
export type Preferences = Pick<CharacterProfile, typeof preferenceKeys[number]>;

export function preferencesOf(profile: CharacterProfile): Preferences {
  return Object.fromEntries(preferenceKeys.map(key => [key, profile[key]])) as Preferences;
}

export type EconomyAction =
  | { type: 'buyPotion' | 'craftPotion'; id: PotionId; qty: number }
  | { type: 'buyLook' | 'buyPaper' | 'plate' | 'quest' | 'sell' | 'equip' | 'enhance' | 'dismantle'; id: string }
  | { type: 'meal'; action: MealAction; id: string; qty: number; replace: boolean }
  | { type: 'unequip'; slot: EquipSlot }
  | { type: 'bulk'; rarity: ItemRarity }
  | { type: 'wardrobe'; appearance: CharacterProfile['appearance'] }
  | { type: 'potion'; id: PotionId; autoBuy: boolean }
  | { type: 'attendance' | 'offline' | 'welcome' | 'advance' | 'autoEquip' | 'gather' | 'collect' };
export interface EconomyOutcome {
  gain?: import('./huntGain.js').HuntGain;
  marks?: import('./partyWire.js').HuntPaidMark[];
  success?: boolean;
  amount?: number;
}

export type FishInput = { op: 'cast' | 'hook' | 'hold' | 'cancel'; held?: boolean };
export type FishReply =
  | { state: 'waiting'; waitMs: number }
  | { state: 'reeling'; reel: import('./lifeMinigame.js').FishingReelState }
  | { state: 'caught'; roll: import('./life.js').FishingCatchRoll }
  | { state: 'escaped' };
export type FishTransport = (input: FishInput, receive?: (reply: FishReply) => void) => boolean;
export interface RaidWire {
  run: string;
  x: number; y: number; hp: number; mp: number;
  bossX: number; bossY: number; bossHp: number;
  seals: number[];
  elapsed: number;
  zones: { id: string; kind: 'circle' | 'cone' | 'cross'; x: number; y: number; radius: number;
    facing?: 1 | -1; timer: number; maxTimer: number; damage: number }[];
  victory?: { paid: boolean; dismantled: boolean; drop: import('./types.js').EquipmentItem };
}
export type RaidInput = { op: 'start'; bossId: import('./types.js').BossId; companion: boolean }
  | { op: 'leave' | 'dash' | 'attack' | 'move' | 'skill'; run: string; x?: number; y?: number; slot?: number; facing?: number };
