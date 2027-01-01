import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { and, eq, sql } from 'drizzle-orm';
import { readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import {
  RAID_PHASES, RAID_STAGES, raidCentre, raidPx, decodeRaidResult, plateDish, foodChange, BLOCKED_MAX, BOOKMARKS_MAX, CLASS_REMAKE_VERSION, STARTER_CLASSES, createStarterProfile, DUNGEON_ZONES, FARM_TOTAL_WORLD_PLOTS, FARM_TILES_PER_PLOT, FARM_TILL_HITS_REQUIRED, FARM_TILE_GRADES, FARM_WATER_CAN_CAPACITY, EQUIP_SLOTS, FIELD_MAPS, FIELD_RUN_SPEED_MULT, findFieldPath, INBOX_MAX, SEASON_0_MAX_LEVEL, buyPaper, createEmptyGear, assignDailies, createQuestState, decodeKillSummaries, decodePositions, encodePositions, decodeOwedKills, decodeWorld, killSummariesCount, killSummaryCount, encodeAct, getClassSkills, getUltimateSkill, mailQuote, parcels, rollEquipmentDropForZone, type CharacterProfile, type PartyAct,
} from '@moratorium/shared';
import { issueInvites, listAccounts, resetRecovery, setBlocked } from '../src/private/admin.js';
import { loadConfig, MAX_PLAYERS } from '../src/private/config.js';
import { ensureFarmPlotsInitialized, forgetOldFarmActions, sweepFarm } from '../src/private/farm.js';
import { accounts, characterArt, characters, farmActions, farmPlots, farmTiles, gmActions, innRentals, invites, letters, notices, raidRecords, reports, sessions } from '../src/private/db/schema.js';
import { listGmActions, listGms, setGm } from '../src/private/gm.js';
import { listReports } from '../src/private/reports.js';
import { parseProfile } from '../src/private/profileSchema.js';
import { startServer } from '../src/private/server.js';
import { startPostgres } from './postgres.js';

const ORIGIN = 'https://game.test';
const SECRET = 'test-proxy-secret-0123456789-abcdef';
const look = { hairStyle: 'long_straight', cosmetics: { top: 'celestial_mantle' }, outfit: 'celestial_mantle' };

let pg: Awaited<ReturnType<typeof startPostgres>>;
let server: Awaited<ReturnType<typeof startServer>>;
let ipCounter = 0;

const env = () => ({ NODE_ENV: 'production', PORT: '0', DATABASE_URL: pg.url, PUBLIC_ORIGIN: ORIGIN, PROXY_SECRET: SECRET });

interface Reply { status: number; body: any; cookie?: string; setCookie: string }
async function call(path: string, opts: { body?: unknown; cookie?: string; headers?: Record<string, string>; ip?: string } = {}): Promise<Reply> {
  const r = await fetch(`http://127.0.0.1:${server.port}${path}`, {
    method: opts.body === undefined ? 'GET' : 'POST',
    headers: {
      'x-moratorium-proxy': SECRET, origin: ORIGIN, 'content-type': 'application/json',
      'x-moratorium-client-ip': opts.ip ?? `10.0.0.${++ipCounter}`, ...(opts.cookie ? { cookie: opts.cookie } : {}), ...opts.headers,
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const setCookie = r.headers.get('set-cookie') ?? '';
  return { status: r.status, body: await r.json(), setCookie, cookie: setCookie.split(';')[0] };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** For answers that wait on the database, which takes longer on a busy machine. */
async function until(done: () => boolean, ms = 3000) {
  for (const end = Date.now() + ms; !done() && Date.now() < end; ) await wait(20);
}
/** Every socket a test opened; closed after it, so a failed assertion never leaves players behind for the next test. */
const sockets = new Set<WebSocket>();
afterEach(async () => {
  const open = [...sockets].filter((ws) => ws.readyState !== WebSocket.CLOSED);
  sockets.clear();
  if (!open.length) return;
  await Promise.race([
    Promise.all(open.map((ws) => new Promise<void>((resolve) => {
      ws.once('close', () => resolve());
      ws.terminate();
    }))),
    wait(1000),
  ]);
  // The server lets go of them once it has seen them close.
  await wait(30);
});

async function connect(cookie: string, playId: string, headers: Record<string, string> = {}, room = 0, channel = 1, query = '') {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/plaza?play=${playId}&room=${room}&channel=${channel}${query}&raids=1`, {
    headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie, 'x-moratorium-client-ip': `10.1.0.${++ipCounter}`, ...headers },
  });
  sockets.add(ws);
  const messages: any[] = [];
  const state = {
    ws, messages, status: 101, closeCode: 0, of: (type: string) => messages.filter((m) => m.type === type),
    tell: (msg: object) => ws.send(JSON.stringify(msg)),
  };
  ws.on('message', (d) => messages.push(JSON.parse(String(d))));
  ws.on('close', (code) => (state.closeCode = code));
  ws.on('error', () => {});
  await new Promise<void>((resolve) => {
    ws.once('unexpected-response', (_q, res) => { state.status = res.statusCode ?? 0; res.resume(); resolve(); });
    ws.once('open', () => resolve());
  });
  await wait(80);
  return state;
}

async function newPlayer(nickname: string, classId = 'knight') {
  const [code] = await issueInvites(server.db, 1);
  const signup = await call('/api/auth/signup', { body: { code } });
  assert.equal(signup.status, 201);
  const cookie = signup.cookie!;
  const made = await call('/api/character', { cookie, body: { nickname, classId, bio: 'hi', appearance: look } });
  assert.equal(made.status, 201);
  sampleProfile = made.body.character.profile;
  return { cookie, recoveryCode: signup.body.recoveryCode as string, character: made.body.character, signup };
}
let sampleProfile: CharacterProfile;
const play = async (cookie: string) => (await call('/api/play/start', { cookie, body: {} })).body.playId as string;

async function reset() {
  // A lookup the last test left running can lock the same tables the other way round. Postgres then cancels one of the two.
  for (let attempt = 0; ; attempt++) {
    try {
      await server.db.execute(sql`truncate accounts, invites, sessions, characters, letters, world_state, inn_rentals cascade`);
      return;
    } catch (err) {
      if (attempt >= 3 || (err as { cause?: { code?: string } }).cause?.code !== '40P01') throw err;
    }
  }
}

before(async () => {
  pg = await startPostgres();
  server = await startServer(loadConfig(env()));
});
after(async () => {
  await server?.stop();
  await pg?.stop();
});

describe('settings', () => {
  it('refuses unsafe production settings without printing values', () => {
    assert.throws(() => loadConfig({ ...env(), PROXY_SECRET: undefined }), /PROXY_SECRET/);
    assert.throws(() => loadConfig({ ...env(), PUBLIC_ORIGIN: 'http://game.test' }), /PUBLIC_ORIGIN/);
    assert.throws(() => loadConfig({ ...env(), PROXY_SECRET: 'short-secret' }), (e: Error) => !e.message.includes('short-secret'));
  });
});

describe('accounts', () => {
  before(reset);

  it('creates an account, hides secrets and starts the character from server values', async () => {
    const p = await newPlayer('세라핀');
    assert.match(p.signup.setCookie, /^__Host-mora_session=.+; Path=\/; .*HttpOnly; SameSite=Lax; Secure$/);
    assert.match(p.recoveryCode, /^SOL(-[A-Z2-9]{4}){7}$/);
    assert.equal(p.character.profile.gold, 180);
    assert.notEqual(p.character.profile.appearance.outfit, 'celestial_mantle');
    assert.notEqual(p.character.profile.appearance.cosmetics.top, 'celestial_mantle');
    const dump = JSON.stringify([await server.db.select().from(accounts), await server.db.select().from(sessions), await server.db.select().from(invites)]);
    assert.ok(!dump.includes(p.recoveryCode) && !dump.includes(p.cookie.split('=')[1]));
    const [row] = await server.db.select().from(characters);
    for (const key of ['id', 'nickname', 'letters', 'recoveryCode']) assert.ok(!(key in row.profile), key);
    assert.equal((await call('/api/me', { cookie: p.cookie })).body.character.profile.nickname, '세라핀');
  });

  it('lets only one of several simultaneous signups use an invite', async () => {
    const [code] = await issueInvites(server.db, 1);
    const results = await Promise.all(Array.from({ length: 6 }, () => call('/api/auth/signup', { body: { code } })));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 403, 403, 403, 403, 403]);
    assert.equal((await server.db.select().from(accounts)).length, 2);
  });

  it('rejects expired invites and accepts loosely typed ones', async () => {
    const [code] = await issueInvites(server.db, 1);
    await server.db.update(invites).set({ expiresAt: new Date(0) }).where(sql`used_by is null`);
    assert.equal((await call('/api/auth/signup', { body: { code } })).status, 403);
    const [other] = await issueInvites(server.db, 1);
    assert.equal((await call('/api/auth/signup', { body: { code: ` ${other.toLowerCase().replaceAll('-', ' ')} ` } })).status, 201);
  });

  it('never exceeds the player limit under simultaneous signups', async () => {
    const taken = (await server.db.select().from(accounts)).length;
    const codes = await issueInvites(server.db, MAX_PLAYERS);
    const results = await Promise.all(codes.map((code) => call('/api/auth/signup', { body: { code } })));
    const free = MAX_PLAYERS - taken;
    assert.ok(taken > 0 && free > 0);
    assert.deepEqual(results.map((r) => r.status).sort(), [...Array(free).fill(201), ...Array(taken).fill(409)]);
    assert.equal((await server.db.select().from(accounts)).length, MAX_PLAYERS);
    // A code turned away by a full server still works once there is room.
    const refused = codes[results.findIndex((r) => r.status === 409)];
    await server.db.update(accounts).set({ status: 'blocked' }).where(sql`id = (select id from accounts limit 1)`);
    assert.equal((await call('/api/auth/signup', { body: { code: refused } })).status, 201);
  });
});

describe('characters and recovery', () => {
  before(reset);

  it('keeps nicknames unique ignoring case and spaces', async () => {
    await newPlayer('Luna Star');
    const [code] = await issueInvites(server.db, 1);
    const cookie = (await call('/api/auth/signup', { body: { code } })).cookie!;
    const create = (nickname: string, classId = 'mage') => call('/api/character', { cookie, body: { nickname, classId, appearance: {} } });
    assert.equal((await create('lunastar')).body.error, 'nickname_taken');
    for (const bad of ['a', ' ', '가나다라마바사아자차카타파', 'a\u200bb', '\u3164\u3164', '<b>x</b>']) assert.equal((await create(bad)).body.error, 'invalid_nickname', bad);
    assert.equal((await create('다른이름', 'god')).status, 400);
    assert.equal((await create('다른이름')).status, 201);
    assert.equal((await create('또다른이름')).body.error, 'character_exists');
  });

  it('recovery reuses the same code and keeps existing sessions across devices', async () => {
    const p = await newPlayer('복구');
    const socket = await connect(p.cookie, await play(p.cookie));
    const back = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    assert.equal(back.status, 200);
    assert.equal(back.body.ok, true);
    assert.equal('recoveryCode' in back.body, false);
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 200);
    assert.equal((await call('/api/me', { cookie: back.cookie })).body.character.profile.nickname, '복구');
    assert.equal((await call('/api/auth/recover', { body: { code: p.recoveryCode } })).status, 200);

    await play(back.cookie);
    await wait(80);
    assert.equal(socket.closeCode, 4001);

    const reissued = await resetRecovery(server.db, '복구');
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 401);
    assert.equal((await call('/api/me', { cookie: back.cookie })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: p.recoveryCode } })).status, 403);
    assert.equal((await call('/api/auth/recover', { body: { code: reissued } })).status, 200);
  });

  it('a signed-in player can replace a lost recovery code and sign out other devices', async () => {
    const p = await newPlayer('새코드');
    const other = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    const { recoveryCode } = (await call('/api/auth/recovery-code', { cookie: p.cookie, body: {} })).body;
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 200);
    assert.equal((await call('/api/me', { cookie: other.cookie })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: p.recoveryCode } })).status, 403);
    assert.equal((await call('/api/auth/recover', { body: { code: recoveryCode } })).status, 200);
  });

  it('logout, expiry and blocking end access', async () => {
    const p = await newPlayer('로그아웃');
    assert.equal((await call('/api/auth/logout', { cookie: p.cookie, body: {} })).status, 200);
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 401);
    const back = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    await server.db.update(sessions).set({ expiresAt: new Date(0) });
    assert.equal((await call('/api/me', { cookie: back.cookie })).status, 401);
    const again = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    await setBlocked(server.db, '로그아웃', true, 5);
    assert.equal((await call('/api/me', { cookie: again.cookie })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: p.recoveryCode } })).status, 403);
  });
});

describe('character deletion', () => {
  before(() => restart({ matchMs: 100 }));
  beforeEach(reset);
  after(() => restart({}));
  const remove = (cookie: string, characterId: string, nickname: string) => call('/api/character/delete', { cookie, body: { characterId, nickname } });
  const make = (cookie: string, nickname: string) => call('/api/character', { cookie, body: { nickname, classId: 'mage', appearance: {} } });

  it('needs the right name, signs the other tab out and frees the account and the name', async () => {
    const p = await newPlayer('지울이');
    const other = await newPlayer('남는이');
    const { id } = p.character.profile;
    const socket = await connect(p.cookie, await play(p.cookie));
    assert.equal((await call('/api/character/delete', { body: { characterId: id, nickname: '지울이' } })).status, 401);
    assert.equal((await remove(p.cookie, id, '지울')).body.error, 'wrong_nickname');
    assert.equal((await remove(other.cookie, id, '지울이')).body.error, 'no_character');
    assert.equal((await call('/api/me', { cookie: p.cookie })).body.character.profile.id, id);

    assert.equal((await remove(p.cookie, id, ' 지울이 ')).status, 200);
    await until(() => socket.closeCode !== 0);
    assert.equal(socket.closeCode, 4003);
    assert.equal((await call('/api/me', { cookie: p.cookie })).body.character, null, 'still signed in, without a character');
    assert.equal((await call('/api/play/start', { cookie: p.cookie, body: {} })).body.error, 'no_character');

    const again = await make(p.cookie, '지울이');
    assert.equal(again.status, 201);
    const fresh = again.body.character.profile;
    assert.ok(fresh.id !== id && fresh.level === 1);
    // A late repeat of the first request must not touch the new character.
    assert.equal((await remove(p.cookie, id, '지울이')).body.error, 'no_character');
    assert.equal((await call('/api/me', { cookie: p.cookie })).body.character.profile.id, fresh.id);
    const joined = await connect(p.cookie, await play(p.cookie));
    assert.equal(joined.of('welcome').length, 1);
    assert.ok(Math.abs(joined.of('welcome')[0].serverTime - Date.now()) < 60_000, 'the clock everyone shares the hour of the day by');
    await setBlocked(server.db, id, true, 5);
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 401, 'a reported character still leads to its account');
  });

  it('gives back farm plots, the inn room, pictures and the place in the ranking', async () => {
    await ensureFarmPlotsInitialized(server.db);
    const p = await newPlayer('부자');
    const other = await newPlayer('이웃');
    const { id } = p.character.profile;
    const now = new Date();
    await server.db.update(farmPlots).set({ ownerId: id, purchasedAt: now, lastOwnerActionAt: now }).where(eq(farmPlots.plotIndex, 3));
    await server.db.update(farmTiles).set({ tilled: true, grade: 2, cropId: 'sun_wheat', plantedAt: now }).where(eq(farmTiles.plotIndex, 3));
    await server.db.insert(characterArt).values({ characterId: id, kind: 'portrait', image: 'AAAA' });
    const playId = await play(p.cookie);
    assert.equal((await call('/api/raid/clear', { cookie: p.cookie, body: { playId, bossId: 'rubric', seconds: 300 } })).body.entries.length, 1);
    const renter = await connect(p.cookie, playId);
    const guest = await connect(other.cookie, await play(other.cookie));
    renter.tell({ type: 'inn_rent', room: 2, hours: 1 });
    await until(() => renter.of('place').length > 0);
    guest.tell({ type: 'inn_enter', room: 2 });
    await until(() => guest.of('place').length > 0);

    assert.equal((await remove(p.cookie, id, '부자')).status, 200);
    await until(() => guest.of('place').length > 1);
    assert.equal(guest.of('place').at(-1).room ?? null, null, 'the guest is back outside');
    const [plot] = await server.db.select().from(farmPlots).where(eq(farmPlots.plotIndex, 3));
    assert.deepEqual([plot.ownerId, plot.lastOwnerActionAt], [null, null]);
    for (const t of await server.db.select().from(farmTiles).where(eq(farmTiles.plotIndex, 3))) assert.deepEqual([t.tilled, t.grade, t.cropId], [false, 0, null]);
    assert.equal((await server.db.select().from(characterArt)).length, 0);
    assert.equal((await call('/api/raid/rubric', { cookie: other.cookie })).body.entries.length, 0);
    const [rental] = await server.db.select().from(innRentals);
    assert.ok(rental.endsAt.getTime() <= Date.now());
    guest.tell({ type: 'inn_rent', room: 2, hours: 1 });
    await until(() => guest.of('place').length > 2);
    assert.equal(guest.of('place').at(-1).room.owner, '이웃');
  });

  it('keeps letters it sent, and refuses letters to it without taking the items', async () => {
    const p = await newPlayer('보낸이');
    const other = await newPlayer('받는이');
    const write = async (from: typeof p, to: string) => {
      const me = (await call('/api/me', { cookie: from.cookie })).body.character;
      return call('/api/mail/send', { cookie: from.cookie, body: { playId: await play(from.cookie), version: me.version, sendKey: crypto.randomUUID(), draft: { to, title: '안녕', body: '잘 지내', paper: 'plain', items: [] } } });
    };
    assert.equal((await write(p, '받는이')).status, 200);
    assert.equal((await remove(p.cookie, p.character.profile.id, '보낸이')).status, 200);
    const inbox = (await call('/api/mail', { cookie: other.cookie })).body.letters;
    assert.deepEqual(inbox.map((l: any) => [l.from, l.title]), [['보낸이', '안녕']]);
    const refused = await write(other, '보낸이');
    assert.deepEqual([refused.status, refused.body.error], [400, 'no_recipient']);
  });

  it('refuses a letter that was waiting while its recipient was deleted', async () => {
    const p = await newPlayer('곧삭제');
    const other = await newPlayer('발신');
    const { id } = p.character.profile;
    const playId = await play(other.cookie);
    let late!: Promise<Reply>;
    await server.db.transaction(async (tx) => {
      await tx.select().from(characters).where(eq(characters.id, id)).for('update');
      late = call('/api/mail/send', { cookie: other.cookie, body: { playId, version: 1, sendKey: crypto.randomUUID(), draft: { to: '곧삭제', title: '늦은', body: '편지', paper: 'plain', items: [] } } });
      await wait(200);
      const [{ accountId }] = await tx.select().from(characters).where(eq(characters.id, id));
      await tx.update(characters).set({ accountId: null, nicknameKey: null, formerAccountId: accountId, deletedAt: new Date() }).where(eq(characters.id, id));
    });
    assert.equal((await late).body.error, 'no_recipient');
    assert.equal((await server.db.select().from(letters)).length, 0);
  });

  it('does not block with the farm sweep writing its owner a warning', async () => {
    await ensureFarmPlotsInitialized(server.db);
    const p = await newPlayer('농장주');
    const { id } = p.character.profile;
    await server.db.update(farmPlots).set({ ownerId: id, purchasedAt: new Date(), lastOwnerActionAt: new Date() }).where(eq(farmPlots.plotIndex, 5));
    let late!: Promise<Reply>;
    await server.db.transaction(async (tx) => {
      await tx.update(farmPlots).set({ warn3SentAt: new Date() }).where(eq(farmPlots.plotIndex, 5));
      late = remove(p.cookie, id, '농장주');
      await wait(200);
      await tx.insert(letters).values({ senderId: id, recipientId: id, sendKey: crypto.randomUUID(), title: '경고', body: '', paper: 'plain', items: [] });
    });
    assert.equal((await late).status, 200);
    assert.equal((await server.db.select().from(farmPlots).where(eq(farmPlots.plotIndex, 5)))[0].ownerId, null);
  });

  it('leaves no inn room to a character deleted while it rented', async () => {
    const p = await newPlayer('투숙객');
    const { id } = p.character.profile;
    const renter = await connect(p.cookie, await play(p.cookie));
    let late!: Promise<Reply>;
    await server.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(720501)`);
      late = remove(p.cookie, id, '투숙객');
      await wait(150);
      renter.tell({ type: 'inn_rent', room: 1, hours: 1 });
      await wait(150);
    });
    assert.equal((await late).status, 200);
    await wait(150);
    assert.equal((await server.db.select().from(innRentals)).length, 0);
  });

  it('lets an account delete once an hour, also after a server restart', async () => {
    const p = await newPlayer('반복영');
    const first = p.character.profile.id;
    assert.equal((await remove(p.cookie, first, '틀린이름')).body.error, 'wrong_nickname', 'a refused try costs nothing');
    assert.equal((await remove(p.cookie, first, '반복영')).status, 200);
    const { id } = (await make(p.cookie, '반복일')).body.character.profile;
    const refused = await remove(p.cookie, id, '반복일');
    assert.deepEqual([refused.status, refused.body.error], [429, 'deleted_lately']);
    assert.match(refused.body.message, /60분 뒤/);
    assert.equal((await remove(p.cookie, first, '반복영')).body.error, 'no_character', 'a repeated first request still learns it worked');
    await restart({ matchMs: 100 });
    assert.equal((await remove(p.cookie, id, '반복일')).status, 429);

    const other = await newPlayer('다른이');
    assert.equal((await remove(other.cookie, other.character.profile.id, '다른이')).status, 200, 'others are not held up');
    await server.db.update(characters).set({ deletedAt: sql`now() - interval '61 minutes'` }).where(eq(characters.id, first));
    assert.equal((await remove(p.cookie, id, '반복일')).status, 200);
  });

  it('counts only one of two deletions asked for at once', async () => {
    const p = await newPlayer('동시에');
    const { id } = p.character.profile;
    const replies = await Promise.all([remove(p.cookie, id, '동시에'), remove(p.cookie, id, '동시에')]);
    assert.deepEqual(replies.map((r) => r.status).sort(), [200, 404]);
  });

  it('takes it out of its party, waiting room and place in the plaza, and stores no hunt for it', async () => {
    const [a, b, c] = [await online('사냥꾼'), await online('동료'), await online('방장')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1 });
    await until(() => a.of('party_start').length > 0 && b.of('party_start').length > 0);
    assert.equal((await remove(a.cookie, a.id, '사냥꾼')).status, 200);
    await until(() => b.of('party_member_left').length > 0);
    assert.deepEqual(b.of('party_member_left'), [{ type: 'party_member_left', id: a.id }]);

    b.tell({ type: 'party_leave' });
    c.tell({ type: 'room_create', zoneId: 'zone1_forest', request: 2 });
    await until(() => c.of('match_wait').length > 0);
    b.tell({ type: 'room_join', roomId: c.of('match_wait')[0].roomId, request: 3 });
    await until(() => b.of('match_wait').some((m) => m.request === 3));
    assert.equal((await remove(c.cookie, c.id, '방장')).status, 200);
    await until(() => b.of('match_wait').at(-1).host === b.id);
    assert.ok(b.of('player_leave').some((m) => m.id === c.id));
    await wait(150);
    const [row] = await server.db.select().from(characters).where(eq(characters.id, a.id));
    assert.equal(row.activeHunt, null);
    for (const cookie of [a.cookie, c.cookie]) assert.equal((await call('/api/me', { cookie })).body.character, null);
  });

  it('refuses what an old tab still sends, also once there is a new character', async () => {
    const p = await newPlayer('옛탭');
    const playId = await play(p.cookie);
    const { profile } = p.character;
    const save = () => call('/api/character/save', { cookie: p.cookie, body: { playId, version: 1, saveId: crypto.randomUUID(), profile: { ...profile, level: 9 } } });
    assert.equal((await remove(p.cookie, profile.id, '옛탭')).status, 200);
    assert.equal((await save()).body.error, 'no_character');
    assert.equal((await make(p.cookie, '옛탭')).status, 201);
    assert.equal((await save()).body.error, 'replaced');
    assert.equal((await call('/api/me', { cookie: p.cookie })).body.character.profile.level, 1);
  });
});

