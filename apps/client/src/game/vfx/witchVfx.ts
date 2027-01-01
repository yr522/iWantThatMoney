import * as THREE from 'three';
import type { SkillHitbox25D } from '@moratorium/shared';
import type { SkillVfxEvent } from '../skillRuntime';

/**
 * 마녀 (Witch) skill effects, built procedurally for the SolarisVFX overlay (SolarisVfxOverlay.ts).
 *
 * Effect space: world X, Y-up (three.y = −world.y), 1 unit = 1 world px. Each effect's `root` sits on the cast
 * point; local +y is height above the ground and −y is ground depth toward the viewer. Effects that face a
 * direction mirror their root (`scale.x = facing`), so all local geometry is authored facing right.
 */

export interface VfxContext {
  /** ground lane, world Y */
  laneTop: number;
  laneBottom: number;
  /** top edge of the visible world, for beams that reach off-screen */
  viewTop: number;
  /** true when rendering inside a Three.js PerspectiveCamera 3D scene (XZ floor, Y-up) */
  is3D?: boolean;
}

export interface VfxEffect {
  root: THREE.Group;
  duration: number;
  /** `t` = seconds since start, `dt` = this frame's step */
  update(t: number, dt: number): void;
  /** light it throws up from the floor onto whoever stands on it; `radius` in combat px, `power` 0 to 1 */
  /** 0 to 1: how far the camera should rise, for what happens high above the floor */
  lift?: number;
  floorLight?: { color: THREE.Color; radius: number; power: number };
}

/** Concept art palette. */
export const WITCH_COLORS = {
  violetDark: 0x2e1065,
  purple: 0x9333ea,
  witch: 0xa855f7,
  pollen: 0xc084fc,
  lavender: 0xd8b4fe,
  white: 0xfaf5ff,
  ink: 0x15101f,
  yellow: 0xf4d35e,
  blue: 0x4ea8de,
  wood: 0x2a1b2e,
  woodLight: 0x4c2f57,
} as const;
const C = WITCH_COLORS;
const GLASS = [C.witch, C.yellow, C.blue] as const;

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const ease = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
const fadeOut = (t: number, start: number, end: number) => 1 - clamp((t - start) / Math.max(1e-4, end - start), 0, 1);
/** Small deterministic PRNG so a cast's layout is stable for its lifetime. */
function rng(seed: number) {
  let s = (Math.floor(seed * 9973) ^ 0x5bd1e995) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------------------------- primitives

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

function shapeGeo(points: Array<[number, number]>) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

const diamondGeo = (w: number, h: number) => shapeGeo([[0, h / 2], [w / 2, 0], [0, -h / 2], [-w / 2, 0]]);

/** Petal pointing +y, base at the origin. */
function petalGeo(len: number, wid: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wid, len * 0.45, 0, len);
  s.quadraticCurveTo(-wid, len * 0.45, 0, 0);
  return new THREE.ShapeGeometry(s, 6);
}

/** Right wing (upper + lower lobe), hinge at the origin. */
function wingGeo(size: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(size * 0.25, size * 0.95, size * 1.15, size * 1.05, size * 0.95, size * 0.2);
  s.bezierCurveTo(size * 1.0, -0.15 * size, size * 0.7, -0.85 * size, size * 0.15, -0.45 * size);
  s.lineTo(0, 0);
  return new THREE.ShapeGeometry(s, 8);
}

const QUAD_VS = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;
const RIBBON_VS = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;

type Uniforms = Record<string, THREE.IUniform>;

function shaderMat(fragmentShader: string, uniforms: Uniforms, vertexShader = QUAD_VS) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { opacity: { value: 1 }, time: { value: 0 }, ...uniforms },
    vertexShader,
    fragmentShader,
  });
}

function shaderPlane(parent: THREE.Object3D, w: number, h: number, frag: string, uniforms: Uniforms, order = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), shaderMat(frag, uniforms));
  m.renderOrder = order;
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

const col = (hex: number) => ({ value: new THREE.Color(hex) });

/**
 * Tapered ribbon along `pts` (uv.x along 0..1, uv.y across 0..1). Width at u = lerp(w0, w1, u).
 */
