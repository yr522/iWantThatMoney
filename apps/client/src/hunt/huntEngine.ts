import type {
  AutoKillSummary,
  CharacterProfile,
  ClassSkillDef,
  CombatWorld,
  DungeonZoneDef,
  DungeonZoneId,
  EquipmentItem,
  HuntGain,
  HuntClock,
  HuntGainResult,
  OwedKill,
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
  ZoneKillRewards,
} from '@moratorium/shared';
import {
  ARENA_W,
  AUTO_STANDOFF_MELEE,
  AUTO_STANDOFF_RANGED,
  AutoEngageGate,
  BAG_MAX_SLOTS,
  BASE_CRIT_DAMAGE_MULT,
  BOSS_EPIC_PITY_THRESHOLD,
  BOSS_LOOT_ORBS,
  BOSS_LOOT_POOL_START,
  COMPANION_HEAL,
  DAYLIGHT_BLESSING_MULT,
  DUNGEON_ZONES,
  DungeonWorld,
  GEAR_ORB_GOLD_WEIGHT,
  LOOT_ORB_TABLE,
  MAX_HUNT_DURATION_MS,
  MOB_LOOT_ORB_CHANCE,
  MOB_LOOT_POOL_SIZE,
  MP_REGEN_PER_SEC,
  PARTY_EXP_BONUS,
  PARTY_SEND_MS,
  POTION_COOLDOWN_SEC,
  POTION_DEFS,
  RARITY_META,
  REVIVE_SEC,
  ROAD_BOTTOM_Y,
  ROAD_TOP_Y,
  SkillSlotTimers,
  autoEngageDistance,
  computeCharacterStats,
  computeEnemyHitDamage,
  dismantleItems,
  emptyHuntGain,
  gearOrbChance,
  getPrimarySkill,
  getRemainingDaylightBlessingSec,
  getSkillDef,
  getUltimateSkill,
  getZoneKillRewards,
  isTargetInHitbox25D,
  normalizePotionSettings,
  pickAutoSkill,
  resolveAutoLoadoutDefs,
  resolveLoadoutDefs,
  rollEquipmentDropForZone,
  trimKillSummary,
  type AutoSkillContext,
  type SkillHitbox25D,
  type SkillVfxId,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import { isCutInOn } from '../game/combatPrefs';
import { SEAT_ART, type CustomArt } from '../game/customArt';
import { PotionController } from '../game/potionController';
import { SharedWorld } from '../game/sharedWorld';
import {
  castCounterStrike,
  castSkill,
  SkillRuntime,
  type SkillHost,
  type SkillProjectileOpts,
  type SkillTarget,
  type SkillVfxEvent,
} from '../game/skillRuntime';
import type { SkillCutInData } from '../components/CombatHudShared';
import { COMPANION_PRESETS, FORMATION, HOME, type CompanionPreset } from './formation';

/** The fight goes on in steps no longer than this, so it plays the same whether or not anyone watches. */
const MAX_STEP_SEC = 1 / 30;
/** The computer slept or the browser stood still for longer than this: that time was not fought. */
const MAX_GAP_SEC = 5;
/** Without news from a party's dungeon for this long the own character waits, so nothing is spent on a fight that stands still. */
const HOLD_SEC = 1;
/** Without news for this long the HUD says so. */
const SILENT_SEC = 3;
/**
 * Connected but without news of the party this long: go on alone. Time without a connection does not count: the server
 * fights on and keeps the place, and whether the party still exists after a reconnect is told by the welcome.
 */
const LOST_SEC = 45;
/** Another player's cut-in that has to wait longer for its turn is dropped. */
const CUT_IN_WAIT_SEC = 3;
const CUT_IN_SEC = 1.65;
/** Nobody falls again in the same moment they got up. */
const REVIVE_INVULN_SEC = 2;
/** The blessing starts anew at midnight, also in the middle of a hunt. */
const BLESSING_CHECK_SEC = 20;
const DEFAULT_PARTY_SIZE = 2;

/** Body radius used by 2.5D hitboxes and lane shots. */
const BOSS_BODY_RADIUS = 36;
const MOB_BODY_RADIUS = 16;

/**
 * Whether a shot touches an enemy. 2.5D shots (`halfZ`) compare ground lanes (the caster's feet vs. the enemy's
 * feet) so the flight height never skews the depth check; legacy shots keep their centre-distance test.
 */
function projectileTouches(p: Projectile, en: WorldEnemy): boolean {
  const bodyR = en.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS;
  if (p.halfZ != null) return Math.abs(en.x - p.x) <= 28 + bodyR && Math.abs(en.y - (p.groundY ?? p.y)) <= p.halfZ + bodyR * 0.7;
  return Math.hypot(en.x - p.x, en.y - 42 - p.y) <= 34 + (en.isBoss ? 24 : 12);
}

const isRangedClass = (classId: StarterClassId): boolean => classId === 'mage' || classId === 'healer' || classId === 'archer';
const clampRoadY = (y: number) => Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, y));
const hexNumber = (hex: string) => parseInt(hex.replace('#', ''), 16);

/** A matched player. */
export interface PartyMember {
  id: string;
  seat: Seat;
  nickname: string;
  classId: StarterClassId;
  appearance: CharacterProfile['appearance'];
  art: CustomArt;
}

/** Someone who fights next to the player. */
export interface Fighter {
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  /** Seconds the attack pose still lasts. */
  attackAnim: number;
}

/** An AI ally of someone hunting alone. */
export interface Companion extends Fighter {
  preset: CompanionPreset;
  hp: number;
  maxHp: number;
  atkCd: number;
  skillCd: number;
  ultCd: number;
  /** Healers only: own heal cooldown (COMPANION_HEAL). */
  healCd: number;
}

/** A matched player as the server describes them. */
export interface Mate extends Fighter {
  member: PartyMember;
  state: SeatState;
  /** 0 to 1. */
  hp: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  life: number;
  maxLife: number;
  damage: number;
  hitIds: Set<string>;
  /** 2.5D shot: hits only enemies whose ground Y is within `halfZ` of `groundY` (and within reach along X) */
  halfZ?: number;
  /** ground Y of the lane the shot travels on (the caster's feet when it was fired) */
  groundY?: number;
  /** an overlay effect draws this shot; the plain Pixi orb is not needed */
  vfxId?: SkillVfxId;
  onHit?: (target: SkillTarget) => void;
}

/** Loot as it is shown falling to the ground. It already belongs to the player. */
export interface LootShow {
  name: string;
  rarity: 'common' | 'rare' | 'epic';
  color: string;
  x: number;
  y: number;
}

/** Whoever draws the fight. Nothing here has any effect on it, and without one the fight goes on. */
export interface HuntView {
  ring(x: number, y: number, radius: number, color: number): void;
  spark(x: number, y: number, color: number, count: number): void;
  crescent(x: number, y: number, radius: number, inner: number, outer: number, facing: 1 | -1): void;
  afterimage(x: number, y: number): void;
  text(x: number, y: number, text: string, color: string): void;
  shake(sec: number): void;
  hit(enemy: WorldEnemy, damage: number, crit: boolean, own: boolean): void;
  loot(loot: LootShow): void;
  /** Another player's skill. What it did to the enemies comes from the server. */
  mateSkill(mate: Mate, skill: ClassSkillDef): void;
  /** Overlay skill effect; true when it was drawn. */
  castVfx?(ev: SkillVfxEvent): boolean | void;
}

export interface HuntHost {
  /** The character as it is now, everything earned so far included. */
  profile: () => CharacterProfile;
  /** Gives the character what was just earned. */
  gain: (gain: HuntGain) => HuntGainResult;
  usePotion: (id: PotionId) => void;
  buyPotions: (id: PotionId, qty: number, cost: number) => void;
  /** To the server that runs a matched party's dungeon. False when there is no connection. */
  send: (message: object) => boolean;
  /** No news of the party for so long that this player goes on alone. */
  authoritative?: boolean;
  onPartyLost: () => void;
  /** The hunt reached its 12 hours and has stopped; everything earned is paid. */
  onTimeLimit?: () => void;
}

