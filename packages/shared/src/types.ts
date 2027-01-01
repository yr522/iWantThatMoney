import type { PotionSettings, PotionStock } from './potions.js';
import type { SkillHitbox25D } from './hitbox25d.js';
import type { SkillMarkApply, SkillMarkBloom } from './skillMarks.js';

export type StarterClassId = 'knight' | 'healer' | 'mage' | 'archer';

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
  /** 8-slot cosmetic (transmog) overrides. Cosmetic id per slot; absent = default look. */
  cosmetics?: Partial<Record<EquipSlot, string>>;
  /** Per-slot hide toggles (top/bottom fall back to the basic outfit instead of vanishing). */
  hiddenCosmetics?: Partial<Record<EquipSlot, boolean>>;
}

/** Single source of truth for slot identity. Per-slot tuning lives in SLOT_DEFS (gameData.ts). */
export const SET_SLOTS = ['head', 'top', 'bottom', 'gloves', 'shoes'] as const;
export const STANDALONE_SLOTS = ['weapon', 'face', 'neck'] as const;
export const EQUIP_SLOTS = ['weapon', 'head', 'face', 'neck', 'top', 'bottom', 'gloves', 'shoes'] as const;

export type SetEquipSlot = (typeof SET_SLOTS)[number];
export type StandaloneEquipSlot = (typeof STANDALONE_SLOTS)[number];
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export type CritStatKey = 'critRate' | 'critDamage';

export interface SlotStatWeights {
  atk?: number;
  def?: number;
  hp?: number;
  critRate?: number;
  critDamage?: number;
}

export interface SlotDef {
  label: string;
  /** true = part of the 5-piece set (counts toward 2/4 set bonuses); false = standalone piece */
  isSetSlot: boolean;
  /** Share of the per-ilvl stat budget (all slots sum to 4.00) */
  budgetMult: number;
  weights: SlotStatWeights;
  /** If set, the slot's crit weight is assigned 50/50 (equal chance) to one of these stats on drop */
  critStatPool?: readonly CritStatKey[];
  /** Guarantee at least +1% critRate or +2% critDamage when the slot has a crit weight */
  minCritOne: boolean;
  /** Relative weight in random drop slot selection */
  dropWeight: number;
  /** Cosmetic of this slot can be hidden via the wardrobe toggle */
  hideable: boolean;
  /** Render order (low = drawn first / behind) */
  zOrder: number;
}

export interface CosmeticDef {
  id: string;
  slot: EquipSlot;
  name: string;
}
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type GearSetId =
  | 'novice_meadow'
  | 'dawn_forest'
  | 'willow_river'
  | 'golden_wheat'
  | 'east_gate'
  | 'twilight_iris';

export interface ItemAffix {
  kind: 'prefix' | 'suffix' | 'unique';
  label: string;
  atk?: number;
  def?: number;
  hp?: number;
  critRate?: number;
  critDamage?: number;
}

export interface GearSetBonus {
  atk?: number;
  def?: number;
  hp?: number;
  critRate?: number;
  critDamage?: number;
  summary: string;
}

export interface GearSetDef {
  id: GearSetId;
  zoneId: DungeonZoneId;
  /** 0 = beginner set from the Lv.1–3 starter dungeon */
  tier: 0 | 1 | 2 | 3 | 4 | 5;
  name: string;
  themeTag: string;
  reqLevel: number;
  ilvl: number;
  pieceNames: Record<SetEquipSlot, string>;
  bonus2: GearSetBonus;
  bonus4: GearSetBonus;
  /** Slots this set's zone can drop (default: every slot) */
  dropSlots?: readonly EquipSlot[];
  /** Every drop from this set's zone has this rarity (no affixes, boss epic pity untouched) */
  fixedRarity?: ItemRarity;
}

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: ItemRarity;
  levelReq: number;
  ilvl?: number;
  setId?: GearSetId;
  setName?: string;
  affixes?: ItemAffix[];
  enhanceLevel: number;
  enhanceFailCount?: number;
  atk: number;
  def: number;
  hp: number;
  critRate: number; // percentage e.g. 5 = +5%
  critDamage?: number; // percentage points added to base 150% crit multiplier e.g. 10 = +10%
}

export type EquippedGear = Record<EquipSlot, EquipmentItem | null>;

export interface SocialBookmark {
  id: string;
  nickname: string;
  classId: StarterClassId;
  level: number;
  title: string;
  bio: string;
  appearance: AvatarAppearance;
}

