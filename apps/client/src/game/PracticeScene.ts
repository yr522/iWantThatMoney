import * as PIXI from 'pixi.js';
import {
  ARENA_W,
  CrowdControl,
  ROAD_BOTTOM_Y,
  ROAD_TOP_Y,
  STARTER_CLASSES,
  computeCharacterStats,
  FIELD_RUN_SPEED_MULT,
  isTargetInHitbox25D,
  type CharacterProfile,
  type ClassSkillDef,
  type SkillHitbox25D,
} from '@moratorium/shared';
import type { SkillCutInData } from '../components/CombatHudShared';
import { audioManager } from './audioManager';
import { createGroundShadow } from './atmosphereFilter';
import { bakeAvatarCanvas } from './avatarRenderer';
import { COMBAT_KEYS, drawOverheadBars, isAnyCodePressed } from './combatKeys';
import { DoubleTapRunController, moveDirFromCode } from './runInput';
import { SEAT_ART } from './customArt';
import {
  castSkill,
  SkillRuntime,
  type SkillHost,
  type SkillProjectileOpts,
  type SkillTarget,
  type SkillVfxEvent,
} from './skillRuntime';
import type { DawnStage } from './knight/dawnGauge';
import type { PriestScaleView } from './priest/priestScale';
import { drawMarkPips } from './vfx/fragrancePips';
import { loadSolarisVfx } from './vfx/loadSolarisVfx';
import type { SolarisVfxOverlay } from './vfx/SolarisVfxOverlay';
import { markFrame } from './frameRate';

const MAX_FRAME_SEC = 0.1;
const HUD_EMIT_SEC = 0.06;
const PORTRAIT_VIEW_W = 660;
const DUMMY_MAX_HP = 99999;
const DUMMY_REFILL_RATIO = 0.2;
const SPAWN_X = 340;
const SPAWN_Y = 428;
const MOVE_SPEED_X = 240;
const MOVE_SPEED_Y = 140;
const DASH_DIST = 140;
const CUT_IN_SEC = 1.65;
const HITBOX_FADE_SEC = 0.85;
const PRACTICE_SKILL_CODES: readonly string[] = ['KeyZ', 'KeyX', 'KeyC', 'KeyF', 'KeyG', 'KeyH'];
const PRACTICE_DIGIT_CODES: readonly string[] = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'];

export interface PracticeHudSnapshot {
  className: string;
  skillIds: string[];
  cooldowns: number[];
  /** 3D room: seconds until the next basic attack, and how many there were after the last one */
  basicWait?: { left: number; of: number };
  noCooldown: boolean;
  showHitboxes: boolean;
  totalDamage: number;
  lastSkillName: string | null;
  activeCutIn: SkillCutInData | null;
  facing: 1 | -1;
  /** key shown on each skill button; absent = the 2D room's Z X C F G H */
  keyLabels?: readonly string[];
  /** 3D room: fought with the keyboard alone (true) or with the mouse; absent = the room has no such choice */
  keyboard?: boolean;
  /** 3D room: whether an enemy strikes at the player; absent = the room has no such enemy */
  enemyAttack?: boolean;
  /** 3D practice room only: whether the dummies walk, strike and can be knocked down; absent = not offered */
  movingEnemies?: boolean;
  /** in a field: what is left of the player, and their potions with the seconds until the next */
  health?: { hp: number; maxHp: number };
  potion?: { count: number; left: number };
  /** 기사 only: the 여명 gauge */
  dawn?: { value: number; stage: DawnStage };
  /** 성직자 only: the scale between 악령 and 성스러움 */
  scale?: PriestScaleView;
}

interface PracticeDummy {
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
  hurtFlash: number;
  squashTimer: number;
  container: PIXI.Container;
  bodyG: PIXI.Graphics;
  hpBar: PIXI.Graphics;
  marksG: PIXI.Graphics;
  markStacks: number;
  markId: string;
  ccText: PIXI.Text;
}

interface PracticeProjectile {
  x: number;
  y: number;
  groundY: number;
  vx: number;
  vy: number;
  dmg: number;
  color: number;
  life: number;
  halfZ: number;
  pierce?: boolean;
  hidden: boolean;
  hitIds: Set<string>;
  onHit?: (target: SkillTarget) => void;
  g: PIXI.Graphics;
}

interface FloatingText {
  text: PIXI.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface ParticleEntity {
  g: PIXI.Graphics;
  vx: number;
  vy: number;
  gravity: number;
  life: number;
  maxLife: number;
}

interface RingVfx {
  g: PIXI.Graphics;
  life: number;
  maxLife: number;
  rotSpeed: number;
  vx: number;
}

interface HitboxOverlayItem {
  ox: number;
  oy: number;
  facing: 1 | -1;
  box: SkillHitbox25D;
  color: number;
  life: number;
  maxLife: number;
}

const colorNum = (hex: string) => parseInt(hex.replace('#', ''), 16);

export class PracticeScene {
  private readonly skills: ClassSkillDef[];
  private readonly atk: number;
  private readonly maxHp: number;
  private readonly crowd = new CrowdControl();
  private readonly skillRt = new SkillRuntime(this.crowd);
  private readonly host: SkillHost;

