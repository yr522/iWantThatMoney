export type StarterClassId = 'knight' | 'healer' | 'mage' | 'swordsman';

export type HairStyleId = 'long_straight' | 'high_ponytail' | 'layered_bob' | 'short_tousled';
export type OutfitId =
  | 'knight_tunic'
  | 'healer_robe'
  | 'mage_cloak'
  | 'swordsman_coat'
  | 'dawn_paladin'
  | 'starlight_dress'
  | 'crimson_duelist'
  | 'celestial_mantle';

export type WeaponId =
  | 'iron_longsword'
  | 'dawn_staff'
  | 'star_grimoire'
  | 'azure_blade'
  | 'sunburst_greatsword'
  | 'seraph_scepter';

export type AccessoryId = 'none' | 'sun_halo' | 'blue_ribbon' | 'royal_cape' | 'dawn_scarf';

export type EmoteId = 'wave' | 'heart' | 'cheer' | 'sit';

export interface AvatarAppearance {
  hairStyle: HairStyleId;
  outfit: OutfitId;
  weapon: WeaponId;
  accessory: AccessoryId;
  skinColor: string;
  hairColor: string;
  eyeColor: string;
  outfitPrimary: string;
  outfitSecondary: string;
  accentColor: string;
}

export interface CharacterProfile {
  id: string;
  nickname: string;
  title: string;
  bio: string;
  classId: StarterClassId;
  level: number;
  exp: number;
  maxExp: number;
  gold: number;
  residualLight: number; // 잔광 에너지 (세계의 빚 상환 재화)
  starShards: number;    // 제작 재료: 별빛 조각
  potions: number;
  appearance: AvatarAppearance;
  unlockedOutfits: OutfitId[];
  unlockedWeapons: WeaponId[];
  unlockedAccessories: AccessoryId[];
}

export interface ClassSkillDef {
  id: string;
  key: '1' | '2' | '3';
  name: string;
  description: string;
  mpCost: number;
  cooldownSec: number;
  powerMultiplier: number;
  range: number;
  kind: 'melee_aoe' | 'projectile' | 'heal' | 'dash_slash' | 'burst_aoe' | 'shield';
  color: string;
}

export interface StarterClassDef {
  id: StarterClassId;
  name: string;
  role: string;
  tagline: string;
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  defaultOutfit: OutfitId;
  defaultWeapon: WeaponId;
  defaultPrimary: string;
  defaultSecondary: string;
  defaultAccent: string;
  skills: [ClassSkillDef, ClassSkillDef, ClassSkillDef];
}

export interface ShopItemDef {
  id: string;
  name: string;
  category: 'outfit' | 'weapon' | 'accessory' | 'consumable';
  targetId: string;
  description: string;
  goldCost: number;
  shardCost: number;
  atkBonus?: number;
  defBonus?: number;
  hpBonus?: number;
  badge?: string;
}

export interface DailyQuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardGold: number;
  rewardLight: number;
  rewardShards: number;
}

export interface QuestProgress {
  questId: string;
  current: number;
  claimed: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderClass: StarterClassId;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface PlazaPlayerSnapshot {
  id: string;
  nickname: string;
  title: string;
  classId: StarterClassId;
  level: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  emote?: EmoteId | null;
  chatBubble?: string | null;
  appearance: AvatarAppearance;
  isNpc?: boolean;
}
