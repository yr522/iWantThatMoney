import * as THREE from 'three';

/**
 * Building blocks of the 기사 effects (docs/42 §7-9): parametric meshes with a straight 0..1 UV along the motion and a
 * per-vertex fade, and the shaders that move on them. Units are combat px; local +X is the way the knight aims, +Y up.
 */

const TAU = Math.PI * 2;

/** From the inner (dark) to the outer (hot) edge of a cut. */
export interface DawnPalette {
  deep: number;
  mid: number;
  warm: number;
  core: number;
}

/** Concept art colours at rest, moonlit blue at 월야, blue into sunrise at 여명. The gauge orb uses the same steps. */
export const DAWN_PALETTES: readonly DawnPalette[] = [
  { deep: 0x23263f, mid: 0xb9771f, warm: 0xf7b439, core: 0xfff0cf },
  { deep: 0x060b22, mid: 0x1d3fa8, warm: 0x5f93ff, core: 0xe2ecff },
  { deep: 0x15225e, mid: 0x4a78e0, warm: 0xff9d5c, core: 0xffecc6 },
];

export type DawnMesh = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

const NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03;
      a *= 0.5;
    }
    return v / 0.875;
  }
`;

const COLORS = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  /** 0 = night side, 1 = white-hot */
  vec3 dawnRamp(float t) {
    vec3 c = mix(uDeep, uMid, smoothstep(0.08, 0.42, t));
    c = mix(c, uWarm, smoothstep(0.38, 0.72, t));
    return mix(c, uCore, smoothstep(0.7, 0.96, t));
  }
`;

const SURFACE_VS = /* glsl */ `
  attribute float aFade;
  varying vec2 vUv;
  varying float vFade;
  void main() {
    vUv = uv;
    vFade = aFade;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** View-aligned quad; keeps its size whatever way the effect is turned. */
const BILLBOARD_VS = /* glsl */ `
  varying vec2 vUv;
  uniform float uViewZ;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 at = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(modelViewMatrix[0].xyz);
    float sy = length(modelViewMatrix[1].xyz);
    at.xy += vec2(position.x * sx, position.y * sy);
    at.z += uViewZ * sx;
    gl_Position = projectionMatrix * at;
  }
`;

const FLOOR_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Body of a cut: U runs with the blade, V from the inner to the outer edge. Reveals behind `uHead`, tears away from the tail. */
const CUT_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uHead;
  uniform float uTail;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  ${NOISE}
  ${COLORS}
  void main() {
    float behind = uHead - vUv.x;
    if (behind < 0.0) discard;
    float age = clamp(behind / uTail, 0.0, 1.0);
    float grain = vnoise(vec2(vUv.x * 5.0 - uTime * 5.0, vUv.y * 13.0 + uSeed));
    float cloud = fbm(vec2(vUv.x * 6.0 - uTime * 3.2, vUv.y * 2.6 + uSeed * 3.1));
    float worn = age * 0.85 + uErode;
    float body = cloud * 0.55 + grain * 0.2 + vUv.y * 0.5;
    float mask = smoothstep(worn, worn + 0.22, body + 0.12);
    float edge = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));
    // long fibres along the blade keep the body from turning into one flat colour
    float fibre = vnoise(vec2(vUv.x * 2.2 - uTime * 2.5, vUv.y * 26.0 + uSeed * 2.0));
    float heat = pow(vUv.y, 1.9) * 0.82 + (grain - 0.4) * 0.22 + (fibre - 0.35) * 0.34 - age * 0.24 + (1.0 - smoothstep(0.0, 0.1, behind)) * 0.3;
    // the edge that is being eaten glows once more
    float ember = mask * (1.0 - smoothstep(worn + 0.2, worn + 0.34, body + 0.12)) * step(0.02, worn);
    vec3 color = mix(dawnRamp(heat), uWarm, ember * 0.6);
    float a = mask * edge * vFade * uOpacity * mix(0.78, 1.0, smoothstep(0.15, 0.6, heat));
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`;

