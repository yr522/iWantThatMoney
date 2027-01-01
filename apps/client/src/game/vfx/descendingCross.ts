import { crossLight } from './crossLight';
import * as THREE from 'three';
import { CROSS_IMPACT_SEC } from '../basicAttack';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

const tau = Math.PI * 2;
const unit = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - unit(v)) ** 3;

// Four flared arms with a central point and two small shoulders on each finial.
// The origin is the crossing of the arms, 100 units above the bottom tip.
export function reliquary() {
  const outline = new THREE.Shape();
  outline.moveTo(-6, 6);
  for (let i = 0; i < 4; i++) {
    const h = i === 2 ? 100 : 46;
    const c = Math.round(Math.cos(i * tau / 4)), s = Math.round(Math.sin(i * tau / 4));
    const pt = (x: number, y: number): [number, number] => [c * x + s * y, c * y - s * x];
    outline.lineTo(...pt(-6, h - 30));
    outline.quadraticCurveTo(...pt(-6, h - 16), ...pt(-13, h - 11));
    for (const [x, y] of [[-6, h - 8], [0, h], [6, h - 8], [13, h - 11]]) outline.lineTo(...pt(x, y));
    outline.quadraticCurveTo(...pt(6, h - 16), ...pt(6, h - 30));
    outline.lineTo(...pt(6, 6));
  }
  const geo = new THREE.ExtrudeGeometry(outline, {
    depth: 6, curveSegments: 5, bevelThickness: 3, bevelSize: 2.5, bevelSegments: 1,
  });
  geo.translate(0, 100, -3);
  return geo;
}

