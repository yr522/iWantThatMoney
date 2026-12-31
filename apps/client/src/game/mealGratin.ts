/** Potato and mushroom gratin: overlapping slices in cream, and cheese that melts over them and browns. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash2 } from './fieldTiles';
import { smoothstep } from './kitchenScene';
import { BOARD, FIELD, Field, NO_STROKES, Scatter, foodSkin, heap, leafShape, melted, parsley, place, sheet, shredShape, solid, spot, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { CAP_TONES } from './mealPrep';
import { TAU } from './restaurantGame';

const RIM = 1.42, FLOOR = 0.5;
interface Seat { x: number; y: number; z: number; yaw: number; lean: number; size: number; mushroom: boolean }
/** Rings of slices like roof tiles, each leaning on the one before; every fourth is mushroom. */
const SEATS: Seat[] = [[15, 1.02, 0.44], [10, 0.6, 0.44], [4, 0.2, 0.42]].flatMap(([n, r, size], row) => Array.from({ length: n }, (_, i) => {
  const a = i / n * TAU + row * 0.4, h = (k: number) => hash2(i, k, 871 + row) - 0.5;
  return { x: Math.sin(a) * (r + h(1) * 0.05), y: FLOOR + 0.075 + row * 0.028 + h(2) * 0.02, z: Math.cos(a) * (r + h(3) * 0.05), yaw: a + h(4) * 0.3, lean: 0.26 + h(5) * 0.08, size: size * (1 + h(6) * 0.12), mushroom: (i + row * 2) % 5 === 2 };
}));
const SAMPLE = Array.from({ length: 14 }, (_, i) => spot(Math.sin(i * 2.4) * Math.sqrt(i / 14) * 1.15, Math.cos(i * 2.4) * Math.sqrt(i / 14) * 1.15));

/** Height over the board of the top of all slices together, for the cheese that is draped on them. */
function drape(x: number, z: number) {
  let top = FLOOR;
  for (const s of SEATS) {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) / s.size;
    if (d > 1.02) continue;
    // It leans along the ring it lies in.
    const along = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw);
    top = Math.max(top, s.y + along * Math.sin(s.lean) + 0.034 - 0.05 * smoothstep(0.86, 1.02, d));
  }
  return top;
}

export class GratinDish implements Meal {
  readonly group = new THREE.Group();
  private readonly slices: Scatter;
  private readonly caps: Scatter;
  private readonly potato: FoodSkin;
  private readonly mushroom: FoodSkin;
  private readonly cream: THREE.Mesh;
  private readonly sauce: FoodSkin;
  private readonly cheese: THREE.Mesh;
  private readonly melt: FoodSkin;
  private readonly shreds: Scatter;
  private readonly herbs: Scatter;
  private readonly field: Field;
  private readonly uniforms;
  private readonly tone = { value: new THREE.Color() };
  private order: { list: readonly unknown[] | null; done: number; shown: number[] } = { list: null, done: 0, shown: [] };

