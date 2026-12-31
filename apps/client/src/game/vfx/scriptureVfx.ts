import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { lightMaterial } from './holyGround';
import type { VfxEffect } from './witchVfx';

/**
 * 성직자 F 「성서의 기도」, 3D room only: a thick scripture opens over the priest and its leaves turn, and a verse of light
 * winds down around the body and sinks in. Short and small, as the heal is. It goes along with the priest.
 * Units are combat px around the feet; +Y up.
 */

const SECONDS = 1.45;
const OPEN_SEC = 0.24;
const CLOSE = { from: 1.08, to: 1.36 };
const VERSE = { from: 0.14, to: 1.12 };
const TOUCH_SEC = 0.5;
const BOOK = { up: 164, width: 35, height: 47, tilt: 0.36 };
const { clamp, smoothstep, lerp } = THREE.MathUtils;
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
  varying float vKind, vLayer, vSide, vTurn;
  void main() {
    float kind = sheet.z, layer = sheet.y;
    float s = position.x;
    vUv = vec2(s,position.y);
    vKind = kind; vLayer = layer; vSide = sheet.x;
    // how far this leaf has gone over: 0 = on the right, 1 = on the left
    float over = kind > 1.5 ? smoothstep(0.,1.,(leaf-layer*.15)/.38) : 0.;
    vTurn = over;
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
    float w = kind < .5 ? 1.08 : 1.;
    q *= ${BOOK.width.toFixed(1)}*w;
    // the pages of a stack lie on one another, a little apart
    float lift = kind < .5 ? -2.5 : kind < 1.5 ? layer*1.15 : ${(STACK * 1.15).toFixed(2)};
    vec3 p = vec3(q.x*sheet.x, (position.y-.5)*${BOOK.height.toFixed(1)}*(kind < .5 ? 1.09 : 1.), q.y+lift*open);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`;

const BOOK_FS = /* glsl */ `
  uniform float open, glow;
  varying vec2 vUv;
  varying float vKind, vLayer, vSide, vTurn;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  void main() {
    vec2 uv = vUv;
    vec2 e = min(uv,1.-uv)*vec2(${BOOK.width.toFixed(1)},${BOOK.height.toFixed(1)});
    if (vKind < .5) {
      float d = min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)});
      vec3 leather = mix(vec3(.030,.012,.020),vec3(.075,.030,.030),uv.x);
      float gilt = step(d,2.6);
      gl_FragColor = vec4(mix(leather,vec3(.95,.52,.13),gilt),1.);
      return;
    }
    // lines of writing, broken into words; the gutter and the borders stay clean
    float row = uv.y*13.;
    float line = floor(row);
    float word = hash(vec2(floor(uv.x*17.+line*3.7),line+vLayer*7.+vSide*3.));
    float ink = step(.32,fract(row))*step(fract(row),.68)*step(.24,word)*step(.13,uv.x)*step(uv.x,.88)*step(.9,line)*step(line,11.1);
    // one great cross opens the text on the right
    vec2 c = (uv-vec2(.31,.73))*vec2(${BOOK.width.toFixed(1)},${BOOK.height.toFixed(1)});
    float box = step(max(abs(c.x),abs(c.y)),9.)*step(0.,vSide)*(1.-step(1.5,vKind));
    float cross = max(step(abs(c.x),1.5)*step(abs(c.y),7.5),step(abs(c.y-2.),1.5)*step(abs(c.x),4.8));
    ink = mix(ink,cross,box);
    float edge = exp(-min(e.y,(1.-uv.x)*${BOOK.width.toFixed(1)})*.42);
    float gutter = exp(-uv.x*9.);
    vec3 page = mix(vec3(.66,.55,.37),vec3(.60,.27,.055),clamp(edge*.8,0.,1.));
    // the light comes from between the pages
    page += vec3(.40,.34,.20)*gutter*glow;
    vec3 col = mix(page,vec3(.20,.045,.006),ink*.82);
    gl_FragColor = vec4(col,1.);
  }
`;

const TEXT = 'LUX  IN  TENEBRIS  LUCET  \u2720  SANA  ME  DOMINE  \u2720  ';
let kept: THREE.CanvasTexture | null = null;
/** The verse, white on black, once for all casts. */
function verseTexture(): THREE.CanvasTexture {
  if (kept) return kept;
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.font = '700 50px Georgia, "Times New Roman", serif';
  // stretched to the full length, so that it repeats without a seam
  g.scale(canvas.width / g.measureText(TEXT).width, 1);
  g.fillText(TEXT, 0, 35);
  kept = new THREE.CanvasTexture(canvas);
  kept.wrapS = THREE.RepeatWrapping;
  kept.generateMipmaps = true;
  kept.minFilter = THREE.LinearMipmapLinearFilter;
  kept.anisotropy = 4;
  return kept;
}

const TURNS = 2.1;
const ROWS = 110;
const RIBBON = { top: BOOK.up - 16, bottom: 12, height: 15 };
/** A band that winds down around the priest: u = from the top down, v = across. */
function ribbonGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= ROWS; i++) {
    const u = i / ROWS;
    const a = Math.PI * 0.5 - u * TURNS * Math.PI * 2;
    const r = 12 + 31 * smoothstep(u, 0, 0.32) - 7 * smoothstep(u, 0.7, 1);
    const y = lerp(RIBBON.top, RIBBON.bottom, u);
    for (const v of [0, 1]) {
      pos.push(Math.cos(a) * r, y + (v - 0.5) * RIBBON.height, Math.sin(a) * r);
      uv.push(u, v);
    }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

const RIBBON_FS = /* glsl */ `
  uniform sampler2D verse;
  uniform float head, tail;
  varying vec2 vUv;
  void main() {
    float u = vUv.x;
    float shown = smoothstep(tail,tail+.10,u)*(1.-smoothstep(head-.05,head,u));
    if (shown <= 0.) discard;
    // the words travel with the band
    float ink = texture2D(verse,vec2((head-u)*-1.25,vUv.y)).r;
    float across = abs(vUv.y*2.-1.);
    float band = .13*(1.-smoothstep(.3,1.,across));
    float hem = .30*(1.-smoothstep(.0,.10,abs(across-.93)));
    float tip = exp(-abs(u-head+.045)*34.)*(1.-smoothstep(.2,1.,across))*.8;
    gl_FragColor = lightOf((max(ink*.98,max(band,hem))+tip)*shown);
  }
