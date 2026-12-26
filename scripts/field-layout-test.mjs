// The four life fields: every place is reachable, passages work, props and work spots stand on solid ground.
import assert from 'node:assert/strict';
import {
  AIMED_CAST_REACH, CAST_REACH, castSpot, CELL_SOLID, CELL_WALK, CELL_WATER, FARM_PLOT_LAYOUT, FARM_TOTAL_WORLD_PLOTS, FIELD_MAPS, compileFieldLayout, findFieldPath,
  findSafeSpawn, floorIndexAt, getFieldGroundY, isFieldPointClear, isFieldSegmentClear, followRoute, validateFieldMap, warpNear, WARP_STEP_IN,
} from '../packages/shared/dist/index.js';

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`PASS ${name}`);
};
const STEP = 50;
const fields = ['solaris_mine', 'solaris_lumber', 'solaris_fishing', 'solaris_farm', 'solaris_ranch'].map((id) => FIELD_MAPS[id]);

/** Everything a player can reach on foot from the spawn, using passages once either end is reached. */
function explore(map) {
  const seen = new Set();
  const queue = [];
  const key = (x, z) => `${x},${z}`;
  const push = (x, z) => {
    const [gx, gz] = [Math.round(x / STEP) * STEP, Math.round(z / STEP) * STEP];
    if (seen.has(key(gx, gz)) || !isFieldPointClear(map, gx, gz)) return;
    seen.add(key(gx, gz));
    queue.push([gx, gz]);
  };
  const reached = (x, z) => {
    for (const a of [-STEP, 0, STEP]) for (const b of [-STEP, 0, STEP]) if (seen.has(key(Math.round(x / STEP) * STEP + a, Math.round(z / STEP) * STEP + b))) return true;
    return false;
  };
  push(map.spawns.default.x, map.spawns.default.z);
  const used = new Set();
  while (queue.length) {
    const [x, z] = queue.pop();
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      if (isFieldPointClear(map, x + dx, z + dz) && isFieldSegmentClear(map, x, z, x + dx, z + dz)) push(x + dx, z + dz);
    }
    if (queue.length) continue;
    for (const w of map.layout.warps) {
      if (used.has(w.id)) continue;
      for (const [from, to] of [[w.a, w.b], [w.b, w.a]]) {
        if (used.has(w.id) || !reached(from.x * 100, from.z * 100)) continue;
        used.add(w.id);
        push(to.landX * 100, to.landZ * 100);
      }
    }
  }
  return { reached, used, stood: (x, z) => seen.has(key(x, z)) };
}

