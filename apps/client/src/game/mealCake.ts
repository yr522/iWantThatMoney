/** Strawberry cake: sponge that rises in its tin, then two layers with cream and fruit between them under a swirled top. */
import * as THREE from 'three';
import { hash2 } from './fieldTiles';
import { smoothFbm2D, smoothstep } from './kitchenScene';
import { BOARD, FIELD, Field, NO_STROKES, Scatter, foodSkin, place, sheet, solid, spot, toStroke, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { crown, type Produces } from './mealPrep';
import { cut, middleOf, solidGeometry, whole } from './mealSolids';
import { TAU, type Stroke } from './restaurantGame';

const WIDE = 1.36;
/** Heights of the finished cake over its plate: lower sponge, filling, upper sponge. */
const TIER = { foot: 0.07, one: 0.36, two: 0.54, top: 0.82 } as const;
/** Half the angle of the slice that has been taken out. */
const SLICE = 0.52;

/**
 * A turned layer with a slice missing from it: the outline runs from the axis out and back to it. The gap is centred on
 * the front (+z); `wave` shifts a point of the outline, so cream can lie unevenly.
 */
function layer(outline: readonly (readonly [number, number])[], gap: number, wave?: (r: number, a: number, y: number) => readonly [number, number]) {
  const rows = outline.length - 1, turns = 132, from = gap, sweep = TAU - gap * 2;
  const at = (i: number, a: number, o: THREE.Vector3) => {
    let [r, y] = outline[i];
    if (wave) [r, y] = wave(r, a, y);
    o.set(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  const skin = sheet(rows, turns, (u, v, o) => at(Math.round(u * rows), from + sweep * (1 - v), o), gap === 0);
  const pos = Array.from(skin.attributes.position.array), normal = Array.from(skin.attributes.normal.array), index = Array.from(skin.index!.array), inner = new Array<number>(pos.length / 3).fill(0);
  skin.dispose();
  if (gap) for (const side of [0, 1]) {
    // The two cut faces: a fan of quads from the axis.
    const a = side ? from + sweep : from, p = new THREE.Vector3(), steps = 16, first = pos.length / 3, n = side ? 1 : -1;
    const half = Math.floor(rows / 2);
    for (let i = 0; i <= half; i++) for (let k = 0; k <= steps; k++) {
      const low = new THREE.Vector3();
      at(i, a, low);
      at(rows - i, a, p);
      p.lerpVectors(low, p.clone(), k / steps);
      pos.push(...p.toArray());
      normal.push(Math.cos(a) * n, 0, -Math.sin(a) * n);
      inner.push(1);
      if (i < half && k < steps) { const q = first + i * (steps + 1) + k; index.push(q, q + 1, q + steps + 1, q + 1, q + steps + 2, q + steps + 1); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('inner', new THREE.Float32BufferAttribute(inner, 1));
  geo.setIndex(index);
  return geo;
}
/** A layer's outline with round edges: from the axis below, out, up and back. The number of points is even on both sides. */
function rounded(r: number, y0: number, y1: number, soft: number): [number, number][] {
  const line: [number, number][] = [], side = (y: number, k: number) => {
    const out: [number, number][] = [];
    for (let i = 0; i <= 9; i++) out.push([(r - soft) * i / 9, y]);
    for (let i = 1; i <= 7; i++) { const a = Math.PI / 2 * i / 7; out.push([r - soft + soft * Math.sin(a), y + k * soft * (1 - Math.cos(a))]); }
    return out;
  };
  line.push(...side(y0, 1), ...side(y1, -1).reverse());
  return line;
}

/** Soft strokes of the spatula, curving out from the middle. */
const SWIRL = 'float swoosh(vec2 p) { float r = length(p); float a = atan(p.y, p.x); return pow(0.5 + 0.5 * sin(a * 7.0 + r * 5.2 + 2.6 * (grainAt(p * 0.1).y - 0.5)), 1.4) * smoothstep(0.02, 0.35, r); }\n';

interface Built { sponge: THREE.Mesh; fill: THREE.Mesh; top: THREE.Mesh }

export class CakeDish implements Meal {
  readonly group = new THREE.Group();
  private readonly tin = new THREE.Group();
  private readonly plate: THREE.Mesh;
  private readonly baking: THREE.Mesh;
  private readonly batter: FoodSkin;
  private readonly sponge: FoodSkin;
  private readonly cream: FoodSkin;
  private readonly field: Field;
  private readonly uniforms;
  private readonly shapes = new Map<number, Built>();
  private readonly cake = new THREE.Group();
  private readonly rosettes: Scatter;
  private readonly halves: Scatter;
  private readonly wedges: Scatter;
  private readonly berries: THREE.Group[];

  constructor(private readonly kit: MealKit, produce: Produces) {
    this.field = kit.own(new Field());
    this.uniforms = { uField: { value: this.field.texture }, uCover: { value: 0 }, uToast: { value: 0 } };
    const crumb = `
  vec2 g = grainAt(vAt.xz * 0.3 + vAt.y * 0.4), h = grainAt(vec2(atan(vAt.x, vAt.z) * 0.32, vAt.y * 0.5) + 0.2);
  vec3 golden = mix(vec3(0.58, 0.31, 0.075), vec3(0.5, 0.21, 0.036), smoothstep(0.3, 0.8, h.y));
  // Inside, a soft even yellow with a fine open crumb.
  float fine = grainAt(vec2(length(vAt.xz) * 0.9, vAt.y * 0.8) + step(0.0, vAt.x) * 0.37).x;
  vec3 soft = mix(vec3(0.62, 0.42, 0.13), vec3(0.68, 0.52, 0.2), fine);`;
    this.batter = foodSkin(kit, 'batter', { reflect: 0.35 }, {
      relief: 'return 0.012 * grainAt(p.xz * 0.35).x * uCook;', head: '',
      color: `${crumb}
  float r = length(vAt.xz) / 1.27;
  vec3 raw = mix(vec3(0.6, 0.43, 0.16), vec3(0.62, 0.47, 0.2), g.y);
  float heat = uCook * (0.72 + 0.3 * smoothstep(0.5, 1.0, r) + 0.3 * (g.y - 0.5));
  food = mix(raw, vec3(0.6, 0.38, 0.11), smoothstep(0.1, 0.5, heat));
  food = mix(food, vec3(0.48, 0.2, 0.034), smoothstep(0.5, 1.0, heat));
  food *= 0.95 + 0.1 * g.x;
  wet = mix(0.2, 0.6, smoothstep(0.0, 0.4, uCook));
  food = burnt(food, 0.4 * r + 0.6 * g.y);`,
    });
    this.sponge = foodSkin(kit, 'sponge', { reflect: 0.2, side: THREE.DoubleSide }, {
      vertexHead: 'attribute float inner;\nvarying float vInner;', vertex: 'vInner = inner;', head: 'varying float vInner;\n',
      relief: 'return (0.01 + 0.012 * vInner) * grainAt(vec2(atan(p.x, p.z) * 0.8 * (1.0 - vInner) + length(p.xz) * 0.9, p.y * 0.8)).x;',
      color: `${crumb}
  food = mix(golden * (0.92 + 0.16 * h.x), soft, vInner);
  // Its own thin crust runs round the cut.
  food = mix(food, golden, vInner * smoothstep(1.3, 1.35, length(vAt.xz)));
  wet = 0.72;
  food *= 1.0 + 0.25 * vInner;
  food = burnt(food, 1.0 - vInner);`,
    });
    this.cream = foodSkin(kit, 'icing', { reflect: 0.4, side: THREE.DoubleSide }, {
      uniforms: this.uniforms, glow: 0.12,
      vertexHead: `attribute float inner;
varying float vInner;
uniform sampler2D uField;
uniform sampler2D uGrain;
uniform float uCover;
varying float vTop;
vec2 grainAt(vec2 p) { return texture2D(uGrain, p).rg; }
${SWIRL}`,
      vertex: `vInner = inner;
  vTop = step(${(TIER.top - 0.02).toFixed(2)}, position.y);
  float laid = max(texture2D(uField, position.xz / 3.4 + 0.5).r, uCover);
  // The top is only as thick as what has been spread; its strokes stand up in soft ridges.
  float lift = smoothstep(${TIER.top.toFixed(2)}, ${(TIER.top + 0.12).toFixed(2)}, position.y);
  transformed.y += vTop * lift * (laid - 1.0) * 0.12 + vTop * lift * laid * 0.085 * swoosh(position.xz) * smoothstep(1.4, 1.1, length(position.xz));`,
      head: `${FIELD}uniform float uCover;\nuniform float uToast;\nvarying float vInner;\nvarying float vTop;\n${SWIRL}`,
      relief: 'return vTop * (1.0 - vInner) * 0.075 * swoosh(p.xz) * smoothstep(1.36, 1.1, length(p.xz)) + 0.02 * grainAt(p.xz * 0.12 + p.y * 0.3).y;',
      color: `
  float laid = max(fieldAt(vAt.xz).r, uCover);
  if (vTop > 0.5 && laid < 0.3 + 0.25 * (grainAt(vAt.xz * 0.3).y - 0.5)) discard;
  float ridge = swoosh(vAt.xz);
  food = mix(vec3(0.49, 0.455, 0.385), vec3(0.6, 0.57, 0.5), vTop > 0.5 ? ridge : 0.6);
  // The crests have caught a breath of the fire.
  float crest = smoothstep(0.72, 0.98, ridge) * smoothstep(0.35, 0.65, grainAt(vAt.xz * 0.17 + 0.3).y) * smoothstep(1.3, 1.1, length(vAt.xz)) * smoothstep(0.35, 0.6, length(vAt.xz));
  food = mix(food, vec3(0.48, 0.22, 0.055), crest * uToast * 0.85 * vTop * (1.0 - vInner));
  food *= 1.0 + 0.3 * vInner;
  wet = 0.36;`,
    });
    const iron = kit.pbr({ color: '#5a5762', metalness: 0.55, roughness: 0.36, reflect: 0.7, side: THREE.DoubleSide });
    this.tin.add(kit.turned([[0, 0], [1.3, 0], [1.34, 0.03], [1.38, 0.5], [1.43, 0.52], [1.43, 0.55], [1.36, 0.55], [1.31, 0.05], [0, 0.04]], iron, 80));
    this.baking = new THREE.Mesh(kit.own(sheet(40, 120, (u, v, o) => {
      const a = v * TAU, r = Math.min(1, u * 1.12);
      // The last rows go down the side, so it stands above its tin when it has risen.
      o.set(Math.sin(a) * r * 1.3, u > 0.893 ? -(u - 0.893) / 0.107 * 0.6 : 0.16 * (1 - r ** 2.4) * (1 + 0.3 * (smoothFbm2D(Math.sin(a) * r * 2 + 5, Math.cos(a) * r * 2 + 5, 841, 2) - 0.5)), Math.cos(a) * r * 1.3);
    })), this.batter);
    this.plate = kit.turned([[0, 0], [1.68, 0], [1.76, 0.02], [1.77, 0.05], [1.7, 0.07], [0, 0.07]], kit.pbr({ color: '#b9ae9a', roughness: 0.5, reflect: 0.35, bumpMap: kit.grain, bumpScale: 0.3 }), 96);

    // A rosette from a star-shaped nozzle: ribs that turn as they rise to a point.
    this.rosettes = new Scatter(kit, sheet(30, 72, (u, v, o) => {
      const a = -v * TAU, r = 0.2 * (u < 0.12 ? 0.9 + u : (1 - ((u - 0.12) / 0.88) ** 1.5) * 1.02 + 0.012) * (1 + 0.17 * Math.cos(a * 7)), turn = a + u * 2.3;
      o.set(Math.sin(turn) * r, 0.27 * u ** 0.9, Math.cos(turn) * r);
    }), kit.pbr({ color: '#cbc4b5', roughness: 0.42, reflect: 0.35, glow: '#14120e' }), 96);
    const berry = whole('strawberry'), half = cut([berry], { a: { x: 0, z: -1 }, b: { x: 0, z: 1 } })[0], c = middleOf(half);
    const quarter = cut([half], { a: { x: -1, z: 0.02 }, b: { x: 1, z: 0.02 } })[0], q = middleOf(quarter);
    // The cut face looks up.
    const flat = (g: THREE.BufferGeometry, m: THREE.Vector3) => g.translate(-m.x, -m.y, -m.z).rotateZ(half.some((f) => f.wall.some((p) => p.x > 0.1)) ? Math.PI / 2 : -Math.PI / 2);
    this.halves = new Scatter(kit, flat(solidGeometry('strawberry', half), c), produce.skin('strawberry'), 70);
    this.wedges = new Scatter(kit, solidGeometry('strawberry', quarter).translate(-q.x, -q.y, -q.z), produce.skin('strawberry'), 60);
    this.berries = Array.from({ length: 3 }, () => {
      const g = new THREE.Group();
      g.add(solid(new THREE.Mesh(kit.own(solidGeometry('strawberry', berry)), produce.skin('strawberry'))), place(crown(kit, 7, 0.27), 0, 0, -0.36));
      g.children[1].rotation.x = -Math.PI / 2;
      return g;
    });
    this.cake.add(this.rosettes.mesh, this.halves.mesh, this.wedges.mesh, ...this.berries);
    this.group.add(this.tin, this.baking, this.plate, this.cake);
    solid(this.group);
  }

  /** The assembled cake, whole or with a slice taken out. */
  private build(gap: number): Built {
    let built = this.shapes.get(gap);
    if (built) return built;
    const { kit } = this, both = (geos: THREE.BufferGeometry[], skin: THREE.Material) => {
      const g = new THREE.Group();
      for (const geo of geos) g.add(new THREE.Mesh(kit.own(geo), skin));
      return g as unknown as THREE.Mesh;
    };
    const lump = (a: number, k: number, seed: number) => smoothFbm2D(Math.cos(a) * k + 9, Math.sin(a) * k + 9, seed, 2) - 0.5;
    built = {
      sponge: both([layer(rounded(WIDE, TIER.foot, TIER.one, 0.07), gap), layer(rounded(WIDE - 0.02, TIER.two, TIER.top, 0.08), gap)], this.sponge),
      // Pressed out a little between the layers.
      fill: both([layer(rounded(WIDE + 0.03, TIER.one - 0.015, TIER.two + 0.015, 0.09), gap, (r, a, y) => [r + (r > WIDE - 0.1 ? 0.13 * lump(a, 3.2, 851) + 0.02 : 0), y])], this.cream),
      top: both([layer(rounded(WIDE + 0.02, TIER.top - 0.015, TIER.top + 0.13, 0.075), gap, (r, a, y) => [r + (r > WIDE - 0.12 ? 0.15 * lump(a, 3.6, 852) : 0), y - (r > WIDE - 0.02 ? 0.09 * Math.max(0, lump(a, 4.4, 853)) : 0)])], this.cream),
    };
    this.cake.add(solid(built.sponge), solid(built.fill), solid(built.top));
    this.shapes.set(gap, built);
    return built;
  }

  show(v: MealView) {
    const { s, phase } = v, done = phase === 'served', tin = phase === 'mould' || phase === 'roast';
    this.tin.visible = this.baking.visible = tin;
    this.plate.visible = this.cake.visible = !tin;
    place(this.tin, 0, BOARD, 0);
    this.batter.food.uCook.value = v.cook;
    this.batter.food.uBurn.value = this.sponge.food.uBurn.value = v.burn;
    if (tin) {
      const poured = v.at('mould');
      this.baking.visible = poured > 0.02;
      place(this.baking, 0, BOARD + 0.06 + 0.2 * poured + 0.26 * v.cook, 0).scale.set(0.3 + 0.7 * Math.min(1, poured * 1.6), 0.08 + 0.92 * v.cook, 0.3 + 0.7 * Math.min(1, poured * 1.6));
      return;
    }
    place(this.plate, 0, BOARD, 0);
    place(this.cake, 0, BOARD, 0);
    const gap = done ? SLICE : 0, now = this.build(gap);
    for (const [g, b] of this.shapes) b.sponge.visible = b.fill.visible = b.top.visible = g === gap;
    this.field.follow(0, s.strokes.ice ?? NO_STROKES, (x, z, before, line) => Math.max(before, 1 - smoothstep(0.24, 0.5, toStroke(x, z, line))));
    this.uniforms.uCover.value = phase === 'ice' ? 0 : v.at('ice');
    this.uniforms.uToast.value = v.at('ice');
    now.top.visible = phase !== 'ice' || s.count > 0;

    const reach = (list: readonly Stroke[], most: number) => list.map(({ a, b }) => {
      const k = Math.max(1, Math.hypot(b.x, b.z) / most);
      return { x: b.x / k, z: b.z / k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    });
    const piped = reach(v.preview ? NO_STROKES : s.strokes.pipe ?? NO_STROKES, 1.12), fruit = reach(v.preview ? SAMPLE_FRUIT : s.strokes.decorate ?? NO_STROKES, 0.95);
    // The slice is taken where the least lies, and the cake is turned so that side faces the front.
    let turn = 0;
    if (done) {
      const all = [...piped, ...fruit].filter((p) => Math.hypot(p.x, p.z) > 0.12), off = (p: { x: number; z: number }, a: number) => Math.abs(Math.atan2(Math.sin(Math.atan2(p.x, p.z) - a), Math.cos(Math.atan2(p.x, p.z) - a)));
      let least = Infinity;
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * TAU, n = all.reduce((sum, p) => sum + Math.max(0, SLICE + 0.24 - off(p, a)), 0);
        if (n < least - 1e-6) { least = n; turn = a; }
      }
      // Anything still in the way moves to the edge of the cut.
      for (const p of [...piped, ...fruit]) {
        const r = Math.max(0.3, Math.hypot(p.x, p.z)), a = Math.atan2(p.x, p.z) - turn, d = Math.atan2(Math.sin(a), Math.cos(a)), need = SLICE + Math.min(0.9, 0.2 / r);
        const to = Math.abs(d) < need ? (d < 0 ? -need : need) : d;
        [p.x, p.z] = [Math.sin(to) * r, Math.cos(to) * r];
        p.yaw -= turn;
      }
    }
    this.cake.rotation.y = done ? 0.42 : 0;

    const top = TIER.top + 0.14;
    this.rosettes.clear();
    piped.forEach((p, i) => {
      const grow = !done && phase === 'pipe' && i === piped.length - 1 ? 1 - s.pulse ** 2 : 1;
      this.rosettes.put(p.x, top + 0.02, p.z, [0.6 + 0.4 * grow, Math.max(0.05, grow), 0.6 + 0.4 * grow], 0, i, 0);
    });
    this.halves.clear();
    this.wedges.clear();
    let berry = 0;
    fruit.forEach((p, i) => {
      const young = !done && phase === 'decorate' && i === fruit.length - 1 ? s.pulse ** 2 * 0.8 : 0;
      // Every third is left whole; the rest lean on their neighbours with the cut face up.
      if (i % 3 === 0 && berry < this.berries.length) {
        const b = this.berries[berry++];
        place(b, p.x, top + 0.25 + young, p.z).rotation.set(0.5, p.yaw + 0.5, 0, 'YXZ');
        b.scale.setScalar(0.72);
      } else this.halves.put(p.x, top + 0.17 + young, p.z, 0.72, 0.42, p.yaw + i * 1.3, 0.12 * Math.sin(i * 4));
    });
    this.berries.forEach((b, i) => { b.visible = i < berry; });
    // Fruit in the filling shows all round and in the cut.
    const mid = (TIER.one + TIER.two) / 2;
    for (let i = 0; i < 17; i++) {
      const a = gap + 0.13 + (TAU - 2 * gap - 0.2) * i / 17;
      this.halves.put(Math.sin(a) * 1.33, mid - 0.015, Math.cos(a) * 1.33, [0.42, 0.42, 0.5], Math.PI / 2, a, 0.4 * Math.sin(i * 7));
    }
    if (gap) for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
      const r = 0.2 + i * 0.19, a = k * gap;
      this.wedges.put(Math.sin(a) * r - 0.02 * k * Math.cos(a), mid + 0.02 * Math.sin(i * 5), Math.cos(a) * r + 0.02 * k * Math.sin(a), 0.42 + 0.08 * hash2(i, k + 2, 861), i, a + i * 1.2, i * 2);
    }
    if (done) for (let i = 0; i < 3; i++) {
      const a = 0.24 * (i - 1), r = 0.95 + 0.25 * (i % 2);
      this.halves.put(Math.sin(a) * r, TIER.foot + 0.13, Math.cos(a) * r, 0.62, 0.05, i * 2 + 0.4, 0.1);
    }
  }
}
const SAMPLE_FRUIT = [[0, 0.02], [-0.3, 0.12], [0.3, 0.1], [0.02, -0.36], [-0.33, -0.22], [0.34, -0.22], [0.02, 0.36]].map(([x, z]) => spot(x, z));