export type BossId = 'rubric' | 'selene';

export interface ActiveFoodBuff {
  id: string;
  name: string;
  atkBonusPct: number;
  hpBonusPct: number;
  critBonusPct: number;
  expiresAt: number; // timestamp ms
}

export interface CharacterProfile {
  id: string;
  recoveryCode?: string;
  nickname: string;
  title: string;
  bio: string;
  classId: StarterClassId;
  advancedClass?: string | null;
  /**
   * Class line-up this save was made for (CLASS_REMAKE_VERSION). Only the solo demo reads it to offer the one free
   * class change; the private server keeps that in its own column. Absent = made before the 2026-12-25 change.
   */
  classRemakeVersion?: number;
  level: number;
  exp: number;
  maxExp: number;
  balanceSchemaVersion?: number;
  gearSchemaVersion?: number;
  honorPoints?: number;
  daylightBlessingDate?: string;
  daylightBlessingSecUsed?: number;
  bossEpicPityCount?: number;
  autoDismantleBelowRare?: boolean;
  gold: number;
  dailyGoldEarned?: number;
  dailyResetDate?: string;
  enhanceStones?: number;
  /** @deprecated The single shared life level from before licences. Only read to start `lifeLicenses`; never raised. */
  lifeLevel?: number;
  /** @deprecated See `lifeLevel`. */
  lifeExp?: number;
  /** Life licences (채광·벌목·농사·낚시), each with its own level and EXP bar (see life.ts). */
  lifeLicenses?: Partial<import('./life.js').LifeLicenses>;
  /** Gathered material stock. */
  lifeMaterials?: Record<string, number>;
  residualLight: number;
  starShards: number;
  /** @deprecated pre-potion-v1 single potion count; migrated into `potionStock` by migratePotionsV1 */
  potions?: number;
  potionStock?: PotionStock;
  potionSettings?: PotionSettings;
  potionSchemaVersion?: number;
  herbs?: number;
  wheat?: number;
  starBerries?: number;
  papers?: Record<string, number>;
  letters?: import('./post.js').Letter[];
  mailRevision?: number;
  foodStock?: Record<string, number>;
  activeBuff?: ActiveFoodBuff | null;
  attendanceDays?: number;
  lastAttendanceDate?: string;
  lastActiveAt?: number;
  /** Seconds away whose reward still waits in the mailbox (see addTimeAway). */
  offlinePendingSec?: number;
  /**
   * Per server-run hunt, the last kill whose reward this state includes (newest hunt last). Sent along with the save,
   * so the server marks them paid in the same write as the reward, and never stored in `profile`
   * (docs/27-background-hunt.md §3-7). Also keeps a summary that arrives again before that save from being paid twice.
   */
  huntPaid?: Array<{ huntId: string; n: number }>;
  /** Pets this character keeps (docs/40-pets.md). Stored in their own table, never in a save. */
  pets?: import('./pets.js').OwnedPet[];
  bookmarkedOcs?: SocialBookmark[];
  oathPartner?: { id: string; nickname: string; date: string } | null;
  blockedIds?: string[];
  /** One-time mail rewards already granted (e.g. the welcome gift). */
  claimedMailIds?: string[];
  /** KST week key (see getKstWeekKey) of the last weekly-boss reward taken, per boss. */
  /** `forest`: 수동 던전, which took the weekly bosses' place. */
  raidRewardWeeks?: Partial<Record<BossId | 'forest', string>>;
  appearance: AvatarAppearance;
  equippedGear?: EquippedGear;
  inventory?: EquipmentItem[];
  unlockedOutfits: OutfitId[];
  unlockedWeapons: WeaponId[];
  unlockedAccessories: AccessoryId[];
  /** Equipped skill ids per slot (length 5, index = slot; slot 2 = ultimate). Normalized by normalizeSkillLoadout. */
  skillLoadout?: (string | null)[];
  /** Auto-hunt's own normal skills (length 2). Basic attack and the ultimate are fixed there (docs/13 §13). */
  autoSkillIds?: (string | null)[];
  /** Skill ids already auto-offered on unlock, so a slot the player emptied is never refilled automatically. */
  skillUnlocksSeen?: string[];
  /** Level at which the player last opened the skill window; unequipped skills unlocked above it get a "new" badge. */
  skillWindowSeenLevel?: number;
}

