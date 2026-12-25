import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 큐피드 (Cupid) procedural skill effects for SolarisVFX (2D overlay & 3D PerspectiveCamera).
 *
 * Palette from concept art: crimson / rose / coral / pink / blush / pastel gold / white / dark rose ink.
 * 1st-job restrained scale: continuous flowing silk ribbons wrapping invisible 3D shells (cylinder,
 * tapered cone, hourglass, lance tube, sphere), floating hearts (♥), twinkling 4-point sparkles (✦),
 * soft feathers and flat ballet floor rings.
 *
 * In 3D (`ctx.is3D`), ground rings/disks lie flat on the XZ floor (`rotation.x = -Math.PI / 2`, `y = 2`),
 * while ribbons, arrows, feathers, hearts and sparkles occupy true 3D Z depth (`× 1.35`) so the back half
 * of every helical ribbon naturally occludes behind Cupid and dummies via SolarisVfx3D's depth prepass.
 */
export const CUPID_COLORS = {
  ink: 0x2a0a14,
  crimson: 0xe11d48,
  rose: 0xf43f5e,
  coral: 0xfb7185,
  pink: 0xf9a8d4,
  blush: 0xfce7f3,
  gold: 0xf3c98b,
  white: 0xfff8fa,
} as const;

const C = CUPID_COLORS;
const TAU = Math.PI * 2;
const Z_STRETCH = 1.35;
const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const easeInOut = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
const fadeOut = (t: number, start: number, end: number) => 1 - clamp((t - start) / Math.max(1e-4, end - start), 0, 1);

