/**
 * Field lighting: one shader snippet shared by every material of a field, so ground, walls, props and people are lit
 * by the same lamps. Lighting is evaluated on 1/24 m world pixels, which keeps it in step with the pixel art.
 */
import * as THREE from 'three';
import { floorHeightAt, type FieldFloorLayout, type FieldLightDef, type FieldMoodDef } from '@moratorium/shared';
import { MIRROR_GLSL, type PlanarMirror } from './planarMirror';

/** Lamps evaluated per pixel. The nearest ones to the player are used. */
const MAX_LIGHTS = 14;
/** Metres after which every light and water pattern repeats: all their scales are multiples of 1/1000. */
const SHIFT_PERIOD = 1000;

export interface FloorAtmosphere {
  /** Sun falling through leaves: strength 0..1. */
  canopy: number;
  /** Slow cloud shadows. */
  clouds: number;
  /** Rippling water light on walls and ground. */
  caustics: number;
  causticColor: string;
  /** Extra glow around the player, so nobody is ever lost in the dark. */
  lantern: number;
  lanternColor: string;
}

export interface WaterMaterialOptions {
  mirror?: PlanarMirror | null;
  shoreTex?: THREE.Texture | null;
  floorOrigin?: readonly [number, number];
  floorSize?: readonly [number, number];
}

export interface PatchOptions {
  ground?: boolean;
  /** Fades what stands between the camera and the player. */
  cutaway?: boolean;
  /** Billboard tops swing in the wind by this many metres. */
  sway?: number;
  instanced?: boolean;
  /** Only hides with its floor; keeps its own colour (additive glows). */
  unlit?: boolean;
  /** Never brighter than this, so people keep their own colours next to a lamp. */
  cap?: number;
  /** Never darker than this (glowing things, and things to click). */
  glow?: number;
  /** The sun catches the edge that faces it (see setRim). For upright pictures. */
  rim?: boolean;
  /** Keeps the exact colours of the picture in full light, without the soft roll-off. */
  plain?: boolean;
  /** Warm bright parts of the picture (windows, lanterns, fire) shine by themselves as far as `shine` says. */
  windows?: boolean;
  /** Far scenery: takes the colour of `haze` and keeps only its shades. */
  far?: boolean;
}

/** What the hour changes in `update`. */
export interface LightHour {
  /** On the main light, where it is not the same as on the rest. */
  key?: THREE.Color;
  /** Strength of the lamps. */
  lamps?: number;
  /** Added to the glow around the player. */
  lantern?: number;
  /** On the least light of things with `glow`. */
  glow?: number;
  /** Colour of the air before far scenery, and how much it covers, 0..1. */
  haze?: { color: THREE.Color; cover: number };
  /** How far painted windows and lanterns shine, 0..1. */
  shine?: number;
}

const DEFAULT_ATMOSPHERE: FloorAtmosphere = { canopy: 0, clouds: 0, caustics: 0, causticColor: '#6fd0ff', lantern: 0.5, lanternColor: '#ffd9a0' };

