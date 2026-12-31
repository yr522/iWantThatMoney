import * as THREE from 'three';
import { MAGE_ROSE_CATHEDRAL_SKILL, ROSE_WINDOW_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { LIGHTS } from './mageStarVfx';
import { GLSL_NOISE } from './mageVfx';
import type { VfxEffect } from './witchVfx';

/**
 * 마법사 C 「스테인드글라스의 개화」, 3D room only: a flower-shaped stained-glass window lights up on the floor, pillars
 * of its colours stand on the petals and turn with it, then swell for the second attack. At last the window cracks,
 * a few splinters hop off the cracks, and it fades as it lies.
 * Colours are those of 시약 투척. Units are combat px around the centre of the window; +Y up.
 */

const TAU = Math.PI * 2;
const { built: BUILT, swell: SWELL, crack: CRACK, shatter: SHATTER } = ROSE_WINDOW_SEC;
const STRIKES = MAGE_ROSE_CATHEDRAL_SKILL.fx?.zone?.strikes ?? [];
const FADE_SEC = 0.5;
const PETALS = 8;
const TURN = { slow: 0.28, fast: 0.6 };
/** Half widths; even the thick ones stay on their petals. */
const PILLAR = { first: 21, second: 40, at: 0.66, flame: 215 };

/** The three potions from deep to pale. Pale panes are the ones the light behind bleaches. */
const VIOLET = [0x4a16a8, 0x7c2ae8, 0xa855f7, 0xe2beff];
const SKY = [0x0369a1, 0x1a8fe0, 0x38bdf8, 0xbae6fd];
const GOLD = [0xb45309, 0xfbbf24, 0xffd54f, 0xfef08a];
/** Round the flower: violet everywhere, blue and gold taking turns between. */
const PETAL_GLASS = [VIOLET, SKY, VIOLET, GOLD, VIOLET, SKY, VIOLET, GOLD];

const ratio = (t: number, from: number, to: number) => THREE.MathUtils.clamp((t - from) / (to - from), 0, 1);
const easeOut = (x: number, power = 3) => 1 - (1 - x) ** power;

function scatter(seed: number) {
  let s = seed * 9301 + 49297;
  return (min = 0, max = 1) => {
    s = (s * 9301 + 49297) % 233280;
    return min + (s / 233280) * (max - min);
  };
}

type Point = [number, number];
interface Pane {
  outline: Point[];
  /** null: the dark frame that holds the panes */
  tint: THREE.Color | null;
}

const spin = ([x, y]: Point, a: number): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
/** Half the width of a petal at `u` from the centre. */
const petalHalf = (u: number) => (u > 0.72 ? 0.25 * Math.sqrt(Math.max(0, 1 - ((u - 0.72) / 0.28) ** 2)) : 0.07 + 0.18 * THREE.MathUtils.smoothstep(u, 0.3, 0.72));
const GEM = { at: 0.845, size: 0.06 };

/** The flower window, radius 1, after a Gothic rose window: a dark frame, and in it eight petals of a few large panes. */
function flowerPanes(): Pane[] {
  const r = scatter(5);
  const panes: Pane[] = [];
  const add = (outline: Point[], hue: number) => {
    const tint = new THREE.Color(hue);
    // no two panes of hand-made glass are the same
    tint.offsetHSL(r(-0.012, 0.012), 0, r(-0.04, 0.04));
    panes.push({ outline, tint });
  };
  const between = TAU / PETALS / 2;
  const reach = (a: number) => {
    const off = Math.abs(((a + between) % (between * 2)) - between);
    for (let d = 1; d > 0.7; d -= 0.005) {
      const gem = Math.hypot(d * Math.cos(between - off) - GEM.at, d * Math.sin(between - off)) < GEM.size + 0.012;
      if (gem || d * Math.sin(off) < petalHalf(d * Math.cos(off))) return d;
    }
    return 0.7;
  };
  panes.push({ outline: steps(0, TAU, 160).slice(0, -1).map((a) => spin([reach(a) + 0.02, 0], a)), tint: null });

  const rows = [0.37, 0.53, 0.69, 0.84, 0.99];
  const cols = [-0.93, -0.34, 0.34, 0.93];
  for (let k = 0; k < PETALS; k++) {
    const a = (k / PETALS) * TAU;
    const glass = PETAL_GLASS[k];
    const other = glass === VIOLET ? SKY : VIOLET;
    // every joint is a little off, as cut by hand
    const joints = rows.map((u, i) => cols.map((c, j): Point => [u + (i % 4 ? r(-0.022, 0.022) - 0.05 * c * c : 0) - (i === 4 ? 0.075 * c * c : 0), c + (j % 3 ? r(-0.09, 0.09) : 0)]));
    const edge = (p: Point, q: Point) => steps(0, 1, 4).map((v): Point => {
      const u = p[0] + (q[0] - p[0]) * v;
      return [u, (p[1] + (q[1] - p[1]) * v) * petalHalf(Math.min(u, 0.975))];
    });
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < cols.length - 1; j++) {
        const outline = [...edge(joints[i][j], joints[i + 1][j]), ...edge(joints[i + 1][j + 1], joints[i][j + 1])].map((p) => spin(p, a));
        const pale = j === 1 ? [3, 2, 2, 3][i] : r() < 0.18 ? 3 : i === 3 ? 1 : Math.floor(r(glass === GOLD ? 1 : 0, 2.6));
        add(outline, r() < 0.1 ? other[2] : glass[pale]);
      }
    }
    const mid = a + between;
    const sliver = (from: number, to: number) => {
      const half = (d: number) => Math.max(0.004, d * Math.sin(between) - petalHalf(d * Math.cos(between)) * 0.96 - 0.02);
      add([...steps(from, to, 4).map((d): Point => [d, half(d)]), ...steps(to, from, 4).map((d): Point => [d, -half(d)])].map((p) => spin(p, mid)), VIOLET[0]);
    };
    sliver(0.39, 0.52);
    sliver(0.52, 0.69);
    add(steps(0, TAU, 12).slice(0, -1).map((v) => spin([GEM.at + Math.cos(v) * GEM.size * 0.86, Math.sin(v) * GEM.size * 0.86], mid)), k % 2 ? SKY[2] : GOLD[2]);
    // the small flower at the heart
    const bud = (d: number) => 0.088 * Math.sqrt(Math.max(0, 1 - ((d - 0.235) / 0.105) ** 2)) * (0.62 + 1.6 * (d - 0.13));
    const ds = steps(0.132, 0.338, 8);
    add([...ds.map((d): Point => [d, bud(d)]), ...[...ds].reverse().map((d): Point => [d, -bud(d)])].map((p) => spin(p, mid)), k % 2 ? VIOLET[3] : VIOLET[2]);
  }
  add(steps(0, TAU, 20).slice(0, -1).map((v) => spin([0.108, 0], v)), GOLD[3]);
  return panes;
}

