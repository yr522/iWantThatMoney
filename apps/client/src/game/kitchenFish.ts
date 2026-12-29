/** The fish of the restaurant kitchen: one model that changes species, loses its scales, takes scores and salt, and browns on each side. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FishId } from '@moratorium/shared';
import { hash2 } from './fieldTiles';
import { clamp01, mixInto, rampInto, rgb, smoothFbm2D, smoothTexture, smoothstep, type Rgb, type Texel } from './kitchenScene';
import { SCALES, distanceTo, type Stroke } from './restaurantGame';

/**
 * It lies on its side along x with the head to the left: x is its length, z its height (the back is −z) and y its
 * thickness. All colour is laid straight down on it, so both sides share one picture of this many units.
 */
const SPAN = { x: 3.2, z: 1.6 } as const;
const SNOUT = -1.42, ROOT = 0.98, TIP = 1.52;
/** The corner of the picture nothing else uses, for the small fins on the cheeks. */
const SPARE = { x: -1.36, z: -0.67, w: 0.4, h: 0.2 } as const;

interface Look {
  /** Half the height and half the thickness of the body at their most. */
  deep: number; thick: number;
  /** Height of the back fin above the body, half the spread of the tail and how far it is notched. */
  fin: number; tail: number; notch: number;
  whiskers?: boolean;
  /** From the back over the side to the belly. */
  body: readonly Rgb[];
  fins: readonly Rgb[];
  gill: Rgb;
  /** Markings over the body colour: `x` along the fish, `v` −1 at the back to 1 at the belly. */
  mark?: (out: Texel, x: number, v: number) => void;
}
const ramp = (...hex: string[]) => hex.map(rgb);
const over = (out: Texel, color: Rgb, t: number) => mixInto(out, [out.r, out.g, out.b], color, t);
const koiRed = rgb('#dd4a24'), blush = rgb('#e08a66');
const LOOKS: Record<FishId, Look> = {
  silver_crucian: {
    deep: 0.54, thick: 0.185, fin: 0.2, tail: 0.46, notch: 0.2,
    body: ramp('#4c6177', '#7890a5', '#a9bac8', '#d3dde5', '#f3f3ee'), fins: ramp('#5d7a92', '#8fabbf', '#bccfdb'), gill: rgb('#54687c'),
  },
  golden_carp: {
    deep: 0.5, thick: 0.19, fin: 0.21, tail: 0.5, notch: 0.24, whiskers: true,
    body: ramp('#a2561a', '#d0822a', '#efab41', '#fbd074', '#fff0c4'), fins: ramp('#b4551c', '#df8130', '#f6ad5a'), gill: rgb('#a35a1c'),
  },
  amber_trout: {
    deep: 0.42, thick: 0.175, fin: 0.17, tail: 0.42, notch: 0.13,
    body: ramp('#6b5122', '#a07c33', '#d2ab52', '#efd58e', '#fdf3d3'), fins: ramp('#8b6526', '#bb8f3e', '#e2bf74'), gill: rgb('#7d5c28'),
    mark: (o, x, v) => over(o, blush, 0.72 * (1 - smoothstep(0.08, 0.3, Math.abs(v - 0.06))) * smoothstep(-0.95, -0.6, x)),
  },
  sun_koi: {
    deep: 0.48, thick: 0.19, fin: 0.23, tail: 0.54, notch: 0.27, whiskers: true,
    body: ramp('#e6e0d6', '#f2eee7', '#faf8f4', '#fffefb', '#fffdf6'), fins: ramp('#e9875c', '#f6b797', '#fde3d5'), gill: rgb('#cbbdae'),
    // Three broad saddles of red over the back, as on the koi in the bag.
    mark: (o, x, v) => {
      const patch = (cx: number, w: number, low: number) => smoothstep(1.06, 0.92, Math.hypot((x - cx) / w, (v + 1.05) / (low + 1.05)));
      over(o, koiRed, 0.94 * Math.max(patch(-0.98, 0.3, -0.15), patch(-0.12, 0.4, 0.28), patch(0.66, 0.24, 0.1)));
    },
  },
};

