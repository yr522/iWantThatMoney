import * as THREE from 'three';

/**
 * three.js throws a shader away with the last material that uses it. Effects come and go with materials of their own, so
 * theirs would be built again, a short stall each time, for every skill and every hit. This keeps one material of each
 * kind until the scene ends.
 */
export class ShaderKeeper {
  private readonly kept = new Map<string, THREE.Material>();

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  /** In place of `material.dispose()`. */
  release(material: THREE.Material) {
    const { programs } = this.renderer.properties.get(material) as { programs?: Map<string, unknown> };
    const fresh = programs ? [...programs.keys()].filter((key) => !this.kept.has(key)) : [];
    if (fresh.length === 0) material.dispose();
    for (const key of fresh) this.kept.set(key, material);
  }

  dispose() {
    for (const m of new Set(this.kept.values())) m.dispose();
    this.kept.clear();
  }
}
