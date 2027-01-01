import * as THREE from 'three';
import { CHARM } from '../archer/archerCharm';
import type { SkillVfxEvent } from '../skillRuntime';
import { addPart, FLASH_FS, FLASH_VS, glowMaterial, grids, halo, ROSE, type Ring, type Streak } from './archerParts';
import { arrow, launch, MUZZLE, type LaunchLook } from './archerShot';
import { charmHeartMesh } from './charmHeart';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수 Q 「매혹의 화살」, 3D room only. Light runs together on the drawn bow, an arrow with a heart for a head flies off through
 * two heart-shaped strokes, and where it lands a red heart stands over a circle of light. It turns once, rests, turns once,
 * rests, and each turn sends a wave over the floor. Units are combat px; +Y up.
 */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;
const easeOut = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;

// ------------------------------------------------------------------ the bow and the arrow

const DRAW = CHARM.drawSec;
const HEART_RINGS: Ring[] = [
  { radius: 35, grow: 1.2, at: DRAW - 0.14, life: 0.56, x: MUZZLE + 6, wait: 0.14, push: -24, width: 7.4 },
  { radius: 24, grow: 1.25, at: DRAW - 0.1, life: 0.5, x: MUZZLE + 27, wait: 0.1, push: -26, width: 5.6 },
];
/** light that runs in to the arrow while the bow is drawn */
const GATHER: Streak[] = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.4;
  const far = 44 + ((i * 13) % 22);
  const from: THREE.Vector3Tuple = [MUZZLE + Math.cos(i * 1.3) * 22, Math.sin(a) * far, Math.cos(a) * far * 0.8];
  return {
    from,
    way: [(MUZZLE - from[0]) * 0.9, -from[1] * 0.92, -from[2] * 0.92],
    at: 0.022 * i,
    life: 0.26,
    length: 17,
    width: 1.5,
    hue: (i * 0.37) % 1,
    bright: i % 2,
  };
});
const DRAWN: LaunchLook = {
  glow: ROSE,
  release: DRAW,
  rings: HEART_RINGS,
  streaks: [...GATHER, { from: [36, 0, 0], way: [84, 0, 0], at: DRAW - 0.02, life: 0.24, length: 170, width: 3.4, hue: 0.4, bright: 1 }],
  hearts: true,
  arrow: 1.15,
  flash: 1,
};

function heartArrow(ev: Ev<'projectile'>): VfxEffect {
  const shot = arrow(ev, ROSE, 1.1);
  const head = charmHeartMesh(11);
  // the tip of the heart is the tip of the arrow
  head.root.rotation.z = Math.PI / 2;
  head.root.position.x = 14;
  shot.root.add(head.root);
  const { update } = shot;
  return {
    ...shot,
    duration: ev.life,
    update(t, dt) {
      update(t, dt);
      head.root.rotation.x = t * 9;
      head.white.value = 1 - smoothstep(t, 0.02, 0.14);
    },
  };
}

// ------------------------------------------------------------------ small hearts

const HEART_2D = /* glsl */ `
  float dot2(vec2 v) { return dot(v,v); }
  // distance to a heart that stands from 0 to 1 (Inigo Quilez)
  float heartAt(vec2 p) {
    p.x = abs(p.x);
    if (p.y+p.x > 1.) return sqrt(dot2(p-vec2(.25,.75)))-.35355;
    return sqrt(min(dot2(p-vec2(0.,1.)),dot2(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);
  }
`;

interface Bit {
  from: THREE.Vector3Tuple;
  way: THREE.Vector3Tuple;
  at: number;
  life: number;
  size: number;
  hue: number;
}

