import * as THREE from 'three';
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

/** Exact 4-color sparkle palette requested by the user: white, yellow, light lavender, soft sky blue. */
const SPARKLE_PALETTE = [
  0xffffff, // white
  0xffe97d, // warm yellow
  0xd8b4fe, // light lavender
  0xa5f3fc, // soft sky blue
] as const;

const MAGE_COLORS = {
  deepPlum: 0x361059,
  amethyst: 0x762eb8,
  lavender: 0xd8b4fe,
  milkyPink: 0xefd0ff,
  skyBlue: 0x8be9fd,
  warmYellow: 0xffe46b,
  white: 0xffffff,
  darkBacking: 0x1a0633,
} as const;

const colUniform = (hex: number) => ({ value: new THREE.Color(hex) });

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

const GLSL_NOISE = /* glsl */ `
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
    vec3 rimCol = mix(uMilky, uSky, 0.45 + 0.35 * sin(sp.x * 3.0 + uTime * 3.5));
    bodyCol += rimCol * fresnel * 0.78;

    // Crisp anti-aliased perfect sphere edge
    float alpha = smoothstep(0.0, 0.11, ndv) * (0.94 + 0.06 * fresnel) * uOpacity;
    gl_FragColor = vec4(bodyCol, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/** L3 Wavering shimmering outer aura rim wrapping cleanly outside the perfect crystal sphere. */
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

    // Gentle silky organic ripples riding just outside the perfect spherical silhouette
    float n = fbm(vec2(cos(ang), sin(ang)) * 2.4 + vec2(uTime * 1.8, -uTime * 1.4));
    float wave = 0.020 * sin(ang * 5.0 + uTime * 7.2)
               + 0.015 * sin(ang * 8.0 - uTime * 10.6)
               + 0.010 * sin(ang * 13.0 + uTime * 14.4)
               + 0.024 * (n - 0.5);

    // Sphere radius 15.0 inside a 56px quad -> normalized boundary r ≈ 0.54
    float r0 = 0.555 + wave;
    float d = r - r0;
    // Keep the sphere interior completely unobstructed so the crystal detail stays vivid!
    float outsideMask = smoothstep(0.47, 0.545, r);

    // Silky luminous wavering rim + wispy shimmering outer aura
    float filament = exp(-pow(d / 0.042, 2.0)) * outsideMask;
    float outerWisp = exp(-pow((d - 0.075) / 0.095, 2.0)) * (0.40 + 0.60 * n) * outsideMask;

    // Sparkling bright pinpoint glints dancing around the wavering outline
    float beadA = pow(0.5 + 0.5 * sin(ang * 6.0 + uTime * 9.0), 12.0);
    float beadB = pow(0.5 + 0.5 * sin(ang * 9.0 - uTime * 12.0 + 1.5), 14.0);
    float shimmer = (beadA + beadB * 0.9) * exp(-pow((d - 0.03) / 0.06, 2.0)) * outsideMask;

    float edgeFade = 1.0 - smoothstep(0.84, 1.0, r);
    vec3 rimCol = mix(uPurple, uLavender, clamp(filament * 0.85 + outerWisp * 0.5, 0.0, 1.0));
    rimCol = mix(rimCol, uSky, 0.36 * (0.5 + 0.5 * sin(ang * 3.0 - uTime * 4.5)));
    rimCol += mix(vec3(1.0), uGold, 0.42 * beadB) * (filament * 0.38 + shimmer * 1.15);

    float alpha = (filament * 0.82 + outerWisp * 0.46 + shimmer * 0.92) * edgeFade * uOpacity;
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

/** Razor-sharp 4-point cross-star sparkle shader (white / yellow / lavender / sky blue). */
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
    float twinkle = 0.76 + 0.24 * sin(uTime * 19.0 + uPhase);

    // Primary sharp concave 4-point cross-star
    float mainStar = sharpCrossStar(vUv, 0.90, 0.40);
    // Crisp inner needle spine along X & Y axes for unmistakable sharp-star readability
    float needleH = exp(-abs(vUv.y) * 18.0) * (1.0 - smoothstep(0.0, 0.92, abs(vUv.x)));
    float needleV = exp(-abs(vUv.x) * 18.0) * (1.0 - smoothstep(0.0, 0.92, abs(vUv.y)));
    float needles = max(needleH, needleV) * 0.85;

    // Subtle 45-degree inner diamond glint
    vec2 diag = vec2(vUv.x + vUv.y, vUv.y - vUv.x) * 0.7071;
    float subStar = sharpCrossStar(diag, 0.34, 0.48) * 0.55;

    // Hot white pinpoint core + soft colored sparkle halo
    float core = exp(-r * r * 26.0);
    float halo = exp(-r * r * 5.2) * 0.36;

    float shape = clamp(max(mainStar, max(needles, subStar)) + core * 0.85, 0.0, 1.0);
    vec3 col = mix(uColor, vec3(1.0), clamp(core * 0.92 + mainStar * 0.35, 0.0, 1.0));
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
 * Stylized billowing stardust cluster cloud ("별무리 같은 반짝이는 파티클이 뭉쳐서 뭉게뭉게 피어오르는 무리").
 * Soft puffy cosmic cloud lobes filled with dense glittering micro-stardust + Alpha Erosion dissipation.
 */
const STAR_CLOUD_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uErode;
  uniform float uOpacity;
  uniform float uSeed;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uTint;
  uniform vec3 uGold;

  ${GLSL_NOISE}

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;

    // Puffy organic cloud contour ("뭉게뭉게")
    vec2 p = vUv * 2.2 + vec2(uSeed * 7.3, uSeed * 4.1);
    float n1 = fbm(p - vec2(0.0, uTime * 0.7));
    float n2 = fbm(p * 2.1 + vec2(uTime * 0.5, -uTime * 0.6));
    float puffField = (1.0 - smoothstep(0.18, 0.94, r + (n1 - 0.5) * 0.38));

    // Alpha erosion with luminous sparkling rim
    float density = puffField * (0.62 + 0.58 * n2);
    float cloudAlpha = smoothstep(uErode, uErode + 0.24, density);
    float burnEdge = smoothstep(uErode, uErode + 0.14, density) * (1.0 - smoothstep(uErode + 0.14, uErode + 0.28, density));

    // Dense glittering micro-stardust grains & miniature cross-glints packed inside the cloud
    vec2 cell = floor((vUv * 8.5 + vec2(uSeed * 13.0, uSeed * 5.0)));
    vec2 local = fract(vUv * 8.5 + vec2(uSeed * 13.0, uSeed * 5.0)) * 2.0 - 1.0;
    float sHash = hash21(cell);
    float sTwinkle = 0.55 + 0.45 * sin(uTime * 16.0 + sHash * 37.0);
    float miniStar = sharpCrossStar(local, 0.58, 0.46) * step(0.42, sHash) * sTwinkle;

    vec2 fineCell = floor(vUv * 16.0 + vec2(uSeed * 19.0, -uTime * 0.6));
    float fineHash = hash21(fineCell);
    float fineDust = smoothstep(0.68, 0.96, fineHash) * (0.5 + 0.5 * sin(uTime * 22.0 + fineHash * 50.0));

    // Soft puffy cloud gradient: rich deep-violet shadow core -> pastel lavender/sky puffy outer rim
    vec3 col = mix(uDeep, uMid, clamp(n2 * 0.72 + 0.18, 0.0, 1.0));
    col = mix(col, uTint, clamp(smoothstep(0.28, 0.86, r) * 0.68 + burnEdge * 0.65, 0.0, 1.0));

    // Add glittering multi-color stardust sparkles across the cloud
    vec3 starTint = mix(vec3(1.0), mix(uGold, uTint, step(0.62, sHash)), 0.56);
    col += starTint * (miniStar * 1.05 + fineDust * 0.62) * (0.45 + 0.55 * puffField);
    col += vec3(1.0, 0.96, 1.0) * burnEdge * 0.36;

    float a = clamp(cloudAlpha * 0.64 + miniStar * puffField * 0.62, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

// ---------------------------------------------------------------------------------------------- mesh builders

function makeBillboard(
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
function magicBallShot(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>): VfxEffect {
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

  // L3: Wavering shimmering outer aura rim wrapping cleanly around the perfect sphere silhouette
  const rimHalo = makeBillboard(
    orbGroup,
    56,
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
      const tailFade = fadeOut(t, life - 0.06, life);

      orbGroup.scale.setScalar(scalePop);

      backing.material.uniforms.uOpacity.value = 0.56 * tailFade;
      coreMat.uniforms.uTime.value = t;
      coreMat.uniforms.uOpacity.value = tailFade;
      rimHalo.material.uniforms.uTime.value = t;
      rimHalo.material.uniforms.uOpacity.value = (0.9 + 0.1 * Math.sin(t * 16)) * tailFade;

      const wakeIn = clamp(t / 0.06, 0, 1);
      wakeMat.uniforms.uTime.value = t;
      wakeMat.uniforms.uOpacity.value = 0.58 * wakeIn * tailFade;

      for (let i = 0; i < wakeStars.length; i++) {
        const s = wakeStars[i];
        const cycle = (t * 2.4 + i * 0.19) % 1;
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
  const duration = 0.62;
  const seedRot = (hashSeed(ev.x, ev.y) - 0.5) * 0.65;

  // Compact bubble-pop ring + soft core flash
  const popRing = makeBillboard(
    root,
    72,
    MAGIC_RING_FS,
    {
      uRadius: { value: 0.28 },
      uWidth: { value: 0.14 },
      uColor: colUniform(MAGE_COLORS.lavender),
      uCore: colUniform(MAGE_COLORS.white),
    },
    { additive: true, order: 3, viewZ: 6 },
  );

  const coreFlash = makeStarParticle(root, 40, MAGE_COLORS.white, 0.1, { order: 5, viewZ: 10 });

  // Small, modest curated cluster (9 crisp sharp 4-point cross-stars across all 4 colors)
  const specs = [
    { ang: 0.25, dist: 46, yLift: 12, zSpread: 8, size: 22.0, color: SPARKLE_PALETTE[0], phase: 0.4, delay: 0.0 },
    { ang: 1.38, dist: 40, yLift: 18, zSpread: -6, size: 20.0, color: SPARKLE_PALETTE[1], phase: 1.7, delay: 0.01 },
    { ang: 2.52, dist: 48, yLift: 8, zSpread: 6, size: 21.0, color: SPARKLE_PALETTE[2], phase: 2.8, delay: 0.0 },
    { ang: 3.72, dist: 42, yLift: 4, zSpread: -8, size: 19.5, color: SPARKLE_PALETTE[3], phase: 4.1, delay: 0.02 },
    { ang: 4.95, dist: 44, yLift: 10, zSpread: 7, size: 18.5, color: SPARKLE_PALETTE[0], phase: 5.2, delay: 0.01 },
    { ang: 0.85, dist: 28, yLift: 15, zSpread: -4, size: 14.5, color: SPARKLE_PALETTE[3], phase: 2.1, delay: 0.03 },
    { ang: 2.02, dist: 31, yLift: 11, zSpread: 5, size: 14.0, color: SPARKLE_PALETTE[1], phase: 3.5, delay: 0.02 },
    { ang: 3.18, dist: 29, yLift: 6, zSpread: 4, size: 15.0, color: SPARKLE_PALETTE[2], phase: 0.9, delay: 0.03 },
    { ang: 5.65, dist: 32, yLift: 14, zSpread: -5, size: 13.5, color: SPARKLE_PALETTE[0], phase: 4.8, delay: 0.02 },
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

      // Quick translucent pop ring (0..0.24s)
      const ringU = clamp(t / 0.24, 0, 1);
      popRing.material.uniforms.uTime.value = t;
      popRing.material.uniforms.uRadius.value = 0.26 + 0.62 * easeOutCubic(ringU);
      popRing.material.uniforms.uWidth.value = 0.14 * (1 - ringU * 0.55);
      popRing.material.uniforms.uOpacity.value = (1 - ringU) ** 1.4 * 0.82;

      // Brief center pop star (0..0.14s)
      const fFade = fadeOut(t, 0, 0.14);
      coreFlash.scale.setScalar(0.65 + (1 - fFade) * 0.75);
      coreFlash.material.uniforms.uTime.value = t;
      coreFlash.material.uniforms.uOpacity.value = fFade * 0.95;

      // Drag Spike dispersion: snappy initial scatter, then weightless twinkle & fade
      for (const s of stars) {
        const lt = Math.max(0, t - s.delay);
        const lu = clamp(lt / (duration - s.delay), 0, 1);
        const drag = 1 - Math.exp(-5.8 * lu);
        s.mesh.position.set(s.dx * drag, s.dy * drag + lu * 6, s.dz * drag);
        const popScale = clamp(lu / 0.14, 0, 1) * (1 - Math.max(0, lu - 0.55) / 0.45 * 0.45);
        s.mesh.scale.setScalar(popScale);
        s.mesh.material.uniforms.uTime.value = t;
        s.mesh.material.uniforms.uOpacity.value = (1 - lu ** 1.65) * clamp(lu / 0.08, 0, 1);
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
  // Anchor at enemy torso height (matching Magic Ball flight height ~52px), slightly forward in 3D so cluster pops cleanly
  root.position.set(ev.x, ctx.is3D ? 50 : -(ev.y - 50), ctx.is3D ? 10 : 0);
  const duration = 0.74;
  // Subtle deterministic orientation offset so every hit looks intentionally sculpted
  const rotBias = (hashSeed(ev.x, ev.y) - 0.5) * 0.52;

  // L1: Deep royal-violet nebula backing behind the star-cluster
  const backing = makeBillboard(
    root,
    118,
    BACKING_FS,
    { uColor: colUniform(MAGE_COLORS.darkBacking) },
    { additive: false, order: 1, viewZ: -8 },
  );

  // L2: 6 curated billowing stardust clouds ("뭉게뭉게" overlapping star-cluster silhouette)
  const cloudSpecs = [
    { ang: 0.0, dist: 0, size: 68, tint: MAGE_COLORS.milkyPink, seed: 0.13, delay: 0.0, zOff: 2 },
    { ang: 0.42, dist: 24, size: 56, tint: MAGE_COLORS.lavender, seed: 0.37, delay: 0.015, zOff: 5 },
    { ang: 1.56, dist: 27, size: 52, tint: MAGE_COLORS.skyBlue, seed: 0.61, delay: 0.025, zOff: -3 },
    { ang: 2.74, dist: 25, size: 58, tint: MAGE_COLORS.milkyPink, seed: 0.83, delay: 0.01, zOff: 4 },
    { ang: 3.92, dist: 23, size: 50, tint: MAGE_COLORS.lavender, seed: 0.29, delay: 0.02, zOff: -4 },
    { ang: 5.18, dist: 26, size: 54, tint: MAGE_COLORS.skyBlue, seed: 0.71, delay: 0.03, zOff: 3 },
  ];
  const clouds = cloudSpecs.map((c) => {
    const a = c.ang + rotBias;
    return {
      ...c,
      tx: Math.cos(a) * c.dist,
      ty: Math.sin(a) * c.dist * 0.88 + 4,
      tz: ctx.is3D ? c.zOff : 0,
      mesh: makeBillboard(
        root,
        c.size,
        STAR_CLOUD_FS,
        {
          uErode: { value: 0.05 },
          uSeed: { value: c.seed },
          uDeep: colUniform(MAGE_COLORS.deepPlum),
          uMid: colUniform(MAGE_COLORS.amethyst),
          uTint: colUniform(c.tint),
          uGold: colUniform(MAGE_COLORS.warmYellow),
        },
        { additive: false, order: 2, viewZ: c.zOff },
      ),
    };
  });

  // L3: Crisp impact flash + hero sharp 4-point cross-star flare at center
  const heroStar = makeStarParticle(root, 78, MAGE_COLORS.white, 0.0, { order: 8, viewZ: 14 });
  const subHeroStar = makeStarParticle(root, 50, MAGE_COLORS.warmYellow, 1.2, { order: 7, viewZ: 13, rot: Math.PI / 4 });

  // L4: Compact shimmering magic shockwave ring
  const shockRing = makeBillboard(
    root,
    124,
    MAGIC_RING_FS,
    {
      uRadius: { value: 0.16 },
      uWidth: { value: 0.11 },
      uColor: colUniform(MAGE_COLORS.lavender),
      uCore: colUniform(MAGE_COLORS.white),
    },
    { additive: true, order: 4, viewZ: 6 },
  );

  // L5: Dense curated 3-tier constellation of 22 sharp 4-point cross-stars billowing together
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
    // Tier 1 (5 Hero outer cross-stars framing the billowing cluster)
    { ang: 0.30, r0: 14, r1: 58, lift: 12, size: 28.0, color: SPARKLE_PALETTE[0], phase: 0.2, delay: 0.01, zOff: 12 },
    { ang: 1.48, r0: 12, r1: 54, lift: 18, size: 27.0, color: SPARKLE_PALETTE[1], phase: 1.6, delay: 0.02, zOff: 10 },
    { ang: 2.68, r0: 14, r1: 60, lift: 10, size: 26.5, color: SPARKLE_PALETTE[2], phase: 2.9, delay: 0.01, zOff: 11 },
    { ang: 3.86, r0: 12, r1: 52, lift: 3, size: 25.5, color: SPARKLE_PALETTE[3], phase: 4.3, delay: 0.02, zOff: 9 },
    { ang: 5.14, r0: 14, r1: 56, lift: 8, size: 26.0, color: SPARKLE_PALETTE[1], phase: 5.4, delay: 0.01, zOff: 12 },
    // Tier 2 (9 Mid cross-stars clustered tightly across the billowing puffs — creates the dense "별무리" feel!)
    { ang: 0.02, r0: 8, r1: 36, lift: 6, size: 19.0, color: SPARKLE_PALETTE[2], phase: 0.8, delay: 0.02, zOff: 13 },
    { ang: 0.78, r0: 10, r1: 40, lift: 15, size: 20.5, color: SPARKLE_PALETTE[3], phase: 2.1, delay: 0.01, zOff: 11 },
    { ang: 1.18, r0: 8, r1: 32, lift: 13, size: 18.0, color: SPARKLE_PALETTE[0], phase: 3.4, delay: 0.03, zOff: 14 },
    { ang: 1.98, r0: 10, r1: 42, lift: 16, size: 19.5, color: SPARKLE_PALETTE[1], phase: 4.6, delay: 0.02, zOff: 10 },
    { ang: 2.34, r0: 7, r1: 30, lift: 10, size: 17.5, color: SPARKLE_PALETTE[3], phase: 5.7, delay: 0.03, zOff: 13 },
    { ang: 3.20, r0: 10, r1: 38, lift: 5, size: 19.0, color: SPARKLE_PALETTE[0], phase: 1.1, delay: 0.02, zOff: 12 },
    { ang: 4.32, r0: 9, r1: 37, lift: 2, size: 18.5, color: SPARKLE_PALETTE[1], phase: 2.5, delay: 0.02, zOff: 11 },
    { ang: 4.78, r0: 8, r1: 31, lift: 6, size: 17.5, color: SPARKLE_PALETTE[2], phase: 3.9, delay: 0.03, zOff: 14 },
    { ang: 5.72, r0: 10, r1: 40, lift: 10, size: 19.5, color: SPARKLE_PALETTE[3], phase: 5.0, delay: 0.01, zOff: 12 },
    // Tier 3 (8 Fine stardust sparkles rising gently as the billow lingers)
    { ang: 0.55, r0: 5, r1: 26, lift: 22, size: 13.5, color: SPARKLE_PALETTE[1], phase: 1.3, delay: 0.04, zOff: 14 },
    { ang: 1.25, r0: 6, r1: 29, lift: 26, size: 12.5, color: SPARKLE_PALETTE[0], phase: 2.7, delay: 0.05, zOff: 9 },
    { ang: 1.80, r0: 5, r1: 23, lift: 24, size: 13.0, color: SPARKLE_PALETTE[2], phase: 4.0, delay: 0.04, zOff: 14 },
    { ang: 2.95, r0: 6, r1: 28, lift: 18, size: 12.5, color: SPARKLE_PALETTE[3], phase: 5.2, delay: 0.05, zOff: 10 },
    { ang: 3.55, r0: 5, r1: 25, lift: 16, size: 13.0, color: SPARKLE_PALETTE[0], phase: 0.6, delay: 0.04, zOff: 13 },
    { ang: 4.15, r0: 6, r1: 27, lift: 14, size: 12.0, color: SPARKLE_PALETTE[2], phase: 1.9, delay: 0.05, zOff: 9 },
    { ang: 5.02, r0: 5, r1: 24, lift: 19, size: 13.5, color: SPARKLE_PALETTE[1], phase: 3.1, delay: 0.04, zOff: 14 },
    { ang: 5.95, r0: 6, r1: 28, lift: 21, size: 12.5, color: SPARKLE_PALETTE[3], phase: 4.5, delay: 0.05, zOff: 11 },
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

      // L1 Dark Backing swells smoothly and dissolves with the cloud
      const backPop = 0.45 + 0.72 * (1 - Math.exp(-6.5 * u));
      backing.scale.setScalar(backPop);
      backing.material.uniforms.uOpacity.value = 0.62 * clamp(u / 0.08, 0, 1) * fadeOut(t, 0.24, duration);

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

/** Builds a remade Mage 3D VFX effect, or returns null for events handled by other modules. */
export function createMageEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'projectile':
      return ev.vfxId === 'mage_magic_ball' ? magicBallShot(ev) : null;
    case 'expire':
      return ev.vfxId === 'mage_magic_ball' ? magicBallExpire(ev, ctx) : null;
    case 'impact':
      return ev.vfxId === 'mage_magic_ball' ? magicBallImpact(ev, ctx) : null;
    default:
      return null;
  }
}
