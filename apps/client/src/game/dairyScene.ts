/**
 * The dairy bench in 3D (docs/35 §10-12), built like the fields: a real room of plain shapes under hand-drawn pixel skins, with
 * the pot, the jars, the spoon and what is made as shapes. Only the fire, the knife, the salt scoop and what hangs on the wall
 * are flat pictures. What the milk turns into is smooth, in plain gradients: small dots and lumps look unpleasant on food.
 * It keeps no rules: every frame is drawn from the `dairyGame` state. The stove's top is y = 0 with the pot in the middle;
 * one unit is about the pot's radius.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { RanchCraftId } from '@moratorium/shared';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_HEAT, DAIRY_JUG, DAIRY_JUG_FULL, DAIRY_LINE_SLACK, DAIRY_RENNET_MS, DAIRY_SALT_MS, atPourLine, curdReady, curdSet, dairyView, inGoldenRange, jugPose, milkFlow, type DairyState,
} from './dairyGame';
import { hash2, pixelTexture } from './fieldTiles';
import { KitchenScene, SHOTS, dots, mottled, clamp01 } from './kitchenScene';

/** What the player can pick up. */
export type DairyThing = 'jug' | 'rennet' | 'salt';

const MILK_Y = 1.18;
const MILK_R = 0.985;
const LEVEL_EMPTY = 0.42;
const HOME: Record<DairyThing, THREE.Vector3> = {
  jug: new THREE.Vector3(DAIRY_JUG.home.x, 0, 0.2), rennet: new THREE.Vector3(1.6, 0, 1.1), salt: new THREE.Vector3(2.55, 0, 0.45),
};
const THING_HEIGHT: Record<DairyThing, number> = { jug: 1.5, rennet: 0.9, salt: 0.75 };
/** How far from a thing's middle a press still counts, in screen pixels. */
const TOUCH_PX = 74;

