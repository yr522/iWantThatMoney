import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

/**
 * 봉인 사제 (Exorcist Priest) procedural skill effects for SolarisVFX (2D overlay & 3D PerspectiveCamera).
 *
 * Palette from concept art: monochrome charcoal/ivory + muted antique gold + ominous spirit green.
 * Uses continuous dynamic 3D surface-wrapping ribbons/bandages (no confetti quads!), floating scripture
 * pages, crisp crosses (✚), twinkling 4-point sparkles (✦), and flat XZ cathedral floor seals.
 *
 * In 3D (`ctx.is3D`), floor seals lie flat on the XZ plane (`rotation.x = -Math.PI / 2`, `y = 2`), while
 * bandages, scripture ribbons, spirit wisps, pages and crosses occupy real 3D Z depth (`× 1.35`).
 */
export const PRIEST_COLORS = {
  ink: 0x111217,
  slate: 0x262933,
  ivory: 0xf4f1ea,
  parchment: 0xe8e0cf,
  goldMuted: 0xc5a96a,
  goldPale: 0xe6d5a8,
  spiritDark: 0x065f46,
  spirit: 0x22c55e,
  spiritGlow: 0x4ade80,
} as const;

const C = PRIEST_COLORS;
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

function setMatOpacity(obj: THREE.Mesh, op: number) {
  (obj.material as THREE.MeshBasicMaterial).opacity = clamp(op, 0, 1);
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

/** Tall Gothic cross silhouette (✚). */
function crossGeo(size: number) {
  const w = size * 0.2;
  const h = size;
  const arm = size * 0.56;
  const armY = size * 0.16;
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

/** Floating scripture page rectangle. */
const pageGeo = (w = 10, h = 13) => new THREE.PlaneGeometry(w, h);

/** Taper profile: silky narrow ends, fuller center. */
const ribbonTaper = (u: number, maxW: number) => maxW * Math.sin(clamp(u, 0, 1) * Math.PI) ** 0.5;

type Vec3 = [number, number, number];

interface RibbonStrip {
  mesh: THREE.Mesh;
  setCurve(curve: (u: number) => Vec3, halfWidth: (u: number) => number, sideDir?: (u: number) => Vec3): void;
  setOpacity(op: number): void;
}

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

  return { mesh: m, setCurve, setOpacity: (op) => setMatOpacity(m, op) };
}

function floorRing(
  parent: THREE.Object3D,
  inner: number,
  outer: number,
  color: number,
  opacity: number,
  is3D: boolean,
  order = -2,
) {
  const m = mesh(parent, new THREE.RingGeometry(inner, outer, 40), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 2;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

function floorDisk(parent: THREE.Object3D, r: number, color: number, opacity: number, is3D: boolean, order = -3) {
  const m = mesh(parent, new THREE.CircleGeometry(r, 36), color, opacity, order);
  if (is3D) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = 1.5;
  } else {
    m.scale.y = 1 / Z_STRETCH;
  }
  return m;
}

type AccentKind = 'sparkle' | 'cross' | 'page';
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
  kind: AccentKind;
}

function makeAccents(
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
    kind?: AccentKind;
  },
): FloatingAccent[] {
  const rand = rng(seed);
  const out: FloatingAccent[] = [];
  for (let i = 0; i < count; i++) {
    const p = place(i, rand);
    const kind: AccentKind = p.kind ?? (i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle');
    const size = p.size ?? (kind === 'page' ? 9 + rand() * 3 : kind === 'cross' ? 9 + rand() * 4 : 8 + rand() * 4);
    const color = p.color ?? (kind === 'page' ? C.ivory : kind === 'cross' ? C.goldPale : C.goldMuted);
    const geo = kind === 'page' ? pageGeo(size * 0.85, size * 1.15) : kind === 'cross' ? crossGeo(size) : sparkleGeo(size);
    const m = mesh(parent, geo, color, 0.92, 5);
    m.position.set(p.x, p.y, is3D ? p.z : 0);
    out.push({
      m,
      x0: p.x,
      y0: p.y,
      z0: is3D ? p.z : 0,
      vx: p.vx ?? 0,
      vy: p.vy ?? 22 + rand() * 26,
      vz: is3D ? p.vz ?? 0 : 0,
      phase: rand() * TAU,
      freq: 5 + rand() * 5,
      baseScale: 0.9 + rand() * 0.35,
      kind,
    });
  }
  return out;
}

function updateAccents(items: FloatingAccent[], t: number, lifeRatio: number, fade: number) {
  for (const a of items) {
    a.m.position.set(
      a.x0 + a.vx * lifeRatio + Math.sin(t * 2.4 + a.phase) * 5,
      a.y0 + a.vy * lifeRatio,
      a.z0 + a.vz * lifeRatio,
    );
    if (a.kind === 'sparkle') {
      a.m.scale.setScalar(a.baseScale * (0.45 + 0.8 * Math.abs(Math.sin(t * a.freq + a.phase))));
    } else if (a.kind === 'page') {
      a.m.rotation.z = Math.sin(t * 3 + a.phase) * 0.45;
      a.m.rotation.y = Math.sin(t * 2.2 + a.phase) * 0.8;
    } else {
      a.m.scale.setScalar(a.baseScale * (0.85 + 0.2 * Math.sin(t * 4 + a.phase)));
    }
    setMatOpacity(a.m, 0.9 * fade);
  }
}

// ------------------------------------------------------------------ Z: 성서의 구절

function scriptureVerse(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;

  const bolt = new THREE.Group();
  root.add(bolt);
  const core = mesh(bolt, sparkleGeo(16), C.ivory, 0.98, 4);
  const cross = mesh(bolt, crossGeo(18), C.goldPale, 0.94, 3);
  cross.rotation.z = Math.PI / 2;
  const glow = mesh(bolt, new THREE.CircleGeometry(18, 16), C.goldMuted, 0.4, 2);

  // Continuous pale-gold calligraphic ribbon tail (125px)
  const ribbonA = buildRibbonStrip(root, 24, C.goldMuted, 0.9, 2);
  const ribbonB = buildRibbonStrip(root, 20, C.ivory, 0.84, 3);

  const accents = makeAccents(root, 7, ev.x + ev.y, is3D, (i, rand) => ({
    x: -i * 15,
    y: (rand() - 0.5) * 24,
    z: (rand() - 0.5) * 20,
    vy: 14 + rand() * 18,
    kind: i % 2 === 0 ? 'page' : 'sparkle',
    color: i % 2 === 0 ? C.ivory : C.goldPale,
  }));

  const speed = Math.abs(ev.vx);
  const flightDur = Math.max(0.14, ev.life);
  const totalDur = flightDur + 0.34;
  const tailLen = 128;

  return {
    root,
    duration: totalDur,
    update(t) {
      const headX = Math.min(flightDur, t) * speed;
      bolt.position.x = headX;
      const boltOp = fadeOut(t, flightDur - 0.04, flightDur + 0.14);
      setMatOpacity(core, 0.98 * boltOp);
      setMatOpacity(cross, 0.94 * boltOp);
      setMatOpacity(glow, 0.4 * boltOp);
      core.rotation.z = t * 5;

      const tailOp = fadeOut(t, flightDur - 0.02, totalDur);
      ribbonA.setCurve(
        (u) => {
          const x = headX - 8 - u * tailLen;
          const a = t * 10 - u * 4.8;
          return [x, Math.sin(a) * 10 * (0.25 + u * 0.8), is3D ? Math.cos(a) * 10 * (0.25 + u * 0.8) : 0];
        },
        (u) => ribbonTaper(u, 6.2),
        (u) => [0, Math.cos(t * 10 - u * 4.8), is3D ? -Math.sin(t * 10 - u * 4.8) : 0],
      );
      ribbonA.setOpacity(0.9 * tailOp);

      ribbonB.setCurve(
        (u) => {
          const x = headX - 4 - u * tailLen * 0.78;
          const a = t * 12 - u * 5.6 + Math.PI;
          return [x, Math.sin(a) * 7 * (0.2 + u * 0.85), is3D ? Math.cos(a) * 7 * (0.2 + u * 0.85) : 0];
        },
        (u) => ribbonTaper(u, 3.2),
        () => [0, 1, 0],
      );
      ribbonB.setOpacity(0.84 * tailOp);

      accents.forEach((ac, i) => {
        ac.x0 = Math.max(0, headX - (i / accents.length) * tailLen * 0.85);
      });
      updateAccents(accents, t, clamp(t / totalDur, 0, 1), tailOp);
    },
  };
}

function verseImpact(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 44 : -ev.y + 44, 0);
  const is3D = !!ctx.is3D;
  const isSanctuary = ev.vfxId === 'priest_sanctuary';

  const ring = mesh(root, new THREE.RingGeometry(isSanctuary ? 30 : 10, isSanctuary ? 44 : 16, 32), C.goldPale, 0.95, 3);
  const cross = mesh(root, crossGeo(isSanctuary ? 52 : 22), C.ivory, 0.95, 4);
  if (is3D && isSanctuary) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -36;
  }

  const accents = makeAccents(root, isSanctuary ? 16 : 8, ev.x * 1.7 + ev.y, is3D, (i, rand) => {
    const a = (i / (isSanctuary ? 16 : 8)) * TAU;
    const spd = isSanctuary ? 110 + rand() * 55 : 52 + rand() * 35;
    return {
      x: Math.cos(a) * 14,
      y: Math.sin(a) * 14,
      z: Math.sin(a * 2) * 18,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd + (isSanctuary ? 40 : 18),
      vz: Math.cos(a) * spd * 0.7,
      kind: i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle',
      color: i % 2 === 0 ? C.ivory : C.goldPale,
    };
  });

  const dur = isSanctuary ? 0.85 : 0.6;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, dur * 0.3, dur);
      ring.scale.setScalar(0.5 + ease(p) * (isSanctuary ? 4.2 : 2.1));
      cross.scale.setScalar(0.6 + ease(p) * 1.15);
      setMatOpacity(ring, op * 0.95);
      setMatOpacity(cross, op);
      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ X: 악령의 손아귀