for (const map of fields) {
  const { layout, units } = map;
  check(`${map.id}: valid map with a clear spawn, inside the range positions are sent in`, () => {
    validateFieldMap(map);
    assert.ok(isFieldPointClear(map, map.spawns.default.x, map.spawns.default.z));
    for (const v of Object.values(map.bounds)) assert.ok(Math.abs(v) <= 10000);
    const ids = new Set(map.colliders.map((c) => c.id));
    assert.equal(ids.size, map.colliders.length);
    for (const p of map.props) if (p.colliderId) assert.ok(ids.has(p.colliderId), p.id);
    assert.equal(map.props.filter((p) => p.action === 'leave_mine').length, 1);
  });

  check(`${map.id}: every walkable cell of every floor can be reached`, () => {
    const { reached, used, stood } = explore(map);
    assert.equal(used.size, layout.warps.length);
    for (const f of layout.floors) {
      f.kind.forEach((k, i) => {
        const x = (f.minX + (i % f.cols) + 0.5) * units;
        const z = (f.minZ + Math.floor(i / f.cols) + 0.5) * units;
        if (k === CELL_WALK && isFieldPointClear(map, x, z)) assert.ok(reached(x, z), `${f.def.id} cell ${x / units},${z / units}`);
        if (k === CELL_SOLID || (k === CELL_WATER && !f.bridge[i])) assert.ok(!stood(x, z), `${f.def.id} wall or water can be entered at ${x},${z}`);
      });
      for (const p of f.def.props) {
        const i = Math.floor(p.z + f.rows / 2) * f.cols + Math.floor(p.x + f.cols / 2);
        assert.ok(f.kind[i] === CELL_WALK, `${f.def.id} ${p.k} at ${p.x},${p.z} is not on the ground`);
      }
    }
  });

  check(`${map.id}: floors keep apart, passages lead to another floor and do not bounce back`, () => {
    layout.floors.forEach((a, i) => layout.floors.slice(i + 1).forEach((b) => {
      const gapX = Math.max(b.minX - a.minX - a.cols, a.minX - b.minX - b.cols);
      const gapZ = Math.max(b.minZ - a.minZ - a.rows, a.minZ - b.minZ - b.rows);
      assert.ok(Math.max(gapX, gapZ) >= 8, `${a.def.id} and ${b.def.id} are ${Math.max(gapX, gapZ)} m apart`);
    }));
    for (const w of layout.warps) {
      assert.notEqual(floorIndexAt(layout, w.a.x, w.a.z), floorIndexAt(layout, w.b.x, w.b.z));
      for (const [from, to] of [[w.a, w.b], [w.b, w.a]]) {
        const land = { x: Math.round(to.landX * units), z: Math.round(to.landZ * units) };
        assert.deepEqual(warpNear(layout, from.x, from.z).to, { x: to.landX, z: to.landZ });
        const spot = findSafeSpawn(map, land);
        assert.ok(Math.hypot(spot.x - land.x, spot.z - land.z) <= 60, `arrival at ${w.id} was moved`);
        assert.ok(Math.hypot(spot.x / units - to.x, spot.z / units - to.z) > 0.95, 'arrives outside the step-in circle');
      }
    }
  });

  check(`${map.id}: walking routes go around walls and end at the goal`, () => {
    const start = { x: map.spawns.default.x / units, z: map.spawns.default.z / units };
    for (const w of layout.warps) {
      for (const goal of [w.a, w.b]) {
        if (floorIndexAt(layout, goal.x, goal.z) !== floorIndexAt(layout, start.x, start.z)) continue;
        const route = findFieldPath(map, start, goal);
        assert.ok(route?.length, w.id);
        assert.ok(walk(map, start, goal, 1 / 60).left < 0.3);
      }
    }
  });
}

/** Walks like the game does; returns how far from the goal it ended and whether it stepped into a passage. */
function walk(map, from, goal, dt) {
  const route = findFieldPath(map, from, goal);
  if (!route) return { left: Infinity };
  let at = from;
  let warped = false;
  for (let n = 0; n < 60 / dt && route.length; n++) {
    const to = followRoute(map, at, route, 4.5 * dt);
    if (to.stuck) return { left: Math.hypot(at.x - goal.x, at.z - goal.z), stuck: at };
    at = { x: to.x, z: to.z };
    const hit = warpNear(map.layout, at.x, at.z);
    if (hit && Math.hypot(hit.from.x - at.x, hit.from.z - at.z) <= WARP_STEP_IN) warped = true;
  }
  return { left: Math.hypot(at.x - goal.x, at.z - goal.z), warped };
}

check('walks between any two spots arrive at any frame rate and stay off passages on the way', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const map of fields) {
    for (const f of map.layout.floors) {
      const spots = [];
      f.kind.forEach((k, i) => {
        const p = { x: f.minX + (i % f.cols) + 0.5, z: f.minZ + Math.floor(i / f.cols) + 0.5 };
        const hit = warpNear(map.layout, p.x, p.z);
        if (k === CELL_WALK && isFieldPointClear(map, p.x * 100, p.z * 100) && !hit) spots.push(p);
      });
      for (let n = 0; n < 60; n++) {
        const a = spots[Math.floor(rnd() * spots.length)];
        const b = spots[Math.floor(rnd() * spots.length)];
        const got = walk(map, a, b, 1 / [20, 30, 60, 120][n % 4]);
        assert.ok(got.left < 0.8 && !got.warped, `${map.id} ${f.def.id} ${JSON.stringify({ a, b, got })}`);
      }
    }
  }
  for (const fps of [20, 30, 60, 90, 120]) assert.ok(walk(FIELD_MAPS.solaris_fishing, { x: -11, z: -45.5 }, { x: -8.5, z: -42.5 }, 1 / fps).left < 0.3, `corner at ${fps} fps`);
  assert.equal(walk(FIELD_MAPS.solaris_mine, { x: -17.5, z: -17.5 }, { x: -21, z: -13.5 }, 1 / 60).warped, false);
  const beside = walk(FIELD_MAPS.solaris_mine, { x: -15, z: -16 }, { x: -18.4, z: -15 }, 1 / 60);
  assert.ok(!beside.warped && beside.left < 0.8, 'a goal right beside a passage does not lead into it');
});

