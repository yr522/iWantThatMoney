import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, describe, it } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { WebSocket } from 'ws';
import {
  FIELD_MAPS, PET_BOND_MAX_LEVEL, PET_FULLNESS_DECAY_MS_PER_POINT, PET_FULLNESS_INITIAL, PET_FULLNESS_MAX, PET_GATHER_DAMAGE, PET_GATHER_INTERVAL_SEC, PET_HOLD_TTL_MS,
  PET_HUNGRY_THRESHOLD, PET_STROKE_BOND_EXP, PET_STROKE_COOLDOWN_MS, PET_TEMPERAMENT_BONUS, PET_TEMPERAMENT_IDS, drainPetFullness, PET_TAME_MIN_HOLD_MS, PET_TAME_REACH_WORLD, PLAZA_CHANNELS, WILD_PET_LEAVE_GRACE_MS, WILD_PET_STEP_M, findFieldPath,
  floorIndexAt, getFieldMaxMoveSpeed, sampleWildPetPosition,
  type FieldMapDef, type GatherNodeState, type WildPetState,
} from '@moratorium/shared';
import { issueInvites } from '../src/private/admin.js';
import { loadConfig } from '../src/private/config.js';
import { characterPets, characters, farmActions } from '../src/private/db/schema.js';
import { createPetWalks } from '../src/private/petWalks.js';
import { addWalkedPetBond, drainOwnedPetFullness, getPetsOf, insertTamedPet as storeTamedPet } from '../src/private/pets.js';
import { startServer } from '../src/private/server.js';
import { WILD_PET_RANGE_SLACK, createWildPets, wildPetRoomKey } from '../src/private/wildPets.js';
import { startPostgres } from './postgres.js';

/** The temperament is rolled at random; tests that are not about it always get the same one (cuddly: feeding and headbutts are plain). */
const insertTamedPet = (...[db, id, playId, pet, rng = () => 0]: Parameters<typeof storeTamedPet>) => storeTamedPet(db, id, playId, pet, rng);

/** Metres per bond EXP of a timid pet on the test server, instead of PET_TIMID_METRES_PER_BOND. */
const WALK_M = 15;

const FIELD = 'solaris_lumber' as const;
const MAP = FIELD_MAPS[FIELD] as FieldMapDef;
const CFG = MAP.wildPets!;
const ROOM = new Set([wildPetRoomKey(1, FIELD)]);

function seeded(seed = 11) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const zoneOf = (pet: WildPetState) => CFG.zones.find((z) => z.id === pet.zoneId)!;
const insideZone = (pet: WildPetState, x: number, z: number) => {
  const zone = zoneOf(pet);
  return x >= zone.x0 && x <= zone.x1 && z >= zone.z0 && z <= zone.z1;
};
const at = (pet: WildPetState, t: number) => sampleWildPetPosition(pet, t);

