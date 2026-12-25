/**
 * The land around a hunting road: sky, hills, ground, plants and buildings. All of it moves past the fight in one group.
 * Every picture is one instanced draw plus one for its shadows, refilled each time the road has moved a few metres.
 */
import * as THREE from 'three';
import type { DungeonZoneId } from '@moratorium/shared';
import { FieldLight } from '../fieldLight';
import { glowTexture } from '../fieldFloors';
import { FieldParticles } from '../fieldParticles';
import { FieldShadows, shadowMatrix } from '../fieldShadows';
import { groundTexture, wallTexture } from '../fieldTiles';
import { pictureUrl } from '../pictures';
import type { GraphicsPreset } from '../graphicsQuality';
import { CLOUDS, cloudSrc, propSrc, stageOf, type HuntStage } from './stage';
import { MIRROR_GLSL, MIRROR_LAYER, RoadMirror } from './roadMirror';
import { banksOf, CELL, hash, rainAt, Roadside, wave, wetAt, type Placed } from './roadside';
import { riverMaterial, Shores } from './roadWater';

/** The road is remade in steps of this many metres. The ground's grid divides it. */
const STEP = 8;
const GROUND_FRONT = 14;
/** Beyond this shadows are too small and too hazy to be seen. */
const SHADOW_BACK = -30;
const CLOUD_LOOP = 560;
/** Level ground that can get wet ends here. */
const WET_BACK = -9;
/** The bright edge on whoever fights: metres, and strength. */
const RIM_WIDTH = 0.034;
const RIM = 1;

interface Kind {
  aspect: number;
  height: number;
  sink: number;
  mesh: THREE.InstancedMesh;
  shadow: THREE.InstancedMesh | null;
}

interface Column { y: number[]; z: number[]; top: number[] | null; /** Where it meets the water. */ banks: readonly [near: number, far: number] }

const M = new THREE.Matrix4();
const TINT = new THREE.Color();

/** How far to either side something at depth z can be seen. */
export type Reach = (z: number) => number;

export class RoadScenery {
  readonly light: FieldLight;
  /** Everything here stands beside the road, so skill effects need not look for it. */
  readonly group = new THREE.Group();
  readonly ready: Promise<void>;
  private readonly stage: HuntStage;
  private readonly road: Roadside;
  private readonly particles: FieldParticles;
  private readonly kinds = new Map<string, Kind>();
  private readonly ridges: (Kind | null)[] = [];
  private readonly clouds: { mesh: THREE.Mesh; x: number }[] = [];
  private readonly owned: { dispose(): void }[] = [];
  private readonly sky: THREE.Mesh;
  private readonly ground: THREE.Mesh;
  private readonly rows: number[];
  /** The ground's cross-section every metre along the road, kept while it is in reach. */
  private readonly columns = new Map<number, Column>();
  /** For the river, or for the road while it is wet. */
  private readonly mirror: RoadMirror | null = null;
  private readonly shores: Shores | null = null;
  private readonly wet = { value: 0 };
  private readonly rain = { value: 0 };
  private readonly beams: THREE.InstancedMesh | null = null;
  private readonly tint = new THREE.Color();
  private readonly air = new THREE.Color();
  private readonly fog: THREE.Fog;
  /** Distance the group's origin stands at. */
  private base = NaN;
  private span = 0;
  /** Metres of ground to either side of the group's origin. */
  private half = 0;
  /** Blurred plants right in front of the camera; only where their lower edge is out of sight. */
  private closeUps = false;
  private lamps: { x: number; y: number; z: number; color: string; r: number; i?: number; flicker?: boolean }[] = [];
  private disposed = false;