describe('manual dungeon', () => {
  before(async () => {
    await reset();
    await restart({ matchMs: 400, raidRejoinMs: 400 });
  });
  after(() => restart({}));
  const online = async (nickname: string, classId?: string) => {
    const p = await newPlayer(nickname, classId);
    const playId = await play(p.cookie);
    return { ...p, playId, id: p.character.profile.id as string, ...(await connect(p.cookie, playId)) };
  };
  const ACT = { type: 'raid_act', n: 1, p: [560, 427, 1, 0, 0, 100, 0, 0] };
  type Online = Awaited<ReturnType<typeof online>>;
  const loaded = (...list: Online[]) => list.forEach((p) => p.tell(ACT));
  const world = (p: Online) => p.of('raid_world').at(-1);
  const strike = (stage: number) => {
    const metres = RAID_STAGES[Math.min(3, stage)].start + 2;
    const { x, y } = raidPx(metres, raidCentre(metres));
    return [Math.round(x), Math.round(y), 1, 0, 0, 100, 0, 0];
  };
  const blows = (stage: number) => RAID_STAGES[stage].spawns.flatMap((_, i) => Array.from({ length: 8 }, () => [stage * 10 + i, 1e6]));
  let acts = 10;
  /** One blow is bounded, so the boss takes a few. */
  const fell = (p: Online) => {
    for (let i = 0; i < 6; i++) p.tell({ type: 'raid_act', n: ++acts, p: strike(3), h: blows(3) });
  };
  /** `a` strikes everything down on the way, `b` comes along. */
  async function rush(a: Online, b: Online, done: () => boolean) {
    for (let tries = 0; !done() && tries < 120; tries++) {
      const stage = world(a).w[1];
      const p = strike(stage + (world(a).w[2] === RAID_PHASES.indexOf('clear') ? 1 : 0));
      const n = ++acts;
      a.tell({ type: 'raid_act', n, p, h: blows(stage) });
      b.tell({ type: 'raid_act', n, p });
      await wait(80);
    }
    assert.ok(done());
  }
  const bossComes = (p: Online) => () => world(p).w[1] === 3 && world(p).w[2] === RAID_PHASES.indexOf('arrival');
  async function atTheBoss(a: Online, b: Online) {
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    await until(() => b.of('raid_start').length > 0);
    loaded(a, b);
    await until(() => world(a)?.w[0] === 1);
    await rush(a, b, bossComes(a));
    for (let i = 0; i < 80 && world(a).w[2] !== RAID_PHASES.indexOf('fight'); i++) {
      for (const p of [a, b]) p.tell({ type: 'raid_act', n: ++acts, p: strike(3) });
      await wait(80);
    }
    assert.equal(world(a).w[2], RAID_PHASES.indexOf('fight'));
  }

  it('keeps its rooms apart from the automatic dungeon and starts its own run', async () => {
    const [a, b, c] = [await online('길잡이'), await online('동행', 'healer'), await online('자동')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    c.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1 });
    await until(() => [a, b].every((p) => p.of('raid_start').length > 0) && c.of('party_start').length > 0);
    assert.equal(a.of('party_start').length, 0);
    assert.equal(c.of('party_start')[0].members.length, 0);
    const start = a.of('raid_start')[0];
    assert.equal(start.request, 1);
    assert.deepEqual(start.members.map((m: { id: string }) => m.id), [b.id]);
    assert.deepEqual(Object.keys(start.seats).sort(), [a.id, b.id].sort());
    assert.ok(c.of('player_leave').some((m) => m.id === a.id));

    await until(() => a.of('raid_world').length > 1);
    assert.equal(world(a).w[0], 0, 'it waits until both have loaded');
    loaded(a, b);
    await until(() => world(a).w[0] === 1);
    assert.equal(world(a).w[0], 1);
    assert.equal(a.of('raid_world').find((m) => m.a).e.length, 5);

    // nothing else of the game goes on meanwhile
    a.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 9 });
    await until(() => a.of('room_refused').length > 0);
    assert.equal(a.of('room_refused')[0].reason, 'hunting');
    const [row] = await server.db.select().from(characters).where(eq(characters.id, a.id));
    assert.equal(row.activeHunt, null);

    b.tell({ type: 'party_chat', text: '가자' });
    await until(() => a.of('party_chat').length > 0);
    assert.equal(a.of('party_chat')[0].text, '가자');

    a.tell({ type: 'raid_leave' });
    await until(() => b.of('raid_left').length > 0);
    assert.deepEqual(b.of('raid_left'), [{ type: 'raid_left', id: a.id }]);
    await until(() => world(b).w[4] === 1);
    assert.equal(world(b).w[4], 1);
  });

  it('lists made rooms only for the dungeon they are for, and lets the host start', async () => {
    const [host, guest] = [await online('방주인'), await online('손님')];
    guest.tell({ type: 'watch', list: 'raids' });
    host.tell({ type: 'room_create', zoneId: 'zone1_forest', request: 4, raid: true });
    await until(() => guest.of('raids').some((m) => m.rooms.length > 0));
    const [room] = guest.of('raids').at(-1).rooms;
    guest.tell({ type: 'watch', list: 'rooms' });
    await until(() => guest.of('rooms').length > 0);
    assert.deepEqual(guest.of('rooms').at(-1).rooms, []);
    guest.tell({ type: 'room_join', roomId: room.id, request: 5 });
    await until(() => host.of('match_wait').at(-1)?.members.length === 2);
    host.tell({ type: 'room_start' });
    await until(() => guest.of('raid_start').length > 0);
    assert.equal(guest.of('raid_start')[0].request, 5);
    // only the forest has a trail
    guest.tell({ type: 'raid_leave' });
    await wait(50);
    guest.tell({ type: 'room_create', zoneId: 'zone2_river', request: 6, raid: true });
    await wait(80);
    assert.ok(!guest.of('match_wait').some((m) => m.request === 6));
  });

  it('tells everyone the result when the last blow lands, and remembers who has the reward', async () => {
    const [a, b] = [await online('주력'), await online('보조')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    await until(() => b.of('raid_start').length > 0);
    loaded(a, b);
    await until(() => world(a)?.w[0] === 1);
    await rush(a, b, () => a.of('raid_result').length > 0);
    await until(() => b.of('raid_result').length > 0);
    for (const p of [a, b]) {
      assert.equal(p.of('raid_result').length, 1);
      const result = decodeRaidResult(p.of('raid_result')[0].result)!;
      assert.equal(result.mvp, a.of('raid_start')[0].seats[a.id]);
      assert.equal(result.size, 2);
    }
    const { runId } = a.of('raid_start')[0];
    const kept = await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 1, saveId: crypto.randomUUID(), profile: a.character.profile, hunts: [{ huntId: runId, n: 1 }] } });
    assert.equal(kept.status, 200, JSON.stringify(kept.body));
    for (const p of [a, b]) p.ws.terminate();
    const again = [await connect(a.cookie, a.playId), await connect(b.cookie, b.playId)];
    const back = again.map((c) => c.of('welcome')[0].raid);
    assert.deepEqual(back.map((r) => [r.runId, r.paid, Boolean(r.result)]), [[runId, true, true], [runId, false, true]]);
    // whoever left since still has their place on the result
    again[0].tell({ type: 'raid_leave' });
    await until(() => again[1].of('raid_left').length > 0);
    again[1].ws.terminate();
    const [{ raid }] = (await connect(b.cookie, b.playId)).of('welcome');
    assert.deepEqual(raid.members.map((m: { id: string }) => m.id), [a.id]);
  });

  it('gives the result to whoever leaves right after the last blow', async () => {
    const [a, b] = [await online('급한이'), await online('남은이')];
    await atTheBoss(a, b);
    fell(a);
    a.tell({ type: 'raid_leave' });
    await until(() => a.of('raid_result').length > 0 && b.of('raid_result').length > 0);
    assert.equal(decodeRaidResult(a.of('raid_result')[0].result)!.size, 2);
    const again = await connect(b.cookie, b.playId);
    assert.deepEqual(again.of('welcome')[0].raid.members.map((m: { id: string }) => m.id), [a.id]);
  });

  it('keeps the result for someone who was away when the boss fell', async () => {
    const [a, b] = [await online('싸운이'), await online('끊긴이')];
    await atTheBoss(a, b);
    b.ws.terminate();
    await wait(100);
    fell(a);
    await until(() => a.of('raid_result').length > 0);
    await wait(700); // longer than a place is kept during the run
    const { raid } = (await connect(b.cookie, b.playId)).of('welcome')[0];
    assert.equal(raid.paid, false);
    assert.equal(decodeRaidResult(raid.result)!.size, 2);
  });

  it('takes two apart who wait together when one blocks the other', async () => {
    const [a, b] = [await online('차단함'), await online('차단됨')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    await until(() => a.of('match_wait').at(-1)?.members.length === 2);
    const saved = await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 1, saveId: crypto.randomUUID(), profile: { ...a.character.profile, blockedIds: [b.id] } } });
    assert.equal(saved.status, 200);
    await until(() => [a, b].every((p) => p.of('raid_start').length > 0));
    for (const p of [a, b]) assert.deepEqual(p.of('raid_start')[0].members, []);

    for (const p of [a, b]) p.tell({ type: 'raid_leave' });
    await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 2, saveId: crypto.randomUUID(), profile: { ...a.character.profile, blockedIds: [] } } });
    a.tell({ type: 'watch', list: 'raids' });
    b.tell({ type: 'room_create', zoneId: 'zone1_forest', request: 2, raid: true });
    await until(() => a.of('raids').at(-1)?.rooms.length === 1);
    a.tell({ type: 'room_join', roomId: a.of('raids').at(-1).rooms[0].id, request: 2 });
    await until(() => b.of('match_wait').at(-1)?.members.length === 2);
    await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 3, saveId: crypto.randomUUID(), profile: { ...a.character.profile, blockedIds: [b.id] } } });
    await until(() => a.of('room_refused').length > 0);
    await until(() => b.of('match_wait').at(-1).members.length === 1);
    assert.equal(b.of('match_wait').at(-1).members.length, 1);
  });

  it('lets a page from before it out of the run', async () => {
    const a = await online('옛화면');
    a.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    await until(() => a.of('raid_start').length > 0);
    const old = await connect(a.cookie, a.playId, {}, 0, 1, '&raids=0');
    assert.equal(old.of('welcome')[0].raid, undefined);
    const fresh = await connect(a.cookie, a.playId);
    assert.equal(fresh.of('welcome')[0].raid, undefined);
  });

  it('keeps the place of a lost connection and tells everything again', async () => {
    const [a, b] = [await online('끊김'), await online('남음')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1, raid: true });
    await until(() => b.of('raid_start').length > 0);
    loaded(a, b);
    await until(() => world(b)?.w[0] === 1);
    a.ws.terminate();
    const seat = b.of('raid_start')[0].seats[a.id];
    const stateOf = () => world(b).p.find((row: number[]) => row[0] === seat)?.[7];
    await until(() => stateOf() === 3);
    assert.equal(stateOf(), 3);
    const again = await connect(a.cookie, a.playId);
    const [welcome] = again.of('welcome');
    assert.equal(welcome.raid.runId, b.of('raid_start')[0].runId);
    assert.equal(welcome.raid.seats[a.id], seat);
    await until(() => again.of('raid_world').length > 0);
    assert.equal(again.of('raid_world')[0].a, 1);
    assert.equal(again.of('raid_world')[0].e.length, 5);
    again.ws.terminate();
    await until(() => b.of('raid_left').length > 0);
    assert.equal(b.of('raid_left').length, 1, 'gone for longer than the place is kept');
    const later = await connect(a.cookie, a.playId);
    assert.equal(later.of('welcome')[0].raid, undefined);
  });
});

describe('races and operator actions', () => {
  before(reset);

  it('refuses a request whose session was revoked while it waited', async () => {
    const p = await newPlayer('경쟁');
    const [{ accountId }] = await server.db.select().from(characters);
    let late!: Promise<Reply>;
    await server.db.transaction(async (tx) => {
      await tx.select().from(accounts).where(eq(accounts.id, accountId)).for('update');
      late = call('/api/play/start', { cookie: p.cookie, body: {} });
      await wait(150);
      await tx.update(sessions).set({ revokedAt: new Date() });
    });
    assert.equal((await late).status, 401);
    assert.equal((await server.db.select().from(characters))[0].activePlayId, null);
  });

  it('ends open connections after an operator blocks or resets a player', async () => {
    const p = await newPlayer('차단');
    await server.stop();
    server = await startServer(loadConfig(env()), { heartbeatMs: 100 });
    const blocked = await connect(p.cookie, await play(p.cookie));
    await wait(250);
    assert.equal(blocked.ws.readyState, WebSocket.OPEN);
    await setBlocked(server.db, '차단', true, 5);
    await wait(250);
    assert.equal(blocked.closeCode, 4002);
    await server.stop();
    server = await startServer(loadConfig(env()));
  });

  it('does not exceed the seats when unblocking', async () => {
    await issueInvites(server.db, 4).then((codes) => Promise.all(codes.map((code) => call('/api/auth/signup', { body: { code } }))));
    await assert.rejects(setBlocked(server.db, '차단', false, 5), /정원/);
    await setBlocked(server.db, '차단', false, 6);
  });

  it('recovers an account that lost its signup reply before making a character', async () => {
    const lost = (await listAccounts(server.db)).find((a) => a.nickname === null)!;
    const code = await resetRecovery(server.db, lost.id);
    const back = await call('/api/auth/recover', { body: { code } });
    assert.equal(back.status, 200);
    assert.equal((await call('/api/me', { cookie: back.cookie })).body.character, null);
  });
});

describe('request protection', () => {
  before(reset);

  it('requires the proxy, our origin and JSON', async () => {
    const body = { code: 'x' };
    assert.equal((await call('/api/me', { headers: { 'x-moratorium-proxy': 'wrong' } })).status, 403);
    assert.equal((await call('/api/auth/signup', { body, headers: { origin: 'https://evil.test' } })).body.error, 'forbidden');
    assert.equal((await call('/api/auth/signup', { body, headers: { 'content-type': 'text/plain' } })).body.error, 'forbidden');
    assert.equal((await call('/api/auth/signup', { body: { code: 'x'.repeat(20_000) } })).status, 413);
    assert.equal((await call('/api/character', { body: {} })).status, 401);
    assert.deepEqual((await call('/health', { headers: { 'x-moratorium-proxy': '' } })).body, { ok: true, version: 'unknown' });
    assert.equal((await call('/api/profile/save', { body: {} })).status, 404);
  });

  it('limits code guessing per address', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await call('/api/auth/recover', { ip: '10.9.9.9', body: { code: `SOL-${i}` } })).status);
    assert.deepEqual(statuses, [...Array(10).fill(403), 429, 429]);
  });
});

const restart = async (options: Parameters<typeof startServer>[1]) => {
  await server.stop();
  server = await startServer(loadConfig(env()), options);
};
async function online(nickname: string, classId?: string) {
  const p = await newPlayer(nickname, classId);
  const playId = await play(p.cookie);
  const id = p.character.profile.id as string;
  const conn = await connect(p.cookie, playId);
  return { ...conn, ...p, id, playId, version: 1 };
}
type Player = Awaited<ReturnType<typeof online>>;

