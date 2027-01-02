import * as THREE from 'three';
import {
  ARENA_W,
  CrowdControl,
  ROAD_BOTTOM_Y,
  ROAD_TOP_Y,
  STARTER_CLASSES,
  aimedOffset,
  computeCharacterStats,
  computeEnemyHitDamage,
  evaluateFieldCameraPose,
  FIELD_RUN_SPEED_MULT,
  isTargetInAimedHitbox25D,
  isTargetInHitbox25D,
  type CharacterProfile,
  type ClassSkillDef,
  type FieldCameraDef,
  type SkillHitbox25D,
} from '@moratorium/shared';
import type { SkillCutInData } from '../components/CombatHudShared';
import { audioManager } from './audioManager';
import { bakeAvatarCanvas } from './avatarRenderer';
import { HpTrail } from './hpTrail';
import { CLASS_IMPACT, classifyHitTier, CombatCameraRig, HIT_FEEL_SPECS, InputBuffer, SelectiveHitstop, tierRank, type HitFeelTier } from './combatFeel';
import { DamageNumberManager } from './damageNumbers';
import { BASIC_COMBO_HITS, BASIC_COMBO_WAIT_SEC, BasicCombo, basicAttackDef, basicFinisherDef, CROSS_SWING, crossSwingDef, SEEKER_BALL_SCALE } from './basicAttack';
import { newSeeker, steerSeeker, type SeekerState } from './seekerShot';
import { practiceSlotSkills } from './remakeSkills';
import { COMBAT_KEYS, isAnyCodePressed } from './combatKeys';
import type { PotionController } from './potionController';
import { ARCHER_CHARM, CHARM } from './archer/archerCharm';
import { RAIN } from './archer/archerRain';
import { PracticeCharm } from './archer/practiceCharm';
import { ARCHER_LEAP, ARCHER_SLIDE, ArcherMove } from './archer/archerMove';
import { KnightKit } from './knight/knightKit';
import { PracticeParty } from './priest/practiceParty';
import type { PartyMember } from './priest/party';
import { PRIEST_SIDE_NAME, PriestScale, type PriestSide } from './priest/priestScale';
import { KNIGHT_BASIC, KNIGHT_HORIZON, KNIGHT_PARRY } from './knight/knightSkills';
import { PracticeEnemyAttack } from './practiceEnemyAttack';
import { PracticeEnemyMotion } from './practiceEnemyMotion';
import { keepControls, prefersKeyboard } from './combatPrefs';
import { assistedEnemy, EightWay } from './eightWay';
import { DoubleTapRunController, moveDirFromCode } from './runInput';
import { SEAT_ART } from './customArt';
import type { PracticeHudSnapshot } from './PracticeScene';
import {
  castSkill,
  SkillRuntime,
  type SkillHost,
  type SkillProjectileOpts,
  type SkillTarget,
  type SkillVfxEvent,
} from './skillRuntime';
import { isAimedSkill, skillAimArea, WIDE_SHOT_HALF_LENGTH, type SkillAimArea } from './skillAimArea';
import { SkillAimGuide } from './skillAimGuide';
import type { CombatField, FieldEnemy } from './combatField';
import type { Seat, SkillCrowdControl, StarterClassId } from '@moratorium/shared';
import { ShaderKeeper } from './shaderKeeper';
import { lightFromFloor } from './vfx/floorLight';
import { SolarisVfx3D } from './vfx/SolarisVfx3D';
import { warmUpClass } from './vfx/warmUpClass';
import { isWithinUltimateDimRange } from './vfx/stageDim';
import { markFrame } from './frameRate';
import { FAST_FRAME_MS, graphicsPreset } from './graphicsQuality';

export interface PracticeSceneController {
  init(): void;
  resize(width: number, height: number): void;
  setVirtualMove(dx: number, dy: number): void;
  /** `held`: the button stays down; `releaseHeldSkill` follows when it is let go */
  triggerSkill(index: number, held?: boolean): void;
  releaseHeldSkill?(index: number): void;
  triggerBasicAttack(): void;
  triggerDash(): void;
  toggleNoCooldown(): void;
  toggleShowHitboxes(): void;
  /** 3D room only: an enemy that strikes at the player, to try guards and dodges on. */
  toggleEnemyAttack?(): void;
  /** 3D room only: dummies that walk, strike, and are pushed, stunned and knocked down. */
  toggleMovingEnemies?(): void;
  /** 3D room only: fight with the keyboard alone, or aim with the mouse. */
  toggleControls?(): void;
  resetArena(): void;
  destroy(): void;
}

