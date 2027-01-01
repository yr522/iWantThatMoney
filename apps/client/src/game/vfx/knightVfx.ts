import * as THREE from 'three';
import { FIRST_LIGHT_HIT_SEC, HORIZON_BURST_SEC, HORIZON_CUT_SEC, KNIGHT_PARRY_WINDOW_SEC, KNIGHT_SLIDE_SEC, SUNRISE_STRIKE_SEC } from '../knight/knightSkills';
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

/** A level line is cut into the floor ahead; a moment later light stands up out of it. */
function horizon(ev: CastEvent): VfxEffect {
  const { index, palette } = stage(ev.variant);
  const dawn = index === 2;
  const root = begin(ev);
  const length = ev.hitbox.rangeX;
  const height = dawn ? 176 : 104;
  const burstAt = dawn ? HORIZON_BURST_SEC : HORIZON_CUT_SEC;
  const end = dawn ? 1.25 : 0.8;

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
  const glint = addGlint(root, dawn ? 460 : 250, palette, 50);
  const pool = addPool(root, dawn ? 230 : 130, palette);
  pool.position.x = length * 0.5;
  pool.scale.x = (length * 0.58) / (dawn ? 230 : 130);
  const r = scatter(55 + index);
  const count = dawn ? 54 : 22;
  const sparks = addSparks(
    root,
    palette,
    Array.from({ length: count }, (_, i) => {
      const u = i / count;
      return {
        from: [24 + (length - 30) * u, r(2, 20), r(-14, 14) * (dawn ? 1.6 : 1)],
        vel: [r(-20, 90), r(120, dawn ? 460 : 280), r(-90, 90) * (dawn ? 1.4 : 0.7)],
        delay: burstAt + u * 0.09 + r(0, dawn ? 0.22 : 0.08),
        life: r(0.4, dawn ? 0.95 : 0.6),
        size: r(4, dawn ? 11 : 8),
      } satisfies Spark;
    }),
    { drag: 2.8, lift: dawn ? 50 : 20 },
  );
  return {
    root,
    duration: end + 0.15,
    update(t) {
      playCut(swing, t, HORIZON_CUT_SEC, 0.36);
      const head = easeOut(ratio(t, 0.04, 0.04 + 0.12), 2);
      const after = t - burstAt;
      const wear = ratio(t, end - 0.4, end + 0.1);
      const glow = after < 0 ? 0.55 : Math.max(0.0, 1 - ratio(after, 0.12, end - burstAt));
      set(split, { uHead: head * 1.02, uGlow: glow, uOpacity: 1 - wear });
      for (const { m, late, tall } of walls) {
        const own = after - late;
        // before the burst only the line itself shows
        const rise = own < 0 ? 0.03 : 0.03 + tall * pop(ratio(own, 0, 0.13));
        set(m, { uTime: t, uHead: head * 1.02, uRise: rise, uErode: ratio(own, 0.16, end - burstAt - 0.1), uOpacity: (own < 0 && late > 0 ? 0 : 1) * (1 - ratio(own, end - burstAt - 0.25, end - burstAt)) });
      }
      glint.position.set(dawn && after < 0 ? length * head : length * 0.42, dawn && after >= 0 ? 40 : 12, 0);
      set(glint, { uOpacity: after < 0 ? 0.6 * head : flash(after, 0.02, 0.02, dawn ? 0.34 : 0.2) });
      set(pool, { uTime: t, uFill: flash(after, 0.03, 0.03, end - burstAt) * (dawn ? 0.75 : 0.55), uOpacity: 1 });
      set(sparks, { uTime: t });
    },
  };
}

// ------------------------------------------------------------------------------------------ 해돋이