/** Saves the way the game does, with the version it was last given; `hunts` marks kills paid with it. */
async function saveAs(p: Player, profile: Partial<CharacterProfile> = {}, hunts?: Array<{ huntId: string; n: number }>) {
  const saved = await call('/api/character/save', {
    cookie: p.cookie, body: { playId: p.playId, version: p.version, saveId: crypto.randomUUID(), profile: { ...p.character.profile, ...profile }, hunts },
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  p.version = saved.body.version;
  return saved;
}

describe('matching and parties', () => {
  before(() => restart({ matchMs: 400, rejoinMs: 400 }));
  beforeEach(reset);
  after(() => restart({}));

  const zoneId = 'zone1_forest';
  const names = (m: any) => m.members.map((p: any) => p.nickname).sort();
  type Online = Awaited<ReturnType<typeof online>>;
  async function pair(a: Online, b: Online) {
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(500);
  }
  let seq = 0;
  const act = (p: Online, deeds: Partial<PartyAct> = {}) =>
    p.tell(encodeAct({ seq: ++seq, x: 440, y: 430, facing: 1, moving: false, hp: 1, down: false, hits: [], ccs: [], moves: [], casts: [], attacks: 0, heal: 0, paid: 0, ...deeds }));
  const worlds = (p: Online) => p.of('party_world').map(decodeWorld);
  const now = (p: Online) => worlds(p).at(-1)!;
  const happened = (p: Online, type: string) => worlds(p).flatMap((w) => w.events).filter((e) => e.type === type);
  const kill = (p: Online, ids: string[]) => act(p, { hits: ids.map((id) => ({ id, damage: 1e7, heavy: false, crit: false, fromX: 0 })) });

  it('starts together everyone who chose the same zone within the wait', async () => {
    const [a, b, c, watcher] = [await online('가가'), await online('나나'), await online('다다'), await online('구경')];
    a.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(150);
    b.tell({ type: 'match_join', zoneId, request: 7 });
    c.tell({ type: 'match_join', zoneId: 'zone2_river', request: 1 });
    b.tell({ type: 'match_join', zoneId: 'nowhere', request: 8 });
    await wait(100);
    const shown = a.of('match_wait').at(-1);
    assert.deepEqual(names(shown), ['가가', '나나']);
    assert.ok(shown.ms < 300, 'a later player does not restart the wait');
    assert.equal(a.of('party_start').length, 0);
    await wait(350);
    assert.deepEqual([names(a.of('party_start')[0]), a.of('party_start')[0].request], [['나나'], 1]);
    assert.deepEqual([names(b.of('party_start')[0]), b.of('party_start')[0].request], [['가가'], 7]);
    assert.deepEqual(names(c.of('party_start')[0]), []);

    // Off the plaza while hunting, also for someone who arrives now and after a save.
    assert.ok(watcher.of('player_leave').some((m) => m.id === a.id));
    const saved = await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 1, saveId: crypto.randomUUID(), profile: { ...a.character.profile, level: 4 } } });
    assert.equal(saved.status, 200);
    a.tell({ type: 'move', x: 5, y: 5, facing: 1, moving: true });
    await wait(200);
    assert.equal(watcher.of('player_update').length + watcher.of('tick').length, 0);

    a.tell({ type: 'party_chat', text: '안녕' });
    const ultimate = getClassSkills('knight').find((s) => s.slotType === 'ultimate')!.id;
    act(a, { casts: [getUltimateSkill('mage').id, 'nothing', ultimate].map((skillId) => ({ skillId, x: 500, y: 430, facing: -1 })) });
    act(b);
    await wait(250);
    assert.deepEqual(b.of('party_chat'), [{ type: 'party_chat', id: a.id, text: '안녕' }]);
    const { seats } = b.of('party_start')[0];
    assert.deepEqual(seats, a.of('party_start')[0].seats, 'the same numbers on every screen');
    assert.deepEqual([seats[a.id], seats[b.id]], [0, 1]);
    assert.deepEqual(happened(b, 'cast'), [{ type: 'cast', seat: 0, skillId: ultimate, x: 500, y: 430, facing: -1 }]);
    assert.equal(c.of('party_chat').length + watcher.of('party_chat').length, 0);
    assert.equal(c.of('party_world').length + watcher.of('party_world').length, 0, 'alone, the client runs the dungeon');

    a.tell({ type: 'party_leave' });
    await wait(60);
    assert.deepEqual(b.of('party_member_left'), [{ type: 'party_member_left', id: a.id }]);
    assert.equal(watcher.of('player_join').at(-1).player.level, 4);
    for (const p of [a, b, c, watcher]) p.ws.close();
  });

  it('runs one dungeon for the whole party', async () => {
    const [a, b, walker] = [await online('가가'), await online('나나'), await online('산책')];
    await pair(a, b);
    act(a);
    await wait(250);
    assert.equal(now(a).enemies.length, 0, 'waits for everyone to load');
    act(b, { x: 300, hp: 0.5 });
    await wait(250);
    assert.ok(now(a).enemies.length > 0);
    assert.deepEqual(now(a), now(b));
    assert.deepEqual(now(a).seats.map((s) => [s.seat, s.x, s.hp, s.state]), [[0, 440, 1, 'fighting'], [1, 300, 0.5, 'fighting']]);

    // Plaza traffic stays in the plaza.
    const ticks = a.of('tick').length;
    walker.tell({ type: 'move', x: 50, y: 400, facing: 1, moving: true });
    await wait(150);
    assert.equal(a.of('tick').length, ticks);

    // Both are rewarded for what one of them killed.
    kill(a, [now(a).enemies[0].id]);
    await wait(250);
    assert.deepEqual(happened(b, 'kill').map((e: any) => [e.seats, e.size]), [[[0, 1], 2]]);
    assert.equal(now(a).bossCountdown, now(b).bossCountdown);

    a.tell({ type: 'party_speed', speed: 2 });
    for (const speed of [7, 'x', null]) b.tell({ type: 'party_speed', speed });
    await wait(150);
    assert.equal(now(b).speed, 2);

    // Whoever has been silent for a while neither gets news nor earns.
    for (let i = 0; i < 5; i++) { await wait(450); act(a); }
    const before = b.of('party_world').length;
    kill(a, now(a).enemies.map((e) => e.id));
    await wait(200);
    assert.equal(b.of('party_world').length, before);
    assert.deepEqual((happened(a, 'kill').at(-1) as any).seats, [0]);

    // What someone did right before falling still counts, for both.
    act(b);
    await wait(700);
    const kills = happened(b, 'kill').length;
    act(a, { down: true, hits: [{ id: now(a).enemies[0].id, damage: 1e7, heavy: false, crit: false, fromX: 0 }] });
    await wait(150);
    assert.deepEqual(happened(b, 'kill').slice(kills).map((e: any) => e.seats), [[0, 1]]);
    act(a);

    // Down together, the enemies leave but the way to the boss stays.
    act(b);
    act(a, { down: true });
    await wait(150);
    assert.ok(now(a).bossCountdown < DUNGEON_ZONES[zoneId].mobs.length * 10 && now(a).seats[0].state === 'down');
    const countdown = now(a).bossCountdown;
    act(a);
    await wait(120);
    assert.equal(now(a).bossCountdown, countdown, 'someone was still fighting');
    act(a, { down: true });
    act(b, { down: true });
    await wait(150);
    assert.deepEqual([now(b).enemies.length, now(b).bossCountdown], [0, countdown]);
    act(b);
    await wait(250);
    assert.deepEqual([now(b).enemies.length > 0, now(b).bossCountdown], [true, countdown]);
    assert.deepEqual(happened(b, 'retreat'), [{ type: 'retreat', boss: false }], 'only once');

    // The last one gets the final state before the news that nobody is left.
    a.tell({ type: 'party_leave' });
    await wait(150);
    const order = b.messages.map((m) => m.type).filter((t) => t.startsWith('party_'));
    assert.deepEqual(order.slice(-2), ['party_world', 'party_member_left']);
    assert.equal(walker.of('tick').length > 0 && a.of('tick').length > ticks, true, 'back in the plaza everyone is in place');
    for (const p of [a, b, walker]) p.ws.close();
  });

  it('lets someone see the plaza while the hunt goes on, and come back in step', async () => {
    const [a, b, walker] = [await online('가가'), await online('나나'), await online('산책')];
    await pair(a, b);
    for (const p of [a, b]) p.tell({ type: 'hunt_view', view: 'combat' });
    act(a);
    act(b);
    await wait(250);
    walker.messages.length = 0;
    b.tell({ type: 'hunt_view', view: 'field' });
    await wait(80);
    assert.deepEqual(walker.of('player_join').map((m) => [m.player.id, m.player.fighting]), [[b.id, true]]);
    walker.tell({ type: 'chat', text: '안녕' });
    b.tell({ type: 'chat', text: '싸우는 중이야' });
    b.tell({ type: 'move', x: 60, y: 400, facing: 1, moving: true });
    act(b);
    kill(a, now(a).enemies.map((e) => e.id));
    await wait(250);
    assert.equal(b.of('chat').some((m) => m.message.text === '안녕'), true, 'hears the plaza');
    assert.equal(walker.of('chat').some((m) => m.message.text === '싸우는 중이야'), true, 'and is heard there');
    assert.ok(walker.of('tick').some((m) => m.positions.some((p: any) => p.id === b.id)), 'walks there');
    assert.deepEqual((happened(b, 'kill').at(-1) as any).seats, [0, 1], 'and earns in the hunt');

    // One hunt at a time.
    b.tell({ type: 'match_join', zoneId, request: 5 });
    b.tell({ type: 'room_create', zoneId, request: 6 });
    await wait(80);
    assert.ok(b.of('room_refused').length && b.of('room_refused').every((m) => m.reason === 'hunting'));
    assert.equal(b.of('match_wait').filter((m) => m.request === 5).length, 0);

    b.tell({ type: 'hunt_view', view: 'combat' });
    act(b);
    await wait(150);
    assert.ok(walker.of('player_leave').some((m) => m.id === b.id));
    assert.deepEqual(now(b), now(a), 'both see the same fight at once');

    // Ended from the fight: no longer marked.
    b.tell({ type: 'party_leave' });
    await wait(80);
    assert.deepEqual(walker.of('player_join').map((m) => Boolean(m.player.fighting)), [true, false]);
    for (const p of [a, b, walker]) p.ws.close();
  });

  it('tells of a kill until its reward is confirmed', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b);
    act(a);
    act(b);
    await wait(250);
    const owed = () => b.of('party_kills').map((m) => decodeOwedKills(m).map((k) => k.n));
    kill(a, [now(a).enemies[0].id]);
    await wait(200);
    assert.deepEqual(owed(), [[1]]);
    act(b);
    await wait(1000);
    assert.deepEqual(owed(), [[1], [1]], 'again, for the answer may have been lost');
    act(a);
    act(b, { paid: 1 });
    kill(a, [now(a).enemies[0].id]);
    await wait(200);
    assert.deepEqual(owed().at(-1), [2]);
    act(b, { paid: 2 });
    const { length } = owed();
    await wait(1200);
    assert.equal(owed().length, length, 'nothing is left to tell');

    // Leaving right after a kill: its reward comes along.
    act(a);
    act(b, { paid: 2 });
    kill(a, [now(a).enemies[0].id]);
    b.tell({ type: 'party_leave' });
    await wait(100);
    assert.deepEqual(owed().at(-1), [3]);
    a.ws.close();
    b.ws.close();
  });

  it('keeps what the server fought for someone without a connection after the party broke up', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b);
    act(a);
    act(b);
    await wait(250);
    a.ws.close();
    await wait(30);
    kill(b, [now(b).enemies[0].id]);
    await wait(120);
    b.tell({ type: 'party_leave' });
    await wait(50);
    const back = await connect(a.cookie, a.playId);
    const welcome = back.of('welcome')[0];
    assert.equal(welcome.party, undefined, 'nobody is left to fight with');
    const [summary] = decodeKillSummaries(welcome.unpaidSummaries);
    assert.ok(summary?.fromN === 1 && killSummaryCount(summary) >= 1 && summary.zoneId === zoneId, JSON.stringify(welcome.unpaidSummaries));
    assert.ok((await stored(a.id)).activeHunt?.endedAt, 'kept until it is paid');
    await saveAs(a, {}, [{ huntId: summary.huntId, n: summary.toN }]);
    assert.equal((await stored(a.id)).activeHunt, null, 'and gone with the save that pays it');
    back.ws.close();
    b.ws.close();
  });

  for (const othersGoOn of [true, false]) {
    it(`pays once what the server fought for someone without a connection, others ${othersGoOn ? 'go on' : 'left'}`, async () => {
      const [a, b] = [await online('가가'), await online('나나')];
      await pair(a, b);
      act(a);
      act(b);
      await wait(250);
      a.ws.close();
      await wait(30);
      kill(b, [now(b).enemies[0].id]);
      await wait(120);
      if (!othersGoOn) b.tell({ type: 'party_leave' });
      await wait(600);
      const back = await connect(a.cookie, a.playId);
      const welcome = back.of('welcome')[0];
      if (othersGoOn) assert.deepEqual(names(welcome.party), ['나나'], 'the place was kept');
      else assert.equal(welcome.party, undefined);
      const [summary] = decodeKillSummaries(welcome.unpaidSummaries);
      assert.ok(summary?.fromN === 1 && summary.toN >= 1, 'with the kill made while away');
      await saveAs(a, {}, [{ huntId: summary.huntId, n: summary.toN }]);
      back.ws.close();
      await wait(50);
      const again = await connect(a.cookie, a.playId);
      const next = again.of('welcome')[0];
      const left = decodeKillSummaries(next.unpaidSummaries).filter((s) => s.huntId === summary.huntId);
      assert.ok(left.every((s) => s.fromN > summary.toN), 'what was paid is never told again');
      again.ws.close();
      b.ws.close();
    });
  }

  it('refuses letters and farm work of someone hunting', async () => {
    const a = await online('가가');
    a.tell({ type: 'solo_dungeon', zoneId, view: 'field' });
    await wait(80);
    const send = () => call('/api/mail/send', { cookie: a.cookie, body: { playId: a.playId, version: 1, sendKey: crypto.randomUUID(), draft: { to: '가가', title: '제목', body: '내용', items: [], paper: 'plain' } } });
    const refused = await send();
    assert.deepEqual([refused.status, refused.body.error], [400, 'hunting']);
    const till = await call('/api/farm/till', { cookie: a.cookie, body: { playId: a.playId, actionId: crypto.randomUUID(), plotIndex: 0, tileIndex: 0 } });
    assert.deepEqual([till.status, till.body.error], [400, 'hunting']);
    a.tell({ type: 'party_leave' });
    await wait(80);
    assert.notEqual((await send()).body.error, 'hunting');
    a.ws.close();
  });

  it('allows claiming and removing letters while hunting, while still refusing to send', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    const [bMe] = [(await call('/api/me', { cookie: b.cookie })).body.character];
    const sent = await call('/api/mail/send', {
      cookie: b.cookie,
      body: {
        playId: b.playId,
        version: bMe.version,
        sendKey: crypto.randomUUID(),
        draft: { to: '가가', title: '응원', body: '사냥 잘해', paper: 'plain', items: [{ key: 'hp_minor', qty: 1 }] },
      },
    });
    assert.equal(sent.status, 200);
    const [letter] = (await call('/api/mail', { cookie: a.cookie })).body.letters;
    assert.ok(letter);

    a.tell({ type: 'solo_dungeon', zoneId, view: 'field' });
    await wait(80);
    const refusedSend = await call('/api/mail/send', {
      cookie: a.cookie,
      body: { playId: a.playId, version: 1, sendKey: crypto.randomUUID(), draft: { to: '나나', title: '답장', body: '고마워', paper: 'plain', items: [] } },
    });
    assert.deepEqual([refusedSend.status, refusedSend.body.error], [400, 'hunting']);

    const aMe = (await call('/api/me', { cookie: a.cookie })).body.character;
    const claimed = await call('/api/mail/claim', {
      cookie: a.cookie,
      body: { playId: a.playId, version: aMe.version, letterId: letter.id },
    });
    assert.equal(claimed.status, 200);
    assert.equal(claimed.body.character.version, aMe.version + 1);
    assert.equal(claimed.body.letters[0].claimed, true);

    const removed = await call('/api/mail/remove', {
      cookie: a.cookie,
      body: { playId: a.playId, letterId: letter.id },
    });
    assert.equal(removed.status, 200);
    assert.equal(removed.body.letters.length, 0);

    a.ws.close();
    b.ws.close();
  });

  it('ignores nonsense in a party', async () => {
    const [a, b] = [await online('가가'), await online('나나', 'mage')];
    await pair(a, b);
    act(a);
    act(b);
    await wait(250);
    const { hp } = now(a).enemies[0];
    const { id } = now(a).enemies[0];
    const own = [440, 430, 1, 0, 100, 0];
    for (const m of [{}, { n: 'x', p: own }, { n: 1 }, { n: 1, p: [1] }, { n: 1, p: own, h: 'x', c: 5, m: {}, s: [[1]], a: 'x', g: 'x' }, { n: 1, p: own, h: [[+id, null, 0, 0], [+id, -500, 0, 0]], g: 1 }]) {
      a.tell({ type: 'party_act', ...m });
    }
    await wait(250);
    assert.equal(now(a).enemies.find((e) => e.id === id)?.hp, hp);
    assert.equal(happened(b, 'heal').length, 0, 'only healers heal others');
    assert.equal(b.ws.readyState, WebSocket.OPEN);
    a.ws.close();
    b.ws.close();
  });

  it('puts a fifth player in another room', async () => {
    const all = [];
    for (const n of ['하나', '두리', '세찌', '네찌', '오찌']) all.push(await online(n));
    all.forEach((p, i) => p.tell({ type: 'match_join', zoneId, request: i }));
    await wait(550);
    assert.deepEqual(all.map((p) => p.of('party_start')[0].members.length).sort(), [0, 3, 3, 3, 3]);
    all.forEach((p) => p.ws.close());
  });

  it('leaves out players who cancelled or lost their connection', async () => {
    const [a, b, c] = [await online('가가'), await online('나나'), await online('다다')];
    for (const p of [a, b, c]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(100);
    b.tell({ type: 'match_cancel' });
    c.ws.terminate();
    await wait(450);
    assert.deepEqual(names(a.of('party_start')[0]), []);
    assert.equal(b.of('party_start').length, 0);
    a.ws.close();
    b.ws.close();
  });

  it('cancelling too late still ends up in the next room', async () => {
    const a = await online('가가');
    a.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(500);
    a.tell({ type: 'match_cancel' });
    a.tell({ type: 'match_join', zoneId, request: 2 });
    await wait(500);
    assert.deepEqual(a.of('party_start').map((m) => m.request), [1, 2]);
    a.ws.close();
  });

  it('keeps the place of a lost connection, moves it to a tab that takes over and ends it on sign-out', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(500);
    const runOf = (p: Online) => p.of('party_start')[0].huntId as string;
    b.ws.terminate();
    await wait(150);
    const back = await connect(b.cookie, b.playId);
    assert.deepEqual(names(back.of('welcome')[0].party), ['가가']);
    assert.equal(back.of('welcome')[0].party.seats[b.id], 1);
    await wait(600);
    assert.equal(a.of('party_member_left').length, 0, 'longer than a lone hunt keeps its place');

    // Another tab takes over ('replaced'): the run is its own at once, before it even connects.
    back.ws.terminate();
    await wait(50);
    const tabPlay = await play(b.cookie);
    const mail = await call('/api/mail/send', { cookie: b.cookie, body: { playId: tabPlay, version: 1, sendKey: crypto.randomUUID(), draft: { to: '가가', title: '제목', body: '내용', items: [], paper: 'plain' } } });
    assert.deepEqual([mail.status, mail.body.error], [400, 'hunting']);
    const tab = await connect(b.cookie, tabPlay);
    const taken = tab.of('welcome')[0].party;
    assert.deepEqual([names(taken), taken.huntId], [['가가'], runOf(b)]);
    assert.ok(taken.remainingMs > 0 && taken.startedAt <= Date.now());
    assert.equal(a.of('party_member_left').length, 0);

    // Signing out ('signed_out') ends it.
    await call('/api/auth/logout', { cookie: b.cookie, body: {} });
    await wait(100);
    assert.equal(a.of('party_member_left').length, 1);
    const ended = (await stored(b.id)).activeHunt;
    assert.ok(ended === null || ended.endedAt !== undefined, 'cannot be picked up again');

    // Alone now: a lost connection gives up the place after a while, but the run stays stored.
    a.ws.terminate();
    await wait(550);
    const late = await connect(a.cookie, a.playId);
    const welcome = late.of('welcome')[0];
    assert.equal(welcome.party, undefined, 'the place is given up after a while');
    assert.deepEqual([welcome.activeHunt.zoneId, welcome.activeHunt.huntId], [zoneId, runOf(a)]);
    late.tell({ type: 'solo_dungeon', zoneId, view: 'field' });
    await wait(80);
    const clock = late.of('hunt_clock')[0];
    assert.deepEqual([clock.huntId, clock.startedAt], [runOf(a), welcome.activeHunt.startedAt], 'goes on with the same run and the same start');
    late.ws.close();
    tab.ws.close();
  });

  it('lists rooms players made and starts them when the host says so', async () => {
    const [a, b, c, d, e] = [await online('가가'), await online('나나'), await online('다다'), await online('라라'), await online('마마')];
    const listed = (p: Online) => p.of('rooms').at(-1).rooms;
    b.tell({ type: 'watch', list: 'rooms' });
    await wait(50);
    assert.deepEqual(listed(b), []);
    a.tell({ type: 'room_create', zoneId: 'nowhere', request: 1 });
    a.tell({ type: 'room_create', zoneId, request: 1 });
    await wait(60);
    const [room] = listed(b);
    assert.deepEqual([listed(b).length, room.zoneId, room.hostId, room.members.map((m: any) => m.nickname)], [1, zoneId, a.id, ['가가']]);
    assert.deepEqual([a.of('match_wait')[0].roomId, a.of('match_wait')[0].host, a.of('match_wait')[0].ms], [room.id, a.id, undefined]);

    // Automatic matching never ends up in a made room.
    e.tell({ type: 'match_join', zoneId, request: 1 });
    b.tell({ type: 'room_join', roomId: room.id, request: 4 });
    b.tell({ type: 'room_start' });
    await wait(500);
    assert.deepEqual(names(e.of('party_start')[0]), []);
    assert.equal(a.of('party_start').length + b.of('party_start').length, 0, 'only the host starts');
    assert.deepEqual(names(a.of('match_wait').at(-1)), ['가가', '나나']);

    c.tell({ type: 'room_join', roomId: 'gone', request: 2 });
    c.tell({ type: 'room_join', roomId: room.id, request: 3 });
    d.tell({ type: 'room_join', roomId: room.id, request: 1 });
    e.tell({ type: 'party_leave' });
    await wait(60);
    e.tell({ type: 'room_join', roomId: room.id, request: 2 });
    await wait(60);
    assert.deepEqual(c.of('room_refused'), [{ type: 'room_refused', request: 2, reason: 'gone' }]);
    assert.deepEqual(e.of('room_refused'), [{ type: 'room_refused', request: 2, reason: 'full' }]);

    // The host leaves: the next one takes over. A lost connection gives up the place.
    a.tell({ type: 'match_cancel' });
    d.ws.terminate();
    await wait(80);
    assert.equal(b.of('match_wait').at(-1).host, b.id);
    assert.deepEqual(listed(b)[0].members.map((m: any) => m.nickname), ['나나', '다다']);
    b.tell({ type: 'room_start' });
    await wait(60);
    assert.ok(c.of('match_wait').at(-1).ms <= 400);
    await wait(450);
    assert.deepEqual([names(b.of('party_start')[0]), names(c.of('party_start')[0]), c.of('party_start')[0].request], [['다다'], ['나나'], 3]);
    assert.equal(a.of('party_start').length, 0);
    assert.deepEqual(listed(b), []);

    // The last one leaving closes the room.
    a.tell({ type: 'room_create', zoneId, request: 9 });
    await wait(50);
    assert.equal(listed(b).length, 1);
    a.tell({ type: 'match_cancel' });
    b.tell({ type: 'watch' });
    await wait(50);
    const seen = b.of('rooms').length;
    assert.deepEqual(listed(b), []);
    for (let i = 0; i < 12; i++) c.tell({ type: 'room_join', roomId: 'gone', request: 50 + i });
    await wait(50);
    assert.equal(c.of('room_refused').at(-1).reason, 'busy', 'never left without an answer');
    a.tell({ type: 'room_create', zoneId, request: 10 });
    await wait(50);
    assert.equal(b.of('rooms').length, seen, 'no updates after closing the list');
    for (const p of [a, b, c, e]) p.ws.close();
  });

  it('never puts together two players when one blocked the other', async () => {
    const [a, b, c] = [await online('가가'), await online('나나'), await online('다다')];
    const setBlocks = async (p: Online, version: number, blockedIds: string[]) => {
      const r = await call('/api/character/save', { cookie: p.cookie, body: { playId: p.playId, version, saveId: crypto.randomUUID(), profile: { ...p.character.profile, blockedIds } } });
      assert.equal(r.status, 200);
    };
    const listed = (p: Online) => p.of('rooms').at(-1).rooms.length;

    // Whoever asks first, and whichever of the two did the blocking. A third player still finds a match.
    await setBlocks(a, 1, [b.id]);
    a.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(30);
    b.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(30);
    c.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(550);
    assert.deepEqual([names(a.of('party_start')[0]), names(b.of('party_start')[0]), names(c.of('party_start')[0])], [['다다'], [], ['가가']]);
    for (const p of [a, b, c]) p.tell({ type: 'party_leave' });

    // Rooms: hidden for both, and joining by id gets the same answer as a room that is gone.
    for (const p of [a, b, c]) p.tell({ type: 'watch', list: 'rooms' });
    a.tell({ type: 'room_create', zoneId, request: 2 });
    await wait(60);
    assert.deepEqual([listed(a), listed(b), listed(c)], [1, 0, 1]);
    b.tell({ type: 'room_join', roomId: a.of('match_wait').at(-1).roomId, request: 3 });
    await wait(60);
    assert.deepEqual(b.of('room_refused'), [{ type: 'room_refused', request: 3, reason: 'gone' }]);
    a.tell({ type: 'match_cancel' });
    b.tell({ type: 'room_create', zoneId, request: 4 });
    await wait(60);
    assert.deepEqual([listed(a), listed(c)], [0, 1]);

    // Unblocking brings the room back to the open list at once.
    await setBlocks(a, 2, []);
    await wait(60);
    assert.equal(listed(a), 1);
    for (const p of [a, b, c]) p.ws.close();
  });

  it('keeps party chat from someone blocked during the run', async () => {
    const [a, b, c] = [await online('가가'), await online('나나'), await online('다다')];
    for (const p of [a, b, c]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(500);
    const saved = await call('/api/character/save', { cookie: a.cookie, body: { playId: a.playId, version: 1, saveId: crypto.randomUUID(), profile: { ...a.character.profile, blockedIds: [b.id] } } });
    assert.equal(saved.status, 200);
    b.tell({ type: 'party_chat', text: '안녕' });
    await wait(60);
    assert.deepEqual([a.of('party_chat').length, c.of('party_chat').length], [0, 1]);
    // Now nobody can read it, so it can't be quoted in a report either.
    c.tell({ type: 'party_leave' });
    await wait(40);
    b.tell({ type: 'party_chat', text: '혼잣말' });
    a.tell({ type: 'party_chat', text: '들리지' });
    await wait(60);
    assert.deepEqual(server.plaza.recentChatsOf(b.id).map((l) => l.text), ['안녕']);
    assert.equal(b.of('party_chat').at(-1).text, '들리지', 'the blocked player still hears the other');
    for (const p of [a, b, c]) p.ws.close();
  });

  it('stores pictures and shows them only within the party', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    const jpeg = (width: number, height: number) => {
      const data = Buffer.alloc(40);
      data.writeUInt32BE(0xffd8ffc0);
      data.writeUInt16BE(17, 4);
      data.writeUInt16BE(height, 7);
      data.writeUInt16BE(width, 9);
      return data.toString('base64');
    };
    const put = async (image: string | null, kind = 'portrait') => (await call('/api/art', { cookie: a.cookie, body: { playId: a.playId, kind, image } })).status;
    assert.equal(await put(jpeg(450, 612)), 200);
    assert.equal(await put(jpeg(1560, 390), 'cutIn'), 200);
    for (const bad of [jpeg(9999, 612), Buffer.from('<svg/>').toString('base64'), 'not base64!']) assert.equal(await put(bad), 400);
    assert.equal(await put(jpeg(450, 612), 'other'), 400);
    assert.equal((await call('/api/art', { cookie: a.cookie, body: { playId: crypto.randomUUID(), kind: 'portrait', image: null } })).status, 409);

    const look = (cookie?: string) => call(`/api/art/${a.id}`, { cookie });
    assert.equal((await look()).status, 401);
    assert.equal((await look(b.cookie)).status, 404);
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(500);
    assert.deepEqual((await look(b.cookie)).body, { portrait: jpeg(450, 612), cutIn: jpeg(1560, 390) });
    assert.equal(await put(null), 200);
    await wait(50);
    assert.deepEqual(b.of('party_art'), [{ type: 'party_art', id: a.id }]);
    assert.deepEqual((await call('/api/art', { cookie: a.cookie })).body, { cutIn: jpeg(1560, 390) });
    a.ws.close();
    b.ws.close();
  });
});

describe('persistent hunt', () => {
  const matchMs = 300;
  const options = { matchMs, rejoinMs: 300, autoSaveMs: 150, autoTouchMs: 150, reviveMs: 500 };
  before(() => restart(options));
  beforeEach(reset);
  after(() => restart({}));

  type Online = Awaited<ReturnType<typeof online>>;
  let seq = 0;
  const act = (p: Online, deeds: Partial<PartyAct> = {}) =>
    p.tell(encodeAct({ seq: ++seq, x: 440, y: 430, facing: 1, moving: false, hp: 1, down: false, hits: [], ccs: [], moves: [], casts: [], attacks: 0, heal: 0, paid: 0, ...deeds }));
  const worlds = (p: Online) => p.of('party_world').map(decodeWorld);
  const seatOf = (p: Online, of: Online) => p.of('party_start')[0].seats[of.id] as number;
  async function pair(a: Online, b: Online, zoneId: string) {
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId, request: 1 });
    await wait(matchMs + 200);
    act(a);
    act(b);
    await wait(200);
  }
  /** `b` stays in the fight without touching an enemy, until `done` or the time is up. */
  async function watch(b: Online, ms: number, done: () => boolean = () => false) {
    for (const end = Date.now() + ms; Date.now() < end && !done(); ) {
      act(b);
      await wait(100);
    }
  }

  it('fights on for someone without a connection, so the others see them fight and they earn', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    // At level 1 the server's basic attacks need 15-30 s for the first kill; the highest level makes it a few seconds.
    await saveAs(a, { level: SEASON_0_MAX_LEVEL });
    await pair(a, b, 'zone0_meadow');
    a.ws.close();
    await wait(50);
    const since = b.of('party_world').length;
    const seat = seatOf(b, a);
    const lately = () => worlds(b).slice(since);
    const events = () => lately().flatMap((w) => w.events);
    await watch(b, 20_000, () => events().some((e) => e.type === 'kill' && e.seats.includes(seat as never)));
    assert.ok(events().some((e) => e.type === 'attack' && e.seat === seat), 'attacks');
    assert.ok(events().some((e) => e.type === 'hit' && e.seat === seat && e.damage > 0), 'hits');
    assert.ok(events().some((e) => e.type === 'kill' && e.seats.includes(seat as never)), 'and is rewarded for kills');
    const shown = lately().map((w) => w.seats.find((s) => s.seat === seat)!);
    assert.ok(shown.length > 0 && shown.every((s) => s.state !== 'away'), 'never shown as away');
    assert.ok(new Set(shown.map((s) => Math.round(s.x))).size > 1, 'walks to the enemies');
    b.ws.close();
  });

  it('lets the server-fought character fall and get up again with full HP', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b, 'zone5_iris');
    a.ws.close();
    const seat = seatOf(b, a);
    const own = () => worlds(b).map((w) => w.seats.find((s) => s.seat === seat)!);
    // How long it takes depends on chance: usually 8 to 13 s.
    await watch(b, 40_000, () => own().some((s) => s.state === 'down'));
    const fell = own().findIndex((s) => s.state === 'down');
    assert.ok(fell >= 0, 'an enemy of this zone knocks a new character down');
    await watch(b, 3000, () => own().slice(fell).some((s) => s.state === 'fighting'));
    const up = own().slice(fell).find((s) => s.state === 'fighting');
    assert.equal(up?.hp, 1, 'up again, at full HP');
    b.ws.close();
  });

  it('marks kills paid with the save that pays them, so a reconnect never pays them again', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b, 'zone1_forest');
    a.ws.close();
    await watch(b, 3000, () => worlds(b).at(-1)!.enemies.length > 0);
    act(b, { hits: worlds(b).at(-1)!.enemies.map((e) => ({ id: e.id, damage: 1e7, heavy: false, crit: false, fromX: 0 })) });
    await wait(150);
    const back = await connect(a.cookie, a.playId);
    const [summary] = decodeKillSummaries(back.of('welcome')[0].unpaidSummaries);
    assert.ok(summary?.fromN === 1 && summary.toN >= 1);
    // The game pays it and saves; the save carries the mark.
    await saveAs(a, {}, [{ huntId: summary.huntId, n: summary.toN }]);
    assert.ok((await stored(a.id)).activeHunt!.paidKillN >= summary.toN);
    back.ws.close();
    await watch(b, 400);
    const again = await connect(a.cookie, a.playId);
    const left = decodeKillSummaries(again.of('welcome')[0].unpaidSummaries);
    assert.ok(left.every((s) => s.fromN > summary.toN), 'only what came after');
    // A stale write of the running hunt can't undo the mark.
    assert.ok((await stored(a.id)).activeHunt!.paidKillN >= summary.toN);
    again.ws.close();
    b.ws.close();
  });

  it('does not count time the server fought for someone as time away', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b, 'zone0_meadow');
    a.ws.close();
    await wait(100);
    const hourAgo = sql`now() - interval '1 hour'`;
    await server.db.update(characters).set({ lastSeenAt: hourAgo }).where(eq(characters.id, a.id));
    await watch(b, 500);
    const { offlineSec } = (await call('/api/play/start', { cookie: a.cookie, body: {} })).body;
    assert.ok(offlineSec < 60, `hunting while away is not paid twice (${offlineSec} s)`);

    // Once nobody fights for them any more, time away counts again.
    b.tell({ type: 'party_leave' });
    await wait(150);
    await server.db.update(characters).set({ lastSeenAt: hourAgo }).where(eq(characters.id, a.id));
    await wait(400);
    assert.ok((await call('/api/play/start', { cookie: a.cookie, body: {} })).body.offlineSec >= 3500);
    b.ws.close();
  });

  it('keeps a lone hunt stored across a restart and a closed tab, with its start', async () => {
    const a = await online('가가');
    a.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await wait(80);
    const first = a.of('hunt_clock')[0];
    assert.ok(first.remainingMs > 12 * 3600_000 - 5000 && first.remainingMs <= 12 * 3600_000);
    a.ws.close();
    await restart(options);
    const back = await connect(a.cookie, a.playId);
    const { activeHunt } = back.of('welcome')[0];
    assert.deepEqual([activeHunt.huntId, activeHunt.startedAt, activeHunt.zoneId], [first.huntId, first.startedAt, 'zone1_forest']);
    // Another zone is a new hunt.
    back.tell({ type: 'solo_dungeon', zoneId: 'zone2_river', view: 'field' });
    await wait(80);
    assert.notEqual(back.of('hunt_clock')[0].huntId, first.huntId);
    back.ws.close();
  });

  /** `a` drops out of a party; `b` kills everything in sight until the server has fought some kills for `a`. */
  async function earnWhileAway(a: Online, b: Online) {
    await pair(a, b, 'zone0_meadow');
    a.ws.close();
    for (let i = 0; i < 30 && !(await unpaidOf(a)); i++) {
      await watch(b, 300, () => (worlds(b).at(-1)?.enemies.length ?? 0) > 0);
      act(b, { hits: (worlds(b).at(-1)?.enemies ?? []).map((e) => ({ id: e.id, damage: 1e7, heavy: false, crit: false, fromX: 0 })) });
      await wait(200);
    }
  }
  const unpaidOf = async (p: Online) => killSummariesCount((await stored(p.id)).activeHunt?.unpaidSummaries);

  it('keeps kills told in a welcome until a save includes them, across a drop before that save', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await earnWhileAway(a, b);
    const back = await connect(a.cookie, a.playId);
    const [told] = decodeKillSummaries(back.of('welcome')[0].unpaidSummaries);
    assert.ok(told?.fromN === 1, 'the kills made while away');
    // The game paid them, but the tab is gone before its save.
    back.ws.terminate();
    await watch(b, 400);
    assert.ok((await unpaidOf(a)) >= killSummaryCount(told), 'still stored');
    const again = await connect(a.cookie, a.playId);
    const [kept] = decodeKillSummaries(again.of('welcome')[0].unpaidSummaries);
    assert.ok(kept?.fromN === 1 && kept.toN >= told.toN, 'told again, from the first kill');
    // The save that includes them is the only thing that lets the server forget them.
    await saveAs(a, {}, [{ huntId: told.huntId, n: told.toN }]);
    const record = (await stored(a.id)).activeHunt!;
    assert.ok(record.paidKillN >= told.toN && (record.unpaidSummaries ?? []).every((s) => s.fromN > told.toN));
    again.ws.close();
    await watch(b, 300);
    const last = await connect(a.cookie, a.playId);
    assert.ok(decodeKillSummaries(last.of('welcome')[0].unpaidSummaries).every((s) => s.fromN > told.toN), 'and never again');
  });

  it('keeps a party run going for someone away much longer than a lone hunt keeps its place', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await pair(a, b, 'zone0_meadow');
    const run = a.of('party_start')[0].huntId;
    a.ws.terminate();
    // Ten times the time a lone hunt waits (rejoinMs); nothing on the server times out a party run but its 12 hours.
    await watch(b, 3000);
    assert.equal(b.of('party_member_left').length, 0, 'the others still fight with them');
    const back = await connect(a.cookie, a.playId);
    const { party } = back.of('welcome')[0];
    assert.deepEqual([party?.huntId, party?.members.map((m: any) => m.nickname)], [run, ['나나']], 'the same party and the same run');
    assert.equal(party.startedAt, a.of('party_start')[0].startedAt);
  });

  it('keeps unpaid kills of an earlier hunt when a new one starts', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    await earnWhileAway(a, b);
    b.tell({ type: 'party_leave' });
    await wait(100);
    const back = await connect(a.cookie, a.playId);
    const [earlier] = decodeKillSummaries(back.of('welcome')[0].unpaidSummaries);
    assert.ok(earlier, 'the ended party run has kills to pay');
    // Not paid (no save yet), and a new hunt starts at once.
    back.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await wait(150);
    const record = (await stored(a.id)).activeHunt!;
    assert.notEqual(record.huntId, earlier.huntId);
    assert.ok(record.unpaidSummaries?.some((s) => s.huntId === earlier.huntId && s.fromN === earlier.fromN && s.toN === earlier.toN), 'kept beside the new one');
    back.ws.close();
    const again = await connect(a.cookie, a.playId);
    const told = decodeKillSummaries(again.of('welcome')[0].unpaidSummaries);
    assert.ok(told.some((s) => s.huntId === earlier.huntId && s.zoneId === 'zone0_meadow'), 'told again, with its own zone');
    await saveAs(a, {}, [{ huntId: earlier.huntId, n: earlier.toN }]);
    assert.ok(!(await stored(a.id)).activeHunt?.unpaidSummaries?.some((s) => s.huntId === earlier.huntId), 'gone once a save pays it');
  });
});