/** The blade line itself, thin and additive, on the outer edge of the same mesh. */
const CUT_LINE_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uHead;
  uniform float uTail;
  uniform float uOpacity;
  uniform vec3 uCore;
  void main() {
    float behind = uHead - vUv.x;
    if (behind < 0.0) discard;
    float age = clamp(behind / uTail, 0.0, 1.0);
    float width = mix(0.11, 0.03, age);
    float line = exp(-pow((vUv.y - 0.9) / width, 2.0));
    float tip = exp(-behind * 26.0) * smoothstep(0.2, 0.75, vUv.y);
    float a = max(line * pow(1.0 - age, 1.5), tip) * vFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uCore, a);
    #include <colorspace_fragment>
  }
`;

/** Light standing up from a line on the floor: U along the line, V upward. `uRise` = how much of its height is up. */
const WALL_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uHead;
  uniform float uRise;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uRays;
  uniform float uSeed;
  ${NOISE}
  ${COLORS}
  void main() {
    if (vUv.x > uHead) discard;
    float tall = vnoise(vec2(vUv.x * uRays + uSeed, uTime * 1.6)) * 0.6 + vnoise(vec2(vUv.x * uRays * 2.7 - uSeed, uTime * 2.4)) * 0.4;
    float top = max(0.001, uRise * (0.35 + 0.75 * tall));
    float h = vUv.y / top;
    if (h > 1.0) discard;
    float flow = fbm(vec2(vUv.x * uRays * 0.8 + uSeed, vUv.y * 2.4 - uTime * 3.4));
    float body = (1.0 - h) * (0.55 + 0.6 * flow);
    float mask = smoothstep(uErode, uErode + 0.3, body + 0.08);
    float heat = pow(1.0 - h, 1.5) * 0.95 + flow * 0.16;
    float foot = 1.0 - smoothstep(0.0, 0.07, vUv.y);
    float a = (mask * (0.25 + 0.75 * (1.0 - h)) + foot * (1.0 - smoothstep(0.5, 0.95, uErode))) * vFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(dawnRamp(heat), uCore, foot * 0.8), min(a, 1.0));
    #include <colorspace_fragment>
  }
`;

/** A cut left in the floor: dark burn, a jagged split and the glow inside it. */
const SPLIT_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uHead;
  uniform float uGlow;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uLength;
  ${NOISE}
  ${COLORS}
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    if (u > uHead) discard;
    float ends = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.86, 1.0, u));
    float along = u * uLength;
    float bend = (vnoise(vec2(along * 0.06, uSeed)) - 0.5) * 0.24 + (vnoise(vec2(along * 0.23, uSeed + 9.0)) - 0.5) * 0.14;
    float d = abs(vUv.y - bend);
    float branch = abs(vUv.y - bend - (fract(along * 0.021 + uSeed) - 0.5) * 1.5 * sign(vnoise(vec2(floor(along * 0.021 + uSeed), 3.0)) - 0.5));
    float crack = 1.0 - smoothstep(0.03, 0.11 * ends + 0.031, d);
    float twig = (1.0 - smoothstep(0.02, 0.07, branch)) * (1.0 - smoothstep(0.1, 0.62, d)) * 0.7;
    float burn = exp(-d * d * 7.0) * (0.55 + 0.45 * fbm(vec2(along * 0.05, vUv.y * 4.0)));
    float light = max(crack, twig) * uGlow + exp(-d * d * 16.0) * uGlow * 0.5;
    vec3 color = mix(uDeep * 0.35, dawnRamp(0.45 + light * 0.55), clamp(light, 0.0, 1.0));
    float a = max(burn * 0.62, clamp(light + max(crack, twig) * 0.8, 0.0, 1.0)) * ends * uOpacity * (1.0 - smoothstep(0.75, 1.0, abs(vUv.y)));
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`;

/** Round light on the floor: a filled pool (`uFill`) and a travelling rim (`uRing`, 0..1 of the radius). */
const POOL_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFill;
  uniform float uRing;
  uniform float uRingWidth;
  uniform float uOpacity;
  uniform float uNight;
  /** how dark the pool gets at full night */
  uniform float uNightAlpha;
  ${NOISE}
  ${COLORS}
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float edge = 1.0 - smoothstep(0.8, 1.0, r);
    // day spreads from the middle and the night is pushed to the rim
    float dawn = 1.0 - smoothstep(0.0, 1.0, r / max(0.001, 1.25 * (1.0 - uNight)));
    float mist = fbm(vUv * 3.4 + vec2(uTime * 0.12, -uTime * 0.08));
    // never up to the core colour: thin white over a dark floor only looks grey
    vec3 pool = mix(uDeep * 0.5, dawnRamp(dawn * 0.74), 1.0 - uNight);
    float poolA = uFill * edge * (0.6 + 0.4 * mist) * mix(0.55 + 0.35 * dawn, uNightAlpha, uNight);
    vec2 cell = vUv * 15.0;
    float star = step(0.93, hash21(floor(cell))) * exp(-dot(fract(cell) - 0.5, fract(cell) - 0.5) * 60.0);
    float starA = star * uNight * uFill * edge * (0.6 + 0.4 * sin(uTime * 7.0 + hash21(floor(cell) + 4.0) * 40.0));
    float d = abs(r - uRing);
    float ring = (exp(-pow(d / uRingWidth, 2.0)) + exp(-pow(d / (uRingWidth * 3.2), 2.0)) * 0.4) * step(0.001, uRing) * (1.0 - smoothstep(0.92, 1.0, r));
    float a = clamp(max(poolA, starA) + ring, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    vec3 color = mix(pool, mix(uWarm, uCore, uOpacity), clamp(starA + ring * 0.9, 0.0, 1.0));
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`;