// One indexed mesh for all concentric bands, radial strokes and compass diamonds.
function illuminatedSeal() {
  const pos: number[] = [], indices: number[] = [];
  function point(radius: number, angle: number) {
    pos.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  function quad(r1: number, r2: number, a: number, b: number, diamond = false) {
    const k = pos.length / 3;
    const mid = (a + b) / 2;
    point(r1, diamond ? mid : a);
    point(diamond ? (r1 + r2) / 2 : r2, a);
    point(r2, diamond ? mid : b);
    point(diamond ? (r1 + r2) / 2 : r1, b);
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  for (let i = 0; i < 96; i++) {
    const a = tau * i / 96, b = tau * (i + 1) / 96;
    quad(0.96, 0.99, a, b);
    quad(0.77, 0.79, a, b);
    if (i % 12 !== 0) quad(0.85, i % 3 ? 0.9 : 0.94, a - 0.012, a + 0.012);
    else {
      quad(0.69, i % 24 ? 1.07 : 1.17, a - 0.073, a + 0.073, true);
      quad(0.12, 0.69, a - 0.09, a + 0.09, true);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  return geo;
}

/** `size`: of the cross; `stands`: seconds it stays after landing before it fades; `spread`: how far past the seal the wave runs; `height`: where its tip starts from; `seal`: whether it leaves its own on the floor. */
interface CrossShape { size?: number; stands?: number; spread?: number; height?: number; seal?: boolean }

export function descendingCross(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext, { size = 1, stands = 0, spread = 3.02, height, seal: sealed = true }: CrossShape = {}): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const radius = ev.hitbox.rangeX;
  const light = crossLight();
  const u = light.uniforms;
  const plane = new THREE.PlaneGeometry();
  function add<M extends THREE.Material>(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: M, order: number) {
    const obj = new THREE.Mesh(geo, mat);
    obj.renderOrder = order;
    parent.add(obj);
    return obj;
  }
  const tint = (color: number) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });

  const cross = new THREE.Group();
  const startHeight = height ?? Math.max(108, (ev.targetHeight ?? 0) + 16);
  cross.scale.setScalar(0.68 * 0.8 * size);
  root.add(cross);
  add(cross, reliquary(), light.metal, 3);
  const stone = add(cross, new THREE.OctahedronGeometry(10), tint(0x933a0a), 4);
  stone.position.set(0, 100, 6);
  const core = add(cross, new THREE.OctahedronGeometry(5), tint(0xfffce5), 5);
  core.position.set(0, 100, 12);
  const aura = add(cross, plane, light.aura, 6);
  aura.position.set(0, 100, 18);
  aura.scale.set(184, 164, 1);
  const wake = add(cross, plane, light.wake, 2);
  wake.position.set(0, 161, -8);
  wake.scale.set(72, 156, 1);
  const strike = add(root, plane, light.strike, 7);
  strike.position.set(0, 14, 12);
  strike.scale.set(radius * 3.8, radius * 2.2, 1);

  const floor = new THREE.Group();
  root.add(floor);
  if (ctx.is3D) {
    floor.rotation.x = -tau / 4;
    floor.position.y = 2;
  } else floor.scale.y = 1 / 1.35;
  const backing = add(floor, plane, light.backing, -2);
  const glow = add(floor, plane, light.sealGlow, -1);
  const seal = add(floor, illuminatedSeal(), light.seal, 0);
  backing.visible = glow.visible = seal.visible = sealed;
  const wave = add(floor, plane, light.wave, 1);
  // The floor is rotated into XZ, so local +Z lifts the wave along world +Y.
  if (ctx.is3D) wave.position.z = 12;
  const rays = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color: 0xffefae, transparent: true, depthWrite: false }), 18);
  // Solaris disposes owned geometries on expiry, cancellation and scene teardown.
  rays.geometry.addEventListener('dispose', () => rays.dispose());
  rays.frustumCulled = false;
  rays.renderOrder = 6;
  root.add(rays);
  const mote = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const velocity = new THREE.Vector3();

  return {
    root, duration: CROSS_IMPACT_SEC + 0.57 + stands,
    update(t) {
      const age = t - CROSS_IMPACT_SEC;
      const lift = ease(t / 0.24);
      const fall = unit(1 + age / 0.18) ** 2.8;
      const opacity = ease(t / 0.15) * (1 - unit((age - 0.30 - stands) / 0.25));
      cross.position.y = startHeight + 8 * lift - (startHeight + 12) * fall;
      cross.rotation.y = 0.21 + 0.24 * (1 - lift);
      stone.material.opacity = core.material.opacity = u.alpha.value = opacity;
      u.age.value = age;
      u.charge.value = ease((t - 0.14) / 0.2) * (1 - ease(age / 0.14));
      u.travel.value = age < 0 ? fall * 1.8 : 1.8 * (1 - ease(age / 0.13));
      wake.visible = u.travel.value > 0.01;
      floor.visible = rays.visible = strike.visible = age >= 0;
      if (age < 0) return;

      const pulse = ease(age / 0.34);
      u.impact.value = 1 - ease((age - 0.035) / 0.13);
      u.echo.value = Math.max(0, 1 - Math.abs(age - ev.intervalSec) / 0.08);
      strike.visible = age < ev.intervalSec + 0.08;
      seal.scale.setScalar(radius * (0.84 + 0.16 * ease(age / 0.09)));
      seal.rotation.z = pulse * 0.15;
      backing.scale.setScalar(seal.scale.x * 2.7);
      glow.scale.copy(backing.scale);
      glow.rotation.z = seal.rotation.z;
      wave.visible = age < 0.36;
      wave.scale.setScalar(radius * (0.72 + spread * pulse));
      rays.material.opacity = 1 - unit((age - 0.12) / 0.29);
      for (let i = 0; i < rays.count; i++) {
        const angle = i * 2.4;
        const reach = (0.45 + (i % 5) * 0.18) * radius;
        mote.position.set(Math.cos(angle) * reach * pulse, 4 + age * (235 + i % 7 * 36 - 630 * age),
          Math.sin(angle) * reach * pulse);
        const speed = reach * 3 * (1 - unit(age / 0.34)) ** 2 / 0.34;
        velocity.set(Math.cos(angle) * speed, 235 + i % 7 * 36 - 1260 * age, Math.sin(angle) * speed);
        mote.quaternion.setFromUnitVectors(up, velocity.normalize());
        mote.scale.set(1.15, 2 + 16 * (1 - pulse), 1.15);
        mote.updateMatrix();
        rays.setMatrixAt(i, mote.matrix);
      }
      rays.instanceMatrix.needsUpdate = true;
    },
  };
}
