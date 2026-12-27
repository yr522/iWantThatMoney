/**
 * The dairy bench in 3D (docs/35 §10-12), built like the fields: a real room of plain shapes under hand-drawn pixel skins, with
 * the pot, the jars, the spoon and what is made as shapes. Only the fire, the knife, the salt scoop and what hangs on the wall
 * are flat pictures. What the milk turns into is smooth, in plain gradients: small dots and lumps look unpleasant on food.
 * It keeps no rules: every frame is drawn from the `dairyGame` state. The stove's top is y = 0 with the pot in the middle;
 * one unit is about the pot's radius.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RanchCraftId } from '@moratorium/shared';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_HEAT, DAIRY_JUG, DAIRY_JUG_FULL, DAIRY_LINE_SLACK, DAIRY_RENNET_MS, DAIRY_SALT_MS, atPourLine, curdReady, curdSet, dairyView, inGoldenRange, jugPose, milkFlow, type DairyState,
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
  jug: new THREE.Vector3(DAIRY_JUG.home.x, 0, 0.2), rennet: new THREE.Vector3(1.6, 0, 1.1), salt: new THREE.Vector3(2.55, 0, 0.45),
};
const THING_HEIGHT: Record<DairyThing, number> = { jug: 1.5, rennet: 0.9, salt: 0.75 };
/** How far from a thing's middle a press still counts, in screen pixels. */
const TOUCH_PX = 74;

interface Shot { pos: THREE.Vector3; look: THREE.Vector3 }
const SHOTS: Record<'near' | 'fire' | 'top' | 'result', Shot> = {
  near: { pos: new THREE.Vector3(0, 5.4, 5.5), look: new THREE.Vector3(0, 1.12, 0) },
  fire: { pos: new THREE.Vector3(0, 2.5, 8.3), look: new THREE.Vector3(0, 0.2, 0.6) },
  top: { pos: new THREE.Vector3(0, 8.2, 3), look: new THREE.Vector3(0, 0.75, 0.1) },
  result: { pos: new THREE.Vector3(0, 3.5, 5.6), look: new THREE.Vector3(0, 0.45, 0) },
};
/** The pot's inside: height, radius. */
const POT_INSIDE = [[0.3, 0.3], [0.42, 0.8], [0.7, 0.96], [1, 1], [1.4, 1]] as const;
/** Fresh milk is pure white; it turns ivory as it sets (from the user's photos of fresh cheese and butter). */
const FRESH = { uShade: '#d5d9de', uCream: '#f1f3f5', uLight: '#fbfcfd', uWhite: '#ffffff' } as const;
const SET = { uShade: '#d9bd84', uCream: '#f1e1b9', uLight: '#faf1d9', uWhite: '#fffdf5' } as const;
/** Stars in one burst, and how long it lasts. */
const STARS = 17;
const STAR_S = 1.25;
/** What was made falls onto the board: when it lets go, lands, and lands again after one bounce, in seconds. */
const DROP = { from: 0.45, land: 0.8, rest: 1.18, height: 3.4, bounce: 0.34 } as const;
/** Dots across the picture of the cuts. */
const CUT_DOTS = 384;
/** Half the picture's height at distance 1, and the narrowest shape that shows the whole bench at it. */
const HALF_TAN = Math.tan(THREE.MathUtils.degToRad(16.5));
const FULL_ASPECT = 1.5;

/** The room, and the block of the stove in it. */
const ROOM = { x: 5.3, back: -2.6, front: 7, floor: -1.9, top: 5.6 };
const STOVE = { x: 3.75, front: 1.6, wall: 0.5 };
/** Dots a unit on walls, floor and stove. */
const SKIN_DOTS = 40;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const potRadius = (y: number) => {
  const i = Math.max(1, POT_INSIDE.findIndex(([h]) => h >= y));
  const [[h0, r0], [h1, r1]] = [POT_INSIDE[i - 1], POT_INSIDE[i]];
  return r0 + (r1 - r0) * clamp01((y - h0) / (h1 - h0));
};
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

