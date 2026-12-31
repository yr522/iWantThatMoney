import * as THREE from 'three';
import { CROSS_IMPACT_SEC } from '../basicAttack';
import { SOUL_JUDGMENT_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { descendingCross } from './descendingCross';
import { createGraspFire, ghostFire } from './spiritGrasp';
import { createSpiritHand, DIGIT_COUNT } from './spiritHand';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 성직자 C 「영혼의 심판」, 3D room only: two giant spirit hands rise from a black stain on the floor and close as if in
 * prayer around whatever stands between them. A great cross falls into them, and its light burns hands and stain away.
 * Units are combat px around the centre; +Y up.
 */

const { close: CLOSE, cross: CROSS } = SOUL_JUDGMENT_SEC;
const HAND_SCALE = 2.35;
const CROSS_SIZE = 2.35;
const CROSS_STANDS_SEC = 0.55;
const GONE = CROSS + 0.72;
const { clamp, smoothstep, degToRad } = THREE.MathUtils;

/**
 * `out`: wrist from the middle; `up`: wrist above the floor; `lean`: fingers toward the middle (+) or away (-);
 * `twist`: how far the palm turns to the camera; `curl`: how far the fingers close.
 */
interface Key { t: number; out: number; up: number; lean: number; twist: number; curl: number; ease: (u: number) => number }
const soft = (u: number) => u * u * (3 - 2 * u);
const late = (u: number) => 1 - (1 - u) ** 3;
const KEYS: readonly Key[] = [
  { t: 0, out: 128, up: -255, lean: -4, twist: 62, curl: 0.55, ease: soft },
  { t: CLOSE - 0.2, out: 158, up: 30, lean: -20, twist: 52, curl: 0.1, ease: late },
  { t: CLOSE - 0.09, out: 162, up: 32, lean: -23, twist: 50, curl: 0.06, ease: soft },
  { t: CLOSE + 0.03, out: 84, up: 22, lean: 9, twist: 24, curl: 0.5, ease: (u) => u ** 1.7 },
  { t: CROSS - 0.12, out: 74, up: 20, lean: 10, twist: 20, curl: 0.66, ease: late },
  { t: CROSS, out: 78, up: 20, lean: 9, twist: 20, curl: 0.62, ease: soft },
  { t: CROSS + 0.12, out: 118, up: 26, lean: -12, twist: 34, curl: 0.12, ease: late },
  { t: GONE, out: 136, up: 14, lean: -24, twist: 44, curl: 0.34, ease: soft },
];

type Pose = Record<'out' | 'up' | 'lean' | 'twist' | 'curl', number>;
function poseAt(t: number): Pose {
  const i = KEYS.findIndex((k) => k.t >= t);
  const b = KEYS[i < 0 ? KEYS.length - 1 : Math.max(1, i)], a = KEYS[KEYS.indexOf(b) - 1];
  const u = b.ease(clamp((t - a.t) / (b.t - a.t), 0, 1));
  const mix = (k: keyof Pose) => a[k] + (b[k] - a[k]) * u;
  return { out: mix('out'), up: mix('up'), lean: mix('lean'), twist: mix('twist'), curl: mix('curl') };
}

/** The hand on the left; the one on the right is its mirror image. */
function handMatrix(time: number, out: THREE.Matrix4): THREE.Matrix4 {
  const t = Math.max(0, time);
  const k = poseAt(t);
  const lean = degToRad(k.lean);
  // it strains while it holds
  const strain = smoothstep(t, CLOSE, CLOSE + 0.1) * (1 - smoothstep(t, CROSS - 0.05, CROSS));
  const fingers = new THREE.Vector3(Math.sin(lean), Math.cos(lean), 0);
  const back = new THREE.Vector3(-Math.cos(lean), Math.sin(lean), 0).applyAxisAngle(fingers, degToRad(k.twist));
  const thumb = new THREE.Vector3().crossVectors(fingers, back);
  out.makeBasis(fingers, back, thumb).scale(new THREE.Vector3().setScalar(HAND_SCALE));
  return out.setPosition(-k.out + Math.sin(t * 47) * 1.3 * strain, k.up + Math.sin(t * 39) * 1.1 * strain, -8);
}

function curlsAt(time: number, out: THREE.Vector3[]) {
  const { curl } = poseAt(Math.max(0, time));
  out.forEach((c, i) => {
    const own = curl + Math.sin(time * 5 + i * 1.7) * 0.025 + (i - 1) * 0.04;
    // the thumb stays outside and closes less
    const share = i === DIGIT_COUNT - 1 ? 0.55 : 1;
    c.set(own * 0.5 * share, own * 1.1 * share, own * 0.9 * share);
  });
}

/** The black stain the hands come out of. The light of the cross eats it from the middle. */
const STAIN_FS = /* glsl */ `
  uniform float spread, burnt;
  varying vec2 vUv;
  ${ghostFire}
  void main() {
    vec2 p = (vUv*2.-1.)*1.12;
    float r = length(p);
    vec2 dir = p/max(r,.001);
    // rays of soot, so that its border is torn along the way it spreads
    float torn = grain(dir*7.+vec2(r*1.3-clock*.35,3.))*.6 + grain(dir*17.-vec2(clock*.5,r*2.))*.4;
    float d = spread*1.04 - r - torn*.17*spread;
    float hole = r - burnt*1.25 + (torn-.5)*.16;
    float a = coverage(d)*step(.001,spread);
    if (burnt > 0.) a *= smoothstep(0.,.03,hole);
    if (a < .01) discard;
    float veins = grain(p*7.+vec2(clock*.3,-clock*.2));
    float heat = .10 + .30*veins*smoothstep(.2,1.,r) + .62*(1.-smoothstep(0.,.075,d)) + .10*bite;
    vec3 c = fireColor(heat);
    float lip = burnt > 0. ? 1.-smoothstep(.02,.13,hole) : 0.;
    c = mix(c,mix(vec3(1.,.50,.10),vec3(1.,.95,.78),lip),lip);
    gl_FragColor = vec4(c,a*mix(.80,.97,lip)*mix(1.,.72,smoothstep(.4,1.,r)));
  }
`;

export function soulJudgment(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const R = ev.radius;
  const shared = { clock: { value: 0 }, fade: { value: 0 }, bite: { value: 0 }, purge: { value: 0 } };

  const spread = { value: 0 }, burnt = { value: 0 };
  const stain = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({
    uniforms: { ...shared, spread, burnt },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }
    `,
    fragmentShader: STAIN_FS, transparent: true, depthWrite: false,
  }));
  stain.rotation.x = -Math.PI / 2;
  stain.position.y = 1.2;
  stain.scale.setScalar(R * 2 * 1.12);
  stain.renderOrder = -4;
  root.add(stain);

  const flame = { clock: shared.clock, fade: { value: 0 }, bite: shared.bite };
  const sides = [1, -1].map((way) => {
    const side = new THREE.Group();
    side.scale.x = way;
    root.add(side);
    const hand = createSpiritHand(shared);
    side.add(hand.group);
    const fire = new THREE.Group();
    fire.position.z = -8;
    side.add(fire);
    createGraspFire(fire, 0, 58, true, flame);
    return { hand, fire };
  });

  // The basic attack's cross, far larger; it keeps its own time, in which it lands at CROSS_IMPACT_SEC.
  const cross = descendingCross(
    { kind: 'cast', vfxId: 'priest_cross', x: 0, y: 0, facing: 1, hitbox: { shape: 'ellipse', rangeX: R * 0.8, halfZ: R * 0.6, offsetX: 0 }, hits: 1, intervalSec: 0.14, color: 0, targetHeight: 190 },
    ctx,
    { size: CROSS_SIZE, stands: CROSS_STANDS_SEC, spread: 0.75 },
  );
  root.add(cross.root);

  const curls = Array.from({ length: DIGIT_COUNT }, () => new THREE.Vector3());
  const m = new THREE.Matrix4();
  return {
    root,
    duration: CROSS - CROSS_IMPACT_SEC + cross.duration,
    update(t, dt) {
      shared.clock.value = t;
      shared.fade.value = smoothstep(t, -0.05, 0.12) * (1 - smoothstep(t, CROSS + 0.12, GONE));
      shared.bite.value = Math.exp(-Math.abs(t - CLOSE) * 12);
      shared.purge.value = smoothstep(t, CROSS - 0.02, CROSS + 0.3);
      flame.fade.value = 1 - smoothstep(t, CROSS, CROSS + 0.25);
      spread.value = late(clamp(t / 0.5, 0, 1));
      burnt.value = clamp((t - CROSS) / 0.42, 0, 1);
      stain.visible = burnt.value < 1;

      curlsAt(t, curls);
      const { out } = poseAt(t);
      for (const { hand, fire } of sides) {
        hand.group.visible = t < GONE;
        hand.update((ago) => handMatrix(t - ago, m), curls, 0.2 + smoothstep(t, CROSS, GONE));
        fire.position.x = -out;
        fire.visible = flame.fade.value > 0;
      }

      const own = t - CROSS + CROSS_IMPACT_SEC;
      cross.root.visible = own >= 0;
      if (own >= 0) cross.update(own, dt);
    },
  };
}
