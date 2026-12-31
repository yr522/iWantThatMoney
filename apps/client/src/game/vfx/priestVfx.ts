import { descendingCross } from './descendingCross';
import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 봉인 사제 (Exorcist Priest) procedural skill effects for SolarisVFX (2D overlay & 3D PerspectiveCamera).
 *
 * Strictly derived from `docs/temp-class-remake-assets/concept-3-priest.jpg`:
 * - Deep habit black, charcoal, silver-white stole/bandage, desaturated antique bronze-gold,
 *   and ominous dark charcoal-teal spirit smoke/claws (NO bright neon green, NO ribbons, NO X-crosses).
 * - Heavy, reverent motion: crosses accelerate under gravity (`t²`) and impale solidly into the floor
 *   with zero bounce; monumental layered gothic wings unfurl symmetrically in the ultimate.
 */
export const PRIEST_COLORS = {
  pitchBlack: 0x050608,
  ink: 0x0e1015,
  charcoal: 0x1d2028,
  slate: 0x323642,
  silver: 0xcbd2da,
  ivory: 0xe9edf2,
  parchment: 0xd9d2c5,
  goldMuted: 0xb8a174,
  goldPale: 0xdccfae,
  spiritAbyss: 0x0d211d,
  spiritDark: 0x1d4037,
  spirit: 0x346e5d,
  spiritGlow: 0x6fb89e,
} as const;

const C = PRIEST_COLORS;
const TAU = Math.PI * 2;
const Z_STRETCH = 1.35;
const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const easeIn = (t: number) => clamp(t, 0, 1) ** 2.4;
const fadeOut = (t: number, start: number, end: number) => 1 - clamp((t - start) / Math.max(1e-4, end - start), 0, 1);

function rng(seed: number) {
  let s = (Math.floor(seed * 6151) ^ 0x85ebca6b) >>> 0 || 1;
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

function tagOp(m: THREE.Mesh, base: number) {
  m.userData.baseOpacity = base;
  (m.material as THREE.MeshBasicMaterial).opacity = base;
  return m;
}

function setOp(obj: THREE.Object3D, op: number) {
  const v = clamp(op, 0, 1);
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      (child.material as THREE.MeshBasicMaterial).opacity = (child.userData.baseOpacity ?? 1) * v;
    }
  });
}

// ------------------------------------------------------------------ solemn gothic primitives

function octagonRingGeo(inner: number, outer: number) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    const x = Math.cos(a) * outer;
    const y = Math.sin(a) * outer;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  const hole = new THREE.Path();
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    const x = Math.cos(a) * inner;
    const y = Math.sin(a) * inner;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s);
}

