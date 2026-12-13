/**
 * Checks a running private server from the outside, through the address players use.
 *   PUBLIC_ORIGIN   what the server believes its address is (sent as Origin)
 *   ENTRY           where to connect, if different (local tests)
 *   BACKEND_ORIGIN  the hosting address; must refuse direct use
 *   SMOKE_INVITE    optional invite code. Signs up and plays, so it uses up an account: test databases only.
 */
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';

const { PUBLIC_ORIGIN, BACKEND_ORIGIN, SMOKE_INVITE, ENTRY = PUBLIC_ORIGIN } = process.env;
assert.ok(PUBLIC_ORIGIN && BACKEND_ORIGIN, 'PUBLIC_ORIGIN and BACKEND_ORIGIN are required');
let cookie = '';

async function call(base, path, body, headers = {}) {
  const r = await fetch(new URL(path, base), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { origin: PUBLIC_ORIGIN, 'content-type': 'application/json', ...(cookie && { cookie }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = r.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  return { status: r.status, headers: r.headers, body: await r.json().catch(() => null) };
}

/** Resolves with the first message, or with the HTTP status when the connection is refused. */
const openPlaza = (base, play) =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket(new URL(`/plaza?play=${play}`, base.replace(/^http/, 'ws')), { headers: { origin: PUBLIC_ORIGIN, cookie } });
    const timer = setTimeout(() => { ws.terminate(); reject(new Error('plaza did not answer')); }, 20_000);
    const done = (value) => { clearTimeout(timer); resolve({ ws, ...value }); };
    ws.on('unexpected-response', (_q, res) => { res.resume(); done({ status: res.statusCode }); });
    ws.on('message', (d) => done({ status: 101, message: JSON.parse(String(d)) }));
    ws.on('error', () => {});
  });

async function check(name, fn) {
  await fn();
  console.log(`ok  ${name}`);
}

await check('game page with safety headers', async () => {
  const r = await fetch(ENTRY);
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.match(html, /<div id="root">/);
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  const script = await fetch(new URL(html.match(/src="([^"]+\.js)"/)[1], ENTRY));
  assert.match(script.headers.get('cache-control'), /immutable/);
});
await check('API asks for sign-in and is never cached', async () => {
  const r = await call(ENTRY, '/api/me');
  assert.deepEqual([r.status, r.body.error], [401, 'signed_out']);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});
await check('other sites cannot send changes', async () => {
  assert.equal((await call(ENTRY, '/api/auth/signup', { code: 'x' }, { origin: 'https://other.example' })).status, 403);
});
await check('hosting address refuses direct use', async () => {
  const forged = { 'x-moratorium-proxy': 'x'.repeat(40) };
  assert.equal((await call(BACKEND_ORIGIN, '/api/me')).status, 403);
  assert.equal((await call(BACKEND_ORIGIN, '/api/me', undefined, forged)).status, 403);
  assert.equal((await openPlaza(BACKEND_ORIGIN, '')).status, 403);
});
await check('plaza refuses visitors', async () => assert.equal((await openPlaza(ENTRY, '')).status, 401));

if (SMOKE_INVITE) {
  await check('sign up, create, play, save, rejoin', async () => {
    assert.equal((await call(ENTRY, '/api/auth/signup', { code: SMOKE_INVITE })).status, 201);
    assert.match(cookie, /^__Host-/);
    const made = await call(ENTRY, '/api/character', {
      nickname: '점검용', classId: 'knight', bio: '', appearance: { hairStyle: 'long_straight', cosmetics: {} },
    });
    assert.equal(made.status, 201, JSON.stringify(made.body));
    const { playId, character } = (await call(ENTRY, '/api/play/start', {})).body;
    const plaza = await openPlaza(ENTRY, playId);
    assert.equal(plaza.message?.type, 'welcome');
    const profile = { ...character.profile, gold: character.profile.gold + 7 };
    const saved = await call(ENTRY, '/api/character/save', { playId, version: character.version, saveId: crypto.randomUUID(), profile });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal((await call(ENTRY, '/api/me')).body.character.profile.gold, profile.gold);
    plaza.ws.close();
  });
}
console.log('PASS');
process.exit(0);
