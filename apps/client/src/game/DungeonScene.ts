import * as PIXI from 'pixi.js';
import type { AvatarAppearance, ClassSkillDef, DungeonZoneDef, DungeonZoneId, Seat, WorldEnemy } from '@moratorium/shared';
import { ARENA_W, DUNGEON_ZONES, ROAD_BOTTOM_Y, ROAD_TOP_Y, telegraphSec } from '@moratorium/shared';
import type { Companion, Fighter, HuntEngine, HuntSnapshot, HuntView, LootShow, Mate, Projectile } from '../hunt/huntEngine';
import { FORMATION, HOME } from '../hunt/formation';
import { bakeAvatarCanvas } from './avatarRenderer';
import { audioManager } from './audioManager';
import { COMBAT_KEYS, drawOverheadBars, isAnyCodePressed, skillSlotForCode } from './combatKeys';
import { castSkill, SkillRuntime, type CrowdControlSink, type SkillHost, type SkillVfxEvent } from './skillRuntime';
import { loadSolarisVfx } from './vfx/loadSolarisVfx';
import type { SolarisVfxOverlay } from './vfx/SolarisVfxOverlay';
import { drawMarkPips } from './vfx/fragrancePips';
import { borrowPixiPicture, loadPixiPicture } from './pixiPictures';
import { createAtmosphereFilter, createGroundShadow, type AtmosphereFilterHandle } from './atmosphereFilter';

/** Pixi `label` shared by every in-world UI object. */
const COMBAT_UI = 'combat-ui';
/** After a pause of the page, movement goes on from here instead of jumping. */
const MAX_FRAME_SEC = 0.1;
const HUD_EMIT_SEC = 0.08;

export interface LootNotification {
  id: string;
  name: string;
  rarity: LootShow['rarity'];
  iconColor: string;
}

export interface DungeonHudSnapshot extends HuntSnapshot {
  recentLoot: LootNotification | null;
}

/** A character other than the player's own. */
interface Avatar {
  container: PIXI.Container;
  sprite: PIXI.Sprite;
  hpBar: PIXI.Graphics;
  textures: Record<string, PIXI.Texture>;
  animTimer: number;
}

/** What only a matched player's avatar has. Their skills are replayed here without any effect on the fight. */
interface MateAvatar extends Avatar {
  /** "자리 비움" or "쓰러짐" over their head. */
  stateTag: PIXI.Text;
  effects: SkillRuntime;
  effectsHost: SkillHost;
  zoneG: PIXI.Graphics;
}

/** Replayed skills stun nobody. */
const NO_CROWD: CrowdControlSink = { apply: () => {}, isStaggered: () => false, tick: () => {} };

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
  /** 마녀 [향기] pips over the HP bar, redrawn only when the stack count changes */
  marksG: PIXI.Graphics;
  markStacks: number;
  markId?: string;
}

interface LootDropEntity extends LootShow {
  id: string;
  /** Height above ground. */
  z: number;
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
  rotSpeed: number;
  life: number;
  maxLife: number;
}

/** World units visible across an upright phone screen. */
const PORTRAIT_VIEW_W = 520;

/** Shows a hunt and passes on what the player presses. The hunt itself goes on without it (hunt/huntEngine.ts). */
export class DungeonScene implements HuntView {
  private readonly zone: DungeonZoneDef;
  private enemyTexCache = new Map<string, PIXI.Texture>();
  /** Gives back the pictures only this zone shows. */
  private borrowed: Array<() => void> = [];
  /** Settles when the surroundings are drawn, or cannot be. */
  backdropReady: Promise<void> = Promise.resolve();

