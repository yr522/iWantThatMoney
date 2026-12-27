/**
 * The light of the town square: by day every picture keeps its own colours, at night the ground, the houses and the
 * people darken together, while street lamps, windows and the gate shine. Needs three.js materials patched by `patch`.
 */
import * as THREE from 'three';
import type { DayLook } from './dayLook';
import { FieldParticles } from './fieldParticles';
import { glowTexture } from './fieldFloors';
import { FieldLight, type PatchOptions } from './fieldLight';

interface TownLamp {
  x: number;
  y: number;
  z: number;
  r: number;
  i: number;
  color: string;
  flicker?: boolean;
  /** Width of the glow around it in metres; none for light that only falls on things. */
  halo?: number;
}

const STREET = { y: 3, r: 7.5, i: 0.9, color: '#FFC06A', halo: 3.2 };
const DOOR = { r: 5.5, i: 0.6, color: '#FFB765' };
/** Positions follow the props in packages/shared/src/field25d.ts. */
const LAMPS: readonly TownLamp[] = [
  { x: -4.2, z: -5.3, ...STREET },
  { x: 4.2, z: -5.3, ...STREET },
  { x: -9.2, z: 2.4, ...STREET },
  { x: 9.2, z: 2.4, ...STREET },
  { x: 5.95, y: 1.85, z: 7.3, ...DOOR }, // restaurant
  { x: -8, y: 2, z: -7.6, ...DOOR }, // guild hall
  { x: 8, y: 2, z: -7.6, ...DOOR }, // tailor
  { x: 15, y: 2, z: -1.6, ...DOOR }, // inn
  { x: -13, y: 2, z: 7.9, ...DOOR }, // general store
  { x: -15, y: 1.5, z: -1.8, r: 6, i: 1, color: '#FF8A3C', flicker: true }, // forge
  { x: 0, y: 2.6, z: -18.6, r: 8, i: 1, color: '#4FA8FF' }, // gate
  { x: 0, y: 2.2, z: 1.6, r: 5.5, i: 0.55, color: '#9FD4FF' }, // fountain
];

const STARS = 170;

export class TownLight {
  private readonly light: FieldLight;
  private readonly owned: { dispose(): void }[] = [];
  private readonly haloMat: THREE.MeshBasicMaterial;
  private readonly starMat: THREE.PointsMaterial;
  private readonly glows: THREE.Object3D[] = [];

  private readonly particles: FieldParticles;
  constructor(scene: THREE.Scene, lamps: number, density: number) {
    this.particles = new FieldParticles(scene, density*.74);
    this.particles.setKinds(['petal','butterfly','firefly']);
    this.light = new FieldLight(lamps);
    this.light.setMood({ ambient: '#d4d9ed', key: '#fff3be', keyStrength: 0.38 }, { lantern: 0, clouds: 0.19, canopy: 0.36 });
    this.light.setLamps(LAMPS);

    const map = this.own(glowTexture(32, 32, (u, v) => Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2) ** 2));
    const plane = this.own(new THREE.PlaneGeometry(1, 1));
    this.haloMat = this.own(new THREE.MeshBasicMaterial({ map, color: STREET.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    for (const l of LAMPS) {
      if (!l.halo) continue;
      const m = new THREE.Mesh(plane, this.haloMat);
      m.position.set(l.x, l.y, l.z);
      m.scale.setScalar(l.halo);
      m.renderOrder = 4;
      this.glows.push(m);
      scene.add(m);
    }

    // Stars behind the mountains, spread by a fixed shuffle.
    const at = new Float32Array(STARS * 3);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < STARS; i++) at.set([(rnd() - 0.5) * 190, 4 + rnd() * 62, -72], i * 3);
    const geo = this.own(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
    this.starMat = this.own(new THREE.PointsMaterial({ color: 0xf4efd8, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    const stars = new THREE.Points(geo, this.starMat);
    this.glows.push(stars);
    scene.add(stars);
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  patch<T extends THREE.MeshBasicMaterial>(mat: T, o: PatchOptions = {}): T {
    return this.light.patch(mat, { ...o, plain: true });
  }

  basin(mirror: import('./planarMirror').PlanarMirror | null) {
    return this.light.waterMaterial({ wall: 'limestone', mood: { fog: '#d8ebff' } }, { mirror });
  }

  update(time: number, player: { x: number; y: number; z: number }, look: DayLook) {
    // The lamps are lit while the sun goes down, before it is dark.
    const lit = Math.min(1, look.night * 1.2 + look.warm * 0.3);
    this.light.update(time, player, look.ambient, { key: look.key, lamps: lit, shine: lit, lantern: look.night * 0.3, haze: look.haze });
    this.particles.setStrength('butterfly', 1-lit);
    this.particles.setStrength('petal', .86-.55*lit);
    this.particles.setStrength('firefly', lit);
    this.particles.update(time, player, look.ambient);
    this.haloMat.opacity = 0.62 * lit;
    this.starMat.opacity = look.night * 0.85;
    for (const g of this.glows) g.visible = lit > 0.01;
  }

  dispose() {
    this.particles.dispose();
    this.light.dispose();
    for (const o of this.owned) o.dispose();
    for (const g of this.glows) g.removeFromParent();
  }
}
