import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 큐피드 (Cupid) procedural skill effects for SolarisVFX (2D overlay & 3D PerspectiveCamera).
 *
 * Palette from concept art: crimson / rose / coral / pink / blush / pastel gold / white / dark rose ink.
 * 1st-job restrained scale: crisp small hearts, silk ribbons, feathers and ballet floor rings (no giant wings).
 * In 3D (`ctx.is3D`), ground circles lie flat on the XZ floor (`rotation.x = -Math.PI / 2`, `y = 2`),
 * while ribbons, arrows, feathers and heart bursts occupy true 3D Z depth (`× 1.35`).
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

/** Flat tapered ribbon segment. */
function ribbonGeo(len: number, wStart: number, wEnd: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -wStart / 2);
  s.lineTo(len, -wEnd / 2);
  s.lineTo(len, wEnd / 2);
  s.lineTo(0, wStart / 2);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}

/** Simple soft feather blade pointing +Y. */
function featherGeo(len: number, wid: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wid, len * 0.45, 0, len);
  s.quadraticCurveTo(-wid * 0.65, len * 0.5, 0, 0);
  return new THREE.ShapeGeometry(s, 6);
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
  const m = mesh(parent, new THREE.RingGeometry(inner, outer, 32), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 2;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

/** Returns a flat ground ellipse/circle disk. */
function floorDisk(parent: THREE.Object3D, r: number, color: number, opacity: number, is3D: boolean, order = -3) {
  const m = mesh(parent, new THREE.CircleGeometry(r, 28), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 1.5;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

function setMatOpacity(obj: THREE.Mesh, op: number) {
  (obj.material as THREE.MeshBasicMaterial).opacity = op;
}

// ------------------------------------------------------------------ projectile: 하트 연사 / 붉은 매듭 화살

function heartArrow(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>, _ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;

  const isKnot = ev.vfxId === 'cupid_red_knot';
  const shaftLen = isKnot ? 52 : 34;
  const shaft = mesh(root, new THREE.PlaneGeometry(shaftLen, isKnot ? 6 : 4), isKnot ? C.crimson : C.gold, 0.95, 2);
  shaft.position.x = -shaftLen * 0.45;
  const glow = mesh(root, new THREE.PlaneGeometry(shaftLen + 14, isKnot ? 16 : 10), isKnot ? C.rose : C.pink, 0.45, 1);
  glow.position.x = -shaftLen * 0.5;

  const head = mesh(root, heartGeo(isKnot ? 19 : 13, true), isKnot ? C.crimson : C.rose, 1, 3);
  head.position.x = 6;
  const core = mesh(root, heartGeo(isKnot ? 11 : 7, true), C.white, 0.95, 4);
  core.position.x = 7;

  // Fletching feathers
  const f1 = mesh(root, featherGeo(14, 5), C.blush, 0.9, 2);
  f1.position.set(-shaftLen + 8, 2, 0);
  f1.rotation.z = Math.PI * 0.62;
  const f2 = mesh(root, featherGeo(14, 5), C.pink, 0.9, 2);
  f2.position.set(-shaftLen + 8, -2, 0);
  f2.rotation.z = Math.PI * 0.38;

  // Trailing silk ribbons for 붉은 매듭 화살
  const tails: THREE.Mesh[] = [];
  if (isKnot) {
    for (let i = 0; i < 4; i++) {
      const seg = mesh(root, ribbonGeo(18, 6 - i * 0.9, 4.5 - i * 0.8), i % 2 === 0 ? C.crimson : C.rose, 0.88 - i * 0.14, 1);
      seg.position.set(-shaftLen + 4 - i * 15, 0, 0);
      tails.push(seg);
    }
  }

  const speed = Math.abs(ev.vx);
  const startX = ev.x;
  const dur = Math.max(0.12, ev.life);

  return {
    root,
    duration: dur + 0.08,
    update(t) {
      const travel = Math.min(dur, t) * speed * ev.facing;
      root.position.x = startX + travel;
      const op = fadeOut(t, dur - 0.05, dur + 0.08);
      setMatOpacity(shaft, 0.95 * op);
      setMatOpacity(glow, 0.45 * op);
      setMatOpacity(head, op);
      setMatOpacity(core, 0.95 * op);
      setMatOpacity(f1, 0.9 * op);
      setMatOpacity(f2, 0.9 * op);
      tails.forEach((seg, i) => {
        seg.position.y = Math.sin(t * 22 - i * 1.15) * (4 + i * 2);
        seg.rotation.z = Math.cos(t * 22 - i * 1.15) * 0.25 + Math.PI;
        setMatOpacity(seg, (0.88 - i * 0.14) * op);
      });
    },
  };
}

// ------------------------------------------------------------------ impact

function cupidImpact(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 42 : -ev.y + 42, 0);
  const isKnot = ev.vfxId === 'cupid_red_knot';
  const ring = mesh(root, new THREE.RingGeometry(8, isKnot ? 16 : 12, 20), isKnot ? C.crimson : C.pink, 0.95, 2);
  const heart = mesh(root, heartGeo(isKnot ? 24 : 16), isKnot ? C.rose : C.coral, 0.95, 3);
  const sparks: Array<{ m: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
  const rand = rng(ev.x + ev.y * 1.7);
  for (let i = 0; i < (isKnot ? 8 : 5); i++) {
    const a = (i / (isKnot ? 8 : 5)) * TAU + rand() * 0.4;
    const sp = mesh(root, ribbonGeo(10, 3.5, 1), i % 2 === 0 ? C.gold : C.rose, 0.9, 2);
    sp.rotation.z = a;
    sparks.push({ m: sp, vx: Math.cos(a) * (80 + rand() * 70), vy: Math.sin(a) * (80 + rand() * 60), vz: ctx.is3D ? (rand() - 0.5) * 90 : 0 });
  }
  const dur = 0.34;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = 1 - p;
      ring.scale.setScalar(0.5 + ease(p) * (isKnot ? 2.4 : 1.7));
      setMatOpacity(ring, op * 0.9);
      heart.scale.setScalar(0.7 + ease(p) * 1.2);
      setMatOpacity(heart, op);
      for (const s of sparks) {
        s.m.position.set(s.vx * p * 0.65, s.vy * p * 0.65, s.vz * p * 0.65);
        setMatOpacity(s.m, op);
      }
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
  const beat = Math.max(0.08, ev.intervalSec);

  // Ground ribbon-crest circle at feet (XZ floor in 3D)
  const crest = floorRing(root, 44, 58, C.gold, 0.9, is3D, -1);
  const floorLane = mesh(root, new THREE.PlaneGeometry(reach, spanZ * 1.65), C.crimson, 0.16, -3);
  floorLane.position.x = reach / 2;
  if (is3D) {
    floorLane.rotation.x = -Math.PI / 2;
    floorLane.position.y = 2;
  }

  // Twin high-speed piercing beams
  const beam1 = mesh(root, new THREE.PlaneGeometry(reach + 40, 24), C.crimson, 0.92, 3);
  beam1.position.set(reach / 2, 48, 0);
  const beamCore = mesh(root, new THREE.PlaneGeometry(reach + 50, 9), C.white, 0.98, 4);
  beamCore.position.set(reach / 2, 48, 0);
  const beam2 = mesh(root, new THREE.PlaneGeometry(reach + 30, 34), C.pink, 0.6, 2);
  beam2.position.set(reach / 2, 48, 0);

  // Diagonal taut ribbons snapping outward on hit 2
  const ribbons: Array<{ m: THREE.Mesh; z: number; tilt: number }> = [];
  for (let i = 0; i < 6; i++) {
    const z = is3D ? ((i / 5) - 0.5) * spanZ * 1.7 : 0;
    const tilt = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 3) * 0.14);
    const m = mesh(root, ribbonGeo(reach * 0.9, 9, 4), i % 2 === 0 ? C.rose : C.gold, 0.9, 3);
    m.position.set(20, 48 + (i - 2.5) * 14, z);
    m.rotation.z = tilt;
    ribbons.push({ m, z, tilt });
  }

  // Heart crest bursting down the lane
  const bigHeart = mesh(root, heartGeo(48, true), C.rose, 0.95, 4);
  bigHeart.position.set(60, 48, 0);
  const bigHeartCore = mesh(root, heartGeo(28, true), C.blush, 0.95, 5);
  bigHeartCore.position.set(60, 48, 0);

  // Ground impact rings along X
  const hitRings = [0.35, 0.65, 0.9].map((ratio) => {
    const r = floorRing(root, 18, 28, ratio > 0.6 ? C.gold : C.rose, 0.9, is3D, -1);
    r.position.x = reach * ratio;
    return r;
  });

  const dur = 0.72;
  return {
    root,
    duration: dur,
    update(t) {
      const p1 = ease(clamp(t / 0.14, 0, 1));
      const snap = clamp((t - beat) / 0.35, 0, 1);
      const op = fadeOut(t, 0.32, dur);

      crest.scale.setScalar(0.5 + ease(clamp(t / 0.4, 0, 1)) * 1.9);
      setMatOpacity(crest, 0.85 * op);
      setMatOpacity(floorLane, 0.18 * op);

      beam1.scale.set(p1, 0.55 + Math.sin(clamp(t / 0.25, 0, 1) * Math.PI) * 0.9, 1);
      beamCore.scale.set(p1, 0.6 + (1 - snap) * 0.7, 1);
      beam2.scale.set(p1, 0.5 + ease(snap) * 1.3, 1);
      setMatOpacity(beam1, 0.9 * op);
      setMatOpacity(beamCore, 0.98 * fadeOut(t, 0.2, 0.55));
      setMatOpacity(beam2, 0.55 * op);

      ribbons.forEach((rb, i) => {
        const s = ease(clamp((t - i * 0.02) / 0.18, 0, 1));
        rb.m.scale.x = s;
        rb.m.position.y = 48 + (i - 2.5) * (14 + ease(snap) * 26);
        rb.m.rotation.z = rb.tilt * (1 + ease(snap) * 0.6);
        setMatOpacity(rb.m, 0.88 * op);
      });

      const hx = 40 + ease(clamp(t / 0.28, 0, 1)) * (reach - 80);
      bigHeart.position.x = hx;
      bigHeartCore.position.x = hx;
      const hs = 0.7 + ease(snap) * 0.9;
      bigHeart.scale.setScalar(hs);
      bigHeartCore.scale.setScalar(hs);
      setMatOpacity(bigHeart, 0.95 * fadeOut(t, 0.28, 0.64));
      setMatOpacity(bigHeartCore, 0.95 * fadeOut(t, 0.24, 0.54));

      hitRings.forEach((r, i) => {
        const rp = clamp((t - beat * (0.4 + i * 0.25)) / 0.32, 0, 1);
        r.scale.setScalar(0.35 + ease(rp) * 2.2);
        setMatOpacity(r, rp > 0 ? (1 - rp) * 0.85 : 0);
      });
    },
  };
}

// ------------------------------------------------------------------ A: 발레 스텝

function balletStep(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const distX = ev.toX - ev.x;

  // Ballet floor circle at origin
  const originDisk = floorDisk(root, 44, C.pink, 0.28, is3D, -3);
  const originRing = floorRing(root, 36, 46, C.gold, 0.95, is3D, -2);

  // Fluttering ribbon arc linking origin → destination
  const arcSegments: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const seg = mesh(root, ribbonGeo(34, 8, 5), i % 2 === 0 ? C.pink : C.gold, 0.9, 2);
    arcSegments.push(seg);
  }

  // Feathers swirling upward
  const rand = rng(ev.x * 0.7 + ev.toX * 1.1);
  const feathers = Array.from({ length: 7 }, (_, i) => {
    const m = mesh(root, featherGeo(16, 6), i % 2 === 0 ? C.white : C.pink, 0.92, 3);
    const a = (i / 7) * TAU;
    return {
      m,
      x0: Math.cos(a) * 18,
      z0: is3D ? Math.sin(a) * 24 : 0,
      vy: 45 + rand() * 55,
      sway: 14 + rand() * 18,
      phase: rand() * TAU,
    };
  });

  const dur = 0.52;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = 1 - p;
      originDisk.scale.setScalar(0.6 + ease(p) * 1.15);
      originRing.scale.setScalar(0.5 + ease(p) * 1.55);
      setMatOpacity(originDisk, 0.28 * op);
      setMatOpacity(originRing, 0.9 * op);

      arcSegments.forEach((seg, i) => {
        const u = i / arcSegments.length;
        const px = distX * u;
        const py = 28 + Math.sin(u * Math.PI) * 32;
        const pz = is3D ? Math.sin(u * Math.PI * 2 + t * 8) * 18 : 0;
        seg.position.set(px, py, pz);
        seg.rotation.z = Math.cos(u * Math.PI) * 0.4 + (distX < 0 ? Math.PI : 0);
        setMatOpacity(seg, 0.9 * fadeOut(t, u * 0.16, dur));
      });

      for (const f of feathers) {
        f.m.position.set(f.x0 + Math.sin(t * 9 + f.phase) * f.sway, 16 + f.vy * p, f.z0);
        f.m.rotation.z = Math.sin(t * 8 + f.phase) * 0.65;
        setMatOpacity(f.m, op);
      }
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
  const r = Math.min(110, halfZ * (is3D ? Z_STRETCH * 0.8 : 1));

  // Flat base circle on the floor
  const baseDisk = floorDisk(root, r, C.crimson, 0.2, is3D, -3);
  baseDisk.position.x = cx;
  const baseRing = floorRing(root, r - 10, r, C.rose, 0.92, is3D, -2);
  baseRing.position.x = cx;

  // Coiling 3D ribbons spiraling inward
  const bands: Array<{ m: THREE.Mesh; angle0: number; y0: number; radius: number }> = [];
  for (let i = 0; i < 8; i++) {
    const m = mesh(root, ribbonGeo(48, 9, 4), i % 2 === 0 ? C.crimson : C.pink, 0.92, 3);
    bands.push({ m, angle0: (i / 8) * TAU, y0: 14 + (i % 4) * 18, radius: r * 0.92 });
  }

  const dur = 0.56;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.24, dur);
      const squeeze = 1 - ease(clamp(t / 0.36, 0, 1)) * 0.58;
      baseDisk.scale.setScalar(squeeze + 0.12);
      baseRing.scale.setScalar(squeeze + 0.18);
      setMatOpacity(baseDisk, 0.22 * op);
      setMatOpacity(baseRing, 0.9 * op);

      for (const b of bands) {
        const a = b.angle0 + t * 9.5;
        const rad = b.radius * squeeze;
        const z = is3D ? Math.sin(a) * rad : 0;
        const x = cx + Math.cos(a) * rad;
        const y = b.y0 + ease(p) * 28;
        b.m.position.set(x, y, z);
        if (is3D) b.m.rotation.y = -a + Math.PI / 2;
        else b.m.rotation.z = a + Math.PI / 2;
        setMatOpacity(b.m, 0.92 * op);
      }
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
  const beat = Math.max(0.12, ev.intervalSec);
  const hits = Math.max(1, ev.hits);
  const dur = beat * hits + 0.22;

  // Spinning ballet floor circle
  const floorBase = floorRing(root, 40, 52, C.pink, 0.9, is3D, -2);
  const floorInner = floorRing(root, 18, 25, C.gold, 0.9, is3D, -1);

  // Orbiting ribbon vortex around caster
  const ribbons = Array.from({ length: 4 }, (_, i) => {
    const m = mesh(root, ribbonGeo(46, 9, 3), i % 2 === 0 ? C.gold : C.rose, 0.9, 3);
    return { m, a0: (i / 4) * TAU, y: 22 + i * 16 };
  });

  // 5 rapid heart-arrow tracer streaks
  const streaks = Array.from({ length: hits }, (_, i) => {
    const line = mesh(root, new THREE.PlaneGeometry(reach, 8), i === hits - 1 ? C.crimson : C.pink, 0, 4);
    line.position.set(reach / 2 + 12, 42 + ((i % 3) - 1) * 14, is3D ? ((i % 3) - 1) * 28 : 0);
    const tip = mesh(root, heartGeo(i === hits - 1 ? 26 : 16, true), i === hits - 1 ? C.gold : C.rose, 0, 5);
    tip.position.set(30, line.position.y, line.position.z);
    return { line, tip, fireAt: i * beat + 0.04, isFinal: i === hits - 1 };
  });

  return {
    root,
    duration: dur,
    update(t) {
      const endFade = fadeOut(t, dur - 0.2, dur);
      floorBase.scale.setScalar(0.85 + Math.sin(t * 14) * 0.12);
      floorInner.scale.setScalar(0.8 + Math.cos(t * 18) * 0.16);
      setMatOpacity(floorBase, 0.85 * endFade);
      setMatOpacity(floorInner, 0.9 * endFade);

      for (const rb of ribbons) {
        const a = rb.a0 + t * 14;
        rb.m.position.set(Math.cos(a) * 44, rb.y, is3D ? Math.sin(a) * 58 : 0);
        if (is3D) rb.m.rotation.y = -a + Math.PI / 2;
        else rb.m.rotation.z = a;
        setMatOpacity(rb.m, 0.88 * endFade);
      }

      for (const s of streaks) {
        const local = t - s.fireAt;
        if (local < 0 || local > 0.26) {
          setMatOpacity(s.line, 0);
          setMatOpacity(s.tip, 0);
          continue;
        }
        const sp = clamp(local / 0.16, 0, 1);
        const op = 1 - clamp(local / 0.26, 0, 1);
        s.line.scale.set(ease(sp), s.isFinal ? 1.8 : 1, 1);
        s.tip.position.x = 24 + ease(sp) * (reach - 40);
        setMatOpacity(s.line, (s.isFinal ? 0.95 : 0.72) * op);
        setMatOpacity(s.tip, op);
      }
    },
  };
}

