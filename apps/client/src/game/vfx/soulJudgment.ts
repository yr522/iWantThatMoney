import * as THREE from 'three';
import { CROSS_IMPACT_SEC } from '../basicAttack';
import { SOUL_JUDGMENT_SEC } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { descendingCross } from './descendingCross';
import { featherMesh } from './featherVfx';
import { lightMaterial } from './holyGround';
import { lightShards, type Shard } from './lightShards';
import { lightWings } from './lightWings';
import { createDent, createRift, giveWay, RIFT, type Burst } from './soulRift';
import { createSpiritArm, createSpiritHand, DIGIT_COUNT, skinPoints } from './spiritHand';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 성직자 C 「영혼의 심판」, 3D room only. A green line across the floor gives way and tears open like an eye. One giant
 * spirit hand climbs out: it grabs the ground, rears up reeling, clenches and strikes. A winged cross appears over it, falls
 * and drives it out: the hand crumbles slowly into light, and feathers run outward over the floor like a wave.
 * Units are combat px around the centre; +Y up, +Z toward the camera.
 */

const { tear: TEAR, grab: GRAB, fist: FIST, cross: CROSS } = SOUL_JUDGMENT_SEC;
const { clamp, smoothstep, degToRad } = THREE.MathUtils;
/** as large as the room can show with the hand held up */
const HAND_SCALE = 2.15;
/** the rift lies behind the middle, so that the hand comes down in the middle */
const RIFT_Z = -34;
/** where the cross goes through the hand */
const NAIL = { x: 2, z: 40 };
const CROSS_SIZE = 1.85;
/** of its tip while it hangs */
const CROSS_HEIGHT = 80;
/** the cross hangs in the air this long before it falls */
const HOVER_SEC = 0.5;
const APPEARS = CROSS - CROSS_IMPACT_SEC - HOVER_SEC;
/** three times as long as it was */
const CRUMBLE = { from: CROSS + 0.2, sec: 2.0 };
const GONE = CRUMBLE.from + CRUMBLE.sec;
const FALLS = CROSS - 0.18;

/**
 * `x`, `y`, `z`: the wrist; `yaw`: where the fingers point, 90 = at the camera; `pitch`: how far up;
 * `roll`: about its own length, 0 = palm down; `curl`: how far the fingers bend; `fist`: 1 = clenched.
 */
