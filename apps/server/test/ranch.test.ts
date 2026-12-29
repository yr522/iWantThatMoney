import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { WebSocket } from 'ws';
import {
  FIELD_MAPS, RANCH_AREA, RANCH_CARE_MS, RANCH_CRAFT_RECIPES, RANCH_DEATH_MS, RANCH_FEED_EXP, RANCH_HARVESTS, RANCH_HARVEST_MS, RANCH_MAX_PER_PLAYER, RANCH_SACK_PORTIONS,
  RANCH_SPECIES, RANCH_SPECIES_IDS, RANCH_TROUGH_CAPACITY, pauseRanch, ranchBubble, ranchReady, ranchRoll, ranchWhere, resumeRanch,
  type RanchAnimal, type RanchMessage, type RanchPoint, type RanchWorld,
} from '@moratorium/shared';
import { issueInvites, setBlocked } from '../src/private/admin.js';
import { ApiError } from '../src/private/accounts.js';
import { loadConfig } from '../src/private/config.js';
import { characters, ranchAnimals, ranchKeepers, ranchWorld } from '../src/private/db/schema.js';
import { createRanch, setRanchPaused, type Ranch } from '../src/private/ranch.js';
import { startServer } from '../src/private/server.js';
import { startPostgres } from './postgres.js';

const ORIGIN = 'https://game.test';
const SECRET = 'test-proxy-secret-0123456789-abcdef';
const SEC = 1000;
const MIN = 60 * SEC;

let pg: Awaited<ReturnType<typeof startPostgres>>;
let server: Awaited<ReturnType<typeof startServer>>;
let ip = 0;

async function call(path: string, body?: unknown, cookie?: string) {
  const r = await fetch(`http://127.0.0.1:${server.port}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, 'content-type': 'application/json', 'x-moratorium-client-ip': `10.0.1.${++ip}`, ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: (await r.json()) as any, cookie: (r.headers.get('set-cookie') ?? '').split(';')[0] };
}

interface Player { id: string; accountId: string; name: string; cookie: string; token: string; playId: string }

async function player(name: string, gold = 10_000): Promise<Player> {
  const [code] = await issueInvites(server.db, 1);
  const { cookie } = await call('/api/auth/signup', { code });
  await call('/api/character', { nickname: name, classId: 'knight', appearance: {} }, cookie);
  await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{gold}', to_jsonb(${gold}::int)) where nickname = ${name}`);
  const { playId } = (await call('/api/play/start', {}, cookie)).body;
  const [row] = await server.db.select().from(characters).where(eq(characters.nickname, name));
  return { id: row.id, accountId: row.accountId!, name, cookie, token: cookie.split('=')[1], playId };
}

before(async () => {
  pg = await startPostgres();
  server = await startServer(loadConfig({ NODE_ENV: 'production', PORT: '0', DATABASE_URL: pg.url, PUBLIC_ORIGIN: ORIGIN, PROXY_SECRET: SECRET }));
});
after(async () => {
  await server?.stop();
  await pg?.stop();
});

