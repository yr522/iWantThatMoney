import * as THREE from 'three';

const POOL_SIZE = 6;
const SPAWN_INTERVAL_SEC = 0.16;
const LIFE_SEC = 0.32;

/**
 * Fixed pool of billboard dust puffs for the running player.
 * Everything is allocated once up front; update() never allocates.
 * Puffs stay on the default layer only, so the planar mirror never reflects them.
 */
export class RunDust {
  private readonly geometry = new THREE.PlaneGeometry(1, 1);
  private readonly texture: THREE.CanvasTexture;
  private readonly meshes: THREE.Mesh[] = [];
  private readonly materials: THREE.MeshBasicMaterial[] = [];
  private readonly ages = new Float32Array(POOL_SIZE).fill(LIFE_SEC);
  private readonly baseSize = new Float32Array(POOL_SIZE);
  private spawnTimer = 0;
  private next = 0;

  constructor(scene: THREE.Object3D) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,248,230,0.85)');
      g.addColorStop(1, 'rgba(255,248,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    }
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.texture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      });
      const mesh = new THREE.Mesh(this.geometry, mat);
      mesh.visible = false;
      mesh.renderOrder = 5;
      scene.add(mesh);
      this.meshes.push(mesh);
      this.materials.push(mat);
    }
  }

  /** `x,y,z` is the foot position; `facing` is -1/1 so puffs trail behind. */
  update(dt: number, running: boolean, x: number, y: number, z: number, facing: number): void {
    if (running) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = SPAWN_INTERVAL_SEC;
        const i = this.next;
        this.next = (this.next + 1) % POOL_SIZE;
        this.ages[i] = 0;
        this.baseSize[i] = 0.22 + Math.random() * 0.08;
        this.meshes[i].position.set(x - facing * 0.18, y + 0.06, z + 0.02);
        this.meshes[i].visible = true;
      }
    } else {
      this.spawnTimer = 0;
    }
    for (let i = 0; i < POOL_SIZE; i++) {
      const mesh = this.meshes[i];
      if (!mesh.visible) continue;
      this.ages[i] += dt;
      const t = this.ages[i] / LIFE_SEC;
      if (t >= 1) {
        mesh.visible = false;
        continue;
      }
      mesh.position.x -= facing * dt * 0.35;
      mesh.position.y += dt * 0.45;
      const s = this.baseSize[i] * (1 + t * 0.9);
      mesh.scale.set(s, s, 1);
      this.materials[i].opacity = 0.55 * (1 - t);
    }
  }

  dispose(): void {
    for (const m of this.meshes) m.removeFromParent();
    for (const m of this.materials) m.dispose();
    this.geometry.dispose();
    this.texture.dispose();
  }
}