interface Key { t: number; x: number; y: number; z: number; yaw: number; pitch: number; roll: number; curl: number; fist: number; ease: (u: number) => number }
const soft = (u: number) => u * u * (3 - 2 * u);
const late = (u: number) => 1 - (1 - u) ** 3;
const hit = (u: number) => u ** 2.6;
const KEYS: readonly Key[] = [
  { t: 0, x: 0, y: -330, z: RIFT_Z, yaw: 90, pitch: 96, roll: -8, curl: 0.9, fist: 0, ease: soft },
  { t: TEAR + 0.06, x: 0, y: -300, z: RIFT_Z, yaw: 90, pitch: 96, roll: -8, curl: 0.9, fist: 0, ease: soft },
  // bursts out, hangs at the top with its fingers wide
  { t: TEAR + 0.42, x: -6, y: 34, z: RIFT_Z - 4, yaw: 92, pitch: 104, roll: -10, curl: 0.16, fist: 0, ease: late },
  { t: GRAB - 0.14, x: -4, y: 42, z: RIFT_Z - 8, yaw: 90, pitch: 113, roll: -6, curl: 0.02, fist: 0, ease: soft },
  // grabs the ground and digs in
  { t: GRAB, x: 0, y: 25, z: -34, yaw: 82, pitch: -3, roll: 0, curl: 0.3, fist: 0, ease: hit },
  { t: GRAB + 0.1, x: 0, y: 22, z: -33, yaw: 82, pitch: -2, roll: 0, curl: 0.36, fist: 0, ease: late },
  { t: GRAB + 0.42, x: 2, y: 38, z: -38, yaw: 84, pitch: -5, roll: 4, curl: 0.62, fist: 0, ease: soft },
  // rears up, too heavy for itself: reels one way, then the other
  { t: GRAB + 0.74, x: -34, y: 84, z: RIFT_Z - 8, yaw: 104, pitch: 58, roll: 26, curl: 0.42, fist: 0, ease: soft },
  { t: GRAB + 0.96, x: 26, y: 62, z: RIFT_Z - 12, yaw: 74, pitch: 78, roll: -20, curl: 0.3, fist: 0, ease: soft },
  // clenches
  { t: FIST - 0.3, x: -8, y: 104, z: RIFT_Z - 14, yaw: 94, pitch: 96, roll: 6, curl: 0.2, fist: 0.92, ease: soft },
  { t: FIST - 0.13, x: -2, y: 116, z: RIFT_Z - 20, yaw: 90, pitch: 110, roll: 0, curl: 0.2, fist: 1, ease: soft },
  { t: FIST, x: 0, y: 54, z: -46, yaw: 86, pitch: -11, roll: 0, curl: 0.2, fist: 1, ease: hit },
  { t: FIST + 0.07, x: 0, y: 61, z: -46, yaw: 86, pitch: -6, roll: 3, curl: 0.2, fist: 1, ease: late },
  { t: FIST + 0.2, x: 0, y: 54, z: -44, yaw: 86, pitch: -11, roll: 0, curl: 0.2, fist: 0.97, ease: soft },
  { t: CROSS - 0.03, x: 0, y: 55, z: -46, yaw: 87, pitch: -9, roll: 2, curl: 0.22, fist: 0.9, ease: soft },
  // nailed down: the fingers fly open, then it withers
  { t: CROSS + 0.09, x: 0, y: 30, z: -42, yaw: 85, pitch: 1, roll: 0, curl: -0.12, fist: 0, ease: late },
  { t: CROSS + 0.6, x: 0, y: 38, z: -46, yaw: 84, pitch: 3, roll: -5, curl: 0.34, fist: 0, ease: soft },
  { t: GONE, x: 0, y: 45, z: -50, yaw: 82, pitch: 4, roll: -3, curl: 0.74, fist: 0.08, ease: soft },
];

type Pose = Omit<Key, 't' | 'ease'>;
const FIELDS = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'curl', 'fist'] as const;
const pose = {} as Pose;
function poseAt(time: number): Pose {
  const t = clamp(time, 0, GONE);
  const i = Math.max(1, KEYS.findIndex((k) => k.t >= t));
  const a = KEYS[i - 1], b = KEYS[i];
  const u = b.ease(clamp((t - a.t) / (b.t - a.t), 0, 1));
  for (const f of FIELDS) pose[f] = a[f] + (b[f] - a[f]) * u;
  return pose;
}

/** How hard it shakes: it strains at the ground, more with its fist clenched, and writhes under the cross. */
const strain = (t: number) =>
  0.75 * smoothstep(t, GRAB + 0.06, GRAB + 0.2) * (1 - smoothstep(t, GRAB + 0.45, GRAB + 0.6)) +
  1.5 * smoothstep(t, FIST - 0.48, FIST - 0.25) * (1 - smoothstep(t, FIST - 0.12, FIST - 0.05)) +
  0.8 * smoothstep(t, FIST + 0.12, FIST + 0.3) * (1 - smoothstep(t, CROSS - 0.1, CROSS)) +
  1.5 * smoothstep(t, CROSS, CROSS + 0.06) * (1 - smoothstep(t, CROSS + 0.3, GONE - 0.5));

