/** What the five feast dishes share: one way to shade food, marks painted onto it, and small shapes. */
import * as THREE from 'three';
import type { KitchenKit } from './kitchenGrill';
import { hash2 } from './fieldTiles';
import { clamp01, smoothstep } from './kitchenScene';
import { GRATER, PINCHES, TAU, type Cooking, type Step, type Stroke } from './restaurantGame';

export interface MealKit extends KitchenKit {
  /** Tiling noise: R soft creases, G broad drift. */
  grain: THREE.Texture;
  jug(): THREE.Object3D;
  flour(): THREE.Object3D;
  spoon(): THREE.Object3D;
}

/** The cook as the dishes see it. */
export interface MealView {
  s: Cooking;
  phase: Step | 'served';
  preview: boolean;
  /** How far a step has got: 0 before it, 1 after it. It glides, so nothing jumps when a step is done. */
  at(step: Step): number;
  /** Browning, 0 raw to 1 done, then burning, 0 to 1. */
  cook: number;
  burn: number;
  /** Height of the worktop, where a jug stands, in the dish's own space. */
  ground: number;
  x: number;
  z: number;
  time: number;
}
export interface Meal {
  readonly group: THREE.Object3D;
  show(v: MealView): void;
}

/** Height of the board everything stands on. */
export const BOARD = 0.19;

type Uniforms = Record<string, THREE.IUniform>;
interface Look {
  /** GLSL before main(), for uniforms, varyings and functions. */
  head?: string; vertexHead?: string;
  /** Moves `transformed`. */
  vertex?: string;
  /** Uniform by which the shape turns into its `soft` one; needs MORPH. */
  bend?: string;
  /** Sets `food` (linear colour) and `wet` (roughness). `vAt` is the place on the shape at rest, `vIn` within the dish. */
  color: string;
  /** Body of `float relief(vec3 p)`, a height in units. */
  relief?: string;
  glow?: number;
  uniforms?: Uniforms;
}
export type FoodSkin = THREE.MeshStandardMaterial & { food: { uCook: { value: number }; uBurn: { value: number } } };

const COMMON = `uniform sampler2D uGrain;
uniform float uCook;
uniform float uBurn;
varying vec3 vAt;
varying vec3 vIn;
varying vec3 vNo;
vec2 grainAt(vec2 p) { return texture2D(uGrain, p).rg; }
// Left too long, food turns deep brown and then coal; where first is higher it goes sooner. In the end all of it is black.
vec3 burnt(vec3 c, float first) {
  float s = clamp(mix(uBurn * (0.75 + 0.6 * first), 1.0, uBurn * uBurn), 0.0, 1.0);
  c = mix(c, c * vec3(0.32, 0.2, 0.15) + vec3(0.012, 0.004, 0.002), smoothstep(0.0, 0.5, s));
  return mix(c, vec3(0.013, 0.01, 0.009) + c * 0.12, smoothstep(0.45, 0.95, s));
}
`;
const BUMP = `#include <normal_fragment_maps>
  {
    vec3 px = dFdx(vAt), py = dFdy(vAt);
    float here = relief(vAt);
    vec2 slope = vec2(relief(vAt + px), relief(vAt + py)) - here;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
  }
`;

/** A PBR material of the scene that is shaded as food. `name` tells its program from the others. */
export function foodSkin(kit: MealKit, name: string, o: Parameters<KitchenKit['pbr']>[0], look: Look): FoodSkin {
  const material = kit.pbr({ reflect: 0.4, ...o }) as FoodSkin;
  material.food = { uCook: { value: 0 }, uBurn: { value: 0 } };
  const shared = { uGrain: { value: kit.grain }, ...look.uniforms };
  const shape = (shader: { uniforms: Uniforms; vertexShader: string }) => {
    Object.assign(shader.uniforms, material.food, shared);
    shader.vertexShader = `uniform float uCook;
varying vec3 vAt;
varying vec3 vIn;
varying vec3 vNo;
${look.vertexHead ?? ''}
${shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vAt = position;
  vNo = normal;
  ${look.vertex ?? ''}
  vIn = transformed;
  #ifdef USE_INSTANCING
    vIn = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif`)}`;
  };
  if (look.bend) {
    // Its shadow has to change with it.
    const depth = kit.own(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    depth.customProgramCacheKey = () => 'meal-shadow-' + name;
    depth.onBeforeCompile = shape;
    material.userData.depth = depth;
  }
  material.customProgramCacheKey = () => 'meal-' + name;
  material.onBeforeCompile = (shader) => {
    shape(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <beginnormal_vertex>', look.bend ? `#include <beginnormal_vertex>\n  objectNormal = normalize(mix(objectNormal, softNormal, ${look.bend}));` : '#include <beginnormal_vertex>');
    shader.fragmentShader = COMMON + (look.head ?? '') + (look.relief ? `float relief(vec3 p) { ${look.relief} }\n` : '') + shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 food = diffuseColor.rgb;
  float wet = roughness;
  ${look.color}
  diffuseColor.rgb = food;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(wet, 0.86, smoothstep(0.0, 0.6, uBurn));')
      .replace('#include <normal_fragment_maps>', look.relief ? BUMP : '#include <normal_fragment_maps>')
      // Light passes a little way into food, so its shaded side stays warm.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${(look.glow ?? 0.12).toFixed(3)};`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  float dull = 1.0 - 0.75 * smoothstep(0.0, 0.6, uBurn);\n  reflectedLight.directSpecular *= dull;\n  reflectedLight.indirectSpecular *= dull;');
  };
  return material;
}

