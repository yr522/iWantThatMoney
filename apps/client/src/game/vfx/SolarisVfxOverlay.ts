import * as THREE from 'three';
import type { SkillVfxEvent } from '../skillRuntime';
import { createWitchEffect, type VfxContext, type VfxEffect } from './witchVfx';
import { createCupidEffect } from './cupidVfx';
import { createPriestEffect } from './priestVfx';
import { createMageEffect } from './mageVfx';

/**
 * SolarisVFX-style skill effect overlay: a transparent Three.js canvas on top of the Pixi canvas.
 *
 * Pipeline (after SolarisVFX effects.js):
 *  1. `target` — effects render into a low-res WebGLRenderTarget (NearestFilter, 1 texel = `PIXEL` CSS px)
 *  2. `blurTargets[0..1]` — separable 9-tap Gaussian blur of that buffer (LinearFilter)
 *  3. composite — the sharp nearest-neighbour layer plus the blurred halo added on top (strength 0.72)
 *
 * The reference adds the halo with `AdditiveBlending` onto an opaque scene. Over a transparent,
 * non-premultiplied canvas that blend can't be expressed (the page underneath is not in the buffer), so the
 * additive sum is done in the composite shader instead: colour = sharp + halo, coverage = sharp ∪ halo.
 *
 * Purely visual. If WebGL is unavailable the overlay stays inert (`cast` returns false) and the scene draws its
 * Pixi fallback; combat never depends on it. Nothing renders while no effect is active.
 */

/** CSS pixels per effect pixel. */
const PIXEL = 3;
const GLOW_STRENGTH = 0.72;
/** CSS px between blur taps (SolarisVFX: 6). */
const GLOW_SPREAD_PX = 6;
/** Oldest effects are dropped beyond this (bursty auto-hunt casts can't pile up). */
const MAX_ACTIVE = 48;

