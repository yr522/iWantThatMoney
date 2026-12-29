/**
 * Self-contained fishing subsystem for 2.5D fields that define `map.fishing` (`solaris_fishing`).
 * Owned by Field25DScene; borrows shared unitPlane and overlayEl and disposes all resources it creates.
 *
 * Draws waterfalls and runs the cast / bite / reel loop. The field draws the water itself (`fieldFloors.ts`)
 * and hands over the surfaces in view with `setWaterSurfaces`.
 */
import * as THREE from 'three';
import {
  castSpot, createFishingReelState, getFieldGroundY, isRareFishingCatch, rollFishingCatch, stepFishingReel,
  type FieldFishingConfig, type FieldMapDef, type FishingCatchRoll, type FishingReelState,
} from '@moratorium/shared';
import { audioManager } from './audioManager';
import {
  createBobberTexture,
  createFoamTexture,
  createSplashRingTexture,
  createWaterfallStreakTexture,
  createWaterfallTexture,
} from './fishingVisuals';
import { buildWaterfallGeometry } from './fishingTerrain';
import { MIRROR_LAYER } from './planarMirror';
import type { MineLootReward } from './mineController';

export type FishingState = 'idle' | 'waiting' | 'biting' | 'reeling';

export interface FishingHudSnapshot {
  state: FishingState;
  nearWater: boolean;
  biteRemainPct: number;
  recentCatch: { id: string; text: string; color: string } | null;
  /** Progress (0..100) of the reeling minigame; 0 outside it. */
  reelPct: number;
}

export interface FishingControllerOptions {
  fish?: import('@moratorium/shared').FishTransport;
  scene: THREE.Scene;
  unitPlane: THREE.PlaneGeometry;
  overlayEl: HTMLElement;
  map: FieldMapDef;
  cfg: FieldFishingConfig;
  initialLifeLevel: number;
  /** Asked before a cast and before a catch, like mining asks before a swing. */
  mayFish?: () => boolean;
  onHudChange?: (snapshot: FishingHudSnapshot) => void;
  onLootCollected?: (reward: MineLootReward) => { credited: number; capped: boolean } | void;
  onExpGain?: (exp: number, sourceName: string) => void;
  onNotice?: (text: string) => void;
}

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

const TOAST_TTL_MS = 2600;
const FLOATER_TTL_SEC = 0.85;
const WATERFALL_SCROLL_PER_SEC = 1.9;
/** The highlight threads fall faster than the body so the two layers never line up. */
const WATERFALL_STREAK_SCROLL_PER_SEC = 2.75;
/** How far the highlight layer sits in front of the main sheet, in metres. */
const WATERFALL_STREAK_FORWARD = 0.025;

interface Floater {
  el: HTMLDivElement;
  x: number;
  y: number;
  z: number;
  age: number;
}

interface WaterfallRuntime {
  sheetTex: THREE.Texture | null;
  streakTex: THREE.Texture | null;
  foamFlatTex: THREE.Texture | null;
  foamWallTex: THREE.Texture | null;
  foamFlat: THREE.Mesh;
  foamWall: THREE.Mesh;
  foamFlatMat: THREE.MeshBasicMaterial;
  foamWallMat: THREE.MeshBasicMaterial;
  phase: number;
}

interface ReelUi {
  root: HTMLDivElement;
  fishEl: HTMLDivElement;
  barEl: HTMLDivElement;
  fillEl: HTMLDivElement;
}

const REEL_TRACK_PX = 168;

export class FishingController {
  private readonly o: FishingControllerOptions;
  private lifeLevel: number;
  private state: FishingState = 'idle';
  private bobberX = 0;
  private bobberZ = 0;
  private castWaterY = 0;
  private castAtMs = 0;
  private biteAtMs = 0;
  private biteExpireMs = 0;
  private nearWater = false;
  /** Where `nearWater` was last worked out. */
  private checkedAt = { x: Infinity, z: Infinity };
  private seenAt = { x: Infinity, z: Infinity };
  private recentCatch: { id: string; text: string; color: string; atMs: number } | null = null;
  private catchSeq = 0;
  private hudDirty = true;
  private lastHudEmitMs = 0;

