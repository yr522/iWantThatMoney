import * as THREE from 'three';
import type {
  AvatarAppearance,
  CharacterProfile,
  EmoteId,
  FieldMapDef,
  FieldMapId,
  FieldPropDef,
  GatherNodeState,
  PlazaPlayerSnapshot,
} from '@moratorium/shared';
import {
  FIELD_MAPS,
  decodeFieldCoord,
  encodeFieldCoord,
  evaluateFieldCameraPose,
  type FieldCameraAngleOverride,
  findSafeSpawn,
  findFieldPath,
  findStandingPointForNodeWorld,
  getFieldGroundSample,
  getFieldGroundY,
  getFieldMaxMoveSpeed,
  getLifeLicenses,
  type LifeSkillId,
  resolveFieldCameraAngleOverride,
  snapClearWireCoord,
  stepFieldMove,
  toggleFieldCameraAngleOverride,
  followRoute,
  warmFieldPath,
  activePetOf, petGatherDamage, petStrokeWaitMs,
  MAX_OWNED_PETS, wildPetHomeZoneTest,
  RANCH_AREA,
  RANCH_FEED_IDS,
  RANCH_SPECIES_IDS,
  type RanchFeedId,
} from '@moratorium/shared';
import { CURSORS } from '../cursors';
import { drawPixelAvatar, type AvatarAnimState } from './avatarRenderer';
import { audioManager } from './audioManager';
import { HeartWaveFx3D } from './heartWaveFx3D';
import { MineFieldController } from './mineController';
import { DoubleTapRunController, moveDirFromCode } from './runInput';
import { RunDust } from './runDust';
import { pictureUrl, TIMEOUT_MS } from './pictures';
// Handed out together: whoever builds a field fetches its pictures first.
export { fieldPictures } from './fieldPictures';
import { CUSTOM_SPRITES, customSpriteSrc, type CustomSpriteId } from './scenePictures';
import { FishingController } from './fishingController';
import { FarmController } from './farmController';
import { starPixelScale } from './starBurstFx';
import { gameHour, moonWay, phaseAt, sunsetHour, sunWay } from './dayCycle';
import { DayLook } from './dayLook';
import { FieldFloors } from './fieldFloors';
import { FieldShadows, ONCE_PER_PIXEL } from './fieldShadows';
import type { FarmHost } from './farmTypes';
import { fieldMinimapBase, type MinimapBase, type MinimapSpot, type MinimapView } from './minimap';
import { FIGHTING_MARK_PX, placeFightingMark, updateFightingMark } from './fightingMark';
import { createDemoFarm } from './farmDemo';
import { RanchController, type RanchCameraFocus, type RanchTrough } from './ranchController';
import { PetFollowerController, type PetOwner, type PetSceneHooks } from './petFollowerController';
import { PetStrokeController } from './petStrokeController';
import { PET_SPRITE_SHEET } from './petSprites';
import { WildPetController } from './wildPetController';
import { animalSheet, sackPicture } from './ranchSprites';
import { TROUGH_PIECE_FILES, TROUGH_PIECE_IDS, buildRanchTrough } from './ranchTroughs';
import type { PatchOptions } from './fieldLight';
import { createProceduralFieldTexture } from './mineVisuals';
import {
  AMBIENT_NPCS,
  FIELD_NPCS,
  DIALOG_NPC_IDS,
  LIGHTING_HOURS,
  playerLabel,
  type LightingMode,
  type PlazaSceneController,
  type PlazaSceneOptions,
  type ServerPositionCorrection,
  type WildPetEvent,
} from './plazaSceneTypes';
import type { TownAction } from './plazaTownLayout';
import { markFrame } from './frameRate';
import { FAST_FRAME_MS, graphicsPreset } from './graphicsQuality';
import { MIRROR_LAYER } from './planarMirror';
import { plazaGateAt, townProps, type LifeDestination } from './plazaPaths';
import { plazaPaving, PAVING_SIZE } from './plazaPaving';
import { groundTexture } from './fieldTiles';
import { addPlazaGardens, GARDEN_ART } from './plazaGardens';
import { PlazaFountain } from './plazaFountain';
import { TownLight } from './townLight';

/** Plants among the layout props that move with the wind. */
const SWAYING_PROPS = new Set(['reed', 'fern', 'flowers', 'sun', 'apple']);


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
  labelVis?: boolean;
  labelTx?: string;
  labelZ?: string;
}

interface ActorRuntime {
  id: string;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh | null;
  nameEl: HTMLDivElement;
  bubbleEl: HTMLDivElement;
  /** Present while a hunt of theirs goes on. */
  markEl?: HTMLDivElement;
  heartFx?: HeartWaveFx3D;
  bubbleTimer: number;
  x: number;
  z: number;
  groundY: number;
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
  nameVis?: boolean;
  nameTx?: string;
  nameZ?: string;
  bubbleVis?: boolean;
  bubbleTx?: string;
  bubbleZ?: string;
}

interface PendingMoveDelta {
  seq: number;
  dx: number;
  dz: number;
}

interface HitTarget {
  destination?: LifeDestination;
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
/** 펫 쓰다듬기와 같은 거리 (petStrokeController.ts) */
const NPC_CAMERA_DIST = 5.2;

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
  private shadows!: FieldShadows;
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
  private hitTargets = new Map<THREE.Object3D, HitTarget>();
  private actors = new Map<string, ActorRuntime>();
  private actorSnapshots = new Map<string, PlazaPlayerSnapshot>();
  private renderFailedIds = new Set<string>();
  private blockedIds = new Set<string>();
  private selfActor!: ActorRuntime;
  private mineCtrl: MineFieldController | null = null;
  private mineAlphaTextures: THREE.Texture[] = [];
  private fishingCtrl: FishingController | null = null;
  private farmCtrl: FarmController | null = null;
  /** The farm's well prop: where the watering can is filled. */
  private farmWell: { x: number; z: number; propId: string } | null = null;
  private ranchCtrl: RanchController | null = null;
  /** Pets following their players, and the wild ones of fields that have them (docs/40-pets.md). */
  private petSheet: THREE.Texture | null = null;
  private petFollowerCtrl: PetFollowerController | null = null;
  private wildPetCtrl: WildPetController | null = null;
  private petStrokeCtrl: PetStrokeController | null = null;
  /** The vein or tree clicked from afar, while walking to it: a genius pet runs ahead. */
  private clickedNode: string | null = null;
  private lastPetWalk: { x: number; z: number } | null = null;
  private latestProfile: CharacterProfile;
  private selfLifeLevel = 1;
  /** The licence this field works with. */
  private get lifeSkill(): LifeSkillId {
    return this.map.mining ? (this.map.mining.activity ?? 'mining') : this.map.fishing ? 'fishing' : this.map.id === 'solaris_ranch' ? 'ranching' : 'farming';
  }

  private portalGlowMesh: THREE.Mesh | null = null;
  private portalPulse = 0;
  private sunMesh: THREE.Mesh | null = null;
  private handGroup: THREE.Group | null = null;
  private sunsetActive = false;
  private sunsetElapsed = 0;
  private manualLighting: LightingMode = 'auto';
  private readonly dayLook = new DayLook();
  /** Light of the town square, which has no layout and so no `floors`. */
  private town: TownLight | null = null;
  private skyColor = new THREE.Color(0x74b3ee);
  private fog!: THREE.Fog;

