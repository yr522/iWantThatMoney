/** Runs a layout field: builds floors on first visit, shows one at a time, and drives its light, air and passages. */
import * as THREE from 'three';
import '../styles/field-floors.css';
import {
  CELL_WALK, WARP_RANGE, floorIndexAt, warpNear, type CompiledFieldLayout, type CompiledFloor,
} from '@moratorium/shared';
import { FLOOR_LOOKS, type FloorLook } from './fieldAtmosphere';
import { FieldLight, type PatchOptions } from './fieldLight';
import { FieldParticles } from './fieldParticles';
import { buildFloor, type BuiltFloor } from './fieldTerrain';
import { hash2, wallStyle } from './fieldTiles';
import { createProceduralFieldTexture } from './mineVisuals';

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

/** Standing this close to a passage takes you through it. */
const STEP_IN = 0.95;

interface FloorRuntime extends BuiltFloor {
  look: FloorLook;
  /** Everything that belongs to this floor and hides with it. */
  extras: THREE.Object3D[];
}

/** Soft round and shaft-shaped glows, drawn once in coarse pixels. */
function glowTexture(w: number, h: number, value: (u: number, v: number) => number): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = Math.max(0, Math.min(1, value((x + 0.5) / w, (y + 0.5) / h)));
      data.fill(255, (y * w + x) * 4, (y * w + x) * 4 + 3);
      data[(y * w + x) * 4 + 3] = Math.round((Math.round(v * 14) / 14) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const PLANT_TEX: Record<string, { tex: string; aspect: number; sway: number }> = {
  tree: { tex: 'lumber_border_tree', aspect: 96 / 144, sway: 0.16 },
  rock: { tex: 'mine_rock_tall', aspect: 1, sway: 0 },
  cluster: { tex: 'mine_rock_cluster', aspect: 1.5, sway: 0 },
};

export class FieldFloors {
  readonly light = new FieldLight();
  private readonly particles: FieldParticles;
  private readonly floors: (FloorRuntime | undefined)[];
  private readonly lit = new WeakSet<THREE.Material>();
  private readonly owned: { dispose(): void }[] = [];
  private readonly halo = this.own(glowTexture(32, 32, (u, v) => (1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 2));
  private readonly shaft = this.own(glowTexture(24, 48, (u, v) => Math.sin(Math.PI * u) ** 1.6 * Math.min(1, v * 2.2) * (1 - v * 0.35)));
  private readonly ring = this.own(glowTexture(48, 48, (u, v) => {
    const d = Math.hypot(u - 0.5, v - 0.5) * 2;
    return Math.max(0, 1 - Math.abs(d - 0.8) * 9) + Math.max(0, 1 - Math.abs(d - 0.5) * 14) * 0.7 + Math.max(0, 0.35 - d * 0.4);
  }));
  private readonly plane = this.own(new THREE.PlaneGeometry(1, 1));
  private readonly standing = this.own(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0));
  private readonly plantMats = new Map<string, THREE.MeshBasicMaterial>();
  private readonly labels: { el: HTMLDivElement; x: number; y: number; z: number; floor: number }[] = [];
  private pulsing: { mat: THREE.MeshBasicMaterial; base: number; phase: number }[] = [];
  private armed = false;
  private readonly air = new THREE.Color();
  index = -1;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly layout: CompiledFieldLayout,
    private readonly fieldId: string,
    overlay: HTMLElement,
    private readonly weak: boolean,
    private readonly heightAt: (x: number, z: number) => number,
    onLabelClick: (x: number, z: number) => void,
  ) {
    this.floors = layout.floors.map(() => undefined);
    this.particles = new FieldParticles(scene, weak ? 0.5 : 1);
    for (const w of layout.warps) {
      for (const [p, text] of [[w.a, w.labelA], [w.b, w.labelB]] as const) {
        const el = document.createElement('div');
        el.className = 'field-warp-label';
        el.textContent = text;
        el.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          onLabelClick(p.x, p.z);
        });
        overlay.appendChild(el);
        this.labels.push({ el, x: p.x, y: heightAt(p.x, p.z), z: p.z, floor: floorIndexAt(layout, p.x, p.z) });
      }
    }
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  get current(): BuiltFloor | undefined {
    return this.floors[this.index];
  }

  get mood() {
    return this.layout.floors[Math.max(0, this.index)].def.mood;
  }

  floorAt(x: number, z: number): number {
    return floorIndexAt(this.layout, x, z);
  }

  /** Shows the floor at a world point. Returns the floor when it was just built, so its water can be registered. */
  enterAt(x: number, z: number): BuiltFloor | null {
    const next = this.floorAt(x, z);
    if (next < 0 || next === this.index) return null;
    this.index = next;
    // Arriving on top of a passage must not send the player straight back.
    this.armed = false;
    const fresh = !this.floors[next];
    const floor = (this.floors[next] ??= this.build(this.layout.floors[next]));
    this.floors.forEach((f, i) => {
      if (!f) return;
      f.group.visible = i === next;
      for (const o of f.extras) o.visible = i === next;
    });
    this.light.setFloor(this.layout.floors[next].def, floor.look);
    this.particles.setKinds(this.layout.floors[next].def.particles ?? []);
    return fresh ? floor : null;
  }

  /** Lights a material the first time it is seen. */
  patch<T extends THREE.MeshBasicMaterial>(mat: T, o?: PatchOptions): T {
    if (this.lit.has(mat)) return mat;
    this.lit.add(mat);
    return this.light.patch(mat, o);
  }

  /** Lights whatever other code added to the scene since the last frame (ore, drops, crops, people). */
  private lightNewcomers() {
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        if (!(mat instanceof THREE.MeshBasicMaterial) || this.lit.has(mat)) continue;
        this.patch(mat, mat.blending === THREE.AdditiveBlending ? { unlit: true } : {});
      }
    });
  }

  private build(f: CompiledFloor): FloorRuntime {
    const look = FLOOR_LOOKS[`${this.fieldId}/${f.def.id}`] ?? {};
    const built = buildFloor(f, this.light);
    this.scene.add(built.group);
    const floor: FloorRuntime = { ...built, look, extras: [] };
    const add = <T extends THREE.Object3D>(o: T): T => {
      this.scene.add(o);
      floor.extras.push(o);
      return o;
    };
    this.plant(built, add);

    const glow = (map: THREE.Texture, color: THREE.ColorRepresentation, opacity: number, pulse = true) => {
      const mat = this.own(new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
      if (pulse) this.pulsing.push({ mat, base: opacity, phase: this.pulsing.length * 1.7 });
      return mat;
    };
    for (const l of f.def.lights ?? []) {
      const x = l.x + f.def.originX;
      const z = l.z + f.def.originZ;
      const size = Math.min(5, l.r * 0.62);
      const m = add(new THREE.Mesh(this.plane, glow(this.halo, l.color, 0.26 * Math.min(1.3, l.i ?? 1))));
      m.position.set(x, this.heightAt(x, z) + (l.y ?? 1.6), z + 0.12);
      m.scale.set(size, size, 1);
      m.renderOrder = 4;
    }

    // Shafts stand over open ground, spread by a fixed shuffle so everyone sees the same ones.
    if (look.beams) {
      const spots: [number, number][] = [];
      for (let n = 0; spots.length < look.beams && n < look.beams * 40; n++) {
        const c = Math.floor(hash2(n, 1, 77) * f.cols);
        const r = Math.floor(hash2(n, 2, 77) * f.rows);
        if (f.kind[r * f.cols + c] !== CELL_WALK) continue;
        const x = f.minX + c + 0.5;
        const z = f.minZ + r + 0.5;
        if (spots.every(([a, b]) => Math.hypot(a - x, b - z) > 5)) spots.push([x, z]);
      }
      spots.forEach(([x, z], n) => {
        const m = add(new THREE.Mesh(this.standing, glow(this.shaft, look.beamColor ?? '#fff0c0', 0.17)));
        m.position.set(x, this.heightAt(x, z), z);
        m.rotation.z = -0.32;
        m.scale.set(1.6 + hash2(n, 3, 77) * 1.8, 9.5, 1);
        m.renderOrder = 5;
      });
    }

    for (const w of this.layout.warps) {
      for (const p of [w.a, w.b]) {
        if (this.floorAt(p.x, p.z) !== this.layout.floors.indexOf(f)) continue;
        const y = this.heightAt(p.x, p.z);
        const pad = add(new THREE.Mesh(this.plane, glow(this.ring, '#ffd98a', 0.85)));
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(p.x, y + 0.03, p.z);
        pad.scale.set(2.5, 2.5, 1);
        pad.renderOrder = 3;
        const column = add(new THREE.Mesh(this.standing, glow(this.shaft, '#ffe2a0', 0.42)));
        column.position.set(p.x, y, p.z);
        column.scale.set(2, 4.2, 1);
        column.renderOrder = 5;
      }
    }
    return floor;
  }

  private plantMat(kind: string): THREE.MeshBasicMaterial | null {
    const known = this.plantMats.get(kind);
    if (known) return known;
    const map = createProceduralFieldTexture(PLANT_TEX[kind].tex);
    if (!map) return null;
    this.own(map);
    const mat = this.own(this.patch(new THREE.MeshBasicMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide }), { sway: PLANT_TEX[kind].sway, cutaway: true }));
    this.plantMats.set(kind, mat);
    return mat;
  }

  /** Trees and rocks on top of the walls. South of a path they stay as low as the wall itself. */
  private plant(built: BuiltFloor, add: (o: THREE.Object3D) => THREE.Object3D) {
    const groups: Record<string, THREE.Matrix4[]> = {};
    const put = (kind: string, x: number, y: number, z: number, h: number, flip: boolean) => {
      const w = h * PLANT_TEX[kind].aspect * (flip ? -1 : 1);
      (groups[kind] ??= []).push(new THREE.Matrix4().makeScale(w, h, 1).setPosition(x, y - 0.12, z));
    };
    for (const p of built.perches) {
      const a = hash2(Math.round(p.x * 2), Math.round(p.z * 2), 41);
      const b = hash2(Math.round(p.x * 2), Math.round(p.z * 2), 43);
      const x = p.x + (a - 0.5) * 0.7;
      const z = p.z + (b - 0.5) * 0.7;
      const flip = hash2(Math.round(p.x), Math.round(p.z), 47) > 0.5;
      const kind = wallStyle(p.wall).scatter;
      if (kind === 'tree' || kind === 'giant' || (kind === 'hedge' && p.edge > 2)) {
        const tall = kind === 'giant' ? 9 : 6.4;
        const h = Math.min(tall, 0.7 + p.room * 0.44) * (0.82 + b * 0.36);
        if (a < (p.edge <= 2 ? 0.55 : this.weak ? 0.22 : 0.36)) put('tree', x, p.y, z, h, flip);
      } else if ((kind === 'rock' || kind === 'crystal') && p.edge <= 2 && a < 0.16) {
        put(b > 0.5 ? 'rock' : 'cluster', x, p.y - 0.1, z, Math.min(1.7, 0.4 + p.room * 0.3) * (0.7 + b * 0.5), flip);
      }
    }
    for (const [kind, list] of Object.entries(groups)) {
      const mat = this.plantMat(kind);
      if (!mat) continue;
      // Drawn from the front back, so hidden trees cost little.
      list.sort((p, q) => q.elements[14] - p.elements[14]);
      const mesh = this.own(new THREE.InstancedMesh(this.standing, mat, list.length));
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      add(mesh);
    }
  }

  /** Id of the passage the player just stepped into. */
  stepInto(x: number, z: number): string | null {
    const hit = warpNear(this.layout, x, z);
    const d = hit ? Math.hypot(x - hit.from.x, z - hit.from.z) : Infinity;
    if (d > STEP_IN + 0.35) this.armed = true;
    if (!hit || d > STEP_IN || !this.armed) return null;
    this.armed = false;
    return hit.id;
  }

  /** Where a passage leads from here, for players without a server. */
  exitOf(id: string, x: number, z: number) {
    return warpNear(this.layout, x, z, id)?.to ?? null;
  }

  update(time: number, player: { x: number; y: number; z: number }, tint: THREE.Color) {
    this.lightNewcomers();
    this.light.update(time, player, tint);
    const mood = this.mood;
    this.air.set(mood.key).multiplyScalar(0.35 + mood.keyStrength * 0.65).multiply(tint);
    this.particles.update(time, player, this.air);
    for (const p of this.pulsing) p.mat.opacity = p.base * (0.86 + 0.14 * Math.sin(time * 1.6 + p.phase));
  }

  projectOverlay(project: ProjectFn, cssW: number, cssH: number, player: { x: number; z: number }) {
    for (const l of this.labels) {
      const near = l.floor === this.index && Math.hypot(player.x - l.x, player.z - l.z) < WARP_RANGE * 5;
      const p = near ? project(l.x, l.y + 2.9, l.z, cssW, cssH) : null;
      l.el.style.visibility = p ? 'visible' : 'hidden';
      if (p) l.el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  dispose() {
    for (const f of this.floors) {
      f?.dispose();
      for (const o of f?.extras ?? []) o.removeFromParent();
    }
    this.particles.dispose();
    this.light.dispose();
    for (const o of this.owned) o.dispose();
    for (const l of this.labels) l.el.remove();
  }
}