describe('ranch', () => {
  let now = Date.UTC(2027, 0, 1);
  const where = new Map<string, RanchPoint>();
  let sent: RanchMessage[] = [];
  let told: { to: string; m: RanchMessage }[] = [];
  /** Characters that are not connected. */
  const away = new Set<string>();
  let ranch: Ranch;
  let A: Player;
  let B: Player;
  let seq = 0;

  const open = () => createRanch(server.db, {
    whereIs: (id) => where.get(id) ?? null,
    toRanch: (m) => void sent.push(m),
    toCharacter: (to, m) => !away.has(to) && told.push({ to, m }) > 0,
    anyone: () => true,
  }, () => now);
  const world = (r = ranch): RanchWorld => {
    const m = r.stateMessage();
    assert.equal(m.type, 'ranch_state');
    return (m as Extract<RanchMessage, { type: 'ranch_state' }>).world;
  };
  const animal = (id: string) => world().animals.find((a) => a.id === id)!;
  const req = (p: Player) => ({ playId: p.playId, actionId: randomUUID() });
  const profile = async (p: Player) => (await server.db.select().from(characters).where(eq(characters.id, p.id)))[0];
  const at = (p: Player, spot: RanchPoint) => where.set(p.id, spot);
  const refused = (code: string | RegExp) => (err: unknown) => err instanceof ApiError && (typeof code === 'string' ? err.code === code : code.test(err.message));

  async function buy(p: Player, species: keyof typeof RANCH_SPECIES = 'rabbit', r = ranch) {
    at(p, RANCH_AREA.keeper);
    const id = randomUUID();
    await r.buy(p.token, { ...req(p), species, name: '콩이', expectedPrice: RANCH_SPECIES[species].price }, id);
    return id;
  }
  async function feed(p: Player, kind: 'veggies' | 'hay') {
    at(p, RANCH_AREA.storage);
    ranch.onMessage(p, { type: 'ranch_sack', feed: kind });
    at(p, RANCH_AREA.troughs[kind]);
    return ranch.feed(p.token, { ...req(p), feed: kind });
  }
  const standBy = (p: Player, id: string) => {
    const { x, z } = ranchWhere(RANCH_AREA, animal(id), now);
    at(p, { x: x + 1, z });
  };
  async function work(p: Player, id: string, act: 'care' | 'harvest') {
    standBy(p, id);
    ranch.onMessage(p, { type: 'ranch_hold', animalId: id, act });
    now += act === 'care' ? RANCH_CARE_MS : RANCH_HARVEST_MS;
    return ranch[act](p.token, { ...req(p), animalId: id });
  }
  /** Lets time pass with full troughs until something is true of the animal. */
  async function until(p: Player, id: string, done: (a: RanchAnimal) => boolean) {
    for (let i = 0; i < 400; i++) {
      const a = animal(id);
      assert.ok(a, 'still alive');
      if (done(a)) return;
      const kind = RANCH_SPECIES[a.species].feed;
      if (world().food[kind] < 2) await feed(p, kind);
      now += 3 * SEC;
    }
    assert.fail('never happened');
  }

  beforeEach(async () => {
    await server.db.execute(sql`truncate accounts, invites, sessions, characters, letters, world_state, inn_rentals, ranch_world, ranch_animals, ranch_keepers cascade`);
    now += 60 * MIN;
    where.clear();
    away.clear();
    ranch = open();
    await ranch.load();
    A = await player(`목동${++seq}`);
    B = await player(`이웃${++seq}`);
    sent = [];
    told = [];
  });

  it('sells an animal at the keeper, takes the gold once and stores the animal', async () => {
    at(A, RANCH_AREA.keeper);
    const request = { ...req(A), species: 'sheep', name: '구름이', expectedPrice: RANCH_SPECIES.sheep.price };
    const id = randomUUID();
    const first = await ranch.buy(A.token, request, id);
    assert.deepEqual(first.gain, { gold: -RANCH_SPECIES.sheep.price });
    const again = await ranch.buy(A.token, request, randomUUID());
    assert.deepEqual(again, first, 'a repeated request answers the same');
    assert.equal((await profile(A)).profile.gold, 10_000 - RANCH_SPECIES.sheep.price);
    assert.equal((await profile(A)).version, first.version);
    const rows = await server.db.select().from(ranchAnimals);
    assert.deepEqual(rows.map((r) => [r.id, r.ownerId, r.name]), [[id, A.id, '구름이']]);
    const change = sent.find((m) => m.type === 'ranch_change');
    assert.ok(change?.type === 'ranch_change' && change.animals[0].anchor, 'it comes in at the gate');
  });

  it('refuses a purchase far away, with a wrong price, without gold, with a bad name or beyond five animals', async () => {
    const want = { species: 'cow', name: '음매', expectedPrice: RANCH_SPECIES.cow.price };
    await assert.rejects(ranch.buy(A.token, { ...req(A), ...want }, randomUUID()), refused(/목장 안/));
    at(A, RANCH_AREA.storage);
    await assert.rejects(ranch.buy(A.token, { ...req(A), ...want }, randomUUID()), refused(/하루 앞/));
    at(A, RANCH_AREA.keeper);
    await assert.rejects(ranch.buy(A.token, { ...req(A), ...want, expectedPrice: 1 }, randomUUID()), refused('price_changed'));
    await assert.rejects(ranch.buy(A.token, { ...req(A), ...want, name: '<b>' }, randomUUID()), refused('invalid_name'));
    await assert.rejects(ranch.buy(A.token, { ...req(A), ...want, playId: randomUUID() }, randomUUID()), refused('replaced'));
    const poor = await player(`빈손${++seq}`, 10);
    at(poor, RANCH_AREA.keeper);
    await assert.rejects(ranch.buy(poor.token, { ...req(poor), ...want }, randomUUID()), refused(/골드/));
    const results = await Promise.allSettled(Array.from({ length: RANCH_MAX_PER_PLAYER + 2 }, () => buy(A)));
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, RANCH_MAX_PER_PLAYER);
    assert.equal((await profile(A)).profile.gold, 10_000 - RANCH_MAX_PER_PLAYER * RANCH_SPECIES.rabbit.price);
  });

  it('feeds from a sack taken at the barn and pays EXP for portions that went in', async () => {
    await buy(A);
    at(B, RANCH_AREA.troughs.veggies);
    await assert.rejects(ranch.feed(B.token, { ...req(B), feed: 'veggies' }), refused(/자루/));
    ranch.onMessage(B, { type: 'ranch_sack', feed: 'veggies' });
    assert.ok(told.some((t) => t.to === B.id && t.m.type === 'ranch_refused'), 'sacks lie at the barn');
    const poured = await feed(B, 'veggies');
    assert.deepEqual([poured.added, poured.left, poured.gain.exp], [RANCH_SACK_PORTIONS, 0, RANCH_FEED_EXP]);
    assert.deepEqual([RANCH_SACK_PORTIONS, RANCH_FEED_EXP], [5, 2]);
    assert.equal((await profile(B)).profile.lifeLicenses?.ranching?.exp, RANCH_FEED_EXP);
    assert.equal(world().food.veggies, RANCH_SACK_PORTIONS);
    while (world().food.veggies < RANCH_TROUGH_CAPACITY) await feed(B, 'veggies');
    assert.equal(world().food.veggies, RANCH_TROUGH_CAPACITY);
    await assert.rejects(feed(B, 'veggies'), refused(/가득/));
    ranch.left(B.id);
    at(B, RANCH_AREA.troughs.veggies);
    await assert.rejects(ranch.feed(B.token, { ...req(B), feed: 'veggies' }), refused(/자루/), 'leaving drops the sack');
  });

  it('pays the helper EXP and the owner more produce, and only the owner harvests', async () => {
    const id = await buy(A);
    await until(B, id, (a) => ranchBubble(a, now) !== null);
    const cared = await work(B, id, 'care');
    assert.equal(cared.gain.exp, 2);
    assert.ok(told.some((t) => t.to === A.id && t.m.type === 'ranch_helped'));
    await assert.rejects(ranch.care(B.token, { ...req(B), animalId: id }), refused(/곁에서/), 'one hold, one care');
    await until(B, id, (a) => ranchReady(a, now));
    await assert.rejects(work(B, id, 'harvest'), refused(/주인|곁에서|내 동물/));
    const got = await work(A, id, 'harvest');
    assert.deepEqual([got.harvest?.amount, got.harvest?.fromCare, got.harvest?.helpers, got.harvest?.retired], [3, 1, [B.name], false]);
    const me = (await profile(A)).profile;
    assert.equal(me.lifeMaterials?.rabbit_fur, 3);
    await assert.rejects(work(A, id, 'harvest'), refused(/곁에서|아직/));
    const view = await ranch.keeper(A.id);
    assert.deepEqual(view.news.map((n) => n.kind), ['help']);
  });

  it('does not count a hold that was too short or belongs to somebody else', async () => {
    const id = await buy(A);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(A, id);
    standBy(B, id);
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'care' });
    await assert.rejects(ranch.care(A.token, { ...req(A), animalId: id }), refused(/조금만/));
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    assert.ok(told.some((t) => t.to === B.id && t.m.type === 'ranch_refused'));
    now += RANCH_CARE_MS;
    await assert.rejects(ranch.care(B.token, { ...req(B), animalId: id }), refused(/곁에서/));
    await ranch.care(A.token, { ...req(A), animalId: id });
    assert.deepEqual((await ranch.keeper(A.id)).news, [], 'caring for one\'s own is no news');
  });

  it('retires an animal after its last harvest and keeps a record', async () => {
    const id = await buy(A);
    for (let i = 1; i <= RANCH_HARVESTS; i++) {
      await until(A, id, (a) => ranchReady(a, now));
      const r = await work(A, id, 'harvest');
      assert.equal(r.harvest?.retired, i === RANCH_HARVESTS);
    }
    assert.equal((await server.db.select().from(ranchAnimals)).length, 0);
    const view = await ranch.keeper(A.id);
    assert.deepEqual([view.retired, view.records.map((r) => r.name)], [1, ['콩이']]);
    const last = sent.filter((m) => m.type === 'ranch_change').at(-1);
    assert.ok(last?.type === 'ranch_change' && last.gone[0].why === 'retired');
  });

  it('buys produce from the bag at the keeper', async () => {
    await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{lifeMaterials}', '{"fresh_milk": 5, "oak_log": 2}') where id = ${A.id}`);
    at(A, RANCH_AREA.keeper);
    const price = RANCH_SPECIES.cow.productPrice;
    await assert.rejects(ranch.sell(A.token, { ...req(A), material: 'fresh_milk', amount: 6, expectedPrice: price }), refused(/많이/));
    await assert.rejects(ranch.sell(A.token, { ...req(A), material: 'oak_log', amount: 1, expectedPrice: price }), refused('invalid_request'));
    await ranch.sell(A.token, { ...req(A), material: 'fresh_milk', amount: 5, expectedPrice: price });
    const { gold, lifeMaterials } = (await profile(A)).profile;
    assert.deepEqual([gold, lifeMaterials], [10_000 + 5 * price, { oak_log: 2 }]);
  });

  it('tells the owner of a sick animal once, and leaves news when it starves', async () => {
    const id = await buy(A, 'cow');
    const full = animal(id).fullUntil;
    now = full + 3 * MIN + SEC;
    ranch.tick();
    now += 3 * SEC;
    ranch.tick();
    assert.equal(told.filter((t) => t.m.type === 'ranch_alert' && t.m.kind === 'sick').length, 1);
    now = full + RANCH_DEATH_MS + 2 * SEC;
    await ranch.settle();
    assert.equal((await server.db.select().from(ranchAnimals)).length, 0);
    assert.ok(told.some((t) => t.to === A.id && t.m.type === 'ranch_alert' && t.m.kind === 'dead'));
    const [news] = (await ranch.keeper(A.id)).news;
    assert.deepEqual([news.kind, news.at], ['death', full + RANCH_DEATH_MS]);
  });

  it('works out the same ranch after a restart, and notices what another server wrote', async () => {
    const id = await buy(A);
    await feed(A, 'veggies');
    now += 4 * MIN;
    const { anchor: _a, ...mine } = animal(id);
    const other = open();
    await other.load();
    assert.deepEqual(world(other).animals, [mine]);
    assert.deepEqual(world(other).food, world().food);
    const second = await buy(A, 'cow', other);
    at(A, RANCH_AREA.keeper);
    await ranch.release(A.token, { ...req(A), animalId: id });
    assert.deepEqual(world().animals.map((a) => a.id), [second]);
  });

  it('gathers only my animals, only inside the fence, and changes nothing about them', async () => {
    const mine = [await buy(A), await buy(A, 'sheep')];
    const theirs = await buy(B, 'cow');
    await ranch.settle();
    const before = world().animals.map(({ anchor: _a, ...a }) => a);
    at(A, RANCH_AREA.keeper);
    ranch.onMessage(A, { type: 'ranch_gather' });
    assert.ok(told.some((t) => t.m.type === 'ranch_refused' && t.m.what === 'gather'));
    at(A, { x: 2, z: 0 });
    sent = [];
    ranch.onMessage(A, { type: 'ranch_gather' });
    const [moved] = sent;
    assert.ok(moved?.type === 'ranch_anchor' && moved.gathered);
    assert.deepEqual(Object.keys(moved.anchors).sort(), [...mine].sort());
    for (const p of mine.map((id) => ranchWhere(RANCH_AREA, animal(id), now))) assert.ok(Math.hypot(p.x - 2, p.z) < 5);
    assert.ok(!(theirs in moved.anchors));
    assert.deepEqual(world().animals.map(({ anchor: _a, ...a }) => a), before);
    ranch.onMessage(A, { type: 'ranch_gather' });
    assert.equal(sent.length, 1, 'not again right away');
  });

  it('brings an animal that is being cared for as soon as the care is done', async () => {
    const id = await buy(A);
    await until(B, id, (a) => ranchBubble(a, now) !== null);
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    at(A, { x: 20, z: 0 });
    sent = [];
    ranch.onMessage(A, { type: 'ranch_gather' });
    assert.equal(sent.length, 0);
    now += RANCH_CARE_MS;
    ranch.tick();
    assert.ok(Math.hypot(ranchWhere(RANCH_AREA, animal(id), now).x - 20) > 1, 'still in good hands');
    await ranch.care(B.token, { ...req(B), animalId: id });
    now += 300;
    ranch.tick();
    assert.ok(Math.hypot(ranchWhere(RANCH_AREA, animal(id), now).x - 20) < 5);
  });

  it('stands still while the operator has paused it', async () => {
    const id = await buy(A);
    const left = animal(id).fullUntil - now;
    await setRanchPaused(server.db, pauseRanch, now);
    now += 90 * MIN;
    await ranch.settle();
    await assert.rejects(buy(A), refused(/점검/));
    assert.equal(animal(id).fullUntil - world().pausedAt!, left);
    await setRanchPaused(server.db, resumeRanch, now);
    await ranch.settle();
    assert.equal(animal(id).fullUntil - now, left);
  });

  it('takes the animals of deleted and blocked characters off the ranch', async () => {
    await buy(A);
    const kept = await buy(B);
    const gone = await call('/api/character/delete', { characterId: A.id, nickname: A.name }, A.cookie);
    assert.equal(gone.status, 200, JSON.stringify(gone.body));
    await ranch.settle();
    assert.deepEqual(world().animals.map((a) => a.id), [kept]);
    await setBlocked(server.db, B.name, true);
    await ranch.reload();
    assert.deepEqual(world().animals, []);
  });

  it('has a row in the feed, produce and price tables for every animal', () => {
    for (const id of RANCH_SPECIES_IDS) assert.ok(RANCH_AREA.troughs[RANCH_SPECIES[id].feed]);
  });

  it('sends the ranch to whoever enters, on every channel, and refuses work from outside it', async () => {
    const outside = await call('/api/ranch/buy', { ...req(A), species: 'rabbit', name: '콩이', expectedPrice: 50 }, A.cookie);
    assert.equal(outside.body.error, 'ranch_refused');
    const join = async (p: Player, channel: number) => {
      const ws = new WebSocket(`ws://127.0.0.1:${server.port}/plaza?play=${p.playId}&room=0&channel=${channel}&mode=field25d&field=plaza_day`, {
        headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: p.cookie, 'x-moratorium-client-ip': `10.1.1.${++ip}` },
      });
      const got: any[] = [];
      ws.on('message', (d) => got.push(JSON.parse(String(d))));
      await new Promise((r) => ws.once('open', r));
      const wait = async (type: string) => {
        for (let i = 0; i < 150 && !got.some((m) => m.type === type); i++) await new Promise((r) => setTimeout(r, 20));
        return got.find((m) => m.type === type);
      };
      await wait('welcome');
      ws.send(JSON.stringify({ type: 'field_enter', fieldId: 'solaris_ranch', mapVersion: FIELD_MAPS.solaris_ranch.version }));
      return { ws, got, wait };
    };
    const a = await join(A, 1);
    const b = await join(B, 2);
    try {
      assert.ok(await a.wait('ranch_state'), JSON.stringify(a.got.map((m) => m.type)));
      assert.ok(await b.wait('ranch_state'));
      const joined = await a.wait('player_join');
      assert.equal(joined?.player.nickname, B.name, 'channels meet on the ranch');
      b.ws.send(JSON.stringify({ type: 'ranch_gather' }));
      assert.equal((await b.wait('ranch_refused')).what, 'gather');
      const keeper = await call('/api/ranch/keeper', undefined, A.cookie);
      assert.deepEqual(keeper.body, { retired: 0, records: [], news: [] });
    } finally {
      a.ws.terminate();
      b.ws.terminate();
    }
  });

  it('leaves the next helper alone when a finished request is sent again', async () => {
    const id = await buy(A);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(A, id);
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'care' });
    now += RANCH_CARE_MS;
    const again = { ...req(A), animalId: id };
    const first = await ranch.care(A.token, again);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    now += RANCH_CARE_MS;
    assert.deepEqual(await ranch.care(A.token, again), first);
    await ranch.care(B.token, { ...req(B), animalId: id });
  });

  it('keeps an animal for the one who is just finishing, and frees it when they stop', async () => {
    const id = await buy(A);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(A, id);
    standBy(B, id);
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'care' });
    now += RANCH_CARE_MS + 300;
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    assert.ok(told.some((t) => t.to === B.id && t.m.type === 'ranch_refused'));
    await ranch.care(A.token, { ...req(A), animalId: id });
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(A, id);
    standBy(B, id);
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'care' });
    ranch.onMessage(A, { type: 'ranch_hold', animalId: null });
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    now += RANCH_CARE_MS;
    await ranch.care(B.token, { ...req(B), animalId: id });
  });

  it('counts poured portions on after a restart', async () => {
    await buy(A);
    const first = await feed(A, 'veggies');
    assert.ok(first.added);
    let poured = first.added;
    let exp = first.gain.exp ?? 0;
    for (let i = 0; i < 5; i++) {
      now += 4 * MIN;
      ranch = open();
      await ranch.load();
      const r = await feed(A, 'veggies');
      poured += r.added!;
      exp += r.gain.exp ?? 0;
    }
    assert.ok(poured > RANCH_SACK_PORTIONS);
    assert.equal(exp, Math.floor(poured / RANCH_SACK_PORTIONS) * RANCH_FEED_EXP);
  });

  it('takes over the operator stopping the ranch and a blocked player by itself', async () => {
    await buy(A);
    const kept = await buy(B);
    const soon = async (done: () => boolean) => {
      now += 16 * SEC;
      ranch.tick();
      for (let i = 0; i < 100 && !done(); i++) await new Promise((r) => setTimeout(r, 10));
      assert.ok(done());
    };
    await setRanchPaused(server.db, pauseRanch, now);
    await soon(() => world().pausedAt !== null);
    await setRanchPaused(server.db, resumeRanch, now);
    await soon(() => world().pausedAt === null);
    await setBlocked(server.db, A.name, true, 20);
    // Blocking works with the real clock, this ranch with its own.
    await soon(() => world().animals.every((a) => a.id === kept));
  });

  it('tells an owner who was away about a sick animal when they are back', async () => {
    const id = await buy(A, 'cow');
    away.add(A.id);
    now = animal(id).fullUntil + 3 * MIN + SEC;
    ranch.tick();
    away.clear();
    now += 60 * SEC;
    ranch.tick();
    const alert = told.map((t) => t.m).find((m) => m.type === 'ranch_alert');
    assert.ok(alert?.type === 'ranch_alert' && alert.kind === 'sick' && alert.leftSec === 59, JSON.stringify(alert));
  });

  it('thanks only neighbours who helped, and says whether it arrived', async () => {
    const id = await buy(A);
    const answer = async (to: string) => {
      told = [];
      ranch.onMessage(A, { type: 'ranch_thank', to });
      for (let i = 0; i < 100 && !told.some((t) => t.m.type === 'ranch_thank_result'); i++) await new Promise((r) => setTimeout(r, 10));
      const m = told.map((t) => t.m).find((x) => x.type === 'ranch_thank_result');
      return m?.type === 'ranch_thank_result' && m.ok;
    };
    at(A, RANCH_AREA.keeper);
    assert.equal(await answer(B.id), false);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    await work(B, id, 'care');
    assert.equal(await answer(B.id), true);
    assert.ok(told.some((t) => t.to === B.id && t.m.type === 'ranch_thanked'));
    away.add(B.id);
    assert.equal(await answer(B.id), false);
  });

  it('makes cheese or butter from one start at the dairy bench, by how long it was stirred', async () => {
    await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{lifeMaterials}', '{"fresh_milk": 2}') where id = ${A.id}`);
    const cheese = RANCH_CRAFT_RECIPES.artisan_cheese;
    const butter = RANCH_CRAFT_RECIPES.golden_butter;
    const craft = (output: 'artisan_cheese' | 'golden_butter', stirs?: number, r = req(A)) => ranch.craft(A.token, { ...r, output, stirs });
    at(A, RANCH_AREA.keeper);
    ranch.onMessage(A, { type: 'ranch_craft_start' });
    assert.ok(told.some((t) => t.to === A.id && t.m.type === 'ranch_refused' && t.m.what === 'craft'), 'only at the bench');
    at(A, RANCH_AREA.dairy);
    await assert.rejects(craft('artisan_cheese'), refused(/처음부터/), 'nothing was started');
    // No output: one start becomes whatever is handed in.
    ranch.onMessage(A, { type: 'ranch_craft_start' });
    now += cheese.minCraftMs * 0.5;
    await assert.rejects(craft('artisan_cheese', cheese.minStirs), refused(/[0-9]+초 남았어요/), 'tells how long is left');
    now += cheese.minCraftMs * 0.3;
    await assert.rejects(craft('artisan_cheese', cheese.minStirs - 1), refused(new RegExp(`${cheese.minStirs}번`)), 'too few stirs');
    await assert.rejects(craft('golden_butter', butter.minStirs), refused(/초 남았어요/), 'butter takes longer from the same start');
    const stir = (n: number) => { for (let i = 0; i < n; i++) ranch.onMessage(A, { type: 'ranch_stir' }); };
    await assert.rejects(craft('artisan_cheese', 100), refused(new RegExp(`${cheese.minStirs}번`)), 'counts actual inputs only');
    stir(cheese.minStirs);
    const once = req(A);
    const made = await craft('artisan_cheese', cheese.minStirs, once);
    assert.deepEqual(made.gain, { exp: cheese.exp, materials: { fresh_milk: -1, artisan_cheese: 1 } });
    assert.deepEqual(await craft('artisan_cheese', cheese.minStirs, once), made, 'a repeated request answers the same');
    const me = (await profile(A)).profile;
    assert.deepEqual(me.lifeMaterials, { fresh_milk: 1, artisan_cheese: 1 });
    assert.equal(me.lifeLicenses?.ranching?.exp, cheese.exp);
    await assert.rejects(craft('artisan_cheese'), refused(/처음부터/), 'one start, one cheese');
    at(A, RANCH_AREA.keeper);
    await ranch.sell(A.token, { ...req(A), material: 'artisan_cheese', amount: 1, expectedPrice: cheese.price });
    assert.equal((await profile(A)).profile.gold, 10_000 + cheese.price);
    // A page from before still sends what it makes; it is ignored. Stirred on, the same start becomes butter.
    at(A, RANCH_AREA.dairy);
    ranch.onMessage(A, { type: 'ranch_craft_start', output: 'artisan_cheese' });
    now += butter.minCraftMs * 0.76;
    stir(butter.minStirs);
    const gold = await craft('golden_butter', butter.minStirs);
    assert.deepEqual(gold.gain, { exp: butter.exp, materials: { fresh_milk: -1, golden_butter: 1 } });
    // No milk left after the last bottle.
    ranch.onMessage(A, { type: 'ranch_craft_start' });
    now += butter.minCraftMs;
    stir(butter.minStirs);
    await assert.rejects(craft('golden_butter'), refused(/부족/));
  });

  it('lets a hungry animal that somebody is petting eat where it stands when food comes', async () => {
    const id = await buy(A);
    // Hungry, with nothing in the trough yet.
    now = animal(id).fullUntil + SEC;
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'pet' });
    const anchor = sent.filter((m) => m.type === 'ranch_anchor').at(-1);
    assert.ok(anchor?.type === 'ranch_anchor');
    const held = anchor.anchors[id];
    await feed(A, RANCH_SPECIES.rabbit.feed);
    const fed = animal(id);
    assert.ok(fed.fullUntil > now && fed.grownAt === now, 'it ate at once');
    assert.deepEqual(fed.anchor, held, 'and stays in the hands that hold it');
    ranch.onMessage(B, { type: 'ranch_hold', animalId: null });
  });

  it('takes a wished pat that was rubbed through quickly', async () => {
    // An animal whose first wish is a pat.
    let id = randomUUID();
    while (ranchRoll(id, 'wish', 0) < 0.5) id = randomUUID();
    at(A, RANCH_AREA.keeper);
    await ranch.buy(A.token, { ...req(A), species: 'rabbit', name: '콩이', expectedPrice: RANCH_SPECIES.rabbit.price }, id);
    await until(A, id, (a) => ranchBubble(a, now)?.kind === 'pet');
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'care' });
    now += 100;
    await assert.rejects(ranch.care(B.token, { ...req(B), animalId: id }), refused(/조금만/));
    now += 250;
    const done = await ranch.care(B.token, { ...req(B), animalId: id });
    assert.equal(done.gain.exp, 2);
  });

  it('lets a pat for its own sake give way to a wish, and lets go of the animal at once', async () => {
    const id = await buy(A);
    await until(A, id, (a) => ranchBubble(a, now) !== null);
    standBy(A, id);
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'pet' });
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'pet' });
    assert.ok(told.some((t) => t.to === A.id && t.m.type === 'ranch_refused'), 'one pat at a time');
    told = [];
    sent = [];
    ranch.onMessage(A, { type: 'ranch_hold', animalId: id, act: 'care' });
    assert.ok(!told.some((t) => t.to === A.id && t.m.type === 'ranch_refused'), 'the wish comes first');
    assert.ok(sent.some((m) => m.type === 'ranch_hold' && m.hold.by === A.id && m.hold.act === 'care'));
    now += RANCH_CARE_MS;
    await ranch.care(A.token, { ...req(A), animalId: id });
    const freed = sent.filter((m) => m.type === 'ranch_anchor').at(-1);
    assert.ok(freed?.type === 'ranch_anchor' && freed.anchors[id].until === freed.anchors[id].at, 'walks on right away');
    assert.ok(sent.some((m) => m.type === 'ranch_hold' && m.hold.by === A.id && m.hold.until <= now), 'everybody hears it is over');
    // A plain pat that is given up lets go too.
    sent = [];
    standBy(B, id);
    ranch.onMessage(B, { type: 'ranch_hold', animalId: id, act: 'pet' });
    ranch.onMessage(B, { type: 'ranch_hold', animalId: null });
    assert.ok(sent.some((m) => m.type === 'ranch_anchor' && m.anchors[id].until === m.anchors[id].at));
  });

  it('feeds an animal that was called away when it gets to its trough', async () => {
    const id = await buy(A, 'chicken');
    const hungry = animal(id).fullUntil;
    now = hungry - 2 * SEC;
    at(A, { x: 24, z: 18 });
    ranch.onMessage(A, { type: 'ranch_gather' });
    now = hungry + SEC;
    sent = [];
    const r = await feed(A, 'veggies');
    assert.ok(r.added);
    const change = sent.find((m) => m.type === 'ranch_change');
    const fed = change?.type === 'ranch_change' ? change.animals.find((a) => a.id === id) : undefined;
    assert.ok(fed?.anchor && fed.anchor.at === fed.anchor.until && fed.anchor.at === now, 'starts from where it was called to');
    assert.ok(fed.grownAt > now, 'eats once it arrives');
    const [row] = await server.db.select().from(ranchAnimals);
    assert.equal(row.grownAt.getTime(), fed.grownAt);
  });

  it('keeps one row for the world', async () => {
    await buy(A);
    assert.equal((await server.db.select().from(ranchWorld)).length, 1);
    assert.equal((await server.db.select().from(ranchKeepers)).length, 0);
  });
});
