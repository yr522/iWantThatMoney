import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { lightMaterial } from './holyGround';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 F 「성서의 기도」, 3D room only: a scripture floats up over the priest and opens, and its pages burn white. Out of
 * the fold light breaks in every direction, in shafts of all widths: white at the book, gold where they end, with clean
 * sides. When the book shuts they narrow to nothing. Short and small, as the heal is. It goes along with the priest.
 * Units are combat px around the feet; +Y up.
 */

const SECONDS = 1.6;
const RISE_SEC = 0.7;
const OPEN = { from: 0.08, to: 0.36 };
const CLOSE = { from: 1.18, to: 1.46 };
/** `lean` < 0: the pages look up. */
const SIZE = 0.8; // of the book and its light together
const BOOK = { up: 160, rise: 50, width: 34, height: 46, lean: -0.78 };
/** The shafts. `reach`: how far the longest go; `out`: when they break out; `shut`: when they narrow away. */
export const RAYS = { reach: 92, out: 0.16, outSec: 0.2, shut: { from: 1.14, to: 1.38 } };
const { clamp, smoothstep } = THREE.MathUtils;
const easeOut = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;

/** Pages lying on each side, and the ones that turn. */
const STACK = 5;
const TURNING = 4;
const COLS = 14;

/** Every sheet is the same strip, from the spine (x = 0) out; the shader bends it into place. `sheet`: side, layer, kind. */
function bookGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], sheet: number[] = [], index: number[] = [];
  const add = (side: number, layer: number, kind: number) => {
    const from = pos.length / 3;
    for (let i = 0; i <= COLS; i++) for (const v of [0, 1]) {
      pos.push(i / COLS, v, layer * 0.01);
      sheet.push(side, layer, kind);
    }
    for (let i = 0; i < COLS; i++) index.push(from + i * 2, from + i * 2 + 2, from + i * 2 + 1, from + i * 2 + 1, from + i * 2 + 2, from + i * 2 + 3);
  };
  for (const side of [1, -1]) {
    add(side, 0, 0); // cover
    for (let i = 1; i <= STACK; i++) add(side, i, 1);
  }
  for (let i = 0; i < TURNING; i++) add(1, i, 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('sheet', new THREE.Float32BufferAttribute(sheet, 3));
  geo.setIndex(index);
  return geo;
}

const BOOK_VS = /* glsl */ `
  attribute vec3 sheet;
  uniform float open, leaf;
  varying vec2 vUv;
  varying float vKind;
  void main() {
    float kind = sheet.z, layer = sheet.y;
    float s = position.x;
    vUv = vec2(s,position.y);
    vKind = kind;
    // how far this leaf has gone over: 0 = on the right, 1 = on the left
    float over = kind > 1.5 ? smoothstep(0.,1.,(leaf-layer*.15)/.38) : 0.;
    // a page rises from the spine and lies down again; a cover is flat
    float rise = kind < .5 ? .10 : .62;
    float bow = kind < .5 ? .001 : -.86;
    float from = mix(1.5708,rise,open);
    float bend = mix(.001,bow,open);
    from = mix(from,3.14159-from,over);
    bend = mix(bend,-bend,over);
    // a turning leaf lags behind its spine
    bend += sin(over*3.14159)*-1.5*step(1.5,kind);
    if (abs(bend) < .002) bend = .002;
    vec2 q = vec2(sin(from+bend*s)-sin(from),cos(from)-cos(from+bend*s))/bend;
    float w = kind < .5 ? 1.11 : 1.;
    q *= ${BOOK.width.toFixed(1)}*w;
    // the pages of a stack lie on one another, a little apart
    float lift = kind < .5 ? -2.5 : kind < 1.5 ? layer*1.15 : ${(STACK * 1.15).toFixed(2)};
    vec3 p = vec3(q.x*sheet.x, (position.y-.5)*${BOOK.height.toFixed(1)}*(kind < .5 ? 1.13 : 1.), q.y+lift*open);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`;

