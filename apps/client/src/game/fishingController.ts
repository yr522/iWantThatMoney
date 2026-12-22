/**
 * Self-contained fishing subsystem for 2.5D fields that define `map.fishing` (`solaris_fishing`).
 * Owned by Field25DScene; borrows shared unitPlane and overlayEl and disposes all resources it creates.
 */
import * as THREE from 'three';
import {
  computeCastTarget,
  getLakeOctagonVertices,
  isNearLakeShore,
  isPointInLake,
  rollFishingCatch,
  type FieldFishingConfig,
  type FieldMapDef,
} from '@moratorium/shared';
import { audioManager } from './audioManager';
import {
  createBobberTexture,
  createLakeBankTexture,
  createLakeWaterTexture,
  createSplashRingTexture,
} from './fishingVisuals';
import type { MineLootReward } from './mineController';

export type FishingState = 'idle' | 'waiting' | 'biting';

export interface FishingHudSnapshot {
  state: FishingState;
  nearWater: boolean;
  biteRemainPct: number;
  recentCatch: { id: string; text: string; color: string } | null;
}

export interface FishingControllerOptions {
  scene: THREE.Scene;
  unitPlane: THREE.PlaneGeometry;
  overlayEl: HTMLElement;
  map: FieldMapDef;
  cfg: FieldFishingConfig;
  initialLifeLevel: number;
  onHudChange?: (snapshot: FishingHudSnapshot) => void;
  onLootCollected?: (reward: MineLootReward) => { credited: number; capped: boolean } | void;
  onExpGain?: (exp: number, sourceName: string) => void;
  onNotice?: (text: string) => void;
}

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

const TOAST_TTL_MS = 2600;
const FLOATER_TTL_SEC = 0.85;
export const LAKE_WATER_Y = -0.42;
const LAKE_BOTTOM_Y = -0.78;
const BANK_INSET = 0.28;

interface Floater {
  el: HTMLDivElement;
  x: number;
  y: number;
  z: number;
  age: number;
}

export class FishingController {
  private readonly o: FishingControllerOptions;
  private lifeLevel: number;
  private state: FishingState = 'idle';
  private bobberX = 0;
  private bobberZ = 0;
  private castAtMs = 0;
  private biteAtMs = 0;
  private biteExpireMs = 0;
  private nearWater = false;
  private recentCatch: { id: string; text: string; color: string; atMs: number } | null = null;
  private catchSeq = 0;
  private hudDirty = true;
  private lastHudEmitMs = 0;

  private lakeMesh: THREE.Mesh;
  private lakeGeo: THREE.BufferGeometry;
  private lakeMat: THREE.MeshBasicMaterial;
  private lakeTex: THREE.Texture | null;

  private bankMesh: THREE.Mesh;
  private bankGeo: THREE.BufferGeometry;
  private bankMat: THREE.MeshBasicMaterial;
  private bankTex: THREE.Texture | null;

  private bobberMesh: THREE.Mesh;
  private bobberMat: THREE.MeshBasicMaterial;
  private bobberTex: THREE.Texture | null;

  private ringMesh: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private ringTex: THREE.Texture | null;
  private ringAge = 99;

  private lineGeo: THREE.BufferGeometry;
  private lineMat: THREE.LineBasicMaterial;
  private lineMesh: THREE.Line;

  private biteBadgeEl: HTMLDivElement;
  private floaters: Floater[] = [];
  private disposed = false;