/** Skill slot category: 4 normal slots + 1 dedicated ultimate slot (docs/13 §2). */
export type SkillSlotType = 'normal' | 'ultimate';

/**
 * Auto-hunt usage condition (docs/13 §5).
 * - always: use whenever ready
 * - hpBelow: only when HP ratio < value (survival skill)
 * - enemiesNear: only when at least `value` enemies are within the skill's range
 * - incomingHit: when an enemy hit is about to land (falls back to hpBelow `value` until wired)
 * - never: manual only
 */
export type SkillAiWhen = 'always' | 'hpBelow' | 'enemiesNear' | 'incomingHit' | 'never';

export interface SkillAiRule {
  when: SkillAiWhen;
  value?: number;
  /** Higher = preferred among ready damage skills. Ties rotate by longest idle time. */
  priority: number;
}

/** Crowd control applied to hit targets. Bosses resist (docs/13 §3-2): duration ×0.3, `launch` → stagger. */
export interface SkillCrowdControl {
  type: 'stun' | 'slow' | 'freeze' | 'launch';
  sec: number;
  /** movement multiplier while slowed (0..1), `slow` only */
  slowMult?: number;
}

/** Ground effect left by a skill (healing mark, sanctuary, fire field). */
export interface SkillZoneFx {
  sec: number;
  radius: number;
  /** where the zone is placed: caster position after the cast, the cast origin, or in front of the caster */
  at: 'self' | 'origin' | 'front';
  frontOffset?: number;
  /** periodic damage: every `tickSec`, ATK × `tickMult` to targets inside */
  tickSec?: number;
  tickMult?: number;
  /** damage at chosen moments, seconds after placement, in place of even ticks; `shake` marks the start of a phase */
  strikes?: ReadonlyArray<{ at: number; mult: number; shake?: number }>;
  /** player heal per second (fraction of max HP) while standing inside */
  healPctPerSec?: number;
  /** every `everySec` from placement, the caster and party members inside get ATK × `mult`, rounded up */
  healTick?: { everySec: number; mult: number };
  /** damage taken multiplier for the player inside (e.g. 0.8 = −20%) */
  dmgTakenMult?: number;
  /** player damage multiplier inside (e.g. 1.1 = +10%) */
  atkMult?: number;
  /** purification burst damage multiplier when the zone expires (침묵의 성역 ×1.8) */
  expireMult?: number;
  /** mark applied to every target a damage tick hits */
  markApply?: SkillMarkApply;
}

export type PriestSchool = 'scripture' | 'spirit' | 'hybrid';

/**
 * Effect parameters for the P2 skill kinds (docs/13 §3-2). Every field is optional and only read by the
 * kinds that use it; damage multipliers stay in `powerMultiplier` (multi-hit skills store the TOTAL there).
 */