/** Four-pointed stars that fly outwards and go out. */
const STAR_VERTEX = /* glsl */ `
  attribute vec3 aWay;
  attribute vec2 aKind;
  uniform float uAge, uScale;
  varying float vLight, vTone;
  void main() {
    float t = clamp((uAge - aKind.y * 0.12) / (1.0 - aKind.y * 0.12), 0.0, 1.0);
    float gone = 1.0 - pow(1.0 - t, 3.0);
    vec3 p = position + aWay * gone;
    p.y -= 0.5 * t * t;
    vLight = step(0.001, t) * (1.0 - t * t);
    vTone = aKind.x;
    vec4 at = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * at;
    gl_PointSize = uScale * (0.12 + 0.13 * aKind.x) * (0.5 + 0.5 * sin(t * 3.14159)) * (0.8 + 0.2 * sin(t * 26.0 + aKind.x * 20.0)) / -at.z;
  }`;
const STAR_FRAGMENT = /* glsl */ `
  varying float vLight, vTone;
  void main() {
    vec2 p = abs((floor(gl_PointCoord * 13.0) + 0.5) / 13.0 * 2.0 - 1.0);
    float star = sqrt(p.x) + sqrt(p.y);
    if (star > 1.02) discard;
    gl_FragColor = vec4(mix(mix(vec3(1.0, 0.62, 0.12), vec3(1.0, 0.8, 0.3), vTone), vec3(1.0, 0.98, 0.86), step(star, 0.8)), vLight);
    #include <colorspace_fragment>
  }`;

