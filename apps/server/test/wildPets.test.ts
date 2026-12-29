import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { WebSocket } from 'ws';
import {
  FIELD_MAPS, PET_GATHER_DAMAGE, PET_HOLD_TTL_MS, PET_TAME_MIN_HOLD_MS, PET_TAME_REACH_WORLD, WILD_PET_STEP_M, findFieldPath,
  floorIndexAt, getFieldMaxMoveSpeed, sampleWildPetPosition,
  type FieldMapDef, type GatherNodeState, type WildPetState,
} from '@moratorium/shared';
import { issueInvites } from '../src/private/admin.js';
import { loadConfig } from '../src/private/config.js';
import { characterPets, characters } from '../src/private/db/schema.js';
import { getPetsOf, insertTamedPet } from '../src/private/pets.js';
import { startServer } from '../src/private/server.js';
import { WILD_PET_RANGE_SLACK, createWildPets, wildPetRoomKey } from '../src/private/wildPets.js';
import { startPostgres } from './postgres.js';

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
        assert.equal(p.species, 'squirrel');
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
    assert.deepEqual(wild.getSnapshot(1, 'solaris_mine', 0), []);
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

  it('refills a field slowly, never past its cap or a zone past its own', () => {
    const wild = createWildPets({ rng: seeded(5) });
    wild.getSnapshot(1, FIELD, 0);
    let spawned = 0;
    for (let t = 0; t <= 30 * 60_000; t += 100) for (const ev of wild.tick(t, ROOM)) if (ev.kind === 'spawn') spawned++;
    const pets = wild.getSnapshot(1, FIELD, 30 * 60_000);
    assert.equal(spawned, CFG.maxTotal - CFG.initialCount);
    assert.equal(pets.length, CFG.maxTotal);
    for (const z of CFG.zones) assert.ok(pets.filter((p) => p.zoneId === z.id).length <= z.maxCount);
  });

  it('forgets a field once nobody stands in it, and starts it over on the next visit', () => {
    const wild = createWildPets({ rng: seeded() });
    const first = wild.getSnapshot(1, FIELD, 0).map((p) => p.id);
    wild.tick(100, new Set());
    assert.equal(wild.roomCount(), 0);
    assert.equal(wild.getSnapshot(1, FIELD, 200).length, CFG.initialCount);
    assert.deepEqual(first.length, CFG.initialCount);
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
    assert.equal(pets.length, CFG.maxTotal, 'the reserved pet still counts');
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

  it('never reuses a pet id when a field is forgotten and made again, so a late answer touches nothing new', () => {
    const wild = createWildPets({ rng: seeded(14) });
    const [old] = wild.getSnapshot(1, FIELD, 0);
    const spot = { x: old.toX, z: old.toZ };
    assert.ok(wild.hold(1, FIELD, 'a', spot, old.id, 0).ok);
    assert.ok(wild.completeTame(1, FIELD, 'a', spot, old.id, PET_TAME_MIN_HOLD_MS).ok);
    wild.tick(PET_TAME_MIN_HOLD_MS + 1, new Set());
    const fresh = wild.getSnapshot(1, FIELD, PET_TAME_MIN_HOLD_MS + 2);
    const firstIds = new Set(wild.getSnapshot(2, FIELD, 0).map((p) => p.id));
    assert.ok(!fresh.some((p) => p.id === old.id), 'new ids for the new room');
    assert.ok(!fresh.some((p) => firstIds.has(p.id)), 'and none shared with another room');
    assert.equal(wild.finishTame(1, FIELD, old.id, 'a'), false);
    assert.equal(wild.cancelTame(1, FIELD, old.id, 'a', PET_TAME_MIN_HOLD_MS + 3), null);
    assert.equal(wild.getSnapshot(1, FIELD, PET_TAME_MIN_HOLD_MS + 3).length, CFG.initialCount);
  });
});

const ORIGIN = 'https://game.test';
const SECRET = 'test-proxy-secret-0123456789-abcdef';

describe('stored pets', () => {
  let pg: Awaited<ReturnType<typeof startPostgres>>;
  let server: Awaited<ReturnType<typeof startServer>>;
  let ip = 0;
  const call = async (path: string, body?: unknown, cookie?: string) => {
    const r = await fetch(`http://127.0.0.1:${server.port}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, 'content-type': 'application/json', 'x-moratorium-client-ip': `10.0.2.${++ip}`, ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, body: (await r.json()) as any, cookie: (r.headers.get('set-cookie') ?? '').split(';')[0] };
  };
  const player = async (name: string) => {
    const [code] = await issueInvites(server.db, 1);
    const { cookie } = await call('/api/auth/signup', { code });
    await call('/api/character', { nickname: name, classId: 'knight', appearance: {} }, cookie);
    const { playId } = (await call('/api/play/start', {}, cookie)).body;
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, name));
    return { id: row.id, name, cookie, playId };
  };

  before(async () => {
    pg = await startPostgres();
    server = await startServer(loadConfig({ NODE_ENV: 'production', PORT: '0', DATABASE_URL: pg.url, PUBLIC_ORIGIN: ORIGIN, PROXY_SECRET: SECRET }));
  });
  after(async () => {
    await server?.stop();
    await pg?.stop();
  });

  it('keeps one pet per character: a second tame is refused by the database', async () => {
    const a = await player('펫주인');
    const first = await insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'cream' });
    assert.equal(first?.name, '다람이');
    const [second, third] = await Promise.all([
      insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'gray' }),
      insertTamedPet(server.db, a.id, a.playId, { species: 'squirrel', color: 'chestnut' }),
    ]);
    assert.equal(second, null);
    assert.equal(third, null);
    assert.deepEqual((await getPetsOf(server.db, a.id)).map((p) => p.color), ['cream']);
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
      { headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: who.cookie, 'x-moratorium-client-ip': `10.1.3.${++ip}` } },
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
    return { ws, got, node, waitFor, sleep };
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
      headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: a.cookie, 'x-moratorium-client-ip': `10.1.2.${++ip}` },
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
      assert.equal(sync.pets.length, CFG.initialCount);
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
});