`;

/** Light that falls from the pages, behind the priest. */
const FALL_FS = /* glsl */ `
  uniform float power, reach;
  varying vec2 vUv;
  void main() {
    float half_ = mix(.95,.50,vUv.y);
    float x = abs(vUv.x*2.-1.)/half_;
    float down = smoothstep(1.-reach-.12,1.-reach,vUv.y);
    float amount = (1.-smoothstep(.1,1.,x))*down*smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.90,1.,vUv.y));
    gl_FragColor = lightOf(amount*.42*power);
  }
`;

/** What spreads at the feet when it has sunk in: a thin ring and a small cross of light. */
const TOUCH_FS = /* glsl */ `
  uniform float age;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv*2.-1.;
    float r = length(p), at = .30+.58*(1.-pow(1.-age,3.));
    float aa = fwidth(r), w = .017*(1.-age);
    float ring = (1.-smoothstep(w,w+aa*1.5,abs(r-at)))*step(.0005,w);
    float glow = exp(-abs(r-at)*13.)*.38*(1.-age);
    vec2 a = abs(p);
    float cross = 1.-smoothstep(0.,.03,min(a.x,a.y)-.040*(1.-age)*(1.-max(a.x,a.y)/at));
    cross *= step(max(a.x,a.y),at*.94);
    gl_FragColor = lightOf(max(ring,max(glow,cross*.7*(1.-age))));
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

  const open = { value: 0 }, leaf = { value: 0 }, glow = { value: 0 };
  const book = add(bookGeometry(), new THREE.ShaderMaterial({ uniforms: { open, leaf, glow }, vertexShader: BOOK_VS, fragmentShader: BOOK_FS, side: THREE.DoubleSide, transparent: true }), 3);
  book.material.userData.graspDepth = true; // its pages hide one another

  const head = { value: 0 }, tail = { value: 0 };
  const ribbon = add(ribbonGeometry(), lightMaterial(RIBBON_FS, { verse: { value: verseTexture() }, head, tail }), 4);
  const power = { value: 0 }, reach = { value: 0 };
  const fall = add(new THREE.PlaneGeometry(), lightMaterial(FALL_FS, { power, reach }), 1);
  fall.scale.set(104, BOOK.up - 8, 1);
  fall.position.set(0, (BOOK.up - 8) / 2, -7);
  const age = { value: 0 };
  const touch = add(new THREE.PlaneGeometry(), lightMaterial(TOUCH_FS, { age }), -1);
  touch.rotation.x = -Math.PI / 2;
  touch.position.y = 3;
  touch.scale.setScalar(136);

  return {
    root,
    duration: SECONDS,
    update(t) {
      const at = ev.follow?.();
      if (at) body.position.set(at.x, 0, at.y);

      const closing = smoothstep(t, CLOSE.from, CLOSE.to);
      open.value = easeOut(t / OPEN_SEC) * (1 - closing);
      leaf.value = (t - 0.16) / 0.92;
      glow.value = smoothstep(t, 0.1, 0.3) * (1 - closing);
      // it comes out of nothing and goes into nothing by size: white that fades would turn grey
      book.scale.setScalar(Math.max(0.001, easeOut(t / 0.2) * (1 - smoothstep(t, CLOSE.to - 0.12, CLOSE.to))));
      book.position.set(0, BOOK.up + 10 * (1 - easeOut(t / 0.3)) + Math.sin(t * 4) * 1.5, 4);
      book.rotation.set(BOOK.tilt, Math.sin(t * 2.2) * 0.07, 0);
      book.visible = t < CLOSE.to;

      const u = clamp((t - VERSE.from) / (VERSE.to - VERSE.from), 0, 1);
      head.value = 1.08 * (1 - (1 - Math.min(1, u * 1.55)) ** 1.6);
      tail.value = -0.12 + 1.2 * smoothstep(u, 0.36, 1);
      ribbon.rotation.y = -t * 1.3;
      ribbon.visible = u > 0 && u < 1;

      reach.value = easeOut((t - 0.1) / 0.3) * 1.15;
      power.value = smoothstep(t, 0.08, 0.2) * (1 - smoothstep(t, 0.8, CLOSE.to));
      fall.visible = power.value > 0;
      age.value = clamp((t - TOUCH_SEC) / 0.55, 0, 1);
      touch.visible = t >= TOUCH_SEC && age.value < 1;
    },
  };
}
