import * as THREE from 'three';
import { SPIRIT_REND_HIT_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { createSpiritHand, digitPoint, DIGIT_COUNT } from './spiritHand';
import { ghostFire } from './spiritGrasp';
import type { VfxEffect } from './witchVfx';

/** 사령 할퀴기: the spirit hand rises beside the priest, rakes once across the front and burns away. */

const SECONDS = 1.3;
const RAKE = { from: SPIRIT_REND_HIT_SEC - 0.09, to: SPIRIT_REND_HIT_SEC + 0.09 };
/** The part of the swing that leaves marks. */
const CUT = { from: SPIRIT_REND_HIT_SEC - 0.035, to: RAKE.to + 0.01 };
const HAND_SCALE = 0.8;
const deg = THREE.MathUtils.degToRad;

/**
 * `turn`: around the priest, 0 = straight ahead; `out`, `up`: where the wrist is; `drop`: how far the fingers point down;
 * `cock`: fingers behind (-) or ahead (+) of the wrist on its way; `twist`: about its own length, to show its broad side;
 * `curl`: how far the fingers close.
 */
interface Key { t: number; turn: number; out: number; up: number; drop: number; cock: number; twist: number; curl: number; ease: (u: number) => number }
const soft = (u: number) => u * u * (3 - 2 * u);
const late = (u: number) => 1 - (1 - u) ** 3;
const KEYS: readonly Key[] = [
  { t: 0, turn: -46, out: 40, up: 82, drop: 12, cock: -8, twist: 58, curl: 0.6, ease: soft },
  { t: RAKE.from, turn: -60, out: 40, up: 96, drop: -30, cock: -30, twist: 62, curl: 0.12, ease: soft },
  { t: RAKE.to, turn: 34, out: 54, up: 78, drop: 48, cock: 14, twist: 0, curl: 0.48, ease: (u) => u ** 1.25 },
  { t: RAKE.to + 0.16, turn: 42, out: 58, up: 80, drop: 66, cock: 16, twist: -8, curl: 0.8, ease: late },
  { t: SECONDS, turn: 44, out: 60, up: 96, drop: 80, cock: 4, twist: -24, curl: 0.5, ease: soft },
];

function keyAt(t: number) {
  const i = Math.max(1, KEYS.findIndex((k) => k.t >= t));
  const b = KEYS[t >= SECONDS ? KEYS.length - 1 : i], a = KEYS[KEYS.indexOf(b) - 1];
  const u = b.ease(THREE.MathUtils.clamp((t - a.t) / (b.t - a.t), 0, 1));
  const mix = (k: 'turn' | 'out' | 'up' | 'drop' | 'cock' | 'twist' | 'curl') => a[k] + (b[k] - a[k]) * u;
  return { turn: deg(mix('turn')), out: mix('out'), up: mix('up'), drop: deg(mix('drop')), cock: deg(mix('cock')), twist: deg(mix('twist')), curl: mix('curl') };
}

const UP = new THREE.Vector3(0, 1, 0);

function handMatrix(time: number, out: THREE.Matrix4): THREE.Matrix4 {
  const t = Math.max(0, time);
  const k = keyAt(t);
  const ahead = new THREE.Vector3(Math.cos(k.turn), 0, Math.sin(k.turn));
  const way = new THREE.Vector3(-Math.sin(k.turn), 0, Math.cos(k.turn));
  const down = ahead.clone().multiplyScalar(Math.cos(k.drop)).addScaledVector(UP, -Math.sin(k.drop));
  const fingers = down.clone().multiplyScalar(Math.cos(k.cock)).addScaledVector(way, Math.sin(k.cock));
  const back = way.clone().multiplyScalar(-Math.cos(k.cock)).addScaledVector(down, Math.sin(k.cock)); // the palm looks where it goes
  back.applyAxisAngle(fingers, k.twist);
  const thumb = new THREE.Vector3().crossVectors(fingers, back);
  out.makeBasis(fingers, back, thumb).scale(new THREE.Vector3().setScalar(HAND_SCALE));
  return out.setPosition(ahead.x * k.out, k.up + Math.sin(t * 5) * 1.6, ahead.z * k.out);
}

function curlsAt(time: number, out: THREE.Vector3[]) {
  const { curl } = keyAt(Math.max(0, time));
  // the fingers close one after another
  out.forEach((c, i) => {
    const own = curl + Math.sin(time * 6 + i * 1.7) * 0.03 + (i - 1) * 0.05;
    c.set(own * 0.55, own * 1.25, own * 0.95);
  });
}

const CUT_ROWS = 40;
let kept: THREE.BufferGeometry | null = null;
/** The way of each fingertip: u = when, v = from the priest's side out to the tip. The shader gives it its width, across the view. */
function cutGeometry(): THREE.BufferGeometry {
  if (kept) return kept;
  const pos: number[] = [], way: number[] = [], uv: number[] = [], seed: number[] = [], index: number[] = [];
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), next = new THREE.Vector3();
  const curls = Array.from({ length: DIGIT_COUNT }, () => new THREE.Vector3());
  for (let d = 0; d < DIGIT_COUNT; d++) for (let row = 0; row <= CUT_ROWS; row++) {
    const u = row / CUT_ROWS;
    const t = THREE.MathUtils.lerp(CUT.from, CUT.to, u);
    const tip = (at: number, out: THREE.Vector3) => {
      handMatrix(at, m);
      curlsAt(at, curls);
      digitPoint(d, curls[d], 0, out).applyMatrix4(m);
      out.y = Math.max(3, out.y);
    };
    tip(t, p);
    tip(t + 0.002, next);
    next.sub(p).normalize();
    for (const v of [0, 1]) {
      const k = pos.length / 3;
      pos.push(p.x, p.y, p.z);
      way.push(next.x, next.y, next.z);
      uv.push(u, v);
      seed.push(d);
      if (row && v) index.push(k - 3, k - 2, k, k - 3, k, k - 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('way', new THREE.Float32BufferAttribute(way, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
  geo.setIndex(index);
  return (kept = geo);
}

const CUT_FS = /* glsl */ `
  uniform float head, burn;
  varying vec2 vUv;
  varying float vSeed;
  ${ghostFire}
  void main() {
    float u = vUv.x, v = vUv.y;
    if (u > head) discard;
    float n = grain(vec2(u*13.+vSeed*9.,v*2.6-clock*3.));
    float ends = smoothstep(0.,.2,u)*(1.-smoothstep(.86,1.,u));
    // burns from the finger side out, so that the thin line of the claw stays last
    float d = v - (1.-ends)*.9 - burn*1.25 - (n-.45)*.55*(1.-v*.6) - .12;
    float a = coverage(d);
    if (a < .02) discard;
    float edge = smoothstep(.74,.97,v)*ends;
    float heat = .16 + .30*v + .30*n + edge*.55*(1.-burn) + .10*bite;
    gl_FragColor = vec4(fireColor(heat),a*mix(.42,.92,v)*(1.-smoothstep(.75,1.,burn)));
  }
`;

export function spiritRend(ev: Extract<SkillVfxEvent, { kind: 'cast' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const shared = { clock: { value: 0 }, fade: { value: 0 }, bite: { value: 0 } };
  const hand = createSpiritHand(shared);
  hand.group.userData.keepsAim = true;
  root.add(hand.group);

  const head = { value: 0 }, burn = { value: 0 };
  const cuts = new THREE.Mesh(cutGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...shared, head, burn },
    vertexShader: /* glsl */ `
      attribute float seed;
      attribute vec3 way;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = seed;
        vec4 eye = modelViewMatrix * vec4(position,1.);
        vec3 along = (modelViewMatrix * vec4(way,0.)).xyz;
        // the hollow of the arc is on the priest's side; a mirrored cast turns the other way
        vec2 side = normalize(vec2(along.y,-along.x)+vec2(1e-5,0.)) * sign(determinant(mat3(modelViewMatrix)));
        eye.xy += side * length(modelViewMatrix[1].xyz) * (1.-uv.y) * 13. * pow(sin(3.1416*(uv.x*.92+.04)),.8);
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: CUT_FS, transparent: true, side: THREE.DoubleSide,
  }));
  cuts.frustumCulled = false;
  cuts.renderOrder = 4;
  cuts.userData.keepsAim = true;
  root.add(cuts);

  const curls = Array.from({ length: DIGIT_COUNT }, () => new THREE.Vector3());
  const m = new THREE.Matrix4();
  const { clamp, smoothstep } = THREE.MathUtils;
  return {
    root,
    duration: SECONDS,
    update(t) {
      shared.clock.value = t;
      shared.fade.value = smoothstep(t, -0.03, 0.17) * (1 - smoothstep(t, 0.74, SECONDS));
      shared.bite.value = Math.exp(-Math.abs(t - SPIRIT_REND_HIT_SEC) * 14);
      head.value = clamp((t - CUT.from) / (CUT.to - CUT.from), 0, 1);
      burn.value = clamp((t - RAKE.to - 0.04) / 0.42, 0, 1);
      cuts.visible = head.value > 0 && burn.value < 1;
      curlsAt(t, curls);
      hand.update((ago) => handMatrix(t - ago, m), curls, smoothstep(t, 0.6, SECONDS));
    },
  };
}
