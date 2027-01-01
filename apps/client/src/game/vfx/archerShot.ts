import * as THREE from 'three';
import { ARCHER_VOLLEY } from '../archer/archerVolley';
import { ARCHER_RELEASE_SEC } from '../basicAttack';
import type { SkillVfxEvent } from '../skillRuntime';
import {
  addPart,
  BODY_FS,
  BODY_VS,
  DAWN,
  FLASH_FS,
  FLASH_VS,
  glowMaterial,
  grids,
  halo,
  needle,
  RING_FS,
  RING_VS,
  ringGeometry,
  STREAK_FS,
  STREAK_VS,
  streakGeometry,
  type Glow,
  type Ring,
  type Streak,
} from './archerParts';
import type { VfxEffect } from './witchVfx';

/**
 * 궁수 basic attack, 3D room only. A spindle of light slides off the bow and two circles of light open around it. Everything
 * flashes white once: only the arrow comes out of it and flies to the enemy, and its force pushes the circles back.
 * Units are combat px; +X is the way it flies, +Y up. White inside, apricot running into light pink where the light ends.
 */

type Ev<K extends SkillVfxEvent['kind']> = Extract<SkillVfxEvent, { kind: K }>;

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const TAU = Math.PI * 2;
/** how high the arrow flies: the height the runtime fires shots at */
export const HEIGHT = 54;
/** how far ahead of the archer the arrow is when it comes loose: where the runtime puts a new shot */
export const MUZZLE = 30;

// ------------------------------------------------------------------ leaving the bow

/** How a shot leaves the bow. */
export interface LaunchLook {
  glow: Glow;
  /** the arrow comes loose this long after the start */
  release: number;
  rings: readonly Ring[];
  streaks: readonly Streak[];
  /** hearts in place of circles */
  hearts?: boolean;
  /** size of the arrow on the bow */
  arrow: number;
  /** how strong the white flash and the light around it are, 0 to 1 */
  flash: number;
  height?: number;
}

/** The circles open this long before the arrow is loose: on its way, and when it goes it pushes them back toward the archer. */
const RING_LEAD = 0.09;
const circles = (release: number, size = 1): Ring[] => {
  const at = Math.max(0, release - RING_LEAD);
  return [
    { radius: 34 * size, grow: 1.22, at, life: 0.35 + release - at, x: MUZZLE + 6, wait: release - at, push: -24 * size, width: 8.4 * size },
    { radius: 24 * size, grow: 1.26, at: at + 0.3 * (release - at), life: 0.36 + 0.7 * (release - at), x: MUZZLE + 6 + 20 * size, wait: 0.7 * (release - at), push: -26 * size, width: 6.2 * size },
  ];
};

/** the thin lines along the arrow */
const lines = (count: number, at: number): Streak[] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i * TAU) / count + 0.4;
    const r = 7 + ((i * 5) % 4) * 3;
    return {
      from: [-22 + ((i * 11) % 17), Math.sin(a) * r, Math.cos(a) * r],
      way: [92 + ((i * 29) % 46), 0, 0],
      at: at + 0.012 * i,
      life: 0.24 + 0.02 * (i % 3),
      length: 52 + ((i * 17) % 34),
      width: 1.1 + (i % 2) * 0.5,
      hue: (i * 0.37) % 1,
      bright: i % 2,
    };
  });
/** the long white line */
const flare = (release: number): Streak => ({ from: [36, 0, 0], way: [84, 0, 0], at: release - 0.02, life: 0.22, length: 170, width: 3.4, hue: 0.3, bright: 1 });

const SHOT: LaunchLook = {
  glow: DAWN,
  release: ARCHER_RELEASE_SEC,
  rings: circles(ARCHER_RELEASE_SEC),
  streaks: [...lines(7, ARCHER_RELEASE_SEC - RING_LEAD), flare(ARCHER_RELEASE_SEC)],
  arrow: 1,
  flash: 1,
};

/** Shot `index` of the five: one circle each, the last with both and the full flash. */
function volleyLook(index: number): LaunchLook {
  const release = index === 0 ? ARCHER_VOLLEY.windupSec : 0.035;
  const last = index === ARCHER_VOLLEY.count - 1;
  return {
    glow: DAWN,
    release,
    rings: last ? circles(release, 1.05) : circles(release, 0.74).slice(0, 1),
    streaks: last ? [...lines(7, 0), flare(release)] : lines(3, 0),
    arrow: 0.85,
    flash: last ? 0.9 : 0.4,
    // the shots leave a little above and below one another, as the runtime sends them
    height: HEIGHT - (index % 2 === 1 ? 10 : 0),
  };
}

/** The last of the combo: the first arrow leaves like any other, the second right on its heels with one circle of its own. */
function doubleLook(index: number): LaunchLook {
  if (index === 0) return SHOT;
  const release = 0.03;
  return { glow: DAWN, release, rings: circles(release, 0.8).slice(0, 1), streaks: [...lines(5, 0), flare(release)], arrow: 1, flash: 0.8, height: HEIGHT - 10 };
}