  constructor(kit: MealKit) {
    this.field = kit.own(new Field());
    this.uniforms = { uField: { value: this.field.texture }, uMelt: { value: 0 } };
    const outside = kit.pbr({ color: '#b8512a', roughness: 0.24, reflect: 0.55 }), inside = kit.pbr({ color: '#c4b99f', roughness: 0.24, reflect: 0.5, side: THREE.DoubleSide });
    this.group.add(kit.turned([[0, 0], [1.24, 0], [1.34, 0.05], [1.5, 0.5], [1.545, 0.6]], outside, 80), kit.turned([[1.545, 0.6], [1.57, 0.63], [1.55, 0.67], [1.49, 0.67], [1.45, 0.6], [1.32, 0.12], [1.2, 0.06], [0, 0.06]], inside, 80));
    for (const k of [-1, 1]) {
      // A flat fluted ear on each side.
      const ear = sheet(14, 40, (u, v, o) => {
        const a = (v - 0.5) * 1.9, out = 0.07 + 0.26 * Math.cos(a * 0.82) ** 0.6, t = u * TAU;
        o.set(Math.sin(a) * 0.4, 0.034 * Math.sin(t) * (1 + 0.35 * Math.cos(a * 22) * (Math.sin(t) > 0 ? 1 : 0)), (0.5 - 0.5 * Math.cos(t)) * out);
      }, false);
      const m = new THREE.Mesh(kit.own(ear), kit.pbr({ color: '#c4b99f', roughness: 0.26, reflect: 0.5, side: THREE.DoubleSide }));
      place(m, k * 1.5, 0.6, 0).rotation.y = k * Math.PI / 2;
      this.group.add(m);
    }
    const heat = `
  // It browns unevenly over the whole dish: high places first.
  vec2 broad = grainAt(vIn.xz * 0.3 + 0.3), near = grainAt(vIn.xz * 0.75);
  float roast = uCook * smoothstep(0.42, 0.9, broad.y * 0.6 + near.y * 0.4 + (vIn.y - 0.62) * 0.8);`;
    this.potato = foodSkin(kit, 'slice', { reflect: 0.4 }, {
      relief: 'return 0.008 * grainAt(p.xz * 0.5).x;',
      color: `${heat}
  float r = length(vAt.xz);
  vec3 raw = mix(vec3(0.6, 0.48, 0.2), vec3(0.62, 0.53, 0.28), near.x), done = mix(vec3(0.58, 0.4, 0.11), vec3(0.6, 0.48, 0.19), near.x);
  food = mix(raw, done, uCook);
  // The thin edge that stands up takes the most heat.
  float lip = smoothstep(0.7, 1.0, r) * uCook;
  food = mix(food, vec3(0.52, 0.22, 0.03), max(roast * 0.7, lip * smoothstep(0.3, 0.7, broad.y) * 0.85));
  food = mix(food, vec3(0.25, 0.06, 0.01), smoothstep(0.7, 1.0, max(roast, lip * (broad.y + 0.3))) * 0.7);
  wet = mix(0.4, 0.26, uCook);
  food = burnt(food, broad.y * 0.6 + lip * 0.4);`,
    });
    this.mushroom = foodSkin(kit, 'mushroom', { reflect: 0.35 }, {
      uniforms: { uTone: this.tone }, head: 'uniform vec3 uTone;\nvarying float vEdge;\n', vertexHead: 'attribute float edge;\nvarying float vEdge;', vertex: 'vEdge = edge;',
      color: `${heat}
  vec3 pale = mix(vec3(0.58, 0.47, 0.32), vec3(0.62, 0.53, 0.4), near.x);
  // A dark line of gills under the cap.
  float gill = (1.0 - smoothstep(0.03, 0.12, abs(vAt.z - 0.12))) * smoothstep(0.24, 0.32, abs(vAt.x));
  food = mix(pale, vec3(0.3, 0.17, 0.09), gill * 0.8);
  food = mix(food, uTone, smoothstep(0.25, 0.9, vEdge) * step(vAt.z, 0.1));
  food = mix(food, food * vec3(0.78, 0.6, 0.4), uCook);
  food = mix(food, vec3(0.34, 0.14, 0.035), roast * 0.6);
  wet = mix(0.5, 0.32, uCook);
  food = burnt(food, broad.y);`,
    });
    this.sauce = foodSkin(kit, 'gratin-cream', { reflect: 0.45 }, {
      relief: 'return 0.03 * grainAt(p.xz * 0.3).y;',
      color: `${heat}
  float r = length(vAt.xz) / ${RIM.toFixed(2)};
  food = mix(mix(vec3(0.58, 0.53, 0.43), vec3(0.62, 0.57, 0.47), near.y), mix(vec3(0.58, 0.42, 0.17), vec3(0.6, 0.48, 0.25), near.y), uCook);
  food = mix(food, vec3(0.45, 0.2, 0.04), uCook * max(roast * 0.7, smoothstep(0.9, 1.0, r) * 0.7));
  wet = 0.24;
  food = burnt(food, r);`,
    });
    const run = `
float meltAt(vec2 p) {
  float h = fieldAt(p).g + (grainAt(p * 0.26).y - 0.5) * 0.7, edge = mix(1.4, 0.38, uMelt);
  return smoothstep(edge, edge + 0.42, h) * smoothstep(0.02, 0.3, uMelt) * smoothstep(1.4, 1.28, length(p));
}
`;
    this.melt = foodSkin(kit, 'gratin-cheese', { reflect: 0.45, transparent: true, depthWrite: false }, {
      uniforms: this.uniforms, head: FIELD + 'uniform float uMelt;\n' + run, relief: 'return 0.045 * meltAt(p.xz) + 0.018 * grainAt(p.xz * 0.4).y;', glow: 0.13,
      color: `${heat}
  float m = meltAt(vAt.xz);
  food = mix(vec3(0.6, 0.42, 0.1), vec3(0.62, 0.5, 0.2), near.x);
  food = mix(food, vec3(0.57, 0.29, 0.04), smoothstep(0.1, 0.55, roast) * 0.8);
  food = mix(food, vec3(0.3, 0.075, 0.012), smoothstep(0.45, 0.95, roast) * 0.85);
  wet = 0.25;
  food = burnt(food, broad.y);
  diffuseColor.a = smoothstep(0.02, 0.7, m) * 0.78;`,
    });
    const slice = sheet(24, 48, (u, v, o) => {
      const a = v * TAU, k = u * 2, below = k > 1, r = Math.min(1, (below ? 2 - k : k) * 1.03), h = 0.075 * Math.sqrt(Math.max(0, 1 - Math.max(0, (r - 0.9) / 0.1) ** 2)), full = 1 + 0.05 * Math.sin(a * 2 + 1);
      o.set(Math.sin(a) * r * full, (below ? -h : h) + 0.07 * r * r * Math.cos(a), Math.cos(a) * r * full);
    });
    this.slices = new Scatter(kit, slice, this.potato, SEATS.length);
    this.caps = new Scatter(kit, capSlice(), this.mushroom, SEATS.length);
    this.cream = new THREE.Mesh(kit.own(new THREE.CircleGeometry(RIM, 80).rotateX(-Math.PI / 2)), this.sauce);
    this.cheese = new THREE.Mesh(kit.own(sheet(90, 180, (u, v, o) => {
      const a = v * TAU, r = u * 1.41, x = Math.sin(a) * r, z = Math.cos(a) * r;
      // Melted cheese bridges the steps between slices.
      let sum = 0;
      for (const [dx, dz] of [[0, 0], [0.045, 0], [-0.045, 0], [0, 0.045], [0, -0.045]]) sum += drape(x + dx, z + dz);
      o.set(x, Math.max(sum / 5, drape(x, z) - 0.004) + 0.022, z);
    })), this.melt);
    this.cheese.renderOrder = 2;
    this.shreds = new Scatter(kit, shredShape(), kit.pbr({ color: '#e8c776', roughness: 0.4, glow: '#241503' }), 260);
    this.herbs = new Scatter(kit, leafShape(parsley), kit.pbr({ color: '#ffffff', roughness: 0.5, side: THREE.DoubleSide }), 18);
    this.group.add(this.slices.mesh, this.caps.mesh, this.cream, this.cheese, this.shreds.mesh, this.herbs.mesh);
    solid(this.group);
    this.cheese.castShadow = this.cream.castShadow = false;
    for (let i = 0; i < 18; i++) {
      const r = (k: number) => hash2(i, k, 881), a = i * 2.4, far = 0.16 + 1 * Math.sqrt(i / 18), x = Math.sin(a) * far, z = Math.cos(a) * far;
      this.herbs.put(x, drape(x, z) + 0.055, z, 0.12 + 0.09 * r(1), 0.3 * (r(2) - 0.5), r(3) * TAU, 0.3 * (r(4) - 0.5), r(5) > 0.5 ? '#4b8629' : '#6b9f38');
    }
  }

