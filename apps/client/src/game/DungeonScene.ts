import * as PIXI from 'pixi.js';
import type {
  AvatarAppearance,
  CharacterProfile,
  ClassSkillDef,
  DungeonZoneDef,
  DungeonZoneId,
  EquipmentItem,
  PartyCast,
  PartyEvent,
  PartySize,
  PartyWorldState,
  PotionId,
  Seat,
  SeatState,
  StarterClassId,
  WorldEnemy,
  WorldEvent,
  WorldStart,
} from '@moratorium/shared';
import {
  ARENA_W,
  BAG_MAX_SLOTS,
  DungeonWorld,
  PARTY_EXP_BONUS,
  PARTY_SEND_MS,
  ROAD_BOTTOM_Y,
  ROAD_TOP_Y,
  getSkillDef,
  telegraphSec,
  BOSS_EPIC_PITY_THRESHOLD,
  DAYLIGHT_BLESSING_MULT,
  DUNGEON_ZONES,
  MP_REGEN_PER_SEC,
  POTION_DEFS,
  POTION_COOLDOWN_SEC,
  migratePotionsV1,
  RARITY_META,
  BASE_CRIT_DAMAGE_MULT,
  computeCharacterStats,
  dismantleItems,
  getRemainingDaylightBlessingSec,
  getPrimarySkill,
  getUltimateSkill,
  AUTO_STANDOFF_MELEE,
  AUTO_STANDOFF_RANGED,
  AutoEngageGate,
  autoEngageDistance,
  pickAutoSkill,
  type AutoSkillContext,
  resolveLoadoutDefs,
  resolveAutoLoadoutDefs,
  rollEquipmentDropForZone,
  SkillSlotTimers,
  computeEnemyHitDamage,
  COMPANION_HEAL,
  getZoneKillRewards,
  gearOrbChance,
  LOOT_ORB_TABLE,
  MOB_LOOT_POOL_SIZE,
  BOSS_LOOT_POOL_START,
  MOB_LOOT_ORB_CHANCE,
  BOSS_LOOT_ORBS,
  GEAR_ORB_GOLD_WEIGHT,
  type ZoneKillRewards,
} from '@moratorium/shared';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';
import { isCutInOn } from './combatPrefs';
import { SEAT_ART, type CustomArt } from './customArt';
import { SharedWorld } from './sharedWorld';
import type { SkillCutInData } from '../components/CombatHudShared';
import { COMBAT_KEYS, drawOverheadBars, isAnyCodePressed, skillSlotForCode } from './combatKeys';
import { PotionController } from './potionController';
import { castCounterStrike, castSkill, SkillRuntime, type CrowdControlSink, type SkillHost, type SkillTarget } from './skillRuntime';
import { createAtmosphereFilter, createGroundShadow, type AtmosphereFilterHandle } from './atmosphereFilter';

/** Pixi `label` shared by every in-world UI object. */
const COMBAT_UI = 'combat-ui';

export interface LootNotification {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  iconColor: string;
}

export interface DungeonPartyMemberSnapshot {
  /** Place in the party; 0 is 1P. */
  slot: Seat;
  id: string;
  nickname: string;
  classId: StarterClassId;
  hp: number;
  maxHp: number;
  portraitUrl: string;
  cutInUrl: string;
  isSelf: boolean;
  bubbleText: string | null;
}

export interface DungeonHudSnapshot {
  zoneId: DungeonZoneId;
  zoneIndex: number;
  zoneName: string;
  zoneTimeTag: string;
  recommendedRange: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stage: number;
  bossCountdown: number;
  elapsedSec: number;
  bagCount: number;
  bagMax: number;
  sessionKills: number;
  sessionGold: number;
  sessionExp: number;
  sessionLight: number;
  sessionShards: number;
  sessionStones: number;
  comboCount: number;
  bossDefeatedCount: number;
  autoHunt: boolean;
  speedMult: 1 | 2;
  paused: boolean;
  recentLoot: LootNotification | null;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  /** Remaining cooldown per loadout slot (index = slot, see docs/13 §2). */
  cooldowns: number[];
  /** Equipped skill id per loadout slot (null = empty), as the scene resolved it for this run. */
  skillIds: (string | null)[];
  dashCooldown: number;
  shieldActive: boolean;
  hpPotions: number;
  mpPotions: number;
  /** remaining cooldown seconds / total (for HUD dimming) */
  hpPotionCd: number;
  mpPotionCd: number;
  potionCdMax: number;
  autoBuyOn: boolean;
  /** gold spent on auto-bought potions this run (charged at settlement) */
  potionGoldSpent: number;
  status: 'fighting' | 'defeat';
  partySize: 1 | 2 | 3 | 4;
  /** With real players; otherwise the companions are AI. */
  matched: boolean;
  expBonusPct: number;
  blessingActive: boolean;
  blessingRemainingSec: number;
  partyMembers: DungeonPartyMemberSnapshot[];
  activeCutIn: SkillCutInData | null;
  lastSpeakerSlot: Seat | null;
  /** The connection to the party's dungeon is lost for now. */
  reconnecting: boolean;
}

/** A matched player. */
export interface PartyMember {
  id: string;
  seat: Seat;
  nickname: string;
  classId: StarterClassId;
  appearance: AvatarAppearance;
  art: CustomArt;
}

/** The server runs the dungeon of a matched party (docs/18-party-combat.md). */
export interface PartyLink {
  /** This player's own place. */
  seat: Seat;
  /** The others. */
  members: PartyMember[];
  /** False when there is no connection. */
  send: (message: object) => boolean;
  /** No news for so long that this player goes on alone. */
  onLost: () => void;
}

/** Without news for this long the HUD says so. */
const SILENT_SEC = 3;
/** Without news for this long the own character waits, so nothing is spent on a fight that stands still. */
const HOLD_SEC = 1;
/** The server has given the place away by now (20 s). */
const LOST_SEC = 25;
/** Another player's cut-in that has to wait longer for its turn is dropped. */
const CUT_IN_WAIT_SEC = 3;
const CUT_IN_SEC = 1.65;

/** Where each place stands in the formation, relative to 1P's home. */
const HOME = { x: 440, y: 430 };
const FORMATION: ReadonlyArray<{ x: number; y: number }> = [
  { x: 0, y: 0 },
  { x: -72, y: 28 },
  { x: -36, y: -34 },
  { x: -98, y: -22 },
];

/** A character other than the player's own. */
interface Avatar {
  container: PIXI.Container;
  sprite: PIXI.Sprite;
  hpBar: PIXI.Graphics;
  textures: Record<string, PIXI.Texture>;
  x: number;
  y: number;
  facing: 1 | -1;
  animTimer: number;
  attackAnimTimer: number;
}

/** An AI ally of someone hunting alone. */
interface CompanionEntity extends Avatar {
  slot: 1 | 2 | 3;
  id: string;
  nickname: string;
  classId: StarterClassId;
  hp: number;
  maxHp: number;
  atkCd: number;
  skillCd: number;
  ultCd: number;
  /** Healers only: own heal cooldown (COMPANION_HEAL). */
  healCd: number;
  lines: string[];
}

/** A matched player as the server describes them. Their skills are replayed here without any effect on the fight. */
interface MateEntity extends Avatar {
  member: PartyMember;
  state: SeatState;
  hp: number;
  /** "자리 비움" or "쓰러짐" over their head. */
  stateTag: PIXI.Text;
  effects: SkillRuntime;
  effectsHost: SkillHost;
  zoneG: PIXI.Graphics;
}

/** Replayed skills stun nobody. */
const NO_CROWD: CrowdControlSink = { apply: () => {}, isStaggered: () => false, tick: () => {} };

const isRangedClass = (classId: StarterClassId): boolean => classId === 'mage' || classId === 'healer';

const DEFAULT_PARTY_SIZE = 2;
const COMPANION_PRESETS: Array<{
  slot: 1 | 2 | 3;
  id: string;
  nickname: string;
  classId: StarterClassId;
  appearance: AvatarAppearance;
  lines: string[];
}> = [
  {
    slot: 1,
    id: 'ally_ria',
    nickname: '성녀 리아',
    classId: 'healer',
    appearance: {
      hairStyle: 'long_straight',
      outfit: 'healer_robe',
      weapon: 'dawn_staff',
      accessory: 'sun_halo',
      skinColor: '#FFE8D8',
      hairColor: '#A5B4FC',
      eyeColor: '#38BDF8',
      outfitPrimary: '#FAF8F5',
      outfitSecondary: '#3B5998',
      accentColor: '#F3C65F',
    },
    lines: ['너도 좋은 하루 보내!', '힐 들어갈게요, 걱정 마세요 ✨', '파티로 도니까 훨씬 빠르네요!'],
  },
  {
    slot: 2,
    id: 'ally_kai',
    nickname: '창공 카이',
    classId: 'swordsman',
    appearance: {
      hairStyle: 'short_tousled',
      outfit: 'dawn_paladin',
      weapon: 'sunburst_greatsword',
      accessory: 'royal_cape',
      skinColor: '#F9D9C2',
      hairColor: '#1E293B',
      eyeColor: '#F59E0B',
      outfitPrimary: '#F1F5F9',
      outfitSecondary: '#1E3A5F',
      accentColor: '#E8A838',
    },
    lines: ['앞열은 나한테 맡겨!', '필살기 타이밍 좋았어!', '경험치 보너스 달달하다~'],
  },
  {
    slot: 3,
    id: 'ally_noah',
    nickname: '별빛 노아',
    classId: 'mage',
    appearance: {
      hairStyle: 'high_ponytail',
      outfit: 'starlight_dress',
      weapon: 'star_grimoire',
      accessory: 'blue_ribbon',
      skinColor: '#FFF0E6',
      hairColor: '#E2A8F5',
      eyeColor: '#A855F7',
      outfitPrimary: '#EEF2FF',
      outfitSecondary: '#4C1D95',
      accentColor: '#F3C65F',
    },
    lines: ['성좌 마법 준비 완료!', '다 같이 싸우니 든든하네 ✦', '보스 나오면 바로 터뜨릴게!'],
  },
];

/** Simple shapes shown until the picture has loaded. */
type MobKind = 'slime_green' | 'slime_gold' | 'goblin' | 'collector' | 'boss';
const MOB_KINDS: readonly MobKind[] = ['slime_green', 'goblin', 'collector', 'slime_gold'];

/** How an enemy of the world looks here. */
interface EnemyView {
  kind: MobKind;
  hurtFlash: number;
  squashTimer: number;
  container: PIXI.Container;
  bodyG: PIXI.Graphics;
  sprite?: PIXI.Sprite;
  hpBar: PIXI.Graphics;
}

interface LootDropEntity {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  iconColor: number;
  goldValue: number;
  shardValue: number;
  lightValue: number;
  stoneValue: number;
  gearItem?: EquipmentItem;
  x: number;
  y: number;
  z: number; // height above ground
  vx: number;
  vz: number;
  age: number;
  container: PIXI.Container;
}

interface ParticleEntity {
  g: PIXI.Graphics;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  text: PIXI.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface VfxEntity {
  g: PIXI.Graphics;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
  maxLife: number;
  damage?: number;
  radius?: number;
  hitIds?: Set<string>;
}

/** World units visible across an upright phone screen. */
const PORTRAIT_VIEW_W = 520;

export class DungeonScene {
  private app: PIXI.Application;
  private profile: CharacterProfile;
  private mealExpiry = 0;
  private zone: DungeonZoneDef;
  /** Per-kill EXP/gold fixed at entry (capped when under the zone level range, docs/11 §14). */
  private killRewards: ZoneKillRewards;
  private onHudUpdate: (snap: DungeonHudSnapshot) => void;
  private potionCtl: PotionController;
  private potionGoldSpent = 0;
  private autoBuyOn = false;
  private enemyTexCache = new Map<string, PIXI.Texture>();
  private loadedZoneAssetUrls = new Set<string>();

  private root = new PIXI.Container();
  private worldLayer = new PIXI.Container();
  private bgFarLayer = new PIXI.Container();
  private bgMidLayer = new PIXI.Container();
  private roadLayer = new PIXI.Container();
  private telegraphLayer = new PIXI.Graphics();
  private entityLayer = new PIXI.Container();
  private fgLayer = new PIXI.Container();
  private lootLayer = new PIXI.Container();
  private vfxLayer = new PIXI.Container();
  private atmosphere: AtmosphereFilterHandle | null = null;
  private shaderTime = 0;
  private destroyed = false;

  private playerContainer = new PIXI.Container();
  private playerSprite!: PIXI.Sprite;
  private playerBarsG = new PIXI.Graphics();
  private playerTextures: Record<string, PIXI.Texture> = {};

  private px = HOME.x;
  private py = HOME.y;
  private pFacing: 1 | -1 = 1;
  private hp = 200;
  private maxHp = 200;
  private mp = 100;
  private maxMp = 100;
  private atk = 30;
  private def = 10;
  private critBonus = 0;
  private critDamageMult = BASE_CRIT_DAMAGE_MULT;