/** It cracks along the lines halfway between these points, radius 1. */
const PIECES: Point[] = (() => {
  const r = scatter(31);
  const ring = (n: number, far: number, from: number) => Array.from({ length: n }, (_, i): Point => spin([far + r(-0.07, 0.07), 0], from + ((i + r(-0.22, 0.22)) / n) * TAU));
  return [...ring(4, 0.3, 0.5), ...ring(9, 0.78, 0.1)];
})();

const GLASS_PARTS = { position: 3, aLead: 1, aSeed: 1, aTint: 3 };
type GlassData = Record<keyof typeof GLASS_PARTS, Float32Array>;
let glassData: GlassData | null = null;

/** The window as triangles, radius 1. */
function glassGeometry() {
  if (!glassData) {
    const r = scatter(23);
    const data: Record<keyof typeof GLASS_PARTS, number[]> = { position: [], aLead: [], aSeed: [], aTint: [] };
    for (const { outline, tint } of flowerPanes()) {
      const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
      const cy = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
      const seed = r();
      outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 1e-4) return;
        const lead = Math.abs((q[0] - p[0]) * (cy - p[1]) - (q[1] - p[1]) * (cx - p[0])) / len;
        for (const [x, y, d] of [[cx, cy, lead], [...p, 0], [...q, 0]]) {
          data.position.push(x, 0, y);
          data.aLead.push(tint ? d : -1);
          data.aSeed.push(seed);
          data.aTint.push(...(tint ?? new THREE.Color(0x120a2a)).toArray());
        }
      });
    }
    glassData = Object.fromEntries(Object.entries(data).map(([name, values]) => [name, new Float32Array(values)])) as GlassData;
  }
  const geo = new THREE.BufferGeometry();
  for (const name of Object.keys(GLASS_PARTS) as Array<keyof typeof GLASS_PARTS>) geo.setAttribute(name, new THREE.BufferAttribute(glassData![name], GLASS_PARTS[name]));
  return geo;
}