function spiritGrasp(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const cx = ev.hitbox.rangeX * 0.52;
  const halfZ = ev.hitbox.halfZ === 'ignore' ? 85 : ev.hitbox.halfZ;
  const maxR = Math.min(108, halfZ * (is3D ? Z_STRETCH * 0.78 : 1));

  // Flat XZ dark-emerald seal circle
  const disk = floorDisk(root, maxR, C.spiritDark, 0.28, is3D, -3);
  disk.position.x = cx;
  const ringOuter = floorRing(root, maxR - 10, maxR, C.spirit, 0.94, is3D, -2);
  ringOuter.position.x = cx;
  const ringInner = floorRing(root, maxR * 0.45, maxR * 0.53, C.spiritGlow, 0.85, is3D, -2);
  ringInner.position.x = cx;

  // Translucent dark-green 3D cylinder veil
  let veil: THREE.Mesh | null = null;
  if (is3D) {
    veil = mesh(root, new THREE.CylinderGeometry(maxR * 0.75, maxR * 0.95, 96, 26, 1, true), C.spiritDark, 0.14, 0);
    veil.position.set(cx, 48, 0);
  }

  // Three continuous eerie green spirit ribbons coiling upward (with ivory bandage accent)
  const ribA = buildRibbonStrip(root, 40, C.spirit, 0.95, 3);
  const ribB = buildRibbonStrip(root, 40, C.spiritGlow, 0.9, 3);
  const ribC = buildRibbonStrip(root, 34, C.ivory, 0.85, 4);

  const accents = makeAccents(root, 14, ev.x + 29, is3D, (i, rand) => {
    const a = (i / 14) * TAU;
    const rad = maxR * (0.3 + rand() * 0.65);
    return {
      x: cx + Math.cos(a) * rad,
      y: 12 + rand() * 68,
      z: Math.sin(a) * rad,
      vy: 34 + rand() * 34,
      kind: i % 3 === 0 ? 'cross' : 'sparkle',
      color: i % 2 === 0 ? C.spiritGlow : C.ivory,
    };
  });

  const dur = 1.1;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.6, dur);
      const rise = ease(clamp(t / 0.36, 0, 1));
      disk.scale.setScalar(0.65 + rise * 0.45);
      ringOuter.scale.setScalar(0.55 + rise * 0.55);
      ringInner.scale.setScalar(0.5 + rise * 0.75);
      setMatOpacity(disk, 0.28 * op);
      setMatOpacity(ringOuter, 0.94 * op);
      setMatOpacity(ringInner, 0.85 * op);
      if (veil) {
        veil.scale.set(1, 0.2 + rise * 0.95, 1);
        setMatOpacity(veil, 0.14 * op);
      }

      const drawCoil = (rb: RibbonStrip, phase: number, turns: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const k = u * rise;
            const y = 8 + k * 96;
            const r = maxR * (0.94 - 0.24 * k);
            const a = k * TAU * turns + phase + t * 4.2;
            return [cx + Math.cos(a) * r, y, is3D ? Math.sin(a) * r : 0];
          },
          (u) => ribbonTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * op);
      };
      drawCoil(ribA, 0, 1.85, 8.6, 0.95);
      drawCoil(ribB, (TAU * 1) / 3, 1.65, 6.2, 0.9);
      drawCoil(ribC, (TAU * 2) / 3, 1.45, 4.4, 0.82);

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ C 궁: 금서의 봉인식