  constructor(opts: FishingControllerOptions) {
    this.o = opts;
    this.lifeLevel = opts.initialLifeLevel;

    // 1a. Sloped 8-sided inner bank walls (from y=0 rim down to y=LAKE_BOTTOM_Y)
    const outer = getLakeOctagonVertices(opts.cfg, 0);
    const inner = getLakeOctagonVertices(opts.cfg, BANK_INSET);
    const bankPos: number[] = [];
    const bankUvs: number[] = [];
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      const o0 = outer[i];
      const o1 = outer[j];
      const n0 = inner[i];
      const n1 = inner[j];
      const uLen = Math.max(1, Math.hypot(o1.x - o0.x, o1.z - o0.z) / 1.8);
      bankPos.push(
        o0.x, 0.005, o0.z,  o1.x, 0.005, o1.z,  n1.x, LAKE_BOTTOM_Y, n1.z,
        o0.x, 0.005, o0.z,  n1.x, LAKE_BOTTOM_Y, n1.z,  n0.x, LAKE_BOTTOM_Y, n0.z,
      );
      bankUvs.push(0, 1, uLen, 1, uLen, 0, 0, 1, uLen, 0, 0, 0);
    }
    this.bankGeo = new THREE.BufferGeometry();
    this.bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPos, 3));
    this.bankGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bankUvs, 2));
    this.bankTex = createLakeBankTexture();
    this.bankMat = new THREE.MeshBasicMaterial({
      map: this.bankTex ?? undefined,
      color: this.bankTex ? 0xffffff : 0x755b3e,
      side: THREE.DoubleSide,
    });
    this.bankMesh = new THREE.Mesh(this.bankGeo, this.bankMat);
    opts.scene.add(this.bankMesh);

    // 1b. Recessed octagonal water surface at y = LAKE_WATER_Y
    const waterVerts = getLakeOctagonVertices(opts.cfg, BANK_INSET * 0.45);
    const waterShape = new THREE.Shape();
    waterVerts.forEach((v, i) => (i === 0 ? waterShape.moveTo(v.x, -v.z) : waterShape.lineTo(v.x, -v.z)));
    waterShape.closePath();
    this.lakeGeo = new THREE.ShapeGeometry(waterShape);
    this.lakeGeo.rotateX(-Math.PI / 2);
    const wPos = this.lakeGeo.getAttribute('position') as THREE.BufferAttribute;
    const wUvs = new Float32Array(wPos.count * 2);
    for (let i = 0; i < wPos.count; i++) {
      wUvs[i * 2] = wPos.getX(i) / 3.2;
      wUvs[i * 2 + 1] = wPos.getZ(i) / 3.2;
    }
    this.lakeGeo.setAttribute('uv', new THREE.BufferAttribute(wUvs, 2));
    this.lakeTex = createLakeWaterTexture();
    this.lakeMat = new THREE.MeshBasicMaterial({
      map: this.lakeTex ?? undefined,
      color: this.lakeTex ? 0xffffff : 0x255a7d,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    this.lakeMesh = new THREE.Mesh(this.lakeGeo, this.lakeMat);
    this.lakeMesh.position.y = LAKE_WATER_Y;
    opts.scene.add(this.lakeMesh);

    // 2. Bobber mesh
    this.bobberTex = createBobberTexture();
    this.bobberMat = new THREE.MeshBasicMaterial({
      map: this.bobberTex ?? undefined,
      color: this.bobberTex ? 0xffffff : 0xd93636,
      transparent: true,
      alphaTest: 0.1,
    });
    this.bobberMesh = new THREE.Mesh(opts.unitPlane, this.bobberMat);
    this.bobberMesh.scale.set(0.45, 0.45, 1);
    this.bobberMesh.visible = false;
    opts.scene.add(this.bobberMesh);

    // 3. Water splash ripple ring
    this.ringTex = createSplashRingTexture();
    this.ringMat = new THREE.MeshBasicMaterial({
      map: this.ringTex ?? undefined,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.ringMesh = new THREE.Mesh(opts.unitPlane, this.ringMat);
    this.ringMesh.rotation.x = -Math.PI / 2;
    this.ringMesh.visible = false;
    opts.scene.add(this.ringMesh);

    // 4. Fishing line from player hand to bobber
    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.lineMat = new THREE.LineBasicMaterial({ color: 0xeae4d3, transparent: true, opacity: 0.85 });
    this.lineMesh = new THREE.Line(this.lineGeo, this.lineMat);
    this.lineMesh.visible = false;
    opts.scene.add(this.lineMesh);

    // 5. Floating bite prompt badge
    this.biteBadgeEl = document.createElement('div');
    this.biteBadgeEl.className = 'mine-node-tag';
    this.biteBadgeEl.style.display = 'none';
    this.biteBadgeEl.style.pointerEvents = 'none';
    this.biteBadgeEl.innerHTML = `<span class="mine-node-badge" style="background:#b3262e;color:#f4f1ea;border-color:#1e1e1e;">! 입질! [Z / 클릭]</span>`;
    opts.overlayEl.appendChild(this.biteBadgeEl);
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

  public isLakeClick(x: number, z: number): boolean {
    return isPointInLake(this.o.cfg, x, z);
  }

  public handleZPress(playerX: number, playerZ: number): void {
    if (this.disposed) return;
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
    this.state = 'idle';
    this.bobberMesh.visible = false;
    this.lineMesh.visible = false;
    this.biteBadgeEl.style.display = 'none';
    this.hudDirty = true;
    if (!quiet) this.o.onNotice?.('낚시를 중단했어요.');
  }

  private tryCast(playerX: number, playerZ: number, clickWorld?: { x: number; z: number }): void {
    if (!isNearLakeShore(this.o.cfg, playerX, playerZ)) {
      this.o.onNotice?.('호수 물가 가까이에서 낚싯대를 던져 주세요.');
      return;
    }
    const target = computeCastTarget(this.o.cfg, playerX, playerZ, clickWorld);
    this.bobberX = target.x;
    this.bobberZ = target.z;
    const now = performance.now();
    this.castAtMs = now;
    const waitSec = this.o.cfg.minWaitSec + Math.random() * Math.max(0, this.o.cfg.maxWaitSec - this.o.cfg.minWaitSec);
    this.biteAtMs = now + waitSec * 1000;
    this.biteExpireMs = this.biteAtMs + this.o.cfg.biteWindowSec * 1000;
    this.state = 'waiting';
    this.bobberMesh.visible = true;
    this.lineMesh.visible = true;
    this.triggerRing(this.bobberX, this.bobberZ);
    audioManager.playMagic();
    this.hudDirty = true;
  }

  private reelIn(): void {
    if (this.state !== 'biting') return;
    const roll = rollFishingCatch(this.lifeLevel, this.o.cfg.enhanceStoneChance);
    this.state = 'idle';
    this.bobberMesh.visible = false;
    this.lineMesh.visible = false;
    this.biteBadgeEl.style.display = 'none';
    this.triggerRing(this.bobberX, this.bobberZ);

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
    audioManager.playCoin();

    const suffix = res && res.capped ? ' (가득 참)' : '';
    const extra = roll.enhanceStone ? ' + 강화석 1' : '';
    const text = `${roll.name} 1마리${extra}${suffix}`;
    this.recentCatch = { id: `fish_${++this.catchSeq}`, text, color: roll.color, atMs: performance.now() };
    this.spawnFloater(`+${roll.name}`, this.bobberX, LAKE_WATER_Y + 0.75, this.bobberZ, roll.color);
    this.hudDirty = true;
  }

  private triggerRing(x: number, z: number): void {
    this.ringAge = 0;
    this.ringMesh.position.set(x, LAKE_WATER_Y + 0.02, z);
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
    const near = isNearLakeShore(this.o.cfg, playerX, playerZ);
    if (near !== this.nearWater) {
      this.nearWater = near;
      this.hudDirty = true;
    }

    if (this.recentCatch && now - this.recentCatch.atMs > TOAST_TTL_MS) {
      this.recentCatch = null;
      this.hudDirty = true;
    }

    if (this.state === 'waiting' && now >= this.biteAtMs) {
      this.state = 'biting';
      this.triggerRing(this.bobberX, this.bobberZ);
      audioManager.playMagic();
      this.hudDirty = true;
    } else if (this.state === 'biting' && now >= this.biteExpireMs) {
      this.state = 'idle';
      this.bobberMesh.visible = false;
      this.lineMesh.visible = false;
      this.biteBadgeEl.style.display = 'none';
      this.o.onNotice?.('입질을 놓쳤어요! 다시 낚싯대를 던져 보세요.');
      this.hudDirty = true;
    }

    if (this.lakeTex) {
      this.lakeTex.offset.x = (this.lakeTex.offset.x + dt * 0.03) % 1;
    }

    // Bobber & fishing line animation
    if (this.state !== 'idle') {
      const elapsed = (now - this.castAtMs) / 1000;
      const bobY = this.state === 'biting'
        ? LAKE_WATER_Y - 0.03 + Math.sin(elapsed * 26) * 0.1
        : LAKE_WATER_Y + 0.08 + Math.sin(elapsed * 3.5) * 0.03;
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

    if (this.hudDirty || (this.state === 'biting' && now - this.lastHudEmitMs > 60)) {
      this.hudDirty = false;
      this.lastHudEmitMs = now;
      const biteRemainPct = this.state === 'biting'
        ? Math.max(0, Math.min(100, ((this.biteExpireMs - now) / Math.max(1, this.biteExpireMs - this.biteAtMs)) * 100))
        : 0;
      this.o.onHudChange?.({
        state: this.state,
        nearWater: this.nearWater,
        biteRemainPct,
        recentCatch: this.recentCatch ? { id: this.recentCatch.id, text: this.recentCatch.text, color: this.recentCatch.color } : null,
      });
    }
  }

  public projectOverlay(project: ProjectFn, cssW: number, cssH: number): void {
    if (this.disposed) return;
    if (this.state === 'biting') {
      const p = project(this.bobberX, LAKE_WATER_Y + 0.72, this.bobberZ, cssW, cssH);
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
    this.o.scene.remove(this.lakeMesh, this.bankMesh, this.bobberMesh, this.ringMesh, this.lineMesh);
    this.lakeGeo.dispose();
    this.lakeMat.dispose();
    this.lakeTex?.dispose();
    this.bankGeo.dispose();
    this.bankMat.dispose();
    this.bankTex?.dispose();
    this.bobberMat.dispose();
    this.bobberTex?.dispose();
    this.ringMat.dispose();
    this.ringTex?.dispose();
    this.lineGeo.dispose();
    this.lineMat.dispose();
    this.biteBadgeEl.remove();
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
  }
}
