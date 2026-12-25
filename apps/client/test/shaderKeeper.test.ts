import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { ShaderKeeper } from '../src/game/shaderKeeper';

/** A material that was drawn with the given shaders; counts how often it is thrown away. */
function setUp() {
  const programs = new Map<THREE.Material, Map<string, unknown>>();
  const gone: string[] = [];
  const renderer = { properties: { get: (m: THREE.Material) => ({ programs: programs.get(m) }) } } as unknown as THREE.WebGLRenderer;
  const drawn = (name: string, ...keys: string[]) => {
    const m = new THREE.MeshBasicMaterial();
    if (keys.length) programs.set(m, new Map(keys.map((k) => [k, {}])));
    m.addEventListener('dispose', () => gone.push(name));
    return m;
  };
  return { keeper: new ShaderKeeper(renderer), drawn, gone };
}

test('one material of each shader is kept, all others are thrown away', () => {
  const { keeper, drawn, gone } = setUp();
  keeper.release(drawn('a1', 'a'));
  keeper.release(drawn('a2', 'a'));
  keeper.release(drawn('b1', 'b'));
  keeper.release(drawn('a3', 'a'));
  assert.deepEqual(gone, ['a2', 'a3']);
});

test('a material never drawn is thrown away', () => {
  const { keeper, drawn, gone } = setUp();
  keeper.release(drawn('unseen'));
  assert.deepEqual(gone, ['unseen']);
});

test('the end of the scene throws away what was kept, once each', () => {
  const { keeper, drawn, gone } = setUp();
  keeper.release(drawn('both', 'a', 'b'));
  keeper.release(drawn('c', 'c'));
  assert.deepEqual(gone, []);
  keeper.dispose();
  assert.deepEqual(gone, ['both', 'c']);
});
