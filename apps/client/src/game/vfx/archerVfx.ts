import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수, 3D room only. Around the feet is a circle drawn in one thin line, and along it goes a cream-coloured air: thin
 * sheets that waver like silk in the wind, kept low around the feet (the user's wish), bright where they are seen from the side or end. It goes along with the archer.
 * Units are combat px around the feet; +Y up.
 */

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const easeOut = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;
const TAU = Math.PI * 2;

/** #FFF0C5 in linear light (a touch redder, as the blue room pulls it towards green), its warm shade for where the air is thin (thin cream looks grey over the dark), and the hot core. */
const COLORS = /* glsl */ `
  const vec3 WARM = vec3(1.,.57,.34);
  const vec3 CREAM = vec3(1.,.80,.56);
  const vec3 CORE = vec3(1.,.975,.90);
  vec4 airOf(float amount) {
    float a = clamp(amount,0.,1.);
    vec3 c = mix(WARM,CREAM,smoothstep(.04,.42,a));
    return vec4(mix(c,CORE,smoothstep(.55,1.,a)),a);
  }
`;

const RING_FS = /* glsl */ `
  uniform float power, spin;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv*2.-1.)*1.35;
    float r = length(p), aa = fwidth(r);
    float line = 1.-smoothstep(.016,.016+aa*1.4,abs(r-1.));
    float glow = exp(-abs(r-1.)*15.)*.42;
    // where the air passes, the line lights up
    float a = atan(p.y,p.x)+spin;
    float lit = .62+.38*pow(.5+.5*sin(a*3.),2.);
    gl_FragColor = airOf(max(line*.95,glow)*lit*power);
  }
`;

interface Sheet { at: number; span: number; height: number; radius: number; speed: number; seed: number }

const SHEET_VS = /* glsl */ `
  attribute vec4 shape; // where on the circle, how much of it, height, radius
  attribute vec2 pace;  // turning speed, seed
  uniform float clock, radius, height;
  uniform vec2 drag;
  varying vec2 vUv;
  varying float vSeed, vEdge;
  void main() {
    vUv = uv;
    vSeed = pace.y;
    // a long low swell, a little higher towards its head, thin at both ends; its upper hem goes up and down
    float tall = pow(sin(3.14159*pow(uv.x,1.35)),.65);
    tall *= .84+.16*sin(uv.x*8.-clock*7.+pace.y*5.);
    float h = uv.y*tall;
    float a = shape.x+(uv.x-1.)*shape.y+clock*pace.x;
    float wave = sin(uv.x*8.+uv.y*2.4-clock*9.+pace.y*3.)*.6+sin(uv.x*14.-uv.y*3.-clock*6.)*.25;
    float r = radius*shape.w*(1.+.16*h+wave*.20*uv.y);
    vec3 p = vec3(cos(a)*r, h*height*shape.z, sin(a)*r);
    p.xz += drag*h*h;
    vec3 outward = normalize(vec3(cos(a),.15,sin(a))+vec3(-sin(a),0.,cos(a))*wave*.9);
    vec4 view = modelViewMatrix*vec4(p,1.);
    vEdge = 1.-abs(dot(normalize(mat3(modelViewMatrix)*outward),normalize(-view.xyz)));
    gl_Position = projectionMatrix*view;
  }
`;

const SHEET_FS = /* glsl */ `
  uniform float power, clock, gone;
  varying vec2 vUv;
  varying float vSeed, vEdge;
  void main() {
    float u = vUv.x, v = vUv.y;
    // folds run along the sheet
    float fold = .5+.5*sin(v*9.+u*6.-clock*7.+vSeed*4.+sin(u*11.-clock*4.)*1.3);
    float ends = smoothstep(0.,.22,u)*(1.-smoothstep(.86,1.,u));
    float hem = smoothstep(.80,.97,v)*(1.-smoothstep(.985,1.,v));
    float foot = exp(-v*7.);
    float body = .24+.34*pow(fold,2.2)+.40*pow(vEdge,2.2);
    float amount = (body*(1.-.35*v)+hem*.45+foot*.40)*ends;
    // it is used up from the top down
    amount *= 1.-smoothstep(1.-gone*1.25,1.25-gone*1.25,v+.10*sin(u*17.+clock*5.));
    gl_FragColor = airOf(amount*power);
  }
`;

function sheetGeometry(sheets: Sheet[]): THREE.BufferGeometry {
  const COLS = 44, ROWS = 8;
  const pos: number[] = [], uv: number[] = [], shape: number[] = [], pace: number[] = [], index: number[] = [];
  for (const s of sheets) {
    const from = pos.length / 3;
    for (let i = 0; i <= COLS; i++) for (let j = 0; j <= ROWS; j++) {
      pos.push(i / COLS, j / ROWS, 0);
      uv.push(i / COLS, j / ROWS);
      shape.push(s.at, s.span, s.height, s.radius);
      pace.push(s.speed, s.seed);
    }
    for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
      const a = from + i * (ROWS + 1) + j, b = a + ROWS + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('shape', new THREE.Float32BufferAttribute(shape, 4));
  geo.setAttribute('pace', new THREE.Float32BufferAttribute(pace, 2));
  geo.setIndex(index);
  return geo;
}

const PLAIN_VS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;

const airMaterial = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: COLORS + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide });

