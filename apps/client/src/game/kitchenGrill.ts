/** The tools for grilling: an iron fire basket with a barred grate over a wood fire, the slice that turns the fish, and its platter. */
import * as THREE from 'three';
import type { WoodId } from '@moratorium/shared';
import { hash2 } from './fieldTiles';
import { mixInto, rampInto, rgb, smoothFbm2D, smoothTexture, smoothstep, type KitchenScene } from './kitchenScene';
import { TAU } from './restaurantGame';

/** The making of shapes and materials, lent by the scene that owns and disposes them. */
export interface KitchenKit {
  own<T extends { dispose(): void }>(o: T): T;
  pbr(o: Parameters<KitchenScene['pbrMaterial']>[0]): THREE.MeshStandardMaterial;
  turned(outline: readonly (readonly [number, number])[], material: THREE.Material, parts?: number): THREE.Mesh;
  ring(radius: number, tube: number, material: THREE.Material, arc?: number): THREE.Mesh;
}

/** Where the grate is: its middle, half its size, the height of its bars and the distance between them. */
export const GRATE = { z: -0.12, w: 1.72, d: 0.74, top: 1.04, bar: 0.24 } as const;

interface Wood {
  /** Bark from its dark cracks to its light ridges, the sawn end, and the colour of its fire. */
  bark: readonly string[]; end: readonly string[]; fire: string; flame: string;
  /** Veins that shine by themselves. */
  glow?: string;
}
export const WOODS: Record<WoodId, Wood> = {
  pine_log: { bark: ['#4a2d1c', '#75492c', '#9c683f', '#b98654'], end: ['#c9904f', '#f0cb8e'], fire: '#ff9a3c', flame: '#ffffff' },
  oak_log: { bark: ['#24160e', '#3e2819', '#5a3d27', '#775337'], end: ['#946034', '#d0a068'], fire: '#ff8430', flame: '#ffe0c4' },
  sun_heartwood: { bark: ['#3e130c', '#6d2212', '#a13a1a', '#cf5f28'], end: ['#c2511f', '#ffc05e'], fire: '#ffb648', flame: '#fff3b4', glow: '#ffb03a' },
};

export class FireBasket {
  readonly group = new THREE.Group();
  private readonly logs: THREE.Mesh[] = [];
  private readonly skins = new Map<WoodId, THREE.Material[]>();
  private readonly sparks: THREE.InstancedMesh;
  private readonly bars: THREE.MeshStandardMaterial;
  private readonly coals: THREE.MeshStandardMaterial;
  private readonly bed: THREE.MeshStandardMaterial;
  private readonly flames: THREE.Mesh[] = [];
  private readonly spark = new THREE.Object3D();
  private wood: WoodId | null = null;

