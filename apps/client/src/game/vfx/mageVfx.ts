import * as THREE from 'three';
import { GIANT_BALL_BURST_RADIUS, GIANT_BALL_SCALE } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 마법사 (Mage, 노전직) 3D-compatible skill effects.
 *
 * Palette & visual direction (docs/temp-four-class-remake.md, docs/42-3d-vfx-production-guide.md):
 * - Magic Ball: perfect crystal orb with luminous amethyst/lavender stardust interior,
 *   wavering shimmering outer aura rim, dark backing for bright-map readability,
 *   4-color sharp cross-star sparkles (white, warm yellow, light lavender, soft sky blue),
 *   and a structured billowing star-cluster explosion on enemy impact.
 */

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const easeOutCubic = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const fadeOut = (t: number, start: number, end: number) => 1 - clamp((t - start) / Math.max(1e-4, end - start), 0, 1);

/** Vivid 4-color sparkle palette: white, warm gold-yellow, vibrant lavender, bright sky blue. */
export const SPARKLE_PALETTE = [
  0xffffff, // white
  0xffd54f, // vivid warm yellow
  0xc084fc, // vibrant light violet-lavender
  0x38bdf8, // vivid soft sky blue
] as const;

const MAGE_COLORS = {
  deepPlum: 0x361059,
  amethyst: 0x7c2ae8,
  orchid: 0xa855f7,
  lavender: 0xc084fc,
  milkyPink: 0xe9b8ff,
  skyBlue: 0x38bdf8,
  warmYellow: 0xffd54f,
  white: 0xffffff,
  darkBacking: 0x16052b,
} as const;

export const colUniform = (hex: number) => ({ value: new THREE.Color(hex) });

/** Deterministic tiny variation so bursts stay composed and artistic rather than messy RNG. */
function hashSeed(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------------------------- shared shaders

/**
 * View-aligned billboard vertex shader.
 * Works identically under 3D PerspectiveCamera (at any pitch/yaw) and 2D OrthographicCamera,
 * preserving holder scale & mesh scale even when mirrored, with view-space Z bias (`uViewZ`).
 */
const BILLBOARD_VS = /* glsl */ `
  varying vec2 vUv;
  uniform float uRot;
  uniform float uViewZ;
  void main() {
    vUv = uv * 2.0 - 1.0;
    float c = cos(uRot);
    float s = sin(uRot);
    vec2 p = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sx = length(modelViewMatrix[0].xyz);
    float sy = length(modelViewMatrix[1].xyz);
    mvCenter.xy += vec2(p.x * sx, p.y * sy);
    mvCenter.z += uViewZ * sx;
    gl_Position = projectionMatrix * mvCenter;
  }
`;

export const GLSL_NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = m * p * 2.02;
      a *= 0.5;
    }
    return v;
  }
  /** Sharp concave 4-point cross-star SDF (exact crystal-ball sparkle silhouette). */
  float sharpCrossStar(vec2 p, float r, float pinch) {
    vec2 q = abs(p) / max(r, 0.0001);
    float d = pow(q.x, pinch) + pow(q.y, pinch);
    return 1.0 - smoothstep(0.68, 1.0, d);
  }
