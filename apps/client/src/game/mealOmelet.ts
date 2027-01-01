/** The omelet: egg that sets in the pan and is folded over into a plump half moon. */
import * as THREE from 'three';
import { hash2 } from './fieldTiles';
import { clamp01, smoothFbm2D, smoothstep } from './kitchenScene';
import { BOARD, Scatter, foodSkin, place, sheet, solid, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { panHandle } from './mealPasta';
import { TAU } from './restaurantGame';

const WIDE = 1.36, THICK = 0.14, ROWS = 64, AROUND = 128;

/** How high the closed omelet stands over its two layers. */
const PLUMP = 0.42;
/** The fold is not a straight line: it swells out in the middle and rounds off at both ends. */
const bow = (x: number, d: number) => 0.3 * (1 - (x / WIDE) ** 2) * clamp01(1 + d / WIDE);

/** On the plate its open side comes to the front. */
const SERVED = { turn: Math.PI + 0.3, z: -0.42 } as const;

export class OmeletDish implements Meal {
  readonly group = new THREE.Group();
  private readonly pan = new THREE.Group();
  private readonly plate = new THREE.Group();
  private readonly egg: THREE.Mesh;
  private readonly skin: FoodSkin;
  private readonly uniforms = { uSet: { value: 0 } };
  private readonly rest: Float32Array;
  private readonly pat: THREE.Mesh;
  private readonly fat: THREE.Mesh;
  private readonly chives: Scatter;
  private folded = -1;

  constructor(kit: MealKit) {
    const iron = kit.pbr({ color: '#66626c', metalness: 0.85, roughness: 0.3, reflect: 0.9, gloss: 0, side: THREE.DoubleSide });
    this.pan.add(kit.turned([[0, 0], [1.2, 0], [1.34, 0.05], [1.54, 0.28], [1.6, 0.3], [1.6, 0.34], [1.52, 0.34], [1.31, 0.1], [1.18, 0.055], [0, 0.055]], iron, 80), panHandle(kit, 1.55, 0.28));
    const glaze = kit.pbr({ color: '#c9c3b5', roughness: 0.3, reflect: 0.7, gloss: 1 }), green = kit.pbr({ color: '#4f7a50', roughness: 0.3, reflect: 0.7, gloss: 1 });
    this.plate.add(kit.turned([[0, 0], [1.05, 0], [1.2, 0.02], [1.66, 0.13], [1.76, 0.17], [1.76, 0.195], [1.7, 0.195], [1.28, 0.085], [1.12, 0.055], [0, 0.05]], glaze, 96));
    // Two green lines run round the rim.
    for (const [r, tube, y] of [[1.7, 0.024, 0.186], [1.56, 0.009, 0.153]] as const) {
      const line = place(new THREE.Mesh(kit.own(new THREE.TorusGeometry(r, tube, 8, 96).rotateX(Math.PI / 2).scale(1, 0.4, 1)), green), 0, y, 0);
      this.plate.add(line);
    }

    this.skin = foodSkin(kit, 'omelet', { reflect: 0.42, side: THREE.DoubleSide }, {
      uniforms: this.uniforms, glow: 0.13,
      vertexHead: 'attribute float under;\nattribute vec3 flat_;\nvarying float vUnder;\nvarying vec3 vFlat;', vertex: 'vUnder = under;\n  vFlat = flat_;',
      head: 'uniform float uSet;\nvarying float vUnder;\nvarying vec3 vFlat;\n',
      relief: 'vec2 q = vFlat.xz + (p - vAt).xz; return (0.014 * grainAt(q * 0.42).x + 0.01 * grainAt(q * 0.9 + 0.3).x + 0.03 * grainAt(q * 0.2).y) * uSet;',
      color: `
  vec2 g = grainAt(vFlat.xz * 0.3), h = grainAt(vFlat.xz * 0.12 + 0.21);
  float r = length(vFlat.xz) / ${WIDE.toFixed(2)};
  // It sets from the rim inwards: from clear, wet egg to a soft opaque yellow.
  float firm = smoothstep(0.0, 0.5, uSet * 1.5 - (1.0 - r) * 0.5);
  vec3 raw = mix(vec3(0.56, 0.25, 0.02), vec3(0.6, 0.33, 0.045), h.y);
  vec3 custard = mix(vec3(0.6, 0.35, 0.045), vec3(0.64, 0.44, 0.1), smoothstep(0.25, 0.75, g.x * 0.5 + h.y * 0.5));
  food = mix(raw, custard, firm);
  // The side that lay on the pan is smooth and a little deeper, gold where the butter ran.
  vec3 base = mix(vec3(0.61, 0.4, 0.075), vec3(0.6, 0.29, 0.03), smoothstep(0.42, 0.86, h.y * 0.7 + g.x * 0.3) * 0.75);
  food = mix(food, mix(food, base, uSet), vUnder);
  wet = mix(0.1, mix(0.36, 0.2 + 0.14 * g.x, vUnder), firm);
  food = burnt(food, h.y * 0.5 + vUnder * 0.5);`,
    });
    // Top from the middle outwards, round the rim, and the under side back to the middle.
    const under = new Float32Array((ROWS + 1) * AROUND);
    const geo = sheet(ROWS, AROUND, (u, v, o) => {
      const a = v * TAU, k = u * 2, below = k > 1, out = below ? 2 - k : k;
      const edge = WIDE * (1 + 0.05 * (smoothFbm2D(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, 761, 3) - 0.5) * 2), r = Math.min(1, out * 1.02) ** 0.8;
      const h = THICK * Math.sqrt(Math.max(0, 1 - Math.max(0, (r - 0.86) / 0.14) ** 2));
      o.set(Math.sin(a) * r * edge, below ? THICK / 2 - h / 2 : THICK / 2 + h / 2, Math.cos(a) * r * edge);
    });
    for (let i = 0; i <= ROWS; i++) under.fill(smoothstep(0.47, 0.53, i / ROWS), i * AROUND, (i + 1) * AROUND);
    geo.setAttribute('under', new THREE.BufferAttribute(under, 1));
    this.rest = (geo.attributes.position.array as Float32Array).slice();
    geo.setAttribute('flat_', new THREE.BufferAttribute(this.rest, 3));
    this.egg = new THREE.Mesh(kit.own(geo), this.skin);
    this.egg.frustumCulled = false;

    const butter = kit.pbr({ color: '#e9bd4e', roughness: 0.3, reflect: 0.4, glow: '#2c1c04' });
    const box = new THREE.Shape();
    box.moveTo(-0.2, -0.13); box.lineTo(0.2, -0.13); box.lineTo(0.2, 0.13); box.lineTo(-0.2, 0.13);
    this.pat = new THREE.Mesh(kit.own(new THREE.ExtrudeGeometry(box, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 5 }).rotateX(-Math.PI / 2)), butter);
    this.fat = new THREE.Mesh(kit.own(sheet(20, 96, (u, v, o) => {
      const a = v * TAU, r = 1.2 * u * (1 + 0.1 * (smoothFbm2D(Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4 + 3, 762, 2) - 0.5));
      o.set(Math.sin(a) * r, 0.022 * (1 - smoothstep(0.85, 1, u)), Math.cos(a) * r);
    })), kit.pbr({ color: '#cf8a1c', roughness: 0.14, reflect: 0.5, transparent: true, opacity: 0.86 }));
    // Chives: thin green rings, each lying by itself.
    this.chives = new Scatter(kit, new THREE.CylinderGeometry(1, 1, 0.8, 14, 1, true), kit.pbr({ color: '#ffffff', roughness: 0.42, side: THREE.DoubleSide }), 26);
    this.group.add(this.pan, this.plate, this.egg, this.pat, this.fat, this.chives.mesh);
    solid(this.group);
    this.fat.castShadow = false;
  }

  /** Folds the sheet over a line across it, front half on top, `f` from flat (0) to closed (1), and lets it swell. */
  private fold(f: number, rise: number) {
    const key = f * 100 + rise;
    if (this.folded === key) return;
    this.folded = key;
    const pos = this.egg.geometry.attributes.position, { rest } = this, turn = Math.max(1e-4, Math.PI * f), ring = THICK * 1.15, bend = ring * Math.PI;
    for (let i = 0; i < pos.count; i++) {
      const x = rest[i * 3], h = rest[i * 3 + 1], z = rest[i * 3 + 2];
      // Along the sheet from where the bend starts.
      const s = clamp01((z + bend / 2) / bend), a = s * turn, r = bend / turn, on = Math.max(0, z - bend / 2);
      let y = r * (1 - Math.cos(a)) + on * Math.sin(turn), d = Math.min(z, -bend / 2) + r * Math.sin(a) + on * Math.cos(turn);
      y += h * Math.cos(a);
      d -= h * Math.sin(a);
      // Folded, it holds steam and soft curd: it is high along the middle and thin at its rim.
      const inside = Math.sqrt(clamp01(1 - (x / WIDE) ** 2 - (Math.min(0, d) / WIDE) ** 2)), top = clamp01(y / (2 * ring));
      y += smoothstep(0.5, 1, f) * top * PLUMP * inside ** 0.6;
      d += f * bow(x, d);
      if (rise) y *= 1 + rise * 0.25;
      pos.setXYZ(i, x * (1 - 0.06 * f), y, d);
    }
    pos.needsUpdate = true;
    this.egg.geometry.computeVertexNormals();
  }

  show(v: MealView) {
    const { phase } = v, done = phase === 'served', f = v.at('fold'), poured = v.at('pan'), melt = v.at('melt');
    this.pan.visible = !done;
    this.plate.visible = done;
    place(this.pan, 0, BOARD, 0);
    place(this.plate, 0, BOARD, 0);
    this.uniforms.uSet.value = phase === 'pan' ? 0 : v.cook;
    this.skin.food.uBurn.value = v.burn;
    this.egg.visible = poured > 0.02;
    this.fold(smoothstep(0, 1, f), phase === 'fry' ? v.cook : 1 - f);
    const wide = phase === 'pan' ? 0.25 + 0.75 * poured : 1;
    this.egg.scale.set(wide, phase === 'pan' ? 0.6 : phase === 'fry' ? 0.6 + 0.4 * v.cook : 1, wide);
    // The half moon comes to the middle with its fold to the front.
    place(this.egg, 0, BOARD + 0.06, done ? SERVED.z : 0.55 * f);
    this.egg.rotation.y = done ? SERVED.turn : 0;
    this.pat.visible = phase === 'melt' && melt < 0.97;
    const left = 1 - melt * 0.92;
    place(this.pat, v.x * 0.6, BOARD + 0.09, v.z * 0.6).scale.set(1.2 * left ** 0.35, 1.2 * left, 1.2 * left ** 0.35);
    this.fat.visible = !done && melt > 0.02;
    place(this.fat, 0, BOARD + 0.05, 0).scale.set(0.2 + 0.82 * melt, 1, 0.2 + 0.82 * melt);
    this.chives.clear();
    if (done) {
      const turn = SERVED.turn;
      for (let i = 0; i < 26; i++) {
        const r = (k: number) => hash2(i, k, 771), on = i < 18, a = i * 2.4, spread = Math.sqrt((i + 0.5) / 18);
        // On top they lie on the closed omelet, elsewhere on the plate in front of it.
        const x = on ? Math.sin(a) * spread * 0.72 : Math.sin(a) * (1.2 + 0.1 * r(2)), d = on ? -0.48 + Math.cos(a) * spread * 0.3 : 0, z = on ? d + bow(x, d) : Math.cos(a) * (1.2 + 0.1 * r(2));
        if (!on && z < 0.62) continue;
        const inside = Math.sqrt(clamp01(1 - (x / WIDE) ** 2 - (d / WIDE) ** 2)), y = on ? 0.06 + 2 * THICK * 1.15 + PLUMP * inside ** 0.6 : 0.068;
        const px = on ? x * Math.cos(turn) + z * Math.sin(turn) : x, pz = on ? z * Math.cos(turn) - x * Math.sin(turn) + SERVED.z : z, size = 0.034 + 0.014 * r(3);
        this.chives.put(px, BOARD + y + size * 0.4, pz, [size, size * (0.6 + 0.9 * r(4)), size], (r(5) > 0.6 ? 1.4 : 0) + 0.5 * (r(6) - 0.5), a, 0.4 * (r(7) - 0.5), r(8) > 0.5 ? '#4d8a2b' : '#6da43a');
      }
    }
  }
}
