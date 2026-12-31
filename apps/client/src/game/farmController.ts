import { audioManager } from './audioManager';
/**
 * Self-contained social-farm subsystem for the 2.5D `solaris_farm` field (docs/26-farm-design.md).
 * Owned by Field25DScene: it only borrows the shared unit plane and the overlay element, and disposes every mesh,
 * material, texture and DOM node it creates. Crop state is never simulated here: the server (or the local demo
 * backend) sends it, and the controller re-fetches when a tile's `nextEventAtMs` passes or every ~6 s.
 *
 * Drawing: 56 plots x 9 tiles. The wooden plot frames are ONE InstancedMesh, the soil mounds are six InstancedMeshes
 * (one per tilling stage, so a tile moving to the next stage only moves between two instance lists), and the crop
 * clumps are upright billboards that sway in the wind.
 */
import * as THREE from 'three';
import {
  FARM_CROPS, FARM_MAX_PLOTS_PER_PLAYER, FARM_PLOT_LAYOUT, FARM_TILE_GRADES, FARM_TILES_PER_PLOT, FARM_TILL_HITS_REQUIRED,
  FARM_HELPER_WATER_EXP, PLANTABLE_FARM_CROP_IDS, computeFarmHarvestExp, computeFarmHarvestYield, farmingBonusHarvestChance, farmingSeedPrice,
  gatherTimingZone, getLifeLicenses, isFarmCropId, judgeGatherTiming, normalizeLifeProfile, rollGatherTargetCenter, type FarmCropId,
} from '@moratorium/shared';
import type { PatchOptions } from './fieldLight';
import { SOIL_STAGE_KEYS, createFarmFieldTexture, soilRidge } from './farmVisuals';
import { MIRROR_LAYER } from './planarMirror';
import { StarBurstPool } from './starBurstFx';
import {
  FarmActionError, type FarmActionBody, type FarmActionName, type FarmActionResult, type FarmBackend, type FarmHost, type FarmPlotView,
  type FarmStateView, type FarmTileView,
} from './farmTypes';

export interface FarmControllerOptions {
  scene: THREE.Scene;
  unitPlane: THREE.PlaneGeometry;
  overlayEl: HTMLElement;
  backend: FarmBackend;
  host: Pick<FarmHost, 'getProfile'|'onSuccess'>;
  onNotice?: (text: string) => void;
  /** Called whenever a new material is created so FieldFloors can light it without per-frame traversal. */
  onNewMaterial?: () => void;
  /** Lights a material right away with these options (the crops use it for the wind). */
  patchMaterial?: (mat: THREE.MeshBasicMaterial, o: PatchOptions) => THREE.MeshBasicMaterial;
  /** Pixels per world unit at distance 1 (see `starPixelScale`); without it the star bursts are not drawn. */
  starScale?: () => number;
  /** The well in the middle of the field, where the watering can is filled. */
  well?: { x: number; z: number };
  /** See FarmHost. */
  mayAct?: () => boolean;
}

export interface FarmPick {
  plotIndex: number;
  tileIndex: number;
  distance: number;
}

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

const POLL_MS = 6000;
/** How long a full press on the watering button takes to fill the drop. */
const WATER_FILL_MS = 1400;
const EVENT_REFETCH_MIN_MS = 1500;
const COLS = 3;
const TILE_W = 1.32;
const TILE_D = 1.08;
const TILE_GAP = 0.035;
const FRAME_PAD = 0.2;
const FRAME_W = COLS * TILE_W + (COLS - 1) * TILE_GAP + FRAME_PAD;
const FRAME_D = COLS * TILE_D + (COLS - 1) * TILE_GAP + FRAME_PAD;
/** Soil mound height: bare ground is nearly flat, a fully tilled tile is a raised bed. */
const MOUND_MIN = 0.04;
const MOUND_MAX = 0.13;
const CROP_H = 1.05;
const CROP_ASPECT = 128 / 112;
const CROP_SWAY = 0.07;
const PANEL_W = 236;
/** Tilling timing bar: how long the cursor takes to cross, the beat before the first cursor and after a hit. */
const TILL_WINDOW_MS = 1300;
const TILL_FIRST_DELAY_MS = 350;
const TILL_PAUSE_MS = 450;
/** How close (world units) the player must be to the well to draw water, and how long a click on it stays wanted. */
const WELL_RANGE = 3.4;
const WELL_WANT_MS = 12_000;
const STAR_SIZE = 0.55;

const gold = (n: number) => `${n.toLocaleString('ko-KR')}G`;
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const moundTop = (progress: number) => MOUND_MIN + ((MOUND_MAX - MOUND_MIN) * Math.max(0, Math.min(FARM_TILL_HITS_REQUIRED, progress))) / FARM_TILL_HITS_REQUIRED;
const DUMMY = new THREE.Object3D();
/** Heights are normalized to the cursor and crop anchor (topY) by the instance matrix. */
function buildMoundGeometry(stage: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = [];
  const nx = 12, nz = 8;
  const t = stage / FARM_TILL_HITS_REQUIRED;
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / nz;
      const noise = Math.sin(i * 73 + j * 17 + i * j * 4);
      const ridge = soilRidge(u, v);
      const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 10);
      const rough = 0.64 + noise * 0.24 + 0.12 * Math.cos(i * 5 - j * 9);
      const height = stage ? 0.59 + (ridge - 0.5) * (0.18 + 0.6 * t) + noise * (0.14 - 0.12 * t) : rough;
      const light = (0.46 + edge * 0.54) * (0.84 + (height - 0.55) * 0.77);
      const corner = Math.abs(2 * u - 1) * Math.abs(2 * v - 1);
      const taper = 1 - 0.064 * corner ** 4 - (1 - edge) * 0.015 * (1 + noise);
      pos.push((u - 0.5) * TILE_W * taper, edge * height, (v - 0.5) * TILE_D * taper);
      uv.push(u, 1 - v);
      colors.push(light * 1.06, light, light * 0.93);
      if (i && j) {
        const k = j * (nx + 1) + i;
        indices.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
    }
  }
  return farmGeometry(pos, uv, colors, indices);
}

