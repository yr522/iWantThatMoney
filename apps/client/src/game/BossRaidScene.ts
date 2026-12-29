import type { RaidWire, RaidInput } from '@moratorium/shared';
import * as PIXI from 'pixi.js';
import type { BossId, CharacterProfile, ClassSkillDef, EquipmentItem, PotionId } from '@moratorium/shared';
import {
  BOSS_ROSTER,
  CrowdControl,
  FIELD_RUN_SPEED_MULT,
  MP_REGEN_PER_SEC,
  POTION_COOLDOWN_SEC,
  POTION_DEFS,
  RAID_REWARD,
  migratePotionsV1,
  BASE_CRIT_DAMAGE_MULT,
  computeCharacterStats,
  resolveLoadoutDefs,
  rollEquipmentDropForLevel,
  SkillSlotTimers,
  isTargetInHitbox25D,
  type SkillHitbox25D,
  type SkillVfxId,
} from '@moratorium/shared';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';
import { CUSTOM_ART_SPECS } from './customArt';
import { COMBAT_KEYS, drawOverheadBars, isAnyCodePressed, skillSlotForCode } from './combatKeys';
import { PotionController } from './potionController';
import { DoubleTapRunController, moveDirFromCode } from './runInput';
import {
  castCounterStrike,
  castSkill,
  SkillRuntime,
  type SkillHost,
  type SkillProjectileOpts,
  type SkillTarget,
} from './skillRuntime';
import { drawMarkPips } from './vfx/fragrancePips';
import { loadSolarisVfx } from './vfx/loadSolarisVfx';
import type { SolarisVfxOverlay } from './vfx/SolarisVfxOverlay';

/** Skill-runtime target id of the raid boss (seals use their own ids). */
const BOSS_TARGET_ID = 'boss';
/** Body radii used by AoE, 2.5D hitboxes and lane shots. */
const BOSS_BODY_RADIUS = 36;
const SEAL_BODY_RADIUS = 20;
import type { SkillCutInData } from '../components/CombatHudShared';
import { markFrame } from './frameRate';

export interface BossRaidHudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  patternAlert: string | null;
  elapsedSec: number;
  comboCount: number;
  /** Remaining cooldown per loadout slot (index = slot, see docs/13 §2). */
  cooldowns: number[];
  /** Equipped skill id per loadout slot (null = empty), as the scene resolved it for this run. */
  skillIds: (string | null)[];
  dashCooldown: number;
  shieldActive: boolean;
  hpPotions: number;
  mpPotions: number;
  hpPotionCd: number;
  mpPotionCd: number;
  potionCdMax: number;
  hasAiCompanion: boolean;
  sealsAlive: number;
  activeCutIn: SkillCutInData | null;
  status: 'fighting' | 'victory' | 'defeat';
  clearTimeSec?: number;
  reward?: {
    gold: number;
    starShards: number;
    enhanceStones: number;
    epicDrop: EquipmentItem;
  };
}

interface TelegraphZone {
  id: string;
  kind: 'circle' | 'cone' | 'cross';
  x: number;
  y: number;
  radius: number;
  facing?: 1 | -1;
  timer: number;
  maxTimer: number;
  damage: number;
}

interface SealEntity {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  container: PIXI.Container;
  g: PIXI.Graphics;
  hpBar: PIXI.Graphics;
  marksG: PIXI.Graphics;
  markStacks: number;
  markId?: string;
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
  /** 2.5D shot: hits by ground lane (|target ground Y − groundY| ≤ halfZ + body × 0.7) */
  halfZ?: number;
  groundY?: number;
  vfxId?: SkillVfxId;
  onHit?: (target: SkillTarget) => void;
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

const ARENA_W = 1120;
const ARENA_MIN_Y = 315;
const ARENA_MAX_Y = 535;

export class BossRaidScene {
  private app: PIXI.Application;
  private profile: CharacterProfile;
  private mealExpiry = 0;
  private bossId: BossId;
  private withAiCompanion: boolean;
  private onHudUpdate: (snap: BossRaidHudSnapshot) => void;
  private potionCtl: PotionController;

  private root = new PIXI.Container();
  private worldLayer = new PIXI.Container();
  private telegraphLayer = new PIXI.Graphics();
  private entityLayer = new PIXI.Container();
  private vfxLayer = new PIXI.Container();

  // Player
  private playerContainer = new PIXI.Container();
  private playerSprite!: PIXI.Sprite;
  private playerBarsG = new PIXI.Graphics();
  private playerTextures: Record<string, PIXI.Texture> = {};
  private px = 250;
  private py = 435;
  private pFacing: 1 | -1 = 1;
  private hp = 240;
  private maxHp = 240;
  private mp = 100;
  private maxMp = 100;
  private atk = 35;
  private def = 14;
  private critBonus = 0;
  private critDamageMult = BASE_CRIT_DAMAGE_MULT;

  // Optional AI Healer Companion ("동료 치유사 세라")
  private aiContainer: PIXI.Container | null = null;
  private aiSprite: PIXI.Sprite | null = null;
  private aiBarsG: PIXI.Graphics | null = null;
  private aiTextures: Record<string, PIXI.Texture> = {};
  private aiX = 160;
  private aiY = 445;
  private aiHealCd = 5.5;

  // Boss: 탐욕의 사도 루브릭
  private bossContainer = new PIXI.Container();
  private bossBodyG = new PIXI.Graphics();
  private bossMarksG = new PIXI.Graphics();
  private bossMarkStacks = 0;
  private bossMarkId = '';
  /** SolarisVFX skill overlay (Three.js canvas over this one); null until loaded or without WebGL */
  private vfx: SolarisVfxOverlay | null = null;
  private destroyed = false;
  private bossX = 820;
  private bossY = 430;
  private bossFacing: 1 | -1 = -1;
  private bossHp = 1850;
  private bossMaxHp = 1850;
  private bossPhase: 1 | 2 = 1;
  private bossPatternCd = 2.0;
  private bossPatternIdx = 0;
  private bossHurtFlash = 0;
  private bossSquash = 0;
  private patternAlert: string | null = null;
  private patternAlertTimer = 0;

  // Phase 2 Seals
  private seals: SealEntity[] = [];
  private sealsSpawned = false;

  // Combat & Timers
  private telegraphs: TelegraphZone[] = [];
  private vfxList: VfxEntity[] = [];
  private particles: ParticleEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private keys = new Set<string>();
  private readonly runInput = new DoubleTapRunController();
  private virtualDir = { x: 0, y: 0 };