const FULLSCREEN_VS = /* glsl */ `
  varying vec2 tex;
  void main(){ tex = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;

interface ActiveEffect {
  effect: VfxEffect;
  time: number;
}

export interface SolarisVfxOptions {
  /** default world rect (both scenes use a 1120 × 630 stage) */
  view?: { left: number; right: number; top: number; bottom: number };
  /** ground lane (world Y) for lane-wide effects */
  lane?: { top: number; bottom: number };
}

export class SolarisVfxOverlay {
  readonly active = new Set<ActiveEffect>();
  private renderer: THREE.WebGLRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(0, 1120, 0, -630, -1000, 1000);
  private target: THREE.WebGLRenderTarget | null = null;
  private blurTargets: THREE.WebGLRenderTarget[] = [];
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh | null = null;
  private blurMaterial: THREE.ShaderMaterial | null = null;
  private compositeMaterial: THREE.ShaderMaterial | null = null;
  private readonly view = { left: 0, right: 1120, top: 0, bottom: 630 };
  private readonly ctx: VfxContext = { laneTop: 350, laneBottom: 505, viewTop: 0 };
  private cssW = 1;
  private cssH = 1;
  /** the canvas still shows something and needs one clear after the last effect ends */
  private dirty = false;
  private lost = false;
  private disposed = false;

  private readonly onLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    // effects that were in flight must not replay once the context comes back; scenes fall back to Pixi meanwhile
    this.clear();
  };
  private readonly onRestored = () => {
    this.lost = false;
    this.dirty = true;
  };

  /** Never throws: without WebGL the overlay is simply inert. */
  constructor(host: HTMLElement | null | undefined, opts: SolarisVfxOptions = {}) {
    if (opts.view) this.setViewRect(opts.view.left, opts.view.right, opts.view.top, opts.view.bottom);
    if (opts.lane) this.setLane(opts.lane.top, opts.lane.bottom);
    if (!host || typeof document === 'undefined') return;
    try {
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: false });
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 0);
      renderer.autoClear = false;
      const canvas = renderer.domElement;
      canvas.setAttribute('data-skill-vfx-overlay', 'true');
      canvas.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;image-rendering:pixelated;';
      canvas.addEventListener('webglcontextlost', this.onLost, false);
      canvas.addEventListener('webglcontextrestored', this.onRestored, false);
      this.renderer = renderer;
      this.canvas = canvas;
      this.buildPipeline();
      host.appendChild(canvas);
      this.setViewport(host.clientWidth || 1120, host.clientHeight || 630);
    } catch (err) {
      console.warn('[vfx] skill overlay disabled', err);
      this.teardownGpu();
    }
  }

  /** WebGL is up and the overlay draws effects. */
  get available(): boolean {
    return !!this.renderer && !this.lost && !this.disposed;
  }

  private buildPipeline() {
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    const linearTarget = () =>
      new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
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
      transparent: false,
      blending: THREE.NoBlending,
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
          // Both buffers hold premultiplied colour (normal blending onto a cleared target).
          vec4 sharp = texture2D(map, tex);
          vec3 glow = texture2D(glowMap, tex).rgb * strength;
          float glowA = clamp(max(glow.r, max(glow.g, glow.b)), 0., 1.);
          vec3 light = sharp.rgb + glow;                           // additive halo
          float a = clamp(sharp.a + (1. - sharp.a) * glowA, 0., 1.);
          if (a < .003) discard;
          gl_FragColor = vec4(min(light / a, vec3(1.)), a);       // canvas is not premultiplied
          #include <colorspace_fragment>
        }
      `,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMaterial);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  /** CSS size of the stage (the Pixi `app.screen`). */
  setViewport(cssW: number, cssH: number) {
    const w = Math.max(1, Math.round(cssW));
    const h = Math.max(1, Math.round(cssH));
    if (w === this.cssW && h === this.cssH) return;
    this.cssW = w;
    this.cssH = h;
    this.renderer?.setSize(w, h, false);
    this.dirty = true;
  }

  /** Visible world rect (world units, Y down), i.e. the inverse of the scene's world-layer transform. */
  setViewRect(left: number, right: number, top: number, bottom: number) {
    const v = this.view;
    if (v.left === left && v.right === right && v.top === top && v.bottom === bottom) return;
    v.left = left;
    v.right = right;
    v.top = top;
    v.bottom = bottom;
    this.ctx.viewTop = top;
    // World Y grows downward; effect space is Y-up (three.y = −world.y).
    this.camera.left = left;
    this.camera.right = right;
    this.camera.top = -top;
    this.camera.bottom = -bottom;
    this.camera.updateProjectionMatrix();
  }

  /** Ground lane (world Y range) used by lane-wide effects (스테인드글라스의 개화). */
  setLane(top: number, bottom: number) {
    this.ctx.laneTop = top;
    this.ctx.laneBottom = bottom;
  }

  /** Starts an effect; false when nothing was drawn (no WebGL, unknown effect) so the caller can fall back. */
  cast(ev: SkillVfxEvent): boolean {
    if (!this.available) return false;
    let effect: VfxEffect | null = null;
    try {
      effect =
        createMageEffect(ev, this.ctx) ??
        createPriestEffect(ev, this.ctx) ??
        createCupidEffect(ev, this.ctx) ??
        createWitchEffect(ev, this.ctx);
    } catch (err) {
      console.warn('[vfx] effect failed', err);
      return false;
    }
    if (!effect) return false;
    while (this.active.size >= MAX_ACTIVE) {
      const oldest = this.active.values().next().value;
      if (!oldest) break;
      this.remove(oldest);
    }
    this.scene.add(effect.root);
    effect.update(0, 0);
    this.active.add({ effect, time: 0 });
    this.dirty = true;
    return true;
  }

  /** Dungeon conveyor: effects lying on the road move with it. */
  shiftX(dx: number) {
    if (dx === 0) return;
    for (const a of this.active) a.effect.root.position.x += dx;
  }

  /** Advances effects by `dt` (fight time: hit-stops freeze them) and renders. */
  update(dt: number) {
    if (!this.available) return;
    for (const a of this.active) {
      a.time += dt;
      if (a.time >= a.effect.duration) {
        this.remove(a);
        continue;
      }
      a.effect.update(a.time, dt);
    }
    this.render();
  }

  /** Drops every active effect (context loss, scene reset). */
  clear() {
    for (const a of [...this.active]) this.remove(a);
  }

  private remove(a: ActiveEffect) {
    this.active.delete(a);
    this.scene.remove(a.effect.root);
    disposeObject(a.effect.root);
  }

  private render() {
    const { renderer, target, blurTargets, blurMaterial, compositeMaterial, quad } = this;
    if (!renderer || !target || !blurMaterial || !compositeMaterial || !quad) return;
    if (this.active.size === 0) {
      // Zero idle GPU cost: one clear after the last effect, then nothing.
      if (this.dirty) {
        renderer.setRenderTarget(null);
        renderer.clear(true, true, true);
        this.dirty = false;
      }
      return;
    }
    this.dirty = true;
    const w = Math.max(1, Math.round(this.cssW / PIXEL));
    const h = Math.max(1, Math.round(this.cssH / PIXEL));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    for (const t of blurTargets) if (t.width !== w || t.height !== h) t.setSize(w, h);

    // 1) effects → low-res nearest buffer
    renderer.setRenderTarget(target);
    renderer.clear(true, true, true);
    renderer.render(this.scene, this.camera);

    // 2) separable blur (horizontal, then vertical); the sharp layer stays untouched
    quad.material = blurMaterial;
    blurMaterial.uniforms.map.value = target.texture;
    blurMaterial.uniforms.stepSize.value.set(GLOW_SPREAD_PX / this.cssW, 0);
    renderer.setRenderTarget(blurTargets[0]);
    renderer.render(this.quadScene, this.quadCamera);
    blurMaterial.uniforms.map.value = blurTargets[0].texture;
    blurMaterial.uniforms.stepSize.value.set(0, GLOW_SPREAD_PX / this.cssH);
    renderer.setRenderTarget(blurTargets[1]);
    renderer.render(this.quadScene, this.quadCamera);

    // 3) sharp pixels + additive halo → screen
    quad.material = compositeMaterial;
    renderer.setRenderTarget(null);
    renderer.clear(true, true, true);
    renderer.render(this.quadScene, this.quadCamera);
  }

  private teardownGpu() {
    this.target?.dispose();
    for (const t of this.blurTargets) t.dispose();
    this.blurTargets = [];
    this.target = null;
    this.blurMaterial?.dispose();
    this.compositeMaterial?.dispose();
    this.blurMaterial = null;
    this.compositeMaterial = null;
    if (this.quad) {
      this.quad.geometry.dispose();
      this.quadScene.remove(this.quad);
      this.quad = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('webglcontextlost', this.onLost, false);
      this.canvas.removeEventListener('webglcontextrestored', this.onRestored, false);
      this.canvas.remove();
      this.canvas = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.clear();
    this.teardownGpu();
  }
}

/** Disposes an effect's GPU resources once each (effects share geometries / materials between meshes). */
function disposeObject(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (m.geometry) geometries.add(m.geometry);
    const mat = m.material;
    if (Array.isArray(mat)) mat.forEach((x) => materials.add(x));
    else if (mat) materials.add(mat);
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

/** Creates and mounts the overlay; null when WebGL is unavailable (callers keep their Pixi effects). */
export function mountSolarisVfxOverlay(host: HTMLElement | null | undefined, opts?: SolarisVfxOptions): SolarisVfxOverlay | null {
  const overlay = new SolarisVfxOverlay(host, opts);
  if (!overlay.available) {
    overlay.dispose();
    return null;
  }
  return overlay;
}
