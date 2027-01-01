import * as THREE from 'three';
import { STAR_SCRAWL_HOLD_SEC, STAR_SCRAWL_POUR_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { colUniform, createMageButterfly, GLSL_NOISE, makeBillboard, STAR_CLOUD_FS, traceForewing, traceHindwing, updateMageButterfly } from './mageVfx';
import type { VfxEffect } from './witchVfx';

/**
 * 마법사 E 「별 마법」, 3D room only: an empty magic circle opens ahead, a star is chalked into it stroke by stroke, and
 * once the fifth stroke closes it, stars, butterflies and beams fly out together in a straight pipe as wide as the circle.
 * Units are combat px; local +X is the way she aims, +Y up.
 */

const TAU = Math.PI * 2;
/** The three lights of the spell: everything that glows takes one of them. */
export const LIGHTS = { gold: 0xffb31a, blue: 0x2492ff, violet: 0x9440ff };
const LIGHT_LIST = [LIGHTS.gold, LIGHTS.violet, LIGHTS.blue];
const ratio = (t: number, from: number, to: number) => THREE.MathUtils.clamp((t - from) / (to - from), 0, 1);
const easeOut = (x: number, power = 3) => 1 - (1 - x) ** power;

/** Floor depth on screen against hit-box depth, as everywhere in the 3D room. */
const Z_STRETCH = 1.35;
const CIRCLE = { x: 52, y: 76 };
const STROKES = 5;
const DRAW_FROM = 0.1;
const STROKE_SEC = (STAR_SCRAWL_POUR_SEC - 0.04 - DRAW_FROM) / STROKES;
/** Part of a stroke's time the chalk is on the board; the rest it is lifted to the next corner. */
const STROKE_SHARE = 0.78;
const POUR = STAR_SCRAWL_POUR_SEC - 0.03;
const POUR_SEC = 0.55;
/** From the end of the pour until the last piece is gone. */
const FADE_SEC = 0.63;
/** A held pour repeats itself this often; longer than any piece lives. */
const LOOP_SEC = POUR_SEC * 2;
const POUR_COUNT = { stars: 39, sparkles: 21, dust: 72, butterflies: 15 };
/** Corners of the star within the circle, radius 1 = the circle. */
const STAR_RADIUS = 0.68;
const corner = (i: number): [number, number] => {
  const a = Math.PI / 2 - ((i * 2) % 5) * (TAU / 5);
  return [Math.cos(a) * STAR_RADIUS, Math.sin(a) * STAR_RADIUS];
};
const CORNERS = Array.from({ length: STROKES + 1 }, (_, i) => corner(i));

function scatter(seed: number) {
  let s = seed * 9301 + 49297;
  return (min = 0, max = 1) => {
    s = (s * 9301 + 49297) % 233280;
    return min + (s / 233280) * (max - min);
  };
}

const PLANE_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The circle in glowing ink and, inside it, the star in chalk. */
const CIRCLE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpen;
  uniform float uDraw;
  uniform float uLit;
  uniform float uFlash;
  uniform float uStarTurn;
  uniform float uOpacity;
  uniform vec2 uCorners[6];
  ${GLSL_NOISE}

  float line(float d, float w) { return 1.0 - smoothstep(w * 0.55, w, abs(d)); }

  void main() {
    vec2 p = vUv * 1.12;
    float r = length(p);
    if (r > 1.12) discard;
    float ang = atan(p.y, p.x);
    float turn = uTime;

    // drawn round from the top, both ways at once
    float drawn = 1.0 - smoothstep(uOpen - 0.02, uOpen + 0.001, abs(atan(p.x, p.y)) / 3.14159265);
    float rings = max(line(r - 0.97, 0.018), line(r - 0.8, 0.013));
    // the two rings and the marks between them (ticks, and a dot at every fifth) turn as one piece
    float cell = fract((ang + turn) / 6.2831853 * 40.0) - 0.5;
    float ticks = line(cell, 0.17) * step(0.845, r) * step(r, 0.925);
    float spot = fract((ang + turn) / 6.2831853 * 5.0) - 0.5;
    float dots = 1.0 - smoothstep(0.03, 0.045, length(vec2(spot * 6.2831853 / 5.0 * r, r - 0.885)));
    float clear = 1.0 - smoothstep(0.055, 0.075, length(vec2(spot * 6.2831853 / 5.0 * r, r - 0.885)));
    float ink = max(rings, max(ticks * 0.75 * (1.0 - clear), dots)) * drawn;
    float ringGlow = max(exp(-abs(r - 0.97) * 26.0), exp(-abs(r - 0.8) * 30.0) * 0.85);
    float glow = max(ringGlow, exp(-abs(r - 0.885) * 14.0) * 0.3) * drawn * (1.0 - smoothstep(1.03, 1.12, r));

    // chalk: five strokes, each a little crooked, grain worn through where the board shows
    // the finished star turns slowly by itself, against the rings
    float ct = cos(uStarTurn);
    float st = sin(uStarTurn);
    vec2 sp = vec2(p.x * ct + p.y * st, p.y * ct - p.x * st);
    float chalk = 0.0;
    float fresh = 0.0;
    for (int i = 0; i < 5; i++) {
      float done = clamp(uDraw - float(i), 0.0, 1.0);
      if (done <= 0.0) break;
      vec2 a = uCorners[i];
      vec2 ab = uCorners[i + 1] - a;
      float len = length(ab);
      vec2 dir = ab / len;
      vec2 q = sp - a;
      float along = dot(q, dir);
      float side = dot(q, vec2(-dir.y, dir.x));
      float seed = float(i) * 7.31;
      side += (vnoise(vec2(along * 3.2, seed)) - 0.5) * 0.055 + sin(along * 2.6 + seed) * 0.012;
      // the hand overshoots its corners by a hair
      float from = -0.035;
      float to = mix(from, len + 0.05, done);
      float inside = smoothstep(from - 0.012, from + 0.012, along) * (1.0 - smoothstep(to - 0.014, to + 0.01, along));
      float width = 0.047 * (0.8 + 0.4 * vnoise(vec2(along * 7.0, seed + 3.0)));
      float body = 1.0 - smoothstep(width * 0.6, width, abs(side));
      float grain = vnoise(vec2(along * 46.0 + seed, side * 92.0)) * 0.6 + hash21(floor(vec2(along * 85.0, side * 85.0) + seed)) * 0.4;
      float worn = smoothstep(0.2, 0.46, grain + (1.0 - abs(side) / width) * 0.2);
      chalk = max(chalk, inside * body * mix(worn, 1.0, uLit * 0.65));
      fresh = max(fresh, inside * exp(-abs(side) * 20.0) * mix(0.45 + 0.55 * exp(-(to - along) * 7.0) * step(done, 0.999), 1.0, uLit));
    }

    vec3 violet = vec3(0.45, 0.13, 0.95);
    vec3 lilac = vec3(0.78, 0.5, 1.0);
    vec3 paint = mix(vec3(0.16, 0.6, 1.0), vec3(1.0, 0.66, 0.16), smoothstep(-0.6, 0.6, p.x + p.y * 0.4));
    paint = mix(paint, vec3(0.8, 0.35, 1.0), smoothstep(0.55, 0.0, r));
    // the inside stays empty: just a breath of dark, so that white chalk reads on any background
    float board = (1.0 - smoothstep(0.93, 1.0, r)) * uOpen * 0.22;
    float a = max(board, glow);
    vec3 col = mix(vec3(0.02, 0.006, 0.06), violet, glow / max(a, 0.001));
    float wash = uLit * exp(-r * r * 2.6) * 0.3;
    vec3 chalkGlow = mix(violet, paint, uLit);
    float shine = max(wash, fresh * 0.8);
    col = mix(col, chalkGlow, shine / max(max(a, shine), 0.001));
    a = max(a, shine);
    col = mix(col, mix(lilac, vec3(1.0), uLit * 0.25), ink);
    a = max(a, ink);
    col = mix(col, vec3(1.0, 0.985, 0.95), chalk);
    a = max(a, chalk * 0.97);
    // for a moment light wells up from the star and out along the lines; the drawing stays readable in it
    float flare = uFlash * (exp(-r * r * 3.2) * 0.62 + exp(-abs(r - 0.885) * 9.0) * 0.5 + fresh * 0.5) * (1.0 - smoothstep(1.0, 1.12, r));
    col = mix(col, mix(vec3(0.86, 0.66, 1.0), vec3(1.0), clamp(flare, 0.0, 1.0)), clamp(flare, 0.0, 1.0) * (1.0 - chalk * 0.5));
    a = max(a, min(flare, 0.9));
    a *= uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

/** A soft beam of even width running from u = 0 outward. */
const BEAM_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHead;
  uniform float uTail;
  uniform float uOpacity;
  uniform vec3 uColor;
  ${GLSL_NOISE}
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    float v = abs(vUv.y);
    if (v > 1.0) discard;
    float shape = pow(1.0 - v, 1.6);
    float core = exp(-v * v * 26.0);
    float flow = 0.62 + 0.55 * vnoise(vec2(u * 5.0 - uTime * 7.0, vUv.y * 5.0));
    float span = (1.0 - smoothstep(uHead - 0.22, uHead, u)) * smoothstep(uTail - 0.3, uTail + 0.02, u) * (1.0 - smoothstep(0.62, 1.0, u));
    float a = (shape * 0.6 * flow + core * 0.22) * span * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.22), a);
    #include <colorspace_fragment>
  }
