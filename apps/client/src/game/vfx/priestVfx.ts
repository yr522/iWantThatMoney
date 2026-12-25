import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 봉인 사제 (Exorcist Priest) procedural skill effects for SolarisVFX (2D overlay & 3D PerspectiveCamera).
 *
 * Strictly distinct visual identity (ZERO ribbons/spirals):
 * - Monochrome charcoal/ivory + muted antique gold + ominous spirit emerald green.
 * - Floating open scripture tomes & parchment pages, architectural octagonal cathedral floor seals
 *   with inscribed gothic crosses, vertical organ-pipe light shafts, upright runic ward pillars,
 *   jagged skeletal emerald spectral claws erupting from ground cracks, taut angular mummy bandage
 *   straps with dark-ink borders & stitches, and a shattering demonic eye rune for [악령 낙인].
 */
export const PRIEST_COLORS = {
  ink: 0x111217,
  charcoal: 0x22252f,
  slate: 0x3b4052,
  ivory: 0xf4f1ea,
  parchment: 0xe2d8c3,
  goldMuted: 0xc5a96a,
  goldPale: 0xe8d9ae,
  spiritDark: 0x043d2d,
  spirit: 0x16a34a,
  spiritGlow: 0x4ade80,
} as const;

const C = PRIEST_COLORS;
const TAU = Math.PI * 2;
const Z_STRETCH = 1.35;
const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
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

function setOp(obj: THREE.Object3D, op: number) {
  const v = clamp(op, 0, 1);
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      (child.material as THREE.MeshBasicMaterial).opacity =
        (child.userData.baseOpacity ?? 1) * v;
    }
  });
}

function tagOp(m: THREE.Mesh, base: number) {
  m.userData.baseOpacity = base;
  (m.material as THREE.MeshBasicMaterial).opacity = base;
  return m;
}

// ------------------------------------------------------------------ bespoke geometric primitives

/** Sharp architectural octagonal ring. */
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

/** Architectural octagonal disk. */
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