const BIT_VS = /* glsl */ `
  attribute vec3 start, way;
  attribute vec4 beat; // at, life, size, hue
  uniform float clock;
  varying vec2 vAt;
  varying float vAge, vHue;
  void main() {
    float age = (clock-beat.x)/beat.y;
    vAt = uv*2.-1.; vAge = age; vHue = beat.w;
    if (age <= 0. || age >= 1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
    vec3 p = start+way*(1.-(1.-age)*(1.-age));
    p.x += sin(age*6.+beat.w*9.)*3.*age;
    vec4 eye = modelViewMatrix*vec4(p,1.);
    float turn = sin(age*7.+beat.w*12.)*.45, s = sin(turn), c = cos(turn);
    eye.xy += mat2(c,s,-s,c)*vAt*beat.z*min(1.,age*8.)*(1.-.5*age)*length(modelViewMatrix[1].xyz);
    gl_Position = projectionMatrix*eye;
  }
`;
const BIT_FS = /* glsl */ `
  uniform float power;
  varying vec2 vAt;
  varying float vAge, vHue;
  ${HEART_2D}
  void main() {
    float d = heartAt(vAt*.72+vec2(0.,.56));
    float aa = fwidth(d);
    float inside = 1.-smoothstep(-aa,aa,d);
    float amount = max(inside*mix(.55,1.,smoothstep(0.,-.24,d)),exp(-max(d,0.)*13.)*.3*(1.-smoothstep(.12,.3,d)));
    gl_FragColor = glowOf(amount*(1.-smoothstep(.6,1.,vAge))*power,vHue,0.);
  }
`;

function hearts(root: THREE.Group, bits: readonly Bit[], clock: { value: number }, power = { value: 1 }) {
  const geo = grids(bits, 1, 1, {
    start: { size: 3, of: (b) => b.from },
    way: { size: 3, of: (b) => b.way },
    beat: { size: 4, of: (b) => [b.at, b.life, b.size, b.hue] },
  });
  return addPart(root, geo, glowMaterial(ROSE, BIT_VS, BIT_FS, { clock, power }), 7);
}

// ------------------------------------------------------------------ the floor

/** the floor is drawn a little past the edge of the zone, for the glow */
const FLOOR_REACH = 1.16;
const FLOOR_VS = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;
const floorFs = (radius: number) => /* glsl */ `
  uniform float clock, open, power, wave, white;
  varying vec2 vUv;
  ${HEART_2D}
  const float R = ${radius.toFixed(1)};
  float line(float d, float wide) { float aa = fwidth(d); return 1.-smoothstep(wide-aa*.5,wide+aa,abs(d)); }
  void main() {
    vec2 p = (vUv*2.-1.)*R*${FLOOR_REACH.toFixed(2)}/max(open,.01);
    float r = length(p), a = atan(p.y,p.x);
    if (r > R*${FLOOR_REACH.toFixed(2)}) discard;
    // the edge: a stroke whose broad part travels round
    float press = .62+.38*sin(a*2.-clock*1.6);
    float edge = line(r-R,1.1+1.7*press);
    float amount = edge*(.72+.3*press);
    amount = max(amount,line(r-R*.915,.55)*.6);
    // glow outwards from the edge, and only a breath of it inwards
    float off = r-R;
    amount = max(amount,(off > 0. ? exp(-off*.17) : exp(off*.30))*.36*(1.-smoothstep(R*.1,R*.155,off)));
    // small hearts walk round inside it, tips to the middle
    const float N = 12.;
    float part = 6.28318/N, turn = a+clock*.22;
    float which = floor(turn/part);
    float mid = (which+.5)*part-clock*.22;
    vec2 outward = vec2(cos(mid),sin(mid));
    vec2 q = vec2(dot(p,vec2(-outward.y,outward.x)),dot(p,outward)-R*.755)/13.;
    float d = heartAt(q);
    float big = mod(which,2.);
    amount = max(amount,(1.-smoothstep(-fwidth(d),fwidth(d),d+big*.09))*mix(.5,.9,smoothstep(0.,-.22,d)));
    // one large outline around where the heart stands
    float h = heartAt(p/(R*.60)+vec2(0.,.53))*R*.60;
    amount = max(amount,line(h,1.15)*.82);
    amount = max(amount,line(h-5.5,.5)*.45);
    amount = max(amount,exp(-abs(h)*.28)*.2);
    // each turn of the heart sends a wave out
    float front = wave*R;
    float behind = front-r;
    float ring = wave > 0. && wave < 1. ? (behind > 0. ? exp(-behind*.11) : exp(behind*.9))*(1.-wave*wave) : 0.;
    amount = max(amount,ring*.72*(1.-smoothstep(R*.97,R,r)));
    gl_FragColor = glowOf(amount*power,.5-.5*p.y/R,white);
  }
`;

