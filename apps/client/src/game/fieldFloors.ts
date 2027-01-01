import { buildCoaster } from './coaster';
/** Runs a layout field: builds floors on first visit, shows one at a time, and drives its light, air and passages. */
import * as THREE from 'three';
import { pictureUrl } from './pictures';
import '../styles/field-floors.css';
import {
  CELL_WALK, WARP_RANGE, floorIndexAt, warpNear, WARP_STEP_IN, type CompiledFieldLayout, type CompiledFloor,
} from '@moratorium/shared';
import { FLOOR_LOOKS, type FloorLook } from './fieldAtmosphere';
import { NO_SKY, type DayLook } from './dayLook';
import { FieldLight, type PatchOptions } from './fieldLight';
import { FieldParticles } from './fieldParticles';
import { buildFloor, type BuiltFloor } from './fieldTerrain';
import { hash2 } from './fieldTiles';
import type { GraphicsPreset } from './graphicsQuality';
import { MIRROR_LAYER } from './planarMirror';

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

/** Ore, crops, drops and people stay readable whatever the lamps do. */
const THINGS: PatchOptions = { glow: 0.58, cap: 1.12 };

/** Standing this close to a passage takes you through it. */
const ASK_AGAIN_MS = 1500;

interface FloorRuntime extends BuiltFloor {
  look: FloorLook;
  /** Everything that belongs to this floor and hides with it. */
  extras: THREE.Object3D[];
}