`;

/** L1 Dark Backing: soft deep royal-violet silhouette behind bright magic so it pops on bright maps. */
const BACKING_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uColor;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float soft = exp(-r * r * 3.4) * (1.0 - smoothstep(0.65, 1.0, r));
    gl_FragColor = vec4(uColor, soft * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** L2 Core Crystal Sphere (true 3D SphereGeometry, FrontSide). */
const ORB_CORE_VS = /* glsl */ `
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ORB_CORE_FS = /* glsl */ `
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uMilky;
  uniform vec3 uSky;
  uniform vec3 uGold;

  ${GLSL_NOISE}

  void main() {
    vec3 N = normalize(vViewNormal);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.5);

    // Camera-aligned spherical coords: sp.y > 0 deep violet upper dome, sp.y < 0 milky lavender stardust crescent
    vec2 sp = N.xy;
    float rad = length(sp);

    // Refracted interior parallax coordinates for lustrous depth
    vec2 parallaxUv = sp * 1.45 - V.xy * 0.24;
    float swirlA = fbm(parallaxUv * 2.5 + vec2(uTime * 0.5, -uTime * 0.3));
    float swirlB = fbm(parallaxUv * 5.0 - vec2(uTime * 0.75, uTime * 0.4));

    // Faithful to crystal ball reference: rich deep plum-violet upper 55%, vibrant amethyst midtone
    float upperMask = smoothstep(-0.22, 0.55, sp.y + (swirlA - 0.5) * 0.18);
    vec3 bodyCol = mix(uMid, uDeep, upperMask);

    // Curved milky lavender-pink stardust arc sweeping across the lower-left interior
    float curve = sp.y + 0.38 - 0.24 * sp.x + 0.06 * sin(sp.x * 4.0 + uTime * 2.2);
    float milkyBelt = exp(-pow(curve / 0.29, 2.0)) * (0.68 + 0.36 * swirlB);
    float bottomMist = smoothstep(-0.08, -0.88, sp.y) * 0.52;
    float nebulaAmt = clamp(milkyBelt * 0.85 + bottomMist, 0.0, 1.0);
    bodyCol = mix(bodyCol, uMilky, nebulaAmt * 0.76);

    // Fine granular glittering stardust grains concentrated along the lower milky arc
    vec2 dustGrid = floor(parallaxUv * 22.0 + vec2(uTime * 0.7, -uTime * 0.4));
    float dustSeed = hash21(dustGrid);
    float dustTwinkle = 0.5 + 0.5 * sin(uTime * 11.0 + dustSeed * 40.0);
    float dustGrain = smoothstep(0.72, 0.97, dustSeed) * dustTwinkle * (0.18 + 0.95 * nebulaAmt);
    vec3 dustCol = mix(vec3(1.0), mix(uSky, uGold, step(0.86, dustSeed)), 0.42);
    bodyCol += dustCol * dustGrain * 0.85;

    // 4 razor-sharp 4-point cross-stars suspended inside the crystal ball (high contrast against deep plum upper dome!)
    float drift = sin(uTime * 2.2) * 0.025;
    float s1 = sharpCrossStar(sp - vec2(-0.18 + drift, 0.32 + drift * 0.5), 0.185, 0.42);
    float s2 = sharpCrossStar(sp - vec2(0.11 - drift * 0.6, 0.04 + drift * 0.4), 0.145, 0.42);
    float s3 = sharpCrossStar(sp - vec2(0.52 + drift * 0.4, 0.40 - drift * 0.4), 0.095, 0.44);
    float s4 = sharpCrossStar(sp - vec2(-0.56 - drift * 0.3, 0.15 + drift * 0.6), 0.085, 0.44);
    float tw1 = 0.84 + 0.16 * sin(uTime * 8.5);
    float tw2 = 0.78 + 0.22 * sin(uTime * 10.2 + 1.8);
    float tw3 = 0.75 + 0.25 * sin(uTime * 12.6 + 3.4);
    bodyCol = mix(bodyCol, vec3(1.0, 0.99, 1.0), clamp(s1 * tw1 + s2 * tw2, 0.0, 1.0));
    bodyCol = mix(bodyCol, mix(vec3(1.0), uSky, 0.45), clamp(s3 * tw3, 0.0, 1.0));
    bodyCol = mix(bodyCol, mix(vec3(1.0), uGold, 0.45), clamp(s4 * tw2, 0.0, 1.0));

    // Glossy crystal-glass curved specular crescent on left/upper-left edge (from reference)
    vec3 lightDir = normalize(vec3(-0.56, 0.58, 0.58));
    vec3 H = normalize(lightDir + V);
    float specTight = pow(max(dot(N, H), 0.0), 56.0) * 0.85;
    float crescentSpec = smoothstep(0.60, 0.88, rad) * smoothstep(-0.20, -0.82, sp.x) * smoothstep(-0.42, 0.45, sp.y) * 0.58;
    bodyCol += vec3(1.0, 0.97, 1.0) * (specTight + crescentSpec);

    // Subtle iridescent glass rim along the sphere boundary (clean, never washing out interior)
    vec3 rimCol = mix(vec3(1.0), mix(uMilky, uSky, 0.35), 0.45);
    bodyCol += rimCol * fresnel * 0.82;

    // Gentle crystal-orb translucency: see-through glass center (~0.64), denser reflective rim (~0.88), crisp stars/specular
    float starBoost = clamp(s1 + s2 + s3 + s4 + specTight + crescentSpec * 0.7, 0.0, 1.0);
    float glassAlpha = mix(0.64, 0.88, fresnel);
    float alpha = smoothstep(0.0, 0.11, ndv) * max(glassAlpha, 0.92 * starBoost) * uOpacity;
    gl_FragColor = vec4(bodyCol, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/** L3 Clean circular white-glow rim hugging the perfect crystal sphere (1.5x wider white rim & thicker light bleed). */
const ORB_RIM_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uPurple;
  uniform vec3 uLavender;
  uniform vec3 uSky;
  uniform vec3 uGold;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float ang = atan(vUv.y, vUv.x);

    // Strictly circular silhouette with ultra-gentle breathing (sphere r=15 inside 64px quad -> r0 ≈ 0.47)
    float breath = 0.004 * sin(uTime * 5.2);
    float r0 = 0.472 + breath;
    float d = r - r0;

    // Keep sphere interior unobstructed while softly bleeding thicker white light outward from the exact circular rim
    float outsideMask = smoothstep(0.415, 0.47, r);
    float crispRim = exp(-pow(d / 0.048, 2.0)) * outsideMask;
    float whiteBleed = exp(-pow(max(0.0, d) / 0.21, 2.0)) * outsideMask;
    float softAura = exp(-pow(max(0.0, d) / 0.34, 2.0)) * outsideMask * 0.45;

    // Gentle even shimmer around the circle
    float shimmer = 0.90 + 0.10 * sin(ang * 4.0 + uTime * 4.5);
    float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);

    vec3 outerTint = mix(uLavender, uSky, 0.25 * (0.5 + 0.5 * sin(ang * 2.0 - uTime * 3.0)));
    vec3 rimCol = mix(outerTint, vec3(1.0, 0.995, 1.0), clamp(crispRim * 0.96 + whiteBleed * 0.80, 0.0, 1.0));
    rimCol += vec3(1.0) * (crispRim * 0.42 + whiteBleed * 0.18);

    float alpha = (crispRim * 0.95 + whiteBleed * 0.64 + softAura) * shimmer * edgeFade * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(rimCol, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/** Delicate tapered luminous wake ribbon behind the flying Magic Ball. */
const WAKE_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WAKE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uPurple;
  uniform vec3 uLavender;
  uniform vec3 uSky;

  ${GLSL_NOISE}

  void main() {
    // vUv.x: 0 at tail, 1 at orb; vUv.y: 0..1 across width
    float u = vUv.x;
    float v = abs(vUv.y * 2.0 - 1.0);
    float n = fbm(vec2(u * 4.5 - uTime * 5.0, vUv.y * 3.2));
    float widthMask = 1.0 - smoothstep(0.05, 0.88 * (0.35 + 0.65 * u), v + (n - 0.5) * 0.22);
    float lenMask = smoothstep(0.0, 0.68, u) * (1.0 - smoothstep(0.92, 1.0, u));
    float core = exp(-v * v * 9.0) * u;
    vec3 col = mix(uPurple, mix(uLavender, uSky, 0.35 * n), clamp(u * 0.85 + core * 0.4, 0.0, 1.0));
    col += vec3(1.0) * core * 0.45;
    float a = widthMask * lenMask * (0.55 + 0.45 * n) * uOpacity;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/** Razor-sharp 4-point cross-star sparkle shader (unified across wake, max-range fizzle, and enemy hit). */
const STAR_PARTICLE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec3 uColor;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float twinkle = 0.78 + 0.22 * sin(uTime * 16.0 + uPhase);

    // Primary sharp concave 4-point cross-star
    float mainStar = sharpCrossStar(vUv, 0.93, 0.40);
    // Crisp inner needle spine along X & Y axes
    float needleH = exp(-abs(vUv.y) * 15.0) * (1.0 - smoothstep(0.0, 0.94, abs(vUv.x)));
    float needleV = exp(-abs(vUv.x) * 15.0) * (1.0 - smoothstep(0.0, 0.94, abs(vUv.y)));
    float needles = max(needleH, needleV) * 0.88;

    // Subtle 45-degree inner diamond glint
    vec2 diag = vec2(vUv.x + vUv.y, vUv.y - vUv.x) * 0.7071;
    float subStar = sharpCrossStar(diag, 0.34, 0.48) * 0.48;

    // Bright pinpoint core + soft colored halo
    float core = exp(-r * r * 24.0);
    float halo = exp(-r * r * 4.6) * 0.42;

    float shape = clamp(max(mainStar, max(needles, subStar)) + core * 0.82, 0.0, 1.0);
    vec3 col = mix(uColor, vec3(1.0), clamp(core * 0.78, 0.0, 1.0));
    float a = clamp(shape + halo, 0.0, 1.0) * twinkle * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

/** Compact shimmering shockwave / bubble-pop ring shader. */
const MAGIC_RING_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uRadius;
  uniform float uWidth;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uCore;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float ang = atan(vUv.y, vUv.x);
    float shimmer = 0.82 + 0.18 * sin(ang * 8.0 + uTime * 12.0);
    float d = abs(r - uRadius);
    float sharp = 1.0 - smoothstep(uWidth * 0.35, uWidth, d);
    float glow = exp(-pow(d / (uWidth * 1.9), 2.0)) * 0.48;
    float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
    vec3 col = mix(uColor, uCore, clamp(sharp * 0.85, 0.0, 1.0));
    float a = max(sharp, glow) * shimmer * edgeFade * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

/**
 * Smooth, soft-edged cosmic mist backing for the hit burst.
 * Keeps a completely soft blurry outer falloff (zero hard border), with slightly richer purple depth.
 */
export const STAR_CLOUD_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uTint;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    vec2 p = vUv * 2.0 + vec2(uSeed * 7.3, uSeed * 4.1);
    float n1 = fbm(p - vec2(0.0, uTime * 0.55));
    float n2 = fbm(p * 2.1 + vec2(uTime * 0.35, -uTime * 0.45));
    float gauss = exp(-r * r * 3.2) * (1.0 - smoothstep(0.62, 1.0, r));
    float billow = gauss * (0.55 + 0.60 * n1) * (0.72 + 0.38 * n2);

    float mist = smoothstep(uErode * 0.72, uErode * 0.72 + 0.42, billow);
    vec3 col = mix(uDeep, uMid, clamp(n1 * 0.85 + 0.20, 0.0, 1.0));
    col = mix(col, uTint, clamp(n2 * 0.42 * (1.0 - r * 0.35), 0.0, 0.50));

    float a = clamp(mist * 0.58, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

// ---------------------------------------------------------------------------------------------- mesh builders

export function makeBillboard(
  parent: THREE.Object3D,
  size: number,
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>,
  opts: { additive?: boolean; order?: number; viewZ?: number; rot?: number } = {},
) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uRot: { value: opts.rot ?? 0 },
      uViewZ: { value: opts.viewZ ?? 0 },
      ...uniforms,
    },
    vertexShader: BILLBOARD_VS,
    fragmentShader,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.renderOrder = opts.order ?? 0;
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function makeStarParticle(
  parent: THREE.Object3D,
  size: number,
  colorHex: number,
  phase: number,
  opts: { order?: number; viewZ?: number; rot?: number } = {},
) {
  return makeBillboard(
    parent,
    size,
    STAR_PARTICLE_FS,
    { uColor: colUniform(colorHex), uPhase: { value: phase } },
    { additive: true, order: opts.order ?? 6, viewZ: opts.viewZ ?? 0, rot: opts.rot ?? 0 },
  );
}

// ---------------------------------------------------------------------------------------------- 1. 매직 볼 비행

/**
 * 마법사 기본 공격 — 매직 볼 (Magic Ball) 비행 이펙트.
 * - 중력 영향 없는 직선 비행, 완벽한 3D 구체 + 영롱한 수정구슬 내부 + 일렁이며 반짝이는 테두리.
 */
/** `size`: 1 = the basic attack; the giant one floats slowly, so it trails less and swells before it bursts. */
function magicBallShot(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>, size = 1): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const dir = Math.sign(ev.vx) || 1;
  const life = Math.max(0.12, ev.life);

  const orbGroup = new THREE.Group();
  root.add(orbGroup);

  // L1: Dark mystic backing behind the orb for bright-map readability
  const backing = makeBillboard(
    orbGroup,
    56,
    BACKING_FS,
    { uColor: colUniform(MAGE_COLORS.darkBacking) },
    { additive: false, order: 1, viewZ: -16 },
  );

  // L2: Perfect 3D Crystal Sphere (FrontSide)
  const coreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uDeep: colUniform(MAGE_COLORS.deepPlum),
      uMid: colUniform(MAGE_COLORS.amethyst),
      uMilky: colUniform(MAGE_COLORS.milkyPink),
      uSky: colUniform(MAGE_COLORS.skyBlue),
      uGold: colUniform(MAGE_COLORS.warmYellow),
    },
    vertexShader: ORB_CORE_VS,
    fragmentShader: ORB_CORE_FS,
  });
  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(15.0, 32, 24), coreMat);
  coreSphere.renderOrder = 3;
  coreSphere.frustumCulled = false;
  orbGroup.add(coreSphere);

  // L3: Clean circular white-glow rim wrapping around the perfect sphere silhouette (1.5x wider white rim & bleed)
  const rimHalo = makeBillboard(
    orbGroup,
    64,
    ORB_RIM_FS,
    {
      uPurple: colUniform(MAGE_COLORS.amethyst),
      uLavender: colUniform(MAGE_COLORS.lavender),
      uSky: colUniform(MAGE_COLORS.skyBlue),
      uGold: colUniform(MAGE_COLORS.warmYellow),
    },
    { additive: true, order: 2, viewZ: -2 },
  );

  // L4: Subtle tapered magic wake ribbon behind the orb
  const wakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.65 },
      uPurple: colUniform(MAGE_COLORS.amethyst),
      uLavender: colUniform(MAGE_COLORS.lavender),
      uSky: colUniform(MAGE_COLORS.skyBlue),
    },
    vertexShader: WAKE_VS,
    fragmentShader: WAKE_FS,
  });
  const wakeGeo = new THREE.PlaneGeometry(66, 22);
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.position.set(-dir * 34, 0, -2);
  if (dir < 0) wake.scale.x = -1;
  wake.renderOrder = 2;
  wake.frustumCulled = false;
  orbGroup.add(wake);

  // L4b: 6 delicate 4-color sharp cross-star sparkles shedding softly behind the Magic Ball
  const wakeStars = [
    { dist: 19, yOff: 6.5, size: 11.5, color: SPARKLE_PALETTE[0], phase: 0.2 },
    { dist: 28, yOff: -7.5, size: 10.0, color: SPARKLE_PALETTE[2], phase: 1.5 },
    { dist: 38, yOff: 4.5, size: 9.0, color: SPARKLE_PALETTE[1], phase: 2.9 },
    { dist: 47, yOff: -5.0, size: 8.5, color: SPARKLE_PALETTE[3], phase: 4.1 },
    { dist: 56, yOff: 3.0, size: 7.0, color: SPARKLE_PALETTE[0], phase: 5.3 },
    { dist: 24, yOff: -1.5, size: 8.0, color: SPARKLE_PALETTE[3], phase: 3.6 },
  ].map((s) => ({
    ...s,
    mesh: makeStarParticle(orbGroup, s.size, s.color, s.phase, { order: 5, viewZ: 3 }),
  }));

  // L5: Quick launch sparkle pop at spawn
  const launchStar = makeStarParticle(orbGroup, 36, MAGE_COLORS.white, 0, { order: 7, viewZ: 16 });

  return {
    root,
    duration: life,
    update(t, dt) {
      if (!root.userData.synced) {
        root.position.x += ev.vx * dt;
      }

      // Snappy Scale Pop on cast (0.45 -> 1.12 -> 1.0 in 0.09s)
      const popU = clamp(t / 0.09, 0, 1);
      const scalePop = popU < 0.6 ? 0.45 + (popU / 0.6) * 0.67 : 1.12 - ((popU - 0.6) / 0.4) * 0.12;
      const giant = size > 1;
      const tailFade = giant ? 1 : fadeOut(t, life - 0.06, life);
      const swell = giant ? clamp((t - (life - 0.35)) / 0.35, 0, 1) ** 2 : 0;

      if (giant) {
        const grown = 0.3 + 0.7 * easeOutCubic(clamp(t / 0.35, 0, 1));
        orbGroup.scale.setScalar(size * grown * (1 + 0.02 * Math.sin(t * 5) + swell * (0.2 + 0.05 * Math.sin(t * 60))));
      } else orbGroup.scale.setScalar(scalePop);

      backing.material.uniforms.uOpacity.value = 0.24 * tailFade;
      coreMat.uniforms.uTime.value = t;
      coreMat.uniforms.uOpacity.value = tailFade;
      rimHalo.material.uniforms.uTime.value = t;
      rimHalo.material.uniforms.uOpacity.value = (0.9 + 0.1 * Math.sin(t * 16)) * tailFade;

      const wakeIn = clamp(t / 0.06, 0, 1);
      wakeMat.uniforms.uTime.value = t;
      wakeMat.uniforms.uOpacity.value = (giant ? 0.3 : 0.58) * wakeIn * tailFade;

      for (let i = 0; i < wakeStars.length; i++) {
        const s = wakeStars[i];
        const cycle = (t * (giant ? 0.9 : 2.4) + i * 0.19) % 1;
        const d = 14 + cycle * (s.dist + 18);
        const sway = Math.sin(t * 10 + s.phase) * 3.5 + s.yOff * (0.4 + 0.6 * cycle);
        s.mesh.position.set(-dir * d, sway, 0);
        const lifeCurve = Math.sin(cycle * Math.PI);
        s.mesh.scale.setScalar(0.55 + 0.55 * lifeCurve);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = lifeCurve * 0.92 * wakeIn * tailFade;
      }

      // Launch flare fades quickly within 0.13s
      const launchFade = fadeOut(t, 0, 0.13);
      launchStar.scale.setScalar(0.5 + (1 - launchFade) * 0.95);
      launchStar.material.uniforms.uTime.value = t;
      launchStar.material.uniforms.uOpacity.value = launchFade * 0.95;
    },
  };
}

// ---------------------------------------------------------------------------------------------- 2. 최대 사거리 소멸

/**
 * 최대 사거리 도달(적 미적중) 시 소멸 이펙트:
 * 구체가 톡 터지며 작고 소수의 날카로운 4각 십자 별(흰색·노란색·연보라·연한 하늘색)로 흩어짐.
 */
function magicBallExpire(ev: Extract<SkillVfxEvent, { kind: 'expire' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = 0.48;
  const seedRot = (hashSeed(ev.x, ev.y) - 0.5) * 0.65;

  // Modest miniature pop ring + quiet center flash
  const popRing = makeBillboard(
    root,
    42,
    MAGIC_RING_FS,
    {
      uRadius: { value: 0.24 },
      uWidth: { value: 0.11 },
      uColor: colUniform(MAGE_COLORS.amethyst),
      uCore: colUniform(MAGE_COLORS.lavender),
    },
    { additive: true, order: 3, viewZ: 6 },
  );

  const coreFlash = makeStarParticle(root, 22, MAGE_COLORS.lavender, 0.1, { order: 5, viewZ: 10 });

  // Modest, compact scatter (6 small 4-color sharp cross-stars in a tight radius)
  const specs = [
    { ang: 0.35, dist: 24, yLift: 6, zSpread: 5, size: 15.0, color: SPARKLE_PALETTE[0], phase: 0.4, delay: 0.0 },
    { ang: 1.55, dist: 21, yLift: 9, zSpread: -4, size: 13.5, color: SPARKLE_PALETTE[1], phase: 1.7, delay: 0.01 },
    { ang: 2.75, dist: 25, yLift: 5, zSpread: 4, size: 14.0, color: SPARKLE_PALETTE[2], phase: 2.8, delay: 0.0 },
    { ang: 4.10, dist: 22, yLift: 3, zSpread: -5, size: 13.0, color: SPARKLE_PALETTE[3], phase: 4.1, delay: 0.02 },
    { ang: 5.35, dist: 17, yLift: 7, zSpread: 4, size: 11.0, color: SPARKLE_PALETTE[0], phase: 5.2, delay: 0.01 },
    { ang: 2.10, dist: 14, yLift: 8, zSpread: -3, size: 10.5, color: SPARKLE_PALETTE[2], phase: 3.1, delay: 0.02 },
  ];

  const stars = specs.map((s) => {
    const a = s.ang + seedRot;
    return {
      ...s,
      dx: Math.cos(a) * s.dist,
      dy: Math.sin(a) * s.dist * 0.85 + s.yLift,
      dz: ctx.is3D ? s.zSpread : 0,
      mesh: makeStarParticle(root, s.size, s.color, s.phase, { order: 6, viewZ: 8 }),
    };
  });

  return {
    root,
    duration,
    update(t) {
      const u = clamp(t / duration, 0, 1);

      // Quiet miniature pop ring (0..0.20s)
      const ringU = clamp(t / 0.20, 0, 1);
      popRing.material.uniforms.uTime.value = t;
      popRing.material.uniforms.uRadius.value = 0.22 + 0.56 * easeOutCubic(ringU);
      popRing.material.uniforms.uWidth.value = 0.11 * (1 - ringU * 0.55);
      popRing.material.uniforms.uOpacity.value = (1 - ringU) ** 1.5 * 0.48;

      // Subtle center pop star (0..0.11s)
      const fFade = fadeOut(t, 0, 0.11);
      coreFlash.scale.setScalar(0.55 + (1 - fFade) * 0.55);
      coreFlash.material.uniforms.uTime.value = t;
      coreFlash.material.uniforms.uOpacity.value = fFade * 0.65;

      // Compact Drag Spike dispersion: modest quiet twinkle & fade
      for (const s of stars) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / (duration - s.delay), 0, 1);
        const drag = 1 - Math.exp(-5.8 * lu);
        s.mesh.position.set(s.dx * drag, s.dy * drag + lu * 4, s.dz * drag);
        const popScale = clamp(lu / 0.14, 0, 1) * (1 - Math.max(0, lu - 0.50) / 0.50 * 0.50);
        s.mesh.scale.setScalar(popScale);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = 0.85 * (1 - lu ** 1.65) * clamp(lu / 0.08, 0, 1);
      }
      void u;
    },
  };
}

// ---------------------------------------------------------------------------------------------- 3. 적 적중 별무리 폭발

/**
 * 적 적중 시 폭발 이펙트:
 * 별무리 같은 반짝이는 파티클이 뭉쳐서 뭉게뭉게 피어오르는 마법 폭발.
 * 비-무작위 조형 클러스터(6개 성운 뭉게구름 + 22개 다층 4각 십자 별 + 다크 백킹 + 코어 플레어 + 충격파 링).
 */
function magicBallImpact(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  // Anchor at enemy torso height (matching Magic Ball flight height ~50px), slightly forward in 3D so cluster pops cleanly
  root.position.set(ev.x, ctx.is3D ? 50 : -(ev.y - 50), ctx.is3D ? 10 : 0);
  const duration = 0.86;
  // Subtle deterministic orientation offset so every hit looks intentionally sculpted
  const rotBias = (hashSeed(ev.x, ev.y) - 0.5) * 0.45;

  // L1: Compact soft dark-violet backing to anchor the hit & lift starlight contrast
  const backing = makeBillboard(
    root,
    98,
    BACKING_FS,
    { uColor: colUniform(MAGE_COLORS.darkBacking) },
    { additive: false, order: 1, viewZ: -8 },
  );

  // L2: 3 compact, soft blurry-edged purple mist puffs (richer violet tone, zero hard outline)
  const cloudSpecs = [
    { ang: 0.0, dist: 0, size: 74, tint: MAGE_COLORS.orchid, seed: 0.13, delay: 0.0, zOff: 2 },
    { ang: 0.85, dist: 11, size: 56, tint: MAGE_COLORS.lavender, seed: 0.41, delay: 0.015, zOff: 3 },
    { ang: 3.95, dist: 11, size: 58, tint: MAGE_COLORS.amethyst, seed: 0.73, delay: 0.01, zOff: 2 },
  ];
  const clouds = cloudSpecs.map((c) => {
    const a = c.ang + rotBias;
    return {
      ...c,
      tx: Math.cos(a) * c.dist,
      ty: Math.sin(a) * c.dist * 0.85 + 4,
      tz: ctx.is3D ? c.zOff : 0,
      mesh: makeBillboard(
        root,
        c.size,
        STAR_CLOUD_FS,
        {
          uErode: { value: 0.0 },
          uSeed: { value: c.seed },
          uDeep: colUniform(MAGE_COLORS.deepPlum),
          uMid: colUniform(MAGE_COLORS.amethyst),
          uTint: colUniform(c.tint),
        },
        { additive: true, order: 2, viewZ: c.zOff },
      ),
    };
  });

  // L3: Crisp impact flash + hero sharp 4-point cross-star flare at center
  const heroStar = makeStarParticle(root, 68, MAGE_COLORS.white, 0.0, { order: 8, viewZ: 14 });
  const subHeroStar = makeStarParticle(root, 44, MAGE_COLORS.warmYellow, 1.2, { order: 7, viewZ: 13, rot: Math.PI / 4 });

  // L4: Compact amethyst-lavender shockwave pulse
  const shockRing = makeBillboard(
    root,
    88,
    MAGIC_RING_FS,
    {
      uRadius: { value: 0.16 },
      uWidth: { value: 0.08 },
      uColor: colUniform(MAGE_COLORS.amethyst),
      uCore: colUniform(MAGE_COLORS.lavender),
    },
    { additive: true, order: 4, viewZ: 6 },
  );

  // L5: Clean, eye-friendly cross-star-only cluster:
  // - 5 LARGE (~2x size) sharp 4-point cross-stars gathered stationary in the center, twinkling in place for cozy density
  // - 10 crisp outer cross-stars gently blooming around the center (zero clutter, zero square particles!)
  const starSpecs: Array<{
    ang: number;
    r0: number;
    r1: number;
    lift: number;
    size: number;
    color: number;
    phase: number;
    delay: number;
    zOff: number;
  }> = [
    // Center Dense Cluster (5 large ~2x cross-stars gathered in place, NOT flying outward)
    { ang: 0.00, r0: 0, r1: 3, lift: 2, size: 52.0, color: SPARKLE_PALETTE[0], phase: 0.0, delay: 0.00, zOff: 13 },
    { ang: 0.52, r0: 13, r1: 16, lift: 5, size: 44.0, color: SPARKLE_PALETTE[2], phase: 1.5, delay: 0.02, zOff: 12 },
    { ang: 2.15, r0: 14, r1: 17, lift: 6, size: 42.0, color: SPARKLE_PALETTE[1], phase: 2.9, delay: 0.03, zOff: 11 },
    { ang: 3.72, r0: 13, r1: 16, lift: 2, size: 40.0, color: SPARKLE_PALETTE[3], phase: 4.2, delay: 0.02, zOff: 12 },
    { ang: 5.20, r0: 12, r1: 15, lift: 3, size: 43.0, color: SPARKLE_PALETTE[0], phase: 5.4, delay: 0.04, zOff: 11 },
    // Outer Clean Bloom (10 crisp 4-color cross-stars in a tighter, focused radius around the center cluster)
    { ang: 0.20, r0: 11, r1: 42, lift: 8, size: 24.0, color: SPARKLE_PALETTE[1], phase: 0.6, delay: 0.01, zOff: 10 },
    { ang: 0.92, r0: 10, r1: 38, lift: 12, size: 21.0, color: SPARKLE_PALETTE[3], phase: 1.8, delay: 0.02, zOff: 9 },
    { ang: 1.62, r0: 11, r1: 43, lift: 11, size: 23.0, color: SPARKLE_PALETTE[0], phase: 2.7, delay: 0.01, zOff: 10 },
    { ang: 2.38, r0: 10, r1: 37, lift: 8, size: 20.0, color: SPARKLE_PALETTE[2], phase: 3.6, delay: 0.03, zOff: 9 },
    { ang: 3.05, r0: 11, r1: 40, lift: 5, size: 22.0, color: SPARKLE_PALETTE[3], phase: 4.5, delay: 0.02, zOff: 10 },
    { ang: 3.68, r0: 10, r1: 36, lift: 2, size: 19.5, color: SPARKLE_PALETTE[1], phase: 5.1, delay: 0.02, zOff: 8 },
    { ang: 4.35, r0: 11, r1: 39, lift: 3, size: 21.5, color: SPARKLE_PALETTE[0], phase: 0.9, delay: 0.01, zOff: 10 },
    { ang: 4.98, r0: 10, r1: 38, lift: 5, size: 20.5, color: SPARKLE_PALETTE[2], phase: 2.2, delay: 0.03, zOff: 9 },
    { ang: 5.62, r0: 11, r1: 41, lift: 7, size: 22.5, color: SPARKLE_PALETTE[3], phase: 3.4, delay: 0.02, zOff: 10 },
    { ang: 1.28, r0: 8, r1: 30, lift: 13, size: 17.0, color: SPARKLE_PALETTE[2], phase: 4.8, delay: 0.04, zOff: 11 },
  ];

  const stars = starSpecs.map((s) => {
    const a = s.ang + rotBias;
    return {
      ...s,
      ca: Math.cos(a),
      sa: Math.sin(a),
      mesh: makeStarParticle(root, s.size, s.color, s.phase, { order: 6, viewZ: s.zOff }),
    };
  });

  return {
    root,
    duration,
    update(t) {
      const u = clamp(t / duration, 0, 1);

      // L1 Dark Backing swells smoothly and dissolves with the sculpted violet aura
      const backPop = 0.45 + 0.72 * (1 - Math.exp(-6.5 * u));
      backing.scale.setScalar(backPop);
      backing.material.uniforms.uOpacity.value = 0.76 * clamp(u / 0.08, 0, 1) * fadeOut(t, 0.28, duration);

      // L2 Billowing stardust clouds: fast swell -> lingering puffy billow -> luminous erosion
      for (const c of clouds) {
        const lt = Math.max(0, t - c.delay);
        const lu = clamp(lt / (duration - c.delay), 0, 1);
        const swell = 1 - Math.exp(-6.2 * lu);
        c.mesh.position.set(c.tx * swell, c.ty * swell + lu * 10, c.tz);
        const sc = (0.38 + 0.88 * swell) * (1 + lu * 0.14);
        c.mesh.scale.setScalar(sc);
        c.mesh.material.uniforms.uTime.value = t;
        // Start eroding cleanly after peak fullness
        c.mesh.material.uniforms.uErode.value = 0.06 + Math.max(0, lu - 0.28) / 0.72 * 0.88;
        c.mesh.material.uniforms.uOpacity.value = clamp(lu / 0.08, 0, 1) * (1 - lu ** 2.2);
      }

      // L3 Impact center star-burst flare (snappy 0..0.22s pop)
      const heroU = clamp(t / 0.22, 0, 1);
      const heroScale = heroU < 0.3 ? 0.35 + (heroU / 0.3) * 0.9 : 1.25 - ((heroU - 0.3) / 0.7) * 0.55;
      heroStar.scale.setScalar(heroScale);
      heroStar.material.uniforms.uTime.value = t;
      heroStar.material.uniforms.uOpacity.value = fadeOut(t, 0.04, 0.22);

      const subFade = fadeOut(t, 0.02, 0.19);
      subHeroStar.scale.setScalar(0.5 + (1 - subFade) * 0.7);
      subHeroStar.material.uniforms.uTime.value = t;
      subHeroStar.material.uniforms.uOpacity.value = subFade * 0.85;

      // L4 Compact shimmering shockwave ring (0..0.34s)
      const ringU = clamp(t / 0.34, 0, 1);
      shockRing.material.uniforms.uTime.value = t;
      shockRing.material.uniforms.uRadius.value = 0.18 + 0.70 * easeOutCubic(ringU);
      shockRing.material.uniforms.uWidth.value = 0.12 * (1 - ringU * 0.55);
      shockRing.material.uniforms.uOpacity.value = (1 - ringU) ** 1.35 * 0.88;

      // L5 Curated billowing star-cluster particles
      for (const s of stars) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / (duration - s.delay), 0, 1);
        const drag = 1 - Math.exp(-5.0 * lu);
        const dist = s.r0 + (s.r1 - s.r0) * drag;
        s.mesh.position.set(s.ca * dist, s.sa * dist * 0.9 + s.lift * lu, ctx.is3D ? (s.zOff - 8) * drag : 0);
        const appear = clamp(lu / 0.12, 0, 1);
        const shrink = 1 - Math.max(0, lu - 0.58) / 0.42 * 0.48;
        s.mesh.scale.setScalar(appear * shrink);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = appear * (1 - lu ** 1.8);
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------- 4. 시약 투척 (Q 스킬)

interface PotionPalette {
  dark: number;
  deep: number;
  mid: number;
  bright: number;
  core: number;
  liquidHex: string;
  liquidDark: string;
  liquidLight: string;
  sparkles: readonly [number, number, number, number];
}

/** 3 potion color families referencing the Magic Ball palette (violet, sky blue, warm yellow). */
const POTION_PALETTES: readonly PotionPalette[] = [
  {
    // 0: Violet (보라)
    dark: 0x16052b,
    deep: 0x581cb8,
    mid: 0xa855f7,
    bright: 0xe2beff,
    core: 0xfbf2ff,
    liquidHex: '#a855f7',
    liquidDark: '#5b21b6',
    liquidLight: '#f3d8ff',
    sparkles: [0xffffff, 0xc084fc, 0xe9b8ff, 0xffd54f],
  },
  {
    // 1: Sky Blue (하늘색)
    dark: 0x061b33,
    deep: 0x0369a1,
    mid: 0x38bdf8,
    bright: 0xbae6fd,
    core: 0xf0f9ff,
    liquidHex: '#38bdf8',
    liquidDark: '#0369a1',
    liquidLight: '#e0f2fe',
    sparkles: [0xffffff, 0x38bdf8, 0xbae6fd, 0xffd54f],
  },
  {
    // 2: Warm Yellow (노랑)
    dark: 0x2b1804,
    deep: 0xb45309,
    mid: 0xfbbf24,
    bright: 0xfef08a,
    core: 0xfffbeb,
    liquidHex: '#fbbf24',
    liquidDark: '#b45309',
    liquidLight: '#fef9c3',
    sparkles: [0xffffff, 0xffd54f, 0xfef08a, 0xc084fc],
  },
];

function potionPalette(variant: number | undefined): PotionPalette {
  const idx = ((Math.floor(variant ?? 0) % POTION_PALETTES.length) + POTION_PALETTES.length) % POTION_PALETTES.length;
  return POTION_PALETTES[idx];
}

const potionTextureCache = new Map<number, THREE.CanvasTexture>();

/** Draws a crisp 2D round potion flask sprite for the given color variant (cached once per color). */
function getPotionBottleTexture(variant: number): THREE.CanvasTexture {
  const idx = ((Math.floor(variant) % POTION_PALETTES.length) + POTION_PALETTES.length) % POTION_PALETTES.length;
  const cached = potionTextureCache.get(idx);
  if (cached) return cached;

  const pal = POTION_PALETTES[idx];
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = 32;
  const cy = 39;
  const r = 16;

  // Soft colored aura behind flask
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
  aura.addColorStop(0, pal.liquidLight);
  aura.addColorStop(0.55, pal.liquidHex + '55');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, TAU);
  ctx.fill();

  // Cork stopper
  ctx.fillStyle = '#181124';
  ctx.beginPath();
  ctx.roundRect(cx - 6, 7, 12, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#c48a52';
  ctx.beginPath();
  ctx.roundRect(cx - 4.5, 8.5, 9, 7.5, 2);
  ctx.fill();
  ctx.fillStyle = '#e6b885';
  ctx.fillRect(cx - 3, 9.5, 3, 5.5);

  // Outer ink silhouette of flask neck + round belly
  ctx.fillStyle = '#181124';
  ctx.beginPath();
  ctx.roundRect(cx - 7.5, 14, 15, 5, 2.5);
  ctx.roundRect(cx - 5.5, 17, 11, 9, 2);
  ctx.arc(cx, cy, r + 2.2, 0, TAU);
  ctx.fill();

  // Translucent glass interior base
  ctx.fillStyle = '#252942';
  ctx.beginPath();
  ctx.roundRect(cx - 3.5, 17.5, 7, 9, 1.5);
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();

  // Glowing potion liquid clipped inside the round belly
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.8, 0, TAU);
  ctx.clip();

  const liqGrad = ctx.createLinearGradient(cx, cy - 6, cx, cy + r);
  liqGrad.addColorStop(0, pal.liquidLight);
  liqGrad.addColorStop(0.32, pal.liquidHex);
  liqGrad.addColorStop(1, pal.liquidDark);
  ctx.fillStyle = liqGrad;
  ctx.fillRect(cx - r, cy - 5.5, r * 2, r * 2);

  // Liquid meniscus surface highlight
  ctx.fillStyle = pal.liquidLight;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 5.2, r - 2.2, 3.2, 0, 0, TAU);
  ctx.fill();

  // Bright core glow & tiny bubbles inside liquid
  const innerGlow = ctx.createRadialGradient(cx - 2, cy + 4, 1, cx, cy + 4, 11);
  innerGlow.addColorStop(0, 'rgba(255,255,255,0.62)');
  innerGlow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 11, 0, TAU);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + 4.5, cy + 3, 2.2, 0, TAU);
  ctx.arc(cx - 3.5, cy + 7.5, 1.6, 0, TAU);
  ctx.arc(cx + 1.5, cy - 0.5, 1.2, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Glass lip & curved glossy specular reflection
  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.roundRect(cx - 5.8, 15.2, 11.6, 2.6, 1.3);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3.5, Math.PI * 1.08, Math.PI * 1.44);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 8.5, cy + 4.5, 1.6, 0, TAU);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  potionTextureCache.set(idx, tex);
  return tex;
}

/** 2D textured billboard shader for the flying potion flask (always faces camera, spins via uRot). */
const POTION_SPRITE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  void main() {
    vec2 uv01 = vUv * 0.5 + 0.5;
    if (uv01.x < 0.0 || uv01.x > 1.0 || uv01.y < 0.0 || uv01.y > 1.0) discard;
    vec4 tex = texture2D(uMap, uv01);
    if (tex.a < 0.01) discard;
    vec3 col = tex.rgb + uTint * 0.14 * tex.a;
    gl_FragColor = vec4(col, tex.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** Soft elliptical ground shadow under the lobbed flask to convey 3D arc elevation. */
const POTION_SHADOW_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.25, 1.0, r)) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(0.03, 0.02, 0.08, a);
    #include <colorspace_fragment>
  }
`;

