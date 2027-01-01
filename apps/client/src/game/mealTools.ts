/** The tools of the feast dishes, each shown while it is in the hand. */
import * as THREE from 'three';
import { mixInto, rampInto, rgb, smoothFbm2D, smoothTexture, smoothstep } from './kitchenScene';
import { BOARD, place, solid, type MealKit, type MealView } from './mealKit';
import { knifeAt } from './mealPrep';
import { CHOPS, GRATER, WORN, lengthwise, type Step } from './restaurantGame';

type Tool = 'pin' | 'whisk' | 'pestle' | 'knife' | 'grater' | 'spatula' | 'turner' | 'bag' | 'spoon' | 'butter';
const TOOL: Partial<Record<Step, Tool>> = {
  roll: 'pin', whisk: 'whisk', cream: 'whisk', crush: 'pestle', grate: 'grater', spread: 'spoon', mix: 'spoon',
  ice: 'spatula', fold: 'turner', pipe: 'bag', noodle: 'knife', slice: 'knife',
};
/** Height a tool works at. */
const WORK: Partial<Record<Step, number>> = {
  whisk: 0.62, cream: 0.68, crush: 0.62, spread: 0.36, mix: 0.6, ice: 1.22, fold: 0.42, pipe: 1.3,
};

export class MealTools {
  readonly group = new THREE.Group();
  private readonly tools: Record<Exclude<Tool, 'butter'>, THREE.Object3D>;
  private readonly jug: THREE.Object3D;
  private readonly basin = new THREE.Group();
  private readonly pourSkin: THREE.MeshStandardMaterial;
  private readonly stream: THREE.Mesh;
  private readonly cheese: THREE.Mesh;
  private readonly guide: THREE.Line;
  /** Where the noodle knife will cut. */
  private readonly aim: THREE.Mesh;