  private root = new PIXI.Container();
  private worldLayer = new PIXI.Container();
  private bgLayer = new PIXI.Container();
  private hitboxLayer = new PIXI.Graphics();
  private zoneLayer = new PIXI.Graphics();
  private entityLayer = new PIXI.Container();
  private vfxLayer = new PIXI.Container();

  private vfx: SolarisVfxOverlay | null = null;
  private destroyed = false;

  private playerContainer = new PIXI.Container();
  private playerSprite!: PIXI.Sprite;
  private playerTextures: Record<string, PIXI.Texture> = {};
  private playerX = SPAWN_X;
  private playerY = SPAWN_Y;
  private facing: 1 | -1 = 1;
  private animTimer = 0;
  private attackAnim = 0;
  private invulnTimer = 0;
  private basicCd = 0;
  private dashCd = 0;

  private camX = 0;
  private screenShake = 0;

  private dummies: PracticeDummy[] = [];
  private projectiles: PracticeProjectile[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: ParticleEntity[] = [];
  private ringVfx: RingVfx[] = [];
  private hitboxOverlays: HitboxOverlayItem[] = [];

  private cooldowns: number[];
  private noCooldown = false;
  private showHitboxes = false;
  private totalDamage = 0;
  private lastSkillName: string | null = null;
  private activeCutIn: SkillCutInData | null = null;
  private cutInTimer = 0;
  private cutInSeq = 0;

  private keys = new Set<string>();
  private readonly runInput = new DoubleTapRunController();
  private virtualDir = { x: 0, y: 0 };
  private hudEmitTimer = 0;

  constructor(
    private readonly app: PIXI.Application,
    private readonly profile: CharacterProfile,
    private readonly onHudUpdate: (snap: PracticeHudSnapshot) => void,
  ) {
    this.skills = [...STARTER_CLASSES[profile.classId].skills];
    this.cooldowns = this.skills.map(() => 0);
    const stats = computeCharacterStats(profile);
    this.atk = Math.max(120, stats.atk);
    this.maxHp = Math.max(1000, stats.maxHp);

    this.host = {
      atk: this.atk,
      maxHp: this.maxHp,
      arenaW: ARENA_W,
      tuning: {
        dashDist: 165,
        dashMargin: 60,
        dashCrescent: 90,
        dashRangeMult: 1.0,
        burstRingMult: 1.0,
        meleeCrescent: 80,
      },
      player: () => ({ x: this.playerX, y: this.playerY, facing: this.facing }),
      setPlayerX: (x) => {
        this.playerX = Math.max(60, Math.min(ARENA_W - 60, x));
      },
      addInvuln: (sec) => {
        this.invulnTimer = Math.max(this.invulnTimer, sec);
      },
      setShield: () => {},
      healPlayer: (amt) => {
        if (amt > 0) this.spawnText(this.playerX, this.playerY - 102, `+${amt}`, '#86EFAC', 16);
      },
      targets: () =>
        this.dummies.map((d) => ({
          id: d.id,
          x: d.x,
          y: d.y,
          isBoss: d.isBoss,
          bodyRadius: d.bodyRadius,
        })),
      hitInRadius: (cx, cy, radius, dmg, heavy) => {
        const hit: SkillTarget[] = [];
        for (const d of this.dummies) {
          const dist = Math.hypot(d.x - cx, (d.y - cy) * 1.35);
          if (dist <= radius + d.bodyRadius) {
            this.applyDummyDamage(d, dmg, heavy);
            hit.push({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
          }
        }
        return hit;
      },
      hitInHitbox25D: (ox, oy, f, box, dmg, heavy) => {
        const hit: SkillTarget[] = [];
        for (const d of this.dummies) {
          if (isTargetInHitbox25D({ x: ox, y: oy }, f, box, { x: d.x, y: d.y }, d.bodyRadius)) {
            this.applyDummyDamage(d, dmg, heavy);
            hit.push({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
          }
        }
        return hit;
      },
      damageTarget: (id, dmg, heavy) => {
        const d = this.dummies.find((it) => it.id === id);
        if (d) this.applyDummyDamage(d, dmg, heavy);
      },
      moveTarget: (id, x, y) => {
        const d = this.dummies.find((it) => it.id === id);
        if (!d || d.isBoss) return;
        d.x = Math.max(80, Math.min(ARENA_W - 80, x));
        d.y = Math.max(ROAD_TOP_Y + 8, Math.min(ROAD_BOTTOM_Y - 6, y));
        d.container.position.set(d.x, d.y);
        d.container.zIndex = Math.round(d.y);
      },
      spawnProjectile: (x, y, vx, vy, dmg, color, opts) => {
        this.spawnProjectile(x, y, vx, vy, dmg, color, opts);
      },
      fx: {
        ring: (x, y, r, color) => this.spawnRing(x, y, r, color),
        spark: (x, y, color, n) => this.spawnSparks(x, y, color, n),
        crescent: (x, y, r, inner, outer) => this.spawnCrescent(x, y, r, inner, outer),
        afterimage: () => this.spawnAfterimage(),
        text: (x, y, s, color) => this.spawnText(x, y, s, color, 16),
        shake: (sec) => {
          this.screenShake = Math.max(this.screenShake, sec);
        },
        castVfx: (ev: SkillVfxEvent) => this.vfx?.cast(ev) ?? false,
      },
    };
  }

  public init() {
    this.app.stage.addChild(this.root);
    this.root.addChild(this.worldLayer);
    this.worldLayer.addChild(this.bgLayer, this.hitboxLayer, this.zoneLayer, this.entityLayer, this.vfxLayer);
    this.entityLayer.sortableChildren = true;

    void loadSolarisVfx(this.app.canvas.parentElement, { lane: { top: ROAD_TOP_Y, bottom: ROAD_BOTTOM_Y } }).then((overlay) => {
      if (!overlay) return;
      if (this.destroyed) {
        overlay.dispose();
        return;
      }
      this.vfx = overlay;
      this.syncVfxView();
    });

    this.buildCourtyard();
    this.buildPlayer();
    this.buildDummies();
    this.fitCamera(true);
    this.emitHud();

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.releaseKeys);
    this.app.ticker.add(this.update, this);
  }

  private buildCourtyard() {
    const bg = new PIXI.Graphics();
    // Deep twilight backdrop so glowing SolarisVFX read with crisp contrast.
    bg.rect(-400, -100, ARENA_W + 800, ROAD_TOP_Y + 100).fill(0x12131f);

    // Subtle upper arch & distant horizon glow band
    bg.rect(-400, ROAD_TOP_Y - 120, ARENA_W + 800, 120).fill({ color: 0x1b1e33, alpha: 0.72 });
    bg.rect(-400, ROAD_TOP_Y - 24, ARENA_W + 800, 24).fill({ color: 0x2a2d48, alpha: 0.9 });

    // Distant gothic arches (clean architectural silhouettes, low contrast)
    for (let x = 80; x < ARENA_W; x += 220) {
      bg.roundRect(x, ROAD_TOP_Y - 190, 96, 166, 48).fill({ color: 0x1a1c2e, alpha: 0.85 });
      bg.roundRect(x + 8, ROAD_TOP_Y - 180, 80, 154, 40).stroke({ color: 0x3b365e, width: 1.5, alpha: 0.45 });
    }

    // Main 2.5D ground lane (ROAD_TOP_Y..ROAD_BOTTOM_Y)
    bg.rect(-400, ROAD_TOP_Y, ARENA_W + 800, ROAD_BOTTOM_Y - ROAD_TOP_Y).fill(0x1d2030);
    // Darker apron below the walkable lane
    bg.rect(-400, ROAD_BOTTOM_Y, ARENA_W + 800, 260).fill(0x10111a);

    // Lane edge rails
    bg.moveTo(-400, ROAD_TOP_Y).lineTo(ARENA_W + 400, ROAD_TOP_Y).stroke({ color: 0x6b608c, width: 2, alpha: 0.65 });
    bg.moveTo(-400, ROAD_BOTTOM_Y).lineTo(ARENA_W + 400, ROAD_BOTTOM_Y).stroke({ color: 0x6b608c, width: 2, alpha: 0.65 });

    // Horizontal Z-depth lane bands (top / center / bottom reference)
    const lanes = [ROAD_TOP_Y + 26, (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2, ROAD_BOTTOM_Y - 24];
    for (const ly of lanes) {
      bg.moveTo(0, ly).lineTo(ARENA_W, ly).stroke({ color: 0x454969, width: 1, alpha: 0.42 });
    }

    // Vertical X grid lines + subtle perspective ticks every 100px
    const midX = ARENA_W / 2;
    for (let x = 0; x <= ARENA_W; x += 100) {
      const spread = (x - midX) * 0.08;
      bg.moveTo(x, ROAD_TOP_Y)
        .lineTo(x + spread, ROAD_BOTTOM_Y)
        .stroke({ color: x % 200 === 0 ? 0x5c6088 : 0x3b3e5a, width: x % 200 === 0 ? 1.5 : 1, alpha: 0.5 });

      const tick = new PIXI.Text({
        text: `${x}`,
        style: {
          fontFamily: 'Pretendard, sans-serif',
          fontSize: 10,
          fontWeight: '600',
          fill: 0x8b8db0,
        },
      });
      tick.anchor.set(0.5, 0);
      tick.alpha = 0.65;
      tick.position.set(x + spread, ROAD_BOTTOM_Y + 6);
      this.bgLayer.addChild(tick);
    }

    // Spawn anchor ring
    bg.ellipse(SPAWN_X, SPAWN_Y, 28, 12).stroke({ color: 0xc084fc, width: 1.5, alpha: 0.45 });

    this.bgLayer.addChildAt(bg, 0);
  }

  private buildPlayer() {
    const make = (key: string, state: 'idle' | 'walk' | 'attack', frame: number) => {
      const tex = PIXI.Texture.from(bakeAvatarCanvas(this.profile.appearance, state, frame));
      tex.source.scaleMode = 'nearest';
      this.playerTextures[key] = tex;
    };
    for (let f = 0; f < 2; f++) make(`idle_${f}`, 'idle', f);
    for (let f = 0; f < 4; f++) make(`walk_${f}`, 'walk', f);
    for (let f = 0; f < 2; f++) make(`attack_${f}`, 'attack', f);

    const shadow = createGroundShadow(26, 9);
    this.playerSprite = new PIXI.Sprite(this.playerTextures['idle_0']);
    this.playerSprite.anchor.set(0.5, 0.94);
    this.playerSprite.scale.set(1.55);

    const tag = new PIXI.Text({
      text: this.profile.nickname,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 11,
        fontWeight: '700',
        fill: 0xf4f1ea,
        stroke: { color: 0x15101f, width: 3 },
      },
    });
    tag.anchor.set(0.5, 1);
    tag.position.set(0, -104);

    this.playerContainer.addChild(shadow, this.playerSprite, tag);
    this.playerContainer.position.set(this.playerX, this.playerY);
    this.playerContainer.zIndex = Math.round(this.playerY);
    this.entityLayer.addChild(this.playerContainer);
  }

  private buildDummies() {
    const specs: Array<{ id: string; label: string; x: number; y: number; isBoss: boolean; bodyRadius: number }> = [
      { id: 'dummy_center', label: '중앙 허수아비', x: 640, y: 428, isBoss: false, bodyRadius: 16 },
      { id: 'dummy_top', label: '상단 허수아비', x: 760, y: 374, isBoss: false, bodyRadius: 16 },
      { id: 'dummy_boss', label: '보스 허수아비', x: 810, y: 482, isBoss: true, bodyRadius: 36 },
    ];

    for (const sp of specs) {
      const container = new PIXI.Container();
      const shadow = createGroundShadow(sp.isBoss ? 44 : 24, sp.isBoss ? 14 : 9);
      const bodyG = new PIXI.Graphics();
      this.drawDummyGraphic(bodyG, sp.isBoss, false);

      const hpBar = new PIXI.Graphics();
      const marksG = new PIXI.Graphics();

      const label = new PIXI.Text({
        text: sp.label,
        style: {
          fontFamily: 'Pretendard, sans-serif',
          fontSize: sp.isBoss ? 12 : 11,
          fontWeight: '700',
          fill: sp.isBoss ? 0xfde68a : 0xe2e8f0,
          stroke: { color: 0x15101f, width: 3 },
        },
      });
      label.anchor.set(0.5, 1);
      label.position.set(0, sp.isBoss ? -128 : -88);

      const ccText = new PIXI.Text({
        text: '',
        style: {
          fontFamily: 'Pretendard, sans-serif',
          fontSize: 11,
          fontWeight: '800',
          fill: 0xbae6fd,
          stroke: { color: 0x15101f, width: 3 },
        },
      });
      ccText.anchor.set(0.5, 1);
      ccText.position.set(0, sp.isBoss ? -158 : -118);

      container.addChild(shadow, bodyG, hpBar, marksG, label, ccText);
      container.position.set(sp.x, sp.y);
      container.zIndex = Math.round(sp.y);
      this.entityLayer.addChild(container);

      const dummy: PracticeDummy = {
        id: sp.id,
        label: sp.label,
        homeX: sp.x,
        homeY: sp.y,
        x: sp.x,
        y: sp.y,
        hp: DUMMY_MAX_HP,
        maxHp: DUMMY_MAX_HP,
        isBoss: sp.isBoss,
        bodyRadius: sp.bodyRadius,
        hurtFlash: 0,
        squashTimer: 0,
        container,
        bodyG,
        hpBar,
        marksG,
        markStacks: 0,
        markId: '',
        ccText,
      };
      drawOverheadBars(dummy.hpBar, sp.isBoss ? -124 : -84, 1, null, sp.isBoss ? 86 : 56);
      this.dummies.push(dummy);
    }
  }

  private drawDummyGraphic(g: PIXI.Graphics, isBoss: boolean, flash: boolean) {
    g.clear();
    const s = isBoss ? 1.45 : 1.0;
    const wood = flash ? 0xffffff : 0x7c5333;
    const woodDark = flash ? 0xe9d5ff : 0x4f321c;
    const cloth = flash ? 0xffffff : isBoss ? 0x6b2f4d : 0x9c8b75;
    const trim = flash ? 0xfaf5ff : isBoss ? 0xd9a441 : 0xd6c7b2;

    // Base stand
    g.roundRect(-14 * s, -8 * s, 28 * s, 8 * s, 3).fill(woodDark).stroke({ color: 0x15101f, width: 2 });
    // Vertical pole
    g.rect(-4 * s, -54 * s, 8 * s, 48 * s).fill(wood).stroke({ color: 0x15101f, width: 2 });
    // Crossbar arms
    g.roundRect(-24 * s, -48 * s, 48 * s, 7 * s, 3).fill(wood).stroke({ color: 0x15101f, width: 2 });
    // Torso sack
    g.roundRect(-14 * s, -56 * s, 28 * s, 32 * s, 8 * s).fill(cloth).stroke({ color: 0x15101f, width: 2 });
    // Target crest on chest
    g.circle(0, -40 * s, 6 * s).fill(trim).stroke({ color: 0x15101f, width: 1.5 });
    g.circle(0, -40 * s, 2.5 * s).fill(0xb3262e);
    // Head
    g.circle(0, -68 * s, 11 * s).fill(cloth).stroke({ color: 0x15101f, width: 2 });
    if (isBoss) {
      // Crown accent for boss dummy
      g.poly([-9 * s, -77 * s, -6 * s, -85 * s, 0, -79 * s, 6 * s, -85 * s, 9 * s, -77 * s])
        .fill(trim)
        .stroke({ color: 0x15101f, width: 1.5 });
    }
  }

  private applyDummyDamage(d: PracticeDummy, rawDmg: number, heavy: boolean) {
    const mult = this.skillRt.damageTakenMultOf(d.id);
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    d.hp = Math.max(1, d.hp - dmg);
    if (d.hp < d.maxHp * DUMMY_REFILL_RATIO) d.hp = d.maxHp;
    d.hurtFlash = 0.1;
    d.squashTimer = 0.14;
    this.totalDamage += dmg;

    const jitterX = (Math.random() - 0.5) * 32;
    const isCrit = this.skillRt.forceCrit || heavy || (this.skillRt.bonusCritPct > 0 && Math.random() < this.skillRt.bonusCritPct / 100);
    this.spawnText(
      d.x + jitterX,
      d.y - (d.isBoss ? 112 : 76),
      isCrit ? `${dmg}!` : `${dmg}`,
      isCrit ? '#FDE68A' : '#FFFFFF',
      isCrit ? 20 : 15,
    );
    this.spawnSparks(d.x, d.y - (d.isBoss ? 58 : 40), isCrit ? 0xfde68a : 0xd8b4fe, isCrit ? 6 : 3);
    audioManager.playHit();
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, dmg: number, color: number, opts?: SkillProjectileOpts) {
    const g = new PIXI.Graphics();
    const hidden = Boolean(opts?.vfxId);
    if (!hidden) {
      g.circle(0, 0, 10).fill(color).stroke({ color: 0xfaf5ff, width: 2 });
    }
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.projectiles.push({
      x,
      y,
      groundY: opts?.groundY ?? this.playerY,
      vx,
      vy,
      dmg,
      color,
      life: opts?.life ?? 0.9,
      halfZ: opts?.halfZ ?? 52,
      pierce: opts?.pierce,
      hidden,
      hitIds: new Set(),
      onHit: opts?.onHit,
      g,
    });
  }

  private spawnRing(x: number, y: number, r: number, color: number) {
    const g = new PIXI.Graphics();
    g.ellipse(0, 0, r, r * 0.45).stroke({ color, width: 3, alpha: 0.9 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.ringVfx.push({ g, life: 0.35, maxLife: 0.35, rotSpeed: 0, vx: 0 });
  }

  private spawnCrescent(x: number, y: number, r: number, inner: number, outer: number) {
    const g = new PIXI.Graphics();
    g.arc(0, 0, r, -Math.PI * 0.45, Math.PI * 0.45).stroke({ color: outer, width: 8, alpha: 0.9 });
    g.arc(0, 0, r * 0.85, -Math.PI * 0.38, Math.PI * 0.38).stroke({ color: inner, width: 3, alpha: 0.95 });
    g.position.set(x, y);
    g.scale.x = this.facing;
    this.vfxLayer.addChild(g);
    this.ringVfx.push({ g, life: 0.22, maxLife: 0.22, rotSpeed: 0, vx: this.facing * 90 });
  }

  private spawnSparks(x: number, y: number, color: number, n: number) {
    for (let i = 0; i < n; i++) {
      const g = new PIXI.Graphics();
      g.rect(-2, -2, 4, 4).fill(color);
      g.position.set(x, y);
      this.vfxLayer.addChild(g);
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        g,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        gravity: 260,
        life: 0.28 + Math.random() * 0.18,
        maxLife: 0.46,
      });
    }
  }

  private spawnAfterimage() {
    const sp = new PIXI.Sprite(this.playerSprite.texture);
    sp.anchor.set(0.5, 0.94);
    sp.scale.copyFrom(this.playerSprite.scale);
    sp.tint = 0xd8b4fe;
    sp.alpha = 0.5;
    sp.position.set(this.playerX, this.playerY);
    this.vfxLayer.addChild(sp);
    this.particles.push({
      g: sp as unknown as PIXI.Graphics,
      vx: 0,
      vy: 0,
      gravity: 0,
      life: 0.22,
      maxLife: 0.22,
    });
  }

  private spawnText(x: number, y: number, s: string, color: string, size: number) {
    const text = new PIXI.Text({
      text: s,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: size,
        fontWeight: '900',
        fill: color,
        stroke: { color: 0x15101f, width: 3.5 },
      },
    });
    text.anchor.set(0.5, 1);
    text.position.set(x, y);
    this.vfxLayer.addChild(text);
    this.floatingTexts.push({ text, vy: -52, life: 0.72, maxLife: 0.72 });
  }

  private recordHitboxOverlay(def: ClassSkillDef) {
    if (!this.showHitboxes) return;
    let box: SkillHitbox25D | null = def.hitbox ?? null;
    if (!box && def.kind === 'projectile') {
      box = { shape: 'lane', rangeX: def.range, minX: 0, halfZ: 52 };
    } else if (!box && def.kind === 'zone' && def.fx?.zone) {
      const r = def.fx.zone.radius;
      box = { shape: 'ellipse', rangeX: r, halfZ: r / 1.35, offsetX: def.range };
    } else if (!box && def.kind === 'reposition') {
      box = { shape: 'ellipse', rangeX: 90, halfZ: 90 / 1.35, offsetX: 0 };
    }
    if (!box) return;
    this.hitboxOverlays.push({
      ox: this.playerX,
      oy: this.playerY,
      facing: this.facing,
      box,
      color: colorNum(def.color),
      life: HITBOX_FADE_SEC,
      maxLife: HITBOX_FADE_SEC,
    });
  }

  private drawHitboxOverlays() {
    this.hitboxLayer.clear();
    if (!this.showHitboxes || this.hitboxOverlays.length === 0) return;
    for (const h of this.hitboxOverlays) {
      const alpha = Math.max(0, h.life / h.maxLife);
      const { box, ox, oy, facing, color } = h;
      if (box.shape === 'ellipse') {
        const cx = ox + facing * (box.offsetX ?? 0);
        const ry = box.halfZ === 'ignore' ? (ROAD_BOTTOM_Y - ROAD_TOP_Y) / 2 : box.halfZ;
        const cy = box.halfZ === 'ignore' ? (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2 : oy;
        this.hitboxLayer
          .ellipse(cx, cy, box.rangeX, ry)
          .fill({ color, alpha: 0.14 * alpha })
          .stroke({ color, width: 2, alpha: 0.85 * alpha });
      } else {
        const minX = box.minX ?? -24;
        const x1 = ox + facing * minX;
        const x2 = ox + facing * box.rangeX;
        const left = Math.min(x1, x2);
        const width = Math.abs(x2 - x1);
        const top = box.halfZ === 'ignore' ? ROAD_TOP_Y : oy - box.halfZ;
        const height = box.halfZ === 'ignore' ? ROAD_BOTTOM_Y - ROAD_TOP_Y : box.halfZ * 2;
        this.hitboxLayer
          .rect(left, top, width, height)
          .fill({ color, alpha: 0.14 * alpha })
          .stroke({ color, width: 2, alpha: 0.85 * alpha });
      }
    }
  }

  // ---------- Public Controls ----------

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

  public triggerSkill(index: number) {
    const def = this.skills[index];
    if (!def) return;
    if ((this.cooldowns[index] ?? 0) > 0) return;
    if (this.skillRt.isChanneling() && def.kind !== 'reposition') return;

    this.cooldowns[index] = this.noCooldown ? 0.15 : def.cooldownSec;
    this.attackAnim = 0.25;
    this.lastSkillName = def.name;
    this.recordHitboxOverlay(def);

    if (def.slotType === 'ultimate') {
      this.cutInSeq += 1;
      this.cutInTimer = CUT_IN_SEC;
      this.activeCutIn = {
        id: this.cutInSeq,
        slot: 0,
        isSelf: true,
        speakerName: this.profile.nickname,
        skillName: def.name,
        accentColor: def.color,
        cutInUrl: SEAT_ART[0].cutIn,
      };
    }

    castSkill(def, this.host, this.skillRt);
    this.emitHud();
  }

  public triggerBasicAttack() {
    if (this.basicCd > 0) return;
    this.basicCd = 0.36;
    this.attackAnim = 0.18;
    const ox = this.playerX + this.facing * 56;
    this.spawnCrescent(ox, this.playerY - 42, 48, 0xffffff, 0xd8b4fe);
    this.host.hitInRadius(ox, this.playerY, 64, Math.round(this.atk * 0.7), false);
    audioManager.playSlash();
  }

  public triggerDash() {
    if (this.dashCd > 0) return;
    this.dashCd = 0.8;
    this.spawnAfterimage();
    this.playerX = Math.max(60, Math.min(ARENA_W - 60, this.playerX + this.facing * DASH_DIST));
    this.invulnTimer = Math.max(this.invulnTimer, 0.25);
    this.spawnSparks(this.playerX, this.playerY - 24, 0xd8b4fe, 6);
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
    if (!this.showHitboxes) this.hitboxLayer.clear();
    this.emitHud();
  }

  public resetArena() {
    this.playerX = SPAWN_X;
    this.playerY = SPAWN_Y;
    this.facing = 1;
    this.totalDamage = 0;
    this.lastSkillName = null;
    this.cooldowns = this.skills.map(() => 0);
    this.activeCutIn = null;
    this.cutInTimer = 0;
    this.skillRt.clear();
    this.vfx?.clear();
    this.hitboxOverlays.length = 0;
    this.hitboxLayer.clear();
    this.zoneLayer.clear();
    for (const p of this.projectiles) p.g.destroy();
    this.projectiles.length = 0;
    for (const d of this.dummies) {
      d.x = d.homeX;
      d.y = d.homeY;
      d.container.position.set(d.x, d.y);
      d.container.zIndex = Math.round(d.y);
      d.hp = d.maxHp;
      d.hurtFlash = 0;
      d.squashTimer = 0;
      d.markStacks = 0;
      d.markId = '';
      d.marksG.clear();
      d.ccText.text = '';
      this.crowd.forget(d.id);
      drawOverheadBars(d.hpBar, d.isBoss ? -124 : -84, 1, null, d.isBoss ? 86 : 56);
    }
    this.fitCamera(true);
    this.emitHud();
  }

  // ---------- Input ----------

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    const runDir = moveDirFromCode(e.code);
    if (runDir) this.runInput.onKeyDown(e.code, runDir, e.repeat);

    const skillIdx = PRACTICE_SKILL_CODES.indexOf(e.code);
    if (skillIdx >= 0) {
      this.triggerSkill(skillIdx);
      return;
    }
    const digitIdx = PRACTICE_DIGIT_CODES.indexOf(e.code);
    if (digitIdx >= 0) {
      this.triggerSkill(digitIdx);
      return;
    }
    if (e.code === COMBAT_KEYS.BASIC_ATTACK_CODE) {
      this.triggerBasicAttack();
    } else if (['ShiftLeft', 'ShiftRight'].includes(e.code)) {
      this.triggerDash();
    } else if (e.code === 'KeyR') {
      this.resetArena();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    this.runInput.onKeyUp(e.code);
  };

  private readonly releaseKeys = () => {
    this.keys.clear();
    this.runInput.reset();
    this.virtualDir.x = 0;
    this.virtualDir.y = 0;
  };

  // ---------- Tick ----------

  private update(ticker: PIXI.Ticker) {
    if (this.destroyed) return;
    markFrame();
    const dt = Math.min(MAX_FRAME_SEC, ticker.deltaMS / 1000);

    // Cooldowns & timers
    const cdStep = dt * this.skillRt.cdHasteMult();
    for (let i = 0; i < this.cooldowns.length; i++) {
      this.cooldowns[i] = Math.max(0, this.cooldowns[i] - cdStep);
    }
    this.basicCd = Math.max(0, this.basicCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt);
    if (this.cutInTimer > 0) {
      this.cutInTimer = Math.max(0, this.cutInTimer - dt);
      if (this.cutInTimer <= 0) this.activeCutIn = null;
    }

    // Movement (keyboard + analog virtual joystick)
    let mx = this.virtualDir.x;
    let my = this.virtualDir.y;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)) mx -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)) mx += 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)) my -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)) my += 1;
    if (this.skillRt.isChanneling()) {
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
      this.playerX = Math.max(60, Math.min(ARENA_W - 60, this.playerX + mx * MOVE_SPEED_X * spdMult * dt));
      this.playerY = Math.max(ROAD_TOP_Y + 8, Math.min(ROAD_BOTTOM_Y - 6, this.playerY + my * MOVE_SPEED_Y * spdMult * dt));
      if (Math.abs(mx) > 0.12) this.facing = mx > 0 ? 1 : -1;
    }

    // Player animation
    this.animTimer += dt * (moving ? (isRunning ? 12.5 : 8) : 3);
    const frame = Math.floor(this.animTimer);
    if (this.attackAnim > 0) this.playerSprite.texture = this.playerTextures[`attack_${frame % 2}`];
    else if (moving) this.playerSprite.texture = this.playerTextures[`walk_${frame % 4}`];
    else this.playerSprite.texture = this.playerTextures[`idle_${frame % 2}`];
    this.playerSprite.scale.x = Math.abs(this.playerSprite.scale.y) * this.facing;
    this.playerSprite.alpha = this.invulnTimer > 0 ? 0.65 : 1;
    this.playerContainer.position.set(this.playerX, this.playerY);
    this.playerContainer.zIndex = Math.round(this.playerY);

    // Skills & zones
    this.skillRt.tick(dt, this.host);
    this.skillRt.drawZones(this.zoneLayer);

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.g.position.set(p.x, p.y);
      for (const d of this.dummies) {
        if (p.hitIds.has(d.id)) continue;
        if (Math.abs(d.x - p.x) <= 24 + d.bodyRadius && Math.abs(d.y - p.groundY) <= p.halfZ + d.bodyRadius * 0.7) {
          p.hitIds.add(d.id);
          this.applyDummyDamage(d, p.dmg, false);
          p.onHit?.({ id: d.id, x: d.x, y: d.y, isBoss: d.isBoss, bodyRadius: d.bodyRadius });
          if (!p.pierce) {
            p.life = 0;
            break;
          }
        }
      }
      if (p.life <= 0) {
        p.g.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // Dummies (flash, squash, HP, fragrance pips, CC badge)
    for (const d of this.dummies) {
      const wasFlashing = d.hurtFlash > 0;
      d.hurtFlash = Math.max(0, d.hurtFlash - dt);
      if (wasFlashing !== (d.hurtFlash > 0)) {
        this.drawDummyGraphic(d.bodyG, d.isBoss, d.hurtFlash > 0);
      }
      if (d.squashTimer > 0) {
        d.squashTimer = Math.max(0, d.squashTimer - dt);
        const t = d.squashTimer / 0.14;
        d.bodyG.scale.set(1 + 0.16 * t, 1 - 0.12 * t);
      } else {
        d.bodyG.scale.set(1, 1);
      }
      drawOverheadBars(d.hpBar, d.isBoss ? -124 : -84, d.hp / d.maxHp, null, d.isBoss ? 86 : 56);
      const mark = this.skillRt.primaryMarkOf(d.id);
      const stacks = mark?.stacks ?? 0;
      const markId = mark?.id ?? '';
      if (stacks !== d.markStacks || markId !== d.markId) {
        d.markStacks = stacks;
        d.markId = markId;
        drawMarkPips(d.marksG, mark?.id ?? 'fragrance', stacks, d.isBoss ? -144 : -104);
      }
      const moveMult = this.crowd.moveMult(d.id);
      if (!this.crowd.canAct(d.id)) {
        d.ccText.text = '기절';
        d.ccText.style.fill = 0xfde68a;
      } else if (moveMult < 1) {
        d.ccText.text = '둔화';
        d.ccText.style.fill = 0xbae6fd;
      } else {
        d.ccText.text = '';
      }
    }

    // Hitbox overlays
    for (let i = this.hitboxOverlays.length - 1; i >= 0; i--) {
      this.hitboxOverlays[i].life -= dt;
      if (this.hitboxOverlays[i].life <= 0) this.hitboxOverlays.splice(i, 1);
    }
    this.drawHitboxOverlays();

    // Particles / rings / floating text
    for (let i = this.ringVfx.length - 1; i >= 0; i--) {
      const r = this.ringVfx[i];
      r.life -= dt;
      r.g.x += r.vx * dt;
      r.g.alpha = Math.max(0, r.life / r.maxLife);
      r.g.scale.x *= 1 + dt * 0.4;
      r.g.scale.y *= 1 + dt * 0.4;
      if (r.life <= 0) {
        r.g.destroy();
        this.ringVfx.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        p.g.destroy();
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.text.y += ft.vy * dt;
      ft.vy *= 0.94;
      ft.text.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      if (ft.life <= 0) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }

    this.fitCamera(false);
    if (this.vfx) {
      this.syncVfxView();
      this.vfx.update(dt);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= HUD_EMIT_SEC) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private fitCamera(snap: boolean) {
    const { width: sw, height: sh } = this.app.screen;
    const portrait = sw < sh;
    const scale = Math.min(sw / (portrait ? PORTRAIT_VIEW_W : ARENA_W), sh / 620);
    const targetCamX = portrait
      ? Math.max(sw - ARENA_W * scale, Math.min(0, sw / 2 - (this.playerX + 240) * scale))
      : (sw - ARENA_W * scale) / 2;
    this.camX = snap ? targetCamX : this.camX + (targetCamX - this.camX) * 0.14;
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    this.worldLayer.scale.set(scale);
    this.worldLayer.position.set(Math.round(this.camX + shakeX), Math.round((sh - 630 * scale) / 2 + shakeY));
  }

  private syncVfxView() {
    const vfx = this.vfx;
    if (!vfx) return;
    const { width: sw, height: sh } = this.app.screen;
    const s = this.worldLayer.scale.x || 1;
    const { x, y } = this.worldLayer.position;
    vfx.setViewport(sw, sh);
    vfx.setViewRect(-x / s, (sw - x) / s, -y / s, (sh - y) / s);
  }

  private emitHud() {
    this.onHudUpdate({
      className: STARTER_CLASSES[this.profile.classId].name,
      skillIds: this.skills.map((s) => s.id),
      cooldowns: [...this.cooldowns],
      noCooldown: this.noCooldown,
      showHitboxes: this.showHitboxes,
      totalDamage: this.totalDamage,
      lastSkillName: this.lastSkillName,
      activeCutIn: this.activeCutIn,
      facing: this.facing,
    });
  }

  public resize(_width: number, _height: number) {
    // PixiJS renderer resizing is handled by useStage.
  }

  public destroy() {
    this.destroyed = true;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.releaseKeys);
    this.app.ticker.remove(this.update, this);
    this.vfx?.dispose();
    this.vfx = null;
    this.skillRt.clear();
    Object.values(this.playerTextures).forEach((t) => t.destroy(true));
    this.root.destroy({ children: true });
  }
}