`;

/** Coloured light lying on the floor under the stream, like the light under 스테인드글라스의 개화: blurred pools, no outline. */
const FLOOR_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHead;
  uniform float uOpacity;
  uniform float uAspect;
  uniform vec3 uGold;
  uniform vec3 uBlue;
  uniform vec3 uViolet;
  void main() {
    float u = vUv.x * 0.5 + 0.5;
    vec3 sum = vec3(0.0);
    float weight = 0.0;
    for (int i = 0; i < 13; i++) {
      float fi = float(i);
      vec2 at = vec2(0.09 + 0.066 * fi, 0.5 * sin(fi * 2.4 + 0.6));
      at += vec2(0.022 * sin(uTime * 1.7 + fi * 1.9), 0.07 * cos(uTime * 1.4 + fi * 2.7));
      vec2 d = (vec2(u, vUv.y) - at) * vec2(uAspect, 1.0) / vec2(0.44 + 0.1 * sin(fi * 1.7), 0.3 + 0.05 * cos(fi * 2.3));
      float w = exp(-dot(d, d) * 1.5) * (0.8 + 0.2 * sin(uTime * 3.1 + fi * 2.1)) * (1.0 - smoothstep(uHead - 0.3, uHead, at.x));
      float hue = mod(fi, 3.0);
      sum += (hue < 0.5 ? uViolet : hue < 1.5 ? uGold : uBlue) * w;
      weight += w;
    }
    float edge = (1.0 - smoothstep(0.55, 1.0, abs(vUv.y))) * smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.78, 1.0, u));
    float a = (1.0 - exp(-weight * 1.3)) * edge * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(sum / max(weight, 0.001), a);
    #include <colorspace_fragment>
  }
`;

