import * as THREE from 'three';

/**
 * 2.5D Three.js port of HeartWaveFx (apps/client/src/game/heartWaveFx.ts).
 * Stands upright in the XY plane (matching character standees):
 * - Expanding hot-pink neon heart rings behind the character (z = -0.06)
 * - Rising, swaying mini pink hearts in front of the character (z = +0.06)
 */

const HOT_PINK = '#ff1f8f';
const SPAWN_INTERVAL = 0.2;
const RING_LIFE = 1.2;
const RING_COUNT = 3;
const START_SCALE = 0.3;
const END_SCALE = 2.54;

const MINI_PINKS = [0xff6fb5, 0xff8fc7, 0xffb3d9];
const MINI_COUNT = 10;
const MINI_INTERVAL = 0.18;
const MINI_LIFE = 1.5;
const MINI_RISE = 1.35;

interface RingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  active: boolean;
}

interface MiniSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  active: boolean;
  x: number;
  y: number;
  size: number;
  phase: number;
}

let sharedPlane: THREE.PlaneGeometry | null = null;
let sharedRingTex: THREE.CanvasTexture | null = null;
let sharedMiniTex: THREE.CanvasTexture | null = null;

function traceHeart2D(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.bezierCurveTo(-16, 27, -50, 6, -50, -18);
  ctx.bezierCurveTo(-50, -34, -38, -43, -25, -43);
  ctx.bezierCurveTo(-13, -43, -4, -35, 0, -25);
  ctx.bezierCurveTo(4, -35, 13, -43, 25, -43);
  ctx.bezierCurveTo(38, -43, 50, -34, 50, -18);
  ctx.bezierCurveTo(50, 6, 16, 27, 0, 40);
  ctx.closePath();
}

function getSharedAssets(): {
  plane: THREE.PlaneGeometry;
  ringTex: THREE.CanvasTexture;
  miniTex: THREE.CanvasTexture;
} {
  if (!sharedPlane) {
    sharedPlane = new THREE.PlaneGeometry(1, 1);
  }
  if (!sharedRingTex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.translate(128, 130);
      ctx.scale(2.0, 2.0);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = HOT_PINK;
      for (const [width, alpha] of [
        [9, 0.16],
        [5, 0.32],
        [2.2, 1],
      ]) {
        ctx.globalAlpha = alpha;
        ctx.lineWidth = width;
        traceHeart2D(ctx);
        ctx.stroke();
      }
      ctx.restore();
    }
    sharedRingTex = new THREE.CanvasTexture(canvas);
    sharedRingTex.colorSpace = THREE.SRGBColorSpace;
  }
  if (!sharedMiniTex) {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.translate(32, 33);
      ctx.scale(0.56, 0.56);
      ctx.fillStyle = '#ffffff';
      traceHeart2D(ctx);
      ctx.fill();
      ctx.restore();
    }
    sharedMiniTex = new THREE.CanvasTexture(canvas);
    sharedMiniTex.colorSpace = THREE.SRGBColorSpace;
  }
  return { plane: sharedPlane, ringTex: sharedRingTex, miniTex: sharedMiniTex };
}

export class HeartWaveFx3D {
  public readonly group = new THREE.Group();
  private rings: RingSlot[] = [];
  private minis: MiniSlot[] = [];
  private cooldown = 0;
  private spawned = 0;
  private miniCooldown = 0;
  private miniSpawned = 0;

  public restart() {
    this.cooldown = 0;
    this.spawned = 0;
    this.miniCooldown = 0;
    this.miniSpawned = 0;
  }

  public update(dt: number, emitting: boolean) {
    if (!emitting) {
      this.restart();
    } else if (this.spawned < RING_COUNT) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.cooldown = SPAWN_INTERVAL;
        this.spawned += 1;
        this.spawnRing();
      }
    }

    if (emitting && this.miniSpawned < MINI_COUNT) {
      this.miniCooldown -= dt;
      if (this.miniCooldown <= 0) {
        this.miniCooldown = MINI_INTERVAL;
        this.spawnMini();
      }
    }

    for (const ring of this.rings) {
      if (!ring.active) continue;
      ring.age += dt;
      const p = ring.age / RING_LIFE;
      if (p >= 1) {
        ring.active = false;
        ring.mesh.visible = false;
        continue;
      }
      const eased = 1 - (1 - p) * (1 - p);
      const s = START_SCALE + (END_SCALE - START_SCALE) * eased;
      ring.mesh.scale.set(s, s, 1);
      ring.mat.opacity = Math.pow(1 - p, 1.4);
    }

    for (const mini of this.minis) {
      if (!mini.active) continue;
      mini.age += dt;
      const p = mini.age / MINI_LIFE;
      if (p >= 1) {
        mini.active = false;
        mini.mesh.visible = false;
        continue;
      }
      const sway = Math.sin(mini.age * 4.5 + mini.phase);
      mini.mesh.position.set(mini.x + sway * 0.14, mini.y + MINI_RISE * p, 0.06);
      mini.mesh.rotation.z = -sway * 0.25;
      const s = mini.size * (0.7 + 0.3 * Math.min(1, p * 4));
      mini.mesh.scale.set(s, s, 1);
      mini.mat.opacity = Math.min(1, p * 6) * (1 - p * p);
    }
  }

  private spawnRing() {
    let slot = this.rings.find((r) => !r.active);
    if (!slot) {
      const { plane, ringTex } = getSharedAssets();
      const mat = new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(plane, mat);
      mesh.position.set(0, 0, -0.06);
      slot = { mesh, mat, age: 0, active: false };
      this.rings.push(slot);
      this.group.add(mesh);
    }
    slot.age = 0;
    slot.active = true;
    slot.mesh.scale.set(START_SCALE, START_SCALE, 1);
    slot.mat.opacity = 1;
    slot.mesh.visible = true;
    // Render newer (smaller) rings on top of older ones.
    slot.mesh.renderOrder = 10 + this.spawned;
  }

  private spawnMini() {
    let slot = this.minis.find((m) => !m.active);
    if (!slot) {
      const { plane, miniTex } = getSharedAssets();
      const mat = new THREE.MeshBasicMaterial({
        map: miniTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(plane, mat);
      mesh.position.set(0, 0, 0.06);
      mesh.renderOrder = 30;
      slot = { mesh, mat, age: 0, active: false, x: 0, y: 0, size: 0, phase: 0 };
      this.minis.push(slot);
      this.group.add(mesh);
    }
    const side = this.miniSpawned % 2 === 0 ? -1 : 1;
    this.miniSpawned += 1;
    slot.age = 0;
    slot.active = true;
    slot.x = side * (0.12 + Math.random() * 0.45);
    slot.y = -(0.22 + Math.random() * 0.38);
    slot.size = 0.16 + Math.random() * 0.12;
    slot.phase = Math.random() * Math.PI * 2;
    slot.mat.color.setHex(MINI_PINKS[Math.floor(Math.random() * MINI_PINKS.length)]);
    slot.mat.opacity = 0;
    slot.mesh.position.set(slot.x, slot.y, 0.06);
    slot.mesh.visible = true;
  }

  public dispose() {
    this.group.removeFromParent();
    for (const r of this.rings) r.mat.dispose();
    for (const m of this.minis) m.mat.dispose();
    this.rings = [];
    this.minis = [];
  }
}