/**
 * Upright plane that keeps its place but is depth-tested as if it stood `uPull` px closer, so that walls and pillars
 * just behind it do not bite pieces out of it. What is under the floor is cut off by height.
 */
const SUN_VS = /* glsl */ `
  varying vec2 vUv;
  varying float vHeight;
  uniform float uPull;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vHeight = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 near = projectionMatrix * modelViewMatrix * vec4(position.xy, position.z + uPull, 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }
`;

/** Share of the sun's plane its disc takes up; the rest is for the rays. */
const SUN_DISC = 0.46;

/** The sun coming up: a banded disc in thin haze with slowly turning rays. */
const SUN_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vHeight;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uHeat;
  /** 0 = whole, 1 = gone: it comes apart into bands of evening haze from its foot up */
  uniform float uGone;
  ${NOISE}
  ${COLORS}
  void main() {
    float r = length(vUv);
    if (r > 1.0 || vHeight < 0.02) discard;
    const float DISC = ${SUN_DISC};
    float disc = 1.0 - smoothstep(DISC - 0.012, DISC + 0.012, r);
    float haze = sin(vUv.y / DISC * 21.0 + vnoise(vec2(vUv.x * 5.0 + uTime * 0.5, vUv.y * 9.0)) * 3.0);
    float bands = smoothstep(0.35, 0.95, haze) * smoothstep(0.22, -0.91, vUv.y / DISC);
    float ang = atan(vUv.y, vUv.x);
    float rays = pow(0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.5), 5.0) * 0.55 + pow(0.5 + 0.5 * sin(ang * 23.0 - uTime * 0.8), 8.0) * 0.45;
    float reach = max(0.0, r - DISC);
    float corona = exp(-reach * 9.0) * 0.6;
    float beams = rays * exp(-reach * 4.2) * (1.0 - smoothstep(0.7, 1.0, r)) * uHeat;
    float left = (vUv.y / DISC * 0.5 + 0.5) * 0.62 + (0.5 - 0.5 * haze) * 0.38;
    float gone = uGone * 1.16 - 0.14;
    float whole = smoothstep(gone, gone + 0.13, left);
    float out_ = (corona + beams * 0.8) * (1.0 - disc) * (1.0 - uGone) * (1.0 - uGone);
    float level = mix(0.62, 1.0, smoothstep(-0.98, 0.91, vUv.y / DISC)) + uHeat * 0.12 - bands * 0.3;
    // fading cream turns grey, so the disc sinks to orange as it goes
    vec3 color = mix(uWarm, dawnRamp(level - uGone * 0.22), disc * smoothstep(0.35, 0.95, uOpacity));
    float a = clamp(disc * (1.0 - bands * 0.4) * whole + out_, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`;

/** Glint shaped like a sunrise seen from afar: a long level streak through a small hot middle. */
const GLINT_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  void main() {
    float level = exp(-abs(vUv.y) * 34.0) * pow(max(0.0, 1.0 - abs(vUv.x)), 1.8);
    float upright = exp(-abs(vUv.x) * 40.0) * pow(max(0.0, 1.0 - abs(vUv.y) * 1.9), 2.0) * 0.7;
    float r2 = dot(vUv, vUv);
    float middle = exp(-r2 * 46.0);
    float halo = exp(-r2 * 9.0) * 0.3 * (1.0 - smoothstep(0.7, 1.0, sqrt(r2)));
    float hot = clamp(level + upright + middle, 0.0, 1.0);
    float a = clamp(hot + halo, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uWarm, uCore, hot), a);
    #include <colorspace_fragment>
  }
`;

const DUST_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uErode;
  uniform float uSeed;
  ${NOISE}
  ${COLORS}
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float n = fbm(vUv * 1.9 + vec2(uSeed * 7.0, uSeed * 3.0 - uTime * 0.5));
    float body = exp(-r * r * 2.6) * (0.5 + 0.8 * n) * (1.0 - smoothstep(0.6, 1.0, r));
    float a = smoothstep(uErode * 0.8, uErode * 0.8 + 0.4, body) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uDeep, uWarm, clamp(0.25 + vUv.y * 0.35 + n * 0.45, 0.0, 1.0)), a);
    #include <colorspace_fragment>
  }
