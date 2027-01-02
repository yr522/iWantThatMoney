import * as THREE from 'three';
import type { ShaderKeeper } from '../shaderKeeper';
import type { SkillVfxEvent } from '../skillRuntime';
import { createWitchEffect, type VfxContext, type VfxEffect } from './witchVfx';
import { createCupidEffect } from './cupidVfx';
import { createPriestEffect } from './priestVfx';
import { createMageEffect } from './mageVfx';
import { createMageRoseEffect } from './mageRoseVfx';
import { createMageStarEffect } from './mageStarVfx';
import { createSeekerEffect } from './mageSeekerVfx';
import { createKnightEffect } from './knightVfx';
import { createArcherEffect } from './archerVfx';
import { ULTIMATE_DIM_OPACITY, UltimateStageDim, ultimateDimDuration } from './stageDim';

/**
 * 3D SolarisVFX renderer: shares an existing Three.js WebGLRenderer (zero extra WebGL contexts)
 * and renders procedural skill effects in real 3D space using the scene's live PerspectiveCamera,
 * with crisp native-resolution rendering and a half-res 2-pass 9-tap Gaussian bloom pipeline.
 */

const PIXEL = 1;
const BLUR_DIV = 2;
const GLOW_STRENGTH = 0.62;
const GLOW_SPREAD_PX = 8;
const MAX_ACTIVE = 48;

