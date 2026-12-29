import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FIELD_MAPS, PET_FOLLOW_ACCEL, PET_FOLLOW_DECEL, PET_FOLLOW_SPEED, PET_FOLLOW_STOP_DIST, PET_NAME_MAX_LEN, activePetOf,
  petFollowTargetSpeed, stepPetFollowSpeed, getFieldGroundSample, isFieldPointClear, sampleWildPetPosition, sanitizeOwnedPets, sanitizePetName,
  sanitizePlazaSnapshot, sanitizeWildPetState, validateWildPetZones, wildPetHops,
  type FieldMapDef, type FieldWildPetConfig, type WildPetState,
} from '@moratorium/shared';

const pet = (over: Partial<WildPetState> = {}): WildPetState => ({
  id: 'w1', species: 'squirrel', color: 'chestnut', zoneId: 'z',
  fromX: 0, fromZ: 0, toX: 2.2, toZ: 0, moveStartMs: 1000, moveDurationMs: 2000, facing: 1, heldBy: null, ...over,
});

test('a wild pet hops from its start to its goal and then sits', () => {
  const p = pet();
  assert.deepEqual(sampleWildPetPosition(p, 500), { x: 0, z: 0, moving: false, hopPhase: 0 });
  const mid = sampleWildPetPosition(p, 2000);
  assert.equal(mid.moving, true);
  assert.ok(Math.abs(mid.x - 1.1) < 1e-9);
  // Hops of about 0.55 m: 2.2 m are four, so halfway is two.
  assert.equal(wildPetHops(p), 4);
  assert.ok(Math.abs(mid.hopPhase - 2) < 1e-9);
  assert.deepEqual(sampleWildPetPosition(p, 9000), { x: 2.2, z: 0, moving: false, hopPhase: 0 });
});

test('a held or resting wild pet stands at its goal', () => {
  assert.deepEqual(sampleWildPetPosition(pet({ heldBy: 'someone' }), 2000), { x: 2.2, z: 0, moving: false, hopPhase: 0 });
  assert.deepEqual(sampleWildPetPosition(pet({ moveDurationMs: 0 }), 2000), { x: 2.2, z: 0, moving: false, hopPhase: 0 });
});

test('broken wild pets from the wire are dropped', () => {
  assert.ok(sanitizeWildPetState(pet()));
  assert.equal(sanitizeWildPetState({ ...pet(), species: 'dragon' }), null);
  assert.equal(sanitizeWildPetState({ ...pet(), toX: Number.NaN }), null);
  assert.equal(sanitizeWildPetState({ ...pet(), moveDurationMs: -1 }), null);
  assert.equal(sanitizeWildPetState({ ...pet(), id: 'x'.repeat(40) }), null);
});

test('pet names are cleaned, trimmed and kept short', () => {
  assert.equal(sanitizePetName('  도토리  '), '도토리');
  assert.equal(sanitizePetName('밤​톨‮이'), '밤톨이');
  assert.equal(sanitizePetName('a   b'), 'a b');
  assert.equal(sanitizePetName(''), null);
  assert.equal(sanitizePetName('   ', '다람이'), '다람이');
  assert.equal(sanitizePetName('가'.repeat(PET_NAME_MAX_LEN)), '가'.repeat(PET_NAME_MAX_LEN));
  assert.equal(sanitizePetName('가'.repeat(PET_NAME_MAX_LEN + 1)), null);
  assert.equal(sanitizePetName(42), null);
});

test('owned pets: only known kinds, one at most, no duplicates', () => {
  const ok = { id: 'p1', species: 'squirrel', color: 'gray', name: '회색이', tamedAt: 5 };
  assert.deepEqual(sanitizeOwnedPets([ok, { ...ok, id: 'p2' }]), [ok]);
  assert.deepEqual(sanitizeOwnedPets([{ ...ok, color: 'pink' }, ok]), [ok]);
  assert.equal(sanitizeOwnedPets([{ ...ok, name: '' }])[0].name, '다람이');
  assert.deepEqual(sanitizeOwnedPets('nope'), []);
  assert.deepEqual(activePetOf([ok]), { species: 'squirrel', color: 'gray', name: '회색이' });
  assert.equal(activePetOf([]), null);
});

test('a player snapshot keeps a drawable pet and drops a broken one', () => {
  const base = { id: 'p1', classId: 'archer', appearance: {} };
  assert.deepEqual(sanitizePlazaSnapshot({ ...base, pet: { species: 'squirrel', color: 'cream', name: '크림이' } })?.pet, { species: 'squirrel', color: 'cream', name: '크림이' });
  assert.equal(sanitizePlazaSnapshot({ ...base, pet: { species: 'cat', color: 'cream', name: 'x' } })?.pet, undefined);
  assert.equal(sanitizePlazaSnapshot(base)?.pet, undefined);
});

