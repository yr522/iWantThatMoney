import * as THREE from 'three';
import type {
  AvatarAppearance,
  CharacterProfile,
  EmoteId,
  FieldBridgeDef,
  FieldMapDef,
  FieldMapId,
  FieldPlatformDef,
  FieldPropDef,
  PlazaPlayerSnapshot,
} from '@moratorium/shared';
import {
  FIELD_MAPS,
  decodeFieldCoord,
  evaluateFieldCameraPose,
  findSafeSpawn,
  findFieldPath,
  findStandingPointForNodeWorld,
  getFieldGroundSample,
  getFieldGroundY,
  getLifeLicenses,
  type LifeSkillId,
  getWaterZoneBottomY,
  snapClearWireCoord,
  stepFieldMove,
} from '@moratorium/shared';
import { CURSORS } from '../cursors';
import { drawPixelAvatar, type AvatarAnimState } from './avatarRenderer';
import { audioManager } from './audioManager';
import { HeartWaveFx3D } from './heartWaveFx3D';
import { MineFieldController } from './mineController';
import { FishingController } from './fishingController';
import { buildChanneledPlatformGeometry, type ChannelRect } from './fishingTerrain';
import { createBridgePlankTexture, createLakeBankTexture } from './fishingVisuals';
import { FarmController } from './farmController';
import { FieldFloors } from './fieldFloors';
import type { FarmHost } from './farmTypes';
import { FIGHTING_MARK_PX, placeFightingMark, updateFightingMark } from './fightingMark';
import { createDemoFarm } from './farmDemo';
import { createProceduralFieldTexture } from './mineVisuals';
import {
  AMBIENT_NPCS,
  DIALOG_NPC_IDS,
  playerLabel,
  type LightingMode,
  type PlazaSceneController,
  type PlazaSceneOptions,
  type ServerPositionCorrection,
} from './plazaSceneTypes';
import type { TownAction } from './plazaTownLayout';

/** Plants among the layout props that move with the wind. */
const SWAYING_PROPS = new Set(['reed', 'fern', 'flowers', 'sun', 'apple']);
/** Demo mode places the player this far in front of a passage, like the server does. */
const FIELD_WARP_ARRIVE_AHEAD = 1.4;

const CUSTOM_SPRITES = {
  idle: 'new_idle_woman',
  walk1: 'walk1_woman',
  walk2: 'walk2_woman',
  walk3: 'walk3_woman',
  heart: 'heart_woman',
  hello1: 'new_hello1_woman',
  hello2: 'new_hello2_woman',
  hello3: 'new_hello3_woman',
  sit: 'new_sit_woman',
} as const;
type CustomSpriteId = keyof typeof CUSTOM_SPRITES;

const CUSTOM_EMOTES: Partial<Record<EmoteId, { frames: CustomSpriteId[]; fps: number }>> = {
  wave: { frames: ['hello1', 'hello2', 'hello3', 'hello2'], fps: 8 },
  heart: { frames: ['heart'], fps: 1 },
  sit: { frames: ['sit'], fps: 1 },
};

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const EMOTE_SEC = 4.2;
const emoteDuration = (emote: EmoteId) => (emote === 'sit' ? Infinity : EMOTE_SEC);
const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const CUSTOM_CHAR_HEIGHT = 2.65;
const CUSTOM_CHAR_ASPECT = 512 / 768;
const PIXEL_CHAR_HEIGHT = 2.25;
const PIXEL_CHAR_ASPECT = 64 / 96;
const MAX_PENDING_MOVES = 16;
const SNAP_ERROR_WIRE = 150;
const ALPHA_PICK_THRESHOLD = 90;
const ALPHA_MASK_MAX_DIM = 96;
/** Brown earth cliff colors of the fishing hill (camera-facing / other faces), shared by its ramp walls. */
const EARTH_CLIFF_FRONT_COLOR = 0x6b5236;
const EARTH_CLIFF_SIDE_COLOR = 0x54402b;
/** Raised-platform fade while the player stands behind it (see updatePlatformFades). */
const PLATFORM_FADE_OPACITY = 0.32;
const PLATFORM_FADE_BELOW_TOP = 0.5;
const PLATFORM_FADE_X_MARGIN = 1.0;

interface PlatformFade {
  def: FieldPlatformDef;
  materials: THREE.Material[];
  faded: boolean;
}

interface AlphaMask {
  w: number;
  h: number;
  alpha: Uint8Array;
}

interface PropRuntime {
  def: FieldPropDef;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  width: number;
  occluded: boolean;
  labelEl?: HTMLDivElement;
}

interface ActorRuntime {
  id: string;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh;
  nameEl: HTMLDivElement;
  bubbleEl: HTMLDivElement;
  /** Present while a hunt of theirs goes on. */
  markEl?: HTMLDivElement;
  heartFx?: HeartWaveFx3D;
  bubbleTimer: number;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  facing: 1 | -1;
  moving: boolean;
  emote: EmoteId | null;
  emoteTimer: number;
  emoteElapsed: number;
  appearanceKey: string;
  appearance: AvatarAppearance;
  animTimer: number;
  frame: number;
  isNpc?: boolean;
  npcLineTimer?: number;
  npcLines?: string[];
  npcAction?: TownAction;
  npcGreet?: string;
  isCustomSprite: boolean;
  charHeight: number;
  charWidth: number;
  /** Per-actor canvas + texture ONLY when rendering procedural pixel avatars. */
  canvas?: HTMLCanvasElement;
  ctx?: CanvasRenderingContext2D | null;
  ownTexture?: THREE.CanvasTexture;
  lastRenderKey: string;
  visible: boolean;
}

interface PendingMoveDelta {
  seq: number;
  dx: number;
  dz: number;
}

interface HitTarget {
  kind: 'prop' | 'npc' | 'player';
  id: string;
  action?: TownAction;
  prop?: PropRuntime;
}

/**
 * Three.js 2.5D walkable field scene driven entirely by `FIELD_MAPS[fieldId]`.
 * Floor is a perspective XZ plane; buildings, props, NPCs, and players are
 * bottom-center-anchored upright flat billboards with no camera rotation.
 */
export class Field25DScene implements PlazaSceneController {
  private readonly host: HTMLElement;
  private readonly opts: PlazaSceneOptions;
  private readonly map: FieldMapDef;
  private placeSeq: number;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private unitPlane!: THREE.PlaneGeometry;
  private shadowGeo!: THREE.CircleGeometry;
  private shadowMat!: THREE.MeshBasicMaterial;
  private ownedGeometries: THREE.BufferGeometry[] = [];
  private ownedMaterials: THREE.Material[] = [];
  private ownedTextures: THREE.Texture[] = [];
  private alphaMasks = new Map<THREE.Texture, AlphaMask>();
  private customTextures: Record<CustomSpriteId, THREE.Texture> | null = null;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private projVec = new THREE.Vector3();

  private props: PropRuntime[] = [];
  private interactiveMeshes: THREE.Mesh[] = [];
  private walkableMeshes: THREE.Mesh[] = [];
  /** Non-walkable solid terrain (cliff faces, channel banks, ramp sides, bridge railings) that hides water behind it. */
  private terrainSolidMeshes: THREE.Object3D[] = [];
  private wallClipPlanes: THREE.Plane[] = [];
  private hitTargets = new Map<THREE.Object3D, HitTarget>();
  private actors = new Map<string, ActorRuntime>();
  private actorSnapshots = new Map<string, PlazaPlayerSnapshot>();
  private renderFailedIds = new Set<string>();
  private blockedIds = new Set<string>();
  private selfActor!: ActorRuntime;
  private mineCtrl: MineFieldController | null = null;
  private mineAlphaTextures: THREE.Texture[] = [];
  private fishingCtrl: FishingController | null = null;
  /** Channeled platforms (fishing hill) that fade while the player is behind them. Materials are owned elsewhere. */
  private platformFades: PlatformFade[] = [];
  private farmCtrl: FarmController | null = null;
  private latestProfile: CharacterProfile;
  private selfLifeLevel = 1;
  /** The licence this field works with. */
  private get lifeSkill(): LifeSkillId {
    return this.map.mining ? (this.map.mining.activity ?? 'mining') : this.map.fishing ? 'fishing' : 'farming';
  }

  private portalGlowMesh: THREE.Mesh | null = null;
  private portalPulse = 0;
  private sunMesh: THREE.Mesh | null = null;
  private handGroup: THREE.Group | null = null;
  private sunsetActive = false;
  private sunsetElapsed = 0;
  private manualLighting: LightingMode = 'day';
  private activeTint = new THREE.Color(0xffffff);
  private skyColor = new THREE.Color(0x74b3ee);
  private fog!: THREE.Fog;