const fingers = new THREE.Vector3(), back = new THREE.Vector3(), thumb = new THREE.Vector3(), scaled = new THREE.Vector3();
function handMatrix(time: number, out: THREE.Matrix4): THREE.Matrix4 {
  const t = Math.max(0, time);
  const k = poseAt(t), s = strain(t);
  const yaw = degToRad(k.yaw + Math.sin(t * 43) * 1.1 * s), pitch = degToRad(k.pitch + Math.sin(t * 51 + 1) * 1.1 * s), roll = degToRad(k.roll + Math.sin(t * 37 + 2) * 2.2 * s);
  fingers.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw));
  back.set(-Math.sin(pitch) * Math.cos(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.sin(yaw)).applyAxisAngle(fingers, roll);
  thumb.crossVectors(fingers, back);
  out.makeBasis(fingers, back, thumb).scale(scaled.setScalar(HAND_SCALE));
  return out.setPosition(k.x + Math.sin(t * 47) * 2 * s, k.y + Math.sin(t * 59 + 1) * 1.6 * s, k.z);
}

function curlsAt(time: number, out: THREE.Vector3[]) {
  const t = Math.max(0, time);
  const { curl, fist } = poseAt(t), s = strain(t);
  out.forEach((c, i) => {
    const isThumb = i === DIGIT_COUNT - 1;
    // each has a life of its own while the hand is open, and trembles when it strains
    const own = (curl + (Math.sin(t * 5.3 + i * 1.9) * 0.07 + (i - 1) * 0.05) * (1 - fist)) * (isThumb ? 0.6 : 1) + Math.sin(t * 61 + i * 2.3) * 0.035 * s;
    const shut = isThumb ? 0.62 : 1;
    c.set(own * 0.5 + fist * 1.3 * shut, own * 1.1 + fist * 1.55 * shut, own * 0.9 + fist * 0.95 * shut);
  });
}
const newCurls = () => Array.from({ length: DIGIT_COUNT }, () => new THREE.Vector3());

