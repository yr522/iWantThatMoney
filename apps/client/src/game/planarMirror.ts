/**
 * What a level surface reflects: the scene drawn once more, seen from below that surface, into a small picture.
 * Only objects on MIRROR_LAYER appear in it.
 */
import * as THREE from 'three';

export const MIRROR_LAYER = 1;
/** The ground leaves out this much above the surface, or a road would hide everything standing on it. */
const SKIN = 0.15;
const NOWHERE = -1e4;

const PLANE = new THREE.Plane();
const CLIP = new THREE.Vector4();
const Q = new THREE.Vector4();
const AT = new THREE.Vector3();

export type MirrorBounds =
  | { y: number; far: number; near: number; spread: number }
  | { y: number; bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; spread: number };

/** The mirrored picture is upside down: this is where to look for what lies at `clip` on the surface. */
export const MIRROR_GLSL = /* glsl */ `
uniform sampler2D uMirror;
vec3 mirrored(vec4 clip, vec2 off) {
  // Stored the way a screen shows it, see PlanarMirror.
  return sRGBTransferEOTF(texture2D(uMirror, clamp(clip.xy / clip.w * vec2(0.5, -0.5) + 0.5 + off, 0.002, 0.998))).rgb;
}
`;

/**
 * Computes the scissor rectangle (in render-target pixels) covering the visible portion of the mirror surface.
 * Returns null when a bounded water surface is completely behind or outside the camera view.
 */