function ribbonGeo(pts: THREE.Vector2[], w0: number, w1: number) {
  const n = pts.length;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const tx = b.x - a.x;
    const ty = b.y - a.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;
    const u = i / (n - 1);
    const hw = (w0 + (w1 - w0) * u) / 2;
    pos.set([pts[i].x + nx * hw, pts[i].y + ny * hw, 0, pts[i].x - nx * hw, pts[i].y - ny * hw, 0], i * 6);
    uv.set([u, 1, u, 0], i * 4);
    if (i < n - 1) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Soft expanding ring (SolarisVFX pulse layer). */
const PULSE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, radius;
  uniform vec3 color, core;
  void main(){
    float d = abs(length(vUv) - radius);
    float c = 1. - smoothstep(.02, .045, d);
    float halo = exp(-pow(d / .08, 2.)) * .45;
    gl_FragColor = vec4(mix(color, core, c), max(c, halo) * opacity);
    #include <colorspace_fragment>
  }
`;

// ---------------------------------------------------------------------------------------------- butterflies

interface Butterfly {
  group: THREE.Group;
  wings: THREE.Mesh[];
  phase: number;
}

function makeButterfly(parent: THREE.Object3D, geoOuter: THREE.BufferGeometry, geoInner: THREE.BufferGeometry, outer: number, inner: number, order: number): Butterfly {
  const group = new THREE.Group();
  parent.add(group);
  const wings: THREE.Mesh[] = [];
  for (const side of [1, -1]) {
    const w = mesh(group, geoOuter, outer, 1, order);
    w.scale.x = side;
    const wi = mesh(group, geoInner, inner, 1, order + 1);
    wi.scale.x = side;
    wi.position.z = 0.01;
    wings.push(w, wi);
  }
  const body = mesh(group, diamondGeo(2.4, 9), C.ink, 1, order + 2);
  body.position.z = 0.02;
  wings.push(body);
  return { group, wings, phase: Math.random() * TAU };
}

/** Flap: wings fold toward the hinge (a 3D flap seen from the side). */
function flap(b: Butterfly, t: number, rate: number, opacity: number) {
  const k = 0.2 + 0.8 * Math.abs(Math.cos(t * rate + b.phase));
  for (let i = 0; i < 4; i++) b.wings[i].scale.x = (i < 2 ? 1 : -1) * k;
  for (const w of b.wings) (w.material as THREE.MeshBasicMaterial).opacity = opacity;
}

// ---------------------------------------------------------------------------------------------- effects

/** 꽃가루 탄: glowing orb with a fluttering petal trail. Moves with the shot (pierces, flies its full reach). */
function pollenShot(ev: Extract<SkillVfxEvent, { kind: 'projectile' }>): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const dir = Math.sign(ev.vx) || 1;
  const halo = mesh(root, new THREE.CircleGeometry(17, 20), C.purple, 0.38, 1);
  const orb = mesh(root, new THREE.CircleGeometry(9, 16), C.lavender, 1, 2);
  const core = mesh(root, new THREE.CircleGeometry(4.5, 12), C.white, 1, 3);
  const petalG = diamondGeo(6, 9);
  const trail = Array.from({ length: 8 }, (_, i) => mesh(root, petalG, [C.lavender, C.pollen, C.white][i % 3], 1, 1));
  const life = Math.max(0.1, ev.life);
  return {
    root,
    duration: life,
    update(t, dt) {
      root.position.x += ev.vx * dt;
      const out = fadeOut(t, life - 0.08, life);
      const pulse = 1 + 0.14 * Math.sin(t * 34);
      orb.scale.setScalar(pulse);
      halo.scale.setScalar(pulse * (1 + 0.1 * Math.sin(t * 21)));
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.38 * out;
      (orb.material as THREE.MeshBasicMaterial).opacity = out;
      (core.material as THREE.MeshBasicMaterial).opacity = out;
      trail.forEach((p, i) => {
        p.position.set(-dir * (14 + i * 9), Math.sin(t * 16 + i * 1.3) * (3 + i * 0.8), 0);
        p.rotation.z = t * 9 + i;
        p.scale.setScalar(1 - i * 0.08);
        (p.material as THREE.MeshBasicMaterial).opacity = (1 - i / 8) * 0.9 * out * clamp(t / 0.04, 0, 1);
      });
    },
  };
}

/** 꽃가루 탄 impact: crisp pollen puff. */
function pollenPuff(ev: Extract<SkillVfxEvent, { kind: 'impact' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -(ev.y - 42), ctx.is3D ? 6 : 0);
  const ring = shaderPlane(root, 60, 60, PULSE_FS, { radius: { value: 0.2 }, color: col(C.pollen), core: col(C.white) }, 1);
  const flash = mesh(root, new THREE.CircleGeometry(10, 14), C.white, 1, 3);
  const g = diamondGeo(5, 7);
  const r = rng(ev.x + ev.y);
  const motes = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU + r() * 0.5;
    const sp = 70 + r() * 70;
    return {
      m: mesh(root, g, [C.lavender, C.pollen, C.white][i % 3], 1, 2),
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      vz: ctx.is3D ? (r() * 2 - 1) * 70 : 0,
    };
  });
  const duration = 0.42;
  return {
    root,
    duration,
    update(t) {
      const u = t / duration;
      ring.material.uniforms.radius.value = 0.2 + 0.7 * ease(u);
      ring.material.uniforms.opacity.value = (1 - u) ** 1.3;
      flash.scale.setScalar(1 + u * 1.5);
      (flash.material as THREE.MeshBasicMaterial).opacity = fadeOut(t, 0, 0.12);
      const k = 1 - Math.exp(-t * 7);
      for (const p of motes) {
        p.m.position.set((p.vx * k) / 7, (p.vy * k) / 7 - t * t * 40, (p.vz * k) / 7);
        p.m.rotation.z = t * 12;
        (p.m.material as THREE.MeshBasicMaterial).opacity = 1 - u;
      }
    },
  };
}

const RIBBON_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, head, tail;
  uniform vec3 cCore, cEdge, cInk;
  void main(){
    float u = vUv.x;
    float v = abs(vUv.y * 2. - 1.);
    float on = smoothstep(tail - .02, tail + .1, u) * (1. - smoothstep(head - .08, head, u));
    float core = 1. - smoothstep(0., .5, v);
    vec3 c = mix(cEdge, cCore, core);
    c = mix(c, cInk, smoothstep(.72, .92, v));
    float a = on * (1. - smoothstep(.92, 1., v)) * (.5 + .5 * core) * opacity;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }
`;

function boxSpan(box: SkillHitbox25D) {
  const minX = box.shape === 'ellipse' ? (box.offsetX ?? 0) - box.rangeX : (box.minX ?? -24);
  const maxX = box.shape === 'ellipse' ? (box.offsetX ?? 0) + box.rangeX : box.rangeX;
  return { minX, maxX, halfZ: box.halfZ === 'ignore' ? 80 : box.halfZ };
}

/** 나비 떼 습격: a sweeping purple/black/white ribbon arc and a rushing swarm of flapping butterflies. */
function butterflySwarm(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  root.scale.x = ev.facing;
  const { maxX, halfZ } = boxSpan(ev.hitbox);
  const hits = Math.max(1, ev.hits);
  const comboEnd = (hits - 1) * ev.intervalSec;
  const duration = comboEnd + 0.75;


  const arc = (lift: number, w: number, bend: number) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push(new THREE.Vector2(-10 + u * (maxX + 20), lift + Math.sin(u * Math.PI) * bend - u * 20));
    }
    return ribbonGeo(pts, w * 0.4, w);
  };
  const ribbons = [
    { m: new THREE.Mesh(arc(46, 40, 70), shaderMat(RIBBON_FS, { head: { value: 0 }, tail: { value: 0 }, cCore: col(C.white), cEdge: col(C.witch), cInk: col(C.ink) }, RIBBON_VS)), delay: 0 },
    { m: new THREE.Mesh(arc(28, 20, 40), shaderMat(RIBBON_FS, { head: { value: 0 }, tail: { value: 0 }, cCore: col(C.lavender), cEdge: col(C.ink), cInk: col(C.ink) }, RIBBON_VS)), delay: 0.06 },
  ];
  ribbons.forEach((r, i) => {
    r.m.renderOrder = 2 + i;
    r.m.frustumCulled = false;
    if (ctx.is3D) {
      r.m.rotation.x = -Math.PI * 0.25;
      r.m.position.z = i === 0 ? 18 : -18;
    }
    root.add(r.m);
  });

  // a bright burst at the swarm front on every pulse, so the multi-hit reads crisply
  const bursts = Array.from({ length: hits }, (_, k) => {
    const m = shaderPlane(root, 120, ctx.is3D ? 120 : 80, PULSE_FS, { radius: { value: 0.2 }, color: col(C.witch), core: col(C.white) }, 4);
    const bx = maxX * (0.45 + 0.4 * (k / Math.max(1, hits - 1)));
    if (ctx.is3D) {
      m.rotation.x = -Math.PI / 2;
      m.position.set(bx, 3, 0);
    } else {
      m.position.set(bx, 50, 0);
    }
    return { m, at: k * ev.intervalSec };
  });
  const outerG = wingGeo(16);
  const innerG = wingGeo(9);
  const pal: Array<[number, number]> = [
    [C.witch, C.white],
    [C.ink, C.lavender],
    [C.white, C.pollen],
    [C.purple, C.lavender],
  ];
  const r = rng(ev.x * 0.37 + ev.y);
  const flock = Array.from({ length: 14 }, (_, i) => {
    const [o, inn] = pal[i % pal.length];
    const b = makeButterfly(root, outerG, innerG, o, inn, 5);
    const size = 0.75 + r() * 0.55;
    b.group.scale.setScalar(size);
    return {
      b,
      delay: (i % hits) * ev.intervalSec + r() * 0.06,
      z: (r() * 2 - 1) * halfZ * 0.85,
      h: 34 + r() * 56,
      endX: maxX * (0.55 + 0.45 * r()),
      wob: r() * TAU,
    };
  });

  return {
    root,
    duration,
    update(t) {
      const out = fadeOut(t, duration - 0.25, duration);
      for (const b of bursts) {
        const d = t - b.at;
        b.m.visible = d >= 0;
        b.m.material.uniforms.radius.value = 0.2 + 0.7 * ease(Math.max(0, d) / 0.25);
        b.m.material.uniforms.opacity.value = d < 0 ? 0 : (1 - clamp(d / 0.25, 0, 1)) * out;
      }
      for (const rb of ribbons) {
        const local = clamp((t - rb.delay) / (comboEnd + 0.3), 0, 1);
        const u = rb.m.material.uniforms;
        u.head.value = ease(local) * 1.15;
        u.tail.value = clamp(ease(clamp((t - rb.delay - 0.16) / (comboEnd + 0.32), 0, 1)) * 1.15, 0, 1.2);
        u.opacity.value = out;
      }
      for (const f of flock) {
        const lt = t - f.delay;
        if (lt < 0) {
          f.b.group.visible = false;
          continue;
        }
        f.b.group.visible = true;
        const k = ease(lt / 0.34);
        const x = 6 + (f.endX - 6) * k + Math.max(0, lt - 0.34) * 60;
        const bob = Math.sin(lt * 9 + f.wob) * 9;
        if (ctx.is3D) f.b.group.position.set(x, f.h + bob, f.z * 1.35);
        else f.b.group.position.set(x, -f.z + f.h + bob, 0);
        f.b.group.rotation.z = -0.25 + Math.sin(lt * 7 + f.wob) * 0.2;
        flap(f.b, lt, 34, clamp(lt / 0.05, 0, 1) * fadeOut(lt, 0.42, 0.62) * out);
      }
    },
  };
}

