/**
 * Self-contained mining subsystem for 2.5D fields that define `map.mining`.
 * Owned by Field25DScene: it only borrows the shared unit plane / shadow geometry and the overlay element,
 * and disposes everything it creates itself. All timers use the wall clock (performance.now) so
 * background-tab throttling or long frames never desync swings/respawns.
 */
import * as THREE from 'three';
import {
  GATHER_NODES,
  LIFE_SKILLS,
  applyOreNodeHit,
  GATHER_TIMING_MULT,
  PET_GATHER_DAMAGE,
  gatherPowerForLifeLevel,
  gatherTimingZone,
  judgeGatherTiming,
  rollGatherTargetCenter,
  getFieldGroundSample,
  getFieldGroundY,
  isFieldSegmentClear,
  rollGatherNodeDrops,
  spawnRandomGatherNodesWorld,
  type FieldMapDef,
  type FieldMiningConfig,
  type GatherActivity,
  type GatherNodeState,
  type GatherNodeTier,
  type GatherTimingGrade,
  type LifeMaterialId,
  type MineDropItem,
} from '@moratorium/shared';
import { audioManager } from './audioManager';
import type { FieldShadows } from './fieldShadows';
import { pictureUrl } from './pictures';
import { MIRROR_LAYER } from './planarMirror';
import {
  createAxeArcTexture,
  createLoggingTreeTextures,
  createMineDropTextures,
  createOreVeinTextures,
  createPickaxeArcTexture,
} from './mineVisuals';

export interface MiningHudNode {
  id: string;
  name: string;
  tier: GatherNodeTier;
  hp: number;
  maxHp: number;
}

export interface MiningHudSnapshot {
  activity: GatherActivity;
  nearbyNode: MiningHudNode | null;
  activeNode: (MiningHudNode & { progressPct: number }) | null;
  activeCount: number;
  maxCount: number;
  recentDrop: { id: string; text: string; color: string } | null;
}

export interface MineLootReward {
  kind: 'life_material' | 'enhance_stone';
  materialId?: LifeMaterialId;
  name: string;
  color: string;
  amount: number;
}

export interface MineControllerOptions {
  /** A drawn node sprite arrived; the scene reads its see-through parts for picking. */
  onNodeSprite?: (tex: THREE.Texture) => void;
  onNewMaterial?: () => void;
  scene: THREE.Scene;
  unitPlane: THREE.PlaneGeometry;
  shadowGeo: THREE.CircleGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  shadows: FieldShadows;
  shadowsEnabled?: boolean;
  overlayEl: HTMLElement;
  map: FieldMapDef;
  cfg: FieldMiningConfig;
  initialLifeLevel: number;
  onHudChange?: (snapshot: MiningHudSnapshot) => void;
  /** Called once, the moment a vein breaks (loot is committed then, not on pickup). */
  onLootCollected?: (reward: MineLootReward) => { credited: number; capped: boolean } | void;
  onExpGain?: (exp: number, sourceName: string) => void;
  onNotice?: (text: string) => void;
  /**
   * Online play: the server owns nodes, damage and loot. The controller shows what the server tells it
   * (applyServer*) and only reports its own timing hits through `onServerHit`.
   */
  onlineMode?: boolean;
  beginSwing?: (nodeId: string, first: boolean, show: (center: number) => void) => void;
  onServerHit?: (nodeId: string, tapped: boolean) => void;
  /** Demo: damage of our pet's headbutt. */
  petDamage?: () => number;
  /** Online: our pet's headbutt landed on the node we gather; the server decides its damage. */
  onServerPetHit?: (nodeId: string) => void;
  /** Online: someone else's pet headbutted node `nodeId` at (x, z), so their pet can be drawn doing it. */
  onPetAssistObserved?: (playerId: string, nodeId: string, xWorld: number, zWorld: number) => void;
  /** Online: the server broke this node; anything still acting on it (other players' pets) stops. */
  onNodeBroken?: (nodeId: string) => void;
  /** This player's character id; their own hits are told apart from others'. */
  selfId?: string;
}

/** A genius pet runs ahead to a node this close to its owner, and stays with it until they are this far off (metres). */
const PET_AHEAD_M = 4;
const PET_AHEAD_LEAVE_M = 5.2;

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

const MAX_PARTICLES = 48;
const MAX_ACTIVE_DROPS = 32;
const MAX_FLOATERS = 12;
const DROP_SIZE = 0.62;
const DROP_GROUND_Y = DROP_SIZE / 2;
const GRAVITY = -14.5;
const RESTITUTION = 0.42;
const FRICTION = 0.48;
const MAGNET_DELAY_SEC = 0.65;
const COLLECT_DIST = 0.55;
const TOAST_TTL_MS = 2400;
const FLOATER_TTL_SEC = 0.65;
const SHAKE_SEC = 0.16;
const FLASH_SEC = 0.1;
const ARC_SEC = 0.18;
/** A pet's headbutt: a lighter shake and fewer chips than a swing, and its own colour. */
const PET_SHAKE_SEC = 0.1;
const PET_HIT_COLOR = '#FFB87A';

interface NodeVis {
  state: GatherNodeState;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh | null;
  rootEl: HTMLDivElement;
  nameEl: HTMLDivElement;
  barFill: HTMLSpanElement;
  badgeEl: HTMLDivElement;
  shakeT: number;
  flashT: number;
  badgeText: string;
}

interface DropVis {
  reward: MineLootReward;
  textureKey: LifeMaterialId | 'enhance_stone';
  mesh: THREE.Mesh;
  shadow: THREE.Mesh | null;
  tagEl: HTMLDivElement;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number;
  magnetSpeed: number;
  collected: boolean;
  /** What the owner actually credited at vein break; only used for the pickup toast. */
  result: { credited: number; capped: boolean };
}

interface Particle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  vx: number; vy: number; vz: number;
  size: number;
}

interface Floater {
  el: HTMLDivElement;
  x: number; y: number; z: number;
  age: number;
}

interface MiningSession {
  nodeId: string;
  swingIntervalMs: number;
  startedAtMs: number;
  /** The timing bar sweeps from this moment (cursor 0) over `windowMs` (cursor 1). */
  cycleStartMs: number;
  windowMs: number;
  /** Where the good/perfect zone sits on this cycle's bar, 0..1. */
  targetCenter: number;
  /** One judgement per cycle; further input is ignored until the next cycle. */
  resolved: boolean;
  /** Cursor position (0..1) captured at judgement so the needle freezes where the player hit. */
  resolvedCursor: number | null;
  /** When the next cycle may start. */
  nextCycleAtMs: number;
  /** The player swung at least once; a pet only joins in after that (the server wants the owner's hit first). */
  swung: boolean;
}

/** Longest the cursor takes to cross the bar, and the share of the swing interval it uses. */
const TIMING_WINDOW_MAX_MS = 1150;
const TIMING_WINDOW_SHARE = 0.78;
/** After a late hit the next cycle waits this share of the interval, so two hits stay beyond the server's cooldown. */
const MIN_HIT_SPACING_SHARE = 0.68;
const GRADE_LABEL: Record<GatherTimingGrade, string> = { perfect: 'PERFECT!', good: 'GOOD', ok: 'OK' };
const GRADE_COLOR: Record<GatherTimingGrade, string> = { perfect: '#FFE08A', good: '#9BE3B0', ok: '#E8E4D8' };

interface TimingBar {
  root: HTMLDivElement;
  good: HTMLDivElement;
  perfect: HTMLDivElement;
  cursor: HTMLDivElement;
  zoneKey: string;
}

interface ArcFx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
}

