import * as THREE from 'three';
import { MAGE_ROSE_CATHEDRAL_SKILL, ROSE_WINDOW_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { colUniform, GLSL_NOISE } from './mageVfx';
import type { VfxEffect } from './witchVfx';

/**
 * 마법사 C 「스테인드글라스의 개화」, 3D room only: a flower-shaped stained-glass window lights up on the floor, pillars
 * of its colours stand on the petals and turn with it, then swell for the second attack. At last the window cracks into
 * a few big pieces that drift apart and blur away.
 * Colours are those of 시약 투척. Units are combat px around the centre of the window; +Y up.
 */

const TAU = Math.PI * 2;
const { built: BUILT, swell: SWELL, crack: CRACK, shatter: SHATTER } = ROSE_WINDOW_SEC;
const STRIKES = MAGE_ROSE_CATHEDRAL_SKILL.fx?.zone?.strikes ?? [];
const FADE_SEC = 0.5;
const PETALS = 8;
const TURN = { slow: 0.28, fast: 0.6 };
/** Half widths; the thick ones move in so that they stay within the window. */
const PILLAR = { first: 42, second: 126, at: 0.66 };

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

/** Where the window will crack: the middles of its big pieces, radius 1. */
const PIECES: Point[] = (() => {
  const r = scatter(31);
  const ring = (n: number, far: number, from: number) => Array.from({ length: n }, (_, i): Point => spin([far + r(-0.07, 0.07), 0], from + ((i + r(-0.22, 0.22)) / n) * TAU));
  return [...ring(4, 0.3, 0.5), ...ring(9, 0.78, 0.1)];
})();

type Corner = [x: number, y: number, lead: number];
/** The part of a convex shape that is nearer to piece `own` than to any other. */
function cutToPiece(shape: Corner[], own: number): Corner[] {
  let left = shape;
  const [ox, oy] = PIECES[own];
  for (let j = 0; j < PIECES.length && left.length > 2; j++) {
    if (j === own) continue;
    const nx = PIECES[j][0] - ox;
    const ny = PIECES[j][1] - oy;
    const limit = (nx * (PIECES[j][0] + ox) + ny * (PIECES[j][1] + oy)) / 2;
    const past = (p: Corner) => p[0] * nx + p[1] * ny - limit;
    left = left.flatMap((p, i) => {
      const q = left[(i + 1) % left.length];
      const [a, b] = [past(p), past(q)];
      const kept = a <= 0 ? [p] : [];
      if (a > 0 === b > 0) return kept;
      const v = a / (a - b);
      return [...kept, p.map((n, k) => n + (q[k] - n) * v) as Corner];
    });
  }
  return left.length > 2 ? left : [];
}

const GLASS_PARTS = { position: 3, aPiece: 3, aLead: 1, aSeed: 1, aTint: 3 };
type GlassData = Record<keyof typeof GLASS_PARTS, Float32Array>;
let glassData: GlassData | null = null;

/** The window as triangles, already cut along the cracks to come; radius 1. */
function glassGeometry() {
  if (!glassData) {
    const r = scatter(23);
    const data: Record<keyof typeof GLASS_PARTS, number[]> = { position: [], aPiece: [], aLead: [], aSeed: [], aTint: [] };
    for (const { outline, tint } of flowerPanes()) {
      const cx = outline.reduce((sum, p) => sum + p[0], 0) / outline.length;
      const cy = outline.reduce((sum, p) => sum + p[1], 0) / outline.length;
      const seed = r();
      outline.forEach((p, i) => {
        const q = outline[(i + 1) % outline.length];
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 1e-4) return;
        const lead = Math.abs((q[0] - p[0]) * (cy - p[1]) - (q[1] - p[1]) * (cx - p[0])) / len;
        PIECES.forEach((piece, own) => {
          const part = cutToPiece([[cx, cy, lead], [...p, 0], [...q, 0]], own);
          for (let n = 1; n < part.length - 1; n++) {
            for (const [x, y, d] of [part[0], part[n], part[n + 1]]) {
              data.position.push(x, 0, y);
              data.aPiece.push(...piece, own);
              data.aLead.push(tint ? d : -1);
              data.aSeed.push(seed);
              data.aTint.push(...(tint ?? new THREE.Color(0x120a2a)).toArray());
            }
          }
        });
      });
    }
    glassData = Object.fromEntries(Object.entries(data).map(([name, values]) => [name, new Float32Array(values)])) as GlassData;
  }
  const geo = new THREE.BufferGeometry();
  for (const name of Object.keys(GLASS_PARTS) as Array<keyof typeof GLASS_PARTS>) geo.setAttribute(name, new THREE.BufferAttribute(glassData![name], GLASS_PARTS[name]));
  return geo;
}

