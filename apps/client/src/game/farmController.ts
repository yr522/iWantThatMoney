/**
 * Self-contained social-farm subsystem for the 2.5D `solaris_farm` field (docs/26-farm-design.md).
 * Owned by Field25DScene: it only borrows the shared unit plane and the overlay element, and disposes every mesh,
 * material, texture and DOM node it creates. Crop state is never simulated here: the server (or the local demo
 * backend) sends it, and the controller re-fetches when a tile's `nextEventAtMs` passes or every ~6 s.
 */
import * as THREE from 'three';
import {
  FARM_CROPS, FARM_CROP_IDS, FARM_MAX_PLOTS_PER_PLAYER, FARM_PLOT_LAYOUT, FARM_TILE_GRADES, FARM_TILES_PER_PLOT,
  FARM_HELPER_WATER_EXP, computeFarmHarvestExp, computeFarmHarvestYield, farmingBonusHarvestChance, farmingSeedPrice, getLifeLicenses,
  isFarmCropId, normalizeLifeProfile, type FarmCropId,
} from '@moratorium/shared';
import { createFarmFieldTexture } from './farmVisuals';
import { MIRROR_LAYER } from './planarMirror';
import {
  FarmActionError, type FarmActionBody, type FarmActionName, type FarmBackend, type FarmHost, type FarmPlotView, type FarmStateView,
  type FarmTileView,
} from './farmTypes';