  private elapsedSec = 0;
  private attackAnimTimer = 0;
  private basicAtkCd = 0;
  /** Equipped skill per loadout slot (null = empty); resolved once per raid. */
  private skillSlots: (ClassSkillDef | null)[] = [];
  private skillTimers = new SkillSlotTimers();
  /** CC / ground zones / channel / counter state for P2 skills (docs/13 §4). */
  private crowd = new CrowdControl();
  private skillRt = new SkillRuntime(this.crowd);
  private skillHost: SkillHost = this.createSkillHost();
  private zoneLayer = new PIXI.Graphics();
  private dashCd = 0;
  private invulnTimer = 0;
  private shieldTimer = 0;
  private hitStopTimer = 0;
  private screenShake = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private animTimer = 0;
  private frame = 0;
  private hudEmitTimer = 0;
  private status: 'fighting' | 'victory' | 'defeat' = 'fighting';
  private rewardData: BossRaidHudSnapshot['reward'];
  private activeCutIn: SkillCutInData | null = null;
  private cutInTimer = 0;
  private cutInSeq = 0;
  private inputLocked = false;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(
    app: PIXI.Application,
    profile: CharacterProfile,
    bossId: BossId,
    withAiCompanion: boolean,
    onHudUpdate: (snap: BossRaidHudSnapshot) => void,
    onConsumePotion: (id: PotionId) => void,
    private readonly sendRaid?: (input: RaidInput) => boolean,
  ) {
    this.app = app;
    this.profile = profile;
    this.mealExpiry = profile.activeBuff?.expiresAt ?? 0;
    this.bossId = bossId;
    this.withAiCompanion = withAiCompanion;
    this.onHudUpdate = onHudUpdate;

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
    this.skillSlots = resolveLoadoutDefs(profile);
    const migrated = migratePotionsV1(profile);
    const stock = { ...migrated.potionStock };
    // Boss raid is manual play: no auto-use and no auto-buy (see docs/12 §3)
    this.potionCtl = new PotionController({
      level: profile.level,
      stock: () => stock,
      settings: migrated.potionSettings!,
      maxHp: this.maxHp,
      maxMp: this.maxMp,
      onConsume: (id) => {
        stock[id] = Math.max(0, (stock[id] ?? 0) - 1);
        onConsumePotion(id);
      },
    });

    const bossDef = BOSS_ROSTER[bossId];
    this.bossMaxHp = withAiCompanion ? bossDef.baseHp + 250 : bossDef.baseHp;
    this.bossHp = this.bossMaxHp;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
  }

  public init() {
    this.app.stage.addChild(this.root);
    this.root.addChild(this.worldLayer);
    this.buildCathedralArena();
    this.worldLayer.addChild(this.zoneLayer, this.telegraphLayer, this.entityLayer, this.vfxLayer);

    this.buildPlayer();
    if (this.withAiCompanion) this.buildAiCompanion();
    this.buildBoss();
    if (this.sendRaid && !this.sendRaid({ op: 'start', bossId: this.bossId, companion: this.withAiCompanion })) this.receiveRaid(null);

    audioManager.playSunsetBell();
    this.showAlert(`⚔️ 주간 보스 「${BOSS_ROSTER[this.bossId].name}」 전투 시작! 주황 장판을 회피하세요!`, 3.2);
    this.emitHud();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.add(this.update, this);

    void loadSolarisVfx(this.app.canvas.parentElement, { lane: { top: ARENA_MIN_Y, bottom: ARENA_MAX_Y } }).then((overlay) => {
      if (!overlay) return;
      if (this.destroyed) {
        overlay.dispose();
        return;
      }
      this.vfx = overlay;
      this.syncVfxView();
    });
  }

  /** The overlay's camera shows exactly the world rect the world layer shows (shake included). */
  private syncVfxView() {
    const vfx = this.vfx;
    if (!vfx) return;
    const { width: sw, height: sh } = this.app.screen;
    const sc = this.worldLayer.scale.x || 1;
    const { x, y } = this.worldLayer.position;
    vfx.setViewport(sw, sh);
    vfx.setViewRect(-x / sc, (sw - x) / sc, -y / sc, (sh - y) / sc);
  }