  private overlayEl: HTMLDivElement | null = null;
  private keys = new Set<string>();
  private readonly runInput = new DoubleTapRunController();
  private runLean = 0;
  private runDust: RunDust | null = null;
  private clickTarget: { x: number; z: number } | null = null;
  /** Corners still to walk after `clickTarget`. */
  private route: { x: number; z: number }[] = [];
  /** Where the walk is going, and how often it was planned again after getting stuck. */
  private walkGoal = { x: 0, z: 0 };
  private replans = 0;
  /** Keys that were down while going through a passage: they count again once they are let go. */
  private heldThrough = new Set<string>();
  /** Floors, light and air of fields that are built from a layout. */
  private floors: FieldFloors | null = null;
  private fadeEl: HTMLDivElement | null = null;
  private minimapBase: MinimapBase | null = null;
  private minimapFloor = -1;
  private fieldTime = 0;
  private inputPaused = false;
  private camTargetX = 0;
  private camTargetY = 0;
  private camTargetZ = 0;
  private camDist: number;
  private camTargetDist: number;
  private camPitchDeg: number;
  private camLookY: number;
  private camAngleOverride: FieldCameraAngleOverride = null;
  /** Held on a point (a pat on the ranch): the camera stops following and zooming is locked until it is let go. */
  private camFocus: RanchCameraFocus | null = null;
  private camAngleBlend: number;
  private syncTimer = 0;
  private lastSyncedWire = { x: 0, z: 0 };
  private pendingMoves: PendingMoveDelta[] = [];
  private pendingCorrection: ServerPositionCorrection | null = null;
  private lastTimeMs = 0;
  private wiped = false;
  private readonly preset = graphicsPreset();
  private readonly textureLoader = new THREE.TextureLoader();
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
    this.camAngleBlend = initPose.blend;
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
    return Math.min(window.devicePixelRatio || 1, this.preset.maxPixelRatio);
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
      antialias: dpr < 1.5,
      alpha: false,
      stencil: this.preset.shadows, // for the shadows (fieldShadows.ts)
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
    this.scene.matrixWorldAutoUpdate = false;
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
      ...ONCE_PER_PIXEL,
    });
    this.ownedMaterials.push(this.shadowMat);
    this.shadows = new FieldShadows(this.scene, this.unitPlane);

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
      this.floors = new FieldFloors(this.scene, this.map.layout, this.map.id, overlay, this.preset, renderer, (x, z) => getFieldGroundY(this.map, x, z), (x, z) => {
        if (this.inputPaused) return;
        this.mineCtrl?.cancelMining();
        this.fishingCtrl?.cancel();
        this.ranchCtrl?.cancel();
        this.wildPetCtrl?.cancel();
        this.petStrokeCtrl?.cancel();
        this.walkTo(x, z);
      });
      this.floors.resize(Math.round(width * dpr), Math.round(height * dpr));
    } else {
      this.town = new TownLight(this.scene, this.preset.lamps, this.preset.particles);
    }

    // Build sky elements, floor, backdrop, props, and character sprites in parallel
    this.buildSkyAndHand();
    await Promise.all([
      this.buildFloorAndBackdrop(),
      this.buildProps(),
      this.loadCustomSprites(),
      this.loadTexture(PET_SPRITE_SHEET).then((tex) => { this.petSheet = tex; }),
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
        shadows: this.shadows,
        shadowsEnabled: this.preset.shadows,
        overlayEl: this.overlayEl,
        map: this.map,
        cfg: this.map.mining,
        initialLifeLevel: this.selfLifeLevel,
        onNodeSprite: (tex) => this.maskNodeSprite(tex),
        onNewMaterial: () => this.floors?.markMaterialsDirty(),
        onHudChange: (h) => this.opts.onMiningHudChange?.(h),
        onLootCollected: (r) => this.opts.onMiningLoot?.(r),
        onExpGain: (exp) => this.opts.onLifeExp?.(this.lifeSkill, exp),
        onNotice: (t) => this.opts.onFieldNotice?.(t),
        onlineMode: this.opts.gather !== undefined,
        onServerHit: (nodeId, grade) => this.opts.gather?.sendHit(this.map.id, nodeId, grade),
        petDamage: () => petGatherDamage(this.latestProfile.pets?.[0]?.temperament),
        onServerPetHit: (nodeId) => this.opts.gather?.sendPetHit(this.map.id, nodeId),
        onPetAssistObserved: (playerId, nodeId, x, z) => this.petFollowerCtrl?.playRemoteBump(playerId, nodeId, x, z),
        onNodeBroken: (nodeId) => this.petFollowerCtrl?.cancelNodeAssist(nodeId),
        selfId: this.opts.gather?.selfId,
      });
      // The nodes may have been told before this scene existed.
      const told = this.opts.gather?.initialNodes(this.map.id);
      if (told) {
        this.mineCtrl.applyServerSync(told);
        // What came after that sync while this scene was still being built, in the order it came.
        for (const ev of this.opts.gather?.takePendingEvents(this.map.id) ?? []) {
          if (ev.type === 'spawn') this.mineCtrl.applyServerSpawn(ev.node);
          else if (ev.type === 'hit') this.mineCtrl.applyServerHit(ev.hit);
          else this.mineCtrl.applyServerBreak(ev.info);
        }
      }
      for (const tex of this.mineCtrl.getVeinTextures()) this.maskNodeSprite(tex);
    }

    if (this.map.fishing && this.overlayEl) {
      this.fishingCtrl = new FishingController({
        scene: this.scene,
        unitPlane: this.unitPlane,
        overlayEl: this.overlayEl,
        map: this.map,
        cfg: this.map.fishing,
        initialLifeLevel: this.selfLifeLevel,
        mayFish: () => this.opts.mayGather(),
        onHudChange: (h) => this.opts.onFishingHudChange?.(h),
        onLootCollected: (r) => this.opts.onMiningLoot?.(r),
        onExpGain: (exp) => this.opts.onLifeExp?.(this.lifeSkill, exp),
        onNotice: (t) => this.opts.onFieldNotice?.(t),
      });
      if (this.floors?.current) this.fishingCtrl.setWaterSurfaces(this.floors.current.water);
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
        host: { getProfile: () => this.latestProfile,onSuccess:farmHost.onSuccess },
        mayAct: farmHost.mayAct,
        onNotice: (t) => this.opts.onFieldNotice?.(t),
        onNewMaterial: () => this.floors?.markMaterialsDirty(),
        patchMaterial: (mat, o) => this.floors?.patch(mat, o) ?? mat,
        starScale: () => starPixelScale(this.renderer.domElement.height, this.camera.fov),
        well: this.map.props.find((p) => p.tex.endsWith('/well.webp')),
      });
    }

    if (this.map.id === 'solaris_ranch') await this.buildRanch();
    if (this.destroyed) return;
    this.buildPets();

    for (const anchor of this.map.npcs) {
      const def = [...AMBIENT_NPCS, ...FIELD_NPCS].find((n) => n.id === anchor.id);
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
      let late = false;
      window.setTimeout(() => {
        late = true; // the field opens without it
        resolve(null);
      }, TIMEOUT_MS);
      this.textureLoader.load(
        pictureUrl(url),
        (tex) => {
          if (this.destroyed || late) {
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
      ids.map((id) => this.loadTexture(customSpriteSrc(id), true)),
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

  private fountain?: PlazaFountain;
  private gardens?: ReturnType<typeof addPlazaGardens>;
  private insideGate = false;

  private enterGate(id: LifeDestination) {
    if (this.inputPaused || !this.opts.onEnterLifeField) return;
    this.halt();
    audioManager.play('menu');
    this.opts.onEnterLifeField(id);
  }

  private async buildFloorAndBackdrop() {
    if (this.map.layout) return; // FieldFloors draws it, one floor at a time.
    const { floor, backdrop } = this.map;
    const floorGeo = new THREE.PlaneGeometry(floor.width, floor.depth);
    floorGeo.rotateX(-Math.PI / 2);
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
    this.town?.patch(floorMat);
    this.ownedMaterials.push(floorMat);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.scene.add(floorMesh);
    this.walkableMeshes.push(floorMesh);

    if (this.town) {
      if (floorTex) {
        const outer = groundTexture('grass');
        outer.repeat.set(floor.width/5, floor.depth/5);
        this.ownedTextures.push(outer);
        floorMat.map = outer;
        const paving = plazaPaving(this.map, floorTex.image, !this.preset.shadows);
        const geometry = new THREE.PlaneGeometry(PAVING_SIZE, PAVING_SIZE).rotateX(-Math.PI/2);
        const material = this.town.patch(new THREE.MeshBasicMaterial({map:paving, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1}));
        this.ownedTextures.push(paving);
        this.ownedGeometries.push(geometry);
        this.ownedMaterials.push(material);
        this.scene.add(new THREE.Mesh(geometry, material));
      }
      this.fountain = new PlazaFountain(this.scene, this.renderer, this.town, this.preset);
    }

    const bgTex = await this.loadTexture(backdrop.texture, true);
    if (this.destroyed) return;
    if (bgTex) {
      const bgMat = new THREE.MeshBasicMaterial({
        map: bgTex,
        transparent: true,
        alphaTest: 0.05,
        depthWrite: false,
      });
      this.town?.patch(bgMat, { far: true });
      this.ownedMaterials.push(bgMat);
      const bgMesh = new THREE.Mesh(this.unitPlane, bgMat);
      bgMesh.scale.set(backdrop.width, backdrop.height, 1);
      bgMesh.position.set(0, -0.05, backdrop.z);
      this.scene.add(bgMesh);
    }
  }


  /** Walkable surfaces + solid terrain, cached once the field is built (both lists are static afterwards). */
  /** Distance to the nearest wall (or, with `ground`, floor) under the pointer, ignoring walls that are cut away in front of the player. */
  private wallDistance(ground = false): number {
    const objs = ground ? [...this.walkableMeshes, ...this.terrainSolidMeshes] : this.terrainSolidMeshes;
    const hit = this.raycaster.intersectObjects(objs, false).find((h) => h.object.visible && !this.floors?.seesThrough(h.point, this.camera.position));
    return hit?.distance ?? Infinity;
  }

  /** Remembers which parts of a node sprite are see-through, so clicks there fall through to walking. */
  private maskNodeSprite(tex: THREE.Texture) {
    const mask = this.buildAlphaMask(tex);
    if (!mask) return;
    this.alphaMasks.set(tex, mask);
    this.mineAlphaTextures.push(tex);
  }

  private async buildProps() {
    const props = townProps(this.map);
    const uniqueUrls = Array.from(new Set(props.map((p) => p.tex)));
    if (this.town) uniqueUrls.push(...GARDEN_ART);
    const urlTex = new Map<string, THREE.Texture>();
    await Promise.all(
      uniqueUrls.map(async (url) => {
        const tex = await this.loadTexture(url, false);
        if (tex) urlTex.set(url, tex);
      }),
    );
    if (this.destroyed) return;

    if (this.town) {
      this.gardens = addPlazaGardens(this.scene, this.town, this.unitPlane, urlTex, this.preset.shadows ? this.shadows : null);
    }
    for (const def of props) {
      const tex = urlTex.get(def.tex);
      if (!tex) continue;
      const width = def.height * def.aspect;
      const { x: px, z: pz } = def;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.35,
        transparent: false,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      this.ownedMaterials.push(mat);
      if (this.floors) {
        const kind = this.map.layout?.def.propKinds.find((k) => def.tex.endsWith(`/${k.k}.webp`));
        this.floors.patch(mat, { glow: kind?.glow ? 0.9 : def.action ? 0.7 : 0, sway: SWAYING_PROPS.has(kind?.k ?? '') ? 0.09 : 0 });
      }
      this.town?.patch(mat, { windows: def.litWindows });
      const gy = getFieldGroundY(this.map, px, pz);
      const mesh = new THREE.Mesh(this.unitPlane, mat);
      mesh.scale.set(def.flip ? -width : width, def.height, 1);
      mesh.position.set(px, gy, pz);
      mesh.layers.enable(MIRROR_LAYER);
      this.scene.add(mesh);

      if (this.preset.shadows && def.shadowRx && def.shadowRz) this.shadows.cast(tex, mesh.scale.x, def.height, px, pz, getFieldGroundSample(this.map, px, pz));

      const runtimeProp: PropRuntime = { def, mesh, material: mat, width, occluded: false };

      if (def.action || def.destination) {
        this.interactiveMeshes.push(mesh);
        this.hitTargets.set(mesh, { kind: 'prop', id: def.id, destination: def.destination, action: def.action as TownAction, prop: runtimeProp });
      } else if (this.map.id === 'solaris_farm' && def.tex.endsWith('/well.webp')) {
        // The farm's well has no town action: clicking it draws water for the watering can (farmController).
        this.farmWell = { x: px, z: pz, propId: def.id };
        this.interactiveMeshes.push(mesh);
        this.hitTargets.set(mesh, { kind: 'prop', id: def.id, prop: runtimeProp });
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
        if (def.action || def.destination) {
          labelEl.style.pointerEvents = 'auto';
          labelEl.style.cursor = CURSORS.pointer;
          labelEl.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation();
            if (def.destination) this.enterGate(def.destination);
            else if (!this.inputPaused) this.runTownAction(def.action as TownAction);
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
    this.floors?.markMaterialsDirty();
    this.town?.patch(material, { glow: 0.3, cap: 1.05 });
    const mesh = new THREE.Mesh(this.unitPlane, material);
    const x = worldPos?.x ?? snapshot.x;
    const z = worldPos?.z ?? snapshot.y;
    const g = getFieldGroundSample(this.map, x, z);
    mesh.position.set(x, g.y - (g.onRamp ? 0.05 : 0), z);
    mesh.scale.set(snapshot.facing * charWidth, charHeight, 1);
    mesh.layers.enable(MIRROR_LAYER);
    this.scene.add(mesh);

    const shadow = this.preset.shadows ? this.shadows.cast(initialMap, mesh.scale.x, charHeight, x, z, g) : null;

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
      : playerLabel(snapshot, snapshot.gm);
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
      groundY: g.y,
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
  private walkTo(x: number, z: number, replans = 0) {
    const { bounds, units } = this.map;
    this.replans = replans;
    const goal = {
      x: Math.max(bounds.minX / units, Math.min(bounds.maxX / units, x)),
      z: Math.max(bounds.minZ / units, Math.min(bounds.maxZ / units, z)),
    };
    const path = this.selfActor ? findFieldPath(this.map, this.selfActor, goal) : null;
    this.walkGoal = goal;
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
      for (const k of this.keys) this.heldThrough.add(k);
      this.keys.clear();
      this.runInput.reset();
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
          self.z = to.z;
        }
      }
    }
    const before = floors.index;
    floors.enterAt(self.x, self.z);
    if (floors.index === before) return;
    this.petStrokeCtrl?.cancel();
    this.clickTarget = null;
    this.camTargetX = self.x;
    this.camTargetY = getFieldGroundY(this.map, self.x, self.z);
    this.camTargetZ = self.z;
    this.walkableMeshes = [...(floors.current?.walkable ?? [])];
    this.terrainSolidMeshes = [...(floors.current?.solid ?? [])];
    this.fishingCtrl?.setWaterSurfaces(floors.current?.water ?? []);
    if (before >= 0) this.mineCtrl?.settleDrops();
    warmFieldPath(this.map, floors.index);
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
        gm: this.opts.gm,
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
      if (created.shadow) created.shadow.visible = created.visible;
      this.actors.set(snapshot.id, created);
      updateFightingMark(created, Boolean(snapshot.fighting), this.overlayEl);
      return;
    }
    if (!snapshot.isNpc) {
      const label = playerLabel(snapshot, snapshot.gm);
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
    if (actor.shadow) this.scene.remove(actor.shadow);
    actor.material.dispose();
    // Only dispose per-actor CanvasTexture; shared customTextures belong to the scene!
    if (actor.ownTexture) {
      this.shadows.release(actor.ownTexture);
      actor.ownTexture.dispose();
    }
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
    this.selfActor.nameEl.textContent = playerLabel(profile, this.opts.gm);
    this.blockedIds = new Set(profile.blockedIds ?? []);
    for (const [id, actor] of this.actors.entries()) {
      if (id !== this.selfActor.id) {
        actor.visible = !this.blockedIds.has(id);
        actor.mesh.visible = actor.visible;
        if (actor.shadow) actor.shadow.visible = actor.visible;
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
    if (this.sunsetActive || !this.map.lighting.hasSunsetHand || phaseAt(gameHour()) !== 'day') return;
    this.sunsetActive = true;
    this.sunsetElapsed = 0;
    this.opts.onSunsetStateChange(true);
    audioManager.playSunsetBell();
  }

  public setLightingMode(mode: LightingMode) {
    this.manualLighting = mode;
  }

  /** Brings the camera in on a point, low and from the front; null gives it back to the player as it was. */
  public setCameraFocus(focus: RanchCameraFocus | null) {
    this.camFocus = focus;
    if (focus) {
      this.pinchActive = false;
      this.pinchIds = null;
      this.clickTarget = null;
    }
  }

  public focusNpc(npcId: string | null) {
    const npc = npcId ? this.actors.get(npcId) : undefined;
    this.setCameraFocus(npc ? { x: npc.x, z: npc.z, dist: NPC_CAMERA_DIST } : null);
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
    this.wiped = true;
    this.floors?.resize(Math.round(w * dpr), Math.round(h * dpr));
    this.fountain?.resize(Math.round(w * dpr), Math.round(h * dpr));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  public getSelfWirePosition(): { x: number; z: number; facing: 1 | -1 } | null {
    if (!this.selfActor || this.destroyed) return null;
    const wire = encodeFieldCoord(this.selfActor.x, this.selfActor.z, this.map.units);
    return { x: wire.x, z: wire.z, facing: this.selfActor.facing };
  }

  public captureCanvasDataUrl(): string {
    if (this.destroyed || !this.renderer) return '';
    this.scene.updateMatrixWorld();
    this.floors?.drawMirrors(this.camera);
    this.fountain?.reflect(this.camera);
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
      this.petStrokeCtrl?.cancel();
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
    this.runInput.reset();
    this.fishingCtrl?.setReelHeld(false);
    this.fishingCtrl?.setReelHeld(false, 'pointer');
    this.activePointers.clear();
    this.primaryPointerId = null;
    this.pointerDownPos = null;
    this.pinchActive = false;
    this.pinchIds = null;
    this.pinchStartSpan = 0;
    this.suppressNextTap = false;
    this.mineCtrl?.cancelMining();
    this.fishingCtrl?.cancel(true);
    this.ranchCtrl?.cancel();
    this.wildPetCtrl?.cancel();
    this.petStrokeCtrl?.cancel();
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
    if (this.heldThrough.has(e.code)) {
      if (e.repeat) return;
      this.heldThrough.delete(e.code);
    }
    if (
      e.code === 'KeyV' &&
      !e.repeat &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.shiftKey &&
      tag !== 'SELECT' &&
      !target?.isContentEditable
    ) {
      this.toggleCameraViewAngle();
      return;
    }
    if (this.petStrokeCtrl?.isActive()) {
      // Stroking our pet: Esc or walking off gives it up, and nothing else starts meanwhile.
      if (e.code === 'Escape' || MOVE_KEYS.includes(e.code)) this.petStrokeCtrl.cancel();
      if (!MOVE_KEYS.includes(e.code)) return;
    }
    if (this.wildPetCtrl) {
      // A wild pet in reach comes before the trees; while taming, Z only hits the timing bar and never reaches them.
      if (e.code === 'Escape' && this.wildPetCtrl.isBusy()) return this.wildPetCtrl.cancel();
      if (this.isPlainPress(e, target, 'KeyZ') && this.wildPetCtrl.pressZ(this.petActionBlocked())) return;
      // A held or repeated Z while taming does nothing either.
      if (e.code === 'KeyZ' && this.wildPetCtrl.isBusy()) return;
      if (MOVE_KEYS.includes(e.code)) this.wildPetCtrl.cancel();
    }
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
        // Holding Z while a big fish is on the line lifts the bar; it is not another cast.
        // The press that hooks the fish also starts the reel: keep holding it from this very keydown.
        const wasReeling = this.fishingCtrl.isReeling();
        if (wasReeling) this.fishingCtrl.setReelHeld(true);
        this.triggerFishingAction();
        if (!wasReeling && this.fishingCtrl.isReeling()) this.fishingCtrl.setReelHeld(true);
        return;
      }
      if (e.code === 'KeyZ') return;
      if (MOVE_KEYS.includes(e.code)) this.fishingCtrl.cancel();
    }
    if (this.farmCtrl) {
      // Z judges the tilling bar, or draws water when the player stands at the well.
      if (this.isPlainPress(e, target, 'KeyZ') && this.farmCtrl.pressAction(this.selfActor)) return;
      if (e.code === 'Escape') this.farmCtrl.closePanel();
    }
    if (this.ranchCtrl) {
      if (e.code === 'Escape' && this.ranchCtrl.isPetting()) return this.ranchCtrl.cancel();
      if (this.isPlainPress(e, target, 'KeyZ')) return this.ranchCtrl.trigger();
      if (this.isPlainPress(e, target, 'KeyX')) return this.ranchCtrl.gather();
      if (e.code === 'KeyZ' || e.code === 'KeyX') return;
      if (MOVE_KEYS.includes(e.code)) this.ranchCtrl.cancel();
    }
    this.keys.add(e.code);
    const runDir = moveDirFromCode(e.code);
    if (runDir) this.runInput.onKeyDown(e.code, runDir, e.repeat);
  }

  private canUseMineKey(e: KeyboardEvent, target: HTMLElement | null): boolean {
    return this.isPlainPress(e, target, 'KeyZ');
  }

  /** An action key only counts for a plain, non-repeated press outside text fields and IME composition. */
  private isPlainPress(e: KeyboardEvent, target: HTMLElement | null, code: string): boolean {
    if (e.code !== code || this.inputPaused) return false;
    if (e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false;
    const tag = target?.tagName;
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable);
  }

  /** Toggles between front-level and overhead camera angles at the current zoom distance. */
  public toggleCameraViewAngle() {
    if (this.camFocus) return;
    this.camAngleOverride = toggleFieldCameraAngleOverride(
      this.map.camera,
      this.camTargetDist,
      this.camAngleOverride,
    );
  }

  /** Starts mining the nearest in-range vein; ignored while already mining (no accidental cancel). */
  public triggerMineAction() {
    const ctrl = this.mineCtrl;
    const self = this.selfActor;
    if (!ctrl || !self || this.inputPaused) return;
    // A taming under way keeps the axe down (the HUD hides its button too).
    if (this.wildPetCtrl?.isBusy() || this.petStrokeCtrl?.isActive()) return;
    // Already gathering: Z is the timing hit.
    if (ctrl.isMining()) {
      ctrl.triggerTimingHit();
      return;
    }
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
    this.runInput.reset();
    if (typeof res.faceX === 'number' && Math.abs(res.faceX - self.x) > 0.05) self.facing = res.faceX >= self.x ? 1 : -1;
    if (self.moving) {
      self.moving = false;
      this.emitMoveSync(false);
    }
    return true;
  }

  public applyGatherSync(fieldId: string, nodes: readonly GatherNodeState[]) {
    if (fieldId === this.map.id) this.mineCtrl?.applyServerSync(nodes);
  }

  /** False while the controller is not built yet (the scene is still initialising), so the app keeps the event. */
  public applyGatherNodeSpawn(fieldId: string, node: GatherNodeState): boolean {
    if (!this.mineCtrl) return false;
    if (fieldId === this.map.id) this.mineCtrl.applyServerSpawn(node);
    return true;
  }

  public applyGatherNodeHit(fieldId: string, hit: Parameters<MineFieldController['applyServerHit']>[0]): boolean {
    if (!this.mineCtrl) return false;
    if (fieldId === this.map.id) this.mineCtrl.applyServerHit(hit);
    return true;
  }

  public applyGatherNodeBreak(fieldId: string, info: Parameters<MineFieldController['applyServerBreak']>[0]): boolean {
    if (!this.mineCtrl) return false;
    if (fieldId === this.map.id) this.mineCtrl.applyServerBreak(info);
    return true;
  }

  public applyGatherReward(fieldId: string, reward: Parameters<MineFieldController['applyServerReward']>[0], credits: Parameters<MineFieldController['applyServerReward']>[1]) {
    if (fieldId === this.map.id) this.mineCtrl?.applyServerReward(reward, credits);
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
    this.runInput.reset();
    if (self.moving) {
      self.moving = false;
      this.emitMoveSync(false);
    }
    ctrl.handleZPress(self.x, self.z);
  }

  public cancelFishing() {
    this.fishingCtrl?.cancel();
  }

  public triggerRanchDeed() {
    if (!this.inputPaused) this.ranchCtrl?.trigger();
  }
  public gatherAnimals() {
    if (!this.inputPaused) this.ranchCtrl?.gather();
  }
  public dropSack() {
    this.ranchCtrl?.dropSack();
  }
  public takeSack(feed: RanchFeedId) {
    if (!this.inputPaused) this.ranchCtrl?.takeSack(feed);
  }
  /** The pointer moved over the pat overlay. */
  public rubRanchPet(clientX: number, cssW: number) {
    if (!this.inputPaused) this.ranchCtrl?.rub(clientX, cssW);
  }
  public liftRanchPet() {
    this.ranchCtrl?.liftRub();
  }
  public cancelRanchPet() {
    this.ranchCtrl?.cancel();
  }

  public applyWildPetEvent(ev: WildPetEvent): boolean {
    const ctrl = this.wildPetCtrl;
    if (!ctrl || (ev.type !== 'refused' && ev.fieldId !== this.map.id)) return false;
    if (ev.type === 'sync') ctrl.applySync(ev.fieldId, ev.now, ev.pets);
    else if (ev.type === 'pet') ctrl.applyEvent(ev.fieldId, ev.now, ev.pet);
    else if (ev.type === 'tamed') ctrl.applyTamed(ev.fieldId, ev.petId, ev.by);
    else if (ev.type === 'tame_ok') ctrl.applyTameOk(ev.fieldId, ev.wildId);
    else ctrl.applyRefused(ev.petId, ev.reason);
    return true;
  }
  /** The pointer moved over the taming overlay. */
  public rubWildPet(clientX: number, cssW: number) {
    if (!this.inputPaused) this.wildPetCtrl?.rub(clientX, cssW);
  }
  public liftWildPet() {
    this.wildPetCtrl?.liftRub();
  }
  public cancelWildPet() {
    this.wildPetCtrl?.cancel();
  }
  public playPetFed(ownerId: string, stroked = false) {
    this.petFollowerCtrl?.playFeedCelebration(ownerId, stroked);
  }
  public setPetFoodShown(shown: boolean) {
    this.petFollowerCtrl?.setFoodShown(shown);
  }
  /** The pointer moved over the stroking overlay. */
  public rubPet(clientX: number, cssW: number) {
    if (!this.inputPaused) this.petStrokeCtrl?.rub(clientX, cssW);
  }
  public liftPet() {
    this.petStrokeCtrl?.liftRub();
  }
  public cancelPetStroke() {
    this.petStrokeCtrl?.cancel();
  }
  /** Our pet may be stroked by a click now: it is time, and our hands are free. */
  private petStrokable() {
    return !this.petStrokeCtrl?.isBusy() && !this.petActionBlocked() && !this.wildPetCtrl?.isBusy() && !this.camFocus;
  }
  /** Our own pet with its bubble under the pointer, unless something closer blocks it. */
  private pickOwnPet(): boolean {
    if (!this.petStrokable()) return false;
    const distance = this.petFollowerCtrl?.pickStrokable(this.raycaster) ?? null;
    return distance !== null && distance <= Math.min(this.pickVisibleHitEntry()?.distance ?? Infinity, this.wallDistance());
  }
  private petActionBlocked() {
    return !!(this.mineCtrl?.getActiveNodeId() || this.fishingCtrl?.isActive() || this.ranchCtrl?.isWorking());
  }

  public triggerWildPet() {
    if (!this.inputPaused && !this.petActionBlocked()) this.wildPetCtrl?.trigger();
  }

  /** Followers in every field; wild pets where the map has them. */
  private buildPets() {
    if (!this.overlayEl) return;
    const hooks: PetSceneHooks = {
      scene: this.scene,
      overlayEl: this.overlayEl,
      sheet: this.petSheet,
      shadowGeo: this.shadowGeo,
      shadowMat: this.shadowMat,
      light: (mat) => {
        this.floors?.markMaterialsDirty();
        this.town?.patch(mat, { glow: 0.3, cap: 1.05 });
      },
      unlit: (mat) => { this.floors?.patch(mat, { unlit: true }); },
      ground: (x, z) => getFieldGroundY(this.map, x, z),
    };
    this.petFollowerCtrl = new PetFollowerController({
      ...hooks,
      onAssistImpact: (nodeId) => {
        // Online the server counts the headbutt and its fullness; the demo counts both here.
        if (this.mineCtrl?.applyPetAssistHit(nodeId) && !this.opts.gather) this.opts.onPetGatherDrain?.();
      },
    });
    this.petFollowerCtrl.selfIdHint = this.selfActor.id;
    this.petStrokeCtrl = new PetStrokeController({
      self: () => ({ x: this.selfActor.x, z: this.selfActor.z }),
      petAt: () => this.petFollowerCtrl?.positions().find((p) => p.ownerId === this.selfActor.id) ?? null,
      halt: () => this.halt(),
      face: (x) => this.faceTo(x),
      focusCamera: (focus) => this.setCameraFocus(focus),
      onRub: () => this.petFollowerCtrl?.rubbed(this.selfActor.id),
      onDone: (petId) => this.opts.onPetStroked?.(petId),
      onHudChange: (h) => this.opts.onPetStrokeHudChange?.(h),
    });
    const cfg = this.map.wildPets;
    if (!cfg) return;
    const net = this.opts.wildPets;
    const fieldId = this.map.id;
    this.wildPetCtrl = new WildPetController({
      ...hooks,
      fieldId,
      cfg,
      net: net
        ? {
            selfId: net.selfId,
            sendHold: (petId) => net.sendHold(fieldId, petId),
            sendRelease: () => net.sendRelease(fieldId),
            sendTame: (petId) => net.sendTame(fieldId, petId),
          }
        : null,
      onThisFloor: (x, z) => this.onThisFloor(x, z),
      isHomeZone: wildPetHomeZoneTest(this.map),
      self: () => ({ x: this.selfActor.x, z: this.selfActor.z }),
      walkTo: (x, z) => this.walkTo(x, z),
      halt: () => this.halt(),
      face: (x) => this.faceTo(x),
      focusCamera: (focus) => this.setCameraFocus(focus),
      hasPet: () => (this.latestProfile.pets?.length ?? 0) >= MAX_OWNED_PETS,
      mayTame: () => this.opts.mayTamePet?.() ?? true,
      onNotice: (t) => this.opts.onFieldNotice?.(t),
      onHudChange: (h) => this.opts.onWildPetHudChange?.(h),
      onDemoTamed: (species, color) => this.opts.onDemoPetTamed?.({ species, color }),
    });
    // What the server told while this scene was being built, in order.
    for (const ev of net?.takePending(fieldId) ?? []) this.applyWildPetEvent(ev);
  }

  private faceTo(x: number) {
    const self = this.selfActor;
    if (Math.abs(x - self.x) > 0.05) self.facing = x > self.x ? 1 : -1;
    this.emitMoveSync(false);
  }

  /** The node our pet stands by: the one we gather, or for a genius the one we are about to. */
  private petAssist(): PetOwner['assist'] {
    const { x, z } = this.selfActor;
    const helping = this.mineCtrl?.getPetAssistTarget();
    if (helping) return helping;
    if (!this.clickTarget) this.clickedNode = null;
    if (this.latestProfile.pets?.[0]?.temperament !== 'genius' || this.petStrokeCtrl?.isActive()) return null;
    const at = this.petFollowerCtrl?.positions().find((p) => p.ownerId === this.selfActor.id)?.ahead ?? null;
    const ahead = this.mineCtrl?.getPetAheadTarget(x, z, this.clickedNode, at);
    return ahead ? { ...ahead, ahead: true } : null;
  }

  /** Who stands here with which pet, for the followers. */
  private updatePets(dt: number) {
    const ctrl = this.petFollowerCtrl;
    if (!ctrl) return;
    const self = this.selfActor;
    const mine = this.latestProfile.pets?.[0];
    this.petStrokeCtrl?.update(mine?.id ?? null);
    if (this.opts.onDemoPetWalk) {
      const was = this.lastPetWalk;
      this.lastPetWalk = { x: self.x, z: self.z };
      const metres = was ? Math.hypot(self.x - was.x, self.z - was.z) : 0;
      // A floor passage or a correction is not walking.
      if (metres > 0 && metres < 1.5) this.opts.onDemoPetWalk(metres);
    }
    const people: { id: string; x: number; z: number }[] = [];
    const owners: PetOwner[] = [{
      id: self.id, x: self.x, z: self.z, visible: self.mesh.visible && this.onThisFloor(self.x, self.z),
      pet: activePetOf(this.latestProfile.pets ?? [], Date.now()), emote: self.emote, self: true,
      // Gathering help: only in the mine and the lumber yard (the fields with nodes), only while we gather one.
      assist: this.petAssist(),
      strokeReady: !!mine && petStrokeWaitMs(mine, Date.now()) === 0 && !this.petStrokeCtrl?.isBusy(),
      stroking: this.petStrokeCtrl?.isActive() === true,
    }];
    for (const actor of this.actors.values()) {
      if (actor === self || actor.isNpc) continue;
      if (actor.visible && this.onThisFloor(actor.x, actor.z)) people.push({ id: actor.id, x: actor.x, z: actor.z });
      const pet = this.actorSnapshots.get(actor.id)?.pet;
      if (!pet) continue;
      owners.push({ id: actor.id, x: actor.x, z: actor.z, visible: actor.visible && this.onThisFloor(actor.x, actor.z), pet, emote: actor.emote, self: false });
    }
    people.push({ id: self.id, x: self.x, z: self.z });
    ctrl.update(dt, owners, people);
  }

  /** Animals, troughs and sacks. The sack heaps are props of the map; the troughs are built here in 3D and the ranch fills them. */
  private async buildRanch() {
    const host = this.opts.ranch;
    if (!host || !this.overlayEl) return;
    const load = async <K extends string>(keys: readonly K[], src: (k: K) => string) =>
      Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await this.loadTexture(src(k), false)] as const))) as Record<K, THREE.Texture | null>;
    const [sheets, babySheets, sacks, pieceTextures] = await Promise.all([
      load(RANCH_SPECIES_IDS, (s) => animalSheet(s)),
      load(RANCH_SPECIES_IDS, (s) => animalSheet(s, 'baby')),
      load(RANCH_FEED_IDS, sackPicture),
      load(TROUGH_PIECE_IDS, (id) => TROUGH_PIECE_FILES[id]),
    ]);
    if (this.destroyed || !this.overlayEl) return;
    const troughs: Partial<Record<RanchFeedId, RanchTrough>> = {};
    const piles: Partial<Record<RanchFeedId, THREE.Mesh>> = {};
    const lightPatch = (mat: THREE.MeshBasicMaterial, o?: PatchOptions) => this.floors?.patch(mat, o) ?? mat;
    for (const f of RANCH_FEED_IDS) {
      const trough = buildRanchTrough(f, { lightPatch, pieceTextures });
      const { x, z } = RANCH_AREA.troughs[f];
      trough.group.position.set(x, getFieldGroundY(this.map, x, z), z);
      this.scene.add(trough.group);
      troughs[f] = trough;
      const pile = this.props.find((p) => p.def.tex === sackPicture(f));
      if (pile) piles[f] = pile.mesh;
    }
    this.floors?.markMaterialsDirty();
    const { dairy } = RANCH_AREA;
    const cans = this.props.find((p) => Math.hypot(p.def.x - dairy.x, p.def.z - dairy.z) < 0.5);
    this.ranchCtrl = new RanchController({
      scene: this.scene, overlayEl: this.overlayEl, unitPlane: this.unitPlane, shadows: this.preset.shadows ? this.shadows : null,
      sheets, babySheets, sacks, troughs, piles, host, dairy: cans?.mesh ?? null,
      ground: (x, z) => getFieldGroundSample(this.map, x, z),
      person: (id) => {
        const a = this.actors.get(id);
        return a?.visible ? { x: a.x, z: a.z, groundY: a.groundY, facing: a.facing, height: a.charHeight } : null;
      },
      walkTo: (x, z) => this.walkTo(x, z),
      halt: () => this.halt(),
      face: (x) => {
        const self = this.selfActor;
        if (Math.abs(x - self.x) > 0.05) self.facing = x > self.x ? 1 : -1;
        this.emitMoveSync(false);
      },
      onNotice: (t) => this.opts.onFieldNotice?.(t),
      onNewMaterial: () => this.floors?.markMaterialsDirty(),
      unlit: (mat) => { this.floors?.patch(mat, { unlit: true }); },
      openKeeper: () => this.runTownAction('ranch'),
      focusCamera: (focus) => this.setCameraFocus(focus),
    });
  }

  /** Stops walking and gets up, for something done standing still. */
  private halt() {
    const self = this.selfActor;
    if (self.emote === 'sit') {
      this.setEmote(self, null);
      this.opts.onEmoteClear?.();
    }
    this.clickTarget = null;
    this.keys.clear();
    this.runInput.reset();
    if (!self.moving) return;
    self.moving = false;
    this.emitMoveSync(false);
  }

  private handleKeyUp(e: KeyboardEvent) {
    if (e.code === 'KeyZ') this.fishingCtrl?.setReelHeld(false);
    this.keys.delete(e.code);
    this.runInput.onKeyUp(e.code);
    this.heldThrough.delete(e.code);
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
    if (this.inputPaused || this.camFocus || e.target !== this.renderer.domElement) return;
    // Reeling in a big fish: pressing the screen holds the bar up instead of walking or clicking.
    if (this.fishingCtrl?.isReeling()) {
      this.fishingCtrl.setReelHeld(true, 'pointer');
      return;
    }
    // Pressing the screen to hook a biting fish: if that starts the reel, the press is already held.
    if (this.fishingCtrl?.isBiting() && (e.pointerType !== 'mouse' || e.button === 0)) {
      this.triggerFishingAction();
      if (this.fishingCtrl.isReeling()) this.fishingCtrl.setReelHeld(true, 'pointer');
      return; // The press is used up; it must not also walk or cast on release.
    }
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
    this.fishingCtrl?.setReelHeld(false, 'pointer');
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
      if (this.inputPaused || this.destroyed || this.camFocus) return;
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
    const wild = this.pickWildPet();
    this.wildPetCtrl?.setHover(wild);
    this.renderer.domElement.style.cursor = wild || this.pickOwnPet() || this.pickVisibleHit() || this.pickMineNode() || this.pickFarmTile() || this.pickRanch() ? CURSORS.pointer : CURSORS.default;
  }

  /** Farm tile under the pointer, unless a closer prop/NPC/player blocks it. */
  private pickFarmTile() {
    const ctrl = this.farmCtrl;
    if (!ctrl) return null;
    const hit = ctrl.pick(this.raycaster);
    if (!hit || (this.floors && this.floors.index !== 0)) return null; // Plots are on the first floor.
    const front = this.pickVisibleHitEntry();
    return Math.min(front?.distance ?? Infinity, this.wallDistance()) < hit.distance ? null : hit;
  }

  /** Wild pet under the pointer, unless something closer blocks it. */
  private pickWildPet(): string | null {
    const hit = this.wildPetCtrl?.pick(this.raycaster);
    if (!hit) return null;
    const front = this.pickVisibleHitEntry();
    return Math.min(front?.distance ?? Infinity, this.wallDistance()) < hit.distance ? null : hit.petId;
  }

  /** Animal, trough or sack heap under the pointer, unless something closer blocks it. */
  private pickRanch() {
    const hit = this.ranchCtrl?.pick(this.raycaster);
    if (!hit) return null;
    const front = this.pickVisibleHitEntry();
    return Math.min(front?.distance ?? Infinity, this.wallDistance()) < hit.distance ? null : hit;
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
    this.fishingCtrl?.setReelHeld(false, 'pointer');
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
    const own = this.latestProfile.pets?.[0];
    if (own && this.pickOwnPet()) {
      // Also what we were walking up to: it would start, or pull us away, in the middle of the stroking.
      this.wildPetCtrl?.cancel();
      this.ranchCtrl?.cancel();
      this.petStrokeCtrl?.start(own);
      return;
    }
    if (this.wildPetCtrl) {
      const petId = this.pickWildPet();
      if (petId) {
        // Logging stops only when the taming really starts (or the walk to it); a refused click changes nothing.
        if (this.fishingCtrl?.isActive() || this.ranchCtrl?.isWorking()) return;
        this.wildPetCtrl.want(petId, () => {
          this.mineCtrl?.cancelMining();
          this.ranchCtrl?.cancel();
        });
        return;
      }
      this.wildPetCtrl.cancel();
    }
    if (this.farmCtrl) {
      if (target?.kind === 'prop' && this.farmWell && target.id === this.farmWell.propId) {
        this.farmCtrl.closePanel();
        this.farmCtrl.wantWell();
        // The well is solid: walk to the spot in front of it.
        this.walkTo(this.farmWell.x, this.farmWell.z + 2);
        return;
      }
      const tile = this.pickFarmTile();
      if (tile) {
        const stand = this.farmCtrl.select(tile.plotIndex, tile.tileIndex);
        this.walkTo(stand.x, stand.z);
        return;
      }
      if (!target) this.farmCtrl.closePanel();
    }
    if (this.ranchCtrl) {
      const hit = this.pickRanch();
      if (hit) return this.ranchCtrl.want(hit.deed);
      this.ranchCtrl.cancel();
      if (target?.action === 'ranch') return this.ranchCtrl.want({ kind: 'keeper' });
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
          this.clickedNode = nodeId;
        }
        return;
      }
      this.clickedNode = null;
      this.mineCtrl.cancelMining();
    }
    if (target) {
      if (target.destination) {
        this.enterGate(target.destination);
        return;
      }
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
      const boarding=this.floors?.pickBoat(this.raycaster);
      if(boarding){
        this.fishingCtrl.cancel();
        this.walkTo(boarding.x,boarding.z);
        return;
      }
      // Water hidden behind walls, banks or decks falls through to walking.
      const water = this.fishingCtrl.pickWater(this.raycaster, this.wallDistance(true));
      if (water) {
        this.clickTarget = null;
        this.fishingCtrl.handleLakeClick(this.selfActor.x, this.selfActor.z, water);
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
    if (this.camFocus) return;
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
    if (!this.preset.everyFrame && !this.wiped && nowMs - this.lastTimeMs < FAST_FRAME_MS) return;
    this.wiped = false;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;
    try {
      this.update(dt);
      this.scene.updateMatrixWorld();
      this.floors?.drawMirrors(this.camera);
      this.fountain?.reflect(this.camera);
      this.renderer.render(this.scene, this.camera);
      markFrame();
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
    this.farmCtrl?.update(dt, this.selfActor);
    this.ranchCtrl?.update(dt, this.selfActor);
    this.wildPetCtrl?.update(dt);
    this.updatePets(dt);
    this.fieldTime += dt;
    const { x, z } = this.selfActor;
    const player = { x, y: getFieldGroundY(this.map, x, z), z };
    this.floors?.update(this.fieldTime, player, this.dayLook);
    this.town?.update(this.fieldTime, player, this.dayLook);
    if (this.town) {
      this.fountain?.update(this.fieldTime, this.dayLook.shadow);
      const gate = plazaGateAt(x,z);
      if (!gate) this.insideGate = false;
      else if (!this.insideGate && !this.inputPaused) {
        this.insideGate = true;
        this.enterGate(gate.destination);
      }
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
    let hour = this.manualLighting === 'auto' ? gameHour() : LIGHTING_HOURS[this.manualLighting];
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
        hour = sunsetHour(p * 0.45);
      } else if (this.sunsetElapsed < 6.2) {
        const p = (this.sunsetElapsed - 3.0) / 3.2;
        if (this.handGroup) this.handGroup.position.set(sunPos.x, sunPos.y + 1 - p * 16, sunPos.z + 1);
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y - p * 16, sunPos.z);
        hour = sunsetHour(0.45 + p * 0.55);
      } else if (this.sunsetElapsed < 9.5) {
        if (this.handGroup) this.handGroup.visible = false;
        hour = sunsetHour(0.95);
      } else if (this.sunsetElapsed < 11.5) {
        const p = (this.sunsetElapsed - 9.5) / 2.0;
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y - 16 + p * 16, sunPos.z);
        hour = sunsetHour(0.95 * (1 - p));
      } else {
        this.sunsetActive = false;
        if (this.handGroup) this.handGroup.visible = false;
        if (this.sunMesh) this.sunMesh.position.set(sunPos.x, sunPos.y, sunPos.z);
        this.opts.onSunsetStateChange(false);
      }
    } else {
      if (this.handGroup) this.handGroup.visible = false;
      if (this.sunMesh) {
        // The sun goes behind the mountains at dusk; the moon takes its place for the night.
        const way = sunWay(hour) ?? moonWay(hour) ?? 0;
        const low = Math.max(0, 1 - Math.min(way, 1 - way) * (sunWay(hour) === null ? 6 : 9));
        this.sunMesh.position.set(sunPos.x, sunPos.y - 20 * low, sunPos.z);
      }
    }
    if (this.sunMesh) (this.sunMesh.material as THREE.MeshBasicMaterial).color.setHex(sunWay(hour) === null ? 0xdfe6f7 : 0xfff3c4);

    this.dayLook.set(hour);
    const mood = this.floors?.mood ?? lighting.day;
    const look = this.floors?.hourOf(this.dayLook) ?? this.dayLook;
    this.skyColor.set(mood.sky);
    this.fog.color.set(mood.fog);
    look.paint(this.skyColor, this.fog.color);
    this.scene.background = this.skyColor;
    this.shadows.setStrength(look.shadow);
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

    const walkSpeed = this.map.walkSpeed;
    let speed = walkSpeed;
    if (dx !== 0 || dz !== 0) {
      if (this.runInput.syncVelocity(dx, dz)) speed = getFieldMaxMoveSpeed(this.map);
      this.clickTarget = null;
      self.emote = null;
      const len = Math.hypot(dx, dz);
      const step = stepFieldMove(this.map, self.x, self.z, (dx / len) * speed * dt, (dz / len) * speed * dt);
      self.x = step.x;
      self.z = step.z;
      if (dx !== 0) self.facing = dx > 0 ? 1 : -1;
      self.moving = true;
    } else if (this.clickTarget) {
      this.runInput.stopRunning();
      const tx = this.clickTarget.x - self.x;
      const tz = this.clickTarget.z - self.z;
      const dist = Math.hypot(tx, tz);
      if (dist < 0.02 && !this.route.length) {
        this.clickTarget = null;
        self.moving = false;
      } else {
        const path = [this.clickTarget, ...this.route];
        const step = followRoute(this.map, self, path, speed * dt);
        this.clickTarget = path[0] ?? null;
        this.route = path.slice(1);
        self.x = step.x;
        self.z = step.z;
        if (Math.abs(tx) > 0.02) self.facing = tx >= 0 ? 1 : -1;
        self.moving = true;
        self.emote = null;
        if (step.stuck && dt > 0) {
          if (this.replans < 2) this.walkTo(this.walkGoal.x, this.walkGoal.z, this.replans + 1);
          else {
            this.clickTarget = null;
            self.moving = false;
          }
        }
      }
    } else {
      this.runInput.stopRunning();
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

      const isSelfRunning = actor === this.selfActor && actor.moving && this.runInput.isRunning();
      actor.animTimer += dt * (actor.moving ? (isSelfRunning ? 12.5 : actor.isCustomSprite ? 7.5 : 8) : 2.6);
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
          if (actor.shadow) actor.shadow.material = this.shadows.material(tex);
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

      const breath = actor.isCustomSprite && !actor.moving ? Math.sin(actor.animTimer * 1.4) * 0.018 : 0;
      actor.mesh.scale.set(
        actor.facing * actor.charWidth * (1 - breath * 0.45),
        actor.charHeight * (1 + breath),
        1,
      );
      const g = getFieldGroundSample(this.map, actor.x, actor.z);
      actor.groundY = g.y;
      actor.mesh.position.set(actor.x, g.y - (g.onRamp ? 0.05 : 0), actor.z);
      if (actor === this.selfActor) {
        const leanGoal = isSelfRunning ? -actor.facing * 0.065 : 0;
        this.runLean += (leanGoal - this.runLean) * Math.min(1, dt * 12);
        actor.mesh.rotation.z = Math.abs(this.runLean) < 0.0005 ? 0 : this.runLean;
        if (isSelfRunning && !this.runDust) this.runDust = new RunDust(this.scene);
        this.runDust?.update(dt, isSelfRunning, actor.x, g.y, actor.z, actor.facing);
      }
      if (actor.heartFx) {
        actor.heartFx.group.visible = actor.visible;
        actor.heartFx.group.position.set(actor.x, g.y + actor.charHeight * 0.56, actor.z);
        actor.heartFx.update(dt, actor.emote === 'heart' && !actor.moving && actor.visible);
      }
      if (actor.shadow) this.shadows.place(actor.shadow, actor.mesh.scale.x, actor.mesh.scale.y, actor.x, actor.z, g);
    }
  }

  private updateCamera(dt: number) {
    if (!this.selfActor) return;
    const t = dt >= 1 ? 1 : 1 - Math.exp(-this.map.camera.followRate * dt);
    // A focus holds the camera on its point; the player's own zoom and angle are kept for when it lets go.
    const focus = this.camFocus;
    const goal = focus ?? this.selfActor;
    this.camTargetX += (goal.x - this.camTargetX) * t;
    this.camTargetY += (getFieldGroundY(this.map, goal.x, goal.z) - this.camTargetY) * t;
    this.camTargetZ += (goal.z - this.camTargetZ) * t;

    // Smooth only distance and derive pitch/lookY strictly from it so the pivot transition never lags or flattens.
    const zt = dt >= 1 ? 1 : 1 - Math.exp(-12 * dt);
    this.camDist += ((focus ? focus.dist : this.camTargetDist) - this.camDist) * zt;
    if (!focus) {
      this.camAngleOverride = resolveFieldCameraAngleOverride(
        this.map.camera,
        this.camDist,
        this.camAngleOverride,
      );
    }
    const pose = evaluateFieldCameraPose(this.map.camera, this.camDist);
    const targetBlend = focus ? 0
      : this.camAngleOverride === 'far' ? 1 : this.camAngleOverride === 'close' ? 0 : pose.blend;
    const at = dt >= 1 ? 1 : 1 - Math.exp(-10 * dt);
    this.camAngleBlend += (targetBlend - this.camAngleBlend) * at;
    const cam = this.map.camera;
    this.camPitchDeg = cam.closePitchDeg + (cam.pitchDeg - cam.closePitchDeg) * this.camAngleBlend;
    this.camLookY = cam.lookYClose + (cam.lookYFar - cam.lookYClose) * this.camAngleBlend;

    const pitch = (this.camPitchDeg * Math.PI) / 180;
    const camY = this.camTargetY + this.camLookY + Math.sin(pitch) * this.camDist;
    const camZ = Math.cos(pitch) * this.camDist;
    this.camera.position.set(this.camTargetX, camY, this.camTargetZ + camZ);
    this.camera.lookAt(this.camTargetX, this.camTargetY + this.camLookY, this.camTargetZ);
    this.camera.updateMatrixWorld();
  }

  private updateOcclusion() {
    if (!this.selfActor) return;
    const px = this.selfActor.x;
    const pz = this.selfActor.z;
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
    const cssW = this.lastResize.w || 1;
    const cssH = this.lastResize.h || 1;
    this.mineCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.fishingCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.farmCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.ranchCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.wildPetCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.petFollowerCtrl?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH);
    this.floors?.projectOverlay((x, y, z, w, h) => this.projectPoint(x, y, z, w, h), cssW, cssH, this.selfActor);

    for (const actor of this.actors.values()) {
      if (!actor.visible) {
        if (actor.nameVis !== false) {
          actor.nameVis = false;
          actor.nameEl.style.visibility = 'hidden';
        }
        if (actor.bubbleVis !== false) {
          actor.bubbleVis = false;
          actor.bubbleEl.style.visibility = 'hidden';
        }
        if (actor.markEl) placeFightingMark(actor.markEl, null, 0);
        continue;
      }
      const groundY = this.floors ? actor.groundY : 0;
      const foot = this.projectPoint(actor.x, groundY - 0.05, actor.z, cssW, cssH);
      const nameVis = Boolean(foot);
      if (actor.nameVis !== nameVis) {
        actor.nameVis = nameVis;
        actor.nameEl.style.visibility = nameVis ? 'visible' : 'hidden';
      }
      if (foot) {
        const tx = `translate3d(${foot.sx.toFixed(1)}px, ${(foot.sy + 4).toFixed(1)}px, 0) translate(-50%, 0)`;
        const z = String(Math.round((1 - foot.depth) * 1000));
        if (actor.nameTx !== tx) {
          actor.nameTx = tx;
          actor.nameEl.style.transform = tx;
        }
        if (actor.nameZ !== z) {
          actor.nameZ = z;
          actor.nameEl.style.zIndex = z;
        }
      }

      if (!actor.markEl && actor.bubbleTimer <= 0) continue;
      const headY = actor.emote === 'sit' && actor.isCustomSprite ? actor.charHeight * 0.68 : actor.charHeight + 0.28;
      const head = this.projectPoint(actor.x, groundY + headY, actor.z, cssW, cssH);
      if (actor.markEl) placeFightingMark(actor.markEl, head && { x: head.sx, y: head.sy }, head ? Math.round((1 - head.depth) * 1000) + 1100 : 0);
      if (actor.bubbleTimer > 0) {
        const bVis = Boolean(head);
        if (actor.bubbleVis !== bVis) {
          actor.bubbleVis = bVis;
          actor.bubbleEl.style.visibility = bVis ? 'visible' : 'hidden';
        }
        if (head) {
          const tx = `translate3d(${head.sx.toFixed(1)}px, ${(head.sy - (actor.markEl ? FIGHTING_MARK_PX : 0)).toFixed(1)}px, 0) translate(-50%, -100%)`;
          const z = String(Math.round((1 - head.depth) * 1000) + 1200);
          if (actor.bubbleTx !== tx) {
            actor.bubbleTx = tx;
            actor.bubbleEl.style.transform = tx;
          }
          if (actor.bubbleZ !== z) {
            actor.bubbleZ = z;
            actor.bubbleEl.style.zIndex = z;
          }
        }
      }
    }

    for (const p of this.props) {
      if (!p.labelEl) continue;
      const top = this.projectPoint(p.def.x, p.mesh.position.y + (p.def.labelHeight ?? p.def.height + 0.35), p.def.z, cssW, cssH);
      const vis = Boolean(top);
      if (p.labelVis !== vis) {
        p.labelVis = vis;
        p.labelEl.style.visibility = vis ? 'visible' : 'hidden';
      }
      if (top) {
        const tx = `translate3d(${top.sx.toFixed(1)}px, ${top.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        const z = String(Math.round((1 - top.depth) * 1000) + 500);
        if (p.labelTx !== tx) {
          p.labelTx = tx;
          p.labelEl.style.transform = tx;
        }
        if (p.labelZ !== z) {
          p.labelZ = z;
          p.labelEl.style.zIndex = z;
        }
      }
    }
  }

  public getMinimap(): MinimapView | null {
    const self = this.selfActor;
    if (!self || this.destroyed) return null;
    const floor = this.floors?.index ?? 0;
    if (!this.minimapBase || this.minimapFloor !== floor) {
      this.minimapBase = fieldMinimapBase(this.map, floor);
      this.minimapFloor = floor;
    }
    const spots: MinimapSpot[] = [];
    const add = (mark: MinimapSpot['mark'], list: Iterable<{ x: number; z: number }>) => {
      for (const { x, z } of list) if (this.onThisFloor(x, z)) spots.push({ x, z, mark });
    };
    add('plot', this.farmCtrl?.ownPlots() ?? this.ranchCtrl?.ownSpots() ?? []);
    add('resource', this.mineCtrl?.spots() ?? []);
    for (const actor of this.actors.values()) if (actor !== self && actor.visible) add(actor.isNpc ? 'npc' : 'player', [actor]);
    return { base: this.minimapBase, self, spots };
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
      camAngleOverride: this.camAngleOverride,
    };
  }

  private disposeResources() {
    if (this.disposed) return;
    this.disposed = true;
    this.runDust?.dispose();
    this.runDust = null;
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
    this.shadows?.dispose();
    this.floors?.dispose();
    this.gardens?.dispose();
    this.fountain?.dispose();
    this.town?.dispose();
    this.floors = null;
    this.interactiveMeshes = [];
    this.hitTargets.clear();
    for (const g of this.ownedGeometries) g.dispose();
    this.ownedGeometries = [];
    for (const m of this.ownedMaterials) m.dispose();
    this.ownedMaterials = [];
    for (const t of this.ownedTextures) t.dispose();
    this.ownedTextures = [];
    this.terrainSolidMeshes = [];
    this.walkableMeshes = [];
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
    this.ranchCtrl?.dispose();
    this.ranchCtrl = null;
    this.wildPetCtrl?.dispose();
    this.wildPetCtrl = null;
    this.petStrokeCtrl?.cancel();
    this.petStrokeCtrl = null;
    this.petFollowerCtrl?.dispose();
    this.petFollowerCtrl = null;
    this.disposeResources();
  }
}