const GLASS_VS = /* glsl */ `
  attribute float aLead;
  attribute float aSeed;
  attribute vec3 aTint;
  uniform float uTurn;
  uniform float uRadius;
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;

  void main() {
    vec2 p = position.xz * uRadius;
    vHome = p;
    vTint = aTint;
    vLead = aLead < 0.0 ? -1.0 : aLead * uRadius;
    vSeed = aSeed;
    vec2 at = vec2(p.x * cos(uTurn) - p.y * sin(uTurn), p.x * sin(uTurn) + p.y * cos(uTurn));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at.x, 3.0, at.y, 1.0);
  }
`;

const GLASS_FS = /* glsl */ `
  uniform float uReveal;
  uniform float uLit;
  uniform float uPulse;
  uniform float uCrack;
  uniform float uFoot;
  uniform float uGone;
  uniform float uRadius;
  uniform vec2 uPieces[${PIECES.length}];
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  float bend(float x) { return abs(fract(x) - 0.5) - 0.25; }

  void main() {
    float r = length(vHome) / uRadius;
    float show = smoothstep(r * 0.75, r * 0.75 + 0.4, uReveal * 1.2);
    // plain clear colour, each pane a shade of its own, a little brighter in the middle where the light comes through
    float inside = smoothstep(0.8, 7.0, vLead);
    float light = 0.34 + 0.62 * uLit + 0.2 * uPulse;
    vec3 col = vTint * (0.72 + 0.28 * inside) * (0.88 + 0.24 * vSeed) * light;
    col = mix(col, mix(vTint, vec3(1.0), 0.75), inside * (uLit * 0.1 + uPulse * 0.1));

    // white hot where a pillar comes out of it
    float slice = ${(TAU / PETALS).toFixed(6)};
    float around = mod(atan(vHome.y, vHome.x) + slice * 0.5, slice) - slice * 0.5;
    float foot = length(vec2(r * cos(around) - ${PILLAR.at.toFixed(2)}, r * sin(around)));
    foot = uFoot > 0.0 ? exp(-foot * foot / (uFoot * uFoot)) : 0.0;

    // lead: a plain dark line, with a little coloured light spilling over it
    float lead = 1.0 - smoothstep(1.3, 2.3, vLead);
    vec3 bar = mix(vec3(0.03, 0.017, 0.08), vTint * 0.6, 0.16 * uLit + 0.1 * uPulse);
    if (vLead < 0.0) bar = vec3(0.02, 0.011, 0.06) + vec3(0.09, 0.035, 0.24) * (0.35 * uLit + 0.2 * uPulse);
    col = mix(col, bar, lead);
    col = mix(col, mix(vTint, vec3(1.0), 0.85), foot * foot * 0.95);

    // the cracks, straight with sharp bends as in glass: how far it is to the nearest one
    vec2 at = vHome + vec2(bend(dot(vHome, vec2(0.006, 0.019))) + 0.5 * bend(dot(vHome, vec2(-0.031, 0.022))), bend(dot(vHome, vec2(0.02, -0.007)) + 0.3) + 0.5 * bend(dot(vHome, vec2(0.024, 0.033)))) * 13.0;
    vec2 own = uPieces[0] * uRadius;
    for (int i = 1; i < ${PIECES.length}; i++) {
      vec2 other = uPieces[i] * uRadius;
      if (distance(at, other) < distance(at, own)) own = other;
    }
    float rim = 1e3;
    for (int i = 0; i < ${PIECES.length}; i++) {
      vec2 to = uPieces[i] * uRadius - own;
      if (dot(to, to) > 1.0) rim = min(rim, dot(own + to * 0.5 - at, normalize(to)));
    }
    // they run from the middle outwards
    float cracked = smoothstep(r * 0.8, r * 0.8 + 0.18, uCrack * 1.1);
    col = mix(col, vec3(0.9, 0.86, 1.0), (1.0 - smoothstep(0.35, 1.35, rim)) * cracked * 0.85);

    float a = show * (1.0 - uGone) * 0.95;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const PILLAR_VS = /* glsl */ `
  attribute float aPetal;
  uniform float uTurn;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uTime;
  uniform float uSince;
  uniform float uThick;
  uniform float uFar;
  uniform float uWall;
  uniform vec3 uTints[${PETALS}];
  varying float vUp;
  varying float vFace;
  varying float vPetal;
  varying float vAcross;
  varying float vBack;
  varying vec3 vTint;
  void main() {
    float a = aPetal * ${(TAU / PETALS).toFixed(6)} + uTurn;
    // it spreads where it bursts out of the glass
    float w = uWidth * (1.0 + 0.15 * exp(-position.y * 26.0));
    // only its near side is seen, so a full round would seem to stand in front of its petal: keep it shallow
    // the first ones are flames: they flare up one after another and sway at the tip
    float flame = 1.0 - uThick;
    float lit = clamp((uSince - aPetal * 0.03) / 0.3, 0.0, 1.0);
    float tall = uHeight * mix(1.0, lit * (2.0 - lit) * (1.0 + 0.05 * sin(uTime * 7.0 + aPetal * 2.4)), flame);
    float sway = flame * position.y * position.y * (7.0 * sin(uTime * 4.2 + aPetal * 1.9) + 3.0 * sin(uTime * 9.7 + aPetal * 3.1));
    vec3 p = vec3(cos(a) * uFar + position.x * w + sway, position.y * tall, max(sin(a) * uFar, uWall) + position.z * w * 0.3);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 up = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
    vec3 seen = normalize(-mv.xyz);
    seen = normalize(seen - up * dot(seen, up));
    vFace = dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), seen);
    vUp = position.y;
    vAcross = position.x;
    vBack = smoothstep(0.35, -0.75, sin(a));
    vPetal = aPetal;
    vTint = uTints[int(aPetal + 0.5)];
    gl_Position = projectionMatrix * mv;
  }