/** [개화] bloom on a marked target: layered petal ring + rising luminous petals. Brighter at 3 stacks / resonance. */
function bloom(ev: Extract<SkillVfxEvent, { kind: 'bloom' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -(ev.y - 56), 0);
  const big = ev.stacks >= 3 || ev.resonance;
  const k = 1 + 0.18 * (ev.stacks - 1) + (big ? 0.15 : 0);
  const duration = big ? 1.05 : 0.85;
  const flash = mesh(root, new THREE.CircleGeometry(16 * k, 20), C.white, 1, 6);
  const ring = shaderPlane(root, 150 * k, 150 * k, PULSE_FS, { radius: { value: 0.1 }, color: col(ev.resonance ? C.yellow : C.witch), core: col(C.white) }, 1);
  if (ctx.is3D) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -54, 0);
    flash.position.z = 6;
  }
  const layers = big ? 3 : 2;
  const rings: Array<{ group: THREE.Group; petals: THREE.Mesh[]; reach: number; spin: number }> = [];
  for (let l = 0; l < layers; l++) {
    const group = new THREE.Group();
    if (ctx.is3D) group.position.z = 6;
    root.add(group);
    const n = 6 + l * 2;
    const g = petalGeo((26 - l * 6) * k, (10 - l * 2) * k);
    const petals: THREE.Mesh[] = [];
    for (let i = 0; i < n; i++) {
      const colr = ev.resonance ? GLASS[(i + l) % 3] : [C.witch, C.lavender, C.white][l];
      const p = mesh(group, g, colr, 1, 2 + l);
      p.rotation.z = (i / n) * TAU + l * 0.4;
      petals.push(p);
    }
    rings.push({ group, petals, reach: (8 + l * 4) * k, spin: (l % 2 ? -1 : 1) * (1.4 + l * 0.5) });
  }
  const r = rng(ev.x + ev.stacks);
  const riseG = petalGeo(9, 4);
  const rising = Array.from({ length: 8 + ev.stacks * 4 }, (_, i) => ({
    m: mesh(root, riseG, ev.resonance ? GLASS[i % 3] : [C.lavender, C.white, C.pollen][i % 3], 1, 5),
    x: (r() * 2 - 1) * 34 * k,
    y: (r() * 2 - 1) * 14,
    z: ctx.is3D ? (r() * 2 - 1) * 28 : 0,
    v: 60 + r() * 80,
    w: r() * TAU,
    d: r() * 0.18,
  }));
  return {
    root,
    duration,
    update(t) {
      const u = t / duration;
      const out = fadeOut(t, duration * 0.55, duration);
      (flash.material as THREE.MeshBasicMaterial).opacity = fadeOut(t, 0.02, 0.16);
      flash.scale.setScalar(1 + t * 4);
      ring.material.uniforms.radius.value = 0.1 + 0.8 * ease(u * 1.4);
      ring.material.uniforms.opacity.value = (1 - clamp(u * 1.3, 0, 1)) ** 1.2;
      const grow = ease(t / 0.3);
      for (const rg of rings) {
        rg.group.rotation.z = t * rg.spin;
        rg.group.scale.setScalar(0.3 + 0.7 * grow + u * 0.25);
        for (const p of rg.petals) {
          const a = p.rotation.z + Math.PI / 2;
          p.position.set(Math.cos(a) * rg.reach * grow, Math.sin(a) * rg.reach * grow, 0);
          (p.material as THREE.MeshBasicMaterial).opacity = out * (big ? 1 : 0.9);
        }
      }
      for (const p of rising) {
        const lt = Math.max(0, t - p.d);
        p.m.position.set(p.x + Math.sin(lt * 5 + p.w) * 8, p.y + lt * p.v, p.z);
        p.m.rotation.z = p.w + lt * 4;
        (p.m.material as THREE.MeshBasicMaterial).opacity = clamp(lt / 0.06, 0, 1) * fadeOut(lt, duration * 0.45, duration * 0.9);
      }
    },
  };
}