check('raised ground is climbed by its ramp only', () => {
  for (const map of fields) {
    for (const p of map.terrain.platforms) {
      const [x, z] = [(p.minX + p.maxX) / 2, (p.minZ + p.maxZ) / 2];
      const y = getFieldGroundY(map, x, z);
      assert.equal(y, p.y, `${map.id} ${p.id}`);
    }
    for (const r of map.terrain.ramps) {
      const mid = getFieldGroundY(map, (r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2);
      assert.ok(Math.abs(mid - (r.fromY + r.toY) / 2) < 0.01, `${map.id} ${r.id}`);
    }
  }
});

check('farm: every plot (FARM_TOTAL_WORLD_PLOTS) is fully walkable', () => {
  const map = FIELD_MAPS.solaris_farm;
  assert.equal(FARM_PLOT_LAYOUT.length, FARM_TOTAL_WORLD_PLOTS);
  for (const p of FARM_PLOT_LAYOUT) for (const [dx, dz] of [[0, 0], [-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4]]) assert.ok(isFieldPointClear(map, Math.round((p.x + dx) * 100), Math.round((p.z + dz) * 100)), `plot ${p.plotIndex}`);
});

check('fishing: every pool can be fished, and the float lands on open water in reach', () => {
  const map = FIELD_MAPS.solaris_fishing;
  const onWater = (spot) => {
    const f = map.layout.floors[floorIndexAt(map.layout, spot.x, spot.z)];
    const j = Math.floor(spot.z - f.minZ) * f.cols + Math.floor(spot.x - f.minX);
    return f.kind[j] === CELL_WATER && !f.bridge[j];
  };
  const fished = new Set();
  for (const [n, f] of map.layout.floors.entries()) {
    f.kind.forEach((k, i) => {
      const x = f.minX + (i % f.cols) + 0.5;
      const z = f.minZ + Math.floor(i / f.cols) + 0.5;
      if (k !== CELL_WALK || !isFieldPointClear(map, x * 100, z * 100)) return;
      const spot = castSpot(map, x, z);
      if (!spot) return;
      assert.ok(Math.hypot(spot.x - x, spot.z - z) <= CAST_REACH && onWater(spot));
      const drop = getFieldGroundY(map, x, z) - spot.waterY;
      assert.ok(drop >= 0 && drop <= 1);
      fished.add(`${n}:${spot.waterY.toFixed(2)}:${Math.round(spot.x / 16)}`);
      const aimed = castSpot(map, x, z, { x: spot.x, z: spot.z });
      assert.ok(aimed && Math.hypot(aimed.x - spot.x, aimed.z - spot.z) < 1.5, 'an aimed cast lands where it was aimed');
    });
  }
  assert.ok(fished.size >= 6 && [...fished].some((id) => id.startsWith('1:')), [...fished].join());
  const cave = castSpot(map, 56.5, -28);
  if (cave) {
    const f = map.layout.floors[1];
    for (let t = 0.02; t < 1; t += 0.02) {
      const [px, pz] = [56.5 + (cave.x - 56.5) * t, -28 + (cave.z + 28) * t];
      assert.notEqual(f.kind[Math.floor(pz - f.minZ) * f.cols + Math.floor(px - f.minX)], CELL_SOLID, 'the line does not cross rock');
    }
  }
  // Right side of the pier, clicked from the pier: the float stays on that side.
  const right = castSpot(map, -52.5, -30, { x: -42.9, z: -34.1 });
  assert.ok(right && right.x > -52.5 && Math.hypot(right.x + 52.5, right.z + 30) <= AIMED_CAST_REACH, JSON.stringify(right));
});

check('a layout with a broken reference is refused', () => {
  const def = fields[0].layout.def;
  const art = { propTex: (k) => k, exitProp: { id: 'x', tex: 'x', height: 1, aspect: 1 } };
  assert.throws(() => compileFieldLayout({ ...def, spawn: { floor: 'nope', x: 0, z: 0 } }, 100, art), /unknown floor/);
  assert.throws(() => compileFieldLayout({ ...def, propKinds: [] }, 100, art), /unknown prop kind/);
});

console.log(`\nALL ${passed} field layout tests PASSED.`);