function farmGeometry(pos: number[], uv: number[], colors: number[], indices: number[]) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Build all timbers directly into one buffer. Grain follows the long axis of each piece. */
function buildFenceGeometry() {
  const pos: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = [];
  type Point = [number, number, number];
  function face(a: Point, b: Point, c: Point, d: Point, light: number, vertical = false) {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    if (vertical) uv.push(0, 0, 0, 1, 1, 1, 1, 0);
    else uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (const k of [0.72, 0.72, 1, 1]) colors.push(light * k, light * k, light * k);
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function ring(x: number, y: number, z: number, w: number, d: number): Point[] {
    return [[x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d]];
  }
  function sides(bottom: Point[], top: Point[], post: boolean) {
    [1, 0.69, 0.84, 1.12].forEach((light, i) => {
      const j = (i + 1) % 4;
      face(bottom[i], bottom[j], top[j], top[i], light, post);
    });
  }
  function cap(r: Point[], alongZ = false) {
    face(r[0], r[1], r[2], r[3], 1.48, alongZ);
  }
  function post(x: number, z: number) {
    const h = 0.43 + 0.025 * Math.sin(x * 4 + z);
    const shoulder = ring(x, h - 0.05, z, 0.073, 0.073);
    const crown = ring(x, h, z, 0.041, 0.041);
    sides(ring(x, 0, z, 0.076, 0.076), shoulder, true);
    sides(shoulder, crown, true);
    cap(crown);
  }
  const hw = FRAME_W / 2 - 0.075, hd = FRAME_D / 2 - 0.075;
  function run(stops: number[], fixed: number, alongZ: boolean, gate = false) {
    stops.forEach((s, i) => {
      if (!alongZ || (i && i < stops.length - 1)) post(alongZ ? fixed : s, alongZ ? s : fixed);
      if (!i || (gate && i === 2)) return;
      const mid = (s + stops[i - 1]) / 2, half = s - mid;
      for (const level of [0.085, 0.245]) {
        const variation = Math.sin(mid * 9 + fixed + level * 12);
        const section = (y: number) => alongZ
          ? ring(fixed, y, mid, 0.032, half)
          : ring(mid, y, fixed, half, 0.032);
        const y = level + variation * 0.009;
        const top = section(y + 0.083 + variation * 0.006);
        sides(section(y), top, false);
        cap(top, alongZ);
      }
    });
  }
  run([-hw, -hw / 3, hw / 3, hw], -hd, false);
  run([-hw, -0.46, 0.46, hw], hd, false, true);
  for (const x of [-hw, hw]) run([-hd, 0, hd], x, true);
  return farmGeometry(pos, uv, colors, indices);
}

interface TileVis {
  plotIndex: number;
  tileIndex: number;
  x: number;
  z: number;
  crop: THREE.Mesh;
  cropKey: string;
  phase: number;
  status: FarmTileView['status'];
  /** Tilling hits shown (0..5): picks the soil texture and the mound height. */
  progress: number;
  topY: number;
  /** What the last state said, to tell a real growth step from the first look at a tile. */
  seenCrop: string | null;
  seenStage: number;
  seenStatus: FarmTileView['status'];
}

interface PlotVis {
  plotIndex: number;
  cx: number;
  cz: number;
  tiles: TileVis[];
  badgeEl: HTMLDivElement;
  ownerEl: HTMLSpanElement;
  waterEl: HTMLSpanElement;
  badgeKey: string;
}

interface Selection {
  plotIndex: number;
  tileIndex: number;
}

/** One run of the tilling bar: the cursor crosses once per cycle and a press judges where it stands. */
interface TillSession {
  plotIndex: number;
  tileIndex: number;
  cycleStartMs: number;
  targetCenter: number;
  /** Judged (or ran off the end) and waiting for the next cycle; also true while the hit is being sent. */
  resolved: boolean;
  resolvedCursor: number | null;
  nextCycleAtMs: number;
}

interface TillBar {
  root: HTMLDivElement;
  label: HTMLDivElement;
  good: HTMLDivElement;
  perfect: HTMLDivElement;
  cursor: HTMLDivElement;
  zoneKey: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const DROP_PATH = 'M30 4 C30 4 8 34 8 54 a22 22 0 0 0 44 0 C52 34 30 4 30 4 Z';
const WAVE_PERIOD = 30;

/** The drop that fills with water while the watering button is held. `setLevel(0..1)` is all the caller needs. */
function buildDrop(): { root: HTMLDivElement; setLevel: (level: number, time: number) => void } {
  const root = document.createElement('div');
  root.style.cssText = 'position:absolute;left:0;top:0;width:22px;height:30px;pointer-events:none;visibility:hidden;will-change:transform;filter:drop-shadow(0 3px 5px rgba(0,0,0,0.45));';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 60 80');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '30');
  const id = `farm-drop-${Math.random().toString(36).slice(2, 8)}`;
  svg.innerHTML = `
    <defs>
      <clipPath id="${id}"><path d="${DROP_PATH}"/></clipPath>
      <linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ce1e6"/><stop offset="1" stop-color="#2185d5"/></linearGradient>
    </defs>
    <path d="${DROP_PATH}" fill="#4b535e" fill-opacity="0.78"/>
    <g clip-path="url(#${id})">
      <g data-water><path data-wave d="M-30 0 Q-22.5 -4 -15 0 T0 0 T15 0 T30 0 T45 0 T60 0 T75 0 T90 0 V90 H-30 Z" fill="url(#${id}-w)"/></g>
      <path d="M17 38 C14 46 13 52 14 58" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round" fill="none"/>
    </g>`;
  root.appendChild(svg);
  const water = svg.querySelector('[data-water]') as SVGGElement;
  const setLevel = (level: number, time: number) => {
    const y = 80 - Math.max(0, Math.min(1, level)) * 80;
    const dx = -((time * 22) % WAVE_PERIOD);
    water.setAttribute('transform', `translate(${dx.toFixed(2)} ${y.toFixed(2)})`);
    water.style.display = level <= 0 ? 'none' : '';
  };
  setLevel(0, 0);
  return { root, setLevel };
}

export class FarmController {
  private readonly o: FarmControllerOptions;
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];
  private readonly textures = new Map<string, THREE.CanvasTexture>();
  private readonly materials = new Map<string, THREE.MeshBasicMaterial>();
  private readonly groundGeo: THREE.PlaneGeometry;
  private readonly cursor: THREE.Mesh;
  private readonly cursorMat: THREE.MeshBasicMaterial;
  private readonly frames: THREE.InstancedMesh;
  private readonly soilMeshes: THREE.InstancedMesh[] = [];
  /** Per soil stage: which tile each instance is, for picking. */
  private readonly soilSlots: TileVis[][] = SOIL_STAGE_KEYS.map(() => []);
  private readonly plots: PlotVis[] = [];
  private readonly tiles: TileVis[] = [];
  private readonly meshToTile = new Map<THREE.Object3D, TileVis>();
  private readonly interactive: THREE.Mesh[] = [];
  private readonly panelEl: HTMLDivElement;
  private readonly stars: StarBurstPool;
  private readonly dropUi = buildDrop();
  private readonly wellEl: HTMLDivElement | null = null;

  private state: FarmStateView | null = null;
  /** serverNow - Date.now() at the last fetch, so countdowns follow the server clock. */
  private clockOffset = 0;
  private selection: Selection | null = null;
  private selectedCrop: FarmCropId = PLANTABLE_FARM_CROP_IDS[0];
  private busy = false;
  private fetching = false;
  /** False until the first state has been shown: crops that are already grown on arrival must not burst into stars. */
  private initialized = false;
  private soilDirty = true;
  /** A fetch answer is dropped if a newer fetch started or a write finished after it began. */
  private refreshSeq = 0;
  private mutationSeq = 0;
  /** Bumped only when the data the panel shows actually changed, so polls and frames do not rebuild its DOM. */
  private rev = 0;
  private readonly plotJson: string[] = [];
  private liveText = '';
  /** Tears down the watering minigame in progress (timers, window listeners). */
  private stopWaterGame: (() => void) | null = null;
  /** True only while a pointer is actually pressing the watering button. */
  private waterHoldActive = false;
  /** The tile whose drop is shown, and how full it is (0..1). */
  private dropTile: Selection | null = null;
  private dropLevel = 0;
  private till: TillSession | null = null;
  private tillBar: TillBar | null = null;
  private wellWantedUntil = 0;
  private wellKey = '';
  private pollTimer = POLL_MS / 1000;
  private lastFetchAt = 0;
  private failedOnce = false;
  private panelKey = '';
  private panelSize = { w: PANEL_W, h: 140 };
  private liveEl: { el: HTMLElement; text: () => string } | null = null;
  private time = 0;
  private disposed = false;

  constructor(opts: FarmControllerOptions) {
    this.o = opts;
    this.groundGeo = new THREE.PlaneGeometry(TILE_W - 0.16, TILE_D - 0.14);
    this.groundGeo.rotateX(-Math.PI / 2);
    this.ownedGeos.push(this.groundGeo);

    this.cursorMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.ownedMats.push(this.cursorMat);
    this.cursor = new THREE.Mesh(this.groundGeo, this.cursorMat);
    this.cursor.visible = false;
    opts.scene.add(this.cursor);

    const total = FARM_PLOT_LAYOUT.length * FARM_TILES_PER_PLOT;
    SOIL_STAGE_KEYS.forEach((key, stage) => {
      const moundGeo = buildMoundGeometry(stage);
      this.ownedGeos.push(moundGeo);
      const tex = this.texture(key);
      const mat = new THREE.MeshBasicMaterial({ map: tex ?? null, color: tex ? 0xffffff : 0x6b4528, vertexColors: true, side: THREE.DoubleSide });
      this.ownedMats.push(mat);
      const mesh = new THREE.InstancedMesh(moundGeo, mat, total);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
      opts.scene.add(mesh);
      this.soilMeshes.push(mesh);
      this.interactive.push(mesh);
    });

    const fenceGeo = buildFenceGeometry();
    this.ownedGeos.push(fenceGeo);
    const frameMat = new THREE.MeshBasicMaterial({ map: this.texture('fence_wood') ?? null, vertexColors: true });
    this.ownedMats.push(frameMat);
    this.frames = new THREE.InstancedMesh(fenceGeo, frameMat, FARM_PLOT_LAYOUT.length);
    this.frames.frustumCulled = false;
    opts.scene.add(this.frames);

    for (const anchor of FARM_PLOT_LAYOUT) this.plots.push(this.buildPlot(anchor.plotIndex, anchor.x, anchor.z));
    this.frames.instanceMatrix.needsUpdate = true;

    this.stars = new StarBurstPool(opts.scene, 10);

    this.panelEl = document.createElement('div');
    this.panelEl.className = 'ui-panel';
    this.panelEl.setAttribute('role', 'dialog');
    this.panelEl.setAttribute('aria-label', '농장 장부');
    this.panelEl.style.cssText = `position:absolute;left:0;top:0;width:${PANEL_W}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`;
    opts.overlayEl.appendChild(this.panelEl);
    opts.overlayEl.appendChild(this.dropUi.root);

    if (opts.well) {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;padding:2px 8px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);background:var(--ui-panel-solid,#F4F1EA);color:var(--ui-text,#1E1E1E);';
      opts.overlayEl.appendChild(el);
      this.wellEl = el;
    }

    void this.refresh();
  }

  // ───────────── Build ─────────────

  /** Middles of the plots this player owns. */
  ownPlots(): { x: number; z: number }[] {
    return this.state?.plots.filter((p) => p.isMine).map((p) => FARM_PLOT_LAYOUT[p.plotIndex]) ?? [];
  }

  private buildPlot(plotIndex: number, cx: number, cz: number): PlotVis {
    this.frames.setMatrixAt(plotIndex, new THREE.Matrix4().makeTranslation(cx, 0, cz));

    const tiles: TileVis[] = [];
    for (let i = 0; i < FARM_TILES_PER_PLOT; i++) {
      const x = cx + ((i % COLS) - 1) * (TILE_W + TILE_GAP);
      const z = cz + (Math.floor(i / COLS) - 1) * (TILE_D + TILE_GAP);
      const crop = new THREE.Mesh(this.o.unitPlane, this.cropMaterial('crop_growing:sun_wheat:0'));
      crop.position.set(x, MOUND_MIN, z + 0.12);
      crop.visible = false;
      crop.layers.enable(MIRROR_LAYER);
      this.o.scene.add(crop);
      const tile: TileVis = {
        plotIndex, tileIndex: i, x, z, crop, cropKey: '', phase: (plotIndex * 7 + i * 3) % 6.28, status: 'untilled', progress: 0, topY: moundTop(0),
        seenCrop: null, seenStage: -1, seenStatus: 'untilled',
      };
      tiles.push(tile);
      this.tiles.push(tile);
      this.meshToTile.set(crop, tile);
      this.interactive.push(crop);
    }

    const badgeEl = document.createElement('div');
    badgeEl.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:2px;';
    const ownerEl = document.createElement('span');
    ownerEl.style.cssText = 'padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;border:1px solid var(--ui-line-strong,#1E1E1E);';
    const waterEl = document.createElement('span');
    waterEl.style.cssText = 'display:none;padding:1px 7px;border-radius:3px;font:700 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);';
    waterEl.textContent = '💧 물 필요';
    badgeEl.append(ownerEl, waterEl);
    this.o.overlayEl.appendChild(badgeEl);
    return { plotIndex, cx, cz, tiles, badgeEl, ownerEl, waterEl, badgeKey: '' };
  }

  private texture(key: string): THREE.CanvasTexture | undefined {
    let tex = this.textures.get(key);
    if (!tex) {
      const made = createFarmFieldTexture(key);
      if (made) {
        this.textures.set(key, made);
        tex = made;
      }
    }
    return tex;
  }

  /** One shared material per crop sprite key; lit at once with a little wind so the clump sways. */
  private cropMaterial(key: string): THREE.MeshBasicMaterial {
    const hit = this.materials.get(key);
    if (hit) return hit;
    const tex = this.texture(key);
    const mat = new THREE.MeshBasicMaterial({ map: tex ?? null, color: tex ? 0xffffff : 0x8a6a40, alphaTest: 0.35, side: THREE.DoubleSide });
    this.o.patchMaterial?.(mat, { glow: 0.58, cap: 1.12, sway: CROP_SWAY });
    this.materials.set(key, mat);
    this.ownedMats.push(mat);
    this.o.onNewMaterial?.();
    return mat;
  }

  /** Moves every tile's mound to the instance list of its tilling stage. */
  private rebuildSoil() {
    this.soilDirty = false;
    const counts = SOIL_STAGE_KEYS.map(() => 0);
    for (const t of this.tiles) {
      const s = Math.max(0, Math.min(SOIL_STAGE_KEYS.length - 1, t.progress));
      const i = counts[s]++;
      DUMMY.position.set(t.x, 0, t.z);
      DUMMY.scale.set(1, t.topY, 1);
      DUMMY.updateMatrix();
      this.soilMeshes[s].setMatrixAt(i, DUMMY.matrix);
      this.soilSlots[s][i] = t;
    }
    this.soilMeshes.forEach((mesh, s) => {
      mesh.count = counts[s];
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
      mesh.boundingBox = null;
    });
  }

  // ───────────── State ─────────────

  private async refresh(): Promise<void> {
    if (this.fetching || this.disposed) return;
    this.fetching = true;
    this.lastFetchAt = performance.now();
    const seq = ++this.refreshSeq;
    const mutations = this.mutationSeq;
    try {
      const next = await this.o.backend.fetchState();
      if (this.disposed) return;
      if (seq !== this.refreshSeq || mutations !== this.mutationSeq) {
        this.pollTimer = Math.min(this.pollTimer, 0.5); // The answer is older than what we show; ask again soon.
        return;
      }
      this.failedOnce = false;
      this.state = next;
      this.clockOffset = next.serverNow - Date.now();
      this.applyState();
      this.initialized = true;
    } catch (err) {
      if (!this.failedOnce && !this.disposed) this.o.onNotice?.(err instanceof Error ? err.message : '농장 정보를 불러오지 못했어요.');
      this.failedOnce = true;
    } finally {
      this.fetching = false;
    }
  }

  private now(): number {
    return Date.now() + this.clockOffset;
  }

  private applyState() {
    if (!this.state) return;
    for (const plot of this.state.plots) this.applyPlot(plot);
    this.rev++;
    this.renderPanel();
  }

  private plotState(index: number): FarmPlotView | undefined {
    return this.state?.plots[index];
  }

  private applyPlot(view: FarmPlotView) {
    const vis = this.plots[view.plotIndex];
    if (!vis || !this.state) return;
    this.state.plots[view.plotIndex] = view;
    const json = JSON.stringify(view);
    if (json !== this.plotJson[view.plotIndex]) {
      this.plotJson[view.plotIndex] = json;
      this.rev++;
    }

    let thirsty = false;
    for (const tv of view.tiles) {
      const tile = vis.tiles[tv.tileIndex];
      if (!tile) continue;
      tile.status = tv.status;
      const progress = tv.status === 'untilled' ? tv.tillProgress : FARM_TILL_HITS_REQUIRED;
      if (progress !== tile.progress) {
        tile.progress = progress;
        tile.topY = moundTop(progress);
        this.soilDirty = true;
      }
      const hasCrop = (tv.status === 'growing' || tv.status === 'needs_water' || tv.status === 'withered' || tv.status === 'ready') && isFarmCropId(tv.cropId);
      if (hasCrop) {
        const key = this.cropKeyOf(tv);
        if (key !== tile.cropKey) {
          tile.cropKey = key;
          tile.crop.material = this.cropMaterial(key);
        }
        tile.crop.position.y = tile.topY;
        tile.crop.visible = true;
      } else {
        tile.cropKey = '';
        tile.crop.visible = false;
      }
      // Stars when a crop grows a stage or ripens, never for what was already standing there when we arrived.
      const grew = this.initialized && hasCrop && tv.cropId === tile.seenCrop && tile.seenStatus !== 'withered'
        && (tv.stage > tile.seenStage || (tv.status === 'ready' && tile.seenStatus !== 'ready'));
      if (grew) this.stars.play(tile.x, tile.topY + 0.5, tile.z + 0.1, STAR_SIZE);
      tile.seenCrop = hasCrop ? tv.cropId : null;
      tile.seenStage = hasCrop ? tv.stage : -1;
      tile.seenStatus = tv.status;
      if (tv.status === 'needs_water') thirsty = true;
    }

    const price = this.state.nextPlotPrice;
    const owner = view.isMine ? '내 밭' : view.ownerNickname ?? `빈 땅 · ${price === null ? '구매 한도' : gold(price)}`;
    const key = `${owner}|${view.isMine}|${view.ownerNickname === null}|${thirsty}`;
    if (key !== vis.badgeKey) {
      vis.badgeKey = key;
      vis.ownerEl.textContent = owner;
      const dark = view.isMine;
      vis.ownerEl.style.background = dark ? 'var(--ui-text,#1E1E1E)' : 'var(--ui-panel-solid,#F4F1EA)';
      vis.ownerEl.style.color = dark ? 'var(--ui-panel-solid,#F4F1EA)' : 'var(--ui-text,#1E1E1E)';
      vis.waterEl.style.display = thirsty ? 'block' : 'none';
    }
  }

  private cropKeyOf(tv: FarmTileView): string {
    if (tv.status === 'withered') return `crop_withered:${tv.cropId}`;
    if (tv.status === 'ready') return `crop_ready:${tv.cropId}`;
    const stage = Math.max(0, Math.min(2, tv.stage));
    return `${tv.status === 'needs_water' ? 'crop_needs_water' : 'crop_growing'}:${tv.cropId}:${stage}`;
  }

  // ───────────── Picking & selection ─────────────

  getInteractiveMeshes(): THREE.Mesh[] {
    return this.interactive;
  }

  pick(raycaster: THREE.Raycaster): FarmPick | null {
    const hits = raycaster.intersectObjects(this.interactive, false);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      let tile: TileVis | undefined;
      if (hit.object instanceof THREE.InstancedMesh) {
        tile = hit.instanceId === undefined ? undefined : this.soilSlots[this.soilMeshes.indexOf(hit.object)]?.[hit.instanceId];
      } else {
        tile = this.meshToTile.get(hit.object);
      }
      if (tile) return { plotIndex: tile.plotIndex, tileIndex: tile.tileIndex, distance: hit.distance };
    }
    return null;
  }

  /** Opens the ledger for a tile and returns a spot beside its plot for the player to walk to. */
  select(plotIndex: number, tileIndex: number): { x: number; z: number } {
    const tile = this.plots[plotIndex]?.tiles[tileIndex];
    if (this.till && (this.till.plotIndex !== plotIndex || this.till.tileIndex !== tileIndex)) this.endTill();
    this.selection = { plotIndex, tileIndex };
    this.wellWantedUntil = 0;
    if (tile) {
      this.cursor.position.set(tile.x, tile.topY + 0.012, tile.z);
      this.cursor.visible = true;
    }
    this.renderPanel(true);
    // Beside the plot, never on someone's crops: behind it for the back row, in front of it for the rest.
    const plot = FARM_PLOT_LAYOUT[plotIndex];
    const col = tileIndex % COLS;
    const row = Math.floor(tileIndex / COLS);
    const side = FRAME_D / 2 + 0.45;
    return {
      x: (plot?.x ?? 0) + (col - 1) * (TILE_W + TILE_GAP),
      z: (plot?.z ?? 0) + (row === 0 ? -side : side),
    };
  }

  closePanel() {
    this.stopWaterGame?.();
    this.endTill();
    this.wellWantedUntil = 0;
    if (!this.selection) return;
    this.selection = null;
    this.cursor.visible = false;
    this.panelKey = '';
    this.dropTile = null;
    this.panelEl.style.visibility = 'hidden';
  }

  // ───────────── Actions ─────────────

  /** Runs one write. Resolves true when the server (or demo) accepted it. */
  private async run(action: FarmActionName, body: FarmActionBody, done: (r: FarmActionResult) => string): Promise<boolean> {
    if (this.busy || this.disposed || this.o.mayAct?.() === false) return false;
    // Whatever the watering drop was doing (timer, frame loop, hold flag) ends here, so the panel redraws on done or failure.
    this.stopWaterGame?.();
    this.busy = true;
    this.mutationSeq++;
    this.renderPanel();
    try {
      const sent = action === 'buy' && this.state?.nextPlotPrice != null ? { ...body, expectedPrice: this.state.nextPlotPrice } : body;
      const result = await this.o.backend.act(action, sent);
      this.o.host.onSuccess?.(action,result.harvest?.amount ?? 1);
      if (this.disposed) return false;
      this.mutationSeq++;
      if (this.state && result.myPlotCount !== undefined) {
        this.state.myPlotCount = result.myPlotCount;
        this.state.nextPlotPrice = result.nextPlotPrice ?? null;
        this.rev++;
        for (const plot of this.state.plots) this.applyPlot(plot); // Empty-plot price badges follow the new price.
      }
      if (this.state && result.waterLeft !== undefined) {
        this.state.waterLeft = result.waterLeft;
        this.rev++;
      }
      if (result.plot) this.applyPlot(result.plot);
      if(action==='water') audioManager.play('splash');
      else if(action==='plant') audioManager.play('plant');
      else if(action==='harvest') audioManager.play('harvest');
      else if(action==='buy') audioManager.playCoin();
      else audioManager.play('notify');
      this.o.onNotice?.(done(result));
      return true;
    } catch (err) {
      if (this.disposed) return false;
      this.mutationSeq++;
      this.o.onNotice?.(err instanceof FarmActionError || err instanceof Error ? err.message : '농장 일을 처리하지 못했어요.');
      void this.refresh();
      return false;
    } finally {
      this.busy = false;
      if (!this.disposed) this.renderPanel();
    }
  }

  // ───────────── Well ─────────────

  private waterLeft(): number {
    return this.state?.waterLeft ?? 0;
  }

  private waterCap(): number {
    return this.state?.waterCap ?? 0;
  }

  /** A click on the well: fills the can now if the player is there, else as soon as they arrive. */
  wantWell() {
    this.wellWantedUntil = performance.now() + WELL_WANT_MS;
  }

  private nearWell(self: { x: number; z: number } | null | undefined): boolean {
    const w = this.o.well;
    return !!w && !!self && Math.hypot(self.x - w.x, self.z - w.z) <= WELL_RANGE;
  }

  /** Draws water at the well. */
  refillFromWell(): Promise<boolean> {
    if (this.waterCap() > 0 && this.waterLeft() >= this.waterCap()) {
      this.o.onNotice?.('물뿌리개가 이미 가득 차 있어요.');
      return Promise.resolve(false);
    }
    return this.run('well', {}, (r) => `우물에서 물을 길었어요. (${r.waterLeft ?? this.waterCap()}/${this.waterCap()})`);
  }

  /**
   * The Z key. Judges the tilling bar when it is running, else draws water when the player stands at the well.
   * Returns whether the key was used.
   */
  pressAction(self?: { x: number; z: number } | null): boolean {
    if (this.disposed) return false;
    if (this.till) {
      this.judgeTill();
      return true;
    }
    if (this.nearWell(self)) {
      void this.refillFromWell();
      return true;
    }
    return false;
  }

  // ───────────── Tilling timing bar ─────────────

  private startTill(plotIndex: number, tileIndex: number) {
    if (this.busy || this.o.mayAct?.() === false) return;
    this.stopWaterGame?.();
    const now = performance.now();
    this.till = {
      plotIndex, tileIndex, cycleStartMs: now + TILL_FIRST_DELAY_MS, targetCenter: rollGatherTargetCenter(), resolved: false, resolvedCursor: null,
      nextCycleAtMs: Infinity,
    };
    this.o.onNotice?.('Z 키나 막대를 눌러 초록·금빛 구간에서 괭이질하세요.');
    this.renderPanel(true);
  }

  private endTill() {
    if (!this.till) return;
    this.till = null;
    if (this.tillBar) this.tillBar.root.style.visibility = 'hidden';
    if (!this.disposed) this.renderPanel(true);
  }

  private farmingLevel(): number {
    return getLifeLicenses(normalizeLifeProfile(this.o.host.getProfile())).farming.level;
  }

  /** One judgement per cycle. Only a perfect or good hit is sent; a miss costs nothing but the beat. */
  private judgeTill() {
    const s = this.till;
    if (!s || this.busy || this.disposed) return;
    const now = performance.now();
    if (s.resolved || now < s.cycleStartMs) return;
    const cursor = Math.min(1, Math.max(0, (now - s.cycleStartMs) / TILL_WINDOW_MS));
    const { grade } = judgeGatherTiming(cursor, s.targetCenter, this.farmingLevel());
    s.resolved = true;
    s.resolvedCursor = cursor;
    s.nextCycleAtMs = Infinity;
    if (grade === 'ok') {
      s.nextCycleAtMs = now + TILL_PAUSE_MS;
      this.o.onNotice?.('빗나갔어요. 색이 칠해진 구간에서 눌러 보세요.');
      return;
    }
    const { plotIndex, tileIndex } = s;
    void this.run('till', { plotIndex, tileIndex }, (r) => {
      const t = r.tillResult;
      if (!t) return '땅을 갈았어요.';
      const up = t.upgraded ? ` 밭 등급이 ${FARM_TILE_GRADES[t.newGrade]?.name ?? ''}(으)로 올랐어요!` : '';
      return t.completed ? `밭을 다 갈았어요.${up}` : `땅을 갈았어요. (${t.tillProgress}/${FARM_TILL_HITS_REQUIRED})${up}`;
    }).then((ok) => {
      if (this.till !== s) return;
      const tile = this.plotState(plotIndex)?.tiles[tileIndex];
      if (!ok || !tile || (tile.status !== 'untilled' && tile.status !== 'withered')) this.endTill();
      else s.nextCycleAtMs = performance.now() + TILL_PAUSE_MS;
    });
  }

  private stepTill(now: number) {
    const s = this.till;
    if (!s) return;
    const tile = this.plotState(s.plotIndex)?.tiles[s.tileIndex];
    if (!this.selection || this.selection.plotIndex !== s.plotIndex || this.selection.tileIndex !== s.tileIndex
      || !tile || (tile.status !== 'untilled' && tile.status !== 'withered')) {
      this.endTill();
      return;
    }
    if (s.resolved) {
      if (now < s.nextCycleAtMs) return;
      s.cycleStartMs = now;
      s.targetCenter = rollGatherTargetCenter();
      s.resolved = false;
      s.resolvedCursor = null;
      return;
    }
    if (!this.busy && now >= s.cycleStartMs + TILL_WINDOW_MS) {
      s.resolved = true;
      s.resolvedCursor = null;
      s.nextCycleAtMs = now + TILL_PAUSE_MS;
      this.o.onNotice?.('타이밍을 놓쳤어요.');
    }
  }

  private buildTillBar(): TillBar {
    const root = document.createElement('div');
    // The padding makes the bar easy to hit with a thumb; a tap anywhere in it counts.
    root.style.cssText = 'position:absolute;left:0;top:0;padding:10px 14px 14px;pointer-events:auto;touch-action:none;cursor:pointer;visibility:hidden;will-change:transform;display:flex;flex-direction:column;align-items:center;gap:6px;';
    const label = document.createElement('div');
    label.style.cssText = 'padding:1px 8px;border-radius:3px;font:800 12px Pretendard,sans-serif;white-space:nowrap;background:var(--ui-text,#1E1E1E);color:var(--ui-panel-solid,#F4F1EA);';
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
    zones.append(good, perfect);
    track.append(zones, cursor);
    root.append(label, track);
    root.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      this.judgeTill();
    });
    this.o.overlayEl.appendChild(root);
    return { root, label, good, perfect, cursor, zoneKey: '' };
  }

  private updateTillBar(project: ProjectFn, cssW: number, cssH: number, now: number) {
    const s = this.till;
    const tile = s ? this.plots[s.plotIndex]?.tiles[s.tileIndex] : null;
    if (!s || !tile) {
      if (this.tillBar) this.tillBar.root.style.visibility = 'hidden';
      return;
    }
    const p = project(tile.x, tile.topY + 1.15, tile.z, cssW, cssH);
    if (!p) {
      if (this.tillBar) this.tillBar.root.style.visibility = 'hidden';
      return;
    }
    const bar = (this.tillBar ??= this.buildTillBar());
    const { perfectHalf, goodHalf } = gatherTimingZone(this.farmingLevel());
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
    const done = this.plotState(s.plotIndex)?.tiles[s.tileIndex]?.tillProgress ?? 0;
    const text = `개간 ${done}/${FARM_TILL_HITS_REQUIRED}`;
    if (bar.label.textContent !== text) bar.label.textContent = text;
    const cursor = s.resolved ? (s.resolvedCursor ?? 1) : now < s.cycleStartMs ? 0 : Math.min(1, (now - s.cycleStartMs) / TILL_WINDOW_MS);
    bar.cursor.style.left = `${(cursor * 100).toFixed(2)}%`;
    bar.cursor.style.opacity = s.resolved ? '0.65' : '1';
    bar.root.style.visibility = 'visible';
    const sx = Math.max(104, Math.min(cssW - 104, p.sx));
    const sy = Math.max(76, Math.min(cssH - 96, p.sy));
    bar.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    bar.root.style.zIndex = String(Math.round((1 - p.depth) * 1000) + 700);
  }

  // ───────────── Panel ─────────────

  private btn(label: string, kind: 'cta' | 'sub', onClick: () => void, disabled = false): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = kind === 'cta' ? 'ui-btn-point' : 'ui-btn-sub';
    b.textContent = label;
    b.disabled = disabled || this.busy;
    b.style.cssText = 'min-height:44px;min-width:44px;width:100%;font-size:14px;';
    b.addEventListener('click', onClick);
    return b;
  }

  /**
   * Watering: hold the button and the drop above the tile fills from the bottom with rippling water. Only a full drop
   * waters the crop (and spends one of the can's waterings); letting go early empties it again. No penalty.
   */
  private waterGame(onWatered: () => void, label = '꾹 눌러 물주기'): HTMLElement {
    this.stopWaterGame?.();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ui-btn-point';
    btn.textContent = label;
    btn.disabled = this.busy || this.waterLeft() <= 0;
    btn.style.cssText = 'min-height:44px;min-width:44px;width:100%;font-size:14px;touch-action:none;user-select:none;-webkit-user-select:none;';

    let raf = 0;
    let startMs = 0;
    let holding = false;
    let activePointerId = -1;
    const level = () => (holding ? Math.min(1, (performance.now() - startMs) / WATER_FILL_MS) : 0);
    const draw = () => { this.dropLevel = level(); };
    const detach = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('blur', onCancel);
    };
    const finish = (watered: boolean) => {
      detach();
      holding = false;
      this.waterHoldActive = false;
      if (watered) {
        this.dropLevel = 1;
        onWatered();
      } else {
        this.dropLevel = 0;
        this.o.onNotice?.('물방울이 가득 찰 때까지 꾹 눌러 주세요.');
      }
    };
    const tick = () => {
      draw();
      if (level() >= 1) return finish(true);
      raf = requestAnimationFrame(tick);
    };
    const onUp = (ev: PointerEvent) => {
      if (!holding || ev.pointerId !== activePointerId) return;
      finish(level() >= 1);
    };
    const onCancel = (ev: Event) => {
      if (!holding) return;
      if (ev instanceof PointerEvent && ev.pointerId !== activePointerId) return;
      detach();
      holding = false;
      this.waterHoldActive = false;
      this.dropLevel = 0;
    };
    btn.addEventListener('pointerdown', (ev) => {
      if (holding || this.busy || this.disposed) return;
      if (this.waterLeft() <= 0) {
        this.o.onNotice?.('물뿌리개가 비었어요. 농장 중앙 우물에서 물을 길어 와 주세요.');
        return;
      }
      ev.preventDefault();
      holding = true;
      activePointerId = ev.pointerId;
      this.waterHoldActive = true;
      startMs = performance.now();
      try { btn.setPointerCapture(ev.pointerId); } catch { /* not every pointer can be captured */ }
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      window.addEventListener('blur', onCancel);
      tick();
    });
    btn.addEventListener('contextmenu', (ev) => ev.preventDefault());
    this.stopWaterGame = () => {
      detach();
      holding = false;
      this.waterHoldActive = false;
      this.dropLevel = 0;
      this.stopWaterGame = null;
    };
    return btn;
  }

  private line(text: string, strong = false): HTMLDivElement {
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = `font-size:${strong ? 15 : 13}px;font-weight:${strong ? 800 : 500};line-height:1.35;`;
    return d;
  }

  private renderPanel(force = false) {
    const sel = this.selection;
    const plot = sel ? this.plotState(sel.plotIndex) : undefined;
    if (!sel || !plot || !this.state) {
      this.panelEl.style.visibility = 'hidden';
      return;
    }
    const tile = plot.tiles[sel.tileIndex];
    const goldNow = this.o.host.getProfile().gold ?? 0;
    const farmingLevel = this.farmingLevel();
    const key = `${this.rev}|${sel.plotIndex}.${sel.tileIndex}|${goldNow}|${this.busy}|${this.selectedCrop}|${this.till ? 1 : 0}|${this.waterLeft()}`;
    if (!force && key === this.panelKey) return;
    // A press on the watering button must not be rebuilt under the finger by a background refresh.
    // Only a finger really holding it counts: a finished or failed press leaves the panel free to redraw.
    if (!force && this.waterHoldActive) return;
    this.stopWaterGame?.();
    this.panelKey = key;
    this.liveEl = null;
    this.liveText = '';
    this.dropTile = null;

    const nodes: HTMLElement[] = [];
    const title = plot.isMine ? `내 농장 ${sel.plotIndex + 1}번 · ${sel.tileIndex + 1}칸` : plot.ownerNickname ? `${plot.ownerNickname} 님의 농장` : `빈 땅 ${sel.plotIndex + 1}번`;
    nodes.push(this.line(title, true));

    const live = (text: () => string) => {
      const el = this.line(text());
      this.liveEl = { el, text };
      nodes.push(el);
    };
    const at = (ms: number | null) => (ms === null ? 0 : ms - this.now());
    const canLine = () => nodes.push(this.line(`💧 물뿌리개 ${this.waterLeft()}/${this.waterCap()}${this.waterLeft() <= 0 ? ' · 우물에서 채워요' : ''}`));

    if (!plot.isMine && !plot.ownerNickname) {
      const price = this.state.nextPlotPrice;
      nodes.push(this.line(`내 부지 ${this.state.myPlotCount}/${FARM_MAX_PLOTS_PER_PLAYER}`));
      if (price === null) {
        nodes.push(this.line('부지를 모두 가졌어요.'));
      } else {
        nodes.push(this.line(`다음 부지 가격 ${gold(price)} · 보유 ${gold(goldNow)}`));
        nodes.push(
          this.btn(`땅 구매 (${gold(price)})`, 'cta', () => void this.run('buy', { plotIndex: sel.plotIndex }, () => `${sel.plotIndex + 1}번 부지를 샀어요.`), goldNow < price),
        );
      }
    } else if (plot.isMine && tile) {
      const crop = isFarmCropId(tile.cropId) ? FARM_CROPS[tile.cropId] : null;
      const def = FARM_TILE_GRADES[tile.grade] ?? FARM_TILE_GRADES[0];
      const gradeText = `밭 등급 ${def.name}`;
      switch (tile.status) {
        case 'untilled':
        case 'withered': {
          if (tile.status === 'withered') nodes.push(this.line('작물이 시들었어요. 다시 갈아 주세요.'));
          nodes.push(this.line(def.pityCap > 0 ? `${gradeText} · 실패 ${tile.failCount ?? 0}/${def.pityCap}` : `${gradeText} · 최고 등급`));
          const progress = tile.status === 'withered' ? 0 : tile.tillProgress;
          if (this.till) {
            nodes.push(this.line(`개간 중 (${progress}/${FARM_TILL_HITS_REQUIRED}) · Z 키나 막대를 눌러요`));
            nodes.push(this.btn('그만하기', 'sub', () => this.endTill()));
          } else {
            nodes.push(this.btn(`개간하기 (${progress}/${FARM_TILL_HITS_REQUIRED})`, 'cta', () => this.startTill(sel.plotIndex, sel.tileIndex)));
          }
          break;
        }
        case 'tilled': {
          nodes.push(this.line(gradeText));
          const row = document.createElement('div');
          row.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;';
          for (const id of PLANTABLE_FARM_CROP_IDS) {
            const c = FARM_CROPS[id];
            const b = this.btn(`${c.name} ${gold(farmingSeedPrice(id, farmingLevel))}`, 'sub', () => {
              this.selectedCrop = id;
              this.renderPanel(true);
            });
            b.setAttribute('aria-pressed', String(id === this.selectedCrop));
            b.style.minHeight = '44px';
            if (id === this.selectedCrop) b.style.borderColor = 'var(--ui-text,#1E1E1E)';
            if (id === this.selectedCrop) b.style.fontWeight = '800';
            row.appendChild(b);
          }
          nodes.push(row);
          const seed = FARM_CROPS[this.selectedCrop];
          nodes.push(
            this.btn('심기', 'cta', () => void this.run('plant', { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex, cropId: seed.id }, () => `${seed.name}을(를) 심었어요.`), goldNow < farmingSeedPrice(seed.id, farmingLevel)),
          );
          break;
        }
        case 'growing':
          nodes.push(this.line(`${crop?.name ?? '작물'} · 성장 ${tile.stage + 1}/${tile.totalStages}`));
          live(() => (tile.stage + 1 >= tile.totalStages ? `수확까지 ${mmss(at(tile.readyAtMs))}` : `다음 단계까지 ${mmss(at(tile.nextEventAtMs))}`));
          break;
        case 'needs_water':
          nodes.push(this.line(`${crop?.name ?? '작물'} · 물이 필요해요`));
          live(() => `시들기까지 ${mmss(at(tile.witherAtMs))}`);
          canLine();
          this.dropTile = { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex };
          nodes.push(this.waterGame(() => void this.run('water', { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex }, () => '물을 줬어요.')));
          break;
        case 'ready': {
          const amount = tile.cropId ? computeFarmHarvestYield(tile.cropId, tile.grade) : 0;
          const exp = tile.cropId ? computeFarmHarvestExp(tile.cropId, tile.grade) : 0;
          const bountiful = (farmingBonusHarvestChance(farmingLevel) * 100).toFixed(1);
          nodes.push(this.line(`${crop?.name ?? '작물'} 수확 가능 · ${gradeText}`));
          nodes.push(this.line(`예상 수확 ×${amount} · 농사 EXP +${exp} · 풍작 ${bountiful}%`));
          nodes.push(
            this.btn('수확하기', 'cta', () => void this.run('harvest', { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex }, (r) => {
              const got = r.harvest?.amount ?? amount;
              const bonus = r.harvest?.bonus ?? 0;
              return bonus > 0
                ? `풍작! ${crop?.name ?? '작물'} ×${got}(+${bonus})을(를) 거뒀어요.`
                : `${crop?.name ?? '작물'} ×${got}을(를) 거뒀어요.`;
            })),
          );
          break;
        }
      }
    } else if (tile) {
      // A neighbour's plot: only a thirsty crop can be helped, and the harvest stays with the owner.
      const crop = isFarmCropId(tile.cropId) ? FARM_CROPS[tile.cropId] : null;
      if (tile.status === 'needs_water') {
        nodes.push(this.line(`${crop?.name ?? '작물'}이(가) 목말라요.`));
        live(() => `시들기까지 ${mmss(at(tile.witherAtMs))}`);
        canLine();
        this.dropTile = { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex };
        nodes.push(
          this.waterGame(() =>
            void this.run('water', { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex }, (r) =>
              r.helperExp ? `물을 줬어요. 농사 EXP +${r.helperExp}` : '물을 줬어요. (잠시 후에 다시 도우면 EXP를 받아요)',
            ),
            `꾹 눌러 물주기 도와주기 (+${FARM_HELPER_WATER_EXP} 농사 EXP)`,
          ),
        );
      } else {
        const text = tile.status === 'growing' ? `${crop?.name ?? '작물'}이(가) 자라는 중이에요.` : tile.status === 'ready' ? `${crop?.name ?? '작물'}이(가) 다 익었어요.` : tile.status === 'withered' ? '작물이 시들었어요.' : '비어 있는 밭이에요.';
        nodes.push(this.line(text));
        nodes.push(this.line('수확은 밭 주인만 할 수 있어요.'));
      }
    }

    const close = this.btn('닫기', 'sub', () => this.closePanel());
    close.style.minHeight = '44px';
    nodes.push(close);
    this.panelEl.replaceChildren(...nodes);
    this.panelSize = { w: PANEL_W, h: 0 };
  }

  // ───────────── Per-frame ─────────────

  update(dt: number, self?: { x: number; z: number } | null) {
    if (this.disposed) return;
    this.time += dt;

    // Poll, and refetch as soon as a tile's next change time has passed.
    this.pollTimer -= dt;
    const sinceFetch = performance.now() - this.lastFetchAt;
    let due = this.pollTimer <= 0;
    if (!due && this.state && sinceFetch > EVENT_REFETCH_MIN_MS) {
      const now = this.now();
      due = this.state.plots.some((p) => p.tiles.some((t) => t.nextEventAtMs !== null && t.nextEventAtMs <= now));
    }
    if (due && !this.busy && !this.fetching && !document.hidden) {
      this.pollTimer = POLL_MS / 1000;
      void this.refresh();
    } else if (this.pollTimer <= 0) {
      this.pollTimer = 1;
    }

    if (this.soilDirty) this.rebuildSoil();
    for (const t of this.tiles) {
      if (!t.crop.visible) continue;
      const pulse = t.status === 'ready' ? 1 + Math.sin(this.time * 3 + t.phase) * 0.03 : 1;
      const h = CROP_H * pulse;
      t.crop.scale.set(h * CROP_ASPECT, h, 1);
    }
    const sel = this.selection ? this.plots[this.selection.plotIndex]?.tiles[this.selection.tileIndex] : null;
    if (this.cursor.visible && sel) {
      this.cursor.position.y = sel.topY + 0.012;
      this.cursorMat.opacity = 0.4 + Math.sin(this.time * 5) * 0.15;
    }
    if (this.liveEl) {
      const text = this.liveEl.text();
      if (text !== this.liveText) {
        this.liveText = text;
        this.liveEl.el.textContent = text;
      }
    }
    const scale = this.o.starScale?.() ?? 0;
    if (scale > 0) this.stars.update(dt, scale);

    this.stepTill(performance.now());
    if (this.wellWantedUntil > 0) {
      if (performance.now() > this.wellWantedUntil) this.wellWantedUntil = 0;
      else if (this.nearWell(self) && !this.busy) {
        this.wellWantedUntil = 0;
        void this.refillFromWell();
      }
    }
    this.dropUi.setLevel(this.dropLevel, this.time);
    if (this.selection) this.renderPanel();
  }

  projectOverlay(project: ProjectFn, cssW: number, cssH: number) {
    if (this.disposed) return;
    for (const plot of this.plots) {
      const p = project(plot.cx, 0.15, plot.cz - FRAME_D / 2 - 0.05, cssW, cssH);
      if (!p || !this.state) {
        plot.badgeEl.style.visibility = 'hidden';
        continue;
      }
      plot.badgeEl.style.visibility = 'visible';
      plot.badgeEl.style.transform = `translate(${p.sx.toFixed(1)}px,${p.sy.toFixed(1)}px) translate(-50%,-100%)`;
    }

    if (this.wellEl && this.o.well) {
      const p = this.state ? project(this.o.well.x, 3.3, this.o.well.z, cssW, cssH) : null;
      if (!p) {
        this.wellEl.style.visibility = 'hidden';
      } else {
        const text = `💧 우물 · 물 긷기 (${this.waterLeft()}/${this.waterCap()})`;
        if (text !== this.wellKey) {
          this.wellKey = text;
          this.wellEl.textContent = text;
        }
        this.wellEl.style.visibility = 'visible';
        this.wellEl.style.transform = `translate(${p.sx.toFixed(1)}px,${p.sy.toFixed(1)}px) translate(-50%,-100%)`;
      }
    }

    this.updateTillBar(project, cssW, cssH, performance.now());

    const dropTile = this.dropTile ? this.plots[this.dropTile.plotIndex]?.tiles[this.dropTile.tileIndex] : null;
    const dp = dropTile ? project(dropTile.x, dropTile.topY + 1.15, dropTile.z, cssW, cssH) : null;
    if (dp) {
      this.dropUi.root.style.visibility = 'visible';
      this.dropUi.root.style.transform = `translate(${dp.sx.toFixed(1)}px,${dp.sy.toFixed(1)}px) translate(-50%,-100%)`;
    } else {
      this.dropUi.root.style.visibility = 'hidden';
    }

    const sel = this.selection;
    const tile = sel ? this.plots[sel.plotIndex]?.tiles[sel.tileIndex] : null;
    if (!sel || !tile || !this.panelKey) return;
    const p = project(tile.x, 1.6, tile.z, cssW, cssH);
    if (!p) {
      this.panelEl.style.visibility = 'hidden';
      return;
    }
    const w = this.panelEl.offsetWidth || PANEL_W;
    const h = this.panelEl.offsetHeight || this.panelSize.h || 140;
    const hasFloatingFx = Boolean(this.till || dp);
    const left = hasFloatingFx
      ? (p.sx + 105 + w <= cssW - 175 ? p.sx + 105 : Math.max(8, p.sx - w - 105))
      : Math.max(8, Math.min(cssW - w - 8, p.sx - w / 2));
    const top = hasFloatingFx
      ? Math.max(54, Math.min(cssH - h - 8, p.sy - h / 2 - 20))
      : Math.max(54, Math.min(cssH - h - 8, p.sy - h - 10));
    this.panelEl.style.visibility = 'visible';
    this.panelEl.style.transform = `translate(${left.toFixed(0)}px,${top.toFixed(0)}px)`;
  }

  // ───────────── Cleanup ─────────────

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopWaterGame?.();
    this.till = null;
    for (const plot of this.plots) {
      for (const t of plot.tiles) this.o.scene.remove(t.crop);
      plot.badgeEl.remove();
    }
    this.o.scene.remove(this.cursor, this.frames, ...this.soilMeshes);
    this.frames.dispose();
    for (const m of this.soilMeshes) m.dispose();
    this.stars.dispose();
    this.panelEl.remove();
    this.dropUi.root.remove();
    this.tillBar?.root.remove();
    this.wellEl?.remove();
    for (const g of this.ownedGeos) g.dispose();
    for (const m of this.ownedMats) m.dispose();
    for (const t of this.textures.values()) t.dispose();
    this.textures.clear();
    this.materials.clear();
    this.meshToTile.clear();
    this.interactive.length = 0;
    this.plots.length = 0;
    this.tiles.length = 0;
  }
}