  private root = new PIXI.Container();
  private worldLayer = new PIXI.Container();
  private bgFarLayer = new PIXI.Container();
  private bgMidLayer = new PIXI.Container();
  private roadLayer = new PIXI.Container();
  private zoneLayer = new PIXI.Graphics();
  private telegraphLayer = new PIXI.Graphics();
  private entityLayer = new PIXI.Container();
  private fgLayer = new PIXI.Container();
  private lootLayer = new PIXI.Container();
  private vfxLayer = new PIXI.Container();
  private atmosphere: AtmosphereFilterHandle | null = null;
  /** SolarisVFX skill overlay (Three.js canvas over this one); null until loaded or without WebGL */
  private vfx: SolarisVfxOverlay | null = null;
  private shaderTime = 0;
  private destroyed = false;

  private player!: Avatar;
  private playerBarsG = new PIXI.Graphics();
  private ownTag: PIXI.Text | null = null;
  private shownSeat: Seat | null = null;
  private companionViews = new Map<Companion, Avatar>();
  private mateViews = new Map<Mate, MateAvatar>();
  private enemyViews = new Map<string, EnemyView>();
  private projectileViews = new Map<Projectile, PIXI.Graphics>();

  private midLoopW = ARENA_W;
  /** How far the road had moved, and the fight had gone on, when it was last drawn. */
  private shownScrollX: number;
  private shownFightSec: number;

  private lootDrops: LootDropEntity[] = [];
  private lootSeq = 0;
  private recentLoot: LootNotification | null = null;
  private recentLootTimer = 0;
  private particles: ParticleEntity[] = [];
  private vfxList: VfxEntity[] = [];
  private floatingTexts: FloatingText[] = [];
  private screenShake = 0;

  private keys = new Set<string>();
  private virtualDir = { x: 0, y: 0 };
  private inputLocked = false;
  private combatUiHidden = false;
  private hudEmitTimer = 0;

  /** Behind another tab nothing is drawn, so nothing to draw may pile up. */
  private readonly onVisibility = () => this.engine.setView(document.hidden ? null : this);