/** Standard plane VS exposing centered -1..1 vUv for floor/3D meshes. */
const PLANE_UV_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Volumetric billowing lab-explosion smoke puff shader (guide 42: 4-tone ramp + soft FBM alpha erosion).
 * Zero hard/white shell outlines; shaded top-bright / bottom-deep with subtle inner sparkling glow.
 */
const ALCHEMY_SMOKE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uFlash;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Multi-lobe billowing silhouette with smooth soft falloff (never a hard outline)
    vec2 p = vUv * 2.25 + vec2(uSeed * 9.7, uSeed * 5.3);
    float n1 = fbm(p - vec2(0.0, uTime * 0.95));
    float n2 = fbm(p * 2.05 + vec2(uTime * 0.5, -uTime * 0.7));
    float radial = exp(-r * r * 2.35) * (1.0 - smoothstep(0.58, 1.0, r));
    float density = radial * (0.58 + 0.56 * n1) * (0.76 + 0.36 * n2);

    // Alpha erosion dissolve as smoke dissipates
    float thresh = uErode * 0.78;
    float smokeMask = smoothstep(thresh, thresh + 0.34, density);
    if (smokeMask < 0.005) discard;

    // Volumetric top-lit cloud shading (bright pastel crest, saturated body, deep under-belly)
    float lit = clamp(vUv.y * 0.42 + 0.52 + (n1 - 0.5) * 0.46 + (1.0 - r) * 0.22, 0.0, 1.0);
    vec3 col = mix(uDeep, uMid, smoothstep(0.14, 0.60, lit));
    col = mix(col, uBright, smoothstep(0.54, 0.95, lit));

    // Luminous reaction shimmer inside the billowing cloud + initial flash boost
    float glowCore = exp(-r * r * 4.5) * (0.35 + 0.65 * n2);
    col = mix(col, uCore, clamp(glowCore * (0.35 + uFlash * 0.65), 0.0, 0.92));

    float alpha = clamp(smokeMask * 0.86, 0.0, 0.94) * uOpacity;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * Guide 42 §8-③: Open-ended tapered 3D eruption cone geometry (UV flow V = 0..1 upward, vertex alpha 0 at caps).
 */
