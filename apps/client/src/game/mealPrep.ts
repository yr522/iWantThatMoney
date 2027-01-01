/** The steps before a dish takes shape: cracking and beating, rolling out, chopping and crushing. */
import * as THREE from 'three';
import { clamp01, smoothFbm2D, smoothstep } from './kitchenScene';
import type { Piece } from './kitchenCuts';
import { BOARD, MORPH, NO_STROKES, Scatter, foodSkin, leafShape, morph, place, sheet, solid, type FoodSkin, type Meal, type MealKit, type MealView } from './mealKit';
import { cut, middleOf, solidGeometry, whole, type Produce } from './mealSolids';
import { CHOPS, EGG_SEATS, TAU, type Stroke } from './restaurantGame';

const FRUIT_HEAD = 'varying float vFlesh;\n';
/** Colours of each fruit: its skin, and what the knife uncovers. */
const FLESH: Record<Produce, string> = {
  tomato: `
  float level = length(vec3(vAt.x / 0.47, vAt.y / 0.37, vAt.z / 0.47));
  vec2 g = grainAt(vAt.xz * 0.35 + vAt.y * 0.2);
  food = mix(vec3(0.44, 0.022, 0.01), vec3(0.5, 0.06, 0.012), smoothstep(0.35, 0.75, g.y) * 0.5 + 0.4 * smoothstep(0.1, 0.36, vAt.y));
  wet = 0.2;
  // Walls of flesh between soft chambers of jelly.
  float angle = atan(vAt.z, vAt.x);
  float wall = smoothstep(0.2, 0.75, abs(cos(angle * 2.5)));
  vec3 jelly = vec3(0.4, 0.085, 0.018), meat = vec3(0.52, 0.12, 0.06);
  vec3 inner = mix(jelly, meat, max(wall * 0.75, max(1.0 - smoothstep(0.12, 0.34, level), smoothstep(0.68, 0.8, level))));
  inner = mix(inner, vec3(0.45, 0.03, 0.012), smoothstep(0.88, 0.98, level));
  food = mix(food, inner, vFlesh);`,
  strawberry: `
  float along = clamp((0.35 + vAt.z) / 0.85, 0.0, 1.0);
  float rim = 0.36 * sqrt(max(0.02, 1.0 - pow(abs(along * 1.12 - 0.3) / 0.84, 2.4)));
  float level = length(vAt.xy) / rim;
  // Seeds sit in rows, each in its own small hollow.
  float turn = atan(vAt.x, vAt.y) / 6.2832 * 14.0, row = (vAt.z + 0.5) * 9.5;
  vec2 cell = vec2(fract(turn + 0.5 * mod(floor(row), 2.0)) - 0.5, fract(row) - 0.5);
  float fade = smoothstep(0.02, 0.2, along) * (1.0 - smoothstep(0.86, 0.97, along));
  float seed = (1.0 - smoothstep(0.1, 0.17, length(cell * vec2(1.5, 0.85)))) * fade;
  float dip = (1.0 - smoothstep(0.12, 0.42, length(cell * vec2(1.2, 0.8)))) * fade;
  food = mix(vec3(0.47, 0.018, 0.014), vec3(0.52, 0.07, 0.03), (1.0 - smoothstep(0.0, 0.2, along)) * 0.8);
  food *= 1.0 - 0.3 * dip;
  food = mix(food, vec3(0.55, 0.33, 0.09), seed * 0.85);
  wet = 0.2;
  vec3 heart = mix(vec3(0.6, 0.4, 0.31), vec3(0.56, 0.16, 0.1), smoothstep(0.08, 0.5, level));
  heart = mix(heart, vec3(0.5, 0.045, 0.026), smoothstep(0.45, 0.92, level));
  heart *= 0.95 + 0.1 * grainAt(vAt.xz).x;
  food = mix(food, heart, vFlesh);`,
  potato: `
  vec2 g = grainAt(vec2(atan(vAt.z, vAt.y) * 0.16, vAt.x * 0.4));
  float level = length(vec3(vAt.zy / 0.4, vAt.x / 0.62));
  food = mix(vec3(0.48, 0.28, 0.1), vec3(0.6, 0.4, 0.18), g.y) * (0.9 + 0.2 * g.x);
  wet = 0.62;
  vec3 inner = mix(vec3(0.6, 0.47, 0.2), vec3(0.58, 0.41, 0.14), smoothstep(0.6, 0.95, level));
  food = mix(food, inner, vFlesh);
  wet = mix(wet, 0.34, vFlesh);`,
  mozzarella: `
  vec2 g = grainAt(vAt.xz * 0.3 + vAt.y * 0.2);
  // Fresh and damp: white all through, a touch creamier inside.
  food = mix(mix(vec3(0.6, 0.57, 0.5), vec3(0.64, 0.62, 0.56), g.y), vec3(0.43, 0.43, 0.41), vFlesh);
  wet = mix(0.26, 0.36, vFlesh);`,
  cap: `
  // It lies on its side: up the mushroom is away from the cook.
  vec3 q = vec3(vAt.x, -vAt.z, vAt.y);
  vec2 g = grainAt(q.xz * 0.5);
  vec3 skin = mix(uTone * 0.8, uTone * 1.12, smoothstep(0.0, 0.36, q.y + (g.y - 0.5) * 0.12));
  // Gills on the under side.
  float gill = 0.5 + 0.5 * sin(atan(q.z, q.x) * 44.0);
  vec3 under = mix(vec3(0.3, 0.18, 0.1), vec3(0.45, 0.31, 0.19), gill);
  food = mix(under, skin, smoothstep(-0.012, 0.03, q.y));
  wet = 0.44;
  food = mix(food, mix(vec3(0.62, 0.52, 0.38), vec3(0.4, 0.26, 0.15), 1.0 - smoothstep(0.0, 0.05, q.y)), vFlesh);`,
  stem: `
  food = vec3(0.6, 0.5, 0.36) * (0.9 + 0.2 * grainAt(vec2(atan(vAt.y, vAt.x) * 0.3, vAt.z * 0.2)).x);
  wet = 0.5;`,
};
const DIP: Partial<Record<Produce, string>> = {
  strawberry: `float along = clamp((0.35 + p.z) / 0.85, 0.0, 1.0);
  float turn = atan(p.x, p.y) / 6.2832 * 14.0, row = (p.z + 0.5) * 9.5;
  vec2 cell = vec2(fract(turn + 0.5 * mod(floor(row), 2.0)) - 0.5, fract(row) - 0.5);
  return -0.012 * (1.0 - vFlesh) * (1.0 - smoothstep(0.1, 0.42, length(cell * vec2(1.2, 0.8)))) * smoothstep(0.02, 0.2, along) * (1.0 - smoothstep(0.86, 0.97, along));`,
};
export const CAP_TONES = { brown_cap: '#9a5a32', milk_cap: '#cdb48d' } as const;