describe('server AUTO falls', () => {
  const reviveMs = 3000;
  before(() => restart({ matchMs: 300, rejoinMs: 300, autoSaveMs: 150, reviveMs }));
  beforeEach(reset);
  after(() => restart({}));

  let seq = 1_000_000;
  const act = (p: Player, deeds: Partial<PartyAct> = {}) =>
    p.tell(encodeAct({ seq: ++seq, x: 440, y: 430, facing: 1, moving: false, hp: 1, down: false, hits: [], ccs: [], moves: [], casts: [], attacks: 0, heal: 0, paid: 0, ...deeds }));

  it('goes on with the time left to get up across a reconnect, neither starting over nor ending it', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone0_meadow', request: 1 });
    await wait(500);
    act(b);
    // Down in their own game, with two of the three seconds left (in the game: 20 of 30 s).
    act(a, { down: true, hp: 0, reviveMs: 2000 });
    await wait(50);
    a.ws.terminate();
    for (let i = 0; i < 10; i++) { act(b); await wait(100); }
    const back = await connect(a.cookie, a.playId);
    const { self } = back.of('welcome')[0].party;
    assert.ok(self && self.reviveInMs > 0 && self.reviveInMs <= 1100, `about one second left (${self?.reviveInMs} ms)`);
    assert.equal(self.hp, 0);
  });
});

describe('12-hour hunt limit', () => {
  const maxHuntMs = 1200;
  before(() => restart({ matchMs: 300, rejoinMs: 300, autoSaveMs: 150, maxHuntMs }));
  beforeEach(reset);
  after(() => restart({}));

  it('ends a hunt when its time is up, open, in a party or with the tab closed', async () => {
    const [a, b, c, d] = [await online('가가'), await online('나나'), await online('다다'), await online('라라')];
    a.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    for (const p of [b, c]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1 });
    d.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await wait(400);
    assert.ok(a.of('hunt_clock')[0].remainingMs <= maxHuntMs);
    assert.ok(b.of('party_start')[0].remainingMs <= maxHuntMs);
    d.ws.close();
    await wait(maxHuntMs + 300);
    for (const p of [a, b, c]) assert.equal(p.of('party_time_limit').length, 1, 'told when it ends');
    const mail = await call('/api/mail/send', { cookie: a.cookie, body: { playId: a.playId, version: 1, sendKey: uuid(), draft: { to: '가가', title: '제목', body: '내용', items: [], paper: 'plain' } } });
    assert.notEqual(mail.body.error, 'hunting', 'no longer hunting');
    const ended = (await stored(a.id)).activeHunt;
    assert.deepEqual([ended?.endedReason, ended?.endedAt !== undefined, ended?.unpaidSummaries], ['time_limit', true, undefined], 'only why it ended is left');

    // The closed tab learns of it when it comes back.
    const back = await connect(d.cookie, d.playId);
    assert.deepEqual([back.of('welcome')[0].huntTimeLimitReached, back.of('welcome')[0].activeHunt], [true, undefined]);
    await wait(100);
    assert.equal((await stored(d.id)).activeHunt, null);
    for (const p of [a, b, c, back]) p.ws.close();
  });

  it('tells a party member who was away when the time ran out, once, and does not start the run again', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    for (const p of [a, b]) p.tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1 });
    await wait(400);
    const run = a.of('party_start')[0].huntId;
    a.ws.terminate();
    // The server fights for `a` until the 12 hours (here 1.2 s) are up.
    await wait(maxHuntMs + 300);
    assert.equal(b.of('party_time_limit').length, 1);
    assert.equal((await stored(a.id)).activeHunt?.endedReason, 'time_limit');

    const back = await connect(a.cookie, a.playId);
    const welcome = back.of('welcome')[0];
    assert.deepEqual([welcome.huntTimeLimitReached, welcome.timeLimitHuntId, welcome.party, welcome.activeHunt], [true, run, undefined, undefined]);
    const mail = await call('/api/mail/send', { cookie: a.cookie, body: { playId: a.playId, version: 1, sendKey: uuid(), draft: { to: '나나', title: '제목', body: '내용', items: [], paper: 'plain' } } });
    assert.notEqual(mail.body.error, 'hunting', 'no run goes on for them');
    await wait(100);
    assert.equal((await stored(a.id)).activeHunt?.endedReason, undefined, 'told once');
    back.ws.close();
    const again = await connect(a.cookie, a.playId);
    assert.equal(again.of('welcome')[0].huntTimeLimitReached, undefined);
  });
});

describe('inn', () => {
  // An hour lasts 1.5 seconds.
  before(() => restart({ innHourMs: 1500, matchMs: 100 }));
  beforeEach(async () => {
    await reset();
    await restart({ innHourMs: 1500, matchMs: 100 });
  });
  after(() => restart({}));

  it('rents a room once a day, lets others in and empties it when the time is up', async () => {
    const [a, b, c] = [await online('가가'), await online('나나'), await online('다다')];
    c.tell({ type: 'watch', list: 'inn' });
    for (const bad of [{ room: 6, hours: 1 }, { room: 0, hours: 1 }, { room: 1, hours: 4 }, { room: '1', hours: 1 }]) a.tell({ type: 'inn_rent', ...bad });
    b.tell({ type: 'inn_enter', room: 2 });
    await wait(60);
    assert.deepEqual(b.of('inn_refused'), [{ type: 'inn_refused', reason: 'ended' }], 'only rented rooms can be entered');
    assert.deepEqual(c.of('inn').at(-1), { type: 'inn', waitMs: 0, rooms: [] });

    a.tell({ type: 'inn_rent', room: 2, hours: 1 });
    await until(() => a.of('place').length > 0 && c.of('inn').at(-1).rooms.length > 0);
    const { room, players } = a.of('place')[0];
    assert.deepEqual([room.room, room.ownerId, room.owner, players.map((p: any) => p.id)], [2, a.id, '가가', [a.id]]);
    assert.ok(room.msLeft > 1000 && room.msLeft <= 1500);
    assert.ok(c.of('player_leave').some((m) => m.id === a.id));
    assert.deepEqual(c.of('inn').at(-1).rooms.map((r: any) => [r.room, r.owner, r.guests]), [[2, '가가', 1]]);
    b.tell({ type: 'inn_rent', room: 2, hours: 1 });
    a.tell({ type: 'inn_rent', room: 3, hours: 1 });
    await until(() => b.of('inn_refused').length > 1 && a.of('inn_refused').length > 0);
    assert.equal(b.of('inn_refused').at(-1).reason, 'taken');
    assert.equal(a.of('inn_refused').at(-1).reason, 'used');

    b.tell({ type: 'inn_enter', room: 2 });
    await wait(60);
    assert.ok(a.of('player_join').some((m) => m.player.id === b.id));
    assert.deepEqual(b.of('place')[0].players.map((p: any) => p.nickname).sort(), ['가가', '나나']);

    // Movement, poses and talk stay inside.
    for (const p of [b, c]) p.messages.length = 0;
    a.tell({ type: 'move', x: 300, y: 450, facing: 1, moving: false });
    a.tell({ type: 'emote', emote: 'sit' });
    a.tell({ type: 'chat', text: '우리끼리', room: 2 });
    c.tell({ type: 'chat', text: '늦게 도착한 방 이야기', room: 2 });
    await wait(200);
    assert.deepEqual([b.of('tick').length, b.of('player_emote').length, b.of('chat').length], [1, 1, 1]);
    assert.equal(c.of('tick').length + c.of('player_emote').length + c.of('chat').length, 0);
    c.tell({ type: 'move', x: 300, y: 450, facing: 1, moving: false });
    await wait(200);
    assert.equal(b.of('tick').length, 1, 'nothing from the plaza either');

    // Time is up.
    await until(() => [a, b].every((p) => p.of('place').at(-1).room === undefined));
    for (const p of [a, b]) {
      assert.equal(p.of('place').at(-1).room, undefined);
      assert.equal(p.of('place').at(-1).players.length >= 2, true);
    }
    assert.deepEqual(c.of('inn').at(-1).rooms, []);
    a.tell({ type: 'inn_rent', room: 4, hours: 1 });
    await wait(100);
    assert.equal(a.of('inn_refused').at(-1).reason, 'used', 'not twice on one day');
    assert.equal(c.of('chat').length, 0);
    for (const p of [a, b, c]) p.ws.close();
  });

  it('gives a room to one of two simultaneous renters and a renter only one room', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    a.tell({ type: 'inn_rent', room: 1, hours: 1 });
    b.tell({ type: 'inn_rent', room: 1, hours: 1 });
    const answers = () => [a, b].reduce((n, p) => n + p.of('place').length + p.of('inn_refused').length, 0);
    await until(() => answers() >= 2);
    assert.equal(a.of('place').length + b.of('place').length, 1);
    const [winner, loser] = a.of('place').length ? [a, b] : [b, a];
    assert.equal(loser.of('inn_refused')[0].reason, 'taken');
    loser.tell({ type: 'inn_rent', room: 4, hours: 1 });
    loser.tell({ type: 'inn_rent', room: 5, hours: 1 });
    await wait(120);
    assert.equal((await server.db.select().from(innRentals)).length, 2);
    winner.ws.close();
    loser.ws.close();
  });

  it('keeps rentals across a restart and brings a reconnecting player back in', async () => {
    const a = await online('가가');
    a.tell({ type: 'inn_rent', room: 5, hours: 3 });
    await wait(100);
    await restart({ innHourMs: 1500, matchMs: 100 });
    const back = await connect(a.cookie, a.playId, {}, 5);
    assert.equal(back.of('welcome')[0].room.room, 5);
    assert.deepEqual(back.of('welcome')[0].recentChats, []);
    const elsewhere = await connect(a.cookie, a.playId, {}, 3);
    assert.equal(elsewhere.of('welcome')[0].room, undefined, 'not into a room nobody rented');
    elsewhere.ws.send(JSON.stringify({ type: 'watch', list: 'inn' }));
    await wait(60);
    const shown = elsewhere.of('inn')[0];
    assert.ok(shown.waitMs > 2000);
    assert.deepEqual(shown.rooms.map((r: any) => [r.room, r.owner, r.guests]), [[5, '가가', 0]]);
    elsewhere.ws.close();
  });

  it('returns hunters to their room, or to the plaza when its time ran out', async () => {
    const [a, b] = [await online('가가'), await online('나나')];
    a.tell({ type: 'inn_rent', room: 1, hours: 1 });
    await wait(80);
    b.tell({ type: 'inn_enter', room: 1 });
    await wait(50);
    b.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest' });
    await wait(50);
    assert.ok(a.of('player_leave').some((m) => m.id === b.id));
    b.tell({ type: 'party_leave' });
    await wait(50);
    assert.equal(a.of('player_join').filter((m) => m.player.id === b.id).length, 3, 'arrived in the plaza, in the room and back from the hunt');
    b.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest' });
    await wait(1400);
    assert.equal(b.of('place').at(-1).room, undefined);
    a.messages.length = 0;
    b.tell({ type: 'party_leave' });
    await wait(50);
    assert.ok(a.of('player_join').some((m) => m.player.id === b.id), 'both are in the plaza again');
    a.ws.close();
    b.ws.close();
  });
});

it('positions survive the short form', () => {
  const list = [{ no: 1, x: -12, y: 480, facing: 1 as const, moving: false }, { no: 77, x: 9, y: 0, facing: -1 as const, moving: true }];
  assert.deepEqual(decodePositions(JSON.parse(JSON.stringify(encodePositions(list)))), list);
  for (const bad of [null, {}, [1, 2, 3], [1, 2, 3, 'x']]) assert.deepEqual(decodePositions(bad), []);
});

describe('plaza', () => {
  before(reset);

  it('rejects unauthenticated, foreign and inactive-tab connections', async () => {
    const p = await newPlayer('입장');
    const playId = await play(p.cookie);
    assert.equal((await connect('', playId)).status, 401);
    assert.equal((await connect(p.cookie, 'not-a-uuid')).status, 401);
    assert.equal((await connect(p.cookie, playId, { origin: 'https://evil.test' })).status, 403);
    assert.equal((await connect(p.cookie, playId, { 'x-moratorium-proxy': 'wrong' })).status, 403);
    const ok = await connect(p.cookie, playId);
    assert.equal(ok.of('welcome')[0].players[0].id, p.character.profile.id);
    ok.ws.close();
  });

  it('uses saved identity, relays only movement and limits chat', async () => {
    const a = await newPlayer('앨리스', 'mage');
    const b = await newPlayer('바비');
    const playId = await play(a.cookie);
    const A = await connect(a.cookie, playId);
    const B = await connect(b.cookie, await play(b.cookie));
    const { profile } = a.character;
    const aid = profile.id;
    assert.equal(A.of('player_join')[0].player.nickname, '바비');

    A.ws.send(JSON.stringify({ type: 'appearance', nickname: '운영자', level: 30, appearance: { hairColor: '#00ff00' } }));
    const look = { ...profile, nickname: '운영자', level: 3, appearance: { ...profile.appearance, hairColor: '#ff0000' } };
    const saved = await call('/api/character/save', { cookie: a.cookie, body: { playId, version: 1, saveId: crypto.randomUUID(), profile: look } });
    assert.equal(saved.status, 200);
    await wait(80);
    const updates = B.of('player_update');
    assert.equal(updates.length, 1, 'only saved changes are shown to others');
    const seen = updates[0].player;
    assert.deepEqual([seen.nickname, seen.level, seen.appearance.hairColor], ['앨리스', 3, '#ff0000']);

    const me = (query: string) => call(`/api/me${query}`, { cookie: a.cookie });
    assert.equal((await me(`?play=${playId}`)).body.playing, true);
    assert.equal((await me('')).body.playing, false);

    await wait(300);
    assert.equal(B.of('tick').length, 0, 'no traffic while everyone stands still');
    A.ws.send(JSON.stringify({ type: 'move', x: 100.4, y: 'bad', facing: -1, moving: true }));
    await wait(250);
    assert.equal(B.of('tick').length, 1);
    assert.deepEqual(B.of('tick')[0].positions, [{ id: aid, x: 100, y: 470, facing: -1, moving: true }]);

    for (let i = 0; i < 20; i++) A.ws.send(JSON.stringify({ type: 'chat', text: `spam ${i}`, senderId: 'fake' }));
    await wait(150);
    assert.equal(B.of('chat').length, 5);
    assert.ok(B.of('chat').every((m) => m.message.senderId === aid && m.message.senderName === '앨리스'));

    const again = await connect(a.cookie, A.ws.url.split('play=')[1]);
    for (let i = 0; i < 5; i++) again.ws.send(JSON.stringify({ type: 'chat', text: 'after reconnect' }));
    await wait(100);
    assert.ok(B.of('chat').length <= 6, 'reconnecting must not refill the chat limit');

    for (const amount of ['abc', null, -5, 1e9]) again.ws.send(JSON.stringify({ type: 'contribute_light', amount }));
    await wait(150);
    assert.deepEqual(B.of('world_light').map((m) => m.worldResidualLight), [6740]);

    for (let i = 0; i < 300; i++) again.ws.send(JSON.stringify({ type: 'move', x: i, y: 1, moving: true }));
    await wait(200);
    assert.equal(again.closeCode, 1008);
    assert.equal(B.ws.readyState, WebSocket.OPEN);
    B.ws.close();
    await wait(50);
  });

  it('tells current pages positions in the short form, also after a save, and older pages in the long one', async () => {
    await reset();
    const [a, b, c] = [await newPlayer('걷는이'), await newPlayer('새화면'), await newPlayer('옛화면')];
    const playId = await play(a.cookie);
    const A = await connect(a.cookie, playId);
    const B = await connect(b.cookie, await play(b.cookie), {}, 0, 1, '&ticks=short');
    const C = await connect(c.cookie, await play(c.cookie));
    const { id, profile } = a.character;
    const { no } = B.of('welcome')[0].players.find((p: any) => p.id === (id ?? profile.id));
    const saved = await call('/api/character/save', { cookie: a.cookie, body: { playId, version: 1, saveId: crypto.randomUUID(), profile: { ...profile, level: 2 } } });
    assert.equal(saved.status, 200);
    await until(() => B.of('player_update').length > 0);
    assert.equal(B.of('player_update')[0].player.no, no);
    const same = await call('/api/character/save', { cookie: a.cookie, body: { playId, version: 2, saveId: crypto.randomUUID(), profile: { ...profile, level: 2, gold: 7 } } });
    assert.equal(same.status, 200);
    A.tell({ type: 'move', x: 120, y: 480, facing: 1, moving: true });
    await until(() => B.of('moved').length > 0 && C.of('tick').length > 0);
    assert.deepEqual(decodePositions(B.of('moved')[0].p), [{ no, x: 120, y: 480, facing: 1, moving: true }]);
    assert.deepEqual(C.of('tick')[0].positions, [{ id: profile.id, x: 120, y: 480, facing: 1, moving: true }]);
    assert.equal(B.of('tick').length + C.of('moved').length, 0);
    assert.equal(B.of('player_update').length, 1, 'a save that changes nothing others see is not told');
    // The first save after connecting has its fields in another order than the database gave them.
    const D = await connect(b.cookie, await play(b.cookie), {}, 0, 1, '&ticks=short');
    const again = await connect(a.cookie, playId);
    await wait(50);
    const first = await call('/api/character/save', { cookie: a.cookie, body: { playId, version: 3, saveId: crypto.randomUUID(), profile: { ...profile, level: 2, gold: 8 } } });
    assert.equal(first.status, 200);
    await wait(100);
    assert.equal(D.of('player_update').length, 0);
    again.ws.close();
    D.ws.close();
    for (const p of [A, B, C]) p.ws.close();
    await wait(50);
    await reset();
  });

  it('shows a pose to latecomers until the player walks', async () => {
    const sitter = await newPlayer('앉은이');
    const viewer = await newPlayer('구경꾼');
    const S = await connect(sitter.cookie, await play(sitter.cookie));
    const emoteSeen = async () => {
      const V = await connect(viewer.cookie, await play(viewer.cookie));
      V.ws.close();
      await wait(50);
      return V.of('welcome')[0].players.find((p: any) => p.nickname === '앉은이').emote;
    };
    S.ws.send(JSON.stringify({ type: 'emote', emote: 'sit' }));
    S.ws.send(JSON.stringify({ type: 'move', x: 300, y: 450, facing: 1, moving: false }));
    await wait(50);
    assert.equal(await emoteSeen(), 'sit');
    S.ws.send(JSON.stringify({ type: 'move', x: 310, y: 450, facing: 1, moving: true }));
    await wait(50);
    assert.equal(await emoteSeen(), null);
    S.ws.close();
    await wait(50);
    await reset();
  });

  it('moves play to the newest tab and survives the old socket closing late', async () => {
    const p = await newPlayer('두탭');
    const first = await play(p.cookie);
    const old = await connect(p.cookie, first);
    old.ws.send(JSON.stringify({ type: 'move', x: 333, y: 300, facing: 1, moving: false }));
    await wait(50);

    const same = await connect(p.cookie, first);
    assert.equal(same.of('welcome')[0].players[0].x, 333);
    await wait(80);
    assert.equal(old.closeCode, 4001);
    assert.equal(server.plaza.online(), 1);

    const second = await play(p.cookie);
    await wait(80);
    assert.equal(same.closeCode, 4001);
    assert.equal((await connect(p.cookie, first)).status, 401);
    const fresh = await connect(p.cookie, second);
    assert.equal(fresh.status, 101);
    assert.equal(server.plaza.online(), 1);
    fresh.ws.close();
  });
});

const uuid = () => crypto.randomUUID();

/** A signed-in tab that saves the way the game client does. */
async function newTab(nickname: string) {
  const p = await newPlayer(nickname);
  const start = async () => (await call('/api/play/start', { cookie: p.cookie, body: {} })).body;
  let { playId, character } = await start();
  const tab = {
    cookie: p.cookie, id: character.profile.id as string, profile: character.profile as CharacterProfile, version: character.version as number,
    get playId() { return playId as string; },
    restart: async () => { const s = await start(); playId = s.playId; return s; },
    post: (path: string, body: object) => call(path, { cookie: p.cookie, body: { playId, ...body } }),
    async save(patch: Partial<CharacterProfile> & { quests?: unknown }, saveId = uuid(), version?: number): Promise<Reply> {
      const r = await tab.post('/api/character/save', { version: version ?? tab.version, saveId, profile: { ...tab.profile, ...patch } });
      if (r.status === 200) { tab.version = r.body.version; Object.assign(tab.profile, patch); }
      return r;
    },
  };
  return tab;
}
const stored = async (id: string) => (await server.db.select().from(characters).where(eq(characters.id, id)))[0];
const gear = (id: string) => ({ ...rollEquipmentDropForZone('zone1_forest', false).item, id });

