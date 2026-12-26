/**
 * Shadows of the flat pictures that stand in a field: the same picture laid on the ground, away from the sun.
 * One flat mesh each, like the round spots they replace, so there is no second pass over the scene.
 */
import * as THREE from 'three';

/** How far a shadow reaches for every metre of height: to the right, and away from the camera. */
const REACH_X = 0.52;
const REACH_Z = 0.62;
const OPACITY = 0.4;
const SHADOW_PROGRAM_KEY = 'field-shadow-flat-v1';
/** Just over the ground, so the two do not flicker through each other. */
const LIFT = 0.02;

export interface ShadowGround {
  y: number;
  slopeX: number;
  slopeZ: number;
}

/** Lays the unit plane (feet at 0, head at 1) on the ground. A negative width mirrors it. */
export function shadowMatrix(out: THREE.Matrix4, width: number, height: number, x: number, z: number, ground: ShadowGround): THREE.Matrix4 {
  const dx = height * REACH_X;
  const dz = -height * REACH_Z;
  return out.set(
    width, dx, 0, x,
    width * ground.slopeX, dx * ground.slopeX + dz * ground.slopeZ, 1, ground.y + LIFT,
    0, dz, 0, z,
    0, 0, 0, 1,
  );
}

/** Shadows that lie over each other darken the ground only once. Needs a renderer with a stencil buffer, cleared every frame. */
export const ONCE_PER_PIXEL = {
  stencilWrite: true,
  stencilRef: 1,
  stencilFunc: THREE.NotEqualStencilFunc,
  stencilZPass: THREE.ReplaceStencilOp,
} as const;

export class FieldShadows {
  private readonly materials = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
  private strength = 1;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly unitPlane: THREE.PlaneGeometry,
  ) {}

  /** Shared by everything that shows this picture. */
  material(picture: THREE.Texture): THREE.MeshBasicMaterial {
    let mat = this.materials.get(picture);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        map: picture,
        color: 0x000000,
        transparent: true,
        opacity: OPACITY,
        alphaTest: OPACITY * 0.5,
        depthWrite: false,
        side: THREE.DoubleSide, // mirrored pictures show their back
        forceSinglePass: true, // otherwise three.js draws back and front one after the other
        ...ONCE_PER_PIXEL,
      });
      // Every pixel that passes the cutoff gets the same opacity (and the stencil mark), so overlaps merge without seams.
      mat.customProgramCacheKey = () => SHADOW_PROGRAM_KEY;
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\n\tdiffuseColor.a = opacity;',
        );
      };
      this.materials.set(picture, mat);
      this.fade(mat);
    }
    return mat;
  }

  private fade(mat: THREE.MeshBasicMaterial) {
    mat.opacity = OPACITY * this.strength;
    mat.alphaTest = mat.opacity * 0.5; // the cutoff is on picture times opacity
  }

  /** How dark the shadows are, 0..1: fainter when the sun is low or gone. */
  setStrength(strength: number) {
    const next = Math.max(0.05, strength);
    if (Math.abs(next - this.strength) < 0.004) return;
    this.strength = next;
    for (const mat of this.materials.values()) this.fade(mat);
  }

  cast(picture: THREE.Texture, width: number, height: number, x: number, z: number, ground: ShadowGround): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitPlane, this.material(picture));
    mesh.matrixAutoUpdate = false;
    this.place(mesh, width, height, x, z, ground);
    this.scene.add(mesh);
    return mesh;
  }

  place(mesh: THREE.Mesh, width: number, height: number, x: number, z: number, ground: ShadowGround) {
    shadowMatrix(mesh.matrix, width, height, x, z, ground);
    mesh.matrixWorldNeedsUpdate = true;
  }

  /** For a picture that goes away before the field does. */
  release(picture: THREE.Texture) {
    this.materials.get(picture)?.dispose();
    this.materials.delete(picture);
  }

  dispose() {
    for (const mat of this.materials.values()) mat.dispose();
    this.materials.clear();
  }
}
