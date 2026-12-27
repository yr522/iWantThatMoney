/**
 * The dairy bench in 3D (docs/35 §10), built like the fields: a real room of plain shapes under hand-drawn pixel skins, with
 * the pot, the jars and what is made as turned shapes. Only the fire, the hand tools and what hangs on the wall are flat pictures. It keeps no rules: every frame is drawn from
 * the `dairyGame` state. The stove's top is y = 0 with the pot in the middle; one unit is about the pot's radius.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RanchCraftId } from '@moratorium/shared';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_CUT_LINES, DAIRY_CUTS, DAIRY_HEAT, DAIRY_POUR_MS, DAIRY_RENNET_MS, DAIRY_SALT_MS, curdSet, dairyView, inGoldenRange, type DairyState,
} from './dairyGame';
import { hash2, pixelTexture } from './fieldTiles';
import { pictureUrl } from './pictures';
import { DAIRY_PICTURES, dairyPicture, type DairyPictureId } from './ranchSprites';

/** What the player can pick up. */
export type DairyThing = 'jug' | 'rennet' | 'salt';

const MILK_Y = 1.18;
const MILK_R = 0.985;
const LEVEL_EMPTY = 0.42;
const HOME: Record<DairyThing, THREE.Vector3> = {
  jug: new THREE.Vector3(-2.45, 0, 0.2), rennet: new THREE.Vector3(1.6, 0, 1.1), salt: new THREE.Vector3(2.85, 0, 0.45),
};
const THING_HEIGHT: Record<DairyThing, number> = { jug: 1.5, rennet: 0.9, salt: 0.75 };
/** How far from a thing's middle a press still counts, in screen pixels. */
const TOUCH_PX = 74;

interface Shot { pos: THREE.Vector3; look: THREE.Vector3 }
const SHOTS: Record<'side' | 'top' | 'result', Shot> = {
  side: { pos: new THREE.Vector3(1.7, 3.3, 9.3), look: new THREE.Vector3(0.12, 0.12, 0) },
  top: { pos: new THREE.Vector3(0, 8.2, 3), look: new THREE.Vector3(0, 0.75, 0.1) },
  result: { pos: new THREE.Vector3(0, 3.5, 5.6), look: new THREE.Vector3(0, 0.55, 0) },
};
/** Half the picture's height at distance 1, and the narrowest shape that shows the whole bench at it. */
const HALF_TAN = Math.tan(THREE.MathUtils.degToRad(16.5));
const FULL_ASPECT = 1.5;

/** The room, and the block of the stove in it. */
const ROOM = { x: 5.3, back: -2.6, front: 7, floor: -1.9, top: 5.6 };
const STOVE = { x: 3.75, front: 1.6, wall: 0.5 };
/** Dots a unit on walls, floor and stove. */
const SKIN_DOTS = 40;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, from: number, to: number) => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

function dots(w: number, h: number, color: (x: number, y: number) => string | null, repeat = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = color(x, y);
    if (!c) continue;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  }
  return pixelTexture(canvas, repeat);
}
/** Patches of a few tones, `cell` dots wide. */
const mottled = (tones: readonly string[], cell: number, seed: number) => (x: number, y: number) =>
  tones[Math.floor((hash2(Math.floor(x / cell), Math.floor(y / cell), seed) * 0.6 + hash2(Math.floor((x + 2) / (cell * 2)), Math.floor((y + 1) / (cell * 2)), seed + 1) * 0.4) * tones.length)];