  /** Each touch lays down the few slices that belong nearest to it. */
  private lay(v: MealView) {
    const list = v.s.strokes.layer ?? NO_STROKES, o = this.order;
    if (v.preview || v.phase !== 'layer') return SEATS.map((_, i) => i);
    if (o.list !== list || o.done > list.length) this.order = { list, done: 0, shown: [] };
    const now = this.order, each = Math.ceil(SEATS.length / 6);
    for (; now.done < list.length; now.done++) {
      const { b } = list[now.done], near = SEATS.map((_, i) => i).filter((i) => !now.shown.includes(i))
        .sort((i, j) => Math.hypot(SEATS[i].x - b.x, SEATS[i].z - b.z) - Math.hypot(SEATS[j].x - b.x, SEATS[j].z - b.z)).slice(0, each);
      now.shown.push(...near);
    }
    return now.shown;
  }

  show(v: MealView) {
    const { s, phase } = v;
    place(this.group, 0, BOARD, 0);
    this.tone.value.set(CAP_TONES[s.picks.mushroom ?? 'brown_cap']).multiplyScalar(0.8);
    for (const m of [this.potato, this.mushroom, this.sauce, this.melt]) { m.food.uCook.value = v.cook; m.food.uBurn.value = v.burn; }
    this.slices.clear();
    this.caps.clear();
    const shown = this.lay(v), last = shown.length - Math.ceil(SEATS.length / 6);
    shown.forEach((i, k) => {
      const t = SEATS[i], fall = phase === 'layer' && k >= last ? s.pulse ** 2 * 0.7 : 0;
      (t.mushroom ? this.caps : this.slices).put(t.x, t.y + fall, t.z, t.mushroom ? t.size * 1.05 : [t.size, t.size, t.size], 0, t.yaw, t.lean);
    });
    const milk = v.at('milk');
    this.cream.visible = milk > 0.02;
    this.cream.position.y = 0.2 + (FLOOR + 0.035 - 0.2) * milk;
    const marks = v.preview ? SAMPLE : s.strokes.grate ?? NO_STROKES;
    this.field.follow(1, marks, heap(0.5, 1.15));
    this.uniforms.uMelt.value = melted(v.cook);
    this.cheese.visible = v.cook > 0.02;
    this.shreds.clear();
    const left = 1 - smoothstep(0.1, 0.62, v.cook);
    if (!v.preview && left > 0.02) marks.forEach(({ b }, i) => {
      const k = Math.max(1, Math.hypot(b.x, b.z) / 1.12), many = marks.length > 30 ? 2 : 7, young = phase === 'grate' && i === marks.length - 1 ? s.pulse : 0;
      for (let j = 0; j < many; j++) {
        const r = (m: number) => hash2(i * 11 + j, m, 891) - 0.5, x = b.x / k + r(1) * 0.46, z = b.z / k + r(3) * 0.46;
        this.shreds.put(x, drape(x, z) + 0.03 + 0.04 * (r(2) + 0.5) + young * 0.7, z, [0.23 * (0.5 + 0.5 * left), 0.23 * left, 0.23 * (0.5 + 0.5 * left)], r(4) * 0.7, r(5) * TAU, r(6) * 0.7);
      }
    });
    this.herbs.mesh.visible = phase === 'served';
  }
}