const GLASS_VS = /* glsl */ `
  attribute vec3 aPiece;
  attribute float aLead;
  attribute float aSeed;
  attribute vec3 aTint;
  uniform float uTurn;
  uniform float uRadius;
  uniform float uApart;
  uniform float uGone;
  varying vec2 vHome;
  varying vec2 vFloor;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  varying float vPiece;

  float rnd(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
  vec2 spin(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }

  void main() {
    vec2 mid = aPiece.xy * uRadius;
    vec2 p = position.xz * uRadius;
    // each big piece goes its own way as a whole: apart, a little askew, and lifting as it fades
    float own = rnd(aPiece.z);
    float loose = uApart + uGone * 1.6;
    vec2 local = spin(p - mid, (own - 0.5) * 0.09 * loose);
    vec2 at = mid + local + normalize(mid) * loose * (7.0 + 5.0 * own);
    float lift = uGone * (10.0 + 14.0 * rnd(aPiece.z + 3.0)) + dot(local, vec2(rnd(aPiece.z + 5.0), rnd(aPiece.z + 6.0)) - 0.5) * 0.22 * uGone;
    at = spin(at, uTurn);
    vHome = p;
    vFloor = at;
    vTint = aTint;
    vLead = aLead < 0.0 ? -1.0 : aLead * uRadius;
    vSeed = aSeed;
    vPiece = aPiece.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at.x, max(lift, 0.0) + 3.0, at.y, 1.0);
  }
`;