`;

/** The mesh is this much wider than the pillar: room for its colour to spill. */
const PILLAR_SPILL = 1.7;

const PILLAR_FS = /* glsl */ `
  uniform float uTime;
  uniform float uThick;
  uniform float uOpacity;
  uniform float uPulse;
  varying float vUp;
  varying float vFace;
  varying float vPetal;
  varying float vAcross;
  varying float vBack;
  varying vec3 vTint;
  ${GLSL_NOISE}
  void main() {
    float f = clamp(vFace, 0.0, 1.0);
    float x = sqrt(1.0 - f * f);
    // light too strong for the eye, as in 별 마법: the inside is white, and only towards the sides does its colour show,
    // pale at first, then full, then spilling out softly. dist: 1 = the pillar's radius
    // A flame is fullest low down and runs out into a point; everything is measured from that outline.
    float up = (vUp - 0.2) / 0.66;
    float outline = up < 0.0 ? 1.0 - 0.4 * up * up * 9.0 : 1.0 - pow(up, 1.5);
    float dist = x * ${PILLAR_SPILL.toFixed(2)} + (1.0 - outline) * (1.0 - uThick);
    float rush = vnoise(vec2(vAcross * 5.0 + vPetal * 9.0, vUp * 3.2 - uTime * 7.0)) * 0.6 + vnoise(vec2(vAcross * 13.0 + vPetal * 5.0, vUp * 5.0 - uTime * 12.0)) * 0.4 - 0.5;
    float d = dist - 0.12 * uPulse + rush * 0.3 * smoothstep(0.05, 0.5, dist);
    float white = 1.0 - smoothstep(0.34, 0.94, d);
    // light racing upwards leaves pale streaks of colour in the white; the far pillars keep more of theirs, for depth
    float streak = smoothstep(0.02, 0.3, rush) * smoothstep(0.04, 0.3, dist);
    vec3 col = mix(vTint, vec3(1.0), white * white * (1.0 - 0.4 * streak) * (1.0 - 0.82 * vBack) * mix(0.8, 1.0, uThick));
    float solid = 1.0 - smoothstep(0.72, 1.12, d);
    float spill = exp(-max(dist - 0.72, 0.0) * 3.4) * (1.0 - smoothstep(1.2, ${PILLAR_SPILL.toFixed(2)}, dist));
    float c = max(solid * (0.94 - 0.2 * vBack), spill * 0.7);
    float span = mix(0.35 + 0.65 * smoothstep(0.0, 0.3, vUp), 1.0 - smoothstep(0.7, 1.0, vUp), uThick) * mix(0.8, 1.0, uThick) * (1.0 - smoothstep(0.94, 1.0, vUp));
    // no hard rim where it meets the glass
    float a = c * span * smoothstep(0.0, 0.035, vUp) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // the spill is light, not paint: partly added
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(0.6, 1.0, solid));
  }