export interface HuntTotals {
  kills: number;
  bossKills: number;
  gold: number;
  exp: number;
  light: number;
  shards: number;
  stones: number;
  potionGoldSpent: number;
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

/** What the combat HUD shows. */
export interface HuntSnapshot {
  zoneIndex: number;
  zoneName: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stage: number;
  /** Real time fought. */
  elapsedSec: number;
  bagCount: number;
  bagMax: number;
  totals: HuntTotals;
  autoHunt: boolean;
  speedMult: 1 | 2;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  /** Remaining cooldown per loadout slot (index = slot, see docs/13 §2). */
  cooldowns: number[];
  /** Equipped skill id per loadout slot (null = empty). */
  skillIds: (string | null)[];
  shieldActive: boolean;
  hpPotions: number;
  mpPotions: number;
  /** remaining cooldown seconds / total (for HUD dimming) */
  hpPotionCd: number;
  mpPotionCd: number;
  potionCdMax: number;
  /** Seconds until the player gets up again; null while standing. */
  reviveIn: number | null;
  partySize: PartySize;
  /** With real players; otherwise the companions are AI. */
  matched: boolean;
  expBonusPct: number;
  blessingActive: boolean;
  blessingRemainingSec: number;
  partyMembers: DungeonPartyMemberSnapshot[];
  activeCutIn: SkillCutInData | null;
  lastSpeakerSlot: Seat | null;
  /** The connection the fight depends on is lost for now. */
  reconnecting: boolean;
}

/** What of a character decides how it fights. */
const fightingBasis = (p: CharacterProfile) =>
  [p.level, p.advancedClass, p.appearance.outfit, p.appearance.weapon, p.equippedGear, p.activeBuff, p.potionSettings, p.skillLoadout, p.autoSkillIds] as const;

/**
 * A hunt: the player's own character, AUTO, skills, potions, companions, falling and getting up, rewards. Knows neither
 * the screen nor the page, so it goes on in the plaza and behind other tabs (docs/27-background-hunt.md §3-1).
 * Enemies, road and cycle are computed here when hunting alone, by the server for a matched party.
 */
export class HuntEngine implements Fighter {
  readonly zone: DungeonZoneDef;
  readonly totals: HuntTotals = { kills: 0, bossKills: 0, gold: 0, exp: 0, light: 0, shards: 0, stones: 0, potionGoldSpent: 0 };
  world: DungeonWorld | SharedWorld;

  x: number = HOME.x;
  y: number = HOME.y;
  facing: 1 | -1 = 1;
  moving = false;
  attackAnim = 0;
  hp = 1;
  maxHp = 1;
  mp = 1;
  maxMp = 1;
  invulnTimer = 0;

  /** Real seconds fought. */
  activeSec = 0;
  /** Seconds of the fight itself: double speed counts twice, a hit-stop not at all. The screen moves by this. */
  fightSec = 0;
  /** The road moved in the last step. */
  roadMoves = false;
  autoHunt = true;
  /** Seconds until the player gets up again; null while standing. */
  reviveIn: number | null = null;

  seat: Seat = 0;
  /** Matched players still in the party. Without any, AI companions fill it up. */
  mates: Mate[] = [];
  companions: Companion[] = [];
  projectiles: Projectile[] = [];

  /** Hunting alone waits while the server can't be reached, or that time would later count as being away too. */
  offline = false;
  /** The server is there right now (welcomed). Without it, silence of the party says nothing. */
  connected = true;
  /** Seconds without news of the party while connected. */
  private quietSec = 0;
  /** The server's name for this run; null until it tells (or offline in the demo). */
  huntId: string | null = null;

  private view: HuntView | null = null;
  /** Of the 12 hours, counted by the clock that drives `advance`, sleep and pauses included. */
  private timeLeftMs = MAX_HUNT_DURATION_MS;
  private timeUp = false;
  /** Kills of this run up to here were paid from summaries of the time away. */
  private summaryPaid = 0;
  /** The run the party's dungeon belonged to. */
  private sharedHuntId: string | null = null;
  private lastAdvance: number | null = null;
  private stopped = false;
  private shownScrollX = 0;
  private atk = 30;
  private def = 10;
  private critBonus = 0;
  private critDamageMult = BASE_CRIT_DAMAGE_MULT;
  private basis: ReturnType<typeof fightingBasis> | null = null;
  private mealUntil = 0;
  private killRewards: ZoneKillRewards;
  private readonly potions: PotionController;

  private gain = emptyHuntGain();
  /** Zone 1 pays less than one gold per kill; the rest waits for the next one. */
  private goldRest = 0;
  private blessingLeft = 0;
  private blessingTimer = 0;

  private basicAtkCd = 0;
  /** Equipped skill per loadout slot (null = empty): one of the two bars the AUTO toggle switches between (docs/13 §13). */
  private skillSlots: (ClassSkillDef | null)[] = [];
  private manualSlots: (ClassSkillDef | null)[] = [];
  private autoSlots: (ClassSkillDef | null)[] = [];
  private readonly skillTimers = new SkillSlotTimers();
  /** Abandons a ranged step-in that doesn't produce its cast (docs/13 §12). */
  private readonly engageGate = new AutoEngageGate();
  /** CC / ground zones / channel / counter state (docs/13 §4). */
  readonly skillRt = new SkillRuntime({
    apply: (id, _isBoss, cc) => this.world.applyCc(id, cc),
    isStaggered: (id) => this.world.enemies.some((e) => e.id === id && e.staggered),
    tick: () => {},
  });
  readonly skillHost: SkillHost = this.createSkillHost();
  private dashCd = 0;
  private shieldTimer = 0;
  private shakeCooldown = 0;
  private hitStopTimer = 0;
  /** Where the player steers by hand; 0, 0 leaves it to AUTO. */
  private steer = { x: 0, y: 0 };
  private inputLocked = false;

  /** Until the server hears from this player again. */
  private tellTimer = 0;
  private partyLost = false;
  /** The party's dungeon this hunt was last part of; the server may still owe something from it. */
  private lastShared: SharedWorld | null = null;
  private bubbles: Partial<Record<Seat, { text: string; timer: number }>> = {};
  private lastSpeakerSlot: Seat | null = null;
  private lastSpeakerTimer = 0;
  private banterTimer = 4.5;
  private activeCutIn: SkillCutInData | null = null;
  private waitingCutIns: Array<{ cutIn: SkillCutInData; ttl: number }> = [];
  private cutInTimer = 0;
  private cutInSeq = 0;

  constructor(
    zoneId: DungeonZoneId,
    private readonly host: HuntHost,
    party?: { seat: Seat; members: PartyMember[] },
  ) {
    this.zone = DUNGEON_ZONES[zoneId];
    const profile = host.profile();
    this.killRewards = getZoneKillRewards(this.zone, profile.level);
    this.potions = new PotionController({
      level: profile.level,
      stock: () => host.profile().potionStock ?? {},
      settings: normalizePotionSettings(profile.potionSettings),
      maxHp: 1,
      maxMp: 1,
      onConsume: host.usePotion,
      onBuy: (id, qty, cost) => {
        this.totals.potionGoldSpent += cost;
        host.buyPotions(id, qty, cost);
      },
      getGold: () => host.profile().gold,
    });
    this.readCharacter();
    this.hp = this.maxHp;
    this.mp = this.maxMp;
    this.world = new DungeonWorld(this.zone, DEFAULT_PARTY_SIZE);
    if (party && (party.members.length || host.authoritative)) this.setMembers(party.seat, party.members);
    else this.rebuildCompanions();
    this.sendPartyChat('좋은 하루 보내!');
  }

  /** Someone starts or stops watching. What happened in between is not shown again. */
  setView(view: HuntView | null) {
    this.view = view;
  }

  // ---------- time ----------

  /** Fights up to `now` (any steadily growing clock in ms). Called by whichever clock runs; more often does no harm. */
  advance(now: number) {
    if (this.stopped) return;
    const gap = this.lastAdvance === null ? 0 : (now - this.lastAdvance) / 1000;
    if (this.lastAdvance !== null && gap <= 0) return;
    this.lastAdvance = now;
    // The limit counts real time, also what was not fought.
    if (gap > 0) this.timeLeftMs -= gap * 1000;
    if (this.timeLeftMs <= 0) return this.reachTimeLimit();
    if (gap <= 0 || gap > MAX_GAP_SEC) return;
    audioManager.silently(!this.view, () => {
      const steps = Math.ceil(gap / MAX_STEP_SEC - 1e-9);
      for (let i = 0; i < steps && !this.stopped; i++) this.step(gap / steps);
      this.payOut();
    });
  }