interface FallingTreeVis {
  stumpMesh: THREE.Mesh;
  stumpMat: THREE.MeshBasicMaterial;
  topMesh: THREE.Mesh | null;
  topMat: THREE.MeshBasicMaterial | null;
  shadow: THREE.Mesh | null;
  baseX: number;
  dir: number;
  impacted: boolean;
  age: number;
  x: number;
  gy: number;
  z: number;
}

/** Drawn sprites. `stumpRatio` marks the trees, which also have a falling top and a stump. */
const NODE_SPRITES: Record<string, { base: string; aspect: number; stumpRatio?: number }> = {
  copper_vein: { base: './assets/maps/solaris_mine/vein_copper', aspect: 1.273 },
  salt_vein: { base: './assets/maps/solaris_mine/vein_salt', aspect: 177 / 154 },
  iron_vein: { base: './assets/maps/solaris_mine/vein_iron', aspect: 1.253 },
  quartz_vein: { base: './assets/maps/solaris_mine/vein_quartz', aspect: 1.184 },
  pine_tree: { base: './assets/maps/lumber/tree-pine', aspect: 153 / 256, stumpRatio: 26 / 256 },
  oak_tree: { base: './assets/maps/lumber/tree-oak', aspect: 253 / 256, stumpRatio: 26 / 256 },
  sunwood_tree: { base: './assets/maps/lumber/tree-sunwood', aspect: 210 / 256, stumpRatio: 26 / 256 },
};

/** The veins or trees of a field, with the parts of a felled tree. */
export const gatherPictures = (activity: GatherActivity = 'mining'): string[] =>
  Object.entries(NODE_SPRITES)
    .filter(([tier]) => GATHER_NODES[tier as GatherNodeState['tier']].activity === activity)
    .flatMap(([, { base, stumpRatio }]) => [`${base}.webp`, ...(stumpRatio ? [`${base}-top.webp`, `${base}-stump.webp`] : [])]);