function createEruptionConeGeo(rBottom: number, rTop: number, height: number, radialSegs = 20, heightSegs = 6): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const alphas: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    // Slight concave flare outward as the vapor erupts upward
    const radius = rBottom + (rTop - rBottom) * Math.pow(v, 0.85);
    const y = v * height;
    const vAlpha = Math.sin(v * Math.PI);
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const a = u * TAU;
      positions.push(Math.cos(a) * radius, y, Math.sin(a) * radius);
      uvs.push(u, v);
      alphas.push(vAlpha);
    }
  }
  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aVertexAlpha', new THREE.Float32BufferAttribute(alphas, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const ERUPTION_CONE_VS = /* glsl */ `
  attribute float aVertexAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vAlpha = aVertexAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ERUPTION_CONE_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vAlpha;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${GLSL_NOISE}

  void main() {
    // Seamless wrap around cylinder using cos/sin of U
    float ang = vUv.x * 6.2831853;
    vec2 flow = vec2(cos(ang) * 1.8, sin(ang) * 1.8) + vec2(0.0, vUv.y * 3.2 - uTime * 5.2);
    float n1 = fbm(flow);
    float n2 = fbm(flow * 2.1 + vec2(2.4, -uTime * 3.6));
    float streak = smoothstep(uErode, uErode + 0.36, n1 * 0.72 + n2 * 0.42);
    float a = streak * vAlpha * uOpacity;
    if (a < 0.005) discard;
    vec3 col = mix(uMid, uBright, clamp(n2 + (1.0 - vUv.y) * 0.35, 0.0, 1.0));
    col = mix(col, uCore, clamp(pow(1.0 - vUv.y, 2.0) * 0.75 + streak * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/**
 * Organic spilled-potion puddle shader:
 * - Irregular splattered liquid boundary + 5 satellite splash droplets outside the main puddle
 * - Meniscus surface-tension highlight rim, caustic swirl, popping alchemical bubbles
 * - Snappy splash-out expansion (`uExpand`) and noise-based drying erosion (`uDry`)
 */
const POTION_PUDDLE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uExpand;
  uniform float uDry;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uDark;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  ${GLSL_NOISE}

  void main() {
    float expand = max(0.05, uExpand);
    vec2 q = vUv / expand;
    float r = length(q);
    if (r > 1.05) discard;

    float ang = atan(q.y, q.x);
    float nShape = fbm(q * 2.2 + vec2(uSeed * 6.1, uSeed * 3.7));
    float nFlow = fbm(q * 3.4 + vec2(uTime * 0.38, -uTime * 0.31) + uSeed * 2.0);
    float nCaustic = fbm(q * 5.6 - vec2(uTime * 0.55, uTime * 0.42));

    // Organic splattered puddle contour (matches gameplay circle ~0.82 radius inside 2.3x quad)
    float puddleEdge = 0.77
      + 0.068 * sin(ang * 3.0 + uSeed * 6.28)
      + 0.044 * cos(ang * 5.0 - uSeed * 4.1)
      + 0.026 * sin(ang * 8.0 + uSeed * 2.7)
      + (nShape - 0.5) * 0.11;

    float field = puddleEdge - r;
    // Crisp liquid boundary + dry-out erosion (no dark outline, no satellite dots)
    float dryCut = uDry * (0.55 + 0.55 * nShape);
    float mask = smoothstep(dryCut - 0.008, dryCut + 0.018, field);
    if (mask < 0.005) discard;

    // Brighten smoothly toward the outer edge, blending softly with the interior liquid
    float outerBright = smoothstep(0.18, 0.78, r) * (1.0 - smoothstep(0.84, 1.0, r) * 0.25);
    float softRim = smoothstep(dryCut + 0.16, dryCut + 0.02, field) * mask;
    float ripple = 0.5 + 0.5 * sin(r * 18.0 - uTime * 3.8 + nFlow * 3.2);
    float caustic = smoothstep(0.50, 0.82, nCaustic * 0.72 + ripple * 0.35) * (1.0 - smoothstep(0.68, 0.90, r));

    // Delicate thin-line simmering surface bubbles (3 deterministic cycling rings)
    float bubbles = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float cyc = fract(uTime * (0.68 + fi * 0.16) + fi * 0.37 + uSeed);
      vec2 bc = vec2(
        cos(fi * 2.1 + uSeed * 5.0 + floor(uTime * (0.68 + fi * 0.16) + fi * 0.37) * 1.7),
        sin(fi * 2.1 + uSeed * 5.0 + floor(uTime * (0.68 + fi * 0.16) + fi * 0.37) * 2.3)
      ) * (0.18 + 0.34 * fract(fi * 0.618 + uSeed));
      float bd = abs(length(q - bc) - (0.018 + cyc * 0.068));
      bubbles += exp(-pow(bd / 0.0042, 2.0)) * sin(cyc * 3.14159) * (1.0 - cyc * 0.4);
    }

    vec3 col = mix(uDeep, uMid, clamp(0.38 + nFlow * 0.48 + outerBright * 0.35, 0.0, 1.0));
    col = mix(col, uBright, clamp(caustic * 0.48 + outerBright * 0.52 + softRim * 0.38, 0.0, 1.0));
    col = mix(col, uCore, clamp(softRim * 0.24 + bubbles * 0.72, 0.0, 1.0));

    float alpha = mask * (0.68 + (1.0 - outerBright) * 0.12) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
    #include <colorspace_fragment>
  }
`;

/**
 * 마법사 Q — 시약 투척: 2D 물약병 포물선 비행 이펙트.
 * - 캐시된 2D 플라스크 스프라이트가 회전하며 포물선을 그리고, 바닥 그림자 + 색 반짝이 트레일이 동행.
 */
function magePotionLob(ev: Extract<SkillVfxEvent, { kind: 'lob' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = Math.max(0.14, ev.flightSec);
  const pal = potionPalette(ev.variant);
  const dx = ev.toX - ev.x;
  const dy = ev.toY - ev.y;
  const spinDir = dx >= 0 ? -1 : 1;
  const startH = 54;
  const endH = 8;

  // Ground shadow tracking the horizontal landing path (strong 3D arc readability)
  const shadowGeo = new THREE.PlaneGeometry(34, ctx.is3D ? 34 : 20);
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0.45 } },
    vertexShader: PLANE_UV_VS,
    fragmentShader: POTION_SHADOW_FS,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  if (ctx.is3D) shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  shadow.frustumCulled = false;
  root.add(shadow);

  // 2D rotating potion bottle billboard
  const bottleTex = getPotionBottleTexture(ev.variant ?? 0);
  const bottle = makeBillboard(
    root,
    38,
    POTION_SPRITE_FS,
    { uMap: { value: bottleTex }, uTint: colUniform(pal.bright) },
    { additive: false, order: 5, viewZ: 4 },
  );

  // Subtle colored halo behind the flying bottle so it reads clearly against dark & bright backgrounds
  const bottleGlow = makeBillboard(
    root,
    46,
    BACKING_FS,
    { uColor: colUniform(pal.mid) },
    { additive: true, order: 4, viewZ: -2 },
  );

  // 5 delicate trail sparkles trailing along the parabolic curve
  const trail = Array.from({ length: 5 }, (_, i) => ({
    lag: 0.04 + i * 0.032,
    yJitter: ((i % 2 === 0 ? 1 : -1) * (4 + i * 1.4)),
    size: 13 - i * 1.3,
    mesh: makeStarParticle(root, 13 - i * 1.3, pal.sparkles[i % pal.sparkles.length], i * 1.35, { order: 6, viewZ: 5 }),
  }));

  /** Nonlinear arc time: fast launch & drop, gentler hang-time near the apex (u ≈ 0.5). */
  const arcTime = (u: number) => {
    const cu = clamp(u, 0, 1);
    return clamp(cu + 0.095 * Math.sin(cu * TAU), 0, 1);
  };

  const posAt = (u: number) => {
    const cu = arcTime(u);
    const lx = dx * cu;
    const h = startH * (1 - cu) + endH * cu + 4 * ev.arcHeight * cu * (1 - cu);
    if (ctx.is3D) {
      return { x: lx, y: h, z: dy * cu * 1.35 };
    }
    return { x: lx, y: -dy * cu + h, z: 0 };
  };

  return {
    root,
    duration,
    update(t) {
      const u = clamp(t / duration, 0, 1);
      const cu = arcTime(u);
      const p = posAt(u);

      // Snappy throw pop at launch
      const pop = u < 0.14 ? 0.65 + (u / 0.14) * 0.42 : 1.07 - Math.min(1, (u - 0.14) / 0.18) * 0.07;
      bottle.position.set(p.x, p.y, p.z);
      bottle.scale.setScalar(pop);
      bottle.material.uniforms.uRot.value = spinDir * (0.25 + cu * TAU * 1.55);
      bottle.material.uniforms.uOpacity.value = 1;

      bottleGlow.position.set(p.x, p.y, p.z);
      bottleGlow.scale.setScalar(pop * (0.85 + 0.15 * Math.sin(t * 22)));
      bottleGlow.material.uniforms.uOpacity.value = 0.34;

      // Shadow slides along floor directly beneath the bottle
      const arcNorm = 4 * cu * (1 - cu);
      if (ctx.is3D) shadow.position.set(dx * cu, 1.5, dy * cu * 1.35);
      else shadow.position.set(dx * cu, -dy * cu, 0);
      shadow.scale.setScalar(1.05 - arcNorm * 0.42);
      shadowMat.uniforms.uOpacity.value = 0.46 - arcNorm * 0.22;

      for (const s of trail) {
        const tu = u - s.lag;
        if (tu <= 0) {
          s.mesh.visible = false;
          continue;
        }
        s.mesh.visible = true;
        const tp = posAt(tu);
        s.mesh.position.set(tp.x, tp.y + s.yJitter * (1 - tu * 0.5), tp.z);
        const fade = Math.sin(clamp(tu / Math.max(0.01, u), 0, 1) * Math.PI);
        s.mesh.scale.setScalar(0.55 + 0.5 * fade);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = 0.85 * fade;
      }
    },
  };
}

/**
 * 마법사 Q — 시약 투척 착탄 폭발:
 * 42번 가이드 5레이어 적층(L1 다크배킹 → L2 12개 입체 볼류메트릭 뭉게연기 → L3 3D 분출 원뿔+코어 섬광
 * → L4 바닥 충격파 링 → L5 매직 볼 스타일 십자별 18개 + 유리 파편 8개).
 */
function magePotionImpact(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = 1.45;
  const radius = ev.radius ?? 110;
  const pal = potionPalette(ev.variant);
  const seedRot = (hashSeed(ev.x, ev.y) - 0.5) * 0.7;

  // L1: Dark backing behind the smoke column so sparkles & smoke pop cleanly on bright maps
  const backing = makeBillboard(
    root,
    radius * 1.9,
    BACKING_FS,
    { uColor: colUniform(pal.dark) },
    { additive: false, order: 1, viewZ: -12 },
  );
  backing.position.set(0, 44, 0);

  // L4: Snappy ground shockwave ring marking the exact medium AoE footprint
  const ringPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.15, ctx.is3D ? radius * 2.15 : radius * 2.15 * (1 / 1.35)),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uRadius: { value: 0.14 },
        uWidth: { value: 0.12 },
        uOpacity: { value: 0.95 },
        uColor: colUniform(pal.mid),
        uCore: colUniform(pal.core),
      },
      vertexShader: PLANE_UV_VS,
      fragmentShader: MAGIC_RING_FS,
    }),
  );
  if (ctx.is3D) {
    ringPlane.rotation.x = -Math.PI / 2;
    ringPlane.position.y = 3.5;
  }
  ringPlane.renderOrder = 2;
  ringPlane.frustumCulled = false;
  root.add(ringPlane);

  // L3a: Guide 42 §8-③ 3D tapered eruption cone shooting upward at impact (0..0.28s)
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uErode: { value: 0.12 },
      uOpacity: { value: 0.9 },
      uMid: colUniform(pal.mid),
      uBright: colUniform(pal.bright),
      uCore: colUniform(pal.core),
    },
    vertexShader: ERUPTION_CONE_VS,
    fragmentShader: ERUPTION_CONE_FS,
  });
  const cone = new THREE.Mesh(createEruptionConeGeo(radius * 0.36, radius * 0.82, 132, 20, 6), coneMat);
  cone.position.y = 2;
  cone.renderOrder = 4;
  cone.frustumCulled = false;
  root.add(cone);

  // L2: 12 sculpted 3D volumetric billowing lab-explosion smoke puffs
  // (5 base ring + 4 mid rising column + 3 billowing mushroom crown)
  const smokeSpecs: Array<{
    ang: number;
    r0: number;
    r1: number;
    y0: number;
    y1: number;
    size: number;
    delay: number;
    seed: number;
    order: number;
    viewZ: number;
  }> = [
    // Base ring spreading quickly across medium width
    { ang: 0.25, r0: 14, r1: radius * 0.62, y0: 14, y1: 40, size: 78, delay: 0.0, seed: 0.11, order: 3, viewZ: 2 },
    { ang: 1.50, r0: 14, r1: radius * 0.58, y0: 16, y1: 44, size: 74, delay: 0.01, seed: 0.23, order: 3, viewZ: 1 },
    { ang: 2.75, r0: 14, r1: radius * 0.64, y0: 14, y1: 38, size: 80, delay: 0.0, seed: 0.37, order: 3, viewZ: 2 },
    { ang: 4.02, r0: 14, r1: radius * 0.60, y0: 15, y1: 42, size: 76, delay: 0.015, seed: 0.49, order: 3, viewZ: 3 },
    { ang: 5.28, r0: 14, r1: radius * 0.56, y0: 16, y1: 40, size: 72, delay: 0.01, seed: 0.61, order: 3, viewZ: 3 },
    // Mid billowing column
    { ang: 0.78, r0: 8, r1: radius * 0.38, y0: 26, y1: 76, size: 84, delay: 0.02, seed: 0.73, order: 4, viewZ: 4 },
    { ang: 2.35, r0: 8, r1: radius * 0.36, y0: 28, y1: 82, size: 86, delay: 0.015, seed: 0.84, order: 4, viewZ: 4 },
    { ang: 3.92, r0: 8, r1: radius * 0.39, y0: 24, y1: 74, size: 82, delay: 0.025, seed: 0.92, order: 4, viewZ: 5 },
    { ang: 5.48, r0: 8, r1: radius * 0.34, y0: 28, y1: 80, size: 84, delay: 0.02, seed: 0.19, order: 4, viewZ: 5 },
    // Upper erupting lab-explosion crown
    { ang: 0.00, r0: 2, r1: 12, y0: 40, y1: 126, size: 96, delay: 0.02, seed: 0.55, order: 5, viewZ: 6 },
    { ang: 1.95, r0: 6, r1: 30, y0: 36, y1: 112, size: 82, delay: 0.035, seed: 0.67, order: 5, viewZ: 6 },
    { ang: 4.35, r0: 6, r1: 28, y0: 38, y1: 108, size: 80, delay: 0.035, seed: 0.31, order: 5, viewZ: 6 },
  ];

  const smokes = smokeSpecs.map((s) => {
    const a = s.ang + seedRot;
    return {
      ...s,
      ca: Math.cos(a),
      sa: Math.sin(a),
      mesh: makeBillboard(
        root,
        s.size,
        ALCHEMY_SMOKE_FS,
        {
          uErode: { value: 0 },
          uSeed: { value: s.seed },
          uFlash: { value: 1 },
          uDeep: colUniform(pal.deep),
          uMid: colUniform(pal.mid),
          uBright: colUniform(pal.bright),
          uCore: colUniform(pal.core),
        },
        { additive: false, order: s.order, viewZ: s.viewZ },
      ),
    };
  });

  // L3b: Instant shatter flash hero cross-stars right at impact center
  const heroStar = makeStarParticle(root, 102, pal.core, 0.0, { order: 9, viewZ: 16 });
  heroStar.position.set(0, 34, 0);
  const subHeroStar = makeStarParticle(root, 68, pal.sparkles[1], 1.1, { order: 8, viewZ: 15, rot: Math.PI / 4 });
  subHeroStar.position.set(0, 34, 0);

  // L5a: 18 Magic-Ball-style sharp 4-point cross-stars sparkling throughout the billowing smoke
  // (5 large stationary-ish core sparkles + 13 rising/expanding sparkles)
  const starSpecs: Array<{
    ang: number;
    r0: number;
    r1: number;
    y0: number;
    y1: number;
    size: number;
    color: number;
    phase: number;
    delay: number;
  }> = [
    // 5 large hero sparkles nestled inside the billowing smoke
    { ang: 0.1, r0: 6, r1: 14, y0: 42, y1: 68, size: 46, color: pal.sparkles[0], phase: 0.2, delay: 0.01 },
    { ang: 1.4, r0: 20, r1: 30, y0: 54, y1: 86, size: 40, color: pal.sparkles[1], phase: 1.4, delay: 0.03 },
    { ang: 2.7, r0: 22, r1: 34, y0: 36, y1: 66, size: 38, color: pal.sparkles[2], phase: 2.6, delay: 0.02 },
    { ang: 4.1, r0: 18, r1: 28, y0: 62, y1: 98, size: 42, color: pal.sparkles[3], phase: 3.9, delay: 0.04 },
    { ang: 5.3, r0: 24, r1: 34, y0: 44, y1: 78, size: 36, color: pal.sparkles[0], phase: 5.1, delay: 0.03 },
    // 13 billowing outer & rising cross-stars
    { ang: 0.30, r0: 22, r1: radius * 0.88, y0: 20, y1: 66, size: 25, color: pal.sparkles[1], phase: 0.5, delay: 0.01 },
    { ang: 0.88, r0: 20, r1: radius * 0.76, y0: 28, y1: 94, size: 22, color: pal.sparkles[0], phase: 1.7, delay: 0.02 },
    { ang: 1.42, r0: 18, r1: radius * 0.68, y0: 40, y1: 128, size: 26, color: pal.sparkles[2], phase: 2.4, delay: 0.03 },
    { ang: 2.02, r0: 22, r1: radius * 0.84, y0: 22, y1: 74, size: 21, color: pal.sparkles[3], phase: 3.2, delay: 0.01 },
    { ang: 2.58, r0: 18, r1: radius * 0.72, y0: 34, y1: 112, size: 24, color: pal.sparkles[0], phase: 4.1, delay: 0.04 },
    { ang: 3.16, r0: 24, r1: radius * 0.90, y0: 18, y1: 58, size: 23, color: pal.sparkles[1], phase: 4.8, delay: 0.02 },
    { ang: 3.74, r0: 18, r1: radius * 0.74, y0: 36, y1: 108, size: 20, color: pal.sparkles[2], phase: 5.5, delay: 0.03 },
    { ang: 4.30, r0: 22, r1: radius * 0.82, y0: 24, y1: 80, size: 25, color: pal.sparkles[0], phase: 0.9, delay: 0.01 },
    { ang: 4.88, r0: 16, r1: radius * 0.62, y0: 46, y1: 138, size: 22, color: pal.sparkles[3], phase: 1.9, delay: 0.05 },
    { ang: 5.44, r0: 22, r1: radius * 0.86, y0: 20, y1: 64, size: 24, color: pal.sparkles[1], phase: 2.9, delay: 0.02 },
    { ang: 5.96, r0: 16, r1: radius * 0.56, y0: 48, y1: 132, size: 19, color: pal.sparkles[2], phase: 3.7, delay: 0.05 },
    { ang: 1.12, r0: 12, r1: radius * 0.42, y0: 56, y1: 146, size: 21, color: pal.sparkles[0], phase: 4.6, delay: 0.06 },
    { ang: 3.45, r0: 14, r1: radius * 0.46, y0: 52, y1: 142, size: 18, color: pal.sparkles[3], phase: 5.8, delay: 0.06 },
  ];

  const stars = starSpecs.map((s) => {
    const a = s.ang + seedRot;
    return {
      ...s,
      ca: Math.cos(a),
      sa: Math.sin(a),
      mesh: makeStarParticle(root, s.size, s.color, s.phase, { order: 7, viewZ: 11 }),
    };
  });

  // L5b: 8 flying glass & potion-droplet shards arcing outward with gravity (physical flask shatter feel)
  const shardGeo = new THREE.BufferGeometry();
  shardGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 6.5, 0, 3.2, 0, 0, 0, -5.5, 0, -3.2, 0, 0], 3),
  );
  shardGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const shards = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + seedRot + 0.3;
    const isGlass = i % 2 === 0;
    const mat = new THREE.MeshBasicMaterial({
      color: isGlass ? pal.core : pal.bright,
      transparent: true,
      opacity: 0.95,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(shardGeo, mat);
    m.renderOrder = 8;
    m.frustumCulled = false;
    root.add(m);
    const spd = radius * (0.72 + (i % 3) * 0.18);
    return {
      m,
      vx: Math.cos(a) * spd,
      vz: Math.sin(a) * spd,
      vy0: 145 + (i % 3) * 42,
      spin: (i % 2 === 0 ? 1 : -1) * (10 + i * 1.6),
    };
  });

  return {
    root,
    duration,
    update(t) {
      const u = clamp(t / duration, 0, 1);

      // L1: Dark backing pops immediately and fades with smoke
      const backPop = 0.35 + 0.78 * (1 - Math.exp(-12 * u));
      backing.scale.setScalar(backPop);
      backing.material.uniforms.uOpacity.value = 0.62 * clamp(u / 0.05, 0, 1) * fadeOut(t, 0.32, duration);

      // L4: Instant ground shockwave ring (0..0.28s)
      const ringU = clamp(t / 0.28, 0, 1);
      ringPlane.material.uniforms.uTime.value = t;
      ringPlane.material.uniforms.uRadius.value = 0.16 + 0.78 * easeOutCubic(ringU);
      ringPlane.material.uniforms.uWidth.value = 0.12 * (1 - ringU * 0.55);
      ringPlane.material.uniforms.uOpacity.value = (1 - ringU) ** 1.45 * 0.92;

      // L3a: 3D eruption cone shoots up instantly (0..0.26s)
      const coneU = clamp(t / 0.26, 0, 1);
      const conePop = 1 - Math.exp(-14 * coneU);
      cone.scale.set(0.45 + 0.65 * conePop, 0.2 + 0.95 * conePop, 0.45 + 0.65 * conePop);
      cone.rotation.y = t * 2.2;
      coneMat.uniforms.uTime.value = t;
      coneMat.uniforms.uErode.value = 0.10 + coneU * 0.82;
      coneMat.uniforms.uOpacity.value = (1 - coneU ** 1.6) * 0.82;

      // L2: Billowing smoke puffs — fast expand -> linger at full size -> expand slightly more while gently fading
      for (const s of smokes) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / (duration - s.delay), 0, 1);
        const burst = 1 - Math.exp(-16.0 * lu);
        const lingerFade = clamp((lu - 0.50) / 0.50, 0, 1);
        const dist = s.r0 + (s.r1 - s.r0) * burst + lingerFade * 10;
        const y = s.y0 + (s.y1 - s.y0) * burst + lingerFade * 14;
        if (ctx.is3D) {
          s.mesh.position.set(s.ca * dist, y, s.sa * dist);
        } else {
          s.mesh.position.set(s.ca * dist, y - s.sa * dist * 0.45, 0);
        }
        // Fast pop to full size -> hold steady -> expand slightly more (+12%) as it fades out
        const popScale =
          lu < 0.08
            ? 0.18 + (lu / 0.08) * 0.92
            : lu < 0.50
              ? 1.10 - Math.min(1, (lu - 0.08) / 0.12) * 0.04
              : 1.06 + lingerFade * 0.13;
        s.mesh.scale.setScalar(popScale);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uFlash.value = fadeOut(lt, 0, 0.16);
        s.mesh.material.uniforms.uErode.value = 0.04 + lingerFade * 0.52;
        s.mesh.material.uniforms.uOpacity.value = clamp(lu / 0.04, 0, 1) * (1 - lingerFade ** 1.35);
      }

      // L3b: Hero shatter flash (0..0.20s)
      const heroU = clamp(t / 0.20, 0, 1);
      const heroScale = heroU < 0.25 ? 0.35 + (heroU / 0.25) * 0.95 : 1.30 - ((heroU - 0.25) / 0.75) * 0.65;
      heroStar.scale.setScalar(heroScale);
      heroStar.material.uniforms.uTime.value = t;
      heroStar.material.uniforms.uOpacity.value = fadeOut(t, 0.03, 0.20);

      const subFade = fadeOut(t, 0.02, 0.18);
      subHeroStar.scale.setScalar(0.45 + (1 - subFade) * 0.85);
      subHeroStar.material.uniforms.uTime.value = t;
      subHeroStar.material.uniforms.uOpacity.value = subFade * 0.9;

      // L5a: Sparkling cross-stars blooming & floating upward with the smoke
      for (const s of stars) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / (duration - s.delay), 0, 1);
        const drag = 1 - Math.exp(-7.5 * lu);
        const dist = s.r0 + (s.r1 - s.r0) * drag;
        const y = s.y0 + (s.y1 - s.y0) * (0.65 * drag + 0.35 * lu);
        if (ctx.is3D) {
          s.mesh.position.set(s.ca * dist, y, s.sa * dist);
        } else {
          s.mesh.position.set(s.ca * dist, y - s.sa * dist * 0.45, 0);
        }
        const appear = clamp(lu / 0.07, 0, 1);
        const shrink = 1 - Math.max(0, lu - 0.56) / 0.44 * 0.55;
        s.mesh.scale.setScalar(appear * shrink);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = appear * (1 - lu ** 1.75);
      }

      // L5b: Glass/droplet shards popping outward and falling to the ground (0..0.46s)
      const shardDur = 0.46;
      const su = clamp(t / shardDur, 0, 1);
      for (const sh of shards) {
        if (su >= 1) {
          sh.m.visible = false;
          continue;
        }
        sh.m.visible = true;
        const k = (1 - Math.exp(-5.0 * t)) / 5.0;
        const y = Math.max(2, 16 + sh.vy0 * t - 520 * t * t);
        if (ctx.is3D) sh.m.position.set(sh.vx * k * 2.2, y, sh.vz * k * 2.2);
        else sh.m.position.set(sh.vx * k * 2.2, y - sh.vz * k * 0.9, 0);
        sh.m.rotation.z = sh.spin * t;
        sh.m.scale.setScalar(1.0 - su * 0.45);
        (sh.m.material as THREE.MeshBasicMaterial).opacity = (1 - su ** 1.8) * 0.95;
      }
    },
  };
}

/**
 * 마법사 Q — 시약 투척 바닥 웅덩이:
 * 착탄과 동시에 같은 색 계열의 약병 물이 바닥에 철퍽 고이며, 잔잔한 물결·기포·십자별 반짝이가 피어오름.
 */
function magePotionPuddle(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = Math.max(0.5, ev.sec);
  const pal = potionPalette(ev.variant);
  const seed = hashSeed(ev.x * 0.37, ev.y * 0.71);

  const puddleW = ev.radius * 2.35;
  const puddleH = ctx.is3D ? ev.radius * 2.35 : ev.radiusZ * 2.35;
  const puddleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uExpand: { value: 0.1 },
      uDry: { value: 0 },
      uOpacity: { value: 1 },
      uSeed: { value: seed },
      uDark: colUniform(pal.dark),
      uDeep: colUniform(pal.deep),
      uMid: colUniform(pal.mid),
      uBright: colUniform(pal.bright),
      uCore: colUniform(pal.core),
    },
    vertexShader: PLANE_UV_VS,
    fragmentShader: POTION_PUDDLE_FS,
  });
  const puddle = new THREE.Mesh(new THREE.PlaneGeometry(puddleW, puddleH), puddleMat);
  if (ctx.is3D) {
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.y = 2.4;
  }
  puddle.renderOrder = 1;
  puddle.frustumCulled = false;
  root.add(puddle);

  // Subtle ambient cross-star sparkles rising lazily from the potion puddle
  const motes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + seed * TAU;
    const rad = (0.22 + 0.54 * hashSeed(i * 3.1, seed * 17.3)) * ev.radius;
    return {
      x: Math.cos(a) * rad,
      z: Math.sin(a) * rad,
      off: i * 0.17 + seed,
      rise: 34 + (i % 3) * 14,
      mesh: makeStarParticle(root, 12 + (i % 3) * 3.5, pal.sparkles[i % pal.sparkles.length], i * 1.4, { order: 3, viewZ: 3 }),
    };
  });

  return {
    root,
    duration,
    update(t) {
      // Snappy splash-out expansion right on impact (0..0.14s)
      const expand = 0.24 + 0.76 * easeOutCubic(clamp(t / 0.14, 0, 1));
      const dryU = clamp((t - (duration - 0.72)) / 0.72, 0, 1);
      const op = clamp(t / 0.05, 0, 1) * fadeOut(t, duration - 0.48, duration);

      puddleMat.uniforms.uTime.value = t;
      puddleMat.uniforms.uExpand.value = expand;
      puddleMat.uniforms.uDry.value = dryU;
      puddleMat.uniforms.uOpacity.value = op;

      for (const m of motes) {
        const ph = (t * 0.58 + m.off) % 1;
        const sway = Math.sin(ph * TAU + m.off * 7) * 5;
        if (ctx.is3D) {
          m.mesh.position.set(m.x + sway, 4 + ph * m.rise, m.z);
        } else {
          m.mesh.position.set(m.x + sway, -m.z * (1 / 1.35) + 4 + ph * m.rise, 0);
        }
        const env = Math.sin(ph * Math.PI);
        m.mesh.scale.setScalar(0.55 + 0.55 * env);
        m.mesh.material.uniforms.uTime.value = t;
        m.mesh.material.uniforms.uOpacity.value = env * 0.82 * op;
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------- 5. 재사용 가능 수채화 나비 & 스페이스바 이동기 (나비 흩어짐)

let butterflyWingTextureCache: THREE.CanvasTexture | null = null;

/**
 * Draws a clean, stylized magical half-wing (no realistic veins/spots, no body) with a refined
 * butterfly silhouette (compact width, distinct forewing/hindwing waist & gentle scalloped lower rim).
 * Cached once and reused across butterfly skills.
 */
/** Outline of one butterfly wing pair, hinge on the left edge, in a 96 x 128 box. */
export function traceForewing(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(3, 62);
  ctx.bezierCurveTo(16, 36, 48, 12, 74, 14);
  ctx.bezierCurveTo(88, 16, 90, 34, 82, 50);
  ctx.bezierCurveTo(74, 64, 52, 70, 3, 68);
  ctx.closePath();
}

export function traceHindwing(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(3, 67);
  ctx.bezierCurveTo(36, 68, 66, 70, 72, 82);
  ctx.bezierCurveTo(77, 92, 70, 104, 60, 109);
  ctx.bezierCurveTo(50, 114, 38, 118, 28, 112);
  ctx.bezierCurveTo(16, 104, 8, 88, 3, 73);
  ctx.closePath();
}

function getButterflyWingTexture(): THREE.CanvasTexture {
  if (butterflyWingTextureCache) return butterflyWingTextureCache;

  const w = 96;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Compact stylized half-wing silhouette (hinge on left edge x = 3, y = 66)
  const drawForewing = () => traceForewing(ctx);
  const drawHindwing = () => traceHindwing(ctx);

  // --- 1) Hindwing (clean luminous violet -> lavender gradient) ---
  ctx.save();
  drawHindwing();
  ctx.clip();
  const hindGrad = ctx.createRadialGradient(14, 78, 4, 34, 88, 64);
  hindGrad.addColorStop(0.0, 'rgba(255, 252, 255, 0.96)');
  hindGrad.addColorStop(0.36, 'rgba(218, 176, 255, 0.94)');
  hindGrad.addColorStop(0.75, 'rgba(154, 88, 242, 0.94)');
  hindGrad.addColorStop(1.0, 'rgba(98, 42, 188, 0.96)');
  ctx.fillStyle = hindGrad;
  ctx.fillRect(0, 58, w, 70);
  ctx.restore();

  // --- 2) Forewing (luminous pearl-white core -> soft lavender -> vivid violet edge) ---
  ctx.save();
  drawForewing();
  ctx.clip();
  const foreGrad = ctx.createRadialGradient(16, 58, 4, 42, 46, 76);
  foreGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
  foreGrad.addColorStop(0.32, 'rgba(226, 192, 255, 0.96)');
  foreGrad.addColorStop(0.68, 'rgba(168, 85, 247, 0.95)');
  foreGrad.addColorStop(1.0, 'rgba(108, 46, 204, 0.96)');
  ctx.fillStyle = foreGrad;
  ctx.fillRect(0, 0, w, 82);

  // Subtle stylized inner glow petal (clean magical accent, zero realistic bug detail)
  const innerGlow = ctx.createRadialGradient(34, 44, 2, 38, 44, 28);
  innerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  innerGlow.addColorStop(0.6, 'rgba(210, 240, 255, 0.28)');
  innerGlow.addColorStop(1, 'rgba(210, 240, 255, 0)');
  ctx.fillStyle = innerGlow;
  ctx.fillRect(0, 10, w, 66);
  ctx.restore();

  // Soft bright rim highlight along silhouette
  ctx.strokeStyle = 'rgba(246, 232, 255, 0.72)';
  ctx.lineWidth = 2.0;
  drawHindwing();
  ctx.stroke();
  drawForewing();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  butterflyWingTextureCache = tex;
  return tex;
}

const BUTTERFLY_WING_FS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  void main() {
    vec2 uv01 = vUv * 0.5 + 0.5;
    vec4 tex = texture2D(uMap, uv01);
    if (tex.a < 0.02) discard;
    vec3 col = tex.rgb * uTint;
    gl_FragColor = vec4(col, tex.a * uOpacity);
    #include <colorspace_fragment>
  }
`;

export interface MageButterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  phase: number;
  is3D: boolean;
}

/**
 * Reusable symmetrical stylized magic butterfly (compact half-wing mirrored left/right, no center body).
 * Flaps upward toward the dorsal side in 3D scenes and folds cleanly in 2D overlays.
 */
export function createMageButterfly(
  parent: THREE.Object3D,
  size: number,
  opts: { is3D?: boolean; tint?: number; order?: number; phase?: number } = {},
): MageButterfly {
  const is3D = !!opts.is3D;
  const order = opts.order ?? 6;
  const tex = getButterflyWingTexture();
  const group = new THREE.Group();
  parent.add(group);

  // Compact aspect (0.72x width) with pivot on the left hinge edge (x = 0)
  const wingW = size * 0.72;
  const wingH = size;
  const wingGeo = new THREE.PlaneGeometry(wingW, wingH);
  wingGeo.translate(wingW * 0.5, 0, 0);

  const makeWing = (side: 1 | -1) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: tex },
        uOpacity: { value: 1 },
        uTint: colUniform(opts.tint ?? 0xffffff),
      },
      vertexShader: PLANE_UV_VS,
      fragmentShader: BUTTERFLY_WING_FS,
    });
    const m = new THREE.Mesh(wingGeo, mat);
    m.scale.x = side;
    m.renderOrder = order;
    m.frustumCulled = false;
    group.add(m);
    return m;
  };

  const rightWing = makeWing(1);
  const leftWing = makeWing(-1);

  return {
    group,
    leftWing,
    rightWing,
    phase: opts.phase ?? Math.random() * TAU,
    is3D,
  };
}

