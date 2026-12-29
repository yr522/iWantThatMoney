import assert from 'node:assert/strict';
import test, { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  PET_SPECIES, PET_COLOR_IDS, pickPetColor, pickWildSpecies, floorIndexAt, FIELD_MAPS, LIFE_MATERIAL_IDS, FOOD_DEFS, PET_BOND_EXP_TABLE, PET_BOND_GAIN_TIERS, PET_BOND_MAX_LEVEL, PET_FAVORITE_BOND_MULTIPLIER, PET_FOODS, PET_FULLNESS_DECAY_MS_PER_POINT,
  PET_FULLNESS_INITIAL, PET_FULLNESS_MAX, PET_HUNGRY_THRESHOLD,
  PET_FOLLOW_ACCEL, PET_FOLLOW_DECEL, PET_FOLLOW_SPEED, PET_FOLLOW_STOP_DIST, PET_NAME_MAX_LEN, activePetOf, adoptServerPet, applyPetBondExp, applyPetUpdate, createStarterProfile, bondExpForFullnessGain,
  drainPetFullness, evaluatePetFullness, feedPetState, isPetFavoriteFood, isPetHungry, maxPetBondExp, ownedPetFoods, petFoodCount, petFoodOf, petFoodSpendPatch, petHungryAtOf,
  petFollowTargetSpeed, stepPetFollowSpeed, getFieldGroundSample, isFieldPointClear, sampleWildPetPosition, sanitizeOwnedPets, sanitizePetName,
  sanitizePlazaSnapshot, sanitizeWildPetState, validateWildPetZones, wildPetHops,
  type CharacterProfile, type FieldMapDef, type FieldWildPetConfig, type OwnedPet, type WildPetState,
  PET_STROKE_COOLDOWN_MS, petGatherDamage, petStrokeWaitMs, pickPetTemperament, strokePetState,
} from '@moratorium/shared';
import { upgradeProfile } from '../src/game/profileUpgrade.ts';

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

const D = PET_FULLNESS_DECAY_MS_PER_POINT;
const T0 = 1_800_000_000_000;
const owned = (over: Partial<OwnedPet> = {}): OwnedPet => ({
  id: 'p1', species: 'squirrel', color: 'gray', name: '회색이', tamedAt: 5, fullness: 80, fullnessAt: T0, bondLevel: 1, bondExp: 0, temperament: 'cuddly', strokedAt: T0, rev: 0, ...over,
});

test('owned pets: only known kinds, three at most, no duplicates', () => {
  const ok = owned();
  assert.deepEqual(sanitizeOwnedPets([ok, ok, ...['p2','p3','p4'].map((id) => ({ ...ok, id }))]).map((p) => p.id), ['p1','p2','p3']);
  assert.deepEqual(sanitizeOwnedPets([{ ...ok, species: 'fox' }]), []);
  assert.deepEqual(sanitizeOwnedPets([{ ...ok, color: 'pink' }, ok]), [ok]);
  assert.equal(sanitizeOwnedPets([{ ...ok, name: '' }])[0].name, '다람이');
  assert.deepEqual(sanitizeOwnedPets('nope'), []);
  assert.deepEqual(activePetOf([ok], T0), { species: 'squirrel', color: 'gray', name: '회색이', hungryAt: petHungryAtOf(ok, T0), temperament: 'cuddly' });
  assert.equal(activePetOf([], T0), null);
});

test('a pet kept from before fullness and bond gets their starting values, and broken numbers are clamped', () => {
  const [old] = sanitizeOwnedPets([{ id: 'p1', species: 'squirrel', color: 'gray', name: '회색이', tamedAt: 5 }]);
  assert.deepEqual(old, owned({ fullness: PET_FULLNESS_INITIAL, fullnessAt: 0, temperament: old.temperament, strokedAt: 0 }));
  // A clock that never started starts now: nothing has fallen yet.
  assert.equal(evaluatePetFullness(old, T0).fullness, PET_FULLNESS_INITIAL);
  const [odd] = sanitizeOwnedPets([{ ...owned(), fullness: 400, bondLevel: 99, bondExp: 50, rev: -3, fullnessAt: Number.NaN }]);
  assert.equal(odd.fullness, PET_FULLNESS_MAX);
  assert.equal(odd.bondLevel, PET_BOND_MAX_LEVEL);
  assert.equal(odd.bondExp, 0);
  assert.equal(odd.rev, 0);
  assert.equal(odd.fullnessAt, 0);
  const [mid] = sanitizeOwnedPets([{ ...owned(), bondLevel: 2, bondExp: 999 }]);
  assert.equal(mid.bondExp, maxPetBondExp(2) - 1);
});