  /** The server's word on this run: its name and how long it has left (it may have begun in another tab). */
  setClock({ huntId, remainingMs }: HuntClock) {
    const clampedRemaining = Math.min(MAX_HUNT_DURATION_MS, Math.max(0, remainingMs));
    const elapsedSec = (MAX_HUNT_DURATION_MS - clampedRemaining) / 1000;
    if (huntId !== this.huntId) {
      this.summaryPaid = 0;
      this.activeSec = elapsedSec;
    } else {
      this.activeSec = Math.max(this.activeSec, elapsedSec);
    }
    // The party's dungeon began with this hunt, before the server's word on it arrived.
    if (this.lastShared && this.sharedHuntId === null) this.sharedHuntId = huntId;
    this.huntId = huntId;
    this.timeLeftMs = clampedRemaining;
  }

  /** Seconds the run has left before its 12 hours are up. */
  get remainingSec(): number {
    return Math.max(0, Math.ceil(this.timeLeftMs / 1000));
  }

  private reachTimeLimit() {
    if (this.timeUp) return;
    this.timeUp = true;
    this.stop();
    this.host.onTimeLimit?.();
  }

  /** The last kill of this run that was paid here, in the server's numbering. */
  get paidKillN(): number {
    const shared = this.sharedHuntId === this.huntId ? (this.lastShared?.paidN ?? 0) : 0;
    return Math.max(this.summaryPaid, shared);
  }

  /**
   * Pays the kills the server made for this player while they were away, each rolled for its loot like any other
   * kill, in one go and without showing it. Kills of this run already paid here are skipped. Returns the number of
   * the last kill it covers, to tell the server.
   */
  applyKillSummary(summary: AutoKillSummary): number {
    const own = this.huntId !== null && summary.huntId === this.huntId;
    const shared = own && this.sharedHuntId === this.huntId ? this.lastShared : null;
    const left = own ? trimKillSummary(summary, Math.max(this.summaryPaid, shared?.lastKillN ?? 0)) : summary;
    if (own) {
      this.summaryPaid = Math.max(this.summaryPaid, summary.toN);
      shared?.skipTo(summary.toN);
    }
    if (!left) return summary.toN;
    const { view, blessingLeft } = this;
    // The blessing is for time fought here; it was not.
    this.view = null;
    this.blessingLeft = 0;
    try {
      audioManager.silently(true, () => {
        for (const { isBoss, size, rewardScale, count } of left.buckets) {
          for (let i = 0; i < count; i++) this.rewardKill({ x: 0, y: 0, isBoss, size, rewardScale });
        }
        this.payOut(true);
      });
    } finally {
      this.view = view;
      this.blessingLeft = blessingLeft;
    }
    return summary.toN;
  }

  /** Ends it. Everything the server already told of is still paid. */
  stop() {
    if (this.stopped) return;
    audioManager.silently(true, () => {
      this.handleEvents(this.world instanceof SharedWorld ? [] : this.world.takeEvents().filter((e) => e.type === 'kill'));
      if (this.world instanceof SharedWorld) this.world.dueKills(true).forEach((k) => this.rewardKill(k));
      this.payOut(true);
    });
    this.stopped = true;
    this.view = null;
  }

  private step(realDt: number) {
    // A party's dungeon goes on, whatever window is open here.
    const shared = this.world instanceof SharedWorld ? this.world : null;
    // Getting up again takes its time, whatever is open.
    // (1e-6 s slack: summing frame steps leaves float dust like 6e-13 s at exactly REVIVE_SEC)
    if (this.reviveIn !== null && (this.reviveIn -= realDt) <= 1e-6) this.getUp();
    if (!shared && (this.inputLocked || this.offline)) return;
    // Without news from the party's dungeon nobody fights, so it does not count either.
    if (!this.isHeld) {
      this.activeSec += realDt;
      this.useBlessing(realDt);
    }
    this.readCharacter();
    if (shared) this.keepInTouch(shared, realDt);

    // Freezes a hard hit for a moment.
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= realDt;
      return;
    }
    const dt = realDt * this.world.speed;
    this.fightSec += dt;
    this.runTimers(dt, realDt);

    const standing = this.reviveIn === null;
    const walk = standing && !this.isHeld ? this.updatePlayer(dt) : 0;
    if (!standing || this.isHeld) this.moving = false;
    if (standing || shared) this.updateWorld(dt, realDt, walk);
    else this.roadMoves = false;
    for (const ally of this.companions) {
      if (this.reviveIn === null) this.updateCompanion(ally, dt);
      else ally.moving = false;
    }
    if (shared) this.updateMates(shared);
    this.updateProjectiles(dt);
  }

