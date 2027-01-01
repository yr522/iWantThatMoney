/** The same room, camera, tools and landing animation serve both the dairy and the plaza kitchen. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { hash2, pixelTexture } from './fieldTiles';
import { StarBurstFx, starPixelScale } from './starBurstFx';
import { pictureUrl } from './pictures';
import { DAIRY_PICTURES, dairyPicture, type DairyPictureId } from './ranchSprites';

interface Shot { pos: THREE.Vector3; look: THREE.Vector3 }
export const SHOTS: Record<'near' | 'fire' | 'top' | 'result', Shot> = {
  near: { pos: new THREE.Vector3(0, 5.4, 5.5), look: new THREE.Vector3(0, 1.12, 0) },
  fire: { pos: new THREE.Vector3(0, 2.5, 8.3), look: new THREE.Vector3(0, 0.2, 0.6) },
  top: { pos: new THREE.Vector3(0, 8.2, 3), look: new THREE.Vector3(0, 0.75, 0.1) },
  result: { pos: new THREE.Vector3(0, 3.5, 5.6), look: new THREE.Vector3(0, 0.45, 0) },
};
/** What was made falls onto the board: when it lets go, lands, and lands again after one bounce, in seconds. */
const DROP = { from: 0.45, land: 0.8, rest: 1.18, height: 3.4, bounce: 0.34 } as const;
/** Half the picture's height at distance 1, and the narrowest shape that shows the whole bench at it. */
const HALF_TAN = Math.tan(THREE.MathUtils.degToRad(16.5));
const FULL_ASPECT = 1.5;