/** One skin for each fruit; every piece of it, on the board or in a dish, wears the same. */
export class Produces {
  private readonly skins = new Map<Produce, FoodSkin>();
  private readonly tone = { value: new THREE.Color(CAP_TONES.brown_cap) };
  constructor(private readonly kit: MealKit) {}
  skin(kind: Produce) {
    let m = this.skins.get(kind);
    if (!m) this.skins.set(kind, m = foodSkin(this.kit, kind, { reflect: kind === 'potato' ? 0.25 : 0.55, side: THREE.DoubleSide }, {
      vertexHead: 'attribute float flesh;\nvarying float vFlesh;', vertex: 'vFlesh = flesh;',
      head: FRUIT_HEAD + (kind === 'cap' ? 'uniform vec3 uTone;\n' : ''), color: FLESH[kind] + '\n  // The cut side is damp and lets light through, so it is not dull where it leans out of the sun.\n  food *= mix(vec3(1.0), vec3(1.5, 1.34, 1.2), vFlesh);', relief: DIP[kind], glow: 0.1, uniforms: { uTone: this.tone },
    }));
    return m;
  }
  pick(mushroom: keyof typeof CAP_TONES = 'brown_cap') { this.tone.value.set(CAP_TONES[mushroom]); }
}

/** Green leaves round the stalk of a strawberry or a tomato. */
export function crown(kit: MealKit, leaves: number, size: number) {
  const group = new THREE.Group();
  const leaf = kit.own(leafShape((t) => 0.2 * Math.sin(Math.PI * t ** 0.7), 0.3, 0.6).translate(0.5, 0, 0)), green = kit.pbr({ color: '#5f9a35', roughness: 0.52, side: THREE.DoubleSide });
  for (let i = 0; i < leaves; i++) {
    const m = new THREE.Mesh(leaf, green);
    m.rotation.set(0, i / leaves * TAU, 0.18 - 0.25 * (i % 2));
    m.scale.setScalar(size * (1 - 0.14 * (i % 2)));
    group.add(m);
  }
  const stalk = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.02, 0.028, size * 0.5, 8)), green);
  group.add(place(stalk, 0, size * 0.2, 0));
  return solid(group);
}