/** Tall Gothic cross silhouette (✚). */
function crossGeo(size: number, thickness = 0.18) {
  const w = size * thickness;
  const h = size;
  const arm = size * 0.56;
  const armY = size * 0.18;
  const s = new THREE.Shape();
  s.moveTo(-w, h * 0.65);
  s.lineTo(w, h * 0.65);
  s.lineTo(w, armY + w);
  s.lineTo(arm, armY + w);
  s.lineTo(arm, armY - w);
  s.lineTo(w, armY - w);
  s.lineTo(w, -h * 0.65);
  s.lineTo(-w, -h * 0.65);
  s.lineTo(-w, armY - w);
  s.lineTo(-arm, armY - w);
  s.lineTo(-arm, armY + w);
  s.lineTo(-w, armY + w);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Jagged curved spectral claw erupting upward (+Y). */
function clawGeo(height: number, width: number, curve: number) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.55, 0);
  s.lineTo(-width * 0.38, height * 0.42);
  s.lineTo(-width * 0.2 + curve * 0.35, height * 0.72);
  s.lineTo(curve, height);
  s.lineTo(width * 0.18 + curve * 0.55, height * 0.66);
  s.lineTo(width * 0.36, height * 0.35);
  s.lineTo(width * 0.5, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Rising jagged spirit flame/wisp tongue. */
function wispGeo(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.4, 0);
  s.lineTo(-w * 0.6, h * 0.35);
  s.lineTo(-w * 0.15, h * 0.55);
  s.lineTo(-w * 0.35, h * 0.78);
  s.lineTo(0, h);
  s.lineTo(w * 0.32, h * 0.72);
  s.lineTo(w * 0.12, h * 0.48);
  s.lineTo(w * 0.52, h * 0.26);
  s.lineTo(w * 0.32, 0);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Crisp 4-point star sparkle (✦). */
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

/** Builds a floating open scripture book (ivory pages + dark charcoal cover + gold trim + ink lines). */
function makeOpenBook(parent: THREE.Object3D, scale = 1, order = 5): THREE.Group {
  const g = new THREE.Group();
  const cover = tagOp(mesh(g, new THREE.PlaneGeometry(46 * scale, 26 * scale), C.ink, 0.95, order), 0.95);
  const goldTrim = tagOp(mesh(g, new THREE.PlaneGeometry(42 * scale, 22 * scale), C.goldMuted, 0.92, order + 1), 0.92);
  const leftPage = tagOp(mesh(g, new THREE.PlaneGeometry(18 * scale, 20 * scale), C.ivory, 0.98, order + 2), 0.98);
  leftPage.position.set(-10.5 * scale, 1 * scale, 0.3);
  leftPage.rotation.z = 0.08;
  const rightPage = tagOp(mesh(g, new THREE.PlaneGeometry(18 * scale, 20 * scale), C.parchment, 0.98, order + 2), 0.98);
  rightPage.position.set(10.5 * scale, 1 * scale, 0.3);
  rightPage.rotation.z = -0.08;
  const spine = tagOp(mesh(g, new THREE.PlaneGeometry(3.2 * scale, 22 * scale), C.goldPale, 0.95, order + 3), 0.95);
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

/** Builds a taut angular ivory mummy bandage strap with dark-ink border & green stitch marks. */
function makeBandageStrap(parent: THREE.Object3D, length: number, width: number, order = 4): THREE.Group {
  const g = new THREE.Group();
  const border = tagOp(mesh(g, new THREE.PlaneGeometry(length + 4, width + 3.6), C.ink, 0.94, order), 0.94);
  border.position.z = -0.15;
  tagOp(mesh(g, new THREE.PlaneGeometry(length, width), C.ivory, 0.96, order + 1), 0.96);
  const edge = tagOp(mesh(g, new THREE.PlaneGeometry(length, width * 0.22), C.spirit, 0.85, order + 2), 0.85);
  edge.position.set(0, -width * 0.28, 0.15);
  const stitchCount = Math.max(2, Math.floor(length / 26));
  for (let i = 0; i < stitchCount; i++) {
    const st = tagOp(mesh(g, new THREE.PlaneGeometry(5, 2.2), C.slate, 0.78, order + 2), 0.78);
    st.position.set(-length / 2 + 14 + i * (length / stitchCount), width * 0.2, 0.2);
    st.rotation.z = 0.4;
  }
  parent.add(g);
  return g;
}

/** Builds a flat octagonal cathedral floor seal with inscribed gothic cross. */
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
  const disk = tagOp(mesh(g, octagonDiskGeo(r), diskColor, 0.24, order - 1), 0.24);
  const outer = tagOp(mesh(g, octagonRingGeo(r - 9, r), outerColor, 0.94, order), 0.94);
  const mid = tagOp(mesh(g, octagonRingGeo(r * 0.62, r * 0.69), innerColor, 0.84, order), 0.84);
  const crossV = tagOp(mesh(g, new THREE.PlaneGeometry(Math.max(4, r * 0.08), r * 1.72), innerColor, 0.72, order), 0.72);
  const crossH = tagOp(mesh(g, new THREE.PlaneGeometry(r * 1.72, Math.max(4, r * 0.08)), innerColor, 0.72, order), 0.72);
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

/** Floating page & cross dust. */
function makePageParticles(parent: THREE.Object3D, count: number, seed: number, r: number, is3D: boolean, spiritTint = false) {
  const rand = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * TAU + rand() * 0.3;
    const rad = r * (0.25 + rand() * 0.7);
    const kind = i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle';
    const geo =
      kind === 'page'
        ? new THREE.PlaneGeometry(8 + rand() * 4, 11 + rand() * 4)
        : kind === 'cross'
          ? crossGeo(10 + rand() * 4)
          : sparkleGeo(7 + rand() * 4);
    const col = spiritTint
      ? i % 2 === 0 ? C.spiritGlow : C.ivory
      : kind === 'page' ? C.ivory : i % 2 === 0 ? C.goldPale : C.goldMuted;
    const m = tagOp(mesh(parent, geo, col, 0.9, 5), 0.9);
    const x0 = Math.cos(a) * rad;
    const y0 = 14 + rand() * 58;
    const z0 = is3D ? Math.sin(a) * rad * Z_STRETCH * 0.75 : 0;
    m.position.set(x0, y0, z0);
    return { m, x0, y0, z0, vy: 20 + rand() * 34, phase: rand() * TAU, kind };
  });
}

