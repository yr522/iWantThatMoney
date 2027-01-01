/** The milk bread of the restaurant kitchen: satin dough that takes freehand scores and bakes under a milk glaze. */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, smoothFbm2D, smoothstep } from './kitchenScene';
import type { Stroke } from './restaurantGame';

/** Half the length and half the depth of the loaf, and the height of its widest part. */
const HALF = { x: 1.42, z: 0.9 } as const, WAIST = 0.26;
/** The scores are laid straight down on the loaf, over this many units. */
const SPAN = { x: 3, z: 2 } as const;
const MASK = { w: 384, h: 256 } as const;
/** Distances to a score from −REACH to REACH fill one byte of the mask. */
const REACH = 0.16;
const GRAIN = 512;

/** The scores of the loaf on the recipe page. */
export const sample: Stroke[] = [-0.6, 0, 0.6].map((x) => ({ a: { x: x - 0.19, z: -0.615 }, b: { x: x + 0.19, z: 0.615 } }));

/** Signed distance to the edge of a score that is widest in its middle: below 0 inside it. */
export function groove(x: number, z: number, { a, b }: Stroke) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const q = clamp01(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1));
  const thickness = 0.072 * Math.min(1, Math.hypot(dx, dz) * 1.6);
  return Math.hypot(x - a.x - dx * q, z - a.z - dz * q) - thickness * 4 * q * (1 - q);
}

/** R soft creases of the skin, G where it browns first. Everything drifts; there are no dots or pores. */
function paintGrain() {
  const data = new Uint8Array(GRAIN * GRAIN * 4);
  const spread = (n: number, k: number) => 255 * clamp01((n - 0.5) * k + 0.5);
  for (let i = 0; i < GRAIN * GRAIN; i++) {
    const u = (i % GRAIN) / GRAIN, v = Math.floor(i / GRAIN) / GRAIN;
    data[i * 4] = spread(smoothFbm2D(u * 9, v * 14, 311, 4, 9, 14), 1.7);
    data[i * 4 + 1] = spread(smoothFbm2D(u * 5, v * 5, 331, 3, 5, 5), 2);
    data[i * 4 + 3] = 255;
  }
  const grain = new THREE.DataTexture(data, GRAIN, GRAIN);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return grain;
}

function loafGeometry() {
  const ball = new THREE.SphereGeometry(1, 144, 80);
  // One closed skin: without the seam of the sphere, the gloss runs round it unbroken.
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const geo = mergeVertices(ball, 1e-5);
  ball.dispose();
  const pos = geo.attributes.position;
  const skin = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, z);
    // Unrolled from the crown, so the grain never pinches at the top or stretches down the sides.
    const k = r > 1e-6 ? Math.atan2(r, y) / r : 1;
    skin[i * 2] = x * k * 0.3;
    skin[i * 2 + 1] = z * k * 0.2;
    // Shaped by hand: a little fuller here and there.
    const full = 1 + (smoothFbm2D(x * 1.5 + 4, z * 1.5 + y + 4, 379, 2) - 0.5) * 0.05;
    pos.setXYZ(i, HALF.x * x * full, WAIST + y * (y < 0 ? WAIST : 0.83 * full), HALF.z * z * full);
  }
  geo.setAttribute('skin', new THREE.BufferAttribute(skin, 2));
  geo.setAttribute('rest', pos.clone());
  geo.computeVertexNormals();
  return geo;
}