export interface SkillFx {
  cc?: SkillCrowdControl;
  /** reposition the caster */
  move?: { dist: number; dir: 'forward' | 'back' | 'awayFromNearest'; invulnSec?: number };
  zone?: SkillZoneFx;
  /** pull targets in front toward the caster */
  pull?: boolean;
  /** stance: the first hit within the window is negated and answered with `powerMultiplier` */
  counterWindowSec?: number;
  /** the caster neither walks nor acts for this long, counted from the press */
  rootSec?: number;
  /** channel: `hits` evenly spread over `sec`, caster rooted, cancelled by dash */
  channel?: { sec: number; hits: number };
  /** guaranteed crit on the next skill cast within this many seconds */
  nextSkillCritSec?: number;
  /** next non-reposition skill damage multiplier and optional extra mark application (발레 스텝) */
  nextSkillBoost?: { sec: number; dmgMult: number; extraMark?: SkillMarkApply };
  /** priest 1:1 alternation school ([성서] / [악령] / [복합]) */
  priestSchool?: PriestSchool;
  /** a heal for one: whoever of the party, the caster included, has the smallest share of health left */
  healsWeakest?: true;
  /** the heal is the caster's attack × `powerMultiplier`, rounded up, not a share of health */
  healFromAtk?: true;
  /** shield duration granted by the skill (금서의 봉인식 4s) */
  shieldSec?: number;
  /** strikes directly at the nearest living target inside `def.hitbox` (성서의 구절) */
  targetNearest?: { radius: number; fallbackDist: number };
  /** projectile kind: `count` shots; `splitTotal` divides the TOTAL multiplier evenly; `staggerSec` between shots */
  projectiles?: {
    count: number;
    splitTotal?: boolean;
    speed?: number;
    halfZ?: number;
    /** size of the shot on the floor, where the host's own is not meant */
    radius?: number;
    /** a wide shot: strikes this far to either side of its line on the floor, but no further ahead or behind than any other */
    halfWidth?: number;
    /** a slow orb that no hit and no wall ends: it strikes whoever it touches again every `rehitSec` until its time is up */
    rehitSec?: number;
    /** when its time is up it bursts, for ATK x `mult` within `radius` */
    burst?: { radius: number; mult: number };
    staggerSec?: number;
    /** the bow is drawn first: the effect starts at once, the first shot leaves this much later */
    windupSec?: number;
    /** the ground shakes this strongly as the first shot leaves */
    shake?: number;
    pierce?: boolean;
    markOnMultiHit?: { atHits: number[]; apply: SkillMarkApply };
  };
  /** parabolic lob before ground impact (e.g., Mage Q potion toss) */
  lob?: {
    arcHeight: number;
    speed?: number;
    minSec?: number;
    maxSec?: number;
    /** number of color variants to cycle/randomize across throws (e.g. 3 = violet/sky/yellow) */
    colorVariants?: number;
  };
  /** hitbox kinds: `hits` pulses `intervalSec` apart, the TOTAL multiplier split evenly */
  /** `startSec`: the first pulse waits this long (a cast that has to be drawn first) */
  /** `hold`: while the key stays down, more hits of `mult` each follow, until `maxSec` after the first one */
  multiHit?: { hits: number; intervalSec?: number; startSec?: number; hold?: { maxSec: number; intervalSec: number; mult: number } };
  /** mark applied to targets the skill hits (once per target per cast) */
  markApply?: SkillMarkApply;
  /** reads the mark once per target per cast (on the first hit that strikes it) for bonus damage */
  markBloom?: SkillMarkBloom;
  vfxId?: SkillVfxId;
}

/** Overlay effect (apps/client/src/game/vfx). Purely visual: combat is identical without it. */
export type SkillVfxId =
  | 'mage_magic_ball'
  | 'mage_seeker_ball'
  | 'mage_potion_toss'
  | 'mage_star_scrawl'
  | 'mage_giant_ball'
  | 'mage_rose_cathedral'
  | 'witch_pollen'
  | 'witch_butterfly'
  | 'witch_stained_glass'
  | 'witch_scatter'
  | 'witch_vines'
  | 'witch_pool'
  | 'cupid_heart_volley'
  | 'cupid_red_knot'
  | 'cupid_heart_pierce'
  | 'cupid_ballet_step'
  | 'cupid_ribbon_wrap'
  | 'cupid_pirouette'
  | 'priest_cross'
  | 'priest_cross_swing'
  | 'priest_verse'
  | 'priest_grasp'
  | 'priest_spirit_rend'
  | 'priest_seal_rite'
  | 'priest_bandage'
  | 'priest_prayer'
  | 'priest_sanctuary'
  | 'priest_scripture'
  | 'priest_heal_light'
  | 'priest_holy_ground'
  | 'priest_soul_judgment'
  | 'priest_light_step'
  | 'archer_shot'
  | 'archer_double'
  | 'archer_volley'
  | 'archer_charm'
  | 'archer_rain'
  | 'archer_pierce'
  | 'archer_slide'
  | 'archer_leap'
  | 'knight_slash'
  | 'knight_first_light'
  | 'knight_parry'
  | 'knight_parry_hit'
  | 'knight_slide'
  | 'knight_horizon'
  | 'knight_sunrise'
  | 'knight_stage';

export type ClassSkillKind =
  | 'melee_aoe'
  | 'projectile'
  | 'heal'
  | 'dash_slash'
  | 'burst_aoe'
  | 'shield'
  // P2 (docs/13 §3-2)
  | 'dash_stun'
  | 'pull'
  | 'counter'
  | 'reposition'
  | 'nova'
  | 'zone'
  | 'launch'
  | 'channel';