/** Three acts: night closes in, the sun climbs out of the floor behind the knight, and its light sweeps the ground. */
function sunrise(ev: CastEvent): VfxEffect {
  const night = DAWN_PALETTES[1];
  const dawn = DAWN_PALETTES[2];
  const root = begin(ev);
  const R = ev.hitbox.rangeX;
  const HIT = SUNRISE_STRIKE_SEC;
  const RISE = 0.36;
  const END = 2.5;

  const dark = addPool(root, R * 1.12, night, 0);
  const day = addPool(root, R * 1.12, dawn, 1);
  const sun = addSun(root, 520, dawn, 64);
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

  const r = scatter(77);
  const gather = addSparks(
    root,
    night,
    Array.from({ length: 30 }, () => {
      const a = r(0, TAU);
      const d = r(120, R);
      const k = 3.4 * 0.72;
      return {
        from: [Math.cos(a) * d, r(10, 130), Math.sin(a) * d],
        vel: [-Math.cos(a) * d * k, r(-20, 40), -Math.sin(a) * d * k],
        delay: r(0.02, 0.36),
        life: r(0.4, 0.62),
        size: r(4, 8),
      } satisfies Spark;
    }),
    { drag: 3.2, stretch: 0.02 },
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

  return {
    root,
    duration: END,
    update(t) {
      const dusk = easeOut(ratio(t, 0, 0.32));
      const after = t - HIT;
      const leave = ratio(t, END - 0.75, END - 0.05);
      set(dark, { uTime: t, uNight: 1, uFill: dusk, uRing: t < RISE ? 0 : 0.86, uRingWidth: 0.008 + 0.012 * ratio(t, RISE, HIT), uOpacity: 1 - ratio(after, 0, 0.3) });
      set(day, {
        uTime: t,
        uNight: after < 0 ? 0.55 : 0.55 * (1 - easeOut(ratio(after, 0, 0.35))),
        uFill: after < 0 ? 0.4 * ratio(t, RISE + 0.1, HIT) : 0.8,
        uRing: after < 0 ? 0 : easeOut(ratio(after, 0, 0.36)) * 0.9,
        uRingWidth: 0.001 + 0.05 * (1 - ratio(after, 0.36, 0.9)),
        uOpacity: t < RISE ? 0 : 1 - leave,
      });
      // The floor hides what has not come up yet.
      const climb = easeOut(ratio(t, RISE, HIT + 0.05), 2.4);
      sun.position.y = -136 + 208 * climb + 14 * ratio(after, 0, 1);
      sun.scale.setScalar(1 + 0.1 * flash(t, HIT + 0.03, 0.05, 0.4));
      set(sun, { uTime: t, uHeat: ratio(t, RISE, HIT) * 0.7 + flash(t, HIT + 0.03, 0.08, 0.7) * 0.6, uOpacity: ratio(t, RISE, RISE + 0.08) * (1 - ratio(after, 0.62, 1.2)) });
      set(skyline, { uTime: t, uRise: 0.05 + 0.3 * ratio(t, RISE, HIT) + (after < 0 ? 0 : 0.65 * pop(ratio(after - 0.2, 0, 0.16))), uErode: ratio(after, 0.4, 1.1), uOpacity: t < RISE ? 0 : 1 - ratio(after, 0.9, 1.15) });
      for (const [m, late, reach] of [
        [wave, 0, 1],
        [inner, 0.09, 0.66],
      ] as const) {
        const u = ratio(after - late, 0, 0.38);
        const size = Math.max(0.01, (easeOut(u, 2.4) * R * reach) / 100);
        m.scale.set(size, 1, size);
        set(m, { uTime: t, uRise: pop(ratio(after - late, 0, 0.1)), uErode: ratio(after - late, 0.2, 0.52), uOpacity: after < late ? 0 : 1 - ratio(after - late, 0.4, 0.54) });
      }
      playCut(cut, t - (HIT - 0.12), 0.2, 0.62);
      set(glint, { uOpacity: 0.35 * flash(t, RISE + 0.04, 0.05, 0.3) + flash(t, HIT + 0.02, 0.03, 0.42) });
      set(gather, { uTime: t });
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

/** Builds a 기사 effect, or returns null for events handled by other modules. */
export function createKnightEffect(ev: SkillVfxEvent): VfxEffect | null {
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
      return horizon(ev);
    case 'knight_sunrise':
      return sunrise(ev);
    default:
      return null;
  }
}