/** Half the height of the body at `x`, 0 beyond it. */
function heightAt(look: Look, x: number) {
  const t = (x - SNOUT) / (ROOT - SNOUT);
  if (t <= 0 || t > 1) return 0;
  return look.deep * Math.sin(Math.PI * t ** 0.68) ** 0.8 + 0.115 * smoothstep(0.55, 1, t);
}
function thicknessAt(look: Look, x: number) {
  const t = (x - SNOUT) / (ROOT - SNOUT);
  if (t <= 0 || t > 1) return 0;
  return look.thick * Math.sin(Math.PI * t ** 0.56) ** 0.6 + 0.03 * smoothstep(0.55, 1, t);
}
/** Height of the skin over the middle of the body at a point on it. */
const surfaceAt = (look: Look, x: number, z: number) => {
  const h = heightAt(look, x);
  return h ? thicknessAt(look, x) * Math.max(0, 1 - (z / h) ** 2) ** 0.4 : 0;
};
const COOKED_EYE = new THREE.Color('#a4967c');
const EYE = { x: -1.13, z: -0.075, r: 0.066 } as const;

function lay(geo: THREE.BufferGeometry, fin: number, at?: (x: number, z: number) => readonly [number, number]) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2), fins = new Float32Array(pos.count).fill(fin);
  for (let i = 0; i < pos.count; i++) {
    const [x, z] = at ? at(pos.getX(i), pos.getZ(i)) : [pos.getX(i), pos.getZ(i)];
    uv[i * 2] = 0.5 + x / SPAN.x;
    uv[i * 2 + 1] = 0.5 - z / SPAN.z;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('fin', new THREE.BufferAttribute(fins, 1));
  return geo;
}

/** A thin fin from its outline, drawn with the back of the fish upwards. */
function finShape(outline: readonly (readonly [number, number])[]) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 4 })
    .translate(0, 0, -0.007).rotateX(-Math.PI / 2);
}
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

function fishGeometry(look: Look) {
  // The body: rings from the snout to the root of the tail, closed at both ends.
  const along = 72, around = 36;
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= along; i++) {
    // Rings stand closer together at the round snout.
    const t = i / along, x = SNOUT + (ROOT - SNOUT) * (t < 1 ? 0.0004 + t ** 1.25 : 1);
    const h = heightAt(look, x), w = thicknessAt(look, x), end = i === along ? 0 : 1;
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2, s = Math.sin(a);
      pos.push(x, w * Math.sign(s) * Math.abs(s) ** 0.8 * end, -h * Math.cos(a) * end);
      if (i < along) {
        const a0 = i * around + j, b0 = i * around + ((j + 1) % around);
        index.push(a0, b0, a0 + around, b0, b0 + around, a0 + around);
      }
    }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  body.setIndex(index);
  body.computeVertexNormals();

  // Fins along an edge of the body: they start inside it and lean back.
  const edge = (x0: number, x1: number, tall: number, side: 1 | -1, shape: (t: number) => number) => {
    const root = steps(10).map((t) => { const x = x0 + (x1 - x0) * t; return [x, side * heightAt(look, x) * 0.86] as const; });
    const rim = steps(10).map((t) => {
      const x = x0 + (x1 - x0) * t, up = tall * shape(t);
      return [x + up * 0.55, side * (heightAt(look, x) * 0.98 + up)] as const;
    });
    return finShape([...root, ...rim.reverse()]);
  };
  const back = edge(-0.5, 0.5, look.fin, 1, (t) => Math.min(1, (t * 6) ** 0.7) * (1 - 0.68 * t));
  const belly = edge(-0.2, 0.06, look.fin * 0.8, -1, (t) => Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)));
  const vent = edge(0.42, 0.68, look.fin * 0.75, -1, (t) => Math.min(1, t * 5) * (1 - 0.6 * t));
  const stem = heightAt(look, ROOT) * 0.92;
  const lobe = (t: number) => stem + (look.tail - stem) * t ** 0.8;
  const upper = steps(8).map((t) => [ROOT - 0.08 + (TIP - ROOT + 0.08) * t, lobe(t)] as const);
  const middle = steps(8).map((t) => { const v = 1 - 2 * t; return [TIP - look.notch * (1 - Math.abs(v) ** 1.5), look.tail * v] as const; });
  const tail = finShape([...upper, ...middle.slice(1, -1), ...upper.map(([x, y]) => [x, -y] as const).reverse()]);
  const curl = tail.attributes.position;
  for (let i = 0; i < curl.count; i++) curl.setY(i, curl.getY(i) + 0.09 * clamp01((curl.getX(i) - ROOT) / (TIP - ROOT)) ** 2 - 0.02);

  const parts = [lay(body, 0).toNonIndexed(), ...[back, belly, vent, tail].map((g) => lay(g, 1))];
  // A small fin behind each gill, standing a little off the body.
  const leaf = steps(12).map((t) => { const a = t * Math.PI * 2; return [0.19 - 0.19 * Math.cos(a), 0.085 * Math.sin(a) * (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(a)))] as const; }).slice(0, -1);
  for (const side of [1, -1]) {
    const g = lay(finShape(leaf), 1, (x, z) => [SPARE.x - SPARE.w / 2 + (x / 0.38) * SPARE.w, SPARE.z + z]);
    g.rotateZ(side * 0.13).rotateY(-0.42);
    parts.push(g.translate(-0.62, side * (surfaceAt(look, -0.62, 0.12) - 0.004), 0.12));
  }
  if (look.whiskers) for (const side of [1, -1]) {
    const line = new THREE.CatmullRomCurve3([[-1.35, 0.05, 0.07], [-1.42, 0.09, 0.14], [-1.4, 0.1, 0.24]].map(([x, y, z]) => new THREE.Vector3(x, y * side, z)));
    parts.push(lay(new THREE.TubeGeometry(line, 8, 0.011, 5), 1, () => [SPARE.x, SPARE.z]).toNonIndexed());
  }
  const whole = mergeGeometries(parts)!;
  for (const g of [body, back, belly, vent, tail, ...parts]) g.dispose();
  return whole;
}

