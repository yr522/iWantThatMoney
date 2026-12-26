/**
 * Ambient field particles. Each kind is one instanced draw whose motion lives entirely in the vertex shader: grains
 * drift through a box that follows the player and wrap around its sides, so a handful of them fills a whole field.
 */
import * as THREE from 'three';

const BOX = new THREE.Vector3(30, 8, 26);
const SOURCE_BOX = new THREE.Vector3(8, 4, 5);
const FRAME = 12;

/** Four 12 x 12 frames per sprite. Digits are shades: 1 dark, 2 middle, 3 light, 4 white. */
const SPRITES = {
  leaf: [
    ['......3.', '...2333.', '..22331.', '.223312.', '.23312..', '.1312...', '11......'],
    ['........', '..2233..', '.223333.', '12222222', '.111111.', '........'],
    ['.3......', '.3332...', '.13322..', '.213322.', '..21332.', '...2131.', '......11'],
    ['...3....', '..233...', '..233...', '..123...', '..123...', '...1....'],
  ],
  petal: [
    ['..33..', '.3443.', '.3443.', '..32..'], ['......', '.3443.', '..32..'], ['.33...', '3443..', '.3432.', '..22..'], ['..3...', '..43..', '..42..', '..2...'],
  ],
  butterfly: [
    ['33...33', '3431343', '.34143.', '..313..', '.32123.', '.2...2.'], ['.3...3.', '.43134.', '..414..', '..313..', '..212..'],
    ['..3.3..', '..414..', '..414..', '..313..', '...1...'], ['.3...3.', '.43134.', '..414..', '..313..', '..212..'],
  ],
  dragonfly: [
    ['.44..44.', '..4334..', '11223331', '..4334..'], ['........', '.443344.', '11223331', '...33...'], ['........', '...44...', '11223331', '..4..4..'], ['........', '.443344.', '11223331', '...33...'],
  ],
  mote: [['.2.', '242', '.2.'], ['232', '343', '232'], ['.2.', '242', '.2.'], ['...', '.3.', '...']],
  dust: [['3'], ['3'], ['2'], ['2']],
  ember: [['33', '42'], ['34', '23'], ['3.', '.2'], ['4']],
  sparkle: [['..3..', '..4..', '34443', '..4..', '..3..'], ['.....', '..3..', '.343.', '..3..'], ['.....', '.....', '..4..'], ['.....', '..3..', '.343.', '..3..']],
  drop: [['3', '3', '4', '4'], ['2', '3', '4', '4'], ['3', '3', '4', '4'], ['2', '3', '3', '4']],
  streak: [['4', '4', '3', '3', '3', '2', '2', '2', '2', '1', '1'], ['4', '3', '3', '2', '2', '2', '1'], ['4', '4', '3', '3', '3', '2', '2', '2', '1'], ['4', '3', '3', '2', '2']],
  chaff: [['..33', '33..'], ['3333'], ['33..', '..33'], ['.3', '.3', '3.']],
  seed: [
    ['.4.4.4.', '4.444.4', '.44444.', '...3...', '...2...', '...1...'], ['..4.4.4', '.4444..', '4.443.4', '..2....', '.1.....'],
    ['.4.4.4.', '4.444.4', '.44444.', '...3...', '...2...', '...1...'], ['4.4.4..', '..4444.', '4.344.4', '....2..', '.....1.'],
  ],
  puff: [
    ['...2222...', '..222222..', '.22222222.', '2222222222', '.22222222.', '...2222...'], ['...2222...', '..222222..', '.22222222.', '2222222222', '.22222222.', '...2222...'],
    ['...2222...', '..222222..', '.22222222.', '2222222222', '.22222222.', '...2222...'], ['...2222...', '..222222..', '.22222222.', '2222222222', '.22222222.', '...2222...'],
  ],
} satisfies Record<string, string[][]>;