  constructor(
    private readonly app: PIXI.Application,
    private readonly engine: HuntEngine,
    private readonly own: { nickname: string; appearance: AvatarAppearance },
    private readonly onHudUpdate: (snap: DungeonHudSnapshot) => void,
  ) {
    this.zone = engine.zone;
    this.shownScrollX = engine.world.scrollX;
    this.shownFightSec = engine.fightSec;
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
    this.entityLayer.sortableChildren = true;

    // Experimental Atmosphere ("조·온·습") GLSL Shader on worldLayer only (excludes HTML UI!)
    try {
      this.atmosphere = createAtmosphereFilter(this.zone.atmosphere);
      this.worldLayer.filters = [this.atmosphere.filter];
    } catch {
      this.atmosphere = null;
    }

    void loadSolarisVfx(this.app.canvas.parentElement, { lane: { top: ROAD_TOP_Y, bottom: ROAD_BOTTOM_Y } }).then((overlay) => {
      if (!overlay) return;
      if (this.destroyed) {
        overlay.dispose();
        return;
      }
      this.vfx = overlay;
      this.syncVfxView();
    });

    this.buildScrollingForestAndRoad();
    this.buildPlayer();
    this.placeRoad();
    this.draw(0);
    this.emitHud();

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.releaseKeys);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.onVisibility();
    this.app.ticker.add(this.update, this);
  }

  private async safeLoadTexture(src?: string, trackZoneAsset = false): Promise<PIXI.Texture | null> {
    if (!src || this.destroyed) return null;
    try {
      let loading: Promise<PIXI.Texture>;
      if (trackZoneAsset) {
        const { texture, release } = borrowPixiPicture(src);
        this.borrowed.push(release);
        loading = texture;
      } else {
        loading = loadPixiPicture(src);
      }
      const tex = await loading;
      if (this.destroyed) return null;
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

    this.backdropReady = Promise.all([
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

  // ---------- characters ----------

  private buildPlayer() {
    this.player = this.createAvatar(this.own.appearance, 1.65, createGroundShadow(30, 10), 0);
    this.playerBarsG.label = COMBAT_UI;
    this.player.container.addChild(this.playerBarsG);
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

  private createAvatar(appearance: AvatarAppearance, scale: number, shadow: PIXI.Container, slot: Seat): Avatar {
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
    sprite.scale.set(scale);
    const hpBar = new PIXI.Graphics();
    hpBar.label = COMBAT_UI;
    container.addChild(shadow, sprite, hpBar);
    container.position.set(HOME.x + FORMATION[slot].x, HOME.y + FORMATION[slot].y);
    this.entityLayer.addChild(container);
    return { container, sprite, hpBar, textures, animTimer: slot * 1.3 };
  }

  private createAlly(appearance: AvatarAppearance, name: string, slot: Seat): Avatar {
    const avatar = this.createAvatar(appearance, 1.55, createGroundShadow(26, 9), slot);
    avatar.container.addChild(this.createTag(`${slot + 1}P ${name}`));
    return avatar;
  }

  private destroyAvatar(a: Avatar) {
    a.container.destroy({ children: true });
    Object.values(a.textures).forEach((t) => t.destroy(true));
  }

  private drawAvatar(a: Avatar, f: Fighter, dt: number, moving: boolean, paces: number) {
    a.animTimer += dt * (moving ? paces : 3);
    const frame = Math.floor(a.animTimer);
    if (f.attackAnim > 0) a.sprite.texture = a.textures[`attack_${frame % 2}`];
    else if (moving) a.sprite.texture = a.textures[`walk_${frame % 4}`];
    else a.sprite.texture = a.textures[`idle_${frame % 2}`];
    a.sprite.scale.x = Math.abs(a.sprite.scale.y) * f.facing;
    a.container.position.set(f.x, f.y);
    a.container.zIndex = Math.round(f.y);
  }

  private drawPlayer(dt: number) {
    const { engine, player } = this;
    const standing = engine.reviveIn === null;
    this.drawAvatar(player, engine, dt, standing && (engine.moving || engine.roadMoves), 10);
    player.sprite.alpha = engine.invulnTimer > 0 || !standing ? 0.55 : 1;
    // Overhead Red HP bar + Blue MP bar (MP bar ONLY on self character!)
    drawOverheadBars(this.playerBarsG, -152, engine.hp / Math.max(1, engine.maxHp), engine.mp / Math.max(1, engine.maxMp), 56);
    // Among real players everyone's place is told.
    const seat = engine.mates.length ? engine.seat : null;
    if (seat === this.shownSeat) return;
    this.shownSeat = seat;
    this.ownTag?.destroy();
    this.ownTag = seat === null ? null : this.createTag(`${seat + 1}P ${this.own.nickname}`);
    if (this.ownTag) player.container.addChild(this.ownTag);
  }

  private drawAllies(dt: number) {
    const { companions, mates } = this.engine;
    for (const [ally, view] of this.companionViews) {
      if (companions.includes(ally)) continue;
      this.destroyAvatar(view);
      this.companionViews.delete(ally);
    }
    for (const ally of companions) {
      const { appearance, nickname, slot } = ally.preset;
      let view = this.companionViews.get(ally);
      if (!view) this.companionViews.set(ally, (view = this.createAlly(appearance, nickname, slot)));
      this.drawAvatar(view, ally, dt, ally.moving, 9.5);
      drawOverheadBars(view.hpBar, -142, ally.hp / Math.max(1, ally.maxHp), null, 50);
    }
    for (const [mate, view] of this.mateViews) {
      if (!mates.includes(mate)) this.removeMateView(mate, view);
    }
    for (const mate of mates) {
      const view = this.mateView(mate);
      view.container.alpha = mate.state === 'fighting' ? 1 : 0.5;
      view.stateTag.text = mate.state === 'down' ? '쓰러짐' : mate.state === 'away' ? '자리 비움' : '';
      view.effects.tick(dt, view.effectsHost);
      view.effects.drawZones(view.zoneG);
      this.drawAvatar(view, mate, dt, mate.moving, 9.5);
      drawOverheadBars(view.hpBar, -142, mate.hp, null, 50);
    }
  }

  private mateView(mate: Mate): MateAvatar {
    const known = this.mateViews.get(mate);
    if (known) return known;
    const zoneG = new PIXI.Graphics();
    this.worldLayer.addChildAt(zoneG, this.worldLayer.getChildIndex(this.zoneLayer));
    const { appearance, nickname, seat } = mate.member;
    const avatar = this.createAlly(appearance, nickname, seat);
    const stateTag = this.createTag('');
    stateTag.position.set(0, -172);
    avatar.container.addChild(stateTag);
    const view: MateAvatar = { ...avatar, stateTag, effects: new SkillRuntime(NO_CROWD), effectsHost: this.createEffectsHost(mate), zoneG };
    this.mateViews.set(mate, view);
    return view;
  }

  private removeMateView(mate: Mate, view: MateAvatar) {
    this.destroyAvatar(view);
    view.zoneG.destroy();
    this.mateViews.delete(mate);
  }

  /** Shows another player's skill. What it did to the enemies comes from the server. */
  private createEffectsHost(mate: Mate): SkillHost {
    const { arenaW, tuning, targets } = this.engine.skillHost;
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
      targets,
      hitInRadius: () => [],
      damageTarget: () => {},
      moveTarget: () => {},
      spawnProjectile: (x, y, vx, vy, _dmg, color, opts) => this.engine.shootForShow(x, y, vx, vy, color, opts),
      fx: {
        ring: (x, y, r, c) => this.ring(x, y, r, c),
        spark: (x, y, c, n) => this.spark(x, y, c, n),
        crescent: (x, y, r, i, o) => this.crescent(x, y, r, i, o, mate.facing),
        afterimage: () => this.afterimage(mate.x, mate.y),
        text: (x, y, s, c) => this.text(x, y, s, c),
        // Someone else's hits must not shake this screen.
        shake: () => {},
        castVfx: (ev) => this.castVfx(ev),
      },
    };
  }

  // ---------- enemies ----------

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

    const marksG = new PIXI.Graphics();
    hpBar.label = label.label = marksG.label = COMBAT_UI;
    container.addChild(createGroundShadow(isBoss ? 44 : 24, isBoss ? 13 : 8), bodyG, hpBar, marksG, label);
    this.entityLayer.addChild(container);
    const view: EnemyView = { kind, hurtFlash: 0, squashTimer: 0, container, bodyG, hpBar, marksG, markStacks: 0 };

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

  private drawEnemies(dt: number) {
    const { enemies } = this.engine.world;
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
      const mark = this.engine.primaryMarkOf(en.id);
      const stacks = mark?.stacks ?? 0;
      const markId = mark?.id ?? '';
      if (stacks !== view.markStacks || markId !== (view.markId ?? '')) {
        view.markStacks = stacks;
        view.markId = markId;
        drawMarkPips(view.marksG, mark?.id ?? 'fragrance', stacks, by - 9);
      }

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

  // ---------- what the hunt shows (HuntView) ----------

  /** Overlay skill effect (HuntView); false when the overlay isn't there and the Pixi fallback should draw. */
  public castVfx(ev: SkillVfxEvent): boolean {
    return this.vfx?.cast(ev) ?? false;
  }

  public hit(en: WorldEnemy, dmg: number, isCrit: boolean, isOwn: boolean) {
    const view = this.enemyViews.get(en.id);
    if (view) {
      view.hurtFlash = 0.14;
      view.squashTimer = 0.16;
      if (view.sprite) view.sprite.tint = 0xffc8c8;
      else this.drawEnemySprite(view.bodyG, view.kind, true);
    }
    this.spark(en.x, en.y - (en.isBoss ? 75 : 35), isCrit ? 0xfacc15 : 0xffffff, isOwn ? (isCrit ? 12 : 7) : 4);
    this.text(
      en.x + (Math.random() - 0.5) * 20,
      en.y - (en.isBoss ? 128 : 66),
      isCrit ? `CRIT ${dmg}!` : `${dmg}`,
      // Others' numbers are paler than the player's own.
      isOwn ? (isCrit ? '#FDE047' : '#FFFFFF') : isCrit ? '#E9CF86' : '#B9C6DA',
    );
  }

  public shake(sec: number) {
    this.screenShake = Math.max(this.screenShake, sec);
  }

  public mateSkill(mate: Mate, skill: ClassSkillDef) {
    const { effects, effectsHost } = this.mateView(mate);
    castSkill(skill, effectsHost, effects);
  }

  public loot(loot: LootShow) {
    const container = new PIXI.Container();
    const icon = new PIXI.Graphics();
    icon.circle(0, -10, 9).fill(loot.color).stroke({ color: 0x181622, width: 2 });
    icon.circle(-2, -13, 3).fill(0xffffff);

    const tagBg = new PIXI.Graphics();
    const tagText = new PIXI.Text({
      text: loot.name,
      style: {
        fontFamily: 'Pretendard, sans-serif',
        fontSize: 11,
        fontWeight: '800',
        fill: loot.color,
      },
    });
    tagText.anchor.set(0.5, 0);
    tagText.position.set(0, 3);
    const tw = tagText.width + 10;
    tagBg.roundRect(-tw / 2, 1, tw, 17, 3).fill({ color: 0x181622, alpha: 0.85 });

    tagBg.label = tagText.label = COMBAT_UI;
    container.addChild(icon, tagBg, tagText);
    container.position.set(loot.x, loot.y);
    this.lootLayer.addChild(container);
    this.lootDrops.push({
      ...loot,
      id: `loot_${++this.lootSeq}`,
      z: 18,
      vx: (Math.random() - 0.5) * 140,
      vz: 210 + Math.random() * 90,
      age: 0,
      container,
    });
  }

  public crescent(x: number, y: number, radius: number, innerColor: number, outerColor: number, facing: 1 | -1) {
    const g = new PIXI.Graphics();
    g.arc(0, 0, radius, -1.15, 0.95).stroke({ color: outerColor, width: 16, alpha: 0.55 });
    g.arc(0, 0, radius * 0.92, -1.0, 0.85).stroke({ color: innerColor, width: 9, alpha: 0.95 });
    g.position.set(x, y);
    g.scale.x = facing;
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: facing * 65, rotSpeed: facing * 2.2, life: 0.18, maxLife: 0.18 });
  }

  public afterimage(x: number, y: number) {
    const g = new PIXI.Graphics();
    g.roundRect(-18, -95, 36, 90, 10).fill({ color: 0x7cc6fe, alpha: 0.45 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: 0, rotSpeed: 0, life: 0.25, maxLife: 0.25 });
  }

  public ring(x: number, y: number, radius: number, color: number) {
    const g = new PIXI.Graphics();
    g.circle(0, 0, radius).fill({ color, alpha: 0.25 }).stroke({ color, width: 4.5, alpha: 0.95 });
    g.position.set(x, y);
    this.vfxLayer.addChild(g);
    this.vfxList.push({ g, vx: 0, rotSpeed: 0, life: 0.32, maxLife: 0.32 });
  }

  public spark(x: number, y: number, color: number, count: number) {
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

  public text(x: number, y: number, str: string, color: string) {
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

  // ---------- controls ----------

  public setInputLocked(locked: boolean) {
    this.inputLocked = locked;
    this.engine.setInputLocked(locked);
    if (locked) this.releaseKeys();
  }

  /** Also when the page loses the keyboard: it never hears of the keys being let go. */
  private readonly releaseKeys = () => {
    this.keys.clear();
    this.virtualDir = { x: 0, y: 0 };
    this.engine.setSteer(0, 0);
  };

  public setVirtualMove(dx: number, dy: number) {
    this.virtualDir = { x: dx, y: dy };
  }

  /** Where keys and stick point right now. */
  private steer() {
    let { x, y } = this.virtualDir;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_LEFT)) x -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_RIGHT)) x += 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_UP)) y -= 1;
    if (isAnyCodePressed(this.keys, COMBAT_KEYS.MOVE_DOWN)) y += 1;
    this.engine.setSteer(x, y);
  }

  private readonly handleKeyDown = (e: KeyboardEvent) => {
    if (this.inputLocked) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const { code } = e;
    const isOneOf = (codes: readonly string[]) => codes.includes(code);
    this.keys.add(code);
    if (e.repeat) return;
    const skillSlot = skillSlotForCode(code);
    if (skillSlot !== null) this.engine.triggerSkill(skillSlot);
    else if (isOneOf(COMBAT_KEYS.POTION_CODES)) this.engine.triggerPotion('hp');
    else if (isOneOf(COMBAT_KEYS.MP_POTION_CODES)) this.engine.triggerPotion('mp');
    else if (code === COMBAT_KEYS.BASIC_ATTACK_CODE) this.engine.triggerBasicAttack();
    else if (isOneOf(COMBAT_KEYS.DASH_CODES)) {
      e.preventDefault();
      this.engine.triggerDash();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // ---------- drawing ----------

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

  private update(ticker: PIXI.Ticker) {
    const { engine } = this;
    this.steer();
    engine.advance(performance.now());
    // Animation follows the fight: it freezes in a hit-stop and runs twice as fast at double speed.
    const dt = Math.min(MAX_FRAME_SEC, Math.max(0, engine.fightSec - this.shownFightSec));
    this.shownFightSec = engine.fightSec;
    const realDt = ticker.deltaMS / 1000;
    this.shaderTime += Math.min(MAX_FRAME_SEC, realDt);
    this.atmosphere?.setTime(this.shaderTime);
    if (this.recentLootTimer > 0 && (this.recentLootTimer -= realDt) <= 0) this.recentLoot = null;
    if (dt > 0) this.draw(dt);

    this.hudEmitTimer += realDt;
    if (this.hudEmitTimer < HUD_EMIT_SEC) return;
    this.hudEmitTimer = 0;
    this.emitHud();
  }

  private draw(dt: number) {
    this.applyCombatUiVisibility();
    this.screenShake = Math.max(0, this.screenShake - dt);
    this.moveRoad();
    this.drawPlayer(dt);
    this.drawAllies(dt);
    this.drawEnemies(dt);
    this.engine.skillRt.drawZones(this.zoneLayer);
    this.drawProjectiles();
    this.drawLoot(dt);
    this.drawEffects(dt);
    this.fitCamera();
    if (this.vfx) {
      this.syncVfxView();
      this.vfx.update(dt);
    }
  }

  /** The overlay's camera shows exactly the world rect the world layer shows (portrait follow-cam and shake included). */
  private syncVfxView() {
    const vfx = this.vfx;
    if (!vfx) return;
    const { width: sw, height: sh } = this.app.screen;
    const s = this.worldLayer.scale.x || 1;
    const { x, y } = this.worldLayer.position;
    vfx.setViewport(sw, sh);
    vfx.setViewRect(-x / s, (sw - x) / s, -y / s, (sh - y) / s);
  }

  /** Everything lying on the road moves with it. */
  private moveRoad() {
    const { scrollX } = this.engine.world;
    const shift = scrollX - this.shownScrollX;
    if (shift === 0) return;
    this.shownScrollX = scrollX;
    this.placeRoad();
    for (const l of this.lootDrops) l.x -= shift;
    for (const v of this.vfxList) v.g.x -= shift;
    for (const p of this.particles) p.g.x -= shift;
    for (const m of this.mateViews.values()) m.effects.shiftX(-shift);
    this.vfx?.shiftX(-shift);
  }

  private placeRoad() {
    const { shownScrollX } = this;
    const mirrorLoopW = ARENA_W * 2;
    this.bgFarLayer.x = -((shownScrollX * 0.2) % mirrorLoopW);
    this.bgMidLayer.x = -(shownScrollX % this.midLoopW);
    this.roadLayer.x = -(shownScrollX % mirrorLoopW);
    this.fgLayer.x = -(shownScrollX % ARENA_W);
  }

  private drawProjectiles() {
    const { projectiles } = this.engine;
    for (const [p, g] of this.projectileViews) {
      if (projectiles.includes(p)) continue;
      g.destroy();
      this.projectileViews.delete(p);
    }
    for (const p of projectiles) {
      let g = this.projectileViews.get(p);
      if (!g) {
        g = new PIXI.Graphics();
        g.circle(0, 0, 12).fill({ color: p.color, alpha: 0.95 }).stroke({ color: 0xffffff, width: 2.5 });
        this.vfxLayer.addChild(g);
        this.projectileViews.set(p, g);
      }
      g.position.set(p.x, p.y);
      g.alpha = Math.max(0, p.life / p.maxLife);
      // the overlay draws this shot itself
      g.visible = !(p.vfxId && this.vfx?.available);
    }
  }

  /** Bounces on the ground, then flies to the player, who already owns it. */
  private drawLoot(dt: number) {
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
      if (l.age > 0.65) {
        const mdx = this.engine.x - l.x;
        const mdy = this.engine.y - 30 - (l.y - l.z);
        const dist = Math.hypot(mdx, mdy);
        l.x += (mdx / Math.max(1, dist)) * 520 * dt;
        l.y += (mdy / Math.max(1, dist)) * 520 * dt;
        if (dist < 34) {
          this.recentLoot = { id: l.id, name: l.name, rarity: l.rarity, iconColor: l.color };
          this.recentLootTimer = 2.4;
          audioManager.playCoin();
          l.container.destroy({ children: true });
          this.lootDrops.splice(i, 1);
          continue;
        }
      }
      l.container.position.set(l.x, l.y - l.z);
    }
  }

  private drawEffects(dt: number) {
    for (let i = this.vfxList.length - 1; i >= 0; i--) {
      const v = this.vfxList[i];
      v.life -= dt;
      v.g.x += v.vx * dt;
      v.g.rotation += v.rotSpeed * dt;
      v.g.alpha = Math.max(0, v.life / v.maxLife);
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
  }

  private fitCamera() {
    // Fit Arena cleanly in clamped stage viewport (preserve aspect ratio, never stretch or clip!)
    const sw = this.app.screen.width;
    const sh = this.app.screen.height;
    // Upright phones: fitting the whole arena would leave a thin strip, so zoom in and follow the player.
    const portrait = sw < sh;
    const scale = Math.min(sw / (portrait ? PORTRAIT_VIEW_W : ARENA_W), sh / 620);
    // Look a little ahead of the player, where the mobs are, without leaving the arena
    const camX = portrait
      ? Math.max(sw - ARENA_W * scale, Math.min(0, sw / 2 - (this.engine.x + 90) * scale))
      : (sw - ARENA_W * scale) / 2;
    const shakeX = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    const shakeY = this.screenShake > 0 ? (Math.random() - 0.5) * 6 : 0;
    this.worldLayer.scale.set(scale);
    this.worldLayer.position.set(
      camX + shakeX,
      (sh - 620 * scale) / 2 + shakeY,
    );
  }

  private emitHud() {
    this.onHudUpdate({ ...this.engine.snapshot(), recentLoot: this.recentLoot });
  }

  /** Something was pressed: shown at once instead of with the next update. */
  public refreshHud() {
    this.emitHud();
  }

  public destroy() {
    this.destroyed = true;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.releaseKeys);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.app.ticker.remove(this.update, this);
    this.engine.setView(null);
    this.vfx?.dispose();
    this.vfx = null;
    this.destroyAvatar(this.player);
    for (const view of this.companionViews.values()) this.destroyAvatar(view);
    for (const [mate, view] of this.mateViews) this.removeMateView(mate, view);
    this.enemyTexCache.clear();
    this.root.destroy({ children: true });
    // Unload zone-specific background/prop PNGs from global PIXI.Assets cache to keep mobile memory low
    for (const release of this.borrowed.splice(0)) release();
  }
}