`;

/** Cross-shaped stars that rise inside the pillars. */
const STARS_PER_PILLAR = 9;

const STAR_VS = /* glsl */ `
  attribute vec2 aStar;
  uniform float uTime;
  uniform float uTurn;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uThick;
  uniform float uFar;
  uniform float uWall;
  uniform vec3 uTints[${PETALS}];
  varying vec2 vAt;
  varying float vShow;
  varying vec3 vTint;
  float rnd(float n) { return fract(sin(n * 91.7 + 3.1) * 43758.5453); }
  void main() {
    float id = aStar.y + aStar.x * 17.0;
    float go = uTime * mix(0.75, 1.15, rnd(id)) + rnd(id + 1.0);
    float u = fract(go);
    float turnId = id + floor(go) * 5.0;
    float w = uWidth / ${PILLAR_SPILL.toFixed(2)};
    float a = aStar.x * ${(TAU / PETALS).toFixed(6)} + uTurn;
    // drawn together towards the tip of a flame, spread over the whole of a thick pillar
    float across = (rnd(turnId + 2.0) * 2.0 - 1.0) * mix(0.95 - 0.8 * u, 0.78, uThick) * w + 2.5 * sin(uTime * 3.0 + id);
    vec3 p = vec3(cos(a) * uFar + across, u * uHeight * mix(0.92, 0.72, uThick) + 6.0, max(sin(a) * uFar, uWall) + w * 0.4);
    float size = mix(9.0, 17.0, rnd(turnId + 3.0)) * mix(1.0, 1.55, uThick) * (0.8 + 0.2 * sin(uTime * 13.0 + id * 2.0));
    // they shrink away while still white: a fading white star would turn grey
    size *= smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.55, 1.0, u));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    mv.xy += position.xy * size * length(modelViewMatrix[0].xyz);
    vAt = position.xy;
    vShow = smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.93, 1.0, u));
    vTint = uTints[int(aStar.x + 0.5)];
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FS = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vAt;
  varying float vShow;
  varying vec3 vTint;
  void main() {
    vec2 q = abs(vAt);
    float arms = sqrt(q.x) + sqrt(q.y);
    float star = 1.0 - smoothstep(0.72, 0.98, arms);
    float r2 = dot(vAt, vAt);
    // the haze in the pillar's colour is what lets a white star stand out in white light
    float haze = exp(-r2 * 5.5) * (1.0 - smoothstep(0.6, 1.0, r2)) * 0.55;
    float a = max(star * 0.92, haze) * vShow * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(mix(vTint, vec3(1.0), 0.12), vec3(1.0), star), a);
    #include <colorspace_fragment>
  }