describe('saving', () => {
  before(reset);

  it('stores progress once per saveId and refuses outdated or inactive tabs', async () => {
    const t = await newTab('저장');
    const saveId = uuid();
    assert.deepEqual((await t.save({ gold: 500, quests: createQuestState() }, saveId, 1)).body, { version: 2 });
    assert.deepEqual((await t.save({ gold: 500 }, saveId, 1)).body, { version: 2 }, 'a lost reply is retried safely');
    assert.equal((await t.save({ gold: 1 }, uuid(), 1)).body.error, 'conflict');
    assert.equal((await stored(t.id)).profile.gold, 500);

    const oldPlay = t.playId;
    const again = await t.restart();
    assert.equal(again.character.profile.gold, 500);
    assert.equal(again.character.quests.version, 2);
    assert.ok(!('quests' in again.character.profile));
    const late = await call('/api/character/save', { cookie: t.cookie, body: { playId: oldPlay, version: 2, saveId: uuid(), profile: t.profile } });
    assert.equal(late.body.error, 'replaced');
  });

  it('keeps the dailies claimed today when a page from before the drawn ones saves', async () => {
    const t = await newTab('옛화면');
    const quests = assignDailies(createQuestState(), t.id, false);
    const [id] = quests.dailyIds!;
    await t.save({ quests: { ...quests, progress: { ...quests.progress, [id]: { questId: id, current: 99, claimed: true } } } });
    assert.equal((await t.save({ gold: 700, quests: createQuestState() })).status, 200);
    const { profile } = await stored(t.id);
    assert.equal(profile.gold, 700);
    assert.equal(profile.quests!.progress[id].claimed, true);
    assert.equal((await t.restart()).character.quests.progress[id].claimed, true);
  });

  it('applies only one of two simultaneous saves of the same version', async () => {
    const t = await newTab('동시저장');
    const v = t.version;
    const results = await Promise.all([1, 2, 3, 4].map((n) => t.post('/api/character/save', { version: v, saveId: uuid(), profile: { ...t.profile, gold: n } })));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409, 409, 409]);
    assert.equal((await stored(t.id)).version, v + 1);
  });

  it('rejects values that would break the game and ignores server-owned fields', async () => {
    const t = await newTab('검사');
    const item = gear('dup');
    for (const bad of [
      { gold: -1 }, { gold: 'many' }, { level: 99 }, { inventory: [item, item] }, { inventory: [{ ...item, setId: 'toString' }] }, { inventory: Array.from({ length: 61 }, (_, i) => gear(`g${i}`)) },
      { potionStock: { hp_minor: 5000 } }, { appearance: null }, { classId: 'mage' },
    ]) assert.equal((await t.save(bad as never)).status, 400, JSON.stringify(bad).slice(0, 60));
    assert.equal((await t.save({ nickname: '운영자', id: 'x', letters: [{}] } as never)).status, 200);
    const row = await stored(t.id);
    assert.equal(row.nickname, '검사');
    for (const key of ['id', 'nickname', 'letters']) assert.ok(!(key in row.profile), key);
  });

  it('stores full block and bookmark lists, which is where the game stops adding to them', async () => {
    // Frees the seats taken by the tests above.
    await reset();
    const t = await newTab('꽉찬목록');
    const { classId, level, title, appearance } = t.profile;
    const ids = (n: number) => Array.from({ length: n }, () => uuid());
    const marks = (n: number) => ids(n).map((id) => ({ id, nickname: '친구', classId, level, title, bio: '', appearance }));
    assert.equal((await t.save({ blockedIds: ids(BLOCKED_MAX), bookmarkedOcs: marks(BOOKMARKS_MAX) })).status, 200);
    assert.equal((await t.save({ blockedIds: ids(BLOCKED_MAX + 1) })).status, 400);
    assert.equal((await t.save({ bookmarkedOcs: marks(BOOKMARKS_MAX + 1) })).status, 400);
  });

  it('accepts every kind of gear the game drops, unchanged', () => {
    const zones = ['zone0_meadow', 'zone1_forest', 'zone2_river', 'zone3_wheat', 'zone4_gate', 'zone5_iris'] as const;
    const base = { ...JSON.parse(JSON.stringify(sampleProfile)) };
    for (const zone of zones) for (let i = 0; i < 40; i++) {
      const inventory = Array.from({ length: 60 }, (_, n) => ({ ...rollEquipmentDropForZone(zone, n % 2 === 0).item, id: `g${n}` }));
      const equippedGear = { ...createEmptyGear(), [EQUIP_SLOTS[i % 8]]: { ...inventory[0], id: 'worn', slot: EQUIP_SLOTS[i % 8] } };
      const result = parseProfile({ ...base, inventory, equippedGear });
      assert.ok(result.ok, JSON.stringify(result));
      assert.deepEqual(JSON.parse(JSON.stringify(result.profile.inventory)), JSON.parse(JSON.stringify(inventory)));
    }
  });

  it('renames with the same uniqueness rule, also under a race', async () => {
    const a = await newTab('이름하나');
    const b = await newTab('이름둘');
    assert.equal((await a.post('/api/character/rename', { nickname: '이름둘' })).body.error, 'nickname_taken');
    const race = await Promise.all([a, b].map((t) => t.post('/api/character/rename', { nickname: '새 이름' })));
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
  });

  it('reports time away since the last activity', async () => {
    await reset();
    const t = await newTab('휴식');
    await server.db.update(characters).set({ lastSeenAt: new Date(Date.now() - 3_600_000) });
    assert.ok(Math.abs((await t.restart()).offlineSec - 3600) < 5);
    assert.ok((await t.restart()).offlineSec > 3590, 'a lost answer must not use up the time away');
    assert.equal((await t.save({ gold: 1 })).status, 200);
    assert.ok((await t.restart()).offlineSec < 5);
  });
});

describe('mail', () => {
  let a: Awaited<ReturnType<typeof newTab>>;
  let b: typeof a;
  const draft = (to: string, items: { key: string; qty: number }[] = [], paper = 'plain') => ({ to, title: '제목', body: '본문', paper, items });
  const send = (t: typeof a, d: object, sendKey = uuid(), version = t.version) => t.post('/api/mail/send', { version, sendKey, draft: d });
  const accept = (t: typeof a, r: Reply) => { assert.equal(r.status, 200, JSON.stringify(r.body)); t.version = r.body.character.version; t.profile = r.body.character.profile; };

  before(async () => {
    await reset();
    a = await newTab('보내는이');
    b = await newTab('받는이');
    const rich = buyPaper({ ...a.profile, gold: 5000, herbs: 10, inventory: [gear('sword')] }, 'rose');
    assert.equal((await a.save(rich)).status, 200);
  });

  it('moves items, fee and paper exactly once even when replies are lost', async () => {
    const socket = await connect(b.cookie, b.playId);
    const d = draft('받는이', [{ key: 'gear/sword', qty: 1 }, { key: 'herbs', qty: 4 }], 'rose');
    const fee = mailQuote(parcels(a.profile), d.items)!.fee;
    const goldBefore = a.profile.gold;
    const sendKey = uuid();
    const before = a.version;
    const first = await send(a, d, sendKey);
    const retry = await send(a, d, sendKey, before);
    assert.deepEqual(retry.body.character, first.body.character);
    const staleProfile = a.profile;
    accept(a, retry);
    assert.deepEqual([a.profile.gold, a.profile.herbs, a.profile.inventory!.length, a.profile.papers!.rose], [goldBefore - fee, 6, 0, 0]);
    assert.equal((await server.db.select().from(letters)).length, 1);
    await wait(50);
    assert.equal(socket.of('mail').length, 1);
    socket.ws.close();

    const revive = await a.post('/api/character/save', { version: before, saveId: uuid(), profile: staleProfile });
    assert.equal(revive.body.error, 'conflict', 'an old save must not bring sent items back');

    const bVersion = b.version;
    assert.equal((await b.save({ gold: 7 })).status, 200, 'a new letter does not block the recipient from saving');
    assert.equal(b.version, bVersion + 1);
    const [letter] = (await call('/api/mail', { cookie: b.cookie })).body.letters;
    assert.equal(letter.from, '보내는이');
    assert.equal((await b.post('/api/mail/remove', { letterId: letter.id })).status, 400);
    const claim = { letterId: letter.id, version: b.version };
    const claims = await Promise.all([b.post('/api/mail/claim', claim), b.post('/api/mail/claim', claim)]);
    assert.deepEqual(claims.map((r) => r.status), [200, 200]);
    accept(b, claims[1]);
    assert.deepEqual([b.profile.herbs, b.profile.inventory!.map((g) => g.id)], [4, ['sword']]);
    assert.equal((await a.post('/api/mail/claim', { letterId: letter.id, version: a.version })).status, 404);
    for (let i = 0; i < 2; i++) assert.equal((await b.post('/api/mail/remove', { letterId: letter.id })).body.letters?.length ?? 0, 0);
  });

  it('keeps everything in place when a letter is refused', async () => {
    const before = await stored(a.id);
    for (const d of [draft('없는사람'), draft('받는이', [{ key: 'herbs', qty: 999 }]), draft('받는이', [], 'sky'), { ...draft('받는이'), title: ' ' }])
      assert.equal((await send(a, d)).status, 400);
    assert.equal((await send(a, draft('받는이'), uuid(), a.version - 1)).body.error, 'conflict');
    assert.equal((await b.save({ blockedIds: [a.id] })).status, 200);
    assert.equal((await send(a, draft('받는이'))).status, 400);
    assert.equal((await b.save({ blockedIds: [] })).status, 200);
    assert.deepEqual((await stored(a.id)).profile, before.profile);
  });

  it('handles letters to oneself and two players writing to each other', async () => {
    accept(a, await send(a, draft('보내는이', [{ key: 'herbs', qty: 2 }])));
    assert.equal(a.profile.herbs, 4);
    const own = (await call('/api/mail', { cookie: a.cookie })).body.letters[0];
    accept(a, await a.post('/api/mail/claim', { letterId: own.id, version: a.version }));
    assert.equal(a.profile.herbs, 6);
    for (let i = 0; i < 10; i++) {
      const [ra, rb] = await Promise.all([send(a, draft('받는이')), send(b, draft('보내는이'))]);
      accept(a, ra);
      accept(b, rb);
    }
  });

  it('never fills an inbox past its limit and can switch attachments off', async () => {
    await server.db.delete(letters);
    const row = { senderId: a.id, recipientId: b.id, title: 't', body: 'b', paper: 'plain', items: [] };
    await server.db.insert(letters).values(Array.from({ length: 99 }, () => ({ ...row, sendKey: uuid() })));
    const c = await newTab('셋째');
    const results = await Promise.all([send(a, draft('받는이')), send(c, draft('받는이'))]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
    results.forEach((r, i) => r.status === 200 && accept([a, c][i], r));

    await server.stop();
    server = await startServer(loadConfig({ ...env(), MAIL_ATTACHMENTS: 'off' }));
    await server.db.delete(letters);
    assert.equal((await send(a, draft('받는이', [{ key: 'herbs', qty: 1 }]))).body.error, 'attachments_off');
    accept(a, await send(a, draft('받는이')));
    await server.stop();
    server = await startServer(loadConfig(env()));
  });
});

describe('channels, reports and ranking', () => {
  before(reset);
  type Tab = Awaited<ReturnType<typeof newPlayer>> & { playId: string };
  const join = async (name: string): Promise<Tab> => {
    const p = await newPlayer(name);
    return { ...p, playId: await play(p.cookie) };
  };
  const say = async (socket: Awaited<ReturnType<typeof connect>>, payload: unknown) => {
    socket.ws.send(JSON.stringify(payload));
    await wait(150);
  };
  let a: Tab;
  let b: Tab;

  it('shows each other only the people of the same channel', async () => {
    a = await join('채널하나');
    b = await join('채널둘');
    const one = await connect(a.cookie, a.playId);
    const two = await connect(b.cookie, b.playId, {}, 0, 2);
    assert.deepEqual(two.of('welcome')[0].players.map((p: any) => p.id), [b.character.profile.id]);
    await say(one, { type: 'chat', text: '1번 채널', room: 0 });
    await say(one, { type: 'move', x: 700, y: 500, facing: 1, moving: true });
    assert.equal(two.of('chat').length + two.of('tick').length + two.of('player_join').length, 0);

    await say(two, { type: 'watch', list: 'channels' });
    assert.deepEqual(two.of('channels').at(-1).counts, [1, 1, 0, 0]);
    await say(two, { type: 'channel', channel: 1 });
    const moved = two.of('channel')[0];
    assert.equal(moved.channel, 1);
    assert.equal(moved.players.length, 2);
    assert.deepEqual(moved.recentChats.map((c: any) => c.text), ['1번 채널']);
    assert.equal(one.of('player_join').at(-1).player.id, b.character.profile.id);
    assert.deepEqual(two.of('channels').at(-1).counts, [2, 0, 0, 0]);
    await say(two, { type: 'channel', channel: 9 });
    assert.equal(two.of('channel').length, 1);
    await say(one, { type: 'channel', channel: 3 });
    assert.equal(two.of('player_leave').at(-1).id, a.character.profile.id);
    one.ws.close();
    two.ws.close();
  });

  it('keeps what a blocked player says from whoever blocked them', async () => {
    const [aid, bid] = [a.character.profile.id, b.character.profile.id];
    const one = await connect(a.cookie, a.playId, {}, 0, 4);
    let two = await connect(b.cookie, b.playId, {}, 0, 4);
    const save = (version: number, blockedIds: string[]) =>
      call('/api/character/save', { cookie: b.cookie, body: { playId: b.playId, version, saveId: crypto.randomUUID(), profile: { ...b.character.profile, blockedIds } } });
    const heard = (s: typeof one) => s.of('chat').map((m: any) => m.message.text);
    assert.equal((await save(1, [aid])).status, 200);
    await say(one, { type: 'chat', text: '들려?', room: 0 });
    await say(two, { type: 'chat', text: '응답', room: 0 });
    assert.deepEqual([heard(one), heard(two)], [['들려?', '응답'], ['응답']]);
    two.ws.close();
    await wait(50);
    two = await connect(b.cookie, b.playId, {}, 0, 4);
    assert.deepEqual(two.of('welcome')[0].recentChats.map((c: any) => c.text), ['응답'], 'nor in the history after coming back');
    assert.equal((await save(2, [])).status, 200);
    await say(one, { type: 'chat', text: '이제 들려?', room: 0 });
    assert.deepEqual(heard(two), ['이제 들려?']);
    one.ws.close();
    two.ws.close();

    const asked = await call('/api/characters/names', { cookie: b.cookie, body: { ids: [aid, bid, crypto.randomUUID()] } });
    assert.deepEqual(asked.body, { names: { [aid]: '채널하나', [bid]: '채널둘' } });
    assert.equal((await call('/api/characters/names', { body: { ids: [aid] } })).status, 401);
    assert.equal((await call('/api/characters/names', { cookie: b.cookie, body: { ids: ['x'] } })).status, 400);
    assert.deepEqual((await call('/api/characters/names', { cookie: b.cookie, body: { ids: [] } })).body, { names: {} });
  });

  it('stores a report once a day with what the reported player said', async () => {
    const report = (targetId: string, reason = 'abuse') => call('/api/report', { cookie: b.cookie, body: { playId: b.playId, targetId, reason } });
    assert.equal((await report(a.character.profile.id)).status, 200);
    assert.equal((await report(a.character.profile.id, 'spam')).status, 200);
    assert.equal((await report(b.character.profile.id)).body.error, 'invalid_target');
    assert.equal((await report(a.character.profile.id, 'nonsense')).status, 400);
    const found = await listReports(server.db, 10);
    assert.equal(found.length, 1);
    assert.deepEqual([found[0].reporter, found[0].target, found[0].reason], ['채널둘', '채널하나', 'abuse']);
    assert.deepEqual(found[0].chats.map((c) => c.text), ['1번 채널', '들려?', '이제 들려?']);
    assert.equal((await server.db.select().from(reports)).length, 1);
  });

  it('ranks each player by their fastest clear of the week', async () => {
    const clear = (p: Tab, seconds: number, bossId = 'rubric') => call('/api/raid/clear', { cookie: p.cookie, body: { playId: p.playId, bossId, seconds } });
    await clear(a, 50.2);
    await clear(b, 40);
    await clear(a, 60);
    const ranked = (await clear(a, 39.5)).body;
    assert.deepEqual(ranked.entries.map((e: any) => [e.nickname, e.clearTimeSec, e.isSelf]), [['채널하나', 39.5, true], ['채널둘', 40, false]]);
    assert.equal(ranked.entries[0].classId, 'knight');
    assert.deepEqual((await call('/api/raid/selene', { cookie: a.cookie })).body.entries, []);
    assert.equal((await clear(a, 0.2)).status, 400);
    assert.equal((await clear(a, 30, 'nobody')).status, 400);
    assert.equal((await call('/api/raid/rubric')).status, 401);
    assert.equal((await server.db.select().from(raidRecords)).length, 2);
  });
});

describe('storage', () => {
  before(reset);

  it('keeps accounts and world light across a server restart', async () => {
    const first = await newPlayer('앨리스');
    const socket = await connect(first.cookie, await play(first.cookie));
    socket.ws.send(JSON.stringify({ type: 'contribute_light', amount: 500 }));
    await wait(100);
    socket.ws.close();
    await wait(100);
    const [before] = await server.db.select().from(characters).where(eq(characters.nickname, '앨리스'));
    await server.stop();
    server = await startServer(loadConfig(env()));
    const [afterRestart] = await server.db.select().from(characters).where(eq(characters.nickname, '앨리스'));
    assert.deepEqual(afterRestart, before);
    const p = await newPlayer('재시작');
    const s = await connect(p.cookie, await play(p.cookie));
    assert.equal(s.of('welcome')[0].worldResidualLight, 6740);
    s.ws.close();
  });

  it('enforces letter rules in the database', async () => {
    const [c] = await server.db.select().from(characters);
    const letter = { senderId: c.id, recipientId: c.id, sendKey: crypto.randomUUID(), title: 't', body: 'b', paper: 'plain', items: [{ key: 'herbs', name: 'h', qty: 1 }] };
    await server.db.insert(letters).values(letter);
    await assert.rejects(server.db.insert(letters).values(letter));
    await assert.rejects(server.db.update(letters).set({ deletedAt: new Date() }));
    await server.db.update(letters).set({ claimedAt: new Date(), deletedAt: new Date() });
  });
});

async function connect25D(
  cookie: string,
  playId: string,
  { room = 0, channel = 1, field = 'solaris_plaza', mapVer = FIELD_MAPS.solaris_plaza.version }: { room?: number; channel?: number; field?: string; mapVer?: number } = {},
) {
  const ws = new WebSocket(
    `ws://127.0.0.1:${server.port}/plaza?play=${playId}&room=${room}&channel=${channel}&fieldMode=25d&field=${encodeURIComponent(field)}&mapVer=${mapVer}`,
    { headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie, 'x-moratorium-client-ip': `10.2.0.${++ipCounter}` } },
  );
  const messages: any[] = [];
  const state = { ws, messages, status: 101, closeCode: 0, of: (type: string) => messages.filter((m) => m.type === type) };
  ws.on('message', (d) => messages.push(JSON.parse(String(d))));
  ws.on('close', (code) => (state.closeCode = code));
  ws.on('error', () => {});
  await new Promise<void>((resolve) => {
    ws.once('unexpected-response', (_q, res) => { state.status = res.statusCode ?? 0; res.resume(); resolve(); });
    ws.once('open', () => resolve());
  });
  await wait(80);
  return state;
}

describe('plaza 2.5d', () => {
  before(reset);

  it('T01 & T02 isolates 2D vs 2.5D on the same channel but shares inn rooms', async () => {
    const legacy = await newPlayer('구광장');
    const modern = await newPlayer('신광장');
    const L = await connect(legacy.cookie, await play(legacy.cookie));
    const M = await connect25D(modern.cookie, await play(modern.cookie));

    assert.equal(L.of('welcome')[0].fieldMode, 'legacy2d');
    const mw = M.of('welcome')[0];
    assert.equal(mw.fieldMode, 'field25d');
    assert.equal(mw.fieldId, 'solaris_plaza');
    assert.equal(mw.mapVersion, FIELD_MAPS.solaris_plaza.version);
    assert.deepEqual(mw.self, { x: 0, y: 400, facing: 1 });
    assert.equal(mw.players.length, 1, 'must not see legacy2d player on same channel');
    assert.equal(L.of('player_join').length, 0);

    L.ws.send(JSON.stringify({ type: 'chat', text: '구버전 말', room: 0 }));
    await wait(80);
    assert.equal(M.of('chat').length, 0);

    // Both enter inn room 1 and share the same room
    M.ws.send(JSON.stringify({ type: 'inn_rent', room: 1, hours: 1 }));
    await wait(120);
    assert.equal(M.of('place').at(-1).room.room, 1);
    assert.equal(M.of('place').at(-1).fieldMode, 'legacy2d');
    L.ws.send(JSON.stringify({ type: 'inn_enter', room: 1 }));
    await wait(120);
    assert.equal(L.of('place').at(-1).players.length, 2, 'inn rooms must be shared across modes');

    // T03: Exit inn back to 2.5D plaza -> spawns at fromInn
    M.ws.send(JSON.stringify({ type: 'inn_leave' }));
    await wait(120);
    const out = M.of('place').at(-1);
    assert.equal(out.fieldMode, 'field25d');
    assert.deepEqual({ x: out.self.x, y: out.self.y }, { x: FIELD_MAPS.solaris_plaza.spawns.fromInn.x, y: FIELD_MAPS.solaris_plaza.spawns.fromInn.z });
    assert.equal(out.players.length, 1);

    L.ws.close();
    M.ws.close();
    await wait(50);
  });

  it('validates 2.5D moves, rejects stale placeSeq/collision/speed, and applies stop pose', async () => {
    const p = await newPlayer('검증자');
    const c = await connect25D(p.cookie, await play(p.cookie));
    const w = c.of('welcome')[0];
    const placeSeq = w.placeSeq;

    // Valid move south from (0, 400) -> (0, 445)
    c.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: 1, x: 0, y: 445, facing: 1, moving: true }));
    await wait(120);
    assert.equal(c.of('pos_correct').length, 0);

    // Stale placeSeq stop packet must be ignored completely
    c.ws.send(JSON.stringify({ type: 'move', placeSeq: placeSeq - 1, seq: 2, x: 0, y: 445, facing: -1, moving: false }));
    await wait(80);
    assert.equal(c.of('pos_correct').length, 0);

    // Collision move into fountain (0, 0) with moving:false -> rejected with pos_correct & moving=false applied
    c.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: 2, x: 0, y: 0, facing: -1, moving: false }));
    await wait(80);
    const col = c.of('pos_correct').at(-1);
    assert.equal(col.reason, 'collision');
    assert.equal(col.ackSeq, 2);
    assert.equal(col.x, 0);
    assert.equal(col.y, 445);
    assert.equal(col.moving, false);
    assert.equal(col.facing, -1);

    // Speed cheat teleport (1800, 445) -> rejected with pos_correct
    c.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: 3, x: 1800, y: 445, facing: 1, moving: true }));
    await wait(80);
    const spd = c.of('pos_correct').at(-1);
    assert.equal(spd.reason, 'speed');
    assert.equal(spd.x, 0);
    assert.equal(spd.y, 445);

    // Invalid float wire coord -> rejected with coord
    c.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: 4, x: 10.5, y: 445, facing: 1, moving: true }));
    await wait(80);
    assert.equal(c.of('pos_correct').at(-1).reason, 'coord');

    c.ws.close();
    await wait(50);
  });

  it('allows double-tap run speed at 10Hz without correction, but still rejects faster movement', async () => {
    const map = FIELD_MAPS.solaris_plaza;
    const stepWire = Math.round(map.walkSpeed * FIELD_RUN_SPEED_MULT * map.units * 0.1); // one 100 ms tick at run speed
    const p = await newPlayer('달리기');
    const c = await connect25D(p.cookie, await play(p.cookie));
    const placeSeq = c.of('welcome')[0].placeSeq;
    let seq = 0;
    let x = 0;
    let dir = 1;
    const step = async (len: number) => {
      x += dir * len;
      if (x < 0 || x > len * 2) { dir = -dir; x += dir * len * 2; }
      c.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: ++seq, x, y: 400, facing: dir, moving: true }));
      await wait(100);
    };

    for (let i = 0; i < 10; i++) await step(stepWire);
    assert.equal(c.of('pos_correct').length, 0, 'run speed must not be pulled back');

    // 2.5x the run speed, sustained: the budget runs out and the server refuses.
    for (let i = 0; i < 12; i++) await step(Math.round(stepWire * 2.5));
    assert.ok(c.of('pos_correct').some((m: any) => m.reason === 'speed'), 'much faster than running is a speed violation');

    c.ws.close();
    await wait(50);
  });

  it('T04, T08, T09 & T14 handle dungeon return, reconnect restore, mapVer mismatch, and bad field fallback', async () => {
    const p = await newPlayer('복구자');
    const pPlay = await play(p.cookie);
    const s1 = await connect25D(p.cookie, pPlay);
    const seq1 = s1.of('welcome')[0].placeSeq;

    // Move to (45, 400) and close cleanly
    s1.ws.send(JSON.stringify({ type: 'move', placeSeq: seq1, seq: 1, x: 45, y: 400, facing: 1, moving: false }));
    await wait(80);
    s1.ws.close();
    await wait(100);

    // T08: Same playId + same mapVer restores (45, 400)
    const s2 = await connect25D(p.cookie, pPlay);
    assert.deepEqual(s2.of('welcome')[0].self, { x: 45, y: 400, facing: 1 });

    // T04: Enter solo dungeon and return -> receives place with fresh placeSeq and 2.5D safe spawn
    const seqBefore = s2.of('welcome')[0].placeSeq;
    s2.ws.send(JSON.stringify({ type: 'solo_dungeon', zoneId: 'zone1_forest' }));
    await wait(80);
    s2.ws.send(JSON.stringify({ type: 'party_leave' }));
    await wait(100);
    const ret = s2.of('place').at(-1);
    assert.equal(ret.fieldMode, 'field25d');
    assert.ok(ret.placeSeq > seqBefore);
    assert.deepEqual({ x: ret.self.x, y: ret.self.y }, { x: 0, y: 400 });
    s2.ws.close();
    await wait(80);

    // T09: Mismatched mapVersion falls back to legacy2d safely
    const badVer = await connect25D(p.cookie, pPlay, { mapVer: 999 });
    assert.equal(badVer.of('welcome')[0].fieldMode, 'legacy2d');
    badVer.ws.close();

    // T14: Unknown field id falls back to legacy2d safely
    const badField = await connect25D(p.cookie, pPlay, { field: 'nonexistent_field' });
    assert.equal(badField.of('welcome')[0].fieldMode, 'legacy2d');
    badField.ws.close();
    await wait(50);
  });

  it('T11 & T12 protect outdoor channel switch and async inn rental race during dungeon entry', async () => {
    const p = await newPlayer('전환자');
    const s = await connect25D(p.cookie, await play(p.cookie));
    const seq1 = s.of('welcome')[0].placeSeq;

    // T12: Channel switch increments placeSeq so stale channel move is dropped
    s.ws.send(JSON.stringify({ type: 'channel', channel: 2 }));
    await wait(80);
    const ch = s.of('channel').at(-1);
    assert.equal(ch.channel, 2);
    assert.ok(ch.placeSeq > seq1);
    s.ws.send(JSON.stringify({ type: 'move', placeSeq: seq1, seq: 1, x: 45, y: 400, facing: 1, moving: true }));
    await wait(80);
    assert.equal(s.of('pos_correct').length, 0);

    // T11: Rent inn room and immediately enter dungeon -> dungeon state must not be overwritten by moveTo(room)
    s.ws.send(JSON.stringify({ type: 'inn_rent', room: 2, hours: 1 }));
    s.ws.send(JSON.stringify({ type: 'solo_dungeon', zoneId: 'zone1_forest' }));
    await wait(150);
    assert.equal(s.of('place').length, 0, 'stale async inn_rent must not yank player out of dungeon');

    // User-initiated inn_enter/inn_leave while in dungeon must be blocked
    s.ws.send(JSON.stringify({ type: 'inn_enter', room: 2 }));
    s.ws.send(JSON.stringify({ type: 'inn_leave' }));
    await wait(80);
    assert.equal(s.of('place').length, 0, 'dungeon players must not switch inn rooms directly');

    // Invalid seq values (duplicate, negative, float, > MAX_SAFE_INTEGER) must be ignored
    s.ws.send(JSON.stringify({ type: 'party_leave' }));
    await wait(100);
    const seq2 = s.of('place').at(-1).placeSeq;
    s.ws.send(JSON.stringify({ type: 'move', placeSeq: seq2, seq: 5, x: 0, y: 400, facing: 1, moving: false }));
    for (const badSeq of [5, 4, -1, 6.5, Number.MAX_SAFE_INTEGER + 10]) {
      s.ws.send(JSON.stringify({ type: 'move', placeSeq: seq2, seq: badSeq, x: 45, y: 400, facing: 1, moving: true }));
    }
    await wait(80);
    assert.equal(s.of('pos_correct').length, 0);

    // Exhaust move rate limit then send stop with invalid delta -> stop still emits pos_correct (reason: rate)
    for (let i = 0; i < 35; i++) {
      s.ws.send(JSON.stringify({ type: 'move', placeSeq: seq2, seq: 10 + i, x: 45, y: 400, facing: 1, moving: true }));
    }
    s.ws.send(JSON.stringify({ type: 'move', placeSeq: seq2, seq: 50, x: 100, y: 400, facing: -1, moving: false }));
    await wait(100);
    const rateStop = s.of('pos_correct').find((m: any) => m.reason === 'rate');
    assert.ok(rateStop, 'rate-limited stop must still send pos_correct');
    assert.equal(rateStop.moving, false);
    assert.equal(rateStop.facing, -1);

    s.ws.close();
    await wait(50);
  });

  it('T08b clears reconnect position cache on different playId replacement and channel mismatch', async () => {
    await reset();
    const p = await newPlayer('교체자');
    const play1 = await play(p.cookie);
    const s1 = await connect25D(p.cookie, play1, { channel: 1 });
    s1.ws.send(JSON.stringify({ type: 'move', placeSeq: s1.of('welcome')[0].placeSeq, seq: 1, x: 45, y: 400, facing: 1, moving: false }));
    await wait(80);
    s1.ws.close();
    await wait(80);

    // Different channel spawns at default instead of channel 1 position
    const otherCh = await connect25D(p.cookie, play1, { channel: 2 });
    assert.deepEqual(otherCh.of('welcome')[0].self, { x: 0, y: 400, facing: 1 });
    otherCh.ws.send(JSON.stringify({ type: 'move', placeSeq: otherCh.of('welcome')[0].placeSeq, seq: 1, x: 45, y: 400, facing: 1, moving: false }));
    await wait(80);
    otherCh.ws.close();
    await wait(80);

    // New playId starts fresh at default spawn
    const play2 = await play(p.cookie);
    const s2 = await connect25D(p.cookie, play2, { channel: 2 });
    assert.deepEqual(s2.of('welcome')[0].self, { x: 0, y: 400, facing: 1 });
    s2.ws.close();
    await wait(50);
  });
});

