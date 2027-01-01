/** Cream pasta: noodles that are loose in the pot and the pan, then wound into a nest on a dark plate. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from './fieldTiles';
import { clamp01, smoothFbm2D, smoothstep } from './kitchenScene';
import { BOARD, MORPH, NO_STROKES, SHREDS, Scatter, foodSkin, grated, leafShape, melted, parsley, place, sheet, shredShape, solid, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { POT_LIFT, TAU } from './restaurantGame';

const STRANDS = 90, ALONG = 96, AROUND = 6;

/** One noodle lying loose, as far along as `t`. */
function loose(i: number, t: number, o: THREE.Vector3) {
  const r = (k: number) => hash2(i, k, 701), wide = 0.3 + 0.82 * Math.sqrt(r(1));
  const a = r(2) * TAU + t * TAU * (0.75 + 0.5 * r(3)) * (r(4) > 0.5 ? 1 : -1);
  const x = Math.cos(a) * wide * (0.85 + 0.15 * Math.sin(a * 2 + i)) + 0.16 * (r(5) - 0.5), z = Math.sin(a) * wide * (0.8 + 0.2 * Math.cos(a * 3 + i)) + 0.16 * (r(6) - 0.5);
  o.set(x, 0.05 + 0.2 * r(7) + 0.045 * Math.sin(a * 3 + i * 1.7), z);
}
/**
 * The same noodle in the nest. Noodles run side by side in locks; low locks lie round the outside, higher ones are
 * smaller and lean, and the last few are folded over the top.
 */
const LOCKS = [
  // radius, height, lean, which way it leans, off the middle, turns
  [0.88, 0.1, 0.02, 0.4, 0.03, 1.2], [0.8, 0.2, 0.05, 2.2, 0.05, 1.25], [0.66, 0.3, 0.08, 4.2, 0.06, 1.25], [0.5, 0.3, 0.06, 1.1, 0.04, 1.3],
  [0.7, 0.36, 0.14, 5.7, 0.08, 0.95], [0.52, 0.45, 0.14, 1.5, 0.08, 1.1], [0.3, 0.44, 0.06, 2.8, 0.03, 1.4], [0.42, 0.55, 0.2, 3.3, 0.1, 0.9], [0.24, 0.6, 0.16, 0.2, 0.06, 1.2], [0.3, 0.68, 0.22, 5.1, 0.1, 0.8],
] as const;
/** Noodles side by side in a lock: one in the middle, the others packed round it. */
const PACK = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * TAU / 8), Math.sin(i * TAU / 8)])] as const;
function nested(i: number, t: number, o: THREE.Vector3) {
  const lock = i % LOCKS.length, [wide, high, lean, way, off, turns] = LOCKS[lock], [px, py] = PACK[Math.floor(i / LOCKS.length) % PACK.length];
  const a = way * 1.7 + (t - 0.5) * TAU * turns + (hash2(i, 1, 711) - 0.5) * 0.5;
  // Its place among its neighbours, slowly turning over.
  const spin = 0.7 * Math.sin(a * 0.8 + lock) + lock, across = 0.115 * (px * Math.cos(spin) - py * Math.sin(spin)), up = 0.075 * (px * Math.sin(spin) + py * Math.cos(spin));
  const r = wide + across + 0.05 * Math.sin(a * 2 + lock * 1.3) + 0.016 * Math.sin(a * 3 + i);
  // The ends tuck in under the rest.
  const end = smoothstep(0.84, 1, Math.abs(t - 0.5) * 2);
  o.set(Math.cos(a) * r * (1 - 0.2 * end) + off * Math.cos(way), high + up + lean * Math.sin(a - way) - 0.12 * end + 0.014 * Math.cos(a * 3 + i), Math.sin(a) * r * (1 - 0.2 * end) + off * Math.sin(way));
  o.y = Math.max(0.04, o.y);
}
function strandGeometry() {
  const p = new THREE.Vector3();
  const tubes = (at: typeof loose) => {
    const parts = Array.from({ length: STRANDS }, (_, i) => {
      const line = new THREE.CatmullRomCurve3(Array.from({ length: 44 }, (_, k) => { at(i, k / 43, p); return p.clone(); }));
      const geo = new THREE.TubeGeometry(line, ALONG, 1, AROUND), pos = geo.attributes.position, core = new Float32Array(pos.count * 3), c = new THREE.Vector3();
      for (let k = 0; k < pos.count; k++) line.getPointAt(Math.floor(k / (AROUND + 1)) / ALONG, c).toArray(core, k * 3);
      geo.setAttribute('core', new THREE.BufferAttribute(core, 3));
      return geo;
    });
    const whole = mergeGeometries(parts)!;
    for (const g of parts) g.dispose();
    return whole;
  };
  const geo = tubes(loose), nest = tubes(nested);
  geo.setAttribute('soft', nest.attributes.core);
  geo.setAttribute('softNormal', nest.attributes.normal);
  const tone = new Float32Array(geo.attributes.position.count), each = tone.length / STRANDS;
  for (let i = 0; i < tone.length; i++) tone[i] = hash2(Math.floor(i / each), 3, 721);
  geo.setAttribute('tone', new THREE.BufferAttribute(tone, 1));
  geo.setAttribute('position', geo.attributes.core);
  geo.deleteAttribute('core');
  geo.deleteAttribute('uv');
  return geo;
}