/** Gothic rose window: ink leading, purple / yellow / blue glass, revealed from the centre. */
const ROSE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, reveal, time, flash;
  uniform vec3 cInk, cA, cB, cC, cCore;
  const float TAU = 6.2831853;
  vec3 glass(float i){ float m = mod(i, 3.); return m < .5 ? cA : (m < 1.5 ? cB : cC); }
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x) + time * .12;
    float seg = 12.;
    float s = ang / TAU * seg;
    float cell = floor(s);
    float fs = fract(s);
    float lead = 0.;
    // radial leading between cells (thicker toward the rim)
    float arcD = min(fs, 1. - fs) * r * TAU / seg;
    lead = max(lead, 1. - smoothstep(.012, .024, arcD));
    // ring leading
    lead = max(lead, 1. - smoothstep(.01, .022, abs(r - .3)));
    lead = max(lead, 1. - smoothstep(.01, .022, abs(r - .64)));
    // outer frame
    float frame = smoothstep(.88, .9, r);
    // foils in the outer ring
    float ca = (cell + .5) / seg * TAU;
    vec2 fc = vec2(cos(ca - time * .12), sin(ca - time * .12)) * .77;
    float fd = length(vUv - fc);
    float foil = 1. - smoothstep(.095, .105, fd);
    lead = max(lead, (1. - smoothstep(.008, .02, abs(fd - .1))) * step(.64, r));
    // rose petals in the middle ring
    float rose = .47 + .15 * abs(cos((ang) * 6.));
    float petal = step(.3, r) * step(r, .64) * (1. - smoothstep(rose - .01, rose + .01, r));
    vec3 c;
    float ring = r < .3 ? 0. : (r < .64 ? 1. : 2.);
    c = glass(cell + ring);
    if (ring > 1.5) c = mix(c * .55, glass(cell + 1.), foil);
    if (ring > .5 && ring < 1.5) c = mix(c * .6, glass(cell + 2.), petal);
    if (ring < .5) c = mix(cCore, cA, smoothstep(.0, .3, r));
    float twinkle = .82 + .18 * sin(time * 7. + cell * 1.7);
    c *= twinkle;
    c = mix(c, cCore, flash * (1. - r) * .6);
    float shown = 1. - smoothstep(reveal - .06, reveal, r);
    float glassA = .5 + flash * .25;
    vec3 outC = mix(c, cInk, max(lead, frame));
    float a = mix(glassA, .92, max(lead, frame)) * shown * opacity;
    gl_FragColor = vec4(outC, a);
    #include <colorspace_fragment>
  }