/** The room, and the block of the stove in it. */
const ROOM = { x: 5.3, back: -2.6, front: 7, floor: -1.9, top: 5.6 };
const STOVE = { x: 3.75, front: 1.6, wall: 0.5 };
/** Dots a unit on walls, floor and stove. */
const SKIN_DOTS = 40;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export function dots(w: number, h: number, color: (x: number, y: number) => string | null, repeat = false): THREE.CanvasTexture {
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
export const mottled = (tones: readonly string[], cell: number, seed: number) => (x: number, y: number) =>
  tones[Math.floor((hash2(Math.floor(x / cell), Math.floor(y / cell), seed) * 0.6 + hash2(Math.floor((x + 2) / (cell * 2)), Math.floor((y + 1) / (cell * 2)), seed + 1) * 0.4) * tones.length)];

// ───────────────────────── Smooth textures ─────────────────────────
// Food, wood, copper and glaze are painted with continuous noise and filtered linearly with mipmaps, so they never
// show square blocks. `dots()` stays for the dairy's own small pixel pieces.

/** sRGB colour, 0–255 per channel. */
export type Rgb = readonly [number, number, number];
/** One texel being painted: sRGB 0–255 and straight alpha 0–255. Starts as opaque black. */
export interface Texel { r: number; g: number; b: number; a: number }
export type Painter = (x: number, y: number, out: Texel) => void;

export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Writes the mix of two colours into `out` (alpha untouched). */
export function mixInto(out: Texel, a: Rgb, b: Rgb, t: number) {
  const k = clamp01(t);
  out.r = a[0] + (b[0] - a[0]) * k;
  out.g = a[1] + (b[1] - a[1]) * k;
  out.b = a[2] + (b[2] - a[2]) * k;
}
/** Reads a colour ramp at a fractional index, blending between neighbouring stops. */
export function rampInto(out: Texel, stops: readonly Rgb[], at: number) {
  const i = Math.max(0, Math.min(stops.length - 1, at));
  const lo = Math.floor(i);
  mixInto(out, stops[lo], stops[Math.min(stops.length - 1, lo + 1)], i - lo);
}
export const smoothstep = (e0: number, e1: number, v: number) => {
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const wrap = (i: number, period: number) => (period > 0 ? ((i % period) + period) % period : i);
/**
 * Continuous value noise in 0..1 with a smooth (quintic) blend between lattice points one unit apart.
 * With `periodX`/`periodY` (in lattice units) it repeats exactly, for textures that wrap around a turned shape.
 */
export function smoothNoise2D(x: number, y: number, seed = 0, periodX = 0, periodY = 0): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const x0 = wrap(ix, periodX), x1 = wrap(ix + 1, periodX), y0 = wrap(iy, periodY), y1 = wrap(iy + 1, periodY);
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}
/** A few octaves of smoothNoise2D, normalised to 0..1. Periods double with each octave so tiling survives. */
export function smoothFbm2D(x: number, y: number, seed = 0, octaves = 4, periodX = 0, periodY = 0): number {
  let sum = 0, amp = 0.5, total = 0, f = 1;
  for (let o = 0; o < octaves; o++) {
    sum += smoothNoise2D(x * f, y * f, seed + o * 31, periodX * f, periodY * f) * amp;
    total += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / total;
}

function paint(w: number, h: number, draw: Painter): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const out: Texel = { r: 0, g: 0, b: 0, a: 255 };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    out.r = out.g = out.b = 0;
    out.a = 255;
    draw(x, y, out);
    const i = (y * w + x) * 4;
    d[i] = out.r; d[i + 1] = out.g; d[i + 2] = out.b; d[i + 3] = out.a; // Uint8ClampedArray rounds and clamps
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function filtered(tex: THREE.CanvasTexture, repeat: boolean) {
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** A colour map (sRGB) painted texel by texel; smooth at every distance. The caller owns and disposes it. */
export function smoothTexture(w: number, h: number, draw: Painter, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(paint(w, h, draw));
  tex.colorSpace = THREE.SRGBColorSpace;
  return filtered(tex, repeat);
}

/**
 * A scalar map (bump, roughness, alpha) from `value` in 0..1, kept in NoColorSpace. Painted through a canvas like
 * smoothTexture, so both have the same orientation on the same UVs.
 */
export function smoothDataTexture(w: number, h: number, value: (x: number, y: number) => number, repeat = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(paint(w, h, (x, y, o) => {
    o.r = o.g = o.b = clamp01(value(x, y)) * 255;
  }));
  tex.colorSpace = THREE.NoColorSpace;
  return filtered(tex, repeat);
}

export abstract class KitchenScene {
  /** What was made has landed on its board: 1, then 2 after the bounce. */
  onLand: ((time: 1 | 2) => void) | null = null;
  protected readonly renderer: THREE.WebGLRenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly camera = new THREE.PerspectiveCamera(33, 1.56, 0.1, 40);
  private readonly look = SHOTS.near.look.clone();
  private readonly owned: { dispose(): void }[] = [];
  protected readonly ray = new THREE.Raycaster();
  private readonly resize: ResizeObserver;
  protected readonly calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private readonly toon: THREE.DataTexture;
  /** Soft studio reflections for the PBR pieces only; scene.environment stays empty so toon and Lambert look as before. */
  private readonly env: THREE.Texture;
  /** A darker room with a bright window, a lamp on either side and sky above: what glaze and polished metal mirror. */
  private readonly shine: THREE.Texture;
  private boardSkin: { map: THREE.Texture; bump: THREE.Texture } | null = null;
  protected readonly bench = new THREE.Group();
  private readonly stars: StarBurstFx;
  protected readonly fireLight = new THREE.PointLight('#ff9a3c', 0, 6, 1.4);
  protected flames: THREE.Mesh[] = [];
  private flameMap: THREE.Texture | null = null;
  private glows: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private puffs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  protected knife: THREE.Mesh | null = null;
  protected scoop: THREE.Mesh | null = null;
  protected hand: THREE.Mesh | null = null;
  protected heat = 0;
  /** Seconds since it was made. */
  protected shown = 0;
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
    // A warm light from behind picks out the outline of the food against the room.
    const rim = new THREE.DirectionalLight('#ffe4bc', 0.85);
    rim.position.set(2.8, 5.5, -4.5);
    this.scene.add(rim);
    this.fireLight.position.set(0, -0.35, 2.3);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const studio = new RoomEnvironment();
    this.env = this.own(pmrem.fromScene(studio, 0.04).texture);
    studio.dispose();
    this.shine = this.own(this.brightWindow(pmrem));
    pmrem.dispose();

    this.stars = new StarBurstFx();
    this.own(this.stars.points.geometry);
    this.own(this.stars.points.material);
    this.scene.add(this.stars.points);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    void this.load();
  }

  private brightWindow(pmrem: THREE.PMREMGenerator) {
    const room = new THREE.Scene(), made: { dispose(): void }[] = [];
    const add = (geometry: THREE.BufferGeometry, color: string, strength: number, side: THREE.Side = THREE.DoubleSide) => {
      const material = new THREE.MeshBasicMaterial({ side });
      material.color.set(color).multiplyScalar(strength);
      made.push(geometry, material);
      const mesh = new THREE.Mesh(geometry, material);
      room.add(mesh);
      return mesh;
    };
    const panel = (w: number, h: number, x: number, y: number, z: number, color: string, strength: number) => {
      const m = add(new THREE.PlaneGeometry(w, h), color, strength);
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
    };
    add(new THREE.SphereGeometry(20, 32, 16), '#6b5444', 0.4, THREE.BackSide);
    // The window stands where a dish seen from the cook's side mirrors it; its bars keep the shine from being one flat patch.
    for (const x of [-4.1, -2.1]) for (const y of [5.9, 8.4, 11.2]) panel(1.75, 2.1, x, y, -7.5, '#fff6e6', 7);
    panel(0.9, 7, 9, 5, -3, '#ffdcae', 5);
    panel(1.4, 7, -10, 5, 2, '#fff0da', 6);
    panel(12, 5, 0, 5, 12, '#ffeed6', 2);
    panel(5, 1, 1, 11, 4, '#fff4e2', 4);
    const { texture } = pmrem.fromScene(room, 0.02);
    for (const o of made) o.dispose();
    return texture;
  }

  get canvas() {
    return this.renderer.domElement;
  }

  protected own<T extends { dispose(): void }>(o: T): T {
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

  protected toonMaterial(o: { color?: string; map?: THREE.Texture | null; side?: THREE.Side; glow?: string }) {
    const m = this.own(new THREE.MeshToonMaterial({ gradientMap: this.toon, color: o.color ?? '#ffffff', map: o.map ?? null, side: o.side ?? THREE.FrontSide }));
    if (o.glow) m.emissive.set(o.glow);
    return m;
  }

  /** Physically based: for wood, copper, glaze and food that should catch soft highlights. */
  pbrMaterial(o: {
    color?: string; map?: THREE.Texture | null; bumpMap?: THREE.Texture | null; bumpScale?: number;
    roughness?: number; metalness?: number; side?: THREE.Side; glow?: string; reflect?: number;
    /** Glaze over it, 0 to 1. Given at all, it mirrors the window and the lamps instead of the soft room: for dishes and polished metal. */
    gloss?: number;
    transparent?: boolean; alphaMap?: THREE.Texture | null; opacity?: number; depthWrite?: boolean;
    /** Lets a colour map shine a little by itself, so food keeps its vivid colour in the shade. */
    glowMap?: THREE.Texture | null; glowStrength?: number;
  }) {
    const look = {
      color: o.color ?? '#ffffff', map: o.map ?? null, bumpMap: o.bumpMap ?? null, bumpScale: o.bumpScale ?? 0.02,
      roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0, side: o.side ?? THREE.FrontSide,
      emissive: o.glowMap ? '#ffffff' : o.glow ?? '#000000', emissiveMap: o.glowMap ?? null, emissiveIntensity: o.glowMap ? o.glowStrength ?? 0.3 : 1,
      envMap: o.gloss === undefined ? this.env : this.shine, envMapIntensity: o.reflect ?? 0.35,
      transparent: o.transparent ?? false, alphaMap: o.alphaMap ?? null, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true,
    };
    return this.own(o.gloss ? new THREE.MeshPhysicalMaterial({ ...look, clearcoat: o.gloss, clearcoatRoughness: 0.1 }) : new THREE.MeshStandardMaterial(look));
  }

  /** A turned shape from its outline: distance from the middle, height. */
  protected turned(outline: readonly (readonly [number, number])[], material: THREE.Material, parts = 36) {
    return new THREE.Mesh(this.own(new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), parts)), material);
  }

  protected ringShape(radius: number, tube: number, material: THREE.Material, arc = Math.PI * 2) {
    return new THREE.Mesh(this.own(new THREE.TorusGeometry(radius, tube, 8, 22, arc)), material);
  }

  /** Everything solid throws a shadow and takes one. */
  protected solid<T extends THREE.Object3D>(o: T): T {
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
    });
    return o;
  }

  /** A round-bellied copper cauldron on three feet, sooty below, with a riveted band and iron rings. */
  protected buildPot() {
    const pot = new THREE.Group();
    // Burnished copper with soft hammer-worn tones, darkening into soot towards the fire. u wraps around the pot.
    const copperTones = ['#a94f26', '#bd5f2f', '#cc6d38', '#d97c44'].map(rgb), sootTones = ['#3a2420', '#4c2c22', '#5f3424'].map(rgb);
    const W = 512, H = 192, around = 16;
    const copper = this.own(smoothTexture(W, H, (x, y, o) => {
      const u = (x / W) * around, v = (y / H) * 6;
      const tone = smoothFbm2D(u, v, 31, 4, around);
      const sheen = 0.5 + 0.5 * Math.sin((y / H) * 38 + smoothFbm2D(u * 0.5, v, 32, 2, around / 2) * 5);
      rampInto(o, copperTones, tone * 3.3 + sheen * 0.35);
      const soot = smoothstep(0.62, 0.84, y / H + (smoothFbm2D(u * 0.6, 0, 33, 3, around * 0.6) - 0.5) * 0.18);
      if (soot > 0) {
        const s = { r: 0, g: 0, b: 0, a: 255 };
        rampInto(s, sootTones, smoothFbm2D(u * 1.5, v * 1.5, 34, 3, around * 1.5) * 2);
        o.r += (s.r - o.r) * soot; o.g += (s.g - o.g) * soot; o.b += (s.b - o.b) * soot;
      }
    }, false));
    copper.wrapS = THREE.RepeatWrapping;
    pot.add(this.turned([[0, 0.17], [0.42, 0.18], [0.76, 0.28], [1.0, 0.5], [1.12, 0.78], [1.1, 1.02], [1.03, 1.2], [1.04, 1.3]], this.pbrMaterial({ map: copper, metalness: 0.45, roughness: 0.38, reflect: 0.6 }), 44));
    const bright = this.pbrMaterial({ color: '#e58c4e', metalness: 0.5, roughness: 0.32, reflect: 0.6 });
    pot.add(this.turned([[1.03, 1.26], [1.15, 1.31], [1.17, 1.37], [1.12, 1.42], [1.03, 1.41], [1.0, 1.36]], bright, 44));
    pot.add(this.turned([[1.02, 1.4], [0.995, 1.2], [1.0, 1.0], [0.96, 0.7], [0.8, 0.42], [0, 0.3]], this.pbrMaterial({ color: '#a5532b', side: THREE.DoubleSide, metalness: 0.35, roughness: 0.5 }), 44));
    const iron = this.pbrMaterial({ color: '#55525d', metalness: 0.55, roughness: 0.5 });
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
    return pot;
  }

  protected burst(y: number, size: number) {
    this.stars.play(y, size);
  }

  protected showStars(dt: number) {
    this.stars.update(dt, starPixelScale(this.canvas.height, this.camera.fov));
  }

  /** Plain and smooth, shaded only by a gradient over the shape. */
  protected smooth(geo: THREE.BufferGeometry, tone: (p: THREE.Vector3) => number, from: string, to: string, side: THREE.Side = THREE.FrontSide) {
    this.tint(geo,tone,from,to);
    return new THREE.Mesh(this.own(geo), this.smoothMaterial(side));
  }

  protected smoothMaterial(side:THREE.Side=THREE.FrontSide) {
    return this.own(new THREE.MeshLambertMaterial({ vertexColors:true, side, color:new THREE.Color().setScalar(1.35), emissive:'#33260f' }));
  }

  protected butterTint(geo:THREE.BufferGeometry,w:number,h:number,offset=new THREE.Vector3()) {
    this.tint(geo,p=>0.5+(p.y+offset.y)/h+((p.x+offset.x)/w)*0.15,'#f4c348','#fff0a8');
  }

  private tint(geo:THREE.BufferGeometry,tone:(p:THREE.Vector3)=>number,from:string,to:string) {
    const at = geo.attributes.position;
    const colors = new Float32Array(at.count * 3);
    const [a, b, c, p] = [new THREE.Color(from), new THREE.Color(to), new THREE.Color(), new THREE.Vector3()];
    for (let i = 0; i < at.count; i++) c.lerpColors(a, b, clamp01(tone(p.fromBufferAttribute(at, i)))).toArray(colors, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  /** A wooden spoon, flat but solid. It runs along +y from the tip of its bowl, which opens towards +z. */
  protected buildSpoon() {
    const spoon = new THREE.Group();
    // Grain runs along the handle; u wraps around it.
    const tones = ['#9a6034', '#a4683a', '#ab6e3e', '#b97b48'].map(rgb);
    const grain = this.own(smoothTexture(64, 256, (x, y, o) => {
      const u = (x / 64) * 6, v = (y / 256) * 3;
      const warp = smoothFbm2D(u, v * 0.5, 142, 2, 6) * 2.5;
      rampInto(o, tones, (0.5 + 0.5 * Math.sin(u * 2.1 + warp * 3)) * 2.2 + smoothFbm2D(u, v * 4, 141, 3, 6) * 1.2);
    }));
    grain.wrapS = THREE.RepeatWrapping;
    const wood = this.pbrMaterial({ map: grain, roughness: 0.62 });
    const inside = this.pbrMaterial({ color: '#8a532c', side: THREE.DoubleSide, roughness: 0.66 });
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
    const band = new THREE.Mesh(this.own(new THREE.CylinderGeometry(0.072, 0.074, 0.07, 12)), this.pbrMaterial({ color: '#d98a4c', metalness: 0.5, roughness: 0.35, reflect: 0.6 }));
    band.scale.z = 0.8;
    band.position.set(0, 1.95, 0.09);
    spoon.add(handle, end, band);
    this.bench.add(spoon);
    return spoon;
  }

  protected buildJug() {
    const jug = new THREE.Group();
    // Cream glaze with a blue band between two pale lines, edges blended rather than stepped.
    const cream = ['#f0e2c4', '#f7ecd4', '#fdf6e4'].map(rgb), blue = rgb('#3f7dbb'), pale = rgb('#6fa9da');
    const glaze = this.own(smoothTexture(256, 128, (x, y, o) => {
      const v = (y + 0.5) / 128;
      rampInto(o, cream, smoothFbm2D((x / 256) * 8, v * 4, 61, 3, 8) * 2);
      const band = smoothstep(0.392, 0.405, v) * (1 - smoothstep(0.47, 0.483, v));
      const lines = Math.max(1 - smoothstep(0.006, 0.014, Math.abs(v - 0.365)), 1 - smoothstep(0.006, 0.014, Math.abs(v - 0.53)));
      mixInto(o, [o.r, o.g, o.b], pale, lines);
      mixInto(o, [o.r, o.g, o.b], blue, band);
    }));
    glaze.wrapS = THREE.RepeatWrapping;
    const skin = this.pbrMaterial({ map: glaze, side: THREE.DoubleSide, roughness: 0.28, reflect: 0.5 });
    jug.add(this.turned([[0, 0], [0.36, 0], [0.42, 0.05], [0.56, 0.35], [0.55, 0.6], [0.4, 0.92], [0.34, 1.08], [0.42, 1.28], [0.38, 1.28], [0.3, 1.08]], skin, 28));
    const lip = new THREE.Mesh(this.own(new THREE.ConeGeometry(0.17, 0.34, 10, 1, true)), skin);
    lip.position.set(0.4, 1.17, 0);
    lip.rotation.set(Math.PI, 0, 0.35);
    const handle = this.ringShape(0.31, 0.06, this.pbrMaterial({ color: '#4a89c6', roughness: 0.28, reflect: 0.5 }), Math.PI);
    handle.position.set(-0.42, 0.82, 0);
    handle.rotation.z = Math.PI / 2;
    const milk = new THREE.Mesh(this.own(new THREE.CircleGeometry(0.34, 20)), this.own(new THREE.MeshStandardMaterial({ color: '#fffdf7', roughness: 0.14, envMap: this.env, envMapIntensity: 0.4 })));
    milk.name = 'milk';
    milk.rotation.x = -Math.PI / 2;
    milk.position.y = 1.16;
    jug.add(lip, handle, milk);
    return jug;
  }

  /** A round of wood under what was made. */
  protected board() {
    const group = new THREE.Group();
    const { map, bump } = (this.boardSkin ??= this.paintBoard());
    const board = new THREE.Mesh(this.own(new THREE.CylinderGeometry(1.95, 1.9, 0.18, 48)), [
      this.pbrMaterial({ color: '#96592f', roughness: 0.7 }),
      this.pbrMaterial({ map, bumpMap: bump, bumpScale: 0.02, roughness: 0.64, metalness: 0.02 }),
      this.pbrMaterial({ color: '#7a4524', roughness: 0.75 }),
    ]);
    board.position.y = 0.1;
    group.add(board);
    group.visible = false;
    return group;
  }

  /**
   * Five planks of straight-grained wood with soft seams, and a matching bump map. Painted once per scene and shared by
   * every board in it.
   */
  private paintBoard() {
    const size = 512, planks = 5;
    const tones = ['#b97842', '#c17f49', '#c88850', '#d69a60'].map(rgb), seamTone = rgb('#7a4524');
    const grainAt = (x: number, y: number) => {
      const u = x / size, v = y / size;
      const warp = smoothFbm2D(u * 2, v * 6, 92, 3) * 3;
      const rings = 0.5 + 0.5 * Math.sin(v * 150 + warp * 4 + smoothFbm2D(u * 1.5, v * 3, 93, 2) * 6);
      return rings * 0.55 + smoothFbm2D(u * 3, v * 60, 91, 3) * 0.45;
    };
    const seamAt = (y: number) => {
      const p = (y / size) * planks, local = p - Math.floor(p);
      return 1 - smoothstep(0.004, 0.028, Math.min(local, 1 - local));
    };
    const map = this.own(smoothTexture(size, size, (x, y, o) => {
      const plank = Math.floor((y / size) * planks);
      rampInto(o, tones, grainAt(x, y) * 2.6 + hash2(plank, 0, 95) * 0.9);
      mixInto(o, [o.r, o.g, o.b], seamTone, seamAt(y) * 0.85);
    }));
    const bump = this.own(smoothDataTexture(size, size, (x, y) => 0.55 + grainAt(x, y) * 0.35 - seamAt(y) * 0.5));
    return { map, bump };
  }

  /** What falls onto the board; it is squeezed towards its foot when it lands. */
  protected food(y: number, ...parts: THREE.Object3D[]) {
    const food = new THREE.Group();
    food.name = 'food';
    food.userData.y = y;
    food.add(...parts);
    return food;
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
    const glow = this.own(smoothTexture(64, 64, (x, y, o) => {
      const d = clamp01(1 - Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32);
      o.r = 255; o.g = 150; o.b = 50;
      o.a = 204 * d * d * (3 - 2 * d);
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
  protected block(w: number, h: number, d: number, material: THREE.Material, upright = false) {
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
  protected arch(x: number, y: number, half: number, straight: number): THREE.Path {
    const p = new THREE.Path();
    p.moveTo(x - half, y);
    p.lineTo(x + half, y);
    p.lineTo(x + half, y + straight);
    p.absarc(x, y + straight, half, 0, Math.PI, false);
    p.lineTo(x - half, y);
    return p;
  }

  /** A wall with openings, `depth` thick towards the player from `z`. */
  protected pierced(x0: number, y0: number, x1: number, y1: number, holes: THREE.Path[], depth: number, material: THREE.Material) {
    const shape = new THREE.Shape([new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)]);
    shape.holes = holes;
    return new THREE.Mesh(this.own(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 })), material);
  }

  /** Cut stones set around an arched opening. */
  protected archStones(x: number, y: number, z: number, half: number, straight: number, material: THREE.Material) {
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

  protected aim(clientX: number, clientY: number) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), this.camera);
    return r;
  }

  /** It drops onto the board, bounces once and settles; the board and the view take the blow. */
  protected showResult(group: THREE.Group, dt: number, rotation = 0) {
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
    group.rotation.y = rotation + (this.calm || t < rest ? 0 : Math.sin((t - rest) * 0.7) * 0.16);
  }

  protected moveCamera(shot: Shot, dt: number) {
    const k = this.first || this.calm ? 1 : 1 - Math.exp(-dt * 4.2);
    this.first = false;
    this.camera.position.lerp(shot.pos, k);
    this.look.lerp(shot.look, k);
    this.camera.lookAt(this.look);
  }

  protected showFire(time: number) {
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

  protected lay(mesh: THREE.Object3D | null, tip: THREE.Vector3, way: THREE.Vector3, lies = false) {
    if (!mesh) return;
    const y = way.clone().normalize();
    const x = y.clone().cross(lies ? new THREE.Vector3(0, 1, 0) : this.camera.position.clone().sub(tip)).normalize();
    mesh.position.copy(tip);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  }

  protected steam(time: number, amount: number, thin = 1, base=1.73, z=0, burst=0, host=this.bench as THREE.Object3D, smoke=0) {
    this.puffs.forEach((p, i) => {
      const life = (time * 0.34 + i / this.puffs.length) % 1;
      p.visible = amount > 0.05 && i < this.puffs.length * (0.4 + amount * 0.6);
      p.position.set((hash2(i, 1, 3) - 0.5) * 1.5 + Math.sin(time * 1.3 + i * 2) * 0.12, base + life * (1.5+burst), z + (hash2(i, 2, 3) - 0.5) * 0.9);
      p.scale.setScalar(0.5 + life * 0.8 + burst*0.65);
      if (p.parent!==host) host.add(p);
      p.material.color.setHex(smoke>0 ? 0x342e35 : 0xffffff);
      p.material.opacity = Math.min(1,amount * thin * 0.6 * Math.min(1, life * 5) * (1 - life));
      if (smoke>0) {
        p.position.z+=life*1.25;
        p.position.x+=Math.sin(i*2+time*2.2)*life*smoke;
        p.scale.multiplyScalar(1+smoke*0.65);
      }
      p.quaternion.copy(this.camera.quaternion);
    });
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