/** Rows of overlapping scales at a point: their curved edges, and the soft swell inside each. */
function scalesAt(x: number, z: number, wide: number, tall: number) {
  const row = Math.floor(z / (tall / 2));
  let line = 0, shade = 0;
  for (let r = row - 1; r <= row + 2; r++) {
    const cz = r * (tall / 2), cx = (Math.floor(x / wide + (r & 1 ? 0.5 : 0)) + (r & 1 ? 0 : 0.5)) * wide;
    const d = Math.hypot((x - cx) / (wide * 0.5), (z - cz) / (tall * 0.5));
    line = Math.max(line, (1 - smoothstep(0.02, 0.15, Math.abs(d - 0.96))) * (x > cx - wide * 0.1 ? 1 : 0));
    if (d < 1) shade = Math.max(shade, 1 - d);
  }
  return { line, shade };
}

const PICTURE = { w: 640, h: 320 } as const;
/** The skin of a species, with its scales or without. */
function paintSkin(look: Look, scaly: boolean) {
  const last = look.body.length - 1;
  const pale = rgb('#fffef6'), dark = rgb('#2b2422'), iris = rgb('#e8b94c');
  return smoothTexture(PICTURE.w, PICTURE.h, (px, py, o) => {
    const x = ((px + 0.5) / PICTURE.w - 0.5) * SPAN.x, z = ((py + 0.5) / PICTURE.h - 0.5) * SPAN.z;
    const h = heightAt(look, x), v = h ? z / h : 2;
    const drift = smoothFbm2D(x * 2.6 + 5, z * 3.4 + 9, 211, 3) - 0.5;
    if (Math.abs(v) > 1.02 || x > ROOT - 0.03) {
      // Fins: soft rays running outwards, paler towards the rim.
      const spare = z < -0.5 && x < -1.1;
      const [cx, cz] = spare ? [SPARE.x - 0.34, SPARE.z] : x > ROOT - 0.06 ? [0.55, 0] : [x * 0.86 - 0.12, 0];
      const a = Math.atan2(z - cz, x - cx), out = spare ? (x - SPARE.x) / SPARE.w + 0.5 : x > ROOT - 0.06 ? (x - ROOT) / 0.5 : clamp01((Math.abs(z) - h) / 0.22);
      rampInto(o, look.fins, 0.3 + out * 1.4 + Math.sin(a * 46) * 0.28 + drift * 0.6);
      return;
    }
    rampInto(o, look.body, clamp01((v + 1) / 2) ** 0.9 * last + drift * 0.7);
    look.mark?.(o, x + drift * 0.12, v + drift * 0.2);
    // One long gleam along the shoulder.
    over(o, pale, 0.34 * (1 - smoothstep(0.03, 0.2, Math.abs(v + 0.42 + drift * 0.1))) * smoothstep(-1.2, -0.7, x) * (1 - smoothstep(0.5, 0.95, x)));
    const gill = -0.8 + 0.15 * (1 - (v - 0.05) ** 2);
    if (scaly && x > gill) {
      // Rows of overlapping scales as a fine net of curved lines, fading out towards head, tail and edges.
      const { line, shade } = scalesAt(x, z, 0.15, 0.115);
      const fade = smoothstep(gill, gill + 0.16, x) * (1 - smoothstep(0.62, 0.95, x)) * (1 - smoothstep(0.72, 0.98, Math.abs(v)));
      over(o, look.gill, line * 0.4 * fade);
      over(o, pale, shade * 0.16 * fade);
    }
    // The gill cover, the mouth and the ring of the eye.
    over(o, look.gill, (1 - smoothstep(0.008, 0.04, Math.abs(x - gill))) * (1 - smoothstep(0.62, 0.86, Math.abs(v))) * 0.75);
    over(o, look.gill, 0.16 * (1 - smoothstep(0, 0.16, Math.abs(x - gill - 0.09))) * (x > gill ? 1 : 0));
    const mouth = 0.05 + (x + 1.4) * 0.26;
    over(o, dark, 0.62 * (1 - smoothstep(0.006, 0.02, Math.abs(z - mouth))) * (1 - smoothstep(-1.29, -1.24, x)));
    const eye = Math.hypot(x - EYE.x, z - EYE.z) / EYE.r;
    over(o, look.gill, 0.5 * (1 - smoothstep(1.2, 1.65, eye)));
    over(o, iris, 1 - smoothstep(1.16, 1.3, eye));
  });
}

