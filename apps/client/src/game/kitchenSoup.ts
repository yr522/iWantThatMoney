/** The carrot soup of the restaurant kitchen: its milky surface with herbs, and the carrot that softens in it. */
import * as THREE from 'three';
import { hash2 } from './fieldTiles';
import { mixInto, rampInto, rgb, smoothDataTexture, smoothFbm2D, smoothTexture, smoothstep } from './kitchenScene';

const CREAM = ['#a39478', '#b3a58b', '#c0b49c', '#ccc2ad'].map(rgb), BUTTER = rgb('#c4a266');
/** Milk turning slowly round the pot, a little butter melted into it towards the rim. One gradient; no specks or bubbles. */
export function paintSoup() {
  return smoothTexture(256, 256, (px, py, o) => {
    const x = (px + 0.5) / 128 - 1, y = (py + 0.5) / 128 - 1, r = Math.hypot(x, y);
    // The deeper in, the further it has turned, so the noise is drawn out into soft arms.
    const turn = 2.6 * (1 - r), c = Math.cos(turn), s = Math.sin(turn);
    const u = x * c - y * s, v = x * s + y * c;
    const drift = smoothFbm2D(u * 2.1 + 9, v * 2.1 + 9, 401, 3);
    rampInto(o, CREAM, 1.7 + (drift - 0.5) * 3.4);
    const oil = smoothstep(0.5, 0.8, smoothFbm2D(u * 1.6 + 3, v * 1.6 + 5, 419, 2)) * 0.3 + smoothstep(0.8, 1, r) * 0.42;
    mixInto(o, [o.r, o.g, o.b], BUTTER, oil);
  });
}

/** Slow swells of the surface, so the light of the kitchen lies on it in soft shapes. */
export const soupSwell = () => smoothDataTexture(128, 128, (x, y) => smoothFbm2D(x / 24, y / 24, 443, 2));

/** What shows of a piece below the milk: its own colour, fading out. */
export const sunkenGlow = () => smoothTexture(64, 64, (x, y, o) => {
  const d = Math.hypot(x + 0.5 - 32, y + 0.5 - 32) / 32;
  [o.r, o.g, o.b] = rgb('#cf8344');
  o.a = 255 * 0.5 * (1 - smoothstep(0.5, 1, d));
});

const HERBS = 11;
/** A few torn leaves of parsley, each lying by itself. */
export function herbs(material: THREE.MeshStandardMaterial) {
  const shape = new THREE.Shape();
  shape.moveTo(-1, 0);
  shape.bezierCurveTo(-0.7, 0.55, -0.1, 0.3, 0.05, 0.62);
  shape.bezierCurveTo(0.3, 0.42, 0.75, 0.4, 1, 0.02);
  shape.bezierCurveTo(0.6, -0.15, 0.4, -0.6, 0.02, -0.46);
  shape.bezierCurveTo(-0.3, -0.62, -0.7, -0.4, -1, 0);
  const leaf = new THREE.ShapeGeometry(shape, 5).rotateX(-Math.PI / 2);
  const pos = leaf.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, 0.22 * pos.getX(i) ** 2 + 0.3 * pos.getZ(i) ** 2);
  leaf.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(leaf, material, HERBS);
  const seat = new THREE.Object3D(), tone = new THREE.Color();
  for (let i = 0; i < HERBS; i++) {
    const r = (k: number) => hash2(i, k, 433);
    const a = i * 2.4 + r(1) * 0.9, far = 0.2 + 0.68 * Math.sqrt((i + r(2)) / HERBS);
    seat.position.set(Math.sin(a) * far, 0.006, Math.cos(a) * far);
    seat.rotation.set(0, r(3) * 6.3, 0);
    seat.scale.setScalar(0.034 + 0.034 * r(4));
    seat.updateMatrix();
    mesh.setMatrixAt(i, seat.matrix);
    mesh.setColorAt(i, tone.set('#3f7a26').lerp(new THREE.Color('#84ad3c'), r(5)));
  }
  mesh.name = 'herbs';
  return mesh;
}

/** Turns a PBR material of the scene into carrot that loses its core and rings as it cooks, and takes a film of soup at the waterline. */
export function carrotSkin(material: THREE.MeshStandardMaterial) {
  const uniforms = { uCooked: { value: 0 }, uLevel: { value: new THREE.Vector4(0, 1, 0, 0) } };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCooked = uniforms.uCooked;
    shader.uniforms.uLevel = uniforms.uLevel;
    shader.vertexShader = `uniform float uCooked;
attribute vec3 soft;
attribute vec3 softNormal;
attribute float root;
varying float vRoot;
varying vec3 vWorldAt;
${shader.vertexShader
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = normalize(mix(objectNormal, softNormal, uCooked));')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed = mix(transformed, soft, uCooked);
  vRoot = root;
  vWorldAt = (modelMatrix * vec4(transformed, 1.0)).xyz;`)}`;
    shader.fragmentShader = `uniform float uCooked;
uniform vec4 uLevel;
varying float vRoot;
varying vec3 vWorldAt;
${shader.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 raw = mix(vec3(0.72, 0.42, 0.045), vec3(0.68, 0.15, 0.01), smoothstep(0.34, 0.5, vRoot));
  raw = mix(raw, vec3(0.44, 0.07, 0.008), smoothstep(0.84, 0.98, vRoot));
  // Cooked through, it is one plain orange, a touch deeper where the skin was.
  vec3 tender = mix(vec3(0.62, 0.17, 0.014), vec3(0.5, 0.108, 0.008), smoothstep(0.5, 1.0, vRoot));
  diffuseColor.rgb = mix(raw, tender, smoothstep(0.0, 0.75, uCooked));
  float above = dot(uLevel.xyz, vWorldAt) + uLevel.w;
  float film = (1.0 - smoothstep(-0.01, 0.07, above)) * (0.3 + 0.5 * uCooked);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.32, 0.14), film);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * 0.14;')}`;
  };
  return {
    material,
    cook(amount: number) { uniforms.uCooked.value = amount; },
    /** The surface of the soup is the ground plane of `pot`, wherever it leans. */
    level(pot: THREE.Object3D) {
      pot.updateWorldMatrix(true, false);
      const e = pot.matrixWorld.elements, long = Math.hypot(e[4], e[5], e[6]);
      const [x, y, z] = [e[4] / long, e[5] / long, e[6] / long];
      uniforms.uLevel.value.set(x, y, z, -(x * e[12] + y * e[13] + z * e[14]));
    },
  };
}
