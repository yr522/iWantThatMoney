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

/** The mirrored picture is upside down: this is where to look for what lies at `clip` on the surface. */
export const MIRROR_GLSL = /* glsl */ `
uniform sampler2D uMirror;
vec3 mirrored(vec4 clip, vec2 off) {
  return texture2D(uMirror, clamp(clip.xy / clip.w * vec2(0.5, -0.5) + 0.5 + off, 0.002, 0.998)).rgb;
}
`;

export class RoadMirror {
  private readonly blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  private readonly target: THREE.WebGLRenderTarget;
  private readonly camera = new THREE.PerspectiveCamera();
  /** `uSkin`: nothing of the ground below this height is drawn; far below everything except while mirroring. */
  readonly uniforms = { uMirror: { value: this.blank as THREE.Texture }, uSkin: { value: NOWHERE } };

  /** `y`: height of the surface. `share`: size of the picture next to the screen's. */
  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly y: number,
    private readonly share: number,
  ) {
    // Some older phones cannot draw into fine-grained pictures; plain ones show faint bands in the dark instead.
    const fine = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some((name) => renderer.extensions.has(name));
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, stencilBuffer: false });
    this.blank.needsUpdate = true;
    this.camera.layers.set(MIRROR_LAYER);
    this.camera.matrixAutoUpdate = true;
  }

  /** Size of the screen in device pixels. */
  resize(width: number, height: number) {
    this.target.setSize(Math.max(1, Math.round(width * this.share)), Math.max(1, Math.round(height * this.share)));
  }

  /** `sky` surrounds whoever looks, so it comes along below the surface. */
  render(scene: THREE.Scene, eye: THREE.PerspectiveCamera, sky: THREE.Object3D) {
    const { renderer, camera, uniforms } = this;
    // The camera only ever nods, never rolls or turns: mirroring it is a change of height and of nod.
    camera.position.set(eye.position.x, 2 * this.y - eye.position.y, eye.position.z);
    camera.rotation.set(-eye.rotation.x, 0, 0);
    camera.updateMatrixWorld();
    camera.projectionMatrix.copy(eye.projectionMatrix);
    this.cutBelow();
    const skyY = sky.position.y;
    sky.position.y = camera.position.y;
    uniforms.uSkin.value = this.y + SKIN;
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
      sky.position.y = skyY;
    }
  }

  /** Tilts the near plane onto the surface, so what lies below it is cut off (Lengyel's oblique clipping). */
  private cutBelow() {
    PLANE.normal.set(0, 1, 0);
    PLANE.constant = -this.y;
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
