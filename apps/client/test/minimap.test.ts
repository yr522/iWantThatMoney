import assert from 'node:assert/strict';
import test from 'node:test';
import { FIELD_MAPS, type FieldMapDef } from '@moratorium/shared';
import { fieldMinimapBase, minimapWindow, streetMinimapBase, type MinimapBase } from '../src/game/minimap.js';

const bases: [string, MinimapBase][] = Object.values(FIELD_MAPS as Record<string, FieldMapDef>).flatMap((map) =>
  (map.layout?.floors ?? [null]).map((_, i): [string, MinimapBase] => [`${map.id} ${i}`, fieldMinimapBase(map, i)]));
bases.push(['street', streetMinimapBase('광장')]);

test('every place paints inside its own edges and shows a way out', () => {
  for (const [id, base] of bases) {
    let painted = 0;
    base.paint((_ink, x, z, w, d) => {
      painted++;
      assert.ok(x >= base.minX - 1e-6 && z >= base.minZ - 1e-6, `${id}: starts inside`);
      assert.ok(x + w <= base.minX + base.width + 1e-6 && z + d <= base.minZ + base.depth + 1e-6, `${id}: ends inside`);
    });
    assert.ok(painted > 0 && base.name, id);
    assert.ok(base.spots.length > 0, `${id}: has a door`);
    for (const s of base.spots) assert.ok(s.x >= base.minX && s.x <= base.minX + base.width && s.z >= base.minZ && s.z <= base.minZ + base.depth, `${id}: door on the map`);
  }
});

test('the close view follows the player and stops at the edges', () => {
  const base: MinimapBase = { name: 'x', minX: -50, minZ: -50, width: 100, depth: 100, closeWidth: 40, grain: 1, spots: [], paint: () => {} };
  const mid = minimapWindow(base, { x: 0, z: 0 }, 200, 100, false);
  assert.deepEqual(mid, { scale: 5, left: -20, top: -10 });
  assert.equal(minimapWindow(base, { x: -49, z: 49 }, 200, 100, false).left, -50);
  assert.equal(minimapWindow(base, { x: -49, z: 49 }, 200, 100, false).top, 30);
});

test('the whole view fits the place and centres it, wherever the player is', () => {
  const base: MinimapBase = { name: 'x', minX: 0, minZ: 0, width: 100, depth: 100, closeWidth: 40, grain: 1, spots: [], paint: () => {} };
  assert.deepEqual(minimapWindow(base, { x: 90, z: 5 }, 200, 100, true), { scale: 1, left: -50, top: 0 });
});