// ------------------------------------------------------------------ bloom: 매듭 절단!

function knotSever(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 48 : -ev.y + 48, 0);
  const scale = 0.85 + ev.stacks * 0.22;
  const ring = mesh(root, new THREE.RingGeometry(14, 24, 24), C.crimson, 0.95, 3);
  const goldRing = mesh(root, new THREE.RingGeometry(8, 13, 24), C.gold, 0.95, 4);

  // Two snapping ribbon halves flying apart
  const leftHalf = mesh(root, ribbonGeo(36 * scale, 10, 3), C.crimson, 0.95, 4);
  leftHalf.rotation.z = Math.PI * 0.85;
  const rightHalf = mesh(root, ribbonGeo(36 * scale, 10, 3), C.rose, 0.95, 4);
  rightHalf.rotation.z = -Math.PI * 0.15;

  const hearts = Array.from({ length: 4 + ev.stacks * 2 }, (_, i) => {
    const a = (i / (4 + ev.stacks * 2)) * TAU;
    const m = mesh(root, heartGeo(11 + ev.stacks * 2), i % 2 === 0 ? C.gold : C.pink, 0.95, 4);
    return { m, vx: Math.cos(a) * 95 * scale, vy: Math.sin(a) * 95 * scale, vz: ctx.is3D ? Math.sin(a * 2) * 55 : 0 };
  });

  const dur = 0.48;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = 1 - p;
      ring.scale.setScalar((0.5 + ease(p) * 2.5) * scale);
      goldRing.scale.setScalar((0.4 + ease(p) * 1.9) * scale);
      setMatOpacity(ring, op * 0.95);
      setMatOpacity(goldRing, op * 0.9);
      leftHalf.position.set(-ease(p) * 56 * scale, ease(p) * 24, 0);
      rightHalf.position.set(ease(p) * 56 * scale, -ease(p) * 24, 0);
      setMatOpacity(leftHalf, op);
      setMatOpacity(rightHalf, op);
      for (const h of hearts) {
        h.m.position.set(h.vx * ease(p), h.vy * ease(p), h.vz * ease(p));
        setMatOpacity(h.m, op);
      }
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