/** The one look of everything that glows here. d: distance to the outline, negative inside, in halves of the piece's size. */
const GLOW_BODY = /* glsl */ `
  /**
   * A light too bright for the eye: white right up to its outline, then no line but a soft spill of its colour.
   * Returns colour and alpha; cover = how solid.
   */
  vec4 glowBody(float d, vec3 tint, float glowEnd, out float cover) {
    // squared, because a little white already looks like a lot on screen
    float white = 1.0 - smoothstep(-0.13, 0.03, d);
    white *= white;
    float out_ = max(d + 0.03, 0.0);
    float spill = (exp(-out_ * out_ * 55.0) * 0.72 + exp(-out_ * 5.0) * 0.28) * glowEnd;
    float a = max(white, spill);
    cover = max(white, spill * 0.95);
    return vec4(mix(tint, mix(tint, vec3(1.0), 0.97), white), a);
  }
`;

const WING_FS = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform vec3 uTint;
  ${GLOW_BODY}
  void main() {
    // the texture holds the distance to the wing's outline, 0.5 = on it
    float d = (0.5 - texture2D(uMap, vUv * 0.5 + 0.5).r) * 1.0;
    float cover;
    vec4 c = glowBody(d, uTint, 1.0 - smoothstep(0.3, 0.48, d), cover);
    float a = c.a * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c.rgb, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
  }