`;

/** The kite shield on the knight's back, made of light: level top, pointed foot, one dark band near the top. */
const SHIELD_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform float uTime;
  uniform float uOpen;
  uniform float uFlash;
  uniform float uOpacity;
  ${NOISE}
  ${COLORS}
  void main() {
    vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
    float side = mix(0.02, 0.86, pow(clamp(p.y / 0.62, 0.0, 1.0), 0.62));
    float inside = min(side - abs(p.x), 0.965 - p.y - p.x * p.x * 0.07);
    if (inside < 0.0 || abs(p.y - 0.5) > 0.5 * uOpen) discard;
    float rim = 1.0 - smoothstep(0.035, 0.085, inside);
    float seam = 1.0 - smoothstep(0.0, 0.02, abs(inside - 0.15));
    float band = smoothstep(0.71, 0.725, p.y) * (1.0 - smoothstep(0.815, 0.83, p.y));
    float sheen = pow(0.5 + 0.5 * sin((p.x + p.y * 1.4) * 5.0 - uTime * 9.0), 8.0);
    float grain = fbm(vec2(p.x * 3.0, p.y * 4.0 - uTime * 1.3));
    float heat = 0.5 + grain * 0.18 + sheen * 0.2 + uFlash * 0.5;
    vec3 color = mix(dawnRamp(heat), uDeep, band * 0.8 * (1.0 - uFlash));
    color = mix(color, uCore, clamp(rim + seam * 0.5, 0.0, 1.0));
    float a = clamp(0.4 + band * 0.25 + sheen * 0.22 + uFlash * 0.4 + rim + seam * 0.35, 0.0, 1.0) * uOpacity * vFade;
    if (a < 0.004) discard;
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`;