const BOOK_FS = /* glsl */ `
  varying vec2 vUv;
  varying float vKind;
  void main() {
    vec2 uv = vUv;
    vec2 e = min(uv,1.-uv)*vec2(${BOOK.width.toFixed(1)},${BOOK.height.toFixed(1)});
    if (vKind < .5) {
      float d = min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)});
      vec3 leather = mix(vec3(.060,.018,.002),vec3(.105,.034,.004),uv.x);
      float gilt = step(abs(d-1.5),.55);
      gl_FragColor = vec4(mix(leather,vec3(.52,.25,.010),gilt),1.);
      return;
    }
    // burnt white: the writing is gone in the light, and only a gold line at the rim keeps the leaves apart
    float d = min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)});
    float line = max(1.-smoothstep(.5,1.5,d),.8*(1.-smoothstep(.3,1.3,uv.x*${BOOK.width.toFixed(1)})));
    vec3 col = mix(vec3(1.,.985,.93),vec3(.92,.34,.02),line);
    gl_FragColor = vec4(col,1.);
  }
`;

/** `at`: degrees, 0 = right, 90 = up. `toward`: how far it leans to the viewer (+) or away. Widths in px, at the book and at the end. */
interface Shaft { at: number; toward: number; long: number; from: number; to: number; power: number; front?: boolean }
/** Laid out by hand: wide ones in uneven groups, gaps between them, and thin ones that cross the gaps. */
const SHAFTS: readonly Shaft[] = [
  // wide and thin as a veil
  { at: 108, toward: -0.2, long: 0.94, from: 7, to: 34, power: 0.5 },
  { at: 40, toward: -0.3, long: 0.98, from: 6, to: 27, power: 0.56 },
  { at: 187, toward: -0.1, long: 0.9, from: 7, to: 36, power: 0.5 },
  { at: 334, toward: -0.2, long: 0.86, from: 5, to: 24, power: 0.5 },
  { at: 247, toward: -0.1, long: 0.74, from: 5, to: 22, power: 0.5 },
  { at: 296, toward: 0.1, long: 0.76, from: 6, to: 26, power: 0.48 },
  // the ones that carry it
  { at: 141, toward: 0.1, long: 1, from: 3, to: 11, power: 0.86 },
  { at: 99, toward: 0.2, long: 0.8, from: 3, to: 9, power: 0.8 },
  { at: 63, toward: -0.1, long: 1, from: 3, to: 10, power: 0.88 },
  { at: 33, toward: 0.2, long: 0.84, from: 3, to: 8, power: 0.84 },
  { at: 11, toward: 0.1, long: 1, from: 3, to: 10, power: 0.84 },
  { at: 201, toward: 0.2, long: 0.96, from: 3, to: 10, power: 0.84 },
  { at: 169, toward: 0, long: 0.8, from: 2.5, to: 7, power: 0.8 },
  { at: 264, toward: 0.2, long: 0.72, from: 2.5, to: 8, power: 0.8, front: true },
  { at: 311, toward: 0.3, long: 0.84, from: 2.5, to: 8, power: 0.82, front: true },
  { at: 226, toward: 0.3, long: 0.84, from: 2.5, to: 7, power: 0.8, front: true },
  // needles
  { at: 124, toward: 0.2, long: 1.08, from: 2.2, to: 0.6, power: 1 },
  { at: 86, toward: 0.1, long: 1.02, from: 2, to: 0.6, power: 1 },
  { at: 74, toward: 0.3, long: 0.84, from: 1.6, to: 0.5, power: 1, front: true },
  { at: 51, toward: 0, long: 1.1, from: 2.2, to: 0.6, power: 1 },
  { at: 22, toward: 0.3, long: 1.04, from: 1.8, to: 0.6, power: 1, front: true },
  { at: 352, toward: 0.1, long: 1.08, from: 2, to: 0.6, power: 1 },
  { at: 155, toward: 0.3, long: 1.1, from: 2, to: 0.6, power: 1, front: true },
  { at: 214, toward: 0, long: 1.06, from: 2, to: 0.6, power: 1 },
  { at: 238, toward: 0.2, long: 0.92, from: 1.6, to: 0.5, power: 1, front: true },
  { at: 279, toward: 0.1, long: 0.86, from: 2, to: 0.6, power: 1, front: true },
  { at: 322, toward: 0.2, long: 1.02, from: 2, to: 0.6, power: 1, front: true },
];