// ------------------------------------------------------------------ the heart

const SIZE = 29;
const UP = 64;
const APPEAR = 0.42;
/** the first turn starts with its coming; then one turn in every `EVERY`, which takes `TURN` */
const TURN = 0.72;
const EVERY = 1.6;
const OVER_SEC = 0.55;
const BROKEN_SEC = 0.75;

/** How far it has turned: a whole turn, a rest, a whole turn. It swings a little past and settles. */
function turned(t: number): number {
  const n = Math.floor(t / EVERY);
  const u = clamp((t - n * EVERY) / TURN, 0, 1);
  const back = 1.1;
  const eased = u < 0.5 ? 4 * u * u * u : 1 + (back + 1) * (2 * u - 2) ** 3 * 0.5 + back * (2 * u - 2) ** 2 * 0.5;
  return (n + eased) * TAU;
}

const spray = (count: number, reach: number, rise: number, size: number, at = 0): Bit[] =>
  Array.from({ length: count }, (_, i) => {
    const a = i * 2.4;
    const far = reach * (0.55 + 0.45 * ((i * 0.618) % 1));
    return {
      from: [Math.cos(a) * 8, UP + Math.sin(a) * 8, Math.sin(a * 1.7) * 8],
      way: [Math.cos(a) * far, Math.sin(a) * far * 0.7 + rise, Math.sin(a * 1.7) * far * 0.6],
      at: at + 0.008 * (i % 4),
      life: 0.5 + 0.09 * (i % 4),
      size: size * (0.7 + 0.5 * ((i * 0.37) % 1)),
      hue: (i * 0.37) % 1,
    };
  });

