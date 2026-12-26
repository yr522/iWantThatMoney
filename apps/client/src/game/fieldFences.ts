/** Wooden post-and-rail fences of a floor (`fences` in its layout), as two instanced meshes. */
import * as THREE from 'three';
import { floorHeightAt, type FieldFloorLayout } from '@moratorium/shared';
import type { FieldLight } from './fieldLight';
import { hash2, pixelTexture } from './fieldTiles';
import { MIRROR_LAYER } from './planarMirror';

/** Longest rail between two posts. */
const SPAN = 2.1;
const POST = { w: 0.24, h: 1.12 };
const RAILS = [0.42, 0.82] as const;

/** Light top, plain front, dark sides: the only shading a flat material gets. Order of BoxGeometry's faces. */
const FACE_SHADE = [0.66, 0.66, 1.18, 0.5, 0.96, 0.6] as const;

function shadedBox(w: number, h: number, d: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const colors = new Float32Array(24 * 3);
  FACE_SHADE.forEach((shade, face) => colors.fill(shade, face * 12, face * 12 + 12));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Wood grain along x, one plank high. */
function woodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 8;
  const ctx = canvas.getContext('2d')!;
  const tones = ['#c08a52', '#b17b45', '#a56f3c', '#cb9a62'];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 32; x++) {
      const grain = hash2(Math.floor((x + y * 5) / 5), y, 91);
      ctx.fillStyle = y === 7 ? '#7c4f2a' : y === 0 ? '#d8ab74' : grain > 0.92 ? '#8a5a31' : tones[Math.floor(grain * tones.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return pixelTexture(canvas);
}

export function buildFences(def: FieldFloorLayout, light: FieldLight, own: <T extends { dispose(): void }>(o: T) => T): THREE.InstancedMesh[] {
  const posts = new Map<string, readonly [number, number]>();
  const rails: { x: number; z: number; length: number; alongX: boolean }[] = [];
  for (const f of def.fences ?? []) {
    const length = Math.hypot(f.x1 - f.x0, f.z1 - f.z0);
    const parts = Math.max(1, Math.ceil(length / SPAN));
    for (let i = 0; i <= parts; i++) {
      const [x, z] = [f.x0 + ((f.x1 - f.x0) * i) / parts, f.z0 + ((f.z1 - f.z0) * i) / parts];
      posts.set(`${x.toFixed(2)},${z.toFixed(2)}`, [x, z]);
      if (i < parts) rails.push({ x: x + (f.x1 - f.x0) / parts / 2, z: z + (f.z1 - f.z0) / parts / 2, length: length / parts, alongX: f.z0 === f.z1 });
    }
  }
  const map = own(woodTexture());
  const material = own(light.patch(new THREE.MeshBasicMaterial({ map, vertexColors: true }), {}));
  const height = (x: number, z: number) => floorHeightAt(def, x, z, x, z);
  const place = new THREE.Object3D();

  const postMesh = own(new THREE.InstancedMesh(own(shadedBox(POST.w, POST.h, POST.w)), material, posts.size));
  [...posts.values()].forEach(([x, z], i) => {
    // Hand-cut: no two posts are quite the same height or quite straight.
    const tall = 0.94 + hash2(Math.round(x * 4), Math.round(z * 4), 17) * 0.14;
    place.position.set(x, height(x, z) + (POST.h * tall) / 2 - 0.04, z);
    place.rotation.set(0, 0, (hash2(Math.round(x * 4), Math.round(z * 4), 19) - 0.5) * 0.06);
    place.scale.set(1, tall, 1);
    place.updateMatrix();
    postMesh.setMatrixAt(i, place.matrix);
  });

  const railMesh = own(new THREE.InstancedMesh(own(shadedBox(1, 0.13, 0.08)), material, rails.length * RAILS.length));
  rails.forEach((r, i) => RAILS.forEach((y, k) => {
    place.position.set(r.x, height(r.x, r.z) + y, r.z);
    place.rotation.set(0, r.alongX ? 0 : Math.PI / 2, (hash2(i, k, 23) - 0.5) * 0.05);
    place.scale.set(r.length + 0.06, 1, 1);
    place.updateMatrix();
    railMesh.setMatrixAt(i * RAILS.length + k, place.matrix);
  }));

  for (const mesh of [postMesh, railMesh]) {
    mesh.computeBoundingSphere();
    mesh.layers.enable(MIRROR_LAYER);
  }
  return [postMesh, railMesh];
}
