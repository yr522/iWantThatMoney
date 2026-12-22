// The four life fields: every place is reachable, passages work, props and work spots stand on solid ground.
import assert from 'node:assert/strict';
import {
  castSpotNear, CELL_SOLID, CELL_WALK, CELL_WATER, FARM_PLOT_LAYOUT, FARM_TOTAL_WORLD_PLOTS, FIELD_MAPS, compileFieldLayout, computeCastTarget, findFieldPath,
  findSafeSpawn, floorIndexAt, getFieldGroundY, isFieldPointClear, isFieldSegmentClear, openWaterNear, stepFieldMove, validateFieldMap, warpNear,
} from '../packages/shared/dist/index.js';

let passed = 0;
const check = (name, fn) => {
  fn();
  passed++;
  console.log(`PASS ${name}`);
};
const STEP = 50;
const fields = ['solaris_mine', 'solaris_lumber', 'solaris_fishing', 'solaris_farm'].map((id) => FIELD_MAPS[id]);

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
        let at = start;
        for (const next of route) {
          for (let n = 0; n < 4000 && Math.hypot(next.x - at.x, next.z - at.z) > 0.1; n++) {
            const d = Math.hypot(next.x - at.x, next.z - at.z);
            const k = Math.min(1, 0.075 / d);
            const to = stepFieldMove(map, at.x, at.z, (next.x - at.x) * k, (next.z - at.z) * k);
            assert.ok(Math.hypot(to.x - at.x, to.z - at.z) > 0.004, `stuck at ${at.x},${at.z}`);
            at = { x: to.x, z: to.z };
          }
        }
        assert.ok(Math.hypot(at.x - goal.x, at.z - goal.z) < 0.3);
      }
    }
  });
}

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

check('farm: 24 plots, each fully walkable', () => {
  const map = FIELD_MAPS.solaris_farm;
  assert.equal(FARM_PLOT_LAYOUT.length, FARM_TOTAL_WORLD_PLOTS);
  for (const p of FARM_PLOT_LAYOUT) for (const [dx, dz] of [[0, 0], [-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4]]) assert.ok(isFieldPointClear(map, Math.round((p.x + dx) * 100), Math.round((p.z + dz) * 100)), `plot ${p.plotIndex}`);
});

check('fishing: every pool can be fished from somewhere, and the float always lands on open water', () => {
  const map = FIELD_MAPS.solaris_fishing;
  const cfg = map.fishing;
  const fished = new Set();
  for (const f of map.layout.floors) {
    f.kind.forEach((k, i) => {
      if (k !== CELL_WALK) return;
      const x = f.minX + (i % f.cols) + 0.5;
      const z = f.minZ + Math.floor(i / f.cols) + 0.5;
      const y = getFieldGroundY(map, x, z);
      const cast = computeCastTarget(cfg, x, z, undefined, y, map.terrain.bridges);
      const spot = castSpotNear(map.layout, x, z, y);
      if (!cast || !spot) return;
      assert.ok(Math.hypot(spot.x - x, spot.z - z) <= 4.6);
      assert.deepEqual(openWaterNear(map.layout, spot.x, spot.z), { x: spot.x, z: spot.z });
      const j = Math.floor(spot.z - f.minZ) * f.cols + Math.floor(spot.x - f.minX);
      assert.equal(f.kind[j], CELL_WATER);
      assert.equal(f.bridge[j], 0);
      fished.add(cast.zoneId);
    });
  }
  assert.ok(fished.size >= 6, [...fished].join());
  assert.ok([...fished].some((id) => id.startsWith('f2')), 'the cave lake can be fished');
});

check('a layout with a broken reference is refused', () => {
  const def = fields[0].layout.def;
  const art = { propTex: (k) => k, exitProp: { id: 'x', tex: 'x', height: 1, aspect: 1 } };
  assert.throws(() => compileFieldLayout({ ...def, spawn: { floor: 'nope', x: 0, z: 0 } }, 100, art), /unknown floor/);
  assert.throws(() => compileFieldLayout({ ...def, propKinds: [] }, 100, art), /unknown prop kind/);
});

console.log(`\nALL ${passed} field layout tests PASSED.`);