function sealRite(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  root.scale.x = ev.facing;
  const is3D = !!ctx.is3D;
  const reach = ev.hitbox.rangeX;
  const cx = reach * 0.48;
  const laneR = Math.min(145, (ctx.laneBottom - ctx.laneTop) * 0.72);

  // Wide monochrome-gold cathedral seal flat on XZ floor
  const disk = floorDisk(root, laneR, C.slate, 0.28, is3D, -3);
  disk.position.x = cx;
  const outer = floorRing(root, laneR - 12, laneR, C.goldMuted, 0.94, is3D, -2);
  outer.position.x = cx;
  const mid = floorRing(root, laneR * 0.62, laneR * 0.69, C.ivory, 0.86, is3D, -2);
  mid.position.x = cx;
  const inner = floorRing(root, laneR * 0.28, laneR * 0.34, C.spirit, 0.86, is3D, -1);
  inner.position.x = cx;

  // Translucent 3D cathedral sealing cylinder
  let veil: THREE.Mesh | null = null;
  if (is3D) {
    veil = mesh(root, new THREE.CylinderGeometry(laneR * 0.82, laneR * 0.96, 138, 32, 1, true), C.goldPale, 0.08, 0);
    veil.position.set(cx, 70, 0);
  }

  // Descending muted-gold light pillar
  const pillar = mesh(root, new THREE.PlaneGeometry(58, 220), C.goldPale, 0.24, 1);
  pillar.position.set(cx, 110, 0);
  const bigCross = mesh(root, crossGeo(64), C.ivory, 0.92, 4);
  bigCross.position.set(cx, 76, 0);

  // 4 continuous coiling ribbons: ivory bandages + gold scripture + spirit green
  const ribGold = buildRibbonStrip(root, 44, C.goldMuted, 0.94, 3);
  const ribIvory = buildRibbonStrip(root, 44, C.ivory, 0.92, 3);
  const ribGreen = buildRibbonStrip(root, 40, C.spirit, 0.88, 3);
  const ribPale = buildRibbonStrip(root, 36, C.goldPale, 0.88, 4);

  const accents = makeAccents(root, 20, ev.x + 89, is3D, (i, rand) => {
    const a = (i / 20) * TAU;
    const rad = laneR * (0.4 + rand() * 0.55);
    return {
      x: cx + Math.cos(a) * rad,
      y: 16 + rand() * 110,
      z: Math.sin(a) * rad,
      vy: 20 + rand() * 28,
      kind: i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle',
      color: i % 4 === 0 ? C.spiritGlow : i % 2 === 0 ? C.ivory : C.goldPale,
    };
  });

  const dur = 1.45;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.85, dur);
      const grow = ease(clamp(t / 0.35, 0, 1));
      disk.scale.setScalar(0.6 + grow * 0.48);
      outer.scale.setScalar(0.55 + grow * 0.52);
      mid.scale.setScalar(0.5 + grow * 0.58);
      inner.scale.setScalar(0.45 + grow * 0.68);
      setMatOpacity(disk, 0.28 * op);
      setMatOpacity(outer, 0.94 * op);
      setMatOpacity(mid, 0.86 * op);
      setMatOpacity(inner, 0.84 * op);
      if (veil) setMatOpacity(veil, 0.085 * op);
      setMatOpacity(pillar, 0.26 * op);
      bigCross.position.y = 92 - grow * 22;
      bigCross.scale.setScalar(0.75 + grow * 0.4);
      setMatOpacity(bigCross, 0.92 * op);

      const drawBand = (rb: RibbonStrip, phase: number, rMult: number, turns: number, dir: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const k = u * grow;
            const y = 10 + k * 124;
            const r = laneR * rMult * (0.98 - 0.16 * k);
            const a = k * TAU * turns * dir + phase + t * 3.8 * dir;
            return [cx + Math.cos(a) * r, y, is3D ? Math.sin(a) * r : 0];
          },
          (u) => ribbonTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * op);
      };
      drawBand(ribGold, 0, 0.92, 1.8, 1, 8.2, 0.94);
      drawBand(ribIvory, Math.PI * 0.5, 0.84, 1.65, -1, 7.2, 0.92);
      drawBand(ribGreen, Math.PI, 0.78, 1.75, 1, 6.0, 0.86);
      drawBand(ribPale, Math.PI * 1.5, 0.68, 1.45, -1, 4.6, 0.86);

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ A: 붕대 결박

