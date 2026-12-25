/**
 * Simple effects of the fight in 3D: rings, slashes, sparks, shots, marks on the ground. Skills with effects of their
 * own are drawn by vfx/SolarisVfx3D.ts.
 */
import * as THREE from 'three';
import type { ShaderKeeper } from '../shaderKeeper';
import type { ActiveZone } from '../skillRuntime';
import { ZONE_Y_RATIO } from '../skillRuntime';
import { DEPTH, PX, toX, toZ } from './space';

const MAX_SPARKS = 320;
const GROUND = 0.04;

interface Fading { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number; maxLife: number; vx: number; spin: number; grow: number; alpha: number }
interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; size: number; color: THREE.Color }

const M = new THREE.Matrix4();

export class HuntFx {
  readonly group = new THREE.Group();
  private readonly owned: { dispose(): void }[] = [];
  private readonly disc = this.own(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2));
  private readonly rim = this.own(new THREE.RingGeometry(0.95, 1, 48).rotateX(-Math.PI / 2));
  private readonly wideRim = this.own(new THREE.RingGeometry(0.86, 1, 40));
  private readonly slash = this.own(slashGeometry());
  private readonly dot = this.own(new THREE.PlaneGeometry(1, 1));
  private readonly ball = this.own(new THREE.SphereGeometry(0.2, 12, 8));
  private readonly sparks: THREE.InstancedMesh;
  private grains: Spark[] = [];
  private fading: Fading[] = [];
  /** Marks on the ground are kept and moved, as they are redrawn every frame. */
  private readonly marks: { fill: THREE.Mesh; line: THREE.Mesh }[] = [];
  private marked = 0;

  constructor(scene: THREE.Scene, private readonly shaders: ShaderKeeper) {
    this.group.userData.noVfxDepth = true;
    scene.add(this.group);
    this.sparks = new THREE.InstancedMesh(this.dot, this.own(new THREE.MeshBasicMaterial({ fog: false })), MAX_SPARKS);
    this.sparks.frustumCulled = false;
    this.sparks.count = 0;
    // Without colours from the start, the shader would be built again at the first spark.
    this.sparks.setColorAt(0, new THREE.Color());
    this.group.add(this.sparks);
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  private fade(geo: THREE.BufferGeometry, color: number, life: number, o: Partial<Pick<Fading, 'vx' | 'spin' | 'grow' | 'alpha'>> & { map?: THREE.Texture } = {}): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, ...(o.map ? { map: o.map, alphaTest: 0.05 } : {}) });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    this.group.add(mesh);
    this.fading.push({ mesh, mat, life, maxLife: life, vx: o.vx ?? 0, spin: o.spin ?? 0, grow: o.grow ?? 0, alpha: o.alpha ?? 1 });
    return mesh;
  }

  /** One of everything, for the shaders to be built before the first blow. `done` takes it away again. */
  rehearse(): { done(): void } {
    this.fade(this.dot, 0, 0);
    this.fade(this.dot, 0, 0, { map: new THREE.Texture() });
    this.mark(0, 0, 1, 1, 0, 0, 0);
    const shot = this.shot(0);
    return {
      done: () => {
        this.dropShot(shot);
        this.endMarks();
        this.update(0);
      },
    };
  }

  ring(x: number, y: number, z: number, radius: number, color: number) {
    const r = radius * PX;
    this.fade(this.disc, color, 0.32, { alpha: 0.28, grow: 0.5 }).position.set(x, GROUND, z);
    const flat = this.fade(this.rim, color, 0.32, { grow: 0.5, alpha: 0.75 });
    flat.position.set(x, GROUND + 0.01, z);
    for (const f of this.fading.slice(-2)) f.mesh.scale.set(r, 1, r);
    // Large ones would stand over the fight like a gate.
    if (r > 1.7) return;
    const upright = this.fade(this.wideRim, color, 0.26, { alpha: 0.7, grow: 0.9 });
    upright.position.set(x, y, z + 0.05);
    upright.scale.setScalar(r * 0.62);
  }

  crescent(x: number, y: number, z: number, radius: number, inner: number, outer: number, facing: 1 | -1) {
    for (const [color, size, alpha] of [[outer, 1.06, 0.6], [inner, 0.95, 1]] as const) {
      const m = this.fade(this.slash, color, 0.2, { vx: facing * 1.4, spin: -facing * 2.6, alpha });
      m.position.set(x, y, z + 0.1);
      m.scale.set(facing * radius * PX * size, radius * PX * size, 1);
    }
  }

  /** The picture someone leaves behind when they dash. */
  afterimage(picture: THREE.Texture, plane: THREE.BufferGeometry, x: number, z: number, w: number, h: number) {
    const m = this.fade(plane, 0x7cc6fe, 0.28, { map: picture, alpha: 0.6 });
    m.position.set(x, 0, z - 0.02);
    m.scale.set(w, h, 1);
  }

  spark(x: number, y: number, z: number, color: number, count: number) {
    for (let i = 0; i < count && this.grains.length < MAX_SPARKS; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 2 + Math.random() * 4.4;
      this.grains.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.4, vz: (Math.random() - 0.5) * 2, life: 0.28 + Math.random() * 0.22, size: 0.05 + Math.random() * 0.09, color: new THREE.Color(color) });
    }
  }

  shot(color: number): THREE.Mesh {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, fog: false });
    const mesh = new THREE.Mesh(this.ball, mat);
    const halo = new THREE.Mesh(this.ball, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.scale.setScalar(2);
    mesh.add(halo);
    this.group.add(mesh);
    return mesh;
  }

  dropShot(mesh: THREE.Mesh) {
    mesh.removeFromParent();
    for (const m of [mesh, ...(mesh.children as THREE.Mesh[])]) this.shaders.release(m.material as THREE.Material);
  }

  beginMarks() {
    this.marked = 0;
  }

  private mark(x: number, z: number, rx: number, rz: number, color: number, fill: number, line: number) {
    let m = this.marks[this.marked];
    if (!m) {
      const make = (geo: THREE.BufferGeometry) => {
        const mesh = new THREE.Mesh(geo, this.own(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false })));
        mesh.renderOrder = 2;
        this.group.add(mesh);
        return mesh;
      };
      this.marks.push((m = { fill: make(this.disc), line: make(this.rim) }));
    }
    this.marked++;
    for (const [mesh, alpha, lift] of [[m.fill, fill, 0], [m.line, line, 0.008]] as const) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = alpha;
      mesh.position.set(x, GROUND + lift, z);
      mesh.scale.set(rx, 1, rz);
      mesh.visible = alpha > 0;
    }
  }

  /** `progress` 0..1: how far the strike is wound up. */
  telegraph(t: { x: number; y: number; radius: number }, progress: number) {
    const [x, z, rx, rz] = [toX(t.x), toZ(t.y), t.radius * PX, t.radius * 0.52 * PX * DEPTH];
    this.mark(x, z, rx, rz, 0xfb923c, 0.2, 0.95);
    // Fills up from the middle: when it touches the rim, the blow lands.
    this.mark(x, z, rx * progress, rz * progress, 0xf97316, 0.32, 0);
  }

  zones(zones: readonly ActiveZone[]) {
    for (const z of zones) {
      const fade = Math.min(1, z.remaining / 0.4);
      this.mark(toX(z.x), toZ(z.y), z.fx.radius * PX, z.fx.radius * ZONE_Y_RATIO * PX * DEPTH, z.color, z.overlay ? 0 : 0.18 * fade, (z.overlay ? 0.28 : 0.7) * fade);
    }
  }

  endMarks() {
    for (let i = this.marked; i < this.marks.length; i++) this.marks[i].fill.visible = this.marks[i].line.visible = false;
  }

  /** What lies on the road moves with it. */
  shift(dx: number) {
    for (const f of this.fading) f.mesh.position.x += dx;
    for (const g of this.grains) g.x += dx;
  }

  update(dt: number) {
    this.fading = this.fading.filter((f) => {
      f.life -= dt;
      if (f.life <= 0) {
        f.mesh.removeFromParent();
        this.shaders.release(f.mat);
        return false;
      }
      f.mat.opacity = f.alpha * (f.life / f.maxLife);
      f.mesh.position.x += f.vx * dt;
      f.mesh.rotation.z += f.spin * dt;
      f.mesh.scale.multiplyScalar(1 + f.grow * dt);
      return true;
    });
    this.grains = this.grains.filter((g) => (g.life -= dt) > 0);
    this.grains.forEach((g, i) => {
      g.x += g.vx * dt;
      g.y = Math.max(0.03, g.y + g.vy * dt);
      g.z += g.vz * dt;
      g.vy -= 10 * dt;
      const s = g.size * Math.min(1, g.life / 0.15);
      this.sparks.setMatrixAt(i, M.makeScale(s, s, s).setPosition(g.x, g.y, g.z));
      this.sparks.setColorAt(i, g.color);
    });
    this.sparks.count = this.grains.length;
    this.sparks.visible = this.grains.length > 0;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
  }

  dispose() {
    for (const f of this.fading) f.mat.dispose();
    this.sparks.dispose();
    for (const o of this.owned) o.dispose();
    this.group.removeFromParent();
  }
}

/** A sickle: thick in the middle, pointed at both ends. */
function slashGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const n = 20;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = -1.15 + t * 2.3;
    const thick = Math.sin(Math.PI * t) * 0.26;
    pos.push(Math.cos(a), Math.sin(a), 0, Math.cos(a) * (1 - thick), Math.sin(a) * (1 - thick), 0);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return geo;
}