export function updateMageButterfly(b: MageButterfly, t: number, rate: number, opacity: number) {
  const wave = Math.sin(t * rate + b.phase);
  if (b.is3D) {
    // Fold upward toward the butterfly's back (-Z in local tilted frame, natural upward flap)
    const angle = 0.18 + (0.5 + 0.5 * wave) * 0.95;
    b.rightWing.rotation.y = angle;
    b.leftWing.rotation.y = -angle;
  } else {
    const k = 0.22 + 0.78 * Math.abs(Math.cos(t * rate * 0.5 + b.phase));
    b.rightWing.scale.x = k;
    b.leftWing.scale.x = -k;
  }
  (b.rightWing.material as THREE.ShaderMaterial).uniforms.uOpacity.value = opacity;
  (b.leftWing.material as THREE.ShaderMaterial).uniforms.uOpacity.value = opacity;
}

/**
 * 마법사 Space — 나비 흩어짐 (리메이크 버전):
 * - 바닥 잔상을 캐릭터 그림자 크기(~28px)로 축소하고, 신버전 성운·반짝이 톤으로 통일.
 * - 캐릭터 잔상 자리에서 아담한 마법 나비 5마리가 위쪽으로 날갯짓하며 팔랑이고,
 *   매직 볼 스타일 4각 십자별 반짝이와 잔잔한 보라 성운이 남아 시각적 착각을 연출.
 */