const SPARK_VS = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aVel;
  /** delay, life, size, tone */
  attribute vec4 aLook;
  uniform float uTime;
  uniform float uDrag;
  uniform float uLift;
  uniform float uStretch;
  varying vec2 vUv;
  varying float vLight;
  varying float vTone;
  void main() {
    float t = uTime - aLook.x;
    float age = t / aLook.y;
    vUv = position.xy * 2.0;
    vTone = aLook.w;
    if (age <= 0.0 || age >= 1.0) {
      vLight = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float slow = exp(-uDrag * t);
    vec3 at = aFrom + aVel * (1.0 - slow) / uDrag + vec3(0.0, 0.5 * uLift * t * t, 0.0);
    vec3 vel = aVel * slow + vec3(0.0, uLift * t, 0.0);
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    vec2 way = (modelViewMatrix * vec4(vel, 0.0)).xy;
    float scale = length(modelViewMatrix[0].xyz);
    float speed = length(way) / scale;
    vec2 dir = speed > 1.0 ? normalize(way) : vec2(0.0, 1.0);
    vLight = smoothstep(0.0, 0.08, age) * pow(1.0 - age, 1.3);
    float size = aLook.z * scale * (0.5 + 0.5 * vLight);
    view.xy += dir * position.x * size * (1.0 + min(7.0, speed * uStretch)) + vec2(-dir.y, dir.x) * position.y * size;
    gl_Position = projectionMatrix * view;
  }
`;

const SPARK_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vLight;
  varying float vTone;
  uniform float uOpacity;
  uniform vec3 uMid;
  uniform vec3 uWarm;
  uniform vec3 uCore;
  void main() {
    // a sliver: pointed at both ends
    float d = abs(vUv.x) + abs(vUv.y) * 1.15;
    float body = 1.0 - smoothstep(0.45, 1.0, d);
    float a = body * vLight * uOpacity;
    if (a < 0.004) discard;
    vec3 tint = mix(uWarm, uMid, smoothstep(0.75, 1.0, vTone));
    gl_FragColor = vec4(mix(tint, uCore, (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - vTone * 0.5)), a);
    #include <colorspace_fragment>
  }
`;

// ------------------------------------------------------------------------------------------------ meshes

function grid(
  columns: number,
  rows: number,
  place: (u: number, v: number) => [number, number, number],
  fade: (u: number, v: number) => number,
): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const faded: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j <= rows; j++) {
      const u = i / columns;
      const v = j / rows;
      position.push(...place(u, v));
      uv.push(u, v);
      faded.push(fade(u, v));
      if (i < columns && j < rows) {
        const a = i * (rows + 1) + j;
        const b = a + rows + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aFade', new THREE.Float32BufferAttribute(faded, 1));
  geo.setIndex(index);
  return geo;
}

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

/** Crescent swept from one angle to another in the XZ plane, thin where it began, with a raised middle. */
export function cutGeometry(o: { inner: number; outer: number; from: number; to: number; arch?: number }): THREE.BufferGeometry {
  const { inner, outer, from, to, arch = 6 } = o;
  return grid(
    44,
    4,
    (u, v) => {
      const a = from + (to - from) * u;
      const width = (outer - inner) * (0.1 + 0.9 * smooth(0, 0.7, u)) * (1 - 0.75 * smooth(0.9, 1, u));
      const r = outer - width * (1 - v);
      return [Math.cos(a) * r, Math.sin(v * Math.PI) * arch, Math.sin(a) * r];
    },
    (u) => smooth(0, 0.12, u),
  );
}

/** Upright strip over a straight line on the floor from x0 to x1, leaning sideways by `lean` px at the top. */
export function lineWallGeometry(o: { x0: number; x1: number; height: number; lean?: number; z?: number }): THREE.BufferGeometry {
  const { x0, x1, height, lean = 0, z = 0 } = o;
  return grid(
    48,
    6,
    (u, v) => [x0 + (x1 - x0) * u, v * height, z + lean * v],
    (u) => smooth(0, 0.06, u) * (1 - smooth(0.88, 1, u)),
  );
}

/** Upright strip over an arc on the floor; a whole circle has no fading ends. */
export function arcWallGeometry(o: { radius: number; from: number; to: number; height: number; flare?: number }): THREE.BufferGeometry {
  const { radius, from, to, height, flare = 0 } = o;
  const closed = Math.abs(to - from) >= TAU - 1e-3;
  return grid(
    72,
    6,
    (u, v) => {
      const a = from + (to - from) * u;
      const r = radius + flare * v;
      return [Math.cos(a) * r, v * height, Math.sin(a) * r];
    },
    (u) => (closed ? 1 : smooth(0, 0.08, u) * (1 - smooth(0.92, 1, u))),
  );
}

/** Upright curved plate in front of the knight, wide enough to be seen from the side. */
function shieldGeometry(radius: number, spread: number, height: number): THREE.BufferGeometry {
  return grid(
    24,
    8,
    (u, v) => {
      const a = (0.5 - u) * spread;
      return [Math.cos(a) * radius, v * height, Math.sin(a) * radius];
    },
    () => 1,
  );
}

const paint = (p: DawnPalette) => ({
  uDeep: { value: new THREE.Color(p.deep) },
  uMid: { value: new THREE.Color(p.mid) },
  uWarm: { value: new THREE.Color(p.warm) },
  uCore: { value: new THREE.Color(p.core) },
});

function add(
  root: THREE.Object3D,
  geo: THREE.BufferGeometry,
  vertexShader: string,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
  order: number,
  additive = false,
): DawnMesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, ...uniforms },
    vertexShader,
    fragmentShader,
  });
  const mesh = new THREE.Mesh(geo, mat) as DawnMesh;
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.userData.keepsAim = true;
  root.add(mesh);
  return mesh;
}