const CREAK_SEC = 0.28;
const FALL_SEC = 0.55;
const TOP_LINGER_SEC = 1.4;
const TOP_FADE_SEC = 0.45;
const STUMP_LINGER_SEC = 3.8;
const STUMP_FADE_SEC = 0.5;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class MineFieldController {
  private readonly o: MineControllerOptions;
  private readonly cfg: FieldMiningConfig;
  private readonly activity: GatherActivity;
  private readonly veinTex: Record<string, THREE.CanvasTexture>;
  private readonly dropTex = createMineDropTextures();
  private readonly arcTex: THREE.CanvasTexture;
  private readonly dropMats = new Map<string, THREE.MeshBasicMaterial>();
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];

  private nodes = new Map<string, NodeVis>();
  private meshToId = new Map<THREE.Object3D, string>();
  private spriteTex = new Map<string, { full?: THREE.Texture; top?: THREE.Texture; stump?: THREE.Texture }>();
  private fallingTrees: FallingTreeVis[] = [];
  private drops: DropVis[] = [];
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private respawns: { readyAtMs: number }[] = [];
  private session: MiningSession | null = null;
  private bar: TimingBar | null = null;
  private readonly online: boolean;
  /** Where nodes broke lately, so the reward that follows knows where to drop its loot. */
  private brokenAt = new Map<string, { x: number; z: number; tier: GatherNodeTier }>();
  private arc: ArcFx | null = null;
  private ring: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private ringTargetId: string | null = null;

  private idSeq = 0;
  private lifeLevel: number;
  private lastSelf = { x: 0, z: 0 };
  private recentDrop: { id: string; text: string; color: string; untilMs: number } | null = null;
  private dropSeq = 0;
  private lastHudKey = '';
  private flushed = false;
  private disposed = false;
  private shadowsEnabled: boolean;
  private pulse = 0;

  constructor(opts: MineControllerOptions) {
    this.o = opts;
    this.shadowsEnabled = opts.shadowsEnabled ?? true;
    this.cfg = opts.cfg;
    this.online = opts.onlineMode === true;
    this.activity = opts.cfg.activity ?? 'mining';
    const isLogging = this.activity === 'logging';
    this.veinTex = isLogging ? createLoggingTreeTextures() : createOreVeinTextures();
    this.arcTex = isLogging ? createAxeArcTexture() : createPickaxeArcTexture();
    this.lifeLevel = opts.initialLifeLevel;
    this.loadSprites();

    const ringGeo = new THREE.RingGeometry(0.78, 1, 40);
    ringGeo.rotateX(-Math.PI / 2);
    this.ownedGeos.push(ringGeo);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    this.ownedMats.push(this.ringMat);
    this.ring = new THREE.Mesh(ringGeo, this.ringMat);
    this.ring.visible = false;
    this.ring.position.y = 0.03;
    opts.scene.add(this.ring);

    if (!this.online) {
      const initial = spawnRandomGatherNodesWorld(opts.map, this.cfg, [], this.cfg.maxNodes, {
        lifeLevel: opts.initialLifeLevel,
        nextId: () => `ore_c${++this.idSeq}`,
      });
      for (const state of initial) this.addNode(state);
      const shortfall = Math.max(0, this.cfg.maxNodes - initial.length);
      for (let i = 0; i < shortfall; i++) this.respawns.push({ readyAtMs: performance.now() + this.cfg.respawnRetrySec * 1000 });
    }
    this.emitHud(true);
  }

  // ───────────── Node lifecycle ─────────────

  private loadSprites() {
    const loader = new THREE.TextureLoader();
    const prep = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      return t;
    };
    for (const [tier, info] of Object.entries(NODE_SPRITES)) {
      if (GATHER_NODES[tier as GatherNodeState['tier']].activity !== this.activity) continue;
      const entry: { full?: THREE.Texture; top?: THREE.Texture; stump?: THREE.Texture } = {};
      this.spriteTex.set(tier, entry);
      const { base } = info;
      loader.load(pictureUrl(`${base}.webp`), (tex) => {
        if (this.disposed) { tex.dispose(); return; }
        entry.full = prep(tex);
        this.o.onNodeSprite?.(tex);
        for (const n of this.nodes.values()) {
          if (n.state.tier === tier) {
            n.mat.map = entry.full;
            n.mat.needsUpdate = true;
            if (n.shadow) n.shadow.material = this.o.shadows.material(entry.full);
          }
        }
      });
      if (!info.stumpRatio) continue;
      loader.load(pictureUrl(`${base}-top.webp`), (tex) => {
        if (this.disposed) { tex.dispose(); return; }
        entry.top = prep(tex);
      });
      loader.load(pictureUrl(`${base}-stump.webp`), (tex) => {
        if (this.disposed) { tex.dispose(); return; }
        entry.stump = prep(tex);
      });
    }
  }

  private addNode(state: GatherNodeState) {
    const height = GATHER_NODES[state.tier].heightWorld;
    const width = height * NODE_SPRITES[state.tier].aspect;
    const loadedFull = this.spriteTex.get(state.tier)?.full;
    const mat = new THREE.MeshBasicMaterial({
      map: loadedFull ?? this.veinTex[state.tier],
      alphaTest: 0.35,
      transparent: false,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    this.o.onNewMaterial?.();
    const gy = getFieldGroundY(this.o.map, state.xWorld, state.zWorld);
    const mesh = new THREE.Mesh(this.o.unitPlane, mat);
    mesh.scale.set(width, height, 1);
    mesh.position.set(state.xWorld, gy, state.zWorld);
    mesh.layers.enable(MIRROR_LAYER);
    this.o.scene.add(mesh);
    const shadow = this.shadowsEnabled
      ? this.o.shadows.cast(mat.map!, width, height, state.xWorld, state.zWorld, getFieldGroundSample(this.o.map, state.xWorld, state.zWorld))
      : null;

    const rootEl = document.createElement('div');
    rootEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:3px;';
    const badgeEl = document.createElement('div');
    badgeEl.style.cssText = 'display:none;padding:2px 8px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;';
    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;';
    nameEl.textContent = GATHER_NODES[state.tier].name;
    const track = document.createElement('div');
    track.className = 'ui-track';
    track.style.cssText = 'width:64px;height:6px;';
    const barFill = document.createElement('span');
    barFill.style.width = '100%';
    track.appendChild(barFill);
    rootEl.append(badgeEl, nameEl, track);
    this.o.overlayEl.appendChild(rootEl);

    const vis: NodeVis = { state, mesh, mat, shadow, rootEl, nameEl, barFill, badgeEl, shakeT: 0, flashT: 0, badgeText: '' };
    this.nodes.set(state.id, vis);
    this.meshToId.set(mesh, state.id);
  }

  private removeNode(vis: NodeVis) {
    this.o.scene.remove(vis.mesh);
    if (vis.shadow) this.o.scene.remove(vis.shadow);
    vis.mat.dispose();
    vis.rootEl.remove();
    this.meshToId.delete(vis.mesh);
    this.nodes.delete(vis.state.id);
    if (this.ringTargetId === vis.state.id) this.ringTargetId = null;
  }

  // ───────────── Public API ─────────────

  /** Where something can be gathered now. */
  spots(): { x: number; z: number }[] {
    return Array.from(this.nodes.values(), (n) => ({ x: n.state.xWorld, z: n.state.zWorld }));
  }

  getInteractiveMeshes(): THREE.Mesh[] {
    return Array.from(this.nodes.values(), (n) => n.mesh);
  }

  getNodeIdForMesh(obj: THREE.Object3D): string | null {
    return this.meshToId.get(obj) ?? null;
  }

  /** Active node textures (ore veins or trees), so the scene can register them for alpha-aware picking. */
  getVeinTextures(): THREE.Texture[] {
    return Object.values(this.veinTex);
  }

  isMining(): boolean {
    return this.session !== null;
  }

  getActiveNodePos(): { x: number; z: number } | null {
    const node = this.session ? this.nodes.get(this.session.nodeId) : null;
    return node ? { x: node.state.xWorld, z: node.state.zWorld } : null;
  }

  getNodePos(id: string): { x: number; z: number } | null {
    const node = this.nodes.get(id);
    return node ? { x: node.state.xWorld, z: node.state.zWorld } : null;
  }

  getActiveNodeId(): string | null {
    return this.session?.nodeId ?? null;
  }

  /** The node our pet may help with: the one we gather, once we swung at it. null otherwise. */
  getPetAssistTarget(): { nodeId: string; x: number; z: number } | null {
    const s = this.session;
    const node = s?.swung ? this.nodes.get(s.nodeId) : undefined;
    return s && node ? { nodeId: s.nodeId, x: node.state.xWorld, z: node.state.zWorld } : null;
  }

  /**
   * The node a genius pet runs ahead to before its owner swings: the one just started on, the one clicked and walked
   * to, or the nearest one close by. `current` (where the pet already is) is kept a little longer, so it does not
   * dart between two veins.
   */
  getPetAheadTarget(selfX: number, selfZ: number, clickedId: string | null, current: string | null): { nodeId: string; x: number; z: number } | null {
    const of = (n: NodeVis) => ({ nodeId: n.state.id, x: n.state.xWorld, z: n.state.zWorld });
    const chosen = this.nodes.get(this.session?.nodeId ?? clickedId ?? '');
    if (chosen) return of(chosen);
    if (this.session) return null;
    const { map } = this.o;
    const y = getFieldGroundY(map, selfX, selfZ);
    let best: NodeVis | null = null;
    let bestD = Infinity;
    for (const n of this.nodes.values()) {
      const d = Math.hypot(n.state.xWorld - selfX, n.state.zWorld - selfZ);
      if (d > (n.state.id === current ? PET_AHEAD_LEAVE_M : PET_AHEAD_M) || Math.abs(getFieldGroundY(map, n.state.xWorld, n.state.zWorld) - y) > 0.9) continue;
      if (n.state.id === current) return of(n);
      if (d < bestD) [best, bestD] = [n, d];
    }
    return best && of(best);
  }

  /**
   * Our pet's headbutt reached the node. Ignored unless it is the node we are gathering right now. Online the server
   * decides the damage (applyServerHit shows it); alone it is dealt here and may break the node.
   */
  applyPetAssistHit(nodeId: string): boolean {
    if (this.disposed) return false;
    const s = this.session;
    const node = s && s.nodeId === nodeId ? this.nodes.get(nodeId) : undefined;
    if (!s?.swung || !node) return false;
    const logging = this.activity === 'logging';
    this.petBumpFx(node, logging);
    if (this.online) {
      this.o.onServerPetHit?.(nodeId);
      return true;
    }
    const { next, dealt, broken } = applyOreNodeHit(node.state, this.o.petDamage?.() ?? PET_GATHER_DAMAGE);
    node.state = next;
    this.petDamageFloater(node, dealt);
    if (broken) this.breakLocally(node, performance.now(), this.lastSelf.x, logging);
    this.emitHud();
    return true;
  }

  private petBumpFx(node: NodeVis, logging: boolean) {
    audioManager.playPetBump();
    node.shakeT = Math.max(node.shakeT, PET_SHAKE_SEC);
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    this.burst(node.state.xWorld, gy + 0.45, node.state.zWorld, 3, logging ? 0xc49a6c : 0xd8d4c8);
  }

  private petDamageFloater(node: NodeVis, damage: number) {
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    this.spawnFloater(`♥ -${Math.round(damage)}`, node.state.xWorld - 0.35, gy + GATHER_NODES[node.state.tier].heightWorld * 0.6, node.state.zWorld, PET_HIT_COLOR);
  }

  getInteractRange(): number {
    return this.cfg.interactRangeWorld;
  }

  /** Close enough, and not up a ledge or behind a wall. */
  private canReach(selfX: number, selfZ: number, node: { xWorld: number; zWorld: number }): boolean {
    const { map } = this.o;
    if (Math.hypot(node.xWorld - selfX, node.zWorld - selfZ) > this.cfg.interactRangeWorld) return false;
    if (!map.layout) return true;
    if (Math.abs(getFieldGroundY(map, selfX, selfZ) - getFieldGroundY(map, node.xWorld, node.zWorld)) > 0.9) return false;
    const u = map.units;
    return isFieldSegmentClear(map, Math.round(selfX * u), Math.round(selfZ * u), Math.round(node.xWorld * u), Math.round(node.zWorld * u));
  }

  private nearestInRange(selfX: number, selfZ: number): NodeVis | null {
    let best: NodeVis | null = null;
    let bestD = this.cfg.interactRangeWorld;
    for (const n of this.nodes.values()) {
      const d = Math.hypot(n.state.xWorld - selfX, n.state.zWorld - selfZ);
      if (d <= bestD && this.canReach(selfX, selfZ, n.state)) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  tryStartMining(selfX: number, selfZ: number, lifeLevel: number, targetNodeId?: string): { started: boolean; faceX?: number } {
    this.lifeLevel = lifeLevel;
    this.lastSelf = { x: selfX, z: selfZ };
    let node: NodeVis | null = null;
    if (targetNodeId !== undefined) {
      // A clicked vein: only that vein counts (no fallback to a different one, no hint).
      const t = this.nodes.get(targetNodeId);
      if (!t || !this.canReach(selfX, selfZ, t.state)) return { started: false };
      node = t;
    } else {
      node = this.nearestInRange(selfX, selfZ);
    }
    if (!node) {
      this.o.onNotice?.(this.activity === 'logging' ? '나무 가까이에서 Z 키를 눌러 벌목하세요.' : '광맥 가까이에서 Z 키를 눌러 채굴하세요.');
      return { started: false };
    }
    const now = performance.now();
    const swingIntervalMs = GATHER_NODES[node.state.tier].swingIntervalSec * 1000;
    const firstAt = now + this.cfg.firstSwingDelaySec * 1000;
    this.session = {
      nodeId: node.state.id,
      swingIntervalMs,
      startedAtMs: now,
      cycleStartMs: firstAt,
      windowMs: Math.min(TIMING_WINDOW_MAX_MS, swingIntervalMs * TIMING_WINDOW_SHARE),
      targetCenter: rollGatherTargetCenter(),
      resolved: false,
      resolvedCursor: null,
      nextCycleAtMs: firstAt + swingIntervalMs,
      swung: false,
    };
    this.requestCenter(this.session, true);
    this.emitHud();
    return { started: true, faceX: node.state.xWorld };
  }

  private requestCenter(s: MiningSession, first: boolean) {
    if (!this.online) return;
    s.targetCenter = 0.5;
    this.o.beginSwing?.(s.nodeId, first, center => {
      if (this.session === s && !s.resolved) s.targetCenter = center;
    });
  }

  cancelMining() {
    if (!this.session) return;
    this.session = null;
    this.hideBar();
    this.emitHud();
  }

  /** Z, or a tap on the bar: judges the cursor where it stands. One judgement per cycle; the rest is ignored. */
  triggerTimingHit(): boolean {
    const s = this.session;
    if (!s || this.disposed) return false;
    const node = this.nodes.get(s.nodeId);
    const now = performance.now();
    if (!node || s.resolved || now < s.cycleStartMs) return false;
    this.resolveSwing(node, s, now, Math.min(1, Math.max(0, (now - s.cycleStartMs) / s.windowMs)));
    return true;
  }

  private resolveSwing(node: NodeVis, s: MiningSession, now: number, cursor01: number | null) {
    const { grade } = judgeGatherTiming(cursor01, s.targetCenter, this.lifeLevel);
    s.resolved = true;
    s.resolvedCursor = cursor01;
    s.nextCycleAtMs = Math.max(s.cycleStartMs + s.swingIntervalMs, now + s.swingIntervalMs * MIN_HIT_SPACING_SHARE);
    this.swing(node, now, this.lastSelf.x, this.lastSelf.z, grade);
  }

  /** Advances the bar: a new cycle when its time has come, and an automatic 'ok' when the cursor ran off the end. */
  private stepTiming(node: NodeVis, s: MiningSession, now: number) {
    if (s.resolved) {
      if (now < s.nextCycleAtMs) return;
      s.cycleStartMs = now;
      s.targetCenter = rollGatherTargetCenter();
      this.requestCenter(s, false);
      s.resolved = false;
      s.resolvedCursor = null;
      s.nextCycleAtMs = now + s.swingIntervalMs;
      return;
    }
    if (now >= s.cycleStartMs + s.windowMs) this.resolveSwing(node, s, now, null);
  }

  update(dt: number, selfX: number, selfZ: number, lifeLevel: number) {
    if (this.disposed) return;
    this.lifeLevel = lifeLevel;
    this.lastSelf = { x: selfX, z: selfZ };
    const now = performance.now();
    this.pulse += dt;

    // Mining session: range check every frame, then wall-clock swings.
    if (this.session) {
      const node = this.nodes.get(this.session.nodeId);
      if (!node || !this.canReach(selfX, selfZ, node.state)) {
        this.cancelMining();
      } else {
        this.stepTiming(node, this.session, now);
      }
    }

    this.updateNodeVisuals(dt, selfX, selfZ);
    this.updateFallingTrees(dt);
    this.updateParticles(dt);
    this.updateArc(dt);
    this.updateDrops(dt, selfX, selfZ);
    this.updateFloaters(dt);
    if (!this.online) this.updateRespawns(now, selfX, selfZ);
    if (this.recentDrop && now >= this.recentDrop.untilMs) this.recentDrop = null;
    this.emitHud();
  }

  // ───────────── Swing / break ─────────────

  private swing(node: NodeVis, now: number, selfX: number, selfZ: number, grade: GatherTimingGrade) {
    const session = this.session;
    if (!session) return;
    session.swung = true;
    const logging = this.activity === 'logging';
    if (this.online) {
      // The server decides damage and breaking; only the swing itself is shown and reported.
      this.playSwingFx(node, selfX, selfZ, logging);
      this.o.onServerHit?.(node.state.id, session.resolvedCursor !== null);
      this.emitHud();
      return;
    }
    const { next, dealt, broken } = applyOreNodeHit(node.state, gatherPowerForLifeLevel(this.lifeLevel) * GATHER_TIMING_MULT[grade]);
    node.state = next;
    this.playSwingFx(node, selfX, selfZ, logging);
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    this.spawnFloater(`${GRADE_LABEL[grade]} -${Math.round(dealt)}`, node.state.xWorld, gy + GATHER_NODES[node.state.tier].heightWorld + 0.2, node.state.zWorld, GRADE_COLOR[grade]);

    if (broken) {
      this.breakLocally(node, now, selfX, logging);
    }
    this.emitHud();
  }

  private playSwingFx(node: NodeVis, selfX: number, selfZ: number, logging: boolean) {
    if (logging) audioManager.playChopHit();
    else audioManager.playMineHit();
    node.shakeT = SHAKE_SEC;
    node.flashT = FLASH_SEC;
    this.spawnArc(selfX, selfZ, node);
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    this.burst(node.state.xWorld, gy + 0.9, node.state.zWorld, 7, logging ? 0xc49a6c : 0xd8d4c8);
  }

  /** Break effects shared by local play and a server-told break: sound, sparks, the falling tree, the node gone. */
  private breakFx(node: NodeVis, selfX: number, logging: boolean) {
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    if (logging) audioManager.playChopBreak();
    else audioManager.playMineBreak();
    this.burst(node.state.xWorld, gy + 0.9, node.state.zWorld, 14, logging ? 0x7fa85b : 0xffe08a);
    if (logging) this.spawnFallingTree(node.state, selfX, gy);
    if (this.session?.nodeId === node.state.id) {
      this.session = null;
      this.hideBar();
    }
    this.removeNode(node);
  }

  /** Loot and EXP of a finished node: rolled here when playing alone, told by the server online. */
  private grantReward(tier: GatherNodeTier, x: number, z: number, drops: readonly MineDropItem[], lifeExp: number) {
    this.o.onExpGain?.(lifeExp, GATHER_NODES[tier].name);
    const credits = drops.map((drop) =>
      // Commit at once so closing the tab before pickup never loses earned loot.
      this.o.onLootCollected?.({ kind: drop.kind, materialId: drop.materialId, name: drop.name, color: drop.color, amount: drop.amount }) ?? { credited: drop.amount, capped: false });
    this.showReward(tier, x, z, drops, lifeExp, credits);
  }

  /** The EXP text and the falling drops only; whoever calls this has already credited the loot and EXP. */
  private showReward(tier: GatherNodeTier, x: number, z: number, drops: readonly MineDropItem[], lifeExp: number, credits: readonly { credited: number; capped: boolean }[]) {
    const gy = getFieldGroundY(this.o.map, x, z);
    this.spawnFloater(`+${lifeExp} ${LIFE_SKILLS[this.activity].name} EXP`, x, gy + GATHER_NODES[tier].heightWorld + 0.7, z, '#9BE3B0');
    drops.forEach((drop, i) => this.spawnDrop(drop, x, z, credits[i] ?? { credited: drop.amount, capped: false }));
  }

  private breakLocally(node: NodeVis, now: number, selfX: number, logging: boolean) {
    const { x, z } = { x: node.state.xWorld, z: node.state.zWorld };
    const tier = node.state.tier;
    const { drops, lifeExp } = rollGatherNodeDrops(tier, this.lifeLevel);
    this.breakFx(node, selfX, logging);
    this.grantReward(tier, x, z, drops, lifeExp);
    this.respawns.push({ readyAtMs: now + this.cfg.respawnSec * 1000 });
  }

  // ───────────── Server events (online play) ─────────────

  /** The whole set of nodes of this channel: replaces what is shown. */
  applyServerSync(nodes: readonly GatherNodeState[]) {
    if (this.disposed || !this.online) return;
    for (const n of Array.from(this.nodes.values())) this.removeNode(n);
    this.session = null;
    this.hideBar();
    for (const n of nodes) this.addNode({ ...n });
    this.emitHud(true);
  }

  applyServerSpawn(node: GatherNodeState) {
    if (this.disposed || !this.online || this.nodes.has(node.id)) return;
    this.addNode({ ...node });
    this.emitHud();
  }

  /** Someone's hit landed: the new HP, and the damage shown over the node. */
  applyServerHit(hit: { nodeId: string; playerId: string; damage: number; hp: number; maxHp: number; grade: GatherTimingGrade; petAssist?: boolean }) {
    if (this.disposed || !this.online) return;
    const node = this.nodes.get(hit.nodeId);
    if (!node) return;
    node.state = { ...node.state, hp: hit.hp, maxHp: hit.maxHp };
    const gy = getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld);
    const mine = hit.playerId === this.o.selfId;
    if (hit.petAssist) {
      // Our own pet's bump was shown when it landed; someone else's is shown now, and their pet acts it out.
      if (!mine) {
        this.petBumpFx(node, this.activity === 'logging');
        this.o.onPetAssistObserved?.(hit.playerId, hit.nodeId, node.state.xWorld, node.state.zWorld);
      }
      this.petDamageFloater(node, hit.damage);
      this.emitHud();
      return;
    }
    if (mine) this.spawnFloater(GRADE_LABEL[hit.grade], node.state.xWorld, gy + GATHER_NODES[node.state.tier].heightWorld + 0.2, node.state.zWorld, GRADE_COLOR[hit.grade]);
    if (!mine) {
      // Others' swings: the same shake and sparks, without our own arc.
      node.shakeT = SHAKE_SEC;
      node.flashT = FLASH_SEC;
      this.burst(node.state.xWorld, gy + 0.9, node.state.zWorld, 5, this.activity === 'logging' ? 0xc49a6c : 0xd8d4c8);
    }
    this.spawnFloater(`-${Math.round(hit.damage)}`, node.state.xWorld + (mine ? 0 : 0.3), gy + GATHER_NODES[node.state.tier].heightWorld + (mine ? 0.6 : 0.2), node.state.zWorld, mine ? '#E9C46A' : '#E8E4D8');
    this.emitHud();
  }

  applyServerBreak(info: { nodeId: string; winnerId: string | null; winnerName: string | null; xWorld: number; zWorld: number }) {
    if (this.disposed || !this.online) return;
    this.o.onNodeBroken?.(info.nodeId);
    const node = this.nodes.get(info.nodeId);
    if (!node) return;
    this.brokenAt.set(info.nodeId, { x: node.state.xWorld, z: node.state.zWorld, tier: node.state.tier });
    if (this.brokenAt.size > 16) this.brokenAt.delete(this.brokenAt.keys().next().value as string);
    this.breakFx(node, this.lastSelf.x, this.activity === 'logging');
    if (info.winnerId && info.winnerId !== this.o.selfId && info.winnerName) {
      this.o.onNotice?.(`${info.winnerName}님이 ${GATHER_NODES[node.state.tier].name}의 전리품을 가져갔어요.`);
    }
    this.emitHud();
  }

  /** Only the winner is told. The app credited the loot and EXP already (even with no scene); this shows the drops. */
  applyServerReward(reward: { nodeId: string; tier: GatherNodeTier; drops: readonly MineDropItem[]; lifeExp: number }, credits: readonly { credited: number; capped: boolean }[]) {
    if (this.disposed || !this.online) return;
    const at = this.brokenAt.get(reward.nodeId) ?? { x: this.lastSelf.x, z: this.lastSelf.z };
    this.brokenAt.delete(reward.nodeId);
    this.showReward(reward.tier, at.x, at.z, reward.drops, reward.lifeExp, credits);
  }

  // ───────────── Timing bar ─────────────

  private buildBar(): TimingBar {
    const root = document.createElement('div');
    // The padding makes the bar easy to hit with a thumb; a tap anywhere in it counts.
    root.style.cssText = 'position:absolute;left:0;top:0;padding:14px;pointer-events:auto;touch-action:none;cursor:pointer;visibility:hidden;will-change:transform;';
    const track = document.createElement('div');
    track.style.cssText = 'position:relative;width:168px;height:18px;background:var(--ui-text,#1E1E1E);border:2px solid var(--ui-panel-solid,#F4F1EA);box-shadow:0 0 0 2px var(--ui-text,#1E1E1E),0 4px 12px rgba(0,0,0,0.45);box-sizing:border-box;overflow:visible;';
    const zones = document.createElement('div');
    zones.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;';
    const good = document.createElement('div');
    good.style.cssText = 'position:absolute;top:0;bottom:0;background:color-mix(in srgb, var(--ui-success,#3E7A55) 75%, #8FF0A4);';
    const perfect = document.createElement('div');
    perfect.style.cssText = 'position:absolute;top:0;bottom:0;background:linear-gradient(180deg, #FFE885 0%, var(--map-plot,#D9A514) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.75);';
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:absolute;top:-5px;bottom:-5px;width:4px;margin-left:-2px;background:#FFFFFF;border:1px solid var(--ui-text,#1E1E1E);box-shadow:0 0 6px rgba(255,255,255,0.95);pointer-events:none;';
    const pointer = document.createElement('div');
    pointer.style.cssText = 'position:absolute;top:-7px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid #FFFFFF;filter:drop-shadow(0 0 1px #1E1E1E);pointer-events:none;';
    cursor.appendChild(pointer);
    zones.append(good, perfect);
    track.append(zones, cursor);
    root.appendChild(track);
    root.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      this.triggerTimingHit();
    });
    this.o.overlayEl.appendChild(root);
    return { root, good, perfect, cursor, zoneKey: '' };
  }

  private hideBar() {
    if (this.bar) this.bar.root.style.visibility = 'hidden';
  }

  private updateBar(project: ProjectFn, cssW: number, cssH: number, now: number) {
    const s = this.session;
    const node = s ? this.nodes.get(s.nodeId) : null;
    if (!s || !node) return this.hideBar();
    // Logging trees are 4.5-5.9m tall, so anchoring at chest height keeps the bar inside the player's camera view.
    const anchorHeight = this.activity === 'logging' ? 2.1 : GATHER_NODES[node.state.tier].heightWorld + 0.2;
    const top = project(node.state.xWorld, getFieldGroundY(this.o.map, node.state.xWorld, node.state.zWorld) + anchorHeight, node.state.zWorld, cssW, cssH);
    if (!top) return this.hideBar();
    const bar = (this.bar ??= this.buildBar());
    const { perfectHalf, goodHalf } = gatherTimingZone(this.lifeLevel);
    const zoneKey = `${s.targetCenter.toFixed(3)}|${perfectHalf.toFixed(3)}`;
    if (zoneKey !== bar.zoneKey) {
      bar.zoneKey = zoneKey;
      const place = (el: HTMLDivElement, half: number) => {
        const lo = Math.max(0, s.targetCenter - half);
        const hi = Math.min(1, s.targetCenter + half);
        el.style.left = `${(lo * 100).toFixed(2)}%`;
        el.style.width = `${((hi - lo) * 100).toFixed(2)}%`;
      };
      place(bar.good, goodHalf);
      place(bar.perfect, perfectHalf);
    }
    const cursor = s.resolved ? (s.resolvedCursor ?? 1) : now < s.cycleStartMs ? 0 : Math.min(1, (now - s.cycleStartMs) / s.windowMs);
    bar.cursor.style.left = `${(cursor * 100).toFixed(2)}%`;
    bar.cursor.style.opacity = s.resolved ? '0.65' : '1';
    bar.root.style.visibility = 'visible';
    const yOffset = this.activity === 'logging' ? 12 : 52;
    const sx = Math.max(104, Math.min(cssW - 104, top.sx));
    const sy = Math.max(76, Math.min(cssH - 96, top.sy - yOffset));
    bar.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    bar.root.style.zIndex = String(Math.round((1 - top.depth) * 1000) + 700);
  }

  private spawnFallingTree(state: GatherNodeState, selfX: number, gy: number) {
    const info = NODE_SPRITES[state.tier];
    const texEntry = this.spriteTex.get(state.tier);
    if (!info?.stumpRatio || !texEntry?.top || !texEntry?.stump) return;
    const totalH = GATHER_NODES[state.tier].heightWorld;
    const totalW = totalH * info.aspect;
    const stumpH = totalH * info.stumpRatio;
    const topH = totalH * (1 - info.stumpRatio);

    const stumpMat = new THREE.MeshBasicMaterial({
      map: texEntry.stump,
      alphaTest: 0.1,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const stumpMesh = new THREE.Mesh(this.o.unitPlane, stumpMat);
    stumpMesh.scale.set(totalW, stumpH, 1);
    stumpMesh.position.set(state.xWorld, gy, state.zWorld);
    stumpMesh.layers.enable(MIRROR_LAYER);
    this.o.scene.add(stumpMesh);

    const topMat = new THREE.MeshBasicMaterial({
      map: texEntry.top,
      alphaTest: 0.1,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    });
    const topMesh = new THREE.Mesh(this.o.unitPlane, topMat);
    topMesh.scale.set(totalW, topH, 1);
    topMesh.position.set(state.xWorld, gy + stumpH, state.zWorld + 0.02);
    topMesh.layers.enable(MIRROR_LAYER);
    this.o.scene.add(topMesh);

    const shadow = this.shadowsEnabled
      ? this.o.shadows.cast(texEntry.stump, totalW, stumpH, state.xWorld, state.zWorld, getFieldGroundSample(this.o.map, state.xWorld, state.zWorld))
      : null;

    this.fallingTrees.push({
      stumpMesh,
      stumpMat,
      topMesh,
      topMat,
      shadow,
      baseX: state.xWorld,
      dir: state.xWorld >= selfX ? -1 : 1,
      impacted: false,
      age: 0,
      x: state.xWorld,
      gy,
      z: state.zWorld,
    });
  }

  private disposeFallingTree(ft: FallingTreeVis) {
    this.o.scene.remove(ft.stumpMesh);
    ft.stumpMat.dispose();
    if (ft.shadow) this.o.scene.remove(ft.shadow);
    if (ft.topMesh && ft.topMat) {
      this.o.scene.remove(ft.topMesh);
      ft.topMat.dispose();
    }
  }

  private updateFallingTrees(dt: number) {
    if (!this.fallingTrees.length) return;
    const topEnd = CREAK_SEC + FALL_SEC + TOP_LINGER_SEC + TOP_FADE_SEC;
    const stumpEnd = STUMP_LINGER_SEC + STUMP_FADE_SEC;
    let anyDone = false;
    for (const ft of this.fallingTrees) {
      ft.age += dt;
      if (ft.topMesh && ft.topMat) {
        if (ft.age < CREAK_SEC) {
          const p = ft.age / CREAK_SEC;
          ft.topMesh.position.x = ft.baseX + Math.sin(ft.age * 55) * 0.04;
          ft.topMesh.rotation.z = ft.dir * p * 0.08;
        } else if (ft.age < CREAK_SEC + FALL_SEC) {
          const u = (ft.age - CREAK_SEC) / FALL_SEC;
          ft.topMesh.position.x = ft.baseX;
          ft.topMesh.rotation.z = ft.dir * (0.08 + u * u * 1.42);
        } else {
          if (!ft.impacted) {
            ft.impacted = true;
            this.burst(ft.x - ft.dir * 1.2, ft.gy + 0.35, ft.z, 10, 0x5d8c46);
          }
          ft.topMesh.position.x = ft.baseX;
          ft.topMesh.rotation.z = ft.dir * 1.5;
          const fadeStart = CREAK_SEC + FALL_SEC + TOP_LINGER_SEC;
          if (ft.age >= topEnd) {
            this.o.scene.remove(ft.topMesh);
            ft.topMat.dispose();
            ft.topMesh = null;
            ft.topMat = null;
          } else if (ft.age > fadeStart) {
            ft.topMat.opacity = Math.max(0, 1 - (ft.age - fadeStart) / TOP_FADE_SEC);
          }
        }
      }
      if (ft.age >= stumpEnd) {
        this.disposeFallingTree(ft);
        anyDone = true;
      } else if (ft.age > STUMP_LINGER_SEC) {
        ft.stumpMat.opacity = Math.max(0, 1 - (ft.age - STUMP_LINGER_SEC) / STUMP_FADE_SEC);
        if (ft.shadow) ft.shadow.visible = ft.stumpMat.opacity > 0.5;
      }
    }
    if (anyDone) this.fallingTrees = this.fallingTrees.filter((ft) => ft.age < stumpEnd);
  }

  // ───────────── Drops ─────────────

  private dropMaterial(key: string): THREE.MeshBasicMaterial {
    let m = this.dropMats.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        map: this.dropTex[key as keyof typeof this.dropTex],
        alphaTest: 0.35,
        side: THREE.DoubleSide,
      });
      this.dropMats.set(key, m);
      this.o.onNewMaterial?.();
    }
    return m;
  }

  private spawnDrop(item: MineDropItem, x: number, z: number, result: { credited: number; capped: boolean }) {
    if (this.drops.length >= MAX_ACTIVE_DROPS) {
      const oldest = this.drops.find((d) => !d.collected);
      if (oldest) this.collectDrop(oldest);
      this.drops = this.drops.filter((d) => !d.collected);
    }
    const textureKey: LifeMaterialId | 'enhance_stone' = item.kind === 'enhance_stone' ? 'enhance_stone' : (item.materialId as LifeMaterialId);
    const mesh = new THREE.Mesh(this.o.unitPlane, this.dropMaterial(textureKey));
    mesh.scale.set(DROP_SIZE, DROP_SIZE, 1);
    this.o.scene.add(mesh);
    const shadow = this.shadowsEnabled ? new THREE.Mesh(this.o.shadowGeo, this.o.shadowMat) : null;
    if (shadow) {
      shadow.scale.set(0.26, 1, 0.16);
      this.o.scene.add(shadow);
    }

    const tagEl = document.createElement('div');
    tagEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;padding:1px 7px;border-radius:999px;font:700 11px Pretendard,sans-serif;background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);border:1px solid var(--ui-line-strong,#1E1E1E);white-space:nowrap;display:flex;align-items:center;gap:4px;';
    const dot = document.createElement('i');
    dot.style.cssText = `width:7px;height:7px;border-radius:50%;background:${item.color};display:inline-block;`;
    const label = document.createElement('span');
    label.textContent = `${item.name} ×${item.amount}`;
    tagEl.append(dot, label);
    this.o.overlayEl.appendChild(tagEl);

    const b = this.o.map.bounds;
    const u = this.o.map.units;
    const ang = Math.random() * Math.PI * 2;
    const speed = rand(1.6, 3.0);
    const clampX = (v: number) => Math.max(b.minX / u + 0.3, Math.min(b.maxX / u - 0.3, v));
    const clampZ = (v: number) => Math.max(b.minZ / u + 0.3, Math.min(b.maxZ / u - 0.3, v));
    const gy = getFieldGroundY(this.o.map, x, z);
    this.drops.push({
      reward: { kind: item.kind, materialId: item.materialId, name: item.name, color: item.color, amount: item.amount },
      textureKey,
      mesh, shadow, tagEl,
      x: clampX(x), y: gy + 0.9, z: clampZ(z),
      vx: Math.cos(ang) * speed, vy: rand(4.2, 5.5), vz: Math.sin(ang) * speed,
      age: 0,
      magnetSpeed: rand(10.5, 14.0),
      collected: false,
      result,
    });
  }

  private disposeDrop(d: DropVis) {
    this.o.scene.remove(d.mesh);
    if (d.shadow) this.o.scene.remove(d.shadow);
    d.tagEl.remove();
  }

  /** Frees the visuals and shows the pickup toast (the loot itself was already committed at vein break). */
  private collectDrop(d: DropVis) {
    if (d.collected) return;
    d.collected = true;
    this.disposeDrop(d);
    const { credited, capped } = d.result;
    this.recentDrop = {
      id: `drop_${++this.dropSeq}`,
      text: credited <= 0 ? `${d.reward.name} (가득 참)` : capped ? `${d.reward.name} +${credited} (상한)` : `${d.reward.name} +${credited}`,
      color: d.reward.color,
      untilMs: performance.now() + TOAST_TTL_MS,
    };
  }

  /** Ends the fly-to-player show at once; the loot itself was paid when the node broke. */
  settleDrops() {
    for (const d of this.drops) this.collectDrop(d);
    this.drops = [];
  }

  private updateDrops(dt: number, selfX: number, selfZ: number) {
    const b = this.o.map.bounds;
    const u = this.o.map.units;
    let anyCollected = false;
    for (const d of this.drops) {
      if (d.collected) continue;
      d.age += dt;
      if (d.age > MAGNET_DELAY_SEC) {
        const selfGy = getFieldGroundY(this.o.map, selfX, selfZ);
        const dx = selfX - d.x;
        const dy = selfGy + 1.0 - d.y;
        const dz = selfZ - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < COLLECT_DIST) {
          this.collectDrop(d);
          audioManager.playCoin();
          anyCollected = true;
          continue;
        }
        const step = Math.min(dist, d.magnetSpeed * dt);
        d.x += (dx / dist) * step;
        d.y += (dy / dist) * step;
        d.z += (dz / dist) * step;
      } else {
        d.vy += GRAVITY * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.x = Math.max(b.minX / u + 0.3, Math.min(b.maxX / u - 0.3, d.x));
        d.z = Math.max(b.minZ / u + 0.3, Math.min(b.maxZ / u - 0.3, d.z));
        const gy = getFieldGroundY(this.o.map, d.x, d.z);
        if (d.y <= gy + DROP_GROUND_Y && d.vy < 0) {
          d.y = gy + DROP_GROUND_Y;
          d.vy = -d.vy * RESTITUTION;
          d.vx *= FRICTION;
          d.vz *= FRICTION;
          if (Math.abs(d.vy) < 0.6) d.vy = 0;
        }
      }
      const groundY = getFieldGroundY(this.o.map, d.x, d.z);
      d.mesh.position.set(d.x, d.y - DROP_SIZE / 2, d.z);
      if (d.shadow) {
        const lift = Math.max(0, d.y - (groundY + DROP_GROUND_Y));
        d.shadow.position.set(d.x, groundY + 0.025, d.z);
        const s = Math.max(0.5, 1 - lift * 0.12);
        d.shadow.scale.set(0.26 * s, 1, 0.16 * s);
      }
    }
    if (anyCollected) this.drops = this.drops.filter((d) => !d.collected);
  }

  // ───────────── VFX ─────────────

  private burst(x: number, y: number, z: number, count: number, color: number) {
    for (let i = 0; i < count; i++) {
      let p: Particle | undefined = this.particles.find((q) => q.life <= 0);
      if (!p) {
        if (this.particles.length >= MAX_PARTICLES) return;
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(this.o.unitPlane, mat);
        mesh.visible = false;
        this.o.scene.add(mesh);
        p = { mesh, mat, life: 0, maxLife: 0, vx: 0, vy: 0, vz: 0, size: 0.1 };
        this.particles.push(p);
      }
      p.mat.color.setHex(color);
      p.maxLife = p.life = rand(0.28, 0.55);
      const ang = Math.random() * Math.PI * 2;
      const sp = rand(1.2, 3.4);
      p.vx = Math.cos(ang) * sp;
      p.vz = Math.sin(ang) * sp;
      p.vy = rand(2.2, 4.6);
      p.size = rand(0.07, 0.14);
      p.mesh.position.set(x, y, z);
      p.mesh.scale.set(p.size, p.size, 1);
      p.mesh.visible = true;
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 11 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.02, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mat.opacity = Math.min(1, (p.life / p.maxLife) * 1.4);
    }
  }

  private spawnArc(selfX: number, selfZ: number, node: NodeVis) {
    if (!this.arc) {
      const mat = new THREE.MeshBasicMaterial({ map: this.arcTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(this.o.unitPlane, mat);
      mesh.renderOrder = 5;
      this.o.scene.add(mesh);
      this.arc = { mesh, mat, age: 0 };
    }
    const mx = (selfX + node.state.xWorld) / 2;
    const mz = (selfZ + node.state.zWorld) / 2;
    const gy = getFieldGroundY(this.o.map, mx, mz);
    this.arc.mesh.position.set(mx, gy + 0.55, Math.max(mz, selfZ) + 0.05);
    const flip = node.state.xWorld < selfX ? -1 : 1;
    this.arc.mesh.scale.set(1.5 * flip, 1.5, 1);
    this.arc.age = 0.0001;
    this.arc.mesh.visible = true;
  }

  private updateArc(dt: number) {
    const a = this.arc;
    if (!a || a.age <= 0) return;
    a.age += dt;
    if (a.age >= ARC_SEC) {
      a.age = 0;
      a.mesh.visible = false;
      return;
    }
    a.mat.opacity = 1 - a.age / ARC_SEC;
  }

  private spawnFloater(text: string, x: number, y: number, z: number, color: string) {
    if (this.floaters.length >= MAX_FLOATERS) {
      this.floaters.shift()?.el.remove();
    }
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform,opacity;font:800 15px Pretendard,sans-serif;color:${color};text-shadow:0 1px 3px #1E1E1E,1px 0 0 #1E1E1E,-1px 0 0 #1E1E1E,0 -1px 0 #1E1E1E;white-space:nowrap;`;
    this.o.overlayEl.appendChild(el);
    this.floaters.push({ el, x: x + rand(-0.2, 0.2), y, z, age: 0 });
  }

  private updateFloaters(dt: number) {
    for (const f of this.floaters) f.age += dt;
    if (this.floaters.some((f) => f.age >= FLOATER_TTL_SEC)) {
      this.floaters = this.floaters.filter((f) => {
        if (f.age < FLOATER_TTL_SEC) return true;
        f.el.remove();
        return false;
      });
    }
  }

  private updateNodeVisuals(dt: number, selfX: number, selfZ: number) {
    const nearest = this.nearestInRange(selfX, selfZ);
    const targetId = this.session?.nodeId ?? nearest?.state.id ?? null;
    for (const n of this.nodes.values()) {
      if (n.shakeT > 0) n.shakeT = Math.max(0, n.shakeT - dt);
      if (n.flashT > 0) n.flashT = Math.max(0, n.flashT - dt);
      const shake = n.shakeT > 0 ? Math.sin(n.shakeT * 90) * 0.06 * (n.shakeT / SHAKE_SEC) : 0;
      n.mesh.position.x = n.state.xWorld + shake;
      const f = n.flashT > 0 ? 1 + (n.flashT / FLASH_SEC) * 1.6 : 1;
      n.mat.color.setRGB(f, f, f);
    }
    this.ringTargetId = targetId;
    const t = targetId ? this.nodes.get(targetId) : null;
    if (t) {
      const r = GATHER_NODES[t.state.tier].heightWorld * 0.8 * (1 + Math.sin(this.pulse * 4) * 0.04);
      const gy = getFieldGroundY(this.o.map, t.state.xWorld, t.state.zWorld);
      this.ring.visible = true;
      this.ring.position.set(t.state.xWorld, gy + 0.03, t.state.zWorld);
      this.ring.scale.set(r, 1, r * 0.55);
      this.ringMat.opacity = this.session ? 0.8 : 0.5;
    } else {
      this.ring.visible = false;
    }
  }

  private updateRespawns(now: number, selfX: number, selfZ: number) {
    if (!this.respawns.length) return;
    for (const entry of this.respawns.slice()) {
      if (now < entry.readyAtMs) continue;
      const existing = Array.from(this.nodes.values(), (n) => n.state);
      const [spawned] = spawnRandomGatherNodesWorld(this.o.map, this.cfg, existing, 1, {
        lifeLevel: this.lifeLevel,
        avoidPointWorld: { x: selfX, z: selfZ },
        nextId: () => `ore_c${++this.idSeq}`,
      });
      if (spawned) {
        this.addNode(spawned);
        this.respawns.splice(this.respawns.indexOf(entry), 1);
      } else {
        entry.readyAtMs = now + this.cfg.respawnRetrySec * 1000;
      }
    }
  }

  // ───────────── Overlay / HUD ─────────────

  projectOverlay(project: ProjectFn, cssW: number, cssH: number) {
    if (this.disposed) return;
    const nearest = this.nearestInRange(this.lastSelf.x, this.lastSelf.z);
    const activeId = this.session?.nodeId ?? null;
    for (const n of this.nodes.values()) {
      const s = n.state;
      const isActive = s.id === activeId;
      const isNearest = !activeId && nearest?.state.id === s.id;
      const show = s.hp < s.maxHp || isActive || isNearest;
      const top = show || isNearest ? project(s.xWorld, getFieldGroundY(this.o.map, s.xWorld, s.zWorld) + GATHER_NODES[s.tier].heightWorld + 0.2, s.zWorld, cssW, cssH) : null;
      if (!top || !show) {
        n.rootEl.style.visibility = 'hidden';
        continue;
      }
      n.rootEl.style.visibility = 'visible';
      n.rootEl.style.transform = `translate3d(${top.sx.toFixed(1)}px, ${top.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      n.rootEl.style.zIndex = String(Math.round((1 - top.depth) * 1000) + 400);
      n.barFill.style.width = `${Math.max(0, (s.hp / s.maxHp) * 100).toFixed(1)}%`;
      const lg = this.activity === 'logging';
      const badge = isActive ? (lg ? '벌목 중…' : '채굴 중…') : isNearest ? (lg ? '[Z] 벌목' : '[Z] 채굴') : '';
      if (badge !== n.badgeText) {
        n.badgeText = badge;
        n.badgeEl.textContent = badge;
        n.badgeEl.style.display = badge ? 'block' : 'none';
      }
    }
    for (const d of this.drops) {
      if (d.collected) continue;
      const p = project(d.x, d.y + 0.45, d.z, cssW, cssH);
      if (!p) {
        d.tagEl.style.visibility = 'hidden';
        continue;
      }
      d.tagEl.style.visibility = 'visible';
      d.tagEl.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      d.tagEl.style.zIndex = String(Math.round((1 - p.depth) * 1000) + 450);
    }
    this.updateBar(project, cssW, cssH, performance.now());
    for (const f of this.floaters) {
      const k = f.age / FLOATER_TTL_SEC;
      const p = project(f.x, f.y + k * 0.9, f.z, cssW, cssH);
      if (!p) {
        f.el.style.visibility = 'hidden';
        continue;
      }
      f.el.style.visibility = 'visible';
      f.el.style.opacity = String(Math.max(0, 1 - k * k).toFixed(2));
      f.el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      f.el.style.zIndex = String(Math.round((1 - p.depth) * 1000) + 600);
    }
  }

  private buildHud(): MiningHudSnapshot {
    const toNode = (n: NodeVis): MiningHudNode => ({
      id: n.state.id,
      name: GATHER_NODES[n.state.tier].name,
      tier: n.state.tier,
      hp: n.state.hp,
      maxHp: n.state.maxHp,
    });
    const active = this.session ? this.nodes.get(this.session.nodeId) : null;
    const nearby = this.nearestInRange(this.lastSelf.x, this.lastSelf.z);
    return {
      activity: this.activity,
      nearbyNode: nearby ? toNode(nearby) : null,
      activeNode: active
        ? { ...toNode(active), progressPct: Math.round((1 - active.state.hp / active.state.maxHp) * 100) }
        : null,
      activeCount: this.nodes.size,
      maxCount: this.cfg.maxNodes,
      recentDrop: this.recentDrop ? { id: this.recentDrop.id, text: this.recentDrop.text, color: this.recentDrop.color } : null,
    };
  }

  /** Emits only when something a HUD cares about changed (progress is bucketed in 5% steps). */
  private emitHud(force = false) {
    const h = this.buildHud();
    const key = [
      h.nearbyNode ? `${h.nearbyNode.id}:${h.nearbyNode.hp}` : '-',
      h.activeNode ? `${h.activeNode.id}:${h.activeNode.hp}:${Math.floor(h.activeNode.progressPct / 5)}` : '-',
      h.activeCount,
      h.recentDrop?.id ?? '-',
    ].join('|');
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.o.onHudChange?.(h);
  }

  // ───────────── Teardown ─────────────

  /** Loot is committed at vein break, so there is nothing left to grant; kept for the owner's teardown order. */
  flushLootOnDestroy() {
    this.flushed = true;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.session = null;
    this.bar?.root.remove();
    this.bar = null;
    for (const n of Array.from(this.nodes.values())) this.removeNode(n);
    for (const ft of this.fallingTrees) this.disposeFallingTree(ft);
    this.fallingTrees = [];
    for (const d of this.drops) this.disposeDrop(d);
    this.drops = [];
    for (const p of this.particles) {
      this.o.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.particles = [];
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    if (this.arc) {
      this.o.scene.remove(this.arc.mesh);
      this.arc.mat.dispose();
      this.arc = null;
    }
    this.o.scene.remove(this.ring);
    for (const g of this.ownedGeos) g.dispose();
    for (const m of this.ownedMats) m.dispose();
    for (const m of this.dropMats.values()) m.dispose();
    this.dropMats.clear();
    for (const t of Object.values(this.veinTex)) t.dispose();
    for (const entry of this.spriteTex.values()) {
      entry.full?.dispose();
      entry.top?.dispose();
      entry.stump?.dispose();
    }
    this.spriteTex.clear();
    for (const t of Object.values(this.dropTex)) t.dispose();
    this.arcTex.dispose();
  }
}

