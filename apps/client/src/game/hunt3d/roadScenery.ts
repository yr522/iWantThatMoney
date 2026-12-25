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
import { hash, Roadside, wave, type Placed } from './roadside';

/** The road is remade in steps of this many metres. The ground's grid divides it. */
const STEP = 8;
const GROUND_FRONT = 14;
/** Beyond this shadows are too small and too hazy to be seen. */
const SHADOW_BACK = -30;
const CLOUD_LOOP = 560;

interface Kind {
  aspect: number;
  height: number;
  sink: number;
  mesh: THREE.InstancedMesh;
  shadow: THREE.InstancedMesh | null;
}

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
  private readonly beams: THREE.InstancedMesh | null = null;
  private readonly tint = new THREE.Color();
  private readonly air = new THREE.Color();
  private readonly fog: THREE.Fog;
  /** Distance the group's origin stands at. */
  private base = NaN;
  private span = 0;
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
  ) {
    const stage = (this.stage = stageOf(zoneId));
    this.road = new Roadside(stage, 7919 * (Number(zoneId[4]) + 1));
    this.light = new FieldLight(preset.lamps);
    this.light.setMood(stage, { lantern: 0.1, ...stage.air });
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
    this.group.add(this.ground);
    if (stage.water) {
      const { y, from, to, clouds } = stage.water;
      const water = new THREE.Mesh(this.own(new THREE.PlaneGeometry(700, to - from).rotateX(-Math.PI / 2)), this.own(clouds ? this.cloudSea(clouds) : this.light.waterMaterial({ wall: '', mood: stage })));
      water.position.set(0, y, (from + to) / 2);
      water.renderOrder = 1;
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
          this.kinds.set(`${k}~close`, kind);
        }
      }),
      ...stage.ridges.map(async (r, i) => {
        const map = await this.picture(propSrc(zoneId, r.k));
        if (map) this.ridges[i] = this.makeKind(r.h, r.aspect, 0, this.hazeMaterial(map, r.haze), null);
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
          scene.add(mesh);
          this.clouds.push({ mesh, x: ((n + i * CLOUDS.length + roll(5) * 0.8) / (each * CLOUDS.length)) * CLOUD_LOOP });
        }
      }),
    ]);
    this.base = NaN; // fills in what has just arrived
  }

  private makeKind(height: number, aspect: number, sink: number, mat: THREE.Material, shadowOf: THREE.Texture | null): Kind {
    const make = (material: THREE.Material) => {
      const mesh = new THREE.InstancedMesh(this.unitPlane, material, 8);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      return mesh;
    };
    return { height, aspect, sink, mesh: make(mat), shadow: shadowOf && make(this.shadows.material(shadowOf)) };
  }

  /** Room for `n`; an instanced mesh cannot grow. */
  private roomFor(mesh: THREE.InstancedMesh, n: number): THREE.InstancedMesh {
    if (mesh.instanceMatrix.count >= n) return mesh;
    const bigger = new THREE.InstancedMesh(mesh.geometry, mesh.material, Math.ceil(n * 1.4));
    bigger.frustumCulled = false;
    bigger.renderOrder = mesh.renderOrder;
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
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(sky.top) }, uLow: { value: new THREE.Color(sky.low) }, uGlow: { value: new THREE.Color(sky.glow) },
        uSun: { value: new THREE.Vector3(sky.sun[0], sky.sun[1], -1).normalize() }, uSize: { value: sky.sunSize }, uStars: { value: sky.stars ?? 0 }, uMoon: { value: new THREE.Vector3(...(sky.moon ?? [0, 0, 0])) }, uMeteors: { value: sky.meteors ? 1 : 0 }, uTime: this.light.shared.uTime,
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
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
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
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
    mat.customProgramCacheKey = () => 'hunt-ground';
    return mat;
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
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < cols; c++) {
        const x = base - half + c;
        // Corners keep their height and move to and fro instead, so cliffs stay sharp.
        const z = rows[r] - road.wander(x, rows[r]);
        pos.setXYZ(r * cols + c, c - half, road.heightAt(x, z), z);
      }
    }
    // Each corner knows the height of the cliff above it, for what hangs over the edge.
    const top = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const c = i % cols;
      let above = y;
      for (const n of [i + cols, c > 0 ? i - 1 : i, c + 1 < cols ? i + 1 : i]) {
        if (n < pos.count && pos.getY(n) - y > Math.hypot(pos.getZ(n) - pos.getZ(i), pos.getX(n) - pos.getX(i)) * 1.2) above = Math.max(above, pos.getY(n));
      }
      top.setX(i, above);
    }
    top.needsUpdate = true;
    pos.needsUpdate = true;
  }

  /** Makes the stretch around `base`. */
  private refill() {
    const { road, base, stage, reach } = this;
    const widest = reach(-34) + STEP;
    this.span = reach(-50) + STEP;
    this.shapeGround();
    const byKind = new Map<string, Placed[]>();
    this.lamps = [];
    for (const p of road.between(base - widest - 8, base + widest + 8)) {
      const def = stage.props[p.k];
      if (!def || Math.abs(p.x - base) > reach(p.z) + STEP + def.h * def.aspect) continue;
      const key = p.close ? `${p.k}~close` : p.k;
      if (!p.close || this.closeUps) byKind.set(key, [...(byKind.get(key) ?? []), p]);
      if (def.light) this.lamps.push({ ...def.light, x: p.x, y: p.y + def.light.y * p.s, z: p.z + 0.4 });
    }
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
      transparent: true,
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

  /** The view became wider or narrower. */
  reshape(closeUps: boolean) {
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
    }
    this.group.position.x = this.base - distance;
    // Clouds pass and the light changes as the road goes on.
    const shade = 1 - stage.dim * Math.max(0, wave(5, distance, 60) * 1.6 - 0.6);
    this.tint.setScalar(shade);
    light.setShift(distance);
    light.setLamps(this.lamps.map((l) => ({ ...l, x: l.x - distance })));
    light.update(time, focus, this.tint);
    this.fog.color.set(stage.fog).multiplyScalar(shade);
    this.air.set(stage.key).multiplyScalar(stage.keyStrength * shade).add(TINT.set(stage.ambient));
    if (stage.showers) this.particles.setStrength('rain', Math.min(1, Math.max(0, (wave(8, distance, 45) - 0.42) * 6)));
    this.particles.update(time, focus, this.air, distance);
    this.sky.position.copy(camera.position);
    for (const c of this.clouds) {
      const x = (((c.x - distance * 0.35 + time * 0.8) % CLOUD_LOOP) + CLOUD_LOOP) % CLOUD_LOOP;
      c.mesh.position.x = x - CLOUD_LOOP / 2;
    }
  }

  dispose() {
    this.disposed = true;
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
