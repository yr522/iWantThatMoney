import * as THREE from 'three';
import { MAGE_ROSE_CATHEDRAL_SKILL, ROSE_WINDOW_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { GLSL_NOISE } from './mageVfx';
import type { VfxEffect } from './witchVfx';

/**
 * 마법사 C 「스테인드글라스의 개화」, 3D room only: pieces of coloured glass gather on the floor into a flower-shaped
 * window, pillars of its colours rise from the petals and turn with it, then swell for the second attack, and at last
 * the window bursts and its glass skips away over the floor.
 * Units are combat px around the centre of the window; +Y up.
 */

const TAU = Math.PI * 2;
const { built: BUILT, swell: SWELL, shatter: SHATTER } = ROSE_WINDOW_SEC;
const STRIKES = MAGE_ROSE_CATHEDRAL_SKILL.fx?.zone?.strikes ?? [];
/** A piece's way from the air to its place. */
const FLY = 0.46;
const DEBRIS_SEC = 1.15;
const PETALS = 8;
const TURN = { slow: 0.4, fast: 1.15 };
const PILLAR = { thin: 14, thick: 42, at: 0.66 };

const GLASS = { rose: 0xff2f6e, amber: 0xffa412, blue: 0x1f6dff, cyan: 0x17c4f0, violet: 0x8a35ff, pink: 0xff62c8, green: 0x1fce8a, deep: 0x2a1cc0, plum: 0x6a18b8 };
/** Rim and heart colour of the petals, round the flower. */
const PETAL_TINTS: Array<[number, number]> = [
  [GLASS.rose, GLASS.amber],
  [GLASS.blue, GLASS.cyan],
  [GLASS.amber, GLASS.rose],
  [GLASS.violet, GLASS.pink],
];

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
  tint: THREE.Color;
}

/** The flower window, radius 1: eight petals of many panes, dark blue glass between them, a small rosette at its heart. */
function flowerPanes(): Pane[] {
  const r = scatter(5);
  const panes: Pane[] = [];
  const add = (outline: Point[], ...hues: number[]) => {
    const tint = new THREE.Color(hues[0]).lerp(new THREE.Color(hues[1] ?? hues[0]), hues.length > 1 ? r(0, 0.4) : 0);
    // no two panes of hand-made glass are the same
    tint.offsetHSL(r(-0.025, 0.025), 0, r(-0.06, 0.08));
    panes.push({ outline, tint });
  };
  const spin = ([x, y]: Point, a: number): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const wide = 0.262;
  const half = (u: number) => (u > 0.72 ? wide * Math.sqrt(Math.max(0, 1 - ((u - 0.72) / 0.28) ** 2)) : 0.07 + (wide - 0.07) * THREE.MathUtils.smoothstep(u, 0.3, 0.72));
  const rows = [0.34, 0.47, 0.6, 0.73, 0.86, 1];
  const cols = [-1, -0.48, 0, 0.48, 1];
  const along = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

  for (let k = 0; k < PETALS; k++) {
    const a = (k / PETALS) * TAU;
    const [rim, heart] = PETAL_TINTS[k % PETAL_TINTS.length];
    // rows arch towards the tip, each petal cut a little differently
    const cut = rows.map((u, i) => (i > 0 && i < rows.length - 1 ? u + r(-0.018, 0.018) : u));
    const at = (row: number, c: number): Point => {
      const tip = row === rows.length - 1;
      const u = tip ? 1 - 0.06 * c * c : cut[row] - (row ? 0.05 * c * c : 0);
      return [u, c * half(tip ? u - 0.004 : u)];
    };
    const side = (row: number, c: number, next: number): Point[] => {
      const [u0] = at(row, c);
      const [u1] = at(next, c);
      return along(u0, u1, 3).map((u) => [u, c * half(Math.min(u, 0.996))]);
    };
    for (let row = 0; row < rows.length - 1; row++) {
      for (let c = 0; c < 4; c++) {
        const inner = c === 1 || c === 2;
        const [c0, c1] = [cols[c], cols[c + 1]];
        const low = side(row, c0, row + 1);
        const high = side(row + 1, c1, row);
        const hues = inner ? (row > 3 ? [rim, heart] : [heart, rim]) : [rim, heart];
        if (row > 0 && row < 4 && r() < 0.4) {
          // some panes are cut once more, corner to corner
          add([...low, high[0]].map((p) => spin(p, a)), hues[0], hues[1]);
          add([low[0], ...high].map((p) => spin(p, a)), hues[1], hues[0]);
        } else add([...low, ...high].map((p) => spin(p, a)), ...hues);
      }
    }
    // the glass between this petal and the next
    const next = a + TAU / PETALS;
    const gap = [0.34, 0.52, 0.68, 0.84];
    for (let i = 0; i < gap.length - 1; i++) {
      const left = along(gap[i], gap[i + 1], 3).map((u) => spin([u, half(u)], a));
      const right = along(gap[i + 1], gap[i], 3).map((u) => spin([u, -half(u)], next));
      add([...left, ...right], i % 2 ? GLASS.deep : GLASS.plum, i % 2 ? GLASS.blue : GLASS.violet);
    }
    const mid = a + TAU / PETALS / 2;
    add([spin([0.84, half(0.84)], a), spin([0.95, 0], mid), spin([0.84, -half(0.84)], next)], GLASS.green, GLASS.cyan);
  }
  const wedge = (from: number, to: number, i: number, n: number, turned = 0): Point[] => {
    const arc = (radius: number, dir: 1 | -1) => along(dir > 0 ? i : i + 1, dir > 0 ? i + 1 : i, 2).map((v): Point => spin([radius, 0], ((v + turned) / n) * TAU));
    return from > 0 ? [...arc(from, 1), ...arc(to, -1)] : [[0, 0], ...arc(to, 1)];
  };
  for (let i = 0; i < 16; i++) add(wedge(0.22, 0.338, i, 16, -0.5), i % 2 ? GLASS.violet : i % 4 ? GLASS.cyan : GLASS.pink);
  for (let i = 0; i < 8; i++) add(wedge(0.09, 0.22, i, 8, -0.5), i % 2 ? GLASS.rose : GLASS.amber, GLASS.amber);
  for (let i = 0; i < 4; i++) add(wedge(0, 0.09, i, 4), 0xffd873);
  return panes;
}