const GLASS_FS = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uLit;
  uniform float uPulse;
  uniform float uCrack;
  uniform float uGone;
  uniform float uRadius;
  uniform vec2 uPieces[${PIECES.length}];
  varying vec2 vHome;
  varying vec2 vFloor;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  varying float vPiece;
  ${GLSL_NOISE}

  // thickness of the poured glass: long lazy waves, different in every pane
  float pour(vec2 g) {
    vec2 q = vec2(g.x * 0.034 + g.y * 0.012, g.y * 0.075);
    return vnoise(q + vnoise(g * 0.03) * 1.6) * 0.72 + vnoise(q * 2.7 + 5.0) * 0.28;
  }

  void main() {
    float r = length(vHome) / uRadius;
    float show = smoothstep(r * 0.75, r * 0.75 + 0.4, uReveal * 1.2);
    float cs = cos(vSeed * 40.0);
    float sn = sin(vSeed * 40.0);
    vec2 g = vec2(vHome.x * cs - vHome.y * sn, vHome.x * sn + vHome.y * cs) + vSeed * 511.0;
    float thick = pour(g);
    // the waves of the surface catch the lamps of the room as the window turns
    vec2 slope = vec2(pour(g + vec2(1.5, 0.0)) - thick, pour(g + vec2(0.0, 1.5)) - thick);
    slope = vec2(slope.x * cs + slope.y * sn, slope.y * cs - slope.x * sn);
    float gloss = exp(-pow((dot(normalize(vec2(0.8, 0.6)), vFloor) * 0.011 + dot(slope, vec2(9.0, 7.0)) + 0.25) / 0.16, 2.0))
      + 0.7 * exp(-pow((dot(normalize(vec2(0.8, 0.6)), vFloor) * 0.011 + dot(slope, vec2(9.0, 7.0)) - 0.95) / 0.09, 2.0));

    // light comes through from below: thick glass is deep, thin glass pale, and it darkens where it enters the lead
    float inside = smoothstep(0.8, 9.0, vLead);
    float light = 0.3 + 0.62 * uLit + 0.22 * uPulse;
    vec3 deep = vTint * vTint * 0.75 + vTint * 0.12;
    vec3 col = mix(vTint * 1.12, deep, smoothstep(0.22, 0.78, thick)) * (0.5 + 0.5 * inside) * light * 1.25;
    float bleached = inside * inside * smoothstep(0.62, 0.2, thick) * (uLit * 0.3 + uPulse * 0.12);
    col = mix(col, mix(vTint, vec3(1.0), 0.8), clamp(bleached, 0.0, 1.0));
    // a few air bubbles
    vec2 cell = floor(g / 9.0);
    vec2 bub = fract(g / 9.0) - 0.5 - (vec2(hash21(cell), hash21(cell + 7.0)) - 0.5) * 0.6;
    col += vTint * step(0.86, hash21(cell + 3.0)) * (1.0 - smoothstep(0.06, 0.15, length(bub))) * 0.3 * inside;
    col += vec3(0.82, 0.86, 1.0) * gloss * 0.1 * (0.4 + 0.6 * inside);

    // lead: a dull rounded bar with a thread of light along its back; coloured light spills over it
    float lead = 1.0 - smoothstep(1.3, 2.3, vLead);
    vec3 bar = mix(vec3(0.02, 0.011, 0.055), vec3(0.13, 0.1, 0.24), 1.0 - smoothstep(0.0, 0.9, max(vLead, 0.0)));
    bar = mix(bar, vTint * 0.6, 0.16 * uLit + 0.1 * uPulse);
    if (vLead < 0.0) bar = vec3(0.02, 0.011, 0.06) + vec3(0.09, 0.035, 0.24) * (0.35 * uLit + 0.2 * uPulse);
    // going out of focus, lead and glass run into each other
    col = mix(col, bar, lead * (1.0 - 0.75 * uGone));

    // distance to the edge of this big piece
    float rim = 1e3;
    vec2 own = uPieces[int(vPiece + 0.5)] * uRadius;
    for (int i = 0; i < ${PIECES.length}; i++) {
      if (i == int(vPiece + 0.5)) continue;
      vec2 to = uPieces[i] * uRadius;
      rim = min(rim, dot((own + to) * 0.5 - vHome, normalize(to - own)));
    }
    float cracked = smoothstep(r * 0.8, r * 0.8 + 0.18, uCrack * 1.1);
    float cutEdge = (1.0 - smoothstep(0.7, 1.9, rim)) * cracked;
    col = mix(col, vec3(0.86, 0.8, 1.0), cutEdge * 0.6 * (1.0 - uGone));

    float soft = uGone * 26.0;
    float a = show * mix(1.0, smoothstep(-1.0, soft + 0.5, rim), step(0.001, uGone)) * (1.0 - uGone) * 0.95;
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const PILLAR_VS = /* glsl */ `
  attribute vec4 aSpot;
  attribute vec3 aRim;
  attribute vec3 aHeart;
  uniform float uTurn;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uPair;
  uniform float uInner;
  uniform float uWall;
  uniform vec3 uMain;
  varying float vUp;
  varying float vFace;
  varying vec2 vAround;
  varying float vOrder;
  varying vec3 vRim;
  varying vec3 vHeart;
  void main() {
    // to swell, neighbours melt into one
    float a = aSpot.x + uTurn + aSpot.z * uPair;
    float far = mix(aSpot.y, uInner, uPair);
    float w = uWidth * (1.0 + 0.08 * position.y);
    vec3 p = vec3(cos(a) * far + position.x * w, position.y * uHeight, max(sin(a) * far, uWall) + position.z * w);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 up = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
    vec3 seen = normalize(-mv.xyz);
    seen = normalize(seen - up * dot(seen, up));
    vFace = dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), seen);
    vUp = position.y;
    // the panes' streaks go round with the pillar
    float back = -uTurn;
    vAround = vec2(position.x * cos(back) - position.z * sin(back), position.x * sin(back) + position.z * cos(back));
    vOrder = aSpot.w;
    // gold over violet would only turn grey, so the big pillars are violet and blue, with gold left as a glint
    float gold = step(aRim.b, aRim.r * 0.5);
    vRim = mix(aRim, uMain, uPair * gold);
    vHeart = mix(aHeart, mix(uMain, aHeart, 0.5), uPair * gold);
    gl_Position = projectionMatrix * mv;
  }
`;

const PILLAR_FS = /* glsl */ `
  uniform float uTime;
  uniform float uSince;
  uniform float uOpacity;
  varying float vUp;
  varying float vFace;
  varying vec2 vAround;
  varying float vOrder;
  varying vec3 vRim;
  varying vec3 vHeart;
  ${GLSL_NOISE}
  void main() {
    float f = clamp(vFace, 0.0, 1.0);
    float x = sqrt(1.0 - f * f);
    float body = exp(-x * x * 3.2) * (1.0 - smoothstep(0.6, 1.0, x));
    float core = exp(-x * x * 15.0);
    // shafts of light side by side, as behind a real window, softly drifting
    float ribbon = vnoise(vAround * 1.7 + vec2(vOrder * 5.3, 9.0));
    float shaft = vnoise(vAround * 3.2 + vec2(vOrder * 7.0 + uTime * 0.15, 2.0)) * 0.6 + vnoise(vAround * 7.0 + vec2(vOrder * 3.0, uTime * 0.22)) * 0.4;
    float head = clamp((uSince - vOrder * 0.02) / 0.3, 0.0, 1.0) * 1.3;
    float span = (1.0 - smoothstep(head - 0.3, head, vUp)) * pow(1.0 - vUp, 1.25);
    vec3 col = mix(vRim, vHeart, smoothstep(0.35, 0.7, ribbon) * 0.6);
    float foot = exp(-vUp * 14.0) * 0.25;
    col = mix(col, mix(vHeart, vec3(1.0), 0.6), clamp(core * core * 0.22 * (1.0 - vUp) + foot * core * 0.8, 0.0, 1.0));
    float a = clamp((body * (0.42 + 0.62 * shaft) + core * 0.12 + foot * body) * span * uOpacity, 0.0, 1.0);
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // half laid over, half added: rich on a dark floor and still there on a bright one
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.92);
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
      uTime: time,
      uTurn: turn,
      uRadius: shape,
      uReveal: { value: 0 },
      uLit: { value: 0 },
      uPulse: { value: 0 },
      uCrack: { value: 0 },
      uApart: { value: 0 },
      uGone: { value: 0 },
      uPieces: { value: PIECES.map(([x, y]) => new THREE.Vector2(x, y)) },
    },
    vertexShader: GLASS_VS,
    fragmentShader: GLASS_FS,
  });
  const glass = new THREE.Mesh(glassGeometry(), glassMat);
  glass.renderOrder = 3;
  root.add(glass);

  // one pillar on each petal; the third number is its way to its partner
  const tube = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true).translate(0, 0.5, 0);
  const pillarGeo = new THREE.InstancedBufferGeometry();
  pillarGeo.setIndex(tube.index);
  pillarGeo.setAttribute('position', tube.getAttribute('position'));
  const step = TAU / PETALS;
  const spots = PETAL_GLASS.map((glass, i) => ({ spot: [i * step, PILLAR.at * radius, (i % 2 ? -0.5 : 0.5) * step, i], tints: [glass[1], glass[2]] }));
  const put = (name: string, size: number, values: number[]) => pillarGeo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
  put('aSpot', 4, spots.flatMap((s) => s.spot));
  put('aRim', 3, spots.flatMap((s) => new THREE.Color(s.tints[0]).toArray()));
  put('aHeart', 3, spots.flatMap((s) => new THREE.Color(s.tints[1]).toArray()));
  pillarGeo.instanceCount = spots.length;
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
      uPair: { value: 0 },
      uMain: colUniform(VIOLET[1]),
      uInner: { value: Math.max(0, radius - PILLAR.second) },
      uWall: { value: wall + 4 },
      uSince: { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: PILLAR_VS,
    fragmentShader: PILLAR_FS,
  });
  const pillars = new THREE.Mesh(pillarGeo, pillarMat);
  pillars.renderOrder = 5;
  root.add(pillars);
  for (const mesh of [floor, glass, pillars]) mesh.frustumCulled = false;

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
      g.uApart.value = ratio(t, CRACK + 0.14, SHATTER) ** 1.5;
      g.uGone.value = easeOut(gone, 2);

      floorMat.uniforms.uOpacity.value = (0.3 * ratio(t, 0.1, BUILT + 0.15) + 0.12 * second + 0.05 * pulse) * (1 - ratio(t, CRACK, SHATTER + 0.2));

      const u = pillarMat.uniforms;
      const first = PILLAR.first * (0.45 + 0.55 * easeOut(ratio(t, BUILT, BUILT + 0.3)));
      u.uWidth.value = (first + (PILLAR.second - first) * second) * (1 - 0.25 * over);
      u.uPair.value = second;
      u.uHeight.value = 330 + 110 * second;
      u.uSince.value = t - BUILT;
      u.uOpacity.value = (0.85 - 0.36 * second + 0.12 * pulse) * (1 - over);
      pillars.visible = t >= BUILT && over < 1;
    },
  };
}

export function createMageRoseEffect(ev: SkillVfxEvent, wall: number): VfxEffect | null {
  return ev.kind === 'zone' && ev.vfxId === 'mage_rose_cathedral' ? roseWindow(ev, wall) : null;
}
