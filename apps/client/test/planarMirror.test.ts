import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CELL_SOLID, CELL_WALK, CELL_WATER, type CompiledFloor } from '@moratorium/shared';
import { computeMirrorScissor } from '../src/game/planarMirror';
import { buildShoreDistanceData } from '../src/game/fieldTerrain';

function makeCamera(x = 0, y = 7, z = 12, pitchDeg = 30) {
  const cam = new THREE.PerspectiveCamera(42, 16 / 9, 0.2, 220);
  cam.position.set(x, y, z);
  cam.rotation.set((-pitchDeg * Math.PI) / 180, 0, 0);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
}

test('computeMirrorScissor handles 1D band mode', () => {
  const cam = makeCamera(0, 4.3, 13.6, 8.8);
  const rect = computeMirrorScissor(cam, { y: -0.35, far: -20, near: -4, spread: 0.05 }, 640, 360);
  assert.ok(rect !== null);
  assert.equal(rect.x, 0);
  assert.equal(rect.w, 640);
  assert.ok(rect.y >= 0 && rect.h >= 1 && rect.y + rect.h <= 360);
});

test('computeMirrorScissor culls out-of-view 2D bounds and bounds in-view water', () => {
  const cam = makeCamera(0, 7, 12, 30);
  // In front of camera
  const visible = computeMirrorScissor(
    cam,
    { y: -0.4, bounds: { minX: -5, maxX: 5, minZ: -6, maxZ: 2 }, spread: 0.06 },
    640,
    360,
  );
  assert.ok(visible !== null);
  assert.ok(visible.w > 0 && visible.w <= 640);
  assert.ok(visible.h > 0 && visible.h <= 360);

  // Completely behind camera
  assert.equal(
    computeMirrorScissor(cam, { y: -0.4, bounds: { minX: -5, maxX: 5, minZ: 13, maxZ: 20 }, spread: 0.06 }, 640, 360),
    null,
  );

  // Far to the left off-screen
  assert.equal(
    computeMirrorScissor(cam, { y: -0.4, bounds: { minX: -90, maxX: -70, minZ: -5, maxZ: 5 }, spread: 0.01 }, 640, 360),
    null,
  );
});

test('buildShoreDistanceData encodes 0 on banks/drops, >0 inside lake, and ignores bridges', () => {
  const cols = 12;
  const rows = 12;
  const kind = new Uint8Array(cols * rows).fill(CELL_WALK);
  const bridge = new Uint8Array(cols * rows);
  const waterY = new Float32Array(cols * rows);
  for (let r = 2; r <= 9; r++) {
    for (let c = 2; c <= 9; c++) {
      const i = r * cols + c;
      kind[i] = CELL_WATER;
      waterY[i] = r <= 3 ? 2.1 : -0.4;
    }
  }
  // Bridge crossing at r = 6
  for (let c = 2; c <= 9; c++) {
    const i = 6 * cols + c;
    kind[i] = CELL_WALK;
    bridge[i] = 1;
    waterY[i] = -0.4;
  }
  // Solid corner
  kind[0] = CELL_SOLID;

  const floor = {
    cols,
    rows,
    kind,
    bridge,
    waterY,
  } as unknown as CompiledFloor;

  const rgba = buildShoreDistanceData(floor);
  assert.equal(rgba.length, cols * rows * 4);
  // Dry bank is 0
  assert.equal(rgba[(1 * cols + 5) * 4], 0);
  // Waterfall drop edge (r = 3 -> r = 4) is 0
  assert.equal(rgba[(3 * cols + 5) * 4], 0);
  assert.equal(rgba[(4 * cols + 5) * 4], 0);
  // Deep interior lake (r = 7, c = 6) is > 0
  assert.ok(rgba[(7 * cols + 6) * 4] > 0);
  // Bridge interior cell (r = 6, c = 6) is treated as open water, NOT bank (0)
  assert.ok(rgba[(6 * cols + 6) * 4] > 0);
});