type ChopStep = keyof typeof CHOPS;
/** Height of the middle of each over the board, at its own size, and how much larger it is shown under the knife. */
const SEAT = { tomato: 0.37, potato: 0.4, strawberry: 0.35, mozzarella: 0.38, cap: 0.47, stem: 0.47 } as const;
const NEAR = 1.45;

/** The one thing that lies on the board under the knife. */
export class Chopping implements Meal {
  readonly group = new THREE.Group();
  private list: readonly Stroke[] | null = null;
  private step: ChopStep | null = null;
  private done = 0;
  private items: { kind: Produce; pieces: Piece[] }[] = [];
  /** The cuts as they were made, in the size of the produce. */
  private cuts: Stroke[] = [];
  private readonly made: THREE.Mesh[] = [];
  private readonly crown: THREE.Object3D;
  constructor(kit: MealKit, private readonly produce: Produces) {
    this.crown = crown(kit, 7, 0.27);
    this.group.add(this.crown);
    this.group.scale.setScalar(NEAR);
    this.group.position.y = BOARD;
  }
  show({ s, phase }: MealView) {
    const step = phase as ChopStep, list = s.strokes[step] ?? NO_STROKES, kind = CHOPS[step];
    if (this.step !== step || this.list !== list || this.done > list.length) {
      this.step = step;
      this.list = list;
      this.done = 0;
      this.cuts = [];
      this.items = (kind === 'cap' ? ['cap', 'stem'] as const : [kind]).map((k) => ({ kind: k, pieces: [whole(k)] }));
      this.build();
    }
    if (this.done < list.length) {
      while (this.done < list.length) this.slice(list[this.done++]);
      this.build();
    }
    this.crown.visible = kind === 'strawberry' || kind === 'tomato' && this.items[0].pieces.length === 1;
    if (kind === 'strawberry') place(this.crown, 0, SEAT.strawberry, -0.37).rotation.set(-Math.PI / 2, 0, 0);
    else place(this.crown, 0, 0.72, 0).rotation.set(0, 0, 0);
  }
  private slice({ a, b }: Stroke) {
    const through = (line: Stroke) => {
      const next = this.items.map(({ pieces }) => cut(pieces, line));
      if (next.every((pieces, i) => pieces.length === this.items[i].pieces.length)) return false;
      next.forEach((pieces, i) => { this.items[i].pieces = pieces; });
      this.cuts.push(line);
      return true;
    };
    if (through({ a: { x: a.x / NEAR, z: a.z / NEAR }, b: { x: b.x / NEAR, z: b.z / NEAR } })) return;
    // The knife came down beside it: it goes through anyway, a little further along each time.
    const x = ((this.done * 0.618) % 1 - 0.5) * 0.5;
    through({ a: { x, z: -0.8 }, b: { x, z: 0.8 } });
  }
  private build() {
    this.clear();
    // Pieces on the same side of every cut belong together: a slice of cap keeps its slice of stalk.
    const slices = new Map<string, THREE.Mesh[]>(), boxes = new Map<string, THREE.Box3>();
    for (const { kind, pieces } of this.items) for (const piece of pieces) {
      const mesh = new THREE.Mesh(solidGeometry(kind, piece), this.produce.skin(kind)), c = middleOf(piece);
      const side = this.cuts.map(({ a, b }) => ((b.x - a.x) * (c.z - a.z) > (b.z - a.z) * (c.x - a.x) ? 1 : 0)).join('');
      mesh.castShadow = mesh.receiveShadow = true;
      place(mesh, 0, SEAT[kind], 0);
      this.made.push(mesh);
      this.group.add(mesh);
      slices.set(side, [...slices.get(side) ?? [], mesh]);
      const box = boxes.get(side) ?? new THREE.Box3();
      boxes.set(side, box.union(new THREE.Box3().setFromPoints(piece.flatMap((f) => f.wall))));
    }
    if (slices.size > 1) for (const [side, meshes] of slices) this.topple(meshes, boxes.get(side)!.getCenter(new THREE.Vector3()));
  }
  /** Once cut, the slices lean away from the middle one, so what is inside shows from above. */
  private topple(meshes: THREE.Mesh[], c: THREE.Vector3) {
    // A mushroom is not round its own middle lengthwise, so only how far out a slice is counts.
    const lying = this.items.length > 1, far = Math.hypot(c.x, lying ? 0 : c.z), at = new THREE.Vector3(c.x, 0, c.z), p = new THREE.Vector3();
    let low = Infinity;
    for (const mesh of meshes) {
      if (far > 0.02) mesh.quaternion.setFromAxisAngle(p.set(lying ? 0 : c.z / far, 0, -c.x / far), Math.min(lying ? 1 : 0.62, far * (lying ? 4 : 2.2)));
      // It turns about its own middle and is then moved a little further out.
      mesh.position.add(at.clone().multiplyScalar(lying ? 1.7 : 1.34)).sub(p.copy(at).applyQuaternion(mesh.quaternion));
      if (lying) mesh.position.z -= at.z * 0.7;
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) low = Math.min(low, p.fromBufferAttribute(pos, i).applyQuaternion(mesh.quaternion).y + mesh.position.y);
    }
    for (const mesh of meshes) mesh.position.y -= low;
  }
  private clear() {
    for (const m of this.made) { m.removeFromParent(); m.geometry.dispose(); }
    this.made.length = 0;
  }
  dispose() { this.clear(); }
}

