import * as THREE from 'three';
import { FIRST_LIGHT_HIT_SEC, HORIZON_BURSTS, HORIZON_CUT_SEC, HORIZON_DAWN_SEC, HORIZON_RISE_SEC, KNIGHT_PARRY_WINDOW_SEC, KNIGHT_SLIDE_SEC, SUNRISE, sunriseBeatAt } from '../knight/knightSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import {
  addCut,
  addDust,
  addGlint,
  addPool,
  addShield,
  addSparks,
  addSplit,
  addSun,
  addWall,
  arcWallGeometry,
  cutGeometry,
  DAWN_PALETTES,
  type DawnMesh,
  type DawnPalette,
  lineWallGeometry,
  placeCut,
  playCut,
  set,
  type Spark,
} from './knightVfxParts';
import type { VfxEffect } from './witchVfx';

/**
 * 기사 (노전직) effects, 3D room only. One rule ties them together: light always comes up from the floor, the way the sun
 * leaves the horizon (priest and mage light falls from above). The gauge picks the colours: steel gold, 월야 blue, 여명.
 */

type CastEvent = Extract<SkillVfxEvent, { kind: 'cast' }>;

const TAU = Math.PI * 2;
/** Depth of a level cut against its reach; follows the hit boxes. */
const DEPTH = 0.66;
/** The shield is turned this far toward the camera, or it would be seen from its edge. */
const SHIELD_TURN = -0.8;
const ratio = (t: number, from: number, to: number) => THREE.MathUtils.clamp((t - from) / (to - from), 0, 1);
const easeOut = (x: number, power = 3) => 1 - (1 - x) ** power;
/** Up fast with a little overshoot, then settled at 1. */
const pop = (x: number) => (x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
const flash = (t: number, at: number, rise: number, fall: number) => (t < at ? ratio(t, at - rise, at) : (1 - ratio(t, at, at + fall)) ** 2);

/** Repeatable scatter, so that an effect always looks composed. */
function scatter(seed: number) {
  let s = seed * 9301 + 49297;
  return (min = 0, max = 1) => {
    s = (s * 9301 + 49297) % 233280;
    return min + (s / 233280) * (max - min);
  };
}

function stage(variant: number | undefined): { index: number; palette: DawnPalette } {
  const index = Math.max(0, Math.min(DAWN_PALETTES.length - 1, variant ?? 0));
  return { index, palette: DAWN_PALETTES[index] };
}

function begin(ev: { facing?: 1 | -1 }): THREE.Group {
  const root = new THREE.Group();
  root.scale.x = ev.facing ?? 1;
  return root;
}

// ------------------------------------------------------------------------------------------ 검격 3연타

function comboSlash(ev: CastEvent): VfxEffect {
  const hit = (ev.variant ?? 0) % 3;
  const { palette } = stage(Math.floor((ev.variant ?? 0) / 3));
  return hit === 2 ? downwardCut(ev, palette) : levelCut(ev, palette, hit);
}

function levelCut(ev: CastEvent, palette: DawnPalette, hit: number): VfxEffect {
  const root = begin(ev);
  const near = 1.45;
  const [from, to] = hit === 0 ? [near, -1.3] : [-1.4, 1.35];
  const cut = addCut(root, cutGeometry({ inner: 74, outer: 146, from, to, arch: 9 }), palette, hit * 3.7);
  // tilted toward the camera: a level blade would be seen as a thin line
  placeCut(cut, (m) => {
    m.position.y = 46;
    m.rotation.x = hit === 0 ? 0.5 : 0.24;
    // the blow reaches far less in depth than ahead
    m.scale.z = DEPTH;
  });
  const r = scatter(hit + 2);
  const sparks: Spark[] = Array.from({ length: 9 }, (_, i) => {
    const u = 0.3 + (i / 9) * 0.7;
    const a = from + (to - from) * u;
    const side = Math.sign(to - from);
    return {
      from: [Math.cos(a) * 138, 46 - Math.sin(a) * 44 * (hit === 0 ? 1 : 0.5), Math.sin(a) * 124 * DEPTH],
      vel: [-Math.sin(a) * side * r(120, 260) + Math.cos(a) * 60, r(20, 110), Math.cos(a) * side * r(120, 260) * DEPTH],
      delay: u * 0.08,
      life: r(0.16, 0.3),
      size: r(4, 7),
    };
  });
  const motes = addSparks(root, palette, sparks, { drag: 6, lift: 60 });
  return {
    root,
    duration: 0.36,
    update(t) {
      playCut(cut, t, 0.11, 0.33);
      set(motes, { uTime: t });
    },
  };
}

function downwardCut(ev: CastEvent, palette: DawnPalette): VfxEffect {
  const root = begin(ev);
  const LAND = 0.15;
  const cut = addCut(root, cutGeometry({ inner: 70, outer: 150, from: 2.25, to: -0.36, arch: 11 }), palette, 8.1);
  placeCut(cut, (m) => {
    m.rotation.x = -Math.PI / 2 + 0.16;
    m.position.set(6, 52, 0);
  });
  const split = addSplit(root, 172, 62, palette, 3.3);
  const wall = addWall(root, lineWallGeometry({ x0: 40, x1: 178, height: 74 }), palette, { rays: 9, seed: 2 });
  const pool = addPool(root, 74, palette);
  pool.position.x = 128;
  const glint = addGlint(root, 190, palette);
  glint.position.set(134, 14, 0);
  const r = scatter(11);
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: 16 }, () => {
      const a = r(0, TAU);
      return {
        from: [128 + r(-18, 18), 4, r(-12, 12)],
        vel: [Math.cos(a) * r(80, 300) + 60, r(160, 420), Math.sin(a) * r(60, 240)],
        delay: LAND + r(0, 0.03),
        life: r(0.26, 0.52),
        size: r(4, 9),
      } satisfies Spark;
    }),
    { drag: 5.5, lift: -520 },
  );
  return {
    root,
    duration: 0.8,
    update(t) {
      playCut(cut, t, LAND, 0.42);
      const after = t - LAND;
      const wear = ratio(after, 0.1, 0.62);
      set(split, { uHead: ratio(after, 0, 0.06) * 1.02, uGlow: (1 - ratio(after, 0.02, 0.4)) ** 1.5, uOpacity: after < 0 ? 0 : 1 - wear ** 2 });
      set(wall, { uTime: t, uHead: ratio(after, 0, 0.07) * 1.02, uRise: easeOut(ratio(after, 0, 0.12)), uErode: ratio(after, 0.08, 0.4), uOpacity: after < 0 ? 0 : 1 - ratio(after, 0.3, 0.42) });
      set(pool, { uTime: t, uRing: easeOut(ratio(after, 0, 0.32)) * 0.9, uRingWidth: 0.05, uFill: flash(t, LAND + 0.02, 0.02, 0.35) * 0.6, uOpacity: after < 0 ? 0 : 1 - ratio(after, 0.12, 0.34) });
      set(glint, { uOpacity: flash(t, LAND + 0.02, 0.03, 0.18) });
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 첫빛 베기

function firstLight(ev: CastEvent): VfxEffect {
  const { palette } = stage(ev.variant);
  const root = begin(ev);
  const FROM = 1.75;
  const TO = -1.75;
  const big = addCut(root, cutGeometry({ inner: 92, outer: 204, from: FROM, to: TO, arch: 16 }), palette, 1.4);
  const echo = addCut(root, cutGeometry({ inner: 96, outer: 142, from: FROM - 0.15, to: TO + 0.2, arch: 7 }), palette, 6.6);
  placeCut(big, (m) => {
    m.position.y = 40;
    m.rotation.x = 0.3;
    m.scale.z = DEPTH;
  });
  placeCut(echo, (m) => {
    m.position.y = 58;
    m.rotation.x = 0.46;
    m.scale.z = DEPTH;
  });
  const wall = addWall(root, arcWallGeometry({ radius: 182, from: FROM, to: TO, height: 96, flare: 22 }), palette, { rays: 22, seed: 5 });
  wall.scale.z = DEPTH;
  const glow = addPool(root, 214, palette);
  glow.scale.z = DEPTH;
  const r = scatter(21);
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: 30 }, (_, i) => {
      const u = i / 29;
      const a = FROM + (TO - FROM) * u + r(-0.08, 0.08);
      const d = r(140, 192);
      return {
        from: [Math.cos(a) * d, r(2, 26), Math.sin(a) * d * DEPTH],
        vel: [Math.cos(a) * r(30, 170), r(90, 270), Math.sin(a) * r(30, 170)],
        delay: 0.02 + u * 0.12 + r(0, 0.05),
        life: r(0.35, 0.75),
        size: r(4, 9),
      } satisfies Spark;
    }),
    { drag: 3.6, lift: 70 },
  );
  return {
    root,
    duration: 0.95,
    update(t) {
      playCut(big, t, 0.17, 0.52);
      playCut(echo, t - 0.05, 0.16, 0.4, 0.8);
      const after = t - 0.05;
      set(wall, {
        uTime: t,
        uHead: ratio(after, 0, 0.14) * 1.02,
        uRise: easeOut(ratio(after, 0.02, 0.24)),
        uErode: ratio(after, 0.2, 0.66),
        uOpacity: after < 0 ? 0 : 1 - ratio(after, 0.5, 0.72),
      });
      set(glow, { uTime: t, uFill: flash(t, FIRST_LIGHT_HIT_SEC, 0.08, 0.5) * 0.5, uOpacity: 1 });
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 패링

function parryStance(ev: CastEvent): VfxEffect {
  const palette = DAWN_PALETTES[0];
  const root = begin(ev);
  const shield = addShield(root, palette, { radius: 46, spread: 2.5, height: 112 });
  shield.position.y = 3;
  shield.rotation.y = SHIELD_TURN;
  const pool = addPool(root, 66, palette);
  const END = KNIGHT_PARRY_WINDOW_SEC;
  return {
    root,
    duration: END + 0.14,
    update(t) {
      const out = ratio(t, END, END + 0.14);
      const size = pop(ratio(t, 0, 0.1));
      shield.scale.setScalar(Math.max(0.01, size));
      set(shield, { uTime: t, uOpen: easeOut(ratio(t, 0, 0.09)) * (1 - out) + 0.001, uFlash: flash(t, 0.05, 0.05, 0.14) * 0.7, uOpacity: 1 - out });
      set(pool, { uTime: t, uRing: 0.72 + 0.03 * Math.sin(t * 18), uRingWidth: 0.035, uFill: 0.22, uOpacity: easeOut(ratio(t, 0, 0.08)) * (1 - out) });
    },
  };
}

function parryHit(ev: CastEvent): VfxEffect {
  const palette = DAWN_PALETTES[0];
  const root = begin(ev);
  const shield = addShield(root, palette, { radius: 50, spread: 2.5, height: 118 });
  shield.rotation.y = SHIELD_TURN;
  const glint = addGlint(root, 420, palette, 60);
  glint.position.set(44, 62, 0);
  const pool = addPool(root, 170, palette);
  const cut = addCut(root, cutGeometry({ inner: 78, outer: 168, from: -1.5, to: 1.5, arch: 10 }), palette, 4.4);
  placeCut(cut, (m) => {
    m.position.y = 50;
    m.rotation.x = 0.42;
    m.scale.z = DEPTH;
  });
  const r = scatter(33);
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: 34 }, () => {
      const a = r(-1.25, 1.25);
      const speed = r(220, 760);
      return {
        from: [48, 62 + r(-16, 16), r(-14, 14)],
        vel: [Math.cos(a) * speed, r(-60, 380), Math.sin(a) * speed],
        life: r(0.22, 0.6),
        size: r(4, 10),
      } satisfies Spark;
    }),
    { drag: 6.5, lift: -260, stretch: 0.02 },
  );
  return {
    root,
    duration: 0.72,
    update(t) {
      const out = ratio(t, 0.1, 0.3);
      shield.scale.setScalar(1 + 0.42 * easeOut(ratio(t, 0, 0.28)));
      set(shield, { uTime: t, uOpen: 1, uFlash: (1 - ratio(t, 0, 0.16)) ** 1.5, uOpacity: (1 - out) ** 1.4 });
      set(glint, { uOpacity: flash(t, 0.012, 0.012, 0.26) });
      set(pool, { uTime: t, uRing: 0.12 + easeOut(ratio(t, 0, 0.34)) * 0.78, uRingWidth: 0.045 * (1 - 0.6 * ratio(t, 0, 0.34)), uFill: flash(t, 0.01, 0.01, 0.3) * 0.7, uOpacity: 1 - ratio(t, 0.16, 0.4) });
      playCut(cut, t - 0.03, 0.12, 0.44);
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 슬라이딩

/** Kept light, as every movement skill should be: a skid of light on the floor and a little dust. 궁수 slides on it too.
 * `dustSec`: when the last dust rises; `reach`: how much of the way is behind. */
export function slideSkid(ev: CastEvent, palette: DawnPalette, dustSec: number, reach: (t: number) => number): VfxEffect {
  const root = begin(ev);
  const length = ev.hitbox.rangeX;
  const skid = addWall(root, lineWallGeometry({ x0: -6, x1: length, height: 22, z: 6 }), palette, { rays: 12, seed: 7 });
  const r = scatter(44);
  const puffs = Array.from({ length: 6 }, (_, i) => {
    const m = addDust(root, r(34, 52), palette, i + 1);
    const u = (i + 0.4) / 6;
    m.position.set(length * u, 9, r(-8, 10));
    return { m, u, start: dustSec * u };
  });
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: 16 }, (_, i) => {
      const u = i / 15;
      return {
        from: [length * u, 3, r(-6, 10)],
        vel: [r(-190, -50), r(50, 170), r(-50, 50)],
        delay: dustSec * u,
        life: r(0.2, 0.42),
        size: r(3, 6),
      } satisfies Spark;
    }),
    { drag: 4, lift: -200 },
  );
  return {
    root,
    duration: 0.85,
    update(t) {
      set(skid, { uTime: t, uHead: reach(t) * 1.02, uRise: 0.9, uErode: ratio(t, 0.16, 0.6), uOpacity: (1 - ratio(t, 0.32, 0.62)) * 0.9 });
      for (const { m, u: at, start } of puffs) {
        const u = ratio(t, start, start + 0.42);
        m.scale.setScalar(0.5 + 0.8 * easeOut(u));
        m.position.y = 9 + 12 * u;
        // none where the slide never came
        set(m, { uTime: t, uErode: u, uOpacity: t < start || reach(t) < at - 0.08 ? 0 : 0.42 * (1 - u) });
      }
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 지평선 가르기

/** A level line is cut into the floor ahead; light stands up out of it. At 여명 it leaps up once, then blasts run out along it. */
function horizon(ev: CastEvent, wall: number): VfxEffect {
  const { index, palette } = stage(ev.variant);
  const dawn = index === 2;
  const root = begin(ev);
  const length = ev.hitbox.rangeX;
  const height = dawn ? 205 : 104;
  // aimed at the back wall, the blasts stay in front of it
  const room = ev.aim && ev.aim.y < 0 ? Math.min(1, Math.max(40, -wall) / (-ev.aim.y * length)) : 1;
  const riseAt = dawn ? HORIZON_RISE_SEC : HORIZON_CUT_SEC;
  /** `along`: where on the line it goes off */
  const bursts = dawn ? HORIZON_BURSTS.map(({ at }, i) => ({ at, power: [0.76, 0.86, 1.12][i], along: [0.24, 0.5, 0.77][i] * room })) : [{ at: HORIZON_CUT_SEC, power: 1, along: 0.42 }];
  const last = bursts[bursts.length - 1].at;
  const end = dawn ? HORIZON_DAWN_SEC : 0.8;
  /** how far the light is up: once at the start, and a little further with each blast */
  const surge = (t: number) => {
    if (!dawn) return pop(ratio(t, riseAt, riseAt + 0.13));
    let up = 0.66 * pop(ratio(t, riseAt, riseAt + 0.14));
    for (const { at, power } of bursts) if (t >= at) up = Math.max(up, power * easeOut(ratio(t, at, at + 0.07)));
    return up;
  };
  const beat = (t: number, rise: number, fall: number) => Math.max(...bursts.map(({ at, power }) => power * flash(t, at + rise, rise, fall)));

  const swing = addCut(root, cutGeometry({ inner: 66, outer: dawn ? 158 : 142, from: 2.1, to: -0.45, arch: 11 }), palette, 2.2);
  placeCut(swing, (m) => {
    m.rotation.x = -Math.PI / 2 + 0.2;
    m.position.set(0, 50, 0);
  });
  const split = addSplit(root, length, dawn ? 150 : 88, palette, index * 5.1);
  const walls: { m: DawnMesh; late: number; tall: number }[] = [
    { m: addWall(root, lineWallGeometry({ x0: 16, x1: length, height }), palette, { rays: dawn ? 17 : 12, seed: 1, order: 5 }), late: 0, tall: 1 },
  ];
  if (dawn) {
    // two more leaning outward give the light a body from every side
    for (const side of [-1, 1]) {
      walls.push({
        m: addWall(root, lineWallGeometry({ x0: 30, x1: length * 0.97, height: height * 0.72, lean: side * 58, z: side * 12 }), palette, { rays: 13, seed: 4 + side, order: side < 0 ? 3 : 6 }),
        late: 0.04,
        tall: 0.9,
      });
    }
  }
  const glint = addGlint(root, 250, palette, 50);
  const blasts = (dawn ? bursts : []).map(({ at, power, along }, i) => {
    const column = addWall(root, arcWallGeometry({ radius: 30, from: 0, to: TAU, height: 190 * power, flare: 52 }), palette, { rays: 11, seed: 20 + i * 3, order: 6 });
    const light = addGlint(root, 420 * power, palette, 60);
    const ring = addPool(root, 130 * power, palette, 1);
    for (const m of [column, light, ring]) m.position.x = length * along;
    light.position.y = 34;
    return { at, column, light, ring };
  });
  const pool = addPool(root, dawn ? 230 : 130, palette);
  pool.position.x = length * 0.5;
  pool.scale.x = (length * 0.58) / (dawn ? 230 : 130);
  const r = scatter(55 + index);
  const count = dawn ? 34 : 22;
  const sparks = addSparks(
    root,
    palette,
    bursts.flatMap(({ at, power, along }) =>
      Array.from({ length: count }, (_, i) => {
        if (dawn) {
          const a = r(0, TAU);
          const out = r(60, 330) * power;
          return {
            from: [length * along + r(-16, 16), r(4, 30), r(-12, 12)],
            vel: [Math.cos(a) * out, r(160, 560) * power, Math.sin(a) * out],
            delay: at + r(0, 0.06),
            life: r(0.35, 0.85),
            size: r(4, 11),
          } satisfies Spark;
        }
        const u = i / count;
        return {
          from: [24 + (length - 30) * u, r(2, 20), r(-14, 14)],
          vel: [r(-20, 90), r(120, 280), r(-90, 90) * 0.7],
          delay: at + u * 0.09 + r(0, 0.08),
          life: r(0.4, 0.6),
          size: r(4, 8),
        } satisfies Spark;
      }),
    ),
    { drag: 2.8, lift: dawn ? -60 : 20 },
  );
  return {
    root,
    duration: end + 0.15,
    update(t) {
      playCut(swing, t, HORIZON_CUT_SEC, 0.36);
      const head = easeOut(ratio(t, 0.04, 0.04 + 0.12), 2);
      const started = t >= riseAt;
      const wear = ratio(t, end - 0.4, end + 0.1);
      const fade = 1 - ratio(t, last + 0.12, end);
      set(split, { uHead: head * 1.02, uGlow: started ? fade * (dawn ? 0.6 + 0.4 * beat(t, 0.02, 0.5) : 1) : 0.55, uOpacity: 1 - wear });
      for (const { m, late, tall } of walls) {
        const own = t - late;
        // before the burst only the line itself shows
        const waiting = own < riseAt;
        set(m, {
          uTime: t,
          uHead: head * 1.02,
          uRise: 0.03 + tall * surge(own),
          uErode: ratio(own, last + 0.16, end - 0.1),
          uOpacity: (waiting && late > 0 ? 0 : 1) * (1 - ratio(own, end - 0.25, end)),
        });
      }
      glint.position.set(dawn ? length * head : length * 0.42, 12, 0);
      set(glint, { uOpacity: !started ? 0.6 * head : dawn ? 0.6 * (1 - ratio(t, riseAt, riseAt + 0.12)) : beat(t, 0.02, 0.2) });
      for (const { at, column, light, ring } of blasts) {
        const own = t - at;
        const open = easeOut(ratio(own, 0, 0.24));
        column.scale.set(0.55 + 0.75 * open, 1, 0.55 + 0.75 * open);
        set(column, { uTime: t, uRise: pop(ratio(own, 0, 0.1)), uErode: ratio(own, 0.12, 0.52), uOpacity: own < 0 ? 0 : 1 - ratio(own, 0.34, 0.54) });
        set(light, { uOpacity: flash(own, 0.015, 0.015, 0.3) });
        set(ring, { uTime: t, uFill: flash(own, 0.02, 0.02, 0.4) * 0.6, uRing: 0.1 + 0.8 * open, uRingWidth: 0.05 * (1 - 0.6 * open), uOpacity: own < 0 ? 0 : 1 - ratio(own, 0.14, 0.36) });
      }
      set(pool, { uTime: t, uFill: Math.max(beat(t, 0.03, dawn ? 0.65 : end - last) * (dawn ? 0.75 : 0.55), dawn && started ? 0.26 * fade : 0), uOpacity: 1 });
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 해돋이

/** After the blow its light runs in slow motion: full speed for `after` seconds, then down to `rate` within `ease`. */
const AFTERGLOW = { after: 0.1, ease: 0.22, rate: 0.34, sec: 3.9 };
const slowed = (t: number) => {
  const { after, ease, rate } = AFTERGLOW;
  const s = t - after;
  if (s <= 0) return t;
  const braking = Math.min(s, ease);
  return after + braking - ((1 - rate) * braking * braking) / (2 * ease) + rate * Math.max(0, s - ease);
};
const SUN_RADIUS = 120;
/** Height of its middle once it is up: its foot stays just behind the horizon. */
const SUN_TOP = 88;

/**
 * Night closes in and the sun climbs slowly out of the floor behind the knight, flaring a little at every step; it hangs
 * over the horizon while the light draws in, then everything breaks loose and lingers.
 */
function sunrise(ev: CastEvent): VfxEffect {
  const night = DAWN_PALETTES[1];
  const dawn = DAWN_PALETTES[2];
  const root = begin(ev);
  const R = ev.hitbox.rangeX;
  const { rise: RISE, full: FULL, strike: HIT, beats: BEATS } = SUNRISE;

  const dark = addPool(root, R * 1.12, night, 0);
  // the whole stage goes dark under an ultimate already (stageDim.ts): a lighter night keeps the floor readable on top
  dark.material.uniforms.uNightAlpha.value = 0.4;
  const day = addPool(root, R * 1.12, dawn, 1);
  const sun = addSun(root, SUN_RADIUS, dawn, 64);
  const skyline = addWall(root, arcWallGeometry({ radius: R * 0.94, from: 0, to: TAU, height: 86, flare: 26 }), dawn, { rays: 34, seed: 3, order: 2 });
  const wave = addWall(root, arcWallGeometry({ radius: 100, from: 0, to: TAU, height: 64, flare: 16 }), dawn, { rays: 26, seed: 8, order: 5 });
  const inner = addWall(root, arcWallGeometry({ radius: 100, from: 0, to: TAU, height: 48, flare: 10 }), dawn, { rays: 19, seed: 12, order: 5 });
  const cut = addCut(root, cutGeometry({ inner: 84, outer: 226, from: 3.1, to: -3.1, arch: 18 }), dawn, 5.5);
  placeCut(cut, (m) => {
    m.position.y = 38;
    m.rotation.x = 0.2;
  });
  const glint = addGlint(root, 760, dawn, 70);
  glint.position.y = 58;
  /** the first light along the horizon, wider than the sun */
  const firstRay = addGlint(root, 900, dawn, 0);
  firstRay.position.set(0, 8, -60);

  const r = scatter(77);
  const inward = (count: number, from: number, to: number, life: [number, number]) =>
    Array.from({ length: count }, () => {
      const a = r(0, TAU);
      const d = r(120, R);
      const k = 3.4 * 0.72;
      return {
        from: [Math.cos(a) * d, r(10, 130), Math.sin(a) * d],
        vel: [-Math.cos(a) * d * k, r(-20, 40), -Math.sin(a) * d * k],
        delay: r(from, to),
        life: r(...life),
        size: r(4, 8),
      } satisfies Spark;
    });
  const gather = addSparks(root, night, inward(30, 0.02, 0.42, [0.4, 0.62]), { drag: 3.2, stretch: 0.02 });
  const hush = addSparks(root, dawn, inward(34, FULL - 0.05, HIT - 0.4, [0.38, 0.5]), { drag: 3.2, stretch: 0.02 });
  const drift = addSparks(
    root,
    dawn,
    Array.from({ length: 40 }, () => {
      const a = r(0, TAU);
      const d = r(40, R * 0.95);
      return {
        from: [Math.cos(a) * d, r(0, 8), Math.sin(a) * d],
        vel: [r(-14, 14), r(60, 190), r(-14, 14)],
        delay: r(RISE + 0.3, FULL - 0.4),
        life: r(0.6, 1.1),
        size: r(4, 8),
      } satisfies Spark;
    }),
    { drag: 1.9, lift: 20 },
  );
  const embers = addSparks(
    root,
    dawn,
    Array.from({ length: 84 }, () => {
      const a = r(0, TAU);
      const d = r(20, R * 0.95);
      return {
        from: [Math.cos(a) * d, r(0, 14), Math.sin(a) * d],
        vel: [Math.cos(a) * r(20, 170), r(110, 430), Math.sin(a) * r(20, 170)],
        delay: HIT + (d / R) * 0.22 + r(0, 0.3),
        life: r(0.6, 1.25),
        size: r(4, 11),
      } satisfies Spark;
    }),
    { drag: 2.3, lift: 40 },
  );
  const gone = slowed(AFTERGLOW.sec);
  const floorLight = { color: new THREE.Color(1, 0.62, 0.3), radius: R, power: 0 };

  return {
    root,
    duration: HIT + AFTERGLOW.sec,
    floorLight,
    update(real) {
      const after = real < HIT ? real - HIT : slowed(real - HIT);
      const t = HIT + after;
      const leave = ratio(after, gone - 0.75, gone - 0.05);
      const up = ratio(t, RISE, FULL);
      // slow all the way, only softened at both ends
      const climb = up * 0.55 + THREE.MathUtils.smoothstep(up, 0, 1) * 0.45;
      let beat = 0;
      for (let i = 0; i < BEATS; i++) beat = Math.max(beat, flash(t, sunriseBeatAt(i), 0.07, 0.4));
      // the light holds its breath before the blow
      const held = THREE.MathUtils.smoothstep(t, FULL, HIT - 0.12) * (after < 0 ? 1 : 0);

      floorLight.power = 0.55 * climb * (1 - 0.4 * held) * (1 - leave) + 0.5 * flash(t, HIT + 0.02, 0.03, 0.8);

      set(dark, { uTime: t, uNight: 1, uFill: easeOut(ratio(t, 0, 0.5)), uRing: t < RISE ? 0 : 0.86, uRingWidth: 0.008 + 0.012 * climb, uOpacity: 1 - ratio(after, 0, 0.3) });
      set(day, {
        uTime: t,
        // the day pushes the night outward as the sun climbs
        uNight: after < 0 ? 0.9 - 0.5 * climb + 0.12 * held : 0.4 * (1 - easeOut(ratio(after, 0, 0.35))),
        uFill: after < 0 ? 0.62 * climb * (1 - 0.35 * held) : 0.8,
        uRing: after >= 0 ? easeOut(ratio(after, 0, 0.36)) * 0.9 : 0,
        uRingWidth: 0.001 + 0.05 * (1 - ratio(after, 0.36, 0.9)),
        uOpacity: t < RISE ? 0 : 1 - leave,
      });
      // The floor hides what has not come up yet.
      sun.position.y = THREE.MathUtils.lerp(-SUN_RADIUS * 1.02, SUN_TOP, climb) + 14 * ratio(after, 0, 1);
      sun.scale.setScalar(1 + 0.035 * beat - 0.05 * held + 0.12 * flash(t, HIT + 0.03, 0.05, 0.5));
      set(sun, {
        uTime: real * 0.8,
        uHeat: (after < 0 ? 0.25 + 0.6 * climb + 0.3 * beat - 0.55 * held : 0.55) + flash(t, HIT + 0.03, 0.05, 0.7) * 0.9,
        uGone: ratio(after, 0.55, 1.34),
        uOpacity: ratio(t, RISE, RISE + 0.1) * (1 - ratio(after, 1.28, 1.36)),
      });
      set(skyline, { uTime: t, uRise: 0.05 + 0.34 * climb + (after < 0 ? 0 : 0.6 * pop(ratio(after - 0.2, 0, 0.16))), uErode: ratio(after, 0.4, 1.15), uOpacity: t < RISE ? 0 : 1 - ratio(after, 0.95, 1.25) });
      for (const [m, late, reach] of [
        [wave, 0, 1],
        [inner, 0.09, 0.66],
      ] as const) {
        const own = after - late;
        const size = Math.max(0.01, (easeOut(ratio(own, 0, 0.38), 2.4) * R * reach) / 100);
        m.scale.set(size, 1, size);
        set(m, { uTime: t, uRise: pop(ratio(own, 0, 0.1)), uErode: ratio(own, 0.2, 0.62), uOpacity: own < 0 ? 0 : 1 - ratio(own, 0.44, 0.66) });
      }
      playCut(cut, t - (HIT - 0.12), 0.2, 0.72);
      set(firstRay, { uOpacity: 0.75 * flash(t, RISE + 0.16, 0.2, 1.1) });
      set(glint, { uOpacity: 0.25 * held + flash(t, HIT + 0.02, 0.03, 0.42) });
      set(gather, { uTime: t });
      set(hush, { uTime: t });
      set(drift, { uTime: t });
      set(embers, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 게이지 단계 도달

function stageReached(variant: number | undefined): VfxEffect {
  const { palette } = stage(variant);
  const root = new THREE.Group();
  const pool = addPool(root, 78, palette);
  const wall = addWall(root, arcWallGeometry({ radius: 40, from: 0, to: TAU, height: 92, flare: 8 }), palette, { rays: 15, seed: 6 });
  const r = scatter(90 + (variant ?? 0));
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: 14 }, () => {
      const a = r(0, TAU);
      return { from: [Math.cos(a) * 38, r(0, 20), Math.sin(a) * 38], vel: [Math.cos(a) * 20, r(120, 260), Math.sin(a) * 20], delay: r(0, 0.14), life: r(0.35, 0.7), size: r(4, 7) } satisfies Spark;
    }),
    { drag: 2.6, lift: 40 },
  );
  return {
    root,
    duration: 0.85,
    update(t) {
      set(pool, { uTime: t, uRing: 0.3 + easeOut(ratio(t, 0, 0.35)) * 0.6, uRingWidth: 0.05, uFill: flash(t, 0.04, 0.04, 0.5) * 0.6, uOpacity: 1 - ratio(t, 0.2, 0.5) });
      set(wall, { uTime: t, uRise: easeOut(ratio(t, 0, 0.2)), uErode: ratio(t, 0.14, 0.6), uOpacity: 0.85 * (1 - ratio(t, 0.45, 0.62)) });
      set(sparks, { uTime: t });
    },
  };
}

/** Builds a 기사 effect, or returns null for events handled by other modules. `wall`: where the room ends behind it (px, negative). */
export function createKnightEffect(ev: SkillVfxEvent, wall: number): VfxEffect | null {
  if (ev.kind === 'impact') return ev.vfxId === 'knight_stage' ? stageReached(ev.variant) : null;
  if (ev.kind !== 'cast') return null;
  switch (ev.vfxId) {
    case 'knight_slash':
      return comboSlash(ev);
    case 'knight_first_light':
      return firstLight(ev);
    case 'knight_parry':
      return parryStance(ev);
    case 'knight_parry_hit':
      return parryHit(ev);
    case 'knight_slide':
      return slideSkid(ev, stage(ev.variant).palette, KNIGHT_SLIDE_SEC * 0.7, (t) => easeOut(ratio(t, 0, KNIGHT_SLIDE_SEC), 2.2));
    case 'knight_horizon':
      return horizon(ev, wall);
    case 'knight_sunrise':
      return sunrise(ev);
    default:
      return null;
  }
}
