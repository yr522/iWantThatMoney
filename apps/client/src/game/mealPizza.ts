/** Tomato and cheese pizza: a flat base that puffs up at the rim, sauce where it was spread, mozzarella where it was laid. */
import * as THREE from 'three';
import { hash2 } from './fieldTiles';
import { smoothFbm2D, smoothstep } from './kitchenScene';
import { BOARD, FIELD, Field, MORPH, NO_STROKES, Scatter, basil, foodSkin, heap, leafShape, melted, morph, place, sheet, solid, spot, toStroke, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { SAUCE } from './mealPrep';
import { TAU, type Stroke } from './restaurantGame';

const ring = (a: number, k: number, seed: number, octaves = 2) => smoothFbm2D(Math.cos(a) * k + 9, Math.sin(a) * k + 9, seed, octaves);
/** The base from its middle out over the rim and back underneath. */
function base(cooked: boolean) {
  return sheet(74, 200, (u, v, o) => {
    const a = v * TAU, puff = cooked ? smoothstep(0.22, 0.75, ring(a, 2.6, 801)) : 0.3, wide = 1.53 + 0.09 * (ring(a, 1.4, 802) - 0.5) * 2;
    const half = cooked ? 0.125 + 0.05 * puff : 0.12, tall = cooked ? 0.1 + 0.15 * puff : 0.05, inner = wide - half * 2;
    let r: number, y: number;
    if (u < 0.55) {
      r = u / 0.55 * inner;
      y = 0.06 + 0.012 * (smoothFbm2D(r * Math.cos(a) * 3 + 9, r * Math.sin(a) * 3 + 9, 803, 2) - 0.5);
    } else if (u < 0.9) {
      // Over the rim in one round, a little steeper on the inside.
      const t = (u - 0.55) / 0.35 * (Math.PI + 0.75);
      r = inner + half - half * Math.cos(t);
      y = 0.06 + tall * Math.sin(t) * (1 + (cooked ? 0.5 * (ring(a + t * 0.2, 5, 804) - 0.5) : 0));
      if (y < 0.004) y = 0.004;
    } else { r = (1 - (u - 0.9) / 0.1) * (wide - 0.1); y = 0; }
    o.set(Math.sin(a) * r, y, Math.cos(a) * r);
  });
}
const SAMPLE_CHEESE = [[-0.62, -0.5], [0.05, -0.72], [0.66, -0.46], [-0.86, 0.12], [-0.12, -0.08], [0.55, 0.16], [0.95, 0.22], [-0.45, 0.62], [0.2, 0.72], [-0.2, 0.2], [0.42, -0.12], [0.75, 0.66]].map(([x, z]) => spot(x, z));

const SAMPLE_BASIL = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4 + 0.5, r = i ? 0.42 + 0.5 * ((i * 0.618) % 1) : 0.1; return spot(Math.sin(a) * r, Math.cos(a) * r); });

export class PizzaDish implements Meal {
  readonly group = new THREE.Group();
  private readonly field: Field;
  private readonly skin: FoodSkin;
  private readonly uniforms;
  /** Slices of mozzarella, as they lie until they melt. */
  private readonly slices: Scatter;
  private readonly fresh: FoodSkin;
  /** How many slices lie under each one, for the list they were counted in. */
  private stack: { of: readonly Stroke[] | null; under: number[] } = { of: null, under: [] };
  private readonly leaves: Scatter;