function rng(seed: number) {
  let s = (Math.floor(seed * 7919) ^ 0x9e3779b9) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function basic(color: number, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, opacity = 1, order = 0) {
  const m = new THREE.Mesh(geo, basic(color, opacity));
  m.renderOrder = order;
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function setMatOpacity(obj: THREE.Mesh, op: number) {
  (obj.material as THREE.MeshBasicMaterial).opacity = clamp(op, 0, 1);
}

/** Small crisp heart pointing right (+X) or up (+Y). */
function heartGeo(size: number, pointRight = false) {
  const s = new THREE.Shape();
  const h = size;
  if (pointRight) {
    s.moveTo(h * 0.65, 0);
    s.bezierCurveTo(h * 0.1, h * 0.62, -h * 0.55, h * 0.55, -h * 0.3, 0);
    s.bezierCurveTo(-h * 0.55, -h * 0.55, h * 0.1, -h * 0.62, h * 0.65, 0);
  } else {
    s.moveTo(0, -h * 0.55);
    s.bezierCurveTo(h * 0.62, -h * 0.05, h * 0.55, h * 0.55, 0, h * 0.25);
    s.bezierCurveTo(-h * 0.55, h * 0.55, -h * 0.62, -h * 0.05, 0, -h * 0.55);
  }
  return new THREE.ShapeGeometry(s, 8);
}

/** Crisp 4-point twinkling star sparkle (✦). */
function sparkleGeo(size: number) {
  const s = new THREE.Shape();
  const r = size;
  const k = size * 0.24;
  s.moveTo(0, r);
  s.quadraticCurveTo(k * 0.6, k * 0.6, r * 0.92, 0);
  s.quadraticCurveTo(k * 0.6, -k * 0.6, 0, -r);
  s.quadraticCurveTo(-k * 0.6, -k * 0.6, -r * 0.92, 0);
  s.quadraticCurveTo(-k * 0.6, k * 0.6, 0, r);
  return new THREE.ShapeGeometry(s, 4);
}

/** Soft feather blade pointing +Y. */
function featherGeo(len: number, wid: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wid, len * 0.45, 0, len);
  s.quadraticCurveTo(-wid * 0.65, len * 0.5, 0, 0);
  return new THREE.ShapeGeometry(s, 6);
}

/** Taper profile: silky narrow ends, fuller center. */
const silkTaper = (u: number, maxW: number) => maxW * Math.sin(clamp(u, 0, 1) * Math.PI) ** 0.55;

type Vec3 = [number, number, number];

interface RibbonStrip {
  mesh: THREE.Mesh;
  /** Recomputes ribbon strip vertices in-place along `curve(u)` (`u` in [0, 1]). */
  setCurve(curve: (u: number) => Vec3, halfWidth: (u: number) => number, sideDir?: (u: number) => Vec3): void;
  setOpacity(op: number): void;
}

/**
 * Dynamic continuous triangle-strip silk ribbon (zero per-frame geometry allocations).
 * `sideDir(u)` sets the ribbon surface's width axis (e.g. cylinder tangent/up so it hugs a 3D shell).
 */
function buildRibbonStrip(parent: THREE.Object3D, segs: number, color: number, opacity = 0.92, order = 3): RibbonStrip {
  const count = segs + 1;
  const positions = new Float32Array(count * 2 * 3);
  const indices: number[] = [];
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(positions, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  geo.setIndex(indices);

  const m = mesh(parent, geo, color, opacity, order);

  const setCurve = (
    curve: (u: number) => Vec3,
    halfWidth: (u: number) => number,
    sideDir?: (u: number) => Vec3,
  ) => {
    for (let i = 0; i < count; i++) {
      const u = i / segs;
      const [px, py, pz] = curve(u);
      const hw = halfWidth(u);
      let sx = 0;
      let sy = 1;
      let sz = 0;
      if (sideDir) {
        [sx, sy, sz] = sideDir(u);
        const len = Math.hypot(sx, sy, sz) || 1;
        sx /= len;
        sy /= len;
        sz /= len;
      }
      const idx = i * 6;
      positions[idx] = px - sx * hw;
      positions[idx + 1] = py - sy * hw;
      positions[idx + 2] = pz - sz * hw;
      positions[idx + 3] = px + sx * hw;
      positions[idx + 4] = py + sy * hw;
      positions[idx + 5] = pz + sz * hw;
    }
    attr.needsUpdate = true;
  };

  return {
    mesh: m,
    setCurve,
    setOpacity: (op) => setMatOpacity(m, op),
  };
}

/** Flat floor ring helper for both 2D squash and 3D XZ ground plane. */
function floorRing(
  parent: THREE.Object3D,
  inner: number,
  outer: number,
  color: number,
  opacity: number,
  is3D: boolean,
  order = -2,
) {
  const m = mesh(parent, new THREE.RingGeometry(inner, outer, 36), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 2;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

/** Flat floor disk helper. */
function floorDisk(parent: THREE.Object3D, r: number, color: number, opacity: number, is3D: boolean, order = -3) {
  const m = mesh(parent, new THREE.CircleGeometry(r, 32), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 1.5;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

interface FloatingAccent {
  m: THREE.Mesh;
  x0: number;
  y0: number;
  z0: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  freq: number;
  baseScale: number;
  isSparkle: boolean;
}

function makeSparkleCluster(
  parent: THREE.Object3D,
  count: number,
  seed: number,
  is3D: boolean,
  place: (i: number, rand: () => number) => {
    x: number;
    y: number;
    z: number;
    vx?: number;
    vy?: number;
    vz?: number;
    size?: number;
    color?: number;
    isHeart?: boolean;
  },
): FloatingAccent[] {
  const rand = rng(seed);
  const items: FloatingAccent[] = [];
  for (let i = 0; i < count; i++) {
    const p = place(i, rand);
    const isSparkle = !p.isHeart;
    const size = p.size ?? (isSparkle ? 8 + rand() * 5 : 9 + rand() * 5);
    const color = p.color ?? (isSparkle ? (i % 2 === 0 ? C.white : C.gold) : i % 2 === 0 ? C.rose : C.pink);
    const m = mesh(parent, isSparkle ? sparkleGeo(size) : heartGeo(size), color, 0.95, 5);
    m.position.set(p.x, p.y, is3D ? p.z : 0);
    items.push({
      m,
      x0: p.x,
      y0: p.y,
      z0: is3D ? p.z : 0,
      vx: p.vx ?? 0,
      vy: p.vy ?? 24 + rand() * 28,
      vz: is3D ? p.vz ?? 0 : 0,
      phase: rand() * TAU,
      freq: 6 + rand() * 6,
      baseScale: 0.9 + rand() * 0.35,
      isSparkle,
    });
  }
  return items;
}

function updateAccents(items: FloatingAccent[], t: number, lifeRatio: number, fade: number) {
  for (const a of items) {
    a.m.position.set(
      a.x0 + a.vx * lifeRatio + Math.sin(t * 2.5 + a.phase) * 5,
      a.y0 + a.vy * lifeRatio,
      a.z0 + a.vz * lifeRatio,
    );
    const twinkle = a.isSparkle
      ? 0.45 + 0.85 * Math.abs(Math.sin(t * a.freq + a.phase))
      : 0.78 + 0.28 * Math.sin(t * 5 + a.phase);
    a.m.scale.setScalar(a.baseScale * twinkle);
    if (!a.isSparkle) a.m.rotation.z = Math.sin(t * 3.2 + a.phase) * 0.25;
    setMatOpacity(a.m, (a.isSparkle ? 0.98 : 0.92) * fade);
  }
}

// ------------------------------------------------------------------ projectile: 하트 연사 / 붉은 매듭 화살

function heartArrow(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const isKnot = ev.vfxId === 'cupid_red_knot';

  const shaftLen = isKnot ? 58 : 38;
  const arrowGroup = new THREE.Group();
  root.add(arrowGroup);

  const shaft = mesh(arrowGroup, new THREE.PlaneGeometry(shaftLen, isKnot ? 6.5 : 4.5), isKnot ? C.crimson : C.gold, 0.96, 2);
  shaft.position.x = -shaftLen * 0.45;
  const glow = mesh(arrowGroup, new THREE.PlaneGeometry(shaftLen + 18, isKnot ? 18 : 11), isKnot ? C.rose : C.pink, 0.48, 1);
  glow.position.x = -shaftLen * 0.5;

  const head = mesh(arrowGroup, heartGeo(isKnot ? 22 : 15, true), isKnot ? C.crimson : C.rose, 1, 3);
  head.position.x = 7;
  const core = mesh(arrowGroup, heartGeo(isKnot ? 12 : 8, true), C.white, 0.95, 4);
  core.position.x = 8;

  const f1 = mesh(arrowGroup, featherGeo(15, 5.5), C.blush, 0.92, 2);
  f1.position.set(-shaftLen + 10, 2, 0);
  f1.rotation.z = Math.PI * 0.62;
  const f2 = mesh(arrowGroup, featherGeo(15, 5.5), C.pink, 0.92, 2);
  f2.position.set(-shaftLen + 10, -2, 0);
  f2.rotation.z = Math.PI * 0.38;

  // Long continuous silk ribbons trailing gracefully behind the arrow
  const tailLen = isKnot ? 165 : 82;
  const mainTail = buildRibbonStrip(root, isKnot ? 30 : 18, isKnot ? C.crimson : C.pink, 0.9, 2);
  const goldTail = buildRibbonStrip(root, isKnot ? 24 : 14, isKnot ? C.gold : C.blush, 0.85, 3);

  const accents = makeSparkleCluster(root, isKnot ? 10 : 6, ev.x + ev.y, is3D, (i, rand) => ({
    x: -i * (isKnot ? 16 : 12),
    y: (rand() - 0.5) * (isKnot ? 28 : 18),
    z: (rand() - 0.5) * (isKnot ? 24 : 12),
    vy: 14 + rand() * 20,
    size: i % 3 === 0 ? 10 : 7.5,
    isHeart: i % 3 === 0,
    color: i % 3 === 0 ? C.rose : i % 2 === 0 ? C.white : C.gold,
  }));

  const speed = Math.abs(ev.vx);
  const startX = ev.x;
  const flightDur = Math.max(0.14, ev.life);
  const totalDur = flightDur + 0.34;

  return {
    root,
    duration: totalDur,
    update(t) {
      const traveled = Math.min(flightDur, t) * speed;
      const headX = traveled;
      arrowGroup.position.x = headX;
      const arrowOp = fadeOut(t, flightDur - 0.04, flightDur + 0.14);
      setMatOpacity(shaft, 0.96 * arrowOp);
      setMatOpacity(glow, 0.48 * arrowOp);
      setMatOpacity(head, arrowOp);
      setMatOpacity(core, 0.95 * arrowOp);
      setMatOpacity(f1, 0.92 * arrowOp);
      setMatOpacity(f2, 0.92 * arrowOp);

      const tailOp = fadeOut(t, flightDur - 0.02, totalDur);
      const waveAmp = isKnot ? 13 : 7;
      mainTail.setCurve(
        (u) => {
          const back = u * tailLen;
          const x = headX - 10 - back;
          const a = t * 11 - u * 5.2;
          return [
            x,
            Math.sin(a) * waveAmp * (0.25 + u * 0.85),
            is3D ? Math.cos(a) * waveAmp * 0.9 * (0.2 + u * 0.9) : 0,
          ];
        },
        (u) => silkTaper(u, isKnot ? 7.5 : 4.2) * (0.35 + (1 - u) * 0.65),
        (u) => {
          const a = t * 11 - u * 5.2;
          return [0, Math.cos(a), is3D ? -Math.sin(a) : 0];
        },
      );
      mainTail.setOpacity(0.9 * tailOp);

      goldTail.setCurve(
        (u) => {
          const back = u * tailLen * 0.82;
          const x = headX - 6 - back;
          const a = t * 13 - u * 6.0 + Math.PI * 0.85;
          return [
            x,
            Math.sin(a) * (waveAmp * 0.8) * (0.2 + u * 0.9),
            is3D ? Math.cos(a) * (waveAmp * 0.75) * (0.2 + u * 0.9) : 0,
          ];
        },
        (u) => silkTaper(u, isKnot ? 3.8 : 2.5),
        () => [0, 1, 0],
      );
      goldTail.setOpacity(0.84 * tailOp);

      // Accents trail behind the moving arrowhead
      root.position.x = startX;
      for (let i = 0; i < accents.length; i++) {
        const ac = accents[i];
        const frac = i / Math.max(1, accents.length);
        const ax = Math.max(0, headX - frac * tailLen * 0.85);
        ac.x0 = ax;
      }
      updateAccents(accents, t, clamp(t / totalDur, 0, 1), tailOp);
    },
  };
}

// ------------------------------------------------------------------ impact

function cupidImpact(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 44 : -ev.y + 44, 0);
  const is3D = !!ctx.is3D;
  const isKnot = ev.vfxId === 'cupid_red_knot';

  const ring = mesh(root, new THREE.RingGeometry(10, isKnot ? 18 : 13, 24), isKnot ? C.crimson : C.pink, 0.95, 2);
  const heart = mesh(root, heartGeo(isKnot ? 26 : 19), isKnot ? C.rose : C.coral, 0.95, 4);
  const coreHeart = mesh(root, heartGeo(isKnot ? 14 : 10), C.white, 0.92, 5);

  // Two short curling silk flicks
  const flicks = [0, 1].map((i) =>
    buildRibbonStrip(root, 16, i === 0 ? (isKnot ? C.crimson : C.rose) : C.gold, 0.9, 3),
  );

  const accents = makeSparkleCluster(root, isKnot ? 12 : 8, ev.x * 1.3 + ev.y * 2.1, is3D, (i, rand) => {
    const a = (i / (isKnot ? 12 : 8)) * TAU + rand() * 0.35;
    const speed = isKnot ? 65 + rand() * 45 : 48 + rand() * 35;
    return {
      x: Math.cos(a) * 10,
      y: Math.sin(a) * 10,
      z: Math.sin(a * 2) * 14,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed + 22,
      vz: Math.cos(a * 1.5) * 45,
      size: i % 3 === 0 ? 11 : 8,
      isHeart: i % 3 === 0,
      color: i % 3 === 0 ? (isKnot ? C.crimson : C.pink) : i % 2 === 0 ? C.white : C.gold,
    };
  });

  const dur = 0.62;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.2, dur);
      ring.scale.setScalar(0.5 + ease(p) * (isKnot ? 2.6 : 1.9));
      setMatOpacity(ring, op * 0.92);
      heart.scale.setScalar(0.65 + ease(p) * 1.25);
      coreHeart.scale.setScalar(0.55 + ease(p) * 0.95);
      setMatOpacity(heart, op);
      setMatOpacity(coreHeart, fadeOut(t, 0.14, 0.48));

      flicks.forEach((rb, i) => {
        const side = i === 0 ? 1 : -1;
        rb.setCurve(
          (u) => {
            const a = u * Math.PI * 1.35 + p * 3.8 + (i === 1 ? Math.PI : 0);
            const r = (14 + ease(p) * (isKnot ? 48 : 34)) * (0.4 + u * 0.65);
            return [Math.cos(a) * r, Math.sin(a) * r * 0.85 + side * u * 10, is3D ? Math.sin(a * 1.2) * r * 0.85 : 0];
          },
          (u) => silkTaper(u, isKnot ? 5.5 : 4),
          () => [0, 1, 0],
        );
        rb.setOpacity(0.9 * op);
      });

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ C: 심장 관통: 매듭 절단

function heartPierce(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const reach = ev.hitbox.rangeX;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 95 : ev.hitbox.halfZ;
  const spanZ = is3D ? halfZ * Z_STRETCH : halfZ;
  const beat = Math.max(0.12, ev.intervalSec);
  const centerY = 48;

  // Flat XZ gold/crimson ballet crest ring beneath Cupid
  const crest = floorRing(root, 44, 58, C.gold, 0.92, is3D, -1);
  const crestInner = floorRing(root, 26, 33, C.pink, 0.85, is3D, -1);
  const floorLane = mesh(root, new THREE.PlaneGeometry(reach, spanZ * 1.65), C.crimson, 0.14, -3);
  floorLane.position.x = reach / 2;
  if (is3D) {
    floorLane.rotation.x = -Math.PI / 2;
    floorLane.position.y = 2;
  }

  // Translucent 3D horizontal lance tube (subtle geometric shell guiding the helical ribbons)
  let tubeVeil: THREE.Mesh | null = null;
  if (is3D) {
    const cylGeo = new THREE.CylinderGeometry(36, 52, reach, 24, 1, true);
    cylGeo.rotateZ(-Math.PI / 2);
    tubeVeil = mesh(root, cylGeo, C.pink, 0.08, 0);
    tubeVeil.position.set(reach / 2, centerY, 0);
  }

  // Core high-speed piercing beam
  const beamCore = mesh(root, new THREE.PlaneGeometry(reach + 40, 10), C.white, 0.96, 4);
  beamCore.position.set(reach / 2, centerY, 0);
  const beamGlow = mesh(root, new THREE.PlaneGeometry(reach + 40, 30), C.rose, 0.42, 2);
  beamGlow.position.set(reach / 2, centerY, 0);

  // Twin continuous helical silk ribbons spiraling around the invisible horizontal 3D cylinder
  const helixA = buildRibbonStrip(root, 44, C.crimson, 0.94, 3);
  const helixB = buildRibbonStrip(root, 44, C.gold, 0.92, 3);
  const helixC = buildRibbonStrip(root, 38, C.pink, 0.88, 3);

  // Large flying heart crest down the lane
  const bigHeart = mesh(root, heartGeo(50, true), C.rose, 0.96, 4);
  bigHeart.position.set(48, centerY, 0);
  const bigHeartCore = mesh(root, heartGeo(28, true), C.blush, 0.95, 5);
  bigHeartCore.position.set(48, centerY, 0);

  // Ground rings along the lane
  const hitRings = [0.35, 0.65, 0.9].map((ratio) => {
    const r = floorRing(root, 20, 30, ratio > 0.6 ? C.gold : C.rose, 0.88, is3D, -1);
    r.position.x = reach * ratio;
    return r;
  });

  // Floating hearts & twinkling sparkles lingering along the piercing path
  const accents = makeSparkleCluster(root, 18, ev.x + 17, is3D, (i, rand) => ({
    x: 24 + (i / 18) * (reach - 36) + (rand() - 0.5) * 20,
    y: centerY + (rand() - 0.5) * 58,
    z: (rand() - 0.5) * spanZ * 0.95,
    vy: 18 + rand() * 34,
    size: i % 3 === 0 ? 12 + rand() * 5 : 9 + rand() * 5,
    isHeart: i % 3 === 0,
    color: i % 3 === 0 ? (i % 6 === 0 ? C.crimson : C.pink) : i % 2 === 0 ? C.white : C.gold,
  }));

  const dur = 1.25;
  return {
    root,
    duration: dur,
    update(t) {
      const pExtend = ease(clamp(t / 0.24, 0, 1));
      const snap = easeInOut(clamp((t - beat * 1.4) / 0.55, 0, 1));
      const op = fadeOut(t, 0.62, dur);

      crest.scale.setScalar(0.55 + ease(clamp(t / 0.55, 0, 1)) * 1.85);
      crestInner.scale.setScalar(0.45 + ease(clamp(t / 0.45, 0, 1)) * 1.45);
      setMatOpacity(crest, 0.9 * op);
      setMatOpacity(crestInner, 0.82 * op);
      setMatOpacity(floorLane, 0.15 * op);
      if (tubeVeil) {
        tubeVeil.scale.set(pExtend, 1 + snap * 0.35, 1 + snap * 0.35);
        setMatOpacity(tubeVeil, 0.085 * op);
      }

      beamCore.scale.set(pExtend, 0.75 + (1 - snap) * 0.6, 1);
      beamGlow.scale.set(pExtend, 0.65 + snap * 1.1, 1);
      setMatOpacity(beamCore, 0.96 * fadeOut(t, 0.42, 1.05));
      setMatOpacity(beamGlow, 0.46 * op);

      // Update continuous helical ribbons wrapping the invisible horizontal cylinder
      const drawHelix = (rb: RibbonStrip, turns: number, phase: number, baseR: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const x = 16 + u * (reach - 10) * pExtend;
            const r = (baseR + u * 18) * (1 + snap * 0.65);
            const a = u * TAU * turns + phase - t * 5.2;
            return [x, centerY + Math.sin(a) * r, is3D ? Math.cos(a) * r * Z_STRETCH * 0.85 : 0];
          },
          (u) => silkTaper(u, width) * (1 - snap * 0.25),
          (u) => {
            const a = u * TAU * turns + phase - t * 5.2;
            // Tangent around cylinder axis so ribbon surface wraps cleanly around the tube
            return [0, Math.cos(a), is3D ? -Math.sin(a) : 0];
          },
        );
        rb.setOpacity(alpha * op);
      };
      drawHelix(helixA, 2.3, 0, 30, 8.5, 0.95);
      drawHelix(helixB, 2.3, Math.PI, 32, 6.2, 0.92);
      drawHelix(helixC, 1.8, Math.PI * 0.5, 42, 5.4, 0.82);

      const hx = 42 + ease(clamp(t / 0.38, 0, 1)) * (reach - 76);
      bigHeart.position.x = hx;
      bigHeartCore.position.x = hx;
      const hs = 0.72 + ease(snap) * 0.85;
      bigHeart.scale.setScalar(hs);
      bigHeartCore.scale.setScalar(hs);
      setMatOpacity(bigHeart, 0.96 * fadeOut(t, 0.52, 1.12));
      setMatOpacity(bigHeartCore, 0.95 * fadeOut(t, 0.44, 0.96));

      hitRings.forEach((r, i) => {
        const rp = clamp((t - beat * (0.6 + i * 0.4)) / 0.48, 0, 1);
        r.scale.setScalar(0.35 + ease(rp) * 2.3);
        setMatOpacity(r, rp > 0 ? (1 - rp) * 0.88 : 0);
      });

      updateAccents(accents, t, ease(clamp(t / dur, 0, 1)), op);
    },
  };
}

// ------------------------------------------------------------------ A: 발레 스텝

function balletStep(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const distX = ev.toX - ev.x;

  // Flat XZ ballet floor circle at origin
  const originDisk = floorDisk(root, 48, C.pink, 0.24, is3D, -3);
  const originRing = floorRing(root, 38, 48, C.gold, 0.94, is3D, -2);
  const innerRing = floorRing(root, 20, 26, C.blush, 0.82, is3D, -2);

  // Two long continuous S-curve silk ribbons sweeping gracefully from origin to destination
  const silkA = buildRibbonStrip(root, 34, C.pink, 0.94, 3);
  const silkB = buildRibbonStrip(root, 34, C.gold, 0.9, 3);

  // Swirling feathers
  const rand = rng(ev.x * 0.7 + ev.toX * 1.1);
  const feathers = Array.from({ length: 7 }, (_, i) => {
    const m = mesh(root, featherGeo(17, 6.5), i % 2 === 0 ? C.white : C.pink, 0.92, 3);
    const a = (i / 7) * TAU;
    return {
      m,
      x0: Math.cos(a) * 22,
      z0: is3D ? Math.sin(a) * 28 : 0,
      vy: 38 + rand() * 42,
      sway: 14 + rand() * 16,
      phase: rand() * TAU,
    };
  });

  const accents = makeSparkleCluster(root, 12, ev.x + ev.toX, is3D, (i, r) => ({
    x: distX * (i / 11),
    y: 26 + Math.sin((i / 11) * Math.PI) * 44 + (r() - 0.5) * 16,
    z: (r() - 0.5) * 34,
    vy: 20 + r() * 22,
    size: i % 3 === 0 ? 11 : 8,
    isHeart: i % 3 === 0,
    color: i % 3 === 0 ? C.rose : i % 2 === 0 ? C.white : C.gold,
  }));

  const dur = 0.95;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.42, dur);
      const unfurl = ease(clamp(t / 0.36, 0, 1));

      originDisk.scale.setScalar(0.55 + ease(p) * 1.25);
      originRing.scale.setScalar(0.5 + ease(p) * 1.65);
      innerRing.scale.setScalar(0.4 + ease(p) * 1.35);
      setMatOpacity(originDisk, 0.24 * op);
      setMatOpacity(originRing, 0.92 * op);
      setMatOpacity(innerRing, 0.8 * op);

      const drawArc = (rb: RibbonStrip, phase: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const k = u * unfurl;
            const x = distX * k;
            const arch = Math.sin(k * Math.PI) * 52;
            const twist = k * TAU * 1.1 + phase + t * 4.0;
            return [
              x,
              24 + arch + Math.sin(twist) * 16,
              is3D ? Math.cos(twist) * 26 * Z_STRETCH * 0.8 : 0,
            ];
          },
          (u) => silkTaper(u, width),
          (u) => {
            const twist = u * TAU * 1.1 + phase + t * 4.0;
            return [0, Math.cos(twist), is3D ? -Math.sin(twist) : 0];
          },
        );
        rb.setOpacity(alpha * op);
      };
      drawArc(silkA, 0, 7.2, 0.94);
      drawArc(silkB, Math.PI, 4.8, 0.9);

      for (const f of feathers) {
        f.m.position.set(f.x0 + Math.sin(t * 5.2 + f.phase) * f.sway, 16 + f.vy * ease(p), f.z0);
        f.m.rotation.z = Math.sin(t * 4.5 + f.phase) * 0.65;
        setMatOpacity(f.m, op);
      }

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ B: 리본 휘감기

function ribbonWrap(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const cx = ev.hitbox.rangeX * 0.45;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 95 : ev.hitbox.halfZ;
  const maxR = Math.min(108, halfZ * (is3D ? Z_STRETCH * 0.78 : 1));

  // Flat XZ crimson ballet base ring
  const baseDisk = floorDisk(root, maxR, C.crimson, 0.18, is3D, -3);
  baseDisk.position.x = cx;
  const baseRing = floorRing(root, maxR - 9, maxR, C.rose, 0.92, is3D, -2);
  baseRing.position.x = cx;

  // Translucent 3D tapered cylinder/cone veil showing the invisible wrapping surface
  let veil: THREE.Mesh | null = null;
  if (is3D) {
    const cylGeo = new THREE.CylinderGeometry(maxR * 0.68, maxR * 0.96, 86, 28, 1, true);
    veil = mesh(root, cylGeo, C.pink, 0.09, 0);
    veil.position.set(cx, 45, 0);
  }

  // Three long continuous silk ribbons coiling 1.8 turns around the 3D cylinder/cone surface
  const ribbonA = buildRibbonStrip(root, 40, C.crimson, 0.95, 3);
  const ribbonB = buildRibbonStrip(root, 40, C.pink, 0.92, 3);
  const ribbonC = buildRibbonStrip(root, 36, C.gold, 0.9, 4);

  const accents = makeSparkleCluster(root, 14, ev.x + 53, is3D, (i, rand) => {
    const a = (i / 14) * TAU;
    const rad = maxR * (0.45 + rand() * 0.5);
    return {
      x: cx + Math.cos(a) * rad,
      y: 16 + rand() * 68,
      z: Math.sin(a) * rad,
      vy: 28 + rand() * 26,
      size: i % 3 === 0 ? 12 : 8.5,
      isHeart: i % 3 === 0,
      color: i % 3 === 0 ? C.rose : i % 2 === 0 ? C.white : C.gold,
    };
  });

  const dur = 1.05;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.56, dur);
      const wrapIn = ease(clamp(t / 0.34, 0, 1));
      const squeeze = 1 - easeInOut(clamp((t - 0.14) / 0.45, 0, 1)) * 0.38;
      const rise = ease(clamp((t - 0.58) / 0.47, 0, 1)) * 28;

      baseDisk.scale.setScalar(squeeze + 0.12);
      baseRing.scale.setScalar(squeeze + 0.16);
      setMatOpacity(baseDisk, 0.2 * op);
      setMatOpacity(baseRing, 0.92 * op);
      if (veil) {
        veil.scale.set(squeeze, 0.95 + rise * 0.008, squeeze);
        setMatOpacity(veil, 0.095 * op);
      }

      const drawCoil = (rb: RibbonStrip, phase: number, turns: number, yStart: number, yEnd: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const k = u * wrapIn;
            const y = yStart + (yEnd - yStart) * k + rise;
            const taper = 1 - 0.28 * k;
            const r = maxR * taper * squeeze;
            const a = k * TAU * turns + phase + t * 4.8;
            return [cx + Math.cos(a) * r, y, is3D ? Math.sin(a) * r : 0];
          },
          (u) => silkTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * op);
      };
      drawCoil(ribbonA, 0, 1.85, 10, 86, 8.2, 0.95);
      drawCoil(ribbonB, (TAU * 1) / 3, 1.65, 22, 92, 6.8, 0.92);
      drawCoil(ribbonC, (TAU * 2) / 3, 1.75, 14, 78, 4.6, 0.9);

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ D: 피루엣 사격