test('a player snapshot keeps a drawable pet and drops a broken one; it carries only hungryAt, never fullness or bond', () => {
  const base = { id: 'p1', classId: 'archer', appearance: {} };
  assert.deepEqual(sanitizePlazaSnapshot({ ...base, pet: { species: 'squirrel', color: 'cream', name: '크림이' } })?.pet, { species: 'squirrel', color: 'cream', name: '크림이', hungryAt: 0, temperament: null });
  assert.deepEqual(
    sanitizePlazaSnapshot({ ...base, pet: { species: 'squirrel', color: 'cream', name: '크림이', hungryAt: T0, fullness: 5, bondLevel: 3 } })?.pet,
    { species: 'squirrel', color: 'cream', name: '크림이', hungryAt: T0, temperament: null },
  );
  assert.equal(sanitizePlazaSnapshot({ ...base, pet: { species: 'squirrel', color: 'cream', name: 'x', hungryAt: -5 } })?.pet?.hungryAt, 0);
  assert.equal(sanitizePlazaSnapshot({ ...base, pet: { species: 'cat', color: 'cream', name: 'x' } })?.pet, undefined);
  assert.equal(sanitizePlazaSnapshot(base)?.pet, undefined);
  const active = activePetOf([owned()], T0)!;
  assert.deepEqual(Object.keys(active).sort(), ['color', 'hungryAt', 'name', 'species', 'temperament']);
});

test('fullness falls a whole point every two minutes and never loses the part of a step gone by', () => {
  const pet = owned({ fullness: 80, fullnessAt: T0 });
  assert.equal(evaluatePetFullness(pet, T0 + D - 1).fullness, 80);
  assert.equal(evaluatePetFullness(pet, T0 + D).fullness, 79);
  // Asking every 70 s (less than a step) and keeping the answer each time: the clock only moves by whole steps.
  let cur = pet;
  for (let t = T0; t <= T0 + 3600_000; t += 70_000) {
    const now = evaluatePetFullness(cur, t);
    cur = { ...cur, fullness: now.fullness, fullnessAt: now.fullnessAt };
    assert.equal(cur.fullness, evaluatePetFullness(pet, t).fullness, `at +${t - T0} ms`);
    assert.equal((cur.fullnessAt - T0) % D, 0);
  }
  // 30 an hour.
  assert.equal(evaluatePetFullness(pet, T0 + 3600_000).fullness, 50);
  // Empty: zero, and the clock is now.
  assert.deepEqual(evaluatePetFullness(pet, T0 + 200 * D + 5), { fullness: 0, fullnessAt: T0 + 200 * D + 5, hungry: true, hungryAt: T0 + 200 * D + 5 });
  // A clock in the future (another machine's) takes nothing.
  assert.equal(evaluatePetFullness(pet, T0 - 10 * D).fullness, 80);
});

test('hungryAt says exactly when the pet turns hungry', () => {
  for (const fullness of [100, 80, 31, 30, 29, 5, 1, 0]) {
    const pet = owned({ fullness, fullnessAt: T0 });
    const at = petHungryAtOf(pet, T0);
    assert.ok(at > 0);
    for (let t = T0; t <= T0 + 120 * D; t += D / 4) {
      const hungry = evaluatePetFullness(pet, t).hungry;
      assert.equal(hungry, t >= at, `fullness ${fullness} at +${(t - T0) / D} steps`);
      // Someone else's screen, from hungryAt only, agrees.
      assert.equal(isPetHungry({ hungryAt: at }, t), hungry);
      assert.equal(isPetHungry(pet, t), hungry);
      assert.equal(evaluatePetFullness(pet, t).fullness < PET_HUNGRY_THRESHOLD, hungry);
    }
  }
  assert.equal(petHungryAtOf(owned({ fullness: 30 }), T0), T0 + D);
  assert.equal(isPetHungry({ hungryAt: 0 }, T0), false);
});