/** What has been done to the skin: R scales gone, B scores, A a fixed drift of tone for the browning. */
const MASK = { w: 512, h: 256 } as const;

/** How the skin cooks: R fine creases, G the prints the scales left, B where it browns first, A how unevenly a bar marks it. */
const GRAIN = { w: 1024, h: 512 } as const;
function paintGrain() {
  const data = new Uint8Array(GRAIN.w * GRAIN.h * 4);
  const spread = (n: number, k: number) => 255 * clamp01((n - 0.5) * k + 0.5);
  for (let i = 0; i < GRAIN.w * GRAIN.h; i++) {
    const x = (((i % GRAIN.w) + 0.5) / GRAIN.w - 0.5) * SPAN.x, z = (0.5 - (Math.floor(i / GRAIN.w) + 0.5) / GRAIN.h) * SPAN.z;
    data[i * 4] = spread(smoothFbm2D(x * 9 + 7, z * 8 + 7, 241, 3), 1.8);
    data[i * 4 + 1] = 255 * scalesAt(x, z, 0.082, 0.064).line * smoothstep(-0.8, -0.6, x) * (1 - smoothstep(0.7, 0.98, x));
    data[i * 4 + 2] = spread(smoothFbm2D(x * 5.5 + 11, z * 3 + 11, 257, 4), 2.3);
    data[i * 4 + 3] = spread(smoothFbm2D(x * 9 + 2, z * 6 + 2, 263, 4), 2);
  }
  const grain = new THREE.DataTexture(data, GRAIN.w, GRAIN.h);
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  return grain;
}

/** Salt on the fish: the crystals one clump leaves, and the most that are drawn. They are one draw call. */
const CRYSTALS = { each: 42, most: 1200 } as const;