/** The pot's inside: height, radius. */
const POT_INSIDE = [[0.3, 0.3], [0.42, 0.8], [0.7, 0.96], [1, 1], [1.4, 1]] as const;
/** Fresh milk is pure white; it turns ivory as it sets (from the user's photos of fresh cheese and butter). */
const FRESH = { uShade: '#d5d9de', uCream: '#f1f3f5', uLight: '#fbfcfd', uWhite: '#ffffff' } as const;
const SET = { uShade: '#d9bd84', uCream: '#f1e1b9', uLight: '#faf1d9', uWhite: '#fffdf5' } as const;
/** Dots across the picture of the cuts. */
const CUT_DOTS = 384;
const potRadius = (y: number) => {
  const i = Math.max(1, POT_INSIDE.findIndex(([h]) => h >= y));
  const [[h0, r0], [h1, r1]] = [POT_INSIDE[i - 1], POT_INSIDE[i]];
  return r0 + (r1 - r0) * clamp01((y - h0) / (h1 - h0));
};
const ramp = (v: number, from: number, to: number) => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const MILK_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
/** Opaque and drawn in dots like the fields' water: a few tones of cream and crests. The set curd is plain, with a whey line where it was cut. */
const MILK_FRAGMENT = /* glsl */ `
  uniform float uTime, uSwirl, uGold, uSet, uWhey, uButter, uStirring, uRing;
  uniform sampler2D uCuts;
  uniform vec2 uSpoon;
  uniform vec3 uShade, uCream, uLight, uWhite, uWheyLight, uWheyDark, uAmber;
  varying vec2 vP;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 q = (floor(vP * 46.0) + 0.5) / 46.0;
    float r = length(q);
    float still = 1.0 - uSet;
    // The milk turns as one; the arms of the whirl bend with the distance from the middle.
    float turn = -uSwirl;
    vec2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    float a = noise(m * 3.1 + uTime * vec2(0.16, 0.11) * still);
    float b = noise(m * vec2(4.6, 6.4) - uTime * vec2(0.1, 0.17) * still);
    float wave = a * 0.62 + b * 0.38;
    float tone = floor(smoothstep(0.2, 0.78, wave) * 4.0) / 4.0;
    vec3 col = mix(uCream, uLight, tone);
    col = mix(col, uWhite, step(0.99, tone) * 0.8);
    col = mix(col, uAmber, uGold * (0.05 + 0.06 * tone));
    float crest = step(abs(a - b), 0.022) * step(0.4, wave) * still;
    col = mix(col, uWhite, crest * 0.85);
    // Arms of the whirl.
    float arm = sin(atan(m.y, m.x) * 2.0 + r * 8.5 + (a - 0.5) * 1.6);
    float whirl = uStirring * smoothstep(0.1, 0.35, r);
    col = mix(col, uWhite, step(0.8, arm) * whirl * 0.9);
    col = mix(col, uShade, step(arm, -0.84) * whirl * 0.55);
    // Set curd: one soft gradient. A cut is a plain dark line with a clear film of whey beside it.
    vec3 curd = mix(uWhite, uCream, smoothstep(0.0, 1.15, length(vP - vec2(-0.25, -0.3))) * 0.75);
    vec2 lines = texture2D(uCuts, vec2(vP.x * 0.5 + 0.5, 0.5 - vP.y * 0.5)).rg;
    curd = mix(curd, uWheyLight, lines.g * 0.42);
    curd = mix(curd, uWheyDark, lines.r);
    col = mix(col, curd, uSet);

    // Stirred: thin whey that turns, creamier as it goes on. What sets is the one mass in the middle.
    vec3 soup = mix(uWheyLight, uLight, 0.35 + 0.35 * smoothstep(0.2, 0.8, wave) + 0.25 * uButter);
    soup = mix(soup, uWhite, smoothstep(0.55, 1.0, arm) * whirl * 0.5);
    col = mix(col, soup, uWhey);

    // Ripple round the spoon, and the shade and foam along the wall.
    float ring = abs(length(q - uSpoon) - 0.17 - 0.03 * sin(uTime * 7.0));
    col = mix(col, uWhite, step(ring, 0.018) * uRing * 0.9);
    col = mix(col, uShade, step(0.955 + (noise(q * 9.0 + uTime * 0.3) - 0.5) * 0.05, r) * 0.6);
    col *= 1.0 - 0.1 * step(q.y, -0.55 - 0.25 * noise(q * 5.0));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export class DairyScene extends KitchenScene {
  private readonly results: Record<RanchCraftId, THREE.Group>;
  private readonly things: Record<DairyThing, THREE.Object3D>;
  private readonly milk: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
  private readonly mass: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly stream: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private readonly line: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private readonly grains: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly gauge: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; mesh: THREE.Mesh; drawn: string };
  private readonly spoon: THREE.Group;
  private readonly cuts: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; drawn: string };
  private level = LEVEL_EMPTY;
  private perfects = 0;
  private stirs = 0;

  constructor(host: HTMLElement) {
    super(host);
    this.buildPot();
    this.cuts = this.buildCuts();
    this.milk = this.buildMilk();
    this.spoon = this.buildSpoon();
    this.mass = this.buildMass();
    this.things = { jug: this.buildJug(), rennet: this.buildRennet(), salt: this.buildSalt() };
    for (const id of Object.keys(HOME) as DairyThing[]) {
      this.things[id].position.copy(HOME[id]);
      this.bench.add(this.things[id]);
    }
    this.stream = new THREE.Mesh(this.own(new THREE.CylinderGeometry(1, 0.8, 1, 8)), this.own(new THREE.MeshBasicMaterial()));
    const points = this.own(new THREE.BufferGeometry());
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(48 * 3), 3));
    this.grains = new THREE.Points(points, this.own(new THREE.PointsMaterial({ color: '#ffffff', size: 0.055 })));
    this.grains.frustumCulled = false;
    this.gauge = this.buildGauge();
    this.line = this.buildLine();
    this.bench.add(this.line, this.stream, this.grains, this.gauge.mesh);
    this.results = { artisan_cheese: this.buildCheese(), golden_butter: this.buildButter() };
    this.scene.add(...Object.values(this.results));
    this.solid(this.scene);
    this.line.castShadow = this.line.receiveShadow = this.mass.castShadow = this.mass.receiveShadow = this.milk.castShadow = this.stream.castShadow = this.gauge.mesh.castShadow = false;
  }

  private buildMilk() {
    const color = (c: string) => ({ value: new THREE.Color(c) });
    const milk = new THREE.Mesh(this.own(new THREE.CircleGeometry(1, 48)), this.own(new THREE.ShaderMaterial({
      vertexShader: MILK_VERTEX,
      fragmentShader: MILK_FRAGMENT,
      uniforms: {
        uTime: { value: 0 }, uSwirl: { value: 0 }, uGold: { value: 0 }, uSet: { value: 0 }, uWhey: { value: 0 }, uRing: { value: 0 },
        uButter: { value: 0 }, uStirring: { value: 0 }, uSpoon: { value: new THREE.Vector2() },
        uCuts: { value: this.cuts.texture },
        uShade: color(FRESH.uShade), uCream: color(FRESH.uCream), uLight: color(FRESH.uLight), uWhite: color(FRESH.uWhite),
        uWheyLight: color('#ecd68f'), uWheyDark: color('#c79a3e'), uAmber: color('#ffd27a'),
      },
    })));
    milk.rotation.x = -Math.PI / 2;
    this.bench.add(milk);
    return milk;
  }

  /** The line inside the pot to pour up to; as high as the slack it allows. */
  private buildLine() {
    const h = DAIRY_LINE_SLACK * 2 * (MILK_Y - LEVEL_EMPTY);
    const line = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.985, 0.985, h, 56, 1, true)), this.own(new THREE.MeshBasicMaterial({ side: THREE.BackSide })));
    line.position.y = MILK_Y;
    return line;
  }

  /** Stars spread out from a height above the stove. */
  /** The lines cut in the curd: red is the cut, green the film of whey beside it. */
  private buildCuts() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CUT_DOTS;
    return { ctx: canvas.getContext('2d')!, texture: this.own(new THREE.CanvasTexture(canvas)), drawn: '' };
  }

  private drawCuts(s: DairyState) {
    const last = s.cuts[s.cuts.length - 1];
    const seen = last ? clamp01((s.t - last.at) / 450) : 1;
    const key = `${s.cuts.length}|${seen}|${s.knife?.length ?? 0}`;
    if (this.cuts.drawn === key) return;
    this.cuts.drawn = key;
    const { ctx, texture } = this.cuts;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CUT_DOTS, CUT_DOTS);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = ctx.lineJoin = 'round';
    const line = (points: readonly number[], color: string, width: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = (width * CUT_DOTS) / 2;
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(((points[i] + 1) / 2) * CUT_DOTS, ((points[i + 1] + 1) / 2) * CUT_DOTS);
      ctx.stroke();
    };
    for (const c of s.cuts) {
      line(c.points, '#0f0', 0.13, c === last ? seen : 1);
      line(c.points, '#f00', 0.032, 1);
    }
    if (s.knife) line(s.knife, '#f00', 0.032, 1);
    texture.needsUpdate = true;
  }

  /** The one soft lump that gathers in the middle of the pot. */
  private buildMass() {
    const geo = new THREE.SphereGeometry(1, 48, 28);
    const at = geo.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i);
      p.multiplyScalar(1 + (Math.sin(Math.atan2(p.z, p.x) * 2 + 0.6) * 0.05 + Math.sin(Math.atan2(p.z, p.x) * 7) * 0.02) * (1 - p.y * p.y));
      at.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    const mass = this.smooth(geo, (v) => v.y * 1.6, '#e6cf9c', '#ffffff');
    this.bench.add(mass);
    return mass;
  }

  /** Rennet in a small green flask. */
  private buildRennet() {
    const flask = new THREE.Group();
    const glass = this.own(dots(36, 24, (x, y) => (y < 9 ? '#8fcf9b' : y === 9 ? '#d8f0b8' : mottled(['#2f7a4c', '#39895a', '#46996a'], 2, 71)(x, y))));
    flask.add(this.turned([[0, 0], [0.2, 0], [0.27, 0.08], [0.27, 0.24], [0.12, 0.44], [0.1, 0.62], [0.14, 0.66], [0.1, 0.68]], this.toonMaterial({ map: glass, glow: '#0c2414' }), 18));
    const cork = this.turned([[0, 0.62], [0.09, 0.62], [0.105, 0.78], [0, 0.78]], this.toonMaterial({ color: '#c08a52' }), 12);
    cork.name = 'cork';
    flask.add(cork, this.turned([[0.12, 0.46], [0.15, 0.48], [0.12, 0.52]], this.toonMaterial({ color: '#d9b04c' }), 14));
    return flask;
  }

  private buildSalt() {
    const crock = new THREE.Group();
    const clay = this.own(dots(48, 24, (x, y) => (y > 8 && y < 11 ? '#e9c79a' : mottled(['#a9512d', '#b85f37', '#c76d43'], 2, 81)(x, y))));
    crock.add(this.turned([[0, 0], [0.33, 0], [0.42, 0.12], [0.45, 0.3], [0.39, 0.46], [0.44, 0.54], [0.38, 0.54], [0.35, 0.44]], this.toonMaterial({ map: clay, side: THREE.DoubleSide }), 24));
    const heap = new THREE.Mesh(this.own(new THREE.SphereGeometry(0.37, 18, 10)), this.toonMaterial({ map: this.own(dots(48, 24, mottled(['#ffffff', '#f4f6fa', '#e3e8ef'], 1, 82))), glow: '#26282c' }));
    heap.scale.y = 0.5;
    heap.position.y = 0.46;
    crock.add(heap);
    return crock;
  }

  /** A crystal in a brass frame that shows how warm the milk is: gold marks the right warmth, five beads how it was kept (gold in it, red out of it). */
  private buildGauge() {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [30, 84];
    const texture = this.own(pixelTexture(canvas));
    const mesh = new THREE.Mesh(this.own(new THREE.PlaneGeometry(0.72, 2.016).translate(0, 1.008, 0)), this.own(new THREE.MeshBasicMaterial({ map: texture, transparent: true, alphaTest: 0.5 })));
    mesh.position.set(1.95, 0, -0.75);
    return { ctx: canvas.getContext('2d')!, texture, mesh, drawn: '' };
  }

  private drawGauge(s: DairyState | null) {
    const [top, bottom] = [12, 68];
    const rowOf = (c: number) => Math.round(bottom - ((c - DAIRY_HEAT.start) / (DAIRY_HEAT.max - DAIRY_HEAT.start)) * (bottom - top));
    const temp = s?.temp ?? DAIRY_HEAT.start;
    const marks = s?.marks ?? [];
    const level = Math.min(bottom - 2, rowOf(temp));
    const gold = inGoldenRange(temp);
    const key = `${level}|${marks.join()}|${gold}`;
    const g = this.gauge;
    if (g.drawn === key) return;
    g.drawn = key;
    const { ctx } = g;
    const box = (c: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    ctx.clearRect(0, 0, 30, 84);
    // Foot, frame and crown.
    box('#2b1a14', 5, 76, 20, 8);
    box('#8a5a1e', 6, 77, 18, 6);
    box('#e3b04b', 6, 77, 18, 2);
    box('#2b1a14', 8, 6, 14, 71);
    box('#b97f2c', 9, 7, 12, 69);
    box('#f3cf74', 9, 7, 2, 69);
    box('#2b1a14', 11, 0, 8, 7);
    box('#58b7e6', 12, 1, 6, 5);
    box('#d5f2ff', 13, 1, 2, 3);
    // Glass and what rises in it.
    box('#2b1a14', 11, top - 2, 8, bottom - top + 5);
    box('#24333f', 12, top - 1, 6, bottom - top + 3);
    const [dark, mid, light] = gold ? ['#d98a14', '#ffc13a', '#fff0a8'] : temp > DAIRY_HEAT.high ? ['#a3231a', '#e8472e', '#ff9a78'] : ['#2466a8', '#4a9fe0', '#b4e2ff'];
    box(mid, 12, level, 6, bottom + 2 - level);
    box(light, 13, level, 1, bottom + 2 - level);
    box(dark, 17, level, 1, bottom + 2 - level);
    box(light, 12, level, 6, 1);
    // The golden range.
    const [hi, lo] = [rowOf(DAIRY_HEAT.high), rowOf(DAIRY_HEAT.low)];
    for (const x of [4, 20]) {
      box('#2b1a14', x, hi - 1, 6, lo - hi + 3);
      box(gold ? '#fff0a8' : '#ffc93f', x + 1, hi, 4, lo - hi + 1);
    }
    // Beads on the left, filling from below.
    for (let i = 0; i < DAIRY_HEAT.marks; i++) {
      const y = 66 - i * 6;
      box('#2b1a14', 22, y, 6, 5);
      box(marks[i] === 'gold' ? '#ffc93f' : marks[i] === 'red' ? '#e8321f' : '#5d4a3d', 23, y + 1, 4, 3);
      if (marks[i]) box(marks[i] === 'gold' ? '#fff6c8' : '#ff9a86', 23, y + 1, 2, 1);
    }
    g.texture.needsUpdate = true;
  }

  /** Part of a low round of cheese with soft edges, and its two cut faces. */
  private wheelPart(from: number, turn: number) {
    const [r, h, round] = [1.22, 0.66, 0.12];
    const outline: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
    for (let i = 0; i <= 6; i++) outline.push(new THREE.Vector2(r - round + Math.sin((i / 6) * (Math.PI / 2)) * round, round - Math.cos((i / 6) * (Math.PI / 2)) * round));
    for (let i = 0; i <= 6; i++) outline.push(new THREE.Vector2(r - round + Math.cos((i / 6) * (Math.PI / 2)) * round, h - round + Math.sin((i / 6) * (Math.PI / 2)) * round));
    outline.push(new THREE.Vector2(0, h));
    const part = new THREE.Group();
    part.add(this.smooth(new THREE.LatheGeometry(outline, Math.ceil(turn * 12), from, turn), (p) => (p.y / h) * 0.75 + (1 - Math.hypot(p.x, p.z) / r) * 0.5, '#e2ad4c', '#f9dd92'));
    for (const a of [from, from + turn]) {
      const face = this.smooth(new THREE.ShapeGeometry(new THREE.Shape(outline)), (p) => Math.min(1, (r - p.x) / 0.3) * 0.7 + (p.y / h) * 0.3, '#f3d793', '#fff6dc', THREE.DoubleSide);
      face.rotation.y = a - Math.PI / 2;
      part.add(face);
    }
    return part;
  }


  /** A big flat wheel of cheese, one piece cut and drawn out a little. */
  private buildCheese() {
    const group = this.board();
    const [middle, piece] = [0.5, 0.72];
    const wheel = this.wheelPart(middle + piece / 2, Math.PI * 2 - piece);
    const wedge = this.wheelPart(middle - piece / 2, piece);
    wheel.position.set(-0.12, 0, -0.12);
    wedge.position.set(-0.12 + Math.sin(middle) * 0.5, 0, -0.12 + Math.cos(middle) * 0.5);
    group.add(this.food(0.2, wheel, wedge));
    return group;
  }

  /** A block of butter on paper, the first slices leaning over, as in the user's photo. */
  private buildButter() {
    const group = this.board();
    const material=this.smoothMaterial();
    const slab = (w: number, h: number, d: number) => {
      const geo=this.own(new RoundedBoxGeometry(w,h,d,4,0.035));
      this.butterTint(geo,w,h);
      return new THREE.Mesh(geo,material);
    };
    const paper = this.smooth(new THREE.BoxGeometry(2.7, 0.03, 1.5), (p) => 0.5 + p.x / 2.7, '#efe5cf', '#fffaf0');
    paper.position.y = 0.21;
    paper.rotation.y = 0.12;
    const block = slab(1.35, 0.66, 0.7);
    block.position.set(-0.5, 0.33, 0);
    const food = this.food(0.23, block);
    group.add(paper, food);
    [[0.34, -0.2], [0.6, -0.5], [0.9, -0.85], [1.22, -Math.PI / 2]].forEach(([x, lean], i) => {
      const slice = slab(0.14, 0.64, 0.68);
      slice.position.set(x, 0.01 + Math.max(0.07, Math.cos(lean) * 0.32 + Math.abs(Math.sin(lean)) * 0.07), i * 0.03);
      slice.rotation.z = lean;
      food.add(slice);
    });
    group.rotation.y = 0.3;
    return group;
  }

  /** The point of the milk under the pointer, in pot radii. */
  toPot(clientX: number, clientY: number): { x: number; y: number } | null {
    this.aim(clientX, clientY);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -MILK_Y), new THREE.Vector3());
    return p && { x: p.x / MILK_R, y: p.z / MILK_R };
  }

  /** The point under the pointer on the upright plane the jug is moved in. */
  toJug(clientX: number, clientY: number): { x: number; y: number } | null {
    this.aim(clientX, clientY);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), new THREE.Vector3());
    return p && { x: p.x, y: p.y };
  }

  touches(thing: DairyThing, clientX: number, clientY: number): boolean {
    const r = this.aim(clientX, clientY);
    const p = this.things[thing].localToWorld(new THREE.Vector3(0, THING_HEIGHT[thing] / 2, 0)).project(this.camera);
    const near = Math.hypot(((p.x + 1) / 2) * r.width + r.left - clientX, ((1 - p.y) / 2) * r.height + r.top - clientY);
    return near < TOUCH_PX || this.ray.intersectObject(this.things[thing], true).length > 0;
  }

  // ───────────────────────── Every frame ─────────────────────────

  render(s: DairyState | null, made: RanchCraftId | null, now: number, dtMs: number) {
    const dt = Math.min(0.1, dtMs / 1000);
    const time = now / 1000;
    this.moveCamera(s ? SHOTS[dairyView(s)] : SHOTS.result, dt);
    this.bench.visible = s !== null;
    if (!s) this.fireLight.intensity = 0;
    for (const [id, group] of Object.entries(this.results)) group.visible = s === null && id === made;
    if (s) {
      this.shown = 0;
      this.showBench(s, time, dt);
    } else if (made) this.showResult(this.results[made], dt, made === 'golden_butter' ? 0.3 : 0);
    this.showStars(dt);
    if (!s && this.hand) this.hand.visible = false;
    this.renderer.render(this.scene, this.camera);
  }

  private showBench(s: DairyState, time: number, dt: number) {
    const heatTo = s.phase === 'pour' ? 0 : s.phase === 'heat' ? (s.flame ? 1 : 0.3 * ramp(s.temp, DAIRY_HEAT.start, DAIRY_HEAT.low)) : 0.34;
    this.heat += (heatTo - this.heat) * Math.min(1, dt * 7);
    this.stirs += (s.stirs - this.stirs) * Math.min(1, dt * 5);
    if (s.stirs < this.stirs - 1) this.stirs = s.stirs;
    this.showFire(time);
    this.showMilk(s, time);
    this.drawGauge(s);
    if (s.perfects > this.perfects) this.burst(1.35, 1);
    this.perfects = s.perfects;
    this.stream.visible = false;
    this.grains.visible = false;
    this.showPouring(s);
    this.showSalt(s);
    this.showTools(s);
    this.showSteam(s, time);
    this.showHand(s, time);
    this.gauge.mesh.quaternion.copy(this.camera.quaternion);
  }

  private showMilk(s: DairyState, time: number) {
    const u = this.milk.material.uniforms;
    this.milk.visible = s.poured > 0;
    // Too much or too little evens out afterwards, so the rest is always worked at the line.
    if (s.phase === 'pour') this.level = LEVEL_EMPTY + (MILK_Y - LEVEL_EMPTY) * s.poured;
    else this.level += (MILK_Y - this.level) * 0.04;
    this.milk.position.y = this.level;
    this.line.visible = s.phase === 'pour';
    this.line.material.color.set(atPourLine(s.poured) ? '#ffcf3a' : '#fff1cf');
    const ripe = curdSet(s);
    for (const id of Object.keys(FRESH) as (keyof typeof FRESH)[]) this.milk.material.uniforms[id].value.set(FRESH[id]).lerp(TINT.set(SET[id]), ripe);
    this.milk.scale.setScalar(MILK_R * potRadius(this.milk.position.y));
    const stirring = s.phase === 'stir';
    const mass = clamp01(this.stirs / CHEESE_STIRS);
    const butter = ramp(this.stirs, CHEESE_STIRS, BUTTER_STIRS);
    u.uTime.value = time % 1000;
    u.uSwirl.value = s.swirl % (Math.PI * 2);
    u.uGold.value = s.phase === 'heat' && inGoldenRange(s.temp) ? 1 : 0;
    u.uSet.value = ramp(curdSet(s), 0.4, 1);
    u.uWhey.value = stirring ? ramp(this.stirs, 0, 2.5) : 0;
    u.uButter.value = butter;
    u.uStirring.value = stirring ? ramp(this.stirs, 0, 1.5) : 0;
    const jug = jugPose(s);
    const falls = milkFlow(s) > 0;
    u.uRing.value = falls ? 1 : u.uStirring.value;
    if (falls) u.uSpoon.value.set(jug.x / this.milk.scale.x, 0);
    else u.uSpoon.value.copy(this.spoonAt(s));
    this.drawCuts(s);
    this.mass.visible = stirring && mass > 0.03;
    const size = 0.64 * ramp(mass, -0.35, 1);
    this.mass.scale.set(size, size * 0.36, size);
    this.mass.position.y = MILK_Y - 0.06 - 0.25 * (1 - ramp(mass, 0, 0.3));
    this.mass.rotation.y = -s.swirl;
    this.mass.material.color.set('#fbf1d8').lerp(BUTTER, butter).multiplyScalar(1.5);
  }

  /** The spoon keeps outside what gathers in the middle. */
  private spoonAt(s: DairyState) {
    const r = Math.max(s.spoonR, 0.5 + 0.3 * ramp(this.stirs, 4, CHEESE_STIRS)) * MILK_R;
    return new THREE.Vector2(Math.cos(s.spoon) * r, Math.sin(s.spoon) * r);
  }

  /** The jug where the player holds it, and the flask: over the pot, tip, pour, and back to its place. */
  private showPouring(s: DairyState) {
    const { jug } = this.things;
    const pose = jugPose(s);
    const [cos, sin] = [Math.cos(pose.tilt), Math.sin(pose.tilt)];
    jug.rotation.z = -pose.tilt;
    jug.position.set(s.jug.x - DAIRY_JUG.home.y * sin, s.jug.y - DAIRY_JUG.home.y * cos, HOME.jug.z * clamp01((s.jug.x + 1.7) / (DAIRY_JUG.home.x + 1.7)));
    jug.getObjectByName('milk')!.visible = s.poured < DAIRY_JUG_FULL - 0.02;
    if (milkFlow(s) > 0) this.showStream(pose.x, pose.y, this.milk.position.y, 0.035 + 0.075 * pose.flow, '#ffffff');
    const flask = s.phase === 'curd' && s.setAt !== null ? (s.t - s.setAt) / DAIRY_RENNET_MS : null;
    this.things.rennet.getObjectByName('cork')!.visible = s.phase === 'pour' || s.phase === 'heat' || (s.phase === 'curd' && (s.setAt === null || (flask ?? 0) < 0.12));
    this.pour('rennet', flask, { spout: [-0.1, 0.67], over: [0.3, 2.15], tilt: 2.1, width: 0.035, color: '#e2f0a0', level: MILK_Y });
  }

  private showStream(x: number, from: number, to: number, width: number, color: string) {
    if (from <= to) return;
    this.stream.visible = true;
    this.stream.material.color.set(color);
    this.stream.scale.set(width, from - to, width);
    this.stream.position.set(x, (from + to) / 2, 0);
  }

  private pour(id: DairyThing, p: number | null, o: { spout: [number, number]; over: [number, number]; tilt: number; width: number; color: string; level: number }) {
    const thing = this.things[id];
    if (p === null || p >= 1) {
      thing.position.copy(HOME[id]);
      thing.rotation.z = 0;
      return;
    }
    const gone = ramp(p, 0, 0.26) * (1 - ramp(p, 0.8, 1));
    const tilt = o.tilt * ramp(p, 0.2, 0.42) * (1 - ramp(p, 0.72, 0.86));
    const lip = (angle: number) => [o.spout[0] * Math.cos(angle) - o.spout[1] * Math.sin(angle), o.spout[0] * Math.sin(angle) + o.spout[1] * Math.cos(angle)];
    const full = lip(tilt);
    thing.rotation.z = tilt;
    thing.position.set(HOME[id].x + (o.over[0] - full[0] - HOME[id].x) * gone, (o.over[1] - full[1]) * gone, HOME[id].z * (1 - gone));
    if (p < 0.38 || p > 0.76) return;
    const [from, to] = [o.over[1] - Math.max(0, p - 0.7) * 12, o.level + (o.over[1] - o.level) * (1 - ramp(p, 0.36, 0.43))];
    this.showStream(o.over[0], from, to, o.width, o.color);
  }

  private showSalt(s: DairyState) {
    const p = s.phase === 'salt' && s.saltAt !== null ? (s.t - s.saltAt) / DAIRY_SALT_MS : null;
    if (!this.scoop) return;
    this.scoop.visible = p !== null && p < 1;
    if (p === null) return;
    const over = ramp(p, 0.05, 0.34) * (1 - ramp(p, 0.84, 1));
    this.scoop.position.set(HOME.salt.x + (0.35 - HOME.salt.x) * over, 0.8 + 1.35 * over, HOME.salt.z * (1 - over) + 0.1);
    this.scoop.quaternion.copy(this.camera.quaternion);
    this.scoop.rotateZ(0.75 * ramp(p, 0.32, 0.45) * (1 - ramp(p, 0.78, 0.88)) * (0.8 + 0.2 * Math.sin(p * 90)));
    const at = this.grains.geometry.attributes.position;
    this.grains.visible = p > 0.38 && p < 0.92;
    for (let i = 0; i < at.count; i++) {
      const born = 0.38 + hash2(i, 1, 7) * 0.36;
      const life = (p - born) / 0.16;
      const seen = life > 0 && life < 1;
      at.setXYZ(i, (hash2(i, 2, 7) - 0.5) * (0.35 + life * 0.5) - 0.02, seen ? 2 - (2 - MILK_Y) * life * life : -9, (hash2(i, 3, 7) - 0.5) * (0.3 + life * 0.5));
    }
    at.needsUpdate = true;
  }

  /** Lays a tool along a line, its lower end at `tip`, its face to the camera as far as that allows, or upwards when it lies. */
  private showTools(s: DairyState) {
    if (s.phase === 'stir') {
      const at = this.spoonAt(s);
      this.lay(this.spoon, new THREE.Vector3(at.x, MILK_Y - 0.26, at.y), new THREE.Vector3(0.7, 1, -0.3));
    } else this.lay(this.spoon, new THREE.Vector3(-1.05, 0.01, 1.3), new THREE.Vector3(-1, 0, -0.06), true);
    const k = s.knife;
    if (k) {
      const [x, z] = k.slice(-2).map((v) => v * MILK_R);
      this.lay(this.knife, new THREE.Vector3(x, MILK_Y - 0.14, z), new THREE.Vector3(0.5, 1, 0.42));
    } else this.lay(this.knife, new THREE.Vector3(1.75, 0.05, -0.35), new THREE.Vector3(1, 0, 0.16), true);
  }

  private showSteam(s: DairyState, time: number) {
    const amount = s.phase === 'pour' ? 0 : s.phase === 'heat' ? ramp(s.temp, 26, 40) : 0.45;
    // From above the steam would hide the work.
    const thin = dairyView(s) === 'top' ? 0.35 : 1;
    this.steam(time, amount, thin);
  }

  /** The gloved hand shows what to do next, in place of words. */
  private showHand(s: DairyState, time: number) {
    if (!this.hand) return;
    const at = this.hand.position;
    const bob = Math.abs(Math.sin(time * 3.4)) * 0.16;
    const over = (id: DairyThing) => at.set(HOME[id].x, THING_HEIGHT[id] - 0.12 + bob, HOME[id].z);
    let show = true;
    if (s.phase === 'pour' && !s.hold && !s.autoPour && s.doneAt === null) {
      // From the jug to where it pours.
      const t = ramp((time * 0.5) % 1, 0.2, 0.85);
      const { home, best } = DAIRY_JUG;
      at.set(home.x + (best.x - home.x) * t, home.y + (best.y - home.y) * Math.sqrt(t), 0.8);
    }
    else if (s.phase === 'heat' && !s.flame && s.temp < DAIRY_HEAT.low) at.set(0.1, -0.75 + bob, 1.8);
    else if (s.phase === 'curd' && s.setAt === null) over('rennet');
    else if (s.phase === 'curd' && curdReady(s) && !s.cuts.length && !s.knife) {
      const t = ramp((time * 0.75) % 1, 0.12, 0.85);
      at.set(-0.2, MILK_Y, -0.8 + 1.6 * t);
    } else if (s.phase === 'salt' && s.saltAt === null) over('salt');
    else if (s.phase === 'stir' && s.stirs < 2 && s.lastAngle === null) at.set(Math.cos(time * 3) * 0.62, MILK_Y, Math.sin(time * 3) * 0.62);
    else show = false;
    this.hand.visible = show;
    this.hand.quaternion.copy(this.camera.quaternion);
  }

  /** Draws of the last frame, for measuring. */
  get draws() {
    return this.renderer.info.render.calls;
  }
}

const TINT = new THREE.Color();
const BUTTER = new THREE.Color('#f9d566');