  private buildCathedralArena() {
    const bg = new PIXI.Graphics();
    // Grand Sunlit-Twilight Royal Cathedral Hall
    bg.rect(0, 0, ARENA_W, 315).fill(0x1f2642);
    bg.rect(0, 0, ARENA_W, 110).fill(0x2d375e);

    // Tall golden stained-glass arches
    for (let x = 75; x < ARENA_W - 70; x += 195) {
      bg.roundRect(x, 45, 102, 215, 50).fill(0x3b4875).stroke({ color: 0xc9963b, width: 3 });
      bg.roundRect(x + 10, 56, 82, 192, 40).fill(0xf3c969);
      bg.moveTo(x + 10, 248).lineTo(x + 92, 248).lineTo(x + 165, 540).lineTo(x + 25, 540).closePath().fill({ color: 0xffe89c, alpha: 0.08 });
    }

    // Royal marble pillars
    for (let x = 22; x < ARENA_W; x += 195) {
      bg.rect(x, 20, 34, 296).fill(0xe4d9c5).stroke({ color: 0x8f7e63, width: 2 });
      bg.rect(x - 6, 300, 46, 18).fill(0xcab99b);
    }

    // Grand Marble Arena Floor + Crimson Carpet Center Strip
    bg.rect(0, 312, ARENA_W, 310).fill(0xdfd3be);
    bg.rect(0, 310, ARENA_W, 10).fill(0xb9a688);
    // Royal crimson runner carpet across center of arena
    bg.rect(0, 392, ARENA_W, 82).fill(0x7c2d3b);
    bg.rect(0, 396, ARENA_W, 4).fill(0xf3c969);
    bg.rect(0, 466, ARENA_W, 4).fill(0xf3c969);

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 17; c++) {
        const tx = c * 64 + 8;
        if (tx + 54 <= ARENA_W - 8) {
          bg.roundRect(tx, 326 + r * 36, 54, 28, 3).stroke({ color: 0xbfa989, width: 1, alpha: 0.45 });
        }
      }
    }
    this.worldLayer.addChild(bg);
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
    this.playerSprite.scale.set(1.68);
    this.playerContainer.addChild(this.playerSprite, this.playerBarsG);
    this.playerContainer.position.set(this.px, this.py);
    this.entityLayer.addChild(this.playerContainer);
  }

  private buildAiCompanion() {
    const aiAppearance = {
      hairStyle: 'long_straight' as const,
      outfit: 'healer_robe' as const,
      weapon: 'dawn_staff' as const,
      accessory: 'sun_halo' as const,
      skinColor: '#FFE5D4',
      hairColor: '#F3DC9B',
      eyeColor: '#3B82F6',
      outfitPrimary: '#FFFDF7',
      outfitSecondary: '#2A4B9B',
      accentColor: '#F3C65F',
    };
    const t0 = PIXI.Texture.from(bakeAvatarCanvas(aiAppearance, 'idle', 0, null));
    const t1 = PIXI.Texture.from(bakeAvatarCanvas(aiAppearance, 'idle', 1, null));
    t0.source.scaleMode = 'nearest';
    t1.source.scaleMode = 'nearest';
    this.aiTextures = { idle_0: t0, idle_1: t1 };

    this.aiContainer = new PIXI.Container();
    this.aiSprite = new PIXI.Sprite(t0);
    this.aiSprite.anchor.set(0.5, 0.94);
    this.aiSprite.scale.set(1.55);

    const tag = new PIXI.Text({
      text: '[동료] 치유사 세라',
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 11,
        fontWeight: '800',
        fill: '#86EFAC',
        stroke: { color: '#181622', width: 3 },
      },
    });
    tag.anchor.set(0.5, 0);
    tag.position.set(0, 6);

    this.aiBarsG = new PIXI.Graphics();
    this.aiContainer.addChild(this.aiSprite, this.aiBarsG, tag);
    this.aiContainer.position.set(this.aiX, this.aiY);
    this.entityLayer.addChild(this.aiContainer);
  }

  private buildBoss() {
    this.drawBossSprite(false);
    const label = new PIXI.Text({
      text: BOSS_ROSTER[this.bossId].name,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 14,
        fontWeight: '900',
        fill: this.bossId === 'selene' ? '#DDD6FE' : '#FFE07A',
        stroke: { color: '#181622', width: 4 },
      },
    });
    label.anchor.set(0.5, 1);
    label.position.set(0, -172);
    this.bossContainer.addChild(this.bossBodyG, this.bossMarksG, label);
    this.bossContainer.position.set(this.bossX, this.bossY);
    this.entityLayer.addChild(this.bossContainer);
  }

  private drawBossSprite(flash: boolean) {
    const g = this.bossBodyG;
    g.clear();
    const s = 1.72;
    const isP2 = this.bossPhase === 2;
    const isSelene = this.bossId === 'selene';
    const coat = flash ? 0xffffff : isSelene ? (isP2 ? 0x4c1d95 : 0x312e81) : (isP2 ? 0x3b172c : 0x222645);
    const trim = flash ? 0xffffff : isSelene ? (isP2 ? 0xf472b6 : 0xc4b5fd) : (isP2 ? 0xff7b54 : 0xf3c65f);
    const eye = isSelene ? 0x38bdf8 : isP2 ? 0xff2e63 : 0xfacc15;

    // Ground aura
    g.ellipse(0, 0, 44, 14).fill({ color: isP2 ? 0xdc2626 : 0x16192c, alpha: isP2 ? 0.42 : 0.35 });
    // Mantle
    g.roundRect(-22 * s, -68 * s, 44 * s, 64 * s, 10 * s).fill(coat).stroke({ color: trim, width: 3 });
    // Gold sash & emblem
    g.rect(-7 * s, -62 * s, 14 * s, 56 * s).fill(trim);
    // Head
    g.circle(0, -80 * s, 15 * s).fill(flash ? 0xffffff : 0x16182c).stroke({ color: trim, width: 2.5 });
    // Eyes
    g.rect(-7 * s, -82 * s, 4.5 * s, 3 * s).fill(eye);
    g.rect(3 * s, -82 * s, 4.5 * s, 3 * s).fill(eye);
    // Crown
    g.moveTo(-16 * s, -92 * s)
      .lineTo(-10 * s, -110 * s)
      .lineTo(0, -96 * s)
      .lineTo(10 * s, -110 * s)
      .lineTo(16 * s, -92 * s)
      .closePath()
      .fill(0xf3c65f);
    // Giant Golden Ledger-Hammer
    g.rect(20 * s, -92 * s, 7 * s, 78 * s).fill(0x8b6420);
    g.roundRect(8 * s, -104 * s, 30 * s, 20 * s, 5).fill(trim).stroke({ color: 0x451a03, width: 2.5 });
  }

  private spawnPhase2Seals() {
    this.sealsSpawned = true;
    const spots = [
      { x: 260, y: 365 },
      { x: 860, y: 495 },
    ];
    spots.forEach((sp, i) => {
      const container = new PIXI.Container();
      const g = new PIXI.Graphics();
      g.moveTo(0, -48).lineTo(22, -24).lineTo(0, 0).lineTo(-22, -24).closePath().fill(0xfacc15).stroke({ color: 0x78350f, width: 3 });
      g.circle(0, -24, 8).fill(0xfffbeb);
      const hpBar = new PIXI.Graphics();
      const tag = new PIXI.Text({
        text: `황금 수호석 ${i + 1}`,
        style: { fontFamily: 'Pretendard, sans-serif', fontSize: 11, fontWeight: '800', fill: '#FFE07A', stroke: { color: '#181622', width: 3 } },
      });
      tag.anchor.set(0.5, 1);
      tag.position.set(0, -58);
      const marksG = new PIXI.Graphics();
      container.addChild(g, hpBar, marksG, tag);
      container.position.set(sp.x, sp.y);
      this.entityLayer.addChild(container);
      this.seals.push({ id: `seal_${i}`, x: sp.x, y: sp.y, hp: 220, maxHp: 220, container, g, hpBar, marksG, markStacks: 0 });
    });
  }

  private showAlert(msg: string, dur = 2.4) {
    this.patternAlert = msg;
    this.patternAlertTimer = dur;
  }

  public setVirtualMove(dx: number, dy: number) {
    this.virtualDir.x = dx;
    this.virtualDir.y = dy;
  }

  private run = '';
  private moveIn = 0;

  /** Online the scene interpolates and draws. Only a server victory can end the fight with loot. */
  public receiveRaid(state: RaidWire | null) {
    if (!this.sendRaid || this.destroyed || this.status !== 'fighting') return;
    if (!state) {
      this.status = 'defeat';
      this.showAlert('서버 연결을 확인한 뒤 다시 도전해 주세요.');
      this.emitHud();
      return;
    }
    if (this.run && this.run !== state.run) return;
    this.run = state.run;
    if (Math.hypot(state.x - this.px, state.y - this.py) > 125) { this.px = state.x; this.py = state.y; }
    if (state.hp < this.hp) this.spawnFloatingText(this.px, this.py - 108, '-' + Math.round(this.hp - state.hp), '#FB7185');
    this.hp = state.hp;
    this.mp = state.mp;
    this.bossX = state.bossX;
    this.bossY = state.bossY;
    if (state.bossHp < this.bossHp) {
      const damage = this.bossHp - state.bossHp;
      this.spawnFloatingText(this.bossX, this.bossY - 140, String(damage), '#FFFFFF');
      this.bossHurtFlash = 0.12;
      this.bossSquash = 0.14;
      this.comboCount++;
      this.comboTimer = 2.8;
      this.drawBossSprite(true);
      this.spawnSparkBurst(this.bossX, this.bossY - 82, 0xffffff, 8);
      audioManager.playHit();
    }
    this.bossHp = state.bossHp;
    if (state.seals.length && !this.sealsSpawned) {
      this.bossPhase = 2;
      this.spawnPhase2Seals();
      this.showAlert('2페이즈! 황금 수호석을 파괴하세요.');
    }
    this.seals.forEach((seal, i) => {
      if (seal.hp && !state.seals[i]) this.spawnSparkBurst(seal.x, seal.y - 24, 0xfacc15, 14);
      seal.hp = state.seals[i] ?? 0;
      seal.container.visible = seal.hp > 0;
    });
    if (state.zones.length && !this.telegraphs.length) {
      this.showAlert({ cone: '전방 강타!', circle: '추적 낙뢰!', cross: '십자 심판!' }[state.zones[0].kind], 1.2);
    }
    this.telegraphs = state.zones;
    this.elapsedSec = state.elapsed;
    if (!state.hp) this.status = 'defeat';
    if (state.victory) {
      this.status = 'victory';
      this.rewardData = { ...RAID_REWARD, epicDrop: state.victory.drop };
      this.telegraphs = [];
      this.telegraphLayer.clear();
      this.bossContainer.visible = false;
      this.spawnSparkBurst(this.bossX, this.bossY - 70, 0xfde047, 36);
      audioManager.playCoin();
    }
    this.emitHud();
  }

  public triggerBasicAttack() {
    if (this.inputLocked || this.status !== 'fighting' || this.basicAtkCd > 0) return;
    if (this.skillRt.isChanneling()) return;
    this.sendRaid?.({ op: 'attack', run: this.run, facing: this.pFacing });
    this.basicAtkCd = 0.28;
    this.attackAnimTimer = 0.22;
    const isRanged = this.profile.classId === 'mage' || this.profile.classId === 'healer' || this.profile.classId === 'archer';
    if (isRanged) {
      audioManager.playMagic();
      const shotCol = this.profile.classId === 'archer' ? 0xfb7185 : this.profile.classId === 'mage' ? 0xc084fc : 0x7cc6fe;
      this.spawnProjectile(this.px + this.pFacing * 28, this.py - 50, this.pFacing * 640, 0, Math.round(this.atk * 1.1), shotCol);
    } else {
      audioManager.playSlash();
      this.spawnCrescentSmear(this.px + this.pFacing * 56, this.py - 46, 92, 0xfff8dc, 0xfacc15);
      this.hitTargetsInRadius(this.px + this.pFacing * 64, this.py, 118, Math.round(this.atk * 1.15), false);
    }
  }

  /** Casts the skill equipped in loadout `slot` (0..4). Empty / cooling / low-MP slots are ignored. */
  public triggerSkill(slot: number) {
    if (this.inputLocked || this.status !== 'fighting') return;
    const skill = this.skillSlots[slot];
    // Rooted while channeling (연환 검무 / 피루엣 사격): dash or reposition (발레 스텝) can break it.
    if (!skill || (this.skillRt.isChanneling() && skill.kind !== 'reposition') || !this.skillTimers.isReady(slot) || this.mp < skill.mpCost) return;

    this.sendRaid?.({ op: 'skill', run: this.run, slot, facing: this.pFacing });
    this.mp -= skill.mpCost;
    this.skillTimers.start(slot, skill.cooldownSec);
    this.attackAnimTimer = 0.34;

    if (skill.slotType === 'ultimate') {
      this.cutInSeq += 1;
      this.activeCutIn = {
        id: this.cutInSeq,
        slot: 0,
        isSelf: true,
        speakerName: this.profile.nickname,
        skillName: skill.name,
        accentColor: skill.color,
        cutInUrl: CUSTOM_ART_SPECS.cutIn.fallbackUrl,
      };
      this.cutInTimer = 1.65;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.24);
    }

    castSkill(skill, this.skillHost, this.skillRt);
    this.emitHud();
  }

  /** Scene adapter for the shared skill runtime (docs/13 §4). Targets: boss ('boss') + phase-2 seals (immovable). */
  private createSkillHost(): SkillHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const scene = this;
    return {
      get atk() {
        return scene.atk;
      },
      get maxHp() {
        return scene.maxHp;
      },
      arenaW: ARENA_W,
      tuning: { dashDist: 175, dashMargin: 70, dashCrescent: 125, dashRangeMult: 0.95, burstRingMult: 0.8, meleeCrescent: 120 },
      player: () => ({ x: scene.px, y: scene.py, facing: scene.pFacing }),
      setPlayerX: (x) => {
        scene.px = Math.max(55, Math.min(ARENA_W - 55, x));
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
      },
      targets: () => scene.liveTargets(),
      // Only survivors are returned. Seals come back `ccImmune` (inert objects never receive crowd control) so marks
      // can still land on them.
      hitInRadius: (cx, cy, r, dmg, heavy) => scene.survivors(scene.hitTargetsInRadius(cx, cy, r, dmg, heavy)),
      hitInHitbox25D: (ox, oy, f, box, dmg, heavy) => scene.survivors(scene.hitTargetsInHitbox(ox, oy, f, box, dmg, heavy)),
      damageTarget: (id, dmg, heavy) => {
        if (id === BOSS_TARGET_ID) {
          if (scene.bossHp > 0) scene.damageBoss(dmg, heavy);
          return;
        }
        const s = scene.seals.find((x) => x.id === id && x.hp > 0);
        if (s) scene.damageSeal(s, dmg);
      },
      moveTarget: () => {
        // boss and seals are immovable
      },
      spawnProjectile: (x, y, vx, vy, dmg, color, opts) => scene.spawnProjectile(x, y, vx, vy, dmg, color, opts),
      fx: {
        ring: (x, y, r, c) => scene.spawnRingVfx(x, y, r, c),
        spark: (x, y, c, n) => scene.spawnSparkBurst(x, y, c, n),
        crescent: (x, y, r, i, o) => scene.spawnCrescentSmear(x, y, r, i, o),
        afterimage: () => scene.spawnDashAfterimage(),
        text: (x, y, s, c) => scene.spawnFloatingText(x, y, s, c),
        shake: (sec) => {
          scene.screenShake = sec;
        },
        castVfx: (ev) => scene.vfx?.cast(ev) ?? false,
      },
    };
  }

  private bossTarget(): SkillTarget {
    return { id: BOSS_TARGET_ID, x: this.bossX, y: this.bossY, isBoss: true, bodyRadius: BOSS_BODY_RADIUS };
  }

  private sealTarget(s: SealEntity): SkillTarget {
    return { id: s.id, x: s.x, y: s.y, isBoss: true, bodyRadius: SEAL_BODY_RADIUS, ccImmune: true };
  }

  private liveTargets(): SkillTarget[] {
    const out: SkillTarget[] = [];
    if (this.bossHp > 0) out.push(this.bossTarget());
    for (const s of this.seals) if (s.hp > 0) out.push(this.sealTarget(s));
    return out;
  }

  /** Targets of `hits` still standing after the hit (CC / marks never go to what the hit just destroyed). */
  private survivors(hits: SkillTarget[]): SkillTarget[] {
    return hits.filter((t) => (t.id === BOSS_TARGET_ID ? this.bossHp > 0 : (this.seals.find((s) => s.id === t.id)?.hp ?? 0) > 0));
  }

  public triggerDash() {
    if (this.inputLocked || this.status !== 'fighting' || this.dashCd > 0) return;
    this.skillRt.cancelChannel();
    this.dashCd = 1.4;
    this.invulnTimer = 0.48;
    this.spawnDashAfterimage();
    const moveDirX =
      this.virtualDir.x ||
      (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)
        ? -1
        : isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)
          ? 1
          : this.pFacing);
    const moveDirY =
      this.virtualDir.y ||
      (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)
        ? -1
        : isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)
          ? 1
          : 0);
    const len = Math.hypot(moveDirX, moveDirY) || 1;
    this.px = Math.max(60, Math.min(ARENA_W - 60, this.px + (moveDirX / len) * 155));
    this.py = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, this.py + (moveDirY / len) * 110));
    this.sendRaid?.({ op: 'dash', run: this.run, x: this.px, y: this.py, facing: this.pFacing });
    audioManager.playSlash();
  }

  public triggerPotion(kind: 'hp' | 'mp' = 'hp') {
    if (this.inputLocked || this.status !== 'fighting') return;
    const res = this.potionCtl.tryUse(kind, kind === 'hp' ? this.hp : this.mp, kind === 'hp' ? this.maxHp : this.maxMp);
    if (!res) return;
    audioManager.playHeal();
    if (kind === 'hp') {
      this.hp = Math.min(this.maxHp, this.hp + POTION_DEFS[res.id].amount);
      this.spawnFloatingText(this.px, this.py - 110, `+${Math.round(res.restored)} 물약!`, '#4ADE80');
      this.spawnRingVfx(this.px, this.py - 30, 72, 0x4ade80);
    } else {
      this.mp = Math.min(this.maxMp, this.mp + POTION_DEFS[res.id].amount);
      this.spawnFloatingText(this.px, this.py - 96, `+${Math.round(res.restored)} MP`, '#60A5FA');
      this.spawnRingVfx(this.px, this.py - 30, 64, 0x60a5fa);
    }
    this.emitHud();
  }

  public triggerMpPotion() {
    this.triggerPotion('mp');
  }

  /** Damages seals + boss in range; returns what was hit (CC is applied by the caller). */
  private hitTargetsInRadius(cx: number, cy: number, radius: number, baseDmg: number, heavy: boolean): SkillTarget[] {
    const hit: SkillTarget[] = [];
    // Check seals first
    for (const s of this.seals) {
      if (s.hp <= 0) continue;
      if (Math.hypot(s.x - cx, (s.y - cy) * 1.35) <= radius + SEAL_BODY_RADIUS) {
        hit.push(this.sealTarget(s));
        this.damageSeal(s, baseDmg);
      }
    }
    // Check boss
    if (this.bossHp > 0 && Math.hypot(this.bossX - cx, (this.bossY - cy) * 1.35) <= radius + BOSS_BODY_RADIUS) {
      hit.push(this.bossTarget());
      this.damageBoss(baseDmg, heavy);
    }
    if (hit.length > 0 && heavy) this.hitStopTimer = 0.045;
    return hit;
  }

  /** Damages seals + boss inside a 2.5D ground hitbox (body radius: boss 36, seal 20). */
  private hitTargetsInHitbox(ox: number, oy: number, facing: 1 | -1, box: SkillHitbox25D, baseDmg: number, heavy: boolean): SkillTarget[] {
    const hit: SkillTarget[] = [];
    const origin = { x: ox, y: oy };
    for (const s of this.seals) {
      if (s.hp <= 0 || !isTargetInHitbox25D(origin, facing, box, s, SEAL_BODY_RADIUS)) continue;
      hit.push(this.sealTarget(s));
      this.damageSeal(s, baseDmg);
    }
    if (this.bossHp > 0 && isTargetInHitbox25D(origin, facing, box, { x: this.bossX, y: this.bossY }, BOSS_BODY_RADIUS)) {
      hit.push(this.bossTarget());
      this.damageBoss(baseDmg, heavy);
    }
    if (hit.length > 0 && heavy) this.hitStopTimer = 0.045;
    return hit;
  }

  private damageSeal(s: SealEntity, baseDmg: number) {
    if (this.sendRaid) return;
    const dmg = Math.round(baseDmg * 1.15 * this.skillRt.playerAtkMult(this.px, this.py));
    s.hp = Math.max(0, s.hp - dmg);
    audioManager.playHit();
    this.spawnSparkBurst(s.x, s.y - 24, 0xfacc15, 8);
    this.spawnFloatingText(s.x, s.y - 54, `${dmg}`, '#FFE07A');
    if (s.hp <= 0) {
      s.container.visible = false;
      this.skillRt.marks.forget(s.id);
      this.spawnSparkBurst(s.x, s.y - 24, 0xffffff, 16);
      this.showAlert('✨ 황금 수호석 파괴! 보스의 방어력이 약화됩니다!', 2.2);
    }
  }

  private damageBoss(baseDmg: number, heavy: boolean) {
    if (this.sendRaid) return;
    const sealsAlive = this.seals.filter((s) => s.hp > 0).length;
    const sealReduction = sealsAlive > 0 ? 0.55 : 1.0;
    const isCrit =
      this.skillRt.forceCrit ||
      Math.random() < (heavy ? 0.35 : 0.22) + this.critBonus + this.skillRt.bonusCritPct / 100;
    // Sanctuary ATK buff × stagger vulnerability (올려베기 on a boss)
    const mods = this.skillRt.playerAtkMult(this.px, this.py) * this.skillRt.damageTakenMultOf(BOSS_TARGET_ID);
    const dmg = Math.max(1, Math.round(baseDmg * sealReduction * mods * (isCrit ? this.critDamageMult : 0.94 + Math.random() * 0.14)));

    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHurtFlash = 0.12;
    this.bossSquash = 0.14;
    this.comboCount += 1;
    this.comboTimer = 2.8;
    this.drawBossSprite(true);
    audioManager.playHit();
    this.spawnSparkBurst(this.bossX, this.bossY - 82, isCrit ? 0xfacc15 : 0xffffff, isCrit ? 14 : 8);
    if (isCrit) {
      this.screenShake = Math.max(this.screenShake, 0.16);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.035);
    }
    this.spawnFloatingText(
      this.bossX + (Math.random() - 0.5) * 32,
      this.bossY - 140,
      isCrit ? `CRIT ${dmg}!` : `${dmg}`,
      isCrit ? '#FDE047' : '#FFFFFF',
    );

    if (this.bossPhase === 1 && this.bossHp <= this.bossMaxHp * 0.5 && this.bossHp > 0) {
      this.bossPhase = 2;
      this.screenShake = 0.35;
      audioManager.playSunsetBell();
      this.showAlert('🔥 2페이즈 광폭화! 황금 수호석 2개를 파괴하고 십자 심판을 피하세요!', 4.0);
      if (!this.sealsSpawned) this.spawnPhase2Seals();
    }

    if (this.bossHp <= 0 && this.status === 'fighting') {
      this.status = 'victory';
      this.telegraphs = [];
      this.telegraphLayer.clear();
      this.bossContainer.visible = false;
      this.spawnSparkBurst(this.bossX, this.bossY - 70, 0xfde047, 36);
      audioManager.playCoin();
      this.rewardData = {
        gold: RAID_REWARD.gold,
        starShards: RAID_REWARD.starShards,
        enhanceStones: RAID_REWARD.enhanceStones,
        epicDrop: rollEquipmentDropForLevel(Math.max(1, this.profile.level), true, { forceRarity: RAID_REWARD.gearRarity }),
      };
      this.emitHud();
    }
  }

  private triggerNextBossPattern() {
    const pattern = this.bossPatternIdx % 3;
    this.bossPatternIdx += 1;

    if (pattern === 0) {
      // Pattern 1: Frontal Cone Cleave
      this.bossFacing = this.px >= this.bossX ? 1 : -1;
      this.showAlert('⚠️ 전방 부채꼴 강타! 보스 뒤쪽이나 측면으로 회피하세요!', 1.8);
      this.telegraphs.push({
        id: `tg_${Date.now()}`,
        kind: 'cone',
        x: this.bossX,
        y: this.bossY,
        radius: 265,
        facing: this.bossFacing,
        timer: 1.15,
        maxTimer: 1.15,
        damage: 44,
      });
    } else if (pattern === 1) {
      // Pattern 2: 3 Tracking Meteor Circles
      this.showAlert('⚡ 추적 낙뢰 3연타! Space(회피)로 장판을 빠져나오세요!', 2.0);
      for (let i = 0; i < 3; i++) {
        const ox = i === 0 ? 0 : (Math.random() - 0.5) * 180;
        const oy = i === 0 ? 0 : (Math.random() - 0.5) * 90;
        this.telegraphs.push({
          id: `tg_${Date.now()}_${i}`,
          kind: 'circle',
          x: Math.max(90, Math.min(ARENA_W - 90, this.px + ox)),
          y: Math.max(ARENA_MIN_Y + 10, Math.min(ARENA_MAX_Y - 10, this.py + oy)),
          radius: 95,
          timer: 1.05 + i * 0.25,
          maxTimer: 1.05 + i * 0.25,
          damage: 36,
        });
      }
    } else {
      // Pattern 3: Cross Arena Judgment (safe in corners!)
      this.showAlert('✝️ 십자 심판! 대각선 모서리 안전 지대로 이동하세요!', 2.0);
      this.telegraphs.push({
        id: `tg_cross_${Date.now()}`,
        kind: 'cross',
        x: this.bossX,
        y: this.bossY,
        radius: 68, // half-width of cross beams
        timer: 1.3,
        maxTimer: 1.3,
        damage: 52,
      });
    }
  }

  private detonateTelegraph(tg: TelegraphZone) {
    this.screenShake = Math.max(this.screenShake, 0.22);
    this.spawnRingVfx(tg.x, tg.y, tg.kind === 'cross' ? 140 : tg.radius * 0.7, 0xf97316);

    if (this.sendRaid || this.invulnTimer > 0) return;

    let hit = false;
    const resolveHit = () => {
      const counter = this.skillRt.tryConsumeCounter();
      if (counter) {
        // 성광 반격: the first hit inside the stance window is negated and answered.
        castCounterStrike(counter, this.skillHost, this.skillRt, this.bossX);
        return true;
      }
      return false;
    };
    if (tg.kind === 'circle') {
      const rx = tg.radius;
      const ry = tg.radius * 0.52;
      hit = Math.hypot((this.px - tg.x) / rx, (this.py - tg.y) / ry) <= 1;
    } else if (tg.kind === 'cone') {
      const dx = this.px - tg.x;
      const dy = (this.py - tg.y) * 1.45;
      const dist = Math.hypot(dx, dy);
      const inFront = (tg.facing ?? -1) * dx >= -10;
      const angle = Math.abs(Math.atan2(dy, Math.abs(dx)));
      hit = dist <= tg.radius && inFront && angle <= 0.68;
    } else if (tg.kind === 'cross') {
      hit = Math.abs(this.px - tg.x) <= tg.radius || Math.abs(this.py - tg.y) <= tg.radius * 0.65;
    }

    if (hit && !resolveHit()) {
      const raw = Math.max(10, tg.damage - Math.floor(this.def * 0.4));
      const shielded = this.shieldTimer > 0 ? Math.round(raw * 0.5) : raw;
      const dmg = Math.max(1, Math.round(shielded * this.skillRt.playerDamageTakenMult(this.px, this.py)));
      this.hp = Math.max(0, this.hp - dmg);
      this.invulnTimer = 0.6;
      audioManager.playHit();
      this.spawnFloatingText(this.px, this.py - 108, `-${dmg}`, '#FB7185');
      if (this.hp <= 0) {
        this.status = 'defeat';
        this.emitHud();
      }
    }
  }

  private spawnCrescentSmear(x: number, y: number, radius: number, innerColor: number, outerColor: number) {
    const g = new PIXI.Graphics();
    g.arc(0, 0, radius, -1.15, 0.95).stroke({ color: outerColor, width: 16, alpha: 0.55 });
    g.arc(0, 0, radius * 0.92, -1.0, 0.85).stroke({ color: innerColor, width: 9, alpha: 0.95 });
    g.position.set(x, y);
    g.scale.x = this.pFacing;
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: this.pFacing * 65, vy: 0, rotSpeed: this.pFacing * 2.2, life: 0.18, maxLife: 0.18 });
  }

  private spawnDashAfterimage() {
    const g = new PIXI.Graphics();
    g.roundRect(-18, -95, 36, 90, 10).fill({ color: 0x7cc6fe, alpha: 0.45 });
    g.position.set(this.px, this.py);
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

  private spawnProjectile(x: number, y: number, vx: number, vy: number, damage: number, color: number, opts?: SkillProjectileOpts) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, 12).fill({ color, alpha: 0.95 }).stroke({ color: 0xffffff, width: 2.5 });
    g.position.set(x, y);
    // the overlay draws this shot itself
    if (opts?.vfxId && this.vfx?.available) g.visible = false;
    this.vfxLayer.addChild(g);
    const life = opts?.life ?? 1.0;
    this.vfxList.push({
      g,
      vx,
      vy,
      rotSpeed: 0,
      life,
      maxLife: life,
      damage,
      radius: 36,
      hitIds: new Set(),
      ...(opts?.halfZ != null ? { halfZ: opts.halfZ, groundY: opts.groundY ?? y + 54 } : {}),
      ...(opts?.vfxId ? { vfxId: opts.vfxId } : {}),
      ...(opts?.onHit ? { onHit: opts.onHit } : {}),
    });
  }

  private spawnSparkBurst(x: number, y: number, color: number, count: number) {
    for (let i = 0; i < count; i++) {
      const g = new PIXI.Graphics();
      const size = 3 + Math.random() * 4;
      g.rect(-size / 2, -size / 2, size, size).fill(color);
      g.position.set(x, y);
      this.vfxLayer.addChild(g);
      const angle = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 220;
      this.particles.push({ g, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 60, gravity: 460, life: 0.3 + Math.random() * 0.2, maxLife: 0.5 });
    }
  }

  private spawnFloatingText(x: number, y: number, str: string, color: string) {
    const text = new PIXI.Text({
      text: str,
      style: { fontFamily: 'Pretendard, sans-serif', fontSize: str.startsWith('CRIT') ? 21 : 17, fontWeight: '900', fill: color, stroke: { color: '#181622', width: 4 } },
    });
    text.anchor.set(0.5);
    text.position.set(x, y);
    this.vfxLayer.addChild(text);
    this.floatingTexts.push({ text, vy: -58, life: 0.8, maxLife: 0.8 });
  }

  public setInputLocked(locked: boolean) {
    this.inputLocked = locked;
    if (locked) {
      this.keys.clear();
      this.runInput.reset();
      this.virtualDir = { x: 0, y: 0 };
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.inputLocked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const code = e.code;
    this.keys.add(code);
    const runDir = moveDirFromCode(code);
    if (runDir) this.runInput.onKeyDown(code, runDir, e.repeat);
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
    this.runInput.onKeyUp(e.code);
  }

  private update(ticker: PIXI.Ticker) {
    markFrame();
    if (this.mealExpiry && Date.now() >= this.mealExpiry) {
      this.mealExpiry = 0;
      const base = computeCharacterStats(this.profile, { includeBuff: false });
      this.atk = base.atk;
      this.critBonus = base.critBonus;
      this.maxHp = base.maxHp;
      this.potionCtl.configure({ maxHp: this.maxHp });
      this.hp = Math.min(this.hp, this.maxHp);
    }
    const dt = Math.min(0.05, ticker.deltaMS / 1000);
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.basicAtkCd = Math.max(0, this.basicAtkCd - dt);
    if (this.cutInTimer > 0) {
      this.cutInTimer -= dt;
      if (this.cutInTimer <= 0) this.activeCutIn = null;
    }
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt);
    this.skillTimers.tick(dt * this.skillRt.cdHasteMult(), this.elapsedSec);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.patternAlertTimer > 0) {
      this.patternAlertTimer -= dt;
      if (this.patternAlertTimer <= 0) this.patternAlert = null;
    }

    if (this.status === 'fighting') {
      this.elapsedSec += dt;
      this.mp = Math.min(this.maxMp, this.mp + dt * MP_REGEN_PER_SEC);
      this.potionCtl.tick(dt);

      // Manual Movement (WASD / Arrows / Touch D-Pad)
      let dx = this.virtualDir.x;
      let dy = this.virtualDir.y;
      if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)) dx -= 1;
      if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)) dx += 1;
      if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)) dy -= 1;
      if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)) dy += 1;

      // Rooted while channeling (연환 검무)
      if (this.skillRt.isChanneling()) {
        dx = 0;
        dy = 0;
      }
      const moving = dx !== 0 || dy !== 0;
      const isRunning = this.runInput.syncVelocity(dx, dy);
      if (moving) {
        const len = Math.hypot(dx, dy);
        const speed = 265 * (isRunning ? FIELD_RUN_SPEED_MULT : 1) * this.skillRt.moveSpeedMult();
        this.px = Math.max(55, Math.min(ARENA_W - 55, this.px + (dx / len) * speed * dt));
        this.py = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, this.py + (dy / len) * (speed * 0.8) * dt));
        if (dx !== 0) this.pFacing = dx > 0 ? 1 : -1;
      }

      if (this.sendRaid && this.run && (this.moveIn -= dt) <= 0) {
        this.moveIn = 0.1;
        this.sendRaid({ op: 'move', run: this.run, x: this.px, y: this.py, facing: this.pFacing });
      }

      // Player animation
      this.animTimer += dt * (moving ? (isRunning ? 15 : 10) : 3);
      this.frame = Math.floor(this.animTimer);
      if (this.attackAnimTimer > 0) this.playerSprite.texture = this.playerTextures[`attack_${this.frame % 2}`];
      else if (moving) this.playerSprite.texture = this.playerTextures[`walk_${this.frame % 4}`];
      else this.playerSprite.texture = this.playerTextures[`idle_${this.frame % 2}`];
      this.playerSprite.scale.x = 1.68 * this.pFacing;
      this.playerSprite.alpha = this.invulnTimer > 0 ? 0.55 : 1;
      drawOverheadBars(
        this.playerBarsG,
        -154,
        this.hp / Math.max(1, this.maxHp),
        this.mp / Math.max(1, this.maxMp),
        56,
      );
      this.playerContainer.position.set(this.px, this.py);
      this.playerContainer.zIndex = Math.round(this.py);

      // AI Companion Healer ("동료 치유사 세라")
      if (this.withAiCompanion && this.aiContainer && this.aiSprite) {
        const targetX = Math.max(70, this.px - 95);
        const targetY = this.py + 8;
        this.aiX += (targetX - this.aiX) * Math.min(1, dt * 3.5);
        this.aiY += (targetY - this.aiY) * Math.min(1, dt * 3.5);
        this.aiContainer.position.set(this.aiX, this.aiY);
        this.aiContainer.zIndex = Math.round(this.aiY);
        this.aiSprite.texture = this.aiTextures[`idle_${this.frame % 2}`];
        if (this.aiBarsG) {
          drawOverheadBars(this.aiBarsG, -142, 1, null, 48);
        }

        this.aiHealCd -= dt;
        if (this.aiHealCd <= 0 && this.hp < this.maxHp * 0.8) {
          this.aiHealCd = 7.0;
          const heal = Math.round(this.maxHp * 0.24);
          this.hp = Math.min(this.maxHp, this.hp + heal);
          audioManager.playHeal();
          this.spawnRingVfx(this.px, this.py - 30, 70, 0x4ade80);
          this.spawnFloatingText(this.px, this.py - 118, `세라의 치유 +${heal}`, '#4ADE80');
        }
      }

      // Boss movement & pattern cadence
      if (this.bossHurtFlash > 0) {
        this.bossHurtFlash -= dt;
        if (this.bossHurtFlash <= 0) this.drawBossSprite(false);
      }
      if (this.bossSquash > 0) {
        this.bossSquash -= dt;
        this.bossBodyG.scale.set(this.bossFacing * 1.12, 0.9);
      } else {
        this.bossBodyG.scale.set(this.bossFacing, 1);
      }

      const dxb = this.px - this.bossX;
      const dyb = this.py - this.bossY;
      const distB = Math.hypot(dxb, dyb);
      // Boss CC (resisted: stun/freeze ×0.3, slow ≥60% speed). Already-cast telegraphs still land.
      const bossCanAct = !this.sendRaid && this.crowd.canAct(BOSS_TARGET_ID);
      if (this.telegraphs.length === 0 && bossCanAct) {
        this.bossFacing = dxb >= 0 ? 1 : -1;
        if (distB > 135) {
          const bSpd = (this.bossPhase === 2 ? 105 : 78) * this.crowd.moveMult(BOSS_TARGET_ID);
          this.bossX += (dxb / distB) * bSpd * dt;
          this.bossY = Math.max(ARENA_MIN_Y + 15, Math.min(ARENA_MAX_Y - 15, this.bossY + (dyb / distB) * bSpd * 0.7 * dt));
        }
      }
      this.bossContainer.position.set(this.bossX, this.bossY);
      this.bossContainer.zIndex = Math.round(this.bossY);

      if (bossCanAct) this.bossPatternCd -= dt;
      if (!this.sendRaid && this.bossPatternCd <= 0) {
        this.triggerNextBossPattern();
        this.bossPatternCd = this.bossPhase === 2 ? 2.6 : 3.4;
      }

      // Skill runtime: CC timers, ground zones, channel hits, counter window
      this.skillRt.tick(dt, this.skillHost);
      this.skillRt.drawZones(this.zoneLayer);

      // Draw & update Seals HP bars
      for (const s of this.seals) {
        if (s.hp <= 0) continue;
        s.hpBar.clear();
        s.hpBar.rect(-24, -54, 48, 6).fill(0x181622);
        s.hpBar.rect(-23, -53, 46 * (s.hp / s.maxHp), 4).fill(0xfacc15);
        s.container.zIndex = Math.round(s.y);
        const mark = this.skillRt.primaryMarkOf(s.id);
        const stacks = mark?.stacks ?? 0;
        const markId = mark?.id ?? '';
        if (stacks !== s.markStacks || markId !== (s.markId ?? '')) {
          s.markStacks = stacks;
          s.markId = markId;
          drawMarkPips(s.marksG, mark?.id ?? 'fragrance', stacks, -74);
        }
      }
      // 마녀 [향기] / 큐피드 [붉은 매듭] pips over the boss name
      const bossMark = this.bossHp > 0 ? this.skillRt.primaryMarkOf(BOSS_TARGET_ID) : null;
      const bossStacks = bossMark?.stacks ?? 0;
      if (bossStacks !== this.bossMarkStacks || (bossMark?.id ?? '') !== (this.bossMarkId ?? '')) {
        this.bossMarkStacks = bossStacks;
        this.bossMarkId = bossMark?.id ?? '';
        drawMarkPips(this.bossMarksG, bossMark?.id ?? 'fragrance', bossStacks, -192);
      }

      // Render & tick Telegraphs
      this.telegraphLayer.clear();
      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        const tg = this.telegraphs[i];
        tg.timer -= dt;
        const p = 1 - Math.max(0, tg.timer) / tg.maxTimer;
        const fillAlpha = 0.16 + p * 0.28;

        if (tg.kind === 'circle') {
          this.telegraphLayer
            .ellipse(tg.x, tg.y, tg.radius, tg.radius * 0.52)
            .fill({ color: 0xf97316, alpha: fillAlpha })
            .stroke({ color: 0xfb923c, width: 2.5, alpha: 0.95 });
        } else if (tg.kind === 'cone') {
          const dir = tg.facing ?? -1;
          this.telegraphLayer
            .moveTo(tg.x, tg.y)
            .lineTo(tg.x + dir * tg.radius, tg.y - tg.radius * 0.45)
            .lineTo(tg.x + dir * tg.radius, tg.y + tg.radius * 0.45)
            .closePath()
            .fill({ color: 0xf97316, alpha: fillAlpha })
            .stroke({ color: 0xfb923c, width: 2.5, alpha: 0.95 });
        } else if (tg.kind === 'cross') {
          this.telegraphLayer
            .rect(tg.x - tg.radius, ARENA_MIN_Y - 10, tg.radius * 2, ARENA_MAX_Y - ARENA_MIN_Y + 30)
            .fill({ color: 0xef4444, alpha: fillAlpha })
            .stroke({ color: 0xfca5a5, width: 2 });
          this.telegraphLayer
            .rect(0, tg.y - tg.radius * 0.65, ARENA_W, tg.radius * 1.3)
            .fill({ color: 0xef4444, alpha: fillAlpha })
            .stroke({ color: 0xfca5a5, width: 2 });
        }

        if (tg.timer <= 0) {
          this.telegraphs.splice(i, 1);
          this.detonateTelegraph(tg);
          // A counter riposte can kill the boss here (victory clears `telegraphs`) — stop iterating.
          if (this.status !== 'fighting') break;
        }
      }
    }

    // VFX & Projectiles
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      // 2.5D lane shots stop exactly where their life ends (no overshoot past the skill's reach on the last frame)
      const step = v.halfZ != null ? Math.min(dt, Math.max(0, v.life)) : dt;
      v.life -= dt;
      v.g.x += v.vx * step;
      v.g.y += v.vy * step;
      // overlay-drawn shot: bring the Pixi orb back if the overlay went away (WebGL context lost)
      if (v.vfxId) v.g.visible = !this.vfx?.available;
      v.g.rotation += v.rotSpeed * dt;
      v.g.alpha = Math.max(0, v.life / v.maxLife);

      if (v.damage && v.radius && v.hitIds) {
        // 2.5D lane shots compare ground lanes so flight height never skews the depth check
        const lane = v.halfZ != null ? { halfZ: v.halfZ, groundY: v.groundY ?? v.g.y + 54 } : null;
        for (const s of this.seals) {
          if (s.hp <= 0 || v.hitIds.has(s.id)) continue;
          const touches = lane
            ? Math.abs(s.x - v.g.x) <= 28 + SEAL_BODY_RADIUS && Math.abs(s.y - lane.groundY) <= lane.halfZ + SEAL_BODY_RADIUS * 0.7
            : Math.hypot(s.x - v.g.x, s.y - 24 - v.g.y) <= v.radius + 18;
          if (touches) {
            v.hitIds.add(s.id);
            this.damageSeal(s, v.damage);
            if (v.onHit && s.hp > 0) v.onHit(this.sealTarget(s));
          }
        }
        const bossTouches =
          this.bossHp > 0 &&
          !v.hitIds.has(BOSS_TARGET_ID) &&
          (lane
            ? Math.abs(this.bossX - v.g.x) <= 28 + BOSS_BODY_RADIUS && Math.abs(this.bossY - lane.groundY) <= lane.halfZ + BOSS_BODY_RADIUS * 0.7
            : Math.hypot(this.bossX - v.g.x, this.bossY - 68 - v.g.y) <= v.radius + 36);
        if (bossTouches) {
          v.hitIds.add(BOSS_TARGET_ID);
          this.damageBoss(v.damage, false);
          if (v.onHit && this.bossHp > 0) v.onHit(this.bossTarget());
        }
      }

      if (v.life <= 0) {
        this.vfxLayer.removeChild(v.g);
        v.g.destroy();
        this.vfxList.splice(i, 1);
      }
    }

    // Particles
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

    // Floating Texts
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

    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    const scale = Math.min(sw / ARENA_W, sh / 620);
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * 12 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * 12 : 0;
    this.worldLayer.scale.set(scale);
    this.worldLayer.position.set((sw - ARENA_W * scale) / 2 + shakeX, (sh - 620 * scale) / 2 + shakeY);
    if (this.vfx) {
      this.syncVfxView();
      this.vfx.update(dt);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private emitHud() {
    this.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.maxMp,
      bossName: `주간 보스 · ${BOSS_ROSTER[this.bossId].name}`,
      bossHp: Math.round(this.bossHp),
      bossMaxHp: this.bossMaxHp,
      bossPhase: this.bossPhase,
      patternAlert: this.patternAlert,
      elapsedSec: this.elapsedSec,
      comboCount: this.comboCount,
      cooldowns: [...this.skillTimers.cooldowns],
      skillIds: this.skillSlots.map((s) => s?.id ?? null),
      dashCooldown: this.dashCd,
      shieldActive: this.shieldTimer > 0,
      hpPotions: this.potionCtl.getCount('hp'),
      mpPotions: this.potionCtl.getCount('mp'),
      hpPotionCd: this.potionCtl.getCooldown('hp'),
      mpPotionCd: this.potionCtl.getCooldown('mp'),
      potionCdMax: POTION_COOLDOWN_SEC,
      hasAiCompanion: this.withAiCompanion,
      sealsAlive: this.seals.filter((s) => s.hp > 0).length,
      activeCutIn: this.activeCutIn,
      status: this.status,
      clearTimeSec: this.status === 'victory' ? Number(this.elapsedSec.toFixed(1)) : undefined,
      reward: this.rewardData,
    });
  }

  public destroy() {
    this.sendRaid?.({ op: 'leave', run: this.run });
    this.destroyed = true;
    this.vfx?.dispose();
    this.vfx = null;
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.app.ticker.remove(this.update, this);
    Object.values(this.playerTextures).forEach((t) => t.destroy(true));
    Object.values(this.aiTextures).forEach((t) => t.destroy(true));
    this.root.destroy({ children: true });
  }
}