  private runTimers(dt: number, realDt: number) {
    this.basicAtkCd = Math.max(0, this.basicAtkCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    for (const f of [this, ...this.companions, ...this.mates]) f.attackAnim = Math.max(0, f.attackAnim - dt);
    this.shakeCooldown = Math.max(0, this.shakeCooldown - realDt);
    this.skillTimers.tick(dt * this.skillRt.cdHasteMult(), this.fightSec);
    this.updateCutIns(realDt);
    if (this.lastSpeakerTimer > 0 && (this.lastSpeakerTimer -= realDt) <= 0) this.lastSpeakerSlot = null;
    for (const [slot, bubble] of Object.entries(this.bubbles)) {
      if ((bubble.timer -= realDt) <= 0) delete this.bubbles[Number(slot) as Seat];
    }
    if (this.companions.length && (this.banterTimer -= realDt) <= 0) {
      this.banterTimer = 9 + Math.random() * 6;
      const { slot, lines } = this.companions[Math.floor(Math.random() * this.companions.length)].preset;
      this.sendPartyChat(lines[Math.floor(Math.random() * lines.length)], slot);
    }
  }

  private get isHeld(): boolean {
    return this.world instanceof SharedWorld && this.world.silentSec > HOLD_SEC;
  }

  // ---------- the character ----------

  /** Follows the character: levels gained while hunting, a meal that wears off, and whatever else changes it. */
  private readCharacter() {
    const profile = this.host.profile();
    const now = Date.now();
    const ateUp = this.mealUntil > 0 && now >= this.mealUntil;
    const basis = fightingBasis(profile);
    if (!ateUp && this.basis?.every((v, i) => v === basis[i])) return;
    this.basis = basis;
    const mealEnd = profile.activeBuff?.expiresAt ?? 0;
    this.mealUntil = mealEnd > now ? mealEnd : 0;
    const stats = computeCharacterStats(profile, { includeBuff: true, now });
    // A higher maximum comes filled; a lower one only cuts off what is above it.
    this.hp = Math.min(stats.maxHp, this.hp + (this.hp > 0 ? Math.max(0, stats.maxHp - this.maxHp) : 0));
    this.mp = Math.min(stats.maxMp, this.mp + Math.max(0, stats.maxMp - this.maxMp));
    ({ maxHp: this.maxHp, maxMp: this.maxMp, atk: this.atk, def: this.def, critBonus: this.critBonus, critDamageMult: this.critDamageMult } = stats);
    for (const ally of this.companions) ally.hp = ally.maxHp = Math.round(this.maxHp * 0.9);
    this.killRewards = getZoneKillRewards(this.zone, profile.level);
    this.potions.configure({ level: profile.level, maxHp: this.maxHp, maxMp: this.maxMp, settings: normalizePotionSettings(profile.potionSettings) });
    this.manualSlots = resolveLoadoutDefs(profile);
    this.autoSlots = resolveAutoLoadoutDefs(profile);
    this.useSlots(this.autoHunt ? this.autoSlots : this.manualSlots);
  }

  private useSlots(next: (ClassSkillDef | null)[]) {
    this.skillTimers.rebind(this.skillSlots, next, this.fightSec);
    this.skillSlots = next;
    this.engageGate.reset();
  }

  /** Falling: everyone gets up again after the same time, alone or in a party. */
  private fall() {
    this.reviveIn = REVIVE_SEC;
    this.skillRt.clear();
    this.shieldTimer = 0;
    // Told at once: whether anyone still stands decides if the enemies stay.
    this.tellTimer = 0;
    if (this.world instanceof DungeonWorld) {
      this.world.retreat();
      this.handleEvents(this.world.takeEvents());
    }
  }

  private getUp() {
    this.reviveIn = null;
    this.hp = this.maxHp;
    this.mp = this.maxMp;
    this.invulnTimer = REVIVE_INVULN_SEC;
    this.tellTimer = 0;
    this.view?.text(this.x, this.y - 120, '부활!', '#FDE68A');
    this.view?.ring(this.x, this.y - 30, 90, 0xfde68a);
  }

  /**
   * How the server left this character after fighting for it: `hp` 0 to 1, and while down how long until getting up.
   * A fall goes on with the time that is left, neither starting over nor ending at once.
   */
  syncSelf({ hp, reviveInMs }: { hp: number; reviveInMs: number }) {
    if (this.stopped) return;
    if (reviveInMs > 0) {
      if (this.reviveIn === null) this.fall();
      this.reviveIn = Math.min(REVIVE_SEC, reviveInMs / 1000);
      this.hp = 0;
      return;
    }
    if (this.reviveIn !== null) this.getUp();
    this.hp = Math.max(1, Math.min(this.maxHp, hp * this.maxHp));
  }

  // ---------- party ----------

  get partySize(): PartySize {
    return (1 + (this.mates.length || this.companions.length)) as PartySize;
  }

  /** News from the server about the party's dungeon. */
  receiveWorld(state: PartyWorldState) {
    if (!(this.world instanceof SharedWorld)) return;
    this.world.receive(state);
    const self = this.host.authoritative && state.seats.find(seat => seat.seat === this.seat);
    if (self) this.syncSelf({ hp: self.hp, reviveInMs: self.hp <= 0 ? Math.max(100, (this.reviveIn ?? REVIVE_SEC) * 1000) : 0 });
  }

  /** Also what comes after the party or the hunt has ended: it was earned before. */
  receiveKills(kills: OwedKill[]) {
    const shared = this.lastShared;
    if (!shared) return;
    shared.receiveKills(kills);
    if (!this.stopped && shared === this.world) return;
    audioManager.silently(true, () => {
      shared.dueKills(true).forEach((k) => this.rewardKill(k));
      this.payOut(true);
    });
  }

  /** Whether kills the server owes can belong to this hunt. */
  get hadParty(): boolean {
    return this.lastShared !== null;
  }

  /** The matched players changed: someone left or came back, or their pictures arrived. */
  setMembers(seat: Seat, members: PartyMember[]) {
    if (this.stopped) return;
    const ended = !this.host.authoritative && !members.length && this.world instanceof SharedWorld ? this.world : null;
    const last = ended?.finish();
    // While the others are still known: their last heal may be among it.
    if (last) {
      this.handleEvents(last.events);
      last.kills.forEach((k) => this.rewardKill(k));
      this.payOut();
    }
    for (const gone of this.mates.filter((m) => !members.some((o) => o.id === m.member.id))) {
      this.view?.text(this.x, this.y - 170, `${gone.member.nickname} 님이 던전을 나갔어요`, '#FFFDF8');
      this.removeMate(gone);
    }
    if (members.length || this.host.authoritative) this.joinParty(seat, members);
    else if (ended) this.continueAlone(ended, last?.start);
  }

  private joinParty(seat: Seat, members: PartyMember[]) {
    if (!(this.world instanceof SharedWorld)) {
      this.world = this.lastShared = new SharedWorld(seat, this.host.send);
      this.sharedHuntId = this.huntId;
    }
    if (!this.mates.length) {
      this.companions = [];
      this.takeSeat(seat);
      this.x = HOME.x + FORMATION[seat].x;
      this.y = HOME.y + FORMATION[seat].y;
    }
    for (const member of members) {
      const mate = this.mates.find((m) => m.member.id === member.id);
      if (mate) mate.member = member;
      else {
        const place = FORMATION[member.seat];
        this.mates.push({ member, x: HOME.x + place.x, y: HOME.y + place.y, facing: 1, moving: false, attackAnim: 0, state: 'fighting', hp: 1 });
      }
    }
  }

  /** The last of the party: the enemies and the cycle stay, the AI companion comes back. */
  private continueAlone(shared: SharedWorld, start?: WorldStart) {
    const world = new DungeonWorld(this.zone, DEFAULT_PARTY_SIZE, start);
    world.scrollX = shared.scrollX;
    world.speed = shared.speed;
    this.world = world;
    this.partyLost = false;
    // Nobody stands any more.
    if (this.reviveIn !== null) world.retreat();
    this.takeSeat(0);
    this.rebuildCompanions();
  }

  private takeSeat(seat: Seat) {
    const own = this.bubbles[this.seat];
    this.bubbles = own ? { [seat]: own } : {};
    this.lastSpeakerSlot = null;
    this.activeCutIn = null;
    this.waitingCutIns = [];
    this.seat = seat;
  }

  private removeMate(mate: Mate) {
    const { seat } = mate.member;
    this.mates = this.mates.filter((m) => m !== mate);
    delete this.bubbles[seat];
    if (this.lastSpeakerSlot === seat) this.lastSpeakerSlot = null;
    if (this.activeCutIn?.slot === seat) this.activeCutIn = null;
    this.waitingCutIns = this.waitingCutIns.filter((w) => w.cutIn.slot !== seat);
  }

  memberChat(id: string, text: string) {
    const mate = this.mates.find((m) => m.member.id === id);
    if (mate) this.sendPartyChat(text, mate.member.seat);
  }

  sendPartyChat(text: string, slot: Seat = this.seat) {
    const trimmed = text.trim().slice(0, 65);
    if (!trimmed) return;
    this.bubbles[slot] = { text: trimmed, timer: 5.2 };
    this.lastSpeakerSlot = slot;
    this.lastSpeakerTimer = 2.6;
  }

  /** Testing with AI companions. */
  setPartySize(size: PartySize) {
    if (this.partySize === size || !(this.world instanceof DungeonWorld)) return;
    this.world.size = size;
    this.rebuildCompanions(size);
  }

  private rebuildCompanions(size: PartySize = DEFAULT_PARTY_SIZE) {
    this.companions = COMPANION_PRESETS.slice(0, size - 1).map((preset, i) => ({
      preset,
      x: Math.max(90, this.x + FORMATION[preset.slot].x),
      y: clampRoadY(this.y + FORMATION[preset.slot].y),
      facing: 1,
      moving: false,
      attackAnim: 0,
      hp: Math.round(this.maxHp * 0.9),
      maxHp: Math.round(this.maxHp * 0.9),
      atkCd: 0.4 + i * 0.25,
      skillCd: 2.2 + i * 1.5,
      ultCd: 5.5 + i * 4.2,
      healCd: 0,
    }));
  }

  /** The other players, where the server last saw them. */
  private updateMates(shared: SharedWorld) {
    for (const mate of this.mates) {
      const seen = shared.seats.find((s) => s.seat === mate.member.seat);
      if (!seen) continue;
      const { x, y, facing, hp, state } = seen;
      Object.assign(mate, { x, y, facing, hp, state, moving: state === 'fighting' && (seen.moving || this.roadMoves) });
    }
  }

  private keepInTouch(shared: SharedWorld, realDt: number) {
    this.tellTimer -= realDt;
    if (this.tellTimer <= 0) {
      this.tellTimer = PARTY_SEND_MS / 1000;
      const down = this.reviveIn !== null;
      shared.tell({ x: this.x, y: this.y, facing: this.facing, moving: this.moving, hp: this.hp / Math.max(1, this.maxHp), down, reviveMs: down ? this.reviveIn! * 1000 : undefined });
    }
    // Without a connection the server fights on and keeps the place; the welcome after reconnecting says whether the
    // party still exists. Only silence while connected means it is gone.
    this.quietSec = this.connected && !this.offline && shared.silentSec > HOLD_SEC ? this.quietSec + realDt : 0;
    if (this.quietSec <= LOST_SEC || this.partyLost) return;
    this.partyLost = true;
    this.host.onPartyLost();
  }

  // ---------- cut-ins ----------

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
  }

  private updateCutIns(realDt: number) {
    if (this.cutInTimer > 0 && (this.cutInTimer -= realDt) <= 0) this.activeCutIn = null;
    for (const w of this.waitingCutIns) w.ttl -= realDt;
    this.waitingCutIns = this.waitingCutIns.filter((w) => w.ttl > 0);
    if (this.activeCutIn || !this.waitingCutIns.length) return;
    this.activeCutIn = this.waitingCutIns.shift()!.cutIn;
    this.cutInTimer = CUT_IN_SEC;
  }

  /** Someone without own pictures gets the ones of their place, the same on every screen. */
  private artOf(art: CustomArt, slot: Seat) {
    return { portraitUrl: art.portrait ?? SEAT_ART[slot].portrait, cutInUrl: art.cutIn ?? SEAT_ART[slot].cutIn };
  }

  // ---------- controls ----------

  setAutoHunt(on: boolean) {
    if (this.autoHunt === on) return;
    this.autoHunt = on;
    this.useSlots(on ? this.autoSlots : this.manualSlots);
  }