const VERTEX = `attribute vec2 skin;
attribute vec3 rest;
varying vec2 vSkin;
varying vec3 vRest;
`;
const FRAGMENT = `uniform sampler2D uScores;
uniform sampler2D uGrain;
uniform float uBake;
uniform float uBurn;
varying vec2 vSkin;
varying vec3 vRest;
vec2 scoreUv(vec3 p) { return vec2(p.x / ${SPAN.x.toFixed(1)}, p.z / ${SPAN.z.toFixed(1)}) + 0.5; }
// Below 0 inside a score, in units of the loaf.
float scoreEdge(vec3 p) { return (0.5 - texture2D(uScores, scoreUv(p)).r) * ${(REACH * 2).toFixed(2)}; }
float breadRelief(vec3 p, vec2 at) {
  return mix(-0.012, 0.006 * texture2D(uGrain, at).r, smoothstep(-0.02, 0.006, scoreEdge(p)));
}
`;
const COLOR = `#include <map_fragment>
  vec4 grain = texture2D(uGrain, vSkin);
  float edge = scoreEdge(vRest);
  float opened = (1.0 - smoothstep(-0.016, 0.004, edge)) * step(${WAIST.toFixed(2)}, vRest.y);
  // 0 where it rests, 1 at the crown.
  float high = clamp(vRest.y / 1.09, 0.0, 1.0);
  // Raw dough: ivory, a shade warmer and darker towards the foot.
  vec3 dough = mix(vec3(0.4, 0.305, 0.18), vec3(0.455, 0.385, 0.27), smoothstep(0.0, 0.6, high));
  dough *= 0.94 + 0.12 * grain.r;
  // The crown takes the heat; the sides stay soft and pale, as where buns were baked against each other.
  float crown = smoothstep(0.2, 0.86, high + (grain.g - 0.5) * 0.16);
  float foot = 1.0 - smoothstep(0.0, 0.13, high);
  float tan = uBake * (0.3 + 0.7 * crown + 0.3 * foot + (grain.g - 0.5) * 0.12);
  // The lips of a score stand out into the heat.
  tan += uBake * 0.16 * smoothstep(-0.004, 0.012, edge) * (1.0 - smoothstep(0.012, 0.06, edge)) * crown;
  vec3 crust = mix(dough, vec3(0.56, 0.32, 0.095), smoothstep(0.04, 0.36, tan));
  crust = mix(crust, vec3(0.46, 0.155, 0.018), smoothstep(0.32, 0.68, tan));
  crust = mix(crust, vec3(0.235, 0.052, 0.006), smoothstep(0.64, 1.1, tan));
  crust *= 0.93 + 0.14 * grain.r;
  // Inside a score: moist dough first, then soft pale crumb, golden towards the lips.
  float deep = smoothstep(0.0, 0.055, -edge);
  vec3 crumb = mix(dough * vec3(0.9, 0.84, 0.74), mix(vec3(0.44, 0.2, 0.045), vec3(0.6, 0.4, 0.17), deep), uBake);
  crumb *= 0.95 + 0.1 * grain.r;
  vec3 bread = mix(crust, crumb, opened);
  // Left too long it turns deep chestnut, then coal, the crown first.
  float scorch = uBurn * (0.8 + 0.5 * crown + 0.3 * (grain.g - 0.5)) * (1.0 - 0.2 * opened);
  // In the end it is black all over, with no patches left.
  scorch = clamp(mix(scorch, 1.0, uBurn * uBurn), 0.0, 1.0);
  float charred = smoothstep(0.45, 0.95, scorch);
  bread = mix(bread, bread * vec3(0.3, 0.2, 0.16) + vec3(0.012, 0.004, 0.002), smoothstep(0.0, 0.5, scorch));
  bread = mix(bread, vec3(0.013, 0.01, 0.009) + bread * 0.12, charred);
  // Settled on the board, it shades its own foot.
  bread *= 0.72 + 0.28 * smoothstep(0.0, 0.16, high);
  diffuseColor.rgb = bread;
`;
// Milk brushed over the crown bakes to a gloss; the sides, the crumb and burnt crust stay dull.
const ROUGHNESS = `#include <roughnessmap_fragment>
  float glaze = uBake * smoothstep(0.25, 0.7, high) * smoothstep(0.0, 0.07, edge);
  roughnessFactor = mix(0.56, 0.2 + 0.1 * grain.r, glaze);
  roughnessFactor = mix(roughnessFactor, 0.86, max(smoothstep(0.0, 0.6, scorch), opened * 0.9));
`;
const BUMP = `#include <normal_fragment_maps>
  {
    vec3 px = dFdx(vRest), py = dFdy(vRest);
    vec2 gx = dFdx(vSkin), gy = dFdy(vSkin);
    float here = breadRelief(vRest, vSkin);
    vec2 slope = vec2(breadRelief(vRest + px, vSkin + gx), breadRelief(vRest + py, vSkin + gy)) - here;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2));
  }
`;

export type Loaf = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