export class DairyScene {
  /** What was made has landed on its board: 1, then 2 after the bounce. */
  onLand: ((time: 1 | 2) => void) | null = null;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(33, 1.56, 0.1, 40);
  private readonly look = SHOTS.near.look.clone();
  private readonly owned: { dispose(): void }[] = [];
  private readonly ray = new THREE.Raycaster();
  private readonly resize: ResizeObserver;
  private readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private readonly toon: THREE.DataTexture;
  private readonly bench = new THREE.Group();
  private readonly results: Record<RanchCraftId, THREE.Group>;
  private readonly things: Record<DairyThing, THREE.Object3D>;
  private readonly milk: THREE.Mesh<THREE.CircleGeometry, THREE.ShaderMaterial>;
  private readonly mass: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly stream: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private readonly line: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>;
  private readonly stars: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly grains: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly fireLight = new THREE.PointLight('#ff9a3c', 0, 6, 1.4);
  private readonly gauge: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; mesh: THREE.Mesh; drawn: string };
  private flames: THREE.Mesh[] = [];
  private flameMap: THREE.Texture | null = null;
  private glows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private puffs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly spoon: THREE.Group;
  private readonly cuts: { ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture; drawn: string };
  private knife: THREE.Mesh | null = null;
  private scoop: THREE.Mesh | null = null;
  private hand: THREE.Mesh | null = null;
  private heat = 0;
  private level = LEVEL_EMPTY;
  private perfects = 0;
  /** Seconds since it was made. */
  private shown = 0;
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
    this.stars = this.buildStars();
    this.bench.add(this.line, this.stream, this.grains, this.gauge.mesh);
    this.results = { artisan_cheese: this.buildCheese(), golden_butter: this.buildButter() };
    this.scene.add(this.stars, ...Object.values(this.results));
    this.solid(this.scene);
    this.line.castShadow = this.line.receiveShadow = this.mass.castShadow = this.mass.receiveShadow = this.milk.castShadow = this.stream.castShadow = this.gauge.mesh.castShadow = false;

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
    const foot = this.own(new THREE.CylinderGeometry(0.11, 0.07, 0.34, 8));
    for (const a of [0.5, 2.64, 4.71]) {
      const mesh = new THREE.Mesh(foot, iron);
      mesh.position.set(Math.cos(a) * 0.78, 0.17, Math.sin(a) * 0.78);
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

  private buildStars() {
    const geo = this.own(new THREE.BufferGeometry());
    const [from, way, kind] = [new Float32Array(STARS * 3), new Float32Array(STARS * 3), new Float32Array(STARS * 2)];
    for (let i = 0; i < STARS; i++) {
      const a = ((i + hash2(i, 1, 151) * 0.8) / STARS) * Math.PI * 2;
      const far = 0.49 + hash2(i, 2, 151) * 0.77;
      from.set([Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95], i * 3);
      way.set([Math.cos(a) * far, 0.25 + hash2(i, 3, 151) * 0.67, Math.sin(a) * far], i * 3);
      kind.set([hash2(i, 4, 151), hash2(i, 5, 151)], i * 2);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(from, 3));
    geo.setAttribute('aWay', new THREE.BufferAttribute(way, 3));
    geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 2));
    const stars = new THREE.Points(geo, this.own(new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { uAge: { value: 1 }, uScale: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false,
    })));
    stars.frustumCulled = false;
    stars.renderOrder = 9;
    stars.visible = false;
    return stars;
  }

  /** Stars spread out from a height above the stove. */
  private burst(y: number, size: number) {
    this.stars.position.y = y;
    this.stars.scale.setScalar(size);
    this.stars.material.uniforms.uAge.value = 0;
    this.stars.visible = true;
  }

  private showStars(dt: number) {
    const u = this.stars.material.uniforms;
    if (!this.stars.visible) return;
    u.uAge.value += dt / STAR_S;
    u.uScale.value = this.canvas.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.stars.visible = u.uAge.value < 1;
  }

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

  /** Plain and smooth, shaded only by a gradient over the shape. */
  private smooth(geo: THREE.BufferGeometry, tone: (p: THREE.Vector3) => number, from: string, to: string, side: THREE.Side = THREE.FrontSide) {
    const at = geo.attributes.position;
    const colors = new Float32Array(at.count * 3);
    const [a, b, c, p] = [new THREE.Color(from), new THREE.Color(to), new THREE.Color(), new THREE.Vector3()];
    for (let i = 0; i < at.count; i++) c.lerpColors(a, b, clamp01(tone(p.fromBufferAttribute(at, i)))).toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return new THREE.Mesh(this.own(geo), this.own(new THREE.MeshLambertMaterial({ vertexColors: true, side, color: new THREE.Color().setScalar(1.35), emissive: '#33260f' })));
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

  /** A wooden spoon, flat but solid. It runs along +y from the tip of its bowl, which opens towards +z. */
  private buildSpoon() {
    const spoon = new THREE.Group();
    const wood = this.toonMaterial({ map: this.own(dots(16, 64, (x, y) => ['#9a6034', '#ab6e3e', '#b97b48', '#a4683a'][Math.floor(hash2(x >> 1, y >> 4, 141) * 4)])) });
    const inside = this.toonMaterial({ color: '#8a532c', side: THREE.DoubleSide });
    const bowl = this.turned([[0, 0], [0.13, 0.015], [0.22, 0.07], [0.25, 0.14], [0.215, 0.14]], wood, 28);
    const hollow = this.turned([[0.215, 0.14], [0.18, 0.085], [0.1, 0.05], [0, 0.045]], inside, 28);
    for (const m of [bowl, hollow]) {
      m.rotation.x = Math.PI / 2;
      m.scale.z = 1.3;
      m.position.y = 0.32;
      spoon.add(m);
    }
    const handle = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.06, 0.075, 1.72, 12)), wood);
    handle.scale.z = 0.75;
    handle.position.set(0, 1.4, 0.09);
    const end = new THREE.Mesh(this.own(new THREE.SphereGeometry(0.085, 14, 10)), wood);
    end.scale.z = 0.75;
    end.position.set(0, 2.27, 0.09);
    const band = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.072, 0.074, 0.07, 12)), this.toonMaterial({ color: '#d98a4c' }));
    band.scale.z = 0.8;
    band.position.set(0, 1.95, 0.09);
    spoon.add(handle, end, band);
    this.bench.add(spoon);
    return spoon;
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
    const milk = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.34, 20)), this.own(new THREE.MeshBasicMaterial({ color: '#fdfdfe' })));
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

  /** A round of wood under what was made. */
  private board() {
    const group = new THREE.Group();
    const wood = this.own(dots(96, 96, (x, y) => (y % 19 === 0 ? '#7a4524' : ['#b97842', '#c88850', '#d69a60', '#c17f49'][Math.floor(hash2((x + (y % 19) * 3) >> 3, y >> 1, 91) * 4)])));
    const board = new THREE.Mesh(this.own(new THREE.CylinderGeometry(1.95, 1.9, 0.18, 48)), [this.toonMaterial({ color: '#96592f' }), this.toonMaterial({ map: wood }), this.toonMaterial({ color: '#7a4524' })]);
    board.position.y = 0.1;
    group.add(board);
    group.visible = false;
    return group;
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

  /** What falls onto the board; it is squeezed towards its foot when it lands. */
  private food(y: number, ...parts: THREE.Object3D[]) {
    const food = new THREE.Group();
    food.name = 'food';
    food.userData.y = y;
    food.add(...parts);
    return food;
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
    const slab = (w: number, h: number, d: number) => this.smooth(new RoundedBoxGeometry(w, h, d, 4, 0.035), (p) => 0.5 + p.y / h + (p.x / w) * 0.15, '#f4c348', '#fff0a8');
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
    } else if (made) this.showResult(made, dt);
    this.showStars(dt);
    if (!s && this.hand) this.hand.visible = false;
    this.renderer.render(this.scene, this.camera);
  }

  /** It drops onto the board, bounces once and settles; the board and the view take the blow. */
  private showResult(made: RanchCraftId, dt: number) {
    const group = this.results[made];
    const food = group.getObjectByName('food')!;
    const before = this.shown;
    const t = (this.shown += this.first ? 0 : dt);
    const { from, land, rest, height, bounce } = DROP;
    const passed = (at: number) => before < at && t >= at;
    if (passed(land)) {
      this.burst(0.35, 1.25);
      this.onLand?.(1);
    }
    if (passed(rest)) this.onLand?.(2);
    let up = 0;
    if (!this.calm) {
      if (t < land) up = height * (1 - clamp01((t - from) / (land - from)) ** 2);
      else if (t < rest) up = 4 * bounce * ((t - land) / (rest - land)) * (1 - (t - land) / (rest - land));
    }
    // Pressed flat at each landing, then swinging back to its shape.
    const spring = (at: number, much: number) => (t < at ? 0 : much * Math.exp(-(t - at) * 11) * Math.cos((t - at) * 24));
    const press = this.calm ? 0 : spring(land, t < rest ? 0.2 : 0) + spring(rest, 0.09);
    food.visible = this.calm || t >= from;
    food.position.y = food.userData.y + up;
    food.scale.set(1 + press * 0.45, 1 - press, 1 + press * 0.45);
    const blow = this.calm ? 0 : spring(land, 0.09) + spring(rest, 0.03);
    group.position.y = -blow * 0.5;
    this.camera.position.y += blow * 0.55;
    group.rotation.y = (made === 'golden_butter' ? 0.3 : 0) + (this.calm || t < rest ? 0 : Math.sin((t - rest) * 0.7) * 0.16);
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
  private lay(mesh: THREE.Object3D | null, tip: THREE.Vector3, way: THREE.Vector3, lies = false) {
    if (!mesh) return;
    const y = way.clone().normalize();
    const x = y.clone().cross(lies ? new THREE.Vector3(0, 1, 0) : this.camera.position.clone().sub(tip)).normalize();
    mesh.position.copy(tip);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  }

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

  dispose() {
    this.gone = true;
    this.resize.disconnect();
    for (const o of this.owned) o.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}

const TINT = new THREE.Color();
const BUTTER = new THREE.Color('#f9d566');