/** Cream that has run out over a plate, with a soft uneven edge. */
export function poolGeometry(wide: number, high: number, wave: number, seed: number) {
  return sheet(26, 120, (u, v, o) => {
    const a = v * TAU, r = wide * (1 + wave * (smoothFbm2D(Math.cos(a) * 1.5 + 7, Math.sin(a) * 1.5 + 7, seed, 3) - 0.5) * 2) * u;
    o.set(Math.sin(a) * r, high * (1 - smoothstep(0.82, 1, u) ** 1.6), Math.cos(a) * r);
  });
}

export class PastaDish implements Meal {
  readonly group = new THREE.Group();
  private readonly noodle: FoodSkin;
  private readonly noodles: THREE.Mesh;
  private readonly uniforms = { uWound: { value: 0 }, uThick: { value: 0.04 }, uCream: { value: 0 }, uWhite: { value: 0 } };
  private readonly plate = new THREE.Group();
  private readonly pan = new THREE.Group();
  private readonly pot = new THREE.Group();
  private readonly plated: THREE.Mesh;
  private readonly sauce: THREE.Mesh;
  private readonly water: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly bubbles: Bubbles;
  private readonly shreds: Scatter;
  private readonly herbs: Scatter;
  private readonly crumbs: Scatter;

  constructor(kit: MealKit) {
    this.noodle = foodSkin(kit, 'noodle', { reflect: 0.6 }, {
      uniforms: this.uniforms, glow: 0.14, bend: 'uWound',
      vertexHead: MORPH + 'attribute float tone;\nuniform float uWound;\nuniform float uThick;\nvarying float vTone;\nvarying vec3 vRound;',
      vertex: `vec3 round_ = normalize(mix(normal, softNormal, uWound));
  vRound = round_;
  vTone = tone;
  transformed = mix(position, soft, uWound) + round_ * uThick * (0.9 + 0.2 * tone);
  vAt = transformed;`,
      head: 'uniform float uCream;\nvarying float vTone;\nvarying vec3 vRound;\n',
      color: `
  vec2 g = grainAt(vAt.xz * 0.55 + vTone);
  vec3 raw = vec3(0.52, 0.4, 0.2), boiled = mix(vec3(0.54, 0.34, 0.1), vec3(0.56, 0.4, 0.16), vTone);
  food = mix(raw, boiled, uCook);
  // Cream clings to them, thicker underneath and where they lie close together.
  float film = uCream * smoothstep(0.25, 0.75, g.y * 0.55 + (0.5 - 0.5 * vRound.y) * 0.45 + 0.12);
  food = mix(food, vec3(0.56, 0.43, 0.24), film * 0.8);
  // The heart of the nest lies in its own shade.
  food *= 0.5 + 0.5 * smoothstep(-0.6, 0.75, vRound.y);
  wet = mix(0.6, 0.2, uCook) + 0.02 * film;
  food = burnt(food, g.y);`,
    });
    this.noodles = new THREE.Mesh(kit.own(strandGeometry()), this.noodle);
    this.noodles.frustumCulled = false;

    const slate = kit.pbr({ color: '#1d1c22', roughness: 0.55, reflect: 0.85, gloss: 1 });
    this.plate.add(kit.turned([[0, 0], [1.1, 0], [1.25, 0.02], [1.74, 0.13], [1.8, 0.17], [1.79, 0.2], [1.72, 0.19], [1.3, 0.09], [1.18, 0.065], [0, 0.06]], slate, 96));
    const cream = creamSkin(kit, this.uniforms.uWhite);
    this.plated = new THREE.Mesh(kit.own(poolGeometry(1.4, 0.05, 0.12, 731)), cream);
    this.plate.add(place(this.plated, 0, 0.055, 0));

    const iron = kit.pbr({ color: '#6a6670', metalness: 0.85, roughness: 0.3, reflect: 0.9, gloss: 0, side: THREE.DoubleSide });
    this.pan.add(kit.turned([[0, 0], [1.15, 0], [1.3, 0.05], [1.5, 0.36], [1.55, 0.38], [1.55, 0.42], [1.48, 0.42], [1.27, 0.1], [1.12, 0.06], [0, 0.06]], iron, 80));
    this.pan.add(panHandle(kit, 1.5, 0.36));
    this.sauce = new THREE.Mesh(kit.own(poolGeometry(1.31, 0.05, 0, 732)), cream);
    this.pan.add(place(this.sauce, 0, 0.08, 0));

    const copper = kit.pbr({ color: '#dd8450', metalness: 0.85, roughness: 0.24, reflect: 0.95, gloss: 0, side: THREE.DoubleSide });
    this.pot.add(kit.turned([[0, 0], [1.1, 0], [1.3, 0.1], [1.42, 0.4], [1.42, 0.78], [1.5, 0.82], [1.5, 0.87], [1.42, 0.88], [1.36, 0.8], [1.34, 0.4], [1.2, 0.14], [0, 0.08]], copper, 80));
    for (const k of [-1, 1]) {
      const ear = kit.ring(0.2, 0.045, iron);
      this.pot.add(place(ear, k * 1.55, 0.62, 0));
    }
    this.water = new THREE.Mesh(kit.own(new THREE.CircleGeometry(1.36, 72).rotateX(-Math.PI / 2)), kit.pbr({ color: '#dccf9c', roughness: 0.1, reflect: 0.6, transparent: true, opacity: 0.4, depthWrite: false, bumpMap: kit.grain, bumpScale: 1.4 }));
    this.bubbles = new Bubbles(kit);
    this.pot.add(place(this.water, 0, 0.72, 0), this.bubbles.group);

    this.shreds = new Scatter(kit, shredShape(), kit.pbr({ color: '#e6bd62', roughness: 0.4, glow: '#241503' }), SHREDS);
    this.herbs = new Scatter(kit, leafShape(parsley), kit.pbr({ color: '#ffffff', roughness: 0.55, side: THREE.DoubleSide }), 40);
    this.crumbs = new Scatter(kit, shredShape(), kit.pbr({ color: '#efe3c4', roughness: 0.6 }), 40, false);
    this.group.add(this.plate, this.pan, this.pot, this.noodles, this.shreds.mesh, this.herbs.mesh, this.crumbs.mesh);
    solid(this.group);
    this.water.castShadow = this.plated.castShadow = this.sauce.castShadow = false;
    this.garnish();
  }