  constructor(private readonly kit: KitchenKit) {
    const { group } = this;
    const { w, d, top, bar } = GRATE;
    // Forged iron: soft hammered tones, never flat black.
    const tones = ['#2c2a30', '#3b3940', '#4b4951', '#5f5c64'].map(rgb);
    const forged = kit.own(smoothTexture(128, 128, (x, y, o) => rampInto(o, tones, smoothFbm2D(x / 128 * 5, y / 128 * 5, 301, 4, 5, 5) * 4.4 - 0.7), true));
    const iron = kit.pbr({ map: forged, bumpMap: forged, bumpScale: 0.6, metalness: 0.55, roughness: 0.5, reflect: 0.75 });
    const brass = kit.pbr({ color: '#dba348', metalness: 0.7, roughness: 0.3, reflect: 0.85 });
    this.bars = kit.pbr({ color: '#55525b', metalness: 0.6, roughness: 0.42, reflect: 0.8 });
    const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => { o.position.set(x, y, z); group.add(o); return o; };
    const rod = (long: number, r: number, material: THREE.Material, axis: 'x' | 'y' | 'z', parts = 10) => {
      const geo = kit.own(new THREE.CylinderGeometry(r, r, long, parts));
      if (axis === 'x') geo.rotateZ(Math.PI / 2);
      if (axis === 'z') geo.rotateX(Math.PI / 2);
      return new THREE.Mesh(geo, material);
    };

    // Four posts on curled feet, each ending in a brass bud.
    const curl = new THREE.CatmullRomCurve3([[0, 0.3, 0], [0.02, 0.14, 0], [0.1, 0.045, 0], [0.21, 0.05, 0], [0.24, 0.12, 0], [0.19, 0.15, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const foot = kit.own(new THREE.TubeGeometry(curl, 22, 0.042, 8));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      put(rod(top - 0.16, 0.05, iron, 'y'), sx * w, 0.24 + (top - 0.16) / 2, sz * d);
      put(new THREE.Mesh(foot, iron), sx * w, 0, sz * d).rotation.y = Math.atan2(-sz * 0.7, sx);
      put(kit.turned([[0, 0], [0.062, 0], [0.075, 0.03], [0.05, 0.055], [0.078, 0.1], [0.07, 0.15], [0.03, 0.19], [0, 0.215]], brass, 18), sx * w, top + 0.06, sz * d);
    }
    // The fire pan and the rails around it; the front stays open so the wood can be seen burning.
    const pan = new THREE.Mesh(kit.own(new THREE.BoxGeometry(w * 2, 0.07, d * 2)), iron);
    put(pan, 0, 0.27, 0);
    for (const sz of [-1, 1]) {
      put(rod(w * 2, 0.036, iron, 'x'), 0, 0.42, sz * d);
      put(rod(w * 2, 0.036, iron, 'x'), 0, top - 0.06, sz * d);
    }
    for (const sx of [-1, 1]) {
      for (const y of [0.42, 0.64, top - 0.06]) put(rod(d * 2, 0.032, iron, 'z'), sx * w, y, 0);
      // An iron scroll on each end of the front.
      const scroll = put(kit.ring(0.12, 0.026, iron, TAU * 0.8), sx * (w - 0.2), 0.42 + 0.15, d);
      scroll.rotation.z = sx > 0 ? 0.6 : Math.PI - 0.6 + TAU * 0.2;
    }
    // The sun of the borrowed daylight, on the front rail.
    const sun = new THREE.Group();
    const face = new THREE.Mesh(kit.own(new THREE.SphereGeometry(0.11, 28, 14)), brass);
    face.scale.z = 0.4;
    sun.add(face);
    const ray = kit.own(new THREE.ConeGeometry(0.03, 0.11, 4).scale(1, 1, 0.5).translate(0, 0.17, 0));
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(ray, brass);
      m.rotation.z = (i / 12) * TAU;
      m.scale.y = i % 2 ? 0.7 : 1;
      sun.add(m);
    }
    put(sun, 0, 0.33, d + 0.05);

    // Logs across one another on a bed of coals.
    const log = kit.own(new THREE.CylinderGeometry(0.105, 0.115, 2.5, 18, 6).rotateZ(Math.PI / 2));
    const at = log.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const bend = Math.sin(at.getX(i) * 1.7) * 0.025;
      at.setXYZ(i, at.getX(i), at.getY(i) + bend, at.getZ(i) + bend * 0.6);
    }
    log.computeVertexNormals();
    for (const [x, y, z, turn, lean, long] of [[-0.12, 0.44, 0.3, 0.05, 0.01, 1], [0.1, 0.43, -0.34, -0.07, 0, 1.02], [0.02, 0.6, 0.03, 0.34, 0.04, 0.86], [-0.2, 0.58, -0.06, -0.42, -0.03, 0.7]] as const) {
      const mesh = put(new THREE.Mesh(log), x, y, z);
      mesh.rotation.set(hash2(this.logs.length, 1, 311) * 6, turn, lean, 'YZX');
      mesh.scale.x = long;
      this.logs.push(mesh);
    }
    // Ash and embers: dark crust with a glow drifting through it.
    const embers = kit.own(smoothTexture(256, 128, (x, y, o) => {
      const n = smoothFbm2D(x / 256 * 14, y / 128 * 7, 313, 4), hot = 1 - smoothstep(0.02, 0.16, Math.abs(n - 0.5));
      mixInto(o, rgb('#2a1410'), rgb('#ff6a18'), hot * 0.95);
      mixInto(o, [o.r, o.g, o.b], rgb('#ffc24a'), smoothstep(0.75, 1, hot) * 0.7);
    }));
    this.bed = kit.pbr({ map: embers, roughness: 0.95, reflect: 0.05, glowMap: embers });
    const bed = put(new THREE.Mesh(kit.own(new THREE.PlaneGeometry(w * 2 - 0.12, d * 2 - 0.12).rotateX(-Math.PI / 2)), this.bed), 0, 0.312, 0);
    bed.castShadow = false;
    this.coals = kit.pbr({ color: '#241512', roughness: 0.95, reflect: 0.1, glow: '#b3260a' });
    const coal = kit.own(new THREE.DodecahedronGeometry(0.105, 0));
    for (let i = 0; i < 14; i++) {
      const m = put(new THREE.Mesh(coal, this.coals), ((i % 7) - 3) * 0.47 + (hash2(i, 1, 312) - 0.5) * 0.24, 0.335, (i < 7 ? 0.46 : -0.3) + (hash2(i, 2, 312) - 0.5) * 0.22);
      m.rotation.set(hash2(i, 3, 312) * 3, hash2(i, 4, 312) * 3, 0);
      m.scale.set(1.15, 0.6 + hash2(i, 5, 312) * 0.3, 1);
    }

    // The grate: bars from front to back in a frame, with a twisted handle to the right.
    const many = Math.floor((w - 0.05) / bar);
    for (let i = -many; i <= many; i++) put(rod(d * 2, 0.021, this.bars, 'z', 8), i * bar, top - 0.021, 0);
    for (const sz of [-1, 1]) put(rod(w * 2 + 0.06, 0.034, this.bars, 'x'), 0, top - 0.05, sz * (d - 0.04));
    const twist = kit.own(new THREE.BoxGeometry(0.72, 0.062, 0.062, 40, 1, 1));
    const tp = twist.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const a = tp.getX(i) * 11, [y, z] = [tp.getY(i), tp.getZ(i)];
      tp.setXYZ(i, tp.getX(i), y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a));
    }
    twist.computeVertexNormals();
    put(new THREE.Mesh(twist, iron), w + 0.36, top - 0.05, 0);
    const grip = put(this.grip(0.62), w + 0.7, top - 0.05, 0);
    grip.rotation.z = -Math.PI / 2;

    this.sparks = kit.own(new THREE.InstancedMesh(kit.own(new THREE.OctahedronGeometry(0.018, 0)), kit.own(new THREE.MeshBasicMaterial({ color: '#ffc061', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 12));
    this.sparks.frustumCulled = false;
    this.sparks.userData.airy = true;
    group.add(this.sparks);
    group.position.z = GRATE.z;
  }

  /** A turned wooden grip with brass caps, along +y from its foot. */
  grip(long: number) {
    const { kit } = this;
    const tones = ['#6b3a1e', '#8a5029', '#a96a3a', '#c18650'].map(rgb);
    const grain = kit.own(smoothTexture(64, 128, (x, y, o) => rampInto(o, tones, smoothFbm2D(x / 64 * 9, y / 128 * 2.4, 321, 3, 9) * 3.6 - 0.2)));
    grain.wrapS = THREE.RepeatWrapping;
    const part = new THREE.Group();
    const brass = kit.pbr({ color: '#d29a44', metalness: 0.7, roughness: 0.34, reflect: 0.8 });
    part.add(kit.turned([[0, 0.02], [0.055, 0.02], [0.072, long * 0.3], [0.06, long * 0.55], [0.078, long * 0.86], [0.05, long], [0, long]], kit.pbr({ map: grain, roughness: 0.5, reflect: 0.4 }), 20));
    part.add(kit.turned([[0, -0.03], [0.05, -0.03], [0.066, 0], [0.066, 0.05], [0.05, 0.07], [0, 0.07]], brass, 20));
    return part;
  }

  private skin(id: WoodId) {
    let skin = this.skins.get(id);
    if (skin) return skin;
    const { bark, end, glow } = WOODS[id], { kit } = this;
    const [tones, [ringDark, ringLight]] = [bark.map(rgb), end.map(rgb)];
    const W = 256, H = 256;
    // Furrows run along the log; u goes round it.
    const furrow = (x: number, y: number) => {
      const u = x / W * 9, v = y / H * 5, warp = smoothFbm2D(u, v, 331, 3, 9) * 1.6;
      return Math.abs(((u + warp + smoothFbm2D(u, v * 0.5, 332, 2, 9) * 1.2) % 1) - 0.5) * 2;
    };
    const map = kit.own(smoothTexture(W, H, (x, y, o) => rampInto(o, tones, smoothstep(0.02, 0.6, furrow(x, y)) * 2.1 + smoothFbm2D(x / W * 7, y / H * 9, 333, 3, 7) * 1.2)));
    map.wrapS = THREE.RepeatWrapping;
    const lit = glow ? kit.own(smoothTexture(W, H, (x, y, o) => mixInto(o, [0, 0, 0], rgb(glow), (1 - smoothstep(0.03, 0.3, furrow(x, y))) * 0.9))) : null;
    if (lit) lit.wrapS = THREE.RepeatWrapping;
    const round = kit.pbr({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.86, reflect: 0.2, glowMap: lit, glowStrength: 0.9 });
    const sawn = kit.own(smoothTexture(128, 128, (x, y, o) => {
      const r = Math.hypot(x - 63.5, y - 63.5) / 64 + (smoothFbm2D(x / 24, y / 24, 334, 2) - 0.5) * 0.1;
      mixInto(o, ringLight, ringDark, 0.5 + 0.5 * Math.sin(r * 34));
      mixInto(o, [o.r, o.g, o.b], tones[0], smoothstep(0.86, 0.98, r));
    }));
    const cut = kit.pbr({ map: sawn, roughness: 0.8, reflect: 0.2, glowMap: glow ? sawn : null, glowStrength: 0.35 });
    skin = [round, cut, cut];
    this.skins.set(id, skin);
    return skin;
  }

  /** Takes the kitchen's own flame picture once it has loaded: a row before the logs and one behind. */
  kindle(flame: THREE.Mesh) {
    if (this.flames.length) return;
    const back = this.kit.own(flame.geometry.clone()), uv = back.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const material = this.kit.own((flame.material as THREE.MeshBasicMaterial).clone());
    for (const [geometry, x, z] of [[back, 0.06, -0.3], [flame.geometry, -0.05, 0.42]] as const) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, 0.33, z);
      this.flames.push(mesh);
      this.group.add(mesh);
    }
  }

  /** `heat` 0–1 is how strongly it burns. */
  burn(id: WoodId, heat: number, time: number, calm: boolean) {
    if (this.wood !== id) {
      this.wood = id;
      for (const log of this.logs) log.material = this.skin(id);
    }
    for (const flame of this.flames) {
      (flame.material as THREE.MeshBasicMaterial).color.set(WOODS[id].flame);
      flame.scale.set(1.72, 0.5 + heat * (flame.position.z < 0 ? 0.62 : 0.42), 1);
    }
    const breath = calm ? 1 : 0.82 + 0.18 * Math.sin(time * 3.1) * Math.sin(time * 1.7);
    this.coals.emissiveIntensity = heat * breath;
    this.bed.emissiveIntensity = (0.25 + heat * 0.75) * breath;
    this.bars.emissive.set('#6e1c04');
    this.bars.emissiveIntensity = heat * 0.42 * breath;
    this.sparks.visible = heat > 0.4 && !calm;
    if (!this.sparks.visible) return;
    for (let i = 0; i < this.sparks.count; i++) {
      const turn = time * (0.42 + hash2(i, 1, 341) * 0.3) + hash2(i, 2, 341), round = Math.floor(turn), life = turn - round;
      const x = (hash2(i, round, 342) - 0.5) * 2.9;
      this.spark.position.set(x + Math.sin(life * 7 + i) * 0.09, 0.5 + life * 1.9, (hash2(i, round, 343) - 0.5) * 1.3);
      this.spark.scale.setScalar(Math.min(1, life * 8) * (1 - life) * 1.5);
      this.spark.updateMatrix();
      this.sparks.setMatrixAt(i, this.spark.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }
}

/** A pierced iron fish slice. Its blade lies flat around its own middle; the handle rises towards the player. */
export function fishSlice(kit: KitchenKit, grip: THREE.Object3D) {
  const slice = new THREE.Group(), held = new THREE.Group();
  // Held from the right, so the handle does not point straight at the player.
  held.rotation.y = 0.62;
  slice.add(held);
  const iron = kit.pbr({ color: '#8b8892', metalness: 0.65, roughness: 0.34, reflect: 0.9 });
  const [hw, hd, r] = [0.78, 0.3, 0.13];
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw - 0.05, hd - r);
  shape.quadraticCurveTo(hw - 0.06, hd, hw - r - 0.06, hd);
  shape.lineTo(-hw + r + 0.06, hd);
  shape.quadraticCurveTo(-hw + 0.06, hd, -hw + 0.05, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Path();
    slot.absarc(i * 0.19, 0.13, 0.03, 0, Math.PI, false);
    slot.absarc(i * 0.19, -0.13, 0.03, Math.PI, TAU, false);
    shape.holes.push(slot);
  }
  held.add(new THREE.Mesh(kit.own(new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }).rotateX(-Math.PI / 2).translate(0, -0.03, 0)), iron));
  const neck = new THREE.CatmullRomCurve3([[0, -0.015, 0.24], [0, 0.0, 0.42], [0, 0.12, 0.62], [0, 0.34, 1.0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  held.add(new THREE.Mesh(kit.own(new THREE.TubeGeometry(neck, 20, 0.032, 8)), iron));
  grip.position.set(0, 0.34, 1);
  grip.rotation.x = Math.PI / 2 - 0.52;
  held.add(grip);
  return slice;
}

/** A long cream platter with a blue line, and a sprig of herbs beside the fish. */
export function fishPlatter(kit: KitchenKit) {
  const platter = new THREE.Group();
  const blue = rgb('#3876a8'), cream = ['#f1e3c6', '#fbf0d9', '#fff8e8'].map(rgb);
  const glaze = kit.own(smoothTexture(256, 128, (x, y, o) => {
    const v = 1 - (y + 0.5) / 128;
    rampInto(o, cream, smoothFbm2D(x / 256 * 8, v * 4, 351, 3, 8) * 2);
    const line = (at: number, half: number) => 1 - smoothstep(half, half + 0.012, Math.abs(v - at));
    mixInto(o, [o.r, o.g, o.b], blue, Math.max(line(0.63, 0.026), line(0.7, 0.007)) * 0.92);
  }));
  glaze.wrapS = THREE.RepeatWrapping;
  const dish = kit.turned([[0, 0], [1.05, 0], [1.2, 0.02], [1.5, 0.1], [1.78, 0.17], [1.8, 0.195], [1.77, 0.205], [1.5, 0.145], [1.24, 0.07], [1.1, 0.05], [0, 0.05]], kit.pbr({ map: glaze, roughness: 0.3, reflect: 0.7, gloss: 1 }), 72);
  dish.scale.z = 0.6;
  platter.add(dish);
  const stem = new THREE.CatmullRomCurve3([[-0.42, 0.02, 0.05], [-0.1, 0.05, 0], [0.22, 0.05, 0.03], [0.46, 0.03, -0.04]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const sprig = new THREE.Group();
  sprig.add(new THREE.Mesh(kit.own(new THREE.TubeGeometry(stem, 20, 0.014, 6)), kit.pbr({ color: '#5b7f30', roughness: 0.6 })));
  const leaf = kit.own(new THREE.SphereGeometry(1, 14, 8).scale(0.13, 0.018, 0.05).translate(0.12, 0, 0));
  const greens = ['#4b8a2b', '#6aa53a', '#8dbb4a'].map((color) => kit.pbr({ color, roughness: 0.46, reflect: 0.3 }));
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(leaf, greens[i % 3]);
    stem.getPoint(0.14 + i * 0.105, m.position);
    m.rotation.set(0, (i % 2 ? 1 : -1) * (0.85 - i * 0.05), 0.22);
    m.scale.setScalar(1.05 - i * 0.045);
    sprig.add(m);
  }
  sprig.position.set(0.42, 0.075, 0.64);
  sprig.rotation.y = 0.2;
  platter.add(sprig);
  return platter;
}