function bandageBind(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const distX = ev.toX - ev.x;

  // Flat XZ bind seal at origin
  const originRing = floorRing(root, 40, 50, C.spirit, 0.9, is3D, -2);
  const originInner = floorRing(root, 20, 26, C.ivory, 0.85, is3D, -2);

  // Two long continuous ivory bandage strips with ominous green trim whipping from origin to retreat point
  const bandA = buildRibbonStrip(root, 34, C.ivory, 0.95, 3);
  const bandB = buildRibbonStrip(root, 34, C.spirit, 0.9, 3);

  const accents = makeAccents(root, 10, ev.x + ev.toX, is3D, (i, rand) => ({
    x: distX * (i / 9) + (rand() - 0.5) * 16,
    y: 26 + Math.sin((i / 9) * Math.PI) * 34 + (rand() - 0.5) * 14,
    z: (rand() - 0.5) * 34,
    vy: 18 + rand() * 24,
    kind: i % 2 === 0 ? 'sparkle' : 'cross',
    color: i % 2 === 0 ? C.spiritGlow : C.ivory,
  }));

  const dur = 0.95;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.45, dur);
      const unfurl = ease(clamp(t / 0.34, 0, 1));
      originRing.scale.setScalar(0.55 + ease(p) * 1.45);
      originInner.scale.setScalar(0.45 + ease(p) * 1.15);
      setMatOpacity(originRing, 0.9 * op);
      setMatOpacity(originInner, 0.82 * op);

      const drawBandage = (rb: RibbonStrip, phase: number, width: number, alpha: number) => {
        rb.setCurve(
          (u) => {
            const k = u * unfurl;
            const x = distX * k;
            const twist = k * TAU * 1.35 + phase + t * 4.4;
            return [x, 34 + Math.sin(k * Math.PI) * 34 + Math.sin(twist) * 16, is3D ? Math.cos(twist) * 28 : 0];
          },
          (u) => ribbonTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(alpha * op);
      };
      drawBandage(bandA, 0, 7.6, 0.95);
      drawBandage(bandB, Math.PI, 4.4, 0.9);

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ B: 성서의 기도

function scripturePrayer(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = 92;

  const disk = floorDisk(root, r, C.goldMuted, 0.22, is3D, -3);
  const ring = floorRing(root, r - 10, r, C.goldPale, 0.94, is3D, -2);
  const inner = floorRing(root, 44, 52, C.ivory, 0.88, is3D, -2);

  let veil: THREE.Mesh | null = null;
  if (is3D) {
    veil = mesh(root, new THREE.CylinderGeometry(r * 0.72, r * 0.96, 108, 28, 1, true), C.goldPale, 0.085, 0);
    veil.position.y = 54;
  }

  // Two continuous ascending golden scripture ribbons
  const ribA = buildRibbonStrip(root, 36, C.goldPale, 0.94, 3);
  const ribB = buildRibbonStrip(root, 36, C.ivory, 0.9, 3);

  const accents = makeAccents(root, 14, ev.x + 131, is3D, (i, rand) => {
    const a = (i / 14) * TAU;
    return {
      x: Math.cos(a) * (r * 0.65),
      y: 16 + rand() * 56,
      z: Math.sin(a) * (r * 0.65),
      vy: 34 + rand() * 28,
      kind: i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle',
      color: i % 2 === 0 ? C.ivory : C.goldPale,
    };
  });

  const dur = 1.15;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.58, dur);
      const grow = ease(clamp(t / 0.35, 0, 1));
      disk.scale.setScalar(0.6 + grow * 0.55);
      ring.scale.setScalar(0.55 + grow * 0.65);
      inner.scale.setScalar(0.5 + grow * 0.75);
      setMatOpacity(disk, 0.22 * op);
      setMatOpacity(ring, 0.94 * op);
      setMatOpacity(inner, 0.88 * op);
      if (veil) setMatOpacity(veil, 0.085 * op);

      const drawLight = (rb: RibbonStrip, phase: number, width: number) => {
        rb.setCurve(
          (u) => {
            const k = u * grow;
            const y = 10 + k * 104;
            const rad = r * (0.88 - 0.22 * k);
            const a = k * TAU * 1.55 + phase + t * 3.8;
            return [Math.cos(a) * rad, y, is3D ? Math.sin(a) * rad : 0];
          },
          (u) => ribbonTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(0.92 * op);
      };
      drawLight(ribA, 0, 7.2);
      drawLight(ribB, Math.PI, 4.8);

      updateAccents(accents, t, ease(p), op);
    },
  };
}