const VERTEX = `attribute float fin;
varying vec3 vFishP;
varying vec3 vFishN;
varying float vFin;
`;
const FRAGMENT = `uniform sampler2D uMask;
uniform sampler2D uBare;
uniform sampler2D uGrain;
uniform vec2 uToast;
uniform float uBar;
varying vec3 vFishP;
varying vec3 vFishN;
varying float vFin;
float fishRelief(vec2 at, float cooked) {
  vec4 m = texture2D(uMask, at);
  vec4 g = texture2D(uGrain, at);
  return -0.026 * smoothstep(0.3, 0.95, m.b) + 0.018 * cooked * g.r;
}
`;
const COLOR = `#include <map_fragment>
  vec4 fishMask = texture2D(uMask, vMapUv);
  float score = fishMask.b * (1.0 - vFin), tone = fishMask.a;
  vec3 skin = mix(diffuseColor.rgb, texture2D(uBare, vMapUv).rgb, max(fishMask.r, vFin));
  // Which side this is, and how far the fire below creeps round to it.
  float upper = smoothstep(-0.32, 0.32, vFishN.y + vFishP.y * 1.4);
  float mine = mix(uToast.y, uToast.x, upper), across = mix(uToast.x, uToast.y, upper);
  float rim = 1.0 - abs(vFishN.y);
  float heat = clamp(max(mine, across * (0.2 + 0.45 * rim)) * (1.0 + 0.16 * vFin), 0.0, 1.0);
  float cooked = smoothstep(0.02, 0.42, heat);
  float charred = smoothstep(0.88, 1.0, heat);
  // The kitchen is brightly lit: keep the skin below white so its shape can be seen.
  skin *= 0.58;
  float grey = dot(skin, vec3(0.3, 0.59, 0.11));
  // Cooked skin keeps its own silver or gold, tightens over the prints of the scales and turns oily.
  vec4 grain = texture2D(uGrain, vMapUv);
  vec3 done = mix(vec3(grey), skin, 0.72) * vec3(0.94, 0.72, 0.4) + vec3(0.016, 0.007, 0.0);
  done *= (0.78 + 0.4 * grain.r) * (1.0 - 0.2 * grain.g);
  skin = mix(skin, done, cooked);
  // It browns unevenly: golden where the fat runs, deep brown where it is hottest.
  float roast = smoothstep(0.2, 0.8, heat);
  float patchy = grain.b * 0.7 + tone * 0.3 + rim * 0.12;
  vec3 golden = vec3(0.42, 0.18, 0.026) * (0.55 + 1.5 * grey), umber = vec3(0.12, 0.036, 0.009) * (0.7 + 0.6 * grain.r);
  skin = mix(skin, golden, smoothstep(0.28, 0.62, patchy) * roast * 0.85);
  skin = mix(skin, umber, smoothstep(0.56, 0.86, patchy) * roast * 0.75);
  skin = mix(skin, umber, vFin * roast * (0.3 + 0.6 * grain.b));
  // Where the bars of the grill touched it.
  float bar = abs(fract((vFishP.x + (grain.a - 0.5) * 0.03) / uBar + 0.5) - 0.5) * uBar;
  float touched = smoothstep(0.5, 0.86, abs(vFishN.y)) * smoothstep(0.24, 0.6, mine) * (1.0 - vFin);
  float wide = 0.022 + 0.026 * grain.a;
  float seared = (1.0 - smoothstep(wide * 0.55, wide + 0.014, bar)) * touched * (0.72 + 0.28 * grain.r);
  skin = mix(skin, umber * 1.5, (1.0 - smoothstep(wide * 0.8, wide + 0.05, bar)) * touched * 0.72);
  skin = mix(skin, vec3(0.014, 0.007, 0.004), seared * 0.94);
  // A score shows raw flesh at first; its thin edges take the most heat, so it chars before the skin does.
  float open = 0.68 - 0.1 * cooked;
  vec3 flesh = mix(vec3(0.62, 0.36, 0.28), mix(vec3(0.3, 0.13, 0.035), vec3(0.1, 0.028, 0.009) * (0.6 + 0.8 * grain.a), smoothstep(0.14, 0.5, heat)), cooked);
  flesh = mix(flesh, vec3(0.005, 0.003, 0.002), smoothstep(0.84, 1.0, heat));
  skin = mix(skin, umber, smoothstep(0.02, 0.3, score) * roast * 0.7);
  skin = mix(skin, skin * vec3(0.3, 0.2, 0.17), smoothstep(0.1, 0.42, score) * 0.88);
  float cut = smoothstep(open, open + 0.16, score);
  skin = mix(skin, flesh, cut);
  vec3 coal = vec3(0.009, 0.006, 0.005) + skin * 0.035;
  skin = mix(skin, coal, charred * (0.88 + 0.12 * tone));
  diffuseColor.rgb = skin;
`;
const BUMP = `#include <normal_fragment_maps>
  {
    vec2 du = dFdx(vMapUv), dv = dFdy(vMapUv);
    float here = fishRelief(vMapUv, cooked);
    vec2 slope = vec2(fishRelief(vMapUv + du, cooked), fishRelief(vMapUv + dv, cooked)) - here;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    normal = normalize(abs(det) * normal - sign(det) * (slope.x * r1 + slope.y * r2) * (1.0 - vFin));
  }
`;