const rand = (i: number) => {
  const x = Math.sin(i * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
};

const ASH = 460;
let ash: Shard[] | null = null;
/** What the hand crumbles into. It always moves the same, so where each splinter comes loose is worked out once. */
function ashShards(): Shard[] {
  if (ash) return ash;
  const m = new THREE.Matrix4(), curls = newCurls();
  return (ash = skinPoints(ASH).map(({ along, at }, i) => {
    // the wrist goes first, as in the hand's shader
    const fade = clamp((0.25 + rand(i) * 0.6 - (along - 40) * 0.004) / 1.5, 0, 1);
    const when = CRUMBLE.from + (1 - fade) * CRUMBLE.sec;
    handMatrix(when, m);
    curlsAt(when, curls);
    const turn = rand(i + 500) * Math.PI * 2, far = 14 + 46 * rand(i + 900);
    return {
      from: at(curls).applyMatrix4(m),
      way: new THREE.Vector3(Math.cos(turn) * far, 46 + 120 * rand(i + 300), Math.sin(turn) * far),
      at: when - 0.05,
      life: 0.7 + 0.9 * rand(i + 700),
      size: 2.6 + 6.4 * rand(i + 200) ** 2,
    };
  }));
}

/** The holy wave: a sharp crest with gold running after it. */
const WAVE_FS = /* glsl */ `
  uniform float front, power;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv*2.-1.;
    float r = length(p), a = atan(p.y,p.x);
    float d = front-r;
    float aa = fwidth(r);
    float crest = smoothstep(-aa,aa,d)*(1.-smoothstep(.010,.034,d));
    float rays = .5+.5*sin(a*36.+sin(a*11.)*2.);
    float wash = step(0.,d)*exp(-max(d,0.)*26.)*(.5+.4*rays);
    float second = smoothstep(-aa,aa,d-.15)*(1.-smoothstep(.155,.168,d));
    gl_FragColor = lightOf((crest+wash+second*.55)*power*(1.-smoothstep(.93,1.,r)));
  }
`;
const WAVE_R = 330;
const FEATHER_RINGS = [{ count: 20, from: 0.05, reach: 255 }, { count: 16, from: 0.17, reach: 190 }, { count: 12, from: 0.3, reach: 120 }];
const FEATHER_SEC = 1.9;

const BURSTS: readonly Burst[] = [
  { at: TEAR + 0.04, x: 0, z: RIFT_Z, count: 16, force: 105, wide: RIFT.long * 1.3 },
  { at: GRAB, x: 0, z: 55, count: 11, force: 80, wide: 130 },
  { at: FIST, x: 0, z: 45, count: 17, force: 125, wide: 90 },
];

export function soulJudgment(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const clock = { value: 0 }, bite = { value: 0 }, purge = { value: 0 };
  const hand = { clock, bite, purge, fade: { value: 1 } };
  const ground = { clock, bite, purge: { value: 0 }, fade: { value: 1 }, drawn: { value: 0 }, open: { value: 0 }, shiver: { value: 0 } };

  // the stones of the blows come down in the middle, those of the tear along the rift: all in the rift's own space
  const rift = createRift(ground, BURSTS.map((b) => ({ ...b, z: b.z - RIFT_Z })));
  rift.group.position.z = RIFT_Z;
  root.add(rift.group);
  const dents = [createDent(ground, 118), createDent(ground, 158)];
  dents[0].mesh.position.set(0, 1.6, 62);
  dents[1].mesh.position.set(0, 1.8, 44);
  root.add(...dents.map((d) => d.mesh));

  const body = createSpiritHand(hand);
  root.add(body.group);
  const arm = createSpiritArm(hand, new THREE.Vector3(0, -80, RIFT_Z), HAND_SCALE);
  root.add(arm.mesh);
  const dust = lightShards(ashShards(), clock);
  dust.renderOrder = 8;
  root.add(dust);

  // The basic attack's cross, far larger; it keeps its own time, in which it lands at CROSS_IMPACT_SEC.
  const cross = descendingCross(
    { kind: 'cast', vfxId: 'priest_cross', x: 0, y: 0, facing: 1, hitbox: { shape: 'ellipse', rangeX: ev.radius * 0.8, halfZ: ev.radius * 0.6, offsetX: 0 }, hits: 1, intervalSec: 0.14, color: 0, targetHeight: 0 },
    ctx,
    { size: CROSS_SIZE, height: CROSS_HEIGHT, stands: GONE - CROSS - 0.45, spread: 0.75 },
  );
  const nailed = new THREE.Group();
  nailed.position.set(NAIL.x, 0, NAIL.z);
  nailed.add(cross.root);
  root.add(nailed);
  const wings = lightWings(clock, FALLS);
  // behind the crossing of its arms
  wings.group.position.set(NAIL.x, CROSS_HEIGHT + 8 + 100 * 0.68 * 0.8 * CROSS_SIZE, NAIL.z - 10);
  wings.group.scale.setScalar(0.86);
  root.add(wings.group);

  const front = { value: 0 }, power = { value: 0 };
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(), lightMaterial(WAVE_FS, { front, power }));
  wave.rotation.x = -Math.PI / 2;
  wave.position.set(NAIL.x, 5, NAIL.z);
  wave.scale.setScalar(WAVE_R * 2);
  wave.renderOrder = 1;
  root.add(wave);

  const feathers = featherMesh(FEATHER_RINGS.reduce((n, r) => n + r.count, 0));
  feathers.renderOrder = 6;
  feathers.position.set(NAIL.x, 0, NAIL.z);
  root.add(feathers);
  const feather = new THREE.Object3D();
  feather.rotation.order = 'YXZ';

  const curls = newCurls();
  const m = new THREE.Matrix4();
  return {
    root,
    duration: GONE + 1.1,
    update(t, dt) {
      clock.value = t;
      bite.value = Math.max(Math.exp(-Math.abs(t - TEAR) * 9), Math.exp(-Math.abs(t - GRAB) * 10), Math.exp(-Math.abs(t - FIST) * 8));
      purge.value = smoothstep(t, CROSS - 0.02, CROSS + 0.45);
      hand.fade.value = 1 - clamp((t - CRUMBLE.from) / CRUMBLE.sec, 0, 1);

      // drawn at once, shakes harder and harder, gives way; in the end the light closes it again
      ground.drawn.value = late(clamp(t / 0.2, 0, 1));
      ground.shiver.value = smoothstep(t, 0.14, TEAR) * (1 - smoothstep(t, TEAR, TEAR + 0.12));
      const closing = smoothstep(t, CROSS + 0.5, GONE - 0.35);
      ground.open.value = giveWay((t - TEAR) / 0.62) * (1 - closing) * (1 + 0.05 * Math.sin(t * 2.6));
      ground.purge.value = smoothstep(t, CROSS, CROSS + 0.4);
      ground.fade.value = 1 - smoothstep(t, GONE - 0.35, GONE + 0.1);
      rift.group.visible = ground.fade.value > 0;
      if (rift.group.visible) rift.update(t);
      dents.forEach(({ mesh, grown, hot }, i) => {
        const at = i ? FIST : GRAB;
        mesh.visible = t > at && ground.fade.value > 0;
        grown.value = late(clamp((t - at) / 0.16, 0, 1));
        hot.value = Math.exp(-Math.max(0, t - at) * 2.6);
      });

      const alive = t > TEAR && t < GONE;
      body.group.visible = arm.mesh.visible = alive;
      if (alive) {
        curlsAt(t, curls);
        arm.update(handMatrix(t, m));
        body.update((ago) => handMatrix(t - ago, m), curls, -0.75 + 0.5 * bite.value);
      }
      dust.visible = t > CRUMBLE.from - 0.1;

      const since = t - APPEARS;
      const own = since < 0.3 ? since : Math.max(0.3, since - HOVER_SEC);
      cross.root.visible = since >= 0;
      if (since >= 0) cross.update(own, dt);
      wings.update(clamp((since - 0.1) / 0.42, 0, 1));

      const age = t - CROSS;
      wave.visible = age > 0 && age < 0.75;
      front.value = late(clamp(age / 0.75, 0, 1));
      power.value = 1 - smoothstep(age, 0.3, 0.75);

      feathers.visible = age > 0 && age < FEATHER_SEC + 0.4;
      if (!feathers.visible) return;
      let i = 0;
      for (const [n, ring] of FEATHER_RINGS.entries()) for (let j = 0; j < ring.count; j++, i++) {
        const r1 = rand(i + 40), r2 = rand(i + 80);
        const u = clamp((age - ring.from) / (FEATHER_SEC * (0.8 + 0.2 * r1)), 0, 1);
        const turn = ((j + (r1 - 0.5) * 0.5 + n * 0.37) / ring.count) * Math.PI * 2;
        // rides out on the wave, lifted by it, and sinks as it runs out
        const out = 26 + (ring.reach * (0.88 + 0.24 * r2) - 26) * (1 - (1 - u) ** 3.2);
        const up = 9 + 74 * (0.6 + 0.6 * r2) * Math.sin(Math.PI * Math.min(1, u * 1.02) ** 0.55) * (1 - u * 0.35);
        feather.position.set(Math.cos(turn) * out, up, Math.sin(turn) * out);
        // its tip leads, then it tumbles slowly
        feather.rotation.set(1.05 - 0.9 * u + 0.25 * Math.sin(u * 7 + i), Math.PI / 2 - turn + 0.5 * Math.sin(u * 4 + i * 1.3) * u, 0.6 * Math.sin(u * 5 + i * 2.1) * u);
        const whole = u <= 0 ? 0 : Math.min(1, u * 14) * Math.min(1, (1 - u) * 4.5);
        feather.scale.setScalar((40 + 20 * r1) * whole);
        feather.updateMatrix();
        feathers.setMatrixAt(i, feather.matrix);
      }
      feathers.instanceMatrix.needsUpdate = true;
    },
  };
}