export function computeMirrorScissor(
  eye: THREE.PerspectiveCamera,
  at: MirrorBounds,
  width: number,
  height: number,
): { x: number; y: number; w: number; h: number } | null {
  const { y, spread } = at;
  if ('bounds' in at) {
    const { minX, maxX, minZ, maxZ } = at.bounds;
    if (minZ >= eye.position.z - 0.5) return null;
    const z0 = Math.min(minZ, eye.position.z - 0.5);
    const z1 = Math.min(maxZ, eye.position.z - 0.5);
    let minNdcX = Infinity;
    let maxNdcX = -Infinity;
    let minNdcY = Infinity;
    let maxNdcY = -Infinity;
    for (const x of [minX, maxX]) {
      for (const z of [z0, z1]) {
        AT.set(x, y, z).project(eye);
        if (AT.x < minNdcX) minNdcX = AT.x;
        if (AT.x > maxNdcX) maxNdcX = AT.x;
        if (AT.y < minNdcY) minNdcY = AT.y;
        if (AT.y > maxNdcY) maxNdcY = AT.y;
      }
    }
    if (maxNdcX < -1 || minNdcX > 1 || maxNdcY < -1 || minNdcY > 1) return null;
    const x0 = Math.floor(Math.max(0, 0.5 + minNdcX * 0.5 - spread) * width);
    const x1 = Math.ceil(Math.min(1, 0.5 + maxNdcX * 0.5 + spread) * width);
    const y0 = Math.floor(Math.max(0, 0.5 - maxNdcY * 0.5 - spread) * height);
    const y1 = Math.ceil(Math.min(1, 0.5 - minNdcY * 0.5 + spread) * height);
    if (x1 <= x0 || y1 <= y0) return null;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  const { far, near } = at;
  // Rows count from the top here, as the picture is upside down.
  const row = (z: number) => 0.5 - AT.set(eye.position.x, y, Math.min(z, eye.position.z - 1)).project(eye).y / 2;
  const from = Math.floor(Math.max(0, Math.min(1, row(far) - spread)) * height);
  const to = Math.ceil(Math.max(0, Math.min(1, row(near) + spread)) * height);
  return { x: 0, y: from, w: width, h: Math.max(1, to - from) };
}

export class PlanarMirror {
  private readonly blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  private readonly target = new THREE.WebGLRenderTarget(1, 1, { colorSpace: THREE.SRGBColorSpace, stencilBuffer: false });
  private readonly camera = new THREE.PerspectiveCamera();
  /** `uSkin`: nothing of the ground below this height is drawn; far below everything except while mirroring. */
  readonly uniforms = { uMirror: { value: this.blank as THREE.Texture }, uSkin: { value: NOWHERE } };

  /**
   * `at`: height of the surface and its 1D (`far`/`near`) or 2D (`bounds`) extent.
   * `share`: size of the mirror target relative to the screen's.
   */
  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly at: MirrorBounds,
    private readonly share: number,
  ) {
    // three.js writes linear colours into render targets and works out every material's program anew whenever that
    // changes: here twice a frame, a fifth of all the time spent. Marked like this, the target takes the same colours
    // as the screen, and the same programs serve both.
    (this.target as THREE.WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    this.target.scissorTest = true;
    this.blank.needsUpdate = true;
    this.camera.layers.set(MIRROR_LAYER);
    this.camera.matrixAutoUpdate = true;
  }

  /** Size of the screen in device pixels. */
  resize(width: number, height: number) {
    this.target.setSize(Math.max(1, Math.round(width * this.share)), Math.max(1, Math.round(height * this.share)));
  }

  /**
   * Renders the mirrored pass from below the surface.
   * `sky`: optional sky dome/sphere centered on the camera; `cutawayUniform`: disabled during mirror pass so walls reflect solid.
   */
  render(
    scene: THREE.Scene,
    eye: THREE.PerspectiveCamera,
    sky?: THREE.Object3D | null,
    opts?: { cutawayUniform?: { value: number } },
  ): boolean {
    const rect = computeMirrorScissor(eye, this.at, this.target.width, this.target.height);
    if (!rect) return false;
    const { renderer, camera, uniforms } = this;
    // The camera only ever nods, never rolls or turns: mirroring it is a change of height and of nod.
    const { y } = this.at;
    camera.position.set(eye.position.x, 2 * y - eye.position.y, eye.position.z);
    camera.rotation.set(-eye.rotation.x, 0, 0);
    camera.updateMatrixWorld();
    camera.projectionMatrix.copy(eye.projectionMatrix);
    this.cutBelow();
    this.target.scissor.set(rect.x, rect.y, rect.w, rect.h);
    const skyY = sky ? sky.position.y : 0;
    if (sky) {
      sky.position.y = camera.position.y;
      sky.updateMatrixWorld();
    }
    const prevCutaway = opts?.cutawayUniform ? opts.cutawayUniform.value : 0;
    if (opts?.cutawayUniform) opts.cutawayUniform.value = 0;
    uniforms.uSkin.value = y + SKIN;
    // A picture may not be read while it is being drawn.
    uniforms.uMirror.value = this.blank;
    const before = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(this.target);
      renderer.clear();
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(before);
      uniforms.uMirror.value = this.target.texture;
      uniforms.uSkin.value = NOWHERE;
      if (opts?.cutawayUniform) opts.cutawayUniform.value = prevCutaway;
      if (sky) {
        sky.position.y = skyY;
        sky.updateMatrixWorld();
      }
    }
    return true;
  }

  /** Tilts the near plane onto the surface, so what lies below it is cut off (Lengyel's oblique clipping). */
  private cutBelow() {
    PLANE.normal.set(0, 1, 0);
    PLANE.constant = -this.at.y;
    PLANE.applyMatrix4(this.camera.matrixWorldInverse);
    const p = this.camera.projectionMatrix.elements;
    CLIP.set(PLANE.normal.x, PLANE.normal.y, PLANE.normal.z, PLANE.constant);
    Q.set((Math.sign(CLIP.x) + p[8]) / p[0], (Math.sign(CLIP.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    CLIP.multiplyScalar(2 / CLIP.dot(Q));
    p[2] = CLIP.x;
    p[6] = CLIP.y;
    p[10] = CLIP.z + 1;
    p[14] = CLIP.w;
  }

  dispose() {
    this.target.dispose();
    this.blank.dispose();
  }
}