  toggleSpeed() {
    this.world.setSpeed(this.world.speed === 1 ? 2 : 1);
  }

  setSteer(x: number, y: number) {
    this.steer = this.inputLocked ? { x: 0, y: 0 } : { x, y };
  }

  /** While a question is open: keys do nothing, and a fight that is only the player's own waits. */
  setInputLocked(locked: boolean) {
    this.inputLocked = locked;
    if (locked) this.steer = { x: 0, y: 0 };
  }

  /** The player goes elsewhere: from now on the character fights by itself. */
  leaveAlone() {
    this.setInputLocked(false);
    this.steer = { x: 0, y: 0 };
    this.setAutoHunt(true);
  }

  private get canAct(): boolean {
    const waits = this.offline && !(this.world instanceof SharedWorld);
    return !this.stopped && !waits && this.reviveIn === null && !this.isHeld;
  }

  triggerBasicAttack(fromUser = true) {
    if ((fromUser && this.inputLocked) || !this.canAct || this.basicAtkCd > 0 || this.skillRt.isChanneling()) return;
    this.basicAtkCd = 0.28;
    this.attackAnim = 0.22;
    if (this.world instanceof SharedWorld) this.world.attack();
    const { classId } = this.host.profile();
    this.showBasicAttack(this, classId, Math.round(this.atk * 1.05));
    if (!isRangedClass(classId)) this.hitInRadius(this.x + this.facing * 62, this.y, 108, Math.round(this.atk * 1.15), false);
  }

  private showBasicAttack({ x, y, facing }: Fighter, classId: StarterClassId, projectileDamage: number) {
    if (isRangedClass(classId)) {
      audioManager.playMagic();
      this.shoot(x + facing * 28, y - 50, facing * 620, 0, projectileDamage, 0x7cc6fe);
    } else {
      audioManager.playSlash();
      this.view?.crescent(x + facing * 52, y - 46, 86, 0xfff8dc, 0xfacc15, facing);
    }
  }

  /** Casts the skill equipped in loadout `slot` (0..4). Empty / cooling / low-MP slots are ignored. */
  triggerSkill(slot: number, fromUser = true) {
    if ((fromUser && this.inputLocked) || !this.canAct) return;
    const skill = this.skillSlots[slot];
    // Rooted while channeling (연환 검무 / 피루엣 사격): dash or reposition (발레 스텝) can break it.
    if (!skill || (this.skillRt.isChanneling() && skill.kind !== 'reposition') || !this.skillTimers.isReady(slot) || this.mp < skill.mpCost) return;
    this.mp -= skill.mpCost;
    this.skillTimers.start(slot, skill.cooldownSec);
    this.attackAnim = 0.34;
    if (skill.slotType === 'ultimate') {
      this.showCutIn({ slot: this.seat, isSelf: true, speakerName: this.host.profile().nickname, skillName: skill.name, cutInUrl: SEAT_ART[this.seat].cutIn }, skill);
    }
    if (this.world instanceof SharedWorld) this.world.cast(skill.id, this.x, this.y, this.facing);
    castSkill(skill, this.skillHost, this.skillRt);
  }

  triggerDash() {
    if (this.inputLocked || !this.canAct || this.dashCd > 0) return;
    this.skillRt.cancelChannel();
    this.dashCd = 1.5;
    this.invulnTimer = 0.45;
    this.view?.afterimage(this.x, this.y);
    this.x = Math.max(60, Math.min(ARENA_W - 60, this.x + this.facing * 135));
    audioManager.playSlash();
  }

  triggerPotion(kind: 'hp' | 'mp') {
    if (this.inputLocked || !this.canAct) return;
    this.applyPotion(this.potions.tryUse(kind, kind === 'hp' ? this.hp : this.mp, kind === 'hp' ? this.maxHp : this.maxMp));
  }

  private applyPotion(res: { kind: 'hp' | 'mp'; id: PotionId; restored: number } | null) {
    if (!res) return;
    audioManager.playHeal();
    if (res.kind === 'hp') {
      this.hp = Math.min(this.maxHp, this.hp + POTION_DEFS[res.id].amount);
      this.view?.text(this.x, this.y - 110, `+${Math.round(res.restored)} 물약!`, '#4ADE80');
      this.view?.ring(this.x, this.y - 30, 72, 0x4ade80);
    } else {
      this.mp = Math.min(this.maxMp, this.mp + POTION_DEFS[res.id].amount);
      this.view?.text(this.x, this.y - 96, `+${Math.round(res.restored)} MP`, '#60A5FA');
      this.view?.ring(this.x, this.y - 30, 64, 0x60a5fa);
    }
  }

  // ---------- damage ----------