// ------------------------------------------------------------------ Z: 성서의 구절 (TARGETED ENEMY STRIKE)

function scriptureVerse(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = ev.hitbox.rangeX || 70;
  const beat = Math.max(0.12, ev.intervalSec);

  // Flat XZ octagonal sigil directly beneath the targeted enemy
  const seal = makeFloorSeal(root, r, C.goldMuted, C.ivory, C.charcoal, is3D, -2);

  // Floating open scripture tome snapping open directly overhead
  const book = makeOpenBook(root, 0.95, 5);
  book.position.set(0, 116, 0);

  // Two vertical judgment light pillars slamming down directly onto the enemy
  const beamOuter = tagOp(mesh(root, new THREE.PlaneGeometry(54, 138), C.goldMuted, 0.34, 1), 0.34);
  beamOuter.position.set(0, 69, 0);
  const beamCore = tagOp(mesh(root, new THREE.PlaneGeometry(20, 138), C.ivory, 0.94, 3), 0.94);
  beamCore.position.set(0, 69, 0);
  const crossFlash = tagOp(mesh(root, crossGeo(44, 0.16), C.goldPale, 0.95, 4), 0.95);
  crossFlash.position.set(0, 56, is3D ? 4 : 0);

  const pages = makePageParticles(root, 10, ev.x + ev.y, r * 0.9, is3D, false);

  const dur = 0.85;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.44, dur);
      const strike1 = ease(clamp(t / 0.12, 0, 1));
      const beat2 = clamp((t - beat) / 0.18, 0, 1);
      const pulse = 1 + (beat2 > 0 ? Math.sin(beat2 * Math.PI) * 0.45 : 0);

      seal.scale.setScalar(0.65 + ease(clamp(t / 0.25, 0, 1)) * 0.42);
      setOp(seal, op);

      book.position.y = 126 - strike1 * 12 + Math.sin(t * 6) * 3;
      book.scale.set(0.55 + strike1 * 0.55, 0.95, 1);
      setOp(book, fadeOut(t, 0.52, dur));

      beamOuter.scale.set(pulse * (0.7 + (1 - clamp(t / dur, 0, 1)) * 0.35), strike1, 1);
      beamCore.scale.set(pulse * (0.95 - clamp(t / dur, 0, 1) * 0.5), strike1, 1);
      setOp(beamOuter, op * 0.9);
      setOp(beamCore, fadeOut(t, 0.28, 0.72));

      crossFlash.scale.setScalar((0.5 + strike1 * 0.75) * pulse);
      setOp(crossFlash, fadeOut(t, 0.22, 0.65));

      for (const p of pages) {
        const k = clamp(t / dur, 0, 1);
        p.m.position.y = p.y0 + p.vy * k;
        if (p.kind === 'page') p.m.rotation.z = Math.sin(t * 5 + p.phase) * 0.5;
        setOp(p.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ X: 악령의 손아귀 (JAGGED SPECTRAL CLAWS)

function spiritGrasp(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const cx = ev.hitbox.rangeX * 0.52;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 85 : ev.hitbox.halfZ;
  const maxR = Math.min(108, halfZ * (is3D ? Z_STRETCH * 0.76 : 1));

  // Flat XZ dark-emerald cracked octagonal abyssal seal
  const seal = makeFloorSeal(root, maxR, C.spirit, C.spiritGlow, C.spiritDark, is3D, -2);
  seal.position.x = cx;

  // 5 jagged skeletal emerald-black spectral claws erupting from the ground and clenching inward
  const claws = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * TAU + 0.3;
    const rad = maxR * 0.78;
    const wrap = new THREE.Group();
    const x0 = cx + Math.cos(a) * rad;
    const z0 = is3D ? Math.sin(a) * rad : 0;
    wrap.position.set(x0, 0, z0);

    const outer = tagOp(mesh(wrap, clawGeo(96 + (i % 2) * 18, 22, -Math.cos(a) * 26), C.ink, 0.94, 2), 0.94);
    const inner = tagOp(mesh(wrap, clawGeo(86 + (i % 2) * 16, 14, -Math.cos(a) * 22), C.spirit, 0.96, 3), 0.96);
    const edge = tagOp(mesh(wrap, clawGeo(68 + (i % 2) * 14, 7, -Math.cos(a) * 16), C.spiritGlow, 0.92, 4), 0.92);
    outer.position.z = -0.2;
    inner.position.z = 0;
    edge.position.z = 0.2;
    root.add(wrap);
    return { wrap, x0, z0, tiltDir: Math.cos(a) >= 0 ? 1 : -1, delay: i * 0.03 };
  });

  // Rising ominous emerald spirit wisps
  const rand = rng(ev.x + 71);
  const wisps = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const rad = maxR * (0.2 + rand() * 0.65);
    const m = tagOp(mesh(root, wispGeo(18 + rand() * 10, 46 + rand() * 28), i % 2 === 0 ? C.spirit : C.spiritGlow, 0.85, 3), 0.85);
    const x0 = cx + Math.cos(a) * rad;
    const z0 = is3D ? Math.sin(a) * rad : 0;
    m.position.set(x0, 2, z0);
    return { m, x0, z0, vy: 32 + rand() * 28, phase: rand() * TAU };
  });

  const sparks = makePageParticles(root, 10, ev.x + 19, maxR * 0.85, is3D, true);
  sparks.forEach((sp) => {
    sp.x0 += cx;
    sp.m.position.x = sp.x0;
  });

  const dur = 1.15;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.62, dur);
      seal.scale.setScalar(0.6 + ease(clamp(t / 0.25, 0, 1)) * 0.45);
      setOp(seal, op);

      for (const cl of claws) {
        const local = ease(clamp((t - cl.delay) / 0.22, 0, 1));
        const clench = ease(clamp((t - 0.16 - cl.delay) / 0.35, 0, 1));
        cl.wrap.scale.set(1, 0.05 + local * 0.98, 1);
        // Clench inward toward center of hitbox
        cl.wrap.position.x = cl.x0 + (cx - cl.x0) * clench * 0.34;
        cl.wrap.rotation.z = cl.tiltDir * clench * 0.26;
        setOp(cl.wrap, op);
      }

      for (const w of wisps) {
        const k = clamp(t / dur, 0, 1);
        w.m.position.y = 4 + w.vy * k;
        w.m.scale.set(0.85 + Math.sin(t * 7 + w.phase) * 0.18, 0.6 + k * 0.55, 1);
        setOp(w.m, op * 0.86);
      }

      for (const sp of sparks) {
        sp.m.position.y = sp.y0 + sp.vy * clamp(t / dur, 0, 1);
        setOp(sp.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ C 궁: 금서의 봉인식 (CATHEDRAL SEAL + X-BANDAGES)

function sealRite(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const reach = ev.hitbox.rangeX;
  const cx = reach * 0.48;
  const laneR = Math.min(148, (ctx.laneBottom - ctx.laneTop) * 0.72);

  // Wide monochrome-gold octagonal cathedral floor seal
  const seal = makeFloorSeal(root, laneR, C.goldMuted, C.ivory, C.charcoal, is3D, -2);
  seal.position.x = cx;
  const innerSeal = makeFloorSeal(root, laneR * 0.48, C.spirit, C.goldPale, C.spiritDark, is3D, -1);
  innerSeal.position.x = cx;

  // Phase 1: Erupting green spirit wisps & claws trapped inside the seal
  const wisps = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU;
    const rad = laneR * 0.55;
    const m = tagOp(mesh(root, wispGeo(24, 92), i % 2 === 0 ? C.spirit : C.spiritGlow, 0.85, 2), 0.85);
    m.position.set(cx + Math.cos(a) * rad, 4, is3D ? Math.sin(a) * rad : 0);
    return { m, phase: a };
  });

  // Phase 2: Taut angular X-shaped ivory mummy bandage straps snapping shut across the sealing volume!
  const xStraps = [
    { rotZ: 0.42, rotY: 0, y: 66, z: is3D ? 36 : 0 },
    { rotZ: -0.42, rotY: 0, y: 66, z: is3D ? 36 : 0 },
    { rotZ: 0.42, rotY: 0, y: 66, z: is3D ? -36 : 0 },
    { rotZ: -0.42, rotY: 0, y: 66, z: is3D ? -36 : 0 },
  ].map((spec) => {
    const strap = makeBandageStrap(root, laneR * 1.65, 13, 4);
    strap.position.set(cx, spec.y, spec.z);
    strap.rotation.z = spec.rotZ;
    strap.rotation.y = spec.rotY;
    return strap;
  });

  // Descending monochrome-gold cathedral cross pillar & overhead Forbidden Tome
  const pillar = tagOp(mesh(root, new THREE.PlaneGeometry(54, 210), C.goldPale, 0.28, 1), 0.28);
  pillar.position.set(cx, 105, 0);
  const cross = tagOp(mesh(root, crossGeo(78, 0.16), C.ivory, 0.94, 5), 0.94);
  cross.position.set(cx, 80, is3D ? 6 : 0);
  const book = makeOpenBook(root, 1.35, 5);
  book.position.set(cx, 146, 0);

  const pages = makePageParticles(root, 18, ev.x + 109, laneR * 0.95, is3D, false);
  pages.forEach((p) => {
    p.x0 += cx;
    p.m.position.x = p.x0;
  });

  const dur = 1.5;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.88, dur);
      const sealGrow = ease(clamp(t / 0.26, 0, 1));
      const lockIn = ease(clamp((t - 0.18) / 0.24, 0, 1));

      seal.scale.setScalar(0.6 + sealGrow * 0.45);
      innerSeal.scale.setScalar(0.5 + sealGrow * 0.55);
      setOp(seal, op);
      setOp(innerSeal, op * fadeOut(t, 0.55, 1.15));

      for (const w of wisps) {
        const up = ease(clamp(t / 0.25, 0, 1));
        const crush = 1 - lockIn * 0.65;
        w.m.scale.set(1, (0.2 + up * 0.95) * crush, 1);
        setOp(w.m, fadeOut(t, 0.42, 0.92));
      }

      xStraps.forEach((st, i) => {
        const appear = ease(clamp((t - 0.14 - i * 0.03) / 0.16, 0, 1));
        st.scale.set(appear, 1, 1);
        setOp(st, op);
      });

      setOp(pillar, op * 0.9);
      cross.position.y = 104 - lockIn * 24;
      cross.scale.setScalar(0.65 + lockIn * 0.45);
      setOp(cross, op);
      book.position.y = 158 - lockIn * 14 + Math.sin(t * 5) * 2;
      book.scale.setScalar(0.75 + lockIn * 0.3);
      setOp(book, op);

      for (const p of pages) {
        p.m.position.y = p.y0 + p.vy * clamp(t / dur, 0, 1);
        if (p.kind === 'page') p.m.rotation.z = Math.sin(t * 4.5 + p.phase) * 0.5;
        setOp(p.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ A: 붕대 결박 (TAUT ANGULAR BANDAGE STRAPS)

function bandageBind(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const distX = ev.toX - ev.x;

  // Flat XZ bind seal at origin
  const originSeal = makeFloorSeal(root, 58, C.spirit, C.ivory, C.spiritDark, is3D, -2);

  // Two taut angular ivory mummy bandage straps snapping straight from origin to retreat point
  const len = Math.max(85, Math.abs(distX));
  const strapMain = makeBandageStrap(root, len, 12, 4);
  strapMain.position.set(distX / 2, 42, 0);
  strapMain.rotation.z = distX >= 0 ? -0.1 : 0.1;

  const strapCross = makeBandageStrap(root, 118, 11, 4);
  strapCross.position.set(0, 40, is3D ? 12 : 0);
  strapCross.rotation.z = 0.52;

  const strapCross2 = makeBandageStrap(root, 118, 11, 4);
  strapCross2.position.set(0, 40, is3D ? -12 : 0);
  strapCross2.rotation.z = -0.52;

  const wisps = makePageParticles(root, 8, ev.x + ev.toX, 68, is3D, true);

  const dur = 0.95;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.45, dur);
      const snap = ease(clamp(t / 0.16, 0, 1));
      originSeal.scale.setScalar(0.6 + snap * 0.52);
      setOp(originSeal, op);

      strapMain.scale.set(snap, 1, 1);
      strapCross.scale.set(snap, 1, 1);
      strapCross2.scale.set(snap, 1, 1);
      setOp(strapMain, op);
      setOp(strapCross, op);
      setOp(strapCross2, op);

      for (const w of wisps) {
        w.m.position.y = w.y0 + w.vy * clamp(t / dur, 0, 1);
        setOp(w.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ B: 성서의 기도 (ORGAN-PIPE CATHEDRAL SUNBEAMS)

function scripturePrayer(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = 98;

  const seal = makeFloorSeal(root, r, C.goldMuted, C.goldPale, C.charcoal, is3D, -2);
  const book = makeOpenBook(root, 1.05, 5);
  book.position.set(0, 128, 0);

  // 6 vertical organ-pipe cathedral sunbeam shafts descending around the Priest
  const shafts = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU + Math.PI / 6;
    const rad = r * 0.72;
    const h = 155 + (i % 2) * 32;
    const m = tagOp(mesh(root, new THREE.PlaneGeometry(18 + (i % 2) * 8, h), i % 2 === 0 ? C.goldPale : C.ivory, 0.36, 2), 0.36);
    m.position.set(Math.cos(a) * rad, h / 2, is3D ? Math.sin(a) * rad * Z_STRETCH * 0.72 : 0);
    return m;
  });

  const particles = makePageParticles(root, 14, ev.x + 151, r * 0.85, is3D, false);

  const dur = 1.2;
  return {
    root,
    duration: dur,
    update(t) {
      const op = fadeOut(t, 0.65, dur);
      const grow = ease(clamp(t / 0.28, 0, 1));
      seal.scale.setScalar(0.6 + grow * 0.45);
      setOp(seal, op);
      book.position.y = 136 - grow * 10 + Math.sin(t * 4) * 3;
      book.scale.setScalar(0.75 + grow * 0.3);
      setOp(book, op);

      shafts.forEach((sh, i) => {
        const s = ease(clamp((t - i * 0.03) / 0.26, 0, 1));
        sh.scale.set(1, s, 1);
        setOp(sh, op * (0.78 + Math.sin(t * 4 + i) * 0.18));
      });

      for (const p of particles) {
        p.m.position.y = p.y0 + p.vy * clamp(t / dur, 0, 1);
        setOp(p.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ D: 침묵의 성역 (OCTAGONAL SEAL + 8 WARD PILLARS)

function silentSanctuary(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = ev.radius;

  // Flat XZ monochrome-gold octagonal sanctuary floor seal
  const seal = makeFloorSeal(root, r, C.goldMuted, C.ivory, C.charcoal, is3D, -2);

  // 8 upright runic muted-gold ward pillars standing on the vertices (true 3D depth occlusion!)
  const pillars = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU + Math.PI / 8;
    const x = Math.cos(a) * r;
    const z = is3D ? Math.sin(a) * r : 0;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = tagOp(mesh(g, new THREE.PlaneGeometry(8, 38), C.goldMuted, 0.85, 2), 0.85);
    body.position.y = 19;
    const topCross = tagOp(mesh(g, crossGeo(14, 0.22), C.goldPale, 0.92, 3), 0.92);
    topCross.position.y = 44;
    root.add(g);
    return { g, topCross, phase: i * 0.8 };
  });

  const particles = makePageParticles(root, 12, ev.x + 199, r * 0.88, is3D, false);

  const dur = ev.sec;
  return {
    root,
    duration: dur,
    update(t) {
      const fadeIn = ease(clamp(t / 0.3, 0, 1));
      const endFade = fadeOut(t, dur - 0.55, dur);
      const op = fadeIn * endFade;
      seal.scale.setScalar(1 + Math.sin(t * 2.2) * 0.02);
      setOp(seal, op);

      for (const pl of pillars) {
        pl.topCross.position.y = 44 + Math.sin(t * 3 + pl.phase) * 3;
        setOp(pl.g, op);
      }

      for (const p of particles) {
        p.m.position.y = p.y0 + Math.sin(t * 1.8 + p.phase) * 12;
        if (p.kind === 'page') p.m.rotation.z = Math.sin(t * 2.4 + p.phase) * 0.35;
        setOp(p.m, op * 0.85);
      }
    },
  };
}

function sanctuaryExpiry(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 44 : -ev.y + 44, 0);
  const is3D = !!ctx.is3D;
  const ring = tagOp(mesh(root, octagonRingGeo(26, 42), C.goldPale, 0.95, 3), 0.95);
  const cross = tagOp(mesh(root, crossGeo(68, 0.16), C.ivory, 0.95, 4), 0.95);
  if (is3D) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -38;
  }
  const pages = makePageParticles(root, 14, ev.x * 1.7 + ev.y, 130, is3D, false);
  const dur = 0.85;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.25, dur);
      ring.scale.setScalar(0.5 + ease(p) * 3.8);
      cross.scale.setScalar(0.6 + ease(p) * 1.25);
      setOp(ring, op);
      setOp(cross, op);
      for (const pg of pages) {
        pg.m.position.y = pg.y0 + pg.vy * ease(p) * 1.4;
        setOp(pg.m, op);
      }
    },
  };
}

