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

/** The mirrored picture is upside down: this is where to look for what lies at `clip` on the surface. */
export const MIRROR_GLSL = /* glsl */ `
uniform sampler2D uMirror;
vec3 mirrored(vec4 clip, vec2 off) {
  // Stored the way a screen shows it, see RoadMirror.
  return sRGBTransferEOTF(texture2D(uMirror, clamp(clip.xy / clip.w * vec2(0.5, -0.5) + 0.5 + off, 0.002, 0.998))).rgb;
}
`;

export class RoadMirror {
  private readonly blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  private readonly target = new THREE.WebGLRenderTarget(1, 1, { colorSpace: THREE.SRGBColorSpace, stencilBuffer: false });
  private readonly camera = new THREE.PerspectiveCamera();
  /** `uSkin`: nothing of the ground below this height is drawn; far below everything except while mirroring. */
  readonly uniforms = { uMirror: { value: this.blank as THREE.Texture }, uSkin: { value: NOWHERE } };

  /**
   * `y`: height of the surface; `far`, `near`: the depths it lies between. `share`: size of the picture next to the
   * screen's. `spread`: how far off, in screen heights, the surface looks for what it shows.
   */
  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly at: { y: number; far: number; near: number; spread: number },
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

  /** `sky` surrounds whoever looks, so it comes along below the surface. */
  /** `eye` and everything in the scene must know where they are. */
  render(scene: THREE.Scene, eye: THREE.PerspectiveCamera, sky: THREE.Object3D) {
    const { renderer, camera, uniforms } = this;
    // The camera only ever nods, never rolls or turns: mirroring it is a change of height and of nod.
    const { y } = this.at;
    camera.position.set(eye.position.x, 2 * y - eye.position.y, eye.position.z);
    camera.rotation.set(-eye.rotation.x, 0, 0);
    camera.updateMatrixWorld();
    camera.projectionMatrix.copy(eye.projectionMatrix);
    this.cutBelow();
    this.onlyWhatShows(eye);
    const skyY = sky.position.y;
    sky.position.y = camera.position.y;
    sky.updateMatrixWorld();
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
      sky.position.y = skyY;
      sky.updateMatrixWorld();
    }
  }

  /** The surface fills only some rows of the screen, so only those are drawn. */
  private onlyWhatShows(eye: THREE.PerspectiveCamera) {
    const { y, far, near, spread } = this.at;
    // Rows count from the top here, as the picture is upside down.
    const row = (z: number) => 0.5 - AT.set(eye.position.x, y, Math.min(z, eye.position.z - 1)).project(eye).y / 2;
    const h = this.target.height;
    const from = Math.floor(Math.max(0, Math.min(1, row(far) - spread)) * h);
    const to = Math.ceil(Math.max(0, Math.min(1, row(near) + spread)) * h);
    this.target.scissor.set(0, from, this.target.width, Math.max(1, to - from));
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
