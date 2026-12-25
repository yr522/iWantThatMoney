/** New-character state. Single source for the client create screen and the private server. */
import { migrateAppearanceCosmetics } from './cosmetics.js';
import { CLASS_REMAKE_VERSION, GEAR_SCHEMA_VERSION, STARTER_CLASSES, createEmptyGear, maxExpForLevel } from './gameData.js';
import { getLifeLicenses } from './life.js';
import { DEFAULT_POTION_SETTINGS, POTION_SCHEMA_VERSION } from './potions.js';
import type { AccessoryId, AvatarAppearance, CharacterProfile, StarterClassId } from './types.js';

export const NICKNAME_LENGTH_MAX = 12;
export const BIO_LENGTH_MAX = 64;

export function starterAccessory(classId: StarterClassId): AccessoryId {
  return classId === 'healer' ? 'sun_halo' : classId === 'knight' ? 'royal_cape' : 'blue_ribbon';
}

export interface StarterInput {
  id: string;
  nickname: string;
  bio: string;
  classId: StarterClassId;
  /** Only the look is taken from here; starting equipment always follows the class. */
  appearance: AvatarAppearance;
}

export function createStarterProfile({ id, nickname, bio, classId, appearance }: StarterInput): CharacterProfile {
  const cls = STARTER_CLASSES[classId];
  const accessory = starterAccessory(classId);
  return {
    id,
    nickname: nickname.slice(0, NICKNAME_LENGTH_MAX),
    title: '빌린 낮의 여행자',
    bio: bio.trim().slice(0, BIO_LENGTH_MAX),
    classId,
    classRemakeVersion: CLASS_REMAKE_VERSION,
    level: 1,
    exp: 0,
    maxExp: maxExpForLevel(1),
    lifeLevel: 1,
    lifeExp: 0,
    lifeLicenses: getLifeLicenses({}),
    lifeMaterials: {},
    gold: 180,
    residualLight: 50,
    starShards: 2,
    potionStock: { hp_minor: 5, mp_minor: 5 },
    potionSettings: { ...DEFAULT_POTION_SETTINGS },
    potionSchemaVersion: POTION_SCHEMA_VERSION,
    appearance: migrateAppearanceCosmetics({
      ...appearance,
      outfit: cls.defaultOutfit,
      weapon: cls.defaultWeapon,
      accessory,
      cosmetics: undefined,
      hiddenCosmetics: undefined,
    }),
    gearSchemaVersion: GEAR_SCHEMA_VERSION,
    equippedGear: createEmptyGear(),
    inventory: [],
    unlockedOutfits: [cls.defaultOutfit],
    unlockedWeapons: [cls.defaultWeapon],
    unlockedAccessories: ['none', accessory],
  };
}