const WORLD_SCALE = 1 / 45;
/** While an effect is high in the air: how far the camera rises, and how much further off it stands. */
const CAM_LIFT = { up: 1.9, back: 0.14 };
const ORIGIN_X = ARENA_W / 2;
const ORIGIN_Z = (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2;
const Z_STRETCH = 1.35;
/** A field's enemy leaning further than this lies on the ground, for where its bar hangs. */
const FIELD_FALLEN_RAD = 0.7;
const LANE_DEPTH = ROAD_BOTTOM_Y - ROAD_TOP_Y;

const MAX_FRAME_SEC = 0.1;
const HUD_EMIT_SEC = 0.06;
/** Nobody is struck right after getting up. */
const RAISED_SAFE_SEC = 2;
const DUMMY_MAX_HP = 99999;
const DUMMY_REFILL_RATIO = 0.2;
const SPAWN_X = 340;
const SPAWN_Y = 428;
const MOVE_SPEED_X = 240;
const MOVE_SPEED_Y = 140;
const CUT_IN_SEC = 1.65;
const HITBOX_FADE_SEC = 0.85;
const FALL_SEC = 0.45;
const ENEMY_HIT_DAMAGE = 120;
/** How long a struck body springs back from the blow, and how much less a boss gives. */
const SQUASH_SEC = 0.12;
const BOSS_RECOIL = 0.45;
/** the class tint of a blow's second flash stage, held solid for its whole time */
const TINT_FLASH_MIX = 0.72;
/** radians a body about to fall leans away from the blow while it reels */
const KNOCKDOWN_REEL_LEAN = 0.22;
/** the witch's and the priest's little lean back on casting */
const CAST_RECOIL = { sec: 0.1, stretch: 0.07, squash: 0.055, tilt: 0.07 };
/** The knight leans back this far while sliding (radians). */
const SLIDE_LEAN = 0.95;
/** …and the archer this far forward while flying. */
const LEAP_LEAN = 0.3;
/** Lying on the ground. */
const DOWN_LEAN = 1.45;
/** 「움직이는 적」: how far a dummy leans back from the player winding up (radians), and how high it bobs walking. */
const WINDUP_LEAN = 0.14;
const WALK_BOB = 0.06;

// Indexes 0..4 follow the loadout (slot 2 is the ultimate); 5 is the R key. Q and R are deliberately empty: the class's
// first skill is the left click instead, and its movement skill sits on Space (slot 3).
const PRACTICE_SKILL_CODES: readonly string[] = ['KeyQ', 'KeyE', 'KeyC', 'Space', 'KeyF', 'KeyR'];
const PRACTICE_KEY_LABELS: readonly string[] = ['Q', 'E', 'C', 'Space', 'F', 'R'];
/** The same slots when fighting with the keyboard alone: arrows walk, Z is the basic attack. */
const KEYBOARD_SKILL_CODES: readonly string[] = ['KeyA', 'KeyS', 'KeyR', 'Space', 'KeyD', 'KeyF'];
const KEYBOARD_KEY_LABELS: readonly string[] = ['A', 'S', 'R', 'Space', 'D', 'F'];
const KEYBOARD_BASIC_CODE = 'KeyZ';
/** what the input buffer holds: the basic attack, or `slot:` and the skill's index */
const BUFFERED_BASIC = 'basic';
const BUFFERED_SLOT = 'slot:';
/** With the mouse: either hand walks. */
const WASD_KEYS = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'] } as const;
const ARROW_KEYS = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'] } as const;
/** The knight faces along a cut this long, even walking another way: just past the next cut, and after the last one shorter. */
const COMBO_FACE_SEC = { going: 0.45, done: 0.3 };
/** How far ahead a placed skill lands without a mouse, always the same. */
const KEYBOARD_PLACE_DIST = 200;
const WAY_MARK_DIST = 44;
const MOVE_SLOT = 3;
const NO_HITBOX = { shape: 'box', rangeX: 0, halfZ: 0 } as const;
const SLASH_SEC = 0.16;
/** How far a basic attack carries whoever makes it, in floor px: the knight into the cut, cupid back from the shot. */
const ATTACK_STEP = { sec: 0.1, knight: { quick: 14, last: 26 }, archer: { quick: -8, last: -16 } };
/** The knight's step stops this far from a body. */
const STEP_GAP = 30;
/** Cast-to-cast interval, independent of the cross descent and impact timing. */
const PRIEST_BASIC_COOLDOWN_SEC = 1.9125;
/** Radius of a struck-at-the-mouse basic attack (성서의 구절). */
const BASIC_STRIKE_RADIUS = 70;
/** An aimed skill shot touches whatever comes this close on the floor, the same from every side. */
const SHOT_RADIUS = 40;
/** the way a shot flies, on the floor */
const aimOfFlight = (p: { vx: number; groundVy: number }) => {
  const depth = p.groundVy * Z_STRETCH, speed = Math.hypot(p.vx, depth) || 1;
  return { x: p.vx / speed, y: depth / speed };
};
/** Basic attack projectiles use a tighter contact radius so the orb visually touches the enemy body before bursting. */
const BASIC_SHOT_RADIUS = 10;
/** The mouse grabs an enemy within this share of its height on screen. */
const LOCK_GRAB_RATIO = 0.7;
const LOCK_COLOR = 0xff5a5a;
const PICK_COLOR = 0xf4f1ea;
const PICK_FAR_COLOR = 0x9ca3af;

const CAM_DEF: FieldCameraDef = {
  fov: 42,
  defaultDist: 13.0,
  minDist: 7.0,
  maxDist: 34.0,
  pitchDeg: 38,
  closePitchDeg: 16,
  pitchPivotDist: 12.0,
  pitchBandHalfWidth: 3.5,
  lookYFar: 1.1,
  lookYClose: 1.45,
  followRate: 0.1,
};

const colorNum = (hex: string) => parseInt(hex.replace('#', ''), 16);

function combatToWorld(x: number, groundY: number, elev = 0): THREE.Vector3 {
  return new THREE.Vector3(
    (x - ORIGIN_X) * WORLD_SCALE,
    elev,
    (groundY - ORIGIN_Z) * WORLD_SCALE * Z_STRETCH,
  );
}

function drawDummyCanvas(isBoss: boolean, flash: boolean, friend = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const wood = flash ? '#FFFFFF' : '#7C5333';
  const woodDark = flash ? '#E9D5FF' : '#4F321C';
  const cloth = flash ? '#FFFFFF' : isBoss ? '#6B2F4D' : friend ? '#4E7F86' : '#9C8B75';
  const trim = flash ? '#FAF5FF' : isBoss ? '#D9A441' : friend ? '#F1E7CF' : '#D6C7B2';
  const ink = '#15101F';

  // Base stand
  ctx.fillStyle = ink;
  ctx.fillRect(16, 84, 32, 10);
  ctx.fillStyle = woodDark;
  ctx.fillRect(18, 86, 28, 6);
  // Pole
  ctx.fillStyle = ink;
  ctx.fillRect(27, 36, 10, 50);
  ctx.fillStyle = wood;
  ctx.fillRect(29, 38, 6, 46);
  // Arms crossbar
  ctx.fillStyle = ink;
  ctx.fillRect(6, 42, 52, 10);
  ctx.fillStyle = wood;
  ctx.fillRect(8, 44, 48, 6);
  // Torso
  ctx.fillStyle = ink;
  ctx.fillRect(16, 36, 32, 34);
  ctx.fillStyle = cloth;
  ctx.fillRect(18, 38, 28, 30);
  // Target crest
  ctx.fillStyle = ink;
  ctx.fillRect(24, 45, 16, 16);
  ctx.fillStyle = trim;
  ctx.fillRect(26, 47, 12, 12);
  if (friend) {
    // no target to hit: a green cross
    ctx.fillStyle = '#2F9E6B';
    ctx.fillRect(30, 48, 4, 10);
    ctx.fillRect(27, 51, 10, 4);
  } else {
    ctx.fillStyle = '#B3262E';
    ctx.fillRect(29, 50, 6, 6);
  }
  // Head
  ctx.fillStyle = ink;
  ctx.fillRect(20, 14, 24, 24);
  ctx.fillStyle = cloth;
  ctx.fillRect(22, 16, 20, 20);
  // Simple stitched eyes
  ctx.fillStyle = ink;
  ctx.fillRect(26, 24, 3, 3);
  ctx.fillRect(35, 24, 3, 3);
  if (isBoss) {
    ctx.fillStyle = ink;
    ctx.fillRect(21, 6, 22, 10);
    ctx.fillStyle = trim;
    ctx.fillRect(23, 8, 4, 7);
    ctx.fillRect(30, 6, 4, 9);
    ctx.fillRect(37, 8, 4, 7);
    ctx.fillRect(23, 12, 18, 3);
  }
  return c;
}

function createFloorTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1D2030';
  ctx.fillRect(0, 0, w, h);

  // Subtle stone flagstones
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 32; col++) {
      const shade = ((row * 7 + col * 13) % 5) * 3;
      ctx.fillStyle = `rgb(${28 + shade}, ${31 + shade}, ${48 + shade})`;
      ctx.fillRect(col * 32 + 1, row * 32 + 1, 30, 30);
    }
  }
  // Center Z guide line
  ctx.fillStyle = 'rgba(130, 120, 175, 0.35)';
  ctx.fillRect(0, h / 2 - 1, w, 2);
  ctx.fillStyle = 'rgba(100, 104, 145, 0.25)';
  ctx.fillRect(0, Math.round(h * 0.2), w, 1);
  ctx.fillRect(0, Math.round(h * 0.8), w, 1);

  // Vertical X guide lines every 100 combat px
  for (let x = 0; x <= ARENA_W; x += 100) {
    const px = Math.round((x / ARENA_W) * w);
    ctx.fillStyle = x % 200 === 0 ? 'rgba(155, 140, 210, 0.4)' : 'rgba(92, 96, 136, 0.28)';
    ctx.fillRect(px, 0, x % 200 === 0 ? 2 : 1, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

interface Dummy3D {
  /** the body the hit tests use, shown with 범위 on */
  bodyRing?: THREE.Mesh;
  id: string;
  label: string;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  bodyRadius: number;
  height: number;
  /** seconds left of the white flash, then of the class-coloured one after it */
  hurtFlash: number;
  whiteShown: boolean;
  tintLeft: number;
  tintSec: number;
  tinted: boolean;
  squashTimer: number;
  squashAmp: number;
  tiltAmp: number;
  /** -1 or 1: the way the blow pushed it */
  recoilDir: number;
  /** what this frame added on top of the field's pose, taken off again before the next one */
  appliedTilt: number;
  /** 「움직이는 적」 in the practice room: the fall's lean and the lift (with the walk's bob) drawn this frame */
  appliedFall: number;
  appliedLiftY: number;
  jitter:{ x: number; z: number; atX: number; atZ: number } | null;
  /** the pale bar that follows the red one down a moment later */
  hpTrailEl: HTMLDivElement;
  hpTrail: HpTrail;
  /** bar shares last written to the red and the pale bar; -1: nothing written yet */
  hpShown: number;
  hpTrailShown: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  normalTex: THREE.Texture;
  /** absent: struck, it only lights up */
  flashTex?: THREE.Texture;
  /** in a field: how hard it hits; it can fall there, and is not hurt again once it has */
  atk?: number;
  fallen?: boolean;
  shadow: THREE.Mesh;
  hudEl: HTMLDivElement;
  hpFillEl: HTMLDivElement;
  pipsEl: HTMLDivElement;
  ccEl: HTMLDivElement;
  markStacks: number;
  markId: string;
}

interface Projectile3D {
  /** ground-depth speed, for shots aimed up or down the floor */
  groundVy: number;
  /** constant elevation above floor in combat px (gravity-free horizontal flight) */
  elevPx: number;
  /** round floor hit instead of the skill's lane, for aimed shots */
  radius?: number;
  /** a locked-on shot follows this enemy and passes by the others */
  targetId?: string;
  /** bends after an enemy for a short way; `aim`: the way it left, which its picture keeps */
  seeker?: SeekerState & { aim: { x: number; y: number } };
  /** active SolarisVfx3D tag for position sync / early hit cancel */
  vfxTag?: string;
  x: number;
  y: number;
  groundY: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  halfZ: number;
  halfWidth?: number;
  pierce?: boolean;
  hitIds: Set<string>;
  /** strikes again this often, and nothing but time ends it */
  rehitSec?: number;
  /** life left at which each enemy can be struck again */
  nextHit: Map<string, number>;
  onEnd?: (x: number, y: number, groundY: number) => void;
  onHit?: (target: SkillTarget) => void;
  onExpire?: (x: number, y: number, groundY: number) => void;
  mesh?: THREE.Mesh;
  /** what the cast that fired it was, for how its hits feel */
  feel: HitContext;
}

/** What a blow belongs to, beyond its damage. */
interface HitContext {
  isUltimate?: boolean;
  isFinisher?: boolean;
}

interface HitMeta extends HitContext {
  /** where the blow came from (combat px); else the player */
  fromX?: number;
  fromY?: number;
  /** the way it went, on the floor, when that is not from → target (a flying shot) */
  dir?: { x: number; y: number };
  /** one of the many quick hits of one cast (an orb striking again and again) */
  multiHit?: boolean;
}

interface SkillCastAt {
  aim: { x: number; y: number };
  place?: { x: number; y: number };
}

interface HitboxMeshItem {
  mesh: THREE.Mesh;
  outline: THREE.LineLoop;
  life: number;
  maxLife: number;
}

interface AfterimageItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  baseY: number;
}

/** Crowd control of the player here is also told to the field; that of others is not told again. */
class TellingCrowd extends CrowdControl {
  field?: CombatField;
  /** told when one of this player's skills launches someone */
  onLaunch?: (id: string, isBoss: boolean) => void;

  override apply(id: string, isBoss: boolean, cc: SkillCrowdControl) {
    super.apply(id, isBoss, cc);
    this.field?.controlled(id, cc);
    if (cc.type === 'launch') this.onLaunch?.(id, isBoss);
  }

  applyFromOther(id: string, isBoss: boolean, cc: SkillCrowdControl) {
    super.apply(id, isBoss, cc);
  }
}

export class Practice3DScene implements PracticeSceneController {
  private atk: number;
  private maxHp: number;
  private readonly crowd = new TellingCrowd();
  private readonly skillRt = new SkillRuntime(this.crowd);
  private readonly host: SkillHost;
  /** 기사 only: combo, parry, slide and the 여명 gauge */
  private readonly knight: KnightKit | null;
  /** 궁수 only: the slide and the leap on Space */
  private readonly archerMove: ArcherMove | null;
  /** 궁수 Q */
  private charm: PracticeCharm | null = null;
  /** seconds left in which a skill holds the player where they stand (`fx.rootSec`) */
  private heldStill = 0;
  private enemyAttack!: PracticeEnemyAttack;
  /** practice room only (never in a field): the dummies walk up, strike, are pushed, stunned and knocked down */
  private movingEnemies = false;
  /** the walking rules, made the first time 「움직이는 적」 is turned on (never in a field) */
  private enemyMotion: PracticeEnemyMotion | null = null;
  /** 적 공격 as it was before 「움직이는 적」 turned it on; null when it was on already or was toggled by hand since */
  private prevEnemyAttackBeforeMoving: boolean | null = null;
  private hurtTimer = 0;
  /** hit feel: only looks are held, the fight itself always runs on real time */
  private readonly hitstop = new SelectiveHitstop();
  private readonly cameraRig = new CombatCameraRig();
  private readonly inputBuffer = new InputBuffer();
  private damageNumbers!: DamageNumberManager;
  /** the camera's own fov, before a blow narrows it for a moment */
  private baseFov = CAM_DEF.fov;
  /** above zero while a cast's own shakes are silenced (see swingCross, castStrike) */
  private shakeMuted = 0;
  /** what the cast under way is, for the hits it lands at once and the shots it fires */
  private hitContext: HitContext = {};
  /** blows landed in one go (an area, a box): one sound and one camera answer for all of them */
  private impactBatch: { tier: HitFeelTier; crit: boolean; count: number; dirX: number; dirZ: number } | null = null;
  /** bodies struck this frame, for the knight's longer holds that follow */
  private readonly struck: Array<{ id: string; dirX: number; dirZ: number }> = [];
  private readonly impact: (typeof CLASS_IMPACT)[StarterClassId];
  /** the struck body's second flash, a little brighter than the class colour */
  private readonly tintColor: THREE.Color;
  private castRecoil = 0;

  private readonly preset = graphicsPreset();
  private renderer!: THREE.WebGLRenderer;
  private wiped = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private vfx3d!: SolarisVfx3D;
  private shaders!: ShaderKeeper;
  private overlayEl!: HTMLDivElement;
  private playerTagEl!: HTMLDivElement;
  /** 성직자 only: someone to heal */
  private party: PracticeParty | null = null;

  private playerMesh!: THREE.Mesh;
  private playerMat!: THREE.MeshBasicMaterial;
  /** everyone a glowing floor shines on */
  private readonly standing: Array<{ body: THREE.Mesh; light: THREE.Color }> = [];
  private playerShadow!: THREE.Mesh;
  private playerTextures: Record<string, THREE.CanvasTexture> = {};
  private playerX = SPAWN_X;
  private playerY = SPAWN_Y;
  private facing: 1 | -1 = 1;
  private animTimer = 0;
  private attackAnim = 0;
  private invulnTimer = 0;
  private basicCd = 0;

  private camDist = CAM_DEF.defaultDist;
  private camFocusX = 0;
  private camFocusZ = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartCamDist = 0;

  private dummies: Dummy3D[] = [];
  private projectiles: Projectile3D[] = [];
  private hitboxItems: HitboxMeshItem[] = [];
  private afterimages: AfterimageItem[] = [];
  private lanterns: Array<{ mesh: THREE.Mesh; baseScale: number; phase: number }> = [];

  private skills: (ClassSkillDef | null)[];
  /** the class's first skill, fired by the left click */
  private readonly basic: ClassSkillDef;
  /** the enemy being attacked, over and over until it is out of range or another one is clicked */
  private lockedId: string | null = null;
  /** the enemy of the latest basic attack; its later shots go there even if the lock has changed */
  /** the small step a basic attack brings: total way in floor px, and seconds until it starts and ends */
  private attackStep: { x: number; y: number; wait: number; left: number } | null = null;
  /** how long the last basic attack made the next one wait */
  private basicWait = 1;
  private basicTargetId: string | null = null;
  /** the last attack of the witch's and cupid's combo, and the priest's swing at an enemy right in front */
  private readonly finisher: ClassSkillDef | null;
  private readonly crossSwing: ClassSkillDef | null;
  private readonly combo: BasicCombo | null;
  /** set while a cast resolves: where it goes, when that is not simply toward the mouse */
  private castAt: SkillCastAt | null = null;
  /** keeps the character turned to the enemy it is hitting */
  private faceTargetTimer = 0;
  private lockRing!: THREE.Mesh;
  /** under the enemy a click would lock on to */
  private pickRing!: THREE.Mesh;
  private cooldowns: number[];
  private noCooldown = false;
  private showHitboxes = false;
  private totalDamage = 0;
  private lastSkillName: string | null = null;
  private activeCutIn: SkillCutInData | null = null;
  private cutInTimer = 0;
  private cutInSeq = 0;

  private keys = new Set<string>();
  /** last mouse position over the canvas (css px); null until a mouse is used, so touch keeps facing the way it walks */
  private mouse: { x: number; y: number } | null = null;
  private attackHeld = false;
  /** fighting with the keyboard alone: everything goes one of eight ways, and the mouse does nothing */
  private keyboard = prefersKeyboard();
  private readonly eightWay = new EightWay(MOVE_SPEED_X, MOVE_SPEED_Y * Z_STRETCH);
  /** on the floor before the player: the way they look */
  private wayMark!: THREE.Mesh;
  /** key slot being held to aim; the skill goes off on release */
  private aimingSlot: number | null = null;
  /** the slot whose held skill is still going */
  private heldSlot: number | null = null;
  private aimGuide!: SkillAimGuide;
  private aim = { x: SPAWN_X + 200, y: SPAWN_Y };
  private reticle!: THREE.Mesh;
  private slash!: THREE.Mesh;
  private slashTimer = 0;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly groundHit = new THREE.Vector3();
  private readonly runInput = new DoubleTapRunController();
  private virtualDir = { x: 0, y: 0 };
  private hudEmitTimer = 0;
  private rafId = 0;
  private inputPaused = false;
  /** What the gear adds, in a real field; blows on the practice floor are all alike. */
  private crit: { chance: number; mult: number } | null = null;
  private mealEnds = 0;
  private lastTime = 0;
  private elapsed = 0;
  private cssW = 1;
  private cssH = 1;
  private destroyed = false;

  private readonly projVec = new THREE.Vector3();
  /** in a field only: what is left of the player, and the bar that shows it */
  private hp = 0;
  private hpFill: HTMLDivElement | null = null;
  private readonly def: number;
  /** fallen enemies fading away */
  private readonly fading: Array<{ d: Dummy3D; left: number }> = [];
  private readonly arenaW: number;

  /** Combat px to the world, on the ground there. */
  private readonly toWorld = (x: number, groundY: number, elev = 0): THREE.Vector3 => {
    const at = combatToWorld(x, groundY, elev);
    if (this.field) at.y += this.field.heightAt(at.x);
    return at;
  };

  constructor(
    private readonly hostEl: HTMLElement,
    private readonly profile: CharacterProfile,
    private readonly onHudUpdate: (snap: PracticeHudSnapshot) => void,
    private readonly field?: CombatField,
    private readonly potions?: PotionController,
  ) {
    this.arenaW = field?.arenaW ?? ARENA_W;
    this.crowd.field = field;
    this.crowd.onLaunch = (id, isBoss) => {
      const motion = this.activeMotion;
      if (!motion) return;
      const d = this.dummies.find((it) => it.id === id);
      if (d) motion.triggerKnockdown(id, isBoss, d.x - this.playerX);
    };
    this.impact = CLASS_IMPACT[profile.classId];
    this.tintColor = new THREE.Color(this.impact.tint).multiplyScalar(1.7);
    this.knight =
      profile.classId === 'knight'
        ? new KnightKit({
            hitStop: (sec) => this.holdStrike(sec),
            refreshHorizon: () => {
              this.cooldowns[this.skills.findIndex((s) => s?.id === KNIGHT_HORIZON.id)] = 0;
            },
            hastenParry: (sec) => {
              const slot = this.skills.findIndex((s) => s?.id === KNIGHT_PARRY.id);
              this.cooldowns[slot] = Math.max(0, this.cooldowns[slot] - sec);
            },
          })
        : null;
    this.archerMove = profile.classId === 'archer' ? new ArcherMove() : null;
    this.basic = this.knight ? KNIGHT_BASIC : basicAttackDef(profile.classId);
    this.finisher = basicFinisherDef(profile.classId);
    this.combo = this.finisher && new BasicCombo(BASIC_COMBO_HITS[profile.classId]!);
    this.crossSwing = profile.classId === 'healer' ? crossSwingDef() : null;
    this.skills = [...practiceSlotSkills(profile.classId)];
    if (profile.classId === 'healer') {
      // above the book the prayer opens over the priest's head
      const say = (side: PriestSide, text: string, size: number) => this.spawnFloating(this.playerX, this.playerY, 3.6, text, side === 'holy' ? '#FFE08A' : '#6EF0AE', size);
      this.skillRt.priestScale = new PriestScale({
        entered: (side) => say(side, PRIEST_SIDE_NAME[side], 17),
        spent: (side, stronger) => {
          if (stronger) say(side, '강화!', 19);
        },
      });
    }
    this.cooldowns = this.skills.map(() => 0);
    const real = Boolean(field && !field.trial);
    const stats = computeCharacterStats(profile, { includeBuff: real });
    if (real) {
      this.crit = { chance: stats.critBonus, mult: stats.critDamageMult };
      this.mealEnds = profile.activeBuff?.expiresAt ?? 0;
    }
    this.atk = real ? stats.atk : Math.max(120, stats.atk);
    this.maxHp = real ? stats.maxHp : Math.max(1000, stats.maxHp);
    this.hp = this.maxHp;
    this.def = stats.def;

    this.host = {
      atk: this.atk,
      maxHp: this.maxHp,
      arenaW: this.arenaW,
      tuning: {
        dashDist: 165,
        dashMargin: 60,
        dashCrescent: 90,
        dashRangeMult: 1.0,
        burstRingMult: 1.0,
        meleeCrescent: 80,
      },
      player: () => ({ x: this.playerX, y: this.playerY, facing: this.facing, ...(this.castAt ?? { aim: this.aimDirection() }) }),
      setPlayerX: (x) => {
        this.playerX = this.keepX(x);
        this.playerY = this.keepY(this.playerX, this.playerY);
      },
      addInvuln: (sec) => {
        this.invulnTimer = Math.max(this.invulnTimer, sec);
      },
      setShield: () => {},
      healPlayer: (amt) => {
        if (amt <= 0 || this.field?.down) return;
        this.party?.changePriest(amt);
        this.hp = Math.min(this.maxHp, this.hp + amt);
        this.spawnFloating(this.playerX, this.playerY, 2.5, `+${amt}`, '#86EFAC', 14);
      },
      party: () => this.party?.members ?? (this.field ? [this.self, ...this.field.mates] : []),
      targets: () =>
        this.dummies.map((d) => ({
          id: d.id,
          x: d.x,
          y: d.y,
          isBoss: d.isBoss,
          bodyRadius: d.bodyRadius,
        })),
      hitInRadius: (cx, cy, radius, dmg, heavy) =>
        this.inOneImpact(() => {
          const hit: SkillTarget[] = [];
          for (const d of this.dummies) {
            const dist = Math.hypot(d.x - cx, (d.y - cy) * 1.35);
            if (dist <= radius + d.bodyRadius) {
              this.applyDummyDamage(d, dmg, heavy);
              hit.push({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
            }
          }
          return hit;
        }),
      hitInHitbox25D: (ox, oy, f, box, dmg, heavy, aim) =>
        this.inOneImpact(() => {
          const hit: SkillTarget[] = [];
          for (const d of this.dummies) {
            const origin = { x: ox, y: oy };
            if (aim ? isTargetInAimedHitbox25D(origin, aim, box, d, d.bodyRadius) : isTargetInHitbox25D(origin, f, box, d, d.bodyRadius)) {
              this.applyDummyDamage(d, dmg, heavy, { fromX: ox, fromY: oy });
              hit.push({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
            }
          }
          if (box === this.crossSwing?.hitbox) this.landCrossSwing(hit, aim);
          return hit;
        }),
      damageTarget: (id, dmg, heavy) => {
        const d = this.dummies.find((it) => it.id === id);
        if (d) this.applyDummyDamage(d, dmg, heavy);
      },
      moveTarget: (id, x, y) => {
        const d = this.dummies.find((it) => it.id === id);
        if (!d || d.isBoss) return;
        this.placeInRoad(d, x, y);
      },
      spawnProjectile: (x, y, vx, vy, dmg, color, opts) => {
        const seeks = opts?.vfxId === 'mage_seeker_ball';
        const isBasic = !!opts?.vfxId && (opts.vfxId === this.basic.fx?.vfxId || opts.vfxId === this.finisher?.fx?.vfxId);
        this.spawnProjectile(x, y, vx, vy, dmg, color, {
          ...opts,
          radius: isBasic ? BASIC_SHOT_RADIUS * (seeks ? SEEKER_BALL_SCALE : 1) : opts?.radius ? opts.radius : opts?.groundVy !== undefined ? SHOT_RADIUS : undefined,
          targetId: isBasic && !seeks ? (this.basicTargetId ?? undefined) : undefined,
          seeks,
        });
      },
      // a blow landing later (a knight strike, a queued pulse, a zone) feels like the cast it came from
      hitTag: () => this.hitContext,
      withHitTag: (tag, run) => this.withHitContext(tag as HitContext, run),
      fx: {
        ring: () => {},
        spark: () => {},
        crescent: () => {},
        afterimage: () => this.spawnAfterimage(),
        text: (x, y, s, color) => {
          const target = this.dummies.find((d) => Math.abs(d.x - x) < 20 && Math.abs(d.y - y) < 20);
          const elev = target ? target.height + 0.5 : 2.3;
          this.spawnFloating(x, y, elev, s, color, 13);
        },
        shake: (sec) => this.cameraRig.addLegacyShake(sec),
        castVfx: (ev: SkillVfxEvent) => {
          if (ev.kind === 'cast' && ev.vfxId === 'priest_cross') {
            const target = this.dummies.find(d => d.id === this.basicTargetId);
            if (target) return this.showVfx({ ...ev, targetHeight: target.height / WORLD_SCALE });
          }
          return this.showVfx(ev);
        },
        cancelVfx: (tag: string) => {
          this.vfx3d.cancel(tag);
          this.field?.canceled(tag);
        },
      },
    };
  }

  public init() {
    this.cssW = Math.max(1, this.hostEl.clientWidth || window.innerWidth);
    this.cssH = Math.max(1, this.hostEl.clientHeight || window.innerHeight);

    const dpr = Math.min(window.devicePixelRatio || 1, this.preset.maxPixelRatio);
    this.renderer = new THREE.WebGLRenderer({ antialias: dpr < 1.5, stencil: this.field !== undefined, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.cssW, this.cssH, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;';

    this.hostEl.innerHTML = '';
    this.hostEl.appendChild(this.renderer.domElement);

    // Projected DOM overlay for crisp pixel-sharp name tags, HP bars, Fragrance pips, damage numbers
    this.overlayEl = document.createElement('div');
    this.overlayEl.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2;';
    this.hostEl.appendChild(this.overlayEl);
    this.damageNumbers = new DamageNumberManager(this.overlayEl);
    audioManager.warmCombat();

    if (this.field) this.scene = this.field.scene;
    else {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x11121e);
      this.scene.fog = new THREE.FogExp2(0x11121e, 0.014);
    }

    this.baseFov = this.fovForAspect(this.cssW / this.cssH);
    this.camera = new THREE.PerspectiveCamera(this.baseFov, this.cssW / this.cssH, 0.1, 180);
    this.camDist = this.cssW < this.cssH ? 19.0 : 13.5;

    this.shaders = new ShaderKeeper(this.renderer);
    this.vfx3d = new SolarisVfx3D(this.renderer, this.shaders, {
      worldScale: WORLD_SCALE,
      originX: ORIGIN_X,
      originZ: ORIGIN_Z,
      zStretch: Z_STRETCH,
      laneDepth: this.field?.laneDepth ?? LANE_DEPTH,
      heightAt: this.field && ((x) => this.field!.heightAt(x)),
    });
    this.vfx3d.setViewport(this.cssW, this.cssH);
    // only the ultimates of those close by darken this screen
    this.vfx3d.setDimGate((ev) => isWithinUltimateDimRange(ev.x, ev.y, this.playerX, this.playerY, Z_STRETCH));
    if (!this.field) warmUpClass(this.vfx3d, this.profile.classId, { x: ORIGIN_X, y: ORIGIN_Z });

    if (!this.field) this.buildEnvironment();
    this.buildPlayer();
    if (!this.field) this.buildDummies();
    if (this.profile.classId === 'healer' && !this.field) this.buildParty();
    if (this.profile.classId === 'archer') this.buildCharm();
    this.buildAimMarks();
    this.enemyAttack = new PracticeEnemyAttack(this.scene, { toWorld: this.toWorld, worldScale: WORLD_SCALE, zStretch: Z_STRETCH });
    // a parry needs something to parry
    this.enemyAttack.enabled = this.knight !== null && !this.field;
    this.field?.attach({
      camera: this.camera,
      overlay: this.overlayEl,
      enemies: this.dummies,
      begin: (enemies) => this.beginFight(enemies),
      add: (enemy) => this.addFieldEnemy(enemy),
      place: (id, x, y) => {
        const d = this.dummies.find((it) => it.id === id);
        if (d) this.placeDummy(d, x, y);
      },
      fall: (id) => {
        const d = this.dummies.find((it) => it.id === id);
        if (d) d.fallen = true;
      },
      strike: (id, atk) => this.takeEnemyHit(id, atk),
      drop: () => this.stopActing(),
      raise: (hp, safe = true) => {
        this.hp = Math.max(1, Math.round(this.maxHp * hp));
        if (safe) this.invulnTimer = Math.max(this.invulnTimer, RAISED_SAFE_SEC);
      },
      heal: (amount) => this.host.healPlayer(amount),
      moveTo: (x, y) => {
        this.playerX = x;
        this.playerY = y;
      },
      applyCc: (id, cc) => this.crowd.applyFromOther(id, this.dummies.find((d) => d.id === id)?.isBoss ?? false, cc),
      canAct: (id) => this.crowd.canAct(id),
      holds: (id) => this.charm?.holds(id) ?? false,
      show: (ev, opts) => void this.vfx3d.cast(ev, 0, opts),
      cancel: (tag) => this.vfx3d.cancel(tag),
      sync: (tag, x, y, groundY, vx, groundVy) => this.vfx3d.syncProjectile(tag, x, y, groundY, vx, groundVy),
      stands: (body, mat) => this.standOnFloor(body, mat),
      dimUltimate: (sec, key) => this.vfx3d.pulseUltimateDim(sec, key),
      cutIn: (seat, name, skillName, color) => this.showCutIn({ slot: seat as Seat, isSelf: false, speakerName: name, skillName, accentColor: color, cutInUrl: SEAT_ART[seat]?.cutIn ?? SEAT_ART[0].cutIn }),
      text: (at, up, text, color, size) => this.spawnFloating(at.x, at.y, up, text, color, size),
      shake: (sec) => this.host.fx.shake(sec),
      project: (x, y, z) => this.projectToScreen(x, y, z),
    });
    this.updateCamera(true);
    this.emitHud();

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.releaseKeys);
    window.addEventListener('pointerup', this.handleMouseUp);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerUp);

    if (!this.field) this.start();
  }

  /** In a field, before anything is shown: the effects of everyone in it, and the place itself. `onProgress`: 0 to 1. */
  public async prepare(classes: readonly StarterClassId[], onProgress?: (done: number) => void) {
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite || o instanceof THREE.Points)) return;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material]) as THREE.Material[]) {
        for (const v of Object.values(m)) if (v instanceof THREE.Texture && v.image) textures.add(v);
      }
    });
    const jobs: Array<() => unknown> = [
      ...[...new Set(classes)].map((id) => () => warmUpClass(this.vfx3d, id, { x: ORIGIN_X, y: ORIGIN_Z })),
      () => this.renderer.compileAsync(this.scene, this.camera),
      () => textures.forEach((t) => this.renderer.initTexture(t)),
      () => !this.destroyed && this.render(),
    ];
    for (let i = 0; i < jobs.length; i++) {
      if (this.destroyed) return;
      await jobs[i]();
      onProgress?.((i + 1) / jobs.length);
      await new Promise((resolve) => setTimeout(resolve)); // the bar is drawn in between
    }
  }

  /** Until this is called a field stands still. */
  public start() {
    if (this.destroyed || this.rafId) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  /** While a window is open over the fight. */
  public setInputPaused(paused: boolean) {
    this.inputPaused = paused;
    if (paused) this.releaseKeys();
  }

  private endMeal() {
    const { atk, maxHp, critBonus, critDamageMult } = computeCharacterStats(this.profile);
    this.mealEnds = 0;
    this.crit = { chance: critBonus, mult: critDamageMult };
    this.atk = atk;
    this.maxHp = maxHp;
    Object.assign(this.host, { atk, maxHp });
    this.hp = Math.min(this.hp, maxHp);
    this.potions?.configure({ maxHp });
  }

  public drinkPotion() {
    if (this.inputPaused || this.field?.locked) return;
    const drunk = this.potions?.tryUse('hp', this.hp, this.maxHp);
    if (!drunk) return;
    // straight to the player: a potion is no prayer
    this.hp = Math.min(this.maxHp, this.hp + drunk.restored);
    this.spawnFloating(this.playerX, this.playerY, 2.5, `+${drunk.restored}`, '#86EFAC', 14);
    audioManager.playHeal();
    this.emitHud();
  }

  private buildEnvironment() {
    const laneW = ARENA_W * WORLD_SCALE;
    const laneD = LANE_DEPTH * WORLD_SCALE * Z_STRETCH;

    // Outer dark stone apron
    const apronMat = new THREE.MeshBasicMaterial({ color: 0x0c0d16 });
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(laneW + 40, laneD + 36), apronMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.04;
    this.scene.add(apron);

    // Main 2.5D combat courtyard floor
    const floorTex = createFloorTexture();
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(laneW, laneD), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    this.scene.add(floor);

    // Glowing lane rails (front & back boundaries)
    const railMat = new THREE.MeshBasicMaterial({ color: 0x6b608c, transparent: true, opacity: 0.72 });
    const railGeo = new THREE.BoxGeometry(laneW + 0.4, 0.08, 0.1);
    const backRail = new THREE.Mesh(railGeo, railMat);
    backRail.position.set(0, 0.04, -laneD / 2);
    const frontRail = new THREE.Mesh(railGeo, railMat);
    frontRail.position.set(0, 0.04, laneD / 2);
    this.scene.add(backRail, frontRail);

    // Rear 3D stone wall with gothic arch recesses & lanterns
    const wallZ = -laneD / 2 - 0.5;
    const wallMat = new THREE.MeshBasicMaterial({ color: 0x1b1d2e });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(laneW + 10, 7.2, 0.8), wallMat);
    backWall.position.set(0, 3.6, wallZ);
    this.scene.add(backWall);

    const trimMat = new THREE.MeshBasicMaterial({ color: 0x2c2947 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(laneW + 10, 0.6, 1.05), trimMat);
    plinth.position.set(0, 0.3, wallZ + 0.05);
    this.scene.add(plinth);

    const archMat = new THREE.MeshBasicMaterial({ color: 0x10111d });
    const pillarMat = new THREE.MeshBasicMaterial({ color: 0x25243b });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xf6c96c });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xf6c96c, transparent: true, opacity: 0.22 });

    const archCount = 5;
    for (let i = 0; i < archCount; i++) {
      const ax = -laneW * 0.4 + (laneW * 0.8 * i) / (archCount - 1);
      const arch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 4.1, 0.22), archMat);
      arch.position.set(ax, 2.35, wallZ + 0.38);
      this.scene.add(arch);

      const archFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.34), trimMat);
      archFrame.position.set(ax, 4.45, wallZ + 0.42);
      this.scene.add(archFrame);
    }

    // Side pillars & lanterns between arches
    const pillarXs = [-laneW * 0.5 - 0.3, -laneW * 0.2, 0, laneW * 0.2, laneW * 0.5 + 0.3];
    for (let i = 0; i < pillarXs.length; i++) {
      const px = pillarXs[i];
      const isEdge = i === 0 || i === pillarXs.length - 1;
      const pz = isEdge ? 0 : wallZ + 0.55;
      const ph = isEdge ? 5.6 : 6.2;
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(isEdge ? 0.75 : 0.58, ph, isEdge ? laneD + 1 : 0.58), pillarMat);
      pillar.position.set(px, ph / 2, pz);
      this.scene.add(pillar);

      if (!isEdge) {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.28), lanternMat);
        bulb.position.set(px, 2.9, wallZ + 0.92);
        this.scene.add(bulb);
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), glowMat);
        halo.position.copy(bulb.position);
        halo.userData.noVfxDepth = true;
        this.scene.add(halo);
        this.lanterns.push({ mesh: halo, baseScale: 1, phase: i * 1.4 });
      }
    }

    // Spawn ring on the 3D floor
    const spPos = this.toWorld(SPAWN_X, SPAWN_Y, 0.03);
    const spawnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.64, 32),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    spawnRing.rotation.x = -Math.PI / 2;
    spawnRing.position.copy(spPos);
    spawnRing.userData.noVfxDepth = true;
    this.scene.add(spawnRing);
  }

  private buildPlayer() {
    const make = (key: string, state: 'idle' | 'walk' | 'attack', frame: number) => {
      const tex = new THREE.CanvasTexture(bakeAvatarCanvas(this.profile.appearance, state, frame));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      this.playerTextures[key] = tex;
    };
    for (let f = 0; f < 2; f++) make(`idle_${f}`, 'idle', f);
    for (let f = 0; f < 4; f++) make(`walk_${f}`, 'walk', f);
    for (let f = 0; f < 2; f++) make(`attack_${f}`, 'attack', f);

    const h = 2.25;
    const w = h * (64 / 96);
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0);
    this.playerMat = new THREE.MeshBasicMaterial({
      map: this.playerTextures['idle_0'],
      transparent: true,
      alphaTest: 0.1,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    this.playerMesh = new THREE.Mesh(geo, this.playerMat);
    this.scene.add(this.playerMesh);
    this.standOnFloor(this.playerMesh, this.playerMat);

    const shGeo = new THREE.CircleGeometry(0.55, 18);
    this.playerShadow = new THREE.Mesh(
      shGeo,
      new THREE.MeshBasicMaterial({ color: 0x05050a, transparent: true, opacity: 0.45 }),
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.scale.set(1, 0.55, 1);
    this.playerShadow.visible = this.preset.shadows && !this.field;
    this.playerShadow.userData.noVfxDepth = true;
    this.scene.add(this.playerShadow);

    this.playerTagEl = document.createElement('div');
    this.playerTagEl.textContent = this.profile.nickname;
    this.playerTagEl.style.cssText =
      'position:absolute;transform:translate(-50%,-100%);font-size:11px;font-weight:700;color:#F4F1EA;text-shadow:0 1px 3px #000,0 0 2px #15101F;white-space:nowrap;';
    this.overlayEl.appendChild(this.playerTagEl);
    if (this.field) {
      const track = document.createElement('div');
      track.style.cssText = 'width:60px;height:6px;margin:2px auto 0;background:#181622;border:1px solid #0B0A10;border-radius:2px;overflow:hidden;';
      this.hpFill = document.createElement('div');
      this.hpFill.style.cssText = 'width:100%;height:100%;background:#4ADE80;transition:width .25s ease-out;';
      track.appendChild(this.hpFill);
      this.playerTagEl.appendChild(track);
    }
  }

  private standOnFloor(body: THREE.Mesh, mat: THREE.MeshBasicMaterial) {
    this.standing.push({ body, light: lightFromFloor(mat) });
  }

  private buildParty() {
    this.party = new PracticeParty(
      {
        scene: this.scene,
        overlay: this.overlayEl,
        tag: this.playerTagEl,
        shadows: this.preset.shadows,
        drawBody: () => drawDummyCanvas(false, false, true),
        toWorld: this.toWorld,
        stands: (body, mat) => this.standOnFloor(body, mat),
        priest: () => ({ x: this.playerX, y: this.playerY }),
        healed: (at, amount) => this.spawnFloating(at.x, at.y, 2.5, `+${amount}`, '#86EFAC', 14),
      },
      this.maxHp,
    );
  }

  private buildCharm() {
    const scene = this;
    this.charm = new PracticeCharm({
      overlay: this.overlayEl,
      bodies: this.dummies,
      canAct: (id) => this.crowd.canAct(id) && !this.motionHolds(id),
      pace: (id) => this.crowd.moveMult(id),
      place: (id, x, y) => this.placeInRoad(this.dummies.find((d) => d.id === id)!, x, y),
      toWorld: this.toWorld,
      castVfx: (ev) => this.showVfx(ev),
      text: (at, up, text, color, size) => this.spawnFloating(at.x, at.y, up, text, color, size),
      sound: (what) => (what === 'blow' ? audioManager.playHit() : audioManager.playMagic()),
      shake: (sec) => this.host.fx.shake(sec),
      blowDamage: (id) => {
        const atk = this.dummies.find((d) => d.id === id)?.atk;
        return atk === undefined ? ENEMY_HIT_DAMAGE : computeEnemyHitDamage(atk, this.def);
      },
      // moving enemies walk back to the fight on their own, not home
      get sendsHome() {
        return !scene.field && !scene.movingEnemies;
      },
    });
  }

  /** An effect of this player's: here, and for whoever else is in the field. */
  private showVfx(ev: SkillVfxEvent): boolean {
    this.field?.showed(ev);
    return this.vfx3d.cast(ev, 0);
  }

  /** Pulled or led there by a skill. */
  private placeInRoad(d: Dummy3D, x: number, y: number) {
    const at = this.keepX(x, 80);
    this.placeDummy(d, at, this.keepY(at, y));
    this.field?.moved(d.id, d.x, d.y);
  }

  private placeDummy(d: Dummy3D, x: number, y: number) {
    d.x = x;
    d.y = y;
    const pos = this.toWorld(x, y, 0);
    d.mesh.position.copy(pos);
    d.shadow.position.set(pos.x, pos.y + 0.02, pos.z);
  }

  private buildDummies() {
    const specs: Array<{ id: string; label: string; x: number; y: number; isBoss: boolean; bodyRadius: number }> = [
      { id: 'dummy_center', label: '중앙 허수아비', x: 565, y: 428, isBoss: false, bodyRadius: 16 },
      { id: 'dummy_top', label: '상단 허수아비', x: 660, y: 374, isBoss: false, bodyRadius: 16 },
      { id: 'dummy_boss', label: '보스 허수아비', x: 695, y: 482, isBoss: true, bodyRadius: 36 },
    ];

    for (const sp of specs) {
      const normalTex = new THREE.CanvasTexture(drawDummyCanvas(sp.isBoss, false));
      const flashTex = new THREE.CanvasTexture(drawDummyCanvas(sp.isBoss, true));
      for (const tex of [normalTex, flashTex]) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
      }

      this.addDummy({ ...sp, height: sp.isBoss ? 2.85 : 2.05, aspect: 64 / 96, maxHp: DUMMY_MAX_HP, normalTex, flashTex });
    }
  }

  private addFieldEnemy({ picture, hp, ...enemy }: FieldEnemy) {
    const { width, height } = picture.image as { width: number; height: number };
    this.addDummy({ ...enemy, aspect: width / height, normalTex: picture });
    this.dummies[this.dummies.length - 1].hp = hp;
  }

  private addDummy(sp: Pick<Dummy3D, 'id' | 'label' | 'x' | 'y' | 'isBoss' | 'bodyRadius' | 'height' | 'maxHp' | 'atk' | 'normalTex' | 'flashTex'> & { aspect: number }) {
      const { normalTex, flashTex, height: h } = sp;
      const w = h * sp.aspect;
      const geo = new THREE.PlaneGeometry(w, h);
      geo.translate(0, h / 2, 0);
      const mat = new THREE.MeshBasicMaterial({ map: normalTex, transparent: true, alphaTest: 0.1, depthWrite: true, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      const pos = this.toWorld(sp.x, sp.y, 0);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.standOnFloor(mesh, mat);

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(sp.isBoss ? 0.92 : 0.55, 18),
        new THREE.MeshBasicMaterial({ color: 0x05050a, transparent: true, opacity: 0.48 }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.scale.set(1, 0.55, 1);
      shadow.position.set(pos.x, pos.y + 0.02, pos.z);
      shadow.visible = this.preset.shadows && !this.field;
      shadow.userData.noVfxDepth = true;
      this.scene.add(shadow);

      // Projected HUD container (CC badge + Fragrance pips + Label + HP bar)
      const hudEl = document.createElement('div');
      hudEl.style.cssText =
        'position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;white-space:nowrap;';

      const ccEl = document.createElement('div');
      ccEl.style.cssText = 'font-size:11px;font-weight:800;text-shadow:0 1px 3px #000;min-height:13px;';

      const pipsEl = document.createElement('div');
      pipsEl.style.cssText = 'display:flex;gap:3px;min-height:10px;align-items:center;';

      const labelEl = document.createElement('div');
      labelEl.textContent = sp.label;
      labelEl.style.cssText = `font-size:${sp.isBoss ? 11 : 10}px;font-weight:700;color:${sp.isBoss ? '#FDE68A' : '#E2E8F0'};text-shadow:0 1px 3px #000,0 0 2px #15101F;`;

      const hpTrack = document.createElement('div');
      hpTrack.style.cssText = `position:relative;width:${sp.isBoss ? 76 : 52}px;height:6px;background:#181622;border:1px solid #0B0A10;border-radius:2px;overflow:hidden;`;
      const hpTrailEl = document.createElement('div');
      hpTrailEl.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;background:#FDE3C2;';
      const hpFillEl = document.createElement('div');
      hpFillEl.style.cssText = 'position:relative;width:100%;height:100%;background:#EF4444;';
      hpTrack.append(hpTrailEl, hpFillEl);

      hudEl.append(ccEl, pipsEl, labelEl, hpTrack);
      this.overlayEl.appendChild(hudEl);

      this.dummies.push({
        id: sp.id,
        label: sp.label,
        homeX: sp.x,
        homeY: sp.y,
        x: sp.x,
        y: sp.y,
        hp: sp.maxHp,
        maxHp: sp.maxHp,
        atk: sp.atk,
        isBoss: sp.isBoss,
        bodyRadius: sp.bodyRadius,
        height: h,
        hurtFlash: 0,
        whiteShown: false,
        tintLeft: 0,
        tintSec: 0,
        tinted: false,
        squashTimer: 0,
        squashAmp: 0,
        tiltAmp: 0,
        recoilDir: 1,
        appliedTilt: 0,
        appliedFall: 0,
        appliedLiftY: 0,
        jitter: null,
        hpTrailEl,
        hpTrail: new HpTrail(),
        // nothing shown yet: the first frame snaps both bars into place
        hpShown: -1,
        hpTrailShown: -1,
        mesh,
        mat,
        normalTex,
        flashTex,
        shadow,
        hudEl,
        hpFillEl,
        pipsEl,
        ccEl,
        markStacks: 0,
        markId: '',
      });
  }

  private keepX(x: number, margin = 60): number {
    const road = this.field?.road(x);
    return road ? Math.max(road.left, Math.min(road.right, x)) : Math.max(margin, Math.min(ARENA_W - margin, x));
  }

  private keepY(x: number, y: number): number {
    const road = this.field?.road(x);
    return road ? Math.max(road.top, Math.min(road.bottom, y)) : Math.max(ROAD_TOP_Y + 8, Math.min(ROAD_BOTTOM_Y - 6, y));
  }

  /** In a field the player is one of those a heal can reach. */
  private readonly self: PartyMember = (() => {
    const scene = this;
    return {
      id: 'self',
      get hp() {
        return scene.hp;
      },
      get maxHp() {
        return scene.maxHp;
      },
      at: () => ({ x: scene.playerX, y: scene.playerY }),
      heal: (amount: number) => scene.host.healPlayer(amount),
    };
  })();

  private beginFight(enemies: readonly FieldEnemy[]) {
    this.stopFight();
    for (const d of this.dummies) this.dropDummy(d);
    for (const f of this.fading) this.dropDummy(f.d);
    this.dummies.length = 0;
    this.fading.length = 0;
    this.hp = this.maxHp;
    this.facing = 1;
    this.eightWay.look(1);
    for (const e of enemies) this.addFieldEnemy(e);
    this.emitHud();
  }

  /** Those who fell are no targets any more; they fade where they stood. */
  private reapFallen(dt: number) {
    for (let i = this.dummies.length - 1; i >= 0; i--) {
      const d = this.dummies[i];
      if (!d.fallen) continue;
      this.dummies.splice(i, 1);
      this.crowd.forget(d.id);
      if (this.lockedId === d.id) this.lockedId = null;
      d.hudEl.remove();
      if (d.bodyRing) d.bodyRing.visible = false;
      this.field?.unshade(d.mesh);
      this.fading.push({ d, left: FALL_SEC });
    }
    for (let i = this.fading.length - 1; i >= 0; i--) {
      const f = this.fading[i];
      f.left -= dt;
      f.d.mat.opacity = Math.max(0, f.left / FALL_SEC);
      if (f.left > 0) continue;
      this.dropDummy(f.d);
      this.fading.splice(i, 1);
    }
  }

  private dropDummy(d: Dummy3D) {
    this.crowd.forget(d.id);
    this.field?.unshade(d.mesh);
    this.scene.remove(d.mesh, d.shadow);
    const stood = this.standing.findIndex((it) => it.body === d.mesh);
    if (stood >= 0) this.standing.splice(stood, 1);
    for (const m of [d.mesh, d.shadow, d.bodyRing]) {
      if (!m) continue;
      m.removeFromParent();
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    d.hudEl.remove();
  }

  private buildAimMarks() {
    const flat = (geo: THREE.BufferGeometry, color: number, opacity: number) => {
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
      );
      mesh.visible = false;
      mesh.userData.noVfxDepth = true;
      this.scene.add(mesh);
      return mesh;
    };
    this.aimGuide = new SkillAimGuide(this.scene, WORLD_SCALE, this.toWorld);
    this.lockRing = flat(new THREE.RingGeometry(0.86, 1, 32), LOCK_COLOR, 0.95);
    this.pickRing = flat(new THREE.RingGeometry(0.9, 1, 32), PICK_COLOR, 0.7);
    this.reticle = flat(new THREE.RingGeometry(0.2, 0.27, 24), 0xf4f1ea, 0.7);
    for (const d of this.dummies) {
      const r = d.bodyRadius * WORLD_SCALE;
      d.bodyRing = flat(new THREE.RingGeometry(r - 0.05, r + 0.03, 32), 0x4ade80, 0.95);
    }
    this.wayMark = flat(new THREE.CircleGeometry(0.24, 3), 0xf4f1ea, 0.75);
    this.slash = flat(new THREE.RingGeometry(1.5, 2.5, 24, 1, -Math.PI / 3, (Math.PI * 2) / 3), 0xfff1c4, 0.8);
  }

  private placeRing(ring: THREE.Mesh, d: Dummy3D | null, color: number) {
    ring.visible = d !== null;
    if (!d) return;
    ring.position.copy(this.toWorld(d.x, d.y, 0.1));
    ring.scale.setScalar(d.bodyRadius * WORLD_SCALE + 0.35);
    (ring.material as THREE.MeshBasicMaterial).color.setHex(color);
  }

  /** Where the mouse ray meets the floor, in combat coordinates. Redone each frame because the camera follows. */
  private updateAim() {
    if (!this.mouse) return;
    this.pointerNdc.set((this.mouse.x / this.cssW) * 2 - 1, 1 - (this.mouse.y / this.cssH) * 2);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.field) this.groundPlane.constant = -this.toWorld(this.playerX, this.playerY).y;
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, this.groundHit)) return;
    this.aim.x = this.groundHit.x / WORLD_SCALE + ORIGIN_X;
    this.aim.y = this.groundHit.z / (WORLD_SCALE * Z_STRETCH) + ORIGIN_Z;
    if (this.faceTargetTimer <= 0 && Math.abs(this.aim.x - this.playerX) > 6) this.facing = this.aim.x > this.playerX ? 1 : -1;
  }

  /** Unit vector to a floor point, depth weighted like the hit tests; null when standing on it. */
  private directionTo(p: { x: number; y: number }): { x: number; y: number } | null {
    const dx = p.x - this.playerX;
    const dy = (p.y - this.playerY) * Z_STRETCH;
    const len = Math.hypot(dx, dy);
    return len > 1 ? { x: dx / len, y: dy / len } : null;
  }

  /** Skills go toward the mouse; on touch, toward the enemy the attack button would hit. */
  private aimDirection(): { x: number; y: number } {
    if (this.keyboard) return this.eightWay.way;
    const at = this.mouse ? this.aim : this.pickTarget();
    return (at && this.directionTo(at)) || { x: this.facing, y: 0 };
  }

  private inRange(def: ClassSkillDef, d: Dummy3D): boolean {
    return this.groundDistance(d) <= def.range + d.bodyRadius;
  }

  private groundDistance(d: Dummy3D): number {
    return Math.hypot(d.x - this.playerX, (d.y - this.playerY) * Z_STRETCH);
  }

  /** From the mouse to an enemy's body on screen, and how tall that body is there (css px). */
  private mouseDistance(d: Dummy3D, mouse: { x: number; y: number }): { dist: number; tall: number } {
    const { x, y, z } = d.mesh.position;
    const foot = this.projectToScreen(x, y, z);
    const head = this.projectToScreen(x, y + d.height, z);
    if (!foot.visible) return { dist: Infinity, tall: 1 };
    const nearestY = Math.max(head.y, Math.min(foot.y, mouse.y));
    return { dist: Math.hypot(mouse.x - foot.x, mouse.y - nearestY), tall: Math.max(1, foot.y - head.y) };
  }

  private nearestBy(from: readonly Dummy3D[], distance: (d: Dummy3D) => number): Dummy3D | null {
    return from.reduce<Dummy3D | null>((a, b) => (!a || distance(b) < distance(a) ? b : a), null);
  }

  private lockedDummy(): Dummy3D | null {
    return this.dummies.find((d) => d.id === this.lockedId) ?? null;
  }

  /** Whom a click goes for: the enemy at the mouse, else the one already locked, else the nearest in range. */
  private pickTarget(): Dummy3D | null {
    if (this.keyboard) return null; // no enemy is picked: it goes the way they look
    const { mouse } = this;
    if (mouse) {
      const near = this.dummies.filter((d) => {
        const { dist, tall } = this.mouseDistance(d, mouse);
        return dist <= tall * LOCK_GRAB_RATIO;
      });
      if (near.length > 0) return this.nearestBy(near, (d) => this.mouseDistance(d, mouse).dist);
    }
    const locked = this.lockedDummy();
    if (locked && this.inRange(this.basic, locked)) return locked;
    return this.nearestBy(this.dummies.filter((d) => this.inRange(this.basic, d)), (d) => this.groundDistance(d));
  }

  /** The enemy a targeted skill (리본 휘감기) goes at: of those it can reach, the nearest to the mouse. */
  private skillTarget(def: ClassSkillDef): Dummy3D | null {
    const { mouse } = this;
    const reachable = this.dummies.filter((d) => this.inRange(def, d));
    if (mouse) return this.nearestBy(reachable, (d) => this.mouseDistance(d, mouse).dist);
    return reachable.find((d) => d.id === this.lockedId) ?? this.nearestBy(reachable, (d) => this.groundDistance(d));
  }

  /** Where a skill goes if cast now; null when it needs an enemy and none is in reach. */
  private skillCastAt(def: ClassSkillDef): SkillCastAt | null {
    if (def.aimMode === 'target') {
      const target = this.skillTarget(def);
      return target && { aim: this.directionTo(target) ?? { x: this.facing, y: 0 } };
    }
    return { aim: this.aimDirection(), place: def.aimMode === 'place' ? this.placePoint(def) : undefined };
  }

  private movementInput(): { x: number; y: number } {
    if (this.field?.locked) return { x: 0, y: 0 };
    let x = this.virtualDir.x;
    let y = this.virtualDir.y;
    if (isAnyCodePressed(this.keys, this.keyboard ? ARROW_KEYS.left : WASD_KEYS.left)) x -= 1;
    if (isAnyCodePressed(this.keys, this.keyboard ? ARROW_KEYS.right : WASD_KEYS.right)) x += 1;
    if (isAnyCodePressed(this.keys, this.keyboard ? ARROW_KEYS.up : WASD_KEYS.up)) y -= 1;
    if (isAnyCodePressed(this.keys, this.keyboard ? ARROW_KEYS.down : WASD_KEYS.down)) y += 1;
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  private renderMarkPipsDom(el: HTMLDivElement, markId: string, stacks: number) {
    el.innerHTML = '';
    const n = Math.max(0, Math.min(3, stacks));
    if (markId === 'red_knot') {
      const fill = n >= 3 ? '#F3C98B' : '#E11D48';
      for (let i = 0; i < n; i++) {
        const pip = document.createElement('span');
        pip.style.cssText = `display:inline-flex;align-items:center;justify-content:center;font-size:11px;line-height:1;color:${fill};text-shadow:0 0 4px ${fill},0 1px 2px #2A0A14;`;
        pip.textContent = '♥';
        el.appendChild(pip);
      }
      return;
    }
    if (markId === 'spirit_brand') {
      const pip = document.createElement('span');
      pip.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;font-size:12px;line-height:1;color:#4ADE80;text-shadow:0 0 6px #22C55E,0 1px 2px #064E3B;';
      pip.textContent = '◈';
      el.appendChild(pip);
      return;
    }
    const fill = n >= 3 ? '#D8B4FE' : '#A855F7';
    for (let i = 0; i < n; i++) {
      const pip = document.createElement('span');
      pip.style.cssText = `display:inline-block;width:7px;height:7px;background:${fill};border:1.5px solid #15101F;transform:rotate(45deg);box-shadow:0 0 4px ${fill};`;
      el.appendChild(pip);
    }
  }

  private applyDummyDamage(d: Dummy3D, rawDmg: number, heavy: boolean, meta: HitMeta = {}) {
    if (d.fallen) return;
    const { crit } = this;
    // the rule of the automatic dungeon; on the practice floor (no gear) every heavy blow counts as a critical hit,
    // so `rolled` keeps apart the ones that were luck, for the knockdown
    const rolled = this.skillRt.forceCrit || Math.random() < (crit ? (heavy ? 0.35 : 0.22) + crit.chance : 0) + this.skillRt.bonusCritPct / 100;
    const isCrit = rolled || (!crit && heavy);
    const motion = this.activeMotion;
    // a body lying on the ground takes half
    const otg = motion?.isLying(d.id) ? 0.5 : 1;
    const mult = this.skillRt.damageTakenMultOf(d.id) * this.skillRt.playerAtkMult(this.playerX, this.playerY)
      * (!crit ? 1 : isCrit ? crit.mult : 0.92 + Math.random() * 0.16) * otg;
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    if (this.field) {
      // it falls once the field says so; the field hears of it below, with the way it went
      d.hp = Math.max(0, d.hp - dmg);
    } else {
      d.hp = Math.max(1, d.hp - dmg);
      if (d.hp < d.maxHp * DUMMY_REFILL_RATIO) d.hp = d.maxHp;
    }
    this.totalDamage += dmg;

    const context = { ...this.hitContext, ...meta };
    const isDot = this.skillRt.dotTick;
    const tier = classifyHitTier({ heavy, isCrit, isDot, isFinisher: context.isFinisher, isUltimate: context.isUltimate });
    const spec = HIT_FEEL_SPECS[tier];
    // the way the blow went, on the floor
    const fromX = context.fromX ?? this.playerX;
    const fromY = context.fromY ?? this.playerY;
    const way = context.dir ?? { x: d.x - fromX, y: (d.y - fromY) * Z_STRETCH };
    const len = Math.hypot(way.x, way.y);
    const [dirX, dirZ] = len > 1e-3 ? [way.x / len, way.y / len] : [this.facing, 0];
    this.struck.push({ id: d.id, dirX, dirZ });
    const multiHit = !!context.multiHit || this.skillRt.isChanneling();
    // the field's enemies answer by the same rules as the moving practice enemies: a lucky roll, not the floor's
    // every-heavy-blow-is-critical, is what a heavy blow needs to floor one
    this.field?.dealt(d.id, dmg, {
      heavy, crit: rolled, ultimate: !!context.isUltimate, dot: isDot, multi: multiHit, finisher: !!context.isFinisher, dirX, dirZ,
    });

    // a melee swing holds with what it struck; shots and spells do not hold the caster
    const melee = this.profile.classId === 'knight' && !context.dir;
    this.hitstop.trigger(d.id, tier, dirX, dirZ, { freezeAttacker: melee });
    d.hurtFlash = Math.max(d.hurtFlash, spec.flashWhiteSec);
    if (spec.flashTintSec > 0) d.tintLeft = d.tintSec = spec.flashTintSec;
    const give = d.isBoss ? BOSS_RECOIL : 1;
    this.recoil(d, spec.squashAmp * give, spec.tiltRad * give, dirX);
    if (motion) {
      // after the hold is set, so the push waits out the hold
      const res = motion.onHit(d.id, {
        isBoss: d.isBoss,
        tier,
        dirX,
        dirZ,
        heavy,
        isCrit: rolled,
        isDot,
        isUltimate: context.isUltimate,
        isFinisherHeavy: !!context.isFinisher && heavy,
        multiHit,
        frozen: this.hitstop.targetFrozen(d.id),
      });
      if (res.canceledAttack) {
        this.spawnFloating(d.x, d.y, d.height + 0.7, '공격 취소!', '#FDE68A', 17);
        audioManager.playThud(0.85);
        if (this.shakeMuted === 0) this.cameraRig.addImpact('heavy', dirX, dirZ);
      }
    }

    this.damageNumbers.spawnDamage(this.toWorld(d.x, d.y, d.height * 0.85), dmg, { tier, isCrit, targetId: d.id, dirX, accentColor: this.impact.tint });
    const batch = this.impactBatch;
    if (batch) {
      batch.count += 1;
      batch.crit ||= isCrit;
      if (tierRank(tier) > tierRank(batch.tier)) Object.assign(batch, { tier, dirX, dirZ });
    } else this.answerImpact(tier, isCrit, 1, dirX, dirZ);
  }

  /** The camera and the sound of a blow, or of one sweep over many. */
  private answerImpact(tier: HitFeelTier, crit: boolean, count: number, dirX: number, dirZ: number) {
    // a cast whose own shakes are silenced does not shake by its blows either
    if (this.shakeMuted === 0 && tier !== 'dot') this.cameraRig.addImpact(tier, dirX, dirZ);
    audioManager.playCombatImpact(tier, { crit, style: this.impact.style, targetCount: count });
  }

  /** Whatever `run` strikes at once is answered as one impact. */
  private inOneImpact<T>(run: () => T): T {
    if (this.impactBatch) return run();
    const batch = { tier: 'dot' as HitFeelTier, crit: false, count: 0, dirX: 0, dirZ: 0 };
    this.impactBatch = batch;
    try {
      return run();
    } finally {
      this.impactBatch = null;
      if (batch.count > 0) this.answerImpact(batch.tier, batch.crit, batch.count, batch.dirX, batch.dirZ);
    }
  }

  /** Runs a cast; what it lands at once, and the shots it fires, know what it was. */
  private withHitContext<T>(context: HitContext, run: () => T): T {
    const before = this.hitContext;
    this.hitContext = context;
    try {
      return run();
    } finally {
      this.hitContext = before;
    }
  }

  /** Runs a cast whose own screen shakes are not wanted. */
  private withoutShake<T>(run: () => T): T {
    const { shake } = this.host.fx;
    this.host.fx.shake = () => {};
    this.shakeMuted += 1;
    try {
      return run();
    } finally {
      this.shakeMuted -= 1;
      this.host.fx.shake = shake;
    }
  }

  /** A springy squash and a lean away from the blow; a weaker one does not cut a stronger one short. */
  private recoil(d: Dummy3D, amp: number, tilt: number, dirX: number) {
    const left = d.squashTimer / SQUASH_SEC;
    if (d.squashTimer > 0 && d.squashAmp * left > amp) return;
    d.squashTimer = SQUASH_SEC;
    d.squashAmp = amp;
    d.tiltAmp = tilt;
    d.recoilDir = dirX < 0 ? -1 : 1;
  }

  /** The knight's blows hold a little longer than their tier: himself and whatever he struck this frame. */
  private holdStrike(sec: number) {
    const hold = Math.min(sec, HIT_FEEL_SPECS.finisher.hitstopSec);
    this.hitstop.trigger(null, 'heavy', 0, 0, { freezeAttacker: true, overrideSec: hold });
    for (const s of this.struck) this.hitstop.trigger(s.id, 'heavy', s.dirX, s.dirZ, { overrideSec: hold });
  }

  /**
   * A body's look this frame: squash and flash, then the field's own pose, then what sits on top of it. The tilt and
   * the shiver added last frame are taken off first, so the field's pose never builds on them; the coloured flash
   * comes after the pose, which would otherwise paint over it (a white flash above 2 it leaves alone).
   */
  private poseDummy(d: Dummy3D, dt: number) {
    const frozen = this.hitstop.targetFrozen(d.id);
    d.mesh.rotation.z -= d.appliedTilt + d.appliedFall;
    d.appliedTilt = 0;
    d.appliedFall = 0;
    if (d.jitter) {
      // moved since, by the field or a skill: the new place is already clean
      if (d.mesh.position.x === d.jitter.atX && d.mesh.position.z === d.jitter.atZ) {
        d.mesh.position.x -= d.jitter.x;
        d.mesh.position.z -= d.jitter.z;
      }
      d.jitter = null;
    }
    if (d.tinted) {
      d.mat.color.setScalar(1);
      d.tinted = false;
    }

    // held: the flash and the squash wait where they are
    if (!frozen) {
      if (d.hurtFlash > 0) d.hurtFlash = Math.max(0, d.hurtFlash - dt);
      else d.tintLeft = Math.max(0, d.tintLeft - dt);
      d.squashTimer = Math.max(0, d.squashTimer - dt);
    }
    const white = d.hurtFlash > 0;
    if (white !== d.whiteShown) {
      d.whiteShown = white;
      if (d.flashTex) d.mat.map = white ? d.flashTex : d.normalTex;
      else d.mat.color.setScalar(white ? 2.6 : 1);
    }

    let tilt = 0;
    if (d.squashTimer > 0) {
      // held: locked at the full blow, no easing at all; let go: snaps back with a hard ease-out, no wobble
      const t = 1 - d.squashTimer / SQUASH_SEC;
      const k = frozen ? 1 : Math.pow(Math.max(0, 1 - t), 2.2);
      const s = d.squashAmp * k;
      d.mesh.scale.set(1 + s, 1 - s * 0.75, 1);
      // the top goes with the blow
      tilt = -d.recoilDir * d.tiltAmp * 1.15 * k;
    } else {
      d.mesh.scale.setScalar(this.field ? 1 + 0.023 * Math.sin(this.elapsed * 2 + d.homeX) : 1);
    }

    this.field?.pose(d.id, d.mesh, d.mat, frozen);
    this.field?.shade(d.mesh, d.normalTex, d.height);

    // 「움직이는 적」: falling over, the lean back before a blow, and the bob of walking (the practice floor is flat at 0)
    let fall = 0;
    if (!this.field) {
      const m = this.activeMotion?.getState(d.id);
      fall = m?.fallAngle ?? 0;
      const lift = m?.liftY ?? 0;
      if (m?.phase === 'windup') tilt += m.facing * WINDUP_LEAN * Math.min(1, (1 - m.phaseLeft / m.phaseSec) * 1.6);
      // a fall is due: it reels off balance away from the blow, right before it goes over
      if (m?.knockdownPending) tilt += -Math.sign(m.knockdownDirX || 1) * KNOCKDOWN_REEL_LEAN;
      const bob = m?.phase === 'chase' ? Math.abs(Math.sin(m.walkCycle)) * WALK_BOB : 0;
      d.mesh.position.y = lift + bob;
      d.appliedLiftY = lift + bob;
      const shade = 1 / (1 + lift * 0.35);
      d.shadow.scale.set(shade, 0.55 * shade, 1);
    }
    // a charmed body leaning into its blow: one more turn in the same pass, never set outright
    tilt += this.charm?.leanOf(d.id) ?? 0;
    if (tilt !== 0 || fall !== 0) {
      d.mesh.rotation.z += fall + tilt;
      d.appliedTilt = tilt;
      d.appliedFall = fall;
    }
    if (frozen) {
      const j = this.hitstop.targetJitterOffset(d.id, this.elapsed);
      d.mesh.position.x += j.x;
      d.mesh.position.z += j.z;
      d.jitter = { x: j.x, z: j.z, atX: d.mesh.position.x, atZ: d.mesh.position.z };
    }
    // the second stage of the flash: a solid class tint that goes off all at once
    if (!white && d.tintLeft > 0 && d.tintSec > 0) {
      d.mat.color.lerp(this.tintColor, TINT_FLASH_MIX);
      d.tinted = true;
    }
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, dmg: number, color: number, opts?: SkillProjectileOpts & { radius?: number; targetId?: string; seeks?: boolean }) {
    let mesh: THREE.Mesh | undefined;
    if (!opts?.vfxId) {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshBasicMaterial({ color }),
      );
      const pos = this.toWorld(x, opts?.groundY ?? this.playerY, 1.0);
      mesh.position.copy(pos);
      this.scene.add(mesh);
    }
    const groundY = opts?.groundY ?? this.playerY;
    const elevPx = Math.max(0, groundY - y);
    this.projectiles.push({
      x,
      y,
      groundY,
      groundVy: opts?.groundVy ?? 0,
      elevPx,
      radius: opts?.radius,
      targetId: opts?.targetId,
      seeker: opts?.seeks ? { ...newSeeker(), aim: { x: vx, y: opts.groundVy ?? 0 } } : undefined,
      vfxTag: opts?.vfxTag,
      vx,
      vy,
      dmg,
      life: opts?.life ?? 0.9,
      halfZ: opts?.halfZ ?? 52,
      halfWidth: opts?.halfWidth,
      pierce: opts?.pierce,
      hitIds: new Set(),
      rehitSec: opts?.rehitSec,
      nextHit: new Map(),
      onEnd: opts?.onEnd,
      onHit: opts?.onHit,
      onExpire: opts?.onExpire,
      mesh,
      feel: this.hitContext,
    });
  }

  private spawnAfterimage() {
    if (!this.playerMesh || !this.playerMat?.map) return;
    const h = 2.25;
    const w = h * (64 / 96);
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0);
    const tint = this.profile.classId === 'mage' ? 0xd8b4fe : 0xe2e8f0;
    const mat = new THREE.MeshBasicMaterial({
      map: this.playerMat.map,
      color: tint,
      transparent: true,
      opacity: 0.78,
      alphaTest: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const pos = this.toWorld(this.playerX, this.playerY, 0.02);
    mesh.position.copy(pos);
    mesh.scale.x = this.facing;
    mesh.userData.noVfxDepth = true;
    this.scene.add(mesh);
    this.afterimages.push({ mesh, mat, life: 0.44, maxLife: 0.44, baseY: pos.y });
  }

  private clearAfterimages() {
    for (const a of this.afterimages) {
      this.scene.remove(a.mesh);
      a.mesh.geometry.dispose();
      a.mat.dispose();
    }
    this.afterimages.length = 0;
  }

  private spawnFloating(x: number, groundY: number, elev: number, text: string, color: string, size: number) {
    this.damageNumbers.spawnStatus(this.toWorld(x, groundY, elev), text, color, size);
  }

  /** Where an aimed skill would land right now; null for skills that need no aiming. */
  private aimArea(def: ClassSkillDef, castAt = this.skillCastAt(def)): SkillAimArea | null {
    return skillAimArea(def, {
      caster: { x: this.playerX, y: this.playerY },
      ...(castAt ?? { aim: this.aimDirection() }),
      shotRadius: SHOT_RADIUS,
    });
  }

  /** "범위" drawing of a skill that is not aimed: around the player, or its box straight ahead. */
  private selfArea(def: ClassSkillDef): Omit<SkillAimArea, 'hits'> | null {
    const caster = { x: this.playerX, y: this.playerY };
    const aim = { x: this.facing, y: 0 };
    const round = (r: number, halfWidth = r) => ({ shape: 'circle' as const, center: caster, aim, halfLength: r, halfWidth });
    const { hitbox } = def;
    if (!hitbox) {
      if (def.fx?.zone) return round(def.fx.zone.radius);
      return def.kind === 'reposition' ? round(90) : null;
    }
    const halfWidth = (hitbox.halfZ === 'ignore' ? LANE_DEPTH / 2 : hitbox.halfZ) * Z_STRETCH;
    if (hitbox.shape === 'ellipse') return round(hitbox.rangeX, halfWidth);
    const minX = hitbox.minX ?? -24;
    return {
      shape: 'box',
      center: { x: caster.x + (this.facing * (minX + hitbox.rangeX)) / 2, y: hitbox.halfZ === 'ignore' ? ORIGIN_Z : caster.y },
      aim,
      halfLength: (hitbox.rangeX - minX) / 2,
      halfWidth,
    };
  }

  private recordHitboxOverlay(def: ClassSkillDef) {
    if (!this.showHitboxes) return;
    const area = this.aimArea(def) ?? this.selfArea(def);
    if (!area) return;

    const hex = colorNum(def.color);
    const rx = area.halfLength * WORLD_SCALE;
    const rz = area.halfWidth * WORLD_SCALE;
    let geo: THREE.BufferGeometry;
    let outlineGeo: THREE.BufferGeometry;
    if (area.shape === 'circle') {
      const segs = 32;
      const pts = Array.from({ length: segs }, (_, i) => {
        const a = (i / segs) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * rx, 0.06, Math.sin(a) * rz);
      });
      geo = new THREE.CircleGeometry(1, segs);
      geo.rotateX(-Math.PI / 2);
      geo.scale(rx, 1, rz);
      outlineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    } else {
      geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
      geo.rotateX(-Math.PI / 2);
      outlineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-rx, 0.06, -rz),
        new THREE.Vector3(rx, 0.06, -rz),
        new THREE.Vector3(rx, 0.06, rz),
        new THREE.Vector3(-rx, 0.06, rz),
      ]);
    }
    const { x: cxWorld, z: czWorld } = this.toWorld(area.center.x, area.center.y);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.2, depthWrite: false }),
    );
    mesh.position.set(cxWorld, 0.05, czWorld);
    mesh.userData.noVfxDepth = true;
    this.scene.add(mesh);

    const outline = new THREE.LineLoop(
      outlineGeo,
      new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 }),
    );
    outline.position.set(cxWorld, 0.01, czWorld);
    mesh.rotation.y = outline.rotation.y = -Math.atan2(area.aim.y, area.aim.x);
    outline.userData.noVfxDepth = true;
    this.scene.add(outline);

    this.hitboxItems.push({ mesh, outline, life: HITBOX_FADE_SEC, maxLife: HITBOX_FADE_SEC });
  }

  // ---------- Public Controls ----------

  private fovForAspect(aspect: number): number {
    if (this.field) return this.field.fov;
    if (aspect >= 1) return CAM_DEF.fov;
    // Keep horizontal FOV usable on tall portrait phones so Witch + dummies fit together.
    const targetHalfW = 7.4;
    const dist = Math.max(18.5, this.camDist || 19.0);
    const halfH = targetHalfW / Math.max(0.35, aspect);
    const neededFov = (2 * Math.atan(halfH / dist) * 180) / Math.PI;
    return Math.min(72, Math.max(CAM_DEF.fov, neededFov));
  }

  public resize(width: number, height: number) {
    if (this.destroyed) return;
    const wasPortrait = this.cssW < this.cssH;
    this.cssW = Math.max(1, Math.round(width));
    this.cssH = Math.max(1, Math.round(height));
    const isPortrait = this.cssW < this.cssH;
    if (wasPortrait !== isPortrait) {
      this.camDist = isPortrait ? 19.0 : 13.5;
    }
    const aspect = this.cssW / this.cssH;
    this.camera.aspect = aspect;
    this.baseFov = this.fovForAspect(aspect);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.preset.maxPixelRatio));
    this.renderer.setSize(this.cssW, this.cssH, false);
    this.wiped = true;
    this.vfx3d.setViewport(this.cssW, this.cssH);
    if (wasPortrait !== isPortrait) this.updateCamera(true);
  }

  public setVirtualMove(dx: number, dy: number) {
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      this.virtualDir.x = dx / len;
      this.virtualDir.y = dy / len;
    } else {
      this.virtualDir.x = dx;
      this.virtualDir.y = dy;
    }
  }

  /** Key down: a skill to aim shows its area until the key is let go; a skill to hold and the others go off at once. */
  private pressSkill(index: number) {
    const def = this.skills[index];
    if (!def || this.field?.locked) return;
    if (def.fx?.multiHit?.hold) this.triggerSkill(index, true);
    else if (!this.keyboard && index !== MOVE_SLOT && isAimedSkill(def)) this.aimingSlot = index;
    // a press a moment before it is ready still goes off
    else if (this.castSlot(index) === 'busy') this.inputBuffer.push(BUFFERED_SLOT + index);
  }

  public releaseHeldSkill(index: number) {
    if (this.heldSlot !== index) return;
    this.heldSlot = null;
    this.skillRt.releaseHold();
  }

  private releaseSkill(index: number) {
    this.releaseHeldSkill(index);
    if (this.aimingSlot !== index) return;
    this.cancelAiming();
    this.triggerSkill(index);
  }

  private cancelAiming() {
    this.aimingSlot = null;
    this.aimGuide.hide();
  }

  private updateAimGuide() {
    const slot = this.aimingSlot;
    const picked = slot === null ? null : this.skills[slot];
    if (slot === null || !picked) return;
    const def = this.knight?.current(picked) ?? picked;
    const castAt = this.skillCastAt(def);
    const area = this.aimArea(def, castAt);
    if (!area) return;
    const ready = castAt !== null && this.heldStill <= 0 && (this.cooldowns[slot] ?? 0) <= 0 && !this.skillRt.isChanneling() && !this.knight?.blockedBy(def);
    this.aimGuide.update(area, { x: this.playerX, y: this.playerY }, this.dummies, colorNum(def.color), ready);
  }

  public triggerSkill(index: number, held = false) {
    this.castSlot(index, held);
  }

  /** `busy`: it could go off in a moment (cooldown, a cast or hold under way), so a press may wait for it. */
  private castSlot(index: number, held = false): 'fired' | 'busy' | 'refused' {
    const picked = this.skills[index];
    if (!picked || this.field?.locked) return 'refused';
    if (index === MOVE_SLOT && this.archerMove) {
      this.moveArcher(this.archerMove);
      return 'fired';
    }
    if ((this.cooldowns[index] ?? 0) > 0) return 'busy';
    const def = this.knight?.current(picked) ?? picked;
    const blocked = this.knight?.blockedBy(def);
    // a root or a parry under way ends in a moment, so the press waits for it; an empty gauge does not fill by waiting
    if (blocked === 'busy') return 'busy';
    if (blocked === 'gauge') {
      this.spawnFloating(this.playerX, this.playerY, 2.5, '여명 게이지 부족', '#A9C6FF', 13);
      return 'refused';
    }
    if ((this.skillRt.isChanneling() || this.charm?.drawing) && def.kind !== 'reposition') return 'busy';
    if (this.heldStill > 0) return 'busy';
    // it cannot hold someone who is still sliding or in the air
    if (def.fx?.rootSec && (this.archerMove?.sliding || this.archerMove?.leaping)) return 'busy';

    this.updateAim();
    const castAt = this.skillCastAt(def);
    if (!castAt) {
      this.spawnFloating(this.playerX, this.playerY, 2.5, '사거리 안에 대상 없음', '#E2E8F0', 13);
      return 'refused';
    }
    this.cooldowns[index] = this.noCooldown ? 0.15 : def.cooldownSec;
    this.attackAnim = 0.25;
    if (def.fx?.rootSec) this.attackAnim = this.heldStill = def.fx.rootSec;
    this.lastSkillName = def.name;
    this.recordHitboxOverlay(def);

    if (def.slotType === 'ultimate') {
      this.showCutIn({ slot: 0, isSelf: true, speakerName: this.profile.nickname, skillName: def.name, accentColor: def.color, cutInUrl: SEAT_ART[0].cutIn });
      this.field?.ultimate(def.id);
    }

    const context: HitContext = { isUltimate: def.slotType === 'ultimate' };
    if (this.knight) {
      this.castAt = castAt;
      try {
        this.withHitContext(context, () => this.knight!.cast(def, this.host, this.slideAim()));
      } finally {
        this.castAt = null;
      }
    } else if (def.id === ARCHER_CHARM.id && this.charm && castAt.place) {
      if (Math.abs(castAt.place.x - this.playerX) > 6) this.facing = castAt.place.x > this.playerX ? 1 : -1;
      this.attackAnim = this.faceTargetTimer = CHARM.drawSec + 0.15;
      this.charm.cast({ x: this.playerX, y: this.playerY }, castAt.place, this.directionTo(castAt.place) ?? { x: this.facing, y: 0 }, this.maxHp);
    } else if (index === MOVE_SLOT) this.castMovement(def);
    else {
      this.castAt = castAt;
      try {
        if (held) this.heldSlot = index;
        this.withHitContext(context, () => castSkill(def, this.host, this.skillRt, { held }));
      } finally {
        this.castAt = null;
      }
      this.startCastRecoil();
    }
    this.emitHud();
    return 'fired';
  }

  /** The witch and the priest give a little with each cast; the knight and cupid step instead (`ATTACK_STEP`). */
  private startCastRecoil() {
    if (this.profile.classId === 'mage' || this.profile.classId === 'healer') this.castRecoil = CAST_RECOIL.sec;
  }

  private showCutIn(cutIn: Omit<SkillCutInData, 'id'>) {
    this.cutInSeq += 1;
    this.cutInTimer = CUT_IN_SEC;
    this.activeCutIn = { ...cutIn, id: this.cutInSeq };
  }

  /** 궁수: the slide, or within its moment the leap. */
  private moveArcher(move: ArcherMove) {
    if (move.leaping || this.heldStill > 0) return;
    const leap = move.canLeap;
    if (!leap && (this.cooldowns[MOVE_SLOT] > 0 || move.sliding)) return;
    const def = leap ? ARCHER_LEAP : ARCHER_SLIDE;
    // sliding off lets go of the bow; the charm was not spent
    if (this.charm?.drawing && this.charm.letGo()) this.cooldowns[this.skills.indexOf(ARCHER_CHARM)] = this.attackAnim = 0;
    this.updateAim();
    if (leap) move.leap(this.slideAim(move.way)); // the keys first, or else on along the slide
    else {
      move.slide(this.slideAim());
      this.cooldowns[MOVE_SLOT] = this.noCooldown ? 0.15 : def.cooldownSec;
    }
    const invuln = def.fx?.move?.invulnSec;
    if (invuln) this.host.addInvuln(invuln);
    this.lastSkillName = def.name;
    this.showVfx(
      {
        kind: 'cast',
        vfxId: def.fx!.vfxId!,
        x: this.playerX,
        y: this.playerY,
        facing: move.way.x < 0 ? -1 : 1,
        // the skid lies along the slide; the circle of the leap is the same from every side
        ...(leap ? {} : { aim: move.way }),
        hitbox: leap ? NO_HITBOX : { shape: 'box', rangeX: def.fx!.move!.dist, minX: 0, halfZ: 20 },
        hits: 1,
        intervalSec: 0,
        color: colorNum(def.color),
        stillHeld: () => !move.leaping,
      },
    );
    this.emitHud();
  }

  /** Where a placed skill lands: at the mouse, no farther than its range; on touch, straight toward the target. */
  private placePoint(def: ClassSkillDef): { x: number; y: number } {
    const zone = def.fx?.zone;
    const at = this.keyboard
      ? this.pointAhead(KEYBOARD_PLACE_DIST)
      : this.mouse
      ? this.aim
      : (this.pickTarget() ?? { x: this.playerX + this.facing * (zone?.frontOffset ?? 120), y: this.playerY });
    const { x, y } = this.playerStrikePoint(def, at);
    const margin = (zone?.radius ?? def.placeRadius ?? 0) * 0.5;
    return { x: this.keepX(x, margin), y };
  }

  /** On the floor, so far the way a player without a mouse looks. */
  private pointAhead(dist: number): { x: number; y: number } {
    const { x, y } = this.eightWay.way;
    return { x: this.playerX + x * dist, y: this.playerY + (y * dist) / Z_STRETCH };
  }

  /** Without a mouse a strike from above falls on that line, as far off as the first enemy on it, like a shot would. */
  private strikeAhead(def: ClassSkillDef): { x: number; y: number } {
    const from = { x: this.playerX, y: this.playerY };
    const reached = this.dummies.flatMap((d) => {
      const { along, side } = aimedOffset(from, this.eightWay.way, d);
      return along > 0 && along <= def.range + d.bodyRadius && Math.abs(side) <= BASIC_STRIKE_RADIUS + d.bodyRadius ? [along] : [];
    });
    return this.pointAhead(reached.length > 0 ? Math.min(def.range, ...reached) : (def.fx?.targetNearest?.fallbackDist ?? def.range));
  }

  public toggleControls() {
    this.keyboard = !this.keyboard;
    keepControls(this.keyboard);
    this.stopAttacking();
    this.releaseKeys();
    this.mouse = null;
    this.eightWay.look(this.facing);
    this.emitHud();
  }

  /** A click: locks on to an enemy in range, which is then attacked on its own (see `step`). With none, one swing at the mouse. */
  public triggerBasicAttack() {
    this.tryBasicAttack();
  }

  /** False when it did not go off. */
  private tryBasicAttack(): boolean {
    if (this.field?.locked) return false;
    this.updateAim();
    const target = this.pickTarget();
    this.lockedId = target && this.inRange(this.basic, target) ? target.id : null;
    return this.swingBasic(target);
  }

  /** The basic attack waits for its beat, or for whatever holds the player. */
  private basicBusy(): boolean {
    return this.basicCd > 0 || this.heldStill > 0 || this.skillRt.isChanneling() || !!this.archerMove?.sliding || !!this.archerMove?.leaping || !!this.charm?.drawing
      // the knight swings nothing while rooted (shield up, calling the sun) or sliding
      || !!this.knight?.isRooted || !!this.knight?.isSliding;
  }

  private stopAttacking() {
    this.lockedId = null;
    this.attackHeld = false;
  }

  /** Attacks the locked enemy again as soon as possible; walking does not stop it, leaving its range does. */
  private keepAttacking() {
    const locked = this.lockedDummy();
    if (locked && this.inRange(this.basic, locked)) {
      this.swingBasic(locked);
      return;
    }
    this.lockedId = null;
    if (this.attackHeld) this.triggerBasicAttack();
  }

  /** The class's first skill at an enemy, on the basic attack's cooldown. */
  private swingBasic(target: Dummy3D | null): boolean {
    if (this.field?.locked || this.basicBusy()) return false;
    if (this.knight) return this.swingCombo(this.knight, target);
    const last = this.combo?.next() ?? false;
    const beat = BASIC_COMBO_WAIT_SEC[this.profile.classId];
    this.basicCd = this.basicWait = beat ? (last ? beat.last : beat.quick) : PRIEST_BASIC_COOLDOWN_SEC;
    const near = this.crossSwing && this.swingAim(target);
    if (this.crossSwing && near) {
      this.swingCross(this.crossSwing, near);
      return true;
    }
    const def = (last && this.finisher) || this.basic;
    this.attackAnim = 0.18 + (def.fx?.projectiles?.windupSec ?? 0);
    this.basicTargetId = target?.id ?? null;
    const dir = (target && this.directionTo(target)) || this.assistedAim(def) || this.aimDirection();
    if (target && Math.abs(target.x - this.playerX) > 6) {
      this.facing = target.x > this.playerX ? 1 : -1;
      this.faceTargetTimer = this.basicCd + 0.1;
    }
    if (this.profile.classId === 'archer') this.startAttackStep(dir, last ? ATTACK_STEP.archer.last : ATTACK_STEP.archer.quick, def.fx?.projectiles?.windupSec ?? 0);
    this.castAt = { aim: dir };
    try {
      this.withHitContext({ isFinisher: last }, () => {
        if (def.fx?.targetNearest) this.castStrike(def, target);
        else castSkill(def, this.host, this.skillRt, { keepPrimed: true });
      });
    } finally {
      this.castAt = null;
    }
    this.startCastRecoil();
    if (def.kind === 'melee_aoe') {
      this.slash.position.copy(this.toWorld(this.playerX, this.playerY, 0.08));
      this.slash.rotation.y = -Math.atan2(dir.y, dir.x);
      this.slash.visible = true;
      this.slashTimer = SLASH_SEC;
    }
    return true;
  }

  /** 성직자: which way to swing the cross, when an enemy is right in front; else null and the cross falls. */
  private swingAim(target: Dummy3D | null): { x: number; y: number } | null {
    const aim = (target && this.directionTo(target)) || this.aimDirection();
    const from = { x: this.playerX, y: this.playerY };
    const near = { ...this.crossSwing!.hitbox!, rangeX: CROSS_SWING.near };
    return (target ? [target] : this.dummies).some((d) => isTargetInAimedHitbox25D(from, aim, near, d, d.bodyRadius)) ? aim : null;
  }

  private swingCross(def: ClassSkillDef, aim: { x: number; y: number }) {
    this.basicTargetId = null;
    this.attackAnim = 0.3;
    if (Math.abs(aim.x) > 0.12) this.facing = aim.x > 0 ? 1 : -1;
    this.faceTargetTimer = 0.4;
    this.castAt = { aim };
    this.startCastRecoil();
    try {
      // the scene shakes when it lands, not when it starts
      this.withoutShake(() => castSkill(def, this.host, this.skillRt, { keepPrimed: true }));
    } finally {
      this.castAt = null;
    }
  }

  private landCrossSwing(hit: readonly SkillTarget[], aim?: { x: number; y: number }) {
    if (hit.length === 0) return;
    // the one swing of the priest's that is a blow in hand: it holds with what it struck
    for (const { id } of hit) {
      const s = this.struck.find((it) => it.id === id);
      this.hitstop.trigger(id, 'medium', s?.dirX ?? this.facing, s?.dirZ ?? 0, { freezeAttacker: true, overrideSec: 0.05 });
    }
    this.cameraRig.addLegacyShake(0.14);
    audioManager.playThud(0.7);
    for (const { x, y } of hit) this.showVfx({ kind: 'impact', vfxId: 'priest_cross_swing', x, y, aim });
  }

  /** Without a mouse the thin basic shots of the witch and cupid bend to an enemy right beside their line; they do not follow it. */
  private assistedAim(def: ClassSkillDef): { x: number; y: number } | null {
    // the orb that follows finds its own way
    if (!this.keyboard || !def.fx?.projectiles || def.fx.vfxId === 'mage_seeker_ball') return null;
    const from = { x: this.playerX, y: this.playerY };
    const seen = this.dummies.map((d) => ({ ...aimedOffset(from, this.eightWay.way, d), bodyRadius: d.bodyRadius, x: d.x, y: d.y }));
    const enemy = assistedEnemy(seen, def.range);
    return enemy && this.directionTo(enemy);
  }

  /** 기사: the next cut of the combo, at the enemy or the mouse. */
  private swingCombo(knight: KnightKit, target: Dummy3D | null): boolean {
    // without a mouse the whole combo goes the way its first cut did
    const aim = (target && this.directionTo(target)) || (this.keyboard && knight.comboAim) || this.aimDirection();
    this.castAt = { aim };
    try {
      if (target && Math.abs(target.x - this.playerX) > 6) this.facing = target.x > this.playerX ? 1 : -1;
      const wait = knight.swing(this.host);
      if (wait === null) return false;
      this.basicCd = this.basicWait = wait;
      // the cut that ends the combo leaves no way to keep for the next one
      this.startAttackStep(aim, knight.comboAim ? ATTACK_STEP.knight.quick : ATTACK_STEP.knight.last);
      this.attackAnim = Math.min(0.3, wait * 0.6);
      if (target) this.faceTargetTimer = wait + 0.1;
      else if (this.keyboard) {
        if (Math.abs(aim.x) > 0.12) this.facing = aim.x > 0 ? 1 : -1;
        this.faceTargetTimer = knight.comboAim ? COMBO_FACE_SEC.going : COMBO_FACE_SEC.done;
      }
      return true;
    } finally {
      this.castAt = null;
    }
  }

  /** 슬라이딩 goes the way you are walking; standing still, toward the mouse or the way given. */
  private slideAim(otherwise?: { x: number; y: number }): { x: number; y: number } {
    const move = this.movementInput();
    // walking up the screen covers less floor than its share of the keys says
    const x = move.x * MOVE_SPEED_X;
    const y = move.y * MOVE_SPEED_Y * Z_STRETCH;
    const len = Math.hypot(x, y);
    return len > 0.08 * MOVE_SPEED_X ? { x: x / len, y: y / len } : (otherwise ?? this.aimDirection());
  }

  private startAttackStep(aim: { x: number; y: number }, dist: number, wait = 0) {
    this.attackStep = { x: aim.x * dist, y: aim.y * dist, wait, left: ATTACK_STEP.sec };
  }

  private stepWithAttack(dt: number) {
    const step = this.attackStep;
    if (!step) return;
    step.wait -= dt;
    if (step.wait > 0) return;
    const share = Math.min(dt, step.left) / ATTACK_STEP.sec;
    step.left -= dt;
    if (step.left <= 0) this.attackStep = null;
    const inWay = this.dummies.some((d) => {
      const dx = d.x - this.playerX;
      const dz = (d.y - this.playerY) * Z_STRETCH;
      return dx * step.x + dz * step.y > 0 && Math.hypot(dx, dz) <= d.bodyRadius + STEP_GAP;
    });
    if (!inWay) this.moveBy(step.x * share, (step.y * share) / Z_STRETCH);
  }

  private moveBy(dx: number, dy: number) {
    this.playerX = this.keepX(this.playerX + dx);
    this.playerY = this.keepY(this.playerX, this.playerY + dy);
  }

  /** The practice enemy's blow fell on the player: parried, dodged or taken. */
  private takeEnemyHit(id: string, atk?: number) {
    const d = this.dummies.find((it) => it.id === id);
    if (d && this.knight?.tryParry({ id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius }, this.host, this.skillRt)) {
      this.attackAnim = 0.3;
      // a parried blow leaves the moving enemy reeling
      this.activeMotion?.onParried(id);
      return;
    }
    if (this.invulnTimer > 0) {
      this.spawnFloating(this.playerX, this.playerY, 2.5, '회피!', '#BAE6FD', 15);
      return;
    }
    this.hurtTimer = 0.18;
    this.cameraRig.addLegacyShake(0.16);
    const dmg = atk === undefined ? ENEMY_HIT_DAMAGE : computeEnemyHitDamage(atk, this.def);
    this.party?.changePriest(-dmg);
    if (this.field) this.hp = Math.max(0, this.hp - dmg);
    this.spawnFloating(this.playerX, this.playerY, 2.4, `-${dmg}`, '#FF7A7A', 17);
    audioManager.playHit();
  }

  /** A skill that drops on an enemy (성서의 구절) drops on the target, or under the mouse, no farther than its range. */
  private castStrike(def: ClassSkillDef, target: Dummy3D | null) {
    const { x, y } = this.keyboard
      ? this.playerStrikePoint(def, this.strikeAhead(def))
      : target || this.mouse
        ? this.playerStrikePoint(def, target ?? this.aim)
        : { x: this.playerX + this.facing * (def.fx?.targetNearest?.fallbackDist ?? def.range), y: this.playerY };
    const player = this.host.player;
    const { text } = this.host.fx;
    this.host.player = () => ({ x, y, facing: this.facing });
    // Every third of a second, the skill's screen shake and self popups would never stop.
    this.host.fx.text = () => {};
    try {
      this.withoutShake(() =>
        castSkill(
          {
            ...def,
            hitbox: { shape: 'ellipse', rangeX: BASIC_STRIKE_RADIUS, halfZ: BASIC_STRIKE_RADIUS / Z_STRETCH, offsetX: 0 },
            fx: { ...def.fx, targetNearest: undefined },
          },
          this.host,
          this.skillRt,
          { keepPrimed: true },
        ),
      );
    } finally {
      this.host.player = player;
      this.host.fx.text = text;
    }
  }

  /** A floor point, pulled in to the skill's range. */
  private playerStrikePoint(def: ClassSkillDef, at: { x: number; y: number }): { x: number; y: number } {
    const dx = at.x - this.playerX;
    const dy = (at.y - this.playerY) * Z_STRETCH;
    const scale = Math.min(1, def.range / Math.max(1, Math.hypot(dx, dy)));
    const x = this.playerX + dx * scale;
    const y = this.playerY + (dy * scale) / Z_STRETCH;
    return { x, y: this.field ? this.keepY(x, y) : Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, y)) };
  }

  public triggerDash() {
    this.triggerSkill(MOVE_SLOT);
  }

  /** The movement skill goes the way you are walking (up and down too); standing still, its own direction. */
  private castMovement(def: ClassSkillDef) {
    const move = this.movementInput();
    const len = Math.hypot(move.x, move.y);
    if (len <= 0.08) {
      castSkill(def, this.host, this.skillRt);
      return;
    }
    const dist = def.fx?.move?.dist ?? this.host.tuning.dashDist;
    const x = this.keepX(this.playerX + (move.x / len) * dist);
    const y = this.keepY(x, this.playerY + ((move.y / len) * dist) / Z_STRETCH);
    const { setPlayerX, hitInRadius } = this.host;
    this.host.setPlayerX = () => {
      this.playerX = x;
      this.playerY = y;
    };
    // 방패 돌진 strikes where it lands.
    if (def.kind === 'dash_stun') this.host.hitInRadius = (_cx, _cy, r, dmg, heavy) => hitInRadius(x, y, r, dmg, heavy);
    try {
      castSkill(def, this.host, this.skillRt);
    } finally {
      this.host.setPlayerX = setPlayerX;
      this.host.hitInRadius = hitInRadius;
    }
  }

  public toggleNoCooldown() {
    this.noCooldown = !this.noCooldown;
    if (this.noCooldown) {
      this.cooldowns = this.skills.map(() => 0);
    }
    this.emitHud();
  }

  public toggleShowHitboxes() {
    this.showHitboxes = !this.showHitboxes;
    if (!this.showHitboxes) this.clearHitboxMeshes();
    this.emitHud();
  }

  public toggleEnemyAttack() {
    this.enemyAttack.toggle();
    // chosen by hand: turning 「움직이는 적」 off later keeps this choice
    this.prevEnemyAttackBeforeMoving = null;
    this.emitHud();
  }

  /** Practice room only: the dummies walk, strike, are pushed back, stunned and knocked down. */
  public toggleMovingEnemies() {
    if (this.field) return;
    this.movingEnemies = !this.movingEnemies;
    // the static single blow and the walking ones never run together
    this.enemyAttack.stop();
    if (this.movingEnemies) {
      this.enemyMotion ??= new PracticeEnemyMotion({ zStretch: Z_STRETCH, minX: 90, maxX: ARENA_W - 90, minY: ROAD_TOP_Y + 10, maxY: ROAD_BOTTOM_Y - 8 });
      // turning it on means wanting to be attacked; 적 공격 off later keeps them walking without striking
      this.prevEnemyAttackBeforeMoving = this.enemyAttack.enabled ? null : false;
      this.enemyAttack.enabled = true;
    } else {
      this.stopMovingEnemies();
      // back to the static room as it was: 적 공격 only stays on if it was on before (or turned on by hand since)
      if (this.prevEnemyAttackBeforeMoving !== null) this.enemyAttack.enabled = this.prevEnemyAttackBeforeMoving;
      this.prevEnemyAttackBeforeMoving = null;
      for (const d of this.dummies) this.placeDummy(d, d.homeX, d.homeY);
    }
    this.emitHud();
  }

  /** The walking rules, only while 「움직이는 적」 is on in the practice room. */
  private get activeMotion(): PracticeEnemyMotion | null {
    return !this.field && this.movingEnemies ? this.enemyMotion : null;
  }

  /** Knocked down or reeling under 「움직이는 적」: it neither walks nor strikes, charmed or not. */
  private motionHolds(id: string): boolean {
    const motion = this.activeMotion;
    return !!motion && (motion.isDowned(id) || motion.getState(id)?.phase === 'hitstun');
  }

  /** The walking rules forget everyone, and every body stands up straight on the floor. */
  private stopMovingEnemies() {
    this.enemyMotion?.reset();
    this.enemyAttack.clearTelegraphs();
    for (const d of this.dummies) {
      d.mesh.rotation.z -= d.appliedFall;
      d.appliedFall = 0;
      d.appliedLiftY = 0;
      if (!this.field) d.mesh.position.y = 0;
    }
  }

  /** 「움직이는 적」 frame: rules step, bodies follow, circles are drawn, and blows fall. */
  private stepMovingEnemies(dt: number) {
    const motion = this.activeMotion;
    if (!motion) return;
    const actors = this.dummies.map((d) => ({
      id: d.id,
      x: d.x,
      y: d.y,
      isBoss: d.isBoss,
      bodyRadius: d.bodyRadius,
      canAct: this.crowd.canAct(d.id) && !this.charm?.holds(d.id),
      pace: this.crowd.moveMult(d.id),
    }));
    const res = motion.step(dt, actors, { x: this.playerX, y: this.playerY }, this.enemyAttack.enabled, (id) => this.hitstop.targetFrozen(id));
    for (const m of res.moves) {
      const d = this.dummies.find((it) => it.id === m.id);
      if (d && (d.x !== m.x || d.y !== m.y)) this.placeDummy(d, m.x, m.y);
    }
    this.enemyAttack.setTelegraphs(motion.telegraphs());
    if (res.landed.length > 0) {
      audioManager.playThud(0.45);
      this.cameraRig.addTrauma(0.08);
    }
    for (const strike of res.strikes) {
      const striker = this.dummies.find((d) => d.id === strike.id);
      if (striker) this.recoil(striker, 0.14, 0, this.playerX - striker.x);
      if (strike.hit) this.takeEnemyHit(strike.id);
    }
  }

  public resetArena() {
    this.party?.reset();
    this.playerX = SPAWN_X;
    this.playerY = SPAWN_Y;
    this.facing = 1;
    this.totalDamage = 0;
    this.stopFight();
    for (const d of this.dummies) {
      this.placeDummy(d, d.homeX, d.homeY);
      d.hp = d.maxHp;
      d.hurtFlash = 0;
      d.whiteShown = false;
      d.tintLeft = 0;
      d.tinted = false;
      d.squashTimer = 0;
      d.mesh.rotation.z -= d.appliedTilt;
      d.appliedTilt = 0;
      d.jitter = null;
      d.markStacks = 0;
      d.markId = '';
      d.mat.map = d.normalTex;
      d.mat.color.setScalar(1);
      d.hpShown = -1;
      d.hpTrailShown = -1;
      d.hpTrail.snap(Math.max(0, Math.min(1, d.hp / d.maxHp)));
      d.ccEl.textContent = '';
      this.renderMarkPipsDom(d.pipsEl, '', 0);
      this.crowd.forget(d.id);
    }
    this.damageNumbers.clear();
    this.cameraRig.clear();
    this.camDist = this.cssW < this.cssH ? 19.0 : 13.5;
    this.baseFov = this.fovForAspect(this.cssW / this.cssH);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.updateCamera(true);
    this.emitHud();
  }

  /** Whatever anyone has under way ends, and every skill is ready again. */
  private stopFight() {
    this.lastSkillName = null;
    this.cooldowns = this.skills.map(() => 0);
    this.activeCutIn = null;
    this.cutInTimer = 0;
    this.stopActing();
    this.enemyAttack.stop();
    this.stopMovingEnemies();
    this.hurtTimer = 0;
    this.vfx3d.clear();
    this.clearHitboxMeshes();
  }

  /** The player lets go of everything; the skills they used stay used. */
  private stopActing() {
    this.stopAttacking();
    this.cancelAiming();
    this.heldSlot = null;
    this.skillRt.clear();
    this.knight?.clear();
    this.combo?.clear();
    this.attackStep = null;
    this.archerMove?.clear();
    this.charm?.clear();
    this.heldStill = 0;
    this.attackAnim = 0;
    this.castRecoil = 0;
    this.hitstop.clear();
    this.inputBuffer.clear();
    this.clearAfterimages();
    for (const p of this.projectiles) {
      if (p.mesh) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
      }
    }
    this.projectiles.length = 0;
  }

  private clearHitboxMeshes() {
    for (const h of this.hitboxItems) {
      this.scene.remove(h.mesh, h.outline);
      h.mesh.geometry.dispose();
      (h.mesh.material as THREE.Material).dispose();
      h.outline.geometry.dispose();
      (h.outline.material as THREE.Material).dispose();
    }
    this.hitboxItems.length = 0;
  }

  // ---------- Input ----------

  private get skillCodes(): readonly string[] {
    return this.keyboard ? KEYBOARD_SKILL_CODES : PRACTICE_SKILL_CODES;
  }

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || this.inputPaused) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    const runDir = moveDirFromCode(e.code);
    if (runDir && !(this.keyboard && e.code.startsWith('Key'))) this.runInput.onKeyDown(e.code, runDir, e.repeat);

    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.keyboard && e.code === KEYBOARD_BASIC_CODE) {
      this.attackHeld = true;
      // a press a moment before the beat still lands on it
      if (!this.tryBasicAttack() && this.basicBusy() && !this.field?.locked) this.inputBuffer.push(BUFFERED_BASIC);
      return;
    }
    if (this.potions && e.code === COMBAT_KEYS.POTION_CODES[0]) return this.drinkPotion();
    const skillIdx = this.skillCodes.indexOf(e.code);
    if (skillIdx >= 0) this.pressSkill(skillIdx);
  };

  /** A buffered press goes off on the first frame it can; one that is refused outright is dropped. */
  private flushInputBuffer() {
    const action = this.inputBuffer.peek();
    if (action === null || this.inputPaused || this.field?.locked) return;
    if (action === BUFFERED_BASIC) {
      if (!this.basicBusy()) {
        this.inputBuffer.clear();
        this.tryBasicAttack();
      }
      return;
    }
    if (this.castSlot(Number(action.slice(BUFFERED_SLOT.length))) !== 'busy') this.inputBuffer.clear();
  }

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    this.runInput.onKeyUp(e.code);
    if (this.keyboard && e.code === KEYBOARD_BASIC_CODE) this.attackHeld = false;
    const skillIdx = this.skillCodes.indexOf(e.code);
    if (skillIdx >= 0) this.releaseSkill(skillIdx);
  };

  private readonly releaseKeys = () => {
    this.keys.clear();
    this.runInput.reset();
    this.virtualDir.x = 0;
    this.virtualDir.y = 0;
    this.attackHeld = false;
    this.inputBuffer.clear();
    this.cancelAiming();
    if (this.heldSlot !== null) this.releaseHeldSkill(this.heldSlot);
    this.activePointers.clear();
  };

  private readonly handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = Math.max(CAM_DEF.minDist, Math.min(CAM_DEF.maxDist, this.camDist + e.deltaY * 0.01));
  };

  private readonly handleContextMenu = (e: Event) => e.preventDefault();

  private readonly handleMouseUp = (e: PointerEvent) => {
    if (!this.keyboard && e.pointerType === 'mouse' && e.button === 0) this.attackHeld = false;
  };

  private trackMouse(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  /** Left: lock on and attack. Right: drop the skill being aimed; with none, let go of the locked enemy. */
  private pressMouse(e: PointerEvent) {
    const down = (e.buttons & (e.button === 0 ? 1 : 2)) !== 0;
    if (e.button === 0) {
      this.attackHeld = down;
      if (down) this.triggerBasicAttack();
    } else if (e.button === 2 && down) {
      if (this.aimingSlot !== null) this.cancelAiming();
      else this.stopAttacking();
    }
  }

  private readonly handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      if (this.keyboard) return;
      this.trackMouse(e);
      this.pressMouse(e);
      return;
    }
    this.mouse = null;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      const [a, b] = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y);
      this.pinchStartCamDist = this.camDist;
    }
  };

  private readonly handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      if (this.keyboard) return;
      this.trackMouse(e);
      // with one button down, the browser reports the others as moves
      if (e.button >= 0) this.pressMouse(e);
      return;
    }
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2 && this.pinchStartDist > 10) {
      const [a, b] = Array.from(this.activePointers.values());
      const cur = Math.hypot(a.x - b.x, a.y - b.y);
      const next = this.pinchStartCamDist * (this.pinchStartDist / Math.max(10, cur));
      this.camDist = Math.max(CAM_DEF.minDist, Math.min(CAM_DEF.maxDist, next));
    }
  };

  private readonly handlePointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) this.pinchStartDist = 0;
  };

  // ---------- Frame Loop ----------

  private readonly loop = (now: number) => {
    if (this.destroyed) return;
    if (!this.preset.everyFrame && !this.wiped && now - this.lastTime < FAST_FRAME_MS) {
      this.rafId = requestAnimationFrame(this.loop);
      return;
    }
    this.wiped = false;
    const dt = Math.min(MAX_FRAME_SEC, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // a blow's hold is only in how things look (see SelectiveHitstop): the fight keeps real time
    this.step(dt);
    this.render();
    // holds run down only after they were drawn: a blow struck from a key press (between frames) or mid-step is
    // shown for at least one frame, and a hold's length never depends on when in the frame its blow landed
    this.hitstop.step(dt);

    this.rafId = requestAnimationFrame(this.loop);
  };

  private step(dt: number) {
    const cdStep = dt * this.skillRt.cdHasteMult();
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i] - cdStep);
    this.basicCd = Math.max(0, this.basicCd - dt);
    if (this.mealEnds && Date.now() >= this.mealEnds) this.endMeal();
    this.combo?.tick(dt);
    this.potions?.tick(dt);
    this.struck.length = 0;
    const poseHeld = this.hitstop.attackerFrozen();
    // the swing's pose waits out the hold; its timers do not
    if (!poseHeld) this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.castRecoil = Math.max(0, this.castRecoil - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.inputBuffer.step(dt);
    this.flushInputBuffer();
    if (this.cutInTimer > 0) {
      this.cutInTimer = Math.max(0, this.cutInTimer - dt);
      if (this.cutInTimer <= 0) this.activeCutIn = null;
    }

    // Movement (rooted while channeling 피루엣 사격)
    let { x: mx, y: my } = this.movementInput();
    this.eightWay.update(mx, my, dt);
    const wasLeaping = this.archerMove?.leaping ?? false;
    const couldLeap = this.archerMove?.canLeap;
    const slide = this.knight?.slideStep(dt) ?? this.archerMove?.step(dt);
    if (slide) {
      this.moveBy(slide.x, slide.y);
      this.attackStep = null;
    } else this.stepWithAttack(dt);
    if (this.archerMove?.canLeap !== couldLeap) this.emitHud();
    this.heldStill = Math.max(0, this.heldStill - dt);
    if (this.skillRt.isChanneling() || slide || this.knight?.isRooted || this.charm?.drawing || this.heldStill > 0) {
      mx = 0;
      my = 0;
    }
    const mlen = Math.hypot(mx, my);
    if (mlen > 1) {
      mx /= mlen;
      my /= mlen;
    }
    const moving = mlen > 0.08;
    const isRunning = this.runInput.syncVelocity(moving ? mx : 0, moving ? my : 0);
    if (moving) {
      const spdMult = this.skillRt.moveSpeedMult() * (isRunning ? FIELD_RUN_SPEED_MULT : 1);
      this.moveBy(mx * MOVE_SPEED_X * spdMult * dt, my * MOVE_SPEED_Y * spdMult * dt);
      const alongCut = this.keyboard && this.knight !== null && this.faceTargetTimer > 0;
      if (!this.mouse && !alongCut && Math.abs(mx) > 0.12) this.facing = mx > 0 ? 1 : -1;
    }
    if (this.keyboard && this.knight && this.faceTargetTimer > 0 && this.faceTargetTimer <= dt) {
      const { x } = this.eightWay.way;
      if (Math.abs(x) > 0.12) this.facing = x > 0 ? 1 : -1;
    }
    this.faceTargetTimer = Math.max(0, this.faceTargetTimer - dt);
    this.updateAim();
    this.keepAttacking();
    this.reticle.visible = this.mouse !== null;
    this.wayMark.visible = this.keyboard;
    if (this.keyboard) {
      const { x, y } = this.eightWay.way;
      const at = this.pointAhead(WAY_MARK_DIST);
      this.wayMark.position.copy(this.toWorld(at.x, at.y, 0.07));
      this.wayMark.rotation.y = -Math.atan2(y, x);
    }
    if (this.mouse) this.reticle.position.copy(this.toWorld(this.aim.x, this.aim.y, 0.07));
    const locked = this.lockedDummy();
    const pick = this.pickTarget();
    this.placeRing(this.lockRing, locked, LOCK_COLOR);
    this.placeRing(this.pickRing, pick === locked ? null : pick, pick && this.inRange(this.basic, pick) ? PICK_COLOR : PICK_FAR_COLOR);
    this.updateAimGuide();
    if (this.slashTimer > 0) {
      this.slashTimer = Math.max(0, this.slashTimer - dt);
      this.slash.visible = this.slashTimer > 0;
    }

    // Player visual
    if (!poseHeld) this.animTimer += dt * (moving ? (isRunning ? 12.5 : 8) : 3);
    const frame = Math.floor(this.animTimer);
    if (this.attackAnim > 0) this.playerMat.map = this.playerTextures[`attack_${frame % 2}`];
    else if (moving) this.playerMat.map = this.playerTextures[`walk_${frame % 4}`];
    else this.playerMat.map = this.playerTextures[`idle_${frame % 2}`];
    this.playerMat.opacity = this.invulnTimer > 0 ? 0.65 : 1;
    const pPos = this.toWorld(this.playerX, this.playerY, 0);
    const up = this.archerMove?.height ?? 0;
    this.playerMesh.position.copy(pPos);
    this.playerMesh.position.y += up * WORLD_SCALE + (this.field?.down ? 0.25 : 0);
    // casting: a quick give, taller and narrower, leaning back from the spell
    const give = this.castRecoil > 0 ? Math.sin(Math.PI * (1 - this.castRecoil / CAST_RECOIL.sec)) : 0;
    const recoilY = 1 + CAST_RECOIL.stretch * give;
    this.playerMesh.scale.set(this.facing * (1 - CAST_RECOIL.squash * give), recoilY, 1);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.playerMat.color.setHex(this.field?.down ? 0x8c8c9c : this.hurtTimer > 0 ? 0xff8a8a : 0xffffff);
    // on the floor leaning back, in the air a little forward
    const lean = this.field?.down
      ? DOWN_LEAN * this.facing
      : slide
        ? Math.sign(slide.x || this.facing) * (wasLeaping ? -LEAP_LEAN : SLIDE_LEAN)
        : this.facing * CAST_RECOIL.tilt * give;
    this.playerMesh.rotation.z += (lean - this.playerMesh.rotation.z) * Math.min(1, dt * 26);
    this.playerShadow.position.set(pPos.x, pPos.y + 0.02, pPos.z);
    const shade = 1 - Math.min(0.45, up / 200); // smaller the higher they are
    this.playerShadow.scale.set(shade, 0.55 * shade, 1);

    // Subtle lantern breathing
    for (const l of this.lanterns) {
      const s = l.baseScale * (0.94 + 0.08 * Math.sin(this.elapsed * 3.1 + l.phase));
      l.mesh.scale.setScalar(s);
    }

    // Skills & VFX3D
    this.skillRt.tick(dt, this.host);
    this.knight?.tick(dt, this.host);
    this.charm?.step(dt);
    if (this.field?.locked) this.enemyAttack.stop();
    if (!this.field && this.movingEnemies) this.stepMovingEnemies(dt);
    else {
      const blow = this.field?.locked ? null : this.enemyAttack.update(dt, this.dummies, { x: this.playerX, y: this.playerY }, (id) => this.crowd.canAct(id) && !this.charm?.holds(id));
      if (blow) {
        const striker = this.dummies.find((d) => d.id === blow.id);
        if (striker) this.recoil(striker, 0.14, 0, this.playerX - striker.x);
        if (blow.hit) this.takeEnemyHit(blow.id);
      }
    }
    this.vfx3d.update(dt);
    this.party?.update(dt);
    for (const { body, light } of this.standing) this.vfx3d.floorLightAt(body.position, light);

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const prey = p.targetId ? this.dummies.find((d) => d.id === p.targetId) : undefined;
      if (prey) {
        const dx = prey.x - p.x;
        const dz = (prey.y - p.groundY) * Z_STRETCH;
        const speed = Math.hypot(p.vx, p.groundVy * Z_STRETCH);
        const dist = Math.max(1, Math.hypot(dx, dz));
        p.vx = (dx / dist) * speed;
        p.groundVy = ((dz / dist) * speed) / Z_STRETCH;
      }
      if (p.seeker && !steerSeeker(p, p.seeker, this.dummies, dt)) p.life = 0;
      p.x += p.vx * dt;
      p.groundY += p.groundVy * dt;
      p.y = p.groundY - p.elevPx + p.vy * dt;
      // Stop projectiles cleanly at the rear 3D stone wall instead of phasing behind it.
      if (p.rehitSec) {
        // an orb leans on the edge of the room until its time is up
        const edge = p.radius ?? 0;
        p.x = this.keepX(p.x, edge);
        p.groundY = this.field ? this.keepY(p.x, p.groundY) : Math.max(ROAD_TOP_Y + edge * 1.2, Math.min(ROAD_BOTTOM_Y, p.groundY));
        p.y = p.groundY - p.elevPx;
      } else if (!this.field && p.groundY <= ROAD_TOP_Y - 6) {
        p.groundY = ROAD_TOP_Y - 6;
        p.y = p.groundY - p.elevPx;
        p.life = 0;
      }
      if (p.vfxTag) {
        const way = p.seeker?.aim ?? { x: p.vx, y: p.groundVy };
        this.vfx3d.syncProjectile(p.vfxTag, p.x, p.y, p.groundY, way.x, way.y);
        if (p.seeker) this.field?.steered(p.vfxTag, p.x, p.y, p.groundY, way.x, way.y);
      }
      if (p.mesh) {
        const wp = this.toWorld(p.x, p.groundY, p.elevPx * WORLD_SCALE);
        p.mesh.position.copy(wp);
      }
      for (const d of this.dummies) {
        if (p.rehitSec ? p.life > (p.nextHit.get(d.id) ?? Infinity) : p.hitIds.has(d.id)) continue;
        if ((p.targetId && d.id !== p.targetId)) continue;
        const wide = p.halfWidth && aimedOffset({ x: p.x, y: p.groundY }, aimOfFlight(p), d);
        const touches = wide
          ? Math.abs(wide.along) <= WIDE_SHOT_HALF_LENGTH + d.bodyRadius && Math.abs(wide.side) <= p.halfWidth! + d.bodyRadius
          : p.radius !== undefined
            ? Math.hypot(d.x - p.x, (d.y - p.groundY) * Z_STRETCH) <= p.radius + d.bodyRadius
            : Math.abs(d.x - p.x) <= 24 + d.bodyRadius && Math.abs(d.y - p.groundY) <= p.halfZ + d.bodyRadius * 0.7;
        if (touches) {
          p.hitIds.add(d.id);
          if (p.rehitSec) p.nextHit.set(d.id, p.life - p.rehitSec);
          this.applyDummyDamage(d, p.dmg, false, { ...p.feel, fromX: p.x, fromY: p.groundY, dir: aimOfFlight(p), multiHit: !!p.rehitSec });
          p.onHit?.({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
          if (!p.pierce) {
            p.life = 0;
            break;
          }
        }
      }
      if (p.life <= 0) {
        p.onEnd?.(p.x, p.y, p.groundY);
        if (p.hitIds.size === 0) {
          p.onExpire?.(p.x, p.y, p.groundY);
        }
        if (p.mesh) {
          this.scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          (p.mesh.material as THREE.Material).dispose();
        }
        this.projectiles.splice(i, 1);
      }
    }

    if (this.field) {
      this.reapFallen(dt);
      if (this.hp <= 0) this.field.playerDown();
      this.hpFill!.style.width = `${(this.hp / this.maxHp) * 100}%`;
      const anim = slide ? (wasLeaping ? 4 : 3) : this.attackAnim > 0 ? 2 : moving ? 1 : 0;
      this.field.step(dt, { x: this.playerX, y: this.playerY, facing: this.facing, anim, up, hp: this.hp / this.maxHp });
      this.field.dress(this.playerMesh, this.playerMat);
      this.playerMesh.scale.y *= recoilY; // the field sets the height outright
      this.field.shade(this.playerMesh, this.playerMat.map!, 2.25);
    }

    // Dummies
    for (const d of this.dummies) {
      if (d.bodyRing) {
        d.bodyRing.visible = this.showHitboxes;
        d.bodyRing.position.copy(this.toWorld(d.x, d.y, 0.09));
      }
      this.poseDummy(d, dt);
      const share = Math.max(0, Math.min(1, d.hp / d.maxHp));
      if (share !== d.hpShown) {
        d.hpFillEl.style.width = `${share * 100}%`;
        d.hpShown = share;
      }
      // the pale bar follows a loss a moment later; a refill or a correction up shows at once
      const trail = d.hpTrailShown < 0 ? d.hpTrail.snap(share) : d.hpTrail.step(share, dt);
      if (trail !== d.hpTrailShown) {
        d.hpTrailEl.style.width = `${trail * 100}%`;
        d.hpTrailShown = trail;
      }
      const mark = this.skillRt.primaryMarkOf(d.id);
      const stacks = mark?.stacks ?? 0;
      const markId = mark?.id ?? '';
      if (stacks !== d.markStacks || markId !== d.markId) {
        d.markStacks = stacks;
        d.markId = markId;
        this.renderMarkPipsDom(d.pipsEl, markId, stacks);
      }
      const moveMult = this.crowd.moveMult(d.id);
      const rules = this.activeMotion;
      const motion = rules?.getState(d.id);
      if (motion && rules?.isDowned(d.id)) {
        d.ccEl.textContent = '넉다운';
        d.ccEl.style.color = '#FCA5A5';
      } else if (!this.crowd.canAct(d.id)) {
        d.ccEl.textContent = '기절';
        d.ccEl.style.color = '#FDE68A';
      } else if (this.charm?.holds(d.id)) {
        d.ccEl.textContent = '매혹 ♥';
        d.ccEl.style.color = '#FF9DB2';
      } else if (motion?.phase === 'hitstun') {
        d.ccEl.textContent = '경직';
        d.ccEl.style.color = '#FDBA74';
      } else if (motion?.phase === 'windup') {
        d.ccEl.textContent = '공격!';
        d.ccEl.style.color = '#FCA5A5';
      } else if (moveMult < 1) {
        d.ccEl.textContent = '둔화';
        d.ccEl.style.color = '#BAE6FD';
      } else {
        d.ccEl.textContent = '';
      }
    }

    // Character afterimages (brief visual decoy on Spacebar movement skill)
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        a.mesh.geometry.dispose();
        a.mat.dispose();
        this.afterimages.splice(i, 1);
      } else {
        const u = 1 - a.life / a.maxLife;
        // Hold crisp decoy briefly (0..0.38), then dissolve softly upward
        const fade = u < 0.38 ? 1 - u * 0.2 : Math.max(0, 1 - (u - 0.38) / 0.62) * 0.92;
        a.mat.opacity = 0.78 * fade;
        a.mesh.position.y = a.baseY + Math.max(0, u - 0.35) * 0.16;
      }
    }

    // Hitbox overlays fade
    for (let i = this.hitboxItems.length - 1; i >= 0; i--) {
      const h = this.hitboxItems[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.scene.remove(h.mesh, h.outline);
        h.mesh.geometry.dispose();
        (h.mesh.material as THREE.Material).dispose();
        h.outline.geometry.dispose();
        (h.outline.material as THREE.Material).dispose();
        this.hitboxItems.splice(i, 1);
      } else {
        const alpha = h.life / h.maxLife;
        (h.mesh.material as THREE.MeshBasicMaterial).opacity = 0.2 * alpha;
        (h.outline.material as THREE.LineBasicMaterial).opacity = 0.9 * alpha;
      }
    }

    this.damageNumbers.update(dt);
    this.updateCamera(false, dt);
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= HUD_EMIT_SEC) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCamera(snap: boolean, dt = 0) {
    if (this.field) {
      this.field.aimCamera(this.camera, dt, snap);
      this.camera.position.y += this.vfx3d.lift * CAM_LIFT.up;
      // The boss's landing shakes the camera by itself (up to 0.28) and only while nobody can act: blows add
      // nothing then, so the two never stack past it.
      if (this.field.locked) this.cameraRig.clear();
      this.cameraRig.sample(dt);
      this.cameraRig.applyToCamera(this.camera, this.baseFov, 'lookAt');
      return;
    }
    const portrait = this.cssW < this.cssH;
    const pose = evaluateFieldCameraPose(CAM_DEF, this.camDist);
    const lookCombatX = portrait ? Math.min(580, this.playerX + 185) : (this.playerX + 560) * 0.5;
    const targetPos = this.toWorld(lookCombatX, this.playerY, 0);
    if (snap) {
      this.camFocusX = targetPos.x;
      this.camFocusZ = targetPos.z;
    } else {
      this.camFocusX += (targetPos.x - this.camFocusX) * 0.1;
      this.camFocusZ += (targetPos.z - this.camFocusZ) * 0.1;
    }
    const pitchRad = (pose.pitchDeg * Math.PI) / 180;
    const rise = this.vfx3d.lift * CAM_LIFT.up;
    const dist = pose.dist * (1 + this.vfx3d.lift * CAM_LIFT.back);
    this.camera.position.set(this.camFocusX, pose.lookY + rise + Math.sin(pitchRad) * dist, this.camFocusZ + Math.cos(pitchRad) * dist);
    this.camera.lookAt(this.camFocusX, pose.lookY * 0.72 + rise, this.camFocusZ - 0.15);
    this.cameraRig.sample(dt);
    this.cameraRig.applyToCamera(this.camera, this.baseFov, 'lookAt');
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    this.projVec.set(wx, wy, wz).project(this.camera);
    const visible = this.projVec.z >= -1 && this.projVec.z <= 1;
    return {
      x: (this.projVec.x * 0.5 + 0.5) * this.cssW,
      y: (-this.projVec.y * 0.5 + 0.5) * this.cssH,
      visible,
    };
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
    this.vfx3d.render(this.camera, this.scene);
    markFrame();

    // Update projected DOM overlays
    const pp = this.projectToScreen(this.playerMesh.position.x, this.playerMesh.position.y + 2.38, this.playerMesh.position.z);
    this.playerTagEl.style.display = pp.visible ? 'block' : 'none';
    if (pp.visible) {
      this.playerTagEl.style.left = `${pp.x}px`;
      this.playerTagEl.style.top = `${pp.y}px`;
    }

    for (const d of this.dummies) {
      // a fallen body is low and long: the bar hangs over its middle, not over its feet (a field leans it itself)
      const fieldFall = this.field ? d.mesh.rotation.z - d.appliedTilt : 0;
      const fall = this.field ? (Math.abs(fieldFall) > FIELD_FALLEN_RAD ? fieldFall : 0) : d.appliedFall;
      const tall = fall === 0 ? d.height : Math.max(0.75, d.height * Math.abs(Math.cos(fall)));
      const sideways = fall === 0 ? 0 : -Math.sin(fall) * d.height * 0.5;
      const sp = this.projectToScreen(d.mesh.position.x + sideways, d.mesh.position.y + tall + 0.12, d.mesh.position.z);
      d.hudEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) {
        d.hudEl.style.left = `${sp.x}px`;
        d.hudEl.style.top = `${sp.y}px`;
      }
    }

    this.party?.place((x, y, z) => this.projectToScreen(x, y, z));
    this.charm?.hang((x, y, z) => this.projectToScreen(x, y, z));
    this.field?.hang();

    this.damageNumbers.render(this.projectDamage);
  }

  private readonly projectDamage = (x: number, y: number, z: number) => this.projectToScreen(x, y, z);

  private emitHud() {
    this.onHudUpdate({
      className: this.profile.classId === 'healer' ? '성직자' : STARTER_CLASSES[this.profile.classId].name,
      skillIds: this.skills.map((s, i) => (i === MOVE_SLOT && this.archerMove?.canLeap ? ARCHER_LEAP.id : (s?.id ?? ''))),
      keyLabels: this.keyboard ? KEYBOARD_KEY_LABELS : PRACTICE_KEY_LABELS,
      keyboard: this.keyboard,
      cooldowns: this.cooldowns.map((cd, i) => (i === MOVE_SLOT && this.archerMove?.canLeap ? 0 : cd)),
      basicWait: { left: this.basicCd, of: this.basicWait },
      noCooldown: this.noCooldown,
      showHitboxes: this.showHitboxes,
      totalDamage: this.totalDamage,
      lastSkillName: this.lastSkillName,
      activeCutIn: this.activeCutIn,
      facing: this.facing,
      enemyAttack: this.enemyAttack.enabled,
      ...(this.field ? {} : { movingEnemies: this.movingEnemies }),
      ...(this.field && { health: { hp: this.hp, maxHp: this.maxHp } }),
      ...(this.potions && { potion: { count: this.potions.getCount('hp'), left: this.potions.getCooldown('hp') } }),
      ...(this.knight ? { dawn: { value: this.knight.gauge.value, stage: this.knight.gauge.stage } } : {}),
      ...(this.skillRt.priestScale ? { scale: this.skillRt.priestScale.view } : {}),
    });
  }

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    if (!this.renderer) return; // left before init(): nothing was built
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.releaseKeys);
    window.removeEventListener('pointerup', this.handleMouseUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerUp);

    this.aimGuide.dispose();
    this.damageNumbers.dispose();
    this.hitstop.clear();
    this.cameraRig.clear();
    this.inputBuffer.clear();
    this.skillRt.clear();
    this.enemyMotion?.clear();
    this.enemyMotion = null;
    this.enemyAttack?.dispose();
    this.vfx3d.dispose();
    this.shaders.dispose();
    this.clearHitboxMeshes();
    this.clearAfterimages();
    for (const t of Object.values(this.playerTextures)) t.dispose();
    for (const d of this.dummies) {
      d.normalTex.dispose();
      d.flashTex?.dispose();
      d.mat.dispose();
      d.mesh.geometry.dispose();
      d.shadow.geometry.dispose();
      (d.shadow.material as THREE.Material).dispose();
    }
    this.field?.dispose();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && 'map' in m && m.map instanceof THREE.Texture) m.map.dispose();
          m?.dispose();
        }
      }
    });
    this.renderer.dispose();
    this.overlayEl.remove();
    this.renderer.domElement.remove();
  }
}