const FULLSCREEN_VS = /* glsl */ `
  varying vec2 tex;
  void main(){ tex = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

type ProjectileEvent = Extract<SkillVfxEvent, { kind: 'projectile' }>;

const TURNED = new THREE.Quaternion();

interface ActiveEffect {
  holder: THREE.Group;
  /** on ground that is not level: around the holder, tilts everything in it the way the ground goes */
  slope?: THREE.Group;
  effect: VfxEffect;
  time: number;
  tag?: string;
}

export interface SolarisVfx3DOptions {
  /** Three.js world units per combat px (default 1/45: 1120px ≈ 24.9 units). */
  worldScale?: number;
  /** Combat X that maps to Three.js world X = 0. */
  originX?: number;
  /** Combat ground Y (depth) that maps to Three.js world Z = 0. */
  originZ?: number;
  /** Depth stretch matching 2.5D ellipse squash (default 1.35). */
  zStretch?: number;
  /** Ground lane depth in combat px for lane-wide effects (default 155). */
  laneDepth?: number;
  /** Ground that is not level: its height at a world x. Effects lie along it. */
  heightAt?: (worldX: number) => number;
}

function isFlat(geo: THREE.BufferGeometry): boolean {
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  return Math.min(size.x, size.y, size.z) < 1e-4;
}

/** How effects are drawn in the 3D room. It decides which shaders they need, so warming up does the same. */
function settleMaterials(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        if (!m) continue;
        m.depthTest = true;
        // Black grasp surfaces occlude their own fire trails.
        m.depthWrite = m.userData.graspDepth === true;
        // Two passes, back and front, only matter to shapes with a volume. For the flat ones, nearly all, they double
        // the draw calls and have three.js look the shader up anew for each.
        m.forceSinglePass = isFlat(obj.geometry);
      }
    }
  });
}

/** Parts of an effect that wait for their moment, or had it, are not drawn. */
function hideFaded(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) obj.material.visible = obj.material.opacity > 0;
  });
}

export class SolarisVfx3D {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly vfxScene = new THREE.Scene();
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad: THREE.Mesh;
  private readonly target: THREE.WebGLRenderTarget;
  private readonly blurTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private readonly blurMaterial: THREE.ShaderMaterial;
  private readonly compositeMaterial: THREE.ShaderMaterial;
  private readonly active = new Set<ActiveEffect>();
  /** the stage goes dark under an ultimate; drawn between the scene and the effects */
  private readonly stageDim = new UltimateStageDim();
  private readonly veilMaterial: THREE.ShaderMaterial;
  /** whose ultimates darken this screen; all of them without one */
  private dimGate: ((ev: SkillVfxEvent) => boolean) | null = null;

  private readonly worldScale: number;
  private readonly originX: number;
  private readonly originZ: number;
  private readonly zStretch: number;
  private readonly ctx3D: VfxContext;
  private readonly heightAt?: (worldX: number) => number;

  private cssW = 1;
  private cssH = 1;
  private disposed = false;

  /** unit vector from the scene to the camera, as last drawn */
  private readonly towardCamera = new THREE.Vector3(0, 0, 1);

  constructor(renderer: THREE.WebGLRenderer, private readonly shaders: ShaderKeeper, opts: SolarisVfx3DOptions = {}) {
    this.renderer = renderer;
    this.worldScale = opts.worldScale ?? 1 / 45;
    this.originX = opts.originX ?? 560;
    this.originZ = opts.originZ ?? 427.5;
    this.zStretch = opts.zStretch ?? 1.35;
    const laneDepth = opts.laneDepth ?? 155;
    this.heightAt = opts.heightAt;
    this.ctx3D = {
      laneTop: -laneDepth / 2,
      laneBottom: laneDepth / 2,
      viewTop: -300,
      is3D: true,
    };

    this.target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    });
    const linearTarget = () =>
      new THREE.WebGLRenderTarget(1, 1, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
      });
    this.blurTargets = [linearTarget(), linearTarget()];

    this.blurMaterial = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
      uniforms: { map: { value: this.target.texture }, stepSize: { value: new THREE.Vector2() } },
      vertexShader: FULLSCREEN_VS,
      fragmentShader: /* glsl */ `
        varying vec2 tex;
        uniform sampler2D map;
        uniform vec2 stepSize;
        void main(){
          vec4 value = texture2D(map, tex) * .227027;
          float weights[4] = float[4](.1945946, .1216216, .054054, .016216);
          for (int i = 1; i <= 4; i++) {
            vec2 offset = float(i) * stepSize;
            value += (texture2D(map, tex + offset) + texture2D(map, tex - offset)) * weights[i - 1];
          }
          gl_FragColor = value;
        }
      `,
    });

    this.compositeMaterial = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.NormalBlending,
      uniforms: {
        map: { value: this.target.texture },
        glowMap: { value: this.blurTargets[1].texture },
        strength: { value: GLOW_STRENGTH },
      },
      vertexShader: FULLSCREEN_VS,
      fragmentShader: /* glsl */ `
        varying vec2 tex;
        uniform sampler2D map;
        uniform sampler2D glowMap;
        uniform float strength;
        void main(){
          vec4 sharp = texture2D(map, tex);
          vec3 glow = texture2D(glowMap, tex).rgb * strength;
          float glowA = clamp(max(glow.r, max(glow.g, glow.b)), 0., 1.);
          vec3 light = sharp.rgb + glow;
          float a = clamp(sharp.a + (1. - sharp.a) * glowA, 0., 1.);
          if (a < .003) discard;
          gl_FragColor = vec4(min(light / a, vec3(1.)), a);
          #include <colorspace_fragment>
        }
      `,
    });

    this.veilMaterial = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.NormalBlending,
      uniforms: {
        level: { value: 0 },
        centerAlpha: { value: ULTIMATE_DIM_OPACITY.center },
        edgeAlpha: { value: ULTIMATE_DIM_OPACITY.edge },
      },
      vertexShader: FULLSCREEN_VS,
      fragmentShader: /* glsl */ `
        varying vec2 tex;
        uniform float level;
        uniform float centerAlpha;
        uniform float edgeAlpha;
        void main(){
          float vig = smoothstep(0.15, 1.05, length((tex - 0.5) * vec2(1.45, 1.25)));
          float a = clamp(level * mix(centerAlpha, edgeAlpha, vig), 0., 1.);
          if (a < .002) discard;
          gl_FragColor = vec4(0.008, 0.006, 0.024, a);
          #include <colorspace_fragment>
        }
      `,
    });

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMaterial);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  get hasActive(): boolean {
    return this.active.size > 0;
  }

  setViewport(cssW: number, cssH: number) {
    if (this.disposed) return;
    const w = Math.max(1, Math.round(cssW));
    const h = Math.max(1, Math.round(cssH));
    if (w === this.cssW && h === this.cssH) return;
    this.cssW = w;
    this.cssH = h;
    const lw = Math.max(1, Math.round(w / PIXEL));
    const lh = Math.max(1, Math.round(h / PIXEL));
    const bw = Math.max(1, Math.round(w / BLUR_DIV));
    const bh = Math.max(1, Math.round(h / BLUR_DIV));
    this.target.setSize(lw, lh);
    this.blurTargets[0].setSize(bw, bh);
    this.blurTargets[1].setSize(bw, bh);
  }

  /** Starts building the shaders all effects share, so that the first skill does not wait for them. Returns what is being built. */
  prepare(): THREE.Material[] {
    const { renderer: r, vfxScene, quadScene, quadCamera, quad } = this;
    const before = r.getRenderTarget();
    const samples = [true, false].map((forceSinglePass) => new THREE.Mesh(quad.geometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass })));
    vfxScene.add(...samples);
    quad.material = this.blurMaterial;
    r.setRenderTarget(this.target);
    const building = [...r.compile(vfxScene, quadCamera), ...r.compile(quadScene, quadCamera)];
    quad.material = this.compositeMaterial;
    r.setRenderTarget(null);
    building.push(...r.compile(quadScene, quadCamera));
    quad.material = this.veilMaterial;
    building.push(...r.compile(quadScene, quadCamera));
    quad.material = this.compositeMaterial;
    r.setRenderTarget(before);
    vfxScene.remove(...samples);
    for (const s of samples) this.shaders.release(s.material);
    return building;
  }

  combatToWorld(x: number, groundY: number, elevation = 0): THREE.Vector3 {
    return new THREE.Vector3(
      (x - this.originX) * this.worldScale,
      elevation,
      (groundY - this.originZ) * this.worldScale * this.zStretch,
    );
  }

  /** Builds the shaders of a heavy effect ahead of time, so that its first use does not stutter. */
  warmUp(ev: SkillVfxEvent) {
    const effect = this.create(this.normalizeEvent(ev), ev.y);
    if (!effect) return;
    const { renderer: r, vfxScene, quadCamera } = this;
    const before = r.getRenderTarget();
    settleMaterials(effect.root);
    vfxScene.add(effect.root);
    r.setRenderTarget(this.target);
    r.compile(vfxScene, quadCamera);
    r.setRenderTarget(before);
    effect.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.ShaderMaterial)) return;
      for (const { value } of Object.values(obj.material.uniforms)) if (value instanceof THREE.Texture) r.initTexture(value);
    });
    this.discard(effect.root);
  }

  private create(localEv: SkillVfxEvent, groundY: number): VfxEffect | null {
    const wall = (this.originZ + this.ctx3D.laneTop - groundY) * this.zStretch;
    const front = (this.originZ - this.ctx3D.laneTop - groundY) * this.zStretch;
    return (
      createMageEffect(localEv, this.ctx3D) ??
      createMageStarEffect(localEv) ??
      createSeekerEffect(localEv, this.ctx3D) ??
      createMageRoseEffect(localEv, wall) ??
      createKnightEffect(localEv, wall) ??
      createArcherEffect(localEv) ??
      createPriestEffect(localEv, this.ctx3D, front, -wall) ??
      createCupidEffect(localEv, this.ctx3D) ??
      createWitchEffect(localEv, this.ctx3D)
    );
  }

  /** Decides whose ultimates darken this screen (say, only those close enough). `null`: all of them. */
  setDimGate(fn: ((ev: SkillVfxEvent) => boolean) | null) {
    this.dimGate = fn;
  }

  /** Darkens the stage for an ultimate decided outside (a raid ally's). `key`: the same ultimate is not darkened twice. */
  pulseUltimateDim(durationSec: number, key?: string) {
    if (this.disposed) return;
    this.stageDim.trigger(durationSec, key);
  }

  /** `allowDim: false`: this one never darkens the stage, even if it is an ultimate. */
  cast(ev: SkillVfxEvent, groundElevation = 0, opts?: { allowDim?: boolean }): boolean {
    if (this.disposed) return false;
    const anchorY = ev.kind === 'projectile' ? ev.groundY : ev.kind === 'expire' ? (ev.groundY ?? ev.y) : ev.y;
    const aim = ev.kind === 'projectile' ? ev.aim : undefined;
    const castAim = ev.kind === 'cast' ? ev.aim : undefined;
    const localEv = aim
      ? this.aimedEvent(ev as ProjectileEvent, aim)
      : this.normalizeEvent(castAim ? ({ ...ev, facing: castAim.x < 0 ? -1 : 1 } as SkillVfxEvent) : ev);
    let effect: VfxEffect | null = null;
    try {
      effect = this.create(localEv, anchorY);
    } catch (err) {
      console.warn('[vfx3d] effect failed', err);
      return false;
    }
    if (!effect) return false;
    // here and not in create(), so that warming up never darkens the screen
    if (opts?.allowDim !== false) {
      const dur = ultimateDimDuration(ev);
      if (dur > 0 && (!this.dimGate || this.dimGate(ev))) this.stageDim.trigger(dur);
    }

    while (this.active.size >= MAX_ACTIVE) {
      const oldest = this.active.values().next().value;
      if (!oldest) break;
      this.remove(oldest);
    }

    const holder = new THREE.Group();
    const pos = this.combatToWorld(ev.x, anchorY, groundElevation);
    holder.position.copy(pos);
    holder.scale.setScalar(this.worldScale);
    if (aim) {
      const shot = ev as ProjectileEvent;
      holder.position.y += (shot.groundY - shot.y) * this.worldScale;
      this.turnAlong(holder, aim);
    } else if (ev.kind === 'expire' && ev.groundY !== undefined) {
      holder.position.y += Math.max(0, ev.groundY - ev.y) * this.worldScale;
    }
    if (castAim) this.yawAlong(holder, effect.root, castAim);
    settleMaterials(effect.root);
    holder.add(effect.root);
    const slope = this.heightAt && new THREE.Group();
    if (slope) {
      slope.matrixAutoUpdate = false;
      this.layOnGround(slope, holder.position.x);
      slope.add(holder);
    }
    this.vfxScene.add(slope ?? holder);
    effect.update(0, 0);
    hideFaded(effect.root);
    const tag = ev.kind === 'projectile' ? ev.vfxTag : undefined;
    this.active.add({ holder, slope, effect, time: 0, tag });
    return true;
  }

  /** Shears rather than turns, so that what stands up stays upright. */
  private layOnGround(slope: THREE.Group, x: number) {
    const at = this.heightAt!;
    const tilt = (at(x + 1.5) - at(x - 1.5)) / 3;
    slope.matrix.set(1, 0, 0, 0, tilt, 1, 0, at(x) - tilt * x, 0, 0, 1, 0, 0, 0, 0, 1);
    slope.matrixWorldNeedsUpdate = true;
  }

  /** How far the effects want the camera to rise, 0 to 1. */
  get lift(): number {
    let most = 0;
    for (const { effect } of this.active) most = Math.max(most, effect.lift ?? 0);
    return most;
  }

  /** Adds up the light the effects on the floor throw on someone standing at this world position. */
  floorLightAt(at: THREE.Vector3, into: THREE.Color) {
    into.setRGB(0, 0, 0);
    let most = 0;
    for (const { holder, effect } of this.active) {
      const light = effect.floorLight;
      if (!light || light.power <= 0) continue;
      const away = Math.hypot(at.x - holder.position.x, at.z - holder.position.z) / this.worldScale;
      const power = light.power * (1 - THREE.MathUtils.smoothstep(away, light.radius * 0.86, light.radius + 45));
      // the brightest wins: the same light twice is not twice the light
      if (power <= most) continue;
      most = power;
      into.copy(light.color).multiplyScalar(power);
    }
  }

  /** Cancels an active tagged VFX immediately (e.g., non-piercing projectile hit an enemy). */
  cancel(tag: string) {
    if (this.disposed) return;
    for (const a of this.active) {
      if (a.tag === tag) {
        this.remove(a);
        return;
      }
    }
  }

  /** Keeps a tagged 3D projectile VFX locked to its exact gameplay position and heading. */
  syncProjectile(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number) {
    if (this.disposed) return;
    for (const a of this.active) {
      if (a.tag !== tag) continue;
      a.effect.root.userData.synced = true;
      a.effect.root.position.set(0, 0, 0);
      const elev = Math.max(0, groundY - y) * this.worldScale;
      a.holder.position.copy(this.combatToWorld(x, groundY, elev));
      if (a.slope) this.layOnGround(a.slope, a.holder.position.x);
      const az = groundVy * this.zStretch;
      if (Math.hypot(vx, az) > 1e-3) {
        this.turnAlong(a.holder, { x: vx, y: az });
      }
      return;
    }
  }

  /** An aimed shot flies straight along its holder, which carries its height and is turned the way it goes. */
  private aimedEvent(ev: ProjectileEvent, aim: { x: number; y: number }): SkillVfxEvent {
    const side = aim.x < 0 ? -1 : 1;
    return { ...ev, x: 0, y: 0, groundY: 0, vx: Math.abs(ev.vx) * side, facing: side };
  }

  /** Points the flat art along the floor direction, rolled about that line so its face stays toward the camera. */
  private turnAlong(holder: THREE.Group, aim: { x: number; y: number }) {
    const side = aim.x < 0 ? -1 : 1; // leftward shots are drawn mirrored, never upside down
    const along = new THREE.Vector3(aim.x * side, 0, aim.y * side).normalize();
    const face = this.towardCamera.clone().addScaledVector(along, -this.towardCamera.dot(along)).normalize();
    const up = new THREE.Vector3().crossVectors(face, along);
    holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, up, face));
  }

  /**
   * Turns an area effect on the floor. Its standing flat parts would then be seen edge-on, so each is turned back:
   * long ones (beams) roll about the aim line until they face the camera, the rest (pillars, wings) face it upright.
   */
  private yawAlong(holder: THREE.Group, root: THREE.Object3D, aim: { x: number; y: number }) {
    const side = aim.x < 0 ? -1 : 1;
    const yaw = -Math.atan2(aim.y * side, aim.x * side);
    holder.rotation.y = yaw;
    const seen = this.towardCamera.clone().applyQuaternion(holder.quaternion.clone().invert());
    const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan2(-seen.y, seen.z));
    // a mirrored root turns the other way
    const upright = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw * side);
    for (const part of root.children) {
      if (part.userData.keepsAim) continue;
      if (new THREE.Vector3(0, 0, 1).applyQuaternion(part.quaternion).z < 0.8) continue; // lies on the floor or slants
      let turn = upright;
      if (part instanceof THREE.Mesh) {
        const geo = part.geometry as THREE.BufferGeometry;
        if (geo.type === 'BufferGeometry' || !isFlat(geo)) continue; // ribbons and solids already have depth
        const size = geo.boundingBox!.getSize(new THREE.Vector3());
        if (size.x > size.y * 3) turn = roll;
      }
      part.updateMatrix = function updateTurned() {
        this.matrix.compose(this.position, TURNED.multiplyQuaternions(turn, this.quaternion), this.scale);
        this.matrixWorldNeedsUpdate = true;
      };
    }
  }

  /** Everything on the ground moves along with it, by combat px. */
  shiftX(dx: number) {
    for (const a of this.active) a.holder.position.x += dx * this.worldScale;
  }

  private normalizeEvent(ev: SkillVfxEvent): SkillVfxEvent {
    switch (ev.kind) {
      case 'projectile':
        return { ...ev, x: 0, y: ev.y - ev.groundY, groundY: 0 };
      case 'scatter':
        return { ...ev, x: 0, y: 0, toX: ev.toX - ev.x };
      case 'lob':
        return { ...ev, x: 0, y: 0, toX: ev.toX - ev.x, toY: ev.toY - ev.y };
      case 'expire':
        return { ...ev, x: 0, y: 0, groundY: 0 };
      default:
        return { ...ev, x: 0, y: 0 };
    }
  }

  /** `dimDt`: the time the veil goes by, when the effects wait out a hitstop but the veil should not. */
  update(dt: number, dimDt = dt) {
    if (this.disposed) return;
    this.stageDim.update(dimDt);
    if (this.active.size === 0) return;
    for (const a of this.active) {
      a.time += dt;
      if (a.time >= a.effect.duration) {
        this.remove(a);
        continue;
      }
      try {
        a.effect.update(a.time, dt);
        hideFaded(a.effect.root);
      } catch (err) {
        // one told wrongly by another player's game must not stop this one
        console.warn('[vfx3d] effect stopped', err);
        this.remove(a);
      }
    }
  }

  render(camera: THREE.PerspectiveCamera, occluderScene?: THREE.Scene) {
    if (this.disposed) return;
    camera.getWorldDirection(this.towardCamera).negate();
    const dim = this.stageDim.level;
    const veiled = dim > 0.002;
    if (this.active.size === 0 && !veiled) return;
    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const prevAutoClear = r.autoClear;
    const prevClearAlpha = r.getClearAlpha();
    const prevClearColor = new THREE.Color();
    r.getClearColor(prevClearColor);

    r.autoClear = false;
    // 0. The veil goes straight over the drawn scene, under every effect
    if (veiled) {
      r.setRenderTarget(null);
      this.quad.material = this.veilMaterial;
      this.veilMaterial.uniforms.level.value = dim;
      r.render(this.quadScene, this.quadCamera);
      this.quad.material = this.compositeMaterial;
    }
    if (this.active.size === 0) {
      r.setClearColor(prevClearColor, prevClearAlpha);
      r.autoClear = prevAutoClear;
      r.setRenderTarget(prevTarget);
      return;
    }
    // 1. Render sharp pixelated effects into low-res NearestFilter target using live 3D camera
    r.setRenderTarget(this.target);
    r.setClearColor(0x000000, 0);
    r.clear(true, true, false);

    // 1a. Depth-only prepass so floor rings sit under characters and pillars/dummies occlude VFX behind them.
    if (occluderScene) {
      const prevBg = occluderScene.background;
      const hidden: THREE.Object3D[] = [];
      const savedColorWrite: Array<{ mat: THREE.Material; prev: boolean }> = [];
      const seenMats = new Set<THREE.Material>();
      occluderScene.background = null;
      occluderScene.traverse((obj) => {
        if (obj.userData.noVfxDepth === true) {
          if (obj.visible) {
            hidden.push(obj);
            obj.visible = false;
          }
          return;
        }
        if (obj instanceof THREE.Mesh) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            if (!m || seenMats.has(m)) continue;
            seenMats.add(m);
            savedColorWrite.push({ mat: m, prev: m.colorWrite });
            m.colorWrite = false;
          }
        }
      });
      // Only depth is written, so the colours of the target do not matter. Taken for the screen's, they spare three.js
      // from looking up every shader anew here and again for the next picture.
      const target = this.target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };
      const { colorSpace } = target.texture;
      target.isXRRenderTarget = true;
      target.texture.colorSpace = r.outputColorSpace as THREE.ColorSpace;
      try {
        r.render(occluderScene, camera);
      } finally {
        target.isXRRenderTarget = false;
        target.texture.colorSpace = colorSpace;
        for (const item of savedColorWrite) item.mat.colorWrite = item.prev;
        for (const obj of hidden) obj.visible = true;
        occluderScene.background = prevBg;
      }
    }

    r.render(this.vfxScene, camera);

    // 2. Separable 9-tap Gaussian blur passes
    const lw = this.target.width;
    const lh = this.target.height;
    const stepX = GLOW_SPREAD_PX / Math.max(1, this.cssW);
    const stepY = GLOW_SPREAD_PX / Math.max(1, this.cssH);

    this.quad.material = this.blurMaterial;
    this.blurMaterial.uniforms.map.value = this.target.texture;
    this.blurMaterial.uniforms.stepSize.value.set(stepX, 0);
    r.setRenderTarget(this.blurTargets[0]);
    r.clear(true, false, false);
    r.render(this.quadScene, this.quadCamera);

    this.blurMaterial.uniforms.map.value = this.blurTargets[0].texture;
    this.blurMaterial.uniforms.stepSize.value.set(0, stepY);
    r.setRenderTarget(this.blurTargets[1]);
    r.clear(true, false, false);
    r.render(this.quadScene, this.quadCamera);

    // 3. Composite sharp + blurred glow over the already-drawn main 3D scene
    r.setRenderTarget(null);
    this.quad.material = this.compositeMaterial;
    this.compositeMaterial.uniforms.map.value = this.target.texture;
    this.compositeMaterial.uniforms.glowMap.value = this.blurTargets[1].texture;
    void lw;
    void lh;
    r.render(this.quadScene, this.quadCamera);

    r.setClearColor(prevClearColor, prevClearAlpha);
    r.autoClear = prevAutoClear;
    r.setRenderTarget(prevTarget);
  }

  private remove(a: ActiveEffect) {
    this.active.delete(a);
    this.discard(a.slope ?? a.holder);
  }

  private discard(root: THREE.Object3D) {
    this.vfxScene.remove(root);
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry) geometries.add(obj.geometry);
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) if (m) materials.add(m);
      }
    });
    for (const g of geometries) g.dispose();
    for (const m of materials) this.shaders.release(m);
  }

  clear() {
    for (const a of Array.from(this.active)) this.remove(a);
    this.stageDim.clear();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.clear();
    this.target.dispose();
    this.blurTargets[0].dispose();
    this.blurTargets[1].dispose();
    this.blurMaterial.dispose();
    this.compositeMaterial.dispose();
    this.veilMaterial.dispose();
    this.quad.geometry.dispose();
  }
}
