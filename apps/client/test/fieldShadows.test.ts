import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { FieldShadows, shadowMatrix } from '../src/game/fieldShadows';

const flat = { y: 2, slopeX: 0, slopeZ: 0 };
const at = (m: THREE.Matrix4, u: number, v: number) => new THREE.Vector3(u, v, 0).applyMatrix4(m);

test('a shadow starts at the feet and lies on the ground', () => {
  const m = shadowMatrix(new THREE.Matrix4(), 1.5, 4, 10, -3, flat);
  const feet = at(m, 0, 0);
  const head = at(m, 0, 1);
  assert.deepEqual([feet.x, feet.z], [10, -3]);
  assert.equal(feet.y, head.y);
  assert.ok(feet.y > flat.y && feet.y < flat.y + 0.05);
  assert.ok(head.x > feet.x && head.z < feet.z, 'away from the camera, to the right');
});

test('a mirrored picture has a mirrored shadow that still falls the same way', () => {
  const m = shadowMatrix(new THREE.Matrix4(), -2, 4, 0, 0, flat);
  assert.equal(at(m, 0.5, 0).x, -1);
  assert.ok(at(m, 0, 1).x > 0);
});

test('a shadow follows a ramp', () => {
  const ground = { y: 1, slopeX: 0.5, slopeZ: -0.4 };
  const m = shadowMatrix(new THREE.Matrix4(), 2, 3, 5, 5, ground);
  for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
    const p = at(m, u, v);
    const surface = ground.y + (p.x - 5) * ground.slopeX + (p.z - 5) * ground.slopeZ;
    assert.ok(Math.abs(p.y - surface - 0.02) < 1e-6);
  }
});

test('things with the same picture share a material until it is released', () => {
  const shadows = new FieldShadows(new THREE.Scene(), new THREE.PlaneGeometry(1, 1));
  const picture = new THREE.Texture();
  const a = shadows.cast(picture, 1, 2, 0, 0, flat);
  assert.equal(shadows.cast(picture, 1, 2, 4, 0, flat).material, a.material);
  shadows.release(picture);
  assert.notEqual(shadows.material(picture), a.material);
});