function pirouette(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const reach = ev.hitbox.rangeX;
  const beat = Math.max(0.14, ev.intervalSec);
  const hits = Math.max(1, ev.hits);
  const dur = beat * hits + 0.55;

  // Flat XZ spinning ballet floor rings
  const floorOuter = floorRing(root, 44, 56, C.pink, 0.9, is3D, -2);
  const floorInner = floorRing(root, 20, 27, C.gold, 0.92, is3D, -1);

  // Subtle translucent hourglass/cone veil centered on Cupid
  let dressVeil: THREE.Mesh | null = null;
  if (is3D) {
    const skirtGeo = new THREE.CylinderGeometry(28, 62, 68, 28, 1, true);
    dressVeil = mesh(root, skirtGeo, C.blush, 0.085, 0);
    dressVeil.position.y = 38;
  }

  // Three long continuous ballet silk ribbons spiraling around an invisible 3D hourglass shell around Cupid
  const silkA = buildRibbonStrip(root, 40, C.rose, 0.95, 3);
  const silkB = buildRibbonStrip(root, 40, C.pink, 0.92, 3);
  const silkC = buildRibbonStrip(root, 36, C.gold, 0.92, 4);

  // 5 longer-lived heart-arrow tracer ribbons
  const streaks = Array.from({ length: hits }, (_, i) => {
    const line = mesh(root, new THREE.PlaneGeometry(reach, i === hits - 1 ? 11 : 7), i === hits - 1 ? C.crimson : C.pink, 0, 4);
    const py = 40 + ((i % 3) - 1) * 14;
    const pz = is3D ? ((i % 3) - 1) * 26 : 0;
    line.position.set(reach / 2 + 12, py, pz);
    const tip = mesh(root, heartGeo(i === hits - 1 ? 28 : 18, true), i === hits - 1 ? C.gold : C.rose, 0, 5);
    tip.position.set(30, py, pz);
    return { line, tip, fireAt: i * beat + 0.04, isFinal: i === hits - 1 };
  });

  // Orbiting hearts & twinkling sparkles around Cupid
  const accents = makeSparkleCluster(root, 14, ev.x + 101, is3D, (i, rand) => {
    const a = (i / 14) * TAU;
    const rad = 52 + rand() * 18;
    return {
      x: Math.cos(a) * rad,
      y: 22 + (i % 4) * 18,
      z: Math.sin(a) * rad * Z_STRETCH * 0.8,
      vy: 14 + rand() * 18,
      size: i % 3 === 0 ? 11 : 8.5,
      isHeart: i % 3 === 0,
      color: i % 3 === 0 ? C.rose : i % 2 === 0 ? C.white : C.gold,
    };
  });

  return {
    root,
    duration: dur,
    update(t) {
      const endFade = fadeOut(t, dur - 0.36, dur);
      floorOuter.scale.setScalar(0.88 + Math.sin(t * 9.5) * 0.12);
      floorInner.scale.setScalar(0.82 + Math.cos(t * 11.5) * 0.16);
      setMatOpacity(floorOuter, 0.88 * endFade);
      setMatOpacity(floorInner, 0.92 * endFade);
      if (dressVeil) setMatOpacity(dressVeil, 0.085 * endFade);

      const drawHourglass = (rb: RibbonStrip, phase: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const y = 8 + u * 84;
            // Hourglass radius: wide at bottom & top, graceful waist in the middle
            const waist = Math.abs(u - 0.52) * 2;
            const r = 34 + waist ** 1.4 * 34;
            const a = u * TAU * 1.9 + phase + t * 7.2;
            return [Math.cos(a) * r, y, is3D ? Math.sin(a) * r * Z_STRETCH * 0.85 : 0];
          },
          (u) => silkTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * endFade);
      };
      drawHourglass(silkA, 0, 7.6, 0.95);
      drawHourglass(silkB, (TAU * 1) / 3, 6.2, 0.92);
      drawHourglass(silkC, (TAU * 2) / 3, 4.4, 0.92);

      for (const s of streaks) {
        const local = t - s.fireAt;
        const life = s.isFinal ? 0.56 : 0.42;
        if (local < 0 || local > life) {
          setMatOpacity(s.line, 0);
          setMatOpacity(s.tip, 0);
          continue;
        }
        const sp = clamp(local / 0.2, 0, 1);
        const op = 1 - clamp((local - 0.12) / (life - 0.12), 0, 1);
        s.line.scale.set(ease(sp), s.isFinal ? 1.5 : 1, 1);
        s.tip.position.x = 24 + ease(sp) * (reach - 40);
        setMatOpacity(s.line, (s.isFinal ? 0.95 : 0.72) * op);
        setMatOpacity(s.tip, op);
      }

      // Gently orbit hearts & sparkles around Cupid
      for (let i = 0; i < accents.length; i++) {
        const ac = accents[i];
        const baseA = (i / accents.length) * TAU + t * 2.2;
        const rad = 52 + (i % 3) * 14;
        ac.x0 = Math.cos(baseA) * rad;
        ac.z0 = is3D ? Math.sin(baseA) * rad * Z_STRETCH * 0.8 : 0;
      }
      updateAccents(accents, t, clamp(t / dur, 0, 1), endFade);
    },
  };
}