describe('wild pets in memory', () => {
  it('starts each field with squirrels in different zones, one of them on the arrival floor', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const pets = createWildPets({ rng: seeded(seed) }).getSnapshot(1, FIELD, 0);
      assert.equal(pets.length, CFG.initialCount);
      assert.equal(new Set(pets.map((p) => p.zoneId)).size, pets.length, 'distinct zones');
      const home = floorIndexAt(MAP.layout!, MAP.spawns.default.x / MAP.units, MAP.spawns.default.z / MAP.units);
      assert.ok(pets.some((p) => {
        const z = zoneOf(p);
        return floorIndexAt(MAP.layout!, (z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2) === home;
      }), 'one on the floor people arrive on');
      for (const p of pets) {
        assert.ok(zoneOf(p).species.includes(p.species));
        assert.ok(insideZone(p, p.toX, p.toZ));
        assert.equal(p.heldBy, null);
      }
    }
  });

  it('gives each channel its own squirrels and none to fields without wild pets', () => {
    const wild = createWildPets({ rng: seeded() });
    assert.notDeepEqual(wild.getSnapshot(1, FIELD, 0).map((p) => p.id + p.toX), []);
    assert.equal(wild.getSnapshot(1, FIELD, 5).length, CFG.initialCount, 'same room on the second call');
    assert.equal(wild.getSnapshot(2, FIELD, 0).length, CFG.initialCount);
    assert.equal(wild.roomCount(), 2);
    assert.deepEqual(wild.getSnapshot(1, 'solaris_farm', 0).map(p => p.species), ['hamster','hamster','hamster']);
  });

  it('roams only inside its zone, waypoint after waypoint, and is told as moves', () => {
    const wild = createWildPets({ rng: seeded(3) });
    wild.getSnapshot(1, FIELD, 0);
    const moves: WildPetState[] = [];
    for (let t = 0; t <= 10 * 60_000; t += 100) {
      for (const ev of wild.tick(t, ROOM)) if (ev.kind === 'move') moves.push(ev.pet);
    }
    assert.ok(moves.length > 50, `moved ${moves.length} times`);
    for (const m of moves) {
      assert.ok(insideZone(m, m.fromX, m.fromZ) && insideZone(m, m.toX, m.toZ), `${m.zoneId} ${m.toX},${m.toZ}`);
      assert.ok(m.moveDurationMs > 0);
      const step = Math.hypot(m.toX - m.fromX, m.toZ - m.fromZ);
      assert.ok(step >= WILD_PET_STEP_M[0] - 1e-9 && step <= WILD_PET_STEP_M[1] + 1e-9, `step ${step}`);
      for (const f of [0.25, 0.5, 0.75]) {
        const p = at(m, m.moveStartMs + m.moveDurationMs * f);
        assert.ok(insideZone(m, p.x, p.z));
        assert.ok(p.moving && p.hopPhase > 0);
      }
      assert.equal(at(m, m.moveStartMs + m.moveDurationMs).moving, false);
    }
  });

  it('pets come, stay their time and leave for others, never past the cap or a zone past its own', () => {
    const wild = createWildPets({ rng: seeded(5) });
    const born = new Map(wild.getSnapshot(1, FIELD, 0).map((p) => [p.id, 0]));
    const first = [...born.keys()];
    let left = 0;
    let full = 0;
    for (let t = 0; t <= 60 * 60_000; t += 100) {
      for (const ev of wild.tick(t, ROOM)) {
        if (ev.kind === 'spawn') born.set(ev.pet.id, t);
        if (ev.kind !== 'leave') continue;
        left++;
        const stayed = t - born.get(ev.pet.id)!;
        assert.ok(stayed >= CFG.staySec[0] * 1000 && stayed <= CFG.staySec[1] * 1000 + 100, `stayed ${stayed}`);
      }
      if (t % 10_000) continue;
      const pets = wild.getSnapshot(1, FIELD, t);
      assert.ok(pets.length <= CFG.maxTotal);
      if (pets.length === CFG.maxTotal) full++;
      for (const z of CFG.zones) assert.ok(pets.filter((p) => p.zoneId === z.id).length <= z.maxCount);
    }
    assert.ok(left > 20, `${left} left in an hour`);
    assert.ok(full > 180, 'full at least half of the time');
    assert.ok(!wild.getSnapshot(1, FIELD, 60 * 60_000).some((p) => first.includes(p.id)), 'others by now');
  });

  it('pets come and go in every channel with nobody there, and nothing is told of it', () => {
    const wild = createWildPets({ rng: seeded() });
    const nobody = new Set<string>();
    assert.deepEqual(wild.tick(0, nobody), []);
    const fields = (Object.values(FIELD_MAPS) as FieldMapDef[]).filter((m) => m.wildPets);
    assert.equal(wild.roomCount(), (fields.length - 1) * PLAZA_CHANNELS + 1, 'the ranch is one for every channel');
    const first = new Set(wild.getSnapshot(3, FIELD, 0).map((p) => p.id));
    let collie = 0, corgi = 0;
    const end = 10 * 60 * 60_000;
    for (let t = 1000; t <= end; t += 1000) {
      assert.deepEqual(wild.tick(t, nobody), []);
      const dog = wild.getSnapshot(1, 'solaris_ranch', t)[0]?.species;
      if (dog === 'collie') collie++;
      if (dog === 'corgi') corgi++;
    }
    const later = wild.getSnapshot(3, FIELD, end);
    assert.ok(later.length > 0 && !later.some((p) => first.has(p.id)), 'others by now');
    const share = collie / (end / 1000);
    assert.ok(corgi > 0 && corgi < collie && share > 0.45 && share < 0.8, `a collie is there ${share} of the time`);
    // Whoever comes in does not see them all set off at once.
    const seen = new Set([wildPetRoomKey(3, FIELD)]);
    assert.ok(wild.tick(end + 100, seen).filter((e) => e.kind === 'move').length < later.length);
  });

  it('the ranch has the same pets for every channel, since everyone meets there', () => {
    const wild = createWildPets({ rng: seeded(4) });
    const watched = new Set([wildPetRoomKey(2, 'solaris_ranch')]);
    let t = 0;
    while (!wild.getSnapshot(2, 'solaris_ranch', t).length) wild.tick((t += 1000), watched);
    const [collie] = wild.getSnapshot(2, 'solaris_ranch', t);
    assert.deepEqual(wild.getSnapshot(3, 'solaris_ranch', t), [collie]);
    const spot = { x: collie.toX, z: collie.toZ };
    assert.ok(wild.hold(2, 'solaris_ranch', 'a', spot, collie.id, t).ok);
    assert.equal((wild.hold(3, 'solaris_ranch', 'b', spot, collie.id, t) as { reason?: string }).reason, 'held');
    assert.ok(wild.completeTame(2, 'solaris_ranch', 'a', spot, collie.id, t + PET_TAME_MIN_HOLD_MS).ok);
    assert.equal(wild.finishTame(2, 'solaris_ranch', collie.id, 'a'), true);
    assert.deepEqual(wild.getSnapshot(3, 'solaris_ranch', t), []);
  });

  it('is no longer to be held once its time is up, even before the tick that takes it away', () => {
    // rng 0: everything stays the shortest time.
    const [soon, late] = [CFG.staySec[0] * 1000 - 1, CFG.staySec[0] * 1000].map((t) => {
      const wild = createWildPets({ rng: () => 0 });
      const [pet] = wild.getSnapshot(1, FIELD, 0);
      return wild.hold(1, FIELD, 'a', { x: pet.toX, z: pet.toZ }, pet.id, t);
    });
    assert.equal(soon.ok, true);
    assert.deepEqual(late, { ok: false, reason: 'gone', released: [] });
  });

  it('never leaves while held, and stays a little longer once let go', () => {
    const wild = createWildPets({ rng: seeded(8) });
    const [pet] = wild.getSnapshot(1, FIELD, 0);
    let t = 0;
    let last = pet;
    // Held again and again until its time is long up.
    for (; t < CFG.staySec[1] * 1000 + 1000; t += 1000) {
      if (last.heldBy === null) {
        const held = wild.hold(1, FIELD, 'a', at(last, t), pet.id, t);
        assert.ok(held.ok, `held at ${t}`);
        last = held.pet;
      }
      for (const ev of wild.tick(t, ROOM)) if (ev.pet.id === pet.id) { assert.notEqual(ev.kind, 'leave'); last = ev.pet; }
    }
    wild.releaseHold('a', t);
    const has = (ms: number) => { wild.tick(ms, ROOM); return wild.getSnapshot(1, FIELD, ms).some((p) => p.id === pet.id); };
    assert.equal(has(t + WILD_PET_LEAVE_GRACE_MS - 1), true);
    assert.equal(has(t + WILD_PET_LEAVE_GRACE_MS), false);
  });

  it('holds a squirrel for one player in reach, freezes it, and lets it go on release or after its time', () => {
    const wild = createWildPets({ rng: seeded(8) });
    const [pet] = wild.getSnapshot(1, FIELD, 0);
    const spot = { x: pet.toX, z: pet.toZ };
    const far = { x: spot.x + PET_TAME_REACH_WORLD + WILD_PET_RANGE_SLACK + 0.5, z: spot.z };
    assert.deepEqual(wild.hold(1, FIELD, 'a', far, pet.id, 10), { ok: false, reason: 'range', released: [] });
    assert.deepEqual(wild.hold(1, FIELD, 'a', spot, 'nope', 10), { ok: false, reason: 'gone', released: [] });
    const held = wild.hold(1, FIELD, 'a', { x: spot.x + 1, z: spot.z }, pet.id, 10);
    assert.ok(held.ok);
    assert.equal(held.pet.heldBy, 'a');
    assert.equal(held.pet.facing, 1, 'turns to whoever holds it');
    assert.deepEqual(wild.hold(1, FIELD, 'b', spot, pet.id, 20), { ok: false, reason: 'held', released: [] });
    // Frozen: no moves while held.
    for (let t = 100; t < 20_000; t += 100) assert.ok(!wild.tick(t, ROOM).some((e) => e.pet.id === pet.id));
    const released = wild.releaseHold('a', 20_000);
    assert.equal(released.length, 1);
    assert.equal(released[0].pet.heldBy, null);
    assert.equal(released[0].pet.toX, spot.x);
    // A new hold runs out by itself.
    assert.ok(wild.hold(1, FIELD, 'b', spot, pet.id, 21_000).ok);
    const expiry = wild.tick(21_000 + PET_HOLD_TTL_MS, ROOM).find((e) => e.pet.id === pet.id);
    assert.equal(expiry?.kind, 'update');
    assert.equal(expiry?.pet.heldBy, null);
  });

  it('holding a second squirrel lets go of the first', () => {
    const wild = createWildPets({ rng: seeded(9) });
    const [p1, p2] = wild.getSnapshot(1, FIELD, 0);
    assert.ok(wild.hold(1, FIELD, 'a', { x: p1.toX, z: p1.toZ }, p1.id, 10).ok);
    const second = wild.hold(1, FIELD, 'a', { x: p2.toX, z: p2.toZ }, p2.id, 20);
    assert.ok(second.ok);
    assert.deepEqual(second.released.map((e) => [e.pet.id, e.pet.heldBy]), [[p1.id, null]]);
  });

  it('tames only for the holder, in reach, after the shortest taming time, and takes the pet away once stored', () => {
    const wild = createWildPets({ rng: seeded(10) });
    const [pet] = wild.getSnapshot(1, FIELD, 0);
    const spot = { x: pet.toX, z: pet.toZ };
    assert.deepEqual(wild.completeTame(1, FIELD, 'a', spot, pet.id, 5), { ok: false, reason: 'not_held', released: [] });
    assert.ok(wild.hold(1, FIELD, 'a', spot, pet.id, 100).ok);
    assert.deepEqual(wild.completeTame(1, FIELD, 'b', spot, pet.id, 5000), { ok: false, reason: 'not_held', released: [] });
    assert.deepEqual(wild.completeTame(1, FIELD, 'a', spot, pet.id, 100 + PET_TAME_MIN_HOLD_MS - 1), { ok: false, reason: 'too_fast', released: [] });
    assert.deepEqual(wild.completeTame(1, FIELD, 'a', { x: spot.x + 9, z: spot.z }, pet.id, 5000), { ok: false, reason: 'range', released: [] });
    const done = wild.completeTame(1, FIELD, 'a', spot, pet.id, 100 + PET_TAME_MIN_HOLD_MS);
    assert.ok(done.ok);
    // Reserved while it is stored: still there, still held, never tamed twice.
    assert.ok(wild.getSnapshot(1, FIELD, 5000).some((p) => p.id === pet.id && p.heldBy === 'a'));
    assert.deepEqual(wild.completeTame(1, FIELD, 'a', spot, pet.id, 5000), { ok: false, reason: 'not_held', released: [] });
    assert.equal(wild.finishTame(1, FIELD, pet.id, 'b'), false, 'only the one who tamed it');
    assert.equal(wild.finishTame(1, FIELD, pet.id, 'a'), true);
    assert.ok(!wild.getSnapshot(1, FIELD, 5000).some((p) => p.id === pet.id));
    assert.deepEqual(wild.completeTame(1, FIELD, 'a', spot, pet.id, 6000), { ok: false, reason: 'gone', released: [] });
  });

  it('keeps a squirrel being stored out of reach of everyone, ticks and respawns, and frees it when storing fails', () => {
    const wild = createWildPets({ rng: seeded(12) });
    const [pet] = wild.getSnapshot(1, FIELD, 0);
    const spot = { x: pet.toX, z: pet.toZ };
    assert.ok(wild.hold(1, FIELD, 'a', spot, pet.id, 0).ok);
    assert.ok(wild.completeTame(1, FIELD, 'a', spot, pet.id, PET_TAME_MIN_HOLD_MS).ok);
    // A slow database: long past the hold's end, the field fills up, but the reserved pet keeps its place.
    for (let t = 0; t <= 30 * 60_000; t += 500) {
      for (const ev of wild.tick(t, ROOM)) assert.notEqual(ev.pet.id, pet.id, `no event for the reserved pet at ${t}`);
    }
    const pets = wild.getSnapshot(1, FIELD, 30 * 60_000);
    assert.ok(pets.some((p) => p.id === pet.id), 'the reserved pet never wanders off');
    assert.ok(pets.length <= CFG.maxTotal, 'and still counts');
    assert.equal(pets.filter((p) => p.zoneId === pet.zoneId).length <= zoneOf(pet).maxCount, true);
    assert.deepEqual(wild.hold(1, FIELD, 'b', spot, pet.id, 30 * 60_000), { ok: false, reason: 'held', released: [] });
    assert.deepEqual(wild.hold(1, FIELD, 'a', spot, pet.id, 30 * 60_000), { ok: false, reason: 'held', released: [] });
    assert.deepEqual(wild.releaseHold('a', 30 * 60_000), [], 'a disconnect does not free it mid-store');
    const back = wild.cancelTame(1, FIELD, pet.id, 'a', 30 * 60_000);
    assert.equal(back?.kind, 'update');
    assert.equal(back?.pet.heldBy, null);
    assert.equal(back?.pet.toX, spot.x, 'where it sat');
    assert.equal(wild.cancelTame(1, FIELD, pet.id, 'a', 30 * 60_000), null, 'once');
    assert.equal(wild.finishTame(1, FIELD, pet.id, 'a'), false);
    assert.ok(wild.hold(1, FIELD, 'b', spot, pet.id, 30 * 60_000 + 10).ok, 'free for anyone again');
  });

  it('ends a hold at its time even without a tick, and a repeated hold never stretches it', () => {
    const wild = createWildPets({ rng: seeded(13) });
    const [pet] = wild.getSnapshot(1, FIELD, 0);
    const spot = { x: pet.toX, z: pet.toZ };
    assert.ok(wild.hold(1, FIELD, 'a', spot, pet.id, 0).ok);
    const again = wild.hold(1, FIELD, 'a', spot, pet.id, PET_HOLD_TTL_MS - 10);
    assert.ok(again.ok);
    assert.deepEqual(again.released, []);
    // Still the first hold: it ends PET_HOLD_TTL_MS after the first ask.
    const late = wild.completeTame(1, FIELD, 'a', spot, pet.id, PET_HOLD_TTL_MS);
    assert.equal(late.ok, false);
    assert.equal(!late.ok && late.reason, 'expired');
    assert.deepEqual(!late.ok && late.released.map((e) => [e.pet.id, e.pet.heldBy]), [[pet.id, null]]);
    // Someone else may take a hold that ran out, with no tick in between.
    assert.ok(wild.hold(1, FIELD, 'a', spot, pet.id, PET_HOLD_TTL_MS + 1).ok);
    const other = wild.hold(1, FIELD, 'b', spot, pet.id, 2 * PET_HOLD_TTL_MS + 1);
    assert.ok(other.ok);
    assert.equal(other.pet.heldBy, 'b');
    assert.deepEqual(other.released.map((e) => [e.pet.id, e.pet.heldBy]), [[pet.id, null]], 'the field hears it was let go');
    // The same player once their own hold ran out gets a new one, timed from now.
    const renewed = wild.hold(1, FIELD, 'b', spot, pet.id, 3 * PET_HOLD_TTL_MS + 1);
    assert.ok(renewed.ok);
    assert.ok(wild.completeTame(1, FIELD, 'b', spot, pet.id, 3 * PET_HOLD_TTL_MS + 1 + PET_TAME_MIN_HOLD_MS).ok);
  });

  it('never shares or reuses a pet id between fields and over time, so a late answer touches nothing new', () => {
    const wild = createWildPets({ rng: seeded(14) });
    const ids: string[] = [];
    for (const c of [1, 2]) ids.push(...wild.getSnapshot(c, FIELD, 0).map((p) => p.id));
    for (let t = 0; t <= 30 * 60_000; t += 100) for (const ev of wild.tick(t, ROOM)) if (ev.kind === 'spawn') ids.push(ev.pet.id);
    assert.ok(ids.length > 10);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(wild.finishTame(1, FIELD, ids[0], 'a'), false);
    assert.equal(wild.cancelTame(1, FIELD, ids[0], 'a', 30 * 60_000), null);
  });
});