  /** A little parsley and cheese, every piece by itself, on the nest and round it. */
  private garnish() {
    const p = new THREE.Vector3();
    for (let i = 0; i < 40; i++) {
      const r = (k: number) => hash2(i, k, 741), top = i < 17;
      if (top) {
        // On top of whatever lies there.
        const a = i * 2.4, far = 0.78 * Math.sqrt((i + 0.5) / 17), q = new THREE.Vector3();
        p.set(Math.sin(a) * far, 0, Math.cos(a) * far);
        for (let n = 0; n < STRANDS; n++) for (let t = 0.1; t < 0.9; t += 0.02) { nested(n, t, q); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.05) p.y = Math.max(p.y, q.y); }
        p.x *= 1.06; p.z *= 1.06; p.y += 0.07;
      }
      else { const a = i * 2.4, far = 1.12 + 0.18 * r(2); p.set(Math.sin(a) * far, 0.065, Math.cos(a) * far); }
      const y = BOARD + 0.055 + p.y;
      if (i % 5 < 3) this.herbs.put(p.x, y, p.z, 0.1 + 0.06 * r(3), 0.4 * (r(4) - 0.5), r(5) * TAU, 0.4 * (r(6) - 0.5), r(7) > 0.5 ? '#4f8a2c' : '#74a63c');
      else this.crumbs.put(p.x, y, p.z, 0.06 + 0.035 * r(3), r(4), r(5) * TAU, 0);
    }
  }

  show(v: MealView) {
    const { s, phase } = v, done = phase === 'served', boiling = phase === 'boil';
    this.plate.visible = this.herbs.mesh.visible = this.crumbs.mesh.visible = done;
    this.pot.visible = boiling;
    this.pan.visible = !done && !boiling;
    place(this.plate, 0, BOARD, 0);
    place(this.pan, 0, BOARD, 0);
    // Off the fire, the pot is held up over it until the next step.
    const up = s.lifted ? smoothstep(0, 1, clamp01(s.elapsed / POT_LIFT)) : 0, sway = up * 0.03 * Math.sin(v.time * 1.7);
    place(this.pot, 0, BOARD + 0.85 * up, 0.25 * up).rotation.z = sway;
    // The closer the cuts, the finer the noodles.
    const cuts = (s.strokes.noodle ?? NO_STROKES).map(({ a, b }) => (a.x + b.x) / 2).sort((a, b) => a - b);
    const gap = v.preview || !cuts.length ? 0.4 : 2.6 / (cuts.length + 1);
    this.uniforms.uThick.value = 0.027 + 0.014 * clamp01((gap - 0.15) / 0.7);
    this.noodle.food.uCook.value = v.cook;
    this.noodle.food.uBurn.value = v.burn;
    const milk = v.at('milk'), mixed = v.at('mix');
    this.uniforms.uCream.value = 0.2 * milk + 0.8 * mixed;
    this.uniforms.uWhite.value = 1 - mixed;
    this.uniforms.uWound.value = done ? 1 : 0;
    this.sauce.visible = milk > 0.02;
    // It runs out over the bottom first, then climbs the sides; stirred, the noodles take some of it up.
    const run = smoothstep(0, 0.3, milk), deep = 0.2 * smoothstep(0.12, 1, milk) * (1 - 0.45 * mixed), wall = (1.27 + 0.21 * clamp01((deep + 0.03) / 0.32)) / 1.31;
    this.sauce.position.y = 0.065 + deep;
    this.sauce.scale.set(wall * (0.3 + 0.7 * run), 1, wall * (0.3 + 0.7 * run));
    const n = this.noodles;
    place(n, 0, BOARD + (done ? 0.075 : boiling ? 0.42 + 0.06 * Math.sin(v.time * 5) * (s.heating ? 1 : 0) + 0.85 * up : 0.09), 0.25 * up);
    n.rotation.y = done ? 0 : (phase === 'mix' ? (s.count - s.pulse) * 0.5 : 0) + (boiling && s.heating ? v.time * 0.4 : 0);
    n.scale.set(1.06, 1, 1.06);
    if (boiling) {
      this.water.position.y = 0.74 + 0.012 * Math.sin(v.time * 6) * (s.heating ? 1 : 0);
      this.water.rotation.y = v.time * (s.heating ? 0.5 : 0.05);
      // A few small bubbles at first, then a rolling boil; off the fire it calms down, and a dry pot has none.
      const boil = s.heating ? smoothstep(0, 0.22, s.heat) : s.lifted ? 1 - clamp01(s.elapsed / 1.1) : 0;
      this.bubbles.show(boil * (1 - smoothstep(0.3, 0.9, v.burn)), this.water.position.y, v.time);
      // Boiled for too long, there is hardly any water left.
      this.water.material.opacity = (0.36 + 0.24 * v.cook) * (1 - 0.85 * v.burn);
    }
    // Shreds lie where they fell until they are stirred in.
    const left = 1 - melted(mixed * 1.2);
    this.shreds.mesh.visible = !done && !boiling;
    grated(this.shreds, s, s.strokes.grate ?? NO_STROKES, this.shreds.mesh.visible ? left : 0, 1.05, () => BOARD + 0.3, [0.2 * left, 0.2 * left, 0.2 * left]);
  }
}