  /** Everything added to the scene, and every GPU resource created here (disposed in dispose()). */
  private readonly sceneObjects: THREE.Object3D[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private readonly waterMeshes: THREE.Mesh[] = [];
  /** Waterfall sheets, which hide water behind them from clicks. */
  private readonly solidMeshes: THREE.Mesh[] = [];
  private readonly waterfalls: WaterfallRuntime[] = [];

  private bobberMesh: THREE.Mesh;
  private ringMesh: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private ringAge = 99;
  private lineGeo: THREE.BufferGeometry;
  private lineMesh: THREE.Line;

  /** The catch rolled when the fish was hooked; paid out when it is landed. */
  private pendingCatch: FishingCatchRoll | null = null;
  private reel: FishingReelState | null = null;
  private reelEl: ReelUi | null = null;
  /** Z key and screen press are held independently; either one holds the bar up. */
  private reelHeld = { key: false, pointer: false };

  private biteBadgeEl: HTMLDivElement;
  private floaters: Floater[] = [];
  private disposed = false;

  constructor(opts: FishingControllerOptions) {
    this.o = opts;
    this.lifeLevel = opts.initialLifeLevel;

    // 1. Waterfalls: scrolling sheet + animated foam at the bottom contact line
    for (const wf of opts.cfg.waterfalls ?? []) this.buildWaterfall(wf);

    // 2. Bobber
    const bobberTex = this.ownTex(createBobberTexture());
    const bobberMat = this.ownMat(new THREE.MeshBasicMaterial({
      map: bobberTex ?? undefined,
      color: bobberTex ? 0xffffff : 0xd93636,
      transparent: true,
      alphaTest: 0.1,
    }));
    this.bobberMesh = this.add(new THREE.Mesh(opts.unitPlane, bobberMat));
    this.bobberMesh.scale.set(0.45, 0.45, 1);
    this.bobberMesh.layers.enable(MIRROR_LAYER);
    this.bobberMesh.visible = false;

    // 3. Splash ripple ring
    const ringTex = this.ownTex(createSplashRingTexture());
    this.ringMat = this.ownMat(new THREE.MeshBasicMaterial({
      map: ringTex ?? undefined,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    this.ringMesh = this.add(new THREE.Mesh(opts.unitPlane, this.ringMat));
    this.ringMesh.rotation.x = -Math.PI / 2;
    this.ringMesh.visible = false;

    // 4. Fishing line from player hand to bobber
    this.lineGeo = this.ownGeo(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]));
    const lineMat = this.ownMat(new THREE.LineBasicMaterial({ color: 0xeae4d3, transparent: true, opacity: 0.85 }));
    this.lineMesh = this.add(new THREE.Line(this.lineGeo, lineMat));
    this.lineMesh.visible = false;
    this.lineMesh.frustumCulled = false;

    // 5. Floating bite prompt badge
    this.biteBadgeEl = document.createElement('div');
    this.biteBadgeEl.className = 'mine-node-tag';
    this.biteBadgeEl.style.display = 'none';
    this.biteBadgeEl.style.pointerEvents = 'none';
    this.biteBadgeEl.innerHTML = `<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>`;
    opts.overlayEl.appendChild(this.biteBadgeEl);
  }

  private ownGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private ownMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private ownTex<T extends THREE.Texture | null>(t: T): T {
    if (t) this.textures.push(t);
    return t;
  }

  private add<T extends THREE.Object3D>(obj: T): T {
    this.o.scene.add(obj);
    this.sceneObjects.push(obj);
    return obj;
  }

  private buildWaterfall(wf: { minX: number; maxX: number; z: number; topY: number; bottomY: number }) {
    const sheetTex = this.ownTex(createWaterfallTexture());
    const sheetMat = this.ownMat(new THREE.MeshBasicMaterial({
      map: sheetTex ?? undefined,
      color: sheetTex ? 0xffffff : 0x6fbde3,
      transparent: true,
      opacity: sheetTex ? 1 : 0.6,
      side: THREE.DoubleSide,
      // A thin sheet has no back to sort against: one pass is enough and halves the fill cost.
      forceSinglePass: true,
      depthWrite: false,
    }));
    const sheet = this.add(new THREE.Mesh(this.ownGeo(buildWaterfallGeometry(wf)), sheetMat));
    sheet.renderOrder = 1;
    sheet.layers.enable(MIRROR_LAYER);
    this.solidMeshes.push(sheet);

    // Second, faster layer of bright threads just in front of the body, at a different UV scale.
    const streakTex = this.ownTex(createWaterfallStreakTexture());
    if (streakTex) {
      streakTex.repeat.set(0.7, 1.35);
      const streakMat = this.ownMat(new THREE.MeshBasicMaterial({
        map: streakTex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
      }));
      const streaks = this.add(new THREE.Mesh(this.ownGeo(buildWaterfallGeometry(wf, WATERFALL_STREAK_FORWARD)), streakMat));
      streaks.renderOrder = 1;
      streaks.layers.enable(MIRROR_LAYER);
    }

    const width = wf.maxX - wf.minX;
    const cx = (wf.minX + wf.maxX) / 2;
    const foamFlatTex = this.ownTex(createFoamTexture());
    const foamWallTex = this.ownTex(foamFlatTex ? foamFlatTex.clone() : null);
    if (foamFlatTex) foamFlatTex.repeat.set(Math.max(1, Math.round(width + 0.8)), 1);
    if (foamWallTex) {
      foamWallTex.repeat.set(Math.max(1, Math.round(width + 0.4)), 1);
      foamWallTex.needsUpdate = true;
    }
    const foamMat = (tex: THREE.Texture | null) => this.ownMat(new THREE.MeshBasicMaterial({
      map: tex ?? undefined,
      color: tex ? 0xffffff : 0xf4fbff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
    const foamFlatMat = foamMat(foamFlatTex);
    const foamWallMat = foamMat(foamWallTex);

    // Flat foam patch on the lower water surface, spreading out from the impact line
    const flatGeo = this.ownGeo(new THREE.PlaneGeometry(width + 0.8, 0.9));
    flatGeo.rotateX(-Math.PI / 2);
    const foamFlat = this.add(new THREE.Mesh(flatGeo, foamFlatMat));
    foamFlat.position.set(cx, wf.bottomY + 0.015, wf.z + 0.62);
    foamFlat.renderOrder = 2;

    // Upright foam curtain where the sheet hits the water (bottom-anchored)
    const wallGeo = this.ownGeo(new THREE.PlaneGeometry(width + 0.4, 0.5));
    wallGeo.translate(0, 0.25, 0);
    const foamWall = this.add(new THREE.Mesh(wallGeo, foamWallMat));
    foamWall.position.set(cx, wf.bottomY - 0.04, wf.z + 0.26);
    foamWall.renderOrder = 2;
    foamWall.layers.enable(MIRROR_LAYER);

    this.waterfalls.push({ sheetTex, streakTex, foamFlatTex, foamWallTex, foamFlat, foamWall, foamFlatMat, foamWallMat, phase: 0 });
  }

  public setLifeLevel(lv: number) {
    this.lifeLevel = Math.max(1, Math.floor(lv || 1));
  }

  public isActive(): boolean {
    return this.state !== 'idle';
  }

  public isBiting(): boolean {
    return this.state === 'biting';
  }

  public isReeling(): boolean {
    return this.state === 'reeling';
  }

  /** Z key (default) or a press on the screen/bar: while held the bar rises, otherwise it sinks. */
  public setReelHeld(held: boolean, source: 'key' | 'pointer' = 'key'): void {
    if (this.reelHeld[source] === held) return;
    this.reelHeld[source] = held;
    if (this.reel) this.o.fish?.({ op: 'hold', held: this.reelHeld.key || this.reelHeld.pointer });
    if (this.reel) this.reel.holding = this.reelHeld.key || this.reelHeld.pointer;
  }

  /** Clickable water of the floor in view, for fields that draw it themselves. */
  public setWaterSurfaces(meshes: readonly THREE.Mesh[]): void {
    this.waterMeshes.splice(0, this.waterMeshes.length, ...meshes);
  }

  /** Where the ray meets the water in view, unless something nearer than `blockedAt` or a waterfall hides it. */
  public pickWater(raycaster: THREE.Raycaster, blockedAt: number): { x: number; z: number } | null {
    const hit = raycaster.intersectObjects(this.waterMeshes, false)[0];
    if (!hit) return null;
    const falls = raycaster.intersectObjects(this.solidMeshes, false).find((b) => b.object.visible)?.distance ?? Infinity;
    return hit.distance < Math.min(blockedAt, falls) - 1e-4 ? { x: hit.point.x, z: hit.point.z } : null;
  }

  public handleZPress(playerX: number, playerZ: number): void {
    if (this.disposed) return;
    // While reeling, Z is held rather than pressed again: the scene reports it through setReelHeld.
    if (this.state === 'reeling') return;
    if (this.state === 'biting') {
      this.reelIn();
      return;
    }
    if (this.state === 'waiting') {
      this.cancel(true);
      return;
    }
    this.tryCast(playerX, playerZ);
  }

  public handleLakeClick(playerX: number, playerZ: number, clickWorld: { x: number; z: number }): void {
    if (this.disposed) return;
    if (this.state === 'reeling') return;
    if (this.state === 'biting') {
      this.reelIn();
      return;
    }
    if (this.state === 'waiting') {
      return;
    }
    this.tryCast(playerX, playerZ, clickWorld);
  }

  public cancel(quiet = false): void {
    if (this.state === 'idle') return;
    this.o.fish?.({ op: 'cancel' });
    this.state = 'idle';
    this.bobberMesh.visible = false;
    this.lineMesh.visible = false;
    this.biteBadgeEl.style.display = 'none';
    this.endReel();
    this.hudDirty = true;
    if (!quiet) this.o.onNotice?.('낚시를 중단했어요.');
  }

  private tryCast(playerX: number, playerZ: number, clickWorld?: { x: number; z: number }): void {
    if (!castSpot(this.o.map, playerX, playerZ)) {
      this.o.onNotice?.('물가 가까이에서 낚싯대를 던져 주세요.');
      return;
    }
    const spot = castSpot(this.o.map, playerX, playerZ, clickWorld);
    if (!spot) {
      this.o.onNotice?.('거기까지는 줄이 안 닿아요. 조금 더 가까운 물을 눌러 주세요.');
      return;
    }
    if (this.o.mayFish && !this.o.mayFish()) return;
    this.bobberX = spot.x;
    this.bobberZ = spot.z;
    this.castWaterY = spot.waterY;
    const now = performance.now();
    this.castAtMs = now;
    const waitSec = this.o.cfg.minWaitSec + Math.random() * Math.max(0, this.o.cfg.maxWaitSec - this.o.cfg.minWaitSec);
    this.biteAtMs = now + waitSec * 1000;
    this.biteExpireMs = this.biteAtMs + this.o.cfg.biteWindowSec * 1000;
    this.state = 'waiting';
    if (this.o.fish) {
      this.biteAtMs = Infinity;
      if (!this.o.fish({ op: 'cast' }, reply => {
        if (this.disposed || this.state === 'idle') return;
        if (reply.state === 'waiting') {
          this.biteAtMs = performance.now() + reply.waitMs;
          this.biteExpireMs = this.biteAtMs + this.o.cfg.biteWindowSec * 1000;
        } else if (reply.state === 'caught') this.landCatch(reply.roll);
        else if (reply.state === 'reeling') {
          this.reel = reply.reel;
          if (this.state !== 'reeling') { this.state = 'reeling'; this.showReel(); this.hudDirty = true; }
          this.drawReel();
        } else this.cancel();
      })) return this.cancel();
    }
    this.bobberMesh.visible = true;
    this.lineMesh.visible = true;
    this.triggerRing(this.bobberX, this.bobberZ);
    audioManager.play('cast');
    this.hudDirty = true;
  }

  private reelIn(): void {
    if (this.state !== 'biting') return;
    if (this.o.mayFish && !this.o.mayFish()) return this.cancel(true);
    if (this.o.fish) {
      this.biteBadgeEl.style.display = 'none';
      this.state = 'waiting';
      this.biteAtMs = Infinity;
      if (!this.o.fish({ op: 'hook', held: this.reelHeld.key || this.reelHeld.pointer })) this.cancel();
      return;
    }
    const roll = rollFishingCatch(this.lifeLevel, this.o.cfg.enhanceStoneChance);
    this.biteBadgeEl.style.display = 'none';
    this.triggerRing(this.bobberX, this.bobberZ);
    // Common fish come in at once; a rare or epic one has to be reeled in first.
    if (isRareFishingCatch(roll.rarity)) {
      this.pendingCatch = roll;
      this.reel = createFishingReelState(roll.rarity as 'rare' | 'epic', this.lifeLevel);
      this.reel.holding = this.reelHeld.key || this.reelHeld.pointer;
      this.state = 'reeling';
      this.showReel();
      this.hudDirty = true;
      return;
    }
    this.landCatch(roll);
  }

  private landCatch(roll: FishingCatchRoll): void {
    this.state = 'idle';
    this.endReel();
    this.bobberMesh.visible = false;
    this.lineMesh.visible = false;

    const res = this.o.onLootCollected?.({
      kind: 'life_material',
      materialId: roll.materialId,
      name: roll.name,
      color: roll.color,
      amount: 1,
    });
    if (roll.enhanceStone) {
      this.o.onLootCollected?.({
        kind: 'enhance_stone',
        name: '강화석',
        color: '#7FD6C2',
        amount: 1,
      });
    }
    this.o.onExpGain?.(roll.lifeExp, roll.name);
    audioManager.play('splash');

    const suffix = res && res.capped ? ' (가득 참)' : '';
    const extra = roll.enhanceStone ? ' + 강화석 1' : '';
    const text = `${roll.name} 1마리${extra}${suffix}`;
    this.recentCatch = { id: `fish_${++this.catchSeq}`, text, color: roll.color, atMs: performance.now() };
    this.spawnFloater(`+${roll.name}`, this.bobberX, this.castWaterY + 0.75, this.bobberZ, roll.color);
    this.hudDirty = true;
  }

  // ───────────── Reeling minigame ─────────────

  private showReel(): void {
    if (!this.reelEl) {
      const root = document.createElement('div');
      root.setAttribute('data-fishing-reel', 'true');
      root.style.cssText = 'position:absolute;left:50%;bottom:calc(88px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 14px;background:var(--ui-panel-solid,#F4F1EA);border:2px solid var(--ui-text,#1E1E1E);color:var(--ui-text,#1E1E1E);pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;z-index:900;';
      const title = document.createElement('div');
      title.textContent = '대어 낚시! [Z / 화면 누르기 유지]';
      title.style.cssText = 'font:800 max(12px,0.8rem) Pretendard,sans-serif;white-space:nowrap;';
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;align-items:stretch;';
      const track = document.createElement('div');
      track.style.cssText = `position:relative;width:34px;height:${REEL_TRACK_PX}px;border:2px solid var(--ui-text,#1E1E1E);background:var(--ui-sunken,#ECE8DD);box-sizing:border-box;overflow:hidden;`;
      const barEl = document.createElement('div');
      barEl.style.cssText = 'position:absolute;left:0;right:0;background:var(--ui-line-strong,rgba(30,30,30,.55));border-top:2px solid var(--ui-text,#1E1E1E);border-bottom:2px solid var(--ui-text,#1E1E1E);box-sizing:border-box;';
      const fishEl = document.createElement('div');
      fishEl.textContent = '🐟';
      fishEl.style.cssText = 'position:absolute;left:0;right:0;text-align:center;font-size:18px;line-height:20px;height:20px;margin-top:-10px;';
      track.append(barEl, fishEl);
      const gauge = document.createElement('div');
      gauge.style.cssText = `position:relative;width:12px;height:${REEL_TRACK_PX}px;border:2px solid var(--ui-text,#1E1E1E);background:var(--ui-panel-solid,#F4F1EA);box-sizing:border-box;overflow:hidden;`;
      const fillEl = document.createElement('div');
      fillEl.style.cssText = 'position:absolute;left:0;right:0;bottom:0;background:var(--ui-text,#1E1E1E);';
      gauge.appendChild(fillEl);
      row.append(track, gauge);
      root.append(title, row);
      root.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.setReelHeld(true, 'pointer'); });
      const release = () => this.setReelHeld(false, 'pointer');
      root.addEventListener('pointerup', release);
      root.addEventListener('pointercancel', release);
      root.addEventListener('pointerleave', release);
      root.addEventListener('contextmenu', (ev) => ev.preventDefault());
      this.o.overlayEl.appendChild(root);
      this.reelEl = { root, fishEl, barEl, fillEl };
    }
    this.reelEl.root.style.display = 'flex';
    this.drawReel();
  }

  private drawReel(): void {
    const ui = this.reelEl;
    const r = this.reel;
    if (!ui || !r) return;
    // 0 is the bottom of the track, so positions are flipped for CSS.
    ui.barEl.style.top = `${((1 - r.barPos - r.barSize) * 100).toFixed(2)}%`;
    ui.barEl.style.height = `${(r.barSize * 100).toFixed(2)}%`;
    ui.fishEl.style.top = `${((1 - r.fishPos) * 100).toFixed(2)}%`;
    ui.fillEl.style.height = `${(r.progress * 100).toFixed(1)}%`;
  }

  private endReel(): void {
    this.reel = null;
    this.pendingCatch = null;
    this.reelHeld.pointer = false;
    if (this.reelEl) this.reelEl.root.style.display = 'none';
  }

  private triggerRing(x: number, z: number): void {
    this.ringAge = 0;
    this.ringMesh.position.set(x, this.castWaterY + 0.02, z);
    this.ringMesh.visible = true;
  }

  private spawnFloater(text: string, x: number, y: number, z: number, color: string): void {
    const el = document.createElement('div');
    el.className = 'mine-floater';
    el.style.display = 'none';
    el.textContent = text;
    el.style.color = color;
    this.o.overlayEl.appendChild(el);
    this.floaters.push({ el, x, y, z, age: 0 });
  }

  public update(dt: number, playerX: number, playerZ: number, playerY: number): void {
    if (this.disposed) return;
    const now = performance.now();
    // Every few steps while walking, and once more where the player stops.
    const off = Math.hypot(playerX - this.checkedAt.x, playerZ - this.checkedAt.z);
    const stopped = playerX === this.seenAt.x && playerZ === this.seenAt.z;
    this.seenAt = { x: playerX, z: playerZ };
    if (off > 0.2 || (stopped && off > 0)) {
      this.checkedAt = { x: playerX, z: playerZ };
      const near = castSpot(this.o.map, playerX, playerZ) !== null;
      if (near !== this.nearWater) {
        this.nearWater = near;
        this.hudDirty = true;
      }
    }

    if (this.recentCatch && now - this.recentCatch.atMs > TOAST_TTL_MS) {
      this.recentCatch = null;
      this.hudDirty = true;
    }

    if (this.state === 'reeling' && this.reel && this.pendingCatch) {
      const result = stepFishingReel(this.reel, dt);
      this.drawReel();
      if (result === 'caught') {
        const roll = this.pendingCatch;
        this.landCatch(roll);
      } else if (result === 'escaped') {
        this.state = 'idle';
        this.endReel();
        this.bobberMesh.visible = false;
        this.lineMesh.visible = false;
        this.o.onNotice?.('대어가 줄을 끊고 달아났어요!');
        this.hudDirty = true;
      }
    }

    if (this.state === 'waiting' && now >= this.biteAtMs) {
      this.state = 'biting';
      this.triggerRing(this.bobberX, this.bobberZ);
      audioManager.play('bite');
      this.hudDirty = true;
    } else if (this.state === 'biting' && now >= this.biteExpireMs) {
      this.state = 'idle';
      this.bobberMesh.visible = false;
      this.lineMesh.visible = false;
      this.biteBadgeEl.style.display = 'none';
      this.o.onNotice?.('입질을 놓쳤어요! 다시 낚싯대를 던져 보세요.');
      this.hudDirty = true;
    }

    for (const wf of this.waterfalls) {
      wf.phase += dt;
      if (wf.sheetTex) wf.sheetTex.offset.y = (wf.sheetTex.offset.y + dt * WATERFALL_SCROLL_PER_SEC) % 1;
      if (wf.streakTex) {
        wf.streakTex.offset.y = (wf.streakTex.offset.y + dt * WATERFALL_STREAK_SCROLL_PER_SEC) % 1;
        wf.streakTex.offset.x = 0.04 * Math.sin(wf.phase * 0.6);
      }
      if (wf.foamFlatTex) wf.foamFlatTex.offset.x = (wf.foamFlatTex.offset.x + dt * 0.35) % 1;
      if (wf.foamWallTex) wf.foamWallTex.offset.x = (wf.foamWallTex.offset.x - dt * 0.55 + 1) % 1;
      const pulse = Math.sin(wf.phase * 7.5);
      wf.foamWall.scale.set(1, 0.85 + pulse * 0.18, 1);
      wf.foamFlat.scale.set(1, 1, 0.9 + Math.sin(wf.phase * 4.3) * 0.12);
      wf.foamWallMat.opacity = 0.78 + pulse * 0.14;
      wf.foamFlatMat.opacity = 0.72 + Math.sin(wf.phase * 5.1 + 1.3) * 0.12;
    }

    // Bobber & fishing line animation (heights follow the cast zone's surface)
    if (this.state !== 'idle') {
      const elapsed = (now - this.castAtMs) / 1000;
      const wy = this.castWaterY;
      const bobY = this.state === 'biting'
        ? wy - 0.03 + Math.sin(elapsed * 26) * 0.1
        : wy + 0.08 + Math.sin(elapsed * 3.5) * 0.03;
      this.bobberMesh.position.set(this.bobberX, bobY, this.bobberZ);

      const posAttr = this.lineGeo.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, playerX, playerY + 1.15, playerZ);
      posAttr.setXYZ(1, this.bobberX, bobY + 0.12, this.bobberZ);
      posAttr.needsUpdate = true;
    }

    // Water splash ring animation
    if (this.ringMesh.visible) {
      this.ringAge += dt;
      const life = 0.65;
      if (this.ringAge >= life) {
        this.ringMesh.visible = false;
      } else {
        const t = this.ringAge / life;
        const s = 0.55 + t * 1.45;
        this.ringMesh.scale.set(s, s, 1);
        this.ringMat.opacity = (1 - t) * 0.85;
      }
    }

    for (const f of this.floaters) f.age += dt;

    if (this.hudDirty || ((this.state === 'biting' || this.state === 'reeling') && now - this.lastHudEmitMs > 60)) {
      this.hudDirty = false;
      this.lastHudEmitMs = now;
      const biteRemainPct = this.state === 'biting'
        ? Math.max(0, Math.min(100, ((this.biteExpireMs - now) / Math.max(1, this.biteExpireMs - this.biteAtMs)) * 100))
        : 0;
      this.o.onHudChange?.({
        state: this.state,
        nearWater: this.nearWater,
        biteRemainPct,
        reelPct: this.state === 'reeling' && this.reel ? Math.round(this.reel.progress * 100) : 0,
        recentCatch: this.recentCatch ? { id: this.recentCatch.id, text: this.recentCatch.text, color: this.recentCatch.color } : null,
      });
    }
  }

  public projectOverlay(project: ProjectFn, cssW: number, cssH: number): void {
    if (this.disposed) return;
    if (this.state === 'biting') {
      const p = project(this.bobberX, this.castWaterY + 0.72, this.bobberZ, cssW, cssH);
      if (p) {
        this.biteBadgeEl.style.display = 'block';
        this.biteBadgeEl.style.left = `${p.sx}px`;
        this.biteBadgeEl.style.top = `${p.sy}px`;
      } else {
        this.biteBadgeEl.style.display = 'none';
      }
    } else {
      this.biteBadgeEl.style.display = 'none';
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      if (f.age >= FLOATER_TTL_SEC) {
        f.el.remove();
        this.floaters.splice(i, 1);
        continue;
      }
      const p = project(f.x, f.y + f.age * 1.1, f.z, cssW, cssH);
      if (p) {
        f.el.style.display = 'block';
        f.el.style.left = `${p.sx}px`;
        f.el.style.top = `${p.sy}px`;
        f.el.style.opacity = `${Math.max(0, 1 - f.age / FLOATER_TTL_SEC)}`;
      } else {
        f.el.style.display = 'none';
      }
    }
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const obj of this.sceneObjects) this.o.scene.remove(obj);
    this.sceneObjects.length = 0;
    this.waterMeshes.length = 0;
    this.solidMeshes.length = 0;
    this.waterfalls.length = 0;
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.textures.length = 0;
    if (this.state !== 'idle') this.o.fish?.({ op: 'cancel' });
    this.biteBadgeEl.remove();
    this.reelEl?.root.remove();
    this.reelEl = null;
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
  }
}