/** A deep glazed bowl. Its inside is 1.25 wide at the top. */
export function mixingBowl(kit: MealKit) {
  const group = new THREE.Group();
  group.add(
    kit.turned([[0, 0], [0.62, 0], [0.66, 0.05], [0.98, 0.2], [1.24, 0.44], [1.36, 0.68], [1.4, 0.7], [1.4, 0.75], [1.34, 0.77]], kit.pbr({ color: '#b2623a', roughness: 0.3, reflect: 0.5 }), 64),
    kit.turned([[1.34, 0.77], [1.29, 0.74], [1.18, 0.48], [0.92, 0.25], [0.55, 0.12], [0, 0.1]], kit.pbr({ color: '#dfd3b8', roughness: 0.26, reflect: 0.45, side: THREE.DoubleSide }), 64),
  );
  return group;
}

/** Where an egg hangs before it is broken. */
const HANG = 1.45;
const EGG = [[0, -0.36], [0.12, -0.34], [0.22, -0.26], [0.275, -0.12], [0.28, 0], [0.255, 0.14], [0.19, 0.28], [0.1, 0.37], [0, 0.4]] as const;
/** Eggs beside the bowl, and what is in it as it is beaten. */
export class Beating implements Meal {
  readonly group = new THREE.Group();
  private readonly pool: THREE.Mesh;
  private readonly liquid: FoodSkin;
  private readonly uniforms = { uKind: { value: 0 }, uMix: { value: 0 }, uTurn: { value: 0 }, uYolks: { value: [new THREE.Vector3(), new THREE.Vector3()] } };
  private readonly eggs: THREE.Object3D[];
  private readonly yolks: THREE.Mesh[];
  private readonly shells: THREE.Object3D[][];
  private readonly well: THREE.Object3D;
  private readonly bowl: THREE.Group;
  private turn = 0;
  private last = 0;
  constructor(kit: MealKit) {
    this.bowl = mixingBowl(kit);
    this.well = kit.flour();
    // Egg, then egg with milk, batter or cream: one surface that swirls after the whisk.
    this.liquid = foodSkin(kit, 'liquid', { reflect: 0.5 }, {
      uniforms: this.uniforms,
      vertexHead: 'uniform float uKind;\nuniform float uMix;\nuniform float uTurn;\nfloat swirl(vec2 p) { float r = length(p); return 0.5 + 0.5 * sin(atan(p.y, p.x) * 3.0 + r * 9.0 - uTurn); }',
      vertex: 'float stiff = uKind * uMix;\n  transformed.y += stiff * (0.13 * swirl(position.xz) * (1.0 - smoothstep(0.7, 1.12, length(position.xz))) * smoothstep(0.05, 0.4, length(position.xz)) + 0.1 * (1.0 - dot(position.xz, position.xz)));',
      head: `uniform float uKind;
uniform float uMix;
uniform float uTurn;
uniform vec3 uYolks[2];
float swirl(vec2 p) { float r = length(p); return 0.5 + 0.5 * sin(atan(p.y, p.x) * 3.0 + r * 9.0 - uTurn); }
`,
      relief: 'float r = length(p.xz); return (0.02 + 0.13 * uKind) * uMix * swirl(p.xz) * smoothstep(0.05, 0.4, r) * (1.0 - smoothstep(0.7, 1.12, r));',
      color: `
  float r = length(vAt.xz);
  vec2 q = mat2(cos(r * 4.0 * uMix), -sin(r * 4.0 * uMix), sin(r * 4.0 * uMix), cos(r * 4.0 * uMix)) * vAt.xz;
  float streak = smoothstep(0.3, 0.7, grainAt(q * 0.22 + 0.3).y);
  // Clear white round the yolks at first; ribbons of yolk run through it until it is one colour.
  vec3 white = vec3(0.5, 0.42, 0.24), yolk = vec3(0.6, 0.27, 0.018), beaten = vec3(0.62, 0.34, 0.05);
  float spread = smoothstep(0.02, 0.35, uMix);
  vec3 egg = mix(white, yolk, streak * spread * 0.85);
  egg = mix(egg, beaten, smoothstep(0.4, 1.0, uMix));
  vec3 cream = mix(vec3(0.6, 0.55, 0.45), vec3(0.62, 0.585, 0.5), uMix) * (0.92 + 0.1 * mix(0.5, swirl(vAt.xz), uMix));
  food = mix(egg, cream, uKind);
  food *= 0.78 + 0.22 * (1.0 - smoothstep(1.0, 1.18, r));
  wet = mix(0.14, mix(0.2, 0.42, uMix), uKind);`,
    });
    this.pool = new THREE.Mesh(kit.own(sheet(36, 72, (u, v, o) => o.set(1.19 * u * Math.sin(v * TAU), 0, 1.19 * u * Math.cos(v * TAU)))), this.liquid);
    const shell = kit.pbr({ color: '#d9a679', roughness: 0.5, side: THREE.DoubleSide }), yolk = kit.pbr({ color: '#f2a01c', roughness: 0.12, reflect: 0.7, glow: '#3a1c00' });
    this.eggs = [0, 1].map(() => kit.turned(EGG, shell, 32));
    this.yolks = [0, 1].map(() => new THREE.Mesh(kit.own(new THREE.SphereGeometry(0.27, 32, 20).scale(1, 0.62, 1)), yolk));
    // Each half has a jagged edge where it broke.
    const half = (up: boolean) => {
      const m = kit.turned(up ? EGG.slice(3) : EGG.slice(0, 5), shell, 32), at = m.geometry.attributes.position;
      const edge = up ? EGG[3][1] : EGG[4][1];
      for (let i = 0; i < at.count; i++) if (Math.abs(at.getY(i) - edge) < 1e-4) at.setY(i, edge + 0.05 * Math.sin(Math.atan2(at.getX(i), at.getZ(i)) * 7) * Math.cos(i * 3.1));
      return m;
    };
    this.shells = [0, 1].map(() => [half(false), half(true)]);
    this.group.add(this.bowl, this.pool, this.well, ...this.eggs, ...this.yolks, ...this.shells.flat());
    solid(this.group);
    this.pool.castShadow = false;
  }
  show(v: MealView) {
    const { s, phase, time } = v, flour = phase === 'egg', n = flour ? 1 : 2, cream = phase === 'cream';
    this.turn += Math.min(0.1, Math.max(0, time - this.last)) * 7 * s.pulse;
    this.last = time;
    const cracking = phase === 'egg' || phase === 'eggs', mixing = phase === 'whisk' ? v.at('whisk') : 0;
    this.uniforms.uKind.value = cream ? 1 : 0;
    this.uniforms.uMix.value = cream ? 0.15 + 0.85 * v.at('cream') : mixing;
    this.uniforms.uTurn.value = this.turn;
    this.bowl.visible = !flour;
    this.well.visible = flour;
    place(this.bowl, 0, BOARD, 0);
    place(this.well, 0, BOARD, 0);
    const inside = cracking ? v.at(phase) : 1, level = BOARD + 0.24 + 0.16 * inside + (cream ? 0.06 : 0);
    this.pool.visible = !flour && inside > 0.02;
    this.pool.position.y = level;
    // The bowl widens upwards, so the pool grows as it fills.
    this.pool.scale.setScalar(0.7 + (level - BOARD - 0.24) * 1.35);
    for (let i = 0; i < 2; i++) {
      const x = flour ? 0 : i ? -0.34 : 0.36, z = flour ? 0 : i ? -0.12 : 0.14, broken = !cracking || i < s.count, now = cracking && i === s.count - 1 ? s.pulse : 0;
      this.eggs[i].visible = cracking && i < n && !broken;
      // Taken up, it rises in an arc to hang over the middle and lies across, ready to be broken.
      const seat = EGG_SEATS[flour ? 'egg' : 'eggs'][i] ?? EGG_SEATS.egg[0], up = i === s.count ? smoothstep(0, 1, s.hover) : 0;
      place(this.eggs[i], seat.x + (x - seat.x) * up, BOARD + 0.28 + (HANG - 0.28) * up + 0.35 * Math.sin(Math.PI * up) + (s.hover === 1 ? 0.03 * Math.sin(time * 4) : 0), seat.z + (z - seat.z) * up)
        .rotation.set((Math.PI / 2 - 0.1) * (1 - up), 0, (0.5 + i) * (1 - up) + Math.PI / 2 * up);
      const y = this.yolks[i], ragged = 1 - smoothstep(0.02, 0.3, mixing);
      // It slips out as the shell opens, then falls faster and faster.
      const drop = now ? (HANG - 0.3) * (1 - clamp01((0.85 - now) / 0.5) ** 2) : 0;
      y.visible = i < n && broken && !cream && ragged > 0.02;
      place(y, x, (flour ? BOARD + 0.24 : level + 0.02) + drop, z).scale.set(1 + 0.5 * (1 - ragged), Math.max(0.02, ragged), 1 + 0.5 * (1 - ragged));
      this.shells[i].forEach((m, k) => {
        m.visible = now > 0.04;
        // The halves part along the crack, tip over and are taken away.
        const gap = smoothstep(0, 0.6, 1 - now), side = k ? -1 : 1;
        place(m, x + side * gap * 0.42, BOARD + HANG + gap * 0.16, z).rotation.set(0, 0, Math.PI / 2 - side * gap * 1.1);
        m.scale.setScalar(smoothstep(0, 0.22, now));
      });
    }
  }
}