  /** Adapter for the shared skill runtime (docs/13 §4). */
  private createSkillHost(): SkillHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const engine = this;
    const toTarget = (en: WorldEnemy): SkillTarget => ({
      id: en.id,
      x: en.x,
      y: en.y,
      isBoss: en.isBoss,
      bodyRadius: en.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS,
    });
    return {
      get atk() {
        return engine.atk;
      },
      get maxHp() {
        return engine.maxHp;
      },
      arenaW: ARENA_W,
      tuning: { dashDist: 165, dashMargin: 80, dashCrescent: 120, dashRangeMult: 0.9, burstRingMult: 0.78, meleeCrescent: 118 },
      player: () => ({ x: engine.x, y: engine.y, facing: engine.facing }),
      setPlayerX: (x) => {
        engine.x = Math.max(70, Math.min(ARENA_W - 80, x));
      },
      addInvuln: (sec) => {
        engine.invulnTimer = Math.max(engine.invulnTimer, sec);
      },
      setShield: (sec) => {
        engine.shieldTimer = sec;
      },
      healPlayer: (amount) => {
        if (amount <= 0) return;
        engine.hp = Math.min(engine.maxHp, engine.hp + amount);
        engine.view?.text(engine.x, engine.y - 112, `+${amount}`, '#4ADE80');
        if (engine.world instanceof SharedWorld && engine.host.profile().classId === 'healer') engine.world.heal(amount / engine.maxHp);
      },
      targets: () => engine.world.enemies.map(toTarget),
      // only survivors are returned: CC is never applied to a target the hit just killed
      hitInRadius: (cx, cy, r, dmg, heavy) => engine.hitInRadius(cx, cy, r, dmg, heavy).filter((e) => e.hp > 0).map(toTarget),
      hitInHitbox25D: (ox, oy, f, box, dmg, heavy) =>
        engine.hitInHitbox25D(ox, oy, f, box, dmg, heavy).filter((e) => e.hp > 0).map(toTarget),
      damageTarget: (id, dmg, heavy) => {
        const en = engine.world.enemies.find((e) => e.id === id);
        if (en) engine.damageEnemy(en, dmg, heavy);
      },
      moveTarget: (id, x, y) => engine.world.moveEnemy(id, x, y),
      spawnProjectile: (x, y, vx, vy, dmg, color, opts) => engine.shoot(x, y, vx, vy, dmg, color, opts),
      fx: {
        ring: (x, y, r, c) => engine.view?.ring(x, y, r, c),
        spark: (x, y, c, n) => engine.view?.spark(x, y, c, n),
        crescent: (x, y, r, i, o) => engine.view?.crescent(x, y, r, i, o, engine.facing),
        afterimage: () => engine.view?.afterimage(engine.x, engine.y),
        text: (x, y, s, c) => engine.view?.text(x, y, s, c),
        shake: (sec) => engine.view?.shake(sec),
        castVfx: (ev) => engine.view?.castVfx?.(ev) === true,
      },
    };
  }

  /** Stacks of the Witch's [향기] mark on an enemy (0 when none); kept for existing callers. */
  fragranceStacksOf(enemyId: string): number {
    return this.skillRt.marks.get(enemyId, 'fragrance');
  }

  /** Primary active skill mark on an enemy (red_knot or fragrance). */
  primaryMarkOf(enemyId: string) {
    return this.skillRt.primaryMarkOf(enemyId);
  }

  /** Damages every living enemy in range; returns the enemies that were hit (CC is applied by the caller). */
  private hitInRadius(cx: number, cy: number, radius: number, baseDmg: number, heavy: boolean): WorldEnemy[] {
    const hit = this.world.enemies.filter((en) => Math.hypot(en.x - cx, (en.y - cy) * 1.35) <= radius);
    for (const en of hit) this.damageEnemy(en, baseDmg, heavy);
    if (hit.length > 0 && heavy) this.hitStopTimer = 0.045; // Crisp 45ms hit-stop!
    return hit;
  }

  /** Damages every living enemy inside a 2.5D ground hitbox (body radius: boss 36, mob 16). */
  private hitInHitbox25D(ox: number, oy: number, facing: 1 | -1, box: SkillHitbox25D, baseDmg: number, heavy: boolean): WorldEnemy[] {
    const origin = { x: ox, y: oy };
    const hit = this.world.enemies.filter(
      (en) => en.hp > 0 && isTargetInHitbox25D(origin, facing, box, en, en.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS),
    );
    for (const en of hit) this.damageEnemy(en, baseDmg, heavy);
    if (hit.length > 0 && heavy) this.hitStopTimer = 0.045;
    return hit;
  }

  private damageEnemy(en: WorldEnemy, baseDmg: number, heavy: boolean) {
    const isCrit =
      this.skillRt.forceCrit ||
      Math.random() < (heavy ? 0.35 : 0.22) + this.critBonus + this.skillRt.bonusCritPct / 100;
    // Sanctuary ATK buff (player standing in zone) × stagger vulnerability (boss hit by 올려베기)
    const mods = this.skillRt.playerAtkMult(this.x, this.y) * this.skillRt.damageTakenMultOf(en.id);
    const dmg = Math.round(baseDmg * mods * (isCrit ? this.critDamageMult : 0.92 + Math.random() * 0.16));
    audioManager.playHit();
    this.view?.hit(en, dmg, isCrit, true);
    if (heavy && this.shakeCooldown <= 0) {
      this.view?.shake(0.14);
      this.shakeCooldown = 0.85;
    }
    this.world.hit(en.id, dmg, heavy, isCrit, this.x);
  }

  private shoot(x: number, y: number, vx: number, vy: number, damage: number, color: number, opts?: SkillProjectileOpts) {
    // Without damage it is only something to look at.
    if (!damage && !this.view) return;
    const life = opts?.life ?? 0.9;
    this.projectiles.push({
      x,
      y,
      vx,
      vy,
      color,
      life,
      maxLife: life,
      damage,
      hitIds: new Set(),
      ...(opts?.halfZ != null ? { halfZ: opts.halfZ, groundY: opts.groundY ?? y + 54 } : {}),
      ...(opts?.vfxId ? { vfxId: opts.vfxId } : {}),
      ...(opts?.onHit ? { onHit: opts.onHit } : {}),
    });
  }

  /** Another player's shot, only to look at. */
  shootForShow(x: number, y: number, vx: number, vy: number, color: number, opts?: Pick<SkillProjectileOpts, 'life' | 'vfxId'>) {
    this.shoot(x, y, vx, vy, 0, color, opts && { life: opts.life, vfxId: opts.vfxId });
  }

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      // 2.5D lane shots stop exactly where their life ends (no overshoot past the skill's reach on the last frame)
      const step = p.halfZ != null ? Math.min(dt, Math.max(0, p.life)) : dt;
      p.life -= dt;
      p.x += p.vx * step;
      p.y += p.vy * step;
      if (!p.damage) continue;
      for (const en of this.world.enemies) {
        if (p.hitIds.has(en.id) || !projectileTouches(p, en)) continue;
        p.hitIds.add(en.id);
        this.damageEnemy(en, p.damage, false);
        if (p.onHit && en.hp > 0) p.onHit({ id: en.id, x: en.x, y: en.y, isBoss: en.isBoss, bodyRadius: en.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS });
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  // ---------- what happens in the dungeon ----------

  /** Enemies, road and cycle move on; everything lying on the road moves with it. `walk`: how far the player pushes it. */
  private updateWorld(dt: number, realDt: number, walk: number) {
    const { world } = this;
    const events = world instanceof SharedWorld ? world.step(realDt) : world.step(dt, [this], walk);
    const shift = world.scrollX - this.shownScrollX;
    this.shownScrollX = world.scrollX;
    this.roadMoves = shift > 0.2;
    if (shift !== 0) {
      for (const p of this.projectiles) p.x -= shift;
      this.skillRt.shiftX(-shift);
    }
    this.handleEvents(events);
    if (world instanceof SharedWorld) world.dueKills().forEach((k) => this.rewardKill(k));
    // Marks of enemies that left the world (killed, cycle reset) go with them.
    if (this.skillRt.marks.size > 0) this.skillRt.marks.retain(new Set(world.enemies.filter((e) => e.hp > 0).map((e) => e.id)));
    if (this.reviveIn !== null || this.isHeld) return;
    // Ground zones (heal / fire / sanctuary), channel hits, counter window
    this.skillRt.tick(dt, this.skillHost);
  }

  private handleEvents(events: ReadonlyArray<WorldEvent | PartyEvent>) {
    for (const e of events) {
      switch (e.type) {
        case 'boss':
          audioManager.playSunsetBell();
          this.view?.text(ARENA_W * 0.55, 290, `⚠️ 보스 출현! ${this.zone.boss.name}`, '#FFE07A');
          this.view?.shake(0.28);
          break;
        case 'enraged':
          this.view?.text(e.x, e.y - 165, this.zone.isCultistZone ? '2페이즈 · 나태의 안개 전개!' : '2페이즈 · 광폭화!', '#FB7185');
          this.view?.shake(0.32);
          break;
        case 'retreat':
          if (e.boss) this.view?.text(ARENA_W * 0.55, 290, `${this.zone.boss.name} 물러남`, '#FFE07A');
          break;
        case 'strike':
          this.view?.ring(e.x, e.y, e.radius, 0xf97316);
          if (this.reviveIn === null && this.isInStrike(e)) this.takeStrike(e.atk, e.fromX);
          break;
        case 'kill':
          this.view?.spark(e.x, e.y - 40, 0xfde047, e.isBoss ? 24 : 12);
          // A party's rewards come as their own message (OwedKill).
          if (!('seats' in e)) this.rewardKill(e);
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
      if (en) this.view?.hit(en, e.damage, e.crit, false);
    } else if (e.type === 'attack') {
      mate.attackAnim = 0.22;
      this.showBasicAttack(mate, mate.member.classId, 0);
    } else if (e.type === 'cast') {
      const { member } = mate;
      const skill = getSkillDef(member.classId, e.skillId);
      if (!skill) return;
      Object.assign(mate, { x: e.x, y: e.y, facing: e.facing, attackAnim: 0.34 });
      this.view?.mateSkill(mate, skill);
      if (skill.slotType !== 'ultimate') return;
      const { cutInUrl } = this.artOf(member.art, member.seat);
      this.showCutIn({ slot: member.seat, isSelf: false, speakerName: member.nickname, skillName: skill.name, cutInUrl }, skill);
    } else if (this.reviveIn === null) this.receiveHeal(this.maxHp * e.share, mate.member.nickname, 72, 0x4ade80);
  }

  private receiveHeal(amount: number, from: string, ring: number, color: number) {
    const healed = Math.round(Math.min(this.maxHp - this.hp, amount));
    if (healed <= 0) return;
    this.hp += healed;
    this.view?.text(this.x, this.y - 115, `+${healed} HP (${from})`, '#4ADE80');
    this.view?.ring(this.x, this.y - 28, ring, color);
  }

  private isInStrike({ x, y, radius }: { x: number; y: number; radius: number }): boolean {
    return Math.hypot((this.x - x) / radius, (this.y - y) / (radius * 0.52)) <= 1;
  }

  /** Seconds until the soonest enemy wind-up that covers the player lands (null when none). */
  private incomingHitSec(): number | null {
    const coming = this.world.enemies.flatMap(({ telegraph }) => (telegraph && this.isInStrike(telegraph) ? [telegraph.left] : []));
    return coming.length ? Math.min(...coming) : null;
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
    const dmg = Math.max(1, Math.round(shielded * this.skillRt.playerDamageTakenMult(this.x, this.y)));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.55;
    this.view?.shake(0.2);
    audioManager.playHit();
    this.view?.text(this.x, this.y - 105, `-${dmg}`, '#FB7185');
    if (this.hp <= 0) this.fall();
  }

  // ---------- rewards ----------

  private useBlessing(realDt: number) {
    if (this.host.authoritative) return;
    if ((this.blessingTimer -= realDt) <= 0) this.checkBlessing();
    const used = Math.min(this.blessingLeft, realDt);
    this.blessingLeft -= used;
    this.gain.blessingSec += used;
  }

  private checkBlessing() {
    const { daylightBlessingSecUsed, daylightBlessingDate } = this.host.profile();
    this.blessingTimer = BLESSING_CHECK_SEC;
    this.blessingLeft = Math.max(0, getRemainingDaylightBlessingSec(daylightBlessingSecUsed, daylightBlessingDate) - this.gain.blessingSec);
  }

  private earnGold(amount: number) {
    this.goldRest += amount;
    // The epsilon absorbs float drift (10 × 3.4 = 33.999…).
    const whole = Math.floor(this.goldRest + 1e-6);
    this.goldRest -= whole;
    this.gain.gold += whole;
  }

  /** Everything a kill brings is decided and earned here; loot on the ground is only shown. */
  private rewardKill({ x, y, isBoss, size, rewardScale: scale }: Omit<Extract<WorldEvent, { type: 'kill' }>, 'type'>) {
    if (this.host.authoritative) return;
    const { killRewards, zone, gain } = this;
    const blessing = this.blessingLeft > 0 ? DAYLIGHT_BLESSING_MULT : 1;
    gain.exp += Math.round((isBoss ? killRewards.bossExp : killRewards.mobExp) * (1 + PARTY_EXP_BONUS[size] / 100) * blessing * scale);
    gain.kills += 1;
    this.earnGold((isBoss ? killRewards.bossGold : killRewards.mobGold) * blessing * scale);
    if (!isBoss) {
      if (Math.random() < MOB_LOOT_ORB_CHANCE) this.dropLoot(x, y, scale, blessing);
      return;
    }
    gain.bossKills += 1;
    this.view?.text(x, y - 120, `${zone.name} 사이클 완료!`, '#FFE07A');
    audioManager.playCoin();
    // Only the first orb can be gear; after enough bosses without an epic it is one for sure.
    const pity = this.epicPity;
    const forceEpic = !zone.isStarter && pity >= BOSS_EPIC_PITY_THRESHOLD - 1;
    let gotEpic = false;
    for (let i = 0; i < BOSS_LOOT_ORBS; i++) gotEpic = this.dropLoot(x, y, scale, blessing, { gear: i === 0, forceEpic: i === 0 && forceEpic }) || gotEpic;
    if (!zone.isStarter && !gotEpic) gain.epicPity = pity + 1;
  }

  private get epicPity(): number {
    return this.gain.epicPity ?? Math.max(0, Math.floor(this.host.profile().bossEpicPityCount ?? 0));
  }

  /** `boss`: from a boss, which decides what can be in it. Returns whether it was an epic. */
  private dropLoot(x: number, y: number, scale: number, blessing: number, boss?: { gear: boolean; forceEpic: boolean }): boolean {
    const { gain, zone } = this;
    const goldUnit = zone.lootGoldUnit * scale;
    const isGear = boss?.forceEpic || ((boss?.gear ?? true) && Math.random() < gearOrbChance(Boolean(boss), scale));
    if (!isGear) {
      const pool = boss ? LOOT_ORB_TABLE.slice(BOSS_LOOT_POOL_START) : LOOT_ORB_TABLE.slice(0, MOB_LOOT_POOL_SIZE);
      const orb = pool[Math.floor(Math.random() * pool.length)];
      this.earnGold(orb.goldWeight * goldUnit * blessing);
      gain.shards += orb.shards;
      gain.light += orb.light;
      gain.stones += Math.random() < 0.4 ? 1 : 0;
      this.view?.loot({ name: orb.name, rarity: orb.tier, color: orb.hex, x, y });
      return false;
    }
    const { item } = rollEquipmentDropForZone(zone.id, Boolean(boss), { forceRarity: boss?.forceEpic ? 'epic' : undefined });
    gain.light += 8;
    if (this.host.profile().autoDismantleBelowRare && (item.rarity === 'common' || item.rarity === 'uncommon')) {
      const conv = dismantleItems([item]);
      this.earnGold(conv.gold * blessing);
      gain.stones += conv.stones;
      this.view?.loot({ name: `${item.name} [분해 +${conv.gold}G]`, rarity: 'common', color: '#F2D694', x, y });
      return false;
    }
    this.earnGold(GEAR_ORB_GOLD_WEIGHT * goldUnit * blessing);
    gain.stones += boss ? 2 : 1;
    gain.items.push(item);
    if (item.rarity === 'epic') gain.epicPity = 0;
    const full = (this.host.profile().inventory?.length ?? 0) + gain.items.length > BAG_MAX_SLOTS;
    this.view?.loot({ name: full ? `${item.name} [가방 가득 · 분해]` : item.name, rarity: shownRarity(item), color: RARITY_META[item.rarity].color, x, y });
    return item.rarity === 'epic';
  }

  /** Hands over what was earned since the last time. */
  private payOut(all = false) {
    const { gain } = this;
    // The blessing alone is worth noting only now and then.
    if (!gain.kills && gain.blessingSec < BLESSING_CHECK_SEC && !(all && gain.blessingSec)) return;
    this.gain = emptyHuntGain();
    const { dismantled } = this.host.gain(gain);
    this.confirmGain(gain, dismantled);
  }

  confirmGain(gain: HuntGain, dismantled = { gold: 0, stones: 0 }) {
    const totals = this.totals;
    if (this.host.authoritative) for (const item of gain.items) {
      this.view?.loot({ name: item.name, rarity: shownRarity(item), color: RARITY_META[item.rarity].color, x: this.x, y: this.y });
    }
    totals.kills += gain.kills;
    totals.bossKills += gain.bossKills;
    totals.gold += gain.gold + dismantled.gold;
    totals.exp += gain.exp;
    totals.light += gain.light;
    totals.shards += gain.shards;
    totals.stones += gain.stones + dismantled.stones;
    this.checkBlessing();
  }

  // ---------- the player's own character ----------

  /** Potions, AUTO, skills, walking. Returns how far it pushes the road on. */
  private updatePlayer(dt: number): number {
    this.mp = Math.min(this.maxMp, this.mp + dt * MP_REGEN_PER_SEC);
    this.potions.tick(dt);

    let { x: dx, y: dy } = this.steer;
    const byHand = dx !== 0 || dy !== 0;
    const { advancing } = this.world;
    const channeling = this.skillRt.isChanneling();
    if (this.autoHunt && !byHand && !channeling) ({ dx, dy } = this.autoHuntMove());
    // Rooted while channeling (연환 검무)
    this.moving = !channeling && (dx !== 0 || dy !== 0);
    if (!this.moving) return 0;

    const len = Math.hypot(dx, dy);
    const speed = 250 * this.skillRt.moveSpeedMult();
    const nextX = this.x + (dx / len) * speed * dt;
    let walk = 0;
    if (!this.autoHunt && advancing && nextX > 680 && this.world instanceof DungeonWorld) {
      // Walking right by hand pushes the road on when nobody else is on it.
      walk = nextX - 680;
      this.x = 680;
    } else {
      this.x = Math.max(70, Math.min(ARENA_W - 80, nextX));
    }
    this.y = clampRoadY(this.y + (dy / len) * (speed * 0.78) * dt);
    if (dx !== 0 && (byHand || !advancing)) this.facing = dx > 0 ? 1 : -1;
    return walk;
  }

  /** Clean, decisive AUTO-HUNT AI (no kiting/evasion jitter): acts now and returns where to walk. */
  private autoHuntMove(): { dx: number; dy: number } {
    const { enemies, advancing }: CombatWorld = this.world;
    // 1. Auto-potion (HP / MP) at the player's configured thresholds
    for (const r of this.potions.autoUse(this.hp, this.mp)) this.applyPotion(r);

    if (advancing) {
      // 2. Advancing phase: jog smoothly back to the own place while the road brings the next wave in
      this.facing = 1;
      const homeX = HOME.x + FORMATION[this.seat].x;
      const homeY = HOME.y + FORMATION[this.seat].y;
      return {
        dx: this.x < homeX - 20 ? 0.75 : this.x > homeX + 20 ? -0.85 : 0,
        dy: Math.abs(this.y - homeY) > 14 ? Math.sign(homeY - this.y) * 0.5 : 0,
      };
    }

    // 3. Engaged combat: approach nearest enemy directly and attack without hesitation
    const distanceTo = (e: WorldEnemy) => Math.hypot(e.x - this.x, e.y - this.y);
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
    const standoff = isRangedClass(this.host.profile().classId) ? AUTO_STANDOFF_RANGED : AUTO_STANDOFF_MELEE;
    const engage = autoEngageDistance(this.skillSlots, ctx, {
      standoff,
      aliveEnemies: enemies.length,
      clusterSpan: (count) => {
        if (count <= 1) return 0;
        const d = enemies.map((e) => Math.hypot(e.x - nearest.x, e.y - nearest.y)).sort((a, b) => a - b);
        return d[Math.min(count, d.length) - 1] ?? 0;
      },
    });
    const desiredDist = this.engageGate.filter(this.fightSec, engage) ?? standoff;
    const ddx = nearest.x - this.x;
    const ddy = nearest.y - this.y;
    this.facing = ddx >= 0 ? 1 : -1;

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

  /** AI companion (P2..P4): jogs in formation and fights alongside the player. */
  private updateCompanion(ally: Companion, dt: number) {
    const { enemies, advancing }: CombatWorld = this.world;
    const { slot, classId, nickname } = ally.preset;
    ally.atkCd = Math.max(0, ally.atkCd - dt);
    ally.skillCd = Math.max(0, ally.skillCd - dt);
    ally.ultCd = Math.max(0, ally.ultCd - dt);
    ally.healCd = Math.max(0, ally.healCd - dt);
    ally.moving = advancing;
    if (advancing) {
      // Jog in clean formation around 1P while the road moves
      const tx = Math.max(85, Math.min(ARENA_W - 100, this.x + FORMATION[slot].x));
      const ty = clampRoadY(this.y + FORMATION[slot].y);
      ally.x += (tx - ally.x) * Math.min(1, dt * 6);
      ally.y += (ty - ally.y) * Math.min(1, dt * 6);
      ally.facing = 1;
      return;
    }

    const distanceTo = (e: WorldEnemy) => Math.hypot(e.x - ally.x, e.y - ally.y);
    const target = enemies.reduce((best, e) => (distanceTo(e) < distanceTo(best) ? e : best));
    const isRanged = isRangedClass(classId);
    const adx = target.x - ally.x;
    const ady = target.y - ally.y;
    ally.facing = adx >= 0 ? 1 : -1;
    const { facing } = ally;
    if (Math.abs(adx) > (isRanged ? 245 : 98) || Math.abs(ady) > 38) {
      const len = Math.hypot(adx, ady) || 1;
      ally.x = Math.max(70, Math.min(ARENA_W - 80, ally.x + (adx / len) * 215 * dt));
      ally.y = clampRoadY(ally.y + (ady / len) * 165 * dt);
      ally.moving = true;
    } else if (ally.ultCd <= 0 && !this.activeCutIn) {
      const ult = getUltimateSkill(classId);
      // Distinct cooldown per class + slot stagger so 4P ultimates don't collide
      ally.ultCd = Math.max(12, ult.cooldownSec + slot * 2.2);
      ally.atkCd = 0.65;
      ally.attackAnim = 0.36;
      const color = hexNumber(ult.color);
      this.showCutIn({ slot, isSelf: false, speakerName: nickname, skillName: ult.name, cutInUrl: SEAT_ART[slot].cutIn }, ult);
      if (ult.kind === 'heal' || ult.kind === 'shield') {
        this.receiveHeal(this.maxHp * 0.28, nickname, 105, color);
        this.hitInRadius(target.x, target.y, ult.range, Math.round(this.atk * 1.6), true);
      } else {
        const cx = ally.x + facing * 95;
        this.view?.ring(cx, ally.y - 24, ult.range * 0.78, color);
        this.view?.spark(cx, ally.y - 36, color, 14);
        this.hitInRadius(cx, ally.y, ult.range, Math.round(this.atk * ult.powerMultiplier * 0.85), true);
      }
    } else if (ally.skillCd <= 0) {
      const sk = getPrimarySkill(classId);
      ally.skillCd = Math.max(4.5, sk.cooldownSec + slot * 0.9);
      ally.atkCd = 0.52;
      ally.attackAnim = 0.3;
      const color = hexNumber(sk.color);
      const dmg = Math.round(this.atk * sk.powerMultiplier * 0.8);
      if (isRanged) {
        this.shoot(ally.x + facing * 26, ally.y - 50, facing * 650, 0, dmg, color);
        this.view?.ring(ally.x + facing * 24, ally.y - 44, 46, color);
      } else {
        const cx = ally.x + facing * 64;
        this.view?.crescent(cx, ally.y - 46, 104, 0xffffff, color, facing);
        this.hitInRadius(cx, ally.y, sk.range, dmg, false);
      }
    } else if (classId === 'healer' && ally.healCd <= 0 && ally.atkCd <= 0 && this.hp < this.maxHp * COMPANION_HEAL.hpBelow) {
      // Dedicated heal on its own cooldown (docs/11 §16)
      ally.healCd = COMPANION_HEAL.cooldownSec;
      ally.atkCd = isRanged ? 0.72 : 0.56;
      ally.attackAnim = 0.24;
      this.receiveHeal(this.maxHp * COMPANION_HEAL.pct, nickname, 72, 0x4ade80);
    } else if (ally.atkCd <= 0) {
      ally.atkCd = isRanged ? 0.72 : 0.56;
      ally.attackAnim = 0.24;
      const dmg = Math.round(this.atk * 0.78);
      if (isRanged) {
        const shotCol = classId === 'mage' ? 0xc084fc : classId === 'archer' ? 0xfb7185 : 0x38bdf8;
        this.shoot(ally.x + facing * 24, ally.y - 46, facing * 600, 0, dmg, shotCol);
      }
      else {
        this.view?.crescent(ally.x + facing * 44, ally.y - 44, 72, 0xe0f2fe, 0x38bdf8, facing);
        this.hitInRadius(ally.x + facing * 52, ally.y, 95, dmg, false);
      }
    }
  }

  // ---------- HUD ----------

  snapshot(): HuntSnapshot {
    const { world, zone, partySize, bubbles } = this;
    const profile = this.host.profile();
    const boss = world.enemies.find((e) => e.isBoss);
    const bubble = (slot: Seat) => bubbles[slot]?.text ?? null;
    return {
      zoneIndex: zone.index,
      zoneName: zone.name,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.maxMp,
      stage: world.stage,
      elapsedSec: Math.floor(this.activeSec),
      bagCount: profile.inventory?.length ?? 0,
      bagMax: BAG_MAX_SLOTS,
      totals: { ...this.totals },
      autoHunt: this.autoHunt,
      speedMult: world.speed,
      bossName: boss ? zone.boss.name : null,
      bossHp: boss ? Math.round(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase: boss?.enraged ? 2 : 1,
      cooldowns: [...this.skillTimers.cooldowns],
      skillIds: this.skillSlots.map((s) => s?.id ?? null),
      shieldActive: this.shieldTimer > 0,
      hpPotions: this.potions.getCount('hp'),
      mpPotions: this.potions.getCount('mp'),
      hpPotionCd: this.potions.getCooldown('hp'),
      mpPotionCd: this.potions.getCooldown('mp'),
      potionCdMax: POTION_COOLDOWN_SEC,
      reviveIn: this.reviveIn === null ? null : Math.max(1, Math.ceil(this.reviveIn)),
      partySize,
      matched: this.mates.length > 0,
      expBonusPct: PARTY_EXP_BONUS[world.size],
      reconnecting: world instanceof SharedWorld ? world.silentSec > SILENT_SEC : this.offline,
      blessingActive: this.blessingLeft > 0,
      blessingRemainingSec: Math.ceil(this.blessingLeft),
      partyMembers: [
        {
          slot: this.seat,
          id: profile.id,
          nickname: profile.nickname,
          classId: profile.classId,
          hp: Math.round(this.hp),
          maxHp: this.maxHp,
          ...this.artOf({}, this.seat),
          isSelf: true,
          bubbleText: bubble(this.seat),
        },
        ...this.companions.map(({ preset: { slot, id, nickname, classId }, hp, maxHp }) => ({
          slot, id, nickname, classId, hp, maxHp, ...this.artOf({}, slot), isSelf: false, bubbleText: bubble(slot),
        })),
        ...this.mates.map(({ member: { seat, id, nickname, classId, art }, hp }) => ({
          slot: seat, id, nickname, classId, hp: Math.round(hp * 100), maxHp: 100, ...this.artOf(art, seat), isSelf: false, bubbleText: bubble(seat),
        })),
      ].sort((a, b) => a.slot - b.slot),
      activeCutIn: this.activeCutIn,
      lastSpeakerSlot: this.lastSpeakerSlot,
    };
  }
}

const shownRarity = ({ rarity }: EquipmentItem): LootShow['rarity'] => (rarity === 'epic' || rarity === 'rare' ? rarity : 'common');