/** Sets uniforms by name; an effect that has nothing to show is not drawn. */
export function set(mesh: DawnMesh, values: Record<string, number>) {
  const { uniforms } = mesh.material;
  for (const [name, value] of Object.entries(values)) uniforms[name].value = value;
  mesh.visible = uniforms.uOpacity.value > 0.003;
}

export interface Cut {
  body: DawnMesh;
  line: DawnMesh;
}

/** A blade's path: coloured body plus its bright edge on the same mesh. */
export function addCut(root: THREE.Object3D, geo: THREE.BufferGeometry, p: DawnPalette, seed = 0): Cut {
  const shared = { uHead: { value: 0 }, uTail: { value: 1 } };
  const body = add(root, geo, SURFACE_VS, CUT_FS, { ...paint(p), ...shared, uErode: { value: 0 }, uSeed: { value: seed } }, 3);
  const line = add(root, geo, SURFACE_VS, CUT_LINE_FS, { uCore: paint(p).uCore, uHead: { value: 0 }, uTail: { value: 1 } }, 5, true);
  return { body, line };
}

export function placeCut(cut: Cut, place: (m: DawnMesh) => void) {
  place(cut.body);
  place(cut.line);
}

/** Plays a cut: the blade passes in `swing` seconds, then the trail wears off until `end`. */
export function playCut(cut: Cut, t: number, swing: number, end: number, opacity = 1) {
  if (t < 0 || t >= end) {
    cut.body.visible = cut.line.visible = false;
    return;
  }
  const u = Math.min(1, t / swing);
  const head = 1.02 * (1 - (1 - u) ** 2.4);
  const gone = Math.max(0, (t - swing) / (end - swing));
  const lit = opacity * (1 - gone ** 3);
  set(cut.body, { uTime: t, uHead: head, uTail: 1.05, uErode: gone * 0.95, uOpacity: lit });
  set(cut.line, { uHead: head, uTail: Math.max(0.05, 0.8 * (1 - gone)), uOpacity: opacity * (1 - gone) ** 1.6 });
}

export function addWall(root: THREE.Object3D, geo: THREE.BufferGeometry, p: DawnPalette, o: { rays: number; seed?: number; order?: number }): DawnMesh {
  return add(
    root,
    geo,
    SURFACE_VS,
    WALL_FS,
    { ...paint(p), uHead: { value: 1.01 }, uRise: { value: 0 }, uErode: { value: 0 }, uRays: { value: o.rays }, uSeed: { value: o.seed ?? 0 } },
    o.order ?? 4,
  );
}