interface Kind { look: Look; geometry: THREE.BufferGeometry; scaly: THREE.Texture; bare: THREE.Texture }

export class KitchenFish {
  readonly group = new THREE.Group();
  private readonly kinds = new Map<FishId, Kind>();
  private readonly body: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly eyes: THREE.Mesh[] = [];
  private readonly ball = new THREE.SphereGeometry(EYE.r, 18, 12).scale(1, 0.36, 1);
  private readonly data = new Uint8Array(MASK.w * MASK.h * 4);
  private readonly mask = new THREE.DataTexture(this.data, MASK.w, MASK.h);
  private readonly uniforms = {
    uMask: { value: this.mask as THREE.Texture },
    uBare: { value: null as THREE.Texture | null },
    uGrain: { value: paintGrain() },
    uToast: { value: new THREE.Vector2() },
    uBar: { value: 1 },
  };
  private readonly crystal = new THREE.BoxGeometry(0.024, 0.02, 0.024);
  /** When each crystal browns and burns, 0 first to 1 last. */
  private readonly turns = new THREE.InstancedBufferAttribute(new Float32Array(CRYSTALS.most), 1);
  private readonly salt: THREE.InstancedMesh;
  private readonly seat = new THREE.Object3D();
  private id: FishId | null = null;
  private shown: object | null = null;
  private done = { scrapes: 0, scaled: false, marks: 0, salted: 0 };