  constructor(kit: MealKit) {
    this.field = kit.own(new Field());
    this.uniforms = { uField: { value: this.field.texture }, uSauce: { value: 0 }, uMelt: { value: 0 } };
    const cheese = `
// Cheese runs out from where it lies: the hotter, the further.
float cheeseAt(vec2 p) {
  // However much lies there, it gathers in pools and leaves sauce between them.
  float full = 1.0 - exp(-0.9 * fieldAt(p).g);
  float h = 1.65 * full - full * full * full * full * 2.2 * smoothstep(0.25, 0.75, grainAt(p * 0.5 + 0.13).y);
  float edge = mix(1.3, 0.42, uMelt);
  return smoothstep(edge, edge + 0.3, h) * smoothstep(0.02, 0.3, uMelt) * (1.0 - smoothstep(1.12, 1.24, length(p)));
}
`;
    this.skin = foodSkin(kit, 'pizza', { reflect: 0.42 }, {
      uniforms: this.uniforms, glow: 0.11, bend: 'uCook',
      vertexHead: MORPH + 'varying float vRise;',
      vertex: `transformed = mix(position, soft, uCook);
  vRise = transformed.y;
  vAt = transformed;`,
      head: FIELD + SAUCE + 'uniform float uSauce;\nuniform float uMelt;\nvarying float vRise;\n' + cheese,
      relief: `float r = length(p.xz), top = step(0.03, p.y);
  float sauce = max(fieldAt(p.xz).r, uSauce) * (1.0 - smoothstep(1.16, 1.24, r));
  float c = cheeseAt(p.xz);
  float cut = fieldAt(p.xz).b;
  return top * (0.02 * sauce * (0.5 + 1.4 * grainAt(p.xz * 0.85 + 0.37).y) * (1.0 - c) + 0.05 * c + 0.008 * c * grainAt(p.xz * 0.5).x) + 0.012 * grainAt(p.xz * 0.35).x * (1.0 - sauce) - 0.07 * cut;`,
      color: `
  float r = length(vAt.xz);
  vec2 g = grainAt(vAt.xz * 0.35), h = grainAt(vAt.xz * 0.2 + 0.43);
  float high = smoothstep(0.05, 0.2, vRise);
  vec3 dough = mix(vec3(0.52, 0.42, 0.25), vec3(0.58, 0.49, 0.33), g.x);
  // Baked crust: pale gold in the folds, tan on the shoulders, and darkest where a bubble met the heat of the oven.
  float tan = uCook * (0.25 + 0.6 * high + 0.35 * (h.y - 0.5));
  vec3 crust = mix(dough, vec3(0.57, 0.4, 0.19), smoothstep(0.05, 0.4, tan));
  crust = mix(crust, vec3(0.45, 0.2, 0.05), smoothstep(0.5, 0.95, tan) * 0.9);
  float spots = grainAt(vAt.xz * 0.9 + 0.11).y;
  float blister = smoothstep(0.62, 1.0, spots) * smoothstep(0.1, 0.17, vRise) * smoothstep(0.6, 1.0, uCook);
  crust = mix(crust, vec3(0.27, 0.1, 0.028), smoothstep(0.0, 0.55, blister) * 0.72);
  crust = mix(crust, vec3(0.08, 0.028, 0.012), smoothstep(0.35, 1.0, blister) * 0.7);
  food = crust * (0.92 + 0.16 * g.x);
  wet = 0.62;
  float shine;
  vec3 red = sauceAt(vAt.xz, shine);
  float edge = 1.21 + (h.x - 0.5) * 0.12;
  float spread = smoothstep(0.3, 0.62, max(fieldAt(vAt.xz).r, uSauce)) * (1.0 - smoothstep(edge - 0.03, edge + 0.05, r)) * step(0.03, vRise);
  // Cooked down, the sauce is thicker and deeper, most of all towards the crust.
  red = mix(red, red * vec3(0.86, 0.72, 0.7), uCook * smoothstep(0.7, 1.15, r));
  food = mix(food, red, spread);
  wet = mix(wet, shine + 0.06 * uCook, spread);
  float c = cheeseAt(vAt.xz) * step(0.03, vRise);
  vec3 milk = mix(vec3(0.57, 0.48, 0.32), vec3(0.6, 0.57, 0.48), smoothstep(0.3, 0.95, c));
  // A little gold where it lies thickest.
  float gold = smoothstep(0.58, 0.86, grainAt(vAt.xz * 0.42 + 0.7).y) * smoothstep(0.5, 1.0, uCook) * smoothstep(0.7, 1.0, c);
  milk = mix(milk, vec3(0.55, 0.32, 0.09), gold * 0.6);
  food = mix(food, milk, smoothstep(0.1, 0.55, c));
  wet = mix(wet, 0.27, c);
  // Where the knife went through, the crumb shows.
  float cut = fieldAt(vAt.xz).b;
  food = mix(food, vec3(0.5, 0.34, 0.16), smoothstep(0.25, 0.5, cut) * 0.7 * high);
  food = mix(food, vec3(0.1, 0.03, 0.014), smoothstep(0.5, 0.82, cut));
  food = burnt(food, high * 0.6 + 0.4 * h.y);
  food *= 0.7 + 0.3 * smoothstep(0.0, 0.05, vRise);`,
    });
    const pizza = new THREE.Mesh(kit.own(morph(base(false), base(true))), this.skin);
    this.fresh = foodSkin(kit, 'mozzarella-slice', { reflect: 0.45 }, {
      relief: 'return 0.02 * grainAt(p.xz * 0.16).y;',
      color: `
  float r = length(vAt.xz);
  food = mix(vec3(0.62, 0.6, 0.54), vec3(0.58, 0.54, 0.44), smoothstep(0.82, 1.0, r)) * (0.95 + 0.1 * grainAt(vAt.xz * 0.14).x);
  wet = 0.3;
  food = burnt(food, 0.5);`,
    });
    this.slices = new Scatter(kit, sheet(22, 48, (u, v, o) => {
      const a = v * TAU, k = u * 2, below = k > 1, r = Math.min(1, (below ? 2 - k : k) * 1.04), full = 1 + 0.05 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 3);
      const h = Math.sqrt(Math.max(0, 1 - Math.max(0, (r - 0.7) / 0.3) ** 2));
      o.set(Math.sin(a) * r * full, below ? -h : h, Math.cos(a) * r * full);
    }), this.fresh, 100);
    this.leaves = new Scatter(kit, leafShape(basil, 0.3, 0.45), kit.pbr({ color: '#ffffff', roughness: 0.34, reflect: 0.5, side: THREE.DoubleSide }), 100);
    this.group.add(place(pizza, 0, 0, 0), this.slices.mesh, this.leaves.mesh);
    solid(this.group);
  }

  show(v: MealView) {
    const { s, phase } = v;
    place(this.group, 0, BOARD + 0.004, 0);
    this.skin.food.uCook.value = v.cook;
    this.skin.food.uBurn.value = v.burn;
    this.field.follow(0, s.strokes.spread ?? NO_STROKES, (x, z, before, line) => Math.max(before, 1 - smoothstep(0.16, 0.34, toStroke(x, z, line))));
    const marks = v.preview ? SAMPLE_CHEESE : s.strokes.topping ?? NO_STROKES;
    this.field.follow(1, marks, heap(0.54, 0.98));
    this.field.follow(2, s.strokes.slice ?? NO_STROKES, (x, z, before, { a, b }) => {
      // The knife goes right through, from rim to rim.
      const dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz) || 1;
      return Math.max(before, 1 - smoothstep(0.004, 0.036, Math.abs((x - a.x) * dz - (z - a.z) * dx) / long));
    });
    // What the ladle missed runs together once it moves on.
    this.uniforms.uSauce.value = phase === 'spread' ? 0 : v.at('spread');
    this.uniforms.uMelt.value = melted(v.cook);
    // The slices sink and spread as they soften, until they are one with the melted cheese. One more is in the hand.
    const soft = this.uniforms.uMelt.value, wide = 0.31 * (1 + 0.3 * soft);
    this.fresh.food.uBurn.value = v.burn;
    this.slices.clear();
    if (this.stack.of !== marks || this.stack.under.length > marks.length) this.stack = { of: marks, under: [] };
    const { under } = this.stack;
    while (under.length < marks.length) {
      const { b } = marks[under.length];
      let n = 0;
      for (let i = 0; i < under.length; i++) if (Math.hypot(marks[i].b.x - b.x, marks[i].b.z - b.z) < 0.5) n++;
      under.push(Math.min(n, 4));
    }
    if (!v.preview && soft < 0.8) {
      marks.forEach(({ b }, i) => {
        const k = Math.max(1, Math.hypot(b.x, b.z) / 0.98), fall = phase === 'topping' && i === marks.length - 1 ? s.pulse ** 2 * 0.5 : 0;
        // Where slices overlap, the later one lies on top.
        this.slices.put(b.x / k, 0.125 - 0.05 * soft + under[i] * 0.05 * (1 - soft) + fall, b.z / k, [wide, 0.055 * (1 - 0.75 * soft), wide], 0.05 * Math.sin(i * 5), i * 1.7, 0.05 * Math.cos(i * 3));
      });
      if (phase === 'topping' && !s.pulse) this.slices.put(v.x, 0.62, v.z, [wide, 0.055, wide], 0.12, marks.length * 1.7, 0.08);
    }
    // Fresh basil goes on by hand when it is out of the oven.
    this.leaves.clear();
    const leaf = (x: number, y: number, z: number, i: number) => this.leaves.put(x, y, z, 0.36 + 0.09 * hash2(i, 1, 821), 0.18 * Math.sin(i * 5), i * 1.9, 0.14 * Math.cos(i * 3), i % 2 ? '#3f7a2a' : '#558f35');
    const laid = v.preview ? SAMPLE_BASIL : s.strokes.basil ?? NO_STROKES;
    laid.forEach(({ b }, i) => {
      const k = Math.max(1, Math.hypot(b.x, b.z) / 1.1), fall = phase === 'basil' && i === laid.length - 1 ? s.pulse ** 2 * 0.5 : 0;
      leaf(b.x / k, 0.13 + 0.002 * i + fall, b.z / k, i);
    });
    if (phase === 'basil' && !s.pulse) leaf(v.x, 0.62, v.z, laid.length);
  }
}