  constructor(kit: MealKit, basin: THREE.Object3D) {
    const tones = ['#8a552c', '#a0673a', '#b17a48', '#c08c58'].map(rgb);
    const grain = kit.own(smoothTexture(64, 256, (x, y, o) => {
      const u = x / 64 * 6, v = y / 256 * 3, warp = smoothFbm2D(u, v * 0.5, 601, 2, 6) * 2.5;
      rampInto(o, tones, (0.5 + 0.5 * Math.sin(u * 2.1 + warp * 3)) * 1.8 + smoothFbm2D(u, v * 4, 602, 3, 6) * 1.2);
    }));
    grain.wrapS = THREE.RepeatWrapping;
    const wood = kit.pbr({ map: grain, roughness: 0.58 });
    const steel = kit.pbr({ color: '#c6ccd4', metalness: 0.62, roughness: 0.28, reflect: 0.8 });
    const iron = kit.pbr({ color: '#5b5862', metalness: 0.55, roughness: 0.42, reflect: 0.7 });
    const brass = kit.pbr({ color: '#dba348', metalness: 0.7, roughness: 0.3, reflect: 0.85 });
    const rod = (long: number, r: number, r2 = r, material: THREE.Material = wood) => new THREE.Mesh(kit.own(new THREE.CylinderGeometry(r2, r, long, 18)), material);

    const pin = new THREE.Group();
    const barrel = kit.turned([[0, -1.32], [0.15, -1.32], [0.19, -1.27], [0.2, -1.1], [0.2, 1.1], [0.19, 1.27], [0.15, 1.32], [0, 1.32]], wood, 28);
    const grips = [-1, 1].map((k) => {
      const g = kit.turned([[0, 0], [0.055, 0], [0.06, 0.1], [0.085, 0.22], [0.09, 0.34], [0.05, 0.45], [0, 0.46]], wood, 18);
      place(g, 0, k * 1.32, 0).rotation.x = k < 0 ? Math.PI : 0;
      return g;
    });
    const roll = new THREE.Group().add(barrel, ...grips);
    roll.rotation.z = Math.PI / 2;
    pin.add(roll);

    const whisk = new THREE.Group();
    const wire = kit.pbr({ color: '#c99a5c', roughness: 0.5 });
    for (let i = 0; i < 5; i++) {
      const loop = new THREE.CatmullRomCurve3([[0.03, 0.62], [0.13, 0.42], [0.2, 0.2], [0.14, 0.04], [0, 0], [-0.14, 0.04], [-0.2, 0.2], [-0.13, 0.42], [-0.03, 0.62]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
      const m = new THREE.Mesh(kit.own(new THREE.TubeGeometry(loop, 40, 0.013, 6)), wire);
      m.rotation.y = i * Math.PI / 5;
      whisk.add(m);
    }
    whisk.add(place(kit.turned([[0, 0], [0.06, 0], [0.065, 0.12], [0.055, 0.5], [0.07, 0.9], [0.04, 1], [0, 1.01]], wood, 18), 0, 0.56, 0),
      place(rod(0.09, 0.068, 0.068, brass), 0, 0.62, 0));

    const pestle = kit.turned([[0, 0], [0.12, 0.01], [0.21, 0.07], [0.22, 0.17], [0.13, 0.32], [0.09, 0.6], [0.11, 1], [0.13, 1.12], [0.08, 1.2], [0, 1.21]], wood, 28);

    // The cook's knife: it stands on its edge along z.
    const knife = new THREE.Group();
    const side = new THREE.Shape();
    side.moveTo(-0.62, 0.02);
    side.quadraticCurveTo(-0.3, -0.005, 0.5, 0);
    side.lineTo(0.52, 0.25);
    side.lineTo(-0.2, 0.25);
    side.quadraticCurveTo(-0.5, 0.21, -0.62, 0.02);
    const blade = new THREE.Mesh(kit.own(new THREE.ExtrudeGeometry(side, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 16 }).translate(0, 0, -0.007).rotateY(-Math.PI / 2)), steel);
    const grip = kit.turned([[0, 0], [0.06, 0], [0.068, 0.06], [0.06, 0.26], [0.075, 0.5], [0.05, 0.57], [0, 0.58]], kit.pbr({ color: '#3a2622', roughness: 0.4, reflect: 0.5 }), 18);
    grip.scale.x = 0.62;
    grip.rotation.x = Math.PI / 2;
    knife.add(blade, place(grip, 0, 0.17, 0.56), place(new THREE.Mesh(kit.own(new THREE.BoxGeometry(0.05, 0.16, 0.07)), brass), 0, 0.165, 0.54));

    // A bent iron grater on a wooden handle, and the wheel end of cheese that is rubbed on it.
    const grater = new THREE.Group();
    const holes = kit.own(smoothTexture(256, 384, (px, py, o) => {
      const row = Math.floor(py / 32), cx = ((px + (row % 2) * 16) % 32) - 16, cy = (py % 32) - 16;
      const d = Math.hypot(cx, cy * 1.35);
      mixInto(o, rgb('#aeb2b8'), rgb('#d9dce0'), smoothFbm2D(px / 40, py / 60, 611, 3));
      mixInto(o, [o.r, o.g, o.b], rgb('#f3f4f4'), (1 - smoothstep(1, 3, Math.abs(d - 9))) * (cy > 0 ? 0.8 : 0.1));
      mixInto(o, [o.r, o.g, o.b], rgb('#2c2a30'), 1 - smoothstep(6.5, 8.5, d));
    }));
    const face = new THREE.PlaneGeometry(0.72, 1.12, 14, 1).rotateX(-Math.PI / 2), at = face.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, 0.12 * (1 - (at.getX(i) / 0.36) ** 2));
    face.computeVertexNormals();
    grater.add(new THREE.Mesh(kit.own(face), kit.pbr({ map: holes, metalness: 0.45, roughness: 0.36, reflect: 0.7, side: THREE.DoubleSide })));
    for (const k of [-1, 1]) {
      const rail = rod(1.16, 0.026, 0.026, iron);
      rail.rotation.x = Math.PI / 2;
      grater.add(place(rail, k * 0.37, 0, 0));
    }
    const hold = kit.turned([[0, 0], [0.05, 0], [0.07, 0.12], [0.065, 0.4], [0.03, 0.5], [0, 0.5]], wood, 18);
    hold.rotation.x = Math.PI / 2;
    grater.add(place(hold, 0, 0.02, 0.56));
    const wedge = new THREE.Shape();
    wedge.moveTo(-0.26, -0.16);
    wedge.lineTo(0.26, -0.2);
    wedge.quadraticCurveTo(0.33, 0, 0.26, 0.2);
    wedge.lineTo(-0.26, 0.16);
    this.cheese = new THREE.Mesh(kit.own(new THREE.ExtrudeGeometry(wedge, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 4, curveSegments: 12 }).rotateX(-Math.PI / 2)), kit.pbr({ color: '#dfb453', roughness: 0.42, glow: '#2a1a04' }));
    grater.add(this.cheese);