/** A slice straight down through a mushroom, lying flat: cap towards −z, stalk towards +z. */
function capSlice() {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0.95);
  s.quadraticCurveTo(0, 1.02, 0.17, 0.95);
  s.quadraticCurveTo(0.13, 0.5, 0.22, 0.2);
  s.quadraticCurveTo(0.6, 0.28, 0.9, 0.14);
  s.quadraticCurveTo(0.98, -0.28, 0.6, -0.6);
  s.quadraticCurveTo(0, -0.98, -0.6, -0.6);
  s.quadraticCurveTo(-0.98, -0.28, -0.9, 0.14);
  s.quadraticCurveTo(-0.6, 0.28, -0.22, 0.2);
  s.quadraticCurveTo(-0.13, 0.5, -0.17, 0.95);
  // From an even outline towards a point inside it, so the slice can be rounded and shaded towards its edge.
  const line = s.getSpacedPoints(96).slice(0, -1), n = line.length, top = (side: number) => sheet(10, n, (u, v, o) => {
    const p = line[Math.round(v * n) % n], cx = 0, cy = p.y > 0.2 ? Math.min(0.85, p.y * 0.92) : -0.2, k = Math.min(1, u * 1.04);
    const h = 0.075 * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.84) / 0.16) ** 2));
    o.set((cx + (p.x - cx) * k) * side, h * side, cy + (p.y - cy) * k);
  });
  const parts = [top(1), top(-1)].map((g) => {
    const edge = new Float32Array(g.attributes.position.count);
    for (let i = 0; i < edge.length; i++) edge[i] = smoothstep(0.7, 1, Math.floor(i / n) / 10);
    g.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
    return g;
  });
  const whole = mergeGeometries(parts)!;
  for (const g of parts) g.dispose();
  return whole;
}