test('wild pet zones of the lumber yard are clear and flat; broken ones are refused', () => {
  const lumber = FIELD_MAPS.solaris_lumber as FieldMapDef;
  assert.ok(lumber.wildPets && lumber.wildPets.zones.length >= 2);
  const clear = (map: FieldMapDef) => (ix: number, iz: number) => isFieldPointClear(map, ix, iz);
  const ground = (map: FieldMapDef) => (x: number, z: number) => getFieldGroundSample(map, x, z);
  assert.doesNotThrow(() => validateWildPetZones(lumber, clear(lumber), ground(lumber)));
  const cfg = lumber.wildPets as FieldWildPetConfig;
  const broken = (wildPets: FieldWildPetConfig) => () => validateWildPetZones({ ...lumber, wildPets }, clear(lumber), ground(lumber));
  assert.throws(broken({ ...cfg, initialCount: cfg.maxTotal + 1 }), /initialCount/);
  const firstBroken = (over: Partial<FieldWildPetConfig['zones'][number]>) => broken({ ...cfg, zones: [{ ...cfg.zones[0], ...over }, ...cfg.zones.slice(1)] });
  assert.throws(broken({ ...cfg, zones: [...cfg.zones, { ...cfg.zones[0] }] }), /duplicate/);
  assert.throws(firstBroken({ x1: cfg.zones[0].x0 + 0.5 }), /rectangle/);
  assert.throws(firstBroken({ spawnChance: 0 }), /spawnChance/);
  assert.throws(firstBroken({ x0: cfg.zones[0].x0 - 40 }), /not flat|blocked/);
  // Every map without wild pets passes as it is.
  for (const map of Object.values(FIELD_MAPS) as FieldMapDef[]) {
    assert.doesNotThrow(() => validateWildPetZones(map, clear(map), ground(map)));
  }
});

test('a following pet is slower than a walking owner close by, speeds up when far and eases into its top speed', () => {
  const WALK = 4.5;
  const RUN = 7.4;
  assert.equal(petFollowTargetSpeed(PET_FOLLOW_STOP_DIST), PET_FOLLOW_SPEED.near);
  assert.equal(petFollowTargetSpeed(0), PET_FOLLOW_SPEED.near);
  assert.ok(Math.abs(petFollowTargetSpeed(PET_FOLLOW_SPEED.cruiseDist) - PET_FOLLOW_SPEED.cruise) < 1e-9);
  for (let d = 0; d <= PET_FOLLOW_SPEED.cruiseDist; d += 0.1) assert.ok(petFollowTargetSpeed(d) < WALK, `slower than a walk at ${d}`);
  assert.ok(Math.abs(petFollowTargetSpeed(PET_FOLLOW_SPEED.burstDist) - PET_FOLLOW_SPEED.burst) < 1e-9);
  assert.ok(petFollowTargetSpeed(PET_FOLLOW_SPEED.burstDist) > RUN, 'catches a running owner before 6.5 m');
  assert.equal(petFollowTargetSpeed(PET_FOLLOW_SPEED.maxDist), PET_FOLLOW_SPEED.max);
  assert.equal(petFollowTargetSpeed(50), PET_FOLLOW_SPEED.max);
  assert.equal(petFollowTargetSpeed(Number.NaN), PET_FOLLOW_SPEED.near);
  // Never slower farther away, and no jumps anywhere.
  let prev = petFollowTargetSpeed(0);
  for (let d = 0.01; d <= 12; d += 0.01) {
    const v = petFollowTargetSpeed(d);
    assert.ok(v >= prev - 1e-9, `rises at ${d.toFixed(2)}`);
    assert.ok(v - prev < 0.05, `continuous at ${d.toFixed(2)}`);
    prev = v;
  }
});

test('the pet speed eases up and down at its own rates and never overshoots', () => {
  assert.ok(Math.abs(stepPetFollowSpeed(0, 9, 0.5) - PET_FOLLOW_ACCEL * 0.5) < 1e-9);
  assert.ok(Math.abs(stepPetFollowSpeed(9, 0, 0.5) - (9 - PET_FOLLOW_DECEL * 0.5)) < 1e-9);
  assert.equal(stepPetFollowSpeed(2, 2.1, 1), 2.1);
  assert.equal(stepPetFollowSpeed(2.1, 2, 1), 2);
  assert.equal(stepPetFollowSpeed(3, 5, -1), 3);
});
