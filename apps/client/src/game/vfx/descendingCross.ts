import * as THREE from 'three';
import { CROSS_IMPACT_SEC } from '../basicAttack';
import type { SkillVfxEvent } from '../skillRuntime';
import type { VfxContext, VfxEffect } from './witchVfx';

const tau = Math.PI * 2;
const unit = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - unit(v)) ** 3;

// Four flared arms with a central point and two small shoulders on each finial.
// The origin is the crossing of the arms, 100 units above the bottom tip.
function reliquary() {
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
  // The effects pass has no scene lights. Bake warm facet lighting into the bevel.
  const n = geo.getAttribute('normal');
  const rgb: number[] = [];
  const color = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const light = n.getY(i) - 0.6 * n.getX(i);
    color.set(Math.abs(n.getZ(i)) > 0.99 ? 0xfff6c9 : light > 0.3 ? 0xffbb43 : light > -0.2 ? 0xbb651a : 0x98451b);
    rgb.push(color.r, color.g, color.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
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

export function descendingCross(ev: Extract<SkillVfxEvent, { kind: 'cast' }>, ctx: VfxContext): VfxEffect {
  const root = new THREE.Group();
  root.position.set(ev.x, -ev.y, 0);
  const radius = ev.hitbox.rangeX;
  function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, order: number, glow = false) {
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, vertexColors: !!geo.getAttribute('color'),
      blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const obj = new THREE.Mesh(geo, mat);
    obj.renderOrder = order;
    parent.add(obj);
    return obj;
  }

  const cross = new THREE.Group();
  cross.scale.setScalar(0.68);
  root.add(cross);
  const body = add(cross, reliquary(), 0xffffff, 3);
  const stone = add(cross, new THREE.OctahedronGeometry(10), 0xc37012, 4);
  stone.position.set(0, 100, 6);
  const core = add(cross, new THREE.OctahedronGeometry(5), 0xfffce5, 5);
  core.position.set(0, 100, 12);
  const trail = add(cross, new THREE.PlaneGeometry(9, 112), 0xffdf87, 2, true);
  trail.position.set(0, 152, -6);

  const floor = new THREE.Group();
  root.add(floor);
  if (ctx.is3D) {
    floor.rotation.x = -tau / 4;
    floor.position.y = 2;
  } else floor.scale.y = 1 / 1.35;
  const seal = add(floor, illuminatedSeal(), 0xffdf85, 0);
  const wave = add(floor, new THREE.RingGeometry(0.94, 1, 80), 0xfff7cd, 1);
  const rim = add(floor, new THREE.RingGeometry(0.98, 1, 80), 0xffcb60, 1);
  const flash = add(floor, new THREE.CircleGeometry(1, 48), 0xffdfa1, -1, true);
  const rays = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color: 0xffefae, transparent: true, depthWrite: false }), 18);
  // Solaris disposes owned geometries on expiry, cancellation and scene teardown.
  rays.geometry.addEventListener('dispose', () => rays.dispose());
  rays.frustumCulled = false;
  rays.renderOrder = 6;
  root.add(rays);
  const mote = new THREE.Object3D();

  return {
    root, duration: CROSS_IMPACT_SEC + 0.57,
    update(t) {
      const age = t - CROSS_IMPACT_SEC;
      const lift = ease(t / 0.24);
      const fall = unit(1 + age / 0.18) ** 2.8;
      const opacity = ease(t / 0.15) * (1 - unit((age - 0.30) / 0.25));
      cross.position.y = 92 + 8 * lift - 105 * fall;
      cross.rotation.y = 0.21 + 0.24 * (1 - lift);
      body.material.opacity = stone.material.opacity = core.material.opacity = opacity;
      trail.material.opacity = age < 0 ? 0.87 * fall : 0;
      floor.visible = rays.visible = age >= 0;
      if (age < 0) return;

      const pulse = ease(age / 0.34);
      const afterglow = Math.max(0, 1 - Math.abs(age - ev.intervalSec) / 0.08);
      seal.scale.setScalar(radius * (0.84 + 0.16 * ease(age / 0.09)));
      seal.rotation.z = pulse * 0.15;
      seal.material.opacity = opacity;
      wave.scale.setScalar(radius * (0.24 + 1.27 * pulse));
      rim.scale.setScalar(radius * (0.30 + 1.31 * pulse));
      wave.material.opacity = 1 - unit(age / 0.34);
      rim.material.opacity = 0.9 * wave.material.opacity;
      flash.scale.setScalar(radius * (0.54 + pulse * 0.42));
      flash.material.opacity = 0.98 * (1 - unit(age / 0.12)) + 0.23 * afterglow;
      rays.material.opacity = 1 - unit((age - 0.12) / 0.29);
      for (let i = 0; i < rays.count; i++) {
        const angle = i * 2.4;
        const reach = (0.45 + (i % 5) * 0.18) * radius;
        mote.position.set(Math.cos(angle) * reach * pulse, 4 + age * (235 + i % 7 * 36 - 630 * age),
          Math.sin(angle) * reach * pulse);
        mote.rotation.z = -Math.cos(angle) * (1 - pulse) * 1.1;
        mote.scale.set(1.45, 2 + 12 * (1 - pulse), 1.45);
        mote.updateMatrix();
        rays.setMatrixAt(i, mote.matrix);
      }
      rays.instanceMatrix.needsUpdate = true;
    },
  };
}