`;

/** Vertical light beam with a white core and a scrolling streak. */
const BEAM_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, time;
  uniform vec3 color, core;
  void main(){
    if (vUv.y < 0.) discard;                // the plane is centred on the ground: nothing below it
    float x = abs(vUv.x);
    float y = vUv.y;                        // 0 = ground, 1 = top
    float body = exp(-pow(x * 1.7, 2.));
    float c = 1. - smoothstep(.1, .22, x);
    float streak = .82 + .18 * sin(y * 38. - time * 34.);
    float vfade = smoothstep(0., .04, y) * (1. - smoothstep(.62, 1., y));
    vec3 tint = mix(color, core, c);
    gl_FragColor = vec4(tint, max(body * .75, c) * streak * vfade * opacity);
    #include <colorspace_fragment>
  }
`;

/** 스테인드글라스의 개화 (1st ultimate): rose-window sigil across the whole lane + glass beams + falling shards. */
function stainedGlass(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, 0, 0);
  root.scale.x = ev.facing;
  const { minX, maxX } = boxSpan(ev.hitbox);
  const placed = ev.hitbox.shape === 'ellipse'; // a circle around the picked point
  const hits = Math.max(1, ev.hits);
  const laneMid = (ctx.laneTop + ctx.laneBottom) / 2;
  const spanW = maxX - minX;
  const laneDepth = placed ? spanW / 1.35 : Math.max(60, ctx.laneBottom - ctx.laneTop);
  const rim = placed ? 0 : 1;
  const cx = (minX + maxX) / 2;
  const duration = (hits - 1) * ev.intervalSec + 1.25;

  const rose = shaderPlane(
    root,
    spanW + 70 * rim,
    laneDepth + 60 * rim,
    ROSE_FS,
    {
      reveal: { value: 0 },
      flash: { value: 0 },
      cInk: col(C.ink),
      cA: col(C.witch),
      cB: col(C.yellow),
      cC: col(C.blue),
      cCore: col(C.white),
    },
    1,
  );
  if (ctx.is3D) {
    rose.rotation.x = -Math.PI / 2;
    rose.scale.y = 1.35;
    rose.position.set(cx, 2, 0);
  } else {
    rose.position.set(cx, -laneMid, 0);
  }

  const beamTop = ctx.viewTop - 40;
  const beamH = ctx.is3D ? 560 : Math.max(200, laneMid - beamTop) * 2; // plane is centred; the lower half is cut by the shader
  const r = rng(ev.x * 0.61 + ev.y);
  const beamCount = 5;
  const beams = Array.from({ length: beamCount }, (_, i) => {
    const colr = [C.witch, C.yellow, C.blue, C.witch, C.yellow][i];
    const w = 30 + r() * 14;
    const m = shaderPlane(root, w, beamH, BEAM_FS, { color: col(colr), core: col(C.white) }, 3);
    const bx = minX + 26 + ((spanW - 52) * (i + 0.5)) / beamCount + (r() - 0.5) * 20;
    const foot = shaderPlane(root, w * 2.4, ctx.is3D ? w * 2.4 : w * 0.8, PULSE_FS, { radius: { value: 0.3 }, color: col(colr), core: col(C.white) }, 2);
    if (ctx.is3D) {
      const bz = (r() - 0.5) * laneDepth * 0.65 * 1.35;
      m.position.set(bx, 0, bz);
      foot.rotation.x = -Math.PI / 2;
      foot.position.set(bx, 2, bz);
    } else {
      const groundY = -(laneMid + (r() - 0.5) * laneDepth * 0.5);
      m.position.set(bx, groundY, 0);
      foot.position.set(bx, groundY, 0);
    }
    return { m, foot, wave: i % hits, w };
  });

  const shardGeo = shapeGeo([[0, 6], [3.5, -3], [-3, -4]]);
  const shards = Array.from({ length: 34 }, (_, i) => ({
    m: mesh(root, shardGeo, [C.witch, C.yellow, C.blue, C.white][i % 4], 1, 4),
    x: placed ? cx + (r() - 0.5) * spanW * 0.75 : minX + r() * spanW,
    y0: ctx.is3D ? 260 + r() * 140 : -(beamTop + 40 + r() * (laneMid - beamTop) * 0.5),
    ground: ctx.is3D ? 2 : -(laneMid + (r() - 0.5) * laneDepth * 0.8),
    z: ctx.is3D ? (r() - 0.5) * laneDepth * (placed ? 0.6 : 0.8) * 1.35 : 0,
    vx: (r() - 0.5) * 40,
    spin: (r() - 0.5) * 16,
    delay: (i % hits) * ev.intervalSec + 0.04 + r() * 0.2,
  }));

  return {
    root,
    duration,
    update(t) {
      const out = fadeOut(t, duration - 0.35, duration);
      let flash = 0;
      for (let k = 0; k < hits; k++) {
        const d = t - k * ev.intervalSec;
        if (d >= 0) flash = Math.max(flash, Math.exp(-d * 9));
      }
      const ru = rose.material.uniforms;
      ru.reveal.value = ease(t / 0.32) * 1.06;
      ru.flash.value = flash;
      ru.time.value = t;
      ru.opacity.value = out;
      for (const b of beams) {
        const d = t - b.wave * ev.intervalSec;
        const on = d < 0 ? 0 : clamp(d / 0.05, 0, 1) * (0.35 + 0.65 * Math.exp(-d * 3.2));
        b.m.material.uniforms.opacity.value = on * out;
        b.m.material.uniforms.time.value = t;
        b.m.scale.x = 0.6 + 0.4 * ease(d / 0.12);
        b.foot.material.uniforms.radius.value = 0.3 + 0.6 * ease(Math.max(0, d) / 0.4);
        b.foot.material.uniforms.opacity.value = d < 0 ? 0 : (1 - clamp(d / 0.5, 0, 1)) * out;
      }
      for (const s of shards) {
        const lt = t - s.delay;
        if (lt < 0) {
          s.m.visible = false;
          continue;
        }
        s.m.visible = true;
        const y = s.y0 - 260 * lt - 420 * lt * lt;
        const landed = y <= s.ground;
        s.m.position.set(s.x + s.vx * lt, Math.max(y, s.ground), s.z);
        s.m.rotation.z = s.spin * lt;
        (s.m.material as THREE.MeshBasicMaterial).opacity = (landed ? 0 : 1) * out;
      }
    },
  };
}