/** Boiling water: bubbles swell up through the surface and burst, each leaving a ring that runs out. */
class Bubbles {
  readonly group = new THREE.Group();
  private static readonly MANY = 120;
  private readonly domes: THREE.InstancedMesh;
  private readonly rings: THREE.InstancedMesh;
  private readonly seat = new THREE.Object3D();
  private readonly tone = new THREE.Color();
  constructor(kit: MealKit) {
    const { MANY } = Bubbles;
    this.domes = kit.own(new THREE.InstancedMesh(kit.own(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2)),
      kit.own(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        vertexShader: `varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalMatrix * mat3(instanceMatrix) * normal;
  vV = -at.xyz;
  gl_Position = projectionMatrix * at;
}`,
        // A thin film of water: clear in the middle, bright round the rim, with the window and a softer light on it.
        fragmentShader: `varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.6);
  float glint = smoothstep(0.93, 0.975, dot(n, normalize(vec3(-0.42, 0.62, 0.66)))), soft = 0.5 * smoothstep(0.72, 0.96, dot(n, normalize(vec3(0.5, -0.35, 0.8))));
  vec3 c = mix(vec3(0.62, 0.52, 0.3), vec3(1.0, 0.96, 0.84), clamp(rim + soft, 0.0, 1.0));
  gl_FragColor = vec4(mix(c, vec3(1.0), glint), clamp(0.16 + 0.62 * rim + 0.3 * soft + glint, 0.0, 0.96));
  #include <colorspace_fragment>
}`,
      })), MANY));
    this.rings = kit.own(new THREE.InstancedMesh(kit.own(new THREE.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2)),
      kit.own(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), MANY));
    this.domes.renderOrder = 3;
    this.rings.renderOrder = 2;
    this.domes.frustumCulled = this.rings.frustumCulled = false;
    this.group.add(this.domes, this.rings);
  }
  show(boil: number, level: number, time: number) {
    const { seat, domes, rings, tone } = this;
    this.group.visible = boil > 0.02;
    if (!this.group.visible) return;
    for (let i = 0; i < Bubbles.MANY; i++) {
      // Every bubble comes up somewhere else each time.
      const beat = time * (1 + 0.7 * hash2(i, 1, 781)) + hash2(i, 2, 781), turn = Math.floor(beat), t = beat - turn;
      const r = (k: number) => hash2(i * 31 + k, turn % 4096, 782);
      const on = r(1) < boil ? 1 : 0, a = r(2) * TAU, far = 1.2 * Math.sqrt(r(3)), size = on * (0.06 + 0.15 * r(4) ** 2) * (0.55 + 0.45 * boil);
      const grown = smoothstep(0, 0.55, t), burst = smoothstep(0.6, 0.66, t);
      seat.position.set(Math.cos(a) * far, level, Math.sin(a) * far);
      seat.scale.set(1, 0.85, 1).multiplyScalar(Math.max(1e-4, size * grown * (1 + 0.25 * burst) * (burst < 1 ? 1 : 0)));
      seat.updateMatrix();
      domes.setMatrixAt(i, seat.matrix);
      const out = clamp01((t - 0.62) / 0.38);
      seat.position.y = level + 0.004;
      seat.scale.setScalar(Math.max(1e-4, out ? size * (1 + 0.8 * out) : 0));
      seat.updateMatrix();
      rings.setMatrixAt(i, seat.matrix);
      rings.setColorAt(i, tone.setScalar(0.03 * (1 - out)));
    }
    domes.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    rings.instanceColor!.needsUpdate = true;
  }
}