// ------------------------------------------------------------------ bloom: 악령 낙인 폭발 (DEMONIC EYE RUNE)

function spiritBrandBurst(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 52 : -ev.y + 52, 0);
  const is3D = !!ctx.is3D;

  // Sharp demonic diamond eye snapping open & shattering
  const seal = tagOp(mesh(root, octagonRingGeo(18, 28), C.goldMuted, 0.92, 2), 0.92);
  const iris = tagOp(mesh(root, sparkleGeo(26), C.spiritGlow, 0.96, 4), 0.96);
  const pupil = tagOp(mesh(root, new THREE.PlaneGeometry(6, 26), C.ink, 0.98, 5), 0.98);

  const shards = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * TAU;
    const m = tagOp(mesh(root, clawGeo(26, 9, 4), i % 2 === 0 ? C.spirit : C.ink, 0.94, 3), 0.94);
    m.rotation.z = a - Math.PI / 2;
    return { m, vx: Math.cos(a) * 95, vy: Math.sin(a) * 95, vz: is3D ? Math.sin(a * 2) * 48 : 0 };
  });

  const dur = 0.8;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.3, dur);
      const burst = ease(p);
      seal.scale.setScalar(0.6 + burst * 2.1);
      iris.scale.setScalar(0.6 + burst * 1.45);
      pupil.scale.set(1 - burst * 0.6, 0.8 + burst * 0.8, 1);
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