const MILK_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
/** Opaque and drawn in dots like the fields' water: a few tones of cream, crests, and whey where the curd parts. */
const MILK_FRAGMENT = /* glsl */ `
  uniform float uTime, uSwirl, uWarm, uGold, uSet, uLumps, uMass, uButter, uStirring;
  uniform vec4 uCuts[${DAIRY_CUTS}];
  uniform float uCutAge[${DAIRY_CUTS}];
  uniform vec2 uSpoon;
  uniform vec3 uShade, uCream, uLight, uWhite, uWhey, uWheyDark, uAmber;
  varying vec2 vP;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float segment(vec2 p, vec4 s) {
    vec2 d = s.zw - s.xy;
    return length(p - s.xy - d * clamp(dot(p - s.xy, d) / max(dot(d, d), 1e-4), 0.0, 1.0));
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
    col = mix(col, uAmber, uGold * (0.16 + 0.1 * tone));
    float crest = step(abs(a - b), 0.022) * step(0.4, wave) * still;
    col = mix(col, uWhite, crest * 0.85);
    // Arms of the whirl.
    float arm = sin(atan(m.y, m.x) * 2.0 + r * 8.5 + (a - 0.5) * 1.6);
    float whirl = uStirring * smoothstep(0.1, 0.35, r);
    col = mix(col, uWhite, step(0.8, arm) * whirl * 0.9);
    col = mix(col, uShade, step(arm, -0.84) * whirl * 0.55);
    // Small bubbles along the wall while it warms.
    vec2 cell = floor(q * 9.0);
    float life = fract(uTime * 0.7 + hash(cell));
    float bubble = length(fract(q * 9.0) - 0.5 - (vec2(hash(cell + 3.0), hash(cell + 7.0)) - 0.5) * 0.5);
    float isBubble = step(1.0 - uWarm * 0.6, hash(cell + 11.0)) * step(0.45, r) * step(bubble, 0.28 * life) * step(0.28 * life - 0.13, bubble);
    col = mix(col, uShade, isBubble * 0.75);

    // Set curd: smooth, with a soft sheen.
    vec3 curd = mix(uCream, uLight, floor(smoothstep(0.25, 0.75, noise(q * 2.4 + 5.0)) * 3.0) / 3.0);
    curd = mix(curd, uWhite, step(0.8, noise(q * vec2(5.0, 9.0))) * 0.7);
    col = mix(col, curd, uSet);
    for (int i = 0; i < ${DAIRY_CUTS}; i++) {
      if (uCutAge[i] < 0.0) continue;
      float open = 0.022 + 0.055 * uCutAge[i];
      float d = segment(q, uCuts[i]) + (noise(q * 14.0) - 0.5) * 0.03;
      col = mix(col, uWhite, step(d, open + 0.035));
      col = mix(col, mix(uWhey, uWheyDark, step(d, open * 0.45)), step(d, open));
    }

    // Loose curds swimming in whey. They gather into the cheese as it grows.
    if (uLumps > 0.0) {
      vec3 soup = mix(uWhey, uLight, 0.18 + 0.4 * tone + 0.35 * uButter);
      soup = mix(soup, uWhite, step(0.86, arm) * whirl * 0.7);
      vec2 g = m * 5.2, base = floor(g);
      float best = 9.0;
      vec2 way = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 c = base + vec2(i, j);
        if (hash(c + 21.0) < uMass) continue;
        vec2 at = c + 0.5 + (vec2(hash(c), hash(c + 5.0)) - 0.5) * 0.55;
        float d = length(g - at) / (0.34 + 0.2 * hash(c + 9.0));
        if (d < best) { best = d; way = g - at; }
      }
      float lit = dot(way, mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * vec2(-0.6, -0.8));
      vec3 lump = lit > 0.1 ? uWhite : lit > -0.14 ? uLight : uCream;
      soup = mix(soup, uWheyDark, step(best, 1.22) * 0.6);
      soup = mix(soup, lump, step(best, 1.0));
      col = mix(col, soup, step(noise(q * 11.0) * 0.98, uLumps));
    }

    // Ripple round the spoon, and the shade and foam along the wall.
    float ring = abs(length(q - uSpoon) - 0.17 - 0.03 * sin(uTime * 7.0));
    col = mix(col, uWhite, step(ring, 0.018) * uStirring * 0.9);
    col = mix(col, uShade, step(0.955 + (noise(q * 9.0 + uTime * 0.3) - 0.5) * 0.05, r) * 0.6);
    col *= 1.0 - 0.1 * step(q.y, -0.55 - 0.25 * noise(q * 5.0));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export class DairyScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(33, 1.56, 0.1, 40);
  private readonly look = SHOTS.side.look.clone();
  private readonly owned: { dispose(): void }[] = [];
  private readonly ray = new THREE.Raycaster();
  private readonly resize: ResizeObserver;
  private readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private readonly toon: THREE.DataTexture;
  private readonly bench = new THREE.Group();
  private readonly results: Record<RanchCraftId, THREE.Group>;
  private readonly things: Record<DairyThing, THREE.Object3D>;
  private readonly milk: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
  private readonly mass: THREE.Mesh<THREE.BufferGeometry, THREE.MeshToonMaterial>;
  private readonly stream: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private readonly grains: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly fireLight = new THREE.PointLight('#ff9a3c', 0, 6, 1.4);
  private readonly gauge: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; mesh: THREE.Mesh; drawn: string };
  private flames: THREE.Mesh[] = [];
  private flameMap: THREE.Texture | null = null;
  private glows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private puffs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private spoon: THREE.Mesh | null = null;
  private knife: THREE.Mesh | null = null;
  private scoop: THREE.Mesh | null = null;
  private hand: THREE.Mesh | null = null;
  private heat = 0;
  private stirs = 0;
  private first = true;
  private gone = false;

  constructor(private readonly host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.setClearColor('#2a1812');
    this.renderer.shadowMap.enabled = true;
    this.canvas.setAttribute('aria-hidden', 'true');
    host.prepend(this.canvas);
    this.toon = this.own(new THREE.DataTexture(new Uint8Array([70, 118, 168, 214, 255]), 5, 1, THREE.RedFormat));
    this.toon.needsUpdate = true;

    this.scene.add(new THREE.HemisphereLight('#fff3dc', '#7a5a48', 1.5), this.fireLight, this.bench);
    const sun = new THREE.DirectionalLight('#fff0d0', 2.1);
    sun.position.set(-3.5, 8, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 22 });
    sun.shadow.bias = -0.002;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);
    this.fireLight.position.set(0, -0.35, 2.3);

    this.buildPot();
    this.milk = this.buildMilk();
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
    this.bench.add(this.stream, this.grains, this.gauge.mesh);
    this.results = { artisan_cheese: this.buildCheese(), golden_butter: this.buildButter() };
    this.scene.add(...Object.values(this.results));
    this.solid(this.scene);
    this.milk.castShadow = this.stream.castShadow = this.gauge.mesh.castShadow = false;

    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    void this.load();
  }

  get canvas() {
    return this.renderer.domElement;
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  private fit() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(HALF_TAN * Math.max(1, FULL_ASPECT / this.camera.aspect)));
    this.camera.updateProjectionMatrix();
  }

  // ───────────────────────── Shapes ─────────────────────────

  private toonMaterial(o: { color?: string; map?: THREE.Texture | null; side?: THREE.Side; glow?: string }) {
    const m = this.own(new THREE.MeshToonMaterial({ gradientMap: this.toon, color: o.color ?? '#ffffff', map: o.map ?? null, side: o.side ?? THREE.FrontSide }));
    if (o.glow) m.emissive.set(o.glow);
    return m;
  }

  /** A turned shape from its outline: distance from the middle, height. */
  private turned(outline: readonly (readonly [number, number])[], material: THREE.Material, parts = 36) {
    return new THREE.Mesh(this.own(new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), parts)), material);
  }

  private ringShape(radius: number, tube: number, material: THREE.Material, arc = Math.PI * 2) {
    return new THREE.Mesh(this.own(new THREE.TorusGeometry(radius, tube, 8, 22, arc)), material);
  }

  /** Everything solid throws a shadow and takes one. */
  private solid<T extends THREE.Object3D>(o: T): T {
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
    });
    return o;
  }

  /** A round-bellied copper cauldron on three feet, sooty below, with a riveted band and iron rings. */
  private buildPot() {
    const pot = new THREE.Group();
    const hammered = mottled(['#a94f26', '#bd5f2f', '#cc6d38', '#d97c44', '#c4662f'], 3, 31);
    const copper = this.own(dots(144, 48, (x, y) => (y > 32 + hash2(x >> 2, y >> 2, 33) * 9 ? ['#3a2420', '#4c2c22', '#5f3424'][Math.floor(hash2(x >> 1, y >> 1, 34) * 3)] : hammered(x, y))));
    pot.add(this.turned([[0, 0.17], [0.42, 0.18], [0.76, 0.28], [1.0, 0.5], [1.12, 0.78], [1.1, 1.02], [1.03, 1.2], [1.04, 1.3]], this.toonMaterial({ map: copper }), 44));
    const bright = this.toonMaterial({ color: '#e58c4e' });
    pot.add(this.turned([[1.03, 1.26], [1.15, 1.31], [1.17, 1.37], [1.12, 1.42], [1.03, 1.41], [1.0, 1.36]], bright, 44));
    pot.add(this.turned([[1.02, 1.4], [0.995, 1.2], [1.0, 1.0], [0.96, 0.7], [0.8, 0.42], [0, 0.3]], this.toonMaterial({ color: '#a5532b', side: THREE.DoubleSide }), 44));
    const iron = this.toonMaterial({ color: '#55525d' });
    pot.add(this.turned([[1.1, 0.95], [1.135, 0.96], [1.12, 1.06], [1.075, 1.07]], iron, 44));
    const rivet = this.own(new THREE.SphereGeometry(0.035, 8, 6));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const mesh = new THREE.Mesh(rivet, bright);
      mesh.position.set(Math.cos(a) * 1.13, 1.01, Math.sin(a) * 1.13);
      pot.add(mesh);
    }
    for (const side of [-1, 1]) {
      const ring = this.ringShape(0.2, 0.045, iron);
      ring.position.set(side * 1.3, 0.9, 0);
      ring.rotation.set(0, 0.35 * side, 0);
      const ear = this.ringShape(0.09, 0.045, iron);
      ear.position.set(side * 1.17, 1.06, 0);
      ear.rotation.y = Math.PI / 2;
      pot.add(ring, ear);
    }
    const foot = this.own(new THREE.CylinderGeometry(0.11, 0.07, 0.42, 8));
    for (const a of [0.5, 2.64, 4.71]) {
      const mesh = new THREE.Mesh(foot, iron);
      mesh.position.set(Math.cos(a) * 0.78, 0.2, Math.sin(a) * 0.78);
      pot.add(mesh);
    }
    this.bench.add(pot);
  }

  private buildMilk() {
    const color = (c: string) => ({ value: new THREE.Color(c) });
    const milk = new THREE.Mesh(this.own(new THREE.CircleGeometry(1, 48)), this.own(new THREE.ShaderMaterial({
      vertexShader: MILK_VERTEX,
      fragmentShader: MILK_FRAGMENT,
      uniforms: {
        uTime: { value: 0 }, uSwirl: { value: 0 }, uWarm: { value: 0 }, uGold: { value: 0 }, uSet: { value: 0 }, uLumps: { value: 0 }, uMass: { value: 0 },
        uButter: { value: 0 }, uStirring: { value: 0 }, uSpoon: { value: new THREE.Vector2() },
        uCuts: { value: Array.from({ length: DAIRY_CUTS }, () => new THREE.Vector4()) }, uCutAge: { value: new Array(DAIRY_CUTS).fill(-1) },
        // Taken from the user's photos of fresh cheese and butter: ivory in the light, gold in the shade.
        uShade: color('#d9bd84'), uCream: color('#f1e1b9'), uLight: color('#faf1d9'), uWhite: color('#fffdf5'), uWhey: color('#ecd078'), uWheyDark: color('#c99f45'), uAmber: color('#ffd27a'),
      },
    })));
    milk.rotation.x = -Math.PI / 2;
    this.bench.add(milk);
    return milk;
  }

  /** The dough that gathers in the pot. */
  private buildMass() {
    const geo = this.own(new THREE.SphereGeometry(1, 40, 24));
    const at = geo.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i);
      const fold = Math.sin(Math.atan2(p.z, p.x) * 5 + p.y * 3) * 0.05 * (1 - p.y * p.y) + Math.sin(p.x * 6 + 1) * Math.sin(p.z * 5) * 0.06;
      p.multiplyScalar(1 + fold);
      at.setXYZ(i, p.x, p.y, p.z);
    }
    geo.computeVertexNormals();
    const mass = new THREE.Mesh(geo, this.toonMaterial({ map: this.own(dots(96, 48, mottled(['#ffffff', '#fdf8ec', '#f6eedd', '#ffffff'], 2, 51))), glow: '#1c150a' }));
    this.bench.add(mass);
    return mass;
  }

  private buildJug() {
    const jug = new THREE.Group();
    const glaze = this.own(dots(72, 48, (x, y) => (y > 19 && y < 23 ? '#3f7dbb' : y === 17 || y === 25 ? '#6fa9da' : mottled(['#f0e2c4', '#f7ecd4', '#fdf6e4'], 3, 61)(x, y))));
    const skin = this.toonMaterial({ map: glaze, side: THREE.DoubleSide });
    jug.add(this.turned([[0, 0], [0.36, 0], [0.42, 0.05], [0.56, 0.35], [0.55, 0.6], [0.4, 0.92], [0.34, 1.08], [0.42, 1.28], [0.38, 1.28], [0.3, 1.08]], skin, 28));
    const lip = new THREE.Mesh(this.own(new THREE.ConeGeometry(0.17, 0.34, 10, 1, true)), skin);
    lip.position.set(0.4, 1.17, 0);
    lip.rotation.set(Math.PI, 0, 0.35);
    const handle = this.ringShape(0.31, 0.06, this.toonMaterial({ color: '#4a89c6' }), Math.PI);
    handle.position.set(-0.42, 0.82, 0);
    handle.rotation.z = Math.PI / 2;
    const milk = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.34, 20)), this.own(new THREE.MeshBasicMaterial({ color: '#fbf2da' })));
    milk.name = 'milk';
    milk.rotation.x = -Math.PI / 2;
    milk.position.y = 1.16;
    jug.add(lip, handle, milk);
    return jug;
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

  /** A crystal in a brass frame that shows how warm the milk is: gold marks the right warmth, five beads how long it was kept. */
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
    const beads = !s || s.phase === 'pour' ? 0 : s.phase === 'heat' ? Math.floor((s.zoneMs / DAIRY_HEAT.holdMs) * 5) : 5;
    const level = Math.min(bottom - 2, rowOf(temp));
    const gold = inGoldenRange(temp);
    const key = `${level}|${beads}|${gold}`;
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
    for (let i = 0; i < 5; i++) {
      const y = 66 - i * 6;
      box('#2b1a14', 22, y, 6, 5);
      box(i < beads ? '#ffc93f' : '#5d4a3d', 23, y + 1, 4, 3);
      if (i < beads) box('#fff6c8', 23, y + 1, 2, 1);
    }
    g.texture.needsUpdate = true;
  }

  /** A round of wood under what was made. */
  private board() {
    const group = new THREE.Group();
    const wood = this.own(dots(96, 96, (x, y) => (y % 19 === 0 ? '#7a4524' : ['#b97842', '#c88850', '#d69a60', '#c17f49'][Math.floor(hash2((x + (y % 19) * 3) >> 3, y >> 1, 91) * 4)])));
    const board = new THREE.Mesh(this.own(new THREE.CylinderGeometry(1.75, 1.7, 0.18, 40)), [this.toonMaterial({ color: '#96592f' }), this.toonMaterial({ map: wood }), this.toonMaterial({ color: '#7a4524' })]);
    board.position.y = 0.1;
    group.add(board);
    group.visible = false;
    return group;
  }

  /** A fresh round of cheese, its skin drawn together in a knot on top, with a slice beside it. */
  private buildCheese() {
    const group = this.board();
    const geo = this.own(new THREE.SphereGeometry(0.92, 56, 32));
    const at = geo.attributes.position;
    const p = new THREE.Vector3();
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i);
      const up = p.y / 0.92;
      const a = Math.atan2(p.z, p.x);
      // Pleats run from the knot and fade towards the belly.
      const pleat = Math.sin(a * 11 + Math.sin(a * 3) * 1.5) * 0.045 * ramp(up, 0.2, 0.8);
      const dip = ramp(up, 0.86, 1) * 0.14;
      p.multiplyScalar(1 + pleat);
      at.setXYZ(i, p.x, (p.y - dip) * 0.78, p.z);
    }
    geo.computeVertexNormals();
    const skin = this.toonMaterial({ map: this.own(dots(128, 64, mottled(['#fbf3de', '#fffaf0', '#f3e8cb', '#fdf7e8'], 2, 101))), glow: '#241c10' });
    const ball = new THREE.Mesh(geo, skin);
    ball.position.set(-0.25, 0.86, -0.1);
    const knot = new THREE.Mesh(this.own(new THREE.SphereGeometry(0.2, 16, 10)), skin);
    knot.scale.set(1.1, 0.8, 1);
    knot.position.set(-0.25, 1.55, -0.1);
    const slice = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.42, 0.42, 0.15, 24)), skin);
    slice.position.set(0.86, 0.29, 0.72);
    slice.rotation.z = 0.05;
    const second = slice.clone();
    second.position.set(1.02, 0.42, 0.48);
    second.rotation.set(-0.3, 0, 0.12);
    group.add(ball, knot, slice, second);
    return group;
  }

  /** A block of butter on paper, the first slices leaning over, as in the user's photo. */
  private buildButter() {
    const group = this.board();
    const face = this.toonMaterial({ map: this.own(dots(64, 32, mottled(['#f6d774', '#f9de86', '#fbe597', '#f4d069'], 2, 111))), glow: '#2a1f08' });
    const lit = this.toonMaterial({ map: this.own(dots(64, 32, mottled(['#fdeeb4', '#fff4c8', '#fbe8a4'], 2, 112))), glow: '#33290f' });
    const sides = [face, face, lit, face, face, face];
    const paper = new THREE.Mesh(this.own(new THREE.BoxGeometry(2.7, 0.03, 1.5)), this.toonMaterial({ map: this.own(dots(64, 36, mottled(['#f6efe0', '#fffaf0', '#ece2cc'], 3, 113))) }));
    paper.position.set(0, 0.21, 0);
    paper.rotation.y = 0.12;
    const block = new THREE.Mesh(this.own(new THREE.BoxGeometry(1.35, 0.66, 0.7)), sides);
    block.position.set(-0.5, 0.56, 0);
    group.add(paper, block);
    const slab = this.own(new THREE.BoxGeometry(0.14, 0.64, 0.68));
    [[0.34, -0.2], [0.6, -0.5], [0.9, -0.85], [1.22, -Math.PI / 2]].forEach(([x, lean], i) => {
      const slice = new THREE.Mesh(slab, i === 3 ? [lit, lit, face, face, face, face] : sides);
      slice.position.set(x, 0.24 + Math.max(0.07, Math.cos(lean) * 0.32 + Math.abs(Math.sin(lean)) * 0.07), i * 0.03);
      slice.rotation.z = lean;
      group.add(slice);
    });
    group.rotation.y = 0.3;
    return group;
  }

  // ───────────────────────── Pictures ─────────────────────────

  private async load() {
    const loader = new THREE.TextureLoader();
    const pictures = Object.fromEntries(await Promise.all(DAIRY_PICTURES.map(async (id) => [id, await loader.loadAsync(pictureUrl(dairyPicture(id))).catch(() => null)] as const))) as Record<DairyPictureId, THREE.Texture | null>;
    for (const t of Object.values(pictures)) {
      if (!t) continue;
      if (this.gone) {
        t.dispose();
        continue;
      }
      this.own(t);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      t.anisotropy = 4;
    }
    if (this.gone) return;
    const plane = (id: DairyPictureId, w: number, h: number, o: THREE.MeshBasicMaterialParameters = {}) => {
      const mesh = new THREE.Mesh(this.own(new THREE.PlaneGeometry(w, h)), this.own(new THREE.MeshBasicMaterial({ map: pictures[id], ...o })));
      mesh.visible = pictures[id] !== null;
      return mesh;
    };
    const cut = { transparent: true, alphaTest: 0.5 } as const;
    this.buildRoom(pictures, (id, w, h) => plane(id, w, h, cut));

    this.flameMap = pictures.flames;
    if (this.flameMap) this.flameMap.repeat.x = 1 / 8;
    for (const [w, h, y, z] of [[1.6, 1.25, -1.62, 1.28], [1.8, 0.62, 0.02, 1.02]] as const) {
      const flame = plane('flames', w, h, cut);
      flame.geometry.translate(0, h / 2, 0);
      flame.position.set(0, y, z);
      this.flames.push(flame);
      this.bench.add(flame);
    }
    const glow = this.own(dots(32, 32, (x, y) => {
      const d = Math.floor((1 - Math.hypot(x - 15.5, y - 15.5) / 16) * 6) / 6;
      return d > 0 ? `rgba(255, 150, 50, ${d * 0.8})` : null;
    }));
    for (const [w, h, flat] of [[4.4, 2.9, false], [4.6, 3.1, true]] as const) {
      const mesh = new THREE.Mesh(this.own(new THREE.PlaneGeometry(w, h)), this.own(new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
      if (flat) mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, flat ? 0.03 : -0.9, flat ? 0 : 1.75);
      this.glows.push(mesh);
      this.bench.add(mesh);
    }

    const stick = (id: DairyPictureId, w: number, h: number) => {
      const mesh = plane(id, w, h, { ...cut, side: THREE.DoubleSide });
      mesh.geometry.translate(0, h / 2, 0);
      this.bench.add(mesh);
      return mesh;
    };
    this.spoon = stick('spoon', 0.56, 2.76);
    this.knife = stick('knife', 0.44, 2.36);
    this.scoop = plane('scoop', 1.08, 0.56, cut);
    this.bench.add(this.scoop);
    this.hand = plane('hand', 0.66, 0.79, { ...cut, depthTest: false });
    // The finger's tip is the hand's own middle, so it can point at things.
    this.hand.geometry.translate(0.11, 0.395, 0);
    this.hand.renderOrder = 10;
    this.scene.add(this.hand);
    for (let i = 0; i < 9; i++) {
      const puff = plane('puff', 0.5, 0.5, { transparent: true, depthWrite: false });
      puff.renderOrder = 5;
      this.puffs.push(puff);
      this.bench.add(puff);
    }
    this.canvas.dataset.ready = '';
  }

  // ───────────────────────── The room ─────────────────────────

  /** A skin laid over shapes whose texture coordinates are in units, mirrored so its edges always meet. */
  private skin(map: THREE.Texture | null, color = '#ffffff') {
    if (map && map.wrapS !== THREE.MirroredRepeatWrapping) {
      const { width, height } = map.image as { width: number; height: number };
      map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
      map.repeat.set(SKIN_DOTS / width, SKIN_DOTS / height);
      map.needsUpdate = true;
    }
    return this.toonMaterial({ map, color });
  }

  /** A box with its skin at the same size on every side; `upright` turns the grain. */
  private block(w: number, h: number, d: number, material: THREE.Material, upright = false) {
    const geo = this.own(new THREE.BoxGeometry(w, h, d));
    const uv = geo.attributes.uv;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i++) {
      const [a, b] = sizes[Math.floor(i / 4)];
      const [u, v] = [uv.getX(i) * a, uv.getY(i) * b];
      uv.setXY(i, upright ? v : u, upright ? u : v);
    }
    return new THREE.Mesh(geo, material);
  }

  /** An arched opening: half its width, the height of its straight part. */
  private arch(x: number, y: number, half: number, straight: number): THREE.Path {
    const p = new THREE.Path();
    p.moveTo(x - half, y);
    p.lineTo(x + half, y);
    p.lineTo(x + half, y + straight);
    p.absarc(x, y + straight, half, 0, Math.PI, false);
    p.lineTo(x - half, y);
    return p;
  }

  /** A wall with openings, `depth` thick towards the player from `z`. */
  private pierced(x0: number, y0: number, x1: number, y1: number, holes: THREE.Path[], depth: number, material: THREE.Material) {
    const shape = new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]);
    shape.holes = holes;
    return new THREE.Mesh(this.own(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 })), material);
  }

  /** Cut stones set around an arched opening. */
  private archStones(x: number, y: number, z: number, half: number, straight: number, material: THREE.Material) {
    const group = new THREE.Group();
    const put = (px: number, py: number, turn: number, w: number, h: number) => {
      const stone = this.block(w, h, 0.26, material);
      stone.position.set(px, py, z);
      stone.rotation.z = turn;
      group.add(stone);
    };
    const rows = Math.max(1, Math.round(straight / 0.34));
    for (let i = 0; i < rows; i++) for (const side of [-1, 1]) put(x + side * (half + 0.1), y + (i + 0.5) * (straight / rows), 0, i % 2 ? 0.24 : 0.3, straight / rows - 0.03);
    const parts = Math.max(5, Math.round((Math.PI * half) / 0.32)) | 1;
    for (let i = 0; i < parts; i++) {
      const a = ((i + 0.5) / parts) * Math.PI;
      put(x + Math.cos(a) * (half + 0.1), y + straight + Math.sin(a) * (half + 0.1), a - Math.PI / 2, (Math.PI * (half + 0.1)) / parts - 0.03, i === parts >> 1 ? 0.34 : 0.26);
    }
    return group;
  }

  private jar(x: number, y: number, z: number, r: number, h: number, material: THREE.Material) {
    const jar = this.turned([[0, 0], [r * 0.62, 0], [r, h * 0.36], [r * 0.92, h * 0.6], [r * 0.55, h * 0.84], [r * 0.7, h], [r * 0.5, h]], material, 18);
    jar.position.set(x, y, z);
    return jar;
  }

  /** Walls, floor, stove and everything that stands about. */
  private buildRoom(pictures: Record<DairyPictureId, THREE.Texture | null>, picture: (id: DairyPictureId, w: number, h: number) => THREE.Mesh) {
    const room = new THREE.Group();
    const plaster = this.skin(pictures.plaster);
    const stone = this.skin(pictures.stone);
    const pale = this.skin(pictures.stone, '#fff2dc');
    const wood = this.skin(pictures.beam);
    const dark = this.skin(pictures.beam, '#9c8371');
    const put = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => {
      o.position.set(x, y, z);
      room.add(o);
      return o;
    };

    // Floor and walls. The back wall is thick, so the window sits in a deep opening.
    const { x: side, back, front, floor, top } = ROOM;
    const depth = front - back;
    put(this.block(side * 2, 0.2, depth, this.skin(pictures.floor)), 0, floor - 0.1, (front + back) / 2);
    const win = { x: -2.95, y: 1.25, half: 0.86, straight: 0.95 };
    put(this.pierced(-side, floor, side, top, [this.arch(win.x, win.y, win.half, win.straight)], 0.45, plaster), 0, 0, back - 0.45);
    for (const s of [-1, 1]) {
      put(this.block(0.3, top - floor, depth, plaster), s * (side + 0.15), (top + floor) / 2, (front + back) / 2);
      put(this.block(0.16, 2.5, depth, stone), s * (side - 0.06), floor + 1.25, (front + back) / 2);
      put(this.block(0.3, 0.16, depth, wood), s * (side - 0.1), floor + 2.56, (front + back) / 2);
      for (const z of [back + 0.2, 1.4]) put(this.block(0.34, top - floor, 0.34, dark, true), s * (side - 0.12), (top + floor) / 2, z);
      put(this.block(0.3, 0.36, depth, dark), s * (side - 0.12), 4.15, (front + back) / 2);
    }
    put(this.block(side * 2, 2.5, 0.16, stone), 0, floor + 1.25, back + 0.06);
    put(this.block(side * 2, 0.16, 0.3, wood), 0, floor + 2.56, back + 0.1);
    put(this.block(side * 2, 0.36, 0.3, dark), 0, 4.15, back + 0.12);
    for (const x of [-1.75, 1.95]) put(this.block(0.3, top - floor, 0.24, dark, true), x, (top + floor) / 2, back + 0.1);

    // The window.
    const sky = new THREE.Mesh(this.own(new THREE.PlaneGeometry(2.4, 2.88)), this.own(new THREE.MeshBasicMaterial({ map: pictures.view })));
    sky.position.set(win.x, win.y + 0.95, back - 0.6);
    for (const x of [-0.29, 0.29]) put(this.block(0.07, 1.9, 0.08, dark, true), win.x + x, win.y + 0.88, back - 0.3);
    for (const y of [0.55, 1.12]) put(this.block(win.half * 2, 0.07, 0.08, dark), win.x, win.y + y, back - 0.3);
    room.add(this.archStones(win.x, win.y, back + 0.02, win.half, win.straight, pale));
    put(this.block(2.35, 0.14, 0.6, wood), win.x, win.y - 0.05, back + 0.12);
    const clay = this.toonMaterial({ color: '#c0683c' });
    const blue = this.toonMaterial({ color: '#4386c6' });
    const cream = this.toonMaterial({ color: '#f3e6c8' });
    room.add(this.jar(win.x - 0.42, win.y + 0.02, back + 0.12, 0.24, 0.36, clay));
    put(picture('daisies', 0.95, 0.665), win.x - 0.42, win.y + 0.62, back + 0.14);
    room.add(this.jar(win.x + 0.5, win.y + 0.02, back + 0.12, 0.17, 0.42, blue));

    // The hood over the stove, its mantel and what hangs from it.
    const hoodShape = this.own(new THREE.CylinderGeometry(0.95, 1.75, 2.9, 4, 1, true, Math.PI / 4));
    const uv = hoodShape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 2.9);
    const hoodMesh = put(new THREE.Mesh(hoodShape.toNonIndexed(), stone), 0.1, 4.05, back + 0.05);
    this.own(hoodMesh.geometry);
    hoodMesh.geometry.computeVertexNormals();
    hoodMesh.scale.z = 0.8;
    put(this.block(3, 0.24, 1.2, wood), 0.1, 2.56, back + 0.6);
    for (const x of [-1.15, 1.35]) put(this.block(0.22, 0.55, 0.6, dark, true), x, 2.2, back + 0.36);
    const mantel = 2.68;
    room.add(this.jar(-0.95, mantel, back + 1, 0.19, 0.42, clay), this.jar(1.15, mantel, back + 1, 0.17, 0.34, blue));
    const candle = put(this.turned([[0, 0], [0.06, 0], [0.06, 0.34], [0, 0.34]], cream, 10), 0.72, mantel + 0.03, back + 1.02);
    const dish = put(this.turned([[0, 0], [0.15, 0], [0.17, 0.05], [0, 0.04]], this.toonMaterial({ color: '#d98a4c' }), 14), candle.position.x, mantel, candle.position.z);
    put(new THREE.Mesh(this.own(new THREE.ConeGeometry(0.04, 0.14, 6)), this.own(new THREE.MeshBasicMaterial({ color: '#ffd668' }))), candle.position.x, mantel + 0.45, dish.position.z);
    for (const x of [-0.85, -0.5, 0.75, 1.1]) put(picture('ladle', 0.34, 0.935), x, 1.98, back + 1.05);

    // Shelves with cheeses, jars and bottles.
    const rind = this.toonMaterial({ color: '#efbf52' });
    const wheel = (x: number, y: number, r: number, h: number) => put(new THREE.Mesh(this.own(new THREE.CylinderGeometry(r, r, h, 22)), rind), x, y + h / 2, back + 0.42);
    for (const y of [1.25, 2.4]) {
      put(this.block(2.7, 0.11, 0.66, wood), 3.65, y, back + 0.4);
      for (const x of [2.55, 4.7]) put(this.block(0.1, 0.34, 0.42, dark, true), x, y - 0.2, back + 0.28);
    }
    wheel(2.72, 2.46, 0.3, 0.22);
    wheel(2.74, 2.68, 0.24, 0.2);
    room.add(this.jar(3.35, 2.46, back + 0.4, 0.22, 0.5, clay), this.jar(3.85, 2.46, back + 0.4, 0.18, 0.4, cream), this.jar(4.35, 2.46, back + 0.4, 0.2, 0.44, clay));
    const plates = this.turned([[0, 0], [0.16, 0], [0.3, 0.07], [0.27, 0.07], [0.15, 0.03]], cream, 20);
    for (let i = 0; i < 4; i++) put(plates.clone(), 2.76, 1.31 + i * 0.055, back + 0.42);
    const glass = this.toonMaterial({ color: '#bfe2ea' });
    for (const x of [3.25, 3.53, 3.81]) {
      put(this.turned([[0, 0], [0.1, 0], [0.11, 0.3], [0.05, 0.4]], cream, 12), x, 1.31, back + 0.42);
      put(this.turned([[0.055, 0.38], [0.05, 0.52], [0.065, 0.56], [0, 0.56]], glass, 12), x, 1.31, back + 0.42);
    }
    room.add(this.jar(4.22, 1.31, back + 0.4, 0.21, 0.48, blue));
    wheel(4.66, 1.31, 0.2, 0.24);
    for (const [id, x, w, h] of [['herbs', 2.75, 0.66, 0.88], ['herbs', 3.35, 0.54, 0.72], ['garlic', 4.35, 0.42, 0.924], ['herbs', -4.35, 0.66, 0.88]] as const) put(picture(id, w, h), x, 3.98 - h / 2, back + 0.34);

    // The stove: a block of masonry with three arches. The fire burns in the middle one.
    const { x: half, front: face, wall } = STOVE;
    const arches = [{ x: 0, half: 0.86, straight: 0.45 }, { x: -2.35, half: 0.68, straight: 0.42 }, { x: 2.35, half: 0.68, straight: 0.42 }];
    put(this.pierced(-half, floor, half, -0.16, arches.map((a) => this.arch(a.x, floor + 0.12, a.half, a.straight)), wall, stone), 0, 0, face - wall);
    const soot = this.toonMaterial({ color: '#33211c' });
    put(this.block(half * 2, 1.74, 0.1, soot), 0, floor + 0.87, face - 1.15);
    put(this.block(half * 2, 0.12, 0.7, stone), 0, floor + 0.06, face - 0.8);
    for (const x of [-1.35, 1.35]) put(this.block(0.4, 1.7, 0.7, soot), x, floor + 0.85, face - 0.8);
    for (const s of [-1, 1]) put(this.block(0.1, 1.74, face - back, stone), s * (half - 0.05), floor + 0.87, (face + back) / 2);
    for (const a of arches) room.add(this.archStones(a.x, floor + 0.12, face + 0.02, a.half, a.straight, pale));
    // The slab on top: its drawing is 13 × 3.5 units with the pot's ring at the middle, 1.9 from its back edge.
    const slabGeo = this.own(new THREE.PlaneGeometry(half * 2 + 0.16, face + 0.1 - (back + 0.1)));
    const slabUv = slabGeo.attributes.uv;
    const at = slabGeo.attributes.position;
    const middle = (face + 0.1 + back + 0.1) / 2;
    for (let i = 0; i < at.count; i++) slabUv.setXY(i, (at.getX(i) + 6.5) / 13, 1 - (middle - at.getY(i) + 1.9) / 3.5);
    if (pictures.top) pictures.top.wrapT = THREE.MirroredRepeatWrapping;
    const slab = put(new THREE.Mesh(slabGeo, this.toonMaterial({ map: pictures.top })), 0, 0, middle);
    slab.rotation.x = -Math.PI / 2;
    put(this.block(half * 2 + 0.16, 0.16, face + 0.08 - back, pale), 0, -0.085, (face + 0.08 + back) / 2);

    // Firewood in the side arches, burning logs in the middle one.
    const bark = this.toonMaterial({ color: '#6b4027' });
    const sawn = this.toonMaterial({ map: this.own(dots(12, 12, (x, y) => ['#e2b078', '#c98f58', '#e2b078', '#b87a46'][Math.floor(Math.hypot(x - 5.5, y - 5.5)) % 4])) });
    const log = this.own(new THREE.CylinderGeometry(0.125, 0.125, 0.75, 10).rotateX(Math.PI / 2));
    for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - (row % 2) - (row > 2 ? 1 : 0); i++) {
      const m = put(new THREE.Mesh(log, [bark, sawn, sawn]), s * 2.35 - 0.5 + i * 0.25 + (row % 2) * 0.125 + (row > 2 ? 0.13 : 0), floor + 0.25 + row * 0.215, face - 0.5 + hash2(row, i, 5) * 0.12);
      m.rotation.z = hash2(i, row, 6) * 3;
    }
    const ember = this.toonMaterial({ map: this.own(dots(24, 24, mottled(['#3a1d14', '#4b2618', '#ff7a1f', '#5a2d1a'], 2, 121))), glow: '#5a1c06' });
    const burning = this.own(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 10).rotateZ(Math.PI / 2));
    [[0, 0.24, 0.12, 0.08], [-0.05, 0.25, -0.16, -0.1], [0.05, 0.44, 0, 0.16]].forEach(([x, y, z, turn]) => {
      const m = put(new THREE.Mesh(burning, ember), x, floor + y, face - 0.45 + z);
      m.rotation.set(0, turn, turn);
    });

    // A butter churn on the right and a barrel on the left.
    const hoop = this.toonMaterial({ color: '#4d4a55' });
    const tub = (x: number, z: number, outline: readonly (readonly [number, number])[], rings: readonly (readonly [number, number])[]) => {
      const staves = this.toonMaterial({ map: this.own(dots(96, 32, (px, y) => (px % 8 === 0 ? '#6b3a1e' : ['#a8683a', '#b97842', '#c48650'][Math.floor(hash2(px >> 3, y >> 3, 131) * 3)]))) });
      put(this.turned(outline, staves, 24), x, floor, z);
      for (const [r, y] of rings) {
        const ring = put(this.ringShape(r, 0.03, hoop), x, floor + y, z);
        ring.rotation.x = Math.PI / 2;
      }
    };
    tub(4.5, 0.75, [[0, 0], [0.46, 0], [0.33, 1.25], [0.37, 1.28], [0.35, 1.36], [0, 1.4]], [[0.45, 0.16], [0.4, 0.66], [0.35, 1.12]]);
    put(new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 8)), wood), 4.5, floor + 1.95, 0.75);
    tub(-4.5, 0.55, [[0, 0], [0.42, 0], [0.54, 0.6], [0.44, 1.2], [0.38, 1.2], [0.38, 1.12], [0, 1.12]], [[0.45, 0.14], [0.53, 0.42], [0.53, 0.8], [0.46, 1.08]]);

    this.scene.add(this.solid(this.baked(room)));
    sky.castShadow = false;
    this.scene.add(sky);
  }

  /** The room never moves, so all of it with one skin becomes one mesh: a dozen draws instead of hundreds. */
  private baked(room: THREE.Group): THREE.Group {
    room.updateMatrixWorld(true);
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    room.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || !m.visible) return;
      const whole = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()) as THREE.BufferGeometry;
      whole.applyMatrix4(m.matrixWorld);
      const materials: THREE.Material[] = Array.isArray(m.material) ? m.material : [m.material];
      const groups = Array.isArray(m.material) ? whole.groups : [{ start: 0, count: whole.attributes.position.count, materialIndex: 0 }];
      for (const g of groups) {
        const piece = new THREE.BufferGeometry();
        for (const name of ['position', 'normal', 'uv']) {
          const a = whole.attributes[name];
          piece.setAttribute(name, new THREE.BufferAttribute((a.array as Float32Array).slice(g.start * a.itemSize, (g.start + g.count) * a.itemSize), a.itemSize));
        }
        const material = materials[g.materialIndex ?? 0];
        parts.set(material, [...(parts.get(material) ?? []), piece]);
      }
    });
    const group = new THREE.Group();
    for (const [material, pieces] of parts) group.add(new THREE.Mesh(this.own(mergeGeometries(pieces)), material));
    return group;
  }

  // ───────────────────────── Pointing ─────────────────────────

  private aim(clientX: number, clientY: number) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    return r;
  }

  /** The point of the milk under the pointer, in pot radii. */
  toPot(clientX: number, clientY: number): { x: number; y: number } | null {
    this.aim(clientX, clientY);
    const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -MILK_Y), new THREE.Vector3());
    return p && { x: p.x / MILK_R, y: p.z / MILK_R };
  }

  touches(thing: DairyThing, clientX: number, clientY: number): boolean {
    const r = this.aim(clientX, clientY);
    const p = HOME[thing].clone();
    p.y += THING_HEIGHT[thing] / 2;
    p.project(this.camera);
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
    if (s === null && made) this.results[made].rotation.y = (made === 'golden_butter' ? 0.3 : 0) + (this.calm ? 0 : Math.sin(time * 0.7) * 0.16);
    if (s) this.showBench(s, time, dt);
    else if (this.hand) this.hand.visible = false;
    this.renderer.render(this.scene, this.camera);
  }

  private moveCamera(shot: Shot, dt: number) {
    const k = this.first || this.calm ? 1 : 1 - Math.exp(-dt * 4.2);
    this.first = false;
    this.camera.position.lerp(shot.pos, k);
    this.look.lerp(shot.look, k);
    this.camera.lookAt(this.look);
  }

  private showBench(s: DairyState, time: number, dt: number) {
    const heatTo = s.phase === 'pour' ? 0 : s.phase === 'heat' ? (s.flame ? 1 : 0.3 * ramp(s.temp, DAIRY_HEAT.start, DAIRY_HEAT.low)) : 0.34;
    this.heat += (heatTo - this.heat) * Math.min(1, dt * 7);
    this.stirs += (s.stirs - this.stirs) * Math.min(1, dt * 5);
    if (s.stirs < this.stirs - 1) this.stirs = s.stirs;
    this.showFire(time);
    this.showMilk(s, time);
    this.drawGauge(s);
    this.stream.visible = false;
    this.grains.visible = false;
    this.showPouring(s);
    this.showSalt(s);
    this.showTools(s);
    this.showSteam(s, time);
    this.showHand(s, time);
    this.gauge.mesh.quaternion.copy(this.camera.quaternion);
  }

  private showFire(time: number) {
    if (this.flameMap) this.flameMap.offset.x = (Math.floor(time * 11) % 8) / 8;
    const flicker = 0.9 + 0.1 * Math.sin(time * 13) * Math.sin(time * 7.3);
    const [low, high] = this.flames;
    if (low) {
      low.visible = this.heat > 0.05;
      low.scale.set(0.72 + this.heat * 0.28, 0.3 + this.heat * 0.7, 1);
    }
    if (high) {
      high.visible = this.heat > 0.5;
      high.scale.y = Math.max(0.01, (this.heat - 0.4) / 0.6);
    }
    for (const g of this.glows) g.material.opacity = this.heat * 0.5 * flicker;
    this.fireLight.intensity = this.heat * 8 * flicker;
  }

  private showMilk(s: DairyState, time: number) {
    const u = this.milk.material.uniforms;
    const poured = s.phase === 'pour' ? (s.pouredAt === null ? 0 : ramp((s.t - s.pouredAt) / DAIRY_POUR_MS, 0.36, 0.76)) : 1;
    this.milk.visible = poured > 0;
    this.milk.position.y = LEVEL_EMPTY + (MILK_Y - LEVEL_EMPTY) * poured;
    this.milk.scale.setScalar(MILK_R * (0.82 + 0.18 * Math.sqrt(poured)));
    const stirring = s.phase === 'stir';
    const mass = ramp(this.stirs, 9, CHEESE_STIRS);
    const butter = ramp(this.stirs, CHEESE_STIRS, BUTTER_STIRS);
    u.uTime.value = time % 1000;
    u.uSwirl.value = s.swirl % (Math.PI * 2);
    u.uWarm.value = s.phase === 'heat' ? ramp(s.temp, 25, 38) : 0;
    u.uGold.value = s.phase === 'heat' && inGoldenRange(s.temp) ? 1 : 0;
    u.uSet.value = stirring ? 1 - ramp(this.stirs, 0, 2) : ramp(curdSet(s), 0.4, 1);
    u.uLumps.value = stirring ? ramp(this.stirs, 0, 2.5) : 0;
    u.uMass.value = mass * 1.01;
    u.uButter.value = butter;
    u.uStirring.value = stirring ? ramp(this.stirs, 0, 1.5) : 0;
    u.uSpoon.value.copy(this.spoonAt(s));
    for (let i = 0; i < DAIRY_CUTS; i++) {
      const c = s.cuts[i];
      u.uCutAge.value[i] = c ? clamp01((s.t - c.at) / 1200) : -1;
      if (c) u.uCuts.value[i].set(c.x0, c.y0, c.x1, c.y1);
    }
    this.mass.visible = stirring && mass > 0.02;
    const size = 0.2 + 0.42 * mass;
    this.mass.scale.set(size, size * 0.58, size);
    this.mass.position.y = MILK_Y - 0.02;
    this.mass.rotation.y = -s.swirl;
    this.mass.material.color.set('#fbf1d8').lerp(BUTTER, butter);
  }

  /** The spoon keeps outside what gathers in the middle. */
  private spoonAt(s: DairyState) {
    const r = Math.max(s.spoonR, 0.5 + 0.28 * ramp(this.stirs, 9, CHEESE_STIRS)) * MILK_R;
    return new THREE.Vector2(Math.cos(s.spoon) * r, Math.sin(s.spoon) * r);
  }

  /** The jug and the flask: over the pot, tip, pour, and back to their place. */
  private showPouring(s: DairyState) {
    const jug = s.phase === 'pour' && s.pouredAt !== null ? (s.t - s.pouredAt) / DAIRY_POUR_MS : null;
    this.things.jug.getObjectByName('milk')!.visible = s.phase === 'pour' && (jug === null || jug < 0.4);
    this.pour('jug', jug, { spout: [0.54, 1.3], over: [-0.3, 2.05], tilt: -1.45, width: 0.085, color: '#fff8e4', level: this.milk.position.y });
    const flask = s.phase === 'curd' && s.setAt !== null ? (s.t - s.setAt) / DAIRY_RENNET_MS : null;
    this.things.rennet.getObjectByName('cork')!.visible = s.phase === 'pour' || s.phase === 'heat' || (s.phase === 'curd' && (s.setAt === null || (flask ?? 0) < 0.12));
    this.pour('rennet', flask, { spout: [-0.1, 0.67], over: [0.3, 2.15], tilt: 2.1, width: 0.035, color: '#e2f0a0', level: MILK_Y });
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
    if (from <= to) return;
    this.stream.visible = true;
    this.stream.material.color.set(o.color);
    this.stream.scale.set(o.width, from - to, o.width);
    this.stream.position.set(o.over[0], (from + to) / 2, 0);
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

  /** Lays a flat picture along a line, its lower end at `tip`, turned to the camera as far as that allows. */
  private lay(mesh: THREE.Mesh | null, tip: THREE.Vector3, way: THREE.Vector3) {
    if (!mesh) return;
    const y = way.clone().normalize();
    const x = y.clone().cross(this.camera.position.clone().sub(tip)).normalize();
    mesh.position.copy(tip);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  }

  private showTools(s: DairyState) {
    if (s.phase === 'stir') {
      const at = this.spoonAt(s);
      this.lay(this.spoon, new THREE.Vector3(at.x, MILK_Y - 0.26, at.y), new THREE.Vector3(0.7, 1, -0.3));
    } else this.lay(this.spoon, new THREE.Vector3(-1.25, 0.06, 1.28), new THREE.Vector3(-1, 0, -0.03));
    const k = s.knife;
    if (k) {
      const [x, z] = [k.x, k.y].map((v) => v * MILK_R);
      this.lay(this.knife, new THREE.Vector3(x, MILK_Y - 0.14, z), new THREE.Vector3(0.5, 1, 0.42));
    } else this.lay(this.knife, new THREE.Vector3(1.75, 0.06, -0.35), new THREE.Vector3(1, 0, 0.16));
  }

  private showSteam(s: DairyState, time: number) {
    const amount = s.phase === 'pour' ? 0 : s.phase === 'heat' ? ramp(s.temp, 26, 40) : 0.45;
    // From above the steam would hide the work.
    const thin = dairyView(s) === 'top' ? 0.35 : 1;
    this.puffs.forEach((p, i) => {
      const life = (time * 0.34 + i / this.puffs.length) % 1;
      p.visible = amount > 0.05 && i < this.puffs.length * (0.4 + amount * 0.6);
      p.position.set((hash2(i, 1, 3) - 0.5) * 1.5 + Math.sin(time * 1.3 + i * 2) * 0.12, MILK_Y + 0.55 + life * 1.5, (hash2(i, 2, 3) - 0.5) * 0.9);
      p.scale.setScalar(0.5 + life * 0.8);
      p.material.opacity = amount * thin * 0.6 * Math.min(1, life * 5) * (1 - life);
      p.quaternion.copy(this.camera.quaternion);
    });
  }

  /** The gloved hand shows what to do next, in place of words. */
  private showHand(s: DairyState, time: number) {
    if (!this.hand) return;
    const at = this.hand.position;
    const bob = Math.abs(Math.sin(time * 3.4)) * 0.16;
    const over = (id: DairyThing) => at.set(HOME[id].x, THING_HEIGHT[id] - 0.12 + bob, HOME[id].z);
    let show = true;
    if (s.phase === 'pour' && s.pouredAt === null) over('jug');
    else if (s.phase === 'heat' && !s.flame && s.temp < DAIRY_HEAT.low) at.set(0.1, -0.75 + bob, 1.8);
    else if (s.phase === 'curd' && s.setAt === null) over('rennet');
    else if (s.phase === 'curd' && curdSet(s) >= 1 && s.cuts.length < DAIRY_CUTS && !s.knife) {
      const [x0, y0, x1, y1] = DAIRY_CUT_LINES[s.cuts.length];
      const t = ramp((time * 0.75) % 1, 0.12, 0.85);
      at.set((x0 + (x1 - x0) * t) * MILK_R, MILK_Y, (y0 + (y1 - y0) * t) * MILK_R);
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

  dispose() {
    this.gone = true;
    this.resize.disconnect();
    for (const o of this.owned) o.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

const BUTTER = new THREE.Color('#f9d566');