  private overlayEl: HTMLDivElement | null = null;
  private keys = new Set<string>();
  private clickTarget: { x: number; z: number } | null = null;
  /** Corners still to walk after `clickTarget`. */
  private route: { x: number; z: number }[] = [];
  /** Floors, light and air of fields that are built from a layout. */
  private floors: FieldFloors | null = null;
  private fadeEl: HTMLDivElement | null = null;
  private fieldTime = 0;
  private inputPaused = false;
  private camTargetX = 0;
  private camTargetY = 0;
  private camTargetZ = 0;
  private camDist: number;
  private camTargetDist: number;
  private camPitchDeg: number;
  private camLookY: number;
  private syncTimer = 0;
  private lastSyncedWire = { x: 0, z: 0 };
  private pendingMoves: PendingMoveDelta[] = [];
  private pendingCorrection: ServerPositionCorrection | null = null;
  private lastTimeMs = 0;
  private rafId = 0;
  private destroyed = false;
  private disposed = false;
  private contextLost = false;
  private contextLostTimer = 0;
  private consecutiveFrameErrors = 0;
  private lastResize = { w: 0, h: 0, dpr: 0 };
  private pointerDownPos: { x: number; y: number } | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private primaryPointerId: number | null = null;
  private pinchActive = false;
  private pinchIds: [number, number] | null = null;
  private pinchStartSpan = 0;
  private pinchStartCamDist = 0;
  private suppressNextTap = false;

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onVisibilityBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerCancelBound: (e: PointerEvent) => void;
  private onGestureStartBound: (e: Event) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(host: HTMLElement, opts: PlazaSceneOptions, fieldId: FieldMapId = 'solaris_plaza') {
    this.host = host;
    this.opts = opts;
    this.latestProfile = opts.profile;
    this.map = FIELD_MAPS[fieldId];
    this.placeSeq = opts.placeSeq ?? 0;
    const initPose = evaluateFieldCameraPose(this.map.camera, this.map.camera.defaultDist);
    this.camDist = initPose.dist;
    this.camTargetDist = initPose.dist;
    this.camPitchDeg = initPose.pitchDeg;
    this.camLookY = initPose.lookY;
    this.blockedIds = new Set(opts.profile.blockedIds ?? []);
    this.skyColor.setHex(this.map.lighting.day.sky);
    this.selfLifeLevel = getLifeLicenses(opts.profile)[this.lifeSkill].level;

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = () => this.clearHeldInput();
    this.onVisibilityBound = () => {
      if (document.hidden) {
        this.clearHeldInput();
        window.clearTimeout(this.contextLostTimer);
        this.contextLostTimer = 0;
      } else if (this.contextLost) {
        this.scheduleContextLostFallback();
      }
    };
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerCancelBound = this.handlePointerCancel.bind(this);
    this.onGestureStartBound = (e: Event) => e.preventDefault();
    this.onWheelBound = this.handleWheel.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.scheduleContextLostFallback();
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      window.clearTimeout(this.contextLostTimer);
      this.contextLostTimer = 0;
      this.lastTimeMs = performance.now();
    };
  }

  private getEffectiveDpr(): number {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth <= 820);
    return Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  }

  private scheduleContextLostFallback() {
    window.clearTimeout(this.contextLostTimer);
    this.contextLostTimer = 0;
    if (this.destroyed || !this.contextLost || document.hidden) return;
    this.contextLostTimer = window.setTimeout(() => {
      if (!this.destroyed && this.contextLost && !document.hidden) this.opts.onContextLost?.();
    }, 10_000);
  }

  public async init(): Promise<void> {
    const width = Math.max(1, this.host.clientWidth || 1280);
    const height = Math.max(1, this.host.clientHeight || 720);
    const dpr = this.getEffectiveDpr();

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    this.lastResize = { w: width, h: height, dpr };
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    renderer.domElement.style.cursor = CURSORS.default;
    this.renderer = renderer;

    const { lighting } = this.map;
    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor.clone();
    this.fog = new THREE.Fog(lighting.day.fog, lighting.fogNear, lighting.fogFar);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(this.map.camera.fov, width / height, 0.2, 220);

    // Bottom-center anchored unit plane (y = 0 at ground contact)
    this.unitPlane = new THREE.PlaneGeometry(1, 1);
    this.unitPlane.translate(0, 0.5, 0);
    this.ownedGeometries.push(this.unitPlane);

    this.shadowGeo = new THREE.CircleGeometry(1, 20);
    this.shadowGeo.rotateX(-Math.PI / 2);
    this.ownedGeometries.push(this.shadowGeo);
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x263252,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.ownedMaterials.push(this.shadowMat);

    // Mount canvas + DOM overlay ONLY if not cancelled
    if (this.destroyed) {
      this.disposeResources();
      return;
    }
    this.host.innerHTML = '';
    this.host.appendChild(renderer.domElement);

    const overlay = document.createElement('div');
    overlay.setAttribute('data-plaza-text-overlay', 'true');
    overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;user-select:none;';
    this.host.appendChild(overlay);
    this.overlayEl = overlay;

    if (this.map.layout) {
      const veil = document.createElement('div');
      veil.className = 'field-vignette';
      this.fadeEl = document.createElement('div');
      this.fadeEl.className = 'field-warp-fade';
      overlay.append(veil, this.fadeEl);
      const phone = window.matchMedia('(pointer: coarse)').matches;
      this.floors = new FieldFloors(this.scene, this.map.layout, this.map.id, overlay, phone, (x, z) => getFieldGroundY(this.map, x, z), (x, z) => {
        if (!this.inputPaused) this.walkTo(x, z);
      });
    }

    // Build sky elements, floor, backdrop, props, and character sprites in parallel
    this.buildSkyAndHand();
    await Promise.all([
      this.buildFloorAndBackdrop(),
      this.buildProps(),
      this.loadCustomSprites(),
    ]);
    if (this.destroyed) {
      this.disposeResources();
      return;
    }

    this.buildSelfActor(this.opts.profile);
    if (this.pendingCorrection) {
      const queued = this.pendingCorrection;
      this.pendingCorrection = null;
      this.applyServerPosition(queued);
    }
    this.syncFloor();
    this.camTargetX = this.selfActor.x;
    this.camTargetY = getFieldGroundY(this.map, this.selfActor.x, this.selfActor.z);
    this.camTargetZ = this.selfActor.z;
    this.updateCamera(1);

    if (this.map.mining && this.overlayEl) {
      this.mineCtrl = new MineFieldController({
        scene: this.scene,
        unitPlane: this.unitPlane,
        shadowGeo: this.shadowGeo,
        shadowMat: this.shadowMat,
        overlayEl: this.overlayEl,
        map: this.map,
        cfg: this.map.mining,
        initialLifeLevel: this.selfLifeLevel,
        onHudChange: (h) => this.opts.onMiningHudChange?.(h),
        onLootCollected: (r) => this.opts.onMiningLoot?.(r),
        onExpGain: (exp) => this.opts.onLifeExp?.(this.lifeSkill, exp),
        onNotice: (t) => this.opts.onFieldNotice?.(t),
      });
      // Ore vein textures are procedural: register their alpha so transparent corners fall through to walking.
      for (const tex of this.mineCtrl.getVeinTextures()) {
        const mask = this.buildAlphaMask(tex);
        if (mask) {
          this.alphaMasks.set(tex, mask);
          this.mineAlphaTextures.push(tex);
        }
      }
    }

    if (this.map.fishing && this.overlayEl) {
      this.fishingCtrl = new FishingController({
        scene: this.scene,
        unitPlane: this.unitPlane,
        overlayEl: this.overlayEl,
        map: this.map,
        cfg: this.map.fishing,
        initialLifeLevel: this.selfLifeLevel,
        onHudChange: (h) => this.opts.onFishingHudChange?.(h),
        onLootCollected: (r) => this.opts.onMiningLoot?.(r),
        onExpGain: (exp) => this.opts.onLifeExp?.(this.lifeSkill, exp),
        onNotice: (t) => this.opts.onFieldNotice?.(t),
      });
    }

    if (this.map.id === 'solaris_farm' && this.overlayEl) {
      const farmHost: FarmHost = this.opts.farm ?? {
        getProfile: () => this.latestProfile,
        patchProfile: () => {},
      };
      this.farmCtrl = new FarmController({
        scene: this.scene,
        unitPlane: this.unitPlane,
        overlayEl: this.overlayEl,
        backend: farmHost.remote ?? createDemoFarm({ getProfile: () => this.latestProfile, patchProfile: (fn) => farmHost.patchProfile(fn) }),
        host: { getProfile: () => this.latestProfile },
        mayAct: farmHost.mayAct,
        onNotice: (t) => this.opts.onFieldNotice?.(t),
      });
    }

    for (const anchor of this.map.npcs) {
      const def = AMBIENT_NPCS.find((n) => n.id === anchor.id);
      if (!def) continue;
      this.upsertActor({
        ...def,
        x: anchor.x,
        y: anchor.z,
        facing: anchor.facing,
      });
    }

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    const canvas = renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerCancelBound);
    canvas.addEventListener('lostpointercapture', this.onPointerCancelBound);
    canvas.addEventListener('gesturestart', this.onGestureStartBound, { passive: false });
    canvas.addEventListener('gesturechange', this.onGestureStartBound, { passive: false });
    canvas.addEventListener('wheel', this.onWheelBound, { passive: false });
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.lastTimeMs = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private async loadTexture(url: string, linear = false): Promise<THREE.Texture | null> {
    if (url.startsWith('procedural:')) {
      const tex = createProceduralFieldTexture(url.slice('procedural:'.length));
      if (!tex) {
        console.warn(`[field25d] unknown procedural texture: ${url}`);
        return null;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
      tex.minFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
      this.ownedTextures.push(tex);
      const mask = this.buildAlphaMask(tex);
      if (mask) this.alphaMasks.set(tex, mask);
      return tex;
    }
    return new Promise((resolve) => {
      const loader = new THREE.TextureLoader();
      loader.load(
        url,
        (tex) => {
          if (this.destroyed) {
            tex.dispose();
            resolve(null);
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
          tex.minFilter = linear ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
          this.ownedTextures.push(tex);
          const mask = this.buildAlphaMask(tex);
          if (mask) this.alphaMasks.set(tex, mask);
          resolve(tex);
        },
        undefined,
        () => {
          console.warn(`[field25d] failed to load texture: ${url}`);
          resolve(null);
        },
      );
    });
  }

  private buildAlphaMask(tex: THREE.Texture): AlphaMask | null {
    try {
      const img = tex.image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number } | undefined;
      const natW = img?.naturalWidth || img?.width || 0;
      const natH = img?.naturalHeight || img?.height || 0;
      if (!(natW > 0 && natH > 0)) return null;
      const scale = Math.min(1, ALPHA_MASK_MAX_DIM / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const alpha = new Uint8Array(w * h);
      for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
      return { w, h, alpha };
    } catch {
      return null;
    }
  }

  private async loadCustomSprites() {
    const ids = Object.keys(CUSTOM_SPRITES) as CustomSpriteId[];
    const loaded = await Promise.all(
      ids.map((id) => this.loadTexture(`./assets/sprites/user-temp/${CUSTOM_SPRITES[id]}.png`, true)),
    );
    if (this.destroyed) return;
    if (loaded.every((t) => t !== null)) {
      this.customTextures = Object.fromEntries(ids.map((id, i) => [id, loaded[i]!])) as Record<CustomSpriteId, THREE.Texture>;
    }
  }

  private buildSkyAndHand() {
    if (!this.map.lighting.hasSunsetHand) return;
    const sunPos = this.map.lighting.sunPos ?? { x: 1.5, y: 22, z: -46 };
    // Sun disc far behind backdrop
    const sunGeo = new THREE.CircleGeometry(4.2, 32);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false, depthWrite: false });
    this.ownedGeometries.push(sunGeo);
    this.ownedMaterials.push(sunMat);
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.set(sunPos.x, sunPos.y, sunPos.z);
    this.scene.add(sun);
    this.sunMesh = sun;

    // Stylized shadow-gold giant hand (hidden until sunset event)
    const hand = new THREE.Group();
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x16192c, transparent: true, opacity: 0.94, fog: false });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xf0c050, transparent: true, opacity: 0.72, fog: false });
    this.ownedMaterials.push(darkMat, goldMat);
    const addPart = (w: number, h: number, x: number, y: number, z: number, mat: THREE.Material, rotZ = 0) => {
      const geo = new THREE.PlaneGeometry(w, h);
      this.ownedGeometries.push(geo);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.z = rotZ;
      hand.add(mesh);
    };
    addPart(5.6, 12, 0, 10, 0, darkMat);
    addPart(5.9, 12, 0, 10, -0.05, goldMat);
    addPart(7.8, 5.4, 0, 2.2, 0.05, darkMat);
    addPart(8.1, 5.7, 0, 2.2, -0.05, goldMat);
    const fingers: Array<[number, number, number]> = [
      [-3.1, -2.5, 0.2],
      [-1.55, -3.2, 0.08],
      [0, -3.5, 0],
      [1.55, -3.1, -0.08],
      [3.1, -2.2, -0.2],
    ];
    for (const [fx, fy, rot] of fingers) {
      addPart(1.15, 5.0, fx, fy, 0.05, darkMat, rot);
      addPart(1.3, 5.15, fx, fy, -0.05, goldMat, rot);
    }
    hand.position.set(sunPos.x, sunPos.y + 20, sunPos.z + 1);
    hand.visible = false;
    this.scene.add(hand);
    this.handGroup = hand;
  }

  private async buildFloorAndBackdrop() {
    if (this.map.layout) return; // FieldFloors draws it, one floor at a time.
    const { floor, backdrop } = this.map;
    let floorGeo: THREE.BufferGeometry;
    const basins = this.map.fishing?.basins ?? [];
    if (basins.length > 0) {
      // 1F floor with one continuous hole per basin (lake + downstream channel). validateFieldMap guarantees every
      // outline vertex lies strictly inside this rectangle, so holes never touch the outer edge.
      const hw = floor.width / 2;
      const hd = floor.depth / 2;
      const shape = new THREE.Shape();
      shape.moveTo(-hw, -hd);
      shape.lineTo(hw, -hd);
      shape.lineTo(hw, hd);
      shape.lineTo(-hw, hd);
      shape.closePath();
      for (const basin of basins) {
        const hole = new THREE.Path();
        basin.outline.forEach((v, i) => (i === 0 ? hole.moveTo(v.x, -v.z) : hole.lineTo(v.x, -v.z)));
        hole.closePath();
        shape.holes.push(hole);
      }
      floorGeo = new THREE.ShapeGeometry(shape);
      floorGeo.rotateX(-Math.PI / 2);
      const pos = floorGeo.getAttribute('position') as THREE.BufferAttribute;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uvs[i * 2] = (pos.getX(i) + hw) / floor.width;
        uvs[i * 2 + 1] = 1 - (pos.getZ(i) + hd) / floor.depth;
      }
      floorGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    } else {
      floorGeo = new THREE.PlaneGeometry(floor.width, floor.depth);
      floorGeo.rotateX(-Math.PI / 2);
    }
    this.ownedGeometries.push(floorGeo);

    const floorTex = await this.loadTexture(floor.texture, false);
    if (this.destroyed) return;
    if (floorTex) {
      floorTex.wrapS = floor.mirrored ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
      floorTex.wrapT = floor.mirrored ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
      floorTex.repeat.set(floor.repeatX, floor.repeatZ);
      floorTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    }
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex ?? undefined,
      color: floorTex ? 0xffffff : 0xe7dcc6,
    });
    this.ownedMaterials.push(floorMat);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.scene.add(floorMesh);
    this.walkableMeshes.push(floorMesh);
    this.buildTerrain(floorTex);

    if (this.map.terrain?.walls?.sides.includes('north')) return;
    const bgTex = await this.loadTexture(backdrop.texture, true);
    if (this.destroyed) return;
    if (bgTex) {
      const bgMat = new THREE.MeshBasicMaterial({
        map: bgTex,
        transparent: true,
        alphaTest: 0.05,
        depthWrite: false,
        fog: backdrop.texture !== 'procedural:lumber_wall',
      });
      this.ownedMaterials.push(bgMat);
      const bgMesh = new THREE.Mesh(this.unitPlane, bgMat);
      bgMesh.scale.set(backdrop.width, backdrop.height, 1);
      bgMesh.position.set(0, -0.05, backdrop.z);
      this.scene.add(bgMesh);
    }
  }

  private buildTerrain(floorTex: THREE.Texture | null) {
    const terrain = this.map.terrain;
    if (!terrain) return;
    const topMat = new THREE.MeshBasicMaterial({
      map: floorTex ?? undefined,
      color: floorTex ? 0xf2ede4 : 0x5c6070,
    });
    const sideMatDark = new THREE.MeshBasicMaterial({ color: 0x353a4d, side: THREE.DoubleSide });
    const sideMatFront = new THREE.MeshBasicMaterial({ color: 0x454b63, side: THREE.DoubleSide });
    const rampTopMat = new THREE.MeshBasicMaterial({
      map: floorTex ?? undefined,
      color: floorTex ? 0xdad3c6 : 0x4f5466,
      side: THREE.DoubleSide,
    });
    this.ownedMaterials.push(topMat, sideMatDark, sideMatFront, rampTopMat);
    // Fishing ramps climb the brown earth hill, so their walls reuse its cliff colors instead of mine stone.
    let rampSideMat: THREE.Material = sideMatDark;
    let rampFrontMat: THREE.Material = sideMatDark;
    if (this.map.fishing && terrain.ramps.length > 0) {
      rampSideMat = new THREE.MeshBasicMaterial({ color: EARTH_CLIFF_SIDE_COLOR, side: THREE.DoubleSide });
      rampFrontMat = new THREE.MeshBasicMaterial({ color: EARTH_CLIFF_FRONT_COLOR, side: THREE.DoubleSide });
      this.ownedMaterials.push(rampSideMat, rampFrontMat);
    }

    for (const p of terrain.platforms) {
      const channels = this.getPlatformChannels(p);
      if (channels.length > 0) {
        this.buildChanneledPlatform(p, channels, topMat);
        continue;
      }
      const w = p.maxX - p.minX;
      const d = p.maxZ - p.minZ;
      const geo = new THREE.BoxGeometry(w, p.y, d);
      this.ownedGeometries.push(geo);
      const mats = [sideMatDark, sideMatDark, topMat, sideMatDark, sideMatFront, sideMatDark];
      const mesh = new THREE.Mesh(geo, mats);
      mesh.position.set((p.minX + p.maxX) / 2, p.y / 2, (p.minZ + p.maxZ) / 2);
      this.scene.add(mesh);
      this.walkableMeshes.push(mesh);
    }

    for (const r of terrain.ramps) {
      const x0 = r.minX;
      const x1 = r.maxX;
      const z0 = r.minZ;
      const z1 = r.maxZ;
      // Corner heights: (x0,z0), (x1,z0), (x0,z1), (x1,z1)
      const y00 = r.fromY;
      const y10 = r.axis === 'x' ? r.toY : r.fromY;
      const y01 = r.axis === 'z' ? r.toY : r.fromY;
      const y11 = r.toY;

      const topVerts = new Float32Array([
        x0, y00, z0, x0, y01, z1, x1, y11, z1,
        x0, y00, z0, x1, y11, z1, x1, y10, z0,
      ]);
      const topUvs = new Float32Array([
        0, 0, 0, 1, 1, 1,
        0, 0, 1, 1, 1, 0,
      ]);
      const topGeo = new THREE.BufferGeometry();
      topGeo.setAttribute('position', new THREE.BufferAttribute(topVerts, 3));
      topGeo.setAttribute('uv', new THREE.BufferAttribute(topUvs, 2));
      topGeo.computeVertexNormals();
      this.ownedGeometries.push(topGeo);
      const rampMesh = new THREE.Mesh(topGeo, rampTopMat);
      this.scene.add(rampMesh);
      this.walkableMeshes.push(rampMesh);

      const sideVerts = new Float32Array([
        // West side wall
        x0, 0, z0, x0, y00, z0, x0, y01, z1,
        x0, 0, z0, x0, y01, z1, x0, 0, z1,
        // East side wall
        x1, 0, z0, x1, y11, z1, x1, y10, z0,
        x1, 0, z0, x1, 0, z1, x1, y11, z1,
        // North end wall
        x0, 0, z0, x1, y10, z0, x0, y00, z0,
        x0, 0, z0, x1, 0, z0, x1, y10, z0,
        // South end wall
        x0, 0, z1, x0, y01, z1, x1, y11, z1,
        x0, 0, z1, x1, y11, z1, x1, 0, z1,
      ]);
      const sideGeo = new THREE.BufferGeometry();
      sideGeo.setAttribute('position', new THREE.BufferAttribute(sideVerts, 3));
      sideGeo.computeVertexNormals();
      // Group 0: west/east/north walls (18 verts); group 1: camera-facing south end wall (6 verts).
      sideGeo.addGroup(0, 18, 0);
      sideGeo.addGroup(18, 6, 1);
      this.ownedGeometries.push(sideGeo);
      const rampSides = new THREE.Mesh(sideGeo, [rampSideMat, rampFrontMat]);
      this.scene.add(rampSides);
      this.terrainSolidMeshes.push(rampSides);
    }

    for (const b of terrain.bridges ?? []) this.buildBridge(b);

    if (terrain.walls) {
      const { bounds, units } = this.map;
      const mx = terrain.walls.marginX ?? 0;
      const mz = terrain.walls.marginZ ?? 0;
      const wMinX = bounds.minX / units - mx;
      const wMaxX = bounds.maxX / units + mx;
      const wMinZ = bounds.minZ / units - mz;
      const wMaxZ = bounds.maxZ / units + mz;
      const vw = wMaxX - wMinX;
      const vd = wMaxZ - wMinZ;
      const h = terrain.walls.height;

      const baseNorth = new THREE.Color(terrain.walls.color ?? 0x31374d);
      const baseSide = new THREE.Color(terrain.walls.sideColor ?? 0x3a4159);
      const voidCol = new THREE.Color(terrain.walls.trimColor ?? 0x11131c);
      const aoCol = new THREE.Color(0x191c28);
      const wallMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
      const capMat = new THREE.MeshBasicMaterial({ color: voidCol });
      this.ownedMaterials.push(wallMat, capMat);

      const makeWallPlane = (span: number, baseCol: THREE.Color, fadeFrontDir: -1 | 0 | 1 = 0, fadeDist = 2.8) => {
        const geo = new THREE.PlaneGeometry(span, h, fadeFrontDir !== 0 ? 12 : 1, 6);
        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        const tmp = new THREE.Color();
        const halfSpan = span / 2;
        for (let i = 0; i < pos.count; i++) {
          const t = (pos.getY(i) + h / 2) / h; // 0 = floor, 1 = top
          if (t < 0.16) {
            tmp.copy(aoCol).lerp(baseCol, t / 0.16);
          } else if (t <= 0.62) {
            tmp.copy(baseCol);
          } else {
            const u = (t - 0.62) / 0.38;
            tmp.copy(baseCol).lerp(voidCol, u * u * (3 - 2 * u));
          }
          if (fadeFrontDir !== 0) {
            const distFromFront = fadeFrontDir > 0 ? halfSpan - pos.getX(i) : halfSpan + pos.getX(i);
            if (distFromFront < fadeDist) {
              const f = Math.max(0, Math.min(1, 1 - distFromFront / fadeDist));
              tmp.lerp(voidCol, f * f * (3 - 2 * f));
            }
          }
          colors[i * 3] = tmp.r;
          colors[i * 3 + 1] = tmp.g;
          colors[i * 3 + 2] = tmp.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.ownedGeometries.push(geo);
        return geo;
      };

      this.wallClipPlanes = [];
      for (const side of terrain.walls.sides) {
        const isNS = side === 'north' || side === 'south';
        const fadeDir: -1 | 0 | 1 = side === 'west' ? -1 : side === 'east' ? 1 : 0;
        const geo = makeWallPlane(isNS ? vw : vd, isNS ? baseNorth : baseSide, fadeDir);
        const wallMesh = new THREE.Mesh(geo, wallMat);
        if (side === 'north') {
          wallMesh.position.set((wMinX + wMaxX) / 2, h / 2, wMinZ);
          this.wallClipPlanes.push(new THREE.Plane(new THREE.Vector3(0, 0, 1), -wMinZ));
        } else if (side === 'south') {
          wallMesh.position.set((wMinX + wMaxX) / 2, h / 2, wMaxZ);
          wallMesh.rotation.y = Math.PI;
          this.wallClipPlanes.push(new THREE.Plane(new THREE.Vector3(0, 0, -1), wMaxZ));
        } else if (side === 'west') {
          wallMesh.position.set(wMinX, h / 2, (wMinZ + wMaxZ) / 2);
          wallMesh.rotation.y = Math.PI / 2;
          this.wallClipPlanes.push(new THREE.Plane(new THREE.Vector3(1, 0, 0), -wMinX));
        } else {
          wallMesh.position.set(wMaxX, h / 2, (wMinZ + wMaxZ) / 2);
          wallMesh.rotation.y = -Math.PI / 2;
          this.wallClipPlanes.push(new THREE.Plane(new THREE.Vector3(-1, 0, 0), wMaxX));
        }
        this.scene.add(wallMesh);
      }

      const bevel = terrain.walls.cornerBevel ?? 0;
      if (bevel > 0) {
        const bevelSpan = bevel * Math.SQRT2;
        const s = Math.SQRT1_2;
        const corners = [
          { x: wMinX + bevel / 2, z: wMinZ + bevel / 2, ry: Math.PI / 4, fade: 0 as const, nx: s, nz: s, c: -s * (wMinX + wMinZ + bevel) },
          { x: wMaxX - bevel / 2, z: wMinZ + bevel / 2, ry: -Math.PI / 4, fade: 0 as const, nx: -s, nz: s, c: s * (wMaxX - wMinZ - bevel) },
          { x: wMinX + bevel / 2, z: wMaxZ - bevel / 2, ry: (3 * Math.PI) / 4, fade: -1 as const, nx: s, nz: -s, c: s * (-wMinX + wMaxZ - bevel) },
          { x: wMaxX - bevel / 2, z: wMaxZ - bevel / 2, ry: (-3 * Math.PI) / 4, fade: 1 as const, nx: -s, nz: -s, c: s * (wMaxX + wMaxZ - bevel) },
        ];
        for (const cn of corners) {
          const bGeo = makeWallPlane(bevelSpan, baseSide, cn.fade, bevelSpan * 0.85);
          const bMesh = new THREE.Mesh(bGeo, wallMat);
          bMesh.position.set(cn.x, h / 2, cn.z);
          bMesh.rotation.y = cn.ry;
          this.scene.add(bMesh);
          this.wallClipPlanes.push(new THREE.Plane(new THREE.Vector3(cn.nx, 0, cn.nz), cn.c));
        }
      }

      if (terrain.walls.beams) {
        const beamMat = new THREE.MeshBasicMaterial({ color: 0x2a211b, fog: false });
        this.ownedMaterials.push(beamMat);
        for (const bz of [-4.5, -0.5, 3.5]) {
          if (bz <= wMinZ || bz >= wMaxZ) continue;
          const beamGeo = new THREE.BoxGeometry(vw, 0.24, 0.26);
          this.ownedGeometries.push(beamGeo);
          const beam = new THREE.Mesh(beamGeo, beamMat);
          beam.position.set((wMinX + wMaxX) / 2, h - 0.45, bz);
          this.scene.add(beam);
        }
      }

      if (!terrain.walls.sides.includes('south')) {
        this.addFrontFadeStrip(terrain.walls.trimColor ?? 0x11131c, vw, (wMinX + wMaxX) / 2, wMaxZ);
      }
    } else if (terrain.frontFadeColor !== undefined) {
      const { bounds, units } = this.map;
      const minX = bounds.minX / units;
      const maxX = bounds.maxX / units;
      const minZ = bounds.minZ / units;
      const maxZ = bounds.maxZ / units;
      // Left & right forest shadow fade across fake outer floor (no front/south shadow)
      const sideSpan = 16;
      const sideDepth = maxZ - minZ + 20;
      this.addGroundFadeStrip(terrain.frontFadeColor, sideSpan, sideDepth, minX - 0.8 - sideSpan / 2, (minZ + maxZ) / 2, 'west');
      this.addGroundFadeStrip(terrain.frontFadeColor, sideSpan, sideDepth, maxX + 0.8 + sideSpan / 2, (minZ + maxZ) / 2, 'east');
      if (terrain.frontFadeSouth) {
        // Camera-side fade so rivers and the floor run off the south edge instead of ending visibly.
        const southDepth = 14;
        const southWidth = maxX - minX + 2 * (sideSpan + 0.8);
        this.addGroundFadeStrip(terrain.frontFadeColor, southWidth, southDepth, (minX + maxX) / 2, maxZ + 0.4 + southDepth / 2, 'south');
      }
    }

    if (terrain.road) {
      const { bounds, units } = this.map;
      const depth = (bounds.maxZ - bounds.minZ) / units + 2.0;
      const roadKey = (terrain.road.texture ?? 'procedural:lumber_road').replace('procedural:', '');
      const roadTex = createProceduralFieldTexture(roadKey);
      if (roadTex) {
        roadTex.wrapS = THREE.ClampToEdgeWrapping;
        roadTex.wrapT = THREE.RepeatWrapping;
        roadTex.repeat.set(1, Math.max(1, Math.round(depth / 3)));
        this.ownedTextures.push(roadTex);
      }
      const roadMat = new THREE.MeshBasicMaterial({
        map: roadTex ?? undefined,
        color: roadTex ? 0xffffff : 0xb08e5c,
      });
      this.ownedMaterials.push(roadMat);
      const roadGeo = new THREE.PlaneGeometry(terrain.road.width, depth);
      roadGeo.rotateX(-Math.PI / 2);
      this.ownedGeometries.push(roadGeo);
      const roadMesh = new THREE.Mesh(roadGeo, roadMat);
      roadMesh.position.set(0, 0.012, (bounds.minZ + bounds.maxZ) / (2 * units));
      this.scene.add(roadMesh);
      this.walkableMeshes.push(roadMesh);
    }
  }

  private waterOccluderCache: THREE.Object3D[] | null = null;

  /** Walkable surfaces + solid terrain, cached once the field is built (both lists are static afterwards). */
  private getWaterOccluders(): THREE.Object3D[] {
    if (!this.waterOccluderCache) this.waterOccluderCache = [...this.walkableMeshes, ...this.terrainSolidMeshes];
    return this.waterOccluderCache;
  }

  /** Fishing water zones recessed into this platform (2F rivers), clipped to the platform footprint. */
  private getPlatformChannels(p: FieldPlatformDef): ChannelRect[] {
    const zones = this.map.fishing?.waterZones ?? [];
    const out: ChannelRect[] = [];
    for (const zone of zones) {
      if (zone.platformId !== p.id || zone.shape.kind !== 'rect') continue;
      const s = zone.shape;
      out.push({
        minX: Math.max(p.minX, s.minX),
        maxX: Math.min(p.maxX, s.maxX),
        minZ: Math.max(p.minZ, s.minZ),
        maxZ: Math.min(p.maxZ, s.maxZ),
        waterY: zone.waterY,
        bottomY: getWaterZoneBottomY(zone),
      });
    }
    return out.filter((c) => c.maxX > c.minX && c.maxZ > c.minZ);
  }

  /**
   * Platform with recessed river channels: walkable top with the channels cut out, outer cliff faces that drop to
   * the water line where a river spills over the edge, and bank walls + beds inside each channel.
   * The water surfaces themselves are owned by FishingController.
   */
  private buildChanneledPlatform(
    p: FieldPlatformDef,
    channels: readonly ChannelRect[],
    topMat: THREE.Material,
  ) {
    const { floor } = this.map;
    // Earth-toned cliffs for a grassy hill (the generic platform walls are mine stone).
    const frontMat = new THREE.MeshBasicMaterial({ color: EARTH_CLIFF_FRONT_COLOR, side: THREE.DoubleSide });
    const sideMat = new THREE.MeshBasicMaterial({ color: EARTH_CLIFF_SIDE_COLOR, side: THREE.DoubleSide });
    // Own top material so fading this hill (see updateOcclusion) never touches other platforms sharing topMat.
    const hillTopMat = topMat.clone();
    this.ownedMaterials.push(frontMat, sideMat, hillTopMat);
    const hw = floor.width / 2;
    const hd = floor.depth / 2;
    const geo = buildChanneledPlatformGeometry(p, channels, (x, z) => [(x + hw) / floor.width, 1 - (z + hd) / floor.depth]);
    this.ownedGeometries.push(geo.top, geo.frontWalls, geo.sideWalls, geo.banks, geo.beds);

    const bankTex = createLakeBankTexture();
    if (bankTex) this.ownedTextures.push(bankTex);
    const bankMat = new THREE.MeshBasicMaterial({
      map: bankTex ?? undefined,
      color: bankTex ? 0xffffff : 0x755b3e,
      side: THREE.DoubleSide,
    });
    const bedMat = new THREE.MeshBasicMaterial({ color: 0x3b3028 });
    this.ownedMaterials.push(bankMat, bedMat);

    const top = new THREE.Mesh(geo.top, hillTopMat);
    this.scene.add(top);
    this.walkableMeshes.push(top);
    for (const [g, m] of [[geo.frontWalls, frontMat], [geo.sideWalls, sideMat], [geo.banks, bankMat], [geo.beds, bedMat]] as const) {
      const mesh = new THREE.Mesh(g, m);
      this.scene.add(mesh);
      this.terrainSolidMeshes.push(mesh);
    }
    this.platformFades.push({ def: p, materials: [hillTopMat, frontMat, sideMat, bankMat, bedMat], faded: false });
  }

  /**
   * Fades a raised platform while the local player stands on the ground behind it (north of its cliff, below its
   * top, within its X span), where the south-facing camera would otherwise see only the cliff at close zoom.
   */
  private updatePlatformFades(px: number, pz: number) {
    if (this.platformFades.length === 0) return;
    const groundY = getFieldGroundY(this.map, px, pz);
    for (const f of this.platformFades) {
      const p = f.def;
      const behind =
        pz < p.minZ &&
        groundY < p.y - PLATFORM_FADE_BELOW_TOP &&
        px > p.minX - PLATFORM_FADE_X_MARGIN &&
        px < p.maxX + PLATFORM_FADE_X_MARGIN;
      if (behind === f.faded) continue;
      f.faded = behind;
      for (const m of f.materials) {
        m.transparent = behind;
        m.opacity = behind ? PLATFORM_FADE_OPACITY : 1;
        m.depthWrite = !behind;
        m.needsUpdate = true;
      }
    }
  }

  /** Walkable wooden bridge: plank deck, stringers underneath and post-and-rail railings on both long sides. */
  private buildBridge(b: FieldBridgeDef) {
    const alongX = b.axis === 'x';
    const len = alongX ? b.maxX - b.minX : b.maxZ - b.minZ;
    const wid = alongX ? b.maxZ - b.minZ : b.maxX - b.minX;
    const group = new THREE.Group();
    group.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
    // Local space: +X is the walking direction, Z is across the deck.
    if (!alongX) group.rotation.y = Math.PI / 2;
    this.scene.add(group);

    const plankTex = createBridgePlankTexture();
    if (plankTex) {
      plankTex.repeat.set(Math.max(1, Math.round(len / 1.1)), 1);
      this.ownedTextures.push(plankTex);
    }
    const deckMat = new THREE.MeshBasicMaterial({ map: plankTex ?? undefined, color: plankTex ? 0xffffff : 0x9a7048 });
    const railMat = new THREE.MeshBasicMaterial({ color: 0x6b4a2f });
    const postMat = new THREE.MeshBasicMaterial({ color: 0x5a3d26 });
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x4a3220 });
    this.ownedMaterials.push(deckMat, railMat, postMat, beamMat);

    const deckThick = 0.14;
    const deckGeo = new THREE.BoxGeometry(len, deckThick, wid);
    deckGeo.translate(0, b.deckY - deckThick / 2, 0);
    const deck = new THREE.Mesh(deckGeo, deckMat);
    group.add(deck);
    this.walkableMeshes.push(deck);

    const beamGeo = new THREE.BoxGeometry(len + 0.2, 0.16, 0.16);
    const railGeo = new THREE.BoxGeometry(len, 0.07, 0.07);
    const railH = 0.75;
    const postGeo = new THREE.BoxGeometry(0.1, railH, 0.1);
    postGeo.translate(0, railH / 2, 0);
    this.ownedGeometries.push(deckGeo, beamGeo, railGeo, postGeo);

    const edgeZ = wid / 2 - 0.06;
    for (const sz of [-1, 1]) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0, b.deckY - deckThick - 0.08, sz * (wid / 2 - 0.25));
      group.add(beam);
      for (const ry of [railH - 0.04, railH * 0.5]) {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(0, b.deckY + ry, sz * edgeZ);
        group.add(rail);
        this.terrainSolidMeshes.push(rail);
      }
    }

    const perSide = Math.max(2, Math.round(len / 1.0) + 1);
    const posts = new THREE.InstancedMesh(postGeo, postMat, perSide * 2);
    const m = new THREE.Matrix4();
    let k = 0;
    for (const sz of [-1, 1]) {
      for (let i = 0; i < perSide; i++) {
        const x = -len / 2 + 0.08 + ((len - 0.16) * i) / (perSide - 1);
        m.makeTranslation(x, b.deckY, sz * edgeZ);
        posts.setMatrixAt(k++, m);
      }
    }
    posts.instanceMatrix.needsUpdate = true;
    posts.computeBoundingSphere();
    group.add(posts);
    this.terrainSolidMeshes.push(posts);
  }

  private addFrontFadeStrip(colorHex: number, width: number, centerX: number, frontZ: number) {
    const fadeDepth = 2.8;
    this.addGroundFadeStrip(colorHex, width + 0.4, fadeDepth, centerX, frontZ - fadeDepth / 2 + 0.25, 'south');
  }

  private addGroundFadeStrip(
    colorHex: number,
    width: number,
    depth: number,
    centerX: number,
    centerZ: number,
    dir: 'south' | 'west' | 'east',
  ) {
    const col = new THREE.Color(colorHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const fadeCanvas = document.createElement('canvas');
    const horizontal = dir !== 'south';
    fadeCanvas.width = horizontal ? 128 : 4;
    fadeCanvas.height = horizontal ? 4 : 128;
    const fctx = fadeCanvas.getContext('2d');
    if (fctx) {
      const grad = dir === 'south'
        ? fctx.createLinearGradient(0, 0, 0, 128)
        : dir === 'east'
          ? fctx.createLinearGradient(0, 0, 128, 0)
          : fctx.createLinearGradient(128, 0, 0, 0);
      grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0)`);
      grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.58)`);
      grad.addColorStop(0.82, `rgba(${r}, ${g}, ${b}, 0.94)`);
      grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 1)`);
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, fadeCanvas.width, fadeCanvas.height);
    }
    const fadeTex = new THREE.CanvasTexture(fadeCanvas);
    fadeTex.colorSpace = THREE.SRGBColorSpace;
    this.ownedTextures.push(fadeTex);
    const fadeMat = new THREE.MeshBasicMaterial({
      map: fadeTex,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    this.ownedMaterials.push(fadeMat);
    const fadeGeo = new THREE.PlaneGeometry(width, depth);
    fadeGeo.rotateX(-Math.PI / 2);
    this.ownedGeometries.push(fadeGeo);
    const fadeMesh = new THREE.Mesh(fadeGeo, fadeMat);
    fadeMesh.position.set(centerX, 0.018, centerZ);
    fadeMesh.renderOrder = 2;
    this.scene.add(fadeMesh);
  }

  private async buildProps() {
    const uniqueUrls = Array.from(new Set(this.map.props.map((p) => p.tex)));
    const urlTex = new Map<string, THREE.Texture>();
    await Promise.all(
      uniqueUrls.map(async (url) => {
        const tex = await this.loadTexture(url, false);
        if (tex) urlTex.set(url, tex);
      }),
    );
    if (this.destroyed) return;

    for (const def of this.map.props) {
      const tex = urlTex.get(def.tex);
      if (!tex) continue;
      const width = def.height * def.aspect;
      let px = def.x;
      let pz = def.z;
      const walls = this.map.terrain?.walls;
      if (walls && !def.colliderId) {
        const { bounds, units } = this.map;
        const mx = walls.marginX ?? 0;
        const mz = walls.marginZ ?? 0;
        const wMinX = bounds.minX / units - mx;
        const wMaxX = bounds.maxX / units + mx;
        const wMinZ = bounds.minZ / units - mz;
        const halfW = width * 0.5;
        px = THREE.MathUtils.clamp(px, wMinX + halfW + 0.05, wMaxX - halfW - 0.05);
        pz = Math.max(wMinZ + 0.15, pz);
      }
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.35,
        transparent: false,
        depthWrite: true,
        side: THREE.DoubleSide,
        clippingPlanes: this.wallClipPlanes.length ? this.wallClipPlanes : undefined,
      });
      this.ownedMaterials.push(mat);
      if (this.floors) {
        const kind = this.map.layout?.def.propKinds.find((k) => def.tex.endsWith(`/${k.k}.png`));
        this.floors.patch(mat, { glow: kind?.glow ? 0.9 : 0, sway: SWAYING_PROPS.has(kind?.k ?? '') ? 0.09 : 0 });
      }
      const gy = getFieldGroundY(this.map, px, pz);
      const mesh = new THREE.Mesh(this.unitPlane, mat);
      mesh.scale.set(def.flip ? -width : width, def.height, 1);
      mesh.position.set(px, gy, pz);
      this.scene.add(mesh);

      if (def.shadowRx && def.shadowRz) {
        const sh = new THREE.Mesh(this.shadowGeo, this.shadowMat);
        sh.position.set(px, gy + 0.015, pz);
        sh.scale.set(def.shadowRx, 1, def.shadowRz);
        this.scene.add(sh);
      }

      const runtimeProp: PropRuntime = { def, mesh, material: mat, width, occluded: false };

      if (def.action) {
        this.interactiveMeshes.push(mesh);
        this.hitTargets.set(mesh, { kind: 'prop', id: def.id, action: def.action as TownAction, prop: runtimeProp });
      }

      if (def.portalGlow) {
        const glowGeo = new THREE.CircleGeometry(1.15, 24);
        const glowMat = new THREE.MeshBasicMaterial({
          color: 0x7cc6fe,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.ownedGeometries.push(glowGeo);
        this.ownedMaterials.push(glowMat);
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.set(def.x, gy + def.height * 0.42, def.z + 0.08);
        this.scene.add(glow);
        this.portalGlowMesh = glow;
      }

      let labelEl: HTMLDivElement | undefined;
      if (def.label && this.overlayEl) {
        labelEl = document.createElement('div');
        labelEl.textContent = def.label;
        labelEl.style.cssText = [
          'position:absolute',
          'left:0',
          'top:0',
          'font-family:Pretendard,sans-serif',
          'font-size:13px',
          'font-weight:700',
          'color:#FFF8E7',
          'text-shadow:0 1px 3px #1E2944,1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944',
          'white-space:nowrap',
          'will-change:transform',
          'visibility:hidden',
        ].join(';');
        if (def.action) {
          labelEl.style.pointerEvents = 'auto';
          labelEl.style.cursor = CURSORS.pointer;
          labelEl.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation();
            if (!this.inputPaused) this.runTownAction(def.action as TownAction);
          });
        }
        this.overlayEl.appendChild(labelEl);
      }

      runtimeProp.labelEl = labelEl;
      this.props.push(runtimeProp);
    }
  }

  private createActor(
    snapshot: PlazaPlayerSnapshot & { lines?: string[]; action?: TownAction; greet?: string },
    worldPos?: { x: number; z: number },
  ): ActorRuntime {
    const isCustom = !snapshot.isNpc && this.customTextures !== null;
    const charHeight = isCustom ? CUSTOM_CHAR_HEIGHT : PIXEL_CHAR_HEIGHT;
    const charWidth = charHeight * (isCustom ? CUSTOM_CHAR_ASPECT : PIXEL_CHAR_ASPECT);

    let canvas: HTMLCanvasElement | undefined;
    let ctx: CanvasRenderingContext2D | null | undefined;
    let ownTexture: THREE.CanvasTexture | undefined;
    let initialMap: THREE.Texture;

    if (isCustom && this.customTextures) {
      initialMap = this.customTextures.idle;
    } else {
      canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 96;
      ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) drawPixelAvatar(ctx, snapshot.appearance, 'idle', 0, null);
      ownTexture = new THREE.CanvasTexture(canvas);
      ownTexture.colorSpace = THREE.SRGBColorSpace;
      ownTexture.magFilter = THREE.NearestFilter;
      ownTexture.minFilter = THREE.NearestFilter;
      initialMap = ownTexture;
    }

    const material = new THREE.MeshBasicMaterial({
      map: initialMap,
      alphaTest: 0.35,
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.unitPlane, material);
    const x = worldPos?.x ?? snapshot.x;
    const z = worldPos?.z ?? snapshot.y;
    const g = getFieldGroundSample(this.map, x, z);
    mesh.position.set(x, g.y - (g.onRamp ? 0.05 : 0), z);
    mesh.scale.set(snapshot.facing * charWidth, charHeight, 1);
    this.scene.add(mesh);

    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    shadow.position.set(x, g.y + 0.025, z);
    shadow.rotation.set(Math.atan(-g.slopeZ), 0, Math.atan(g.slopeX));
    shadow.scale.set(0.42, 1, 0.24);
    this.scene.add(shadow);

    if (snapshot.id !== this.opts.profile.id) {
      this.interactiveMeshes.push(mesh);
      this.hitTargets.set(mesh, {
        kind: snapshot.isNpc ? 'npc' : 'player',
        id: snapshot.id,
        action: snapshot.action,
      });
    }
    this.actorSnapshots.set(snapshot.id, snapshot);

    const nameEl = document.createElement('div');
    nameEl.textContent = snapshot.isNpc
      ? `${snapshot.nickname}${snapshot.title ? `\n${snapshot.title}` : ''}`
      : playerLabel(snapshot);
    nameEl.style.cssText = [
      'position:absolute',
      'left:0',
      'top:0',
      'font-family:var(--font-editorial)',
      'font-size:13px',
      'font-weight:700',
      'line-height:1.2',
      `white-space:${snapshot.isNpc ? 'pre' : 'nowrap'}`,
      `text-align:${snapshot.isNpc ? 'center' : 'left'}`,
      `color:${snapshot.isNpc ? '#FFF3C4' : '#FFFFFF'}`,
      'text-shadow:0 1px 3px rgba(30,41,68,0.95),1px 0 0 #1E2944,-1px 0 0 #1E2944,0 1px 0 #1E2944,0 -1px 0 #1E2944',
      'will-change:transform',
      'visibility:hidden',
    ].join(';');

    const bubbleEl = document.createElement('div');
    bubbleEl.style.cssText = [
      'position:absolute',
      'left:0',
      'top:0',
      'display:none',
      'font-family:var(--font-editorial)',
      'font-size:13px',
      'line-height:1.4',
      'color:#1A2238',
      'background:rgba(255,253,248,0.96)',
      'border:1.5px solid #C9963B',
      'border-radius:10px',
      'padding:6px 12px',
      'max-width:220px',
      'text-align:center',
      'word-break:keep-all',
      'overflow-wrap:break-word',
      'box-shadow:0 4px 12px rgba(26,34,56,0.18)',
      'will-change:transform',
    ].join(';');

    this.overlayEl?.append(nameEl, bubbleEl);

    return {
      id: snapshot.id,
      mesh,
      material,
      shadow,
      nameEl,
      bubbleEl,
      bubbleTimer: 0,
      x,
      z,
      targetX: x,
      targetZ: z,
      facing: snapshot.facing,
      moving: snapshot.moving,
      emote: snapshot.emote === 'sit' ? 'sit' : null,
      emoteTimer: snapshot.emote === 'sit' ? Infinity : 0,
      emoteElapsed: 0,
      appearanceKey: JSON.stringify(snapshot.appearance),
      appearance: snapshot.appearance,
      animTimer: Math.random() * 10,
      frame: 0,
      isNpc: snapshot.isNpc,
      npcLineTimer: 2 + Math.random() * 5,
      npcLines: snapshot.lines,
      npcAction: snapshot.action,
      npcGreet: snapshot.greet,
      isCustomSprite: isCustom,
      charHeight,
      charWidth,
      canvas,
      ctx,
      ownTexture,
      lastRenderKey: 'idle:0::',
      visible: true,
    };
  }

  /** Walks to a point, around walls and water where the field knows the way. */
  private walkTo(x: number, z: number) {
    const { bounds, units } = this.map;
    const goal = {
      x: Math.max(bounds.minX / units, Math.min(bounds.maxX / units, x)),
      z: Math.max(bounds.minZ / units, Math.min(bounds.maxZ / units, z)),
    };
    const path = this.map.layout && this.selfActor ? findFieldPath(this.map, this.selfActor, goal) : null;
    this.clickTarget = path?.[0] ?? goal;
    this.route = path?.slice(1) ?? [];
  }

  /** Shows the floor the player stands on, and sends them on when they step into a passage. */
  private syncFloor() {
    const floors = this.floors;
    const self = this.selfActor;
    if (!floors || !self) return;
    const passage = floors.index >= 0 ? floors.stepInto(self.x, self.z) : null;
    if (passage) {
      this.clickTarget = null;
      self.moving = false;
      this.mineCtrl?.cancelMining();
      this.fishingCtrl?.cancel(true);
      if (this.opts.onFieldWarp) {
        this.emitMoveSync(false);
        this.opts.onFieldWarp(passage);
      } else {
        const to = floors.exitOf(passage, self.x, self.z);
        if (to) {
          self.x = to.x;
          self.z = to.z + FIELD_WARP_ARRIVE_AHEAD;
        }
      }
    }
    const before = floors.index;
    const built = floors.enterAt(self.x, self.z);
    if (floors.index === before) return;
    this.clickTarget = null;
    this.camTargetX = self.x;
    this.camTargetY = getFieldGroundY(this.map, self.x, self.z);
    this.camTargetZ = self.z;
    this.walkableMeshes = [...(floors.current?.walkable ?? [])];
    this.terrainSolidMeshes = [...(floors.current?.solid ?? [])];
    this.waterOccluderCache = null;
    for (const mesh of built?.water ?? []) this.fishingCtrl?.addWaterSurface(mesh);
    if (before >= 0) this.fadeEl?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
  }

  /** False for things that stand on another floor. */
  private onThisFloor(x: number, z: number): boolean {
    return !this.floors || this.floors.floorAt(x, z) === this.floors.index;
  }

  private buildSelfActor(profile: CharacterProfile) {
    const startWire = this.opts.initialSelf
      ? findSafeSpawn(this.map, { x: this.opts.initialSelf.x, z: this.opts.initialSelf.z })
      : this.opts.fromInn
        ? findSafeSpawn(this.map, this.map.spawns.fromInn)
        : findSafeSpawn(this.map, this.map.spawns.default);
    const startWorld = decodeFieldCoord(startWire.x, startWire.z, this.map.units);
    this.lastSyncedWire = { x: startWire.x, z: startWire.z };
    this.selfActor = this.createActor(
      {
        id: profile.id,
        nickname: profile.nickname,
        title: profile.title,
        classId: profile.classId,
        level: profile.level,
        x: startWire.x,
        y: startWire.z,
        facing: this.opts.initialSelf?.facing ?? 1,
        moving: false,
        appearance: profile.appearance,
      },
      startWorld,
    );
    this.actors.set(profile.id, this.selfActor);
    this.setSelfFighting(this.opts.fighting);
  }

  private upsertActor(snapshot: PlazaPlayerSnapshot & { lines?: string[]; action?: TownAction; greet?: string }) {
    if (snapshot.id === this.selfActor?.id) return;
    this.actorSnapshots.set(snapshot.id, snapshot);
    const worldPos = snapshot.isNpc
      ? { x: snapshot.x, z: snapshot.y }
      : decodeFieldCoord(snapshot.x, snapshot.y, this.map.units);
    const existing = this.actors.get(snapshot.id);
    if (!existing) {
      const created = this.createActor(snapshot, worldPos);
      created.visible = !this.blockedIds.has(snapshot.id);
      created.mesh.visible = created.visible;
      created.shadow.visible = created.visible;
      this.actors.set(snapshot.id, created);
      updateFightingMark(created, Boolean(snapshot.fighting), this.overlayEl);
      return;
    }
    if (!snapshot.isNpc) {
      const label = playerLabel(snapshot);
      if (existing.nameEl.textContent !== label) existing.nameEl.textContent = label;
    }
    updateFightingMark(existing, Boolean(snapshot.fighting), this.overlayEl);
    existing.targetX = worldPos.x;
    existing.targetZ = worldPos.z;
    existing.facing = snapshot.facing;
    existing.moving = snapshot.moving;
    if (!existing.isCustomSprite) {
      const nextKey = JSON.stringify(snapshot.appearance);
      if (nextKey !== existing.appearanceKey) {
        existing.appearance = snapshot.appearance;
        existing.appearanceKey = nextKey;
        existing.lastRenderKey = '';
      }
    }
  }

  public syncRemotePlayers(list: PlazaPlayerSnapshot[]) {
    if (!this.selfActor || this.destroyed) return;
    const npcIds = new Set(this.map.npcs.map((n) => n.id));
    const keepIds = new Set<string>([this.selfActor.id, ...npcIds]);
    for (const p of list) {
      keepIds.add(p.id);
      try {
        this.upsertActor(p);
      } catch (err) {
        if (!this.renderFailedIds.has(p.id)) {
          this.renderFailedIds.add(p.id);
          console.warn(`[field25d] failed to render player ${p.id}`, err);
        }
      }
    }
    for (const [id, actor] of this.actors.entries()) {
      if (!keepIds.has(id)) {
        this.removeActor(actor);
        this.actors.delete(id);
      }
    }
  }

  private removeActor(actor: ActorRuntime) {
    const idx = this.interactiveMeshes.indexOf(actor.mesh);
    if (idx >= 0) this.interactiveMeshes.splice(idx, 1);
    this.hitTargets.delete(actor.mesh);
    this.actorSnapshots.delete(actor.id);
    this.renderFailedIds.delete(actor.id);
    this.scene.remove(actor.mesh);
    this.scene.remove(actor.shadow);
    actor.material.dispose();
    // Only dispose per-actor CanvasTexture; shared customTextures belong to the scene!
    actor.ownTexture?.dispose();
    actor.nameEl.remove();
    actor.markEl?.remove();
    actor.bubbleEl.remove();
    actor.heartFx?.dispose();
  }

  public setSelfFighting(fighting: boolean) {
    if (this.selfActor) updateFightingMark(this.selfActor, fighting, this.overlayEl);
  }

  public updateSelfProfile(profile: CharacterProfile) {
    this.latestProfile = profile;
    this.selfLifeLevel = getLifeLicenses(profile)[this.lifeSkill].level;
    this.fishingCtrl?.setLifeLevel(this.selfLifeLevel);
    if (!this.selfActor) return;
    this.selfActor.nameEl.textContent = playerLabel(profile);
    this.blockedIds = new Set(profile.blockedIds ?? []);
    for (const [id, actor] of this.actors.entries()) {
      if (id !== this.selfActor.id) {
        actor.visible = !this.blockedIds.has(id);
        actor.mesh.visible = actor.visible;
        actor.shadow.visible = actor.visible;
      }
    }
    const nextKey = JSON.stringify(profile.appearance);
    if (nextKey !== this.selfActor.appearanceKey && !this.selfActor.isCustomSprite) {
      this.selfActor.appearance = profile.appearance;
      this.selfActor.appearanceKey = nextKey;
      this.selfActor.lastRenderKey = '';
    }
  }

  public showChatBubble(senderId: string, text: string) {
    const actor = this.actors.get(senderId);
    if (!actor || this.blockedIds.has(senderId)) return;
    actor.bubbleEl.textContent = text.slice(0, 48);
    actor.bubbleEl.style.display = 'block';
    actor.bubbleTimer = 5.0;
  }

  private emitMoveSync(moving: boolean) {
    const self = this.selfActor;
    if (!self) return;
    const wire = snapClearWireCoord(this.map, self.x, self.z);
    const seq = this.opts.onMoveSync(wire.x, wire.z, self.facing, moving, this.placeSeq);
    if (typeof seq === 'number') {
      const dxW = (wire.x - this.lastSyncedWire.x) / this.map.units;
      const dzW = (wire.z - this.lastSyncedWire.z) / this.map.units;
      this.pendingMoves.push({ seq, dx: dxW, dz: dzW });
      if (this.pendingMoves.length > MAX_PENDING_MOVES) this.pendingMoves.shift();
      this.lastSyncedWire = wire;
    }
  }

  public playSelfEmote(emote: EmoteId): EmoteId | null {
    const self = this.selfActor;
    if (!self || MOVE_KEYS.some((k) => this.keys.has(k))) return null;
    this.mineCtrl?.cancelMining();
    this.fishingCtrl?.cancel(true);
    this.clickTarget = null;
    self.moving = false;
    this.emitMoveSync(false);
    const next = emote === 'sit' && self.emote === 'sit' ? null : emote;
    this.setEmote(self, next);
    return next;
  }

  public playRemoteEmote(id: string, emote: EmoteId | null) {
    const actor = this.actors.get(id);
    if (!actor || actor === this.selfActor) return;
    if (emote) actor.moving = false;
    this.setEmote(actor, emote);
  }

  private setEmote(actor: ActorRuntime, emote: EmoteId | null) {
    actor.emote = emote;
    actor.emoteTimer = emote ? emoteDuration(emote) : 0;
    actor.emoteElapsed = 0;
    if (emote === 'heart') {
      if (!actor.heartFx) {
        actor.heartFx = new HeartWaveFx3D();
        this.scene.add(actor.heartFx.group);
      }
      actor.heartFx.restart();
    }
  }

  public triggerGiantHandSunset() {
    if (this.sunsetActive || !this.map.lighting.hasSunsetHand) return;
    this.sunsetActive = true;
    this.sunsetElapsed = 0;
    this.opts.onSunsetStateChange(true);
    audioManager.playSunsetBell();
  }

  public setLightingMode(mode: LightingMode) {
    this.manualLighting = mode;
  }

  public setZoom(zoom: number) {
    const clamped = Math.max(1.0, Math.min(1.6, zoom));
    const t = (clamped - 1.0) / 0.6;
    const { minDist, maxDist, defaultDist } = this.map.camera;
    this.camTargetDist = Math.max(minDist, Math.min(maxDist, defaultDist - t * (defaultDist - minDist)));
  }

  public resize(width: number, height: number) {
    if (this.destroyed || !this.renderer || !this.camera) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const dpr = this.getEffectiveDpr();
    if (this.lastResize.w === w && this.lastResize.h === h && this.lastResize.dpr === dpr) return;
    this.lastResize = { w, h, dpr };
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  public captureCanvasDataUrl(): string {
    if (this.destroyed || !this.renderer) return '';
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public setPlaceSeq(placeSeq: number) {
    this.placeSeq = placeSeq;
    this.pendingMoves = [];
  }

  public applyServerPosition(correction: ServerPositionCorrection) {
    if (!this.selfActor) {
      if (correction.placeSeq === this.placeSeq || correction.reason === 'welcome' || correction.reason === 'place') {
        this.pendingCorrection = correction;
      }
      return;
    }
    if (correction.placeSeq !== this.placeSeq) return;
    const self = this.selfActor;
    const serverWorld = decodeFieldCoord(correction.x, correction.y, this.map.units);
    const curWire = snapClearWireCoord(this.map, self.x, self.z);
    const err = Math.hypot(curWire.x - correction.x, curWire.z - correction.y);
    this.pendingMoves = this.pendingMoves.filter((m) => m.seq > correction.ackSeq);

    const hardPlaceReset = correction.reason === 'welcome' || correction.reason === 'place';
    if (hardPlaceReset) {
      self.x = serverWorld.x;
      self.z = serverWorld.z;
      this.pendingMoves = [];
      this.clickTarget = null;
      this.camTargetX = self.x;
      this.camTargetZ = self.z;
    } else if (err > SNAP_ERROR_WIRE && this.pendingMoves.length === 0) {
      self.x = serverWorld.x;
      self.z = serverWorld.z;
      this.clickTarget = null;
    } else {
      let rx = serverWorld.x;
      let rz = serverWorld.z;
      for (const m of this.pendingMoves) {
        const res = stepFieldMove(this.map, rx, rz, m.dx, m.dz);
        rx = res.x;
        rz = res.z;
      }
      self.x = rx;
      self.z = rz;
    }
    if (this.mineCtrl?.isMining()) {
      const pos = this.mineCtrl.getActiveNodePos();
      const range = this.map.mining?.interactRangeWorld ?? 0;
      if (hardPlaceReset || !pos || Math.hypot(pos.x - self.x, pos.z - self.z) > range) this.mineCtrl.cancelMining();
    }
    self.facing = correction.facing;
    if (!correction.moving) self.moving = false;
    this.lastSyncedWire = snapClearWireCoord(this.map, self.x, self.z);
  }

  public setInputPaused(paused: boolean) {
    this.inputPaused = paused;
    if (paused) this.clearHeldInput();
  }

  private clearHeldInput() {
    this.keys.clear();
    this.activePointers.clear();
    this.primaryPointerId = null;
    this.pointerDownPos = null;
    this.pinchActive = false;
    this.pinchIds = null;
    this.pinchStartSpan = 0;
    this.suppressNextTap = false;
    this.mineCtrl?.cancelMining();
    this.fishingCtrl?.cancel(true);
    this.clickTarget = null;
    if (this.selfActor && this.selfActor.moving) {
      this.selfActor.moving = false;
      this.emitMoveSync(false);
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.inputPaused) return;
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.isComposing) return;
    if (this.mineCtrl) {
      if (this.canUseMineKey(e, target)) {
        this.triggerMineAction();
        return;
      }
      if (e.code === 'KeyZ') return;
      if (MOVE_KEYS.includes(e.code)) this.mineCtrl.cancelMining();
    }
    if (this.fishingCtrl) {
      if (this.canUseMineKey(e, target)) {
        this.triggerFishingAction();
        return;
      }
      if (e.code === 'KeyZ') return;
      if (MOVE_KEYS.includes(e.code)) this.fishingCtrl.cancel();
    }
    this.keys.add(e.code);
  }

  /** Z only mines for a plain, non-repeated press outside text fields and IME composition. */
  private canUseMineKey(e: KeyboardEvent, target: HTMLElement | null): boolean {
    if (e.code !== 'KeyZ' || this.inputPaused) return false;
    if (e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    const tag = target?.tagName;
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
  }

  /** Starts mining the nearest in-range vein; ignored while already mining (no accidental cancel). */
  public triggerMineAction() {
    const ctrl = this.mineCtrl;
    const self = this.selfActor;
    if (!ctrl || !self || this.inputPaused || ctrl.isMining()) return;
    this.beginMining(self.x, self.z);
  }

  private beginMining(x: number, z: number, nodeId?: string): boolean {
    const ctrl = this.mineCtrl;
    const self = this.selfActor;
    if (!ctrl || !self || !this.opts.mayGather()) return false;
    const res = ctrl.tryStartMining(x, z, this.selfLifeLevel, nodeId);
    if (!res.started) return false;
    if (self.emote === 'sit') {
      this.setEmote(self, null);
      this.opts.onEmoteClear?.();
    }
    this.clickTarget = null;
    this.keys.clear();
    if (typeof res.faceX === 'number' && Math.abs(res.faceX - self.x) > 0.05) self.facing = res.faceX >= self.x ? 1 : -1;
    if (self.moving) {
      self.moving = false;
      this.emitMoveSync(false);
    }
    return true;
  }

  public cancelMining() {
    this.mineCtrl?.cancelMining();
  }

  public triggerFishingAction() {
    const ctrl = this.fishingCtrl;
    const self = this.selfActor;
    if (!ctrl || !self || this.inputPaused) return;
    if (self.emote === 'sit') {
      this.setEmote(self, null);
      this.opts.onEmoteClear?.();
    }
    this.clickTarget = null;
    this.keys.clear();
    if (self.moving) {
      self.moving = false;
      this.emitMoveSync(false);
    }
    ctrl.handleZPress(self.x, self.z);
  }

  public cancelFishing() {
    this.fishingCtrl?.cancel();
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private setPointerFromEvent(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  private syncPinchAnchor() {
    const entries = Array.from(this.activePointers.entries());
    if (entries.length < 2) return;
    const [idA, pA] = entries[0];
    const [idB, pB] = entries[1];
    const samePair = this.pinchIds !== null && this.pinchIds[0] === idA && this.pinchIds[1] === idB;
    if (!samePair) {
      this.pinchIds = [idA, idB];
      this.pinchStartSpan = Math.max(12, Math.hypot(pA.x - pB.x, pA.y - pB.y));
      this.pinchStartCamDist = this.camTargetDist;
    }
  }

  private handlePointerDown(e: PointerEvent) {
    if (this.inputPaused || e.target !== this.renderer.domElement) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'touch') {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.primaryPointerId = e.pointerId;
        this.pointerDownPos = this.suppressNextTap ? null : { x: e.clientX, y: e.clientY };
      } else if (this.activePointers.size >= 2) {
        this.pinchActive = true;
        this.suppressNextTap = true;
        this.pointerDownPos = null;
        this.primaryPointerId = null;
        this.pinchIds = null;
        this.syncPinchAnchor();
      }
      return;
    }
    if (this.pinchActive || this.activePointers.size > 0) return;
    this.primaryPointerId = null;
    this.pointerDownPos = null;
    this.handleGroundOrTargetClick(e);
  }

  private handlePointerCancel(e: PointerEvent) {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchActive = false;
      this.pinchIds = null;
      this.pinchStartSpan = 0;
    } else if (this.pinchActive) {
      this.syncPinchAnchor();
    }
    if (this.activePointers.size === 0) {
      this.suppressNextTap = false;
    }
    if (e.pointerId === this.primaryPointerId) {
      this.primaryPointerId = null;
      this.pointerDownPos = null;
    }
  }

  private pickVisibleHit(): HitTarget | null {
    return this.pickVisibleHitEntry()?.target ?? null;
  }

  private pickVisibleHitEntry(): { target: HitTarget; distance: number } | null {
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    for (const hit of hits) {
      if (!hit.object.visible || !hit.uv || !this.onThisFloor(hit.object.position.x, hit.object.position.z)) continue;
      const target = this.hitTargets.get(hit.object);
      if (!target) continue;
      const { x: u, y: v } = hit.uv;
      if (target.kind === 'prop') {
        if (target.prop?.occluded) continue;
        const rect = target.prop?.def.hitRect;
        if (rect && (u < rect.minU || u > rect.maxU || v < rect.minV || v > rect.maxV)) continue;
      } else if (this.blockedIds.has(target.id)) {
        continue;
      }

      const mesh = hit.object as THREE.Mesh;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const map = mat && 'map' in mat ? (mat as THREE.MeshBasicMaterial).map : null;
      const mask = map ? this.alphaMasks.get(map) : undefined;
      if (mask) {
        const px = Math.max(0, Math.min(mask.w - 1, Math.floor(u * mask.w)));
        const py = Math.max(0, Math.min(mask.h - 1, Math.floor((1 - v) * mask.h)));
        if (mask.alpha[py * mask.w + px] < ALPHA_PICK_THRESHOLD) continue;
      } else if (target.kind === 'player' || target.kind === 'npc') {
        const actor = this.actors.get(target.id);
        if (actor?.ctx) {
          const px = Math.max(0, Math.min(63, Math.floor(u * 64)));
          const py = Math.max(0, Math.min(95, Math.floor((1 - v) * 96)));
          try {
            if (actor.ctx.getImageData(px, py, 1, 1).data[3] < ALPHA_PICK_THRESHOLD) continue;
          } catch {
            // Fall through and allow hit if canvas read fails.
          }
        }
      }
      return { target, distance: hit.distance };
    }
    return null;
  }

  private handlePointerMove(e: PointerEvent) {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.pinchActive && this.activePointers.size >= 2) {
      if (this.inputPaused || this.destroyed) return;
      this.syncPinchAnchor();
      if (this.pinchStartSpan > 0 && this.pinchIds) {
        const pA = this.activePointers.get(this.pinchIds[0]);
        const pB = this.activePointers.get(this.pinchIds[1]);
        if (pA && pB) {
          const curSpan = Math.max(12, Math.hypot(pA.x - pB.x, pA.y - pB.y));
          const rawDist = this.pinchStartCamDist * (this.pinchStartSpan / curSpan);
          const { minDist, maxDist } = this.map.camera;
          const clamped = Math.max(minDist, Math.min(maxDist, rawDist));
          this.camTargetDist = clamped;
          // Re-anchor at limits so reversing pinch direction responds immediately (zero dead zone).
          if (clamped !== rawDist) {
            this.pinchStartSpan = curSpan;
            this.pinchStartCamDist = clamped;
          }
        }
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    if (this.inputPaused || e.target !== this.renderer.domElement || this.destroyed) {
      if (this.renderer?.domElement) this.renderer.domElement.style.cursor = CURSORS.default;
      return;
    }
    this.setPointerFromEvent(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    this.renderer.domElement.style.cursor = this.pickVisibleHit() || this.pickMineNode() || this.pickFarmTile() ? CURSORS.pointer : CURSORS.default;
  }

  /** Farm tile under the pointer, unless a closer prop/NPC/player blocks it. */
  private pickFarmTile() {
    const ctrl = this.farmCtrl;
    if (!ctrl) return null;
    const hit = ctrl.pick(this.raycaster);
    if (!hit || (this.floors && this.floors.index !== 0)) return null; // Plots are on the first floor.
    const front = this.pickVisibleHitEntry();
    return front && front.distance < hit.distance ? null : hit;
  }

  /** Nearest ore vein under the pointer (alpha-masked), unless a closer scene object blocks it. */
  private pickMineNode(): string | null {
    const ctrl = this.mineCtrl;
    if (!ctrl) return null;
    const hits = this.raycaster.intersectObjects(ctrl.getInteractiveMeshes(), false);
    for (const hit of hits) {
      if (!hit.object.visible || !hit.uv || !this.onThisFloor(hit.object.position.x, hit.object.position.z)) continue;
      const mat = (hit.object as THREE.Mesh).material as THREE.MeshBasicMaterial;
      const mask = mat.map ? this.alphaMasks.get(mat.map) : undefined;
      if (mask) {
        const px = Math.max(0, Math.min(mask.w - 1, Math.floor(hit.uv.x * mask.w)));
        const py = Math.max(0, Math.min(mask.h - 1, Math.floor((1 - hit.uv.y) * mask.h)));
        if (mask.alpha[py * mask.w + px] < ALPHA_PICK_THRESHOLD) continue;
      }
      const id = ctrl.getNodeIdForMesh(hit.object);
      if (!id) continue;
      // A visible (alpha-passing) foreground prop/NPC/player in front of the vein wins.
      const front = this.pickVisibleHitEntry();
      if (front && front.distance < hit.distance) return null;
      return id;
    }
    return null;
  }

  private handlePointerUp(e: PointerEvent) {
    if (e.pointerType === 'touch') {
      const wasTracked = this.activePointers.delete(e.pointerId);
      if (this.pinchActive) {
        if (this.activePointers.size < 2) {
          this.pinchActive = false;
          this.pinchIds = null;
          this.pinchStartSpan = 0;
        } else {
          this.syncPinchAnchor();
        }
        if (this.activePointers.size === 0) this.suppressNextTap = false;
        this.pointerDownPos = null;
        this.primaryPointerId = null;
        return;
      }
      if (this.suppressNextTap) {
        if (this.activePointers.size === 0) this.suppressNextTap = false;
        this.pointerDownPos = null;
        this.primaryPointerId = null;
        return;
      }
      if (!wasTracked || e.pointerId !== this.primaryPointerId) return;
    } else {
      return;
    }
    const down = this.pointerDownPos;
    this.pointerDownPos = null;
    this.primaryPointerId = null;
    if (!down || this.inputPaused || e.target !== this.renderer.domElement) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14) return;
    this.handleGroundOrTargetClick(e);
  }

  private handleGroundOrTargetClick(e: PointerEvent) {
    this.setPointerFromEvent(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const target = this.pickVisibleHit();
    if (this.farmCtrl) {
      const tile = this.pickFarmTile();
      if (tile) {
        const stand = this.farmCtrl.select(tile.plotIndex, tile.tileIndex);
        this.walkTo(stand.x, stand.z);
        return;
      }
      if (!target) this.farmCtrl.closePanel();
    }
    if (this.mineCtrl) {
      const nodeId = this.pickMineNode();
      if (nodeId) {
        if (this.mineCtrl.getActiveNodeId() === nodeId) return;
        this.mineCtrl.cancelMining();
        const self = this.selfActor;
        if (self && this.beginMining(self.x, self.z, nodeId)) return;
        const pos = this.mineCtrl.getNodePos(nodeId);
        if (pos && self) {
          // Out of range: walk to the front (camera side) of the vein.
          const stand = findStandingPointForNodeWorld(this.map, pos.x, pos.z);
          const goal = stand ?? { x: pos.x + Math.sign(self.x - pos.x || 1) * 0.9, z: pos.z };
          this.walkTo(goal.x, goal.z);
        }
        return;
      }
      this.mineCtrl.cancelMining();
    }
    if (target) {
      if (target.kind === 'prop' && target.action) {
        this.runTownAction(target.action);
        return;
      }
      if (target.kind === 'npc') {
        const npc = this.actors.get(target.id);
        if (npc) npc.npcLineTimer = 10;
        if (npc && target.action && target.action !== 'dungeon' && DIALOG_NPC_IDS.has(target.id)) {
          const snap = this.actorSnapshots.get(npc.id);
          this.opts.onNpcTalk({
            id: npc.id,
            name: snap?.nickname ?? '집배원 포코',
            lines: [npc.npcGreet, ...(npc.npcLines ?? []).slice(0, 2)].filter((l): l is string => Boolean(l)),
            appearance: npc.appearance,
            action: target.action,
          });
          return;
        }
        if (npc?.npcGreet) this.showChatBubble(npc.id, npc.npcGreet);
        if (target.action) this.runTownAction(target.action);
        return;
      }
      if (target.kind === 'player') {
        const snap = this.actorSnapshots.get(target.id);
        if (snap) this.opts.onSelectPlayer(snap);
        return;
      }
    }

    if (this.fishingCtrl && this.selfActor) {
      if (this.fishingCtrl.isBiting()) {
        this.clickTarget = null;
        this.fishingCtrl.handleLakeClick(this.selfActor.x, this.selfActor.z, { x: this.selfActor.x, z: this.selfActor.z });
        return;
      }
      // Multi-height water pick (2F river at +1.65, 1F lake/downstream at -0.42); clicks hidden behind terrain,
      // cliffs or the bridge fall through to walking.
      const water = this.fishingCtrl.pickWater(this.raycaster, this.getWaterOccluders());
      if (water) {
        this.clickTarget = null;
        this.fishingCtrl.handleLakeClick(this.selfActor.x, this.selfActor.z, { x: water.x, z: water.z, waterY: water.waterY });
        return;
      }
    }

    const pt = new THREE.Vector3();
    const walkHits = this.walkableMeshes.length ? this.raycaster.intersectObjects(this.walkableMeshes, false) : [];
    const hitGround = walkHits.length > 0 ? (pt.copy(walkHits[0].point), true) : Boolean(this.raycaster.ray.intersectPlane(FLOOR_PLANE, pt));
    if (hitGround) {
      this.fishingCtrl?.cancel();
      const { bounds, units, backdrop } = this.map;
      const minX = bounds.minX / units;
      const maxX = bounds.maxX / units;
      const minZ = bounds.minZ / units;
      const maxZ = bounds.maxZ / units;
      // Ignore sky/horizon/backdrop clicks that intersect the infinite floor far beyond the playable ground.
      const margin = 2.5;
      if (
        pt.z < backdrop.z ||
        pt.x < minX - margin ||
        pt.x > maxX + margin ||
        pt.z < minZ - margin ||
        pt.z > maxZ + margin
      ) {
        return;
      }
      if (this.onThisFloor(pt.x, pt.z)) this.walkTo(pt.x, pt.z);
    }
  }

  private handleWheel(e: WheelEvent) {
    if (this.inputPaused || e.target !== this.renderer.domElement) return;
    e.preventDefault();
    const { minDist, maxDist } = this.map.camera;
    this.camTargetDist = Math.max(minDist, Math.min(maxDist, this.camTargetDist + Math.sign(e.deltaY) * 1.15));
  }

  public triggerTownAction(action: Exclude<TownAction, 'dungeon'>) {
    this.runTownAction(action);
  }

  private runTownAction(action: TownAction) {
    if (action === 'dungeon') this.opts.onEnterDungeon();
    else this.opts.onTownAction(action);
  }

  private loop = (nowMs: number) => {
    if (this.destroyed) return;
    this.rafId = window.requestAnimationFrame(this.loop);
    if (this.contextLost) return;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    try {
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.projectOverlay();
      this.consecutiveFrameErrors = 0;
    } catch (err) {
      this.consecutiveFrameErrors++;
      console.error('[field25d] frame error', err);
      if (this.consecutiveFrameErrors >= 3) {
        if (this.rafId) {
          window.cancelAnimationFrame(this.rafId);
          this.rafId = 0;
        }
        this.opts.onContextLost?.();
      }
    }
  };

  private update(dt: number) {
    this.updateLightingAndSunset(dt);
    this.updateSelfMovement(dt);
    this.syncFloor();
    this.updateActors(dt);
    this.updateCamera(dt);
    this.updateOcclusion();
    this.mineCtrl?.update(dt, this.selfActor.x, this.selfActor.z, this.selfLifeLevel);
    this.fishingCtrl?.update(dt, this.selfActor.x, this.selfActor.z, getFieldGroundY(this.map, this.selfActor.x, this.selfActor.z));
    this.farmCtrl?.update(dt);
    if (this.floors) {
      this.fieldTime += dt;
      const { x, z } = this.selfActor;
      this.floors.update(this.fieldTime, { x, y: getFieldGroundY(this.map, x, z), z }, this.activeTint);
    }

    if (this.portalGlowMesh) {
      this.portalPulse += dt * 3;
      const s = 0.92 + Math.sin(this.portalPulse) * 0.14;
      this.portalGlowMesh.scale.set(s, s, 1);
      (this.portalGlowMesh.material as THREE.MeshBasicMaterial).opacity = 0.36 + Math.sin(this.portalPulse) * 0.14;
    }
  }

  private updateLightingAndSunset(dt: number) {
    const { lighting } = this.map;
    const sunPos = lighting.sunPos ?? { x: 1.5, y: 22, z: -46 };
    let skyProgress = this.manualLighting === 'day' ? 0 : this.manualLighting === 'sunset' ? 0.52 : 0.94;
    if (this.sunsetActive && lighting.hasSunsetHand) {
      this.sunsetElapsed += dt;
      if (this.sunsetElapsed < 3.0) {
        const p = this.sunsetElapsed / 3.0;
        const ease = 1 - Math.pow(1 - p, 3);
        if (this.handGroup) {
          this.handGroup.visible = true;
          this.handGroup.position.set(sunPos.x, sunPos.y + 20 - ease * 19, sunPos.z + 1);
        }
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y, sunPos.z);
        skyProgress = p * 0.45;
      } else if (this.sunsetElapsed < 6.2) {
        const p = (this.sunsetElapsed - 3.0) / 3.2;
        if (this.handGroup) this.handGroup.position.set(sunPos.x, sunPos.y + 1 - p * 16, sunPos.z + 1);
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y - p * 16, sunPos.z);
        skyProgress = 0.45 + p * 0.55;
      } else if (this.sunsetElapsed < 9.5) {
        if (this.handGroup) this.handGroup.visible = false;
        skyProgress = 0.95;
      } else if (this.sunsetElapsed < 11.5) {
        const p = (this.sunsetElapsed - 9.5) / 2.0;
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y - 16 + p * 16, sunPos.z);
        skyProgress = 0.95 * (1 - p);
      } else {
        this.sunsetActive = false;
        if (this.handGroup) this.handGroup.visible = false;
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y, sunPos.z);
        this.opts.onSunsetStateChange(false);
      }
    } else {
      if (this.handGroup) this.handGroup.visible = false;
      if (this.sunMesh) {
        const yOff = skyProgress > 0.72 ? -16 : skyProgress > 0.25 ? -8 : 0;
        this.sunMesh.position.set(sunPos.x, sunPos.y + yOff, sunPos.z);
      }
    }

    const palette = skyProgress > 0.72 ? lighting.twilight : skyProgress > 0.25 ? lighting.sunset : lighting.day;
    this.skyColor.setHex(palette.sky);
    this.fog.color.setHex(palette.fog);
    this.activeTint.setHex(palette.tint);
    this.scene.background = this.skyColor;
    if (this.floors) {
      // Every material takes the tint from the light instead.
      this.skyColor.set(this.floors.mood.sky).multiply(this.activeTint);
      this.fog.color.set(this.floors.mood.fog).multiply(this.activeTint);
      return;
    }
    for (const p of this.props) p.material.color.copy(this.activeTint);
  }

  private updateSelfMovement(dt: number) {
    const self = this.selfActor;
    if (!self) return;

    let dx = 0;
    let dz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dz += 1;

    const speed = this.map.walkSpeed;
    if (dx !== 0 || dz !== 0) {
      this.clickTarget = null;
      self.emote = null;
      const len = Math.hypot(dx, dz);
      const step = stepFieldMove(this.map, self.x, self.z, (dx / len) * speed * dt, (dz / len) * speed * dt);
      self.x = step.x;
      self.z = step.z;
      if (dx !== 0) self.facing = dx > 0 ? 1 : -1;
      self.moving = true;
    } else if (this.clickTarget) {
      const tx = this.clickTarget.x - self.x;
      const tz = this.clickTarget.z - self.z;
      const dist = Math.hypot(tx, tz);
      if (dist < 0.12) {
        this.clickTarget = this.route.shift() ?? null;
        if (!this.clickTarget) self.moving = false;
      } else {
        const moveDist = Math.min(dist, speed * dt);
        const step = stepFieldMove(this.map, self.x, self.z, (tx / dist) * moveDist, (tz / dist) * moveDist);
        const moved = Math.hypot(step.x - self.x, step.z - self.z);
        self.x = step.x;
        self.z = step.z;
        if (Math.abs(tx) > 0.02) self.facing = tx >= 0 ? 1 : -1;
        self.moving = true;
        self.emote = null;
        if (moved < 0.005) {
          this.clickTarget = null;
          self.moving = false;
        }
      }
    } else {
      self.moving = false;
    }

    this.syncTimer += dt;
    if (this.syncTimer >= 0.1) {
      this.syncTimer = 0;
      this.emitMoveSync(self.moving);
    }
  }

  private updateActors(dt: number) {
    for (const actor of this.actors.values()) {
      if (actor !== this.selfActor && !actor.isNpc) {
        const dist = Math.hypot(actor.targetX - actor.x, actor.targetZ - actor.z);
        if (dist > 6) {
          actor.x = actor.targetX;
          actor.z = actor.targetZ;
        } else {
          const lerp = Math.min(1, dt * 10);
          actor.x += (actor.targetX - actor.x) * lerp;
          actor.z += (actor.targetZ - actor.z) * lerp;
        }
      }

      if (actor.isNpc && actor.npcLines?.length) {
        actor.npcLineTimer = (actor.npcLineTimer ?? 4) - dt;
        if (actor.npcLineTimer <= 0) {
          actor.npcLineTimer = 8 + Math.random() * 7;
          this.showChatBubble(actor.id, actor.npcLines[Math.floor(Math.random() * actor.npcLines.length)]);
        }
      }

      if (actor.moving) actor.emote = null;
      if (actor.emoteTimer > 0) {
        actor.emoteElapsed += dt;
        actor.emoteTimer -= dt;
        if (actor.emoteTimer <= 0) actor.emote = null;
      }
      if (actor.bubbleTimer > 0) {
        actor.bubbleTimer -= dt;
        if (actor.bubbleTimer <= 0) actor.bubbleEl.style.display = 'none';
      }

      actor.animTimer += dt * (actor.moving ? (actor.isCustomSprite ? 7.5 : 8) : 2.6);
      actor.frame = Math.floor(actor.animTimer);

      if (actor.isCustomSprite && this.customTextures) {
        const drawn = actor.emote && !actor.moving ? CUSTOM_EMOTES[actor.emote] : undefined;
        let tex: THREE.Texture;
        if (drawn) {
          tex = this.customTextures[drawn.frames[Math.floor(actor.emoteElapsed * drawn.fps) % drawn.frames.length]];
        } else if (actor.moving) {
          const walkFrames: CustomSpriteId[] = ['walk1', 'walk2', 'walk3', 'walk2'];
          tex = this.customTextures[walkFrames[actor.frame % 4]];
        } else {
          tex = this.customTextures.idle;
        }
        if (actor.material.map !== tex) {
          actor.material.map = tex;
          actor.material.needsUpdate = true;
        }
      } else if (actor.ctx && actor.ownTexture) {
        const state: AvatarAnimState = actor.moving ? 'walk' : actor.emote ? 'emote' : 'idle';
        const frame = actor.moving ? actor.frame % 4 : actor.frame % 2;
        const em = actor.moving ? null : actor.emote;
        const key = `${state}:${frame}:${em ?? ''}:${actor.appearanceKey}`;
        if (key !== actor.lastRenderKey) {
          drawPixelAvatar(actor.ctx, actor.appearance, state, frame, em);
          actor.ownTexture.needsUpdate = true;
          actor.lastRenderKey = key;
        }
      }

      if (!this.floors) actor.material.color.copy(this.activeTint);
      const breath = actor.isCustomSprite && !actor.moving ? Math.sin(actor.animTimer * 1.4) * 0.018 : 0;
      actor.mesh.scale.set(
        actor.facing * actor.charWidth * (1 - breath * 0.45),
        actor.charHeight * (1 + breath),
        1,
      );
      const g = getFieldGroundSample(this.map, actor.x, actor.z);
      actor.mesh.position.set(actor.x, g.y - (g.onRamp ? 0.05 : 0), actor.z);
      if (actor.heartFx) {
        actor.heartFx.group.visible = actor.visible;
        actor.heartFx.group.position.set(actor.x, g.y + actor.charHeight * 0.56, actor.z);
        actor.heartFx.update(dt, actor.emote === 'heart' && !actor.moving && actor.visible);
      }
      actor.shadow.position.set(actor.x, g.y + 0.025, actor.z);
      actor.shadow.rotation.set(Math.atan(-g.slopeZ), 0, Math.atan(g.slopeX));
    }
  }

  private updateCamera(dt: number) {
    if (!this.selfActor) return;
    const t = dt >= 1 ? 1 : 1 - Math.exp(-this.map.camera.followRate * dt);
    this.camTargetX += (this.selfActor.x - this.camTargetX) * t;
    this.camTargetY += (getFieldGroundY(this.map, this.selfActor.x, this.selfActor.z) - this.camTargetY) * t;
    this.camTargetZ += (this.selfActor.z - this.camTargetZ) * t;

    // Smooth only distance and derive pitch/lookY strictly from it so the pivot transition never lags or flattens.
    const zt = dt >= 1 ? 1 : 1 - Math.exp(-12 * dt);
    this.camDist += (this.camTargetDist - this.camDist) * zt;
    const pose = evaluateFieldCameraPose(this.map.camera, this.camDist);
    this.camPitchDeg = pose.pitchDeg;
    this.camLookY = pose.lookY;

    const pitch = (this.camPitchDeg * Math.PI) / 180;
    const camY = this.camTargetY + this.camLookY + Math.sin(pitch) * this.camDist;
    const camZ = Math.cos(pitch) * this.camDist;
    this.camera.position.set(this.camTargetX, camY, this.camTargetZ + camZ);
    this.camera.lookAt(this.camTargetX, this.camTargetY + this.camLookY, this.camTargetZ);
  }

  private updateOcclusion() {
    if (!this.selfActor) return;
    const px = this.selfActor.x;
    const pz = this.selfActor.z;
    this.updatePlatformFades(px, pz);
    for (const p of this.props) {
      if (!p.def.occludePlayer) continue;
      const shouldFade =
        pz < p.def.z - 0.15 &&
        pz > p.def.z - p.def.height * 1.25 &&
        Math.abs(px - p.def.x) < p.width * 0.52;
      if (shouldFade !== p.occluded) {
        p.occluded = shouldFade;
        if (shouldFade) {
          // Lower alphaTest below opacity (0.34) so opaque pixels fade instead of being discarded!
          p.material.alphaTest = 0.02;
          p.material.transparent = true;
          p.material.depthWrite = false;
          p.material.opacity = 0.34;
        } else {
          p.material.alphaTest = 0.35;
          p.material.transparent = false;
          p.material.depthWrite = true;
          p.material.opacity = 1;
        }
        p.material.needsUpdate = true;
      }
    }
  }

  private projectPoint(x: number, y: number, z: number, cssW: number, cssH: number) {
    if (!this.onThisFloor(x, z)) return null;
    this.projVec.set(x, y, z).project(this.camera);
    if (this.projVec.z < -1 || this.projVec.z > 1) return null;
    const sx = (this.projVec.x * 0.5 + 0.5) * cssW;
    const sy = (-this.projVec.y * 0.5 + 0.5) * cssH;
    if (sx < -260 || sx > cssW + 260 || sy < -200 || sy > cssH + 200) return null;
    return { sx, sy, depth: this.projVec.z };
  }

  private projectOverlay() {
    if (!this.overlayEl) return;
    const cssW = this.renderer.domElement.clientWidth || 1;
    const cssH = this.renderer.domElement.clientHeight || 1;
    this.mineCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.fishingCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.farmCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.floors?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH, this.selfActor);

    for (const actor of this.actors.values()) {
      if (!actor.visible) {
        actor.nameEl.style.visibility = 'hidden';
        actor.bubbleEl.style.visibility = 'hidden';
        if (actor.markEl) placeFightingMark(actor.markEl, null, 0);
        continue;
      }
      const groundY = this.floors ? getFieldGroundY(this.map, actor.x, actor.z) : 0;
      const foot = this.projectPoint(actor.x, groundY - 0.05, actor.z, cssW, cssH);
      if (foot) {
        actor.nameEl.style.visibility = 'visible';
        actor.nameEl.style.transform = `translate3d(${foot.sx.toFixed(1)}px, ${(foot.sy + 4).toFixed(1)}px, 0) translate(-50%, 0)`;
        actor.nameEl.style.zIndex = String(Math.round((1 - foot.depth) * 1000));
      } else {
        actor.nameEl.style.visibility = 'hidden';
      }

      if (!actor.markEl && actor.bubbleTimer <= 0) continue;
      const headY = actor.emote === 'sit' && actor.isCustomSprite ? actor.charHeight * 0.68 : actor.charHeight + 0.28;
      const head = this.projectPoint(actor.x, groundY + headY, actor.z, cssW, cssH);
      if (actor.markEl) placeFightingMark(actor.markEl, head && { x: head.sx, y: head.sy }, head ? Math.round((1 - head.depth) * 1000) + 1100 : 0);
      if (actor.bubbleTimer > 0) {
        if (head) {
          actor.bubbleEl.style.visibility = 'visible';
          actor.bubbleEl.style.transform = `translate3d(${head.sx.toFixed(1)}px, ${(head.sy - (actor.markEl ? FIGHTING_MARK_PX : 0)).toFixed(1)}px, 0) translate(-50%, -100%)`;
          actor.bubbleEl.style.zIndex = String(Math.round((1 - head.depth) * 1000) + 1200);
        } else {
          actor.bubbleEl.style.visibility = 'hidden';
        }
      }
    }

    for (const p of this.props) {
      if (!p.labelEl) continue;
      const top = this.projectPoint(p.def.x, p.mesh.position.y + p.def.height + 0.35, p.def.z, cssW, cssH);
      if (top) {
        p.labelEl.style.visibility = 'visible';
        p.labelEl.style.transform = `translate3d(${top.sx.toFixed(1)}px, ${top.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        p.labelEl.style.zIndex = String(Math.round((1 - top.depth) * 1000) + 500);
      } else {
        p.labelEl.style.visibility = 'hidden';
      }
    }
  }

  /** Lightweight debug snapshot used by dev QA inspection. */
  public getDebugState() {
    return {
      fieldId: this.map.id,
      placeSeq: this.placeSeq,
      self: this.selfActor ? { x: Number(this.selfActor.x.toFixed(2)), z: Number(this.selfActor.z.toFixed(2)) } : null,
      occludedProps: this.props.filter((p) => p.occluded).map((p) => p.def.id),
      camDist: Number(this.camDist.toFixed(2)),
      camTargetDist: Number(this.camTargetDist.toFixed(2)),
      camPitchDeg: Number(this.camPitchDeg.toFixed(2)),
      camLookY: Number(this.camLookY.toFixed(2)),
    };
  }

  private disposeResources() {
    if (this.disposed) return;
    this.disposed = true;
    window.clearTimeout(this.contextLostTimer);
    this.contextLostTimer = 0;
    for (const actor of this.actors.values()) {
      actor.material.dispose();
      actor.ownTexture?.dispose();
      actor.nameEl.remove();
    actor.markEl?.remove();
      actor.bubbleEl.remove();
      actor.heartFx?.dispose();
    }
    this.actors.clear();
    this.actorSnapshots.clear();
    this.renderFailedIds.clear();
    for (const p of this.props) {
      p.labelEl?.remove();
    }
    this.props = [];
    if (this.floors) this.terrainSolidMeshes = []; // Disposed with their floor.
    this.floors?.dispose();
    this.floors = null;
    this.interactiveMeshes = [];
    this.hitTargets.clear();
    for (const g of this.ownedGeometries) g.dispose();
    this.ownedGeometries = [];
    for (const m of this.ownedMaterials) m.dispose();
    this.ownedMaterials = [];
    for (const t of this.ownedTextures) t.dispose();
    this.ownedTextures = [];
    // InstancedMesh owns its per-instance matrix buffer on the GPU.
    for (const o of this.terrainSolidMeshes) if (o instanceof THREE.InstancedMesh) o.dispose();
    this.terrainSolidMeshes = [];
    this.walkableMeshes = [];
    this.platformFades = [];
    this.waterOccluderCache = null;
    for (const t of this.mineAlphaTextures) this.alphaMasks.delete(t);
    this.mineAlphaTextures = [];
    this.alphaMasks.clear();
    this.customTextures = null;
    this.overlayEl?.remove();
    this.overlayEl = null;
    if (this.renderer) {
      this.renderer.domElement.remove();
      try {
        this.renderer.forceContextLoss();
      } catch {
        // Ignore if browser already released the context.
      }
      this.renderer.dispose();
    }
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this.sunsetActive) this.opts.onSunsetStateChange(false);
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerCancelBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('pointerdown', this.onPointerDownBound);
      canvas.removeEventListener('lostpointercapture', this.onPointerCancelBound);
      canvas.removeEventListener('gesturestart', this.onGestureStartBound);
      canvas.removeEventListener('gesturechange', this.onGestureStartBound);
      canvas.removeEventListener('wheel', this.onWheelBound);
      canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
      canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    }
    if (this.mineCtrl) {
      this.mineCtrl.flushLootOnDestroy();
      this.mineCtrl.dispose();
      this.mineCtrl = null;
      this.opts.onMiningHudChange?.(null);
    }
    if (this.fishingCtrl) {
      this.fishingCtrl.dispose();
      this.fishingCtrl = null;
      this.opts.onFishingHudChange?.(null);
    }
    if (this.farmCtrl) {
      this.farmCtrl.dispose();
      this.farmCtrl = null;
    }
    this.disposeResources();
  }
}