test('a headbutt costs fullness, keeps the part of a step, and never goes under zero', () => {
  const pet = owned({ fullness: 50, fullnessAt: T0, rev: 4 });
  const after = drainPetFullness(pet, 1, T0 + D + 30_000);
  assert.equal(after.fullness, 48);
  assert.equal(after.fullnessAt, T0 + D);
  assert.equal(after.rev, 5);
  const empty = drainPetFullness(owned({ fullness: 2 }), 5, T0 + 10);
  assert.equal(empty.fullness, 0);
  assert.equal(empty.fullnessAt, T0 + 10);
});

test('feeding adds fullness up to the cap, bond by what was really added, and restarts the clock', () => {
  const pet = owned({ fullness: 60, fullnessAt: T0, rev: 2 });
  const out = feedPetState(pet, 'sun_koi', T0 + D + 1)!;
  assert.equal(out.gained, 20);
  assert.equal(out.pet.fullness, 79);
  assert.equal(out.pet.fullnessAt, T0 + D + 1);
  assert.equal(out.bondGained, bondExpForFullnessGain(20));
  assert.equal(out.pet.bondExp, 6);
  assert.equal(out.pet.rev, 3);
  // The cap cuts the rest, and the bond counts only what went in.
  const capped = feedPetState(owned({ fullness: 97 }), 'food_carrot_stew', T0)!;
  assert.equal(capped.gained, 3);
  assert.equal(capped.pet.fullness, PET_FULLNESS_MAX);
  assert.equal(capped.bondGained, 1);
  assert.equal(feedPetState(owned({ fullness: 100 }), 'salt', T0), null);
  assert.equal(feedPetState(owned(), 'copper_ore', T0), null);
  assert.equal(feedPetState(owned(), 'nope', T0), null);
});

test('acorns are a squirrel favorite: twice the bond EXP, after the cap', () => {
  assert.equal(PET_FAVORITE_BOND_MULTIPLIER, 2);
  assert.equal(isPetFavoriteFood('squirrel', 'acorn'), true);
  assert.equal(isPetFavoriteFood('squirrel', 'fresh_egg'), false);
  assert.equal(isPetFavoriteFood('squirrel', 'nope'), false);
  assert.equal(isPetFavoriteFood('nope' as never, 'acorn'), false);
  const egg = feedPetState(owned({ fullness: 50, fullnessAt: T0 }), 'fresh_egg', T0)!;
  const acorn = feedPetState(owned({ fullness: 50, fullnessAt: T0 }), 'acorn', T0)!;
  assert.deepEqual([egg.gained, egg.bondGained, egg.favorite], [8, 3, false]);
  assert.deepEqual([acorn.gained, acorn.bondGained, acorn.favorite], [8, 6, true]);
  assert.equal(acorn.pet.bondExp, 6);
  // The cap cuts first; the favorite doubles what is left.
  const eggCapped = feedPetState(owned({ fullness: 96, fullnessAt: T0 }), 'fresh_egg', T0)!;
  const acornCapped = feedPetState(owned({ fullness: 96, fullnessAt: T0 }), 'acorn', T0)!;
  assert.deepEqual([eggCapped.gained, eggCapped.bondGained], [4, 1]);
  assert.deepEqual([acornCapped.gained, acornCapped.bondGained], [4, 2]);
  // Other species (such as fox) get normal 0차 EXP for acorns.
  assert.equal(isPetFavoriteFood('fox', 'acorn'), false);
  const foxAcorn = feedPetState(owned({ species: 'fox', color: 'red', fullness: 50, fullnessAt: T0 }), 'acorn', T0)!;
  assert.deepEqual([foxAcorn.gained, foxAcorn.bondGained, foxAcorn.favorite], [8, 3, false]);
});

test('bond EXP tiers by the fullness really added', () => {
  assert.equal(bondExpForFullnessGain(0), 0);
  assert.equal(bondExpForFullnessGain(-3), 0);
  const want: Array<[number, number]> = [[1, 1], [5, 1], [6, 3], [10, 3], [11, 6], [20, 6], [21, 11], [35, 11], [36, 18], [55, 18], [56, 26], [80, 26], [81, 35], [100, 35]];
  for (const [g, e] of want) assert.equal(bondExpForFullnessGain(g), e, `gain ${g}`);
  assert.equal(PET_BOND_GAIN_TIERS.at(-1)!.upTo, PET_FULLNESS_MAX);
});