function standingHeart(ev: Ev<'zone'>): VfxEffect {
  const root = new THREE.Group();
  const clock = { value: 0 };

  const floor = { open: { value: 0 }, power: { value: 0 }, wave: { value: 0 }, white: { value: 0 } };
  const side = ev.radius * 2 * FLOOR_REACH;
  const plate = addPart(root, new THREE.PlaneGeometry(side, side), glowMaterial(ROSE, FLOOR_VS, floorFs(ev.radius), { clock, ...floor }), -2);
  plate.rotation.x = -Math.PI / 2;
  plate.position.y = 2.4;

  const heart = charmHeartMesh(SIZE, true);
  root.add(heart.root);
  const behind = halo(root, ROSE, 66, 66);
  behind.mesh.position.set(0, UP, -18);

  const flashPower = { value: 0 }, flashSize = { value: 40 };
  const flash = addPart(root, new THREE.PlaneGeometry(), glowMaterial(ROSE, FLASH_VS, FLASH_FS, { power: flashPower, size: flashSize, before: { value: 34 } }), 8);
  flash.position.y = UP;

  const rising: Bit[] = Array.from({ length: Math.round(ev.sec * 3) }, (_, i) => {
    const a = i * 2.4;
    const far = ev.radius * (0.3 + 0.6 * ((i * 0.618) % 1));
    return { from: [Math.cos(a) * far, 4, Math.sin(a) * far], way: [0, 46 + ((i * 17) % 26), 0], at: 0.35 + i / 3, life: 1.3, size: 4.2 + (i % 3) * 1.1, hue: (i * 0.37) % 1 };
  });
  const air = { value: 1 };
  hearts(root, [...spray(14, 62, 10, 7), ...rising], clock, air);
  // the last ones wait for the end
  const endClock = { value: -1 };
  const last = hearts(root, spray(20, 80, 22, 8.5), endClock);

  let endAt = Infinity;
  let broken = false;
  let blows = 0;
  let blowAt = -1;
  const effect: VfxEffect = {
    root,
    duration: ev.sec + 2,
    floorLight: { color: new THREE.Color(1, 0.3, 0.42), radius: ev.radius, power: 0 },
    update(t) {
      clock.value = t;
      const state = ev.decoy?.();
      if (state && state.blows !== blows) {
        blows = state.blows;
        blowAt = t;
      }
      if (endAt === Infinity && (state ? state.end !== null : t >= ev.sec)) {
        endAt = t;
        broken = state?.end === 'broken';
        effect.duration = t + 0.95;
      }
      const since = t - endAt; // below 0 while it stands
      const ending = since >= 0;

      // it comes out of the arrow, larger than it stays
      const come = clamp(t / APPEAR, 0, 1);
      const pop = come < 1 ? 1 + 2.2 * (come - 1) ** 3 + 1.2 * (come - 1) ** 2 : 1;
      const struck = blowAt < 0 ? 1 : clamp((t - blowAt) / 0.24, 0, 1);
      const squeeze = Math.sin(struck * Math.PI * 2.5) * (1 - struck) * 0.16;
      // two soft beats in every rest
      const rest = ((t % EVERY) - TURN) / (EVERY - TURN);
      const beat = rest > 0 ? 0.045 * Math.max(0, Math.sin(rest * Math.PI * 4)) : 0;
      let size = Math.max(0, pop) * (1 + beat);
      heart.white.value = Math.max(1 - smoothstep(t, 0.03, 0.26), (1 - struck) * 0.1);
      heart.root.position.y = UP + Math.sin(t * 2.1) * 2.4 + (rest < 0 && t > EVERY ? Math.sin((rest + TURN / (EVERY - TURN)) / (TURN / (EVERY - TURN)) * Math.PI) * 5 : 0);
      heart.root.rotation.y = turned(t);
      if (ending && broken) heart.shatter(Math.max(1e-3, clamp(since / BROKEN_SEC, 0, 1)));
      else if (ending) {
        // its time is up: it swells, turns to light and is gone
        const u = clamp(since / 0.3, 0, 1);
        size *= u < 0.45 ? 1 + 0.18 * (u / 0.45) : 1.18 * (1 - ((u - 0.45) / 0.55) ** 2);
        heart.white.value = Math.max(heart.white.value, smoothstep(u, 0, 0.45));
        heart.root.visible = u < 1;
      }
      heart.root.scale.set(size * (1 + squeeze), size * (1 - squeeze), size * (1 + squeeze));

      const left = ending ? 1 - smoothstep(since, 0.05, OVER_SEC) : 1;
      floor.open.value = easeOut(t / 0.4) * (ending && !broken ? lerp(1, 1.06, easeOut(since / 0.4)) : 1);
      floor.power.value = smoothstep(t, 0, 0.12) * left;
      floor.white.value = (1 - smoothstep(t, 0.05, 0.4)) * 0.8;
      floor.wave.value = ending ? 0 : clamp(((t % EVERY) - TURN * 0.45) / 0.75, 0, 1);
      behind.power.value = 0.3 * smoothstep(t, 0, 0.2) * left * (1 + beat * 4);
      effect.floorLight!.power = 0.3 * smoothstep(t, 0, 0.3) * left;
      air.value = left;

      const opening = 1 - smoothstep(t, 0.02, 0.22);
      const closing = ending ? (1 - smoothstep(since, broken ? 0.02 : 0.16, broken ? 0.2 : 0.36)) * smoothstep(since, -0.01, broken ? 0.01 : 0.14) : 0;
      flashPower.value = Math.max(opening, closing * 0.85);
      flash.visible = flashPower.value > 0;
      flashSize.value = opening > 0 ? lerp(34, 58, clamp(t / 0.2, 0, 1)) : 52;
      endClock.value = ending ? since - (broken ? 0 : 0.12) : -1;
      last.visible = ending;
    },
  };
  return effect;
}

export function createCharmEffect(ev: SkillVfxEvent): VfxEffect | null {
  if (ev.kind === 'cast') return launch(ev, DRAWN);
  if (ev.kind === 'projectile') return heartArrow(ev);
  if (ev.kind === 'zone') return standingHeart(ev);
  return null;
}