export interface FarmControllerOptions {
  scene: THREE.Scene;
  unitPlane: THREE.PlaneGeometry;
  overlayEl: HTMLElement;
  backend: FarmBackend;
  host: Pick<FarmHost, 'getProfile'>;
  onNotice?: (text: string) => void;
  /** Called whenever a new material is created so FieldFloors can light it without per-frame traversal. */
  onNewMaterial?: () => void;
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
/** The watering gauge: how long a full press takes, and where the line sits (share of the gauge). */
const WATER_FILL_MS = 900;
const WATER_TARGET = 0.65;
const EVENT_REFETCH_MIN_MS = 1500;
const TILE_W = 1.5;
const TILE_D = 1.2;
const TILE_GAP = 0.07;
const FRAME_W = TILE_W * 2 + TILE_GAP + 0.3;
const FRAME_D = TILE_D * 2 + TILE_GAP + 0.3;
const CROP_H = 1.25;
const CROP_ASPECT = 64 / 80;
const PANEL_W = 236;
const FRAME_COLORS = { empty: 0xd8c79b, mine: 0xf0cf74, other: 0xa7b9d8 } as const;

const gold = (n: number) => `${n.toLocaleString('ko-KR')}G`;
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)}시간 ${Math.floor((s % 3600) / 60)}분`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface TileVis {
  plotIndex: number;
  tileIndex: number;
  x: number;
  z: number;
  ground: THREE.Mesh;
  crop: THREE.Mesh;
  groundKey: string;
  cropKey: string;
  cropScale: number;
  phase: number;
  status: FarmTileView['status'];
}

interface PlotVis {
  plotIndex: number;
  cx: number;
  cz: number;
  frame: THREE.Mesh;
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

export class FarmController {
  private readonly o: FarmControllerOptions;
  private readonly ownedGeos: THREE.BufferGeometry[] = [];
  private readonly ownedMats: THREE.Material[] = [];
  private readonly textures = new Map<string, THREE.CanvasTexture>();
  private readonly materials = new Map<string, THREE.MeshBasicMaterial>();
  private readonly frameMats: Record<keyof typeof FRAME_COLORS, THREE.MeshBasicMaterial>;
  private readonly groundGeo: THREE.PlaneGeometry;
  private readonly frameGeo: THREE.PlaneGeometry;
  private readonly cursor: THREE.Mesh;
  private readonly cursorMat: THREE.MeshBasicMaterial;
  private readonly plots: PlotVis[] = [];
  private readonly meshToTile = new Map<THREE.Object3D, TileVis>();
  private readonly interactive: THREE.Mesh[] = [];
  private readonly panelEl: HTMLDivElement;

  private state: FarmStateView | null = null;
  /** serverNow - Date.now() at the last fetch, so countdowns follow the server clock. */
  private clockOffset = 0;
  private selection: Selection | null = null;
  private selectedCrop: FarmCropId = 'sun_wheat';
  private busy = false;
  private fetching = false;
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
    this.groundGeo = new THREE.PlaneGeometry(TILE_W, TILE_D);
    this.groundGeo.rotateX(-Math.PI / 2);
    this.frameGeo = new THREE.PlaneGeometry(FRAME_W, FRAME_D);
    this.frameGeo.rotateX(-Math.PI / 2);
    this.ownedGeos.push(this.groundGeo, this.frameGeo);

    const flat = (color: number, extra: THREE.MeshBasicMaterialParameters = {}) => {
      const m = new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...extra });
      this.ownedMats.push(m);
      return m;
    };
    this.frameMats = { empty: flat(FRAME_COLORS.empty), mine: flat(FRAME_COLORS.mine), other: flat(FRAME_COLORS.other) };
    this.cursorMat = flat(0xfff2a8, { transparent: true, opacity: 0.55, depthWrite: false, polygonOffsetFactor: -3 });
    this.cursor = new THREE.Mesh(this.groundGeo, this.cursorMat);
    this.cursor.visible = false;
    this.cursor.scale.set(1.04, 1, 1.06);
    opts.scene.add(this.cursor);

    for (const anchor of FARM_PLOT_LAYOUT) this.plots.push(this.buildPlot(anchor.plotIndex, anchor.x, anchor.z));

    this.panelEl = document.createElement('div');
    this.panelEl.className = 'ui-panel';
    this.panelEl.setAttribute('role', 'dialog');
    this.panelEl.setAttribute('aria-label', '농장 장부');
    this.panelEl.style.cssText = `position:absolute;left:0;top:0;width:${PANEL_W}px;box-sizing:border-box;padding:10px 12px;pointer-events:auto;visibility:hidden;z-index:20;max-height:calc(100% - 24px);overflow-y:auto;overscroll-behavior:contain;font-family:Pretendard,sans-serif;color:var(--ui-text,#1E1E1E);display:flex;flex-direction:column;gap:8px;`;
    opts.overlayEl.appendChild(this.panelEl);

    void this.refresh();
  }

  // ───────────── Build ─────────────

  /** Middles of the plots this player owns. */
  ownPlots(): { x: number; z: number }[] {
    return this.state?.plots.filter((p) => p.isMine).map((p) => FARM_PLOT_LAYOUT[p.plotIndex]) ?? [];
  }

  private buildPlot(plotIndex: number, cx: number, cz: number): PlotVis {
    const frame = new THREE.Mesh(this.frameGeo, this.frameMats.empty);
    frame.position.set(cx, 0.015, cz);
    this.o.scene.add(frame);

    const tiles: TileVis[] = [];
    for (let i = 0; i < FARM_TILES_PER_PLOT; i++) {
      const col = i % 2;
      const row = i >> 1;
      const x = cx + (col - 0.5) * (TILE_W + TILE_GAP);
      const z = cz + (row - 0.5) * (TILE_D + TILE_GAP);
      const groundKey = 'soil_untilled';
      const ground = new THREE.Mesh(this.groundGeo, this.material(groundKey));
      ground.position.set(x, 0.03, z);
      this.o.scene.add(ground);
      const crop = new THREE.Mesh(this.o.unitPlane, this.material('crop_growing'));
      crop.position.set(x, 0, z + 0.2);
      crop.visible = false;
      crop.layers.enable(MIRROR_LAYER);
      this.o.scene.add(crop);
      const tile: TileVis = { plotIndex, tileIndex: i, x, z, ground, crop, groundKey, cropKey: '', cropScale: 1, phase: (plotIndex * 7 + i * 3) % 6.28, status: 'untilled' };
      tiles.push(tile);
      this.meshToTile.set(ground, tile);
      this.meshToTile.set(crop, tile);
      this.interactive.push(ground, crop);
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
    return { plotIndex, cx, cz, frame, tiles, badgeEl, ownerEl, waterEl, badgeKey: '' };
  }

  /** One shared material per texture key (tinted crop sprites included). */
  private material(key: string): THREE.MeshBasicMaterial {
    const hit = this.materials.get(key);
    if (hit) return hit;
    let tex = this.textures.get(key);
    if (!tex) {
      const made = createFarmFieldTexture(key);
      if (made) {
        this.textures.set(key, made);
        tex = made;
      }
    }
    const isSprite = key.startsWith('crop_');
    const mat = new THREE.MeshBasicMaterial({
      map: tex ?? null,
      color: tex ? 0xffffff : 0x8a6a40,
      alphaTest: isSprite ? 0.35 : 0,
      side: isSprite ? THREE.DoubleSide : THREE.FrontSide,
      polygonOffset: !isSprite,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.materials.set(key, mat);
    this.ownedMats.push(mat);
    this.o.onNewMaterial?.();
    return mat;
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
    vis.frame.material = view.isMine ? this.frameMats.mine : view.ownerNickname ? this.frameMats.other : this.frameMats.empty;

    let thirsty = false;
    for (const tv of view.tiles) {
      const tile = vis.tiles[tv.tileIndex];
      if (!tile) continue;
      tile.status = tv.status;
      const groundKey = tv.status === 'untilled' ? 'soil_untilled' : 'soil_tilled';
      if (groundKey !== tile.groundKey) {
        tile.groundKey = groundKey;
        tile.ground.material = this.material(groundKey);
      }
      const hasCrop = (tv.status === 'growing' || tv.status === 'needs_water' || tv.status === 'withered' || tv.status === 'ready') && isFarmCropId(tv.cropId);
      if (hasCrop) {
        const kind = tv.status === 'withered' ? 'crop_withered' : tv.status === 'ready' ? 'crop_ready' : tv.status === 'needs_water' ? 'crop_needs_water' : 'crop_growing';
        const key = `${kind}:${tv.cropId}`;
        if (key !== tile.cropKey) {
          tile.cropKey = key;
          tile.crop.material = this.material(key);
        }
        const progress = tv.totalStages > 1 ? tv.stage / (tv.totalStages - 1) : 1;
        tile.cropScale = tv.status === 'ready' || tv.status === 'withered' ? 1 : 0.55 + 0.4 * progress;
        tile.crop.visible = true;
      } else {
        tile.cropKey = '';
        tile.crop.visible = false;
      }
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

  // ───────────── Picking & selection ─────────────

  getInteractiveMeshes(): THREE.Mesh[] {
    return this.interactive;
  }

  pick(raycaster: THREE.Raycaster): FarmPick | null {
    const hits = raycaster.intersectObjects(this.interactive, false);
    for (const hit of hits) {
      if (!hit.object.visible) continue;
      const tile = this.meshToTile.get(hit.object);
      if (tile) return { plotIndex: tile.plotIndex, tileIndex: tile.tileIndex, distance: hit.distance };
    }
    return null;
  }

  /** Opens the ledger for a tile and returns a spot in front of it for the player to walk to. */
  select(plotIndex: number, tileIndex: number): { x: number; z: number } {
    const tile = this.plots[plotIndex]?.tiles[tileIndex];
    this.selection = { plotIndex, tileIndex };
    if (tile) {
      this.cursor.position.set(tile.x, 0.05, tile.z);
      this.cursor.visible = true;
    }
    this.renderPanel(true);
    // Beside the plot, never on someone's crops: behind it for the back row, in front of it for the front row.
    const plot = FARM_PLOT_LAYOUT[plotIndex];
    return { x: tile?.x ?? 0, z: (plot?.z ?? 0) + (tile && plot && tile.z < plot.z ? -2 : 2) };
  }

  closePanel() {
    this.stopWaterGame?.();
    if (!this.selection) return;
    this.selection = null;
    this.cursor.visible = false;
    this.panelKey = '';
    this.panelEl.style.visibility = 'hidden';
  }

  // ───────────── Actions ─────────────

  private async run(action: FarmActionName, body: FarmActionBody, done: (r: Awaited<ReturnType<FarmBackend['act']>>) => string) {
    if (this.busy || this.disposed || this.o.mayAct?.() === false) return;
    // Whatever the watering gauge was doing (timer, frame loop, hold flag) ends here, so the panel redraws on done or failure.
    this.stopWaterGame?.();
    this.busy = true;
    this.mutationSeq++;
    this.renderPanel();
    try {
      const sent = action === 'buy' && this.state?.nextPlotPrice != null ? { ...body, expectedPrice: this.state.nextPlotPrice } : body;
      const result = await this.o.backend.act(action, sent);
      if (this.disposed) return;
      this.mutationSeq++;
      if (this.state && result.myPlotCount !== undefined) {
        this.state.myPlotCount = result.myPlotCount;
        this.state.nextPlotPrice = result.nextPlotPrice ?? null;
        this.rev++;
        for (const plot of this.state.plots) this.applyPlot(plot); // Empty-plot price badges follow the new price.
      }
      this.applyPlot(result.plot);
      this.o.onNotice?.(done(result));
    } catch (err) {
      if (this.disposed) return;
      this.mutationSeq++;
      this.o.onNotice?.(err instanceof FarmActionError || err instanceof Error ? err.message : '농장 일을 처리하지 못했어요.');
      void this.refresh();
    } finally {
      this.busy = false;
      if (!this.disposed) this.renderPanel();
    }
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
   * Watering minigame: hold the button and the gauge fills in WATER_FILL_MS. Letting go at or past the line
   * waters the crop; letting go early only empties the gauge. No reward, no penalty.
   */
  private waterGame(onWatered: () => void, label = '꾹 눌러 물주기'): HTMLElement {
    this.stopWaterGame?.();
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:6px;';
    const track = document.createElement('div');
    track.style.cssText = 'position:relative;height:14px;border:2px solid var(--ui-text,#1E1E1E);background:var(--ui-panel-solid,#F4F1EA);box-sizing:border-box;overflow:hidden;';
    const fill = document.createElement('div');
    fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:0;background:var(--ui-text,#1E1E1E);';
    const line = document.createElement('div');
    line.style.cssText = `position:absolute;top:0;bottom:0;left:${WATER_TARGET * 100}%;width:2px;background:var(--ui-accent,#8B6914);`;
    track.append(fill, line);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ui-btn-point';
    btn.textContent = label;
    btn.disabled = this.busy;
    btn.style.cssText = 'min-height:44px;min-width:44px;width:100%;font-size:14px;touch-action:none;user-select:none;-webkit-user-select:none;';
    wrap.append(track, btn);

    let raf = 0;
    let startMs = 0;
    let holding = false;
    const level = () => (holding ? Math.min(1, (performance.now() - startMs) / WATER_FILL_MS) : 0);
    const draw = () => { fill.style.width = `${(level() * 100).toFixed(1)}%`; };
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
      draw();
      if (watered) onWatered();
      else this.o.onNotice?.('조금 더 꾹 눌러 물을 채워 주세요.');
    };
    const tick = () => {
      draw();
      if (level() >= 1) return finish(true);
      raf = requestAnimationFrame(tick);
    };
    const onUp = () => {
      if (!holding) return;
      finish(level() >= WATER_TARGET);
    };
    const onCancel = () => {
      if (!holding) return;
      detach();
      holding = false;
      this.waterHoldActive = false;
      draw();
    };
    btn.addEventListener('pointerdown', (ev) => {
      if (holding || this.busy || this.disposed) return;
      ev.preventDefault();
      holding = true;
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
      this.stopWaterGame = null;
    };
    return wrap;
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
    const farmingLevel = getLifeLicenses(normalizeLifeProfile(this.o.host.getProfile())).farming.level;
    const key = `${this.rev}|${sel.plotIndex}.${sel.tileIndex}|${goldNow}|${this.busy}|${this.selectedCrop}`;
    if (!force && key === this.panelKey) return;
    // A press on the watering button must not be rebuilt under the finger by a background refresh.
    // Only a finger really holding it counts: a finished or failed press leaves the panel free to redraw.
    if (!force && this.waterHoldActive) return;
    this.stopWaterGame?.();
    this.panelKey = key;
    this.liveEl = null;
    this.liveText = '';

    const nodes: HTMLElement[] = [];
    const title = plot.isMine ? `내 농장 ${sel.plotIndex + 1}번 · ${sel.tileIndex + 1}칸` : plot.ownerNickname ? `${plot.ownerNickname} 님의 농장` : `빈 땅 ${sel.plotIndex + 1}번`;
    nodes.push(this.line(title, true));

    const live = (text: () => string) => {
      const el = this.line(text());
      this.liveEl = { el, text };
      nodes.push(el);
    };
    const at = (ms: number | null) => (ms === null ? 0 : ms - this.now());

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
          nodes.push(this.btn('개간하기', 'cta', () => void this.run('till', { plotIndex: sel.plotIndex, tileIndex: sel.tileIndex }, () => '밭을 갈았어요.')));
          break;
        }
        case 'tilled': {
          nodes.push(this.line(gradeText));
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
          for (const id of FARM_CROP_IDS) {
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

  update(dt: number) {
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

    for (const plot of this.plots) {
      for (const t of plot.tiles) {
        if (!t.crop.visible) continue;
        const wobble = t.status === 'needs_water' ? Math.sin(this.time * 6 + t.phase) * 0.03 : 0;
        const pulse = t.status === 'ready' ? 1 + Math.sin(this.time * 3 + t.phase) * 0.035 : 1;
        const h = CROP_H * t.cropScale * pulse;
        t.crop.scale.set(h * CROP_ASPECT * (1 + wobble), h, 1);
      }
    }
    if (this.cursor.visible) this.cursorMat.opacity = 0.4 + Math.sin(this.time * 5) * 0.15;
    if (this.liveEl) {
      const text = this.liveEl.text();
      if (text !== this.liveText) {
        this.liveText = text;
        this.liveEl.el.textContent = text;
      }
    }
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
    const left = Math.max(8, Math.min(cssW - w - 8, p.sx - w / 2));
    const top = Math.max(8, Math.min(cssH - h - 8, p.sy - h - 10));
    this.panelEl.style.visibility = 'visible';
    this.panelEl.style.transform = `translate(${left.toFixed(0)}px,${top.toFixed(0)}px)`;
  }

  // ───────────── Cleanup ─────────────

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopWaterGame?.();
    for (const plot of this.plots) {
      this.o.scene.remove(plot.frame);
      for (const t of plot.tiles) {
        this.o.scene.remove(t.ground);
        this.o.scene.remove(t.crop);
      }
      plot.badgeEl.remove();
    }
    this.o.scene.remove(this.cursor);
    this.panelEl.remove();
    for (const g of this.ownedGeos) g.dispose();
    for (const m of this.ownedMats) m.dispose();
    for (const t of this.textures.values()) t.dispose();
    this.textures.clear();
    this.materials.clear();
    this.meshToTile.clear();
    this.interactive.length = 0;
    this.plots.length = 0;
  }
}