function mageButterflyScatter(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = 0.72;
  const away = Math.sign(ev.toX - ev.x) || 1;
  const seed = hashSeed(ev.x * 0.43, ev.y * 0.29);

  // 1) Compact floor shimmer matching character shadow footprint (~28px radius = ~56px diameter)
  const floorSize = 62;
  const floorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(floorSize, ctx.is3D ? floorSize : floorSize * 0.65),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uErode: { value: 0.05 },
        uOpacity: { value: 0.9 },
        uSeed: { value: seed },
        uDeep: colUniform(MAGE_COLORS.deepPlum),
        uMid: colUniform(MAGE_COLORS.amethyst),
        uTint: colUniform(MAGE_COLORS.skyBlue),
      },
      vertexShader: PLANE_UV_VS,
      fragmentShader: STAR_CLOUD_FS,
    }),
  );
  if (ctx.is3D) {
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = 2.2;
  }
  floorGlow.renderOrder = 1;
  floorGlow.frustumCulled = false;
  root.add(floorGlow);

  // 2) Soft remade-style cosmic mist puffs rising where the character vanished
  const mistPuffs = [
    { x: 0, y0: 26, y1: 56, size: 62, tint: MAGE_COLORS.lavender, seed: 0.17, delay: 0.0 },
    { x: -11, y0: 40, y1: 72, size: 50, tint: MAGE_COLORS.skyBlue, seed: 0.53, delay: 0.02 },
    { x: 12, y0: 34, y1: 66, size: 52, tint: MAGE_COLORS.orchid, seed: 0.81, delay: 0.015 },
  ].map((m) => ({
    ...m,
    mesh: makeBillboard(
      root,
      m.size,
      STAR_CLOUD_FS,
      {
        uErode: { value: 0.08 },
        uSeed: { value: m.seed },
        uDeep: colUniform(MAGE_COLORS.deepPlum),
        uMid: colUniform(MAGE_COLORS.amethyst),
        uTint: colUniform(m.tint),
      },
      { additive: true, order: 2, viewZ: 2 },
    ),
  }));

  // 3) 4 petite stylized magic butterflies (strictly white / lavender / sky palette — never reddish)
  const butterflyTints = [0xffffff, 0xe8d0ff, 0xcceeff, 0xf2e2ff] as const;
  const flock = Array.from({ length: 4 }, (_, i) => {
    const ang = (i / 4) * TAU + seed * TAU;
    const spd = 64 + (i % 3) * 26;
    const size = 11 + (i % 3) * 2.2;
    const b = createMageButterfly(root, size, {
      is3D: ctx.is3D,
      tint: butterflyTints[i % butterflyTints.length],
      order: 6,
      phase: i * 1.45 + seed * 6,
    });
    // Slight backward tilt so wings clearly flap upward toward the sky in 3D view
    if (ctx.is3D) {
      b.group.rotation.x = -0.32 - (i % 2) * 0.12;
    }
    return {
      b,
      vx: Math.cos(ang) * spd - away * (10 + (i % 3) * 8),
      vy: 64 + (i % 3) * 24,
      vz: ctx.is3D ? Math.sin(ang) * spd * 0.8 : 0,
      h0: 26 + i * 11,
      swayAmp: 6 + (i % 3) * 2.5,
      swayFreq: 7.5 + (i % 3) * 1.5,
      flapRate: 32 + (i % 3) * 4.5,
      delay: (i % 3) * 0.018,
    };
  });

  // 4) 10 Magic-Ball-style sharp 4-point cross-star sparkles drifting up from the vanished spot
  const sparkles = Array.from({ length: 10 }, (_, i) => {
    const ang = (i / 10) * TAU + seed * 4.1;
    const dist = 16 + (i % 4) * 13;
    return {
      dx: Math.cos(ang) * dist,
      dz: ctx.is3D ? Math.sin(ang) * dist : 0,
      y0: 18 + (i % 5) * 16,
      rise: 32 + (i % 3) * 18,
      delay: (i % 3) * 0.03,
      mesh: makeStarParticle(root, 14 + (i % 3) * 5, SPARKLE_PALETTE[i % SPARKLE_PALETTE.length], i * 1.4, {
        order: 7,
        viewZ: 8,
      }),
    };
  });

  return {
    root,
    duration,
    update(t) {
      const u = clamp(t / duration, 0, 1);

      // Compact floor shimmer fades smoothly
      const floorPop = 0.55 + 0.45 * easeOutCubic(clamp(t / 0.14, 0, 1));
      floorGlow.scale.setScalar(floorPop);
      const fu = floorGlow.material.uniforms;
      fu.uTime.value = t;
      fu.uErode.value = 0.05 + clamp((t - 0.22) / 0.48, 0, 1) * 0.85;
      fu.uOpacity.value = clamp(t / 0.05, 0, 1) * fadeOut(t, 0.28, duration) * 0.88;

      // Soft cosmic mist at vanish point
      for (const m of mistPuffs) {
        const lt = Math.max(0, t - m.delay);
        const lu = clamp(lt / 0.52, 0, 1);
        const rise = easeOutCubic(lu);
        m.mesh.position.set(m.x * (0.6 + 0.5 * rise), m.y0 + (m.y1 - m.y0) * rise, 0);
        m.mesh.scale.setScalar(0.55 + 0.62 * rise);
        m.mesh.material.uniforms.uTime.value = t;
        m.mesh.material.uniforms.uErode.value = 0.08 + lu * 0.86;
        m.mesh.material.uniforms.uOpacity.value = clamp(lu / 0.1, 0, 1) * (1 - lu ** 1.7) * 0.72;
      }

      // Symmetrical watercolor butterflies fluttering outward
      for (const f of flock) {
        const lt = Math.max(0, t - f.delay);
        const lu = clamp(lt / (duration - f.delay), 0, 1);
        const k = (1 - Math.exp(-lt * 3.0)) / 3.0;
        const swayX = Math.sin(lt * f.swayFreq + f.b.phase) * f.swayAmp;
        const swayY = Math.cos(lt * f.swayFreq * 0.8 + f.b.phase) * 4.5;
        f.b.group.position.set(
          f.vx * k + swayX,
          f.h0 + f.vy * k + swayY,
          f.vz * k,
        );
        f.b.group.rotation.z = Math.sin(lt * 6.5 + f.b.phase) * 0.28 + (f.vx >= 0 ? -0.14 : 0.14);
        const pop = clamp(lu / 0.08, 0, 1);
        const op = pop * fadeOut(lu, 0.40, 0.96);
        f.b.group.scale.setScalar(0.6 + 0.45 * pop);
        updateMageButterfly(f.b, t, f.flapRate, op);
      }

      // Sharp cross-star sparkles
      for (const s of sparkles) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / 0.62, 0, 1);
        const drag = 1 - Math.exp(-4.5 * lu);
        s.mesh.position.set(s.dx * drag, s.y0 + s.rise * lu, s.dz * drag);
        const env = clamp(lu / 0.12, 0, 1) * (1 - lu ** 1.65);
        s.mesh.scale.setScalar(0.55 + 0.55 * env);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = env * 0.92;
      }
      void u;
    },
  };
}

// ---------------------------------------------------------------------------------------------- 6. C 궁극기 — 스테인드글라스의 개화 (장판기)

let roseWindowTextureCache: THREE.CanvasTexture | null = null;

/**
 * Bakes an intricate 1024x1024 Gothic Cathedral Rose Window texture (cached once) inspired by
 * Sainte-Chapelle & gothic rose window references (`ref-mage-ult-stained-1.jpg`, `ref-mage-ult-stained-2.jpg`):
 * deep midnight lead tracery enclosing hundreds of luminous cobalt, sapphire, aqua-cyan, royal violet,
 * and dreamy magenta-pink stained-glass panes arranged in 5 concentric architectural rings.
 */
function getRoseWindowTexture(): THREE.CanvasTexture {
  if (roseWindowTextureCache) return roseWindowTextureCache;

  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const R = 486;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const LEAD_BLACK = '#020108';

  // Rich Sainte-Chapelle stained-glass jewel palette: balanced royal violet, vivid magenta, deep sapphire, aqua-cyan accents
  const JEWELS = [
    { base: '#6d28d9', hi: '#c4b5fd' }, // royal violet
    { base: '#c026d3', hi: '#f5d0fe' }, // vivid magenta-orchid
    { base: '#1d4ed8', hi: '#93c5fd' }, // deep sapphire blue
    { base: '#db2777', hi: '#fbcfe8' }, // rose fuchsia pink
    { base: '#0284c7', hi: '#7dd3fc' }, // cathedral cyan accent
    { base: '#7e22ce', hi: '#e9d5ff' }, // deep amethyst
    { base: '#2563eb', hi: '#bfdbfe' }, // cobalt blue
    { base: '#e879f9', hi: '#fae8ff' }, // luminous pink-violet
  ] as const;

  const jewelFill = (x: number, y: number, r: number, idx: number) => {
    const j = JEWELS[((idx % JEWELS.length) + JEWELS.length) % JEWELS.length];
    const g = ctx.createRadialGradient(x, y, r * 0.06, x, y, Math.max(2, r));
    g.addColorStop(0.0, j.hi);
    g.addColorStop(0.42, j.base);
    g.addColorStop(0.88, '#140c36');
    g.addColorStop(1.0, LEAD_BLACK);
    return g;
  };

  // --- Base pure black cathedral stone & lead medallion disc ---
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fillStyle = LEAD_BLACK;
  ctx.fill();
  ctx.restore();

  // --- Ring 5 (Outermost): 48 jewel border tiles (0.892R .. 0.962R) ---
  const outerCount = 48;
  const rOutIn = R * 0.892;
  const rOutOut = R * 0.962;
  for (let i = 0; i < outerCount; i++) {
    const a0 = (i / outerCount) * TAU + 0.014;
    const a1 = ((i + 1) / outerCount) * TAU - 0.014;
    const am = (a0 + a1) * 0.5;
    const rm = (rOutIn + rOutOut) * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rOutOut, a0, a1);
    ctx.arc(cx, cy, rOutIn, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = jewelFill(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm, 24, i * 3 + (i % 2));
    ctx.fill();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 5.0;
    ctx.stroke();
  }

  // --- Ring 4: 12 Grand Gothic Trefoil Medallions (0.615R .. 0.885R) + spandrel jewels ---
  const sectorCount = 12;
  const medCenterR = R * 0.752;
  const medRad = R * 0.124;

  // Spandrel jewels tucked cleanly between the 12 outer medallions
  for (let i = 0; i < sectorCount; i++) {
    const a = ((i + 0.5) / sectorCount) * TAU;
    for (const [rr, sz, cIdx] of [
      [R * 0.835, 20, i * 2 + 1],
      [R * 0.655, 17, i * 2 + 3],
    ] as const) {
      const sx = cx + Math.cos(a) * rr;
      const sy = cy + Math.sin(a) * rr;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.quadraticCurveTo(0, sz * 0.65, -sz, 0);
      ctx.quadraticCurveTo(0, -sz * 0.65, sz, 0);
      ctx.closePath();
      ctx.fillStyle = jewelFill(0, 0, sz * 1.1, cIdx);
      ctx.fill();
      ctx.strokeStyle = LEAD_BLACK;
      ctx.lineWidth = 5.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 12 Grand Medallions (each holds a 3-lobe trefoil + 6 mosaic sub-panes + bright center oculus)
  for (let i = 0; i < sectorCount; i++) {
    const a = (i / sectorCount) * TAU;
    const mx = cx + Math.cos(a) * medCenterR;
    const my = cy + Math.sin(a) * medCenterR;

    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(a);

    // Thick black stone bezel of medallion
    ctx.beginPath();
    ctx.arc(0, 0, medRad + 5, 0, TAU);
    ctx.fillStyle = LEAD_BLACK;
    ctx.fill();

    // 6-sector leaded glass grid inside medallion
    for (let k = 0; k < 6; k++) {
      const ka0 = (k / 6) * TAU;
      const ka1 = ((k + 1) / 6) * TAU;
      const km = (ka0 + ka1) * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, medRad - 4, ka0, ka1);
      ctx.closePath();
      ctx.fillStyle = jewelFill(Math.cos(km) * medRad * 0.52, Math.sin(km) * medRad * 0.52, medRad * 0.54, i + k * 2 + 1);
      ctx.fill();
      ctx.strokeStyle = LEAD_BLACK;
      ctx.lineWidth = 4.2;
      ctx.stroke();
    }

    // Iconic 3-petal Trefoil rose inside each medallion (faithful to ref #2)
    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * TAU;
      const lx = Math.cos(pa) * medRad * 0.42;
      const ly = Math.sin(pa) * medRad * 0.42;
      const lr = medRad * 0.34;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, TAU);
      ctx.fillStyle = jewelFill(lx, ly, lr * 1.1, i * 3 + p * 2 + 1);
      ctx.fill();
      ctx.strokeStyle = LEAD_BLACK;
      ctx.lineWidth = 5.2;
      ctx.stroke();

      // Tiny glowing diamond inside each lobe
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 0.32, 0, TAU);
      ctx.fillStyle = p === 0 ? '#bae6fd' : '#f5d0fe';
      ctx.fill();
    }

    // Medallion center jewel
    ctx.beginPath();
    ctx.arc(0, 0, medRad * 0.21, 0, TAU);
    ctx.fillStyle = i % 2 === 0 ? '#e0f2fe' : '#fbcfe8';
    ctx.fill();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Crisp thick black outer lead ring around medallion
    ctx.beginPath();
    ctx.arc(0, 0, medRad, 0, TAU);
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 9.0;
    ctx.stroke();
    ctx.restore();
  }

  // --- Ring 3: Delicate 24-arch Lace Tracery Band (0.535R .. 0.612R) ---
  const laceCount = 24;
  for (let i = 0; i < laceCount; i++) {
    const a = (i / laceCount) * TAU;
    const lx = cx + Math.cos(a) * R * 0.574;
    const ly = cy + Math.sin(a) * R * 0.574;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 20, 0, 0, TAU);
    ctx.fillStyle = jewelFill(0, 0, 22, i * 2 + 3);
    ctx.fill();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 5.2;
    ctx.stroke();
    ctx.restore();
  }

  // --- Ring 2: 12 Radiant Gothic Lancet Arch Petals (0.165R .. 0.535R) ---
  for (let i = 0; i < sectorCount; i++) {
    const a = (i / sectorCount) * TAU;
    const halfAng = (TAU / sectorCount) * 0.42;
    const r0 = R * 0.168;
    const r1 = R * 0.528;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    const traceLancet = () => {
      ctx.beginPath();
      ctx.moveTo(r0 * Math.cos(-halfAng * 0.85), r0 * Math.sin(-halfAng * 0.85));
      ctx.lineTo(r1 * 0.80 * Math.cos(-halfAng), r1 * 0.80 * Math.sin(-halfAng));
      ctx.quadraticCurveTo(r1 * 0.96, -r1 * halfAng * 0.55, r1, 0);
      ctx.quadraticCurveTo(r1 * 0.96, r1 * halfAng * 0.55, r1 * 0.80 * Math.cos(halfAng), r1 * 0.80 * Math.sin(halfAng));
      ctx.lineTo(r0 * Math.cos(halfAng * 0.85), r0 * Math.sin(halfAng * 0.85));
      ctx.closePath();
    };

    ctx.save();
    traceLancet();
    ctx.clip();

    // 4 radial tiers x 2 halves of jewel-like leaded stained glass mosaic
    const tiers = 4;
    for (let tr = 0; tr < tiers; tr++) {
      const tr0 = r0 + ((r1 - r0) * tr) / tiers;
      const tr1 = r0 + ((r1 - r0) * (tr + 1)) / tiers;
      const tm = (tr0 + tr1) * 0.5;
      for (const side of [-1, 1]) {
        const yOff = side * tm * halfAng * 0.46;
        ctx.beginPath();
        ctx.rect(tr0, side < 0 ? -r1 * 0.4 : 0, tr1 - tr0, r1 * 0.4);
        // Inner tiers rich magenta/violet, outer tiers deep sapphire + cyan accent (matching Sainte-Chapelle ref)
        const colorIdx = tr === 0 ? (i % 2 === 0 ? 1 : 3) : tr === 1 ? (i % 2 === 0 ? 0 : 5) : tr === 2 ? (i % 2 === 0 ? 2 : 6) : (i % 2 === 0 ? 4 : 1);
        ctx.fillStyle = jewelFill(tm, yOff, (tr1 - tr0) * 0.92, colorIdx);
        ctx.fill();
        ctx.strokeStyle = LEAD_BLACK;
        ctx.lineWidth = 4.4;
        ctx.stroke();
      }
    }

    // Crisp gothic lattice diagonal black lead lines inside each lancet
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 3.2;
    for (let d = 0; d < 4; d++) {
      const rr = r0 + ((r1 - r0) * (d + 0.5)) / 4;
      ctx.beginPath();
      ctx.moveTo(rr - 18, -50);
      ctx.lineTo(rr + 18, 50);
      ctx.moveTo(rr - 18, 50);
      ctx.lineTo(rr + 18, -50);
      ctx.stroke();
    }

    // Bright pointed tip oculus near top of each gothic arch
    const tipX = r1 * 0.855;
    ctx.beginPath();
    ctx.arc(tipX, 0, 14, 0, TAU);
    ctx.fillStyle = i % 3 === 0 ? '#bae6fd' : i % 3 === 1 ? '#fbcfe8' : '#ddd6fe';
    ctx.fill();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 4.6;
    ctx.stroke();
    ctx.restore();

    // Heavy pure black stone & lead frame around each lancet arch
    traceLancet();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 10.5;
    ctx.stroke();

    ctx.restore();
  }

  // --- Ring 1 (Core): 12-petal Cathedral Center Rosette (0 .. 0.165R) ---
  const coreR = R * 0.165;
  ctx.beginPath();
  ctx.arc(cx, cy, coreR + 6, 0, TAU);
  ctx.fillStyle = LEAD_BLACK;
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.quadraticCurveTo(coreR * 0.55, -17, coreR * 0.92, 0);
    ctx.quadraticCurveTo(coreR * 0.55, 17, 10, 0);
    ctx.closePath();
    ctx.fillStyle = jewelFill(coreR * 0.54, 0, coreR * 0.44, i % 3 === 0 ? 1 : i % 3 === 1 ? 4 : 0);
    ctx.fill();
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }

  // Luminous center sunburst core
  const centerCore = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR * 0.38);
  centerCore.addColorStop(0.0, '#ffffff');
  centerCore.addColorStop(0.42, '#f5d0fe');
  centerCore.addColorStop(0.78, '#7c3aed');
  centerCore.addColorStop(1.0, LEAD_BLACK);
  ctx.fillStyle = centerCore;
  ctx.beginPath();
  ctx.arc(cx, cy, coreR * 0.38, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = LEAD_BLACK;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Heavy pure-black concentric structural stone tracery rings uniting the entire Rose Window
  for (const [rr, lw] of [
    [R * 0.978, 16.0],
    [R * 0.890, 11.5],
    [R * 0.614, 10.5],
    [R * 0.532, 11.5],
    [R * 0.168, 9.5],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, TAU);
    ctx.strokeStyle = LEAD_BLACK;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  roseWindowTextureCache = tex;
  return tex;
}

/**
 * Aerial Gothic Rose Window Portal shader:
 * - Renders the intricate 1024x1024 stained glass floating like a magic circle at the light origin
 * - Pure black lead tracery stays crisp while stained-glass panes glow richly with subtle rotation
 */
const ROSE_WINDOW_FS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uRot;
  uniform float uReveal;
  uniform float uPulse;
  uniform float uErode;
  uniform float uOpacity;
  uniform vec3 uBlue;
  uniform vec3 uCyan;
  uniform vec3 uMagenta;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Rotate UV smoothly for the revolving aerial stained-glass magic circle
    float c = cos(uRot);
    float s = sin(uRot);
    vec2 rUv = vec2(vUv.x * c - vUv.y * s, vUv.x * s + vUv.y * c);
    vec2 texUv = rUv * 0.5 + 0.5;
    vec4 glass = texture2D(uMap, texUv);

    // Outward reveal wavefront as the aerial rose window opens
    float revealMask = 1.0 - smoothstep(uReveal - 0.12, uReveal + 0.02, r);
    float revealRim = exp(-pow((r - uReveal) / 0.052, 2.0)) * (1.0 - smoothstep(0.95, 1.05, uReveal));

    // Gentle FBM alpha erosion during exit fade
    float nErode = fbm(rUv * 3.8 + vec2(uTime * 0.18, -uTime * 0.14));
    float erodeMask = smoothstep(uErode * 0.85, uErode * 0.85 + 0.24, nErode + (1.0 - r) * 0.35);

    // Keep pure black lead tracery crisp while illuminating the stained-glass jewels
    float luma = dot(glass.rgb, vec3(0.299, 0.587, 0.114));
    float isGlass = smoothstep(0.09, 0.26, luma);

    float prismWave = 0.5 + 0.5 * sin(r * 10.0 - uTime * 2.4 + nErode * 4.5);
    float tickRing = exp(-pow((r - uPulse) / 0.05, 2.0)) * (1.0 - uPulse);

    vec3 leadBlack = vec3(0.014, 0.010, 0.032);
    vec3 litGlass = glass.rgb * 1.32;
    litGlass += mix(uMagenta, uCyan, 0.45 + 0.45 * sin(atan(rUv.y, rUv.x) * 3.0 + uTime * 0.8)) * prismWave * 0.22;
    litGlass += mix(uBlue, vec3(0.95, 0.94, 1.0), 0.55) * tickRing * 0.48;

    vec3 col = mix(leadBlack, litGlass, isGlass);
    col += mix(uCyan, vec3(1.0), 0.65) * revealRim * 0.95;

    // Delicate magic-circle outer light rim framing the floating portal
    float magicRim = exp(-pow(abs(r - 0.965) / 0.018, 2.0));
    col += mix(uCyan, uMagenta, 0.4 + 0.4 * sin(atan(vUv.y, vUv.x) * 6.0 + uTime * 1.6)) * magicRim * 0.72;

    float a = max(glass.a * 0.96, magicRim * 0.75) * revealMask * erodeMask * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.98));
    #include <colorspace_fragment>
  }