describe('life profile fields', () => {
  before(reset);

  it('keeps the restaurant serving, ingredients and meal after reconnecting', async () => {
    const t = await newTab('식당저장');
    const materials = { wheat_grain: 3, fresh_milk: 1, amber_carrot: 1, golden_butter: 1, salt: 1 };
    const bread = plateDish({ ...t.profile, lifeMaterials: materials }, 'food_milk_bread')!;
    const stew = plateDish(bread, 'food_carrot_stew')!;
    const meal = foodChange(stew, 'eat', 'food_milk_bread', 1, Date.now())!;
    assert.equal((await t.save(meal)).status, 200);
    const { character } = await t.restart();
    assert.deepEqual(character.profile.lifeMaterials, { wheat_grain: 1 });
    assert.equal(character.profile.foodStock.food_carrot_stew, 1);
    assert.equal(character.profile.foodStock.food_milk_bread ?? 0, 0);
    assert.deepEqual(character.profile.activeBuff, meal.activeBuff);
  });

  it('keeps grilled fish and takes only the fish and wood the cook picked', async () => {
    const t = await newTab('생선저장');
    const materials = { silver_crucian: 2, golden_carp: 1, pine_log: 2, oak_log: 1, salt: 1 };
    const fish = plateDish({ ...t.profile, lifeMaterials: materials }, 'food_grilled_fish', { fish: 'golden_carp', wood: 'oak_log' })!;
    assert.equal((await t.save(fish)).status, 200);
    const { character } = await t.restart();
    assert.deepEqual(character.profile.lifeMaterials, { silver_crucian: 2, pine_log: 2 });
    assert.equal(character.profile.foodStock.food_grilled_fish, 1);
  });

  it('saves and loads life level, exp and materials, stripping unknown material keys', async () => {
    const t = await newTab('생활저장');
    assert.equal(t.profile.lifeLevel, 1);
    const ok = await t.save({ lifeLevel: 5, lifeExp: 120, lifeMaterials: { copper_ore: 12, iron_ore: 3, mystery_ore: 99, sun_crystal: 0 } });
    assert.equal(ok.status, 200);
    const row = await stored(t.id);
    assert.equal(row.profile.lifeLevel, 5);
    assert.equal(row.profile.lifeExp, 120);
    assert.deepEqual(row.profile.lifeMaterials, { copper_ore: 12, iron_ore: 3 });
    const again = await t.restart();
    assert.equal(again.character.profile.lifeLevel, 5);
    assert.deepEqual(again.character.profile.lifeMaterials, { copper_ore: 12, iron_ore: 3 });
  });

  it('keeps the four licences apart and starts them from the old shared level', async () => {
    const t = await newTab('면허저장');
    const licenses = { mining: { level: 3, exp: 10 }, logging: { level: 1, exp: 0 }, farming: { level: 9, exp: 2 }, fishing: { level: 30, exp: 0 }, ranching: { level: 2, exp: 4 }, cooking: { level: 1, exp: 0 } };
    assert.equal((await t.save({ lifeLicenses: licenses })).status, 200);
    assert.deepEqual((await stored(t.id)).profile.lifeLicenses, licenses);
    assert.deepEqual((await t.restart()).character.profile.lifeLicenses, licenses);
    assert.equal((await t.save({ lifeLicenses: { ...licenses, mining: { level: 31, exp: 0 } } })).status, 400);
    assert.equal((await t.save({ lifeLicenses: { ...licenses, mining: { level: 2, exp: 9999 } } })).status, 200);
    assert.deepEqual((await stored(t.id)).profile.lifeLicenses!.mining, { level: 2, exp: 109 }, 'exp stays below the bar');
    const old = JSON.parse(JSON.stringify(sampleProfile));
    delete old.lifeLicenses;
    const result = parseProfile({ ...old, lifeLevel: 4, lifeExp: 7 });
    assert.ok(result.ok);
    const { ranching, cooking, ...shared } = result.profile.lifeLicenses!;
    for (const l of Object.values(shared)) assert.deepEqual(l, { level: 4, exp: 7 });
    for (const l of [ranching, cooking]) assert.deepEqual(l, { level: 1, exp: 0 }, 'newer than the shared level');
  });

  it('gives EXP earned on a page from before licences to all four', async () => {
    const t = await newTab('옛화면');
    const licenses = { mining: { level: 3, exp: 10 }, logging: { level: 1, exp: 0 }, farming: { level: 1, exp: 20 }, fishing: { level: 30, exp: 0 }, ranching: { level: 1, exp: 0 }, cooking: { level: 1, exp: 0 } };
    await t.save({ lifeLicenses: licenses });
    // It knows only the shared level: Lv.1 0/60 -> Lv.2 15/110 is 75 EXP.
    await t.save({ lifeLicenses: licenses, lifeLevel: 2, lifeExp: 15 });
    const want = { mining: { level: 3, exp: 85 }, logging: { level: 2, exp: 15 }, farming: { level: 2, exp: 35 }, fishing: { level: 30, exp: 0 }, ranching: { level: 1, exp: 0 }, cooking: { level: 1, exp: 0 } };
    assert.deepEqual((await stored(t.id)).profile.lifeLicenses, want);
    // A page that never received licences: they simply follow the shared level, without counting twice.
    const u = await newTab('더옛화면');
    await u.save({ lifeLicenses: undefined, lifeLevel: 2, lifeExp: 15 });
    await u.save({ lifeLicenses: undefined, lifeLevel: 2, lifeExp: 40 });
    const { ranching: _ranching, cooking: _cooking, ...shared } = (await stored(u.id)).profile.lifeLicenses!;
    for (const l of Object.values(shared)) assert.deepEqual(l, { level: 2, exp: 40 });
  });

  it('saves and loads logging materials', async () => {
    await reset();
    const t = await newTab('벌목저장');
    const ok = await t.save({ lifeMaterials: { pine_log: 7, sun_heartwood: 2, amber_sap: 0 } });
    assert.equal(ok.status, 200);
    assert.deepEqual((await stored(t.id)).profile.lifeMaterials, { pine_log: 7, sun_heartwood: 2 });
    const again = await t.restart();
    assert.deepEqual(again.character.profile.lifeMaterials, { pine_log: 7, sun_heartwood: 2 });
  });

  it('clamps out-of-range exp and rejects impossible levels or stacks', async () => {
    const t = await newTab('생활검사');
    assert.equal((await t.save({ lifeLevel: 31 })).status, 400);
    assert.equal((await t.save({ lifeLevel: 0 })).status, 400);
    assert.equal((await t.save({ lifeMaterials: { copper_ore: 10_000 } })).status, 400);
    assert.equal((await t.save({ lifeMaterials: { copper_ore: -1 } })).status, 400);
    assert.equal((await t.save({ lifeLevel: 2, lifeExp: 99_999 })).status, 200);
    assert.equal((await stored(t.id)).profile.lifeExp, 109, 'exp stays below the Lv.2 bar (110)');
    assert.equal((await t.save({ lifeLevel: 30, lifeExp: 500 })).status, 200);
    assert.equal((await stored(t.id)).profile.lifeExp, 0, 'max level pins exp to 0');
  });

  it('loads an old profile without life fields cleanly', () => {
    const old = JSON.parse(JSON.stringify(sampleProfile));
    for (const key of ['lifeLevel', 'lifeExp', 'lifeMaterials']) delete old[key];
    const result = parseProfile(old);
    assert.ok(result.ok, JSON.stringify(result));
    assert.equal(result.profile.lifeLevel, 1);
    assert.equal(result.profile.lifeExp, 0);
    assert.deepEqual(result.profile.lifeMaterials, {});
  });
});

describe('field switching', () => {
  before(reset);
  const enter = (c: { ws: WebSocket }, fieldId: unknown, extra: object = {}) => c.ws.send(JSON.stringify({ type: 'field_enter', fieldId, mapVersion: FIELD_MAPS[fieldId as keyof typeof FIELD_MAPS]?.version, ...extra }));
  const mine = FIELD_MAPS.solaris_mine;
  /** Two steps inside the mine, and one through its exit gate. */
  const { x: spawnX, z: spawnZ } = mine.spawns.default;
  const inMineAt = { x: spawnX + 45, y: spawnZ + 20 };
  const throughGate = { x: spawnX + 45, y: spawnZ - 240 };

  it('moves between solaris_plaza and solaris_mine with isolated spots and a fresh placeSeq', async () => {
    const a = await newPlayer('광장주민');
    const b = await newPlayer('광부');
    const A = await connect25D(a.cookie, await play(a.cookie));
    const bPlay = await play(b.cookie);
    const B = await connect25D(b.cookie, bPlay);
    const oldSeq = B.of('welcome')[0].placeSeq;
    assert.equal(A.of('player_join').length, 1, 'A sees B arriving in the plaza');

    enter(B, 'solaris_mine');
    await wait(120);
    const inMine = B.of('place').at(-1);
    assert.equal(inMine.fieldMode, 'field25d');
    assert.equal(inMine.fieldId, 'solaris_mine');
    assert.equal(inMine.mapVersion, mine.version);
    assert.ok(inMine.placeSeq > oldSeq);
    assert.deepEqual(inMine.self, { x: mine.spawns.default.x, y: mine.spawns.default.z, facing: 1 });
    assert.deepEqual(inMine.players.map((x: any) => x.id), [b.character.profile.id], 'only the miner stands in the mine');
    assert.ok(A.of('player_leave').some((m) => m.id === b.character.profile.id), 'A saw B leave');

    // A move stamped with the plaza placeSeq is stale and ignored.
    B.ws.send(JSON.stringify({ type: 'move', placeSeq: oldSeq, seq: 1, x: 45, y: -460, facing: 1, moving: true }));
    await wait(80);
    assert.equal(B.of('pos_correct').length, 0);
    B.ws.send(JSON.stringify({ type: 'move', placeSeq: inMine.placeSeq, seq: 1, ...inMineAt, facing: 1, moving: false }));
    await wait(80);
    assert.equal(B.of('pos_correct').length, 0, 'a mine move with the new placeSeq is accepted');
    B.ws.send(JSON.stringify({ type: 'move', placeSeq: inMine.placeSeq, seq: 2, ...throughGate, facing: 1, moving: false }));
    await wait(80);
    assert.equal(B.of('pos_correct').at(-1).reason, 'collision', 'the exit arch blocks walking through it');

    // Chat does not cross fields.
    B.ws.send(JSON.stringify({ type: 'chat', text: '광산 안', room: 0, placeSeq: inMine.placeSeq }));
    await wait(80);
    assert.equal(A.of('chat').length, 0);
    assert.equal(B.of('chat').length, 1);

    // Idempotent re-entry replies with the same place and does not bump placeSeq.
    enter(B, 'solaris_mine');
    await wait(80);
    assert.equal(B.of('place').at(-1).placeSeq, inMine.placeSeq);
    assert.equal(B.of('place').length, 2);

    // Reconnecting keeps the player in the mine at their last confirmed position.
    B.ws.close();
    await wait(100);
    const B2 = await connect25D(b.cookie, bPlay, { field: 'solaris_mine', mapVer: mine.version });
    const w = B2.of('welcome')[0];
    assert.equal(w.fieldId, 'solaris_mine');
    assert.equal(w.self.x, inMineAt.x);
    assert.equal(w.self.y, inMineAt.y);

    // Back to the plaza: spawns at the plaza default and A sees B again.
    enter(B2, 'solaris_plaza');
    await wait(120);
    const back = B2.of('place').at(-1);
    assert.equal(back.fieldId, 'solaris_plaza');
    assert.deepEqual({ x: back.self.x, y: back.self.y }, { x: 0, y: 400 });
    assert.equal(back.players.length, 2, 'A and B share the plaza again');
    assert.ok(A.of('player_join').length >= 2);

    // The legacy plaza is allowed only for solaris_plaza.
    enter(B2, 'solaris_mine', { legacy2d: true });
    await wait(80);
    assert.equal(B2.of('field_refused').at(-1).reason, 'invalid');
    enter(B2, 'solaris_plaza', { legacy2d: true });
    await wait(120);
    assert.equal(B2.of('place').at(-1).fieldMode, 'legacy2d');
    assert.equal(A.of('player_leave').length >= 2, true);

    A.ws.close();
    B2.ws.close();
    await wait(50);
  });

  it('moves plaza -> lumber -> reconnect in lumber -> mine -> plaza', async () => {
    await reset();
    const lumber = FIELD_MAPS.solaris_lumber;
    const p = await newPlayer('벌목꾼');
    const pPlay = await play(p.cookie);
    const P = await connect25D(p.cookie, pPlay);
    enter(P, 'solaris_lumber');
    await wait(120);
    const inLumber = P.of('place').at(-1);
    assert.equal(inLumber.fieldMode, 'field25d');
    assert.equal(inLumber.fieldId, 'solaris_lumber');
    assert.equal(inLumber.mapVersion, lumber.version);
    assert.deepEqual(inLumber.self, { x: lumber.spawns.default.x, y: lumber.spawns.default.z, facing: 1 });

    P.ws.close();
    await wait(100);
    const P2 = await connect25D(p.cookie, pPlay, { field: 'solaris_lumber', mapVer: lumber.version });
    assert.equal(P2.of('welcome')[0].fieldId, 'solaris_lumber');

    enter(P2, 'solaris_mine');
    await wait(120);
    assert.equal(P2.of('place').at(-1).fieldId, 'solaris_mine');
    enter(P2, 'solaris_lumber');
    await wait(120);
    assert.equal(P2.of('place').at(-1).fieldId, 'solaris_lumber');
    enter(P2, 'solaris_plaza');
    await wait(120);
    assert.equal(P2.of('place').at(-1).fieldId, 'solaris_plaza');
    P2.ws.close();
    await wait(50);
  });

  it('round-trips legacy plaza -> mine -> legacy plaza and keeps the mine across a reconnect', async () => {
    await reset();
    const l = await newPlayer('레거시광부');
    const lPlay = await play(l.cookie);
    const L = await connect(l.cookie, lPlay);
    assert.equal(L.of('welcome')[0].fieldMode ?? 'legacy2d', 'legacy2d');

    enter(L, 'solaris_mine');
    await wait(120);
    const inMine = L.of('place').at(-1);
    assert.equal(inMine.fieldMode, 'field25d');
    assert.equal(inMine.fieldId, 'solaris_mine');

    // A reconnect from a legacy-origin session that stands in the mine stays in the mine.
    L.ws.close();
    await wait(100);
    const L2 = await connect25D(l.cookie, lPlay, { field: 'solaris_mine', mapVer: mine.version });
    assert.equal(L2.of('welcome')[0].fieldId, 'solaris_mine');

    // A duplicate field_enter replies with the same place, and the next move (seq continues) is accepted.
    const mineSeq = L2.of('welcome')[0].placeSeq;
    L2.ws.send(JSON.stringify({ type: 'move', placeSeq: mineSeq, seq: 1, ...inMineAt, facing: 1, moving: false }));
    await wait(80);
    enter(L2, 'solaris_mine');
    await wait(80);
    assert.equal(L2.of('place').at(-1)?.placeSeq ?? mineSeq, mineSeq, 'same place, same placeSeq');
    L2.ws.send(JSON.stringify({ type: 'move', placeSeq: mineSeq, seq: 2, x: inMineAt.x + 5, y: inMineAt.y, facing: 1, moving: false }));
    await wait(80);
    assert.equal(L2.of('pos_correct').length, 0, 'the next move after a duplicate field_enter is accepted');

    // Back to the legacy plaza: the reply carries no fieldId (the client treats that as the plaza).
    enter(L2, 'solaris_plaza', { legacy2d: true });
    await wait(120);
    const back = L2.of('place').at(-1);
    assert.equal(back.fieldMode, 'legacy2d');
    assert.equal(back.fieldId, undefined, 'a legacy plaza reply omits fieldId');
    L2.ws.close();
    await wait(50);
  });

  it('walks a route to a passage, and only someone standing at it may use it', async () => {
    await reset();
    const map = FIELD_MAPS.solaris_fishing;
    const [warp] = map.layout!.warps;
    const c = await newPlayer('동굴탐험가');
    const C = await connect25D(c.cookie, await play(c.cookie));
    enter(C, 'solaris_fishing');
    await wait(120);
    const { placeSeq } = C.of('place').at(-1);
    const warpNow = (id: unknown, seq = placeSeq) => C.ws.send(JSON.stringify({ type: 'field_warp', warp: id, placeSeq: seq }));

    warpNow(warp.id);
    await wait(80);
    assert.equal(C.of('place').length, 1, 'too far away');

    // The same route the client walks, at walking speed and in its 10 Hz steps.
    let at = { x: map.spawns.default.x / map.units, z: map.spawns.default.z / map.units };
    let seq = 0;
    for (const next of findFieldPath(map, at, warp.a)!) {
      for (let left = Math.hypot(next.x - at.x, next.z - at.z); left > 0.05; left = Math.hypot(next.x - at.x, next.z - at.z)) {
        const k = Math.min(1, 0.45 / left);
        at = { x: at.x + (next.x - at.x) * k, z: at.z + (next.z - at.z) * k };
        C.ws.send(JSON.stringify({ type: 'move', placeSeq, seq: ++seq, x: Math.round(at.x * map.units), y: Math.round(at.z * map.units), facing: 1, moving: true }));
        await wait(100);
      }
    }
    assert.equal(C.of('pos_correct').length, 0, 'the server accepts every step of the route');

    warpNow('nope');
    warpNow(warp.id, placeSeq - 1);
    await wait(80);
    assert.equal(C.of('place').length, 1, 'unknown passages and stale requests are ignored');
    warpNow(warp.id);
    await wait(80);
    const below = C.of('place').at(-1);
    assert.equal(C.of('place').length, 2);
    assert.equal(below.fieldId, 'solaris_fishing');
    assert.ok(below.placeSeq > placeSeq, 'moves sent before the passage no longer count');
    assert.ok(Math.hypot(below.self.x / map.units - warp.b.x, below.self.y / map.units - warp.b.z) < 2.6);
    C.ws.close();
    await wait(50);
  });

  it('refuses field changes from the inn, dungeons, invalid ids and floods', async () => {
    await reset();
    const inn = await newPlayer('여관손님');
    const dun = await newPlayer('던전손님');
    const flood = await newPlayer('연타손님');

    const I = await connect25D(inn.cookie, await play(inn.cookie));
    I.ws.send(JSON.stringify({ type: 'inn_rent', room: 1, hours: 1 }));
    await wait(150);
    assert.equal(I.of('place').at(-1).room.room, 1);
    enter(I, 'solaris_mine');
    await wait(80);
    assert.equal(I.of('field_refused').at(-1).reason, 'inn');
    I.ws.close();

    const D = await connect25D(dun.cookie, await play(dun.cookie));
    D.ws.send(JSON.stringify({ type: 'solo_dungeon', zoneId: 'zone1_forest' }));
    await wait(150);
    enter(D, 'solaris_mine');
    await wait(80);
    assert.equal(D.of('field_refused').at(-1).reason, 'dungeon');
    D.ws.close();

    const F = await connect25D(flood.cookie, await play(flood.cookie));
    for (const bad of ['nope', 42, null, '__proto__', 'toString']) enter(F, bad);
    await wait(120);
    assert.deepEqual(F.of('field_refused').map((m) => m.reason), ['invalid', 'invalid', 'invalid', 'invalid', 'invalid']);
    assert.equal(F.of('place').length, 0, 'an invalid request changes nothing');
    // Pages from before a map changed: the new map is closed to them, the plaza is not.
    enter(F, 'solaris_mine', { mapVersion: undefined });
    enter(F, 'solaris_mine', { mapVersion: 1 });
    enter(F, 'solaris_plaza', { mapVersion: undefined });
    await wait(120);
    assert.deepEqual(F.of('field_refused').slice(5).map((m) => m.reason), ['outdated', 'outdated']);
    assert.equal(F.of('place').length, 1);
    await wait(1200);
    for (let i = 0; i < 25; i++) enter(F, 'solaris_mine');
    await wait(200);
    assert.ok(F.of('field_refused').some((m) => m.reason === 'busy'), 'a flood of field_enter is rate limited');
    F.ws.close();
    await wait(50);
  });
});