/** Half the side of the square that marks are painted on, and its texels. */
export const SPAN = 1.7;
const TEXELS = 232;
/** Four heights painted onto a dish from above: what was spread, grated or cut, and where. */
export class Field {
  private readonly data = new Uint16Array(TEXELS * TEXELS * 4);
  private readonly values = new Float32Array(TEXELS * TEXELS * 4);
  readonly texture = new THREE.DataTexture(this.data, TEXELS, TEXELS, THREE.RGBAFormat, THREE.HalfFloatType);
  private readonly seen: { list: readonly Stroke[] | null; last?: Stroke }[] = Array.from({ length: 4 }, () => ({ list: null }));

  constructor() {
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
  }

  /** Adds what is new in `list` to a channel; another list starts it afresh. The list may drop its oldest marks. */
  follow(channel: 0 | 1 | 2 | 3, list: readonly Stroke[], add: (x: number, z: number, before: number, stroke: Stroke) => number) {
    const seen = this.seen[channel], fresh = seen.list !== list;
    if (!fresh && seen.last === list.at(-1)) return;
    if (fresh) for (let i = channel; i < this.values.length; i += 4) this.values[i] = 0;
    for (const stroke of list.slice(fresh || !seen.last ? 0 : list.indexOf(seen.last) + 1)) {
      for (let j = 0, i = channel; j < TEXELS; j++) for (let k = 0; k < TEXELS; k++, i += 4) {
        this.values[i] = add(((k + 0.5) / TEXELS * 2 - 1) * SPAN, ((j + 0.5) / TEXELS * 2 - 1) * SPAN, this.values[i], stroke);
      }
    }
    for (let i = channel; i < this.values.length; i += 4) this.data[i] = THREE.DataUtils.toHalfFloat(this.values[i]);
    this.seen[channel] = { list, last: list.at(-1) };
    this.texture.needsUpdate = true;
  }
  dispose() { this.texture.dispose(); }
}
export const FIELD = `uniform sampler2D uField;
vec4 fieldAt(vec2 p) { return texture2D(uField, p / ${(SPAN * 2).toFixed(1)} + 0.5); }
`;

/** Distance to a stroke, along the ground. */
export function toStroke(x: number, z: number, { a, b }: Stroke) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const q = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - a.x - dx * q, z - a.z - dz * q);
}
/** A soft round heap where a stroke ended. */
export const heap = (radius: number, reach: number) => (x: number, z: number, before: number, { b }: Stroke) => {
  const k = Math.max(1, Math.hypot(b.x, b.z) / reach), d = Math.hypot(x - b.x / k, z - b.z / k) / radius;
  return d < 1 ? before + (1 - d * d) ** 2 : before;
};
export const spot = (x: number, z: number): Stroke => ({ a: { x, z }, b: { x, z } });
export const NO_STROKES: readonly Stroke[] = [];

/** A grid of points over (u, v), both 0 to 1; `v` runs round when `closed`. It faces up where u runs outwards and v from +z to +x. */
export function sheet(us: number, vs: number, at: (u: number, v: number, out: THREE.Vector3) => void, closed = true) {
  const row = closed ? vs : vs + 1, pos = new Float32Array((us + 1) * row * 3), index: number[] = [], p = new THREE.Vector3();
  for (let i = 0; i <= us; i++) for (let j = 0; j < row; j++) {
    at(i / us, j / vs, p);
    p.toArray(pos, (i * row + j) * 3);
    if (i === us || (!closed && j === vs)) continue;
    const a = i * row + j, b = i * row + ((j + 1) % row);
    index.push(a, a + row, b, b, a + row, b + row);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
/** Gives a shape a second one of the same points, reached at `soft`. */
export function morph(geo: THREE.BufferGeometry, cooked: THREE.BufferGeometry) {
  geo.setAttribute('soft', cooked.attributes.position);
  geo.setAttribute('softNormal', cooked.attributes.normal);
  return geo;
}
export const MORPH = 'attribute vec3 soft;\nattribute vec3 softNormal;\n';

export const solid = <T extends THREE.Object3D>(o: T): T => {
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    m.castShadow = m.receiveShadow = true;
    if (!Array.isArray(m.material) && m.material.userData.depth) m.customDepthMaterial = m.material.userData.depth;
  });
  return o;
};
export const place = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => { o.position.set(x, y, z); return o; };