/** Every pane as triangles that know their pane, their own splinter and how far the lead is. */
function glassGeometry(radius: number) {
  const r = scatter(23);
  const data = { position: [] as number[], aPane: [] as number[], aSplinter: [] as number[], aLead: [] as number[], aTint: [] as number[] };
  for (const { outline, tint } of flowerPanes()) {
    const pts = outline.map(([x, y]): Point => [x * radius, y * radius]);
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const seed = r();
    // the flower opens from its heart outwards
    const delay = (Math.hypot(cx, cy) / radius) * (BUILT - FLY - 0.16) + r(0, 0.12);
    const whole = r() < 0.3;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.4) continue;
      const lead = Math.abs((q[0] - p[0]) * (cy - p[1]) - (q[1] - p[1]) * (cx - p[0])) / len;
      const mid = whole ? [cx, cy] : [(cx + p[0] + q[0]) / 3, (cy + p[1] + q[1]) / 3];
      const own = whole ? seed : r();
      for (const [x, y, d] of [[cx, cy, lead], [p[0], p[1], 0], [q[0], q[1], 0]]) {
        data.position.push(x, 0, y);
        data.aPane.push(cx, cy, seed, delay);
        data.aSplinter.push(mid[0], mid[1], own);
        data.aLead.push(d);
        data.aTint.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  const put = (name: keyof typeof data, size: number) => geo.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
  put('position', 3);
  put('aPane', 4);
  put('aSplinter', 3);
  put('aLead', 1);
  put('aTint', 3);
  return geo;
}

const GLASS_VS = /* glsl */ `
  attribute vec4 aPane;
  attribute vec3 aSplinter;
  attribute float aLead;
  attribute vec3 aTint;
  uniform float uTime;
  uniform float uTurn;
  uniform float uRadius;
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  varying float vLanded;
  varying float vFlash;
  varying float vGlint;
  varying float vShow;

  float rnd(float n) { return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
  vec3 tumble(vec3 v, vec3 axis, float a) {
    return v * cos(a) + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1.0 - cos(a));
  }
  vec3 axisOf(float s) { return normalize(vec3(rnd(s + 1.0) - 0.5, 0.35 * (rnd(s + 2.0) - 0.5), rnd(s + 3.0) - 0.5) + 0.001); }
  vec2 spin(vec2 p, float a) { return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }

  void main() {
    float seed = aPane.z * 57.0;
    float e = clamp((uTime - aPane.w) / ${FLY.toFixed(3)}, 0.0, 1.0);
    // hangs in the air for a blink, then is drawn in ever faster
    float s = e * e * (2.6 * e * (1.0 - e) + e);
    s = clamp(s, 0.0, 1.0);
    float away = 1.0 - s;

    vec3 at = vec3(aPane.x, 0.0, aPane.y);
    vec3 local = position - at;
    float home = length(at.xz);
    vec3 axis = axisOf(seed);
    local = tumble(local, axis, away * (4.0 + 5.0 * rnd(seed + 4.0)));
    vec2 out_ = at.xz / max(home, 0.001);
    at.xz += out_ * away * uRadius * (0.35 + 0.6 * rnd(seed + 5.0));
    at.xz = spin(at.xz, away * 1.5);
    at.y += away * (60.0 + 150.0 * rnd(seed + 6.0));
    vec3 p = at + local * mix(0.8, 1.0, s);
    vec3 n = tumble(vec3(0.0, 1.0, 0.0), axis, away * (4.0 + 5.0 * rnd(seed + 4.0)));

    float size = 1.0;
    float b = uTime - ${SHATTER.toFixed(3)} - home / uRadius * 0.07;
    if (b > 0.0) {
      float own = aSplinter.z * 91.0;
      vec3 from = vec3(aSplinter.x, 0.0, aSplinter.y);
      vec2 dir = normalize(from.xz + (vec2(rnd(own), rnd(own + 1.0)) - 0.5) * uRadius * 0.5);
      float speed = mix(40.0, 250.0, rnd(own + 2.0));
      float up = mix(130.0, 430.0, rnd(own + 3.0) * rnd(own + 4.0) + 0.12);
      float g = 900.0;
      // one arc, then two lower ones: it skips over the floor
      float t1 = 2.0 * up / g;
      float t2 = t1 * 1.45;
      float t3 = t2 + t1 * 0.2;
      float y = b < t1 ? up * b - 0.5 * g * b * b
        : b < t2 ? up * 0.45 * (b - t1) - 0.5 * g * (b - t1) * (b - t1)
        : b < t3 ? up * 0.2 * (b - t2) - 0.5 * g * (b - t2) * (b - t2) : 0.0;
      float gone = b + 0.0;
      float run = b < t1 ? b : t1 + (1.0 - exp(-(b - t1) * 3.2)) / 3.2 * 0.75;
      float roll = run * mix(7.0, 19.0, rnd(own + 5.0));
      vec3 ax = axisOf(own + 7.0);
      size = 1.0 - smoothstep(0.55, 1.0, gone / ${(DEBRIS_SEC - 0.08).toFixed(3)} + 0.25 * (rnd(own + 6.0) - 0.5));
      p = from + tumble(position - from, ax, roll) * size;
      p.xz += dir * speed * run;
      p.y += max(y, 0.0) + 2.0;
      n = tumble(vec3(0.0, 1.0, 0.0), ax, roll);
    }
    p.xz = spin(p.xz, uTurn);
    n.xz = spin(n.xz, uTurn);
    vHome = position.xz;
    vTint = aTint;
    vLead = aLead;
    vSeed = aPane.z;
    vLanded = b > 0.0 ? 0.0 : smoothstep(0.97, 1.0, e);
    vFlash = b > 0.0 ? exp(-b * 9.0) : e >= 1.0 ? exp(-(uTime - aPane.w - ${FLY.toFixed(3)}) * 8.0) : 0.0;
    vShow = smoothstep(0.0, 0.3, e) * step(0.001, size);
    vec3 nv = normalize(normalMatrix * n);
    vGlint = (1.0 - vLanded) * pow(abs(dot(nv, normalize(vec3(0.35, 0.55, 0.75)))), 14.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, p.y + 3.0, p.z, 1.0);
  }
`;

const GLASS_FS = /* glsl */ `
  uniform float uTime;
  uniform float uLit;
  uniform float uPulse;
  uniform float uSweep;
  uniform float uBurst;
  uniform float uRadius;
  varying vec2 vHome;
  varying vec3 vTint;
  varying float vLead;
  varying float vSeed;
  varying float vLanded;
  varying float vFlash;
  varying float vGlint;
  varying float vShow;
  ${GLSL_NOISE}
  void main() {
    // hand-made glass: clouds and streaks of its own colour
    vec2 g = vHome + vSeed * 311.0;
    float cloud = vnoise(g * 0.075) * 0.65 + vnoise(g * vec2(0.3, 0.16)) * 0.35;
    float r = length(vHome) / uRadius;
    float light = 0.3 + uLit * 0.5 + uPulse * 0.45;
    vec3 col = vTint * (0.35 + 0.85 * cloud) * (0.55 + light);
    // light from below is strongest in the middle of a pane
    float inside = smoothstep(1.5, 13.0, vLead);
    float white = inside * smoothstep(0.35, 0.95, cloud) * (uLit * 0.3 + uPulse * 0.35);
    // when the last piece is in place, light runs through the window from its heart
    float sweep = exp(-pow((r - uSweep) / 0.13, 2.0));
    white += sweep * 0.55 + vFlash * 0.5 + vGlint * 0.9 + uBurst * 0.75;
    col = mix(col, mix(vTint, vec3(1.0), 0.88), clamp(white, 0.0, 1.0));
    // lead between the panes once they lie; a loose piece has a bright cut edge instead
    float lead = 1.0 - smoothstep(0.9, 2.3, vLead);
    vec3 came = mix(vec3(0.012, 0.006, 0.045), vTint * 0.9 + 0.1, clamp(sweep * 0.8 + uPulse * 0.25 + uBurst, 0.0, 1.0));
    col = mix(col, mix(mix(vTint, vec3(1.0), 0.6), came, vLanded), lead);
    float a = vShow * mix(0.85, 0.96, vLanded);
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
  varying float vUp;
  varying float vFace;
  varying float vAround;
  varying float vOrder;
  varying vec3 vRim;
  varying vec3 vHeart;
  void main() {
    float a = aSpot.x + uTurn;
    float w = uWidth * aSpot.z * (1.0 + 0.16 * position.y);
    vec3 p = vec3(cos(a) * aSpot.y + position.x * w, position.y * uHeight, sin(a) * aSpot.y + position.z * w);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 up = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
    vec3 seen = normalize(-mv.xyz);
    seen = normalize(seen - up * dot(seen, up));
    vFace = dot(normalize(normalMatrix * vec3(position.x, 0.0, position.z)), seen);
    vUp = position.y;
    // the panes' streaks go round with the pillar
    vAround = atan(position.z, position.x) - uTurn * 2.0;
    vOrder = aSpot.w;
    vRim = aRim;
    vHeart = aHeart;
    gl_Position = projectionMatrix * mv;
  }
`;

const PILLAR_FS = /* glsl */ `
  uniform float uTime;
  uniform float uSince;
  uniform float uPower;
  uniform float uOpacity;
  varying float vUp;
  varying float vFace;
  varying float vAround;
  varying float vOrder;
  varying vec3 vRim;
  varying vec3 vHeart;
  ${GLSL_NOISE}
  void main() {
    float f = clamp(vFace, 0.0, 1.0);
    float x = sqrt(1.0 - f * f);
    float body = exp(-x * x * 3.2) * (1.0 - smoothstep(0.6, 1.0, x));
    float core = exp(-x * x * 15.0);
    float ring = vec2(cos(vAround), sin(vAround)).x;
    float ribbon = vnoise(vec2(cos(vAround) * 2.2 + vOrder * 5.3, sin(vAround) * 2.2 + 9.0));
    float flow = 0.7 + 0.6 * vnoise(vec2(ring * 2.5 + vOrder * 3.0, vUp * 5.0 - uTime * 4.5));
    float head = clamp((uSince - vOrder * 0.022) / 0.2, 0.0, 1.0) * 1.25;
    float span = (1.0 - smoothstep(head - 0.25, head, vUp)) * (1.0 - smoothstep(0.3, 1.0, vUp));
    vec3 col = mix(vRim, vHeart, smoothstep(0.36, 0.64, ribbon));
    // too bright to look at in the middle, its colours at the sides
    float white = core * core * core * (0.3 + 0.3 * uPower) * (1.0 - 0.9 * vUp);
    float foot = exp(-vUp * 16.0) * 0.35;
    col = mix(col, vec3(1.0), clamp(white + foot * core, 0.0, 1.0));
    float a = clamp((body * 0.72 * flow + core * 0.3 + foot * body) * span * uOpacity, 0.0, 1.0);
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // half laid over, half added: rich on a dark floor and still there on a bright one
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.8);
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
    float edge = 1.0 - smoothstep(1.05, 1.5, r);
    float a = (1.0 - exp(-weight * 1.25)) * edge * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(sum / max(weight, 0.001), a);
    #include <colorspace_fragment>
  }
`;

function roseWindow(ev: Extract<SkillVfxEvent, { kind: 'zone' }>): VfxEffect {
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
      uTints: { value: Array.from({ length: PETALS }, (_, i) => new THREE.Color(PETAL_TINTS[i % PETAL_TINTS.length][0])) },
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
    uniforms: { uTime: time, uTurn: turn, uRadius: shape, uLit: { value: 0 }, uPulse: { value: 0 }, uSweep: { value: -1 }, uBurst: { value: 0 } },
    vertexShader: GLASS_VS,
    fragmentShader: GLASS_FS,
  });
  const glass = new THREE.Mesh(glassGeometry(radius), glassMat);
  glass.renderOrder = 3;
  root.add(glass);

  // one pillar on each petal and one at the heart
  const tube = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0);
  const pillarGeo = new THREE.InstancedBufferGeometry();
  pillarGeo.setIndex(tube.index);
  pillarGeo.setAttribute('position', tube.getAttribute('position'));
  const spots = [
    ...Array.from({ length: PETALS }, (_, i) => ({ spot: [(i / PETALS) * TAU, PILLAR.at * radius, 1, i], tints: PETAL_TINTS[i % PETAL_TINTS.length] })),
    { spot: [0, 0, 0.9, 0], tints: [GLASS.amber, GLASS.rose] },
  ];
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
    uniforms: { uTime: time, uTurn: turn, uWidth: { value: 0 }, uHeight: { value: 330 }, uSince: { value: 0 }, uPower: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: PILLAR_VS,
    fragmentShader: PILLAR_FS,
  });
  const pillars = new THREE.Mesh(pillarGeo, pillarMat);
  pillars.renderOrder = 5;
  root.add(pillars);
  for (const mesh of [floor, glass, pillars]) mesh.frustumCulled = false;

  return {
    root,
    duration: SHATTER + DEBRIS_SEC,
    update(t) {
      time.value = t;
      const held = Math.min(t, SHATTER);
      turn.value = TURN.slow * Math.max(0, held - BUILT) + (TURN.fast - TURN.slow) * Math.max(0, held - SWELL);
      const pulse = STRIKES.reduce((most, s) => (t >= s.at ? Math.max(most, Math.exp(-(t - s.at) * 9)) : most), 0);
      const second = ratio(t, SWELL, SWELL + 0.22);
      const over = ratio(t, SHATTER - 0.02, SHATTER + 0.2);

      const glassLight = glassMat.uniforms;
      glassLight.uLit.value = 0.5 * ratio(t, BUILT, BUILT + 0.15) + 0.5 * second;
      glassLight.uPulse.value = pulse * (0.6 + 0.4 * second) * (1 - over);
      glassLight.uSweep.value = -0.3 + 1.7 * ratio(t, BUILT - 0.06, BUILT + 0.3);
      glassLight.uBurst.value = t < SHATTER ? ratio(t, SHATTER - 0.09, SHATTER) ** 2 : Math.exp(-(t - SHATTER) * 11);

      floorMat.uniforms.uOpacity.value = (0.18 * ratio(t, 0.3, BUILT) + 0.34 * ratio(t, BUILT, BUILT + 0.2) + 0.2 * second + 0.12 * pulse) * (1 - ratio(t, SHATTER, SHATTER + 0.6));

      // thin first; it draws in for a blink before it swells past its size and settles
      const draw = ratio(t, SWELL - 0.16, SWELL);
      const grow = ratio(t, SWELL, SWELL + 0.3);
      const swell = grow > 0 ? 1 - (1 - grow) ** 3 * Math.cos(grow * 5) : 0;
      const thin = PILLAR.thin * (1 - 0.5 * draw) * (0.4 + 0.6 * easeOut(ratio(t, BUILT, BUILT + 0.2)));
      const u = pillarMat.uniforms;
      u.uWidth.value = (thin + (PILLAR.thick - thin) * swell) * (1 + 0.1 * pulse) * (1 - over ** 2);
      u.uHeight.value = 300 + 120 * easeOut(second) + 160 * over;
      u.uSince.value = t - BUILT;
      u.uPower.value = second;
      u.uOpacity.value = (0.8 + 0.2 * pulse) * (1 - over);
      pillars.visible = t >= BUILT && over < 1;
    },
  };
}

export function createMageRoseEffect(ev: SkillVfxEvent): VfxEffect | null {
  return ev.kind === 'zone' && ev.vfxId === 'mage_rose_cathedral' ? roseWindow(ev) : null;
}