/** How far up the dough the tip of the knife has come, from the near side to the far one. */
export const knifeAt = (pulse: number) => 1.6 - 3.2 * smoothstep(0.08, 0.72, 1 - pulse);
/** Half the width of a cut in the dough, and the texels across the dough its cuts are kept in. */
const CUT = 0.0225, CUTS = 2048, ACROSS = 1.7;

/** A lump of dough under the pin; the knife then leaves its lines in it. */
export class Dough implements Meal {
  readonly group = new THREE.Group();
  /** Cuts run straight down the dough, so one row of texels holds them, finer than a picture from above could. */
  private readonly row = new Uint8Array(CUTS);
  private readonly cuts: THREE.DataTexture;
  private drawn: { list: readonly Stroke[]; many: number } = { list: NO_STROKES, many: 0 };
  private readonly mesh: THREE.Mesh;
  private readonly uniforms;
  constructor(kit: MealKit) {
    this.cuts = kit.own(new THREE.DataTexture(this.row, CUTS, 1, THREE.RedFormat));
    this.cuts.minFilter = this.cuts.magFilter = THREE.LinearFilter;
    this.cuts.needsUpdate = true;
    this.uniforms = { uCuts: { value: this.cuts }, uFlat: { value: 0 }, uKnife: { value: new THREE.Vector2() } };
    const skin = foodSkin(kit, 'dough', { reflect: 0.25 }, {
      uniforms: this.uniforms,
      vertexHead: MORPH + 'uniform float uFlat;\n', bend: 'uFlat', vertex: 'transformed = mix(position, soft, uFlat);\n  vAt = transformed;',
      head: `uniform sampler2D uCuts;
uniform vec2 uKnife;
// Lines the knife has left. The newest one only reaches as far as the knife has come.
float lineAt(vec2 p) { return texture2D(uCuts, vec2(p.x / ${(ACROSS * 2).toFixed(1)} + 0.5, 0.5)).r * (1.0 - step(abs(p.x - uKnife.x), 0.03) * step(p.y, uKnife.y)); }
`,
      relief: 'return 0.005 * grainAt(p.xz * 0.16).x - 0.05 * smoothstep(0.35, 0.8, lineAt(p.xz));',
      color: `
  vec2 g = grainAt(vIn.xz * 0.2);
  food = mix(vec3(0.52, 0.41, 0.24), vec3(0.6, 0.5, 0.33), smoothstep(0.1, 0.6, vIn.y * 2.0)) * (0.94 + 0.12 * g.x);
  // Flour still lies on it here and there.
  food = mix(food, vec3(0.62, 0.55, 0.42), smoothstep(0.45, 0.8, g.y) * 0.35);
  float line = smoothstep(0.35, 0.85, lineAt(vIn.xz));
  food = mix(food, vec3(0.27, 0.17, 0.075), line * 0.9);
  wet = 0.58;`,
    });
    const at = (r: number, h: number, wave: number) => (u: number, v: number, o: THREE.Vector3) => {
      const a = v * TAU, p = Math.PI * u, full = 1 + wave * (smoothFbm2D(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + 5, 641, 2) - 0.5);
      // Flat, it keeps a full round edge and a level top.
      const side = Math.sin(p) ** (0.55 + 0.45 * smoothstep(0.2, 0.4, h)), up = Math.sign(Math.cos(p)) * Math.abs(Math.cos(p)) ** (h < 0.2 ? 0.35 : 0.9);
      o.set(r * full * side * Math.sin(a), h + h * up, r * full * side * Math.cos(a));
    };
    const geo = sheet(72, 96, at(0.78, 0.4, 0.05)), flat = sheet(72, 96, at(1.52, 0.055, 0.1));
    this.mesh = solid(new THREE.Mesh(kit.own(morph(geo, flat)), skin));
    this.group.add(place(this.mesh, 0, BOARD + 0.005, 0));
  }
  show(v: MealView) {
    this.uniforms.uFlat.value = v.phase === 'roll' ? v.at('roll') : 1;
    const list = v.s.strokes.noodle ?? NO_STROKES, last = list.at(-1), { drawn } = this;
    if (drawn.list !== list || drawn.many !== list.length) {
      this.drawn = { list, many: list.length };
      for (let i = 0; i < CUTS; i++) {
        const x = ((i + 0.5) / CUTS * 2 - 1) * ACROSS;
        this.row[i] = 255 * list.reduce((most, { a }) => Math.max(most, 1 - smoothstep(0, CUT, Math.abs(x - a.x))), 0);
      }
      this.cuts.needsUpdate = true;
    }
    this.uniforms.uKnife.value.set(last?.a.x ?? 9, last && v.s.pulse ? knifeAt(v.s.pulse) : -9);
    // It gives a little under the pin.
    const give = v.phase === 'roll' ? v.s.pulse : 0;
    this.mesh.scale.set(1 + 0.03 * give, 1 - 0.1 * give, 1 - 0.02 * give);
  }
}