// ------------------------------------------------------------------ D: 침묵의 성역 (5s zone)

function silentSanctuary(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const is3D = !!ctx.is3D;
  const r = ev.radius;

  const disk = floorDisk(root, r, C.slate, 0.2, is3D, -3);
  const outer = floorRing(root, r - 9, r, C.goldMuted, 0.92, is3D, -2);
  const mid = floorRing(root, r * 0.62, r * 0.68, C.ivory, 0.78, is3D, -2);
  const inner = floorRing(root, r * 0.28, r * 0.33, C.goldPale, 0.8, is3D, -1);

  // Persistent orbiting golden scripture ribbon hugging the sanctuary perimeter
  const rimA = buildRibbonStrip(root, 40, C.goldPale, 0.9, 3);
  const rimB = buildRibbonStrip(root, 40, C.ivory, 0.78, 3);

  const accents = makeAccents(root, 12, ev.x + 197, is3D, (i, rand) => {
    const a = (i / 12) * TAU;
    return {
      x: Math.cos(a) * (r * (0.45 + rand() * 0.45)),
      y: 18 + rand() * 44,
      z: Math.sin(a) * (r * (0.45 + rand() * 0.45)),
      vy: 10 + rand() * 14,
      kind: i % 3 === 0 ? 'page' : i % 3 === 1 ? 'cross' : 'sparkle',
      color: i % 2 === 0 ? C.ivory : C.goldPale,
    };
  });

  const dur = ev.sec;
  return {
    root,
    duration: dur,
    update(t) {
      const fadeIn = ease(clamp(t / 0.35, 0, 1));
      const endFade = fadeOut(t, dur - 0.55, dur);
      const op = fadeIn * endFade;
      const pulse = 1 + Math.sin(t * 2.4) * 0.03;

      disk.scale.setScalar(pulse);
      outer.scale.setScalar(pulse);
      mid.scale.setScalar(1 - Math.sin(t * 1.8) * 0.02);
      setMatOpacity(disk, 0.22 * op);
      setMatOpacity(outer, 0.92 * op);
      setMatOpacity(mid, 0.76 * op);
      setMatOpacity(inner, 0.78 * op);

      const drawOrbit = (rb: RibbonStrip, phase: number, width: number) => {
        rb.setCurve(
          (u) => {
            const a = u * TAU * 0.65 + phase + t * 1.45;
            const rad = r * 0.95;
            const y = 16 + Math.sin(u * TAU + t * 2.2) * 14;
            return [Math.cos(a) * rad, y, is3D ? Math.sin(a) * rad : 0];
          },
          (u) => ribbonTaper(u, width),
          () => [0, 1, 0],
        );
        rb.setOpacity(0.86 * op);
      };
      drawOrbit(rimA, 0, 5.8);
      drawOrbit(rimB, Math.PI, 4.0);

      for (const ac of accents) {
        ac.m.position.y = ac.y0 + Math.sin(t * 2.0 + ac.phase) * 10;
        if (ac.kind === 'sparkle') {
          ac.m.scale.setScalar(ac.baseScale * (0.5 + 0.75 * Math.abs(Math.sin(t * ac.freq + ac.phase))));
        } else if (ac.kind === 'page') {
          ac.m.rotation.z = Math.sin(t * 2.4 + ac.phase) * 0.35;
        }
        setMatOpacity(ac.m, 0.82 * op);
      }
    },
  };
}