const VERTEX_HEAD = /* glsl */ `
varying vec3 vFieldPos;
uniform float uTime;
#ifdef FIELD_SWAY
uniform float uSway;
#endif
#ifdef FIELD_RIM
varying vec2 vRimSize;
#endif
`;
const VERTEX_BODY = /* glsl */ `
vec4 fieldPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
fieldPos = instanceMatrix * fieldPos;
#endif
fieldPos = modelMatrix * fieldPos;
vFieldPos = fieldPos.xyz;
#ifdef FIELD_RIM
vRimSize = vec2(modelMatrix[0][0], modelMatrix[1][1]);
#endif
`;
const SWAY_BODY = /* glsl */ `
#ifdef FIELD_SWAY
{
  vec4 root = vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_INSTANCING
  root = instanceMatrix * root;
  #endif
  root = modelMatrix * root;
  float gust = sin(uTime * 1.3 + root.x * 0.35 + root.z * 0.2) * 0.65 + sin(uTime * 3.1 + root.x * 1.7) * 0.35;
  transformed.x += gust * uSway * uv.y * uv.y;
}
#endif
`;
/** `fieldLight(p)`: the light at a point, with everything it needs. For shaders written elsewhere. */
export const FIELD_LIGHT_GLSL = /* glsl */ `
varying vec3 vFieldPos;
uniform float uTime;
uniform vec3 uAmbient;
uniform vec3 uKey;
uniform vec4 uLampPos[MAX_LAMPS];
uniform vec3 uLampColor[MAX_LAMPS];
uniform int uLampsLit;
uniform vec3 uPlayer;
uniform vec4 uAir; // canopy, clouds, caustics, lantern
uniform vec3 uCausticColor;
uniform vec3 uLanternColor;
uniform sampler2D uNoise;
uniform float uCutaway;
uniform vec4 uRoom;
uniform vec2 uShift;
#ifdef FIELD_GLOW
uniform float uGlow;
uniform float uGlowPower;
#endif
#ifdef FIELD_CAP
uniform float uCap;
#endif
#ifdef FIELD_FAR
uniform vec3 uHaze;
uniform float uHazeCover;
#endif
#ifdef FIELD_WINDOWS
uniform float uShine;
#endif
#ifdef FIELD_RIM
uniform vec2 uRimWay;
uniform vec3 uRimColor;
varying vec2 vRimSize;
#endif
vec3 fieldLight(vec3 p) {
  // Light patterns stick to the ground, also where the ground itself moves (the hunting road).
  vec3 shift = vec3(uShift.x, 0.0, uShift.y);
  vec3 g = (floor((p + shift) * 24.0) + 0.5) / 24.0;
  vec3 q = g - shift;
  float key = 1.0;
  if (uAir.x > 0.0) {
    vec2 drift = vec2(sin(uTime * 0.31), cos(uTime * 0.23)) * 0.012;
    float leaves = texture2D(uNoise, (g.xz - g.y * vec2(0.35, 0.5)) * 0.055 + drift).r * 0.65
                 + texture2D(uNoise, (g.xz - g.y * vec2(0.35, 0.5)) * 0.17 - drift * 2.0).g * 0.35;
    float spot = smoothstep(0.47, 0.56, leaves);
    key *= mix(1.0, 0.36 + spot * 1.25, uAir.x);
  }
  if (uAir.y > 0.0) key *= 1.0 - uAir.y * smoothstep(0.45, 0.62, texture2D(uNoise, g.xz * 0.011 + uTime * vec2(0.006, 0.003)).b);
  vec3 sum = uAmbient + uKey * key;
  for (int i = 0; i < MAX_LAMPS; i++) {
    if (i >= uLampsLit) break;
    vec3 d = q - uLampPos[i].xyz;
    d.y *= 0.8;
    float k = clamp(1.0 - dot(d, d) / (uLampPos[i].w * uLampPos[i].w), 0.0, 1.0);
    sum += uLampColor[i] * k * k;
  }
  vec3 dp = q - uPlayer - vec3(0.0, 1.0, 0.0);
  float near = clamp(1.0 - dot(dp, dp) / 30.0, 0.0, 1.0);
  sum += uLanternColor * near * near * uAir.w;
  if (uAir.z > 0.0) {
    vec2 w = g.xz * 0.16 + g.y * vec2(0.1, 0.16);
    float a = texture2D(uNoise, w + uTime * vec2(0.013, 0.009)).r;
    float b = texture2D(uNoise, w * 1.3 - uTime * vec2(0.011, 0.014)).g;
    sum += uCausticColor * uAir.z * smoothstep(0.075, 0.0, abs(a - b));
  }
  return sum;
}
`;
const FRAGMENT_BODY = /* glsl */ `
// Other floors lie beyond the horizon of this one: never show them.
if (vFieldPos.x < uRoom.x || vFieldPos.z < uRoom.y || vFieldPos.x > uRoom.z || vFieldPos.z > uRoom.w) discard;
#ifndef FIELD_UNLIT
#ifdef FIELD_CUTAWAY
{
  // Between the camera and the player: punch a dithered hole around the line of sight.
  vec3 eye = cameraPosition;
  vec3 aim = uPlayer + vec3(0.0, 1.1, 0.0) - eye;
  float t = dot(vFieldPos - eye, aim) / dot(aim, aim);
  if (uCutaway > 0.0 && t > 0.0 && t < 0.97 && vFieldPos.z > uPlayer.z + 0.25) {
    float away = length(vFieldPos - eye - aim * t);
    float keep = smoothstep(1.0, 2.1, away);
    vec2 cell = mod(floor(gl_FragCoord.xy / 2.0), 4.0);
    float dither = mod(cell.x * 5.0 + cell.y * 7.0 + cell.x * cell.y * 3.0, 16.0) / 16.0;
    if (keep < dither + 0.03) discard;
  }
}
#endif
vec3 fieldLit = fieldLight(vFieldPos);
#ifdef FIELD_GLOW
fieldLit = max(fieldLit, vec3(uGlow * uGlowPower));
#endif
#ifdef FIELD_CAP
fieldLit = mix(fieldLit, vec3(dot(fieldLit, vec3(0.333))), 0.35);
fieldLit *= min(1.0, uCap / max(fieldLit.r, max(fieldLit.g, fieldLit.b)));
#endif
#ifdef FIELD_WINDOWS
{
  vec3 own = diffuseColor.rgb;
  float warm = smoothstep(0.42, 0.72, own.r) * smoothstep(0.1, 0.3, own.g) * smoothstep(0.3, 0.55, own.r - own.b);
  fieldLit = max(fieldLit, vec3(1.0, 0.94, 0.82) * warm * uShine);
}
#endif
#ifdef FIELD_FAR
vec3 hazed = uHaze * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 2.4;
#endif
diffuseColor.rgb *= fieldLit;
#ifdef FIELD_FAR
diffuseColor.rgb = mix(diffuseColor.rgb, hazed, uHazeCover);
#endif
#ifndef FIELD_PLAIN
// Bright spots roll off softly instead of clipping to flat white.
diffuseColor.rgb = mix(diffuseColor.rgb, 1.0 - exp(-diffuseColor.rgb * 1.35), 0.55);
#endif
#ifdef FIELD_RIM
{
  // Where a step towards the sun leaves the picture, its light catches the edge.
  vec2 rimStep = uRimWay / vRimSize;
  float rim = 0.0;
  for (int i = 1; i <= 2; i++) {
    vec2 at = vMapUv + rimStep * float(i);
    float inside = step(0.0, at.x) * step(at.x, 1.0) * step(at.y, 1.0);
    rim += (1.0 - inside * step(0.5, texture2D(map, at).a)) * (i == 1 ? 0.7 : 0.3);
  }
  // Not on what is only a haze in the picture, like the soft shadow painted under the feet.
  rim *= step(0.5, texture2D(map, vMapUv).a);
  diffuseColor.rgb += uRimColor * rim * (0.55 + 0.45 * diffuseColor.rgb);
}
#endif
#endif
`;