`;

/** A few splinters that hop off the cracks. */
const SPLINTERS = 34;
interface Splinter { from: number[]; fly: number[]; look: number[]; tint: number[] }
const splinters: Splinter[] = (() => {
  const r = scatter(47);
  return Array.from({ length: SPLINTERS }, () => {
    const p = spin([Math.sqrt(r(0.03, 0.8)), 0], r(0, TAU));
    const far = (q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [a, b] = [...PIECES].sort((m, n) => far(m) - far(n));
    // straight over to the crack between the two nearest pieces
    const [nx, ny] = [b[0] - a[0], b[1] - a[1]];
    const over = ((nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2 - p[0] * nx - p[1] * ny) / (nx * nx + ny * ny);
    const at: Point = [p[0] + nx * over, p[1] + ny * over];
    const far0 = Math.hypot(...at);
    const petal = PETAL_GLASS[((Math.round((Math.atan2(at[1], at[0]) / TAU) * PETALS) % PETALS) + PETALS) % PETALS];
    const speed = r(14, 46);
    const way = Math.atan2(at[1], at[0]) + r(-0.9, 0.9);
    return {
      from: [...at, far0 * 0.15 + r(0, 0.06)],
      fly: [Math.cos(way) * speed, r(75, 165), Math.sin(way) * speed],
      look: [r(5, 11), r(0.45, 1), r(0, TAU), r(5, 11) * (r() < 0.5 ? -1 : 1)],
      tint: new THREE.Color(petal[r() < 0.35 ? 3 : 2]).toArray(),
    };
  });
})();

const SPLINTER_VS = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aFly;
  attribute vec4 aLook;
  attribute vec3 aTint;
  uniform float uSince;
  uniform float uTurn;
  uniform float uRadius;
  varying vec3 vTint;
  varying float vShine;
  varying float vShow;

  vec2 turned(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
  void main() {
    float since = uSince - aFrom.z;
    // up, down again, and there it lies
    float t = clamp(since, 0.0, aFly.y / 210.0);
    vec3 mid = vec3(aFrom.x * uRadius, 5.0, aFrom.y * uRadius) + vec3(aFly.x * t, aFly.y * t - 210.0 * t * t, aFly.z * t);
    float flip = aLook.w * t;
    vec3 p = vec3(position.x, 0.0, position.y * aLook.y) * aLook.x;
    vec3 n = vec3(0.0, 1.0, 0.0);
    p.yz = turned(p.yz, flip);
    n.yz = turned(n.yz, flip);
    p.xz = turned(p.xz, aLook.z + flip * 0.4);
    n.xz = turned(n.xz, aLook.z + flip * 0.4);
    p += mid;
    p.y = max(p.y, 4.0);
    p.xz = turned(p.xz, uTurn);
    vTint = aTint;
    vShine = pow(abs(dot(n, normalize(vec3(0.3, 0.55, 0.78)))), 6.0);
    vShow = step(0.0, since);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SPLINTER_FS = /* glsl */ `
  uniform float uGone;
  varying vec3 vTint;
  varying float vShine;
  varying float vShow;
  void main() {
    float a = vShow * (1.0 - uGone) * 0.95;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.18 + 0.75 * vShine), a);
    #include <colorspace_fragment>
  }
