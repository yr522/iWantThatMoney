import * as THREE from 'three';
import { ARCHER_RELEASE_SEC } from '../basicAttack';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수 basic attack, 3D room only. A spindle of light slides off the bow and two circles of light open around it. Everything
 * flashes white once: only the arrow comes out of it and flies to the enemy, and its force pushes the circles back.
 * Units are combat px; +X is the way it flies, +Y up. White inside, apricot running into light pink where the light ends.
 */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;
type Uniforms = Record<string, THREE.IUniform>;

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;
/** how high the arrow flies: the height the runtime fires shots at */
const HEIGHT = 54;
/** how far ahead of the archer the arrow is when it comes loose: where the runtime puts a new shot */
const MUZZLE = 30;

const COLORS = /* glsl */ `
  const vec3 APRICOT = vec3(1.,.50,.22);
  const vec3 PINK = vec3(1.,.30,.47);
  vec4 glowOf(float amount, float hue, float white) {
    float a = clamp(amount,0.,1.);
    vec3 edge = mix(APRICOT,PINK,smoothstep(.1,.9,hue));
    vec3 c = mix(edge,mix(edge,vec3(1.),.30),smoothstep(.25,.75,a));
    c = mix(c,vec3(1.),smoothstep(.74,1.,a));
    // thin light keeps its colour: pale and see-through it would turn brown over the dark floor
    return vec4(mix(c,vec3(1.),white),1.-(1.-a)*(1.-a));
  }
`;

const material = (vertexShader: string, fragmentShader: string, uniforms: Uniforms, side: THREE.Side = THREE.DoubleSide) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: COLORS + fragmentShader, transparent: true, depthWrite: false, side });

function add(root: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.ShaderMaterial, order: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = order;
  mesh.frustumCulled = false;
  mesh.userData.keepsAim = true;
  root.add(mesh);
  return mesh;
}

/** Vertices of many small grids in one geometry, each grid with values of its own. */
function grids<T>(items: readonly T[], cols: number, rows: number, attributes: Record<string, { size: number; of: (item: T) => number[] }>): THREE.BufferGeometry {
  const uv: number[] = [], index: number[] = [];
  const values = Object.entries(attributes).map(([name, a]) => ({ name, ...a, list: [] as number[] }));
  items.forEach((item) => {
    const from = uv.length / 2;
    const own = values.map((v) => v.of(item));
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
      uv.push(i / cols, j / rows);
      values.forEach((v, k) => v.list.push(...own[k]));
    }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const a = from + i * (rows + 1) + j, b = a + rows + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Array((uv.length / 2) * 3).fill(0), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  for (const v of values) geo.setAttribute(v.name, new THREE.Float32BufferAttribute(v.list, v.size));
  geo.setIndex(index);
  return geo;
}

// ------------------------------------------------------------------ body of light

const BODY_VS = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(position,1.);
    vN = normalMatrix*normal;
    vEye = -eye.xyz;
    gl_Position = projectionMatrix*eye;
  }
`;
const BODY_FS = /* glsl */ `
  uniform float power, white, clock;
  varying vec2 vUv;
  varying vec3 vN, vEye;
  void main() {
    float facing = abs(dot(normalize(vN),normalize(vEye)));
    float along = vUv.y;
    // light streams back along it
    float stream = .5+.5*sin(vUv.x*25.13+sin(along*9.+clock*34.)*1.6);
    float ends = smoothstep(0.,.3,along)*smoothstep(1.02,.97,along);
    float amount = (.30*smoothstep(0.,.22,facing)+.74*smoothstep(.42,1.,facing))*(.82+.18*stream);
    amount *= mix(.48,1.,smoothstep(.2,.85,along));
    gl_FragColor = glowOf(amount*ends*power,1.-along,white);
  }