export interface ClassSkillDef {
  id: string;
  name: string;
  description: string;
  mpCost: number;
  cooldownSec: number;
  powerMultiplier: number;
  range: number;
  kind: ClassSkillKind;
  color: string;
  slotType: SkillSlotType;
  unlockLevel: number;
  ai: SkillAiRule;
  fx?: SkillFx;
  /** 2.5D ground hitbox (X along the road, Z = depth). Kinds without one keep their radius checks. */
  hitbox?: SkillHitbox25D;
  /**
   * Hosts with free aiming only. 'place': a circle around a point the player picks within `range` of the caster.
   * 'target': always goes at an enemy within `range`. Without it, the area starts at the caster and follows the aim.
   */
  aimMode?: 'place' | 'target';
  /** Radius of an `aimMode: 'place'` strike, which replaces its `hitbox` there. Zones have their own radius. */
  placeRadius?: number;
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
  /** All class skills (any order); casting is always by loadout slot / skill id, never by array index. */
  skills: ClassSkillDef[];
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

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderClass: StarterClassId;
  text: string;
  timestamp: number;
  system?: boolean;
  /** Called out by a GM. Set by the game when the server's own message arrives, never by a player's chat. */
  megaphone?: boolean;
  /** Said in 수동 던전 to the party alone. Set by the game, never by the server. */
  party?: boolean;
}

export interface PlazaPlayerSnapshot {
  id: string;
  nickname: string;
  title: string;
  classId: StarterClassId;
  level: number;
  /** Combat power (전투력) computed by the owner client from computeCombatPower; NPCs carry a fixed value. */
  combatPower?: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  emote?: EmoteId | null;
  chatBubble?: string | null;
  appearance: AvatarAppearance;
  isNpc?: boolean;
  /** A hunt runs in the background while they are here. */
  fighting?: boolean;
  /** Set by the server from the account, never from what a client sends. */
  gm?: boolean;
  /** Short number the server gives each connection; position updates name players by it. */
  no?: number;
  /** The pet that follows them (docs/40-pets.md). Set by the server from the stored pet. */
  pet?: import('./pets.js').ActivePetSnapshot | null;
}

export type DungeonZoneId =
  | 'zone0_meadow'
  | 'zone1_forest'
  | 'zone2_river'
  | 'zone3_wheat'
  | 'zone4_gate'
  | 'zone5_iris';

export interface DungeonZoneMobDef {
  id: string;
  name: string;
  spriteUrl: string;
  heightPx: number;
  hpWeight?: number;
  atkWeight?: number;
}

export interface DungeonZoneDef {
  id: DungeonZoneId;
  index: number;
  name: string;
  subtitle: string;
  timeTag: string;
  description: string;
  minLevel: number;
  maxLevel: number;
  refLevel: number;
  mobBaseHp: number;
  bossBaseHp: number;
  /** Enemy base ATK before stage/party scaling; mitigated by `computeEnemyHitDamage` (docs/11 §14). */
  mobBaseAtk: number;
  bossBaseAtk: number;
  /**
   * Recommended combat power (informational only — no gameplay multiplier, entry is never blocked).
   * = previous zone max-level + previous-zone epic set +3 power × 0.8, rounded to 100 (docs/11 §14).
   */
  recommendedPower: number;
  /** Gold of an average mob loot orb (goldWeight 1.0) at stage 1; also the gear-orb / kill gold scale (docs/11 §15). */
  lootGoldUnit: number;
  mobExp: number;
  bossExp: number;
  mobGold: number;
  bossGold: number;
  targetExpPerMin: number;
  targetGoldPerHour: number;
  bossTitle: string;
  isCultistZone?: boolean;
  /**
   * Starter dungeon outside the zone 1–5 progression (docs/11 §18): not in DUNGEON_ZONE_LIST, so the
   * pacing curve, offline rewards and under-level reward caps never see it.
   */
  isStarter?: boolean;
  assets: {
    bg: string;
    /** Small version of `bg` for menus. */
    preview: string;
    floor: string;
    midPrimary: string;
    midSecondary: string;
    midFence?: string;
    fgPrimary: string;
    fgSecondary?: string;
    fallbackSkyHex: number;
    fallbackGroundHex: number;
  };
  atmosphere: {
    warmth: number;
    humidity: number;
    sunbeam: number;
    bloom: number;
    vignette: number;
    mistColor: [number, number, number];
    rayColor: [number, number, number];
    tintColor?: [number, number, number];
    tintStrength?: number;
    dreamGlow?: number;
    cloudShadow?: number;
    moteColor?: [number, number, number];
    motes?: number;
    clarity?: number;
  };
  mobs: DungeonZoneMobDef[];
  boss: DungeonZoneMobDef;
}