const ORIGIN = 'https://game.test';
const SECRET = 'test-proxy-secret-0123456789-abcdef';

describe('stored pets', () => {
  let pg: Awaited<ReturnType<typeof startPostgres>>;
  let server: Awaited<ReturnType<typeof startServer>>;
  let ip = 0;
  /** A new client address each call (the API limits requests per address); never past a valid last byte. */
  const nextIp = (net: string) => `${net}.${Math.floor(++ip / 250)}.${(ip % 250) + 1}`;
  const call = async (path: string, body?: unknown, cookie?: string) => {
    const r = await fetch(`http://127.0.0.1:${server.port}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, 'content-type': 'application/json', 'x-moratorium-client-ip': nextIp('10.2'), ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: (await r.json()) as any, cookie: (r.headers.get('set-cookie') ?? '').split(';')[0] };
  };
  const player = async (name: string) => {
    const [code] = await issueInvites(server.db, 1);
    const { cookie } = await call('/api/auth/signup', { code });
    const made = await call('/api/character', { nickname: name, classId: 'knight', appearance: {} }, cookie);
    assert.equal(made.status, 201, `${name}: ${JSON.stringify(made.body)}`);
    const { playId } = (await call('/api/play/start', {}, cookie)).body;
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, name));
    return { id: row.id, name, cookie, playId };
  };

  before(async () => {
    pg = await startPostgres();
    // More players than the real server takes (MAX_PLAYERS): every test signs up its own.
    server = await startServer({ ...loadConfig({ NODE_ENV: 'production', PORT: '0', DATABASE_URL: pg.url, PUBLIC_ORIGIN: ORIGIN, PROXY_SECRET: SECRET }), maxPlayers: 1000 }, { petWalkMetres: WALK_M });
  });
  after(async () => {
    await server?.stop();
    await pg?.stop();
  });

  it('persists each new species with its correct coat', async () => {
    const a = await player('새친구');
    const pets = [{ species: 'hamster', color: 'pearl' }, { species: 'tanuki', color: 'ash' }, { species: 'corgi', color: 'fawn' }] as const;
    for (const pet of pets) assert.ok(await insertTamedPet(server.db, a.id, a.playId, pet));
    const saved = await getPetsOf(server.db, a.id);
    for (const p of pets) assert.ok(saved.some(s => s.species === p.species && s.color === p.color));
  });

  it('keeps three pets, switches companions and reuses a released slot', async () => {
    const a = await player('펫주인');
    const first = await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'cream' });
    assert.equal(first?.name, '다람이');
    const [second, third] = await Promise.all([
      insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' }),
      insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }),
    ]);
    assert.ok(first && second && third);
    const fourth = { species: 'fox', color: 'black' } as const;
    assert.equal(await insertTamedPet(server.db, a.id, a.playId, fourth), null);
    const body = { playId: a.playId, petId: second.id };
    assert.equal((await call('/api/pet/follow', body, a.cookie)).status, 200);
    assert.equal((await getPetsOf(server.db, a.id))[0].id, second.id);
    const stranger = await player('옆집손님');
    assert.equal((await call('/api/pet/follow', { ...body, playId: stranger.playId }, stranger.cookie)).body.error, 'no_pet');
    const rename = await call('/api/pet/rename', { ...body, petId: third.id, name: '별이' }, a.cookie);
    assert.equal(rename.status, 200);
    const list = await getPetsOf(server.db, a.id);
    assert.equal(list[0].id, second.id);
    assert.equal(list.find((p) => p.id === third.id)?.name, '별이');
    assert.equal((await call('/api/pet/release', body, a.cookie)).status, 200);
    const race = await Promise.all([1,2].map(() => insertTamedPet(server.db, a.id, a.playId, fourth)));
    assert.equal(race.filter(Boolean).length, 1);
    assert.deepEqual((await getPetsOf(server.db, a.id)).map((p) => p.color), ['cream','chestnut','black']);
    await assert.rejects(server.db.execute(sql`insert into character_pets (character_id, species, color, name) values (${(await player('둘째')).id}, 'cat', 'cream', 'x')`));
  });

  it('stores a tame only for the character still playing in that tab', async () => {
    const a = await player('늦은손님');
    // Another tab took over: the old tab's late tame is refused.
    const next = (await call('/api/play/start', {}, a.cookie)).body.playId;
    assert.equal(await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' }), null);
    assert.deepEqual(await getPetsOf(server.db, a.id), []);
    // A deleted character gets none, even with the tab it last played in.
    const out = await call('/api/character/delete', { characterId: a.id, nickname: a.name }, a.cookie);
    assert.equal(out.status, 200, JSON.stringify(out.body));
    assert.equal(await insertTamedPet(server.db, a.id, next, { species: 'squirrel', color: 'gray' }), null);
    assert.equal((await server.db.select().from(characterPets).where(eq(characterPets.characterId, a.id))).length, 0);
  });

  it('sends the pet with the character, renames it and lets it go, only for the playing tab', async () => {
    const a = await player('이름짓기');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }))!;
    const start = await call('/api/play/start', {}, a.cookie);
    assert.deepEqual(start.body.character.profile.pets.map((p: any) => p.id), [pet.id]);
    const playId = start.body.playId;

    assert.equal((await call('/api/pet/rename', { playId, petId: pet.id, name: '   ' }, a.cookie)).body.error, 'invalid_pet_name');
    assert.equal((await call('/api/pet/rename', { playId, petId: pet.id, name: '열세글자가넘는아주긴이름이다' }, a.cookie)).body.error, 'invalid_pet_name');
    assert.equal((await call('/api/pet/rename', { playId: a.playId, petId: pet.id, name: '도토리' }, a.cookie)).body.error, 'replaced');
    const renamed = await call('/api/pet/rename', { playId, petId: pet.id, name: '  도토리  ' }, a.cookie);
    assert.equal(renamed.status, 200, JSON.stringify(renamed.body));
    assert.equal(renamed.body.pet.name, '도토리');
    assert.equal((await call('/api/me', undefined, a.cookie)).body.character.profile.pets[0].name, '도토리');

    // Someone else's pet is not theirs to change.
    const b = await player('남의펫');
    assert.equal((await call('/api/pet/release', { playId: b.playId, petId: pet.id }, b.cookie)).body.error, 'no_pet');

    assert.equal((await call('/api/pet/release', { playId, petId: pet.id }, a.cookie)).status, 200);
    assert.deepEqual(await getPetsOf(server.db, a.id), []);
    assert.equal((await call('/api/pet/release', { playId, petId: pet.id }, a.cookie)).body.error, 'no_pet');
    // A save never brings a pet back or stores one in the profile.
    const [row] = await server.db.select().from(characters).where(eq(characters.id, a.id));
    assert.equal('pets' in (row.profile as object), false);
  });

  it('takes the pet away with a deleted character', async () => {
    const a = await player('떠날사람');
    await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' });
    const out = await call('/api/character/delete', { characterId: a.id, nickname: a.name }, a.cookie);
    assert.equal(out.status, 200, JSON.stringify(out.body));
    assert.equal((await server.db.select().from(characterPets).where(eq(characterPets.characterId, a.id))).length, 0);
  });

  /** Joins the mine on `channel`, walks to the nearest node it can reach and returns a way to talk there. */
  const walkToNode = async (who: { cookie: string; playId: string }, channel: number) => {
    const mine = FIELD_MAPS.solaris_mine as FieldMapDef;
    const ws = new WebSocket(
      `ws://127.0.0.1:${server.port}/plaza?play=${who.playId}&room=0&channel=${channel}&fieldMode=25d&field=solaris_mine&mapVer=${mine.version}`,
      { headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: who.cookie, 'x-moratorium-client-ip': nextIp('10.3') } },
    );
    const got: any[] = [];
    ws.on('message', (d) => got.push(JSON.parse(String(d))));
    await new Promise((r) => ws.once('open', r));
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const waitFor = async (pred: (m: any) => boolean, ms = 3000) => {
      for (const end = Date.now() + ms; Date.now() < end && !got.some(pred); ) await sleep(20);
      return got.find(pred);
    };
    const welcome = await waitFor((m) => m.type === 'welcome');
    assert.equal(welcome?.fieldId, 'solaris_mine');
    const sync = await waitFor((m) => m.type === 'gather_sync');
    assert.ok(sync?.nodes.length, 'the mine has nodes');
    const u = mine.units;
    const from = { x: (welcome.self?.x ?? mine.spawns.default.x) / u, z: (welcome.self?.y ?? mine.spawns.default.z) / u };
    const reach = mine.mining!.interactRangeWorld;
    const routes = (sync.nodes as GatherNodeState[])
      .map((node) => ({ node, path: findFieldPath(mine, from, { x: node.xWorld, z: node.zWorld }) }))
      .filter((r): r is { node: GatherNodeState; path: { x: number; z: number }[] } => {
        const end = r.path?.at(-1);
        return !!end && Math.hypot(end.x - r.node.xWorld, end.z - r.node.zWorld) <= reach;
      })
      .map((r) => ({ ...r, len: r.path.reduce((sum, p, i, all) => sum + Math.hypot(p.x - (i ? all[i - 1].x : from.x), p.z - (i ? all[i - 1].z : from.z)), 0) }))
      .sort((a, b) => a.len - b.len);
    assert.ok(routes.length, 'a node can be walked to');
    const { node, path } = routes[0];
    // Walk the route at a safe pace, in steps the server accepts.
    const stepM = getFieldMaxMoveSpeed(mine) * 0.8 * 0.1;
    let seq = 0;
    let at = from;
    for (const corner of path) {
      for (;;) {
        const d = Math.hypot(corner.x - at.x, corner.z - at.z);
        const k = d <= stepM ? 1 : stepM / d;
        at = { x: at.x + (corner.x - at.x) * k, z: at.z + (corner.z - at.z) * k };
        ws.send(JSON.stringify({ type: 'move', placeSeq: welcome.placeSeq, seq: ++seq, x: Math.round(at.x * u), y: Math.round(at.z * u), facing: 1, moving: true }));
        await sleep(100);
        if (k === 1) break;
      }
    }
    ws.send(JSON.stringify({ type: 'move', placeSeq: welcome.placeSeq, seq: ++seq, x: Math.round(at.x * u), y: Math.round(at.z * u), facing: 1, moving: false }));
    await sleep(150);
    assert.equal(got.filter((m) => m.type === 'pos_correct').length, 0, JSON.stringify(got.filter((m) => m.type === 'pos_correct')));
    /** Walks `metres` more, back and forth on the last steps of the route. */
    const pace = async (metres: number) => {
      const home = { ...at };
      const prev = path.at(-2) ?? from;
      const len = Math.hypot(prev.x - home.x, prev.z - home.z) || 1;
      const step = Math.min(stepM, len);
      const out = { x: home.x + ((prev.x - home.x) / len) * step, z: home.z + ((prev.z - home.z) / len) * step };
      let done = 0;
      for (let i = 0; done < metres; i++, done += step) {
        const to = i % 2 ? home : out;
        ws.send(JSON.stringify({ type: 'move', placeSeq: welcome.placeSeq, seq: ++seq, x: Math.round(to.x * u), y: Math.round(to.z * u), facing: 1, moving: true }));
        await sleep(100);
      }
      return done;
    };
    return { ws, got, node, waitFor, sleep, pace };
  };

  it('lets only a player who keeps a pet send its headbutts, on the node they gather', async () => {
    const owner = await player('펫광부');
    await insertTamedPet(server.db, owner.id, owner.playId, { species: 'squirrel', color: 'gray' });
    const plain = await player('맨손광부');
    const [a, b] = await Promise.all([walkToNode(owner, 1), walkToNode(plain, 2)]);
    try {
      const hitsBy = (c: typeof a, id: string, pet: boolean) => c.got.filter((m) => m.type === 'gather_node_hit' && m.playerId === id && !!m.petAssist === pet);
      // A headbutt before the owner swung is refused: there is nothing it helps with.
      a.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: a.node.id }));
      await a.sleep(200);
      assert.equal(hitsBy(a, owner.id, true).length, 0);
      for (const [c, id] of [[a, owner.id], [b, plain.id]] as const) {
        c.ws.send(JSON.stringify({ type: 'gather_hit', fieldId: 'solaris_mine', nodeId: c.node.id, grade: 'ok' }));
        assert.ok(await c.waitFor((m) => m.type === 'gather_node_hit' && m.playerId === id), 'own swing lands');
        c.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: c.node.id }));
      }
      const petHit = await a.waitFor((m) => m.type === 'gather_node_hit' && m.playerId === owner.id && m.petAssist === true);
      assert.ok(petHit, 'the pet owner’s headbutt lands');
      assert.equal(petHit.damage, PET_GATHER_DAMAGE);
      await b.sleep(300);
      assert.equal(hitsBy(b, plain.id, true).length, 0, 'a player without a pet gets no headbutt');
      // Spamming headbutts gets no more than the cooldown allows.
      for (let i = 0; i < 5; i++) a.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: a.node.id }));
      await a.sleep(300);
      assert.equal(hitsBy(a, owner.id, true).length, 1);
    } finally {
      a.ws.terminate();
      b.ws.terminate();
    }
  });

  it('shows the wild squirrels of the lumber yard and refuses a hold from too far away', async () => {
    const a = await player('숲손님');
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/plaza?play=${a.playId}&room=0&channel=1`, {
      headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: a.cookie, 'x-moratorium-client-ip': nextIp('10.4') },
    });
    const got: any[] = [];
    ws.on('message', (d) => got.push(JSON.parse(String(d))));
    await new Promise((r) => ws.once('open', r));
    const wait = async (type: string) => {
      for (let i = 0; i < 150 && !got.some((m) => m.type === type); i++) await new Promise((r) => setTimeout(r, 20));
      return got.find((m) => m.type === type);
    };
    try {
      await wait('welcome');
      ws.send(JSON.stringify({ type: 'field_enter', fieldId: FIELD, mapVersion: MAP.version }));
      const sync = await wait('wild_pets_sync');
      assert.equal(sync?.fieldId, FIELD, JSON.stringify(got.map((m) => m.type)));
      assert.ok(sync.pets.length >= 1 && sync.pets.length <= CFG.maxTotal);
      assert.equal(typeof sync.now, 'number');
      const target = sync.pets.find((p: WildPetState) => Math.hypot(p.toX - MAP.spawns.default.x / MAP.units, p.toZ - MAP.spawns.default.z / MAP.units) > 5) ?? sync.pets[0];
      ws.send(JSON.stringify({ type: 'wild_pet_hold', fieldId: FIELD, petId: target.id }));
      const refused = await wait('wild_pet_refused');
      assert.equal(refused?.reason, 'range');
      ws.send(JSON.stringify({ type: 'wild_pet_tame', fieldId: FIELD, petId: target.id }));
      for (let i = 0; i < 50 && got.filter((m) => m.type === 'wild_pet_refused').length < 2; i++) await new Promise((r) => setTimeout(r, 20));
      assert.equal(got.filter((m) => m.type === 'wild_pet_refused')[1]?.reason, 'not_held');
    } finally {
      ws.terminate();
    }
  });
  /** Gives a character something to feed, straight into the stored character. */
  const giveFood = (id: string, patch: object) =>
    server.db.update(characters).set({ profile: sql`${characters.profile} || ${JSON.stringify(patch)}::jsonb` }).where(eq(characters.id, id));
  const versionOf = async (id: string) => (await server.db.select({ v: characters.version }).from(characters).where(eq(characters.id, id)))[0].v;

  it('feeds the pet one food: fullness and bond up, the food gone, once per action even when asked again', async () => {
    const a = await player('먹이주기');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'cream' }))!;
    assert.deepEqual([pet.fullness, pet.bondLevel, pet.bondExp, pet.rev], [PET_FULLNESS_INITIAL, 1, 0, 0]);
    await giveFood(a.id, { lifeMaterials: { amber_carrot: 2 }, foodStock: { food_stew: 1 }, herbs: 1 });
    const before = await versionOf(a.id);
    const actionId = randomUUID();
    const feed = (foodId: string, id = randomUUID()) => call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId, actionId: id }, a.cookie);

    const fed = await call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId: 'amber_carrot', actionId }, a.cookie);
    assert.equal(fed.status, 200, JSON.stringify(fed.body));
    assert.equal(fed.body.gained, 10);
    assert.equal(fed.body.bondGained, 3);
    assert.equal(fed.body.leveledUp, false);
    assert.equal(fed.body.pet.fullness, 90);
    assert.equal(fed.body.pet.bondExp, 3);
    assert.equal(fed.body.pet.rev, 1);
    assert.equal(fed.body.version, before + 1);
    assert.equal(fed.body.profile.lifeMaterials.amber_carrot, 1);
    assert.deepEqual(fed.body.profile.pets.map((p: any) => p.id), [pet.id]);

    // The answer got lost and the tab asks again: the same answer, nothing fed or taken twice.
    const again = await call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId: 'amber_carrot', actionId }, a.cookie);
    assert.equal(again.status, 200, JSON.stringify(again.body));
    assert.deepEqual([again.body.gained, again.body.bondGained, again.body.version, again.body.pet.fullness, again.body.pet.rev], [10, 3, before + 1, 90, 1]);
    assert.equal(again.body.profile.lifeMaterials.amber_carrot, 1);
    assert.equal((await getPetsOf(server.db, a.id))[0].fullness, 90);

    // Up to the cap: only what fits counts, for the bond too. Then it is full.
    const stew = await feed('food_stew');
    assert.equal(stew.status, 200, JSON.stringify(stew.body));
    assert.deepEqual([stew.body.gained, stew.body.bondGained, stew.body.pet.fullness, stew.body.pet.rev], [10, 3, PET_FULLNESS_MAX, 2]);
    assert.equal(stew.body.profile.foodStock.food_stew, 0);
    const full = await feed('herbs');
    assert.deepEqual([full.status, full.body.error], [409, 'pet_full']);
    assert.equal((await server.db.select().from(characters).where(eq(characters.id, a.id)))[0].profile.herbs, 1, 'nothing taken from a full pet');

    // Hungry again; what is not in the bag cannot be fed, and what is not food is not even asked.
    await server.db.update(characterPets).set({ fullness: 40 }).where(eq(characterPets.id, pet.id));
    const none = await feed('sun_koi');
    assert.deepEqual([none.status, none.body.error], [409, 'no_food']);
    assert.deepEqual([(await feed('copper_ore')).status, (await feed('copper_ore')).body.error], [400, 'invalid_request']);
    const legacy = await feed('herbs');
    assert.equal(legacy.status, 200, JSON.stringify(legacy.body));
    assert.equal(legacy.body.profile.herbs, 0);
    // Only the tab that plays, and only its own pet.
    assert.equal((await call('/api/pet/feed', { playId: randomUUID(), petId: pet.id, foodId: 'amber_carrot', actionId: randomUUID() }, a.cookie)).body.error, 'replaced');
    const b = await player('남의펫먹이');
    await giveFood(b.id, { lifeMaterials: { amber_carrot: 1 } });
    assert.equal((await call('/api/pet/feed', { playId: b.playId, petId: pet.id, foodId: 'amber_carrot', actionId: randomUUID() }, b.cookie)).body.error, 'no_pet');
  });

  it('levels the bond over several thresholds and clamps it at the top', async () => {
    const a = await player('친밀왕');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' }))!;
    await server.db.update(characterPets).set({ fullness: 0, bondLevel: 9, bondExp: 380 }).where(eq(characterPets.id, pet.id));
    await giveFood(a.id, { foodStock: { food_carrot_stew: 1 } });
    const r = await call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId: 'food_carrot_stew', actionId: randomUUID() }, a.cookie);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual([r.body.gained, r.body.bondGained, r.body.leveledUp, r.body.pet.bondLevel, r.body.pet.bondExp], [50, 18, true, PET_BOND_MAX_LEVEL, 0]);
  });

  it('gives a squirrel twice the bond EXP for an acorn, its favorite food', async () => {
    const a = await player('도토리먹보');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }))!;
    await server.db.update(characterPets).set({ fullness: 50, bondLevel: 1, bondExp: 0 }).where(eq(characterPets.id, pet.id));
    await giveFood(a.id, { lifeMaterials: { acorn: 2, fresh_egg: 1 } });
    const feed = (foodId: string) => call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId, actionId: randomUUID() }, a.cookie);
    const acorn = await feed('acorn');
    assert.equal(acorn.status, 200, JSON.stringify(acorn.body));
    assert.deepEqual([acorn.body.gained, acorn.body.bondGained, acorn.body.pet.bondExp], [8, 6, 6]);
    assert.equal(acorn.body.profile.lifeMaterials.acorn, 1);
    // The same fullness from an egg gives the plain amount.
    const egg = await feed('fresh_egg');
    assert.equal(egg.status, 200, JSON.stringify(egg.body));
    assert.deepEqual([egg.body.gained, egg.body.bondGained, egg.body.pet.bondExp], [8, 3, 9]);
    assert.equal(egg.body.profile.lifeMaterials.fresh_egg, undefined);
    // The cap cuts first, then the favorite doubles what went in: +4 is 1, so 2.
    await server.db.update(characterPets).set({ fullness: 96 }).where(eq(characterPets.id, pet.id));
    const capped = await feed('acorn');
    assert.equal(capped.status, 200, JSON.stringify(capped.body));
    assert.deepEqual([capped.body.gained, capped.body.bondGained, capped.body.pet.bondExp], [4, 2, 11]);
    assert.equal(capped.body.profile.lifeMaterials.acorn, undefined);
    const [stored] = await getPetsOf(server.db, a.id);
    assert.deepEqual([stored.fullness, stored.bondExp], [PET_FULLNESS_MAX, 11]);
  });

  it('drains fullness in one statement by the same whole-step rule as the shared code, never touching the character', async () => {
    const a = await player('배고픈다람');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }))!;
    const D = PET_FULLNESS_DECAY_MS_PER_POINT;
    const t0 = Date.now() - 5.5 * D;
    await server.db.update(characterPets).set({ fullness: 50, fullnessAt: new Date(t0) }).where(eq(characterPets.id, pet.id));
    const version = await versionOf(a.id);
    const now = t0 + 5.5 * D;
    const drained = (await drainOwnedPetFullness(server.db, a.id, pet.id, 1, now))!;
    const shared = drainPetFullness({ ...pet, fullness: 50, fullnessAt: t0 }, 1, now);
    assert.deepEqual([drained.fullness, drained.fullnessAt, drained.rev], [shared.fullness, shared.fullnessAt, 1]);
    assert.equal(drained.fullness, 44);
    assert.equal(drained.fullnessAt, t0 + 5 * D, 'the half step gone by is kept');
    // Ten headbutts at once lose none of them.
    await Promise.all(Array.from({ length: 10 }, () => drainOwnedPetFullness(server.db, a.id, pet.id, 1, now)));
    const after = (await getPetsOf(server.db, a.id))[0];
    assert.deepEqual([after.fullness, after.rev], [34, 11]);
    // Empty: zero, with the clock at that moment.
    const empty = (await drainOwnedPetFullness(server.db, a.id, pet.id, 999, now + 7))!;
    assert.deepEqual([empty.fullness, empty.fullnessAt], [0, now + 7]);
    assert.equal(await versionOf(a.id), version, 'the character version is untouched');
    await call('/api/pet/release', { playId: a.playId, petId: pet.id }, a.cookie);
    assert.equal(await drainOwnedPetFullness(server.db, a.id, pet.id, 1), null);
  });

  it('rolls the temperament when the taming is stored, and the database gives old pets one too', async () => {
    const a = await player('성향손님');
    for (const [i, id] of PET_TEMPERAMENT_IDS.entries()) {
      const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'frog', color: 'leaf' }, () => (i + 0.5) / 4))!;
      assert.equal(pet.temperament, id);
      assert.ok(pet.strokedAt > 0, 'the taming was its first stroking');
      await server.db.delete(characterPets).where(eq(characterPets.id, pet.id));
    }
    // A row written without one (a pet from before, or the old server during a deploy).
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const r = await server.db.execute(sql`insert into character_pets (character_id, species, color, name) values (${a.id}, 'cat', 'ginger', 'x') returning temperament, stroked_at`);
      assert.ok((r.rows[0] as { stroked_at: unknown }).stroked_at, 'tamed by the old server: two hours from now too');
      seen.add(String((r.rows[0] as { temperament: string }).temperament));
      await server.db.delete(characterPets).where(eq(characterPets.characterId, a.id));
    }
    assert.ok(seen.size > 1 && [...seen].every((t) => (PET_TEMPERAMENT_IDS as readonly string[]).includes(t)), [...seen].join());
    await assert.rejects(server.db.execute(sql`insert into character_pets (character_id, species, color, name, temperament) values (${a.id}, 'cat', 'ginger', 'x', 'brave')`));
  });

  it('strokes only the own following pet, once every two hours, even when asked twice at once', async () => {
    const a = await player('쓰담주인');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'cat', color: 'ginger' }))!;
    const second = (await insertTamedPet(server.db, a.id, a.playId, { species: 'frog', color: 'leaf' }, () => 0.99))!;
    const stroke = (petId: string, who = a) => call('/api/pet/stroke', { playId: who.playId, petId }, who.cookie);
    assert.equal((await stroke(pet.id)).body.error, 'pet_stroked', 'just tamed');
    const longAgo = new Date(Date.now() - PET_STROKE_COOLDOWN_MS - 1000);
    await server.db.update(characterPets).set({ strokedAt: longAgo }).where(eq(characterPets.characterId, a.id));
    const stranger = await player('쓰담손님');
    assert.equal((await stroke(pet.id, stranger)).body.error, 'no_pet', 'never someone else’s');
    assert.equal((await stroke(second.id)).body.error, 'pet_not_following');
    const both = await Promise.all([stroke(pet.id), stroke(pet.id)]);
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
    const ok = both.find((r) => r.status === 200)!;
    const cuddly = Math.round(PET_STROKE_BOND_EXP * PET_TEMPERAMENT_BONUS);
    assert.deepEqual([ok.body.bondGained, ok.body.pet.bondExp], [cuddly, cuddly], 'a cuddly pet: +30%');
    // Another temperament gets the plain amount; one never stroked (null) may be at once.
    await server.db.update(characterPets).set({ strokedAt: null }).where(eq(characterPets.id, second.id));
    assert.equal((await call('/api/pet/follow', { playId: a.playId, petId: second.id }, a.cookie)).status, 200);
    assert.equal((await stroke(second.id)).body.bondGained, PET_STROKE_BOND_EXP);
  });

  it('adds walked bond to the pet it was for, and to none once that is gone', async () => {
    const a = await player('산책주인');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'cat', color: 'ginger' }, () => 0.6))!;
    assert.equal(pet.temperament, 'timid');
    await server.db.update(characterPets).set({ bondExp: 19 }).where(eq(characterPets.id, pet.id));
    const walked = await addWalkedPetBond(server.db, a.id, pet.id, 2);
    assert.deepEqual([walked?.bondLevel, walked?.bondExp, walked?.rev], [2, 1, 1]);
    assert.equal(await addWalkedPetBond(server.db, a.id, randomUUID(), 2), null);
  });

  it('counts the metres a timid pet walks with its owner on the server, and a genius headbutts 30% harder', async () => {
    const [timid, plain, genius] = [await player('겁쟁이주인'), await player('애교주인'), await player('천재주인')];
    const roll = { [timid.id]: 0.6, [plain.id]: 0, [genius.id]: 0.99 };
    for (const p of [timid, plain, genius]) await insertTamedPet(server.db, p.id, p.playId, { species: 'cat', color: 'ginger' }, () => roll[p.id]);
    const [t, c, g] = await Promise.all([walkToNode(timid, 5), walkToNode(plain, 6), walkToNode(genius, 7)]);
    try {
      g.ws.send(JSON.stringify({ type: 'gather_hit', fieldId: 'solaris_mine', nodeId: g.node.id, grade: 'ok' }));
      await g.sleep(150);
      g.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: g.node.id }));
      const hit = await g.waitFor((m) => m.type === 'gather_node_hit' && m.petAssist === true);
      assert.ok(Math.abs(hit?.damage - PET_GATHER_DAMAGE * PET_TEMPERAMENT_BONUS) < 1e-9, `${hit?.damage}`);
      // Back and forth by the vein: a small limit stands in for hours of walking.
      const walked = await t.pace(WALK_M);
      assert.ok(walked >= WALK_M);
      await c.pace(WALK_M);
      const sync = await t.waitFor((m) => m.type === 'pet_sync' && m.pet.bondExp >= 1);
      assert.ok(sync, 'the owner hears of the bond');
      assert.equal(c.got.some((m) => m.type === 'pet_sync'), false, 'other temperaments gain nothing by walking');
      // Stroking shows to the others around, told apart from food.
      const [row] = await server.db.update(characterPets).set({ strokedAt: null }).where(eq(characterPets.characterId, timid.id)).returning();
      assert.equal((await call('/api/pet/stroke', { playId: timid.playId, petId: row.id }, timid.cookie)).status, 200);
      const seen = await c.waitFor((m) => m.type === 'pet_fed' && m.playerId === timid.id);
      assert.equal(seen?.stroked, true);
    } finally {
      for (const x of [t, c, g]) x.ws.terminate();
    }
  });

  it('counts walked metres per pet, no faster than running, and forgets pets that are gone', () => {
    let t = 0;
    const walks = createPetWalks(100, () => t);
    const run = (petId: string, metres: number) => {
      let gain = 0;
      for (let m = 0; m < metres; m++) {
        t += 200;
        const g = walks.add('a', petId, 1, 5);
        if (g) walks.stored('a', petId, g, true);
        gain += g;
      }
      return gain;
    };
    assert.equal(run('p1', 90), 0);
    assert.equal(run('p2', 50), 0);
    assert.equal(run('p1', 10), 1, 'the first pet kept its 90 m');
    // Jumping about without time passing (changing fields over and over) earns no more than two seconds of running.
    for (let i = 0; i < 1000; i++) assert.equal(walks.add('a', 'p3', 2, 5), 0);
    // A failed write counts again.
    t += 1000;
    assert.equal(run('p4', 99), 0);
    t += 200;
    assert.equal(walks.add('a', 'p4', 1, 5), 1);
    walks.stored('a', 'p4', 1, false);
    t += 200;
    assert.equal(walks.add('a', 'p4', 1, 5), 1);
    walks.keep('a', ['p1']);
    assert.equal(walks.size(), 1);
    walks.keep('a', []);
    assert.equal(walks.size(), 0);
  });

  it('keeps the checks of the stored pet in step with the shared numbers', () => {
    const migration = readFileSync(new URL('../drizzle/0015_solid_turbo.sql', import.meta.url), 'utf8');
    assert.match(migration, new RegExp(`"fullness" integer DEFAULT ${PET_FULLNESS_INITIAL} NOT NULL`));
    assert.match(migration, new RegExp(`"fullness" between 0 and ${PET_FULLNESS_MAX}\\)`));
    assert.match(migration, new RegExp(`"bond_level" between 1 and ${PET_BOND_MAX_LEVEL}\\)`));
    assert.match(migration, /"bond_level" integer DEFAULT 1 NOT NULL/);
    assert.match(migration, /"bond_exp" >= 0/);
    assert.match(migration, /"rev" >= 0/);
  });

  it('tells the owner every headbutt, others only when the pet turns hungry, and everybody when it is fed', async () => {
    const owner = await player('펫먹보');
    const pet = (await insertTamedPet(server.db, owner.id, owner.playId, { species: 'squirrel', color: 'gray' }))!;
    const watcher = await player('구경꾼');
    const [a, b] = await Promise.all([walkToNode(owner, 3), walkToNode(watcher, 3)]);
    try {
      const updatesOfOwner = () => b.got.filter((m) => m.type === 'player_update' && m.player?.id === owner.id);
      const headbutt = async () => {
        a.ws.send(JSON.stringify({ type: 'gather_hit', fieldId: 'solaris_mine', nodeId: a.node.id, grade: 'ok' }));
        await a.sleep(120);
        a.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: a.node.id }));
      };
      // An ordinary headbutt: the owner hears the new fullness, the others nothing.
      const seen = updatesOfOwner().length;
      await headbutt();
      const sync = await a.waitFor((m) => m.type === 'pet_sync');
      assert.ok(sync, 'the owner gets the pet back');
      assert.deepEqual([sync.pet.id, sync.pet.fullness, sync.pet.rev], [pet.id, PET_FULLNESS_INITIAL - 1, 1]);
      await b.sleep(300);
      assert.equal(updatesOfOwner().length, seen, 'no player update for a headbutt that changes nothing others see');

      // One point above hungry: the next headbutt makes it hungry, and the others are told when.
      await server.db.update(characterPets).set({ fullness: PET_HUNGRY_THRESHOLD, fullnessAt: new Date() }).where(eq(characterPets.id, pet.id));
      await a.sleep(PET_GATHER_INTERVAL_SEC * 1000);
      await headbutt();
      const hungry = await b.waitFor((m) => m.type === 'player_update' && m.player?.id === owner.id && m.player.pet?.hungryAt > 0 && m.player.pet.hungryAt <= Date.now());
      assert.ok(hungry, 'others see it hungry');
      assert.equal('fullness' in hungry.player.pet, false, 'never the fullness itself');
      const lastSync = a.got.filter((m) => m.type === 'pet_sync').at(-1);
      assert.deepEqual([lastSync.pet.fullness, lastSync.pet.rev], [PET_HUNGRY_THRESHOLD - 1, 2]);

      // Fed through the API: the owner gets the pet, everybody around the joy and the new look.
      await giveFood(owner.id, { lifeMaterials: { salt: 1 } });
      const feedId = randomUUID();
      const fed = await call('/api/pet/feed', { playId: owner.playId, petId: pet.id, foodId: 'salt', actionId: feedId }, owner.cookie);
      assert.equal(fed.status, 200, JSON.stringify(fed.body));
      const cheer = await b.waitFor((m) => m.type === 'pet_fed' && m.playerId === owner.id);
      assert.ok(cheer, 'others see the pet fed');
      assert.ok(cheer.pet.hungryAt > Date.now(), 'and no longer hungry');
      assert.equal('bondLevel' in cheer.pet, false);
      assert.ok(await a.waitFor((m) => m.type === 'pet_sync' && m.pet.rev === 3), 'the owner gets the fed pet');
      assert.equal(a.got.some((m) => m.type === 'pet_fed'), false, 'the owner cheers from its own answer');
      // The answer got lost and the tab asks again: the same answer, but nobody cheers twice.
      const again = await call('/api/pet/feed', { playId: owner.playId, petId: pet.id, foodId: 'salt', actionId: feedId }, owner.cookie);
      assert.equal(again.status, 200, JSON.stringify(again.body));
      await b.sleep(400);
      assert.equal(b.got.filter((m) => m.type === 'pet_fed' && m.playerId === owner.id).length, 1, 'one cheer for one feeding');
    } finally {
      a.ws.terminate();
      b.ws.terminate();
    }
  });

  it('repeats a feeding only for the same pet and food, refuses an id used for anything else, and never brings a pet let go back', async () => {
    const a = await player('재요청먹이');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'cream' }))!;
    await giveFood(a.id, { lifeMaterials: { amber_carrot: 3, salt: 1 } });
    const feed = (over: object) => call('/api/pet/feed', { playId: a.playId, petId: pet.id, foodId: 'amber_carrot', actionId: randomUUID(), ...over }, a.cookie);
    const carrots = async () => (await server.db.select().from(characters).where(eq(characters.id, a.id)))[0].profile.lifeMaterials?.amber_carrot;

    // farm_actions is shared: an id the farm or the ranch already used is refused, without ending the session.
    const farmId = randomUUID();
    await server.db.insert(farmActions).values({ characterId: a.id, actionId: farmId, response: { version: 3, waterLeft: 2 } });
    const reused = await feed({ actionId: farmId });
    assert.deepEqual([reused.status, reused.body.error], [409, 'action_conflict']);
    // A feeding stored before records said what they are is no feeding of this pet either.
    const oldId = randomUUID();
    await server.db.insert(farmActions).values({ characterId: a.id, actionId: oldId, response: { foodId: 'amber_carrot', version: 1, pet, gained: 1, bondGained: 1, leveledUp: false } });
    assert.equal((await feed({ actionId: oldId })).body.error, 'action_conflict');
    assert.equal(await carrots(), 3, 'nothing taken');
    assert.equal((await getPetsOf(server.db, a.id))[0].rev, 0, 'nothing fed');

    const actionId = randomUUID();
    const first = await feed({ actionId });
    assert.equal(first.status, 200, JSON.stringify(first.body));
    // The same id for another food or another pet is not a repeat of it.
    assert.deepEqual([(await feed({ actionId, foodId: 'salt' })).body.error, (await feed({ actionId, petId: randomUUID() })).body.error], ['action_conflict', 'action_conflict']);
    assert.equal(await carrots(), 2);

    // Let go, then the lost answer is asked again: the same answer, but no pet comes back.
    assert.equal((await call('/api/pet/release', { playId: a.playId, petId: pet.id }, a.cookie)).status, 200);
    const replay = await feed({ actionId });
    assert.equal(replay.status, 200, JSON.stringify(replay.body));
    assert.deepEqual([replay.body.pet, replay.body.profile.pets, replay.body.gained, replay.body.version], [null, [], first.body.gained, first.body.version]);
    assert.deepEqual(await getPetsOf(server.db, a.id), []);
    assert.equal(await carrots(), 2, 'nothing taken twice');
  });

  it('writes a drain only to the pet it was for, never to one tamed after it', async () => {
    const a = await player('새다람쥐');
    const old = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' }))!;
    assert.equal((await call('/api/pet/release', { playId: a.playId, petId: old.id }, a.cookie)).status, 200);
    const next = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'cream' }))!;
    // A headbutt of the old pet written late.
    assert.equal(await drainOwnedPetFullness(server.db, a.id, old.id, 5), null);
    const kept = (await getPetsOf(server.db, a.id))[0];
    assert.deepEqual([kept.id, kept.fullness, kept.rev], [next.id, PET_FULLNESS_INITIAL, 0]);
    // Its own still count, and nobody else's pet can be drained by id.
    assert.equal((await drainOwnedPetFullness(server.db, a.id, next.id, 1))?.fullness, PET_FULLNESS_INITIAL - 1);
    const b = await player('남의다람쥐');
    assert.equal(await drainOwnedPetFullness(server.db, b.id, next.id, 1), null);
  });

  it('tells a connecting owner its stored pet, so a reconnect catches up, and says so when there is none', async () => {
    const a = await player('다시접속');
    const pet = (await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }))!;
    const welcomeOf = async () => {
      const ws = new WebSocket(`ws://127.0.0.1:${server.port}/plaza?play=${a.playId}&room=0&channel=1`, {
        headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: a.cookie, 'x-moratorium-client-ip': nextIp('10.5') },
      });
      const got: any[] = [];
      ws.on('message', (d) => got.push(JSON.parse(String(d))));
      try {
        await new Promise((r) => ws.once('open', r));
        for (let i = 0; i < 150 && !got.some((m) => m.type === 'welcome'); i++) await new Promise((r) => setTimeout(r, 20));
        const welcome = got.find((m) => m.type === 'welcome');
        assert.ok(welcome, 'let in');
        return welcome;
      } finally {
        ws.terminate();
        await new Promise((r) => setTimeout(r, 100));
      }
    };
    const first = await welcomeOf();
    assert.deepEqual([first.ownPet?.id, first.ownPet?.fullness, first.ownPet?.rev], [pet.id, PET_FULLNESS_INITIAL, 0]);
    // Changed while away (another tab fed it, headbutts were written late): the next welcome has it.
    await drainOwnedPetFullness(server.db, a.id, pet.id, 7);
    const second = await welcomeOf();
    assert.deepEqual([second.ownPet?.fullness, second.ownPet?.rev], [PET_FULLNESS_INITIAL - 7, 1]);
    assert.equal(second.ownPet.bondLevel, 1, 'the whole pet, for the owner only');
    // Let go while away: the welcome says there is none.
    assert.equal((await call('/api/pet/release', { playId: a.playId, petId: pet.id }, a.cookie)).status, 200);
    const third = await welcomeOf();
    assert.equal('ownPet' in third, true);
    assert.equal(third.ownPet, null);
  });

  it('tells others a new hungryAt after headbutts only once it moved ten points, not nine', async () => {
    const owner = await player('열번박치기');
    const pet = (await insertTamedPet(server.db, owner.id, owner.playId, { species: 'squirrel', color: 'cream' }))!;
    const watcher = await player('열번구경');
    const [a, b] = await Promise.all([walkToNode(owner, 4), walkToNode(watcher, 4)]);
    try {
      const updatesOfOwner = () => b.got.filter((m) => m.type === 'player_update' && m.player?.id === owner.id);
      const headbutt = async () => {
        a.ws.send(JSON.stringify({ type: 'gather_hit', fieldId: 'solaris_mine', nodeId: a.node.id, grade: 'ok' }));
        await a.sleep(120);
        a.ws.send(JSON.stringify({ type: 'gather_pet_hit', fieldId: 'solaris_mine', nodeId: a.node.id }));
      };
      const syncAt = (fullness: number) => a.waitFor((m) => m.type === 'pet_sync' && m.pet.fullness === fullness);
      // Eight points gone already (unseen by the plaza), then a headbutt: nine in all since others were told.
      await server.db.update(characterPets).set({ fullness: PET_FULLNESS_INITIAL - 8 }).where(eq(characterPets.id, pet.id));
      const seen = updatesOfOwner().length;
      await headbutt();
      assert.ok(await syncAt(PET_FULLNESS_INITIAL - 9), 'the owner hears the ninth');
      await b.sleep(300);
      assert.equal(updatesOfOwner().length, seen, 'nine points: others are not told');
      // The tenth: hungryAt moved ten steps, others get it.
      await a.sleep(PET_GATHER_INTERVAL_SEC * 1000);
      await headbutt();
      assert.ok(await syncAt(PET_FULLNESS_INITIAL - 10), 'the owner hears the tenth');
      const update = await b.waitFor((m) => m.type === 'player_update' && m.player?.id === owner.id);
      assert.ok(update, 'ten points: others are told');
      const D = PET_FULLNESS_DECAY_MS_PER_POINT;
      const expected = pet.fullnessAt + (PET_FULLNESS_INITIAL - 10 - (PET_HUNGRY_THRESHOLD - 1)) * D;
      assert.equal(update.player.pet.hungryAt, expected);
    } finally {
      a.ws.terminate();
      b.ws.terminate();
    }
  });
});