/** Soft round and shaft-shaped glows, drawn once in coarse pixels. */
export function glowTexture(w: number, h: number, value: (u: number, v: number) => number): THREE.DataTexture {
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

interface PlantKind { aspect: number; height: number; sway?: number; glow?: number }

/** Sprites in `assets/maps/life-common`. `height` is the tallest they grow. */
const PLANTS: Record<string, PlantKind> = {
  conifer: { aspect: 0.648, height: 7.2, sway: 0.14 },
  oak: { aspect: 1.041, height: 6, sway: 0.16 },
  birch: { aspect: 0.706, height: 6.4, sway: 0.18 },
  maple: { aspect: 1.013, height: 5.8, sway: 0.16 },
  sapling: { aspect: 0.619, height: 3.2, sway: 0.14 },
  bush: { aspect: 1.392, height: 1.5, sway: 0.05 },
  blossom: { aspect: 1.373, height: 1.5, sway: 0.05 },
  boulder: { aspect: 1.51, height: 1.5 },
  rock_pillar: { aspect: 0.711, height: 2.4 },
  rock_pile: { aspect: 1.863, height: 1.3 },
  crystal_cyan: { aspect: 0.688, height: 2.4, glow: 0.95 },
  crystal_violet: { aspect: 1.273, height: 1.9, glow: 0.95 },
  stalagmite: { aspect: 0.812, height: 2.6 },
  ruin_column: { aspect: 0.458, height: 3 },
  giant_trunk: { aspect: 1.01, height: 9.5 },
  giant_tree: { aspect: 1.064, height: 8.5, sway: 0.12 },
};

/** What grows on each kind of wall: tall things where there is room, low ones elsewhere. Repeats raise the odds. */
const GROWTH: Record<string, { tall: string[]; low: string[]; edge: number; deep: number }> = {
  forest: { tall: ['conifer', 'conifer', 'oak', 'oak', 'birch', 'maple'], low: ['bush', 'bush', 'blossom', 'boulder', 'sapling'], edge: 0.5, deep: 0.3 },
  hedge: { tall: ['oak', 'birch', 'oak', 'sapling'], low: ['blossom', 'bush'], edge: 0.1, deep: 0.2 },
  mossy_rock: { tall: ['conifer', 'birch', 'oak'], low: ['boulder', 'bush', 'sapling'], edge: 0.32, deep: 0.26 },
  giant_root: { tall: ['giant_tree', 'giant_trunk', 'conifer'], low: ['boulder', 'bush'], edge: 0.16, deep: 0.12 },
  rock_brown: { tall: ['rock_pillar', 'rock_pile'], low: ['rock_pile'], edge: 0.13, deep: 0.03 },
  rock_blue: { tall: ['crystal_cyan', 'crystal_violet', 'stalagmite', 'stalagmite'], low: ['stalagmite', 'crystal_cyan'], edge: 0.12, deep: 0.03 },
  cave_blue: { tall: ['stalagmite', 'stalagmite', 'crystal_cyan'], low: ['stalagmite'], edge: 0.12, deep: 0.03 },
  ruin_brick: { tall: ['ruin_column'], low: ['ruin_column'], edge: 0.07, deep: 0.02 },
};

const plantSrc = (kind: string) => `./assets/maps/life-common/${kind}.webp`;

/** Every plant that may grow on the walls of these floors. */
export const plantPictures = (layout: CompiledFieldLayout): string[] =>
  layout.floors.flatMap((f) => f.wallTiles).flatMap((wall) => (GROWTH[wall] ? [...GROWTH[wall].tall, ...GROWTH[wall].low] : [])).map(plantSrc);

export class FieldFloors {
  readonly light: FieldLight;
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
  private readonly textureLoader = new THREE.TextureLoader();
  private readonly labels: { el: HTMLDivElement; x: number; y: number; z: number; floor: number; vis?: boolean; tx?: string }[] = [];
  /** `by`: what the hour does to it under the open sky. */
  private pulsing: { mat: THREE.MeshBasicMaterial; base: number; phase: number; by?: 'sun' | 'lamp' }[] = [];
  private armed = false;
  private askedAt = 0;
  private newcomerDirty = true;
  private lastSceneChildren = -1;
  private deviceW = 1;
  private deviceH = 1;
  private readonly air = new THREE.Color();
  index = -1;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly layout: CompiledFieldLayout,
    private readonly fieldId: string,
    overlay: HTMLElement,
    private readonly preset: GraphicsPreset,
    private readonly renderer: THREE.WebGLRenderer,
    private readonly heightAt: (x: number, z: number) => number,
    onLabelClick: (x: number, z: number) => void,
  ) {
    this.light = new FieldLight(preset.lamps);
    this.floors = layout.floors.map(() => undefined);
    this.particles = new FieldParticles(scene, preset.particles);
    for (const w of layout.warps) {
      for (const [p, text] of [[w.a, w.labelA], [w.b, w.labelB]] as const) {
        const el = document.createElement('div');
        el.className = 'field-warp-label';
        el.textContent = text;
        // A click, not a press: fingers that come down to zoom are not a tap.
        el.addEventListener('click', () => onLabelClick(p.x, p.z));
        overlay.appendChild(el);
        // Over the pad, or at its near edge when people arrive behind it: it would cover their faces.
        const behind = p.landZ < p.z;
        this.labels.push({ el, x: p.x, y: heightAt(p.x, p.z) + (behind ? 0.3 : 2.9), z: p.z + (behind ? 1.5 : 0), floor: floorIndexAt(layout, p.x, p.z) });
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

  /** The light of the hour on this floor. */
  hourOf(look: DayLook): DayLook {
    return this.floors[this.index]?.look.openSky ? look : NO_SKY;
  }

  floorAt(x: number, z: number): number {
    return floorIndexAt(this.layout, x, z);
  }

  /** Shows the floor at a world point. */
  enterAt(x: number, z: number) {
    const next = this.floorAt(x, z);
    if (next < 0 || next === this.index) return;
    this.index = next;
    // Arriving on top of a passage must not send the player straight back.
    this.armed = false;
    this.askedAt = 0;
    const floor = (this.floors[next] ??= this.build(this.layout.floors[next]));
    this.floors.forEach((f, i) => {
      if (!f) return;
      f.group.visible = i === next;
      for (const o of f.extras) o.visible = i === next;
    });
    this.light.setFloor(this.layout.floors[next].def, floor.look);
    const { def } = this.layout.floors[next];
    const anchors = Object.entries(floor.look.sources ?? {}).map(([kind, at]) => [kind, at.map(([ax, az]) => ({ x: ax + def.originX, z: az + def.originZ }))] as const);
    this.particles.setKinds(def.particles ?? [], new Map(anchors));
    this.newcomerDirty = true;
  }

  /** Marks scene materials as needing a one-time light patch check (e.g. after swapping material on an existing mesh). */
  markMaterialsDirty() {
    this.newcomerDirty = true;
  }

  resize(deviceW: number, deviceH: number) {
    this.deviceW = Math.max(1, Math.round(deviceW));
    this.deviceH = Math.max(1, Math.round(deviceH));
    for (const f of this.floors) {
      if (!f) continue;
      for (const m of f.mirrors) m.resize(this.deviceW, this.deviceH);
    }
  }

  drawMirrors(camera: THREE.PerspectiveCamera) {
    if (this.preset.mirror <= 0) return;
    const cur = this.current;
    if (!cur?.mirrors.length) return;
    const cutawayUniform = this.light.shared.uCutaway;
    for (const m of cur.mirrors) m.render(this.scene, camera, null, { cutawayUniform });
  }

  /** Lights a material the first time it is seen. */
  patch<T extends THREE.MeshBasicMaterial>(mat: T, o?: PatchOptions): T {
    if (this.lit.has(mat)) return mat;
    this.lit.add(mat);
    return this.light.patch(mat, o);
  }

  /** Lights whatever other code added to the scene since the last check (ore, drops, crops, people). */
  private lightNewcomers() {
    const childCount = this.scene.children.length;
    if (!this.newcomerDirty && childCount === this.lastSceneChildren) return;
    this.newcomerDirty = false;
    this.lastSceneChildren = childCount;
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        if (!(mat instanceof THREE.MeshBasicMaterial) || this.lit.has(mat)) continue;
        this.patch(mat, mat.blending === THREE.AdditiveBlending ? { unlit: true } : mat.map ? THINGS : {});
      }
    });
  }

  private gulls: THREE.Mesh[] = [];
  private boarding?: {ship:THREE.Mesh;x:number;z:number};
  pickBoat(ray:THREE.Raycaster){
    const b=this.boarding;
    return b?.ship.visible && ray.intersectObject(b.ship,false).length ? b : null;
  }

  private build(f: CompiledFloor): FloorRuntime {
    const look = FLOOR_LOOKS[`${this.fieldId}/${f.def.id}`] ?? {};
    const built = buildFloor(f, this.light, { renderer: this.renderer, mirrorShare: this.preset.mirror });
    for (const m of built.mirrors) m.resize(this.deviceW, this.deviceH);
    this.scene.add(built.group);
    const floor: FloorRuntime = { ...built, look, extras: [] };
    const add = <T extends THREE.Object3D>(o: T): T => {
      this.scene.add(o);
      floor.extras.push(o);
      return o;
    };
    if (this.fieldId === 'solaris_fishing' && ['f1','sea'].includes(f.def.id)) {
      const ferry = add(buildCoaster(f.def.id === 'sea'));
      ferry.position.x += f.def.originX;
      ferry.position.z += f.def.originZ;
      const pier=this.layout.warps.find(w=>w.id==='coastal_ferry')?.a;
      if(pier && f.def.id==='f1')this.boarding={ship:ferry,x:pier.x,z:pier.z};
      this.own(ferry.geometry);
      this.own(this.patch(ferry.material,{}));
      if(f.def.id==='sea'){
        const wing=this.own(new THREE.ConeGeometry(.085,.84,4));
        const feather=this.own(this.patch(new THREE.MeshBasicMaterial({color:0xfff6e4}),{}));
        for(let n=0;n<6;n++)this.gulls.push(add(new THREE.Mesh(wing,feather)));
      }
    }
    if (f.def.id !== 'sea') this.plant(built, add);

    const glow = (map: THREE.Texture, color: THREE.ColorRepresentation, opacity: number, by?: 'sun' | 'lamp') => {
      const mat = this.own(new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }));
      this.pulsing.push({ mat, base: opacity, phase: this.pulsing.length * 1.7, by });
      return mat;
    };
    for (const l of f.def.lights ?? []) {
      const x = l.x + f.def.originX;
      const z = l.z + f.def.originZ;
      const size = Math.min(5, l.r * 0.62);
      const m = add(new THREE.Mesh(this.plane, glow(this.halo, l.color, 0.26 * Math.min(1.3, l.i ?? 1), 'lamp')));
      m.position.set(x, l.y ?? this.heightAt(x, z) + 1.6, z + 0.12);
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
        const m = add(new THREE.Mesh(this.standing, glow(this.shaft, look.beamColor ?? '#fff0c0', 0.17, 'sun')));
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

  private plantMat(kind: string): THREE.MeshBasicMaterial {
    const known = this.plantMats.get(kind);
    if (known) return known;
    const map = this.own(this.textureLoader.load(pictureUrl(plantSrc(kind))));
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = THREE.NearestFilter;
    const { sway, glow } = PLANTS[kind];
    const mat = this.own(this.patch(new THREE.MeshBasicMaterial({ map, alphaTest: 0.35, side: THREE.DoubleSide }), { sway, glow, cutaway: true }));
    this.plantMats.set(kind, mat);
    return mat;
  }

  /** Trees, rocks and crystals on top of the walls. South of a path they stay as low as the wall itself. */
  private plant(built: BuiltFloor, add: (o: THREE.Object3D) => THREE.Object3D) {
    const groups = new Map<string, THREE.Matrix4[]>();
    for (const p of built.perches) {
      const growth = GROWTH[p.wall];
      if (!growth) continue;
      const [cx, cz] = [Math.round(p.x * 2), Math.round(p.z * 2)];
      const dice = hash2(cx, cz, 41);
      if (dice > (p.edge <= 2 ? growth.edge : this.preset.particles < 0.5 ? growth.deep * 0.6 : growth.deep)) continue;
      // Highest thing that still leaves the path to the north in view.
      const fits = 0.7 + p.room * 0.44;
      const pool = fits > 2.6 ? growth.tall : growth.low;
      const kind = pool[Math.floor(hash2(cx, cz, 53) * pool.length)];
      const h = Math.min(PLANTS[kind].height, fits) * (0.8 + hash2(cx, cz, 43) * 0.35);
      const w = h * PLANTS[kind].aspect * (hash2(cx, cz, 47) > 0.5 ? -1 : 1);
      const at = new THREE.Matrix4().makeScale(w, h, 1)
        .setPosition(p.x + (hash2(cx, cz, 59) - 0.5) * 0.7, p.y - 0.15, p.z + (hash2(cx, cz, 61) - 0.5) * 0.7);
      groups.set(kind, [...(groups.get(kind) ?? []), at]);
    }
    for (const [kind, list] of groups) {
      // Drawn from the front back, so hidden trees cost little.
      list.sort((p, q) => q.elements[14] - p.elements[14]);
      const mesh = this.own(new THREE.InstancedMesh(this.standing, this.plantMat(kind), list.length));
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.computeBoundingSphere();
      mesh.layers.enable(MIRROR_LAYER);
      add(mesh);
    }
  }

  /** Id of the passage the player just stepped into. */
  stepInto(x: number, z: number): string | null {
    const hit = warpNear(this.layout, x, z);
    const d = hit ? Math.hypot(x - hit.from.x, z - hit.from.z) : Infinity;
    // Leaving re-arms it, and so does a request the server never answered.
    if (d > WARP_STEP_IN + 0.35 || (this.askedAt && performance.now() - this.askedAt > ASK_AGAIN_MS)) this.armed = true;
    if (!hit || d > WARP_STEP_IN || !this.armed) return null;
    this.armed = false;
    this.askedAt = performance.now();
    return hit.id;
  }

  /** True where the wall is see-through right now because it stands between the camera and the player. */
  seesThrough(p: THREE.Vector3, eye: THREE.Vector3) {
    return this.light.seesThrough(p, eye);
  }

  /** Where a passage leads from here, for players without a server. */
  exitOf(id: string, x: number, z: number) {
    return warpNear(this.layout, x, z, id)?.to ?? null;
  }

  update(time: number, player: { x: number; y: number; z: number }, dayLook: DayLook) {
    for(let i=0;i<this.gulls.length;i++){
      const wing=this.gulls[i];
      if(!wing.visible)continue;
      const j=i>>1,side=i%2?1:-1,angle=time*.21+j*.63;
      wing.position.set(13*Math.cos(angle)+side*.38,1.7+.32*Math.cos(angle*5)+j*.36,this.layout.floors[this.index].def.originZ-9+4*Math.sin(angle));
      wing.rotation.z=side*(-Math.PI/2+.38*Math.sin(time*5+j));
    }
    this.lightNewcomers();
    const look = this.hourOf(dayLook);
    // Lamps burn all day in the fields, set to be seen in sunlight: at full strength they would undo the night.
    this.light.update(time, player, look.ambient, { key: look.key, lamps: 1 - look.night * 0.4, lantern: look.night * 0.3, glow: 1 - look.night * 0.4 });
    const mood = this.mood;
    this.air.set(mood.key).multiplyScalar(0.35 + mood.keyStrength * 0.65).multiply(look.key);
    this.particles.update(time, player, this.air);
    const by = { sun: 1 - look.night, lamp: 1 + look.night * 0.8 };
    for (const p of this.pulsing) p.mat.opacity = p.base * (p.by ? by[p.by] : 1) * (0.86 + 0.14 * Math.sin(time * 1.6 + p.phase));
  }

  projectOverlay(project: ProjectFn, cssW: number, cssH: number, player: { x: number; z: number }) {
    for (const l of this.labels) {
      const near = l.floor === this.index && Math.hypot(player.x - l.x, player.z - l.z) < WARP_RANGE * 5;
      const p = near ? project(l.x, l.y, l.z, cssW, cssH) : null;
      const vis = Boolean(p);
      if (l.vis !== vis) {
        l.vis = vis;
        l.el.style.visibility = vis ? 'visible' : 'hidden';
      }
      if (p) {
        const tx = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        if (l.tx !== tx) {
          l.tx = tx;
          l.el.style.transform = tx;
        }
      }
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