    const paddle = (w: number, long: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w * 0.5, 0);
      s.quadraticCurveTo(-w * 1.02, long * 0.1, -w, long * 0.5);
      s.quadraticCurveTo(-w * 0.9, long * 0.95, -0.05, long * 1.08);
      s.lineTo(0.05, long * 1.08);
      s.quadraticCurveTo(w * 0.9, long * 0.95, w, long * 0.5);
      s.quadraticCurveTo(w * 1.02, long * 0.1, w * 0.5, 0);
      const g = new THREE.Group();
      const blade = new THREE.Mesh(kit.own(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 14 }).rotateX(Math.PI / 2)), kit.pbr({ color: '#b98149', roughness: 0.52 }));
      const stick = rod(1.1, 0.05, 0.062);
      stick.rotation.x = Math.PI / 2 - 0.42;
      g.add(blade, place(stick, 0, 0.22, long * 1.05 + 0.48));
      return g;
    };
    const spatula = paddle(0.17, 0.56), turner = paddle(0.36, 0.6);

    const bag = new THREE.Group();
    const cloth = kit.own(smoothTexture(256, 128, (px, py, o) => {
      const fold = 0.5 + 0.5 * Math.sin(px / 256 * Math.PI * 2 * 9 + smoothFbm2D(px / 32, py / 40, 621, 2, 8) * 3);
      mixInto(o, rgb('#c9b58d'), rgb('#ece0c2'), fold * 0.8 + 0.2 * smoothFbm2D(px / 8, py / 8, 622, 2, 32));
    }));
    cloth.wrapS = THREE.RepeatWrapping;
    bag.add(kit.turned([[0.035, 0], [0.05, 0.02], [0.09, 0.24], [0.1, 0.26]], steel, 20),
      kit.turned([[0.09, 0.22], [0.2, 0.42], [0.34, 0.72], [0.36, 0.92], [0.26, 1.1], [0.1, 1.2], [0.13, 1.32], [0.2, 1.42], [0.12, 1.4], [0, 1.3]], kit.pbr({ map: cloth, roughness: 0.82, side: THREE.DoubleSide }), 36),
      place(kit.ring(0.115, 0.03, kit.pbr({ color: '#a0522d', roughness: 0.7 })), 0, 1.2, 0));
    bag.children[2].rotation.x = Math.PI / 2;

    const spoon = kit.spoon();
    this.tools = { pin, whisk, pestle, knife, grater, spatula, turner, bag, spoon };
    this.group.add(...Object.values(this.tools));
    this.jug = kit.jug();
    this.pourSkin = kit.pbr({ color: '#e8b43c', roughness: 0.2, reflect: 0.5 });
    this.basin.add(basin, place(new THREE.Mesh(kit.own(new THREE.CircleGeometry(1.02, 48).rotateX(-Math.PI / 2)), this.pourSkin), 0, 0.42, 0));
    this.basin.scale.setScalar(0.62);
    this.stream = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.05, 0.075, 1, 14)), this.pourSkin);
    this.group.add(this.jug, this.basin, this.stream);
    solid(this.group);
    this.stream.castShadow = false;
    this.guide = new THREE.Line(kit.own(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])), kit.own(new THREE.LineBasicMaterial({ color: '#fff9a6', depthTest: false, transparent: true })));
    this.guide.frustumCulled = false;
    this.guide.renderOrder = 12;
    this.group.add(this.guide);
    this.aim = new THREE.Mesh(kit.own(new THREE.PlaneGeometry(0.026, 1).rotateX(-Math.PI / 2)), kit.own(new THREE.MeshBasicMaterial({ color: '#d8432a', transparent: true, opacity: 0.85, depthTest: false })));
    this.aim.renderOrder = 12;
    this.group.add(this.aim);
    grater.scale.setScalar(GRATER.size);
  }

  show({ s, phase, x, z, ground }: MealView) {
    const tool = phase === 'served' ? undefined : phase in CHOPS ? 'knife' : TOOL[phase];
    for (const [name, o] of Object.entries(this.tools)) o.visible = name === tool;
    const busy = Math.sin(Math.PI * s.pulse), y = BOARD + (phase === 'served' ? 0 : WORK[phase] ?? 0.4);
    const { tools } = this;
    if (tool === 'pin') {
      place(tools.pin, 0, BOARD + 0.3 + 0.32 * (1 - Math.min(1, s.count / s.target)), z);
      tools.pin.children[0].rotation.x = z / 0.2;
    } else if (tool === 'whisk') {
      // Held like the spoon: it goes where the hand goes, as far as the bowl lets it, and never turns by itself.
      const k = Math.min(1, 0.82 / (Math.hypot(x, z) || 1));
      place(tools.whisk, x * k, y - 0.18, z * k).rotation.set(0.5, 0, -0.38);
    } else if (tool === 'pestle') {
      place(tools.pestle, x * 0.6, y + 0.42 - 0.5 * busy, z * 0.6).rotation.set(0.14, 0, -0.16);
    } else if (phase === 'noodle') {
      // It always stands straight. At rest it lies below the dough with its tip at the near edge; a press pushes it up to the far one.
      const at = lengthwise(s.pulse ? s.strokes.noodle!.at(-1)!.a.x : x).a.x, back = s.pulse ? smoothstep(0.74, 1, 1 - s.pulse) : 1;
      const down = s.pulse ? smoothstep(0, 0.08, 1 - s.pulse) * (1 - smoothstep(0, 0.4, back)) : 0;
      place(tools.knife, at, BOARD + 0.42 - 0.38 * down, (s.pulse ? knifeAt(s.pulse) : 1.6) * (1 - back) + 1.7 * back + 0.62).rotation.set(0, 0, 0);
    } else if (tool === 'knife') {
      const q = s.guide, turn = q ? Math.atan2(q.a.x - x, q.a.z - z) : 0;
      const yaw = turn > Math.PI / 2 ? turn - Math.PI : turn < -Math.PI / 2 ? turn + Math.PI : turn;
      place(tools.knife, x, BOARD + (phase === 'slice' ? 0.95 - 0.86 * busy : 1.4 - 1.31 * busy), z).rotation.set(0.1 * (1 - busy), yaw, 0, 'YXZ');
    } else if (tool === 'grater') {
      // It goes with the pointer and stands still while the cheese is rubbed. The cheese wears down to a handy piece and no further.
      place(tools.grater, s.grater.x, GRATER.y, s.grater.z).rotation.set(0.3, 0, 0);
      const left = 1 - 0.5 * (1 - (1 - Math.min(1, s.count / WORN)) ** 2);
      place(this.cheese, s.cheese.x, 0.15, s.cheese.z).scale.set(0.7 + 0.3 * left, left, 0.7 + 0.3 * left);
    } else if (tool === 'spatula' || tool === 'turner') {
      const o = tools[tool];
      place(o, x, y, z).rotation.set(tool === 'turner' ? 0.12 : 0.06, 0.25, 0);
    } else if (tool === 'bag') {
      place(tools.bag, x, y + 0.14 - 0.08 * busy, z).rotation.set(0.12, 0, -0.14);
      tools.bag.scale.set(1 - 0.09 * busy, 1, 1 - 0.09 * busy);
    } else if (tool === 'spoon') {
      place(tools.spoon, x, y - 0.3, z).rotation.set(0.5, 0, -0.38);
    }
    this.pour(s, phase, ground);
    this.aim.visible = phase === 'noodle' && !s.pulse;
    if (this.aim.visible) {
      const at = lengthwise(x).a.x, half = Math.sqrt(Math.max(0, 1.55 ** 2 - at ** 2)) + 0.14;
      place(this.aim, at, BOARD + 0.13, 0).scale.z = half * 2;
    }
    this.guide.visible = !!s.guide && s.slicingMeal && phase !== 'noodle';
    if (this.guide.visible) {
      const at = this.guide.geometry.attributes.position, { a, b } = s.guide!;
      at.setXYZ(0, a.x, 0.82, a.z);
      at.setXYZ(1, b.x, 0.82, b.z);
      at.needsUpdate = true;
    }
  }

  /** The jug, or the bowl, is carried over the dish and tips further the nearer it comes, as the jug does for the bread. */
  private pour(s: MealView['s'], phase: MealView['phase'], ground: number) {
    const tipping = phase !== 'served' && s.tipping, milk = phase === 'milk';
    this.jug.visible = tipping && milk;
    this.basin.visible = tipping && !milk;
    this.stream.visible = false;
    if (!tipping) return;
    this.pourSkin.color.set(milk ? '#fff6e0' : phase === 'pan' ? '#eaa92c' : '#edcb7c');
    // Height it turns about, how far out and how high its lip is, and how far it backs off so the stream falls in the middle.
    const o = milk ? this.jug : this.basin, [up, reach, tall, back] = milk ? [0.65, 0.54, 1.3, 0.73] : [0.3, 0.83, 0.477, 0.4];
    const angle = s.tilt * 1.29, sin = Math.sin(angle), cos = Math.cos(angle), lift = s.drag?.lift ?? 0;
    const x = (s.drag ? s.drag.x - back * s.tilt : -2.4) - up * sin, y = ground + up + lift * 1.23 - up * cos;
    place(o, x, y, 0).rotation.z = -angle;
    // What is left in the bowl sinks as it empties.
    if (!milk) place(this.basin.children[1], 0, 0.42 - 0.26 * s.milk, 0).scale.setScalar(1 - 0.35 * s.milk);
    if (!s.drag || s.tilt <= 0.55) return;
    const lip = y + tall * cos - reach * sin, foot = BOARD + 0.07;
    this.stream.visible = lip > foot;
    this.stream.scale.set(1, lip - foot, 1);
    place(this.stream, x + reach * cos + tall * sin, (lip + foot) / 2, 0);
  }
}