`;

/** Room for the glow around the 96 x 128 wing picture; none on the hinge side, where the other wing is. */
const WING = { w: 96, h: 128, pad: 32 };
let wingField: THREE.DataTexture | null = null;

/** Distance to the outline of the 나비 흩어짐 butterfly, its wings and body melted into one shape with only a notch at the sides. */
function getWingField(): THREE.DataTexture {
  if (wingField) return wingField;
  const w = WING.w + WING.pad;
  const h = WING.h + WING.pad * 2;
  const measure = (trace: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.translate(0, WING.pad);
    trace(ctx);
    ctx.fill();
    const px = ctx.getImageData(0, 0, w, h).data;
    const inside = Array.from({ length: w * h }, (_, i) => px[i * 4 + 3] > 127);
    // two sweeps, each pixel taking the shortest way over its neighbours
    const away = (from: boolean) => {
      const d = Float32Array.from(inside, (v) => (v === from ? 0 : 1e4));
      const step = (i: number, x: number, dir: 1 | -1) => {
        let best = d[i];
        const back = i - dir * w;
        if (x - dir >= 0 && x - dir < w) best = Math.min(best, d[i - dir] + 1);
        if (back >= 0 && back < d.length) {
          best = Math.min(best, d[back] + 1);
          if (x > 0) best = Math.min(best, d[back - 1] + Math.SQRT2);
          if (x < w - 1) best = Math.min(best, d[back + 1] + Math.SQRT2);
        }
        d[i] = best;
      };
      for (let i = 0; i < d.length; i++) step(i, i % w, 1);
      for (let i = d.length - 1; i >= 0; i--) step(i, i % w, -1);
      return d;
    };
    const out = away(true);
    const into = away(false);
    return out.map((v, i) => v - into[i]);
  };
  const fore = measure(traceForewing);
  const hind = measure(traceHindwing);
  const body = measure((ctx) => {
    ctx.beginPath();
    ctx.ellipse(0, 67, 13, 23, 0, 0, TAU);
  });
  const melt = (p: number, q: number, k: number) => Math.min(p, q) - (Math.max(k - Math.abs(p - q), 0) ** 2) / (4 * k);
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = melt(melt(fore[y * w + x], hind[y * w + x], 18), body[y * w + x], 14);
      const at = ((h - 1 - y) * w + x) * 4;
      data[at] = THREE.MathUtils.clamp(127.5 - (d / (WING.h / 2)) * 255, 0, 255);
      data[at + 3] = 255;
    }
  }
  wingField = new THREE.DataTexture(data, w, h);
  wingField.minFilter = THREE.LinearFilter;
  wingField.magFilter = THREE.LinearFilter;
  wingField.needsUpdate = true;
  return wingField;
}

/** The 나비 흩어짐 butterfly in the glow of this spell. */
function glowButterfly(root: THREE.Object3D, size: number, tint: number, phase: number) {
  const b = createMageButterfly(root, size, { is3D: true, order: 6, phase });
  const unit = size / WING.h;
  const width = (WING.w + WING.pad) * unit;
  const geo = new THREE.PlaneGeometry(width, (WING.h + WING.pad * 2) * unit);
  geo.translate(width / 2, 0, 0);
  b.leftWing.geometry.dispose();
  for (const wing of [b.leftWing, b.rightWing]) {
    (wing.material as THREE.Material).dispose();
    wing.geometry = geo;
    wing.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uMap: { value: getWingField() }, uOpacity: { value: 0 }, uTint: colUniform(tint) },
      vertexShader: PLANE_VS,
      fragmentShader: WING_FS,
    });
  }
  return b;
}

/** What tumbles out, all in one draw. Kinds: 0 plump star, 1 four-point sparkle, 3 glittering dust. */
const SHOWER_VS = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  /** delay, life, size, kind */
  attribute vec4 aLook;
  /** seconds between repeats (0 = once), own spin, drop, phase */
  attribute vec4 aMove;
  attribute vec3 aTint;
  uniform float uTime;
  /** nothing new leaves the circle after this */
  uniform float uStop;
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vKind;
  varying float vLight;
  varying float vPhase;
  void main() {
    float t = uTime - aLook.x;
    bool over = false;
    if (aMove.x > 0.0 && t > 0.0) {
      float round_ = floor(t / aMove.x) * aMove.x;
      over = aLook.x + round_ >= uStop;
      t -= round_;
    }
    float age = t / aLook.y;
    vUv = position.xy * 2.0;
    vTint = aTint;
    vKind = aLook.w;
    vPhase = aMove.w + uTime * 26.0;
    vLight = 0.0;
    if (over || age <= 0.0 || age >= 1.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float gone = 1.0 - pow(1.0 - age, 1.7);
    vec3 way = aTo - aFrom;
    vec3 at = aFrom + vec3(way.x * gone, way.yz * pow(gone, 1.15));
    at.y += sin(t * 9.0 + aMove.w) * 5.0 * gone - aMove.z * t * t;
    vLight = smoothstep(0.0, 0.07, age) * (1.0 - smoothstep(0.62, 1.0, age));
    float spin = aMove.w + aMove.y * t;
    float size = aLook.z * smoothstep(0.0, 0.16, age) * (1.0 - 0.45 * smoothstep(0.6, 1.0, age));
    vec4 view = modelViewMatrix * vec4(at, 1.0);
    float scale = length(modelViewMatrix[0].xyz);
    view.xy += mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * position.xy * size * scale;
    gl_Position = projectionMatrix * view;
  }
`;