interface ParticleKind {
  sprite: keyof typeof SPRITES;
  count: number;
  /** Metres per second. */
  drift: [number, number, number];
  /** Side-to-side swing: metres and speed. */
  swing: [number, number];
  /** Size of one sprite pixel in metres. */
  px: number;
  fps: number;
  colors: string[];
  /** Shines by itself instead of taking the field's light. */
  glow?: boolean;
  /** Fades in and out, 0 = steady. */
  blink?: number;
  alpha?: number;
  /** Keeps to this height band. */
  y?: [number, number];
}

export const PARTICLES: Record<string, ParticleKind> = {
  leaf_green: { sprite: 'leaf', count: 46, drift: [0.55, -0.75, 0.2], swing: [0.7, 1.5], px: 0.032, fps: 5, colors: ['#7fb84f', '#9ccc5e', '#5e9a43', '#c3d667'] },
  leaf_autumn: { sprite: 'leaf', count: 40, drift: [0.6, -0.7, 0.22], swing: [0.8, 1.3], px: 0.033, fps: 5, colors: ['#e0892f', '#c9552a', '#edb53f', '#a63d2a'] },
  petal: { sprite: 'petal', count: 48, drift: [0.8, -0.5, 0.15], swing: [0.6, 1.7], px: 0.04, fps: 6, colors: ['#ffc4d8', '#ffe1ea', '#ffffff', '#ffb0c9'] },
  butterfly: { sprite: 'butterfly', count: 9, drift: [0.35, 0, 0.1], swing: [1.3, 0.9], px: 0.045, fps: 9, colors: ['#ffd25e', '#ff9ec4', '#a9c8ff', '#ffffff'], y: [0.6, 2.4] },
  dragonfly: { sprite: 'dragonfly', count: 8, drift: [0.9, 0, 0.12], swing: [1.0, 0.7], px: 0.05, fps: 16, colors: ['#58d3c7', '#e05b4f', '#6ea8ff'], y: [0.5, 1.9] },
  firefly: { sprite: 'mote', count: 44, drift: [0.12, 0.04, 0.05], swing: [1.0, 0.8], px: 0.045, fps: 4, colors: ['#d8ff7a', '#a8ffb0', '#fff08a'], glow: true, blink: 1.1, y: [0.4, 3.6] },
  crystal_mote: { sprite: 'sparkle', count: 50, drift: [0.03, 0.16, 0], swing: [0.3, 0.6], px: 0.036, fps: 4, colors: ['#8ff2ff', '#d6a8ff', '#ffffff'], glow: true, blink: 0.8 },
  ember: { sprite: 'ember', count: 46, drift: [0.12, 0.8, 0], swing: [0.35, 2.2], px: 0.036, fps: 8, colors: ['#ff9a3d', '#ffd070', '#ff6a2a'], glow: true, blink: 1.6 },
  dust: { sprite: 'dust', count: 90, drift: [0.1, -0.03, 0.04], swing: [0.3, 0.5], px: 0.032, fps: 1, colors: ['#ffe9c0', '#e6d3b0'], glow: true, blink: 0.5, alpha: 0.5 },
  pollen: { sprite: 'dust', count: 90, drift: [0.25, 0.05, 0.06], swing: [0.5, 0.8], px: 0.04, fps: 1, colors: ['#fff3a8', '#ffffff', '#f4ffb0'], glow: true, blink: 0.6, alpha: 0.75 },
  dandelion: { sprite: 'seed', count: 24, drift: [1.15, 0.06, 0.12], swing: [0.7, 1.1], px: 0.034, fps: 3, colors: ['#ffffff', '#fffbe6', '#eef6ff'], y: [0.5, 3.4] },
  sawdust: { sprite: 'chaff', count: 26, drift: [0.4, -0.35, 0.1], swing: [0.4, 2.0], px: 0.03, fps: 7, colors: ['#e2bd83', '#f0d5a5'] },
  chaff: { sprite: 'chaff', count: 40, drift: [1.1, -0.15, 0.1], swing: [0.4, 1.9], px: 0.036, fps: 7, colors: ['#f2d77e', '#ffe9ac', '#dfb552'] },
  drip: { sprite: 'drop', count: 26, drift: [0, -6.5, 0], swing: [0, 0], px: 0.032, fps: 1, colors: ['#9fd8f0', '#c9f0ff'], alpha: 0.75 },
  rain: { sprite: 'streak', count: 260, drift: [-1.6, -13, 0], swing: [0, 0], px: 0.036, fps: 1, colors: ['#b9cbe2', '#dbe7f5', '#94a9c6'], alpha: 0.5 },
  spray: { sprite: 'dust', count: 60, drift: [0.15, 0.5, 0.2], swing: [0.5, 1.8], px: 0.036, fps: 1, colors: ['#ffffff', '#d6f4ff'], blink: 1.4, alpha: 0.8, y: [0, 2.2] },
  mist: { sprite: 'puff', count: 20, drift: [0.35, 0, 0], swing: [0.8, 0.25], px: 0.42, fps: 1, colors: ['#dcefff', '#ffffff'], alpha: 0.1, blink: 0.2, y: [0.2, 1.3] },
};