`;

/** A round body along +X whose tip is at 0 and whose tail is at -length; thickest at `belly` of the way from tail to tip. */
function needle(length: number, radius: number, belly: number): THREE.BufferGeometry {
  const STEPS = 28;
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const u = i / STEPS;
    const r = u < belly ? Math.sin((u / belly) * Math.PI * 0.5) ** 1.5 : 1 - ((u - belly) / (1 - belly)) ** 1.35;
    return new THREE.Vector2(Math.max(0.01, r * radius), (u - 1) * length);
  });
  return new THREE.LatheGeometry(points, 14).rotateZ(-Math.PI / 2);
}

// ------------------------------------------------------------------ circles

interface Ring {
  radius: number;
  /** how much larger it is in the end */
  grow: number;
  at: number;
  life: number;
  /** where along the flight it opens, how long it stays there, and how far it is pushed then */
  x: number;
  wait: number;
  push: number;
  width: number;
}

/** half the width of the strip the stroke and its glow are drawn on */
const RING_BAND = 25;
/**
 * The circles stand across the flight. Seen from the side they would be a line, so they are leaned until a part of them faces
 * the camera: `OPEN` is the least width of the oval, in heights.
 */
const RING_VS = /* glsl */ `
  attribute vec4 size;  // radius, grow, width, how long it waits
  attribute vec4 beat;  // at, life, x, push
  uniform float clock;
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  const float OPEN = .34;
  void main() {
    float sec = clock-beat.x;
    float age = sec/beat.y;
    vAge = age; vWidth = size.z; vHue = 0.; vRound = uv.x; vSeed = beat.z; vOff = (uv.y*2.-1.)*${RING_BAND.toFixed(1)};
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float born = 1.-pow(1.-min(1.,sec/.07),3.);
    float pushed = 1.-pow(1.-clamp((sec-size.w)/(beat.y-size.w),0.,1.),3.);
    float r = size.x*mix(.45,1.,born)*mix(1.,size.y,pushed)+vOff;
    float a = uv.x*6.28318;
    vHue = .5-.5*sin(a);

    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 mid = modelViewMatrix*vec4(beat.z+beat.w*pushed,0.,0.,1.);
    vec3 eye = normalize(-mid.xyz);
    float seen = dot(along,eye);
    vec3 n = along;
    if (abs(seen) < OPEN) n = normalize(normalize(along-eye*seen)*sqrt(1.-OPEN*OPEN)+eye*(seen < 0. ? -OPEN : OPEN));
    vec3 side = normalize(cross(normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.)),n));
    vec3 up = cross(n,side);
    // the outer hem leans back: a bowl, not a sheet of paper
    gl_Position = projectionMatrix*vec4(mid.xyz+((side*cos(a)+up*sin(a))*r-along*vOff*.45)*length(modelViewMatrix[1].xyz),1.);
  }
`;
/** A broad brush stroke closed into a circle: its hairs run round and round along it, and it swells and thins on the way. */
const RING_FS = /* glsl */ `
  uniform float white, clock;
  varying float vOff, vAge, vHue, vWidth, vRound, vSeed;
  float hash(vec2 p) { return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  // the same again after this many steps, so that the circle has no seam
  float noise(vec2 p, float turn) {
    vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    float a = mod(i.x,turn), b = mod(i.x+1.,turn);
    return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
  }
  void main() {
    float left = 1.-smoothstep(.42,1.,vAge);
    float turn = vRound*6.28318, flow = clock*9.;
    // broad where the stroke was pressed, and the broad part travels
    float press = .62+.38*sin(turn-flow*.62+vSeed)+.14*sin(turn*3.-flow*1.3);
    float wide = vWidth*max(.28,press)*mix(.4,1.,left);
    float off = vOff+vWidth*.22*sin(turn*2.-flow*.9+vSeed);
    float d = abs(off)/wide;
    float hair = noise(vec2(vRound*7.-flow*.55,off*.62+vSeed),7.)*.55+noise(vec2(vRound*17.-flow*1.5,off*1.5+vSeed*3.),17.)*.45;
    float body = (1.-smoothstep(.55,1.15,d+(hair-.5)*.7))*(.26+1.05*smoothstep(.25,.75,hair));
    // one bright line holds the circle together
    float line = exp(-pow(off/(vWidth*.13),2.))*(.60+.40*smoothstep(.2,.9,press));
    // it is torn along its hairs rather than faded
    float torn = smoothstep(.35,1.,vAge)*1.1;
    body *= smoothstep(torn-.3,torn,hair+.12);
    float spread = exp(-abs(off)*.20)*.24*(1.-smoothstep(${(RING_BAND * 0.55).toFixed(1)},${(RING_BAND * 0.9).toFixed(1)},abs(vOff)));
    gl_FragColor = glowOf(max(max(body,line)*mix(.5,1.,left),spread)*left,vHue,white*.8);
  }
`;

const ringGeometry = (rings: readonly Ring[]) =>
  grids(rings, 72, 1, {
    size: { size: 4, of: (r) => [r.radius, r.grow, r.width, r.wait] },
    beat: { size: 4, of: (r) => [r.at, r.life, r.x, r.push] },
  });

// ------------------------------------------------------------------ streaks

interface Streak {
  from: THREE.Vector3Tuple;
  /** how far its head gets */
  way: THREE.Vector3Tuple;
  at: number;
  life: number;
  length: number;
  width: number;
  hue: number;
  /** how white it is from the start */
  bright: number;
}

/** Thin lines of light that turn about their own length toward the camera. */
const STREAK_VS = /* glsl */ `
  attribute vec3 start, way;
  attribute vec4 beat; // at, life, length, width
  attribute vec2 tone;
  uniform float clock;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float age = (clock-beat.x)/beat.y;
    vUv = uv; vTone = tone; vAge = age;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    float soon = 1.-pow(1.-age,3.);
    vec3 dir = normalize(way);
    float len = beat.z*min(1.,age*7.)*(1.-.55*age);
    vec3 p = start+way*soon-dir*len*(1.-uv.x);
    vec4 eye = modelViewMatrix*vec4(p,1.);
    vec3 along = normalize(mat3(modelViewMatrix)*dir);
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    float w = beat.w*pow(1.-age,.6)*length(modelViewMatrix[1].xyz);
    eye.xyz += side*(uv.y*2.-1.)*w;
    gl_Position = projectionMatrix*eye;
  }