  // Endless side-scrolling & auto-hunt state
  private runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  private midLoopW = ARENA_W;
  /** How far the road had moved when it was last drawn. */
  private shownScrollX = 0;
  private roadMoves = false;
  private autoHunt = true;
  private paused = false;
  /** Enemies, road and cycle: computed here when hunting alone, by the server for a matched party. */
  private world: DungeonWorld | SharedWorld;
  private elapsedSec = 0;
  private blessingRemainingSec = 0;
  private blessingUsedSec = 0;
  private bossEpicPityCount = 0;
  private bagCount = 0;
  private readonly bagMax = BAG_MAX_SLOTS;
  private autoDismantleBelowRare = false;
  private sessionKills = 0;
  private sessionGold = 0;
  private sessionExp = 0;
  private sessionLight = 0;
  private sessionShards = 0;
  private sessionStones = 0;
  private sessionDroppedItems: EquipmentItem[] = [];
  private comboCount = 0;
  private comboTimer = 0;
  private bossDefeatedCount = 0;
  private recentLoot: LootNotification | null = null;
  private recentLootTimer = 0;

  // Combat & Hit-Feel state
  private attackAnimTimer = 0;
  private basicAtkCd = 0;
  /** Equipped skill per loadout slot (null = empty); resolved once per run, loadout edits happen outside combat. */
  private skillSlots: (ClassSkillDef | null)[] = [];
  /** The two bars `skillSlots` switches between with the AUTO toggle (docs/13 §13). */
  private manualSlots: (ClassSkillDef | null)[] = [];
  private autoSlots: (ClassSkillDef | null)[] = [];
  private skillTimers = new SkillSlotTimers();
  /** Abandons a ranged step-in that doesn't produce its cast (docs/13 §12). */
  private engageGate = new AutoEngageGate();
  /** CC / ground zones / channel / counter state for P2 skills (docs/13 §4). */
  private skillRt = new SkillRuntime({
    apply: (id, _isBoss, cc) => this.world.applyCc(id, cc),
    isStaggered: (id) => this.world.enemies.some((e) => e.id === id && e.staggered),
    tick: () => {},
  });
  private skillHost: SkillHost = this.createSkillHost();
  private zoneLayer = new PIXI.Graphics();
  private dashCd = 0;
  private invulnTimer = 0;
  private shieldTimer = 0;
  private screenShake = 0;
  private shakeCooldown = 0;
  private hitStopTimer = 0;
  private animTimer = 0;
  private frame = 0;
  private status: 'fighting' | 'defeat' = 'fighting';

  // 1~4P Party Co-op, Chat Bubbles & Ultimate Skill Cut-in state
  private seat: Seat = 0;
  private ownTag: PIXI.Text | null = null;
  /** Matched players still in the party. Without any, AI companions fill it up. */
  private mates: MateEntity[] = [];
  private companions: CompanionEntity[] = [];
  /** Until the server hears from this player again. */
  private tellTimer = 0;
  private partyBubbles: Record<number, { text: string; timer: number }> = {};
  private lastSpeakerSlot: Seat | null = null;
  private lastSpeakerTimer = 0;
  private banterTimer = 4.5;
  private activeCutIn: SkillCutInData | null = null;
  private waitingCutIns: Array<{ cutIn: SkillCutInData; ttl: number }> = [];
  private cutInTimer = 0;
  private cutInSeq = 0;

  private enemyViews = new Map<string, EnemyView>();
  private lootDrops: LootDropEntity[] = [];
  private particles: ParticleEntity[] = [];
  private vfxList: VfxEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private keys = new Set<string>();
  private virtualDir = { x: 0, y: 0 };
  private inputLocked = false;
  private combatUiHidden = false;
  private hudEmitTimer = 0;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onVisibilityBound = () => {
    if (document.hidden && this.world instanceof SharedWorld) this.party?.send({ type: 'party_away' });
  };

  constructor(
    app: PIXI.Application,
    profile: CharacterProfile,
    onHudUpdate: (snap: DungeonHudSnapshot) => void,
    potionCallbacks: { onConsume: (id: PotionId) => void; onBuy: (id: PotionId, qty: number, cost: number) => void },
    zoneId: DungeonZoneId = 'zone1_forest',
    private readonly party: PartyLink | null = null,
  ) {
    this.app = app;
    this.profile = profile;
    this.mealExpiry = profile.activeBuff?.expiresAt ?? 0;
    this.zone = DUNGEON_ZONES[zoneId] ?? DUNGEON_ZONES.zone1_forest;
    this.killRewards = getZoneKillRewards(this.zone, profile.level);
    this.onHudUpdate = onHudUpdate;
    this.world = party?.members.length ? new SharedWorld(party.seat, party.send) : new DungeonWorld(this.zone, DEFAULT_PARTY_SIZE);

    // Single stat source shared with the combat power score (packages/shared/src/combatPower.ts)
    const stats = computeCharacterStats(profile, { includeBuff: true });
    this.maxHp = stats.maxHp;
    this.hp = this.maxHp;
    this.maxMp = stats.maxMp;
    this.mp = this.maxMp;
    this.atk = stats.atk;
    this.def = stats.def;
    this.critBonus = stats.critBonus;
    this.critDamageMult = stats.critDamageMult;
    this.manualSlots = resolveLoadoutDefs(profile);
    this.autoSlots = resolveAutoLoadoutDefs(profile);
    this.skillSlots = this.autoHunt ? this.autoSlots : this.manualSlots;
    const migrated = migratePotionsV1(profile);
    this.autoBuyOn = Boolean(migrated.potionSettings?.autoBuy);
    this.potionCtl = new PotionController({
      level: profile.level,
      stock: migrated.potionStock ?? {},
      settings: migrated.potionSettings!,
      maxHp: this.maxHp,
      maxMp: this.maxMp,
      onConsume: potionCallbacks.onConsume,
      onBuy: (id, qty, cost) => {
        this.potionGoldSpent += cost;
        potionCallbacks.onBuy(id, qty, cost);
      },
      // Session gold is only settled on exit, so auto-buy may spend it; the spend is charged at settlement
      getGold: () => Math.max(0, profile.gold - this.potionGoldSpent),
    });
    this.bagCount = profile.inventory?.length ?? 0;
    this.autoDismantleBelowRare = Boolean(profile.autoDismantleBelowRare);
    this.blessingRemainingSec = getRemainingDaylightBlessingSec(
      profile.daylightBlessingSecUsed,
      profile.daylightBlessingDate,
    );
    this.bossEpicPityCount = Math.max(0, Math.floor(profile.bossEpicPityCount ?? 0));

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
  }

  public init() {
    this.app.stage.addChild(this.root);
    this.root.addChild(this.worldLayer);
    this.worldLayer.addChild(
      this.bgFarLayer,
      this.bgMidLayer,
      this.roadLayer,
      this.zoneLayer,
      this.telegraphLayer,
      this.lootLayer,
      this.entityLayer,
      this.fgLayer,
      this.vfxLayer,
    );

    // Experimental Atmosphere ("조·온·습") GLSL Shader on worldLayer only (excludes HTML UI!)
    try {
      this.atmosphere = createAtmosphereFilter(this.zone.atmosphere);
      this.worldLayer.filters = [this.atmosphere.filter];
    } catch {
      this.atmosphere = null;
    }

    this.buildScrollingForestAndRoad();
    this.buildPlayer();
    if (this.party?.members.length) this.joinParty(this.party.seat, this.party.members);
    else this.rebuildCompanions();
    this.sendPartyChat('좋은 하루 보내!');
    this.emitHud();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    this.app.ticker.add(this.update, this);
  }

  private async safeLoadTexture(url?: string, trackZoneAsset = false): Promise<PIXI.Texture | null> {
    if (!url || this.destroyed) return null;
    try {
      const tex = await PIXI.Assets.load<PIXI.Texture>(url);
      if (this.destroyed) {
        if (trackZoneAsset) void PIXI.Assets.unload(url).catch(() => {});
        return null;
      }
      if (trackZoneAsset) this.loadedZoneAssetUrls.add(url);
      if (tex?.source) tex.source.scaleMode = 'nearest';
      return tex;
    } catch {
      return null;
    }
  }