// ------------------------------------------------------------------ bloom: 악령 낙인 폭발!

function spiritBrandBurst(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 48 : -ev.y + 48, 0);
  const is3D = !!ctx.is3D;

  const ring = mesh(root, new THREE.RingGeometry(14, 24, 28), C.spirit, 0.95, 3);
  const goldRing = mesh(root, new THREE.RingGeometry(8, 13, 28), C.goldPale, 0.94, 4);
  const ribbonA = buildRibbonStrip(root, 26, C.spiritGlow, 0.94, 4);
  const ribbonB = buildRibbonStrip(root, 26, C.goldMuted, 0.92, 4);

  const accents = makeAccents(root, 12, ev.x * 1.3 + 41, is3D, (i, rand) => {
    const a = (i / 12) * TAU;
    const spd = 65 + rand() * 42;
    return {
      x: Math.cos(a) * 12,
      y: Math.sin(a) * 12,
      z: Math.sin(a * 2) * 16,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd + 18,
      vz: Math.cos(a) * spd * 0.65,
      kind: i % 2 === 0 ? 'cross' : 'sparkle',
      color: i % 2 === 0 ? C.spiritGlow : C.goldPale,
    };
  });

  const dur = 0.85;
  return {
    root,
    duration: dur,
    update(t) {
      const p = clamp(t / dur, 0, 1);
      const op = fadeOut(t, 0.34, dur);
      const burst = ease(p);
      ring.scale.setScalar(0.5 + burst * 2.4);
      goldRing.scale.setScalar(0.4 + burst * 1.85);
      setMatOpacity(ring, op * 0.95);
      setMatOpacity(goldRing, op * 0.92);

      const drawHalf = (rb: RibbonStrip, sign: number) => {
        rb.setCurve(
          (u) => {
            const a = (u - 0.5) * Math.PI + t * 4.0 * sign;
            const r = 24 + burst * 48;
            return [Math.cos(a) * r + sign * burst * 18, Math.sin(a) * r, is3D ? Math.sin(a * 1.5) * r * 0.8 : 0];
          },
          (u) => ribbonTaper(u, 6.4),
          () => [0, 1, 0],
        );
        rb.setOpacity(0.92 * op);
      };
      drawHalf(ribbonA, 1);
      drawHalf(ribbonB, -1);

      updateAccents(accents, t, burst, op);
    },
  };
}

/** Creates a Priest SolarisVFX effect for `ev`, or null if `ev` belongs to another class. */
export function createPriestEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'projectile':
      if (ev.vfxId === 'priest_verse') return scriptureVerse(ev, ctx);
      return null;
    case 'impact':
      if (ev.vfxId === 'priest_verse' || ev.vfxId === 'priest_sanctuary') return verseImpact(ev, ctx);
      return null;
    case 'cast':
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
    case 'bloom':
      if (ev.markId === 'spirit_brand') return spiritBrandBurst(ev, ctx);
      return null;
    default:
      return null;
  }
}