  /** `skin`, `eye` and `crystal` are the scene's own PBR materials; `bar` is the distance between the bars of its grill. */
  constructor(skin: THREE.MeshStandardMaterial, private readonly eye: THREE.MeshStandardMaterial, bar: number, crystal: THREE.MeshStandardMaterial) {
    this.uniforms.uBar.value = bar;
    skin.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = VERTEX + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFishP = position;\n  vFishN = normal;\n  vFin = fin;');
      shader.fragmentShader = FRAGMENT + shader.fragmentShader
        .replace('#include <map_fragment>', COLOR)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(mix(0.32, 0.24 + 0.2 * grain.b, cooked) + charred * 0.4 + seared * 0.2, 0.0, 1.0);')
        .replace('#include <normal_fragment_maps>', BUMP)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.12;')
        // No light glints off the inside of a cut or its charred lips, so it reads as open and deep, never as a ridge.
        .replace('#include <opaque_fragment>', `
  outgoingLight *= 1.0 - 0.5 * cooked * smoothstep(0.08, 0.5, score);
  outgoingLight = mix(outgoingLight, flesh * (0.6 + 0.4 * smoothstep(open, 1.0, score)) * mix(1.45, 1.0, cooked), cut * 0.94);
  #include <opaque_fragment>`);
    };
    this.body = new THREE.Mesh(new THREE.BufferGeometry(), skin);
    this.group.add(this.body);
    for (let i = 0; i < 2; i++) {
      const eye = new THREE.Mesh(this.ball, this.eye);
      this.eyes.push(eye);
      this.group.add(eye);
    }
    this.crystal.setAttribute('turn', this.turns);
    crystal.onBeforeCompile = (shader) => {
      shader.uniforms.uToast = this.uniforms.uToast;
      shader.vertexShader = 'attribute float turn;\nvarying float vTurn;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vTurn = turn;');
      shader.fragmentShader = 'uniform vec2 uToast;\nvarying float vTurn;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
  float heat = max(uToast.x, uToast.y * 0.3), late = vTurn * 0.42;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.22, 0.05), smoothstep(0.3 + late, 0.56 + late, heat));
  float burnt = smoothstep(0.46 + late, 0.62 + late * 0.9, heat);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.008, 0.006), burnt);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.3;');
    };
    this.salt = new THREE.InstancedMesh(this.crystal, crystal, CRYSTALS.most);
    this.salt.count = 0;
    this.salt.frustumCulled = false;
    this.salt.castShadow = false;
    this.group.add(this.salt);
    this.mask.minFilter = this.mask.magFilter = THREE.LinearFilter;
    for (let i = 0; i < MASK.w * MASK.h; i++) {
      const { x, z } = this.spot(i);
      this.data[i * 4 + 3] = 255 * clamp01((smoothFbm2D(x * 2.4 + 3, z * 3.2 + 3, 223, 4) - 0.5) * 1.9 + 0.5);
    }
  }

  /** Half its thickness: how high its middle lies above what it rests on. */
  get thick() { return this.look.thick; }
  private get look() { return LOOKS[this.id ?? 'silver_crucian']; }

  private spot(i: number) {
    return { x: (((i % MASK.w) + 0.5) / MASK.w - 0.5) * SPAN.x, z: (0.5 - (Math.floor(i / MASK.w) + 0.5) / MASK.h) * SPAN.z };
  }

  become(id: FishId) {
    if (this.id === id) return;
    this.id = id;
    let kind = this.kinds.get(id);
    if (!kind) {
      const look = LOOKS[id];
      kind = { look, geometry: fishGeometry(look), scaly: paintSkin(look, true), bare: paintSkin(look, false) };
      this.kinds.set(id, kind);
    }
    this.body.geometry = kind.geometry;
    // The first picture adds a map to the material, which changes its shader.
    if (!this.body.material.map) this.body.material.needsUpdate = true;
    this.body.material.map = kind.scaly;
    this.uniforms.uBare.value = kind.bare;
    this.eyes.forEach((eye, i) => eye.position.set(EYE.x, (i ? -1 : 1) * (surfaceAt(kind!.look, EYE.x, EYE.z) - 0.006), EYE.z));
  }

  /** Browning of the side now called upper (+y) and of the lower one, 0 raw to 1 burnt black. */
  toast(upper: number, lower: number) {
    this.uniforms.uToast.value.set(upper, lower);
    // A cooked eye turns pale.
    this.eye.color.set('#17151a').lerp(COOKED_EYE, smoothstep(0.12, 0.5, Math.max(upper, lower)) * 0.9);
  }

  /** Runs `edit` over the mask within `reach` of a stroke; it changes one texel's bytes in place. */
  private brush(stroke: Stroke, reach: number, edit: (i: number, x: number, z: number) => void) {
    const { a, b } = stroke;
    const col = (x: number) => (x / SPAN.x + 0.5) * MASK.w, row = (z: number) => (0.5 - z / SPAN.z) * MASK.h;
    const x0 = Math.max(0, Math.floor(col(Math.min(a.x, b.x) - reach))), x1 = Math.min(MASK.w - 1, Math.ceil(col(Math.max(a.x, b.x) + reach)));
    const y0 = Math.max(0, Math.floor(row(Math.max(a.z, b.z) + reach))), y1 = Math.min(MASK.h - 1, Math.ceil(row(Math.min(a.z, b.z) - reach)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * MASK.w + x, p = this.spot(i);
      edit(i * 4, p.x, p.z);
    }
    this.mask.needsUpdate = true;
  }
  private clear(bare: number) {
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = bare;
      this.data[i + 1] = this.data[i + 2] = 0;
    }
    this.salt.count = 0;
    this.mask.needsUpdate = true;
  }
  private score(line: Stroke) {
    const { a, b } = line, long = Math.hypot(b.x - a.x, b.z - a.z);
    const half = 0.05 * Math.min(1, long * 1.8), look = this.look;
    this.brush(line, 0.12, (i, x, z) => {
      const h = heightAt(look, x);
      if (!h || Math.abs(z) > h) return;
      const q = clamp01(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (long * long || 1));
      const wide = half * Math.sqrt(4 * q * (1 - q));
      const depth = clamp01(0.5 + (wide - distanceTo({ x, z }, line)) / 0.09) * smoothstep(SNOUT + 0.03, SNOUT + 0.12, x) * (1 - smoothstep(0.8, 0.97, Math.abs(z / h)));
      this.data[i + 2] = Math.max(this.data[i + 2], 255 * depth * (wide > 0.004 ? 1 : 0));
    });
  }
  /** One clump of salt: loose crystals scattered over the upper side. What misses the fish or falls in a cut is gone. */
  private strew(x: number, n: number, much: number = CRYSTALS.each) {
    const { salt, seat } = this, look = this.look;
    for (let i = 0; i < much && salt.count < CRYSTALS.most; i++) {
      const r = (k: number) => hash2(n * 97 + i, k, 7);
      // Thickest under the holes, thinning out all round.
      const a = r(1) * Math.PI * 2, far = r(2) ** 0.7;
      const px = x + Math.cos(a) * far * 0.46, pz = Math.sin(a) * far * 0.42, h = heightAt(look, px);
      if (!h || Math.abs(pz) > h * 0.9 || px > ROOT - 0.04) continue;
      const cell = Math.floor((0.5 - pz / SPAN.z) * MASK.h) * MASK.w + Math.floor((px / SPAN.x + 0.5) * MASK.w);
      if (this.data[cell * 4 + 2] > 90) continue;
      const size = 0.55 + 0.75 * r(3) ** 2;
      seat.position.set(px, surfaceAt(look, px, pz) + 0.005 * size, pz);
      seat.rotation.set(r(4) * 6, r(5) * 6, r(6) * 6);
      seat.scale.set(size, size * (0.7 + 0.5 * r(7)), size);
      seat.updateMatrix();
      salt.setMatrixAt(salt.count, seat.matrix);
      // Over a hot bar a crystal turns sooner; the rest go each in its own time.
      const bar = Math.abs(((px / this.uniforms.uBar.value + 50.5) % 1) - 0.5) * this.uniforms.uBar.value;
      this.turns.setX(salt.count, clamp01(r(8) - (bar < 0.045 ? 0.3 : 0)));
      salt.count++;
    }
    salt.instanceMatrix.needsUpdate = this.turns.needsUpdate = true;
  }

  /** Follows the work of one cook; `job` tells a fresh fish from the last one. */
  follow(job: { scrapes: readonly Stroke[]; scaled: boolean; marks: readonly Stroke[]; salted: readonly number[] }) {
    if (this.shown !== job) {
      this.shown = job;
      this.done = { scrapes: 0, scaled: false, marks: 0, salted: 0 };
      this.clear(0);
    }
    const { done } = this;
    for (; done.scrapes < job.scrapes.length; done.scrapes++) {
      const line = job.scrapes[done.scrapes];
      this.brush(line, SCALES.reach + 0.07, (i, x, z) => {
        const bare = 1 - smoothstep(SCALES.reach - 0.07, SCALES.reach + 0.05, distanceTo({ x, z }, line));
        this.data[i] = Math.max(this.data[i], 255 * bare);
      });
    }
    if (job.scaled && !done.scaled) {
      // The last few come off together.
      done.scaled = true;
      for (let i = 0; i < this.data.length; i += 4) this.data[i] = 255;
      this.mask.needsUpdate = true;
    }
    for (; done.marks < job.marks.length; done.marks++) this.score(job.marks[done.marks]);
    for (; done.salted < job.salted.length; done.salted++) this.strew(job.salted[done.salted], done.salted);
  }

  /** The finished dish on the recipe page. */
  example() {
    if (this.shown !== LOOKS) {
      this.shown = LOOKS;
      this.clear(255);
      for (const x of [-0.42, -0.02, 0.38]) this.score({ a: { x: x - 0.13, z: -0.34 }, b: { x: x + 0.13, z: 0.34 } });
      [-0.55, 0, 0.5].forEach((x, i) => this.strew(x, i));
    }
    this.toast(0.76, 0.76);
  }

  /** True when a stroke crosses skin that can be scored. */
  touches({ a, b }: Stroke) {
    return steps(24).some((t) => {
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      return x > SNOUT + 0.06 && Math.abs(z) < heightAt(this.look, x) * 0.85;
    });
  }

  dispose() {
    for (const { geometry, scaly, bare } of this.kinds.values()) for (const o of [geometry, scaly, bare]) o.dispose();
    this.salt.dispose();
    this.crystal.dispose();
    this.ball.dispose();
    this.mask.dispose();
    this.uniforms.uGrain.value.dispose();
  }
}