/** Cream, white from the jug and warmer once cheese and egg are in it. */
export function creamSkin(kit: MealKit, white: THREE.IUniform) {
  return foodSkin(kit, 'cream', { reflect: 0.85, gloss: 0 }, {
    uniforms: { uWhite: white }, head: 'uniform float uWhite;\n', relief: 'return 0.02 * grainAt(p.xz * 0.2).y;',
    color: `
  vec2 g = grainAt(vAt.xz * 0.16);
  food = mix(mix(vec3(0.52, 0.36, 0.17), vec3(0.56, 0.42, 0.23), g.y), vec3(0.56, 0.51, 0.41), uWhite);
  wet = 0.2;`,
  });
}
export function panHandle(kit: MealKit, from: number, high: number) {
  const group = new THREE.Group();
  const grip = kit.turned([[0, 0], [0.075, 0], [0.085, 0.1], [0.07, 0.4], [0.095, 0.78], [0.06, 0.9], [0, 0.91]], kit.pbr({ color: '#8f5a32', roughness: 0.55 }), 18);
  const neck = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.05, 0.075, 0.42, 14)), kit.pbr({ color: '#6a6670', metalness: 0.85, roughness: 0.3, reflect: 0.9, gloss: 0 }));
  group.add(place(grip, 0, 0.34, 0), place(neck, 0, 0.17, 0));
  // It points away to the right, clear of the hands.
  group.rotation.z = -Math.PI / 2 + 0.14;
  return place(group, from - 0.03, high - 0.05, 0);
}