const SHOWER_FS = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vTint;
  varying float vKind;
  varying float vLight;
  varying float vPhase;
  ${GLSL_NOISE}
  ${GLOW_BODY}

  /** Signed distance to a five-pointed star (after Inigo Quilez). */
  float star5(vec2 p, float r, float inner) {
    const vec2 k1 = vec2(0.809016994375, -0.587785252292);
    const vec2 k2 = vec2(-k1.x, k1.y);
    p.x = abs(p.x);
    p -= 2.0 * max(dot(k1, p), 0.0) * k1;
    p -= 2.0 * max(dot(k2, p), 0.0) * k2;
    p.x = abs(p.x);
    p.y -= r;
    vec2 ba = inner * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
    float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
    return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
  }

  void main() {
    float r = length(vUv);
    if (r > 1.0) discard;
    float a;
    float cover;
    vec3 col;
    if (vKind < 0.5) {
      float d = star5(vUv, 0.46, 0.5) - 0.1;
      vec4 c = glowBody(d, vTint, 1.0 - smoothstep(0.7, 1.0, r), cover);
      col = c.rgb;
      a = c.a;
    } else if (vKind < 1.5) {
      float cross_ = sharpCrossStar(vUv, 0.95, 0.42);
      float core = exp(-r * r * 26.0);
      a = clamp(cross_ + core + exp(-r * r * 5.0) * 0.4, 0.0, 1.0);
      col = mix(vTint, vec3(1.0), clamp(core * 1.6 + cross_ * 0.8, 0.0, 1.0));
      cover = 0.0;
    } else {
      // a crisp grain in a little glow, winking as it turns
      float grain = 1.0 - smoothstep(0.26, 0.4, r);
      a = max(grain, exp(-r * r * 6.0) * 0.45 * (1.0 - smoothstep(0.7, 1.0, r))) * (0.72 + 0.28 * sin(vPhase));
      col = mix(vTint, vec3(1.0), grain * 0.6);
      cover = grain * 0.6;
    }
    a *= vLight;
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    // premultiplied: solid where cover is 1, pure added light where it is 0
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover);
  }