/** Soft elliptic mist ring (나비 흩어짐). */
const MIST_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, time;
  uniform vec3 color, core;
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x);
    float rr = .78 + .05 * sin(ang * 7. + time * 3.1) + .03 * sin(ang * 13. - time * 4.4);
    float d = abs(r - rr);
    float ring = (1. - smoothstep(.01, .03, d)) * .8 + exp(-pow(d / .09, 2.)) * .35;
    float fill = (1. - smoothstep(.2, 1., r)) * .1;
    gl_FragColor = vec4(mix(color, core, ring * .35), (ring + fill) * opacity);
    #include <colorspace_fragment>
  }
`;

/** 나비 흩어짐: butterflies burst from the origin; a lavender fragrance mist lingers there. */
function scatter(ev: Extract<SkillVfxEvent, { kind: 'scatter' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = 1.4;
  const mistH = ctx.is3D ? ev.radius * 2 : ev.radius * 2 * (1 / 1.35);
  const mist = shaderPlane(root, ev.radius * 2, mistH, MIST_FS, { color: col(C.lavender), core: col(C.white) }, 0);
  if (ctx.is3D) {
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = 2;
  }
  const outerG = wingGeo(14);
  const innerG = wingGeo(8);
  const r = rng(ev.x + ev.y * 0.3);
  const away = Math.sign(ev.toX - ev.x) || 1;
  const flock = Array.from({ length: 10 }, (_, i) => {
    const b = makeButterfly(root, outerG, innerG, i % 2 ? C.white : C.lavender, i % 2 ? C.pollen : C.white, 3);
    const a = Math.PI / 2 + (r() * 2 - 1) * 1.3;
    const sp = 90 + r() * 130;
    b.group.scale.setScalar(0.7 + r() * 0.5);
    return { b, vx: Math.cos(a) * sp + away * 30, vy: Math.sin(a) * sp, vz: ctx.is3D ? (r() * 2 - 1) * 90 : 0, h: 30 + r() * 30 };
  });
  return {
    root,
    duration,
    update(t) {
      const u = mist.material.uniforms;
      u.time.value = t;
      u.opacity.value = ease(t / 0.2) * fadeOut(t, 0.85, duration);
      mist.scale.setScalar(0.6 + 0.4 * ease(t / 0.3));
      const k = (1 - Math.exp(-t * 2.6)) / 2.6;
      for (const f of flock) {
        f.b.group.position.set(f.vx * k, f.h + f.vy * k, f.vz * k);
        f.b.group.rotation.z = Math.sin(t * 6 + f.b.phase) * 0.3;
        flap(f.b, t, 30, fadeOut(t, 0.6, 1.05));
      }
    },
  };
}

const VINE_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, grow;
  uniform vec3 cWood, cLight, cGlow;
  void main(){
    if (vUv.x > grow) discard;
    float v = abs(vUv.y * 2. - 1.);
    float bark = .5 + .5 * sin(vUv.x * 46. + vUv.y * 5.);
    vec3 c = mix(cWood, cLight, bark * .45 * (1. - v));
    float rim = smoothstep(.7, .95, v);
    c = mix(c, cGlow, rim * .35);
    float tip = smoothstep(grow - .08, grow, vUv.x);
    c = mix(c, cGlow, tip * .6);
    gl_FragColor = vec4(c, opacity * (1. - smoothstep(.95, 1., v) * .5));
    #include <colorspace_fragment>
  }
`;