function atlas(sprite: keyof typeof SPRITES): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = FRAME * 4;
  canvas.height = FRAME;
  const ctx = canvas.getContext('2d')!;
  // Shades are stored as grey and tinted per grain.
  const shade: Record<string, string> = { 1: '#6a6a6a', 2: '#b4b4b4', 3: '#e2e2e2', 4: '#ffffff' };
  SPRITES[sprite].forEach((rows, f) => {
    const w = Math.max(...rows.map((r) => r.length));
    const ox = f * FRAME + Math.floor((FRAME - w) / 2);
    const oy = Math.floor((FRAME - rows.length) / 2);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!shade[ch]) return;
      ctx.fillStyle = shade[ch];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

const VERTEX = /* glsl */ `
attribute vec4 aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform vec3 uDrift;
uniform float uPassed;
uniform vec2 uSwing;
uniform vec2 uBand;
uniform float uSize;
uniform float uFps;
uniform float uBlink;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float t = uTime * (0.75 + aSeed.w * 0.5);
  vec3 p = aSeed.xyz * uBox + uDrift * t;
  p.x -= uPassed;
  p.x += sin(t * uSwing.y + aSeed.w * 40.0) * uSwing.x;
  p.z += cos(t * uSwing.y * 0.8 + aSeed.x * 40.0) * uSwing.x * 0.5;
  vec3 low = uCenter - uBox * vec3(0.5, 0.0, 0.62);
  vec3 rel = mod(p - low, uBox);
  vec3 w = low + rel;
  if (uBand.y > 0.0) w.y = uCenter.y + mix(uBand.x, uBand.y, aSeed.y) + sin(t * uSwing.y * 1.7 + aSeed.z * 30.0) * 0.25;
  // Grains fade at the box sides, so none ever pops in.
  vec3 edge = min(rel, uBox - rel) / uBox;
  vAlpha = smoothstep(0.0, 0.08, min(edge.x, edge.z)) * (uBand.y > 0.0 ? 1.0 : smoothstep(0.0, 0.05, edge.y));
  if (uBlink > 0.0) vAlpha *= 0.5 + 0.5 * sin(uTime * uBlink * 2.0 + aSeed.w * 60.0);
  float frame = floor(mod(t * uFps + aSeed.z * 4.0, 4.0));
  vUv = vec2((uv.x + frame) / 4.0, uv.y);
  vColor = aColor;
  vec4 view = viewMatrix * vec4(w, 1.0);
  // Grains near the camera shrink instead of filling the screen.
  view.xy += position.xy * uSize * clamp(-view.z / 11.0, 0.25, 1.0);
  gl_Position = projectionMatrix * view;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uLight;
uniform float uAlpha;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 s = texture2D(uMap, vUv);
  if (s.a < 0.5 || vAlpha < 0.02) discard;
  gl_FragColor = vec4(s.rgb * vColor * uLight, vAlpha * uAlpha);
  #include <colorspace_fragment>
}`;

interface Emitter {
  key: string;
  sources?: readonly { x: number; z: number }[];
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  glow: boolean;
}

export class FieldParticles {
  private readonly group = new THREE.Group();
  private emitters: Emitter[] = [];
  private owned: { dispose(): void }[] = [];

  /** `density` thins everything out on weak devices. */
  constructor(scene: THREE.Scene, private readonly density = 1) {
    scene.add(this.group);
  }

  /** `sources` pins a kind to places; the one nearest to the player is shown. */
  setKinds(kinds: readonly string[], sources: ReadonlyMap<string, readonly { x: number; z: number }[]> = new Map()) {
    this.clear();
    kinds.forEach((key, k) => {
      const kind = PARTICLES[key];
      if (!kind) return;
      const n = Math.max(1, Math.round(kind.count * this.density));
      const geo = new THREE.InstancedBufferGeometry();
      const quad = new THREE.PlaneGeometry(1, 1);
      geo.index = quad.index;
      geo.setAttribute('position', quad.getAttribute('position'));
      geo.setAttribute('uv', quad.getAttribute('uv'));
      const seeds = new Float32Array(n * 4);
      const tints = new Float32Array(n * 3);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 4; j++) seeds[i * 4 + j] = Math.random();
        c.set(kind.colors[(i + k) % kind.colors.length]).toArray(tints, i * 3);
      }
      geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
      geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(tints, 3));
      geo.instanceCount = n;
      const map = atlas(kind.sprite);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 }, uPassed: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uBox: { value: sources.has(key) ? SOURCE_BOX : BOX }, uDrift: { value: new THREE.Vector3(...kind.drift) },
          uSwing: { value: new THREE.Vector2(...kind.swing) }, uBand: { value: new THREE.Vector2(...(kind.y ?? [0, 0])) },
          uSize: { value: kind.px * FRAME }, uFps: { value: kind.fps }, uBlink: { value: kind.blink ?? 0 },
          uMap: { value: map }, uLight: { value: new THREE.Color(1, 1, 1) }, uAlpha: { value: kind.alpha ?? 1 },
        },
        vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
        blending: kind.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.group.add(mesh);
      this.emitters.push({ key, mesh, mat, glow: kind.glow ?? false, sources: sources.get(key) });
      this.owned.push(geo, quad, mat, map);
    });
  }

  /** How much of a kind is to be seen now, for weather that comes and goes. */
  setStrength(key: string, share: number) {
    for (const e of this.emitters) {
      if (e.key !== key) continue;
      e.mat.uniforms.uAlpha.value = (PARTICLES[key].alpha ?? 1) * share;
      e.mesh.visible = share > 0.02;
    }
  }

  /**
   * `light` is the colour ordinary grains take: roughly what the air around the player looks like. `passed`: metres the
   * ground has moved to the left under them.
   */
  update(time: number, center: { x: number; y: number; z: number }, light: THREE.Color, passed = 0) {
    for (const e of this.emitters) {
      e.mat.uniforms.uTime.value = time;
      e.mat.uniforms.uPassed.value = passed % BOX.x;
      const from = e.sources?.reduce((a, b) => (Math.hypot(b.x - center.x, b.z - center.z) < Math.hypot(a.x - center.x, a.z - center.z) ? b : a));
      if (from) e.mat.uniforms.uCenter.value.set(from.x, 0, from.z);
      else e.mat.uniforms.uCenter.value.set(center.x, center.y, center.z);
      if (!e.glow) e.mat.uniforms.uLight.value.copy(light);
    }
  }

  private clear() {
    this.group.clear();
    for (const o of this.owned) o.dispose();
    this.owned = [];
    this.emitters = [];
  }

  dispose() {
    this.clear();
    this.group.removeFromParent();
  }
}