/** Tomatoes in a stone mortar, crushed to a sauce. */
export class Mortar implements Meal {
  readonly group = new THREE.Group();
  private readonly chunks: Scatter;
  private readonly sauce: THREE.Mesh;
  constructor(kit: MealKit, produce: Produces) {
    const stone = kit.pbr({ color: '#8d8880', roughness: 0.78, reflect: 0.2, bumpMap: kit.grain, bumpScale: 0.4 });
    this.group.add(place(kit.turned([[0, 0], [0.8, 0], [0.86, 0.06], [0.82, 0.14], [1.16, 0.36], [1.34, 0.66], [1.34, 0.74], [1.26, 0.78], [1.18, 0.72], [1.02, 0.42], [0.7, 0.22], [0, 0.16]], stone, 64), 0, BOARD, 0));
    this.sauce = new THREE.Mesh(kit.own(new THREE.CircleGeometry(1.08, 72).rotateX(-Math.PI / 2)), sauceSkin(kit));
    this.group.add(place(this.sauce, 0, BOARD + 0.5, 0));
    // Quarters of tomato, skin and flesh.
    const quarter = cut(cut([whole('tomato')], { a: { x: 0, z: -1 }, b: { x: 0, z: 1 } }), { a: { x: -1, z: 0 }, b: { x: 1, z: 0 } })[0];
    const c = middleOf(quarter);
    this.chunks = new Scatter(kit, solidGeometry('tomato', quarter).translate(-c.x, -c.y, -c.z), produce.skin('tomato'), 14);
    this.group.add(this.chunks.mesh);
    solid(this.group);
  }
  show(v: MealView) {
    const soft = v.at('crush');
    this.chunks.clear();
    for (let i = 0; i < 14; i++) {
      const left = clamp01(1.25 - soft * (1.1 + (i % 4) * 0.12));
      if (left < 0.05) continue;
      const a = i * 2.4, r = 0.24 + 0.62 * Math.sqrt(i / 14);
      this.chunks.put(Math.sin(a) * r, BOARD + 0.5 + 0.12 * left, Math.cos(a) * r, [0.85 * left ** 0.4, 0.85 * left, 0.85 * left ** 0.4], i * 1.7, i * 2.1, i);
    }
    this.sauce.scale.setScalar(0.72 + 0.28 * soft);
    this.sauce.position.y = BOARD + 0.36 + 0.13 * soft;
  }
}
export const SAUCE = `
vec3 sauceAt(vec2 p, out float shine) {
  vec2 g = grainAt(p * 0.3), h = grainAt(p * 0.85 + 0.37);
  // Crushed tomato: deep red with softer, lighter pulp, and a little oil on it.
  vec3 c = mix(vec3(0.29, 0.013, 0.004), vec3(0.45, 0.045, 0.011), smoothstep(0.25, 0.75, h.y * 0.6 + g.x * 0.4));
  shine = 0.24 + 0.16 * h.x;
  return mix(c, vec3(0.5, 0.1, 0.016), smoothstep(0.62, 0.9, g.y) * 0.5);
}
`;
function sauceSkin(kit: MealKit) {
  return foodSkin(kit, 'sauce', { reflect: 0.55 }, { head: SAUCE, relief: 'return 0.03 * grainAt(p.xz * 0.85 + 0.37).y + 0.012 * grainAt(p.xz * 1.1).x;', color: 'food = sauceAt(vAt.xz, wet);' });
}