/** 고목의 덩굴: gnarled dark vines rise in sequence along the hitbox, thorned, with glowing purple buds. */
function vines(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  root.scale.x = ev.facing;
  const { maxX, halfZ } = boxSpan(ev.hitbox);
  const placed = ev.hitbox.shape === 'ellipse'; // a circle around the picked point
  const hits = Math.max(1, ev.hits);
  const duration = 1.15 + (hits - 1) * ev.intervalSec;
  const r = rng(ev.x * 0.13 + ev.y);
  const n = 9;
  const thornG = shapeGeo([[0, 0], [10, 3], [0, 6]]);
  const budG = new THREE.CircleGeometry(7.5, 12);
  const budCoreG = new THREE.CircleGeometry(3.2, 8);
  const crackG = new THREE.CircleGeometry(1, 16);
  const list = Array.from({ length: n }, (_, i) => {
    const wave = i % hits;
    // spread evenly over the circle, or in a row ahead
    const ring = 0.85 * Math.sqrt((i + 0.5) / n);
    const turn = i * 2.4 + ev.x;
    const x = placed ? Math.cos(turn) * ring * maxX : 26 + ((maxX - 40) * (i + r() * 0.6)) / n;
    const z = placed ? Math.sin(turn) * ring * halfZ : (r() * 2 - 1) * halfZ * 0.8;
    const height = 58 + r() * 58;
    const seed = r() * TAU;
    const lean = (r() - 0.3) * 24;
    const pts: THREE.Vector2[] = [];
    for (let j = 0; j <= 12; j++) {
      const u = j / 12;
      pts.push(new THREE.Vector2(Math.sin(u * 3.2 + seed) * 9 * u + lean * u * u, u * height));
    }
    const group = new THREE.Group();
    if (ctx.is3D) group.position.set(x, 0, z * 1.35);
    else group.position.set(x, -z, -z * 0.001);
    root.add(group);
    const crack = mesh(group, crackG, C.violetDark, 0.55, 1);
    if (ctx.is3D) {
      crack.rotation.x = -Math.PI / 2;
      crack.position.y = 2;
      crack.scale.set(18, 18, 1);
    } else {
      crack.scale.set(18, 6, 1);
    }
    const stem = new THREE.Mesh(
      ribbonGeo(pts, 16, 2.5),
      shaderMat(VINE_FS, { grow: { value: 0 }, cWood: col(C.wood), cLight: col(C.woodLight), cGlow: col(C.witch) }, RIBBON_VS),
    );
    stem.renderOrder = 3;
    stem.frustumCulled = false;
    group.add(stem);
    const thorns = [0.3, 0.5, 0.7].map((u, k) => {
      const p = pts[Math.round(u * 12)];
      const th = mesh(group, thornG, C.ink, 1, 4);
      th.position.set(p.x, p.y, 0);
      th.scale.x = k % 2 ? -1 : 1;
      th.rotation.z = (k % 2 ? -1 : 1) * 0.5;
      return { th, u };
    });
    const tip = pts[pts.length - 1];
    const bud = mesh(group, budG, C.witch, 1, 5);
    bud.position.set(tip.x, tip.y, 0);
    const budCore = mesh(group, budCoreG, C.white, 1, 6);
    budCore.position.set(tip.x, tip.y, 0);
    const mid = pts[7];
    const bud2 = mesh(group, budG, C.pollen, 1, 5);
    bud2.position.set(mid.x + 4, mid.y, 0);
    bud2.scale.setScalar(0.6);
    return { delay: wave * ev.intervalSec + (i / n) * 0.14, stem, thorns, bud, budCore, bud2, crack };
  });
  return {
    root,
    duration,
    update(t) {
      const out = fadeOut(t, duration - 0.3, duration);
      for (const v of list) {
        const lt = t - v.delay;
        const grow = lt < 0 ? 0 : ease(lt / 0.16) * (1 - clamp((t - (duration - 0.4)) / 0.3, 0, 1) * 0.6);
        v.stem.material.uniforms.grow.value = grow;
        v.stem.material.uniforms.opacity.value = out;
        (v.crack.material as THREE.MeshBasicMaterial).opacity = (lt < 0 ? 0 : 0.55) * out;
        for (const { th, u } of v.thorns) {
          th.visible = grow >= u;
          (th.material as THREE.MeshBasicMaterial).opacity = out;
        }
        const pop = clamp((lt - 0.12) / 0.1, 0, 1);
        const glow = 0.85 + 0.15 * Math.sin(t * 18);
        v.bud.scale.setScalar(pop * glow * (1 + 0.2 * Math.exp(-Math.max(0, lt - 0.12) * 10)));
        v.budCore.scale.setScalar(pop);
        v.bud2.scale.setScalar(0.6 * clamp((lt - 0.09) / 0.1, 0, 1));
        for (const m of [v.bud, v.budCore, v.bud2]) (m.material as THREE.MeshBasicMaterial).opacity = out;
      }
    },
  };
}