`;
const STREAK_FS = /* glsl */ `
  uniform float white;
  varying vec2 vUv, vTone;
  varying float vAge;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float thick = pow(max(0.,sin(3.14159*pow(u,1.4))),.8);
    float d = v/max(.02,thick);
    float amount = (1.-smoothstep(.1,1.,d))*mix(.72,1.15,vTone.y)*(1.-smoothstep(.6,1.,vAge));
    gl_FragColor = glowOf(amount,vTone.x,white);
  }
`;

const streakGeometry = (streaks: readonly Streak[]) =>
  grids(streaks, 10, 1, {
    start: { size: 3, of: (s) => s.from },
    way: { size: 3, of: (s) => s.way },
    beat: { size: 4, of: (s) => [s.at, s.life, s.length, s.width] },
    tone: { size: 2, of: (s) => [s.hue, s.bright] },
  });

// ------------------------------------------------------------------ flash

const FLASH_VS = /* glsl */ `
  uniform float size, before; // how far in front of whoever stands there
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    eye.xyz -= normalize(eye.xyz)*before*unit;
    eye.xy += vAt*size*unit;
    gl_Position = projectionMatrix*eye;
  }
`;
const FLASH_FS = /* glsl */ `
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = length(vAt);
    float amount = exp(-r*r*7.)*1.15*(1.-smoothstep(.75,1.,r));
    gl_FragColor = glowOf(amount*power,.5+.5*vAt.x,0.);
  }
`;

/** Faint light in the air, drawn out along the flight; seen from ahead it is round. */
const HALO_VS = /* glsl */ `
  uniform vec2 size;
  varying vec2 vAt;
  void main() {
    vAt = position.xy*2.;
    float unit = length(modelViewMatrix[1].xyz);
    vec3 along = normalize(mat3(modelViewMatrix)*vec3(1.,0.,0.));
    vec4 eye = modelViewMatrix*vec4(0.,0.,0.,1.);
    float seen = length(along.xy);
    vec2 dir = seen > .05 ? along.xy/seen : vec2(1.,0.);
    eye.xy += (dir*vAt.x*max(size.x*seen,min(size.x,size.y))+vec2(-dir.y,dir.x)*vAt.y*size.y)*unit;
    gl_Position = projectionMatrix*eye;
  }
`;
const HALO_FS = /* glsl */ `
  uniform float power;
  varying vec2 vAt;
  void main() {
    float r = dot(vAt,vAt);
    gl_FragColor = glowOf((exp(-r*3.4)-.033)*power,.5-.55*vAt.y-.2*vAt.x,0.);
  }