function octagonDiskGeo(r: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/**
 * Heavy, slender Gothic Latin cross (origin at BOTTOM TIP so `y = 0` impales directly into the ground!).
 */
function latinCrossGeo(height: number, shaftW: number, armHalfLen: number, armYRatio = 0.68) {
  const hw = shaftW / 2;
  const ah = shaftW * 0.52;
  const ay = height * armYRatio;
  const s = new THREE.Shape();
  // Bottom sharp spike tip
  s.moveTo(0, 0);
  s.lineTo(hw * 0.9, height * 0.08);
  s.lineTo(hw, ay - ah);
  s.lineTo(armHalfLen * 0.92, ay - ah);
  s.lineTo(armHalfLen, ay);
  s.lineTo(armHalfLen * 0.92, ay + ah);
  s.lineTo(hw, ay + ah);
  s.lineTo(hw, height * 0.94);
  s.lineTo(0, height);
  s.lineTo(-hw, height * 0.94);
  s.lineTo(-hw, ay + ah);
  s.lineTo(-armHalfLen * 0.92, ay + ah);
  s.lineTo(-armHalfLen, ay);
  s.lineTo(-armHalfLen * 0.92, ay - ah);
  s.lineTo(-hw, ay - ah);
  s.lineTo(-hw * 0.9, height * 0.08);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Builds a dark-ink-outlined heavy antique bronze-gold Gothic cross (bottom tip at y=0). */
function makeSolemnCross(parent: THREE.Object3D, height: number, scale = 1, order = 4): THREE.Group {
  const g = new THREE.Group();
  const h = height * scale;
  const sw = 12 * scale;
  const arm = 36 * scale;
  const border = tagOp(mesh(g, latinCrossGeo(h + 8 * scale, sw + 7 * scale, arm + 5 * scale), C.ink, 0.96, order), 0.96);
  border.position.set(0, -4 * scale, -0.35);
  const body = tagOp(mesh(g, latinCrossGeo(h, sw, arm), C.goldMuted, 0.98, order + 1), 0.98);
  body.position.z = 0;
  const filigree = tagOp(mesh(g, latinCrossGeo(h * 0.92, sw * 0.36, arm * 0.78), C.goldPale, 0.95, order + 2), 0.95);
  filigree.position.set(0, h * 0.05, 0.25);
  // Subtle silver centerpiece medallion at intersection
  const gem = tagOp(mesh(g, new THREE.OctahedronGeometry(0.1), C.ivory, 0.96, order + 3), 0.96);
  gem.scale.setScalar(0.1);
  const center = tagOp(mesh(g, octagonDiskGeo(8 * scale), C.silver, 0.95, order + 3), 0.95);
  center.position.set(0, h * 0.68, 0.45);
  const core = tagOp(mesh(g, octagonDiskGeo(4.2 * scale), C.ink, 0.95, order + 4), 0.95);
  core.position.set(0, h * 0.68, 0.55);
  g.remove(gem);
  gem.geometry.dispose();
  (gem.material as THREE.Material).dispose();
  parent.add(g);
  return g;
}

/** Single sculpted wing feather shape pointing right-up (+X, +Y). */
function featherBladeGeo(len: number, wid: number, droop = 0.14) {
  const s = new THREE.Shape();
  s.moveTo(0, -wid * 0.25);
  s.quadraticCurveTo(len * 0.45, wid * 0.68, len, len * droop);
  s.quadraticCurveTo(len * 0.58, -wid * 0.52, 0, -wid * 0.25);
  return new THREE.ShapeGeometry(s, 6);
}

/**
 * Builds one side of a monumental layered Gothic wing (deep habit black outer, silver-white inner,
 * bronze-gold trim). Pass `side = 1` for right wing, `-1` for left wing.
 */
function makeGothicWing(parent: THREE.Object3D, side: 1 | -1, scale = 1, order = 2): THREE.Group {
  const pivot = new THREE.Group();
  pivot.scale.x = side;

  const layers = [
    { len: 162, wid: 34, angle: 0.58, y: 20, col: C.ink, droop: 0.08 },
    { len: 148, wid: 30, angle: 0.40, y: 12, col: C.charcoal, droop: 0.02 },
    { len: 128, wid: 26, angle: 0.22, y: 4, col: C.silver, droop: -0.06 },
    { len: 108, wid: 23, angle: 0.04, y: -4, col: C.ivory, droop: -0.14 },
    { len: 86, wid: 20, angle: -0.16, y: -12, col: C.charcoal, droop: -0.2 },
    { len: 64, wid: 16, angle: -0.34, y: -18, col: C.goldMuted, droop: -0.25 },
  ];

  // Outer wing-bone gold ridge
  const bone = tagOp(mesh(pivot, featherBladeGeo(142 * scale, 10 * scale, 0.28), C.goldMuted, 0.94, order + 2), 0.94);
  bone.position.set(0, 26 * scale, 0.5);
  bone.rotation.z = 0.62;

  layers.forEach((l, i) => {
    const outer = tagOp(mesh(pivot, featherBladeGeo(l.len * scale, l.wid * scale, l.droop), C.ink, 0.96, order), 0.96);
    outer.position.set(0, l.y * scale, -0.3 - i * 0.05);
    outer.rotation.z = l.angle;

    const inner = tagOp(
      mesh(pivot, featherBladeGeo((l.len - 10) * scale, (l.wid - 6) * scale, l.droop), l.col, 0.95, order + 1),
      0.95,
    );
    inner.position.set(2 * scale, l.y * scale, 0 - i * 0.04);
    inner.rotation.z = l.angle;
  });

  parent.add(pivot);
  return pivot;
}

/** Jagged curved spectral claw erupting upward (+Y). */
function clawGeo(height: number, width: number, curve: number) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.55, 0);
  s.lineTo(-width * 0.36, height * 0.42);
  s.lineTo(-width * 0.18 + curve * 0.35, height * 0.72);
  s.lineTo(curve, height);
  s.lineTo(width * 0.18 + curve * 0.55, height * 0.66);
  s.lineTo(width * 0.35, height * 0.34);
  s.lineTo(width * 0.48, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Rising jagged spirit smoke tongue. */
function wispGeo(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.42, 0);
  s.lineTo(-w * 0.62, h * 0.35);
  s.lineTo(-w * 0.16, h * 0.55);
  s.lineTo(-w * 0.36, h * 0.78);
  s.lineTo(0, h);
  s.lineTo(w * 0.3, h * 0.72);
  s.lineTo(w * 0.12, h * 0.48);
  s.lineTo(w * 0.52, h * 0.26);
  s.lineTo(w * 0.3, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

function sparkleGeo(size: number) {
  const s = new THREE.Shape();
  const r = size;
  const k = size * 0.22;
  s.moveTo(0, r);
  s.quadraticCurveTo(k * 0.6, k * 0.6, r * 0.9, 0);
  s.quadraticCurveTo(k * 0.6, -k * 0.6, 0, -r);
  s.quadraticCurveTo(-k * 0.6, -k * 0.6, -r * 0.9, 0);
  s.quadraticCurveTo(-k * 0.6, k * 0.6, 0, r);
  return new THREE.ShapeGeometry(s, 4);
}

/** Floating solemn white scripture tome (from concept art right hand). */
function makeOpenBook(parent: THREE.Object3D, scale = 1, order = 5): THREE.Group {
  const g = new THREE.Group();
  const cover = tagOp(mesh(g, new THREE.PlaneGeometry(46 * scale, 26 * scale), C.ink, 0.96, order), 0.96);
  const goldTrim = tagOp(mesh(g, new THREE.PlaneGeometry(42 * scale, 22 * scale), C.goldMuted, 0.92, order + 1), 0.92);
  const leftPage = tagOp(mesh(g, new THREE.PlaneGeometry(18 * scale, 20 * scale), C.ivory, 0.98, order + 2), 0.98);
  leftPage.position.set(-10.5 * scale, 1 * scale, 0.3);
  leftPage.rotation.z = 0.06;
  const rightPage = tagOp(mesh(g, new THREE.PlaneGeometry(18 * scale, 20 * scale), C.parchment, 0.98, order + 2), 0.98);
  rightPage.position.set(10.5 * scale, 1 * scale, 0.3);
  rightPage.rotation.z = -0.06;
  const spine = tagOp(mesh(g, new THREE.PlaneGeometry(3 * scale, 22 * scale), C.goldPale, 0.95, order + 3), 0.95);
  spine.position.z = 0.5;
  for (let i = 0; i < 3; i++) {
    const y = (6 - i * 5) * scale;
    const l1 = tagOp(mesh(g, new THREE.PlaneGeometry(11 * scale, 1.8 * scale), C.charcoal, 0.72, order + 3), 0.72);
    l1.position.set(-10.5 * scale, y, 0.5);
    const l2 = tagOp(mesh(g, new THREE.PlaneGeometry(11 * scale, 1.8 * scale), C.charcoal, 0.72, order + 3), 0.72);
    l2.position.set(10.5 * scale, y, 0.5);
  }
  cover.position.z = -0.2;
  goldTrim.position.z = 0;
  parent.add(g);
  return g;
}

/** Flat octagonal cathedral floor seal with inscribed cross. */
function makeFloorSeal(
  parent: THREE.Object3D,
  r: number,
  outerColor: number,
  innerColor: number,
  diskColor: number,
  is3D: boolean,
  order = -2,
): THREE.Group {
  const g = new THREE.Group();
  const disk = tagOp(mesh(g, octagonDiskGeo(r), diskColor, 0.3, order - 1), 0.3);
  const outer = tagOp(mesh(g, octagonRingGeo(r - 9, r), outerColor, 0.94, order), 0.94);
  const mid = tagOp(mesh(g, octagonRingGeo(r * 0.62, r * 0.69), innerColor, 0.82, order), 0.82);
  const crossV = tagOp(mesh(g, new THREE.PlaneGeometry(Math.max(4, r * 0.07), r * 1.72), innerColor, 0.68, order), 0.68);
  const crossH = tagOp(mesh(g, new THREE.PlaneGeometry(r * 1.72, Math.max(4, r * 0.07)), innerColor, 0.68, order), 0.68);
  disk.position.z = -0.3;
  outer.position.z = 0;
  mid.position.z = 0.1;
  crossV.position.z = 0.15;
  crossH.position.z = 0.15;
  if (is3D) {
    g.rotation.x = -Math.PI / 2;
    g.position.y = 2.2;
  } else {
    g.scale.y = 1 / Z_STRETCH;
  }
  parent.add(g);
  return g;
}

function makeDriftDust(parent: THREE.Object3D, count: number, seed: number, r: number, is3D: boolean, spiritTint = false) {
  const rand = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU + rand() * 0.3;
    const rad = r * (0.25 + rand() * 0.72);
    const kind = i % 3 === 0 ? 'page' : i % 3 === 1 ? 'sparkle' : 'shard';
    const geo =
      kind === 'page'
        ? new THREE.PlaneGeometry(7 + rand() * 3, 10 + rand() * 3)
        : kind === 'sparkle'
          ? sparkleGeo(6 + rand() * 3.5)
          : new THREE.PlaneGeometry(5 + rand() * 2, 5 + rand() * 2);
    const col = spiritTint
      ? i % 2 === 0 ? C.spiritGlow : C.silver
      : kind === 'page' ? C.ivory : i % 2 === 0 ? C.goldPale : C.goldMuted;
    const m = tagOp(mesh(parent, geo, col, 0.86, 5), 0.86);
    const x0 = Math.cos(a) * rad;
    const y0 = 12 + rand() * 64;
    const z0 = is3D ? Math.sin(a) * rad * Z_STRETCH * 0.75 : 0;
    m.position.set(x0, y0, z0);
    return { m, x0, y0, z0, vy: 10 + rand() * 18, phase: rand() * TAU, kind };
  });
}

// ------------------------------------------------------------------ Z: 성서의 구절 (HEAVY IMPALING GOTHIC CROSS)

function scriptureVerse(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = ev.hitbox.rangeX || 72;
  const beat = Math.max(0.14, ev.intervalSec);

  // Flat XZ solemn charcoal & antique bronze-gold octagonal seal beneath enemy
  const seal = makeFloorSeal(root, r, C.goldMuted, C.silver, C.charcoal, is3D, -2);
  // Crisp impact shockwave ring on the XZ floor
  const shockRing = tagOp(mesh(root, octagonRingGeo(r * 0.78, r * 0.96), C.goldPale, 0.95, -1), 0.95);
  if (is3D) {
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.y = 3;
  } else {
    shockRing.scale.y = 1 / Z_STRETCH;
  }

  // Solemn vertical light shaft fading slowly
  const shaft = tagOp(mesh(root, new THREE.PlaneGeometry(42, 230), C.goldPale, 0.24, 1), 0.24);
  shaft.position.set(0, 115, 0);

  // Heavy Gothic Judgment Cross slamming down under gravity and locking dead-still in the floor!
  const cross = makeSolemnCross(root, 128, 1.0, 4);
  cross.position.set(0, 235, is3D ? 4 : 0);

  // Calm hovering white Scripture Tome above the impaled cross
  const book = makeOpenBook(root, 0.85, 5);
  book.position.set(0, 152, 0);

  const dust = makeDriftDust(root, 10, ev.x + ev.y, r * 0.85, is3D, false);

  const slamAt = 0.14;
  const dur = 1.05;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.62, dur);
      const drop = easeIn(clamp(t / slamAt, 0, 1));
      const impacted = t >= slamAt;
      const postT = Math.max(0, t - slamAt);
      const shockP = clamp(postT / 0.34, 0, 1);

      // Gravity slam straight into the ground — ZERO bounce!
      cross.position.y = impacted ? 0 : 235 * (1 - drop);
      setOp(cross, op);

      // Floor seal expands solidly on slam
      seal.scale.setScalar(impacted ? 0.96 + ease(shockP) * 0.12 : 0.72 + drop * 0.24);
      setOp(seal, op);

      // Shockwave expands sharply once the cross impales
      shockRing.scale.setScalar(impacted ? 0.45 + ease(shockP) * 1.35 : 0.01);
      setOp(shockRing, impacted ? (1 - shockP) * 0.92 : 0);

      // 2nd hit pulse on the light shaft only (no bouncy cross!)
      const beat2 = clamp((t - beat) / 0.18, 0, 1);
      const shaftPulse = 1 + (beat2 > 0 ? Math.sin(beat2 * Math.PI) * 0.35 : 0);
      shaft.scale.set(shaftPulse, 1, 1);
      setOp(shaft, fadeOut(t, 0.42, 0.95) * (impacted ? 1 : 0.5));

      book.scale.setScalar(0.88 + ease(clamp(t / 0.2, 0, 1)) * 0.12);
      setOp(book, fadeOut(t, 0.56, dur));

      for (const d of dust) {
        d.m.position.y = d.y0 + d.vy * clamp(t / dur, 0, 1);
        setOp(d.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ X: 악령의 손아귀 (DARK CHARCOAL-TEAL CLAWS)

function spiritGrasp(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const placed = ev.hitbox.shape === 'ellipse'; // a circle around the picked point
  const cx = placed ? 0 : ev.hitbox.rangeX * 0.52;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 85 : ev.hitbox.halfZ;
  const maxR = placed ? ev.hitbox.rangeX : Math.min(108, halfZ * (is3D ? Z_STRETCH * 0.76 : 1));

  // Dark charcoal-teal abyssal floor seal (concept art left-hand spirit color)
  const seal = makeFloorSeal(root, maxR, C.spirit, C.spiritGlow, C.spiritAbyss, is3D, -2);
  seal.position.x = cx;

  // 5 claws: thick solid pitch-black exterior with recessed ominous green interior core
  const claws = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * TAU + 0.28;
    const rad = maxR * 0.78;
    const dirX = Math.cos(a);
    const dirZ = is3D ? Math.sin(a) : 0;
    const wrap = new THREE.Group();
    const x0 = cx + dirX * rad * 0.72;
    const z0 = is3D ? dirZ * rad * 0.72 : 0;
    wrap.position.set(x0, 0, z0);

    const hExtra = (i % 2) * 18;
    const hInnerExtra = (i % 2) * 14;
    const hVeinExtra = (i % 2) * 10;
    const curveBase = -dirX * 30;

    // 1. Thick pitch-black outer body
    tagOp(mesh(wrap, clawGeo(108 + hExtra, 32, curveBase), C.pitchBlack, 0.99, 2), 0.99).position.z = -0.35;

    // 2. Recessed dark-green inner flesh/core (offset upward & inward toward cx)
    const core = tagOp(mesh(wrap, clawGeo(82 + hInnerExtra, 14, -dirX * 23), C.spirit, 0.94, 3), 0.94);
    core.position.set(-dirX * 2.5, 6, 0);

    // 3. Narrow glowing green inner vein (pulses during tremor & flashes on clench)
    const vein = tagOp(mesh(wrap, clawGeo(56 + hVeinExtra, 6.5, -dirX * 16), C.spiritGlow, 0.86, 4), 0.86);
    vein.position.set(-dirX * 3.5, 11, 0.25);

    root.add(wrap);
    return {
      wrap,
      core,
      vein,
      dirX,
      dirZ,
      rad,
      tiltDir: dirX >= 0 ? 1 : -1,
      idx: i,
    };
  });

  // Clench impact shockwave ring on the XZ floor (hidden until t >= 0.61)
  const clenchRing = new THREE.Group();
  clenchRing.position.set(cx, is3D ? 3 : 0, 0);
  tagOp(mesh(clenchRing, octagonRingGeo(maxR * 0.72, maxR * 0.98), C.pitchBlack, 0.92, -1), 0.92).position.z = -0.1;
  tagOp(mesh(clenchRing, octagonRingGeo(maxR * 0.80, maxR * 0.92), C.spiritGlow, 0.98, 0), 0.98).position.z = 0.1;
  if (is3D) {
    clenchRing.rotation.x = -Math.PI / 2;
  } else {
    clenchRing.scale.y = 1 / Z_STRETCH;
  }
  clenchRing.scale.setScalar(0.01);
  setOp(clenchRing, 0);
  root.add(clenchRing);

  // Clench crushing impact core burst at the grip focal point (hidden until t >= 0.61)
  const clenchCore = new THREE.Group();
  clenchCore.position.set(cx, 48, is3D ? 2 : 0.6);
  tagOp(mesh(clenchCore, sparkleGeo(42), C.spirit, 0.94, 5), 0.94).position.z = 0;
  tagOp(mesh(clenchCore, sparkleGeo(24), C.spiritGlow, 1.0, 6), 1.0).position.z = 0.2;
  clenchCore.scale.setScalar(0.01);
  setOp(clenchCore, 0);
  root.add(clenchCore);

  const rand = rng(ev.x + 71);
  const wisps = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const rad = maxR * (0.2 + rand() * 0.65);
    const m = tagOp(mesh(root, wispGeo(18 + rand() * 10, 48 + rand() * 28), i % 2 === 0 ? C.spiritDark : C.spirit, 0.84, 3), 0.84);
    m.position.set(cx + Math.cos(a) * rad, 2, is3D ? Math.sin(a) * rad : 0);
    return { m, vy: 26 + rand() * 24, phase: rand() * TAU };
  });

  const dust = makeDriftDust(root, 10, ev.x + 19, maxR * 0.85, is3D, true);
  dust.forEach((d) => {
    d.x0 += cx;
    d.m.position.x = d.x0;
  });

  const dur = 1.16;
  const splayEnd = 0.17;
  const tremorEnd = 0.28;
  const clenchEnd = 0.39;
  const impactAt = 0.38;
  const settleEnd = 0.45;
  const fadeStart = 0.78;

  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, fadeStart, dur);

      // Floor seal: opens rapidly, recoils sharply on clench impact (0.61 → 0.74)
      let sealScale = 0.48 + ease(clamp(t / splayEnd, 0, 1)) * 0.60;
      if (t >= impactAt) {
        const rp = clamp((t - impactAt) / 0.13, 0, 1);
        const recoil = rp < 0.35
          ? 1.08 - (rp / 0.35) * 0.20 // 1.08 → 0.88
          : 0.88 + ((rp - 0.35) / 0.65) * 0.15; // 0.88 → 1.03
        sealScale = recoil;
      }
      seal.scale.setScalar(sealScale);
      setOp(seal, op);

      // 4-beat claw animation (simultaneous slam-clench with NO stagger delay!)
      let innerPulse = 1;
      for (const cl of claws) {
        let curRad = cl.rad * 1.14;
        let rotZ = -cl.tiltDir * 0.42;
        let scaleY = 1.04;

        if (t < splayEnd) {
          // Beat 1: Erupt & splay wide open (0.00 → 0.24s)
          const p = ease(clamp(t / splayEnd, 0, 1));
          curRad = cl.rad * (0.72 + p * 0.42);
          rotZ = -cl.tiltDir * (0.08 + p * 0.34);
          scaleY = 0.04 + p * 1.0;
          innerPulse = 0.85 + p * 0.15;
        } else if (t < tremorEnd) {
          // Beat 2: Brief tense tremor held wide open (0.24 → 0.50s)
          const tp = clamp((t - splayEnd) / (tremorEnd - splayEnd), 0, 1);
          const angJitter = Math.sin(t * 78 + cl.idx * 2.1) * 0.042 + Math.sin(t * 119 + cl.idx) * 0.016;
          const radJitter = Math.sin(t * 91 + cl.idx * 1.7) * 3.5;
          curRad = cl.rad * 1.14 + radJitter;
          rotZ = -cl.tiltDir * 0.42 + angJitter;
          scaleY = 1.04 + tp * 0.07;
          innerPulse = 0.92 + Math.abs(Math.sin(t * 42 + cl.idx * 0.8)) * 0.28;
        } else if (t < clenchEnd) {
          // Beat 3: Simultaneous snappy slam-clench (0.50 → 0.62s)
          const snap = clamp((t - tremorEnd) / (clenchEnd - tremorEnd), 0, 1) ** 2.2;
          curRad = cl.rad * (1.14 - snap * 0.88); // 1.14 → 0.26
          rotZ = -cl.tiltDir * 0.42 + cl.tiltDir * (0.94 * snap); // -0.42 → +0.52
          scaleY = 1.11 - snap * 0.09; // 1.11 → 1.02
          innerPulse = 1.0 + snap * 0.45;
        } else {
          // Beat 4: Tiny settle overshoot (0.62 → 0.68s) → locked hold → fade
          const sp = clamp((t - clenchEnd) / (settleEnd - clenchEnd), 0, 1);
          const settle = 1 - Math.sin(sp * Math.PI) * 0.14;
          curRad = cl.rad * (sp < 1 ? 0.26 + (1 - settle) * 0.08 : 0.26);
          rotZ = cl.tiltDir * (sp < 1 ? 0.52 + Math.sin(sp * Math.PI) * 0.05 : 0.52);
          scaleY = sp < 1 ? 0.98 + sp * 0.04 : 1.02;
          innerPulse = t < 0.56 ? 1.35 - ((t - clenchEnd) / 0.17) * 0.35 : 1.0;
        }

        cl.wrap.position.set(cx + cl.dirX * curRad, 0, is3D ? cl.dirZ * curRad : 0);
        cl.wrap.rotation.z = rotZ;
        cl.wrap.scale.set(1, scaleY, 1);
        setOp(cl.wrap, op);

        // Keep outer black solid at 0.99*op while pulsing green inner core/vein
        (cl.core.material as THREE.MeshBasicMaterial).opacity = clamp(0.94 * innerPulse, 0, 1) * op;
        (cl.vein.material as THREE.MeshBasicMaterial).opacity = clamp(0.86 * innerPulse, 0, 1) * op;
      }

      // Clench impact shockwave ring & crushing core burst
      if (t >= impactAt) {
        const ringP = clamp((t - impactAt) / 0.28, 0, 1);
        const rs = 0.25 + ease(ringP) * 1.17; // 0.25 → 1.42
        if (is3D) {
          clenchRing.scale.set(rs, rs, rs);
        } else {
          clenchRing.scale.set(rs, rs / Z_STRETCH, 1);
        }
        setOp(clenchRing, (1 - ringP) * op);

        const coreP = clamp((t - impactAt) / 0.23, 0, 1);
        const cs = 0.35 + ease(coreP) * 1.15;
        clenchCore.scale.setScalar(cs);
        clenchCore.rotation.z = coreP * 0.35;
        setOp(clenchCore, (1 - coreP) ** 1.4 * op);
      } else {
        clenchRing.scale.setScalar(0.01);
        setOp(clenchRing, 0);
        clenchCore.scale.setScalar(0.01);
        setOp(clenchCore, 0);
      }

      // Wisps & dust accelerate upward on clench (t >= 0.61)
      const postClench = t >= impactAt ? (t - impactAt) * 1.9 : 0;
      for (const w of wisps) {
        const k = clamp(t / dur, 0, 1);
        w.m.position.y = 4 + w.vy * (k + postClench * 0.55);
        setOp(w.m, op * 0.84);
      }

      for (const d of dust) {
        d.m.position.y = d.y0 + d.vy * (clamp(t / dur, 0, 1) + postClench * 0.7);
        setOp(d.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ C 궁: 금서의 봉인식 (3-ACT ULTIMATE RITUAL: NO CROSS!)

function sealRite(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const reach = ev.hitbox.rangeX;
  const placed = ev.hitbox.shape === 'ellipse'; // a circle around the picked point
  const cx = placed ? 0 : reach * 0.48;
  const laneR = placed ? reach : Math.min(150, (ctx.laneBottom - ctx.laneTop) * 0.72);

  // 1. Full-lane XZ ritual domain
  const outerArray = new THREE.Group();
  outerArray.position.set(cx, is3D ? 2.2 : 0, 0);
  if (is3D) {
    outerArray.rotation.x = -Math.PI / 2;
  } else {
    outerArray.scale.y = 1 / Z_STRETCH;
  }
  tagOp(mesh(outerArray, new THREE.CircleGeometry(laneR, 36), C.pitchBlack, 0.34, -3), 0.34).position.z = -0.35;

  const outerSpin = new THREE.Group();
  tagOp(mesh(outerSpin, new THREE.RingGeometry(laneR * 0.9, laneR, 40), C.goldMuted, 0.94, -2), 0.94).position.z = -0.1;
  tagOp(mesh(outerSpin, new THREE.RingGeometry(laneR * 0.7, laneR * 0.75, 36), C.silver, 0.78, -2), 0.78).position.z = -0.05;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const pip = tagOp(mesh(outerSpin, new THREE.PlaneGeometry(8, 8), C.goldPale, 0.9, -2), 0.9);
    pip.position.set(Math.cos(a) * laneR * 0.82, Math.sin(a) * laneR * 0.82, 0.05);
    pip.rotation.z = a + Math.PI / 4;
  }
  outerArray.add(outerSpin);
  root.add(outerArray);

  const innerArray = makeFloorSeal(root, laneR * 0.46, C.spirit, C.spiritGlow, C.spiritAbyss, is3D, -1);
  innerArray.position.x = cx;

  // 8 slender perimeter vertical light beams (dark-teal in Act 1 → pale-gold on sealing)
  const pillars = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + Math.PI / 8;
    const px = cx + Math.cos(a) * laneR * 0.86;
    const pz = is3D ? Math.sin(a) * laneR * 0.86 : -0.4;
    const wrap = new THREE.Group();
    wrap.position.set(px, 85, pz);
    const teal = tagOp(mesh(wrap, new THREE.PlaneGeometry(9, 170), C.spirit, 0.42, 0), 0.42);
    const gold = tagOp(mesh(wrap, new THREE.PlaneGeometry(9, 170), C.goldPale, 0.36, 1), 0.36);
    gold.position.z = 0.05;
    root.add(wrap);
    return { wrap, teal, gold };
  });

  // 2. Act 1: 8 layered pitch-black + dark-teal abyssal spirit tendrils surging then crushed down
  const spirits = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + 0.12;
    const rad = laneR * 0.5;
    const wrap = new THREE.Group();
    wrap.position.set(cx + Math.cos(a) * rad, 2, is3D ? Math.sin(a) * rad : 0);
    const dirX = Math.cos(a) >= 0 ? 1 : -1;
    tagOp(mesh(wrap, wispGeo(38, 138), C.pitchBlack, 0.96, 1), 0.96).position.z = -0.2;
    tagOp(mesh(wrap, wispGeo(20, 108), C.spirit, 0.9, 2), 0.9).position.z = 0;
    tagOp(mesh(wrap, wispGeo(9, 76), C.spiritGlow, 0.84, 3), 0.84).position.z = 0.2;
    root.add(wrap);
    return { wrap, dirX, phase: i * 0.85, baseX: cx + Math.cos(a) * rad, baseZ: is3D ? Math.sin(a) * rad : 0 };
  });

  // Centerpiece Giant Forbidden Tome + dark-teal → pale-gold aura
  const book = makeOpenBook(root, 1.85, 6);
  book.position.set(cx, 128, is3D ? 4 : 0.6);

  const bookAura = tagOp(mesh(root, sparkleGeo(58), C.spirit, 0.72, 4), 0.72);
  bookAura.position.set(cx, 128, is3D ? -2 : 0.35);
  const bookGoldAura = tagOp(mesh(root, sparkleGeo(72), C.goldPale, 0.9, 5), 0.9);
  bookGoldAura.position.set(cx, 128, is3D ? -1 : 0.45);
  bookGoldAura.scale.setScalar(0.01);

  // 3. Act 2: Huge layered Gothic wings + Rotating Cathedral Saint's Halo behind the Forbidden Tome
  const leftWing = makeGothicWing(root, -1, 1.38, 2);
  leftWing.position.set(cx - 16, 114, is3D ? -14 : -0.6);
  const rightWing = makeGothicWing(root, 1, 1.38, 2);
  rightWing.position.set(cx + 16, 114, is3D ? -14 : -0.6);

  const haloCrown = new THREE.Group();
  haloCrown.position.set(cx, 128, is3D ? -8 : -0.3);
  tagOp(mesh(haloCrown, new THREE.RingGeometry(72, 79, 40), C.goldMuted, 0.95, 3), 0.95).position.z = 0;
  tagOp(mesh(haloCrown, new THREE.RingGeometry(50, 53.5, 36), C.goldPale, 0.9, 3), 0.9).position.z = 0.1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const ray = tagOp(mesh(haloCrown, new THREE.PlaneGeometry(5, 28), i % 2 === 0 ? C.goldPale : C.ivory, 0.85, 3), 0.85);
    ray.position.set(Math.cos(a) * 64, Math.sin(a) * 64, 0.15);
    ray.rotation.z = a - Math.PI / 2;
  }
  haloCrown.scale.setScalar(0.2);
  setOp(haloCrown, 0);
  root.add(haloCrown);

  // Horizontal sealing ring slam (replaces the Z-like descending cross!)
  const sealDropRing = new THREE.Group();
  sealDropRing.position.set(cx, 210, 0);
  tagOp(mesh(sealDropRing, new THREE.RingGeometry(laneR * 0.8, laneR * 0.94, 40), C.goldPale, 0.96, 4), 0.96);
  if (is3D) {
    sealDropRing.rotation.x = -Math.PI / 2;
  } else {
    sealDropRing.scale.y = 1 / Z_STRETCH;
  }
  setOp(sealDropRing, 0);
  root.add(sealDropRing);

  // Sanctification shockwave ring on seal impact
  const shockRing = tagOp(mesh(root, octagonRingGeo(laneR * 0.78, laneR * 0.96), C.goldPale, 0.94, -1), 0.94);
  shockRing.position.set(cx, is3D ? 3 : 0, 0);
  if (is3D) shockRing.rotation.x = -Math.PI / 2;
  else shockRing.scale.y = 1 / Z_STRETCH;
  shockRing.scale.setScalar(0.01);
  setOp(shockRing, 0);

  // 3D Golden Protective Barrier Dome (party-wide shield visual)
  const dome = new THREE.Group();
  dome.position.set(cx, is3D ? 2 : 0, 0);
  if (is3D) {
    tagOp(
      mesh(dome, new THREE.SphereGeometry(laneR * 0.88, 16, 10, 0, TAU, 0, Math.PI * 0.5), C.goldPale, 0.13, 1),
      0.13,
    );
    [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((ry, idx) => {
      const arch = tagOp(
        mesh(
          dome,
          new THREE.RingGeometry(laneR * 0.85, laneR * 0.89, 24, 1, 0, Math.PI),
          idx === 1 ? C.goldPale : C.goldMuted,
          0.62,
          4,
        ),
        0.62,
      );
      arch.rotation.y = ry;
    });
  } else {
    tagOp(mesh(dome, new THREE.CircleGeometry(laneR * 0.86, 24, 0, Math.PI), C.goldPale, 0.12, 1), 0.12);
    tagOp(mesh(dome, new THREE.RingGeometry(laneR * 0.85, laneR * 0.89, 24, 1, 0, Math.PI), C.goldMuted, 0.62, 4), 0.62);
  }
  dome.scale.setScalar(0.25);
  setOp(dome, 0);
  root.add(dome);

  // 4. Act 3: 24 drifting scripture pages & golden sparkles across the ritual arena
  const dust = makeDriftDust(root, 24, ev.x + 109, laneR * 1.05, is3D, false);
  dust.forEach((d) => {
    d.x0 += cx;
    d.m.position.x = d.x0;
  });

  const sealAt = 0.68;
  const fadeStart = 1.92;
  const dur = 2.65;

  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, fadeStart, dur);
      const sealed = t >= sealAt;
      const postSeal = Math.max(0, t - sealAt);

      // Floor domain opens and spins solemnly
      const domainGrow = ease(clamp(t / 0.3, 0, 1));
      if (is3D) {
        outerArray.scale.setScalar(0.52 + domainGrow * 0.5);
      } else {
        const s = 0.52 + domainGrow * 0.5;
        outerArray.scale.set(s, s / Z_STRETCH, 1);
      }
      outerSpin.rotation.z = t * 0.22;
      setOp(outerArray, op);

      innerArray.scale.setScalar(0.55 + domainGrow * 0.48);
      innerArray.rotation.z = sealed ? -sealAt * 0.45 : -t * 0.45;
      setOp(innerArray, op * fadeOut(t, 0.78, 1.45));

      // Perimeter vertical light beams transition from dark-teal (Act 1) → pale-gold (Act 2/3)
      const pGrow = ease(clamp(t / 0.26, 0, 1));
      for (const p of pillars) {
        p.wrap.scale.set(1, 0.15 + pGrow * 0.85, 1);
        const tealOp = sealed ? fadeOut(postSeal, 0, 0.28) : 1;
        const goldOp = sealed ? 0.5 + 0.5 * fadeOut(postSeal, 0, 0.35) : 0;
        (p.teal.material as THREE.MeshBasicMaterial).opacity = 0.42 * tealOp * op;
        (p.gold.material as THREE.MeshBasicMaterial).opacity = 0.36 * goldOp * op;
      }

      // Act 1 spirits: erupt → thrash menacingly → crush flat into the floor on sealAt
      for (const sp of spirits) {
        if (!sealed) {
          const erupt = ease(clamp(t / 0.28, 0, 1));
          const sway = t > 0.2 ? Math.sin(t * 14 + sp.phase) * 0.14 : 0;
          const jitter = t > 0.2 ? Math.sin(t * 19 + sp.phase * 1.3) * 0.08 : 0;
          sp.wrap.scale.set(1, 0.1 + erupt * (0.9 + jitter), 1);
          sp.wrap.rotation.z = sway;
          setOp(sp.wrap, op);
        } else {
          const crush = ease(clamp(postSeal / 0.16, 0, 1));
          sp.wrap.scale.set(1 + crush * 0.28, Math.max(0.08, 1 - crush * 0.92), 1);
          sp.wrap.rotation.z = sp.dirX * crush * 0.22;
          setOp(sp.wrap, fadeOut(postSeal, 0.06, 0.36) * op);
        }
      }

      // Giant Forbidden Tome opens grandly and shifts aura teal → gold on sealAt
      const bookOpen = 0.25 + ease(clamp(t / 0.32, 0, 1)) * 0.75;
      book.scale.setScalar(bookOpen);
      setOp(book, op);

      bookAura.scale.setScalar(0.4 + ease(clamp(t / 0.3, 0, 1)) * 0.75);
      bookAura.rotation.z = t * 0.6;
      setOp(bookAura, sealed ? fadeOut(postSeal, 0, 0.22) * 0.72 * op : 0.72 * op);

      if (sealed) {
        const gp = clamp(postSeal / 0.28, 0, 1);
        bookGoldAura.scale.setScalar(0.4 + ease(gp) * 0.95);
        bookGoldAura.rotation.z = -t * 0.35;
        setOp(bookGoldAura, op * (0.55 + 0.45 * fadeOut(postSeal, 0.1, 0.55)));
      } else {
        bookGoldAura.scale.setScalar(0.01);
        setOp(bookGoldAura, 0);
      }

      // Act 2 monumental gothic wings unfurl solemnly (0.32s → 0.88s)
      const wingUnfurl = ease(clamp((t - 0.32) / 0.56, 0, 1));
      const wingVis = clamp((t - 0.26) / 0.18, 0, 1);
      leftWing.rotation.z = -0.62 * (1 - wingUnfurl);
      rightWing.rotation.z = 0.62 * (1 - wingUnfurl);
      const wsX = 0.22 + wingUnfurl * 0.82;
      const wsY = 0.62 + wingUnfurl * 0.4;
      leftWing.scale.set(wsX, wsY, 1);
      rightWing.scale.set(-wsX, wsY, 1);
      setOp(leftWing, op * wingVis);
      setOp(rightWing, op * wingVis);

      // Rotating Cathedral Saint's Halo blooms behind Forbidden Tome (0.56s → 0.84s)
      if (t >= 0.52) {
        const hp = ease(clamp((t - 0.56) / 0.28, 0, 1));
        haloCrown.scale.setScalar(0.2 + hp * 0.85);
        haloCrown.rotation.z = t * 0.38;
        setOp(haloCrown, op * clamp((t - 0.52) / 0.14, 0, 1));
      } else {
        haloCrown.scale.setScalar(0.2);
        setOp(haloCrown, 0);
      }

      // Horizontal sealing ring slam (0.46s → 0.68s)
      if (t >= 0.46 && t < sealAt + 0.28) {
        const dp = easeIn(clamp((t - 0.46) / (sealAt - 0.46), 0, 1));
        sealDropRing.position.y = sealed ? (is3D ? 3 : 0) : 210 * (1 - dp);
        const slamOp = sealed ? fadeOut(postSeal, 0, 0.28) : clamp((t - 0.46) / 0.08, 0, 1);
        setOp(sealDropRing, slamOp * op);
      } else {
        setOp(sealDropRing, 0);
      }

      // Sanctification shockwave ring on seal impact
      if (sealed) {
        const sp = clamp(postSeal / 0.55, 0, 1);
        const sr = 0.45 + ease(sp) * 1.1; // 0.45 → 1.55
        if (is3D) {
          shockRing.scale.setScalar(sr);
        } else {
          shockRing.scale.set(sr, sr / Z_STRETCH, 1);
        }
        setOp(shockRing, (1 - sp) * 0.94 * op);
      } else {
        shockRing.scale.setScalar(0.01);
        setOp(shockRing, 0);
      }

      // 3D Golden Protective Barrier Dome blooms rapidly after sealAt
      if (sealed) {
        const domeP = ease(clamp(postSeal / 0.28, 0, 1));
        const shimmer = 0.92 + Math.sin(postSeal * 6) * 0.08;
        dome.scale.setScalar(0.25 + domeP * 0.75);
        setOp(dome, op * shimmer * clamp(postSeal / 0.14, 0, 1));
      } else {
        dome.scale.setScalar(0.25);
        setOp(dome, 0);
      }

      // Act 3 raining scripture pages & golden sparkles
      for (const d of dust) {
        d.m.position.y = d.y0 + d.vy * clamp(t / dur, 0, 1);
        setOp(d.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ A / F: 붕대 결박 (SIMPLE GOLDEN MAGIC CIRCLE + PARTICLES)

function bandageBind(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const distX = ev.toX - ev.x;

  // Clean circular golden magic circle lying flat on the ground
  const circleGroup = new THREE.Group();
  circleGroup.position.set(0, is3D ? 2.2 : 0, 0);
  if (is3D) {
    circleGroup.rotation.x = -Math.PI / 2;
  } else {
    circleGroup.scale.y = 1 / Z_STRETCH;
  }

  tagOp(mesh(circleGroup, new THREE.CircleGeometry(56, 32), C.goldMuted, 0.16, -2), 0.16).position.z = -0.2;
  tagOp(mesh(circleGroup, new THREE.RingGeometry(52, 57, 36), C.goldMuted, 0.9, -1), 0.9).position.z = -0.05;

  const ringInner = new THREE.Group();
  tagOp(mesh(ringInner, new THREE.RingGeometry(36, 39, 32), C.goldPale, 0.82, 0), 0.82).position.z = 0.05;
  tagOp(mesh(ringInner, new THREE.PlaneGeometry(72, 2.2), C.goldPale, 0.45, 0), 0.45).position.z = 0.08;
  tagOp(mesh(ringInner, new THREE.PlaneGeometry(2.2, 72), C.goldPale, 0.45, 0), 0.45).position.z = 0.08;
  circleGroup.add(ringInner);
  root.add(circleGroup);

  // 16 drifting golden motes floating up & slightly along retreat direction
  const rand = rng(ev.x + ev.toX + 37);
  const particles = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU + rand() * 0.35;
    const rad = 12 + rand() * 42;
    const useSparkle = i % 2 === 0;
    const geo = useSparkle
      ? sparkleGeo(4.5 + rand() * 3)
      : new THREE.PlaneGeometry(4 + rand() * 1.5, 4 + rand() * 1.5);
    const col = i % 3 === 0 ? C.ivory : i % 3 === 1 ? C.goldPale : C.goldMuted;
    const m = tagOp(mesh(root, geo, col, 0.92, 4), 0.92);
    const x0 = Math.cos(a) * rad;
    const y0 = 6 + rand() * 20;
    const z0 = is3D ? Math.sin(a) * rad : 0;
    m.position.set(x0, y0, z0);
    return {
      m,
      x0,
      y0,
      z0,
      vy: 26 + rand() * 32,
      drift: distX * (0.15 + rand() * 0.4),
      spin: (rand() - 0.5) * 1.4,
    };
  });

  const dur = 0.85;
  return {
    root,
    duration: dur,
    update(t) {
      const k = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.42, dur);
      const grow = 0.55 + ease(clamp(t / 0.22, 0, 1)) * 0.53; // 0.55 → 1.08

      if (is3D) {
        circleGroup.scale.set(grow, grow, grow);
      } else {
        circleGroup.scale.set(grow, grow / Z_STRETCH, 1);
      }
      ringInner.rotation.z = t * 0.65;
      setOp(circleGroup, op);

      for (const p of particles) {
        const move = ease(k);
        p.m.position.set(p.x0 + p.drift * move, p.y0 + p.vy * k, p.z0);
        p.m.rotation.z = p.spin * k;
        setOp(p.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ B: 성서의 기도 (SOLEMN CATHEDRAL SUNBEAMS)

function scripturePrayer(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = 100;

  const seal = makeFloorSeal(root, r, C.goldMuted, C.goldPale, C.charcoal, is3D, -2);
  const book = makeOpenBook(root, 1.0, 5);
  book.position.set(0, 134, 0);

  // 6 calm vertical organ-pipe cathedral sunbeam shafts
  const shafts = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + Math.PI / 6;
    const rad = r * 0.72;
    const h = 165 + (i % 2) * 32;
    const m = tagOp(mesh(root, new THREE.PlaneGeometry(18 + (i % 2) * 8, h), i % 2 === 0 ? C.goldPale : C.ivory, 0.28, 2), 0.28);
    m.position.set(Math.cos(a) * rad, h / 2, is3D ? Math.sin(a) * rad * Z_STRETCH * 0.72 : 0);
    return m;
  });

  const dust = makeDriftDust(root, 12, ev.x + 151, r * 0.85, is3D, false);

  const dur = 1.25;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.72, dur);
      const grow = ease(clamp(t / 0.3, 0, 1));
      seal.scale.setScalar(0.75 + grow * 0.28);
      setOp(seal, op);
      book.scale.setScalar(0.85 + grow * 0.18);
      setOp(book, op);

      shafts.forEach((sh) => {
        sh.scale.set(1, grow, 1);
        setOp(sh, op);
      });

      for (const d of dust) {
        d.m.position.y = d.y0 + d.vy * clamp(t / dur, 0, 1);
        setOp(d.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ D: 침묵의 성역 (OCTAGONAL SEAL + 8 WARD CROSS PILLARS)

function silentSanctuary(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = ev.radius;

  const seal = makeFloorSeal(root, r, C.goldMuted, C.silver, C.charcoal, is3D, -2);

  // 8 solemn standing antique bronze-gold ward crosses around the perimeter (NO bobbing!)
  const pillars = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + Math.PI / 8;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * r, 0, is3D ? Math.sin(a) * r : 0);
    makeSolemnCross(g, 52, 0.85, 3);
    root.add(g);
    return g;
  });

  const dust = makeDriftDust(root, 12, ev.x + 199, r * 0.88, is3D, false);

  const dur = ev.sec;
  return {
    root,
    duration: dur,
    update(t) {
      const fadeIn = ease(clamp(t / 0.35, 0, 1));
      const endFade = fadeOut(t, dur - 0.6, dur);
      const op = fadeIn * endFade;
      setOp(seal, op);
      for (const pl of pillars) {
        pl.scale.y = fadeIn;
        setOp(pl, op);
      }
      for (const d of dust) {
        d.m.position.y = d.y0 + (t * 6) % 28;
        setOp(d.m, op * 0.78);
      }
    },
  };
}

function sanctuaryExpiry(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const is3D = !!ctx.is3D;
  const ring = tagOp(mesh(root, octagonRingGeo(28, 44), C.goldPale, 0.95, 3), 0.95);
  if (is3D) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 3;
  } else {
    ring.scale.y = 1 / Z_STRETCH;
  }
  const cross = makeSolemnCross(root, 120, 1.0, 4);
  cross.position.y = 140;
  const dust = makeDriftDust(root, 12, ev.x * 1.7 + ev.y, 130, is3D, false);
  const dur = 0.9;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.35, dur);
      const drop = easeIn(clamp(t / 0.14, 0, 1));
      cross.position.y = t >= 0.14 ? 0 : 140 * (1 - drop);
      ring.scale.setScalar(0.5 + ease(p) * 3.8);
      setOp(ring, op);
      setOp(cross, op);
      for (const d of dust) {
        d.m.position.y = d.y0 + d.vy * ease(p) * 1.5;
        setOp(d.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ bloom: 악령 낙인 폭발 (DARK-TEAL DEMONIC RUNE)

function spiritBrandBurst(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 52 : -ev.y + 52, 0);
  const is3D = !!ctx.is3D;

  const seal = tagOp(mesh(root, octagonRingGeo(18, 28), C.goldMuted, 0.92, 2), 0.92);
  const iris = tagOp(mesh(root, sparkleGeo(24), C.spiritGlow, 0.95, 4), 0.95);
  const pupil = tagOp(mesh(root, new THREE.PlaneGeometry(5.5, 24), C.ink, 0.98, 5), 0.98);

  const shards = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const m = tagOp(mesh(root, clawGeo(24, 9, 4), i % 2 === 0 ? C.spiritDark : C.ink, 0.94, 3), 0.94);
    m.rotation.z = a - Math.PI / 2;
    return { m, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, vz: is3D ? Math.sin(a * 2) * 44 : 0 };
  });

  const dur = 0.82;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.34, dur);
      const burst = ease(p);
      seal.scale.setScalar(0.6 + burst * 2.0);
      iris.scale.setScalar(0.6 + burst * 1.4);
      pupil.scale.set(1 - burst * 0.55, 0.85 + burst * 0.7, 1);
      setOp(seal, op);
      setOp(iris, op);
      setOp(pupil, fadeOut(t, 0.16, 0.52));
      for (const sh of shards) {
        sh.m.position.set(sh.vx * burst, sh.vy * burst, sh.vz * burst);
        setOp(sh.m, op);
      }
    },
  };
}

/** Creates a Priest SolarisVFX effect for `ev`, or null if `ev` belongs to another class. */
export function createPriestEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'cast':
      if (ev.vfxId === 'priest_cross') return descendingCross(ev, ctx);
      if (ev.vfxId === 'priest_verse') return scriptureVerse(ev, ctx);
      if (ev.vfxId === 'priest_grasp') return spiritGrasp(ev, ctx);
      if (ev.vfxId === 'priest_seal_rite') return sealRite(ev, ctx);
      if (ev.vfxId === 'priest_prayer') return scripturePrayer(ev, ctx);
      return null;
    case 'scatter':
      if (ev.vfxId === 'priest_bandage') return bandageBind(ev, ctx);
      return null;
    case 'zone':
      if (ev.vfxId === 'priest_sanctuary') return silentSanctuary(ev, ctx);
      return null;
    case 'impact':
      if (ev.vfxId === 'priest_sanctuary') return sanctuaryExpiry(ev, ctx);
      return null;
    case 'bloom':
      if (ev.markId === 'spirit_brand') return spiritBrandBurst(ev, ctx);
      return null;
    default:
      return null;
  }
}