`;

const FLOOR_VS = /* glsl */ `
  varying vec2 vAt;
  void main() {
    vAt = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Blurred colour that the window throws on the floor around it. */
const FLOOR_FS = /* glsl */ `
  varying vec2 vAt;
  uniform float uTime;
  uniform float uTurn;
  uniform float uRadius;
  uniform float uOpacity;
  uniform vec3 uTints[8];
  void main() {
    vec2 p = vAt / uRadius;
    float r = length(p);
    vec3 sum = vec3(0.0);
    float weight = 0.0;
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float a = fi / 16.0 * 6.2831853 + uTurn + 0.09 * sin(uTime * 1.3 + fi * 2.1);
      float far = mod(fi, 2.0) < 0.5 ? 1.0 : 0.78;
      vec2 d = p - vec2(cos(a), sin(a)) * (far + 0.05 * sin(uTime * 1.7 + fi * 1.3));
      float w = exp(-dot(d, d) * (mod(fi, 2.0) < 0.5 ? 13.0 : 17.0)) * (0.85 + 0.15 * sin(uTime * 2.6 + fi * 1.9));
      sum += uTints[i / 2] * w;
      weight += w;
    }
    float edge = 1.0 - smoothstep(1.0, 1.42, r);
    float a = (1.0 - exp(-weight * 1.25)) * edge * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(sum / max(weight, 0.001), a);
    #include <colorspace_fragment>
  }
`;

/** `wall`: where the rear wall stands, seen from the middle of the window; no pillar goes behind it. */
function roseWindow(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, wall: number): VfxEffect {
  const root = new THREE.Group();
  const { radius } = ev;
  const time = { value: 0 };
  const turn = { value: 0 };
  const shape = { value: radius };

  const floorMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: time,
      uTurn: turn,
      uRadius: shape,
      uOpacity: { value: 0 },
      uTints: { value: Array.from({ length: PETALS }, (_, i) => new THREE.Color(PETAL_GLASS[i][i % 4 === 3 ? 1 : 2])) },
    },
    vertexShader: FLOOR_VS,
    fragmentShader: FLOOR_FS,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(radius * 3, radius * 3), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 1.8;
  floor.renderOrder = 1;
  root.add(floor);

  const glassMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTurn: turn,
      uRadius: shape,
      uReveal: { value: 0 },
      uLit: { value: 0 },
      uPulse: { value: 0 },
      uCrack: { value: 0 },
      uFoot: { value: 0 },
      uGone: { value: 0 },
      uPieces: { value: PIECES.map(([x, y]) => new THREE.Vector2(x, y)) },
    },
    vertexShader: GLASS_VS,
    fragmentShader: GLASS_FS,
  });
  const glass = new THREE.Mesh(glassGeometry(), glassMat);
  glass.renderOrder = 3;
  root.add(glass);

  const chipGeo = new THREE.InstancedBufferGeometry();
  chipGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, -0.7, 0, 1, -0.35, 0, 0.35, 1, 0, -0.55, 0.5, 0], 3));
  chipGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const perChip = (pick: (chip: Splinter) => number[]) => new THREE.InstancedBufferAttribute(new Float32Array(splinters.flatMap(pick)), pick(splinters[0]).length);
  chipGeo.setAttribute('aFrom', perChip((chip) => chip.from));
  chipGeo.setAttribute('aFly', perChip((chip) => chip.fly));
  chipGeo.setAttribute('aLook', perChip((chip) => chip.look));
  chipGeo.setAttribute('aTint', perChip((chip) => chip.tint));
  chipGeo.instanceCount = SPLINTERS;
  const chipMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTurn: turn, uRadius: shape, uSince: { value: 0 }, uGone: glassMat.uniforms.uGone },
    vertexShader: SPLINTER_VS,
    fragmentShader: SPLINTER_FS,
  });
  const chips = new THREE.Mesh(chipGeo, chipMat);
  chips.renderOrder = 4;
  root.add(chips);

  // one pillar on each petal
  const tube = new THREE.CylinderGeometry(1, 1, 1, 40, 32, true).translate(0, 0.5, 0);
  const pillarGeo = new THREE.InstancedBufferGeometry();
  pillarGeo.setIndex(tube.index);
  pillarGeo.setAttribute('position', tube.getAttribute('position'));
  const order = Array.from({ length: PETALS }, (_, i) => i);
  const petalOf = new THREE.InstancedBufferAttribute(new Float32Array(order), 1);
  pillarGeo.setAttribute('aPetal', petalOf);
  pillarGeo.instanceCount = PETALS;
  const pillarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uTime: time,
      uTurn: turn,
      uWidth: { value: 0 },
      uHeight: { value: 330 },
      uFar: { value: PILLAR.at * radius },
      uWall: { value: wall + 4 },
      uTints: { value: PETAL_GLASS.map((glass) => new THREE.Color(glass === GOLD ? LIGHTS.gold : glass === SKY ? LIGHTS.blue : LIGHTS.violet)) },
      uSince: { value: 0 },
      uThick: { value: 0 },
      uPulse: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: PILLAR_VS,
    fragmentShader: PILLAR_FS,
  });
  const pillars = new THREE.Mesh(pillarGeo, pillarMat);
  pillars.renderOrder = 5;
  root.add(pillars);

  const starGeo = new THREE.InstancedBufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  starGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const starIds = Array.from({ length: PETALS * STARS_PER_PILLAR }, (_, i) => [i % PETALS, Math.floor(i / PETALS)]);
  starGeo.setAttribute('aStar', new THREE.InstancedBufferAttribute(new Float32Array(starIds.flat()), 2));
  starGeo.instanceCount = starIds.length;
  const { uTime, uTurn, uWidth, uHeight, uThick, uFar, uWall, uTints } = pillarMat.uniforms;
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime, uTurn, uWidth, uHeight, uThick, uFar, uWall, uTints, uOpacity: { value: 0 } },
    vertexShader: STAR_VS,
    fragmentShader: STAR_FS,
  });
  const stars = new THREE.Mesh(starGeo, starMat);
  stars.renderOrder = 6;
  root.add(stars);
  for (const mesh of [floor, glass, chips, pillars, stars]) mesh.frustumCulled = false;

  return {
    root,
    duration: SHATTER + FADE_SEC,
    update(t) {
      time.value = t;
      const held = Math.min(t, CRACK);
      turn.value = TURN.slow * held + (TURN.fast - TURN.slow) * Math.max(0, held - SWELL);
      const pulse = STRIKES.reduce((most, s) => (t >= s.at ? Math.max(most, Math.exp(-(t - s.at) * 6)) : most), 0);
      const second = THREE.MathUtils.smoothstep(t, SWELL, SWELL + 0.35);
      const over = THREE.MathUtils.smoothstep(t, CRACK - 0.25, CRACK + 0.1);
      const gone = ratio(t, SHATTER, SHATTER + FADE_SEC);

      const g = glassMat.uniforms;
      g.uReveal.value = easeOut(ratio(t, 0, BUILT), 2);
      g.uLit.value = (0.72 * THREE.MathUtils.smoothstep(t, 0.15, BUILT + 0.15) + 0.28 * second) * (1 - 0.35 * over);
      g.uPulse.value = pulse * (1 - over);
      g.uCrack.value = easeOut(ratio(t, CRACK, CRACK + 0.2), 2);
      g.uGone.value = gone;
      chipMat.uniforms.uSince.value = t - CRACK;
      chips.visible = t >= CRACK;

      floorMat.uniforms.uOpacity.value = (0.3 * ratio(t, 0.1, BUILT + 0.15) + 0.12 * second + 0.05 * pulse) * (1 - ratio(t, CRACK, SHATTER + 0.2));

      const u = pillarMat.uniforms;
      const first = PILLAR.first * (0.45 + 0.55 * easeOut(ratio(t, BUILT, BUILT + 0.3)));
      u.uWidth.value = PILLAR_SPILL * (first + (PILLAR.second - first) * second) * (1 - over) ** 1.5;
      g.uFoot.value = (u.uWidth.value / PILLAR_SPILL / radius) * (0.75 + 0.4 * second) * (t >= BUILT ? 1 - over : 0);
      u.uPulse.value = pulse;
      // the far ones first, so that the near ones stand before them
      const depth = (i: number) => Math.sin((i / PETALS) * TAU + turn.value);
      petalOf.set(order.sort((a, b) => depth(a) - depth(b)));
      petalOf.needsUpdate = true;
      u.uHeight.value = PILLAR.flame + (520 - PILLAR.flame) * second;
      u.uThick.value = second;
      u.uSince.value = t - BUILT;
      u.uOpacity.value = 1 - ratio(over, 0.8, 1);
      pillars.visible = t >= BUILT && over < 1;
      starMat.uniforms.uOpacity.value = ratio(t, BUILT + 0.1, BUILT + 0.4) * (1 - over);
      stars.visible = pillars.visible;
    },
  };
}

export function createMageRoseEffect(ev: SkillVfxEvent, wall: number): VfxEffect | null {
  return ev.kind === 'zone' && ev.vfxId === 'mage_rose_cathedral' ? roseWindow(ev, wall) : null;
}