/** All loaves of one kitchen carry the same scores; each bakes by itself. */
export class KitchenBread {
  private readonly loaves: Loaf[] = [];
  private readonly data = new Uint8Array(MASK.w * MASK.h * 4);
  private readonly scores = new THREE.DataTexture(this.data, MASK.w, MASK.h);
  /** Shared with the other dishes of the kitchen. */
  readonly grain = paintGrain();
  private marks: readonly Stroke[] | null = null;
  private done = 0;

  constructor() {
    this.scores.minFilter = this.scores.magFilter = THREE.LinearFilter;
    this.scores.needsUpdate = true;
  }

  /** `skin` is a PBR material of the scene, one for each loaf. */
  loaf(skin: THREE.MeshStandardMaterial): Loaf {
    const own = skin.userData.bread = { uBake: { value: 0 }, uBurn: { value: 0 } };
    const shared = { uScores: { value: this.scores }, uGrain: { value: this.grain } };
    skin.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, own, shared);
      shader.vertexShader = VERTEX + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSkin = skin;\n  vRest = rest;');
      shader.fragmentShader = FRAGMENT + shader.fragmentShader
        .replace('#include <map_fragment>', COLOR)
        .replace('#include <roughnessmap_fragment>', ROUGHNESS)
        .replace('#include <normal_fragment_maps>', BUMP)
        // Light passes a little way into dough and crumb, so their shaded side stays warm.
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * mix(0.16, 0.1, uBake);')
        // Burnt crust is dry and throws back little of the room.
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  float dull = 1.0 - 0.75 * max(smoothstep(0.0, 0.6, scorch), opened);\n  reflectedLight.directSpecular *= dull;\n  reflectedLight.indirectSpecular *= dull;');
    };
    const mesh: Loaf = new THREE.Mesh(loafGeometry(), skin);
    this.loaves.push(mesh);
    return mesh;
  }

  /** How far a loaf has browned, 0 raw to 1 golden, and burnt after that, 0 to 1. */
  bake(loaf: Loaf, amount: number, burn = 0) {
    loaf.material.userData.bread.uBake.value = amount;
    loaf.material.userData.bread.uBurn.value = burn;
  }

  /** Follows the scores of one cook; another list is another loaf. Each score costs one pass. */
  follow(marks: readonly Stroke[]) {
    const fresh = this.marks !== marks;
    if (!fresh && this.done === marks.length) return;
    if (fresh) {
      this.marks = marks;
      this.done = 0;
      this.data.fill(0);
    }
    const added = marks.slice(this.done);
    this.done = marks.length;
    for (const line of added) this.engrave(line);
    this.scores.needsUpdate = true;
    for (const { geometry } of this.loaves) {
      const { position: pos, rest } = geometry.attributes;
      // What each point keeps of its height beside the cuts, and how deep it lies in one.
      const shape: Float32Array = geometry.userData.shape ??= new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const y = rest.getY(i);
        if (fresh) {
          shape[i * 2] = 1;
          shape[i * 2 + 1] = 0;
        }
        if (y > WAIST) for (const line of added) {
          const d = groove(rest.getX(i), rest.getZ(i), line);
          // Swells multiply, so the dough between two cuts stays one round cushion without a crease.
          shape[i * 2] *= smoothstep(-0.02, 0.3, d);
          shape[i * 2 + 1] = Math.max(shape[i * 2 + 1], 1 - smoothstep(-0.075, 0.02, d));
        }
        pos.setY(i, y - (0.075 * (1 - shape[i * 2]) + 0.07 * shape[i * 2 + 1]) * smoothstep(WAIST, 0.55, y));
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    }
  }

  private engrave(line: Stroke) {
    for (let i = 0; i < MASK.w * MASK.h; i++) {
      const x = (((i % MASK.w) + 0.5) / MASK.w - 0.5) * SPAN.x, z = ((Math.floor(i / MASK.w) + 0.5) / MASK.h - 0.5) * SPAN.z;
      this.data[i * 4] = Math.max(this.data[i * 4], 255 * clamp01(0.5 - groove(x, z, line) / (REACH * 2)));
    }
  }

  dispose() {
    for (const loaf of this.loaves) loaf.geometry.dispose();
    this.scores.dispose();
    this.grain.dispose();
  }
}