/** Three independent noise fields (R, G, B) that tile. */
function noiseTexture(): THREE.DataTexture {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  for (let ch = 0; ch < 3; ch++) {
    let seed = 1234 + ch * 777;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const field = new Float32Array(n * n);
    let total = 0;
    for (const [cells, amp] of [[8, 0.5], [16, 0.3], [32, 0.2]] as const) {
      const g = Array.from({ length: cells * cells }, rnd);
      total += amp;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const fx = (x / n) * cells;
          const fy = (y / n) * cells;
          const ix = Math.floor(fx);
          const iy = Math.floor(fy);
          const sx = (fx - ix) ** 2 * (3 - 2 * (fx - ix));
          const sy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
          const at = (a: number, b: number) => g[(b % cells) * cells + (a % cells)];
          const v = (at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy;
          field[y * n + x] += v * amp;
        }
      }
    }
    for (let i = 0; i < field.length; i++) data[i * 4 + ch] = Math.round((field[i] / total) * 255);
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

interface Lamp {
  def: FieldLightDef;
  x: number;
  y: number;
  z: number;
  color: THREE.Color;
  phase: number;
}

const fieldUniforms = (lamps: number, noise: THREE.DataTexture) => ({
  uTime: { value: 0 },
  uAmbient: { value: new THREE.Color(1, 1, 1) },
  uKey: { value: new THREE.Color(0, 0, 0) },
  uLampPos: { value: Array.from({ length: lamps }, () => new THREE.Vector4(0, -99, 0, 0.01)) },
  uLampColor: { value: Array.from({ length: lamps }, () => new THREE.Color(0, 0, 0)) },
  uLampsLit: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
  uAir: { value: new THREE.Vector4(0, 0, 0, 0) },
  uCausticColor: { value: new THREE.Color() },
  uLanternColor: { value: new THREE.Color() },
  uNoise: { value: noise as THREE.Texture },
  uCutaway: { value: 1 },
  uRoom: { value: new THREE.Vector4(-1e4, -1e4, 1e4, 1e4) },
  uShift: { value: new THREE.Vector2() },
  uRimWay: { value: new THREE.Vector2(0, 0.03) },
  uRimColor: { value: new THREE.Color(0, 0, 0) },
  uShine: { value: 0 },
  uHaze: { value: new THREE.Color(0, 0, 0) },
  uHazeCover: { value: 0 },
  uGlowPower: { value: 1 },
});

const AIM = new THREE.Vector3();
const AT = new THREE.Vector3();

export class FieldLight {
  /** `lamps`: how many are lit at once; weak devices take fewer. */
  readonly lampCount: number;
  private readonly noise = noiseTexture();
  private readonly uniforms: ReturnType<typeof fieldUniforms>;

  constructor(lampCount = MAX_LIGHTS) {
    this.lampCount = lampCount;
    this.uniforms = fieldUniforms(lampCount, this.noise);
  }

  private lamps: Lamp[] = [];
  private nearLamps: Lamp[] = [];
  private lastSortX = Infinity;
  private lastSortZ = Infinity;
  /** Where x = 0 of the lamps lies now, when they move with the ground. */
  private lampsX = 0;
  private keyBase = new THREE.Color();
  private lanternBase = 0;
  private ambientBase = new THREE.Color();

  /** Lights a basic material. Call once per material, before its first use. */
  /** Same rule as the FIELD_CUTAWAY part of the shader. */
  seesThrough(p: THREE.Vector3, eye: THREE.Vector3): boolean {
    const player = this.uniforms.uPlayer.value as THREE.Vector3;
    if (!(this.uniforms.uCutaway.value as number) || p.z <= player.z + 0.25) return false;
    const aim = AIM.set(player.x, player.y + 1.1, player.z).sub(eye);
    const at = AT.copy(p).sub(eye);
    const t = at.dot(aim) / aim.dot(aim);
    return t > 0 && t < 0.97 && at.addScaledVector(aim, -t).length() < 1.55;
  }

  patch<T extends THREE.MeshBasicMaterial>(mat: T, o: PatchOptions = {}): T {
    const defines: Record<string, string> = { MAX_LAMPS: String(this.lampCount) };
    if (o.cutaway) defines.FIELD_CUTAWAY = '';
    if (o.sway) defines.FIELD_SWAY = '';
    if (o.unlit) defines.FIELD_UNLIT = '';
    if (o.glow) defines.FIELD_GLOW = '';
    if (o.cap) defines.FIELD_CAP = '';
    if (o.rim) defines.FIELD_RIM = '';
    if (o.plain) defines.FIELD_PLAIN = '';
    if (o.far) defines.FIELD_FAR = '';
    if (o.windows) defines.FIELD_WINDOWS = '';
    mat.defines = { ...mat.defines, ...defines };
    const own = { uSway: { value: o.sway ?? 0 }, uGlow: { value: o.glow ?? 0 }, uCap: { value: o.cap ?? 0 } };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, own);
      shader.vertexShader = VERTEX_HEAD + shader.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWAY_BODY}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX_BODY}`);

      shader.fragmentShader = FIELD_LIGHT_GLSL + shader.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${FRAGMENT_BODY}`);
    };
    mat.customProgramCacheKey = () => `field:${Object.keys(defines).join(',')}`;
    return mat;
  }

  /** Moving water: two drifting ripple layers, bright crests, planar reflections, and shoreline foam. */
  waterMaterial(def: { wall: string; mood: { fog: string } }, opts: WaterMaterialOptions = {}): THREE.ShaderMaterial {
    const dark = /cave|rock_blue|ruin|cellar/.test(def.wall);
    const defines: Record<string, string> = { MAX_LAMPS: String(this.lampCount) };
    if (opts.mirror) defines.WATER_MIRROR = '1';
    if (opts.shoreTex) defines.WATER_SHORE = '1';
    return new THREE.ShaderMaterial({
      defines,
      uniforms: {
        ...THREE.UniformsLib.fog,
        ...this.uniforms,
        ...(opts.mirror ? opts.mirror.uniforms : {}),
        uDeep: { value: new THREE.Color(dark ? '#0d3350' : '#1f6d8c') },
        uShallow: { value: new THREE.Color(dark ? '#2f8fb0' : '#5fc0c8') },
        uReflectTint: { value: new THREE.Color(dark ? '#c2ebff' : '#d6f7ff') },
        uShore: { value: opts.shoreTex ?? null },
        uFloorOrigin: { value: new THREE.Vector2(...(opts.floorOrigin ?? [0, 0])) },
        uFloorSize: { value: new THREE.Vector2(...(opts.floorSize ?? [1, 1])) },
      },
      fog: true,
      transparent: true,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec3 vFieldPos;
        #ifdef WATER_MIRROR
        varying vec4 vScreen;
        #endif
        #include <fog_pars_vertex>
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vFieldPos = w.xyz;
          vec4 mvPosition = viewMatrix * w;
          gl_Position = projectionMatrix * mvPosition;
          #ifdef WATER_MIRROR
          vScreen = gl_Position;
          #endif
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform vec3 uDeep;
        uniform vec3 uShallow;
        uniform vec3 uReflectTint;
        #ifdef WATER_SHORE
        uniform sampler2D uShore;
        uniform vec2 uFloorOrigin;
        uniform vec2 uFloorSize;
        #endif
        #ifdef WATER_MIRROR
        varying vec4 vScreen;
        ${MIRROR_GLSL}
        #endif
        ${FIELD_LIGHT_GLSL}
        #include <fog_pars_fragment>
        void main() {
          vec2 q = vFieldPos.xz + uShift;
          float a = texture2D(uNoise, q * 0.07 + uTime * vec2(0.012, 0.02)).r;
          float b = texture2D(uNoise, q * vec2(0.13, 0.2) - uTime * vec2(0.018, 0.011)).g;
          float wave = a * 0.6 + b * 0.4;
          vec3 lit = fieldLight(vFieldPos);
          vec3 col = mix(uDeep, uShallow, smoothstep(0.24, 0.78, wave)) * (lit * 0.9 + 0.12);

          #ifdef WATER_MIRROR
          vec3 eye = cameraPosition - vFieldPos;
          float away = max(1.0, length(eye));
          float strip = texture2D(uNoise, q * vec2(0.03, 0.31) + uTime * vec2(0.01, 0.034)).b - 0.5;
          vec3 seen = mirrored(vScreen, vec2(strip * 0.42 + (b - 0.5) * 0.14, (a - 0.5) * 0.3 + strip * 0.3) / away);
          float flat2 = 1.0 - clamp(eye.y / away, 0.0, 1.0);
          col = mix(col, seen * uReflectTint, mix(0.32, 0.92, flat2 * flat2) * (0.82 + 0.36 * wave));
          #endif

          // Two soft, slowly drifting ripple lines instead of a hard on/off crest.
          float c2 = texture2D(uNoise, q * vec2(0.19, 0.15) + uTime * vec2(0.009, -0.016)).b;
          // GLSL ES leaves smoothstep undefined for edge0 >= edge1, so falling edges are written as 1 - smoothstep.
          float crest = (1.0 - smoothstep(0.0, 0.048, abs(a - b))) * smoothstep(0.40, 0.66, wave)
                      + 0.45 * (1.0 - smoothstep(0.0, 0.04, abs(c2 - a))) * smoothstep(0.46, 0.72, wave);
          col += crest * (lit * 0.38 + 0.07);

          #ifdef WATER_SHORE
          vec2 shoreUv = clamp((vFieldPos.xz - uFloorOrigin) / uFloorSize, 0.001, 0.999);
          float off = texture2D(uShore, shoreUv).r * 6.0;
          float rag = texture2D(uNoise, q * vec2(0.23, 0.17) + uTime * 0.008).g;
          float run = fract(uTime * 0.16 + texture2D(uNoise, q * vec2(0.02, 0.0)).r * 3.0);
          float line = (1.0 - smoothstep(0.02, 0.11, abs(off - (1.0 - run) * 2.8 - (rag - 0.5) * 0.7)))
                     * smoothstep(0.0, 0.3, run) * (1.0 - smoothstep(0.75, 1.0, run));
          float edge = 0.12 + rag * 0.34;
          float foam = max(1.0 - smoothstep(edge - 0.04, edge + 0.1, off), line * smoothstep(0.34, 0.5, rag));
          col = mix(col, vec3(0.93, 0.99, 1.0) * (lit * 0.85 + 0.12), foam * 0.68);
          #endif

          gl_FragColor = vec4(col, 0.92);
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
  }

  /**
   * How far the ground has moved, in metres. Every pattern above repeats after `SHIFT_PERIOD`, so the number stays
   * small enough for the shader however long a hunt goes on.
   */
  setShift(x: number, z = 0) {
    this.uniforms.uShift.value.set(((x % SHIFT_PERIOD) + SHIFT_PERIOD) % SHIFT_PERIOD, z);
  }

  /** Mood without a floor: for scenes that bring their own ground and move their own lamps. */
  setMood(mood: Pick<FieldMoodDef, 'ambient' | 'key' | 'keyStrength'>, air: Partial<FloorAtmosphere> = {}) {
    const a = { ...DEFAULT_ATMOSPHERE, ...air };
    this.ambientBase.set(mood.ambient);
    this.keyBase.set(mood.key).multiplyScalar(mood.keyStrength);
    this.uniforms.uAir.value.set(a.canopy, a.clouds, a.caustics, a.lantern);
    this.lanternBase = a.lantern;
    this.uniforms.uCausticColor.value.set(a.causticColor);
    this.uniforms.uLanternColor.value.set(a.lanternColor);
  }

  /** `x`, `y`: towards the sun on the screen. `width` of the bright edge in metres. */
  setRim(x: number, y: number, width: number) {
    this.uniforms.uRimWay.value.set(x, y).setLength(width);
  }

  /** For ground that moves: call when other lamps come into reach, and `moveLamps` every frame. */
  setLamps(defs: readonly (FieldLightDef & { y: number })[]) {
    this.lamps = defs.map((l) => ({ def: l, x: l.x, y: l.y, z: l.z, color: new THREE.Color(l.color), phase: l.x * 0.37 * 2.399 }));
    this.lastSortX = Infinity;
    this.lastSortZ = Infinity;
  }

  moveLamps(x: number) {
    this.lampsX = x;
  }

  /** The values shared by every lit material, for shaders written elsewhere. */
  get shared() {
    return this.uniforms;
  }

  /** Switches to a floor's mood and lamps. */
  setFloor(def: FieldFloorLayout, air: Partial<FloorAtmosphere> = {}) {
    this.setMood(def.mood, air);
    // A little over the edge, for walls and trees that lean out.
    this.uniforms.uRoom.value.set(def.originX - def.w / 2 - 3, def.originZ - def.d / 2 - 3, def.originX + def.w / 2 + 3, def.originZ + def.d / 2 + 3);
    this.lamps = (def.lights ?? []).map((l, i) => ({
      def: l, x: l.x + def.originX, y: l.y ?? floorHeightAt(def, l.x, l.z, l.x, l.z) + 1.6, z: l.z + def.originZ, color: new THREE.Color(l.color), phase: i * 2.399,
    }));
    this.lastSortX = Infinity;
    this.lastSortZ = Infinity;
  }

  update(time: number, player: { x: number; y: number; z: number }, tint: THREE.Color, hour: LightHour = {}) {
    const u = this.uniforms;
    const lampPower = hour.lamps ?? 1;
    u.uTime.value = time;
    u.uPlayer.value.set(player.x, player.y, player.z);
    u.uAmbient.value.copy(this.ambientBase).multiply(tint);
    u.uKey.value.copy(this.keyBase).multiply(hour.key ?? tint);
    u.uAir.value.w = this.lanternBase + (hour.lantern ?? 0);
    u.uShine.value = hour.shine ?? 0;
    u.uHazeCover.value = hour.haze?.cover ?? 0;
    if (hour.haze) u.uHaze.value.copy(hour.haze.color);
    u.uGlowPower.value = hour.glow ?? 1;
    if (lampPower < 0.005) {
      u.uLampsLit.value = 0;
      return;
    }
    let near: Lamp[];
    if (this.lamps.length <= this.lampCount) {
      near = this.lamps;
    } else {
      const localX = player.x - this.lampsX;
      if (Math.hypot(localX - this.lastSortX, player.z - this.lastSortZ) > 0.5) {
        this.lastSortX = localX;
        this.lastSortZ = player.z;
        // The view reaches farther north than south, so lamps ahead count as closer.
        const rank = (l: Lamp) => Math.hypot(l.x - localX, (l.z - player.z + 4) * 0.9) - l.def.r * 0.5;
        this.nearLamps = [...this.lamps].sort((p, q) => rank(p) - rank(q)).slice(0, this.lampCount);
      }
      near = this.nearLamps;
    }
    u.uLampsLit.value = near.length;
    for (let i = 0; i < near.length; i++) {
      const l = near[i];
      const wave = l.def.flicker ? 0.88 + 0.08 * Math.sin(time * 9 + l.phase) + 0.06 * Math.sin(time * 23.7 + l.phase * 3) : 0.95 + 0.05 * Math.sin(time * 1.4 + l.phase);
      u.uLampPos.value[i].set(l.x + this.lampsX, l.y, l.z, l.def.r);
      u.uLampColor.value[i].copy(l.color).multiplyScalar((l.def.i ?? 1) * wave * 1.25 * lampPower);
    }
  }

  dispose() {
    this.noise.dispose();
  }
}