/** Fragrance pool: SolarisVFX ripple rings (sin(angle * 7 …)) over a violet ellipse, a ring pulse per tick. */
const POOL_FS = /* glsl */ `
  varying vec2 vUv;
  uniform float opacity, time, pulse;
  uniform vec3 cDark, cPurple, cLav, cWhite;
  void main(){
    float r = length(vUv);
    if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x);
    float edge = 1. - smoothstep(.9, 1., r);
    vec3 base = mix(cDark, cPurple, smoothstep(.1, .95, r));
    float fill = .28 * edge;
    float ring = 0.;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float rr = .45 + fi * .2
        + .032 * sin(ang * 7. + time * (2.6 + fi * .4) + fi * 1.7)
        + .02 * sin(ang * 13. - time * (3.9 + fi * .3) + fi * 2.3)
        + .01 * sin(ang * 19. + time * 5.3 + fi);
      float d = abs(r - rr);
      ring = max(ring, (1. - smoothstep(.006, .022, d)) + exp(-pow(d / .045, 2.)) * .3);
    }
    float petal = (1. - smoothstep(.0, .06, r - (.32 + .14 * cos(ang * 6. + time * .5)))) * .22;
    float pd = abs(r - pulse);
    float pring = exp(-pow(pd / .05, 2.)) * (1. - pulse);
    vec3 c = mix(base, cLav, clamp(ring, 0., 1.));
    c = mix(c, cLav, petal);
    c = mix(c, cWhite, pring * .7);
    float a = (fill + petal + ring * .75 + pring * .7) * opacity * edge;
    gl_FragColor = vec4(c, clamp(a, 0., 1.));
    #include <colorspace_fragment>
  }
`;

/** 향기 웅덩이: persistent elliptical pool matching the ground ellipse that hits, with rising pollen motes. */
function pool(ev: Extract<SkillVfxEvent, { kind: 'zone' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, ctx.is3D ? 0 : -ev.y, 0);
  const duration = Math.max(0.3, ev.sec);
  const tick = ev.tickSec && ev.tickSec > 0 ? ev.tickSec : 0.8;
  const plane = shaderPlane(
    root,
    ev.radius * 2,
    ctx.is3D ? ev.radiusZ * 2 * 1.35 : ev.radiusZ * 2,
    POOL_FS,
    { pulse: { value: 0 }, cDark: col(C.violetDark), cPurple: col(C.purple), cLav: col(C.lavender), cWhite: col(C.white) },
    0,
  );
  if (ctx.is3D) {
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = 2;
  }
  const r = rng(ev.x + ev.y * 0.7);
  const moteG = diamondGeo(4, 6);
  const motes = Array.from({ length: 20 }, (_, i) => {
    const a = r() * TAU;
    const rad = Math.sqrt(r()) * 0.85;
    return {
      m: mesh(root, moteG, [C.lavender, C.white, C.pollen][i % 3], 1, 2),
      x: Math.cos(a) * rad * ev.radius,
      y: Math.sin(a) * rad * ev.radiusZ,
      off: r(),
      rise: 50 + r() * 40,
    };
  });
  return {
    root,
    duration,
    update(t) {
      const op = ease(t / 0.25) * fadeOut(t, duration - 0.4, duration);
      const u = plane.material.uniforms;
      u.time.value = t;
      u.opacity.value = op;
      u.pulse.value = ease((t % tick) / tick) * 1.0;
      plane.scale.setScalar(0.85 + 0.15 * ease(t / 0.3));
      for (const m of motes) {
        const ph = (t * 0.55 + m.off) % 1;
        if (ctx.is3D) m.m.position.set(m.x + Math.sin(ph * 6 + m.off * 9) * 4, ph * m.rise, m.y * 1.35);
        else m.m.position.set(m.x + Math.sin(ph * 6 + m.off * 9) * 4, m.y + ph * m.rise, 0);
        m.m.rotation.z = ph * 6;
        (m.m.material as THREE.MeshBasicMaterial).opacity = Math.sin(ph * Math.PI) * 0.9 * op;
      }
    },
  };
}

/** Builds the effect for an event, or null for events this module doesn't draw. */
export function createWitchEffect(ev: SkillVfxEvent, ctx: VfxContext): VfxEffect | null {
  switch (ev.kind) {
    case 'projectile':
      return ev.vfxId === 'witch_pollen' ? pollenShot(ev) : null;
    case 'impact':
      return ev.vfxId === 'witch_pollen' ? pollenPuff(ev, ctx) : null;
    case 'bloom':
      return bloom(ev, ctx);
    case 'cast':
      if (ev.vfxId === 'witch_butterfly') return butterflySwarm(ev, ctx);
      if (ev.vfxId === 'witch_stained_glass') return stainedGlass(ev, ctx);
      if (ev.vfxId === 'witch_vines') return vines(ev, ctx);
      return null;
    case 'scatter':
      return ev.vfxId === 'witch_scatter' ? scatter(ev, ctx) : null;
    case 'zone':
      return ev.vfxId === 'witch_pool' ? pool(ev, ctx) : null;
    default:
      return null;
  }
}