`;

/**
 * Floor Stained-Glass Light Projection shader (refs `ref-mage-ult-floor-3.jpg`, `ref-mage-ult-floor-4.jpg`):
 * Recreates lush, overlapping stained-glass sunlight reflections across the entire floor zone:
 * a soft broad colorful wash layered with large, vivid, elongated jewel-toned light pools
 * (royal violet, cobalt blue, vivid magenta, luminous cyan, warm sunlit gold) and NO hard outer ring.
 */
const STAINED_PROJECTION_FS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uRot;
  uniform float uReveal;
  uniform float uPulse;
  uniform float uErode;
  uniform float uOpacity;
  uniform vec3 uCobalt;
  uniform vec3 uViolet;
  uniform vec3 uMagenta;
  uniform vec3 uCyan;
  uniform vec3 uGold;

  ${GLSL_NOISE}

  /** Elongated soft jewel-light blob rotated with the stained-glass pattern. */
  float lightPool(vec2 p, vec2 center, vec2 radii, float angle) {
    vec2 d = p - center;
    float ca = cos(angle);
    float sa = sin(angle);
    vec2 q = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca) / radii;
    return exp(-dot(q, q) * 1.65);
  }

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Rotate projected light mosaic smoothly in sync with the aerial stained-glass portal
    float c = cos(uRot);
    float s = sin(uRot);
    vec2 rUv = vec2(vUv.x * c - vUv.y * s, vUv.x * s + vUv.y * c);
    float ang = atan(rUv.y, rUv.x);

    // Subtle organic liquid-glass shimmer across the stone floor
    float n1 = fbm(rUv * 2.6 + vec2(uTime * 0.22, -uTime * 0.18));
    float n2 = fbm(rUv * 4.8 - vec2(uTime * 0.16, uTime * 0.24));

    // 1) Broad, continuous colorful stained-glass wash filling the zone softly (never sparse or empty)
    float washEnv = exp(-r * r * 1.45) * (1.0 - smoothstep(0.68, 1.0, r));
    float sectA = 0.5 + 0.5 * sin(ang * 2.0 + n1 * 1.8 + 0.4);
    float sectB = 0.5 + 0.5 * cos(ang * 3.0 - n2 * 1.6 + 1.1);
    float sectC = 0.5 + 0.5 * sin(ang * 4.0 + r * 3.2 - 0.7);

    vec3 washCol = mix(uViolet, uCobalt, sectA);
    washCol = mix(washCol, uMagenta, sectB * 0.62);
    washCol = mix(washCol, uCyan, pow(sectC, 1.8) * 0.48);
    washCol = mix(washCol, uGold, pow(max(0.0, sin(ang * 2.0 - r * 2.4 + 2.1)), 2.5) * 0.42);
    vec3 col = washCol * (0.48 + 0.34 * n1) * washEnv;

    // 2) Large, rich overlapping stained-glass light pools (elongated along the oblique northern sunlight angle)
    // Sample wide-spread multi-color pools so the floor glows like a cathedral nave wall/floor in sunlight
    vec3 poolSum = vec3(0.0);
    float poolWeight = 0.0;

    // Inner bright cluster (5 lush overlapping pools around center)
    float p0 = lightPool(rUv, vec2(0.04, 0.02), vec2(0.32, 0.24), 0.35);
    float p1 = lightPool(rUv, vec2(-0.24, 0.18), vec2(0.30, 0.20), 0.55);
    float p2 = lightPool(rUv, vec2(0.26, 0.16), vec2(0.28, 0.20), -0.45);
    float p3 = lightPool(rUv, vec2(-0.18, -0.24), vec2(0.30, 0.21), -0.35);
    float p4 = lightPool(rUv, vec2(0.22, -0.22), vec2(0.31, 0.22), 0.45);
    poolSum += uMagenta * p0 * 0.90;
    poolSum += uCyan * p1 * 0.95;
    poolSum += uGold * p2 * 0.95;
    poolSum += uCobalt * p3 * 0.98;
    poolSum += uViolet * p4 * 0.94;
    poolWeight += p0 + p1 + p2 + p3 + p4;

    // Crisp luminous cores inside the strongest light pools so focal stained-glass rays pop vividly
    vec3 coreGlow = vec3(0.0);
    coreGlow += mix(uMagenta, vec3(1.0, 0.86, 0.98), 0.42) * pow(p0, 2.4) * 1.15;
    coreGlow += mix(uCyan, vec3(0.86, 0.98, 1.0), 0.45) * pow(p1, 2.4) * 1.15;
    coreGlow += mix(uGold, vec3(1.0, 0.97, 0.84), 0.48) * pow(p2, 2.3) * 1.25;
    coreGlow += mix(uCobalt, vec3(0.78, 0.90, 1.0), 0.40) * pow(p3, 2.4) * 1.10;
    coreGlow += mix(uViolet, vec3(0.92, 0.84, 1.0), 0.42) * pow(p4, 2.4) * 1.10;

    // Outer rich ring (8 generous overlapping pools spreading color across the full width)
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float a = fi * 0.785398 + 0.22;
      float dist = 0.48 + 0.14 * sin(fi * 2.3);
      vec2 ctr = vec2(cos(a), sin(a)) * dist;
      vec2 rad = vec2(0.27 + 0.05 * cos(fi * 1.7), 0.17 + 0.04 * sin(fi * 2.1));
      float rawW = lightPool(rUv, ctr, rad, a + 0.45);
      float w = rawW * (0.78 + 0.32 * n2);
      vec3 pc = (i == 0 || i == 4) ? uMagenta
              : (i == 1 || i == 5) ? uCyan
              : (i == 2 || i == 6) ? uGold
              : (i == 3) ? uCobalt : uViolet;
      poolSum += pc * w * 0.90;
      poolWeight += w;
      coreGlow += mix(pc, vec3(1.0), 0.38) * pow(rawW, 2.5) * (0.85 + 0.35 * n2) * 0.95;
    }

    // Blend crisp lit stained-glass peaks into the luminous pools
    vec3 glassSample = texture2D(uMap, rUv * 0.48 + 0.5).rgb;
    float glassLuma = dot(glassSample, vec3(0.299, 0.587, 0.114));
    float glassHot = smoothstep(0.24, 0.62, glassLuma);
    vec3 glassAccent = glassSample * smoothstep(0.08, 0.35, glassLuma) * 0.75 + mix(glassSample, vec3(1.0), 0.35) * glassHot * 0.65;

    // Combine soft wash + lush color pools + crisp luminous cores for clear high-contrast sparkle
    float innerMask = 1.0 - smoothstep(0.66, 0.98, r);
    vec3 poolsNorm = poolSum / max(1.0, poolWeight * 0.72);
    col += poolsNorm * (0.74 + 0.28 * n1) * innerMask;
    col += coreGlow * innerMask;
    col += glassAccent * (1.0 - smoothstep(0.62, 0.95, r));

    // Gentle tick resonance shimmer inside the light pools (no harsh outer ring)
    float tickWave = exp(-pow((r - uPulse * 0.92) / 0.085, 2.0)) * (1.0 - uPulse) * (1.0 - smoothstep(0.70, 0.98, r));
    col += mix(uCyan, uMagenta, sectA) * tickWave * 0.52;

    // Soft natural radial falloff (NO outer border ring!)
    float softEdge = 1.0 - smoothstep(0.64, 0.99, r);
    float revealMask = 1.0 - smoothstep(uReveal - 0.22, uReveal + 0.05, r);
    float erodeMask = smoothstep(uErode * 0.82, uErode * 0.82 + 0.30, n1 + (1.0 - r) * 0.34);

    float coreBoost = clamp(dot(coreGlow, vec3(0.333)) * 0.45, 0.0, 0.42);
    float alpha = clamp((washEnv * 0.48 + clamp(poolWeight * 0.36, 0.0, 0.62) + coreBoost) * softEdge + tickWave * 0.22, 0.0, 0.96) * revealMask * erodeMask * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/** 3D sculpted stone-and-magic bezel frame shader giving the aerial stained-glass portal tangible 3D thickness. */
const PORTAL_FRAME_VS = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PORTAL_FRAME_FS = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  uniform float uOpacity;
  uniform vec3 uBase;
  uniform vec3 uRim;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(vec3(-0.35, 0.65, 0.68));
    float diff = 0.35 + 0.65 * max(dot(N, L), 0.0);
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.2);
    vec3 col = uBase * diff + uRim * (0.28 + fresnel * 0.95);
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`;

/**
 * Guide 42 §8-③: Open-ended volumetric light beam connecting a 3D aerial Rose Window portal
 * (`portalCenter`, `portalRight`, `portalUp`, `rTop`) seamlessly down to the horizontal floor zone (`rBottom`).
 */
function createPortalBeamGeo(
  rBottom: number,
  rTop: number,
  portalCenter: THREE.Vector3,
  portalRight: THREE.Vector3,
  portalUp: THREE.Vector3,
  radialSegs = 48,
  heightSegs = 12,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const alphas: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    // Soft fade right at the floor (v=0) and luminous attachment directly onto the front face of the portal (v=1)
    const bottomFade = Math.min(1, v / 0.08);
    const topFade = Math.min(1, (1 - v) / 0.04) * (0.72 + 0.28 * (1 - v));
    const vAlpha = bottomFade * topFade;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const a = u * TAU;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Floor circle in XZ plane
      const bx = ca * rBottom;
      const by = 0;
      const bz = -sa * rBottom;
      // Portal circle on the tilted 3D portal plane
      const tx = portalCenter.x + (portalRight.x * ca + portalUp.x * sa) * rTop;
      const ty = portalCenter.y + (portalRight.y * ca + portalUp.y * sa) * rTop;
      const tz = portalCenter.z + (portalRight.z * ca + portalUp.z * sa) * rTop;

      positions.push(bx + (tx - bx) * v, by + (ty - by) * v, bz + (tz - bz) * v);
      uvs.push(u, v);
      alphas.push(vAlpha);
    }
  }
  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aVertexAlpha', new THREE.Float32BufferAttribute(alphas, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Guide 42 §8-②: Volumetric interior cross-ribbon sheet spanning diagonally through the center of the beam cone
 * so the beam reads with rich 3D interior depth rather than a hollow paper shell.
 */
function createInteriorRaySheetGeo(
  rBottom: number,
  rTop: number,
  portalCenter: THREE.Vector3,
  portalRight: THREE.Vector3,
  portalUp: THREE.Vector3,
  azimuthRad: number,
  heightSegs = 8,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const alphas: number[] = [];
  const indices: number[] = [];

  const ca = Math.cos(azimuthRad);
  const sa = Math.sin(azimuthRad);
  const bDirX = ca;
  const bDirZ = -sa;
  const tDirX = portalRight.x * ca + portalUp.x * sa;
  const tDirY = portalRight.y * ca + portalUp.y * sa;
  const tDirZ = portalRight.z * ca + portalUp.z * sa;

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const vFade = Math.min(1, v / 0.08) * Math.min(1, (1 - v) / 0.05);
    for (let ix = 0; ix <= 4; ix++) {
      const u = ix / 4; // 0..1 across width
      const s = u * 2 - 1; // -1..1
      const wAlpha = Math.sin(u * Math.PI); // 0 at edges, 1 at center
      const bx = bDirX * rBottom * s;
      const bz = bDirZ * rBottom * s;
      const tx = portalCenter.x + tDirX * rTop * s;
      const ty = portalCenter.y + tDirY * rTop * s;
      const tz = portalCenter.z + tDirZ * rTop * s;
      positions.push(bx + (tx - bx) * v, ty * v, bz + (tz - bz) * v);
      uvs.push(u, v);
      alphas.push(vFade * wAlpha);
    }
  }
  const stride = 5;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < 4; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aVertexAlpha', new THREE.Float32BufferAttribute(alphas, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const CATHEDRAL_RAY_VS = /* glsl */ `
  attribute float aVertexAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vAlpha = aVertexAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

/**
 * Rich, chromatic, non-washed-out volumetric cathedral light beams (Guide 42 §3-1):
 * - Broad, distinct stained-glass color shafts (4-5 wide bundles, NOT thin spaghetti strands!)
 * - Preserves vivid recognizable hues (royal cobalt, violet, magenta pink, cyan, warm golden shaft)
 *   without clipping to white washout.
 */