export function addSplit(root: THREE.Object3D, length: number, width: number, p: DawnPalette, seed: number): DawnMesh {
  const geo = new THREE.PlaneGeometry(length, width);
  geo.rotateX(-Math.PI / 2);
  const m = add(root, geo, FLOOR_VS, SPLIT_FS, { ...paint(p), uHead: { value: 0 }, uGlow: { value: 1 }, uSeed: { value: seed }, uLength: { value: length } }, 1);
  m.position.set(length / 2, 2.4, 0);
  return m;
}

export function addPool(root: THREE.Object3D, radius: number, p: DawnPalette, order = 0): DawnMesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const m = add(
    root,
    geo,
    FLOOR_VS,
    POOL_FS,
    { ...paint(p), uFill: { value: 0 }, uRing: { value: 0 }, uRingWidth: { value: 0.03 }, uNight: { value: 0 }, uNightAlpha: { value: 0.94 } },
    order,
  );
  m.position.y = 2 + order * 0.3;
  return m;
}

function addBillboard(root: THREE.Object3D, w: number, h: number, fs: string, uniforms: Record<string, THREE.IUniform>, order: number, additive: boolean, viewZ: number) {
  return add(root, new THREE.PlaneGeometry(w, h), BILLBOARD_VS, fs, { uViewZ: { value: viewZ }, ...uniforms }, order, additive);
}

/** `radius`: of its disc; the rays reach further. `back`: how far behind the knight it stands. */
export function addSun(root: THREE.Object3D, radius: number, p: DawnPalette, back: number): DawnMesh {
  const size = (radius * 2) / SUN_DISC;
  const m = add(root, new THREE.PlaneGeometry(size, size), SUN_VS, SUN_FS, { ...paint(p), uHeat: { value: 0 }, uGone: { value: 0 }, uPull: { value: back - 24 } }, 1);
  m.position.z = -back;
  return m;
}

export function addGlint(root: THREE.Object3D, size: number, p: DawnPalette, viewZ = 30): DawnMesh {
  const { uWarm, uCore } = paint(p);
  return addBillboard(root, size, size, GLINT_FS, { uWarm, uCore }, 8, true, viewZ);
}

export const addDust = (root: THREE.Object3D, size: number, p: DawnPalette, seed: number) =>
  addBillboard(root, size, size, DUST_FS, { ...paint(p), uErode: { value: 0 }, uSeed: { value: seed } }, 2, false, 0);

export function addShield(root: THREE.Object3D, p: DawnPalette, o: { radius: number; spread: number; height: number }): DawnMesh {
  return add(root, shieldGeometry(o.radius, o.spread, o.height), SURFACE_VS, SHIELD_FS, { ...paint(p), uOpen: { value: 0 }, uFlash: { value: 0 } }, 4);
}

export interface Spark {
  from: [number, number, number];
  vel: [number, number, number];
  delay?: number;
  life: number;
  size: number;
}

/** Slivers of light, all in one draw and moved by the shader alone. */
export function addSparks(root: THREE.Object3D, p: DawnPalette, sparks: readonly Spark[], o: { drag?: number; lift?: number; stretch?: number } = {}): DawnMesh {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const instanced = (values: number[], size: number) => new THREE.InstancedBufferAttribute(new Float32Array(values), size);
  geo.setAttribute('aFrom', instanced(sparks.flatMap((s) => s.from), 3));
  geo.setAttribute('aVel', instanced(sparks.flatMap((s) => s.vel), 3));
  geo.setAttribute('aLook', instanced(sparks.flatMap((s, i) => [s.delay ?? 0, s.life, s.size, (i * 0.618) % 1]), 4));
  geo.instanceCount = sparks.length;
  const { uMid, uWarm, uCore } = paint(p);
  return add(root, geo, SPARK_VS, SPARK_FS, { uMid, uWarm, uCore, uDrag: { value: o.drag ?? 5 }, uLift: { value: o.lift ?? 0 }, uStretch: { value: o.stretch ?? 0.016 } }, 7, true);
}