const RADIUS = 40;
const SPIN = 8.5;
const GONE_SEC = 0.3;

/** Three sheets one after another on the circle, and inside them fainter ones that go a little faster. */
const sheetsOf = (leap: boolean): Sheet[] =>
  [0, 1, 2].flatMap((i) => [
    { at: (i * TAU) / 3, span: 2.9, height: [1, 0.62, 0.8][i], radius: 1, speed: SPIN, seed: i * 1.7 },
    ...(leap ? [{ at: (i * TAU) / 3 + 1, span: 2.4, height: 1.15 - i * 0.2, radius: 0.72, speed: SPIN * 1.25, seed: i * 2.3 + 0.9 }] : []),
  ]);

/** `archer_slide`: low, and it stays for as long as the leap can follow. `archer_leap`: it flares up and flies along. */
function air(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, leap: boolean): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const body = new THREE.Group();
  root.add(body);
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  const clock = { value: 0 }, power = { value: 0 }, gone = { value: 0 }, spin = { value: 0 };
  const radius = { value: RADIUS }, height = { value: 1 }, drag = { value: new THREE.Vector2() };
  const addRing = (parent: THREE.Object3D, shown: THREE.IUniform<number>) => {
    const ring = add(parent, new THREE.PlaneGeometry(), airMaterial(PLAIN_VS, RING_FS, { power: shown, spin }), -2);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2.5;
    return ring;
  };
  const ring = addRing(body, power);
  add(body, sheetGeometry(sheetsOf(leap)), airMaterial(SHEET_VS, SHEET_FS, { clock, power, gone, radius, height, drag }), 3);
  // the circle the archer jumped off stays on the floor and opens out
  const left = { value: 0 };
  const mark = leap ? addRing(root, left) : null;

  let endedAt = Infinity;
  const last = { x: 0, y: 0 };
  return {
    root,
    duration: leap ? 1.1 : 1.15,
    update(t, dt) {
      const at = ev.follow?.() ?? { x: 0, y: 0 };
      if (dt > 0) {
        // the air is left behind a little
        const ease = Math.min(1, dt * 16);
        drag.value.x = lerp(drag.value.x, clamp(((last.x - at.x) / dt) * 0.02, -9, 9), ease);
        drag.value.y = lerp(drag.value.y, clamp(((last.y - at.y) / dt) * 0.02, -9, 9), ease);
      }
      last.x = at.x;
      last.y = at.y;
      body.position.set(at.x, at.up ?? 0, at.y);

      if (endedAt === Infinity && t > 0.05 && !(ev.stillHeld?.() ?? t < 0.5)) endedAt = t;
      const over = clamp((t - endedAt) / GONE_SEC, 0, 1);
      clock.value = t;
      spin.value = -t * SPIN;
      power.value = smoothstep(t, 0, 0.07) * (1 - smoothstep(over, 0.5, 1));
      gone.value = over;
      const flare = leap ? 1 - smoothstep(t, 0.06, 0.42) : 0;
      radius.value = RADIUS * (0.55 + 0.45 * easeOut(t / 0.14)) * (1 + 0.28 * over);
      height.value = (leap ? 15.5 + 11.5 * flare : 11.5) * (0.4 + 0.6 * easeOut(t / 0.12));
      ring.scale.setScalar(radius.value * 2 * 1.35);
      body.visible = over < 1;
      if (mark) {
        const u = clamp(t / 0.45, 0, 1);
        left.value = 1 - u * u;
        mark.scale.setScalar(RADIUS * 2 * 1.35 * (0.8 + 0.75 * easeOut(u)));
        mark.visible = u < 1;
      }
    },
  };
}

export function createArcherEffect(ev: SkillVfxEvent): VfxEffect | null {
  if (ev.kind !== 'cast') return null;
  if (ev.vfxId === 'archer_slide') return air(ev, false);
  if (ev.vfxId === 'archer_leap') return air(ev, true);
  return null;
}