  private buildScrollingForestAndRoad() {
    const assets = this.zone.assets;
    // Wide neutral fallback covering full 21:9 + scroll range while PNG layers load
    const fallbackBg = new PIXI.Graphics();
    fallbackBg.rect(-ARENA_W, 0, ARENA_W * 6, 355).fill(assets.fallbackSkyHex);
    fallbackBg.rect(-ARENA_W, 355, ARENA_W * 6, 275).fill(assets.fallbackGroundHex);
    this.bgFarLayer.addChild(fallbackBg);

    // tree placement is laid out for the forest art, which the starter dungeon reuses
    const isForest = assets.midPrimary === DUNGEON_ZONES.zone1_forest.assets.midPrimary;

    void Promise.all([
      this.safeLoadTexture(assets.bg, true),
      this.safeLoadTexture(assets.floor, true),
      this.safeLoadTexture(assets.midPrimary, true),
      this.safeLoadTexture(assets.midSecondary, true),
      this.safeLoadTexture(assets.midFence, true),
      this.safeLoadTexture(assets.fgPrimary, true),
      this.safeLoadTexture(assets.fgSecondary, true),
    ]).then(([bgTex, floorTex, mid1Tex, mid2Tex, midFenceTex, fg1Tex, fg2Tex]) => {
      if (this.destroyed) return;

      // 1. BACKGROUND (0.2x parallax, mirrored 2*ARENA_W seamless cycle with 21:9 overhang i=-1..3)
      if (bgTex) {
        this.bgFarLayer.removeChildren();
        for (let i = -1; i <= 3; i++) {
          const sp = new PIXI.Sprite(bgTex);
          sp.width = ARENA_W;
          sp.height = 630;
          const mirrored = ((i % 2) + 2) % 2 === 1;
          if (mirrored) {
            sp.scale.x = -Math.abs(sp.scale.x);
            sp.x = (i + 1) * ARENA_W;
          } else {
            sp.x = i * ARENA_W;
          }
          sp.y = 0;
          this.bgFarLayer.addChild(sp);
        }
      }

      // 2. MID/FAR-GROUND (exact measured bottom-opaque anchors synced to road top edge y=350)
      if (mid1Tex || mid2Tex) {
        this.bgMidLayer.removeChildren();
        const midAnchors: Record<DungeonZoneId, { a1: number; a2: number }> = {
          zone0_meadow: { a1: 1.0, a2: 1.0 },
          zone1_forest: { a1: 1.0, a2: 1.0 },
          zone2_river: { a1: 0.972, a2: 0.825 },
          zone3_wheat: { a1: 0.988, a2: 0.842 },
          zone4_gate: { a1: 0.976, a2: 0.849 },
          zone5_iris: { a1: 0.970, a2: 0.936 },
        };
        const { a1, a2 } = midAnchors[this.zone.id];

        if (isForest) {
          const placements: Array<{ x: number; kind: 1 | 2; scaleH: number; y: number; flip?: boolean }> = [
            { x: 75, kind: 1, scaleH: 430, y: 362 },
            { x: 215, kind: 2, scaleH: 305, y: 358, flip: true },
            { x: 520, kind: 2, scaleH: 390, y: 364 },
            { x: 830, kind: 1, scaleH: 315, y: 357, flip: true },
            { x: 985, kind: 1, scaleH: 440, y: 365 },
          ];
          for (let rep = -1; rep < 3; rep++) {
            const offsetX = rep * ARENA_W;
            for (const tp of placements) {
              const tex = tp.kind === 1 ? (mid1Tex ?? mid2Tex) : (mid2Tex ?? mid1Tex);
              if (!tex) continue;
              const sp = new PIXI.Sprite(tex);
              sp.anchor.set(0.5, 1.0);
              const ratio = tp.scaleH / tex.height;
              sp.scale.set(tp.flip ? -ratio : ratio, ratio);
              sp.position.set(offsetX + tp.x, tp.y);
              this.bgMidLayer.addChild(sp);
            }
          }
        } else if (this.zone.id === 'zone3_wheat') {
          // Wheat field: extend midground loop to 3*ARENA_W (3360px) so windmill appears RARELY (1 per 3 screens!)
          this.midLoopW = ARENA_W * 3;
          const baseWheatProps: Array<{ x: number; kind: 1 | 2; scaleH: number; y: number; flip?: boolean }> = [
            { x: 240, kind: 2, scaleH: 190, y: 360 },
            { x: 690, kind: 2, scaleH: 175, y: 358, flip: true },
            { x: 1180, kind: 2, scaleH: 200, y: 360 },
            { x: 1720, kind: 1, scaleH: 310, y: 362 }, // Single rare windmill per 3360px loop!
            { x: 2210, kind: 2, scaleH: 185, y: 359, flip: true },
            { x: 2680, kind: 2, scaleH: 195, y: 360 },
            { x: 3120, kind: 2, scaleH: 178, y: 358, flip: true },
          ];
          // Draw left overhang (-midLoopW tail) + main 3*ARENA_W + right wrap (+midLoopW head) for zero-seam scrolling
          for (const tp of baseWheatProps) {
            const tex = tp.kind === 1 ? (mid1Tex ?? mid2Tex) : (mid2Tex ?? mid1Tex);
            if (!tex) continue;
            const addCopy = (px: number) => {
              const sp = new PIXI.Sprite(tex);
              sp.anchor.set(0.5, tp.kind === 1 ? a1 : a2);
              const ratio = tp.scaleH / tex.height;
              sp.scale.set(tp.flip ? -ratio : ratio, ratio);
              sp.position.set(px, tp.y);
              this.bgMidLayer.addChild(sp);
            };
            addCopy(tp.x);
            if (tp.x < ARENA_W + 300) addCopy(tp.x + this.midLoopW);
            if (tp.x > this.midLoopW - ARENA_W - 300) addCopy(tp.x - this.midLoopW);
          }
        } else {
          // Zones 2, 4, 5: grounded right onto road top edge (y=358..364) with left & right overhang (rep=-1..2)
          const placements: Array<{ x: number; kind: 1 | 2; scaleH: number; y: number; flip?: boolean }> = [
            { x: 165, kind: 1, scaleH: 345, y: 362 },
            { x: 430, kind: 2, scaleH: 215, y: 360, flip: true },
            { x: 775, kind: 1, scaleH: 310, y: 360, flip: true },
            { x: 1015, kind: 2, scaleH: 225, y: 362 },
          ];
          for (let rep = -1; rep < 3; rep++) {
            const offsetX = rep * ARENA_W;
            for (const tp of placements) {
              const tex = tp.kind === 1 ? (mid1Tex ?? mid2Tex) : (mid2Tex ?? mid1Tex);
              if (!tex) continue;
              const sp = new PIXI.Sprite(tex);
              sp.anchor.set(0.5, tp.kind === 1 ? a1 : a2);
              const ratio = tp.scaleH / tex.height;
              sp.scale.set(tp.flip ? -ratio : ratio, ratio);
              sp.position.set(offsetX + tp.x, tp.y);
              this.bgMidLayer.addChild(sp);
            }
          }
        }
        if (midFenceTex) {
          const fenceW = ARENA_W / 4;
          const fenceScale = fenceW / midFenceTex.width;
          for (let i = -4; i < 12; i++) {
            const sp = new PIXI.Sprite(midFenceTex);
            sp.anchor.set(0, 1.0);
            sp.scale.set(fenceScale);
            sp.position.set(i * fenceW, 364);
            this.bgMidLayer.addChild(sp);
          }
        }
        if (fg1Tex) {
          const midProps: Array<{ x: number; w: number; y: number; flip?: boolean }> = [
            { x: 145, w: 96, y: 366 },
            { x: 435, w: 72, y: 364, flip: true },
            { x: 740, w: 108, y: 366 },
            { x: 1030, w: 80, y: 365, flip: true },
          ];
          const reps = Math.ceil((this.midLoopW + ARENA_W * 2) / ARENA_W);
          for (let rep = -1; rep < reps; rep++) {
            const offsetX = rep * ARENA_W;
            for (const rk of midProps) {
              const sp = new PIXI.Sprite(fg1Tex);
              sp.anchor.set(0.5, 0.96);
              const ratio = rk.w / fg1Tex.width;
              sp.scale.set(rk.flip ? -ratio : ratio, ratio);
              sp.position.set(offsetX + rk.x, rk.y);
              this.bgMidLayer.addChild(sp);
            }
          }
        }
      }

      // 3. FLOOR (flat horizontal road strip, mirrored 2*ARENA_W seamless cycle with 21:9 overhang i=-1..3)
      this.roadLayer.removeChildren();
      const underfill = new PIXI.Graphics();
      underfill.rect(-ARENA_W, 440, ARENA_W * 6, 200).fill(assets.fallbackGroundHex);
      this.roadLayer.addChild(underfill);

      if (floorTex) {
        // Measured solid (>=50% width opaque) vertical bounds per zone floor PNG
        const floorBounds: Record<DungeonZoneId, { solidTop: number; solidBot: number }> = {
          zone0_meadow: { solidTop: 518, solidBot: 670 },
          zone1_forest: { solidTop: 518, solidBot: 670 },
          zone2_river: { solidTop: 497, solidBot: 723 },
          zone3_wheat: { solidTop: 484, solidBot: 723 },
          zone4_gate: { solidTop: 616, solidBot: 722 },
          zone5_iris: { solidTop: 548, solidBot: 722 },
        };
        const { solidTop, solidBot } = floorBounds[this.zone.id];
        const targetTop = 350;
        const targetH = 286; // covers y=350..636 with zero gap above road edge
        const floorTileW = ARENA_W;
        const floorScaleX = floorTileW / floorTex.width;
        if (this.zone.id === 'zone4_gate') {
          // Cobblestone strip is thin (106px): stack 2 proportional rows to avoid vertical stretching
          const rowScaleY = 1.52;
          const rowH = (solidBot - solidTop) * rowScaleY;
          for (let row = 0; row < 2; row++) {
            for (let i = -1; i <= 3; i++) {
              const sp = new PIXI.Sprite(floorTex);
              const mirrored = ((i % 2) + 2) % 2 === 1;
              sp.scale.set(mirrored ? -floorScaleX : floorScaleX, rowScaleY);
              sp.x = mirrored ? (i + 1) * floorTileW : i * floorTileW;
              sp.y = targetTop + row * (rowH - 14) - solidTop * rowScaleY;
              this.roadLayer.addChild(sp);
            }
          }
        } else {
          const floorScaleY = targetH / Math.max(1, solidBot - solidTop);
          for (let i = -1; i <= 3; i++) {
            const sp = new PIXI.Sprite(floorTex);
            const mirrored = ((i % 2) + 2) % 2 === 1;
            sp.scale.set(mirrored ? -floorScaleX : floorScaleX, floorScaleY);
            sp.x = mirrored ? (i + 1) * floorTileW : i * floorTileW;
            sp.y = targetTop - solidTop * floorScaleY;
            this.roadLayer.addChild(sp);
          }
        }
      }

      // 4. FOREGROUND (larger perspective-scaled framing props with left & right overhang rep=-1..2)
      if (fg1Tex || fg2Tex) {
        this.fgLayer.removeChildren();
        const fgPlacements: Array<{ x: number; kind: 1 | 2; w: number; y: number; flip?: boolean }> = [
          { x: 90, kind: 1, w: 290, y: 646 },
          { x: 285, kind: 2, w: 300, y: 642 },
          { x: 845, kind: 1, w: 275, y: 648, flip: true },
          { x: 1030, kind: 2, w: 295, y: 642, flip: true },
        ];
        for (let rep = -1; rep < 3; rep++) {
          const offsetX = rep * ARENA_W;
          for (const fp of fgPlacements) {
            const tex = fp.kind === 1 ? (fg1Tex ?? fg2Tex) : (fg2Tex ?? fg1Tex);
            if (!tex) continue;
            const sp = new PIXI.Sprite(tex);
            sp.anchor.set(0.5, 1.0);
            const ratio = fp.w / tex.width;
            sp.scale.set(fp.flip ? -ratio : ratio, ratio);
            sp.position.set(offsetX + fp.x, fp.y);
            this.fgLayer.addChild(sp);
          }
        }
      }
    });
  }

  private buildPlayer() {
    const makeTex = (k: string, st: 'idle' | 'walk' | 'attack', f: number) => {
      const c = bakeAvatarCanvas(this.profile.appearance, st, f, null);
      const t = PIXI.Texture.from(c);
      t.source.scaleMode = 'nearest';
      this.playerTextures[k] = t;
    };
    makeTex('idle_0', 'idle', 0);
    makeTex('idle_1', 'idle', 1);
    for (let f = 0; f < 4; f++) makeTex(`walk_${f}`, 'walk', f);
    makeTex('attack_0', 'attack', 0);
    makeTex('attack_1', 'attack', 1);

    this.playerSprite = new PIXI.Sprite(this.playerTextures['idle_0']);
    this.playerSprite.anchor.set(0.5, 0.94);
    this.playerSprite.scale.set(1.65);
    const playerShadow = createGroundShadow(30, 10);
    this.playerBarsG.label = COMBAT_UI;
    this.playerContainer.addChild(playerShadow, this.playerSprite, this.playerBarsG);
    this.playerContainer.position.set(this.px, this.py);
    this.entityLayer.addChild(this.playerContainer);
  }

  // ---------- party ----------

  private get isHeld(): boolean {
    return this.world instanceof SharedWorld && this.world.silentSec > HOLD_SEC;
  }

  private get partySize(): PartySize {
    return (1 + (this.mates.length || this.companions.length)) as PartySize;
  }

  /** News from the server about the party's dungeon. */
  public receiveWorld(state: PartyWorldState) {
    if (this.world instanceof SharedWorld) this.world.receive(state);
  }

  /** The matched players changed: someone left or came back, or their pictures arrived. */
  public setMembers(seat: Seat, members: PartyMember[]) {
    const ended = !members.length && this.world instanceof SharedWorld ? this.world : null;
    const last = ended?.finish();
    // While the others are still known: their last heal may be among it.
    if (last) this.handleWorldEvents(last.events);
    for (const gone of this.mates.filter((m) => !members.some((o) => o.id === m.member.id))) {
      this.spawnFloatingText(this.px, this.py - 170, `${gone.member.nickname} 님이 던전을 나갔어요`, '#FFFDF8');
      this.mates.splice(this.mates.indexOf(gone), 1);
      this.removeMate(gone);
    }
    if (members.length) {
      if (!(this.world instanceof SharedWorld)) this.world = new SharedWorld(seat, this.party!.send);
      this.joinParty(seat, members);
    } else if (ended) this.continueAlone(ended, last?.start);
    this.emitHud();
  }

  private joinParty(seat: Seat, members: PartyMember[]) {
    if (!this.mates.length) {
      this.clearCompanions();
      this.clearEnemyViews();
      this.takeSeat(seat);
      this.px = HOME.x + FORMATION[seat].x;
      this.py = HOME.y + FORMATION[seat].y;
    }
    for (const member of members) {
      const mate = this.mates.find((m) => m.member.id === member.id);
      if (mate) mate.member = member;
      else this.mates.push(this.createMate(member));
    }
  }

  /** The last of the party: the enemies and the cycle stay, the AI companion comes back. */
  private continueAlone(shared: SharedWorld, start?: WorldStart) {
    const world = new DungeonWorld(this.zone, DEFAULT_PARTY_SIZE, start);
    world.scrollX = shared.scrollX;
    world.speed = shared.speed;
    this.world = world;
    this.clearEnemyViews();
    this.takeSeat(0);
    this.rebuildCompanions();
  }

  private takeSeat(seat: Seat) {
    const own = this.partyBubbles[this.seat];
    this.partyBubbles = own ? { [seat]: own } : {};
    this.lastSpeakerSlot = null;
    this.activeCutIn = null;
    this.waitingCutIns = [];
    this.seat = seat;
    this.ownTag?.destroy();
    this.ownTag = null;
    if (!(this.world instanceof SharedWorld)) return;
    this.ownTag = this.createTag(`${seat + 1}P ${this.profile.nickname}`);
    this.playerContainer.addChild(this.ownTag);
  }

  /** Someone without own pictures gets the ones of their place, the same on every screen. */
  private artOf(art: CustomArt, slot: Seat) {
    return { portraitUrl: art.portrait ?? SEAT_ART[slot].portrait, cutInUrl: art.cutIn ?? SEAT_ART[slot].cutIn };
  }

  public memberChat(id: string, text: string) {
    const mate = this.mates.find((m) => m.member.id === id);
    if (mate) this.sendPartyChat(text, mate.member.seat);
  }

  /** Testing with AI companions. */
  public setPartySize(size: PartySize) {
    if (this.partySize === size || !(this.world instanceof DungeonWorld)) return;
    this.world.size = size;
    this.rebuildCompanions(size);
    this.emitHud();
  }

  public sendPartyChat(text: string, slot: Seat = this.seat) {
    const trimmed = text.trim().slice(0, 65);
    if (!trimmed) return;
    this.partyBubbles[slot] = { text: trimmed, timer: 5.2 };
    this.lastSpeakerSlot = slot;
    this.lastSpeakerTimer = 2.6;
    this.emitHud();
  }

  /** Hides in-world UI (names, HP bars, damage numbers, loot tags) for a clean view. */
  public setCombatUiHidden(hidden: boolean) {
    this.combatUiHidden = hidden;
  }

  private applyCombatUiVisibility() {
    for (const layer of [this.entityLayer, this.lootLayer, this.vfxLayer]) {
      for (const child of layer.children) {
        if (child.label === COMBAT_UI) child.visible = !this.combatUiHidden;
        for (const sub of child.children) {
          if (sub.label === COMBAT_UI) sub.visible = !this.combatUiHidden;
        }
      }
    }
  }

  private showCutIn(cutIn: Omit<SkillCutInData, 'id' | 'accentColor'>, skill: ClassSkillDef) {
    if (!isCutInOn()) return;
    const next = { ...cutIn, id: ++this.cutInSeq, accentColor: skill.color };
    if (!cutIn.isSelf && this.activeCutIn) {
      this.waitingCutIns.push({ cutIn: next, ttl: CUT_IN_WAIT_SEC });
      return;
    }
    this.activeCutIn = next;
    this.cutInTimer = CUT_IN_SEC;
    // A party goes on fighting, so only the own ultimate holds the screen for a moment.
    if (cutIn.isSelf || !this.mates.length) this.hitStopTimer = Math.max(this.hitStopTimer, 0.24);
    this.emitHud();
  }

