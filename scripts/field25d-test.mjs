import assert from 'node:assert/strict';
import {
  FIELD_INITIAL_BUDGET_SEC,
  FIELD_MAPS,
  FIELD_MAX_BUDGET_SEC,
  FIELD_SPEED_SLACK,
  createFieldMoveState,
  decodeFieldCoord,
  encodeFieldCoord,
  evaluateFieldCameraPose,
  findSafeSpawn,
  getFieldGroundSample,
  getFieldGroundY,
  isFieldMapId,
  isFieldPointClear,
  isFieldSegmentClear,
  parseFieldWireCoord,
  snapClearWireCoord,
  stepFieldMove,
  validateFieldMoveStep,
  validateFieldPath,
  validateFieldMap,
  computeCastTarget,
  findNearestFishableZone,
  findWaterZoneAt,
  isNearLakeShore,
  isPointInLake,
  LAKE_OCTAGON_BEVEL,
} from '../packages/shared/dist/index.js';

const map = FIELD_MAPS.solaris_plaza;
const MAX_RATE = map.walkSpeed * map.units * FIELD_SPEED_SLACK;

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS ${name}`);
}

// ── Map Integrity ──
check('map registry id check rejects prototype keys', () => {
  assert.equal(isFieldMapId('solaris_plaza'), true);
  assert.equal(isFieldMapId('toString'), false);
  assert.equal(isFieldMapId('__proto__'), false);
  assert.equal(isFieldMapId('missing'), false);
  assert.equal(isFieldMapId(null), false);
});

check('all solaris_plaza spawns and NPC anchors are strictly clear', () => {
  assert.equal(isFieldPointClear(map, map.spawns.default.x, map.spawns.default.z), true);
  assert.equal(isFieldPointClear(map, map.spawns.fromInn.x, map.spawns.fromInn.z), true);
  for (const npc of map.npcs) {
    const p = encodeFieldCoord(npc.x, npc.z, map.units);
    assert.equal(isFieldPointClear(map, p.x, p.z), true, `NPC ${npc.id} at (${p.x},${p.z}) overlaps collider`);
  }
  const propIds = new Set(map.props.map((p) => p.id));
  const colliderIds = new Set(map.colliders.map((c) => c.id));
  assert.equal(propIds.size, map.props.length, 'duplicate prop id');
  assert.equal(colliderIds.size, map.colliders.length, 'duplicate collider id');
  for (const p of map.props) {
    if (p.colliderId) assert.equal(colliderIds.has(p.colliderId), true, `missing collider ${p.colliderId}`);
  }
});

check('validateFieldMap accepts solaris_plaza and rejects invalid definitions', () => {
  validateFieldMap(map);
  assert.throws(
    () => validateFieldMap({ ...map, colliders: [map.colliders[0], map.colliders[0]] }),
    /duplicate collider id/,
  );
  assert.throws(
    () => validateFieldMap({ ...map, props: [{ ...map.props[0], colliderId: 'no_such_collider' }] }),
    /missing collider/,
  );
  assert.throws(
    () => validateFieldMap({ ...map, spawns: { ...map.spawns, default: { x: 0, z: 0 } } }),
    /default spawn is blocked/,
  );
  assert.throws(
    () =>
      validateFieldMap({
        ...map,
        props: [{ ...map.props[0], hitRect: { minU: 0.6, maxU: 0.4, minV: 0, maxV: 0.5 } }],
      }),
    /invalid hitRect/,
  );
  assert.throws(
    () =>
      validateFieldMap({
        ...map,
        props: [{ ...map.props[0], hitRect: { minU: 0.2, maxU: 0.8, minV: 0, maxV: 1.1 } }],
      }),
    /invalid hitRect/,
  );
});

// ── F01–F12: Coordinates & Collisions ──
check('F01 zero and negative encode/decode round-trip', () => {
  assert.deepEqual(encodeFieldCoord(0, 0), { x: 0, z: 0 });
  assert.deepEqual(decodeFieldCoord(0, 0), { x: 0, z: 0 });
  assert.deepEqual(encodeFieldCoord(-8, -9), { x: -800, z: -900 });
  assert.deepEqual(decodeFieldCoord(-800, -900), { x: -8, z: -9 });
  assert.equal(parseFieldWireCoord(0), 0);
  assert.equal(parseFieldWireCoord(-2199), -2199);
});

check('F02 bounds ±2199 accepted, ±2200 rejected', () => {
  assert.equal(isFieldPointClear(map, -2199, -2199), true);
  assert.equal(isFieldPointClear(map, 2199, 2199), true);
  assert.equal(isFieldPointClear(map, -2200, 0), false);
  assert.equal(isFieldPointClear(map, 0, 2200), false);
});

check('F03 invalid wire coords rejected', () => {
  for (const bad of [NaN, Infinity, -Infinity, null, undefined, '0', '100', 1.5, -0.1, {}, []]) {
    assert.equal(parseFieldWireCoord(bad), undefined, `expected undefined for ${String(bad)}`);
  }
});

check('F04 tunneling through fountain collider rejected', () => {
  assert.equal(isFieldSegmentClear(map, 0, 300, 0, -300), false);
  assert.equal(isFieldSegmentClear(map, -400, 0, 400, 0), false);
  assert.equal(validateFieldPath(map, 0, 300, 0, -300).ok, false);
});

check('F05 boundary-parallel sliding along fountain wall accepted', () => {
  // Fountain expanded: x in (-189, 189), z in (-140, 140)
  assert.equal(isFieldPointClear(map, -189, 0), true);
  assert.equal(isFieldPointClear(map, 189, 0), true);
  assert.equal(isFieldPointClear(map, 0, 140), true);
  assert.equal(isFieldPointClear(map, 0, 139), false);
  assert.equal(isFieldSegmentClear(map, -189, 140, 189, 140), true);
  assert.equal(isFieldSegmentClear(map, 189, 140, 189, -140), true);
});

check('F06 corner grazing and backing away from wall accepted', () => {
  // Diagonal segment grazing exact corner (189, 140)
  assert.equal(isFieldSegmentClear(map, 189, 240, 289, 140), true);
  // Segment moving away from flush wall face (0, 140) -> (0, 240)
  assert.equal(isFieldSegmentClear(map, 0, 140, 0, 240), true);
  // Negative-direction segment outside collider
  assert.equal(isFieldSegmentClear(map, 300, 200, 200, 200), true);
  // Zero-length segment on boundary vs inside
  assert.equal(isFieldSegmentClear(map, 0, 140, 0, 140), true);
  assert.equal(isFieldSegmentClear(map, 0, 0, 0, 0), false);
});

check('F07 & F08 stepFieldMove swept X-then-Z sliding with no intrusion', () => {
  const start = { x: -2.5, z: 1.4 };
  // Move diagonally into the fountain south-west corner
  const res = stepFieldMove(map, start.x, start.z, 1.5, -1.5);
  assert.equal(res.blockedZ, true);
  assert.equal(res.z, 1.4);
  const w = snapClearWireCoord(map, res.x, res.z);
  assert.equal(isFieldPointClear(map, w.x, w.z), true);
});

check('F09 stepFieldMove backs away cleanly from flush wall', () => {
  const res = stepFieldMove(map, 0, 1.4, 0, 0.5);
  assert.equal(res.blockedZ, false);
  assert.ok(res.z > 1.89);
});

check('F10 & F11 findSafeSpawn resolves blocked point and throws when no space exists', () => {
  const p = findSafeSpawn(map, { x: 0, z: 0 });
  assert.equal(isFieldPointClear(map, p.x, p.z), true);
  const blockedMap = {
    ...map,
    bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 },
    colliders: [{ id: 'all', x: 0, z: 0, halfX: 500, halfZ: 500 }],
  };
  assert.throws(() => findSafeSpawn(blockedMap, { x: 0, z: 0 }), /No safe spawn/);
});

check('F12 60Hz stepFieldMove -> 10Hz validateFieldMoveStep simulation (corner rounding + sliding)', () => {
  // Trace a real player walking around the fountain from (0, 2.2) -> left along wall -> up -> right -> down
  let x = 0;
  let z = 2.2;
  const startWire = snapClearWireCoord(map, x, z);
  let state = createFieldMoveState(map, startWire.x, startWire.z, 0);
  const dt = 1 / 60;
  let tMs = 0;
  const dirs = [
    ...Array(70).fill([-1, -0.4]), // press diagonally into fountain south face, slide west and round corner
    ...Array(80).fill([0.35, -1]), // press north-east against fountain west face, slide north and round corner
    ...Array(80).fill([1, 0.35]),  // press south-east against north face, slide east and round corner
    ...Array(80).fill([-0.35, 1]), // press south-west against east face
  ];
  let accepted = 0;
  for (let i = 0; i < dirs.length; i++) {
    const [dx, dz] = dirs[i];
    const len = Math.hypot(dx, dz);
    const step = stepFieldMove(map, x, z, (dx / len) * map.walkSpeed * dt, (dz / len) * map.walkSpeed * dt);
    x = step.x;
    z = step.z;
    tMs += dt * 1000;
    const wire = snapClearWireCoord(map, x, z);
    assert.equal(isFieldPointClear(map, wire.x, wire.z), true, `frame ${i} wire inside collider: (${wire.x},${wire.z})`);
    if ((i + 1) % 6 === 0) {
      const checkRes = validateFieldMoveStep(map, state, wire.x, wire.z, tMs);
      assert.equal(checkRes.ok, true, `tick ${i} rejected: ${checkRes.ok ? '' : checkRes.reason} from (${state.x},${state.z}) to (${wire.x},${wire.z})`);
      state = checkRes.next;
      accepted++;
    }
  }
  assert.ok(accepted >= 45);
});

// ── S01–S13: Server Move Budget Validator ──
check('S01 normal 10Hz walking accepted continuously', () => {
  let state = createFieldMoveState(map, -1000, 400, 0);
  for (let i = 1; i <= 30; i++) {
    const res = validateFieldMoveStep(map, state, -1000 + i * 45, 400, i * 100);
    assert.equal(res.ok, true, `step ${i} failed`);
    state = res.next;
  }
});

check('S02 sustained speed hack rejected', () => {
  let state = createFieldMoveState(map, -1500, 400, 0);
  let rejected = 0;
  for (let i = 1; i <= 20; i++) {
    const targetX = state.x + 80; // 800 wire units/s > 450 * 1.2 = 540
    const res = validateFieldMoveStep(map, state, targetX, 400, i * 100);
    if (!res.ok && res.reason === 'speed') rejected++;
    else if (res.ok) state = res.next;
  }
  assert.ok(rejected >= 5, `expected speed rejections, got ${rejected}`);
});

check('S03 many tiny packets cannot farm quantize grace above max rate', () => {
  let state = createFieldMoveState(map, -1500, 400, 0);
  const startX = state.x;
  let t = 0;
  // Send 100 packets over 1 second (10ms apart), trying to step 12 units each (1200/s)
  for (let i = 0; i < 100; i++) {
    t += 10;
    const res = validateFieldMoveStep(map, state, state.x + 12, 400, t);
    if (res.ok) state = res.next;
  }
  const moved = state.x - startX;
  const maxAllowed = Math.round(MAX_RATE * FIELD_INITIAL_BUDGET_SEC) + MAX_RATE * 1.0 + 12;
  assert.ok(moved <= maxAllowed, `moved=${moved} exceeded maxAllowed=${maxAllowed}`);
});

check('S04 & S05 idle cap prevents post-idle teleport', () => {
  let state = createFieldMoveState(map, 0, 400, 0);
  // Wait 60 seconds doing nothing
  const res = validateFieldMoveStep(map, state, 1000, 400, 60_000);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'speed');
  assert.ok(MAX_RATE * FIELD_MAX_BUDGET_SEC < 1000);
});

check('S06 delayed packet burst within max budget accepted', () => {
  let state = createFieldMoveState(map, -500, 400, 0);
  // Wait 400ms then receive 4 normal 10Hz steps back-to-back (0ms apart)
  for (let i = 1; i <= 4; i++) {
    const res = validateFieldMoveStep(map, state, -500 + i * 45, 400, 400);
    assert.equal(res.ok, true, `burst step ${i} rejected`);
    state = res.next;
  }
});

check('S09 & S10 L-path cost uses Manhattan distance, rejecting straight-line speed cheat', () => {
  // Around fountain corner (189, 140): start (150, 140) -> end (189, 100)
  // Direct segment goes through interior? Check exact corner: (180, 140) -> (189, 100)
  const p = validateFieldPath(map, 100, 140, 189, 60);
  assert.equal(p.ok, true);
  assert.equal(p.kind, 'xz');
  assert.equal(p.distance, Math.abs(189 - 100) + Math.abs(60 - 140)); // 169 > hypot 119.6
  // Drain budget to 0 via tight move, then try L-path whose Manhattan (169) > budget (125) > Euclidean (119.6)
  let state = { x: 100, z: 140, budget: 125, lastAtMs: 0 };
  const res = validateFieldMoveStep(map, state, 189, 60, 0);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'speed');
});

check('S11 & S12 rejected packets do not mutate state/budget and player recovers cleanly', () => {
  const state = { x: 0, z: 400, budget: 50, lastAtMs: 100 };
  const before = { ...state };
  const r1 = validateFieldMoveStep(map, state, 1500, 400, 5000);
  assert.equal(r1.ok, false);
  assert.deepEqual(state, before);
  const r2 = validateFieldMoveStep(map, state, 0, 0, 5000); // inside fountain
  assert.equal(r2.ok, false);
  assert.equal(r2.reason, 'collision');
  assert.deepEqual(state, before);
  const r3 = validateFieldMoveStep(map, state, 45, 400, 200);
  assert.equal(r3.ok, true);
});

check('S13 zero-displacement stop keeps valid state without moving', () => {
  const state = createFieldMoveState(map, 0, 400, 0);
  const res = validateFieldMoveStep(map, state, 0, 400, 500);
  assert.equal(res.ok, true);
  assert.equal(res.kind, 'still');
  assert.equal(res.distance, 0);
  assert.equal(res.next.x, 0);
  assert.equal(res.next.z, 400);
});

check('F13 float boundary round-trip (-1749/100*100) stays flush and blocked', () => {
  // Forge expanded bounds: x in (-1749, -1251), z in (-430, -170)
  const fx = -1749 / 100;
  assert.equal(stepFieldMove(map, fx, -3.0, 0.5, 0).blockedX, true);
  assert.equal(stepFieldMove(map, fx, -3.0, 0.5, 0).x, fx);
  assert.equal(stepFieldMove(map, fx, -3.0, -0.5, 0).blockedX, false);
  // Slide straight down forge's west face strictly inside z in (-4.3, -1.7)
  let x = fx;
  let z = -4.25;
  for (let i = 0; i < 45; i++) {
    const step = stepFieldMove(map, x, z, 0.03, 0.05);
    assert.equal(step.blockedX, true, `step ${i} leaked past forge west face at z=${z}`);
    x = step.x;
    z = step.z;
    const w = snapClearWireCoord(map, x, z);
    assert.equal(isFieldPointClear(map, w.x, w.z), true);
  }
});

// ── solaris_mine ──
const mine = FIELD_MAPS.solaris_mine;

check('solaris_mine passes validateFieldMap with clear spawns and linked colliders', () => {
  validateFieldMap(mine);
  assert.equal(isFieldMapId('solaris_mine'), true);
  assert.equal(isFieldPointClear(mine, mine.spawns.default.x, mine.spawns.default.z), true);
  assert.equal(isFieldPointClear(mine, mine.spawns.fromInn.x, mine.spawns.fromInn.z), true);
  assert.equal(findSafeSpawn(mine).x, mine.spawns.default.x);
  const colliderIds = new Set(mine.colliders.map((c) => c.id));
  for (const prop of mine.props) if (prop.colliderId) assert.equal(colliderIds.has(prop.colliderId), true, prop.id);
  assert.equal(mine.props.find((p) => p.id === 'mine-exit-arch').action, 'leave_mine');
});

check('solaris_mine wall sliding stays inside bounds and flush on the exit arch', () => {
  // Walk north into the arch collider: blocked on Z, X free to slide along its face.
  const arch = mine.colliders.find((c) => c.id === 'mine_exit');
  const faceZ = (arch.z + arch.halfZ + mine.actorRadius.halfZ) / mine.units;
  const hit = stepFieldMove(mine, 0, faceZ + 0.2, 0, -1);
  assert.equal(hit.blockedZ, true);
  assert.equal(hit.z, faceZ);
  const slide = stepFieldMove(mine, 0, faceZ, 0.5, -0.5);
  assert.equal(slide.blockedZ, true);
  assert.equal(slide.x, 0.5);
  // World edges clamp exactly to the bounds.
  const east = stepFieldMove(mine, 9.4, 0, 5, 0);
  assert.equal(east.x, mine.bounds.maxX / mine.units);
  assert.equal(east.blockedX, true);
  const south = stepFieldMove(mine, 0, 7.4, 0, 5);
  assert.equal(south.z, mine.bounds.maxZ / mine.units);
  // Corner pillar blocks horizontal walking at its row.
  const pillar = mine.colliders.find((c) => c.id === 'pillar_nw');
  const faceX = (pillar.x - pillar.halfX - mine.actorRadius.halfX) / mine.units;
  const side = stepFieldMove(mine, faceX - 0.3, pillar.z / mine.units, 1, 0);
  assert.equal(side.blockedX, true);
  assert.equal(side.x, faceX);
});

check('validateFieldMap rejects invalid mining configs', () => {
  const bad = (patch) => ({ ...mine, mining: { ...mine.mining, ...patch } });
  validateFieldMap(bad({ paddingWorld: 0 }));
  for (const patch of [
    { maxNodes: 0 }, { maxNodes: 2.5 }, { maxNodes: Number.NaN }, { maxNodes: Number.MAX_SAFE_INTEGER + 2 },
    { minNodeDistanceWorld: 0 }, { minNodeDistanceWorld: -1 }, { minNodeDistanceWorld: Number.POSITIVE_INFINITY },
    { paddingWorld: -0.1 }, { paddingWorld: Number.NaN },
    { spawnExclusionRadiusWorld: 0 }, { playerAvoidRadiusWorld: Number.NaN }, { interactRangeWorld: -2 },
    { firstSwingDelaySec: 0 }, { respawnSec: Number.NaN }, { respawnRetrySec: -1 },
    { paddingWorld: 8 }, { minNodeDistanceWorld: 40 },
  ]) {
    assert.throws(() => validateFieldMap(bad(patch)), /mining/, JSON.stringify(patch));
  }
  validateFieldMap({ ...mine, mining: undefined });
});

check('solaris_lumber passes validateFieldMap and is registered', () => {
  const lumber = FIELD_MAPS.solaris_lumber;
  validateFieldMap(lumber);
  assert.equal(isFieldMapId('solaris_lumber'), true);
  assert.equal(lumber.mining.activity, 'logging');
  assert.equal(isFieldPointClear(lumber, lumber.spawns.default.x, lumber.spawns.default.z), true);
});

check('validateFieldMap rejects invalid mining.activity', () => {
  for (const activity of ['fishing', '', 1, null]) {
    assert.throws(() => validateFieldMap({ ...mine, mining: { ...mine.mining, activity } }), /mining\.activity/, String(activity));
  }
  validateFieldMap({ ...mine, mining: { ...mine.mining, activity: 'mining' } });
  validateFieldMap({ ...mine, mining: { ...mine.mining, activity: 'logging' } });
});

check('evaluateFieldCameraPose shifts rapidly across pivot band and clamps extremes', () => {
  for (const def of [map, mine, FIELD_MAPS.solaris_lumber]) {
    const cam = def.camera;
    const lo = cam.pitchPivotDist - cam.pitchBandHalfWidth;
    const hi = cam.pitchPivotDist + cam.pitchBandHalfWidth;

    const close = evaluateFieldCameraPose(cam, 0);
    assert.equal(close.dist, cam.minDist);
    assert.equal(close.pitchDeg, cam.closePitchDeg);
    assert.equal(close.lookY, cam.lookYClose);
    assert.equal(close.blend, 0);

    const atLo = evaluateFieldCameraPose(cam, lo);
    assert.equal(atLo.blend, 0);
    assert.equal(atLo.pitchDeg, cam.closePitchDeg);

    const mid = evaluateFieldCameraPose(cam, cam.pitchPivotDist);
    assert.ok(Math.abs(mid.blend - 0.5) < 1e-6);
    assert.ok(Math.abs(mid.pitchDeg - (cam.closePitchDeg + cam.pitchDeg) / 2) < 1e-6);

    // Quintic smootherstep: u=0.25 -> 0.1035 (< 0.25 linear), u=0.75 -> 0.8965 (> 0.75 linear).
    const q1 = evaluateFieldCameraPose(cam, lo + cam.pitchBandHalfWidth * 0.5);
    const q3 = evaluateFieldCameraPose(cam, hi - cam.pitchBandHalfWidth * 0.5);
    assert.ok(q1.blend < 0.15, `${def.id} q1 blend=${q1.blend}`);
    assert.ok(q3.blend > 0.85, `${def.id} q3 blend=${q3.blend}`);

    const atHi = evaluateFieldCameraPose(cam, hi);
    assert.equal(atHi.blend, 1);
    assert.equal(atHi.pitchDeg, cam.pitchDeg);

    const far = evaluateFieldCameraPose(cam, 999);
    assert.equal(far.dist, cam.maxDist);
    assert.equal(far.pitchDeg, cam.pitchDeg);
    assert.equal(far.lookY, cam.lookYFar);
    assert.equal(far.blend, 1);
  }
});

check('validateFieldMap rejects invalid camera configs', () => {
  const bad = (patch) => ({ ...map, camera: { ...map.camera, ...patch } });
  for (const patch of [
    { closePitchDeg: map.camera.pitchDeg + 1 },
    { closePitchDeg: -1 },
    { pitchDeg: 89 },
    { pitchBandHalfWidth: 0 },
    { pitchBandHalfWidth: -0.5 },
    { pitchBandHalfWidth: 99 },
    { pitchPivotDist: map.camera.minDist - 0.1 },
    { pitchPivotDist: map.camera.maxDist + 0.1 },
    { minDist: 0 },
    { defaultDist: map.camera.maxDist + 1 },
  ]) {
    assert.throws(() => validateFieldMap(bad(patch)), /camera/, JSON.stringify(patch));
  }
});

check('solaris_mine 2F platform, 3D ramp ground query, and cliff wall collision work', () => {
  assert.equal(getFieldGroundY(mine, 0, 0), 0);
  assert.equal(getFieldGroundY(mine, 5.0, -3.0), 2.0);
  const mid = getFieldGroundSample(mine, 3.4, 3.3);
  assert.equal(mid.onRamp, true);
  assert.ok(Math.abs(mid.y - 1.0) < 1e-6);
  assert.ok(mid.slopeZ < 0);
  // Direct 1F -> 2F cliff crossing on west side is blocked.
  const cliffHit = stepFieldMove(mine, 1.0, -2.0, 2.0, 0);
  assert.equal(cliffHit.blockedX, true);
  assert.ok(cliffHit.x < 1.85);
});

// ───────────────────────── solaris_fishing terraced valley ─────────────────────────

const fishing = FIELD_MAPS.solaris_fishing;
const fcfg = fishing.fishing;

/** BFS over a 20-wire-unit grid using the same collider rules as the server; returns reached cells + edges. */
function floodFill(def, startWire, step = 20) {
  const key = (x, z) => `${x},${z}`;
  const sx = Math.round(startWire.x / step) * step;
  const sz = Math.round(startWire.z / step) * step;
  assert.equal(isFieldPointClear(def, sx, sz), true, 'flood start must be clear');
  const seen = new Set([key(sx, sz)]);
  const queue = [[sx, sz]];
  const edges = [];
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, z] = queue[qi];
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx;
      const nz = z + dz;
      const k = key(nx, nz);
      if (seen.has(k) || !isFieldPointClear(def, nx, nz) || !isFieldSegmentClear(def, x, z, nx, nz)) continue;
      seen.add(k);
      queue.push([nx, nz]);
      edges.push([x, z, nx, nz]);
    }
  }
  const reached = (wx, wz) => seen.has(key(Math.round(wx / step) * step, Math.round(wz / step) * step));
  return { reached, edges, count: seen.size };
}

check('solaris_fishing is a 32m x 34m v2 map with the gate at z=-15.8 and spawn at (0,-1360)', () => {
  validateFieldMap(fishing);
  assert.equal(fishing.version, 2);
  assert.deepEqual(fishing.bounds, { minX: -1600, maxX: 1600, minZ: -1700, maxZ: 1700 });
  assert.deepEqual(fishing.spawns.default, { x: 0, z: -1360 });
  const gate = fishing.props.find((p) => p.id === 'fishing-exit-gate');
  assert.equal(gate.z, -15.8);
  assert.equal(getFieldGroundY(fishing, 0, -13.6), 0);
});

check('solaris_fishing ground heights: 1F clearing, octagonal 2F hill, 2x wide ramp, longer bridge', () => {
  assert.equal(getFieldGroundY(fishing, 8, -4), 0);
  assert.equal(getFieldGroundY(fishing, -6, -8.4), 2.0);
  // Chamfered corners of the octagonal 2F hill drop back to 1F (y = 0)
  assert.equal(getFieldGroundY(fishing, -12.2, -9.2), 0);
  assert.equal(getFieldGroundY(fishing, 0.4, -2.2), 0);
  const mid = getFieldGroundSample(fishing, 2.5, -5.7);
  assert.equal(mid.onRamp, true);
  assert.ok(Math.abs(mid.y - 1.0) < 1e-6);
  assert.equal(getFieldGroundY(fishing, 6.25, 11.8), 0);
});

check('solaris_fishing walkability: loop via bridge, 2F only via ramp, water never walkable', () => {
  const { reached, edges, count } = floodFill(fishing, fishing.spawns.default);
  assert.ok(count > 1000, `flood too small: ${count}`);
  // Reachable: 2F north + east banks, 1F around the lake on both sides of the downstream channel, bridge deck.
  for (const [x, z, label] of [
    [-600, -830, '2F north bank'], [-60, -400, '2F east bank'], [250, -570, 'ramp'],
    [1000, 0, '1F east shore'], [0, 1000, '1F south shore'], [-1100, 300, '1F west shore'],
    [300, 1180, 'bridge west end'], [625, 1180, 'bridge center'], [950, 1180, 'bridge east end'],
    [1200, 1450, 'east of downstream'], [250, 1500, 'west of downstream'],
    [-1420, -900, '1F west path north'], [-1420, -600, '1F west path middle'], [-1420, -250, '1F west path south'],
  ]) assert.equal(reached(x, z), true, label);
  // Unreachable: river/lake/channel interiors and the cut-off 2F SW pocket.
  for (const [x, z, label] of [
    [-720, -630, 'upstream river'], [-300, -370, 'upstream falls run'], [0, 280, 'main lake'],
    [625, 850, 'downstream above bridge'], [625, 1500, 'downstream below bridge'], [-1000, -360, '2F SW pocket'],
  ]) assert.equal(reached(x, z), false, label);
  // No step ever jumps between 1F (y=0) and 2F (y=2) except while on the ramp: cliffs and ramp guards hold.
  for (const [x0, z0, x1, z1] of edges) {
    const a = getFieldGroundSample(fishing, x0 / 100, z0 / 100);
    const b = getFieldGroundSample(fishing, x1 / 100, z1 / 100);
    if (a.onRamp || b.onRamp) continue;
    assert.ok(Math.abs(a.y - b.y) < 0.5, `cliff leak between (${x0},${z0}) y=${a.y} and (${x1},${z1}) y=${b.y}`);
  }
});

check('solaris_fishing: no walkable point lies in any water zone (dense 0.25 m sweep, bridge deck excepted)', () => {
  assert.equal(LAKE_OCTAGON_BEVEL, 0.34, 'octagonLakeColliders in field25d.ts hardcodes this bevel');
  const deck = fishing.terrain.bridges[0];
  const onDeck = (wx, wz) => wx >= deck.minX && wx <= deck.maxX && wz >= deck.minZ && wz <= deck.maxZ;
  const { minX, maxX, minZ, maxZ } = fishing.bounds;
  const leaks = [];
  let clear = 0;
  for (let x = minX; x <= maxX; x += 25) {
    for (let z = minZ; z <= maxZ; z += 25) {
      if (!isFieldPointClear(fishing, x, z)) continue;
      clear++;
      const wx = x / fishing.units;
      const wz = z / fishing.units;
      if (isPointInLake(fcfg, wx, wz) && !onDeck(wx, wz)) leaks.push(`(${wx},${wz})`);
    }
  }
  assert.ok(clear > 5000, `sweep found too few clear points: ${clear}`);
  assert.equal(leaks.length, 0, `walkable points inside water: ${leaks.slice(0, 12).join(' ')}${leaks.length > 12 ? ' ...' : ''}`);
  // Former leak found by QA on the SW bevel.
  assert.equal(isFieldPointClear(fishing, -575, -95), false);
});

check('solaris_fishing: the lake is a 360-degree loop (west path and bridge each close it on their own)', () => {
  const withBlock = (block) => ({ ...fishing, colliders: [...fishing.colliders, block] });
  const spots = [
    [0, -1360, 'north strip (spawn)'], [-1420, -600, '1F west path'], [-1100, 300, '1F west shore'],
    [250, 1500, 'south shore west of downstream'], [1200, 1450, 'south shore east of downstream'],
    [1000, 0, '1F east shore'], [1200, -1000, 'north-east strip'],
  ];
  const expectAll = (def, why) => {
    const { reached } = floodFill(def, fishing.spawns.default);
    for (const [x, z, label] of spots) assert.equal(reached(x, z), true, `${label} (${why})`);
  };
  expectAll(fishing, 'open map');
  // Bridge closed: north -> west path -> south-west still connects; east connects via the north strip.
  expectAll(withBlock({ id: 'test_bridge_block', x: 625, z: 1180, halfX: 300, halfZ: 160 }), 'bridge blocked');
  // West path closed at its north end: the rest of the path and the south-west are reached the long way round,
  // east shore -> wooden bridge -> south shore -> west shore -> up the path.
  const westBlock = { id: 'test_west_path_block', x: -1420, z: -900, halfX: 180, halfZ: 40 };
  expectAll(withBlock(westBlock), 'west path blocked');
  // Both closed: the west side is cut off, proving those are the only two routes around the lake.
  const both = { ...fishing, colliders: [
    ...fishing.colliders,
    { id: 'test_bridge_block', x: 625, z: 1180, halfX: 300, halfZ: 160 },
    westBlock,
  ] };
  const { reached } = floodFill(both, fishing.spawns.default);
  assert.equal(reached(250, 1500), false, 'south-west must be unreachable with both routes blocked');
  assert.equal(reached(-1100, 300), false, 'west shore must be unreachable with both routes blocked');
  assert.equal(reached(1200, 1450), true, 'south-east stays reachable from the east shore');
});

check('solaris_fishing water zones: shared table across lake, downstream and 2F river with per-zone heights', () => {
  assert.equal(isPointInLake(fcfg, 0, 2.8), true);
  assert.equal(findWaterZoneAt(fcfg, 0, 2.8).waterY, -0.42);
  assert.equal(findWaterZoneAt(fcfg, -6, -6.3).waterY, 1.65);
  assert.equal(findWaterZoneAt(fcfg, -6, -6.3, -0.42), null, 'height must match the clicked surface');
  assert.equal(findWaterZoneAt(fcfg, 6.25, 11.8), null, 'no water zone under the bridge deck');
  // Same X/Z, different standing height -> different fishable water.
  assert.equal(findNearestFishableZone(fcfg, -1.0, -3.5, 2.0).zone.id, 'upstream_falls_run');
  assert.equal(findNearestFishableZone(fcfg, -1.0, -3.5, 0).zone.id, 'main_lake');
  assert.equal(isNearLakeShore(fcfg, 0, -13.6, 0), false, 'spawn is not at the water');
});

check('solaris_fishing computeCastTarget returns the matched zone surface and respects shore level', () => {
  const up = computeCastTarget(fcfg, -1.0, -3.5, undefined, 2.0);
  assert.equal(up.zoneId, 'upstream_falls_run');
  assert.equal(up.waterY, 1.65);
  assert.ok(up.x > -4.0 && up.x < -2.0 && up.z > -5.4 && up.z < -2.0);

  // On the bridge the auto-cast goes to the camera (south) side so the deck never hides the bobber.
  const bridges = fishing.terrain.bridges;
  for (const z of [10.7, 11.2, 11.8, 12.9]) {
    const bridge = computeCastTarget(fcfg, 6.25, z, undefined, 0, bridges);
    assert.equal(bridge.zoneId, 'downstream_lower', `deck z=${z}`);
    assert.equal(bridge.waterY, -0.42);
    assert.ok(bridge.z > bridges[0].maxZ, `bobber must land south of the deck (z=${bridge.z})`);
  }
  // Without bridge info the legacy nearest-zone rule still applies.
  assert.equal(computeCastTarget(fcfg, 6.25, 11.1, undefined, 0).zoneId, 'downstream_upper');
  // Off the deck the filter is inactive: north bank of the channel casts north as before.
  assert.equal(computeCastTarget(fcfg, 2.6, 9.0, undefined, 0, bridges).zoneId !== 'downstream_lower', true);

  const lakeClick = computeCastTarget(fcfg, 0, -2.7, { x: 1, z: 3, waterY: -0.42 }, 0);
  assert.equal(lakeClick.zoneId, 'main_lake');
  assert.deepEqual([lakeClick.x, lakeClick.z], [1, 3]);

  // A 1F player clicking the 2F river falls back to their own level's water, never the river.
  const fallback = computeCastTarget(fcfg, 0, -2.7, { x: -2.6, z: -3.5, waterY: 1.65 }, 0);
  assert.equal(fallback.zoneId, 'main_lake');
  assert.equal(computeCastTarget(fcfg, 0, -10.8, undefined, 0), null);
});

check('validateFieldMap rejects broken fishing zones, basins and bridges', () => {
  const withFishing = (patch) => ({ ...fishing, fishing: { ...fcfg, ...patch } });
  assert.throws(() => validateFieldMap(withFishing({ waterZones: [] })), /waterZones/);
  assert.throws(() => validateFieldMap(withFishing({ waterZones: [fcfg.waterZones[0], fcfg.waterZones[0]] })), /waterZones/);
  assert.throws(
    () => validateFieldMap(withFishing({ waterZones: [{ ...fcfg.waterZones[3], platformId: 'nope' }] })),
    /platformId/,
  );
  assert.throws(
    () => validateFieldMap(withFishing({ waterZones: [{ ...fcfg.waterZones[3], shape: { ...fcfg.waterZones[3].shape, minX: -20 } }] })),
    /outside platform/,
  );
  const basin = fcfg.basins[0];
  assert.throws(
    () => validateFieldMap(withFishing({ basins: [{ ...basin, outline: [...basin.outline.slice(1), { x: 0, z: 38 }] }] })),
    /outside floor/,
  );
  const bridge = fishing.terrain.bridges[0];
  const blocked = { ...fishing, colliders: [...fishing.colliders, { id: 'deck_block', x: 505, z: 1120, halfX: 400, halfZ: 200 }] };
  assert.throws(() => validateFieldMap(blocked), new RegExp(`bridge "${bridge.id}"`));
});

console.log(`\nALL ${passed} field25d tests PASSED.`);