// ------------------------------------------------------------------ bloom: 매듭 절단!

function knotSever(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 48 : -ev.y + 48, 0);
  const is3D = !!ctx.is3D;
  const scale = 0.88 + ev.stacks * 0.2;

  const ring = mesh(root, new THREE.RingGeometry(16, 26, 28), C.crimson, 0.95, 3);
  const goldRing = mesh(root, new THREE.RingGeometry(9, 14, 28), C.gold, 0.95, 4);

  // Two continuous silk ribbons wrapping an invisible 3D sphere, snapping & fluttering outward
  const ribbonA = buildRibbonStrip(root, 28, C.crimson, 0.95, 4);
  const ribbonB = buildRibbonStrip(root, 28, C.gold, 0.92, 4);

  // Rich shower of floating hearts & twinkling sparkles
  const accents = makeSparkleCluster(root, 12 + ev.stacks * 3, ev.x * 1.9 + ev.stacks * 13, is3D, (i, rand) => {
    const count = 12 + ev.stacks * 3;
    const a = (i / count) * TAU + rand() * 0.25;
    const spd = (68 + rand() * 48) * scale;
    return {
      x: Math.cos(a) * 12,
      y: Math.sin(a) * 12,
      z: Math.sin(a * 2) * 16,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd + 20,
      vz: Math.cos(a) * 58 * scale,
      size: i % 2 === 0 ? 11 + ev.stacks * 1.5 : 8.5 + ev.stacks,
      isHeart: i % 2 === 0,
      color: i % 2 === 0 ? (i % 4 === 0 ? C.crimson : C.pink) : i % 3 === 0 ? C.white : C.gold,
    };
  });

  const dur = 0.9;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.36, dur);
      const burst = ease(p);

      ring.scale.setScalar((0.5 + burst * 2.7) * scale);
      goldRing.scale.setScalar((0.4 + burst * 2.0) * scale);
      setMatOpacity(ring, op * 0.95);
      setMatOpacity(goldRing, op * 0.92);

      const drawSplit = (rb: RibbonStrip, sign: number, tilt: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const lat = (u - 0.5) * Math.PI * 0.95;
            const lon = u * TAU * 1.15 + t * 3.8 * sign + (sign > 0 ? 0 : Math.PI);
            const r = (28 + burst * 54) * scale;
            const x = Math.cos(lat) * Math.cos(lon) * r + sign * burst * 24;
            const y = Math.sin(lat) * r * Math.cos(tilt) + burst * 12 * sign;
            const z = is3D ? Math.cos(lat) * Math.sin(lon) * r * Z_STRETCH * 0.85 : 0;
            return [x, y, z];
          },
          (u) => silkTaper(u, 7.2 * scale),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * op);
      };
      drawSplit(ribbonA, 1, 0.35, 0.95);
      drawSplit(ribbonB, -1, -0.45, 0.92);

      updateAccents(accents, t, burst, op);
    },
  };
}

/** Creates a Cupid SolarisVFX effect for `ev`, or null if `ev` belongs to another class. */
export function createCupidEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'projectile':
      if (ev.vfxId === 'cupid_heart_volley' || ev.vfxId === 'cupid_red_knot') return heartArrow(ev, ctx);
      return null;
    case 'impact':
      if (ev.vfxId === 'cupid_heart_volley' || ev.vfxId === 'cupid_red_knot') return cupidImpact(ev, ctx);
      return null;
    case 'cast':
      if (ev.vfxId === 'cupid_heart_pierce') return heartPierce(ev, ctx);
      if (ev.vfxId === 'cupid_ribbon_wrap') return ribbonWrap(ev, ctx);
      if (ev.vfxId === 'cupid_pirouette') return pirouette(ev, ctx);
      return null;
    case 'scatter':
      if (ev.vfxId === 'cupid_ballet_step') return balletStep(ev, ctx);
      return null;
    case 'bloom':
      if (ev.markId === 'red_knot') return knotSever(ev, ctx);
      return null;
    default:
      return null;
  }
}