describe('social farm', () => {
  type P = { cookie: string; playId: string; nick: string };
  let A: P;
  let B: P;
  let seq = 0;

  const setGold = (nick: string, gold: number) =>
    server.db.execute(sql`update characters set profile = jsonb_set(profile, '{gold}', to_jsonb(${gold}::int)) where nickname = ${nick}`);
  const act = (action: string, p: P, plotIndex: number, extra: Record<string, unknown> = {}) =>
    call(`/api/farm/${action}`, {
      cookie: p.cookie,
      body: {
        playId: p.playId,
        plotIndex,
        actionId: crypto.randomUUID(),
        ...(action === 'buy' && !('expectedPrice' in extra) ? { expectedPrice: 3000 } : {}),
        ...extra,
      },
    });
  const state = async (p: P) => (await call('/api/farm/state', { cookie: p.cookie })).body;
  const tileRow = async (plotIndex: number, tileIndex: number) =>
    (await server.db.select().from(farmTiles).where(and(eq(farmTiles.plotIndex, plotIndex), eq(farmTiles.tileIndex, tileIndex))))[0];
  const plotRow = async (plotIndex: number) => (await server.db.select().from(farmPlots).where(eq(farmPlots.plotIndex, plotIndex)))[0];
  const patchTile = (plotIndex: number, tileIndex: number, set: Partial<typeof farmTiles.$inferInsert>) =>
    server.db.update(farmTiles).set(set).where(and(eq(farmTiles.plotIndex, plotIndex), eq(farmTiles.tileIndex, tileIndex)));
  const goldOf = async (nick: string) => (await server.db.select().from(characters).where(eq(characters.nickname, nick)))[0].profile.gold;
  const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);

  async function player(prefix: string): Promise<P> {
    const nick = `${prefix}${++seq}`;
    const { cookie } = await newPlayer(nick);
    return { cookie, playId: await play(cookie), nick };
  }
  /** One tile takes FARM_TILL_HITS_REQUIRED hits to till. */
  async function tillFully(owner: P, plotIndex: number, tileIndex: number) {
    let last: Awaited<ReturnType<typeof act>> | undefined;
    for (let hit = 0; hit < FARM_TILL_HITS_REQUIRED; hit++) {
      last = await act('till', owner, plotIndex, { tileIndex });
      assert.equal(last.status, 200, JSON.stringify(last.body));
    }
    return last!;
  }
  /** Fills the watering can at the well (no plot involved). */
  const well = (p: P, actionId: string = crypto.randomUUID()) => call('/api/farm/well', { cookie: p.cookie, body: { playId: p.playId, actionId } });
  /** Buys a plot, tills tile 0 and plants wheat on it. */
  async function plantedPlot(owner: P, plotIndex = 0) {
    await setGold(owner.nick, 100_000);
    assert.equal((await act('buy', owner, plotIndex)).status, 200);
    await tillFully(owner, plotIndex, 0);
    assert.equal((await act('plant', owner, plotIndex, { tileIndex: 0, cropId: 'sun_wheat' })).status, 200);
  }

  beforeEach(async () => {
    await reset();
    await ensureFarmPlotsInitialized(server.db);
    A = await player('농부');
    B = await player('이웃');
  });

  it('serves 56 plots with 504 tiles, nicknames and isMine, never a raw owner id', async () => {
    await setGold(A.nick, 5000);
    assert.equal((await act('buy', A, 3)).status, 200);
    const mine = await state(A);
    assert.equal(mine.plots.length, 56);
    assert.equal(mine.plots.reduce((n: number, p: any) => n + p.tiles.length, 0), 56 * 9);
    assert.deepEqual([mine.waterLeft, mine.waterCap], [0, FARM_WATER_CAN_CAPACITY]);
    const plot = mine.plots[3];
    assert.deepEqual([plot.ownerNickname, plot.isMine], [A.nick, true]);
    assert.equal(mine.myPlotCount, 1);
    assert.equal(mine.nextPlotPrice, 6000);
    const theirs = await state(B);
    assert.deepEqual([theirs.plots[3].ownerNickname, theirs.plots[3].isMine], [A.nick, false]);
    assert.equal(theirs.plots[3].tiles[0].failCount, undefined, 'others never see the pity counter');
    const [me] = await server.db.select().from(characters).where(eq(characters.nickname, A.nick));
    assert.ok(!JSON.stringify(theirs).includes(me.id) && !JSON.stringify(mine).includes(me.id));
    assert.equal((await call('/api/farm/state')).status, 401);
  });

  it('buys a plot for the listed price, resets its tiles and refuses a poor player or a taken plot', async () => {
    assert.equal((await act('buy', A, 0)).body.error, 'farm_bad_state', 'starter gold cannot afford it');
    await setGold(A.nick, 3000);
    const bought = await act('buy', A, 0);
    assert.equal(bought.status, 200);
    assert.equal(bought.body.profile.gold, 0);
    assert.deepEqual(bought.body.plot.tiles.map((t: any) => t.status), Array(9).fill('untilled'));
    await setGold(B.nick, 99_999);
    assert.equal((await act('buy', B, 0)).body.error, 'plot_taken');
    assert.equal(await goldOf(B.nick), 99_999, 'the failed buyer pays nothing');
  });

  it('caps a player at 4 plots with rising prices, also under simultaneous buys', async () => {
    await setGold(A.nick, 100_000);
    assert.equal((await act('buy', A, 0, { expectedPrice: undefined })).status, 400);
    for (const [i, expectedPrice] of [3000, 6000, 10_000, 15_000].entries()) {
      assert.equal((await act('buy', A, i, { expectedPrice })).status, 200);
    }
    const extra = await Promise.all([4, 5].map((i) => act('buy', A, i, { expectedPrice: 15_000 })));
    assert.equal(extra.filter((r) => r.body.error === 'farm_bad_state').length, 2);
    assert.equal(await goldOf(A.nick), 100_000 - (3000 + 6000 + 10_000 + 15_000), 'one price per plot, in order');
    assert.equal((await state(A)).nextPlotPrice, null);
  });

  it('lets only one of two simultaneous buyers take the same plot and charges only the winner', async () => {
    await setGold(A.nick, 10_000);
    await setGold(B.nick, 10_000);
    const [a, b] = await Promise.all([act('buy', A, 7), act('buy', B, 7)]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    assert.equal((await goldOf(A.nick)) + (await goldOf(B.nick)), 17_000);
    assert.notEqual((await plotRow(7)).ownerId, null);
  });

  it('needs 5 hits to till a tile, rolling the grade on every hit, and reports each hit', async () => {
    await setGold(A.nick, 5000);
    await act('buy', A, 0);
    for (let hit = 1; hit <= FARM_TILL_HITS_REQUIRED; hit++) {
      const r = await act('till', A, 0, { tileIndex: 2 });
      assert.equal(r.status, 200);
      assert.deepEqual([r.body.tillResult.tillProgress, r.body.tillResult.completed], [hit, hit === FARM_TILL_HITS_REQUIRED]);
      assert.equal(r.body.plot.tiles[2].tillProgress, hit);
      assert.equal(r.body.plot.tiles[2].status, hit === FARM_TILL_HITS_REQUIRED ? 'tilled' : 'untilled');
      assert.equal(r.body.tillResult.newGrade, r.body.plot.tiles[2].grade);
      assert.equal((await tileRow(0, 2)).tilled, hit === FARM_TILL_HITS_REQUIRED);
    }
    assert.equal((await act('plant', A, 0, { tileIndex: 3, cropId: 'sun_wheat' })).body.error, 'farm_bad_state', 'a half-tilled tile cannot be planted');
    await act('till', A, 0, { tileIndex: 3 });
    assert.equal((await act('plant', A, 0, { tileIndex: 3, cropId: 'sun_wheat' })).body.error, 'farm_bad_state', '1/5 is not tilled');
    assert.equal((await act('till', A, 0, { tileIndex: 2 })).body.error, 'farm_bad_state', 'already tilled');
  });

  it('upgrades the grade by pity at the cap, and tills a withered tile again from zero', async () => {
    await setGold(A.nick, 5000);
    await act('buy', A, 0);
    await patchTile(0, 0, { failCount: FARM_TILE_GRADES[0].pityCap });
    const r = await act('till', A, 0, { tileIndex: 0 });
    assert.equal(r.body.tillResult.upgraded, true, 'the cap guarantees the next roll');
    assert.deepEqual([r.body.plot.tiles[0].grade, r.body.plot.tiles[0].failCount], [1, 0]);
    assert.equal((await tileRow(0, 0)).failCount, 0);

    await tillFully(A, 0, 1);
    assert.equal((await act('plant', A, 0, { tileIndex: 1, cropId: 'sun_wheat' })).status, 200);
    await patchTile(0, 1, { plantedAt: minutesAgo(3 * 24 * 60) });
    assert.equal((await state(A)).plots[0].tiles[1].status, 'withered');
    const again = await act('till', A, 0, { tileIndex: 1 });
    assert.equal(again.status, 200);
    assert.deepEqual([again.body.plot.tiles[1].status, again.body.plot.tiles[1].tillProgress], ['untilled', 1], 'a hit on a withered tile restarts the tilling');
    const row = await tileRow(0, 1);
    assert.deepEqual([row.cropId, row.plantedAt, row.tilled, row.tillProgress], [null, null, false, 1]);
  });

  it('accepts tile 8 of a plot and refuses tile 9', async () => {
    await setGold(A.nick, 5000);
    await act('buy', A, 0);
    assert.equal((await act('till', A, 0, { tileIndex: 8 })).status, 200);
    assert.equal((await act('till', A, 0, { tileIndex: 9 })).status, 400);
    await assert.rejects(server.db.insert(farmTiles).values({ plotIndex: 0, tileIndex: 9 }), 'the database refuses it too');
    await assert.rejects(server.db.update(farmTiles).set({ tillProgress: 6 }).where(eq(farmTiles.plotIndex, 0)), 'till progress stays within 0..5');
  });

  it('refuses a disabled crop but plants the others', async () => {
    await setGold(A.nick, 100_000);
    await act('buy', A, 0);
    await tillFully(A, 0, 0);
    const refused = await act('plant', A, 0, { tileIndex: 0, cropId: 'moon_berry' });
    assert.deepEqual([refused.status, refused.body.error], [400, 'farm_bad_state']);
    assert.equal((await tileRow(0, 0)).cropId, null);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'amber_carrot' })).status, 200);
  });

  it('fills the can at the well once per action id, spends one per watering and refuses an empty can', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { plantedAt: minutesAgo(11) });
    const empty = await act('water', A, 0, { tileIndex: 0 });
    assert.deepEqual([empty.status, empty.body.error], [400, 'farm_bad_state']);
    assert.equal((await tileRow(0, 0)).waterCount, 0);

    const id = crypto.randomUUID();
    const filled = await well(A, id);
    assert.equal(filled.status, 200);
    assert.equal(filled.body.waterLeft, FARM_WATER_CAN_CAPACITY);
    assert.equal((await well(A, id)).body.waterLeft, FARM_WATER_CAN_CAPACITY, 'a repeat answers the same');
    assert.equal((await state(A)).waterLeft, FARM_WATER_CAN_CAPACITY);
    assert.equal((await state(B)).waterLeft, 0, 'the can belongs to the player');

    const watered = await act('water', A, 0, { tileIndex: 0 });
    assert.equal(watered.status, 200);
    assert.equal(watered.body.waterLeft, FARM_WATER_CAN_CAPACITY - 1);
    assert.equal((await state(A)).waterLeft, FARM_WATER_CAN_CAPACITY - 1);
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, A.nick));
    assert.equal(row.farmWater, FARM_WATER_CAN_CAPACITY - 1);
    assert.equal((await act('water', A, 0, { tileIndex: 0 })).body.error, 'farm_bad_state', 'not thirsty: nothing is spent');
    assert.equal((await state(A)).waterLeft, FARM_WATER_CAN_CAPACITY - 1);
  });

  it('keeps the can count when a neighbour watering also pays helper EXP', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { plantedAt: minutesAgo(11) });
    await well(B);
    const helped = await act('water', B, 0, { tileIndex: 0 });
    assert.equal(helped.status, 200);
    assert.equal(helped.body.helperExp, 5);
    assert.equal(helped.body.waterLeft, FARM_WATER_CAN_CAPACITY - 1);
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, B.nick));
    assert.equal(row.farmWater, FARM_WATER_CAN_CAPACITY - 1, 'the profile write did not undo the spent water');
    assert.equal(row.profile.lifeLicenses?.farming?.exp, 5);
  });

  it('backfills till_progress 5 for tiles that were tilled before the 3x3 field', async () => {
    const migration = readFileSync(new URL('../drizzle/0013_medical_angel.sql', import.meta.url), 'utf8');
    const backfill = migration.split('--> statement-breakpoint').map((s) => s.trim()).find((s) => s.startsWith('UPDATE "farm_tiles"'));
    assert.ok(backfill, 'the migration carries the backfill');
    await server.db.update(farmTiles).set({ tilled: true, tillProgress: 0 }).where(sql`${farmTiles.plotIndex} = 2 and ${farmTiles.tileIndex} = 1`);
    await server.db.execute(sql.raw(backfill!));
    assert.equal((await tileRow(2, 1)).tillProgress, 5);
    assert.equal((await tileRow(2, 0)).tillProgress, 0, 'untilled tiles stay at 0');
  });

  it('plants only on tilled tiles, charges the seed price and starts the crop clean', async () => {
    await setGold(A.nick, 3000 + 40);
    await act('buy', A, 0);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'sun_wheat' })).body.error, 'farm_bad_state', 'not tilled yet');
    await tillFully(A, 0, 0);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'amber_carrot' })).body.error, 'farm_bad_state', 'seed costs more than the gold left');
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'nope' })).status, 400);
    const planted = await act('plant', A, 0, { tileIndex: 0, cropId: 'sun_wheat' });
    assert.equal(planted.status, 200);
    assert.equal(planted.body.profile.gold, 10);
    const tile = await tileRow(0, 0);
    assert.deepEqual([tile.cropId, tile.waterCount, tile.lastWateredAt], ['sun_wheat', 0, null]);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'sun_wheat' })).body.error, 'farm_bad_state', 'already planted');
    assert.equal((await act('plant', B, 0, { tileIndex: 1, cropId: 'sun_wheat' })).body.error, 'not_owner');
  });

  it('lets the owner and a neighbour water only thirsty crops; the neighbour earns EXP and never refreshes the plot', async () => {
    await plantedPlot(A);
    await well(A);
    await well(B);
    assert.equal((await act('water', A, 0, { tileIndex: 0 })).body.error, 'farm_bad_state', 'still growing');
    assert.equal((await act('water', B, 0, { tileIndex: 0 })).body.error, 'farm_bad_state', 'a neighbour cannot water a growing crop either');
    await patchTile(0, 0, { plantedAt: minutesAgo(11) });
    await well(A);
    await well(B);
    await server.db.update(farmPlots).set({ lastOwnerActionAt: minutesAgo(60 * 24 * 5) }).where(eq(farmPlots.plotIndex, 0));
    const before = (await plotRow(0)).lastOwnerActionAt!.getTime();

    const helped = await act('water', B, 0, { tileIndex: 0 });
    assert.equal(helped.status, 200);
    assert.equal(helped.body.helperExp, 5);
    assert.deepEqual(helped.body.profile.lifeLicenses.farming, { level: 1, exp: 5 });
    assert.deepEqual(helped.body.profile.lifeLicenses.mining, { level: 1, exp: 0 }, 'only the farming licence');
    assert.equal(helped.body.plot.isMine, false);
    assert.equal(helped.body.plot.tiles[0].stage, 1);
    assert.equal((await plotRow(0)).lastOwnerActionAt!.getTime(), before, 'a neighbour is not owner activity');

    await patchTile(0, 0, { lastWateredAt: minutesAgo(11) });
    const own = await act('water', A, 0, { tileIndex: 0 });
    assert.equal(own.status, 200);
    assert.equal(own.body.helperExp, undefined);
    assert.ok((await plotRow(0)).lastOwnerActionAt!.getTime() > before, 'the owner watering counts');
    assert.equal((await tileRow(0, 0)).waterCount, 2);
  });

  it('waters a thirsty crop only once under simultaneous requests', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { plantedAt: minutesAgo(11) });
    await well(A);
    await well(B);
    const results = await Promise.all([act('water', A, 0, { tileIndex: 0 }), act('water', B, 0, { tileIndex: 0 }), act('water', A, 0, { tileIndex: 0 })]);
    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal((await tileRow(0, 0)).waterCount, 1);
  });

  it('harvests only for the owner, pays material and Life EXP, and resets the tile but keeps its grade', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { grade: 1, waterCount: 2, lastWateredAt: minutesAgo(11), plantedAt: minutesAgo(40) });
    assert.equal((await act('harvest', B, 0, { tileIndex: 0 })).body.error, 'not_owner', 'a neighbour cannot take the crop');
    assert.equal((await tileRow(0, 0)).cropId, 'sun_wheat', 'and nothing changed');
    const done = await act('harvest', A, 0, { tileIndex: 0 });
    assert.equal(done.status, 200);
    assert.ok([0, 4].includes(done.body.harvest.bonus), 'a bountiful harvest adds ceil(15 x 25%) = 4');
    assert.equal(done.body.profile.lifeMaterials.wheat_grain, 15 + done.body.harvest.bonus, '6 slots x 2 x 1.25');
    assert.equal(done.body.harvest.amount, done.body.profile.lifeMaterials.wheat_grain);
    assert.equal(done.body.profile.lifeLicenses.farming.exp, 25, 'crop EXP x the tile grade (1.25)');
    assert.equal(done.body.harvest.exp, 25);
    assert.equal(done.body.profile.lifeLicenses.logging.exp, 0);
    const tile = await tileRow(0, 0);
    assert.deepEqual([tile.tilled, tile.cropId, tile.plantedAt, tile.waterCount, tile.grade], [false, null, null, 0, 1]);
    assert.equal(tile.tillProgress, 0, 'a harvested tile has to be tilled again');
    assert.equal((await act('harvest', A, 0, { tileIndex: 0 })).body.error, 'farm_bad_state');
  });

  it('answers a retried buy and harvest with the first result and never charges or pays twice', async () => {
    await setGold(A.nick, 10_000);
    const buyId = crypto.randomUUID();
    const first = await act('buy', A, 0, { actionId: buyId });
    const again = await act('buy', A, 0, { actionId: buyId });
    assert.equal(first.status, 200);
    assert.equal(again.status, 200);
    assert.equal(again.body.version, first.body.version);
    assert.equal(again.body.profile.gold, first.body.profile.gold);
    assert.equal(await goldOf(A.nick), 7000, 'charged once');
    assert.equal(first.body.myPlotCount, 1);
    assert.equal(first.body.nextPlotPrice, 6000);

    await tillFully(A, 0, 0);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'sun_wheat' })).status, 200);
    await patchTile(0, 0, { grade: 0, waterCount: 2, lastWateredAt: minutesAgo(11), plantedAt: minutesAgo(40) });
    const harvestId = crypto.randomUUID();
    const h1 = await act('harvest', A, 0, { tileIndex: 0, actionId: harvestId });
    const h2 = await act('harvest', A, 0, { tileIndex: 0, actionId: harvestId });
    assert.equal(h1.status, 200);
    assert.equal(h2.status, 200);
    assert.equal(h2.body.version, h1.body.version);
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, A.nick));
    assert.deepEqual(h2.body.harvest, h1.body.harvest, 'the repeat reports the same harvest');
    assert.equal(row.profile.lifeMaterials?.wheat_grain, 12 + h1.body.harvest.bonus, 'granted once');
    assert.equal(row.profile.lifeLicenses?.farming?.exp, 20);
    assert.equal((await act('harvest', A, 0, { tileIndex: 0 })).body.error, 'farm_bad_state', 'a fresh action id is a new action');
  });

  it('forgets stored answers after a few days, not while a retry may still come', async () => {
    await plantedPlot(A);
    const kept = async () => (await server.db.select().from(farmActions)).length;
    assert.equal(await kept(), 2 + FARM_TILL_HITS_REQUIRED);
    await forgetOldFarmActions(server.db, Date.now() + 2 * 86_400_000);
    assert.equal(await kept(), 2 + FARM_TILL_HITS_REQUIRED);
    await forgetOldFarmActions(server.db, Date.now() + 4 * 86_400_000);
    assert.equal(await kept(), 0);
  });

  it('refuses a buy when the price the player saw is stale', async () => {
    await setGold(A.nick, 100_000);
    assert.equal((await act('buy', A, 0)).status, 200);
    const stale = await act('buy', A, 1, { expectedPrice: 3000 });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.error, 'price_changed');
    assert.equal(await goldOf(A.nick), 97_000, 'nothing was charged');
    assert.equal((await act('buy', A, 1, { expectedPrice: 6000 })).status, 200);
  });

  it('rejects a harvest that would pass the material stack cap and keeps the crop', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { grade: 0, waterCount: 2, lastWateredAt: minutesAgo(11), plantedAt: minutesAgo(40) });
    await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{lifeMaterials}', '{"wheat_grain": 9998}'::jsonb) where nickname = ${A.nick}`);
    const full = await act('harvest', A, 0, { tileIndex: 0 });
    assert.equal(full.status, 409);
    assert.equal(full.body.error, 'inventory_full');
    assert.equal((await tileRow(0, 0)).cropId, 'sun_wheat', 'the crop stays');
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, A.nick));
    assert.equal(row.profile.lifeMaterials?.wheat_grain, 9998);
  });

  it('pays a bountiful extra only up to the stack cap, never refusing the harvest for it', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { grade: 0, waterCount: 2, lastWateredAt: minutesAgo(11), plantedAt: minutesAgo(40) });
    await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{lifeMaterials}', '{"wheat_grain": 9987}'::jsonb) where nickname = ${A.nick}`);
    const done = await act('harvest', A, 0, { tileIndex: 0 });
    assert.equal(done.status, 200);
    assert.equal(done.body.profile.lifeMaterials.wheat_grain, 9999);
    assert.deepEqual(done.body.harvest, { amount: 12, bonus: 0, exp: 20 });
  });

  it('applies the farming licence: cheaper seeds at a high level', async () => {
    const licenses = { mining: { level: 1, exp: 0 }, logging: { level: 1, exp: 0 }, farming: { level: 30, exp: 0 }, fishing: { level: 1, exp: 0 } };
    await setGold(A.nick, 100_000);
    await server.db.execute(sql`update characters set profile = jsonb_set(profile, '{lifeLicenses}', ${JSON.stringify(licenses)}::jsonb) where nickname = ${A.nick}`);
    assert.equal((await act('buy', A, 0)).status, 200);
    await tillFully(A, 0, 0);
    const before = await goldOf(A.nick);
    assert.equal((await act('plant', A, 0, { tileIndex: 0, cropId: 'amber_carrot' })).status, 200);
    assert.equal(before - (await goldOf(A.nick)), 72, '90G seed, 20% off at Lv.30');
  });

  it('adds the meadow plots to a farm made with 24', async () => {
    await server.db.delete(farmTiles).where(sql`${farmTiles.plotIndex} >= 24`);
    await server.db.delete(farmPlots).where(sql`${farmPlots.plotIndex} >= 24`);
    assert.equal((await state(A)).plots.length, 24);
    await ensureFarmPlotsInitialized(server.db);
    assert.equal((await server.db.select().from(farmPlots)).length, FARM_TOTAL_WORLD_PLOTS);
    assert.equal((await server.db.select().from(farmTiles)).length, FARM_TOTAL_WORLD_PLOTS * FARM_TILES_PER_PLOT);
    const plots = (await state(A)).plots;
    assert.deepEqual(plots.map((p: any) => p.plotIndex), Array.from({ length: FARM_TOTAL_WORLD_PLOTS }, (_, i) => i));
    await assert.rejects(server.db.insert(farmPlots).values({ plotIndex: FARM_TOTAL_WORLD_PLOTS }), 'the database refuses a plot past the layout');
  });

  it('still delivers the abandonment warning when the inbox is full', async () => {
    await plantedPlot(A);
    const owner = (await plotRow(0)).ownerId!;
    const t0 = (await plotRow(0)).lastOwnerActionAt!.getTime();
    const filler = Array.from({ length: INBOX_MAX }, (_, i) => ({
      senderId: owner, recipientId: owner, sendKey: crypto.randomUUID(), title: `f${i}`, body: 'b', paper: 'plain' as const, items: [],
    }));
    await server.db.insert(letters).values(filler);
    assert.deepEqual(await sweepFarm(server.db, t0 + 11 * 86_400_000, 14), { reclaimed: 0, warned: 1 });
    const warned = await server.db.select().from(letters).where(and(eq(letters.recipientId, owner), sql`title like '[농장]%'`));
    assert.equal(warned.length, 1);
    assert.equal((await plotRow(0)).warn3SentAt !== null, true);
  });

  it('pays a double-tapped harvest once', async () => {
    await plantedPlot(A);
    await patchTile(0, 0, { grade: 0, waterCount: 2, lastWateredAt: minutesAgo(11), plantedAt: minutesAgo(40) });
    const results = await Promise.all([1, 2, 3, 4].map(() => act('harvest', A, 0, { tileIndex: 0 })));
    const won = results.filter((r) => r.status === 200);
    assert.equal(won.length, 1);
    const [row] = await server.db.select().from(characters).where(eq(characters.nickname, A.nick));
    assert.equal(row.profile.lifeMaterials?.wheat_grain, 12 + won[0].body.harvest.bonus);
    assert.equal(row.profile.lifeLicenses?.farming?.exp, 20);
  });

  it('takes back an abandoned plot without refund and mails each warning exactly once', async () => {
    await plantedPlot(A);
    await setGold(A.nick, 777);
    await patchTile(0, 0, { grade: 2 });
    const owner = (await plotRow(0)).ownerId!;
    const t0 = (await plotRow(0)).lastOwnerActionAt!.getTime();
    const day = 86_400_000;
    const mails = async () => (await server.db.select().from(letters).where(eq(letters.recipientId, owner))).length;

    assert.deepEqual(await sweepFarm(server.db, t0 + 10 * day, 14), { reclaimed: 0, warned: 0 });
    assert.deepEqual(await sweepFarm(server.db, t0 + 11 * day, 14), { reclaimed: 0, warned: 1 });
    assert.deepEqual(await sweepFarm(server.db, t0 + 11 * day, 14), { reclaimed: 0, warned: 0 }, 'no duplicate mail');
    assert.equal(await mails(), 1);
    const sweeps = await Promise.all([1, 2, 3].map(() => sweepFarm(server.db, t0 + 13 * day, 14)));
    assert.equal(sweeps.reduce((n, r) => n + r.warned, 0), 1, 'sweeps at the same moment still send one 1-day warning');
    assert.equal(await mails(), 2);

    // The owner comes back: the clock restarts and the warnings are forgotten.
    await patchTile(0, 0, { tilled: false });
    assert.equal((await act('till', A, 0, { tileIndex: 0 })).status, 200);
    const back = await plotRow(0);
    assert.deepEqual([back.warn3SentAt, back.warn1SentAt], [null, null]);
    assert.deepEqual(await sweepFarm(server.db, back.lastOwnerActionAt!.getTime() + 13 * day, 14), { reclaimed: 0, warned: 1 }, 'only the nearest warning is due');

    const late = back.lastOwnerActionAt!.getTime() + 14 * day;
    const reclaimed = await Promise.all([sweepFarm(server.db, late, 14), sweepFarm(server.db, late, 14)]);
    assert.equal(reclaimed.reduce((n, r) => n + r.reclaimed, 0), 1);
    const plot = await plotRow(0);
    assert.deepEqual([plot.ownerId, plot.lastOwnerActionAt, plot.warn1SentAt], [null, null, null]);
    for (const i of [0, 1, 2, 3]) {
      const t = await tileRow(0, i);
      assert.deepEqual([t.tilled, t.grade, t.failCount, t.cropId], [false, 0, 0, null]);
    }
    assert.equal(await goldOf(A.nick), 777, 'no refund');
    assert.equal((await act('till', A, 0, { tileIndex: 0 })).body.error, 'not_owner');
    await setGold(B.nick, 5000);
    assert.equal((await act('buy', B, 0)).status, 200, 'the plot is for sale again');
  });
});