  constructor(
    scene: THREE.Scene,
    private readonly unitPlane: THREE.PlaneGeometry,
    private readonly shadows: FieldShadows,
    private readonly zoneId: DungeonZoneId,
    private readonly preset: GraphicsPreset,
    private readonly reach: Reach,
    renderer: THREE.WebGLRenderer,
  ) {
    const stage = (this.stage = stageOf(zoneId));
    this.road = new Roadside(stage, 7919 * (Number(zoneId[4]) + 1));
    this.light = new FieldLight(preset.lamps);
    this.light.setMood(stage, { lantern: 0.1, ...stage.air });
    // The sun stands behind the hills; a low one still shines a little from above.
    this.light.setRim(stage.sky.sun[0] * 1.3, 0.3 + stage.sky.sun[1], RIM_WIDTH);
    const river = stage.water && !stage.water.clouds ? stage.water : null;
    if (preset.mirror && (river || stage.showers)) this.mirror = new RoadMirror(renderer, river ? { y: river.y, far: river.from, near: river.to, spread: 0.05 } : { y: 0, far: WET_BACK, near: GROUND_FRONT, spread: 0.13 }, preset.mirror);
    this.particles = new FieldParticles(scene, preset.particles);
    this.particles.setKinds(stage.particles);
    scene.fog = this.fog = new THREE.Fog(stage.fog, stage.fogNear, stage.fogFar);
    scene.background = new THREE.Color(stage.sky.low);
    scene.add(this.group);

    this.sky = this.makeSky();
    scene.add(this.sky);
    this.rows = this.groundRows();
    this.ground = new THREE.Mesh(this.own(new THREE.BufferGeometry()), this.groundMaterial());
    this.ground.frustumCulled = false;
    this.ground.layers.enable(MIRROR_LAYER);
    this.sky.layers.enable(MIRROR_LAYER);
    // The dearest pixels come after the things in front of them, so what is hidden is never worked out.
    this.ground.renderOrder = 2;
    this.group.add(this.ground);
    if (stage.water) {
      const { y, from, to, clouds } = stage.water;
      if (river && this.mirror) this.shores = this.own(new Shores());
      const mat = clouds ? this.cloudSea(clouds) : this.mirror && this.shores ? riverMaterial(this.light, this.mirror, this.shores) : this.light.waterMaterial({ wall: '', mood: stage });
      const water = new THREE.Mesh(this.own(new THREE.PlaneGeometry(700, to - from).rotateX(-Math.PI / 2)), this.own(mat));
      water.position.set(0, y, (from + to) / 2);
      water.renderOrder = 1;
      water.userData.noVfxDepth = true;
      scene.add(water);
    }
    if (stage.beams) {
      const shaft = this.own(glowTexture(24, 48, (u, v) => Math.sin(Math.PI * u) ** 1.6 * Math.min(1, v * 2.2) * (1 - v * 0.35)));
      const mat = this.own(new THREE.MeshBasicMaterial({ map: shaft, color: stage.beams.color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      this.beams = new THREE.InstancedMesh(unitPlane, mat, 40);
      this.beams.frustumCulled = false;
      this.beams.renderOrder = 5;
      this.group.add(this.beams);
    }
    this.ready = this.loadPictures(scene);
  }

  private own<T extends { dispose(): void }>(o: T): T {
    this.owned.push(o);
    return o;
  }

  private async picture(src: string): Promise<THREE.Texture | null> {
    try {
      const tex = await new THREE.TextureLoader().loadAsync(pictureUrl(src));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.magFilter = THREE.NearestFilter;
      tex.anisotropy = 4;
      if (this.disposed) {
        tex.dispose();
        return null;
      }
      return this.own(tex);
    } catch {
      return null;
    }
  }

  private async loadPictures(scene: THREE.Scene) {
    const { stage, zoneId } = this;
    const closeKinds = new Set(stage.singles.filter((s) => s.band === 'close').map((s) => s.k));
    await Promise.all([
      ...Object.entries(stage.props).map(async ([k, p]) => {
        const map = await this.picture(propSrc(zoneId, k, p));
        if (!map) return;
        const mat = this.light.patch(this.own(new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide })), { sway: p.sway, glow: p.glow });
        this.kinds.set(k, this.makeKind(p.h, p.aspect, p.sink ?? 0.02, mat, p.flat || !this.preset.shadows ? null : map));
        if (closeKinds.has(k) && this.preset.closeUps) {
          const soft = this.own(softCopy(map));
          const near = this.own(new THREE.MeshBasicMaterial({ map: soft, color: 0x3a3f4a, transparent: true, opacity: 0.94, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }));
          const kind = this.makeKind(p.h, p.aspect, 0.22, near, null);
          kind.mesh.renderOrder = 8;
          kind.mesh.layers.disable(MIRROR_LAYER);
          this.kinds.set(`${k}~close`, kind);
        }
      }),
      ...stage.ridges.map(async (r, i) => {
        const map = await this.picture(propSrc(zoneId, r.k));
        if (map) this.ridges[i] = this.makeKind(r.h, r.aspect, 0, this.hazeMaterial(map, r.haze), null, false);
      }),
      ...(stage.sky.clouds ? CLOUDS : []).map(async (k, n) => {
        const map = await this.picture(cloudSrc(k));
        if (!map) return;
        const mat = this.own(new THREE.MeshBasicMaterial({ map, color: stage.sky.cloud, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
        const each = Math.max(1, Math.round(stage.sky.clouds / CLOUDS.length));
        for (let i = 0; i < each; i++) {
          const mesh = new THREE.Mesh(this.unitPlane, mat);
          const roll = (j: number) => hash(91, n * 10 + i, j);
          const h = 9 + roll(1) * 12;
          const image = map.image as HTMLImageElement;
          mesh.scale.set(h * (image.width / image.height) * (roll(2) < 0.5 ? -1 : 1), h, 1);
          mesh.position.set(0, 15 + roll(3) ** 1.6 * 72, -205 + roll(4) * 25);
          mat.side = THREE.DoubleSide;
          mesh.renderOrder = -8;
          mesh.layers.enable(MIRROR_LAYER);
          mesh.userData.noVfxDepth = true;
          scene.add(mesh);
          this.clouds.push({ mesh, x: ((n + i * CLOUDS.length + roll(5) * 0.8) / (each * CLOUDS.length)) * CLOUD_LOOP });
        }
      }),
    ]);
    this.base = NaN; // fills in what has just arrived
  }

  private makeKind(height: number, aspect: number, sink: number, mat: THREE.Material, shadowOf: THREE.Texture | null, tinted = true): Kind {
    const make = (material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(this.unitPlane, material, 8);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    const mesh = make(mat);
    mesh.layers.enable(MIRROR_LAYER);
    // Without colours from the start, the shader would be built again when the first one of its kind comes into sight.
    if (tinted) mesh.setColorAt(0, TINT.setScalar(1));
    return { height, aspect, sink, mesh, shadow: shadowOf && make(this.shadows.material(shadowOf)) };
  }

  /** Room for `n`; an instanced mesh cannot grow. */
  private roomFor(mesh: THREE.InstancedMesh, n: number): THREE.InstancedMesh {
    if (mesh.instanceMatrix.count >= n) return mesh;
    const bigger = new THREE.InstancedMesh(mesh.geometry, mesh.material, Math.ceil(n * 1.4));
    bigger.frustumCulled = false;
    bigger.renderOrder = mesh.renderOrder;
    bigger.layers.mask = mesh.layers.mask;
    this.group.remove(mesh);
    this.group.add(bigger);
    mesh.dispose();
    return bigger;
  }

  /** Far things keep their painted colours and sink into the haze from below. */
  private hazeMaterial(map: THREE.Texture, haze: number): THREE.MeshBasicMaterial {
    const mat = this.own(new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, fog: false, side: THREE.DoubleSide }));
    const uniforms = { uHaze: { value: new THREE.Color(this.stage.fog) }, uHazeBy: { value: haze }, uTone: { value: this.tint } };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = `uniform vec3 uHaze;\nuniform vec3 uTone;\nuniform float uHazeBy;\n${shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        '#include <alphatest_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * uTone, uHaze * uTone, clamp(uHazeBy + (1.0 - uHazeBy) * pow(1.0 - vMapUv.y, 2.2), 0.0, 1.0));',
      )}`;
    };
    mat.customProgramCacheKey = () => 'hunt-ridge';
    return mat;
  }

  private makeSky(): THREE.Mesh {
    const { sky } = this.stage;
    const mat = this.own(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(sky.top) }, uLow: { value: new THREE.Color(sky.low) }, uGlow: { value: new THREE.Color(sky.glow) },
        uSun: { value: new THREE.Vector3(sky.sun[0], sky.sun[1], -1).normalize() }, uSize: { value: sky.sunSize }, uStars: { value: sky.stars ?? 0 }, uMoon: { value: new THREE.Vector3(...(sky.moon ?? [0, 0, 0])) }, uMeteors: { value: sky.meteors ? 1 : 0 }, uTime: this.light.shared.uTime,
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; }',
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform vec3 uTop, uLow, uGlow, uSun;
        uniform float uSize, uStars, uTime, uMeteors;
        uniform vec3 uMoon;
        float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main() {
          vec3 d = normalize(vDir);
          // Bands instead of a smooth ramp: the sky is pixel art as well.
          float up = clamp(d.y * 3.4, 0.0, 1.0);
          float band = floor(up * 26.0 + rnd(floor(gl_FragCoord.xy / 3.0)) * 0.9) / 26.0;
          vec3 col = mix(uLow, uTop, pow(band, 0.75));
          float near = max(0.0, dot(d, uSun));
          col += uGlow * (pow(near, 6.0) * 0.28 + pow(near, 40.0) * 0.35);
          col = mix(col, vec3(1.0, 0.98, 0.92), smoothstep(1.0 - uSize, 1.0 - uSize * 0.82, near));
          if (uStars > 0.0) {
            vec2 cell = floor(vec2(atan(d.x, -d.z), d.y) * 210.0);
            float s = rnd(cell);
            col += uStars * step(0.9965, s) * (0.55 + 0.45 * sin(uTime * 1.7 + s * 900.0)) * smoothstep(0.02, 0.2, d.y);
          }
          vec2 flat2 = vec2(d.x, d.y) / max(0.05, -d.z);
          if (uMoon.z > 0.0) {
            vec2 m = floor((flat2 - uMoon.xy) / uMoon.z * 26.0) / 26.0;
            float disc = length(m);
            col += vec3(1.0, 0.82, 0.72) * 0.22 * exp(-disc * 1.3);
            if (disc < 1.0 && length(m - vec2(0.42, 0.2)) > 0.86) col = mix(vec3(1.0, 0.86, 0.76), vec3(1.0, 0.97, 0.9), smoothstep(-0.6, 0.9, -m.x));
          }
          if (uMeteors > 0.0) {
            float turn = floor(uTime / 11.0);
            float t = fract(uTime / 11.0) * 14.0;
            vec2 from = vec2(rnd(vec2(turn, 3.0)) * 1.4 - 0.5, 0.26 + rnd(vec2(turn, 5.0)) * 0.16);
            vec2 way = normalize(vec2(-1.0, -0.38));
            vec2 r = flat2 - from - way * t * 0.45;
            float along = -dot(r, way);
            float off = abs(dot(r, vec2(-way.y, way.x)));
            if (t < 1.0) col += vec3(0.9, 0.92, 1.0) * step(off, 0.0022) * step(0.0, along) * smoothstep(0.2, 0.0, along) * sin(3.14159 * t);
          }
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    const mesh = new THREE.Mesh(this.own(new THREE.SphereGeometry(100, 24, 16)), mat);
    // Behind everything (`xyww`) and after it: only where nothing else is.
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    mesh.userData.noVfxDepth = true;
    return mesh;
  }

  /** Depths of the ground's grid: every corner of the cross-section, with more between far-apart ones. */
  private groundRows(): number[] {
    const { profile } = this.stage;
    const rows = [GROUND_FRONT, 9, 6, 4, 2.6, 0, -2.6];
    profile.forEach((p, i) => {
      if (p.z < rows[rows.length - 1]) rows.push(p.z);
      const next = profile[i + 1];
      if (!next) return;
      const parts = Math.ceil((p.z - next.z) / (p.z > -16 ? 1.6 : 6));
      for (let n = 1; n < parts; n++) {
        const z = p.z + ((next.z - p.z) * n) / parts;
        if (z < rows[rows.length - 1]) rows.push(z);
      }
    });
    return rows;
  }

  /** Tiles chosen per pixel: road, its ragged edge, the land beyond, and bare rock where it is steep. */
  private groundMaterial(): THREE.MeshBasicMaterial {
    const { ground } = this.stage;
    const lane = this.own(groundTexture(ground.lane));
    const tiles = {
      uEdge: { value: this.own(groundTexture(ground.edge)) },
      uBeyond: { value: this.own(groundTexture(ground.beyond)) },
      uCliff: { value: this.own(wallTexture(ground.cliff, 'face')) },
      uPatch: { value: this.own(groundTexture(ground.patch ?? ground.beyond)) },
      uEdgeTo: { value: ground.edgeTo },
      uOverhang: { value: ground.overhang },
      uLandTint: { value: new THREE.Color(ground.landTint ?? '#ffffff') },
      uCliffTint: { value: new THREE.Color(ground.cliffTint ?? '#ffffff') },
    };
    const mat = this.light.patch(this.own(new THREE.MeshBasicMaterial({ map: lane, side: THREE.DoubleSide })), { ground: true });
    const lit = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader, renderer) => {
      lit(shader, renderer);
      Object.assign(shader.uniforms, tiles);
      if (this.stage.showers) this.letGetWet(shader);
      shader.fragmentShader = `uniform sampler2D uEdge, uBeyond, uCliff, uPatch;\nuniform float uEdgeTo, uOverhang;\nuniform vec3 uLandTint, uCliffTint;\n${shader.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
        vec2 land = vFieldPos.xz + uShift;
        vec2 dots = (floor(land * 24.0) + 0.5) / 24.0;
        float ragged = (texture2D(uNoise, dots * 0.11).r - 0.5) * 2.6 + (texture2D(uNoise, dots * 0.53).g - 0.5) * 1.3;
        float broad = texture2D(uNoise, dots * 0.021).b;
        vec2 at = vec2(land.x, -land.y) * 0.25;
        vec3 tLane = texture2D(map, at).rgb, tEdge = texture2D(uEdge, at).rgb, tBeyond = texture2D(uBeyond, at).rgb, tPatch = texture2D(uPatch, at).rgb;
        vec3 normal = normalize(cross(dFdx(vFieldPos), dFdy(vFieldPos)));
        vec3 tCliff = texture2D(uCliff, vec2(abs(normal.x) > abs(normal.z) ? land.y : land.x, vFieldPos.y) * 0.25).rgb;
        float out2 = abs(vFieldPos.z) + ragged * 0.55;
        vec3 land3 = out2 < 2.75 ? tLane : (out2 + ragged * 0.6 < uEdgeTo ? tEdge : (broad + ragged * 0.05 > 0.56 ? tPatch : tBeyond) * uLandTint);
        // A dark seam under the grass at the side of the road.
        if (abs(out2 - 2.8) < 0.07) land3 *= 0.72;
        float flatness = abs(normal.y);
        // Grass and earth hang over a cliff's edge in tongues; the rock darkens towards its foot.
        float fromTop = vMapUv.x - vFieldPos.y;
        if (flatness < 0.62) {
          float tongue = uOverhang * (0.7 + ragged * 0.9);
          land3 = fromTop < tongue ? tBeyond * uLandTint * 0.86 : tCliff * uCliffTint * (fromTop < tongue + 0.09 ? 0.45 : 1.02 - 0.13 * min(fromTop, 4.0));
        }
        else land3 *= 0.8 + 0.2 * flatness;
        // The four-metre tiles would show as a grid on wide land.
        land3 *= 0.84 + 0.32 * texture2D(uNoise, dots * 0.037).g;
        diffuseColor.rgb *= land3;
      `)}`;
    };
    mat.customProgramCacheKey = () => `hunt-ground${this.stage.showers ? (this.mirror ? '-mirror' : '-wet') : ''}`;
    return mat;
  }

  /** Wet stones: darker, shining, with puddles that hold what stands around them. */
  private letGetWet(shader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }) {
    const { mirror } = this;
    shader.uniforms.uWet = this.wet;
    if (!mirror) {
      shader.fragmentShader = `uniform float uWet;\n${shader.fragmentShader.replace('#include <opaque_fragment>', 'if (abs(normal.y) > 0.9) outgoingLight *= 1.0 - uWet * 0.3;\n#include <opaque_fragment>')}`;
      return;
    }
    Object.assign(shader.uniforms, mirror.uniforms, { uRain: this.rain });
    shader.vertexShader = `varying vec4 vScreen;\n${shader.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvScreen = gl_Position;')}`;
    shader.fragmentShader = `varying vec4 vScreen;\nuniform float uWet, uRain, uSkin;\n${MIRROR_GLSL}${shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vFieldPos.y < uSkin) discard;')
      .replace('#include <opaque_fragment>', `${WET_GLSL}\n#include <opaque_fragment>`)}`;
  }

  private shapeGround() {
    const { rows, road, base } = this;
    const half = Math.ceil(this.span / STEP) * STEP;
    const cols = half * 2 + 1;
    const geo = this.ground.geometry;
    let pos = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!pos || pos.count !== cols * rows.length) {
      pos = new THREE.BufferAttribute(new Float32Array(cols * rows.length * 3), 3);
      geo.setAttribute('position', pos);
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cols * rows.length * 2), 2));
      const index: number[] = [];
      for (let r = 0; r + 1 < rows.length; r++) {
        for (let c = 0; c + 1 < cols; c++) {
          const a = r * cols + c;
          index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
        }
      }
      geo.setIndex(index);
    }
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (const x of this.columns.keys()) if (Math.abs(x - base) > half + STEP * 2) this.columns.delete(x);
    for (let c = 0; c < cols; c++) {
      const x = base - half + c;
      const column = this.column(x);
      const top = this.topsOf(x, column);
      for (let r = 0; r < rows.length; r++) {
        pos.setXYZ(r * cols + c, c - half, column.y[r], column.z[r]);
        uv.setX(r * cols + c, top[r]);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    if (!this.shores) return;
    this.shores.set(Array.from({ length: cols }, (_, c) => this.column(base - half + c).banks));
    this.half = half;
  }

  private column(x: number): Column {
    let col = this.columns.get(x);
    if (!col) {
      const { rows, road } = this;
      // Corners keep their height and move to and fro instead, so cliffs stay sharp.
      const z = rows.map((row) => row - road.wander(x, row));
      const y = z.map((at) => road.heightAt(x, at));
      col = { y, z, top: null, banks: banksOf(rows.length, (r) => z[r], (r) => y[r], this.stage.water?.y ?? -Infinity) };
      this.columns.set(x, col);
    }
    return col;
  }

  /** Each corner knows the height of the cliff above it, for what hangs over the edge. */
  private topsOf(x: number, col: Column): number[] {
    if (col.top) return col.top;
    const [left, right] = [this.column(x - 1), this.column(x + 1)];
    return (col.top = col.y.map((y, r) => {
      const over = (yTo: number, zTo: number, dx: number) => (yTo - y > Math.hypot(zTo - col.z[r], dx) * 1.2 ? yTo : y);
      const behind = r + 1 < col.y.length ? over(col.y[r + 1], col.z[r + 1], 0) : y;
      return Math.max(behind, over(left.y[r], left.z[r], 1), over(right.y[r], right.z[r], 1));
    }));
  }

  /** Lays out what the next refill will need while there is nothing else to do, so that none of them stalls the picture. */
  private lookAhead() {
    const { base } = this;
    const reach = Math.ceil(this.span / STEP) * STEP;
    for (let x = base + reach + 1; x <= base + reach + STEP + 1; x++) {
      if (this.columns.has(x)) continue;
      this.column(x);
      return;
    }
    this.road.cell(Math.floor((base + this.reach(-34) + STEP * 3) / CELL));
  }

  /** Makes the stretch around `base`. */
  private refill() {
    const { road, base, stage, reach } = this;
    const widest = reach(-34) + STEP;
    this.span = reach(-50) + STEP;
    this.shapeGround();
    const byKind = new Map<string, Placed[]>();
    this.lamps = [];
    const cells: Placed[] = [];
    for (let c = Math.floor((base - widest - 8) / CELL); c * CELL < base + widest + 8; c++) cells.push(...road.cell(c));
    for (const p of cells) {
      const def = stage.props[p.k];
      if (!def || Math.abs(p.x - base) > reach(p.z) + STEP + def.h * def.aspect) continue;
      const key = p.close ? `${p.k}~close` : p.k;
      if (!p.close || this.closeUps) {
        const list = byKind.get(key);
        if (list) list.push(p);
        else byKind.set(key, [p]);
      }
      if (def.light) this.lamps.push({ ...def.light, x: p.x, y: p.y + def.light.y * p.s, z: p.z + 0.4 });
    }
    this.light.setLamps(this.lamps);
    for (const [key, kind] of this.kinds) {
      const list = byKind.get(key) ?? [];
      kind.mesh = this.roomFor(kind.mesh, list.length);
      if (kind.shadow) kind.shadow = this.roomFor(kind.shadow, list.length);
      let dark = 0;
      list.forEach((p, i) => {
        const h = kind.height * p.s;
        const w = h * kind.aspect * (p.flip ? -1 : 1);
        const y = p.y - h * kind.sink;
        M.makeScale(w, h, 1).setPosition(p.x - base, y, p.z);
        kind.mesh.setMatrixAt(i, M);
        kind.mesh.setColorAt(i, TINT.setScalar(p.shade));
        if (!kind.shadow || p.z < SHADOW_BACK) return;
        const slope = (dx: number, dz: number) => road.heightAt(p.x + dx, p.z + dz) - p.y;
        // On a cliff's edge the shadow would stand up like a wall.
        const slopeX = Math.max(-0.5, Math.min(0.5, slope(1, 0)));
        const slopeZ = Math.max(-0.5, Math.min(0.5, -slope(0, -1)));
        kind.shadow.setMatrixAt(dark++, shadowMatrix(M, w, h, p.x - base, p.z, { y: p.y, slopeX, slopeZ }));
      });
      this.filled(kind.mesh, list.length);
      if (kind.shadow) this.filled(kind.shadow, dark);
    }
    this.ridges.forEach((kind, i) => {
      if (!kind) return;
      const r = stage.ridges[i];
      const wide = reach(r.z) + r.h * r.aspect + STEP;
      const list = road.ridges(i, base - wide, base + wide);
      kind.mesh = this.roomFor(kind.mesh, list.length);
      list.forEach((p, n) => {
        const h = r.h * p.s;
        M.makeScale(h * r.aspect * (p.flip ? -1 : 1), h, 1).setPosition(p.x - base, r.y, r.z + p.dz);
        kind.mesh.setMatrixAt(n, M);
      });
      this.filled(kind.mesh, list.length);
    });
    if (this.beams && stage.beams) {
      let n = 0;
      const every = 100 / stage.beams.per100m;
      for (let i = Math.floor((base - 40) / every); i < (base + 40) / every && n < 40; i++) {
        const roll = (j: number) => hash(17, i, j);
        const z = -9 + roll(1) * 7;
        M.makeRotationZ(-0.32).scale(TILT.set(1.5 + roll(2) * 2.4, 11, 1)).setPosition((i + roll(3)) * every - base, -0.2, z);
        this.beams.setMatrixAt(n++, M);
      }
      this.filled(this.beams, n);
    }
  }

  private filled(mesh: THREE.InstancedMesh, count: number) {
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  /** Slow billows seen from above, running into the haze. */
  private cloudSea(c: { light: string; dark: string }): THREE.ShaderMaterial {
    const { uTime, uShift, uNoise } = this.light.shared;
    return new THREE.ShaderMaterial({
      uniforms: { uTime, uShift, uNoise, uTone: { value: this.tint }, uLight: { value: new THREE.Color(c.light) }, uDark: { value: new THREE.Color(c.dark) }, uFog: { value: new THREE.Color(this.stage.fog) }, uFar: { value: this.stage.fogFar } },
      vertexShader: 'varying vec3 vPos; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `
        varying vec3 vPos;
        uniform sampler2D uNoise;
        uniform vec2 uShift;
        uniform float uTime, uFar;
        uniform vec3 uTone, uLight, uDark, uFog;
        void main() {
          vec2 q = floor((vPos.xz + uShift) * 8.0) / 8.0;
          float a = texture2D(uNoise, q * vec2(0.021, 0.04) + uTime * vec2(0.004, 0.0)).b;
          float b = texture2D(uNoise, q * vec2(0.061, 0.11) + uTime * vec2(0.009, 0.002)).r;
          float puff = floor(smoothstep(0.3, 0.72, a * 0.6 + b * 0.4) * 6.0) / 6.0;
          vec3 col = mix(mix(uDark, uLight, puff), uFog, smoothstep(20.0, uFar, -vPos.z)) * uTone;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
  }

  /** The view became wider or narrower; its size in device pixels. */
  reshape(closeUps: boolean, width: number, height: number) {
    this.mirror?.resize(width, height);
    this.closeUps = closeUps && this.preset.closeUps;
    this.base = NaN;
  }

  /** `distance`: metres the road has moved in all. `focus`: where the camera looks. */
  update(time: number, distance: number, focus: { x: number; y: number; z: number }, camera: THREE.Camera) {
    const { stage, light } = this;
    const wanted = Math.round((distance + focus.x) / STEP) * STEP;
    if (wanted !== this.base) {
      this.base = wanted;
      this.refill();
    } else this.lookAhead();
    this.group.position.x = this.base - distance;
    // Clouds pass and the light changes as the road goes on.
    const shade = 1 - stage.dim * Math.max(0, wave(5, distance, 60) * 1.6 - 0.6);
    this.tint.setScalar(shade);
    light.setShift(distance);
    light.moveLamps(-distance);
    light.update(time, focus, this.tint);
    this.fog.color.set(stage.fog).multiplyScalar(shade);
    this.air.set(stage.key).multiplyScalar(stage.keyStrength * shade).add(TINT.set(stage.ambient));
    if (stage.showers) {
      this.rain.value = rainAt(distance);
      this.particles.setStrength('rain', this.rain.value);
      this.wet.value = wetAt(distance);
    }
    this.particles.update(time, focus, this.air, distance);
    if (this.shores) this.shores.uniforms.uShoresAt.value = this.group.position.x - this.half;
    light.shared.uRimColor.value.set(stage.sky.glow).multiplyScalar(RIM * (stage.rim ?? 1) * shade);
    this.sky.position.copy(camera.position);
    for (const c of this.clouds) {
      const x = (((c.x - distance * 0.35 + time * 0.8) % CLOUD_LOOP) + CLOUD_LOOP) % CLOUD_LOOP;
      c.mesh.position.x = x - CLOUD_LOOP / 2;
    }
  }

  /** Before the picture itself: what the river or the wet road will show of it. */
  drawMirror(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    if (this.mirror && (this.shores || this.wet.value > 0)) this.mirror.render(scene, camera, this.sky);
  }

  dispose() {
    this.disposed = true;
    this.mirror?.dispose();
    for (const k of [...this.kinds.values(), ...this.ridges]) {
      k?.mesh.dispose();
      k?.shadow?.dispose();
    }
    this.beams?.dispose();
    this.particles.dispose();
    this.light.dispose();
    for (const o of this.owned) o.dispose();
  }
}

const TILT = new THREE.Vector3();

/** Goes last, as what is mirrored has its light already. */
const WET_GLSL = /* glsl */ `
if (uWet > 0.0 && abs(vFieldPos.y) < 0.3 && abs(normal.y) > 0.9) {
  // Water gathers in hollows, and more of it the longer it rains.
  float hollow = texture2D(uNoise, dots * vec2(0.035, 0.075)).r * 0.75 + texture2D(uNoise, dots * 0.19).g * 0.25;
  float brim = 0.72 - 0.17 * uWet;
  float puddle = smoothstep(brim, brim + 0.03, hollow);
  // Rings where drops fall: one per cell, each at its own time.
  vec2 cell = dots * 1.6;
  // The ground's coordinates start over every 1000 m, which is 1600 cells.
  float roll = fract(sin(dot(mod(floor(cell), 1600.0), vec2(12.9898, 78.233))) * 43758.5453);
  float age = fract(uTime * 0.9 + roll);
  float ring = step(abs(length((fract(cell) - 0.5) * vec2(1.0, 1.25)) - age * 0.42), 0.035) * (1.0 - age) * uRain;
  vec3 eye = cameraPosition - vFieldPos;
  float away = length(eye);
  float bump = dot(tLane, vec3(0.333)) - 0.35;
  vec2 rough = vec2((ragged + bump * 2.0) * 0.12, bump * 0.5) * (1.0 - puddle * 0.92) + ring * 0.12;
  // On bare stones what is mirrored runs downwards in streaks.
  vec3 seen = mirrored(vScreen, rough / away);
  vec3 streak = (seen + mirrored(vScreen, (rough + vec2(0.05, 0.5)) / away) + mirrored(vScreen, (rough + vec2(-0.05, 1.1)) / away)) / 3.0;
  float graze = 1.0 - eye.y / away;
  outgoingLight *= 1.0 - uWet * mix(0.3, 0.5, puddle);
  outgoingLight = mix(outgoingLight, mix(streak, seen, puddle), uWet * mix(0.12 + 0.3 * graze * max(0.0, 0.6 + bump * 2.0), 0.35 + 0.4 * graze, puddle));
  outgoingLight += ring * puddle * 0.16;
}`;

/** Out of focus: shrunk to a few dots and stretched again. Works where canvas filters do not. */
function softCopy(map: THREE.Texture): THREE.CanvasTexture {
  const image = map.image as HTMLImageElement;
  const canvas = document.createElement('canvas');
  const h = 40;
  canvas.height = h + 4;
  canvas.width = Math.max(8, Math.round((image.width / image.height) * h)) + 4;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 2, 2, canvas.width - 4, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}