  private updateCutIns(rawDt: number) {
    if (this.cutInTimer > 0 && (this.cutInTimer -= rawDt) <= 0) this.activeCutIn = null;
    for (const w of this.waitingCutIns) w.ttl -= rawDt;
    this.waitingCutIns = this.waitingCutIns.filter((w) => w.ttl > 0);
    if (this.activeCutIn || !this.waitingCutIns.length) return;
    this.activeCutIn = this.waitingCutIns.shift()!.cutIn;
    this.cutInTimer = CUT_IN_SEC;
  }

  private createTag(text: string): PIXI.Text {
    const tag = new PIXI.Text({
      text,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 11,
        fontWeight: '800',
        fill: '#F3D17A',
        stroke: { color: '#181622', width: 3 },
      },
    });
    tag.anchor.set(0.5, 0);
    tag.position.set(0, 4);
    tag.label = COMBAT_UI;
    return tag;
  }

  private createAvatar(appearance: AvatarAppearance, name: string, slot: Seat): Avatar {
    const textures: Record<string, PIXI.Texture> = {};
    const make = (key: string, state: 'idle' | 'walk' | 'attack', frame: number) => {
      const tex = PIXI.Texture.from(bakeAvatarCanvas(appearance, state, frame));
      tex.source.scaleMode = 'nearest';
      textures[key] = tex;
    };
    for (let f = 0; f < 2; f++) make(`idle_${f}`, 'idle', f);
    for (let f = 0; f < 4; f++) make(`walk_${f}`, 'walk', f);
    for (let f = 0; f < 2; f++) make(`attack_${f}`, 'attack', f);

    const container = new PIXI.Container();
    const sprite = new PIXI.Sprite(textures['idle_0']);
    sprite.anchor.set(0.5, 0.94);
    sprite.scale.set(1.55);
    const hpBar = new PIXI.Graphics();
    hpBar.label = COMBAT_UI;
    container.addChild(createGroundShadow(26, 9), sprite, hpBar, this.createTag(name));
    const x = HOME.x + FORMATION[slot].x;
    const y = HOME.y + FORMATION[slot].y;
    container.position.set(x, y);
    this.entityLayer.addChild(container);
    return { container, sprite, hpBar, textures, x, y, facing: 1, animTimer: slot * 1.3, attackAnimTimer: 0 };
  }

  private destroyAvatar(a: Avatar) {
    a.container.destroy({ children: true });
    Object.values(a.textures).forEach((t) => t.destroy(true));
  }

  private drawAvatar(a: Avatar, dt: number, moving: boolean, hpRatio: number) {
    a.attackAnimTimer = Math.max(0, a.attackAnimTimer - dt);
    a.animTimer += dt * (moving ? 9.5 : 3);
    const frame = Math.floor(a.animTimer);
    if (a.attackAnimTimer > 0) a.sprite.texture = a.textures[`attack_${frame % 2}`];
    else if (moving) a.sprite.texture = a.textures[`walk_${frame % 4}`];
    else a.sprite.texture = a.textures[`idle_${frame % 2}`];
    a.sprite.scale.x = 1.55 * a.facing;
    // Overhead Red HP bar ONLY (the MP bar is the player's own)
    drawOverheadBars(a.hpBar, -142, hpRatio, null, 50);
    a.container.position.set(a.x, a.y);
    a.container.zIndex = Math.round(a.y);
  }

  private createMate(member: PartyMember): MateEntity {
    const zoneG = new PIXI.Graphics();
    this.worldLayer.addChildAt(zoneG, this.worldLayer.getChildIndex(this.zoneLayer));
    const avatar = this.createAvatar(member.appearance, `${member.seat + 1}P ${member.nickname}`, member.seat);
    const stateTag = this.createTag('');
    stateTag.position.set(0, -172);
    avatar.container.addChild(stateTag);
    const mate = { ...avatar, member, state: 'fighting', hp: 1, stateTag, effects: new SkillRuntime(NO_CROWD), zoneG } as MateEntity;
    mate.effectsHost = this.createEffectsHost(mate);
    return mate;
  }

  private removeMate(mate: MateEntity) {
    const { seat } = mate.member;
    this.destroyAvatar(mate);
    mate.zoneG.destroy();
    delete this.partyBubbles[seat];
    if (this.lastSpeakerSlot === seat) this.lastSpeakerSlot = null;
    if (this.activeCutIn?.slot === seat) this.activeCutIn = null;
    this.waitingCutIns = this.waitingCutIns.filter((w) => w.cutIn.slot !== seat);
  }

  /** Shows another player's skill. What it did to the enemies comes from the server. */
  private createEffectsHost(mate: MateEntity): SkillHost {
    const { arenaW, tuning, fx } = this.skillHost;
    return {
      atk: 0,
      maxHp: 0,
      arenaW,
      tuning,
      player: () => ({ x: mate.x, y: mate.y, facing: mate.facing }),
      // A dash arrives with the next position; until then effects start from where it leads.
      setPlayerX: (x) => {
        mate.x = x;
      },
      addInvuln: () => {},
      setShield: () => {},
      healPlayer: () => {},
      targets: () => this.skillHost.targets(),
      hitInRadius: () => [],
      damageTarget: () => {},
      moveTarget: () => {},
      spawnProjectile: (x, y, vx, vy, _dmg, color) => this.spawnProjectile(x, y, vx, vy, 0, color),
      fx: {
        ...fx,
        crescent: (x, y, r, i, o) => this.spawnCrescentSmear(x, y, r, i, o, mate.facing),
        afterimage: () => this.spawnDashAfterimage(mate.x, mate.y),
        // Someone else's hits must not shake this screen.
        shake: () => {},
      },
    };
  }

  private clearCompanions() {
    for (const c of this.companions) this.destroyAvatar(c);
    this.companions = [];
  }