describe('class reselect (2026-12-25 class change)', () => {
  beforeEach(reset);

  const SQL_FILE = new URL('../drizzle/0010_class_reselect.sql', import.meta.url);
  const statements = readFileSync(SQL_FILE, 'utf8').split('--> statement-breakpoint');
  /** The data part of the migration, run again on rows made the way they were before it. */
  const runDataMigration = async () => {
    for (const s of statements.slice(1)) await server.db.execute(sql.raw(s));
  };
  const mark = (id: string, classId: string) => ({ id, nickname: '친구', classId, level: 3, title: '', bio: '', appearance: look });

  /** A character as an older server stored it; seats are not checked, so every test starts from `reset`. */
  async function legacyRow(nickname: string, classId: string, extra: Record<string, unknown> = {}, row: Partial<typeof characters.$inferInsert> = {}) {
    const { id: _id, nickname: _nickname, lastActiveAt: _a, letters: _l, recoveryCode: _r, mailRevision: _m, classRemakeVersion: _v, ...profile } = createStarterProfile({
      id: '', nickname, bio: '', classId: 'knight', appearance: look as never,
    });
    const [account] = await server.db.insert(accounts).values({ recoveryHash: `legacy-${uuid()}` }).returning({ id: accounts.id });
    const [made] = await server.db
      .insert(characters)
      .values({ accountId: account.id, nickname, nicknameKey: nickname, activePlayId: uuid(), profile: { ...profile, classId, ...extra } as never, ...row })
      .returning();
    return made;
  }

  it('migration: marks living characters of a changed class, maps swordsmen and their bookmarks, and ends open tabs', async () => {
    assert.match(statements[0], /ALTER TABLE "characters" ADD COLUMN IF NOT EXISTS "class_reselect_pending" boolean DEFAULT false NOT NULL/);
    // The column is there already (the test database is migrated); running the statement again changes nothing.
    await server.db.execute(sql.raw(statements[0]));
    const rows = {
      knight: await legacyRow('옛기사', 'knight'),
      mage: await legacyRow('옛마법사', 'mage'),
      healer: await legacyRow('옛사제', 'healer'),
      sword: await legacyRow('옛검사', 'swordsman', {
        advancedClass: '검성', bookmarkedOcs: [mark('a', 'swordsman'), mark('b', 'knight'), mark('c', 'swordsman')],
        skillLoadout: ['sword_q', 'sword_w', 'sword_e', null, null],
      }),
      fan: await legacyRow('옛친구', 'knight', { bookmarkedOcs: [mark('d', 'healer'), mark('e', 'swordsman')] }),
      done: await legacyRow('이미고름', 'mage', { classRemakeVersion: 1 }),
      gone: await legacyRow('지운검사', 'swordsman', {}, { accountId: null, nicknameKey: null, deletedAt: new Date() }),
    };
    const pendingOf = async () => Object.fromEntries(await Promise.all(Object.entries(rows).map(async ([k, r]) => [k, (await stored(r.id)).classReselectPending])));
    const want = { knight: false, mage: true, healer: true, sword: true, fan: false, done: false, gone: false };

    await runDataMigration();
    assert.deepEqual(await pendingOf(), want);
    const sword = await stored(rows.sword.id);
    assert.equal(sword.profile.classId, 'archer');
    assert.deepEqual(sword.profile.bookmarkedOcs?.map((b) => [b.id, b.classId]), [['a', 'archer'], ['b', 'knight'], ['c', 'archer']], 'same order');
    assert.equal(sword.profile.advancedClass, '검성', 'the choice renames an advancement, not the migration');
    assert.equal(sword.profile.gold, 180, 'nothing else changes');
    assert.deepEqual((await stored(rows.fan.id)).profile.bookmarkedOcs?.map((b) => b.classId), ['healer', 'archer']);
    assert.equal((await stored(rows.gone.id)).profile.classId, 'archer', 'a deleted swordsman is mapped too, for the operator');
    for (const r of Object.values(rows)) assert.equal((await stored(r.id)).activePlayId, null, 'every open tab has to start play again');

    // Idempotent: a character that already chose is never asked again, and nothing else moves.
    await server.db.update(characters).set({ classReselectPending: false, profile: sql`jsonb_set(${characters.profile}, '{classRemakeVersion}', '1')` }).where(eq(characters.id, rows.mage.id));
    const before = JSON.stringify(await server.db.select().from(characters).orderBy(characters.id));
    await runDataMigration();
    assert.equal(JSON.stringify(await server.db.select().from(characters).orderBy(characters.id)), before);
  });

  async function pendingTab(nickname: string, classId = 'mage') {
    const p = await newPlayer(nickname, classId);
    const id = p.character.profile.id as string;
    await server.db.update(characters).set({ classReselectPending: true }).where(eq(characters.id, id));
    const started = (await call('/api/play/start', { cookie: p.cookie, body: {} })).body;
    return { ...p, id, playId: started.playId as string, started };
  }
  const reselect = (t: { cookie: string; playId: string }, body: Record<string, unknown>) =>
    call('/api/character/reselect-class', { cookie: t.cookie, body: { playId: t.playId, ...body } });
  const saveFor = (t: { cookie: string; playId: string }, version: number, profile: CharacterProfile) =>
    call('/api/character/save', { cookie: t.cookie, body: { playId: t.playId, version, saveId: uuid(), profile } });

  it('tells the game, changes the class once and keeps every other thing', async () => {
    const t = await pendingTab('재선택');
    assert.equal(t.started.character.classReselectPending, true, 'told at play start');
    assert.equal((await call('/api/me', { cookie: t.cookie })).body.character.classReselectPending, true);
    // What the game had unsaved is stored first (the game flushes before asking).
    const progress = { ...t.started.character.profile, gold: 777, level: 12, starShards: 9 };
    const saved = await saveFor(t, t.started.character.version, progress);
    assert.equal(saved.status, 200);

    const r = await reselect(t, { classId: 'archer' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const { profile } = r.body.character;
    assert.equal(r.body.version, saved.body.version + 1);
    assert.equal(r.body.character.version, r.body.version);
    assert.equal(r.body.character.classReselectPending, false);
    assert.deepEqual([profile.classId, profile.classRemakeVersion, profile.gold, profile.level, profile.starShards], ['archer', CLASS_REMAKE_VERSION, 777, 12, 9]);
    assert.equal(profile.appearance.outfit, STARTER_CLASSES.archer.defaultOutfit);
    assert.equal(profile.appearance.weapon, STARTER_CLASSES.archer.defaultWeapon);
    assert.equal(profile.appearance.hairStyle, progress.appearance.hairStyle);
    assert.ok(profile.unlockedWeapons.includes(STARTER_CLASSES.archer.defaultWeapon));
    assert.ok(profile.skillLoadout.every((id: string | null) => !id || id.startsWith('archer_')), 'skills of the new class');
    const row = await stored(t.id);
    assert.deepEqual([row.classReselectPending, row.lastSaveId, row.version, row.profile.classId], [false, null, r.body.version, 'archer']);

    // Once only, also for a repeated request whose answer got lost.
    const again = await reselect(t, { classId: 'knight' });
    assert.deepEqual([again.status, again.body.error], [409, 'already_reselected']);
    assert.equal((await stored(t.id)).profile.classId, 'archer');
    assert.equal((await call('/api/me', { cookie: t.cookie })).body.character.classReselectPending, false);

    // Saves keep refusing a class change: the old class is refused, the new one saves.
    assert.equal((await saveFor(t, r.body.version, { ...progress })).body.error, 'invalid_profile');
    assert.equal((await saveFor(t, r.body.version, { ...profile, gold: 778 })).status, 200);
  });

  it('refuses bad requests, other tabs and characters that may not choose, without using the choice', async () => {
    const t = await pendingTab('거절사제', 'healer');
    for (const body of [{ classId: 'swordsman' }, { classId: 'toString' }, { classId: 'archer', applyDefaultLook: 'yes' }, {}]) {
      const r = await reselect(t, body);
      assert.deepEqual([r.status, r.body.error], [400, 'invalid_request'], JSON.stringify(body));
    }
    assert.equal((await call('/api/character/reselect-class', { cookie: t.cookie, body: { classId: 'archer' } })).status, 400, 'without a playId');
    assert.equal((await call('/api/character/reselect-class', { body: { playId: t.playId, classId: 'archer' } })).status, 401, 'signed out');
    // Still pending, so a save cannot change the class meanwhile either.
    assert.equal((await saveFor(t, t.started.character.version, { ...t.started.character.profile, classId: 'archer' })).body.error, 'invalid_profile');

    const oldPlay = t.playId;
    const next = (await call('/api/play/start', { cookie: t.cookie, body: {} })).body;
    assert.equal((await reselect({ cookie: t.cookie, playId: oldPlay }, { classId: 'archer' })).body.error, 'replaced');
    assert.equal((await stored(t.id)).classReselectPending, true, 'nothing was used up');
    assert.equal((await reselect({ cookie: t.cookie, playId: next.playId }, { classId: 'mage' })).status, 200);

    // New characters and knights are never asked.
    const k = await newPlayer('그대로기사');
    const kPlay = await play(k.cookie);
    assert.equal(k.character.classReselectPending, false);
    const refused = await reselect({ cookie: k.cookie, playId: kPlay }, { classId: 'mage' });
    assert.deepEqual([refused.status, refused.body.error], [409, 'already_reselected']);
    assert.equal((await stored(k.character.profile.id)).profile.classId, 'knight');
  });

  it('keeps the whole look when asked to, and first ends a hunt the server runs with the old class', async () => {
    const a = await online('사냥사제', 'healer');
    await server.db.update(characters).set({ classReselectPending: true }).where(eq(characters.id, a.id));
    a.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await until(() => a.of('hunt_clock').length > 0);
    assert.ok(a.of('hunt_clock').length > 0, 'the hunt runs');
    const before = await stored(a.id);
    const r = await reselect(a, { classId: 'knight', applyDefaultLook: false });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.character.profile.appearance, before.profile.appearance);
    assert.equal(r.body.character.profile.classId, 'knight');
    const hunt = (await stored(a.id)).activeHunt;
    assert.ok(hunt === null || hunt.endedAt !== undefined, 'the run of the old class is over');
    // The next run starts with the new class (another solo entry is a fresh hunt, not the ended one).
    a.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await until(() => a.of('hunt_clock').length > 1);
    assert.notEqual(a.of('hunt_clock').at(-1).huntId, a.of('hunt_clock')[0].huntId);
  });

  it('keeps a page that skipped the choice out of the plaza, but lets it save', async () => {
    const t = await pendingTab('광장막힘');
    // What a page from before the change does: it saves what it had and then opens the plaza without choosing.
    const saved = await saveFor(t, t.started.character.version, { ...t.started.character.profile, gold: 555 });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const refused = await connect(t.cookie, t.playId);
    await until(() => refused.closeCode !== 0);
    assert.equal(refused.closeCode, 4004);
    assert.equal(refused.of('welcome').length, 0, 'never entered');
    // So it cannot start a hunt either.
    refused.tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'field' });
    await wait(150);
    assert.equal(refused.of('hunt_clock').length, 0);
    assert.equal((await stored(t.id)).activeHunt, null);

    assert.equal((await reselect(t, { classId: 'archer' })).status, 200);
    const admitted = await connect(t.cookie, t.playId);
    await until(() => admitted.of('welcome').length > 0);
    assert.deepEqual([admitted.closeCode, admitted.of('welcome').length], [0, 1], 'the plaza opens once the class is chosen');
  });

  it('ends a run only the database knows of after a restart, keeping its unpaid kills', async () => {
    const t = await pendingTab('재시작사냥', 'mage');
    const bucket = { isBoss: false, size: 1 as const, rewardScale: 1, count: 1 };
    const unpaidSummaries = [
      { huntId: 'earlier-run', zoneId: 'zone1_forest' as const, fromN: 1, toN: 3, buckets: [{ ...bucket, count: 3 }] },
      { huntId: 'stored-run', zoneId: 'zone1_forest' as const, fromN: 3, toN: 7, buckets: [{ ...bucket, count: 5 }] },
    ];
    const record = { huntId: 'stored-run', zoneId: 'zone1_forest' as const, startedAt: Date.now() - 60_000, paidKillN: 2, unpaidSummaries };
    await server.db.update(characters).set({ activeHunt: record }).where(eq(characters.id, t.id));
    // The server that ran the hunt is gone; the new one has no party for it, only the stored record.
    await restart({});
    const startedBefore = Date.now();
    const r = await reselect(t, { classId: 'healer' });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const hunt = (await stored(t.id)).activeHunt!;
    assert.ok(hunt, 'kept for its unpaid kills');
    assert.ok(hunt.endedAt !== undefined && hunt.endedAt >= startedBefore, 'ended with the choice');
    assert.deepEqual({ ...hunt, endedAt: undefined }, { ...record, endedAt: undefined }, 'nothing else changed');
    assert.deepEqual(hunt.unpaidSummaries, unpaidSummaries);

    // The ended run is never picked up again: the plaza starts without it.
    const back = await connect(t.cookie, t.playId);
    await until(() => back.of('welcome').length > 0);
    assert.equal(back.of('welcome')[0].activeHunt, undefined);
  });

  it('accepts saves of a game opened before the change', () => {
    const base = JSON.parse(JSON.stringify(sampleProfile));
    const old = parseProfile({ ...base, classId: 'swordsman', bookmarkedOcs: [mark('x', 'swordsman')], skillLoadout: ['sword_q', null, 'sword_e', null, null] });
    assert.ok(old.ok, JSON.stringify(old));
    assert.equal(old.profile.classId, 'archer');
    assert.equal(old.profile.bookmarkedOcs?.[0].classId, 'archer');
    assert.ok(old.profile.skillLoadout?.every((id) => !id || id.startsWith('archer_')));
    assert.equal(parseProfile({ ...base, classRemakeVersion: CLASS_REMAKE_VERSION }).ok, true);
    for (const bad of [-1, 1.5, 'one']) assert.equal(parseProfile({ ...base, classRemakeVersion: bad }).ok, false, String(bad));
    assert.equal(parseProfile({ ...base, classId: 'paladin' }).ok, false);
  });
});

describe('GMs, notices and the megaphone', () => {
  beforeEach(reset);
  const key = () => crypto.randomUUID();
  const accountOf = async (nickname: string) => (await server.db.select().from(characters).where(eq(characters.nickname, nickname)))[0].accountId!;
  const post = (p: { cookie: string }, path: string, body: object) => call(`/api/gm/${path}`, { cookie: p.cookie, body });
  const text = { title: '점검 안내', body: '밤 12시에\n점검해요 <script>alert(1)</script>', pinned: false };

  async function newGm(nickname: string) {
    const p = await newPlayer(nickname);
    const code = await setGm(server.db, await accountOf(nickname), true);
    const back = await call('/api/auth/recover', { body: { code } });
    const started = await call('/api/play/start', { cookie: back.cookie!, body: {} });
    assert.equal(started.body.gm, true);
    return { ...p, old: p.cookie, oldCode: p.recoveryCode, cookie: back.cookie!, recoveryCode: code!, playId: started.body.playId as string };
  }

  it('gives the role only through a new sign-in and takes it away at once', async () => {
    const gm = await newGm('지기');
    assert.equal((await call('/api/me', { cookie: gm.old })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: gm.oldCode } })).status, 403);
    const id = await accountOf('지기');
    assert.equal(await setGm(server.db, id, true), null);
    assert.equal((await call('/api/me', { cookie: gm.cookie })).status, 200);
    assert.deepEqual((await listGms(server.db)).map((g) => g.nickname), ['지기']);

    const code = await setGm(server.db, id, false);
    assert.equal((await post(gm, 'megaphone', { playId: gm.playId, requestId: key(), text: '안녕' })).status, 401);
    const back = await call('/api/auth/recover', { body: { code } });
    const started = await call('/api/play/start', { cookie: back.cookie!, body: {} });
    assert.equal(started.body.gm, false);
    assert.equal((await post({ cookie: back.cookie! }, 'megaphone', { playId: started.body.playId, requestId: key(), text: '안녕' })).status, 404);
    const log = await listGmActions(server.db, 10);
    assert.deepEqual(log.map((a) => a.action), ['gm_remove', 'gm_add']);
    assert.ok(!JSON.stringify(log).includes(code!));
    await assert.rejects(setGm(server.db, key(), true), /no such account/);
  });

  it('blocking ends the role for good', async () => {
    const gm = await newGm('지기');
    const id = await accountOf('지기');
    await setBlocked(server.db, id, true, MAX_PLAYERS);
    await assert.rejects(setGm(server.db, id, true), /blocked/);
    await setBlocked(server.db, id, false, MAX_PLAYERS);
    assert.equal((await call('/api/me', { cookie: gm.cookie })).status, 401);
    assert.equal((await listGms(server.db)).length, 0);
    assert.equal((await listGmActions(server.db, 1))[0].action, 'gm_blocked');
  });

  it('refuses everyone else on every GM route', async () => {
    const gm = await newGm('지기');
    const p = await newPlayer('손님');
    const playId = await play(p.cookie);
    const routes: Array<[string, object]> = [
      ['megaphone', { text: '안녕' }], ['notices/create', text], ['notices/update', { ...text, no: 1, version: 1 }], ['notices/remove', { no: 1, version: 1 }],
    ];
    for (const [path, body] of routes) {
      assert.equal((await post(p, path, { ...body, playId, requestId: key() })).status, 404, path);
      assert.equal((await call(`/api/gm/${path}`, { body: { ...body, playId, requestId: key() } })).status, 401, path);
      assert.equal((await post(gm, path, { ...body, playId: key(), requestId: key() })).body.error, 'replaced', path);
      assert.equal((await post(gm, path, { ...body, playId: gm.playId })).status, 400, path);
    }
    assert.equal((await call('/api/notices')).status, 401);
    assert.equal((await server.db.select().from(gmActions).where(eq(gmActions.actor, 'gm'))).length, 0);
  });

  it('shows everyone who the GM is, also after a new name, and nobody else can claim it', async () => {
    const gm = await newGm('지기');
    const faker = await newPlayer('손님');
    await server.db.update(characters).set({ profile: sql`profile || '{"gm":true}'::jsonb` }).where(eq(characters.nickname, '손님'));
    const fake = await connect(faker.cookie, await play(faker.cookie));
    const own = await connect(gm.cookie, gm.playId);
    const seen = (c: typeof own, id: string) => c.messages.flatMap((m) => [m.player, ...(Array.isArray(m.players) ? m.players : [])]).filter((x) => x?.id === id);
    const [gmId, fakeId] = [gm.character.profile.id, faker.character.profile.id];
    await until(() => seen(fake, gmId).length > 0 && seen(own, fakeId).length > 0);
    assert.ok(seen(fake, gmId).every((x) => x.gm === true));
    assert.ok(seen(own, fakeId).every((x) => x.gm === undefined));

    const renamed = await call('/api/character/rename', { cookie: gm.cookie, body: { playId: gm.playId, nickname: '새이름' } });
    assert.equal(renamed.status, 200);
    await until(() => seen(fake, gmId).some((x) => x.nickname === '새이름'));
    assert.equal(seen(fake, gmId).at(-1).gm, true);
    assert.deepEqual((await listGms(server.db)).map((g) => g.nickname), ['새이름']);
  });

  it('the megaphone reaches every channel and those who blocked the GM, once per request', async () => {
    const gm = await newGm('지기');
    const [near, far] = [await newPlayer('가까이'), await newPlayer('멀리')];
    await server.db.update(characters).set({ profile: sql`profile || ${JSON.stringify({ blockedIds: [gm.character.profile.id] })}::jsonb` }).where(eq(characters.nickname, '멀리'));
    const a = await connect(near.cookie, await play(near.cookie));
    const b = await connect(far.cookie, await play(far.cookie), {}, 0, 3);
    const own = await connect(gm.cookie, gm.playId);
    const body = { playId: gm.playId, requestId: key(), text: '  곧 점검해요: 5분 뒤!  ' };
    const [one, two] = await Promise.all([post(gm, 'megaphone', body), post(gm, 'megaphone', body)]);
    assert.equal(one.status, 200);
    assert.deepEqual(one.body, two.body);
    await until(() => [a, b, own].every((s) => s.of('megaphone').length > 0));
    await wait(80);
    for (const s of [a, b, own]) assert.deepEqual(s.of('megaphone'), [{ type: 'megaphone', id: body.requestId, name: '지기', text: '곧 점검해요: 5분 뒤!' }]);
    assert.equal((await post(gm, 'megaphone', { ...body, text: '다른 말' })).body.error, 'request_id_reused');
    // Nobody can set it off, or fake it, over the socket.
    a.tell({ type: 'megaphone', text: '가짜' });
    a.tell({ type: 'chat', text: '채팅', megaphone: true });
    await until(() => own.of('chat').length > 0);
    assert.equal(own.of('chat')[0].message.megaphone, undefined);
    assert.equal(own.of('megaphone').length, 1);
    for (const bad of ['', '   ', '두\n줄', '\u202e거꾸로', '가'.repeat(51)]) assert.equal((await post(gm, 'megaphone', { ...body, requestId: key(), text: bad })).status, 400, JSON.stringify(bad));
  });

  it('limits new calls, but still answers a repeated one', async () => {
    const gm = await newGm('지기');
    const say = (requestId: string) => post(gm, 'megaphone', { playId: gm.playId, requestId, text: '안녕' });
    const first = key();
    assert.deepEqual([(await say(first)).status, (await say(key())).status, (await say(key())).status, (await say(key())).status], [200, 200, 200, 429]);
    assert.equal((await say(first)).status, 200);
  });

  it('notices are listed as written, pinned first, and told to everyone', async () => {
    const gm = await newGm('지기');
    const p = await newPlayer('손님');
    const socket = await connect(p.cookie, await play(p.cookie));
    const make = (over: object) => post(gm, 'notices/create', { ...text, ...over, playId: gm.playId, requestId: key() });
    const pinned = (await make({ title: '고정', pinned: true })).body;
    const plain = (await make({})).body;
    await until(() => socket.of('notice').length === 2);
    const list = async () => (await call('/api/notices', { cookie: p.cookie })).body.notices;
    assert.deepEqual((await list()).map((n: { no: number }) => n.no), [pinned.no, plain.no]);
    assert.equal((await list())[1].body, text.body);
    assert.ok(!('authorId' in (await list())[0]));

    const removal = { playId: gm.playId, requestId: key(), no: pinned.no, version: 1 };
    assert.equal((await post(gm, 'notices/remove', removal)).status, 200);
    assert.deepEqual((await post(gm, 'notices/remove', removal)).body, { no: pinned.no });
    assert.deepEqual((await list()).map((n: { no: number }) => n.no), [plain.no]);
    assert.equal((await post(gm, 'notices/update', { ...text, playId: gm.playId, requestId: key(), no: pinned.no, version: 2 })).body.error, 'notice_conflict');
    assert.equal((await server.db.select().from(notices)).length, 2);
    for (const bad of [{ title: ' ' }, { body: '' }, { title: '가'.repeat(41) }, { body: '가'.repeat(2001) }, { body: '\u202e' }]) assert.equal((await make(bad)).status, 400);
  });

  it('two GMs changing one notice at once: one wins, the other is told and plays on', async () => {
    const [a, b] = [await newGm('지기'), await newGm('둘째')];
    const made = (await post(a, 'notices/create', { ...text, playId: a.playId, requestId: key() })).body;
    const change = (gm: typeof a, title: string) => post(gm, 'notices/update', { ...text, title, playId: gm.playId, requestId: key(), no: made.no, version: 1 });
    const results = await Promise.all([change(a, '하나'), change(b, '둘')]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
    assert.equal(results.find((r) => r.status === 400)!.body.error, 'notice_conflict');
    const won = results.find((r) => r.status === 200)!.body;
    assert.equal(won.version, 2);
    assert.ok(won.updatedAt);
  });

  it('keeps names that look official from everyone', async () => {
    const p = await newPlayer('손님');
    const playId = await play(p.cookie);
    const rename = (nickname: string) => call('/api/character/rename', { cookie: p.cookie, body: { playId, nickname } });
    for (const bad of ['GM', 'g m', 'GM 세라', 'ＧＭ세라', 'SuperGM', '공식운영자', '운영 자', '관리자1']) assert.equal((await rename(bad)).body.error, 'invalid_nickname', bad);
    for (const fine of ['Sigma', 'Big M', '운영']) assert.equal((await rename(fine)).status, 200, fine);
  });
});