test('bond levels up over several thresholds at once and stops at the top with an empty bar', () => {
  assert.equal(PET_BOND_EXP_TABLE.length, PET_BOND_MAX_LEVEL - 1);
  assert.deepEqual(applyPetBondExp(1, 0, 19), { bondLevel: 1, bondExp: 19, leveledUp: false });
  assert.deepEqual(applyPetBondExp(1, 19, 1), { bondLevel: 2, bondExp: 0, leveledUp: true });
  // 20 + 40 + 65 = 125 takes level 1 to 4, with 5 over.
  assert.deepEqual(applyPetBondExp(1, 0, 130), { bondLevel: 4, bondExp: 5, leveledUp: true });
  assert.deepEqual(applyPetBondExp(9, 389, 1000), { bondLevel: 10, bondExp: 0, leveledUp: true });
  assert.deepEqual(applyPetBondExp(10, 0, 35), { bondLevel: 10, bondExp: 0, leveledUp: false });
  assert.equal(maxPetBondExp(1), 20);
  assert.equal(maxPetBondExp(9), 390);
  assert.equal(maxPetBondExp(10), 0);
  assert.equal(maxPetBondExp(50), 0);
});

test('pet foods: only edible things, one fullness per made stage, and they come out of the right bucket', () => {
  const ids = PET_FOODS.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const banned of ['copper_ore', 'iron_ore', 'amber_quartz', 'sun_crystal', 'pine_log', 'oak_log', 'amber_sap', 'sun_heartwood', 'rabbit_fur', 'sheep_wool']) {
    assert.equal(petFoodOf(banned), null, banned);
  }
  const raw: Record<string, number> = {
    salt: 3, herbs: 4, wheat_grain: 6, wheat: 6, fresh_egg: 8, acorn: 8, silver_crucian: 8, amber_carrot: 10, fresh_milk: 12, golden_carp: 12, moon_berry: 14,
    starBerries: 14, amber_trout: 16, sun_koi: 20,
  };
  for (const [id, n] of Object.entries(raw)) assert.deepEqual([petFoodOf(id)?.stage, petFoodOf(id)?.fullness], [0, n], id);
  for (const id of ['artisan_cheese', 'golden_butter', 'food_milk_bread', 'food_grilled_fish', 'food_croissant', 'food_herbtea', 'food_stew']) assert.deepEqual([petFoodOf(id)?.stage, petFoodOf(id)?.fullness], [1, 28], id);
  assert.deepEqual([petFoodOf('food_carrot_stew')?.stage, petFoodOf('food_carrot_stew')?.fullness], [2, 50]);
  // Every life material or dish named is one the game has, and every dish of the game is food.
  for (const f of PET_FOODS) {
    if (f.kind === 'lifeMaterial') assert.ok((LIFE_MATERIAL_IDS as readonly string[]).includes(f.id), f.id);
    if (f.kind === 'foodStock') assert.ok(FOOD_DEFS.some((d) => d.id === f.id), f.id);
  }
  for (const d of FOOD_DEFS) assert.ok(petFoodOf(d.id), d.id);

  const p = { lifeMaterials: { sun_koi: 1, salt: 4 }, foodStock: { food_stew: 2 }, starBerries: 3 };
  assert.deepEqual(petFoodSpendPatch(p, petFoodOf('sun_koi')!), { lifeMaterials: { salt: 4 } });
  assert.deepEqual(petFoodSpendPatch(p, petFoodOf('salt')!), { lifeMaterials: { sun_koi: 1, salt: 3 } });
  assert.deepEqual(petFoodSpendPatch(p, petFoodOf('food_stew')!), { foodStock: { food_stew: 1 } });
  assert.deepEqual(petFoodSpendPatch(p, petFoodOf('starBerries')!), { starBerries: 2 });
  assert.equal(petFoodSpendPatch(p, petFoodOf('golden_carp')!), null);
  assert.equal(petFoodCount(p, petFoodOf('herbs')!), 0);
  // Raw first, then made once, then twice; inside a stage by how much they fill.
  assert.deepEqual(ownedPetFoods({ ...p, foodStock: { food_stew: 2, food_carrot_stew: 1 }, lifeMaterials: { ...p.lifeMaterials, artisan_cheese: 1 } }).map((f) => f.food.id),
    // Ties keep the list's order.
    ['salt', 'starBerries', 'sun_koi', 'artisan_cheese', 'food_stew', 'food_carrot_stew']);
});