const CATHEDRAL_RAY_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vAlpha;
  varying vec3 vViewNormal;
  varying vec3 vViewDir;
  uniform float uTime;
  uniform float uRot;
  uniform float uDescend;
  uniform float uOpacity;
  uniform float uLayerSeed;
  uniform float uIsSheet;
  uniform vec3 uCobalt;
  uniform vec3 uViolet;
  uniform vec3 uMagenta;
  uniform vec3 uCyan;
  uniform vec3 uGold;

  ${GLSL_NOISE}

  void main() {
    // Beam pours out of the front face of the aerial portal (v=1) down to the floor (v=0)
    float descendMask = smoothstep(1.0 - uDescend - 0.12, 1.0 - uDescend + 0.03, vUv.y);
    if (descendMask < 0.005) discard;

    float ang = uIsSheet > 0.5 ? (vUv.x * 3.14159 + uRot + uLayerSeed) : (vUv.x * 6.2831853 + uRot);

    // 4-5 broad, stately volumetric color shafts (wide ribbons with clean gaps, never thin spaghetti!)
    float broad5 = 0.5 + 0.5 * sin(ang * 5.0 + uLayerSeed * 1.9);
    float broad3 = 0.5 + 0.5 * cos(ang * 3.0 - uLayerSeed * 1.4);
    float shaft = smoothstep(0.28, 0.78, broad5 * 0.74 + broad3 * 0.26);

    // Gentle downward atmospheric motion along the light volume
    vec2 flowUv = vec2(cos(ang) * 1.5, sin(ang) * 1.5) + vec2(0.0, vUv.y * 2.2 + uTime * 0.55);
    float shimmer = 0.82 + 0.24 * fbm(flowUv);

    // Soft grazing-angle fade for cylinders; sheets already taper via aVertexAlpha
    float ndv = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
    float edgeSoft = uIsSheet > 0.5 ? 1.0 : smoothstep(0.06, 0.36, ndv);

    // Clearly distinct stained-glass shaft colors around the portal (strictly saturated, never blown to white!)
    float h = fract((ang / 6.2831853) + uLayerSeed * 0.13);
    vec3 rayCol = uCobalt;
    if (h < 0.22) rayCol = mix(uCobalt, uCyan, h / 0.22);
    else if (h < 0.44) rayCol = mix(uCyan, uViolet, (h - 0.22) / 0.22);
    else if (h < 0.66) rayCol = mix(uViolet, uMagenta, (h - 0.44) / 0.22);
    else if (h < 0.84) rayCol = mix(uMagenta, uGold, (h - 0.66) / 0.18);
    else rayCol = mix(uGold, uCobalt, (h - 0.84) / 0.16);

    // Subtle colored core highlight along shaft center (kept chromatic so hues remain unmistakable!)
    float spine = pow(broad5, 3.0) * 0.26;
    vec3 col = rayCol * (0.92 + spine * 0.55) + rayCol * 0.22 * (1.0 - vUv.y * 0.4);

    float a = (0.10 + shaft * 0.90) * shimmer * edgeSoft * vAlpha * descendMask * uOpacity;
    if (a < 0.008) discard;
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.78));
    #include <colorspace_fragment>
  }
`;

/**
 * 마법사 C 궁극기 — 스테인드글라스의 개화 (장판기):
 * - 북서쪽 높은 상공에 3D 두께(석조/빛 베젤 + 앞쪽 부유 링)가 있는 입체 고딕 장미창 마법진이 떠서 회전.
 * - 마법진의 **앞면**에서 굵고 색이 또렷한(코발트·시안·바이올렛·마젠타·골드) 3D 입체 빛줄기 다발이 쏟아짐.
 * - 바닥에는 테두리 선 없이 스테인드글라스를 통과해 번져 맺힌 풍성하고 알록달록한 빛무리들이 함께 회전.
 */
function mageRoseCathedralZone(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = Math.max(1.2, ev.sec);
  const radius = ev.radius;
  const tick = ev.tickSec && ev.tickSec > 0 ? ev.tickSec : 0.9;
  const roseTex = getRoseWindowTexture();

  // 3D Aerial Portal frame: high in the northern sky, tilted obliquely so both its 3D depth & rose pattern read cleanly,
  // and beams erupt forward from its front face toward the floor center.
  const portalCenter = ctx.is3D ? new THREE.Vector3(-86, 326, -86) : new THREE.Vector3(-68, 305, 0);
  const portalRadius = radius * 0.62;
  const portalNormal = ctx.is3D ? new THREE.Vector3(0.28, -0.56, 0.78).normalize() : new THREE.Vector3(0, 0, 1);
  const worldUp = new THREE.Vector3(0, 1, 0);
  const portalRight = new THREE.Vector3().crossVectors(worldUp, portalNormal).normalize();
  if (portalRight.x < 0) portalRight.negate();
  const portalUp = new THREE.Vector3().crossVectors(portalNormal, portalRight).normalize();

  // Beam starts right at the FRONT face of the 3D portal (offset slightly along +portalNormal)
  const beamOrigin = portalCenter.clone().addScaledVector(portalNormal, 4);

  // L1: Soft dark cathedral backing under the floor light pools so colors stay rich on bright maps
  const floorW = radius * 2.25;
  const floorH = ctx.is3D ? radius * 2.25 : ev.radiusZ * 2.25;
  const backingPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorH),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      uniforms: {
        uOpacity: { value: 0.36 },
        uColor: colUniform(0x0b0720),
      },
      vertexShader: PLANE_UV_VS,
      fragmentShader: BACKING_FS,
    }),
  );
  if (ctx.is3D) {
    backingPlane.rotation.x = -Math.PI / 2;
    backingPlane.position.y = 1.6;
  }
  backingPlane.renderOrder = 1;
  backingPlane.frustumCulled = false;
  root.add(backingPlane);

  // L2: Lush colorful stained-glass floor light projection (broad wash + large vivid jewel pools, NO outer ring)
  const projMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: roseTex },
      uTime: { value: 0 },
      uRot: { value: 0 },
      uReveal: { value: 0 },
      uPulse: { value: 0 },
      uErode: { value: 0 },
      uOpacity: { value: 1 },
      uCobalt: colUniform(0x2563eb),
      uViolet: colUniform(0x8b5cf6),
      uMagenta: colUniform(0xec4899),
      uCyan: colUniform(0x06b6d4),
      uGold: colUniform(0xf59e0b),
    },
    vertexShader: PLANE_UV_VS,
    fragmentShader: STAINED_PROJECTION_FS,
  });
  const floorProj = new THREE.Mesh(new THREE.PlaneGeometry(floorW, floorH), projMat);
  if (ctx.is3D) {
    floorProj.rotation.x = -Math.PI / 2;
    floorProj.position.y = 2.6;
  }
  floorProj.renderOrder = 2;
  floorProj.frustumCulled = false;
  root.add(floorProj);

  // L3: 3D Sculpted Aerial Stained-Glass Portal (rendered BEHIND the pouring beams so beams visibly burst OUT of its front face!)
  const portalGroup = new THREE.Group();
  portalGroup.position.copy(portalCenter);
  portalGroup.position.y += 2.0;
  if (ctx.is3D) {
    const basis = new THREE.Matrix4().makeBasis(portalRight, portalUp, portalNormal);
    portalGroup.quaternion.setFromRotationMatrix(basis);
  }
  root.add(portalGroup);

  // 3D Stone & Magic Bezel Torus (real 3D thickness around the stained glass)
  const bezelMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 1 },
      uBase: colUniform(0x161030),
      uRim: colUniform(0x818cf8),
    },
    vertexShader: PORTAL_FRAME_VS,
    fragmentShader: PORTAL_FRAME_FS,
  });
  const bezelTorus = new THREE.Mesh(new THREE.TorusGeometry(portalRadius * 0.99, 7.5, 12, 48), bezelMat);
  bezelTorus.renderOrder = 3;
  bezelTorus.frustumCulled = false;
  portalGroup.add(bezelTorus);

  // Stained-glass Rose Window disc seated inside the 3D bezel
  const portalMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uMap: { value: roseTex },
      uTime: { value: 0 },
      uRot: { value: 0 },
      uReveal: { value: 0 },
      uPulse: { value: 0 },
      uErode: { value: 0 },
      uOpacity: { value: 1 },
      uBlue: colUniform(0x2563eb),
      uCyan: colUniform(0x38bdf8),
      uMagenta: colUniform(0xd946ef),
    },
    vertexShader: PLANE_UV_VS,
    fragmentShader: ROSE_WINDOW_FS,
  });
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(portalRadius * 1.98, portalRadius * 1.98), portalMat);
  portalPlane.renderOrder = 3;
  portalPlane.frustumCulled = false;
  portalGroup.add(portalPlane);

  // Floating 3D outer halo ring offset 14px in FRONT of the glass (+Z in portal space) for unmistakable 3D depth
  const frontRingMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 0.72 },
      uBase: colUniform(0x38bdf8),
      uRim: colUniform(0xe879f9),
    },
    vertexShader: PORTAL_FRAME_VS,
    fragmentShader: PORTAL_FRAME_FS,
  });
  const frontRing = new THREE.Mesh(new THREE.TorusGeometry(portalRadius * 1.07, 2.4, 8, 48), frontRingMat);
  frontRing.position.z = 14;
  frontRing.renderOrder = 4;
  frontRing.frustumCulled = false;
  portalGroup.add(frontRing);

  // L4: Volumetric colored cathedral light beams (rendered IN FRONT of the portal, order 5..7, pouring OUT of it!)
  // Uses a normal-blended chromatic volume layer + additive color cone + interior 3D cross sheets for unmistakable hue & 3D volume
  const makeRayMat = (seed: number, alpha: number, isSheet: boolean, additive: boolean) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uRot: { value: 0 },
        uDescend: { value: 0 },
        uOpacity: { value: alpha },
        uLayerSeed: { value: seed },
        uIsSheet: { value: isSheet ? 1.0 : 0.0 },
        uCobalt: colUniform(0x1d4ed8),
        uViolet: colUniform(0x7c3aed),
        uMagenta: colUniform(0xec4899),
        uCyan: colUniform(0x06b6d4),
        uGold: colUniform(0xf59e0b),
      },
      vertexShader: CATHEDRAL_RAY_VS,
      fragmentShader: CATHEDRAL_RAY_FS,
    });

  const rays: Array<{ mat: THREE.ShaderMaterial; baseAlpha: number }> = [];

  // 1) Soft translucent chromatic volume cone (NormalBlending keeps deep jewel hues vivid & prevents white washout)
  const outerColorMat = makeRayMat(0.0, 0.34, false, false);
  const outerColorMesh = new THREE.Mesh(
    createPortalBeamGeo(radius * 0.94, portalRadius * 0.92, beamOrigin, portalRight, portalUp, 44, 12),
    outerColorMat,
  );
  outerColorMesh.position.y = 2.0;
  outerColorMesh.renderOrder = 5;
  outerColorMesh.frustumCulled = false;
  root.add(outerColorMesh);
  rays.push({ mat: outerColorMat, baseAlpha: 0.34 });

  // 2) Luminous outer stained-glass ray shafts (Additive, controlled intensity so colors stay vivid, not white)
  const outerAddMat = makeRayMat(0.0, 0.44, false, true);
  const outerAddMesh = new THREE.Mesh(
    createPortalBeamGeo(radius * 0.90, portalRadius * 0.88, beamOrigin, portalRight, portalUp, 44, 12),
    outerAddMat,
  );
  outerAddMesh.position.y = 2.0;
  outerAddMesh.renderOrder = 6;
  outerAddMesh.frustumCulled = false;
  root.add(outerAddMesh);
  rays.push({ mat: outerAddMat, baseAlpha: 0.44 });

  // 3) 2 orthogonal 3D interior volumetric cross-sheets (Guide 42 §8-②) giving true solid 3D beam volume
  for (let i = 0; i < 2; i++) {
    const sheetMat = makeRayMat(1.2 + i * 2.1, 0.36, true, true);
    const sheetMesh = new THREE.Mesh(
      createInteriorRaySheetGeo(radius * 0.72, portalRadius * 0.74, beamOrigin, portalRight, portalUp, i * (Math.PI / 2) + 0.35, 10),
      sheetMat,
    );
    sheetMesh.position.y = 2.0;
    sheetMesh.renderOrder = 6;
    sheetMesh.frustumCulled = false;
    root.add(sheetMesh);
    rays.push({ mat: sheetMat, baseAlpha: 0.36 });
  }

  return {
    root,
    duration,
    update(t) {
      // Phase 1 (0..0.24s): 3D stained-glass magic circle opens high in the northern sky
      const portalReveal = easeOutCubic(clamp(t / 0.24, 0, 1)) * 1.06;
      const portalScale = 0.72 + 0.28 * easeOutCubic(clamp(t / 0.22, 0, 1));
      // Phase 2 (0.08..0.34s): Broad chromatic light beams burst forward out of the portal
      const descend = easeOutCubic(clamp((t - 0.08) / 0.26, 0, 1));
      // Phase 3 (0.18..0.52s): Lush colorful stained-glass light pools spread across the floor
      const floorReveal = easeOutCubic(clamp((t - 0.18) / 0.34, 0, 1)) * 1.06;

      // Graceful synchronized rotation across portal, beams, and floor light projection
      const rot = t * 0.22;

      const beamFadeIn = clamp((t - 0.08) / 0.14, 0, 1);
      const beamOut = fadeOut(t, duration - 0.85, duration - 0.18);
      const floorOut = fadeOut(t, duration - 0.72, duration);
      const portalOut = fadeOut(t, duration - 0.60, duration);
      const portalAlpha = clamp(t / 0.12, 0, 1) * portalOut;
      const erode = clamp((t - (duration - 0.72)) / 0.72, 0, 1);
      const pulse = easeOutCubic((t % tick) / tick);
      const breathe = 0.92 + 0.08 * Math.sin(t * 2.6);

      backingPlane.material.uniforms.uOpacity.value = 0.36 * clamp((t - 0.18) / 0.24, 0, 1) * floorOut;

      projMat.uniforms.uTime.value = t;
      projMat.uniforms.uRot.value = rot;
      projMat.uniforms.uReveal.value = floorReveal;
      projMat.uniforms.uPulse.value = pulse;
      projMat.uniforms.uErode.value = erode;
      projMat.uniforms.uOpacity.value = clamp((t - 0.18) / 0.18, 0, 1) * floorOut;

      portalGroup.scale.setScalar(portalScale);
      bezelMat.uniforms.uOpacity.value = portalAlpha * 0.95;
      frontRingMat.uniforms.uOpacity.value = portalAlpha * 0.72 * breathe;
      frontRing.rotation.z = -rot * 1.3;

      portalMat.uniforms.uTime.value = t;
      portalMat.uniforms.uRot.value = rot;
      portalMat.uniforms.uReveal.value = portalReveal;
      portalMat.uniforms.uPulse.value = pulse;
      portalMat.uniforms.uErode.value = clamp((t - (duration - 0.62)) / 0.62, 0, 1);
      portalMat.uniforms.uOpacity.value = portalAlpha;

      for (const ray of rays) {
        ray.mat.uniforms.uTime.value = t;
        ray.mat.uniforms.uRot.value = rot;
        ray.mat.uniforms.uDescend.value = descend;
        ray.mat.uniforms.uOpacity.value = ray.baseAlpha * breathe * beamFadeIn * beamOut;
      }
    },
  };
}

/** Builds a remade Mage 3D VFX effect, or returns null for events handled by other modules. */
export function createMageEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'projectile':
      if (ev.vfxId === 'mage_giant_ball') return magicBallShot(ev, GIANT_BALL_SCALE);
      return ev.vfxId === 'mage_magic_ball' ? magicBallShot(ev) : null;
    case 'expire':
      if (ev.vfxId === 'mage_giant_ball') {
        // the cross-stars of a basic hit, as wide as the burst reaches (they fly out to about 42)
        const burst = magicBallImpact({ kind: 'impact', vfxId: ev.vfxId, x: ev.x, y: ev.y }, ctx);
        burst.root.position.set(0, 0, 0);
        burst.root.scale.setScalar(GIANT_BALL_BURST_RADIUS / 42);
        return burst;
      }
      return ev.vfxId === 'mage_magic_ball' ? magicBallExpire(ev, ctx) : null;
    case 'lob':
      return ev.vfxId === 'mage_potion_toss' ? magePotionLob(ev, ctx) : null;
    case 'impact':
      if (ev.vfxId === 'mage_magic_ball') return magicBallImpact(ev, ctx);
      if (ev.vfxId === 'mage_giant_ball') {
        // it strikes again and again, so each hit stays small
        const hit = magicBallImpact(ev, ctx);
        hit.root.scale.setScalar(0.6);
        return hit;
      }
      if (ev.vfxId === 'mage_potion_toss') return magePotionImpact(ev, ctx);
      return null;
    case 'zone':
      if (ev.vfxId === 'mage_potion_toss') return magePotionPuddle(ev, ctx);
      if (ev.vfxId === 'mage_rose_cathedral') return mageRoseCathedralZone(ev, ctx);
      return null;
    case 'scatter':
      return ev.vfxId === 'witch_scatter' ? mageButterflyScatter(ev, ctx) : null;
    default:
      return null;
  }
}
