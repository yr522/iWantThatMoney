/**
 * Four-pointed star burst shared by the dairy kitchen and the farm. One burst is one `THREE.Points` whose motion runs
 * entirely in the vertex shader (age 0..1), so playing it costs a uniform write. `StarBurstPool` keeps a few of them for
 * places where several bursts can overlap (a field of crops growing at once).
 */
import * as THREE from 'three';
import { hash2 } from './fieldTiles';

/** Stars in one burst, and how long it lasts. */
export const STAR_COUNT = 17;
export const STAR_SECONDS = 1.25;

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

/** The star positions are the same for every burst, so a pool can share one geometry. */
export function buildStarGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const [from, way, kind] = [new Float32Array(STAR_COUNT * 3), new Float32Array(STAR_COUNT * 3), new Float32Array(STAR_COUNT * 2)];
  for (let i = 0; i < STAR_COUNT; i++) {
    const a = ((i + hash2(i, 1, 151) * 0.8) / STAR_COUNT) * Math.PI * 2;
    const far = 0.49 + hash2(i, 2, 151) * 0.77;
    from.set([Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95], i * 3);
    way.set([Math.cos(a) * far, 0.25 + hash2(i, 3, 151) * 0.67, Math.sin(a) * far], i * 3);
    kind.set([hash2(i, 4, 151), hash2(i, 5, 151)], i * 2);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(from, 3));
  geo.setAttribute('aWay', new THREE.BufferAttribute(way, 3));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 2));
  return geo;
}

export function buildStarMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { uAge: { value: 1 }, uScale: { value: 1 } },
    transparent: true, depthWrite: false, depthTest: false,
  });
}

/** Pixels per world unit at distance 1, which is what turns the star size into screen pixels. */
export function starPixelScale(drawingBufferHeight: number, fovDeg: number): number {
  return drawingBufferHeight / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2)));
}

export class StarBurstFx {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly ownsGeometry: boolean;
  private size = 1;

  /** Current age 0..1 (1 when idle); the pool uses it to find the oldest burst. */
  get age(): number {
    return this.points.material.uniforms.uAge.value;
  }

  /** Pass a shared `geometry` to avoid one buffer per burst; without one the burst makes (and later frees) its own. */
  constructor(geometry?: THREE.BufferGeometry) {
    this.ownsGeometry = !geometry;
    this.points = new THREE.Points(geometry ?? buildStarGeometry(), buildStarMaterial());
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    this.points.visible = false;
  }

  get playing(): boolean {
    return this.points.visible;
  }

  /** Stars spread out from (x, y, z); `size` scales both the spread and the stars. */
  play(y: number, size: number, x = 0, z = 0): void {
    this.points.position.set(x, y, z);
    this.size = size;
    this.points.scale.setScalar(size);
    this.points.material.uniforms.uAge.value = 0;
    this.points.visible = true;
  }

  /** `pixelScale` comes from `starPixelScale`. */
  update(dt: number, pixelScale: number): void {
    if (!this.points.visible) return;
    const u = this.points.material.uniforms;
    u.uAge.value += dt / STAR_SECONDS;
    u.uScale.value = pixelScale * this.size;
    this.points.visible = u.uAge.value < 1;
  }

  dispose(): void {
    this.points.removeFromParent();
    if (this.ownsGeometry) this.points.geometry.dispose();
    this.points.material.dispose();
  }
}

/** A fixed number of bursts played in turn; when all are busy the oldest one is restarted rather than allocating more. */
export class StarBurstPool {
  private readonly geometry = buildStarGeometry();
  private readonly bursts: StarBurstFx[];

  constructor(parent: THREE.Object3D, size = 8) {
    this.bursts = Array.from({ length: size }, () => new StarBurstFx(this.geometry));
    for (const b of this.bursts) parent.add(b.points);
  }

  play(x: number, y: number, z: number, size: number): void {
    let burst = this.bursts.find((b) => !b.playing);
    if (!burst) burst = this.bursts.reduce((oldest, b) => (b.age > oldest.age ? b : oldest));
    burst.play(y, size, x, z);
  }

  update(dt: number, pixelScale: number): void {
    for (const b of this.bursts) b.update(dt, pixelScale);
  }

  dispose(): void {
    for (const b of this.bursts) b.dispose();
    this.geometry.dispose();
  }
}