`;

interface Piece {
  from: THREE.Vector3;
  to: THREE.Vector3;
  delay: number;
  life: number;
  size: number;
  kind: 0 | 1 | 3;
  repeat: number;
  spin: number;
  drop: number;
  phase: number;
  tint: number;
}

function shower(root: THREE.Object3D, pieces: readonly Piece[]) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const put = (name: string, size: number, read: (p: Piece) => number[]) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(pieces.flatMap(read)), size));
  put('aFrom', 3, (p) => p.from.toArray());
  put('aTo', 3, (p) => p.to.toArray());
  put('aLook', 4, (p) => [p.delay, p.life, p.size, p.kind]);
  put('aMove', 4, (p) => [p.repeat, p.spin, p.drop, p.phase]);
  put('aTint', 3, (p) => new THREE.Color(p.tint).toArray());
  geo.instanceCount = pieces.length;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    premultipliedAlpha: true,
    uniforms: { uTime: { value: 0 }, uStop: { value: 0 } },
    vertexShader: SHOWER_VS,
    fragmentShader: SHOWER_FS,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 7;
  mesh.frustumCulled = false;
  mesh.userData.keepsAim = true;
  root.add(mesh);
  return mesh;
}

function flat(root: THREE.Object3D, geo: THREE.BufferGeometry, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, order: number, additive: boolean) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, ...uniforms },
    vertexShader: PLANE_VS,
    fragmentShader,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  root.add(mesh);
  return mesh;
}

/**
 * The circle stands across the aim. It leans only a little toward the camera, so that from the side it shows as a thin
 * ellipse and never as a bare line.
 * Returns its axes (right, up, normal) in the effect's own space.
 */
function circleAxes(aim: { x: number; y: number } | undefined, side: 1 | -1) {
  const a = aim ? Math.atan2(aim.y * side, aim.x * side) : 0;
  const normal = new THREE.Vector3(1 + 0.3 * side * Math.sin(a), 0.04, 0.3 * Math.cos(a)).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
  return { right, up: normal.clone().cross(right), normal };
}

/** Where the chalk is, in circle radii, and how many strokes are done. */
function chalkAt(t: number): { drawn: number; x: number; y: number; down: boolean } {
  const s = THREE.MathUtils.clamp((t - DRAW_FROM) / STROKE_SEC, 0, STROKES);
  const i = Math.min(STROKES - 1, Math.floor(s));
  const u = Math.min(1, (s - i) / STROKE_SHARE);
  const k = u * u * (3 - 2 * u);
  const [ax, ay] = CORNERS[i];
  const [bx, by] = CORNERS[i + 1];
  return { drawn: i + k, x: ax + (bx - ax) * k, y: ay + (by - ay) * k, down: s > 0 && s < STROKES && u < 1 };
}

function starScrawl(ev: Extract<SkillVfxEvent, { kind: 'cast' }>): VfxEffect {
  const root = new THREE.Group();
  const side = ev.facing;
  root.scale.x = side;
  const reach = ev.hitbox.rangeX;
  const halfDepth = (typeof ev.hitbox.halfZ === 'number' ? ev.hitbox.halfZ : 85) * Z_STRETCH;
  const radius = halfDepth;
  const { right, up, normal } = circleAxes(ev.aim, side);
  const center = new THREE.Vector3(CIRCLE.x, CIRCLE.y, 0);
  const onCircle = (x: number, y: number) => center.clone().addScaledVector(right, x * radius).addScaledVector(up, y * radius);
  /** A line of flight inside the pipe: from the circle straight ahead, `far` of the reach. */
  const lane = (angle: number, out: number, far: number) => {
    const from = onCircle(Math.cos(angle) * out, Math.sin(angle) * out);
    return { from, to: new THREE.Vector3(reach * far, from.y, from.z) };
  };

  const circle = flat(
    root,
    new THREE.PlaneGeometry(radius * 2.24, radius * 2.24),
    CIRCLE_FS,
    { uOpen: { value: 0 }, uDraw: { value: 0 }, uLit: { value: 0 }, uFlash: { value: 0 }, uStarTurn: { value: 0 }, uCorners: { value: CORNERS.map(([x, y]) => new THREE.Vector2(x, y)) } },
    4,
    false,
  );
  circle.userData.keepsAim = true;
  circle.position.copy(center);
  circle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal));

  const r = scatter(5);
  const floorGeo = new THREE.PlaneGeometry(reach + 34 - CIRCLE.x, halfDepth * 2.5);
  floorGeo.rotateX(-Math.PI / 2);
  const floor = flat(root, floorGeo, FLOOR_FS, { uHead: { value: 0 }, uAspect: { value: (reach + 34 - CIRCLE.x) / (halfDepth * 1.25) }, uGold: colUniform(LIGHTS.gold), uBlue: colUniform(LIGHTS.blue), uViolet: colUniform(LIGHTS.violet) }, 1, true);
  floor.userData.keepsAim = true;
  // from right under the circle to the end of the stream
  floor.position.set((CIRCLE.x + reach + 34) / 2, 2.4, 0);

  // Coloured haze gives the outpour a body under all the small pieces.
  const haze = Array.from({ length: 6 }, (_, i) => ({
    mesh: makeBillboard(
      root,
      radius * r(1.7, 2.1),
      STAR_CLOUD_FS,
      { uErode: { value: 0 }, uSeed: { value: i * 0.37 }, uDeep: colUniform(0x3b1192), uMid: colUniform([LIGHTS.violet, LIGHTS.blue][i % 2]), uTint: colUniform([0xb98aff, 0x7cc4ff, 0xffc861][i % 3]) },
      { order: 2 },
    ),
    to: new THREE.Vector3(reach * (0.36 + i * 0.115), CIRCLE.y + r(-0.2, 0.2) * radius, r(-0.25, 0.25) * radius),
    delay: POUR + i * 0.05,
  }));

  const beams = Array.from({ length: 9 }, (_, i) => {
    const length = reach * r(1, 1.12) - CIRCLE.x;
    const geo = new THREE.PlaneGeometry(length, r(20, 44));
    geo.translate(length / 2, 0, 0);
    const mesh = flat(root, geo, BEAM_FS, { uHead: { value: 0 }, uTail: { value: 0 }, uColor: colUniform(LIGHT_LIST[i % 3]) }, 3, true);
    // spread evenly over the circle, like seeds in a sunflower
    mesh.position.copy(lane(i * 2.4, Math.sqrt((i + 0.4) / 9) * 0.86, 1).from);
    return { mesh, start: POUR + ((i * 5) % 9) * 0.04 };
  });

  const pieces: Piece[] = [];
  // The first half of the loop is all a tap needs; a held key needs the second half too, to have no gap.
  const halves = ev.stillHeld ? 2 : 1;
  const pour = (kind: 0 | 1 | 3, count: number, size: [number, number], life: [number, number]) => {
    for (let i = 0; i < count * halves; i++) {
      pieces.push({
        ...lane(r(0, TAU), Math.sqrt(r()) * 0.88, r(0.8, 1.08)),
        delay: POUR + ((i + r(0, 0.9)) / count) * POUR_SEC,
        life: r(...life),
        size: r(...size),
        kind,
        repeat: LOOP_SEC,
        spin: r(-7, 7),
        drop: 0,
        phase: r(0, TAU),
        tint: LIGHT_LIST[i % 3],
      });
    }
  };
  pour(0, POUR_COUNT.stars, [24, 56], [0.5, 0.85]);
  pour(1, POUR_COUNT.sparkles, [20, 44], [0.35, 0.7]);
  pour(3, POUR_COUNT.dust, [6, 12], [0.5, 0.95]);
  // glittering dust that comes off the point of the chalk while it draws
  const DUST = 210;
  for (let i = 0; i < DUST; i++) {
    const at = DRAW_FROM + ((i + 0.5) / DUST) * STROKE_SEC * STROKES;
    const pen = chalkAt(at);
    const from = onCircle(pen.x, pen.y);
    pieces.push({ from, to: from.clone().add(new THREE.Vector3(r(-13, 13), r(-8, 18), r(-13, 17))), delay: at, life: r(0.34, 0.7), size: r(5, 10.5), kind: 3, repeat: 0, spin: 0, drop: r(40, 150), phase: r(0, TAU), tint: [0xffffff, 0xffe9b0, 0xe2c4ff][i % 3] });
  }
  const stream = shower(root, pieces);

  const pen = makeBillboard(root, 30, GLOW_FS, { uColor: colUniform(0xfff3d6) }, { additive: true, order: 8, viewZ: 6 });
  const burst = makeBillboard(root, radius * 5.4, GLOW_FS, { uColor: colUniform(0xd7b0ff) }, { additive: true, order: 8, viewZ: 12 });
  burst.position.copy(center);

  // The same butterflies as 나비 흩어짐, made of the same light as the stars.
  const flock = Array.from({ length: POUR_COUNT.butterflies * halves }, (_, i) => {
    const b = glowButterfly(root, r(28, 46), LIGHT_LIST[(i + 1) % 3], i * 1.7);
    return {
      b,
      ...lane(i * 2.4 + 1, Math.sqrt(((i % 15) + 0.6) / 15) * 0.82, r(0.8, 1.05)),
      start: POUR + 0.02 + (i / POUR_COUNT.butterflies) * POUR_SEC * 0.96,
      life: r(0.62, 0.8),
      roll: r(-0.5, 0.5),
      sway: r(3, 7),
      rate: r(30, 40),
    };
  });

  /** How long it pours: the whole time allowed while the key is down, then up to the moment it was let go. */
  let pourSec = ev.stillHeld ? STAR_SCRAWL_HOLD_SEC : POUR_SEC;
  let held = !!ev.stillHeld;
  /** Age within the current repeat, or -1 when nothing (more) comes. */
  const repeated = (t: number, start: number, every: number) => {
    if (t < start) return -1;
    const round = Math.floor((t - start) / every) * every;
    return start + round >= POUR + pourSec ? -1 : t - start - round;
  };

  const effect: VfxEffect = {
    root,
    duration: POUR + pourSec + FADE_SEC,
    update(t) {
      const after = t - POUR;
      if (held && !ev.stillHeld?.()) {
        held = false;
        pourSec = THREE.MathUtils.clamp(after, POUR_SEC, STAR_SCRAWL_HOLD_SEC);
        effect.duration = POUR + pourSec + FADE_SEC;
      }
      const chalk = chalkAt(t);
      const cu = circle.material.uniforms;
      cu.uTime.value = t;
      cu.uOpen.value = easeOut(ratio(t, 0, 0.13), 2) * 1.03;
      cu.uDraw.value = t < DRAW_FROM ? 0 : chalk.drawn;
      cu.uLit.value = ratio(t, POUR - 0.05, POUR + 0.02) * (1 - 0.45 * ratio(after, pourSec, pourSec + 0.2));
      cu.uOpacity.value = 1 - ratio(after, pourSec, pourSec + 0.28);
      cu.uStarTurn.value = 0.5 * Math.max(0, after);
      cu.uFlash.value = ratio(after, -0.05, 0) * (1 - ratio(after, 0.03, 0.24)) ** 1.6;

      pen.position.copy(onCircle(chalk.x, chalk.y));
      pen.material.uniforms.uOpacity.value = chalk.down ? 0.85 : 0;
      burst.material.uniforms.uOpacity.value = after < -0.03 ? 0 : 0.5 * ratio(after, -0.03, 0.02) * (1 - ratio(after, 0.02, 0.26)) ** 2;

      const fu = floor.material.uniforms;
      fu.uTime.value = t;
      fu.uHead.value = 1.35 * easeOut(ratio(after, 0, 0.4), 2);
      fu.uOpacity.value = after < 0 ? 0 : 0.95 * (1 - ratio(after, pourSec + 0.05, pourSec + 0.57));

      for (const h of haze) {
        const u = Math.max(0, repeated(t, h.delay, 0.8)) / 0.8;
        h.mesh.position.lerpVectors(center, h.to, easeOut(u, 2.4));
        h.mesh.scale.setScalar(0.35 + 0.85 * easeOut(u));
        h.mesh.material.uniforms.uTime.value = t;
        h.mesh.material.uniforms.uErode.value = 0.05 + 0.85 * u;
        h.mesh.material.uniforms.uOpacity.value = u <= 0 ? 0 : Math.min(1, u * 9) * (1 - u ** 1.8) * 0.2;
      }
      for (const { mesh, start } of beams) {
        const own = repeated(t, start, 0.6);
        const bu = mesh.material.uniforms;
        bu.uTime.value = t + start * 5;
        bu.uHead.value = 1.25 * easeOut(ratio(own, 0, 0.16), 2);
        bu.uTail.value = 1.1 * ratio(own, 0.2, 0.52) ** 1.4;
        bu.uOpacity.value = own < 0 ? 0 : 1.3 * (1 - ratio(own, 0.34, 0.54));
      }
      stream.material.uniforms.uTime.value = t;
      stream.material.uniforms.uStop.value = POUR + pourSec;
      for (const f of flock) {
        const u = ratio(repeated(t, f.start, LOOP_SEC), 0, f.life);
        const k = easeOut(u, 1.7);
        f.b.group.position.lerpVectors(f.from, f.to, k);
        f.b.group.position.y += Math.sin(t * 11 + f.b.phase) * f.sway * k;
        f.b.group.position.z += Math.cos(t * 8 + f.b.phase) * f.sway * k;
        f.b.group.rotation.set(-0.36, 0, f.roll + Math.sin(t * 7 + f.b.phase) * 0.28);
        f.b.group.scale.setScalar(0.3 + 0.7 * easeOut(ratio(u, 0, 0.22)));
        updateMageButterfly(f.b, t, f.rate, u <= 0 ? 0 : Math.min(1, u * 10) * (1 - ratio(u, 0.68, 1)));
      }
    },
  };
  return effect;
}

/** Plain round glow: the point of the chalk, and the flash when the star is complete. */
const GLOW_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec3 uColor;
  void main() {
    float r2 = dot(vUv, vUv);
    float fall = max(0.0, 1.0 - sqrt(r2));
    float a = clamp(exp(-r2 * 22.0) + exp(-r2 * 6.0) * 0.5 * fall, 0.0, 1.0) * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), exp(-r2 * 18.0)), a);
    #include <colorspace_fragment>
  }
`;

export function createMageStarEffect(ev: SkillVfxEvent): VfxEffect | null {
  return ev.kind === 'cast' && ev.vfxId === 'mage_star_scrawl' ? starScrawl(ev) : null;
}