test('the pet atlas has a unique row per coat and six frames, with black foxes in the last 5%', () => {
  const png = readFileSync(new URL('../../../assets/game-source/pets/companions-v2.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 36 * 6);
  assert.equal(png.readUInt32BE(20), 34 * PET_COLOR_IDS.length);
  assert.deepEqual(Object.values(PET_SPECIES).flatMap((p) => Object.keys(p.colors)).sort(), [...PET_COLOR_IDS].sort());
  assert.deepEqual([0, .4, .75, .94999, .95].map((n) => pickPetColor('fox', () => n)), ['red','brown','silver','silver','black']);
});

test('each pet has several zones, geckos stay on the first floor and only one collie can spawn', () => {
  const counts = new Map<string, number>();
  for (const map of Object.values(FIELD_MAPS) as FieldMapDef[]) {
    for (const z of map.wildPets?.zones ?? []) for (const species of z.species) {
      counts.set(species, (counts.get(species) ?? 0) + 1);
      if (species === 'gecko') {
        assert.equal(map.id, 'solaris_mine');
        assert.equal(floorIndexAt(map.layout!, z.x0, z.z0), 0);
      }
    }
  }
  for (const key of Object.keys(PET_SPECIES)) assert.ok((counts.get(key) ?? 0) >= 2);
  const ranch = (FIELD_MAPS.solaris_ranch as FieldMapDef).wildPets!;
  assert.equal(ranch.maxTotal, 1);
  assert.equal(ranch.initialCount, 0);
  for (const zone of ranch.zones) {
    assert.equal(pickWildSpecies(zone, () => 0.149), 'corgi');
    assert.equal(pickWildSpecies(zone, () => 0.15), 'collie');
  }
  const dens = (FIELD_MAPS.solaris_lumber as FieldMapDef).wildPets!.zones.filter(z => z.species.includes('fox'));
  assert.equal(dens.length, 3);
  for (const zone of dens) {
    assert.equal(pickWildSpecies(zone, () => 0.079), 'fox');
    assert.equal(pickWildSpecies(zone, () => 0.08), 'tanuki');
  }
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
  assert.throws(broken({ ...cfg, staySec: [60, 30] }), /staySec/);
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

test('a pet already hungry stays hungry even when its clock lies in the future', () => {
  const future = owned({ fullness: PET_HUNGRY_THRESHOLD - 5, fullnessAt: T0 + 10 * D });
  const now = evaluatePetFullness(future, T0);
  assert.equal(now.hungry, true);
  assert.ok(now.hungryAt <= T0, `hungryAt ${now.hungryAt} is not after now`);
  assert.equal(isPetHungry({ hungryAt: now.hungryAt }, T0), true, 'others see it hungry at the same moment');
  // Not hungry: hungryAt still lies ahead, from the future clock.
  assert.ok(evaluatePetFullness(owned({ fullness: 60, fullnessAt: T0 + 10 * D }), T0).hungryAt > T0);
});

test('a demo pet saved before fullness existed starts its clock once on loading, and then gets hungry', () => {
  const look = {
    hairStyle: 'high_ponytail', outfit: 'mage_cloak', weapon: 'star_grimoire', accessory: 'blue_ribbon',
    skinColor: '#FFE5D4', hairColor: '#E58A54', eyeColor: '#10B981', outfitPrimary: '#111111', outfitSecondary: '#222222', accentColor: '#333333',
  } as CharacterProfile['appearance'];
  const base = createStarterProfile({ id: 'demo', nickname: '데모', bio: '', classId: 'mage', appearance: look });
  const { fullness: _f, fullnessAt: _a, bondLevel: _l, bondExp: _e, rev: _r, ...legacy } = owned();
  const saved = { ...base, pets: [legacy as unknown as OwnedPet] };
  // Pure on its own: the missing clock is told as 0.
  assert.equal(sanitizeOwnedPets(saved.pets)[0].fullnessAt, 0);
  const loaded = upgradeProfile(saved, T0);
  assert.deepEqual([loaded.pets![0].fullness, loaded.pets![0].fullnessAt], [PET_FULLNESS_INITIAL, T0]);
  // Loading again keeps the clock that was started, so time really passes for the pet.
  const later = upgradeProfile(loaded, T0 + 60 * D);
  assert.equal(later.pets![0].fullnessAt, T0);
  assert.equal(evaluatePetFullness(later.pets![0], T0 + 60 * D).fullness, PET_FULLNESS_INITIAL - 60);
  assert.equal(isPetHungry(later.pets![0], T0 + (PET_FULLNESS_INITIAL - PET_HUNGRY_THRESHOLD + 1) * D), true);
  // A pet with its clock is left alone.
  assert.equal(upgradeProfile({ ...base, pets: [owned({ fullnessAt: T0 - 5 })] }, T0).pets![0].fullnessAt, T0 - 5);
});

test('late news of the kept pet never brings back one let go, replaces another, or undoes a newer change', () => {
  const cur = owned({ rev: 4 });
  // Fed or renamed answers that come late.
  assert.equal(applyPetUpdate(null, owned({ rev: 9 })), null, 'let go: a late answer does not bring it back');
  assert.equal(applyPetUpdate(undefined, owned({ rev: 9 })), null);
  assert.equal(applyPetUpdate(cur, owned({ id: 'p2', rev: 9 })), cur, 'another pet: not ours any more');
  assert.equal(applyPetUpdate(cur, owned({ rev: 3, name: '옛이름' })), cur, 'older: dropped');
  assert.equal(applyPetUpdate(cur, null), cur, 'gone in a late answer: what is known stays');
  const same = owned({ rev: 4, name: '같은판' });
  assert.equal(applyPetUpdate(cur, same), same, 'the same rev counts (a rename answered with the stored pet)');
  const newer = owned({ rev: 5, fullness: 70 });
  assert.equal(applyPetUpdate(cur, newer), newer);
  // Out of order: feed (rev 6) lands, then the rename (rev 5) answered late.
  const fed = owned({ rev: 6, fullness: 90 });
  assert.equal(applyPetUpdate(applyPetUpdate(cur, fed), owned({ rev: 5, name: '늦은이름' })), fed);
});

test('the server snapshot on connecting decides which pet there is, and keeps only a newer copy of the same one', () => {
  const cur = owned({ rev: 4 });
  assert.equal(adoptServerPet(cur, null), null, 'let go while away');
  const other = owned({ id: 'p2', rev: 0 });
  assert.equal(adoptServerPet(cur, other), other, 'tamed elsewhere');
  assert.equal(adoptServerPet(null, other), other);
  const stored = owned({ rev: 7, fullness: 40 });
  assert.equal(adoptServerPet(cur, stored), stored, 'catches up on headbutts and feedings it missed');
  assert.equal(adoptServerPet(cur, owned({ rev: 2 })), cur, 'an answer that overtook the snapshot stays');
});

describe('temperament and stroking', () => {
  it('rolls each temperament equally, and gives an old pet always the same one', () => {
    assert.deepEqual([0, 0.26, 0.51, 0.76, 1].map((r) => pickPetTemperament(() => r)), ['cuddly', 'foodie', 'timid', 'genius', 'genius']);
    const { temperament: _t, strokedAt: _s, ...old } = owned();
    const [first] = sanitizeOwnedPets([old]);
    assert.equal(sanitizeOwnedPets([old])[0].temperament, first.temperament);
    assert.equal(petStrokeWaitMs(first, T0), 0, 'never stroked: at once');
  });

  it('may be stroked every two hours, 30% better for a cuddly pet only', () => {
    const pet = owned();
    assert.equal(strokePetState(pet, T0 + PET_STROKE_COOLDOWN_MS - 1), null);
    const at = T0 + PET_STROKE_COOLDOWN_MS;
    const out = strokePetState(pet, at)!;
    assert.deepEqual([out.bondGained, out.pet.bondExp, out.pet.strokedAt, out.pet.rev], [13, 13, at, 1]);
    for (const temperament of ['foodie', 'timid', 'genius'] as const) assert.equal(strokePetState(owned({ temperament }), at)!.bondGained, 10);
  });

  it('gives a foodie 30% more bond for food, on top of the favorite, rounded; nobody else', () => {
    const fed = (food: string, temperament: 'foodie' | 'cuddly') => feedPetState(owned({ fullness: 20, temperament }), food, T0)!.bondGained;
    assert.deepEqual(['fresh_egg', 'acorn', 'artisan_cheese', 'food_carrot_stew'].map((f) => fed(f, 'foodie')), [4, 8, 14, 23]);
    assert.deepEqual(['fresh_egg', 'acorn', 'artisan_cheese', 'food_carrot_stew'].map((f) => fed(f, 'cuddly')), [3, 6, 11, 18]);
  });

  it('a genius headbutts 30% harder', () => {
    assert.ok(Math.abs(petGatherDamage('genius') - 3.9) < 1e-9);
    for (const t of ['cuddly', 'foodie', 'timid', null] as const) assert.equal(petGatherDamage(t), 3);
  });
});