  private rebuildCompanions(size: PartySize = DEFAULT_PARTY_SIZE) {
    this.clearCompanions();
    this.companions = COMPANION_PRESETS.slice(0, size - 1).map(({ slot, id, nickname, classId, appearance, lines }, i) => ({
      ...this.createAvatar(appearance, `${slot + 1}P ${nickname}`, slot),
      slot,
      id,
      nickname,
      classId,
      x: Math.max(90, this.px + FORMATION[slot].x),
      y: Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, this.py + FORMATION[slot].y)),
      hp: Math.round(this.maxHp * 0.9),
      maxHp: Math.round(this.maxHp * 0.9),
      atkCd: 0.4 + i * 0.25,
      skillCd: 2.2 + i * 1.5,
      ultCd: 5.5 + i * 4.2,
      healCd: 0,
      lines,
    }));
  }

  // ---------- enemies ----------

  private clearEnemyViews() {
    for (const view of this.enemyViews.values()) view.container.destroy({ children: true });
    this.enemyViews.clear();
  }

  private createEnemyView({ isBoss, mob }: WorldEnemy): EnemyView {
    const mobDef = isBoss ? this.zone.boss : this.zone.mobs[mob];
    const kind: MobKind = isBoss ? 'boss' : MOB_KINDS[mob % MOB_KINDS.length];
    const container = new PIXI.Container();
    const bodyG = new PIXI.Graphics();
    this.drawEnemySprite(bodyG, kind, false);

    const hpBar = new PIXI.Graphics();
    const label = new PIXI.Text({
      text: mobDef.name,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: isBoss ? 13 : 11,
        fontWeight: '800',
        fill: isBoss ? '#FFE07A' : '#FFFDF8',
        stroke: { color: '#181622', width: 3.5 },
      },
    });
    label.anchor.set(0.5, 1);
    label.position.set(0, -(mobDef.heightPx + 14));

    hpBar.label = label.label = COMBAT_UI;
    container.addChild(createGroundShadow(isBoss ? 44 : 24, isBoss ? 13 : 8), bodyG, hpBar, label);
    this.entityLayer.addChild(container);
    const view: EnemyView = { kind, hurtFlash: 0, squashTimer: 0, container, bodyG, hpBar };

    // Load high-craft pixel PNG sprite asynchronously (falls back cleanly to vector bodyG)
    if (mobDef.spriteUrl) {
      const attachSprite = (tex: PIXI.Texture) => {
        if (this.destroyed || container.destroyed) return;
        const sp = new PIXI.Sprite(tex);
        sp.anchor.set(0.5, 0.96);
        const scale = mobDef.heightPx / Math.max(1, tex.height);
        sp.scale.set(scale);
        bodyG.visible = false;
        container.addChildAt(sp, 1);
        view.sprite = sp;
      };
      const cached = this.enemyTexCache.get(mobDef.spriteUrl);
      if (cached) {
        attachSprite(cached);
      } else {
        void this.safeLoadTexture(mobDef.spriteUrl).then((tex) => {
          if (!tex || this.destroyed) return;
          this.enemyTexCache.set(mobDef.spriteUrl, tex);
          attachSprite(tex);
        });
      }
    }

    return view;
  }

  private drawEnemySprite(g: PIXI.Graphics, kind: MobKind, flash: boolean) {
    g.clear();
    if (kind === 'slime_green' || kind === 'slime_gold') {
      const main = flash ? 0xffffff : kind === 'slime_green' ? 0x4ade80 : 0xfbbf24;
      const hi = flash ? 0xffffff : kind === 'slime_green' ? 0xbbf7d0 : 0xfef08a;
      const out = flash ? 0xffffff : kind === 'slime_green' ? 0x166534 : 0x92400e;
      g.ellipse(0, 0, 22, 7).fill({ color: 0x181622, alpha: 0.3 });
      g.roundRect(-20, -30, 40, 30, 14).fill(main).stroke({ color: out, width: 2.5 });
      g.roundRect(-12, -25, 14, 7, 4).fill(hi);
      // Cute pixel eyes
      g.rect(-10, -16, 4, 5).fill(0x181622);
      g.rect(4, -16, 4, 5).fill(0x181622);
      g.rect(-9, -15, 2, 2).fill(0xffffff);
      g.rect(5, -15, 2, 2).fill(0xffffff);
      return;
    }

    if (kind === 'goblin') {
      const skin = flash ? 0xffffff : 0x65a30d;
      const armor = flash ? 0xffffff : 0x475569;
      g.ellipse(0, 0, 20, 7).fill({ color: 0x181622, alpha: 0.3 });
      g.roundRect(-14, -44, 28, 38, 6).fill(armor).stroke({ color: 0x1e293b, width: 2 });
      g.circle(0, -54, 13).fill(skin).stroke({ color: 0x365314, width: 2 });
      // Pointy ears + helmet
      g.moveTo(-12, -56).lineTo(-22, -62).lineTo(-10, -50).closePath().fill(skin);
      g.moveTo(12, -56).lineTo(22, -62).lineTo(10, -50).closePath().fill(skin);
      g.arc(0, -58, 13, Math.PI, 0).fill(armor).stroke({ color: 0x1e293b, width: 2 });
      g.rect(-6, -55, 3, 3).fill(0xef4444);
      g.rect(3, -55, 3, 3).fill(0xef4444);
      return;
    }

    const isBoss = kind === 'boss';
    const s = isBoss ? 1.5 : 0.95;
    const coat = flash ? 0xffffff : isBoss ? 0x262848 : 0x383e63;
    const trim = flash ? 0xffffff : isBoss ? 0xf3c65f : 0xc9963b;
    const eye = isBoss ? 0xff5a5f : 0xf6ad55;

    g.ellipse(0, 0, 26 * s, 9 * s).fill({ color: 0x16192c, alpha: 0.35 });
    g.roundRect(-20 * s, -64 * s, 40 * s, 60 * s, 10 * s).fill(coat).stroke({ color: trim, width: 2.5 });
    g.rect(-6 * s, -60 * s, 12 * s, 54 * s).fill(trim);
    g.circle(0, -76 * s, 14 * s).fill(flash ? 0xffffff : 0x181b30).stroke({ color: trim, width: 2 });
    g.rect(-7 * s, -78 * s, 4 * s, 3 * s).fill(eye);
    g.rect(3 * s, -78 * s, 4 * s, 3 * s).fill(eye);
    if (isBoss) {
      g.moveTo(-14 * s, -88 * s)
        .lineTo(-9 * s, -104 * s)
        .lineTo(0, -92 * s)
        .lineTo(9 * s, -104 * s)
        .lineTo(14 * s, -88 * s)
        .closePath()
        .fill(0xf3c65f);
      g.rect(18 * s, -86 * s, 6 * s, 72 * s).fill(0x8b6420);
      g.roundRect(8 * s, -96 * s, 26 * s, 18 * s, 4).fill(0xf3c65f).stroke({ color: 0x5c3e10, width: 2 });
    }
  }

  // Public controls
  public toggleAutoHunt(): boolean {
    this.autoHunt = !this.autoHunt;
    const next = this.autoHunt ? this.autoSlots : this.manualSlots;
    this.skillTimers.rebind(this.skillSlots, next, this.elapsedSec);
    this.skillSlots = next;
    this.engageGate.reset();
    this.emitHud();
    return this.autoHunt;
  }

  public toggleSpeed(): 1 | 2 {
    const next = this.world.speed === 1 ? 2 : 1;
    this.world.setSpeed(next);
    this.emitHud();
    return next;
  }

  public togglePause(): boolean {
    this.paused = !this.paused;
    this.emitHud();
    return this.paused;
  }

  public setVirtualMove(dx: number, dy: number) {
    this.virtualDir.x = dx;
    this.virtualDir.y = dy;
  }

  /** What the run earned. Loot still lying around counts too. */
  public getSessionSummary() {
    this.handleWorldEvents(this.world instanceof SharedWorld ? this.world.takeKills() : this.world.takeEvents().filter((e) => e.type === 'kill'));
    for (const l of this.lootDrops.splice(0)) this.collectLoot(l);
    return {
      runId: this.runId,
      zoneId: this.zone.id,
      elapsedSec: Math.floor(this.elapsedSec),
      blessingUsedSec: Math.floor(this.blessingUsedSec),
      bossEpicPityCount: this.bossEpicPityCount,
      gold: this.settledSessionGold(),
      potionGoldSpent: this.potionGoldSpent,
      exp: this.sessionExp,
      residualLight: this.sessionLight,
      starShards: this.sessionShards,
      enhanceStones: this.sessionStones,
      droppedItems: [...this.sessionDroppedItems],
      bossDefeated: this.bossDefeatedCount > 0,
      bossDefeatedCount: this.bossDefeatedCount,
    };
  }

  public setInputLocked(locked: boolean) {
    this.inputLocked = locked;
    if (locked) {
      this.keys.clear();
      this.virtualDir = { x: 0, y: 0 };
    }
  }

  public triggerBasicAttack(fromUser = true) {
    if ((fromUser && this.inputLocked) || this.status !== 'fighting' || this.paused || this.isHeld || this.basicAtkCd > 0) return;
    if (this.skillRt.isChanneling()) return;
    this.basicAtkCd = 0.28;
    this.attackAnimTimer = 0.22;
    if (this.world instanceof SharedWorld) this.world.attack();
    this.showBasicAttack(this.px, this.py, this.pFacing, this.profile.classId, Math.round(this.atk * 1.05));
    if (!isRangedClass(this.profile.classId)) {
      this.hitEnemiesInRadius(this.px + this.pFacing * 62, this.py, 108, Math.round(this.atk * 1.15), false);
    }
  }

  private showBasicAttack(x: number, y: number, facing: 1 | -1, classId: StarterClassId, projectileDamage: number) {
    if (isRangedClass(classId)) {
      audioManager.playMagic();
      this.spawnProjectile(x + facing * 28, y - 50, facing * 620, 0, projectileDamage, 0x7cc6fe);
    } else {
      audioManager.playSlash();
      // Big sweeping white-gold crescent smear (Final Destiny punch!)
      this.spawnCrescentSmear(x + facing * 52, y - 46, 86, 0xfff8dc, 0xfacc15, facing);
    }
  }

  /** Casts the skill equipped in loadout `slot` (0..4). Empty / cooling / low-MP slots are ignored. */
  public triggerSkill(slot: number, fromUser = true) {
    if ((fromUser && this.inputLocked) || this.status !== 'fighting' || this.paused || this.isHeld) return;
    const skill = this.skillSlots[slot];
    // Rooted while channeling (연환 검무): only dash can break it.
    if (!skill || this.skillRt.isChanneling() || !this.skillTimers.isReady(slot) || this.mp < skill.mpCost) return;

    this.mp -= skill.mpCost;
    this.skillTimers.start(slot, skill.cooldownSec);
    this.attackAnimTimer = 0.34;

    // Trigger dramatic horizontal skill cut-in banner on Ultimates
    if (skill.slotType === 'ultimate') {
      this.showCutIn({ slot: this.seat, isSelf: true, speakerName: this.profile.nickname, skillName: skill.name, cutInUrl: SEAT_ART[this.seat].cutIn }, skill);
    }

    if (this.world instanceof SharedWorld) this.world.cast(skill.id, this.px, this.py, this.pFacing);
    castSkill(skill, this.skillHost, this.skillRt);
    this.emitHud();
  }

  /** Seconds until the soonest enemy wind-up that covers the player lands (null when none). Feeds `incomingHit`. */
  private incomingHitSec(): number | null {
    let best: number | null = null;
    for (const { telegraph } of this.world.enemies) {
      if (telegraph && this.isInStrike(telegraph) && (best === null || telegraph.left < best)) best = telegraph.left;
    }
    return best;
  }

  private isInStrike({ x, y, radius }: { x: number; y: number; radius: number }): boolean {
    return Math.hypot((this.px - x) / radius, (this.py - y) / (radius * 0.52)) <= 1;
  }

  /** Scene adapter for the shared skill runtime (docs/13 §4). Legacy tuning keeps pre-P2 numbers. */
  private createSkillHost(): SkillHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const scene = this;
    const toTarget = (en: WorldEnemy): SkillTarget => ({ id: en.id, x: en.x, y: en.y, isBoss: en.isBoss });
    return {
      get atk() {
        return scene.atk;
      },
      get maxHp() {
        return scene.maxHp;
      },
      arenaW: ARENA_W,
      tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
      player: () => ({ x: scene.px, y: scene.py, facing: scene.pFacing }),
      setPlayerX: (x) => {
        scene.px = Math.max(70, Math.min(ARENA_W - 80, x));
      },
      addInvuln: (sec) => {
        scene.invulnTimer = Math.max(scene.invulnTimer, sec);
      },
      setShield: (sec) => {
        scene.shieldTimer = sec;
      },
      healPlayer: (amount) => {
        if (amount <= 0) return;
        scene.hp = Math.min(scene.maxHp, scene.hp + amount);
        scene.spawnFloatingText(scene.px, scene.py - 112, `+${amount}`, '#4ADE80');
        if (scene.profile.classId === 'healer' && scene.world instanceof SharedWorld) scene.world.heal(amount / scene.maxHp);
      },
      targets: () => scene.world.enemies.map(toTarget),
      // only survivors are returned: CC is never applied to a target the hit just killed
      hitInRadius: (cx, cy, r, dmg, heavy) =>
        scene.hitEnemiesInRadius(cx, cy, r, dmg, heavy).filter((e) => e.hp > 0).map(toTarget),
      damageTarget: (id, dmg, heavy) => {
        const en = scene.world.enemies.find((e) => e.id === id);
        if (en) scene.damageEnemy(en, dmg, heavy);
      },
      moveTarget: (id, x, y) => {
        scene.world.moveEnemy(id, x, y);
      },
      spawnProjectile: (x, y, vx, vy, dmg, color) => scene.spawnProjectile(x, y, vx, vy, dmg, color),
      fx: {
        ring: (x, y, r, c) => scene.spawnRingVfx(x, y, r, c),
        spark: (x, y, c, n) => scene.spawnSparkBurst(x, y, c, n),
        crescent: (x, y, r, i, o) => scene.spawnCrescentSmear(x, y, r, i, o),
        afterimage: () => scene.spawnDashAfterimage(scene.px, scene.py),
        text: (x, y, s, c) => scene.spawnFloatingText(x, y, s, c),
        shake: (sec) => {
          scene.screenShake = sec;
        },
      },
    };
  }

  public triggerDash() {
    if (this.inputLocked || this.status !== 'fighting' || this.paused || this.isHeld || this.dashCd > 0) return;
    this.skillRt.cancelChannel();
    this.dashCd = 1.5;
    this.invulnTimer = 0.45;
    this.spawnDashAfterimage(this.px, this.py);
    this.px = Math.max(60, Math.min(ARENA_W - 60, this.px + this.pFacing * 135));
    audioManager.playSlash();
  }

  public triggerPotion(kind: 'hp' | 'mp' = 'hp') {
    if (this.inputLocked || this.status !== 'fighting' || this.paused || this.isHeld) return;
    this.applyPotionResult(this.potionCtl.tryUse(kind, kind === 'hp' ? this.hp : this.mp, kind === 'hp' ? this.maxHp : this.maxMp));
  }

  public triggerMpPotion() {
    this.triggerPotion('mp');
  }

  private applyPotionResult(res: { kind: 'hp' | 'mp'; id: PotionId; restored: number } | null) {
    if (!res) return;
    if (res.kind === 'hp') {
      this.hp = Math.min(this.maxHp, this.hp + POTION_DEFS[res.id].amount);
      audioManager.playHeal();
      this.spawnFloatingText(this.px, this.py - 110, `+${Math.round(res.restored)} 물약!`, '#4ADE80');
      this.spawnRingVfx(this.px, this.py - 30, 72, 0x4ade80);
    } else {
      this.mp = Math.min(this.maxMp, this.mp + POTION_DEFS[res.id].amount);
      audioManager.playHeal();
      this.spawnFloatingText(this.px, this.py - 96, `+${Math.round(res.restored)} MP`, '#60A5FA');
      this.spawnRingVfx(this.px, this.py - 30, 64, 0x60a5fa);
    }
    this.emitHud();
  }

  /** Damages every living enemy in range; returns the enemies that were hit (CC is applied by the caller). */
  private hitEnemiesInRadius(cx: number, cy: number, radius: number, baseDmg: number, heavy: boolean): WorldEnemy[] {
    const hit: WorldEnemy[] = [];
    for (const en of this.world.enemies) {
      const dist = Math.hypot(en.x - cx, (en.y - cy) * 1.35);
      if (dist <= radius) {
        hit.push(en);
        this.damageEnemy(en, baseDmg, heavy);
      }
    }
    if (hit.length > 0 && heavy) {
      this.hitStopTimer = 0.045; // Crisp 45ms hit-stop!
    }
    return hit;
  }

  private damageEnemy(en: WorldEnemy, baseDmg: number, heavy: boolean) {
    const isCrit = this.skillRt.forceCrit || Math.random() < (heavy ? 0.35 : 0.22) + this.critBonus;
    this.comboCount += 1;
    this.comboTimer = 2.6;
    // Sanctuary ATK buff (player standing in zone) × stagger vulnerability (boss hit by 올려베기)
    const mods = this.skillRt.playerAtkMult(this.px, this.py) * this.skillRt.damageTakenMultOf(en.id);
    const dmg = Math.round(baseDmg * mods * (isCrit ? this.critDamageMult : 0.92 + Math.random() * 0.16));
    audioManager.playHit();
    this.showHit(en, dmg, isCrit, true);
    // Normal crits use squash + flash + sparks + yellow CRIT text (NO camera shake, preventing 4P/endgame earthquake!)
    if (heavy && this.shakeCooldown <= 0) {
      this.screenShake = 0.14;
      this.shakeCooldown = 0.85;
    }
    this.world.hit(en.id, dmg, heavy, isCrit, this.px);
  }

  private showHit(en: WorldEnemy, dmg: number, isCrit: boolean, isOwn: boolean) {
    const view = this.enemyViews.get(en.id);
    if (view) {
      view.hurtFlash = 0.14;
      view.squashTimer = 0.16;
      if (view.sprite) view.sprite.tint = 0xffc8c8;
      else this.drawEnemySprite(view.bodyG, view.kind, true);
    }
    this.spawnSparkBurst(en.x, en.y - (en.isBoss ? 75 : 35), isCrit ? 0xfacc15 : 0xffffff, isOwn ? (isCrit ? 12 : 7) : 4);
    this.spawnFloatingText(
      en.x + (Math.random() - 0.5) * 20,
      en.y - (en.isBoss ? 128 : 66),
      isCrit ? `CRIT ${dmg}!` : `${dmg}`,
      // Others' numbers are paler than the player's own.
      isOwn ? (isCrit ? '#FDE047' : '#FFFFFF') : isCrit ? '#E9CF86' : '#B9C6DA',
    );
  }

  private handleWorldEvents(events: ReadonlyArray<WorldEvent | PartyEvent>) {
    for (const e of events) {
      switch (e.type) {
        case 'boss':
          audioManager.playSunsetBell();
          this.spawnFloatingText(ARENA_W * 0.55, 290, `⚠️ 보스 출현! ${this.zone.boss.name}`, '#FFE07A');
          this.screenShake = 0.28;
          break;
        case 'enraged':
          this.spawnFloatingText(e.x, e.y - 165, this.zone.isCultistZone ? '2페이즈 · 나태의 안개 전개!' : '2페이즈 · 광폭화!', '#FB7185');
          this.screenShake = 0.32;
          break;
        case 'strike':
          this.spawnRingVfx(e.x, e.y, e.radius, 0xf97316);
          if (this.status === 'fighting' && this.isInStrike(e)) this.takeStrike(e.atk, e.fromX);
          break;
        case 'kill':
          this.spawnSparkBurst(e.x, e.y - 40, 0xfde047, e.isBoss ? 24 : 12);
          if (!('seats' in e) || e.seats.includes(this.seat)) this.rewardKill(e);
          break;
        default:
          this.showMateDeed(e);
      }
    }
  }

  /** Something another player did. The own deeds were already shown when they happened. */
  private showMateDeed(e: Extract<PartyEvent, { seat: Seat }>) {
    const mate = this.mates.find((m) => m.member.seat === e.seat);
    if (!mate) return;
    if (e.type === 'hit') {
      const en = this.world.enemies.find((o) => o.id === e.id);
      if (en) this.showHit(en, e.damage, e.crit, false);
    } else if (e.type === 'attack') {
      mate.attackAnimTimer = 0.22;
      this.showBasicAttack(mate.x, mate.y, mate.facing, mate.member.classId, 0);
    } else if (e.type === 'cast') this.showMateSkill(mate, e);
    else if (this.status === 'fighting') {
      const amount = Math.round(Math.min(this.maxHp - this.hp, this.maxHp * e.share));
      if (amount <= 0) return;
      this.hp += amount;
      this.spawnFloatingText(this.px, this.py - 115, `+${amount} HP (${mate.member.nickname})`, '#4ADE80');
      this.spawnRingVfx(this.px, this.py - 28, 72, 0x4ade80);
    }
  }

  private showMateSkill(mate: MateEntity, cast: PartyCast) {
    const { member } = mate;
    const skill = getSkillDef(member.classId, cast.skillId);
    if (!skill) return;
    Object.assign(mate, { x: cast.x, y: cast.y, facing: cast.facing, attackAnimTimer: 0.34 });
    castSkill(skill, mate.effectsHost, mate.effects);
    if (skill.slotType !== 'ultimate') return;
    const { cutInUrl } = this.artOf(member.art, member.seat);
    this.showCutIn({ slot: member.seat, isSelf: false, speakerName: member.nickname, skillName: skill.name, cutInUrl }, skill);
  }

  /** An enemy's strike landed where the player stands. */
  private takeStrike(atk: number, fromX: number) {
    if (this.invulnTimer > 0) return;
    const counter = this.skillRt.tryConsumeCounter();
    if (counter) {
      // 성광 반격: the first hit inside the stance window is negated and answered.
      castCounterStrike(counter, this.skillHost, this.skillRt, fromX);
      return;
    }
    const raw = computeEnemyHitDamage(atk, this.def);
    const shielded = this.shieldTimer > 0 ? Math.round(raw * 0.5) : raw;
    const dmg = Math.max(1, Math.round(shielded * this.skillRt.playerDamageTakenMult(this.px, this.py)));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.55;
    this.screenShake = 0.2;
    audioManager.playHit();
    this.spawnFloatingText(this.px, this.py - 105, `-${dmg}`, '#FB7185');
    if (this.hp <= 0) {
      this.status = 'defeat';
      // Told at once, so a quick retry is recognised as one.
      this.tellTimer = 0;
      this.emitHud();
    }
  }

  private rewardKill({ x, y, isBoss, size, rewardScale: scale }: Extract<WorldEvent, { type: 'kill' }>) {
    const baseExp = isBoss ? this.killRewards.bossExp : this.killRewards.mobExp;
    const baseGold = isBoss ? this.killRewards.bossGold : this.killRewards.mobGold;
    const blessingMult = this.blessingRemainingSec > 0 ? DAYLIGHT_BLESSING_MULT : 1;
    this.sessionExp += Math.round(baseExp * (1 + PARTY_EXP_BONUS[size] / 100) * blessingMult * scale);
    // Gold is accumulated exactly (zone 1 pays < 1G per kill) and floored only when shown/settled.
    this.sessionKills++;
    this.sessionGold += baseGold * blessingMult * scale;
    if (isBoss) {
      this.bossDefeatedCount += 1;
      this.spawnFloatingText(x, y - 120, `${this.zone.name} 사이클 완료!`, '#FFE07A');
      // Boss loot shower! Track 5-boss epic pity once per boss kill (not per loot orb)
      const pityTriggered = !this.zone.isStarter && this.bossEpicPityCount >= BOSS_EPIC_PITY_THRESHOLD - 1;
      let gotEpicThisBoss = false;
      for (let i = 0; i < BOSS_LOOT_ORBS; i++) {
        // Only the 1st orb rolls for boss gear (gearOrbChance or 100% on 5-pity); the rest are currency/stones
        const droppedRarity = this.spawnLootDrop(x, y, true, i === 0 && pityTriggered, i === 0, scale);
        if (droppedRarity === 'epic') gotEpicThisBoss = true;
      }
      if (!this.zone.isStarter && !gotEpicThisBoss) this.bossEpicPityCount += 1;
      audioManager.playCoin();
    } else if (Math.random() < MOB_LOOT_ORB_CHANCE) this.spawnLootDrop(x, y, false, false, true, scale);
  }

  /** Whole gold earned so far; the epsilon absorbs float drift (10 × 3.4 = 33.999…) before flooring. */
  private settledSessionGold(): number {
    return Math.floor(this.sessionGold + 1e-6);
  }

  public setAutoDismantleBelowRare(enabled: boolean) {
    this.autoDismantleBelowRare = enabled;
  }

  private spawnLootDrop(
    x: number,
    y: number,
    guaranteedRare: boolean,
    forceBossPityEpic = false,
    allowGear = true,
    scale = 1,
  ): 'common' | 'uncommon' | 'rare' | 'epic' | null {
    // Base gear chance per orb: 5% for mobs, 20% for the first boss orb before pity.
    const dropRealGear = !allowGear ? false : forceBossPityEpic ? true : Math.random() < gearOrbChance(guaranteedRare, scale);
    const goldUnit = this.zone.lootGoldUnit * scale;
    let name: string;
    let rarity: 'common' | 'rare' | 'epic';
    let droppedGearRarity: 'common' | 'uncommon' | 'rare' | 'epic' | null = null;
    let colorHex: string;
    let colorNum: number;
    let goldVal = 0;
    let shardVal = 0;
    let lightVal = 8;
    let stoneVal = 0;
    let gearItem: EquipmentItem | undefined;

    if (dropRealGear) {
      // Drop zone-themed set equipment with v5 Stat Budget & per-boss-kill 5-pity
      const rolled = rollEquipmentDropForZone(this.zone.id, guaranteedRare, {
        forceRarity: forceBossPityEpic ? 'epic' : undefined,
      });
      droppedGearRarity = rolled.item.rarity;
      const shouldAutoDismantle =
        this.autoDismantleBelowRare &&
        (rolled.item.rarity === 'common' || rolled.item.rarity === 'uncommon');
      if (shouldAutoDismantle) {
        const conv = dismantleItems([rolled.item]);
        gearItem = undefined;
        name = `${rolled.item.name} [분해 +${conv.gold}G]`;
        rarity = 'common';
        colorHex = '#F2D694';
        colorNum = 0xf2d694;
        goldVal = conv.gold;
        stoneVal = conv.stones;
      } else {
        gearItem = rolled.item;
        name = gearItem.name;
        rarity = gearItem.rarity === 'epic' ? 'epic' : gearItem.rarity === 'rare' ? 'rare' : 'common';
        colorHex = RARITY_META[gearItem.rarity].color;
        colorNum = parseInt(colorHex.replace('#', ''), 16);
        goldVal = GEAR_ORB_GOLD_WEIGHT * goldUnit;
        stoneVal = guaranteedRare ? 2 : 1;
      }
    } else {
      const idx = guaranteedRare
        ? BOSS_LOOT_POOL_START + Math.floor(Math.random() * (LOOT_ORB_TABLE.length - BOSS_LOOT_POOL_START))
        : Math.floor(Math.random() * MOB_LOOT_POOL_SIZE);
      const def = LOOT_ORB_TABLE[idx];
      name = def.name;
      rarity = def.tier;
      colorHex = def.hex;
      colorNum = def.color;
      goldVal = def.goldWeight * goldUnit;
      shardVal = def.shards;
      lightVal = def.light;
      stoneVal = Math.random() < 0.4 ? 1 : 0;
    }

    const container = new PIXI.Container();
    const icon = new PIXI.Graphics();
    icon.circle(0, -10, 9).fill(colorNum).stroke({ color: 0x181622, width: 2 });
    icon.circle(-2, -13, 3).fill(0xffffff);

    const tagBg = new PIXI.Graphics();
    const tagText = new PIXI.Text({
      text: name,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 11,
        fontWeight: '800',
        fill: colorHex,
      },
    });
    tagText.anchor.set(0.5, 0);
    tagText.position.set(0, 3);
    const tw = tagText.width + 10;
    tagBg.roundRect(-tw / 2, 1, tw, 17, 3).fill({ color: 0x181622, alpha: 0.85 });

    tagBg.label = tagText.label = COMBAT_UI;
    container.addChild(icon, tagBg, tagText);
    container.position.set(x, y);
    this.lootLayer.addChild(container);

    this.lootDrops.push({
      id: `loot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      rarity,
      iconColor: colorNum,
      goldValue: goldVal,
      shardValue: shardVal,
      lightValue: lightVal,
      stoneValue: stoneVal,
      gearItem,
      x,
      y,
      z: 18,
      vx: (Math.random() - 0.5) * 140,
      vz: 210 + Math.random() * 90,
      age: 0,
      container,
    });
    return droppedGearRarity;
  }

  private collectLoot(l: LootDropEntity) {
    l.container.destroy({ children: true });
    this.sessionGold += l.goldValue * (this.blessingRemainingSec > 0 ? DAYLIGHT_BLESSING_MULT : 1);
    this.sessionShards += l.shardValue;
    this.sessionLight += l.lightValue;
    this.sessionStones += l.stoneValue;
    if (!l.gearItem) return;
    if (l.gearItem.rarity === 'epic') this.bossEpicPityCount = 0;
    if (this.bagCount < this.bagMax) {
      this.sessionDroppedItems.push(l.gearItem);
      this.bagCount += 1;
      return;
    }
    // Bag full -> auto-dismantle into gold + enhance stone!
    const conv = dismantleItems([l.gearItem]);
    this.sessionGold += conv.gold;
    this.sessionStones += conv.stones;
  }

  private spawnCrescentSmear(x: number, y: number, radius: number, innerColor: number, outerColor: number, facing = this.pFacing) {
    const g = new PIXI.Graphics();
    g.arc(0, 0, radius, -1.15, 0.95).stroke({ color: outerColor, width: 16, alpha: 0.55 });
    g.arc(0, 0, radius * 0.92, -1.0, 0.85).stroke({ color: innerColor, width: 9, alpha: 0.95 });
    g.position.set(x, y);
    g.scale.x = facing;
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: facing * 65, vy: 0, rotSpeed: facing * 2.2, life: 0.18, maxLife: 0.18 });
  }

  private spawnDashAfterimage(x: number, y: number) {
    const g = new PIXI.Graphics();
    g.roundRect(-18, -95, 36, 90, 10).fill({ color: 0x7cc6fe, alpha: 0.45 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: 0, vy: 0, rotSpeed: 0, life: 0.25, maxLife: 0.25 });
  }

  private spawnRingVfx(x: number, y: number, radius: number, color: number) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, radius).fill({ color, alpha: 0.25 }).stroke({ color, width: 4.5, alpha: 0.95 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: 0, vy: 0, rotSpeed: 0, life: 0.32, maxLife: 0.32 });
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, damage: number, color: number) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, 12).fill({ color, alpha: 0.95 }).stroke({ color: 0xffffff, width: 2.5 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx, vy, rotSpeed: 0, life: 0.9, maxLife: 0.9, damage, radius: 34, hitIds: new Set() });
  }

  private spawnSparkBurst(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const g = new PIXI.Graphics();
      const size = 3 + Math.random() * 4;
      g.rect(-size / 2, -size / 2, size, size).fill(color);
      g.position.set(x, y);
      this.vfxLayer.addChild(g);
      const angle = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        g,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        gravity: 460,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, str: string, color: string) {
    const text = new PIXI.Text({
      text: str,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: str.startsWith('CRIT') ? 21 : 17,
        fontWeight: '900',
        fill: color,
        stroke: { color: '#181622', width: 4 },
      },
    });
    text.anchor.set(0.5);
    text.position.set(x, y);
    text.label = COMBAT_UI;
    this.vfxLayer.addChild(text);
    this.floatingTexts.push({ text, vy: -58, life: 0.78, maxLife: 0.78 });
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.inputLocked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const code = e.code;
    this.keys.add(code);
    if (e.repeat) return;
    const skillSlot = skillSlotForCode(code);
    if (skillSlot !== null) this.triggerSkill(skillSlot);
    else if (COMBAT_KEYS.POTION_CODES.includes(code as (typeof COMBAT_KEYS.POTION_CODES)[number])) this.triggerPotion();
    else if (COMBAT_KEYS.MP_POTION_CODES.includes(code as (typeof COMBAT_KEYS.MP_POTION_CODES)[number])) this.triggerMpPotion();
    else if (code === COMBAT_KEYS.BASIC_ATTACK_CODE) this.triggerBasicAttack();
    else if (COMBAT_KEYS.DASH_CODES.includes(code as (typeof COMBAT_KEYS.DASH_CODES)[number])) {
      e.preventDefault();
      this.triggerDash();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private update(ticker: PIXI.Ticker) {
    if (this.mealExpiry && Date.now() >= this.mealExpiry) {
      this.mealExpiry = 0;
      const base = computeCharacterStats(this.profile, { includeBuff: false });
      this.atk = base.atk;
      this.critBonus = base.critBonus;
      this.maxHp = base.maxHp;
      this.potionCtl.setMaxHp(this.maxHp);
      this.hp = Math.min(this.hp, this.maxHp);
    }
    // A party's dungeon goes on, whatever window is open here.
    const shared = this.world instanceof SharedWorld ? this.world : null;
    if ((this.paused || this.inputLocked) && !shared) return;
    const rawDt = Math.min(0.05, ticker.deltaMS / 1000);
    this.applyCombatUiVisibility();
    this.shaderTime += rawDt;
    this.atmosphere?.setTime(this.shaderTime);

    // Hit-stop freeze frame for juicy impact!
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    const dt = rawDt * this.world.speed;
    this.elapsedSec += dt;
    if (this.blessingRemainingSec > 0) {
      // Consume Daylight Blessing in real-world seconds (independent of 2x combat speed)
      const consume = Math.min(this.blessingRemainingSec, rawDt);
      this.blessingRemainingSec -= consume;
      this.blessingUsedSec += consume;
    }

    this.basicAtkCd = Math.max(0, this.basicAtkCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt);
    this.shakeCooldown = Math.max(0, this.shakeCooldown - rawDt);
    if (this.comboTimer > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.recentLootTimer > 0) {
      this.recentLootTimer -= rawDt;
      if (this.recentLootTimer <= 0) this.recentLoot = null;
    }
    this.updateCutIns(rawDt);
    if (this.lastSpeakerTimer > 0) {
      this.lastSpeakerTimer -= rawDt;
      if (this.lastSpeakerTimer <= 0) this.lastSpeakerSlot = null;
    }
    for (const slotKey of Object.keys(this.partyBubbles)) {
      const idx = Number(slotKey);
      this.partyBubbles[idx].timer -= rawDt;
      if (this.partyBubbles[idx].timer <= 0) delete this.partyBubbles[idx];
    }
    const talkers = this.companions.filter((c) => c.lines.length > 0);
    if (talkers.length > 0) {
      this.banterTimer -= rawDt;
      if (this.banterTimer <= 0) {
        this.banterTimer = 9 + Math.random() * 6;
        const speaker = talkers[Math.floor(Math.random() * talkers.length)];
        const line = speaker.lines[Math.floor(Math.random() * speaker.lines.length)];
        this.sendPartyChat(line, speaker.slot);
      }
    }
    this.skillTimers.tick(dt, this.elapsedSec);

    const step = this.status === 'fighting' && !this.isHeld ? this.updatePlayer(dt) : { moving: false, walk: 0 };
    if (this.status === 'fighting' || shared) {
      this.updateWorld(dt, rawDt, step.walk);
      this.drawPlayer(dt, step.moving);
      for (const ally of this.companions) this.updateCompanion(ally, dt);
      if (shared) this.updateMates(shared, dt);
      this.drawEnemies(dt);
    }
    if (shared) this.keepInTouch(shared, rawDt, step.moving);

    // Update Physical Bouncing Loot Drops + Magnetic Pickup!
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const l = this.lootDrops[i];
      l.age += dt;
      if (l.z > 0 || l.vz > 0) {
        l.x += l.vx * dt;
        l.z += l.vz * dt;
        l.vz -= 680 * dt;
        if (l.z <= 0) {
          l.z = 0;
          l.vz = Math.abs(l.vz) > 90 ? Math.abs(l.vz) * 0.38 : 0;
          l.vx *= 0.45;
        }
      }
      // Magnetic vacuum into player after 0.65s!
      if (l.age > 0.65) {
        const mdx = this.px - l.x;
        const mdy = this.py - 30 - (l.y - l.z);
        const dist = Math.hypot(mdx, mdy);
        l.x += (mdx / Math.max(1, dist)) * 520 * dt;
        l.y += (mdy / Math.max(1, dist)) * 520 * dt;
        if (dist < 34) {
          this.collectLoot(l);
          this.recentLoot = {
            id: l.id,
            name: l.name,
            rarity: l.rarity,
            iconColor: '#' + l.iconColor.toString(16).padStart(6, '0'),
          };
          this.recentLootTimer = 2.4;
          audioManager.playCoin();
          this.lootDrops.splice(i, 1);
          continue;
        }
      }
      l.container.position.set(l.x, l.y - l.z);
    }

    // Update VFX & Projectiles
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      v.g.x += v.vx * dt;
      v.g.y += v.vy * dt;
      v.g.rotation += v.rotSpeed * dt;
      v.g.alpha = Math.max(0, v.life / v.maxLife);

      if (v.damage && v.radius && v.hitIds) {
        for (const en of this.world.enemies) {
          if (v.hitIds.has(en.id)) continue;
          if (Math.hypot(en.x - v.g.x, en.y - 42 - v.g.y) <= v.radius + (en.isBoss ? 24 : 12)) {
            v.hitIds.add(en.id);
            this.damageEnemy(en, v.damage, false);
          }
        }
      }

      if (v.life <= 0) {
        this.vfxLayer.removeChild(v.g);
        v.g.destroy();
        this.vfxList.splice(i, 1);
      }
    }

    // Update Hit Spark Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.g.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.vfxLayer.removeChild(p.g);
        p.g.destroy();
        this.particles.splice(i, 1);
      }
    }

    // Update Floating Texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.text.y += ft.vy * dt;
      ft.text.alpha = Math.max(0, ft.life / ft.maxLife);
      if (ft.life <= 0) {
        this.vfxLayer.removeChild(ft.text);
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }

    this.entityLayer.sortableChildren = true;

    // Fit Arena cleanly in clamped stage viewport (preserve aspect ratio, never stretch or clip!)
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    // Upright phones: fitting the whole arena would leave a thin strip, so zoom in and follow the player.
    const portrait = sw < sh;
    const scale = Math.min(sw / (portrait ? PORTRAIT_VIEW_W : ARENA_W), sh / 620);
    // Look a little ahead of the player, where the mobs are, without leaving the arena
    const camX = portrait
      ? Math.max(sw - ARENA_W * scale, Math.min(0, sw / 2 - (this.px + 90) * scale))
      : (sw - ARENA_W * scale) / 2;
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    this.worldLayer.scale.set(scale);
    this.worldLayer.position.set(
      camX + shakeX,
      (sh - 620 * scale) / 2 + shakeY,
    );

    this.hudEmitTimer += rawDt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  /** The player's own character: potions, AUTO, skills, walking. `walk`: how far it pushes the road on. */
  private updatePlayer(dt: number): { moving: boolean; walk: number } {
    this.mp = Math.min(this.maxMp, this.mp + dt * MP_REGEN_PER_SEC);
    this.potionCtl.tick(dt);

    // Manual input check
    let dx = this.virtualDir.x;
    let dy = this.virtualDir.y;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)) dx -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)) dx += 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)) dy -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)) dy += 1;
    const hasManualInput = dx !== 0 || dy !== 0;
    const { advancing } = this.world;

    const channeling = this.skillRt.isChanneling();
    if (this.autoHunt && !hasManualInput && !channeling) ({ dx, dy } = this.autoHuntMove());
    // Rooted while channeling (연환 검무)
    if (channeling || (dx === 0 && dy === 0)) return { moving: false, walk: 0 };

    const len = Math.hypot(dx, dy);
    const speed = 250;
    const nextX = this.px + (dx / len) * speed * dt;
    let walk = 0;
    if (!this.autoHunt && advancing && nextX > 680 && this.world instanceof DungeonWorld) {
      // Walking right by hand pushes the road on when nobody else is on it.
      walk = nextX - 680;
      this.px = 680;
    } else {
      this.px = Math.max(70, Math.min(ARENA_W - 80, nextX));
    }
    this.py = Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, this.py + (dy / len) * (speed * 0.78) * dt));
    if (dx !== 0 && (hasManualInput || !advancing)) this.pFacing = dx > 0 ? 1 : -1;
    return { moving: true, walk };
  }

  /** Clean, decisive AUTO-HUNT AI (no kiting/evasion jitter): acts now and returns where to walk. */
  private autoHuntMove(): { dx: number; dy: number } {
    const { enemies, advancing } = this.world;
    // 1. Auto-potion (HP / MP) at the player's configured thresholds
    for (const r of this.potionCtl.autoUse(this.hp, this.mp)) this.applyPotionResult(r);

    if (advancing) {
      // 2. Advancing phase: jog smoothly back to the own place while the road brings the next wave in
      this.pFacing = 1;
      const homeX = HOME.x + FORMATION[this.seat].x;
      const homeY = HOME.y + FORMATION[this.seat].y;
      return {
        dx: this.px < homeX - 20 ? 0.75 : this.px > homeX + 20 ? -0.85 : 0,
        dy: Math.abs(this.py - homeY) > 14 ? Math.sign(homeY - this.py) * 0.5 : 0,
      };
    }

    // 3. Engaged combat: approach nearest enemy directly and attack without hesitation
    const distanceTo = (e: WorldEnemy) => Math.hypot(e.x - this.px, e.y - this.py);
    const nearest = enemies.reduce((best, e) => (distanceTo(e) < distanceTo(best) ? e : best));
    const ctx: AutoSkillContext = {
      mp: this.mp,
      maxMp: this.maxMp,
      hpRatio: this.hp / Math.max(1, this.maxHp),
      cooldowns: this.skillTimers.cooldowns,
      readyAt: this.skillTimers.readyAt,
      enemiesInRange: (range: number) => enemies.filter((e) => distanceTo(e) <= range).length,
      incomingHitSec: this.incomingHitSec(),
    };
    // Ranged stand-off, but step in while a short-reach `enemiesNear` skill is ready (docs/13 §12).
    const standoff = isRangedClass(this.profile.classId) ? AUTO_STANDOFF_RANGED : AUTO_STANDOFF_MELEE;
    const engage = autoEngageDistance(this.skillSlots, ctx, {
      standoff,
      aliveEnemies: enemies.length,
      clusterSpan: (count) => {
        if (count <= 1) return 0;
        const d = enemies.map((e) => Math.hypot(e.x - nearest.x, e.y - nearest.y)).sort((a, b) => a - b);
        return d[Math.min(count, d.length) - 1] ?? 0;
      },
    });
    const desiredDist = this.engageGate.filter(this.elapsedSec, engage) ?? standoff;
    const ddx = nearest.x - this.px;
    const ddy = nearest.y - this.py;
    this.pFacing = ddx >= 0 ? 1 : -1;

    const approaching = Math.abs(ddx) > desiredDist || Math.abs(ddy) > 36;
    // Still approaching: only survival skills (evade / counter / emergency heal) may fire.
    if (approaching) ctx.survivalOnly = true;
    // Auto skill cycle (docs/13 §5): ultimate → survival → rotation by priority / longest idle.
    const slot = pickAutoSkill(this.skillSlots, ctx);
    if (slot !== null) this.triggerSkill(slot, false);
    else if (!approaching) this.triggerBasicAttack(false);
    // After a dodge or heal, don't walk back into the wind-up on the same frame.
    if (!approaching || slot !== null) return { dx: 0, dy: 0 };
    return { dx: Math.abs(ddx) > desiredDist ? Math.sign(ddx) : 0, dy: Math.abs(ddy) > 26 ? Math.sign(ddy) : 0 };
  }

  /** Enemies, road and cycle move on; everything lying on the road moves with it. */
  private updateWorld(dt: number, rawDt: number, walk: number) {
    const { world } = this;
    const events = world instanceof SharedWorld ? world.step(rawDt) : world.step(dt, [{ x: this.px, y: this.py }], walk);
    const shift = world.scrollX - this.shownScrollX;
    this.shownScrollX = world.scrollX;
    this.roadMoves = shift > 0.2;
    if (shift !== 0) {
      const mirrorLoopW = ARENA_W * 2;
      this.bgFarLayer.x = -((world.scrollX * 0.2) % mirrorLoopW);
      this.bgMidLayer.x = -(world.scrollX % this.midLoopW);
      this.roadLayer.x = -(world.scrollX % mirrorLoopW);
      this.fgLayer.x = -(world.scrollX % ARENA_W);
      for (const l of this.lootDrops) l.x -= shift;
      for (const v of this.vfxList) v.g.x -= shift;
      for (const p of this.particles) p.g.x -= shift;
      this.skillRt.shiftX(-shift);
      for (const m of this.mates) m.effects.shiftX(-shift);
    }
    this.handleWorldEvents(events);
    if (this.status !== 'fighting' || this.isHeld) return;
    // Skill runtime: ground zones (heal / fire / sanctuary), channel hits, counter window
    this.skillRt.tick(dt, this.skillHost);
    this.skillRt.drawZones(this.zoneLayer);
  }

  private drawPlayer(dt: number, walking: boolean) {
    const moving = this.status === 'fighting' && (walking || this.roadMoves);
    this.animTimer += dt * (moving ? 10 : 3);
    this.frame = Math.floor(this.animTimer);
    if (this.attackAnimTimer > 0) this.playerSprite.texture = this.playerTextures[`attack_${this.frame % 2}`];
    else if (moving) this.playerSprite.texture = this.playerTextures[`walk_${this.frame % 4}`];
    else this.playerSprite.texture = this.playerTextures[`idle_${this.frame % 2}`];
    this.playerSprite.scale.x = 1.65 * this.pFacing;
    this.playerSprite.alpha = this.invulnTimer > 0 || this.status !== 'fighting' ? 0.55 : 1;
    // Overhead Red HP bar + Blue MP bar (MP bar ONLY on self character!)
    drawOverheadBars(this.playerBarsG, -152, this.hp / Math.max(1, this.maxHp), this.mp / Math.max(1, this.maxMp), 56);
    this.playerContainer.position.set(this.px, this.py);
    this.playerContainer.zIndex = Math.round(this.py);
  }

  /** AI companion (P2..P4): jogs in formation and fights alongside the player. */
  private updateCompanion(ally: CompanionEntity, dt: number) {
    const { enemies, advancing } = this.world;
    ally.atkCd = Math.max(0, ally.atkCd - dt);
    ally.skillCd = Math.max(0, ally.skillCd - dt);
    ally.ultCd = Math.max(0, ally.ultCd - dt);
    ally.healCd = Math.max(0, ally.healCd - dt);

    let allyMoving = advancing;
    if (advancing) {
      // Jog in clean formation around P1 during advancing scroll
      const tx = Math.max(85, Math.min(ARENA_W - 100, this.px + FORMATION[ally.slot].x));
      const ty = Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, this.py + FORMATION[ally.slot].y));
      ally.x += (tx - ally.x) * Math.min(1, dt * 6);
      ally.y += (ty - ally.y) * Math.min(1, dt * 6);
      ally.facing = 1;
    } else {
      const distanceTo = (e: WorldEnemy) => Math.hypot(e.x - ally.x, e.y - ally.y);
      const target = enemies.reduce((best, e) => (distanceTo(e) < distanceTo(best) ? e : best));
      const isRanged = isRangedClass(ally.classId);
      const range = isRanged ? 245 : 98;
      const adx = target.x - ally.x;
      const ady = target.y - ally.y;
      ally.facing = adx >= 0 ? 1 : -1;

      if (Math.abs(adx) > range || Math.abs(ady) > 38) {
        const len = Math.hypot(adx, ady) || 1;
        ally.x = Math.max(70, Math.min(ARENA_W - 80, ally.x + (adx / len) * 215 * dt));
        ally.y = Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, ally.y + (ady / len) * 165 * dt));
        allyMoving = true;
      } else if (ally.ultCd <= 0 && !this.activeCutIn) {
        const ult = getUltimateSkill(ally.classId);
        // Distinct cooldown per class + slot stagger so 4P ultimates don't collide
        ally.ultCd = Math.max(12, ult.cooldownSec + ally.slot * 2.2);
        ally.atkCd = 0.65;
        ally.attackAnimTimer = 0.36;
        const colorNum = parseInt(ult.color.replace('#', ''), 16);
        this.showCutIn({ slot: ally.slot, isSelf: false, speakerName: ally.nickname, skillName: ult.name, cutInUrl: SEAT_ART[ally.slot].cutIn }, ult);
        const ultDmg = Math.round(this.atk * ult.powerMultiplier * 0.85);
        if (ult.kind === 'heal' || ult.kind === 'shield') {
          const heal = Math.round(this.maxHp * 0.28);
          this.hp = Math.min(this.maxHp, this.hp + heal);
          this.spawnFloatingText(this.px, this.py - 115, `+${heal} HP (${ally.nickname})`, '#4ADE80');
          this.spawnRingVfx(this.px, this.py - 28, 105, colorNum);
          this.hitEnemiesInRadius(target.x, target.y, ult.range, Math.round(this.atk * 1.6), true);
        } else {
          const cx = ally.x + ally.facing * 95;
          this.spawnRingVfx(cx, ally.y - 24, ult.range * 0.78, colorNum);
          this.spawnSparkBurst(cx, ally.y - 36, colorNum, 14);
          this.hitEnemiesInRadius(cx, ally.y, ult.range, ultDmg, true);
        }
      } else if (ally.skillCd <= 0) {
        const sk = getPrimarySkill(ally.classId);
        ally.skillCd = Math.max(4.5, sk.cooldownSec + ally.slot * 0.9);
        ally.atkCd = 0.52;
        ally.attackAnimTimer = 0.3;
        const colorNum = parseInt(sk.color.replace('#', ''), 16);
        const skDmg = Math.round(this.atk * sk.powerMultiplier * 0.8);
        if (isRanged) {
          this.spawnProjectile(ally.x + ally.facing * 26, ally.y - 50, ally.facing * 650, 0, skDmg, colorNum);
          this.spawnRingVfx(ally.x + ally.facing * 24, ally.y - 44, 46, colorNum);
        } else {
          const cx = ally.x + ally.facing * 64;
          this.spawnCrescentSmear(cx, ally.y - 46, 104, 0xffffff, colorNum, ally.facing);
          this.hitEnemiesInRadius(cx, ally.y, sk.range, skDmg, false);
        }
      } else if (ally.classId === 'healer' && ally.healCd <= 0 && ally.atkCd <= 0 && this.hp < this.maxHp * COMPANION_HEAL.hpBelow) {
        // Dedicated heal on its own cooldown (docs/11 §16) — no longer replaces every basic attack
        ally.healCd = COMPANION_HEAL.cooldownSec;
        ally.atkCd = isRanged ? 0.72 : 0.56;
        ally.attackAnimTimer = 0.24;
        const heal = Math.round(this.maxHp * COMPANION_HEAL.pct);
        this.hp = Math.min(this.maxHp, this.hp + heal);
        this.spawnFloatingText(this.px, this.py - 115, `+${heal} HP (${ally.nickname})`, '#4ADE80');
        this.spawnRingVfx(this.px, this.py - 28, 72, 0x4ade80);
      } else if (ally.atkCd <= 0) {
        ally.atkCd = isRanged ? 0.72 : 0.56;
        ally.attackAnimTimer = 0.24;
        const dmg = Math.round(this.atk * 0.78);
        if (isRanged) {
          const col = ally.classId === 'mage' ? 0xc084fc : 0x38bdf8;
          this.spawnProjectile(ally.x + ally.facing * 24, ally.y - 46, ally.facing * 600, 0, dmg, col);
        } else {
          this.spawnCrescentSmear(ally.x + ally.facing * 44, ally.y - 44, 72, 0xe0f2fe, 0x38bdf8, ally.facing);
          this.hitEnemiesInRadius(ally.x + ally.facing * 52, ally.y, 95, dmg, false);
        }
      }
    }
    this.drawAvatar(ally, dt, allyMoving, ally.hp / Math.max(1, ally.maxHp));
  }

  /** The other players, where the server last saw them. */
  private updateMates(shared: SharedWorld, dt: number) {
    for (const mate of this.mates) {
      const seen = shared.seats.find((s) => s.seat === mate.member.seat);
      if (seen) {
        mate.x = seen.x;
        mate.y = seen.y;
        mate.facing = seen.facing;
        mate.hp = seen.hp;
        mate.state = seen.state;
      }
      const isFighting = mate.state === 'fighting';
      mate.container.alpha = isFighting ? 1 : 0.5;
      mate.stateTag.text = mate.state === 'down' ? '쓰러짐' : mate.state === 'away' ? '자리 비움' : '';
      mate.effects.tick(dt, mate.effectsHost);
      mate.effects.drawZones(mate.zoneG);
      this.drawAvatar(mate, dt, isFighting && (!!seen?.moving || this.roadMoves), mate.hp);
    }
  }

  private keepInTouch(shared: SharedWorld, rawDt: number, moving: boolean) {
    this.tellTimer -= rawDt;
    if (this.tellTimer <= 0) {
      this.tellTimer = PARTY_SEND_MS / 1000;
      shared.tell({
        x: this.px,
        y: this.py,
        facing: this.pFacing,
        moving,
        hp: this.hp / Math.max(1, this.maxHp),
        down: this.status !== 'fighting',
      });
    }
    if (shared.silentSec > LOST_SEC) this.party?.onLost();
  }

  private drawEnemies(dt: number) {
    const { enemies } = this.world;
    for (const [id, view] of this.enemyViews) {
      if (enemies.some((e) => e.id === id)) continue;
      view.container.destroy({ children: true });
      this.enemyViews.delete(id);
    }
    this.telegraphLayer.clear();
    for (const en of enemies) {
      let view = this.enemyViews.get(en.id);
      if (!view) this.enemyViews.set(en.id, (view = this.createEnemyView(en)));

      if (view.squashTimer > 0) {
        view.squashTimer -= dt;
        view.bodyG.scale.set(en.facing * 1.18, 0.84);
      } else {
        view.bodyG.scale.set(en.facing, 1);
      }
      if (view.hurtFlash > 0) {
        view.hurtFlash -= dt;
        if (view.hurtFlash <= 0 && !view.sprite) this.drawEnemySprite(view.bodyG, view.kind, false);
      }
      if (view.sprite && view.hurtFlash <= 0) view.sprite.tint = en.frozen ? 0xa5f3fc : 0xffffff;

      // Chunky pixel HP bar above enemy
      const bw = en.isBoss ? 86 : 44;
      const by = en.isBoss ? -136 : view.kind.startsWith('slime') ? -40 : -76;
      view.hpBar.clear();
      view.hpBar.rect(-bw / 2 - 1, by - 1, bw + 2, 7).fill(0x181622);
      view.hpBar.rect(-bw / 2, by, bw * (en.hp / en.maxHp), 5).fill(en.isBoss ? 0xf59e0b : 0xef4444);

      if (en.telegraph) {
        const { x, y, radius, left } = en.telegraph;
        const progress = 1 - left / telegraphSec(en);
        this.telegraphLayer
          .ellipse(x, y, radius, radius * 0.52)
          .fill({ color: 0xf97316, alpha: 0.18 + progress * 0.25 })
          .stroke({ color: 0xfb923c, width: 2.5, alpha: 0.95 });
      }
      view.container.position.set(en.x, en.y - en.lift);
      view.container.zIndex = Math.round(en.y);
    }
  }

  private emitHud() {
    const { world, partySize } = this;
    const boss = world.enemies.find((e) => e.isBoss);
    this.onHudUpdate({
      zoneId: this.zone.id,
      zoneIndex: this.zone.index,
      zoneName: this.zone.name,
      zoneTimeTag: this.zone.timeTag,
      recommendedRange: `Lv.${this.zone.minLevel}~${this.zone.maxLevel}`,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.maxMp,
      stage: world.stage,
      bossCountdown: world.bossCountdown,
      elapsedSec: Math.floor(this.elapsedSec),
      bagCount: this.bagCount,
      bagMax: this.bagMax,
      sessionKills: this.sessionKills,
      sessionGold: this.settledSessionGold(),
      sessionExp: this.sessionExp,
      sessionLight: this.sessionLight,
      sessionShards: this.sessionShards,
      sessionStones: this.sessionStones,
      comboCount: this.comboCount,
      bossDefeatedCount: this.bossDefeatedCount,
      autoHunt: this.autoHunt,
      speedMult: world.speed,
      paused: this.paused,
      recentLoot: this.recentLoot,
      bossName: boss ? this.zone.boss.name : null,
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase: boss?.enraged ? 2 : 1,
      cooldowns: [...this.skillTimers.cooldowns],
      skillIds: this.skillSlots.map((s) => s?.id ?? null),
      dashCooldown: this.dashCd,
      shieldActive: this.shieldTimer > 0,
      hpPotions: this.potionCtl.getCount('hp'),
      mpPotions: this.potionCtl.getCount('mp'),
      hpPotionCd: this.potionCtl.getCooldown('hp'),
      mpPotionCd: this.potionCtl.getCooldown('mp'),
      potionCdMax: POTION_COOLDOWN_SEC,
      autoBuyOn: this.autoBuyOn,
      potionGoldSpent: this.potionGoldSpent,
      status: this.status,
      partySize,
      matched: this.mates.length > 0,
      expBonusPct: PARTY_EXP_BONUS[world.size],
      reconnecting: world instanceof SharedWorld && world.silentSec > SILENT_SEC,
      blessingActive: this.blessingRemainingSec > 0,
      blessingRemainingSec: Math.ceil(this.blessingRemainingSec),
      partyMembers: [
        {
          slot: this.seat,
          id: this.profile.id,
          nickname: this.profile.nickname,
          classId: this.profile.classId,
          hp: Math.round(this.hp),
          maxHp: this.maxHp,
          ...this.artOf({}, this.seat),
          isSelf: true,
          bubbleText: this.partyBubbles[this.seat]?.text ?? null,
        },
        ...this.companions.map((c) => ({
          slot: c.slot,
          id: c.id,
          nickname: c.nickname,
          classId: c.classId,
          hp: c.hp,
          maxHp: c.maxHp,
          ...this.artOf({}, c.slot),
          isSelf: false,
          bubbleText: this.partyBubbles[c.slot]?.text ?? null,
        })),
        ...this.mates.map(({ member, hp }) => ({
          slot: member.seat,
          id: member.id,
          nickname: member.nickname,
          classId: member.classId,
          hp: Math.round(hp * 100),
          maxHp: 100,
          ...this.artOf(member.art, member.seat),
          isSelf: false,
          bubbleText: this.partyBubbles[member.seat]?.text ?? null,
        })),
      ].sort((a, b) => a.slot - b.slot),
      activeCutIn: this.activeCutIn,
      lastSpeakerSlot: this.lastSpeakerSlot,
    });
  }

  public destroy() {
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.app.ticker.remove(this.update, this);
    Object.values(this.playerTextures).forEach((t) => t.destroy(true));
    this.clearCompanions();
    for (const mate of this.mates.splice(0)) this.removeMate(mate);
    this.enemyTexCache.clear();
    this.root.destroy({ children: true });
    // Unload zone-specific background/prop PNGs from global PIXI.Assets cache to keep mobile memory low
    for (const url of this.loadedZoneAssetUrls) {
      void PIXI.Assets.unload(url).catch(() => {});
    }
    this.loadedZoneAssetUrls.clear();
  }
}