export function launch(ev: Ev<'cast'>, look: LaunchLook): VfxEffect {
  const { glow, release } = look;
  const height = look.height ?? HEIGHT;
  const root = new THREE.Group();
  root.scale.x = ev.facing;
  const clock = { value: 0 }, white = { value: 0 }, plain = { value: 0 };
  const spindlePower = { value: 0 };
  const spindle = addPart(root, needle(74, 7.6, 0.58), glowMaterial(glow, BODY_VS, BODY_FS, { clock, white, power: spindlePower }, THREE.FrontSide), 3);
  addPart(root, ringGeometry(look.rings), glowMaterial(glow, RING_VS, RING_FS, { clock, white, heart: { value: look.hearts ? 1 : 0 } }), 2);
  addPart(root, streakGeometry(look.streaks), glowMaterial(glow, STREAK_VS, STREAK_FS, { clock, white: plain }), 4);
  const around = halo(root, glow, 62, 78);
  const ahead = halo(root, glow, 96, 30);
  const flashPower = { value: 0 }, flashSize = { value: 20 };
  const flash = addPart(root, new THREE.PlaneGeometry(), glowMaterial(glow, FLASH_VS, FLASH_FS, { power: flashPower, size: flashSize, before: { value: 0 } }), 5);
  flash.position.x = MUZZLE;
  const ringAt = look.rings[0].at;

  // `follow` counts along the room, the effect is turned with the shot
  const back = ev.aim ? Math.atan2(ev.aim.y * ev.facing, ev.aim.x * ev.facing) : 0;
  const gone = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 1, 0);
  const effect: VfxEffect = {
    root,
    duration: release + 0.42,
    update(t) {
      // let go of before it was drawn: nothing flies
      if (t < release && ev.stillHeld && !ev.stillHeld()) {
        root.visible = false;
        effect.duration = t;
        return;
      }
      clock.value = t;
      // it stays on the bow until the arrow is loose; the wave is left behind in the air
      if (t <= release && ev.follow) {
        const p = ev.follow();
        gone.set(p.x, 0, p.y).applyAxisAngle(axis, back);
      }
      root.position.set(gone.x, height, gone.z);

      const k = clamp(t / release, 0, 1);
      spindle.visible = t < release;
      spindle.position.x = lerp(26, MUZZLE + 20, k * k);
      const thick = lerp(0.5, 1.15, k) * look.arrow;
      spindle.scale.set(lerp(0.35, 1, 1 - (1 - k) ** 3) * look.arrow, thick, thick);
      spindlePower.value = smoothstep(t, 0, 0.04);

      // one flash of white, on the moment it comes loose
      const since = t - release;
      const lit = (since < 0 ? smoothstep(since, -0.05, 0) : 1 - smoothstep(since, 0.03, 0.13)) * look.flash;
      white.value = lit * 0.92;
      // the light it throws stays in the air a little longer, around the circles and along the way of the arrow
      const shine = smoothstep(t, ringAt, release) * (1 - smoothstep(since, 0.05, 0.24)) * look.flash;
      around.power.value = shine * 0.18;
      around.mesh.position.x = lerp(MUZZLE + 12, MUZZLE - 6, clamp(since / 0.2, 0, 1));
      ahead.power.value = shine * 0.27;
      ahead.mesh.position.x = MUZZLE + 38;
      flash.visible = lit > 0;
      flashPower.value = lit;
      flashSize.value = lerp(18, 34, clamp(since / 0.13 + 0.4, 0, 1));
    },
  };
  return effect;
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

export function arrow(ev: Ev<'projectile'>, glow: Glow = DAWN, size = 1): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.set(ev.facing * size, size, size);
  const clock = { value: 0 }, white = { value: 1 }, power = { value: 1 }, reach = { value: 0 };
  const body = addPart(root, needle(ARROW_LENGTH, 5.2, 0.8), glowMaterial(glow, BODY_VS, BODY_FS, { clock, white, power }, THREE.FrontSide), 3);
  body.position.x = ARROW_TIP;
  addPart(
    root,
    grids([Math.PI / 2, -Math.PI / 2], 12, 1, { thread: { size: 2, of: (phase) => [phase, 1.3] } }),
    glowMaterial(glow, TRAIL_VS, TRAIL_FS, { reach }),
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
export function burst(ev: Ev<'impact'> | Ev<'expire'>, glow: Glow = DAWN, scale = 1): VfxEffect {
  const hit = ev.kind === 'impact';
  const root = new THREE.Group();
  // `expire` is put at its height by the host, `impact` at the feet
  root.position.y = hit ? HEIGHT : 0;
  root.scale.setScalar(scale);
  const clock = { value: 0 }, white = { value: 0 }, plain = { value: 0 };
  const turned = new THREE.Group();
  if (hit && ev.aim) turned.rotation.y = -Math.atan2(ev.aim.y, ev.aim.x);
  root.add(turned);
  if (hit) {
    addPart(turned, ringGeometry(HIT_RINGS), glowMaterial(glow, RING_VS, RING_FS, { clock, white, heart: { value: 0 } }), 3);
    addPart(turned, streakGeometry(HIT_STREAKS), glowMaterial(glow, STREAK_VS, STREAK_FS, { clock, white: plain }), 4);
  }
  const power = { value: 1 }, size = { value: 20 };
  addPart(root, new THREE.PlaneGeometry(), glowMaterial(glow, FLASH_VS, FLASH_FS, { power, size, before: { value: 30 } }), 5);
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

/** The basic attack, the two arrows that end its combo, and the five arrows of E. */
export function createArcherShot(ev: SkillVfxEvent): VfxEffect | null {
  const volley = 'vfxId' in ev && ev.vfxId === 'archer_volley';
  switch (ev.kind) {
    case 'cast':
      if (ev.vfxId === 'archer_double') return launch(ev, doubleLook(ev.variant ?? 0));
      return launch(ev, volley ? volleyLook(ev.variant ?? 0) : SHOT);
    case 'projectile':
      return arrow(ev, DAWN, volley ? 0.85 : 1);
    case 'impact':
    case 'expire':
      return burst(ev);
    default:
      return null;
  }
}