`;

function halo(root: THREE.Group, width: number, height: number) {
  const power = { value: 0 };
  const mesh = add(root, new THREE.PlaneGeometry(), material(HALO_VS, HALO_FS, { power, size: { value: new THREE.Vector2(width, height) } }), 1);
  return { mesh, power };
}

// ------------------------------------------------------------------ leaving the bow

const RELEASE = ARCHER_RELEASE_SEC;
/** the circles open this long before the arrow is loose */
const RING_AT = RELEASE - 0.09;

/** They open on the way of the arrow; when it goes, they are pushed back toward the archer and widen a little. */
const RINGS: Ring[] = [
  { radius: 34, grow: 1.22, at: RING_AT, life: 0.44, x: MUZZLE + 6, wait: 0.09, push: -24, width: 8.4 },
  { radius: 24, grow: 1.26, at: RING_AT + 0.03, life: 0.42, x: MUZZLE + 26, wait: 0.06, push: -26, width: 6.2 },
];

const STREAKS: Streak[] = [
  // the thin lines along the arrow
  ...Array.from({ length: 7 }, (_, i): Streak => {
    const a = (i * TAU) / 7 + 0.4;
    const r = 7 + ((i * 5) % 4) * 3;
    return {
      from: [-22 + ((i * 11) % 17), Math.sin(a) * r, Math.cos(a) * r],
      way: [92 + ((i * 29) % 46), 0, 0],
      at: RING_AT + 0.012 * i,
      life: 0.24 + 0.02 * (i % 3),
      length: 52 + ((i * 17) % 34),
      width: 1.1 + (i % 2) * 0.5,
      hue: (i * 0.37) % 1,
      bright: i % 2,
    };
  }),
  // the long white line of the first picture
  { from: [36, 0, 0], way: [84, 0, 0], at: RELEASE - 0.02, life: 0.22, length: 170, width: 3.4, hue: 0.3, bright: 1 },
];

function launch(ev: Ev<'cast'>): VfxEffect {
  const root = new THREE.Group();
  root.scale.x = ev.facing;
  const clock = { value: 0 }, white = { value: 0 }, plain = { value: 0 };
  const spindlePower = { value: 0 };
  const spindle = add(root, needle(74, 7.6, 0.58), material(BODY_VS, BODY_FS, { clock, white, power: spindlePower }, THREE.FrontSide), 3);
  add(root, ringGeometry(RINGS), material(RING_VS, RING_FS, { clock, white }), 2);
  add(root, streakGeometry(STREAKS), material(STREAK_VS, STREAK_FS, { clock, white: plain }), 4);
  const around = halo(root, 62, 78);
  const ahead = halo(root, 96, 30);
  const flashPower = { value: 0 }, flashSize = { value: 20 };
  const flash = add(root, new THREE.PlaneGeometry(), material(FLASH_VS, FLASH_FS, { power: flashPower, size: flashSize, before: { value: 0 } }), 5);
  flash.position.x = MUZZLE;

  // `follow` counts along the room, the effect is turned with the shot
  const back = ev.aim ? Math.atan2(ev.aim.y * ev.facing, ev.aim.x * ev.facing) : 0;
  const gone = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 1, 0);
  return {
    root,
    duration: RELEASE + 0.42,
    update(t) {
      clock.value = t;
      // it stays on the bow until the arrow is loose; the wave is left behind in the air
      if (t <= RELEASE && ev.follow) {
        const p = ev.follow();
        gone.set(p.x, 0, p.y).applyAxisAngle(axis, back);
      }
      root.position.set(gone.x, HEIGHT, gone.z);

      const k = clamp(t / RELEASE, 0, 1);
      spindle.visible = t < RELEASE;
      spindle.position.x = lerp(26, MUZZLE + 20, k * k);
      spindle.scale.set(lerp(0.35, 1, 1 - (1 - k) ** 3), lerp(0.5, 1.15, k), lerp(0.5, 1.15, k));
      spindlePower.value = smoothstep(t, 0, 0.04);

      // one flash of white, on the moment it comes loose
      const since = t - RELEASE;
      const lit = since < 0 ? smoothstep(since, -0.05, 0) : 1 - smoothstep(since, 0.03, 0.13);
      white.value = lit * 0.92;
      // the light it throws stays in the air a little longer, around the circles and along the way of the arrow
      const shine = smoothstep(t, RING_AT, RELEASE) * (1 - smoothstep(since, 0.05, 0.24));
      around.power.value = shine * 0.18;
      around.mesh.position.x = lerp(MUZZLE + 12, MUZZLE - 6, clamp(since / 0.2, 0, 1));
      ahead.power.value = shine * 0.27;
      ahead.mesh.position.x = MUZZLE + 38;
      flash.visible = lit > 0;
      flashPower.value = lit;
      flashSize.value = lerp(18, 34, clamp(since / 0.13 + 0.4, 0, 1));
    },
  };
}

// ------------------------------------------------------------------ the arrow

const ARROW_LENGTH = 78;
const ARROW_TIP = 20;

const TRAIL_FS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float u = vUv.x, v = abs(vUv.y*2.-1.);
    float amount = (1.-smoothstep(.1,1.,v))*pow(u,1.6)*smoothstep(1.,.86,u);
    gl_FragColor = glowOf(amount*.8,1.-u*.8,0.);
  }
`;
/** Two straight threads of light along the line the arrow has flown. */
const TRAIL_VS = /* glsl */ `
  attribute vec2 thread; // side, width
  uniform float reach;
  varying vec2 vUv;
  vec3 at(float u) {
    float behind = (1.-u)*reach;
    return vec3(-14.-behind,sin(thread.x)*4.,cos(thread.x)*4.);
  }
  void main() {
    vUv = uv;
    vec4 eye = modelViewMatrix*vec4(at(uv.x),1.);
    vec3 along = normalize(mat3(modelViewMatrix)*(at(uv.x+.01)-at(uv.x-.01)));
    vec3 side = normalize(cross(along,normalize(eye.xyz)));
    eye.xyz += side*(uv.y*2.-1.)*thread.y*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;

function arrow(ev: Ev<'projectile'>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const clock = { value: 0 }, white = { value: 1 }, power = { value: 1 }, reach = { value: 0 };
  const body = add(root, needle(ARROW_LENGTH, 5.2, 0.8), material(BODY_VS, BODY_FS, { clock, white, power }, THREE.FrontSide), 3);
  body.position.x = ARROW_TIP;
  add(
    root,
    grids([Math.PI / 2, -Math.PI / 2], 12, 1, { thread: { size: 2, of: (phase) => [phase, 1.3] } }),
    material(TRAIL_VS, TRAIL_FS, { reach }),
    2,
  );
  const speed = Math.abs(ev.vx);
  return {
    root,
    duration: ev.life + 0.1,
    update(t) {
      clock.value = t;
      // still white from the flash, then in its own colours
      white.value = 1 - smoothstep(t, 0.02, 0.12);
      reach.value = Math.min(105, t * speed);
      body.scale.x = lerp(0.8, 1, clamp(t / 0.06, 0, 1));
      // who moves it says so; on its own it flies straight
      if (!root.userData.synced) root.position.x = ev.x + ev.facing * speed * Math.min(t, ev.life);
    },
  };
}

// ------------------------------------------------------------------ hit

const HIT_RINGS: Ring[] = [{ radius: 17, grow: 1.5, at: 0, life: 0.28, x: -14, wait: 0, push: -4, width: 4.2 }];
const HIT_STREAKS: Streak[] = Array.from({ length: 9 }, (_, i) => {
  const a = i * 2.4;
  const open = 0.25 + 0.5 * ((i * 0.618) % 1);
  const far = 42 + ((i * 23) % 30);
  return {
    from: [0, 0, 0],
    way: [far, Math.sin(a) * open * far, Math.cos(a) * open * far],
    at: 0.004 * (i % 3),
    life: 0.22 + 0.03 * (i % 3),
    length: 30 + ((i * 7) % 14),
    width: 2 + (i % 2) * 0.8,
    hue: (i * 0.37) % 1,
    bright: i % 2,
  };
});

/** What the arrow leaves where it ends: on an enemy the light goes on through, spent in the air it only goes out. */
function burst(ev: Ev<'impact'> | Ev<'expire'>): VfxEffect {
  const hit = ev.kind === 'impact';
  const root = new THREE.Group();
  // `expire` is put at its height by the host, `impact` at the feet
  root.position.y = hit ? HEIGHT : 0;
  const clock = { value: 0 }, white = { value: 0 }, plain = { value: 0 };
  const turned = new THREE.Group();
  if (hit && ev.aim) turned.rotation.y = -Math.atan2(ev.aim.y, ev.aim.x);
  root.add(turned);
  if (hit) {
    add(turned, ringGeometry(HIT_RINGS), material(RING_VS, RING_FS, { clock, white }), 3);
    add(turned, streakGeometry(HIT_STREAKS), material(STREAK_VS, STREAK_FS, { clock, white: plain }), 4);
  }
  const power = { value: 1 }, size = { value: 20 };
  add(root, new THREE.PlaneGeometry(), material(FLASH_VS, FLASH_FS, { power, size, before: { value: 30 } }), 5);
  return {
    root,
    duration: 0.32,
    update(t) {
      clock.value = t;
      white.value = 1 - smoothstep(t, 0.02, 0.1);
      power.value = 1 - smoothstep(t, 0.02, hit ? 0.15 : 0.1);
      size.value = hit ? lerp(22, 32, clamp(t / 0.12, 0, 1)) : 14;
    },
  };
}

export function createArcherShot(ev: SkillVfxEvent): VfxEffect | null {
  switch (ev.kind) {
    case 'cast':
      return launch(ev);
    case 'projectile':
      return arrow(ev);
    case 'impact':
    case 'expire':
      return burst(ev);
    default:
      return null;
  }
}
