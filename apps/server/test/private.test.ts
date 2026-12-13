import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { eq, sql } from 'drizzle-orm';
import { WebSocket } from 'ws';
import { issueInvites, listAccounts, resetRecovery, setBlocked } from '../src/private/admin.js';
import { loadConfig } from '../src/private/config.js';
import { accounts, characters, invites, letters, sessions } from '../src/private/db/schema.js';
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
      'cf-connecting-ip': opts.ip ?? `10.0.0.${++ipCounter}`, ...(opts.cookie ? { cookie: opts.cookie } : {}), ...opts.headers,
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const setCookie = r.headers.get('set-cookie') ?? '';
  return { status: r.status, body: await r.json(), setCookie, cookie: setCookie.split(';')[0] };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function connect(cookie: string, playId: string, headers: Record<string, string> = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${server.port}/plaza?play=${playId}`, {
    headers: { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie, 'cf-connecting-ip': `10.1.0.${++ipCounter}`, ...headers },
  });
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

async function newPlayer(nickname: string, classId = 'knight') {
  const [code] = await issueInvites(server.db, 1);
  const signup = await call('/api/auth/signup', { body: { code } });
  assert.equal(signup.status, 201);
  const cookie = signup.cookie!;
  const made = await call('/api/character', { cookie, body: { nickname, classId, bio: 'hi', appearance: look } });
  assert.equal(made.status, 201);
  return { cookie, recoveryCode: signup.body.recoveryCode as string, character: made.body.character, signup };
}
const play = async (cookie: string) => (await call('/api/play/start', { cookie, body: {} })).body.playId as string;

async function reset() {
  await server.db.execute(sql`truncate accounts, invites, sessions, characters, letters, world_state cascade`);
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

  it('never exceeds five accounts under simultaneous signups', async () => {
    const codes = await issueInvites(server.db, 5);
    const results = await Promise.all(codes.map((code) => call('/api/auth/signup', { body: { code } })));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 409, 409, 409]);
    assert.equal((await server.db.select().from(accounts)).length, 5);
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

  it('recovery rotates the code and signs out other devices', async () => {
    const p = await newPlayer('복구');
    const socket = await connect(p.cookie, await play(p.cookie));
    const back = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    assert.equal(back.status, 200);
    await wait(80);
    assert.equal(socket.closeCode, 4002);
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 401);
    assert.equal((await call('/api/me', { cookie: back.cookie })).body.character.profile.nickname, '복구');
    assert.equal((await call('/api/auth/recover', { body: { code: p.recoveryCode } })).status, 403);
    const reissued = await resetRecovery(server.db, '복구');
    assert.equal((await call('/api/me', { cookie: back.cookie })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: reissued } })).status, 200);
  });

  it('logout, expiry and blocking end access', async () => {
    const p = await newPlayer('로그아웃');
    assert.equal((await call('/api/auth/logout', { cookie: p.cookie, body: {} })).status, 200);
    assert.equal((await call('/api/me', { cookie: p.cookie })).status, 401);
    const back = await call('/api/auth/recover', { body: { code: p.recoveryCode } });
    await server.db.update(sessions).set({ expiresAt: new Date(0) });
    assert.equal((await call('/api/me', { cookie: back.cookie })).status, 401);
    const again = await call('/api/auth/recover', { body: { code: back.body.recoveryCode } });
    await setBlocked(server.db, '로그아웃', true, 5);
    assert.equal((await call('/api/me', { cookie: again.cookie })).status, 401);
    assert.equal((await call('/api/auth/recover', { body: { code: again.body.recoveryCode } })).status, 403);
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
    assert.deepEqual((await call('/health', { headers: { 'x-moratorium-proxy': '' } })).body, { ok: true });
    assert.equal((await call('/api/profile/save', { body: {} })).status, 404);
  });

  it('limits code guessing per address', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await call('/api/auth/recover', { ip: '10.9.9.9', body: { code: `SOL-${i}` } })).status);
    assert.deepEqual(statuses, [...Array(10).fill(403), 429, 429]);
  });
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
    const A = await connect(a.cookie, await play(a.cookie));
    const B = await connect(b.cookie, await play(b.cookie));
    const aid = a.character.profile.id;
    assert.equal(A.of('player_join')[0].player.nickname, '바비');

    A.ws.send(JSON.stringify({ type: 'appearance', nickname: '운영자', level: 30, combatPower: 999999, appearance: { hairColor: '#ff0000' } }));
    await wait(80);
    const seen = B.of('player_update')[0].player;
    assert.deepEqual([seen.nickname, seen.level, seen.appearance.hairColor], ['앨리스', 1, '#ff0000']);
    assert.ok(seen.combatPower > 0 && seen.combatPower < 999999);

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

describe('storage', () => {
  it('keeps accounts and world light across a server restart', async () => {
    const [before] = await server.db.select().from(characters).where(eq(characters.nickname, '앨리스'));
    await server.stop();
    server = await startServer(loadConfig(env()));
    const [afterRestart] = await server.db.select().from(characters).where(eq(characters.nickname, '앨리스'));
    assert.deepEqual(afterRestart, before);
    await reset();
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