function shaftGeometry(front: boolean): THREE.BufferGeometry {
  const pos: number[] = [], way: number[] = [], span: number[] = [], look: number[] = [], index: number[] = [];
  SHAFTS.forEach((ray, i) => {
    if (!!ray.front !== front) return;
    const a = THREE.MathUtils.degToRad(ray.at);
    const from = pos.length / 3;
    for (const u of [0, 1]) for (const v of [-1, 1]) {
      pos.push(u, v, 0);
      way.push(Math.cos(a), Math.sin(a), ray.toward);
      span.push(ray.long * RAYS.reach, ray.from / 2, ray.to / 2);
      look.push(ray.power, (i * 0.618) % 1);
    }
    index.push(from, from + 2, from + 1, from + 1, from + 2, from + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('way', new THREE.Float32BufferAttribute(way, 3));
  geo.setAttribute('span', new THREE.Float32BufferAttribute(span, 3));
  geo.setAttribute('look', new THREE.Float32BufferAttribute(look, 2));
  geo.setIndex(index);
  return geo;
}

/** Each shaft is a flat blade that always shows its broad side to the camera. */
const SHAFT_VS = /* glsl */ `
  attribute vec3 way, span;
  attribute vec2 look;
  uniform float clock, wide, back, nearer;
  varying float vU, vAcross, vHalf, vPower, vSeed;
  void main() {
    vSeed = look.y; vPower = look.x; vU = position.x;
    // out fast and a little too far, then back to its length
    float t = clamp((clock-${RAYS.out.toFixed(2)}-look.y*.07)/${RAYS.outSec.toFixed(2)},0.,1.);
    float s = t-1.;
    float reach = (1.+2.6*s*s*s+1.6*s*s)*back;
    // they wander a little, each at its own pace
    float turn = (look.y-.5)*.16*clock;
    vec3 d = normalize(vec3(way.x*cos(turn)-way.y*sin(turn),way.x*sin(turn)+way.y*cos(turn),way.z));
    vec4 at = modelViewMatrix*vec4(d*span.x*reach*position.x,1.);
    vec3 along = mat3(modelViewMatrix)*d;
    float unit = length(modelViewMatrix[0].xyz);
    float half_ = mix(span.y,span.z,position.x)*wide*step(.001,t);
    vHalf = half_;
    // a little room beside it, for a smooth side
    float room = half_+.8*step(.001,half_);
    vAcross = position.y*room;
    at.xyz += normalize(cross(along,at.xyz))*position.y*room*unit;
    gl_Position = projectionMatrix*at;
    gl_Position.z -= nearer*gl_Position.w;
  }
`;
const SHAFT_FS = /* glsl */ `
  varying float vU, vAcross, vHalf, vPower, vSeed;
  void main() {
    float d = abs(vAcross), aa = max(fwidth(vAcross),.35);
    float side = 1.-smoothstep(vHalf-aa*.5,vHalf+aa*.5,d);
    float mid = 1.-clamp(d/max(vHalf,.001),0.,1.);
    // finer threads of light inside the wide ones
    float x = vAcross/max(vHalf,.001);
    float threads = .84+.16*sin(x*5.3+vSeed*40.)*sin(x*2.1+vSeed*17.);
    float end = 1.-smoothstep(.5,1.,vU);
    float amount = vPower*threads*(.78+.22*mid)*(.55+.45*(1.-vU))*end*1.45;
    vec4 c = lightOf(amount);
    gl_FragColor = vec4(c.rgb,c.a*side);
  }
`;

export interface ShaftLight {
  /** seconds; they break out at `RAYS.out` */
  clock: THREE.IUniform<number>;
  /** 0 = narrowed to nothing, 1 = their own width */
  wide: THREE.IUniform<number>;
  /** how much of their length is left */
  back: THREE.IUniform<number>;
}

/** The shafts, out of the middle of `into`. `nearer`: drawn in front of whatever stands this close behind them. */
export function addShafts(into: THREE.Group, { clock, wide, back }: ShaftLight, nearer = 0) {
  for (const front of [false, true]) {
    const mat = lightMaterial(SHAFT_FS, { clock, wide, back, nearer: { value: front ? nearer + 0.02 : nearer } });
    mat.vertexShader = SHAFT_VS;
    const mesh = new THREE.Mesh(shaftGeometry(front), mat);
    mesh.renderOrder = front ? 5 : 2;
    mesh.frustumCulled = false;
    into.add(mesh);
  }
}

/** The blaze right around the pages. */
const BLAZE_FS = /* glsl */ `
  uniform float wide;
  varying vec2 vUv;
  void main() {
    float r = length(vUv*2.-1.);
    gl_FragColor = lightOf((exp(-r*3.4)*1.25-.042)*wide);
  }
`;

export function openScripture(ev: Extract<SkillVfxEvent, { kind: 'cast' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const body = new THREE.Group();
  root.add(body);
  const add = (geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    body.add(mesh);
    return mesh;
  };

  const open = { value: 0 }, leaf = { value: 0 }, clock = { value: 0 }, wide = { value: 0 }, back = { value: 1 };
  const book = add(bookGeometry(), new THREE.ShaderMaterial({ uniforms: { open, leaf }, vertexShader: BOOK_VS, fragmentShader: BOOK_FS, side: THREE.DoubleSide, transparent: true }), 3);
  book.material.userData.graspDepth = true; // its pages hide one another

  const light = new THREE.Group();
  light.scale.setScalar(SIZE);
  body.add(light);
  const blaze = add(new THREE.PlaneGeometry(190, 150), lightMaterial(BLAZE_FS, { wide }), 1);
  light.add(blaze);
  addShafts(light, { clock, wide, back });

  return {
    root,
    duration: SECONDS,
    update(t) {
      const at = ev.follow?.();
      if (at) body.position.set(at.x, 0, at.y);

      const closing = smoothstep(t, CLOSE.from, CLOSE.to);
      open.value = easeOut((t - OPEN.from) / (OPEN.to - OPEN.from)) * (1 - closing);
      leaf.value = (t - 0.3) / 0.8;
      clock.value = t;
      wide.value = smoothstep(t, 0.14, 0.24) * (1 - smoothstep(t, RAYS.shut.from, RAYS.shut.to));
      // it comes out of nothing and goes into nothing by size: white that fades would turn grey
      book.scale.setScalar(SIZE * Math.max(0.001, easeOut(t / 0.2) * (1 - smoothstep(t, CLOSE.to - 0.12, CLOSE.to))));
      const up = BOOK.up - BOOK.rise * (1 - easeOut(t / RISE_SEC)) + Math.sin(t * 4) * 1.5;
      book.position.set(0, up, 4);
      book.rotation.set(BOOK.lean, Math.sin(t * 2.2) * 0.07, 0);
      book.visible = t < CLOSE.to;

      back.value = t > 1 ? 0.25 + 0.75 * wide.value : 1;
      // from the fold, and behind the pages
      light.position.set(0, up + 4 * SIZE, 2);
      light.visible = wide.value > 0;
    },
  };
}