/** Many of one small thing, laid out one by one. */
export class Scatter {
  readonly mesh: THREE.InstancedMesh;
  /** What was laid out last, for a user that skips laying out the same again. */
  laid: unknown = null;
  key = '';
  private readonly seat = new THREE.Object3D();
  private readonly tone = new THREE.Color();
  constructor(kit: MealKit, geometry: THREE.BufferGeometry, material: THREE.Material, most: number, shadow = true) {
    this.mesh = kit.own(new THREE.InstancedMesh(kit.own(geometry), material, most));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
  }
  clear() { this.mesh.count = 0; }
  put(x: number, y: number, z: number, size: number | readonly [number, number, number], rx = 0, ry = 0, rz = 0, tone?: string) {
    const { mesh, seat } = this;
    if (mesh.count >= mesh.instanceMatrix.count) return;
    seat.position.set(x, y, z);
    seat.rotation.set(rx, ry, rz, 'YXZ');
    if (typeof size === 'number') seat.scale.setScalar(size); else seat.scale.set(...size);
    seat.updateMatrix();
    mesh.setMatrixAt(mesh.count, seat.matrix);
    if (tone) mesh.setColorAt(mesh.count, this.tone.set(tone));
    mesh.count++;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

/** A leaf from its outline (half width along its length), folded along the middle and curling down at the tip. */
export function leafShape(half: (t: number) => number, fold = 0.35, curl = 0.3) {
  return sheet(16, 8, (u, v, o) => {
    const w = half(u) * (v * 2 - 1);
    o.set(u - 0.5, Math.abs(w) * fold - curl * (u - 0.4) ** 2 + 0.03 * Math.sin(u * 14) * Math.abs(v * 2 - 1), -w);
  }, false);
}
export const parsley = (t: number) => 0.34 * Math.sin(Math.PI * t) ** 0.7 * (0.72 + 0.28 * Math.cos(t * 19));
export const basil = (t: number) => 0.33 * Math.sin(Math.PI * t ** 0.8) ** 0.8;
/** A curled shred of cheese, one unit long. */
export function shredShape() {
  const line = new THREE.CatmullRomCurve3([[-0.5, 0, 0], [-0.2, 0.05, 0.08], [0.15, 0.04, 0.06], [0.5, 0, -0.08]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(line, 6, 0.1, 5).scale(1, 0.7, 1);
}
/** Shreds in each pinch, and the most of them there can be: and some falling again onto a full heap. */
const EACH = 5;
export const SHREDS = (PINCHES + 30) * EACH;
/**
 * Grated cheese, pinch by pinch. Each shred has one place and one turn for good, however much follows. What falls on a
 * full heap lands exactly on what lies there, so the heap stays as it is.
 * `top` is the height it lies at, `reach` how far out cheese may land and `left` what has not melted or been stirred in.
 */
export function grated(to: Scatter, s: Cooking, marks: readonly Stroke[], left: number, reach: number, top: (x: number, z: number) => number, size: readonly [number, number, number]) {
  // Hundreds of shreds are laid out again only when something about them changes.
  const key = [left, marks.length, s.grated].join();
  if (s.settled && to.laid === marks && to.key === key) return;
  to.laid = s.settled ? marks : null;
  to.key = key;
  to.clear();
  if (left <= 0.02) return;
  marks.forEach(({ b }, i) => {
    const k = Math.max(1, Math.hypot(b.x, b.z) / reach), fall = s.falling(i);
    for (const up of fall && s.covered(i) ? [0, fall] : [fall]) for (let j = 0; j < EACH; j++) {
      // It comes straight down and spreads a little as it falls.
      const r = (m: number) => hash2(i * 9 + j, m, 751) - 0.5, wide = 0.36 * (1 - 0.5 * up), x = b.x / k + r(1) * wide, z = b.z / k + r(3) * wide;
      to.put(x, top(x, z) + 0.05 * (r(2) + 0.5) + 0.018 * (s.under[i] ?? 0) + up * (2 - up) * (GRATER.y - BOARD - 0.4), z, size, r(4) * 0.8 + up * 5, r(5) * TAU, r(6) * 0.8);
    }
  });
}
/** Cheese that is falling as shreds and melts as it cooks: 0 to 1. */
export const melted = (cook: number) => smoothstep(0.15, 0.85, cook);
