/**
 * How many players one server carries: fake players against a throwaway database on this machine.
 *   npm run test:load                     both scenes with 40, 120 and 300 players, about 80 seconds
 *   npm run test:load -- crowd 40 80      one scene, chosen numbers
 * crowd: everyone in one channel of the plaza, half of them walking (the worst case).
 * mixed: 40 % spread over three plaza channels, 30 % in parties of three, 30 % hunting alone.
 */
import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { WebSocket } from 'ws';
import {
  BAG_MAX_SLOTS, FIELD_MAPS, createQuestState, createStarterProfile, decodeWorld, encodeAct, normalizeAppearance, rollEquipmentDropForZone,
} from '@moratorium/shared';
import { openDatabase } from '../src/private/db/client.js';
import { accounts, characters, sessions, type StoredProfile } from '../src/private/db/schema.js';
import { hashSecret, newSessionToken } from '../src/private/secrets.js';
import { startPostgres } from './postgres.js';

const ORIGIN = 'https://game.test';
const SECRET = 'load-test-proxy-secret-0123456789-abcdef';
const SETTLE_MS = 1500;
const MEASURE_MS = 10_000;
/** The real server checks every session each 30 s; here once in the measured time, so a run cannot miss it. */
const HEARTBEAT_MS = 10_000;
const PARTY = 3;
const SAVE_MS = { plaza: 10_000, hunting: 5_000 };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const percentile = (list: number[], p: number) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)] ?? 0;

type Scene = 'crowd' | 'mixed';
type Role = 'plaza' | 'party' | 'alone';
const args = process.argv.slice(2);
const scenes = (['crowd', 'mixed'] as const).filter((s) => !args.some((a) => a === 'crowd' || a === 'mixed') || args.includes(s));
const sizes = args.map(Number).filter((n) => n > 0);
if (!sizes.length) sizes.push(40, 120, 300);

const pg = await startPostgres();
const child = fork(new URL('./loadServer.ts', import.meta.url), {
  // LOAD_PROFILE=<folder> writes a CPU profile of the server there.
  execArgv: ['--import', 'tsx', ...(process.env.LOAD_PROFILE ? ['--cpu-prof', `--cpu-prof-dir=${process.env.LOAD_PROFILE}`] : [])],
  env: {
    ...process.env,
    LOAD_SERVER: JSON.stringify({
      config: { port: 0, databaseUrl: pg.url, publicOrigin: ORIGIN, secureCookie: false, proxySecret: SECRET, maxPlayers: 10_000, economyMode: 'private', mailAttachments: true, farmAbandonDays: 14, version: 'load' },
      options: { heartbeatMs: HEARTBEAT_MS, matchMs: 500 },
    }),
  },
});
const answer = () => new Promise<any>((resolve, reject) => {
  child.once('message', resolve);
  child.once('exit', () => reject(new Error('the server stopped')));
});
child.setMaxListeners(0);
const { port } = await answer();
const usage = () => {
  const reply = answer();
  child.send('usage');
  return reply;
};
const { db, close } = openDatabase(pg.url);

/** A character with a full bag: measure preference saves on a large server-owned profile. */
async function seed(n: number) {
  const list = Array.from({ length: n }, (_, i) => {
    const starter = createStarterProfile({ id: 'x', nickname: 'x', bio: '', classId: 'knight', appearance: normalizeAppearance({}, 'knight') });
    const inventory = Array.from({ length: BAG_MAX_SLOTS }, () => rollEquipmentDropForZone('zone1_forest', false).item);
    const { id: _id, nickname: _nickname, ...profile } = { ...starter, inventory, quests: createQuestState() };
    return { accountId: randomUUID(), id: randomUUID(), token: newSessionToken(), playId: randomUUID(), nickname: `유저${i}`, profile: profile as StoredProfile };
  });
  await db.execute(sql`truncate accounts cascade`);
  for (let i = 0; i < n; i += 50) {
    const part = list.slice(i, i + 50);
    await db.insert(accounts).values(part.map((p) => ({ id: p.accountId, recoveryHash: randomUUID() })));
    await db.insert(sessions).values(part.map((p) => ({ tokenHash: hashSecret(p.token), accountId: p.accountId, expiresAt: new Date(Date.now() + 86_400_000) })));
    await db.insert(characters).values(part.map((p) => ({ id: p.id, accountId: p.accountId, nickname: p.nickname, nicknameKey: p.nickname, activePlayId: p.playId, profile: p.profile })));
  }
  return list;
}
type Seed = Awaited<ReturnType<typeof seed>>[number];

const totals = { bytes: 0, messages: 0, moves: 0 };
let saveMs: number[] = [];
let pingMs: number[] = [];
const failures = new Map<string, number>();
const fail = (what: string) => failures.set(what, (failures.get(what) ?? 0) + 1);

async function player(p: Seed, i: number, role: Role, channel: number) {
  const map = FIELD_MAPS.solaris_plaza;
  const headers = { 'x-moratorium-proxy': SECRET, origin: ORIGIN, cookie: `mora_session=${p.token}`, 'x-moratorium-client-ip': `10.${i >> 8}.${i & 255}.1` };
  const ws = new WebSocket(`ws://127.0.0.1:${port}/plaza?play=${p.playId}&channel=${channel}&ticks=short&fieldMode=25d&field=${map.id}&mapVer=${map.version}`, { headers, perMessageDeflate: false });
  let self: { x: number; y: number } | undefined;
  let placeSeq = 0;
  let enemy: { x: number; y: number } | undefined;
  let earned = false;
  let version = 1;
  let step = 0;
  let pingedAt = 0;
  const tell = (msg: object) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(msg));
  ws.on('message', (raw: Buffer) => {
    totals.bytes += raw.length;
    totals.messages++;
    // Reading everything would make the fake players the slow part.
    const head = raw.subarray(0, 24).toString();
    if (head.includes('"welcome"') || head.includes('"place"')) ({ self, placeSeq } = JSON.parse(String(raw)));
    else if (head.includes('"earned"')) earned = true;
    else if (role !== 'plaza' && step % 3 === 0 && head.includes('"party_world"')) enemy = decodeWorld(JSON.parse(String(raw)))?.enemies[0];
  });
  ws.on('pong', () => pingMs.push(performance.now() - pingedAt));
  ws.on('error', () => fail('connection'));
  ws.on('unexpected-response', (_q, res) => fail(`connect ${res.statusCode}`));
  ws.on('close', (code) => code !== 1005 && fail(`closed ${code}`));
  const timers = [
    setInterval(() => {
      step++;
      if (role !== 'plaza') {
        tell(encodeAct({ seq: step, x: enemy?.x ?? 440, y: enemy?.y ?? 430, facing: 1, moving: true, hp: 1, down: false, hits: [], ccs: [], moves: [], casts: [], attacks: +(step % 5 === 0), heal: 0, paid: 0 }));
      } else if (role === 'plaza' && self && Math.floor(step / 50 + i) % 2 === 0) {
        totals.moves++;
        tell({ type: 'move', placeSeq, seq: step, x: self.x + (step % 2 ? 3 : 0), y: self.y, facing: 1, moving: true });
      }
    }, 100),
    setInterval(() => role !== 'alone' && tell({ type: 'chat', text: '안녕하세요!' }), 30_000 + i * 10),
    setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      pingedAt = performance.now();
      ws.ping();
    }, 500),
  ];
  const save = async () => {
    const at = performance.now();
    const collect = earned;
    earned = false;
    const body = JSON.stringify(collect ? { playId: p.playId, version, key: randomUUID(), action: { type: 'collect' } }
      : { playId: p.playId, version, saveId: randomUUID(), profile: { bio: p.nickname } });
    const r = await fetch(`http://127.0.0.1:${port}/api/${collect ? 'economy' : 'character/save'}`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body }).catch(() => null);
    if (!r?.ok) return fail(`save ${r?.status ?? 'lost'}`);
    const data = await r.json() as { version: number; character?: { version: number } };
    version = data.character?.version ?? data.version;
    saveMs.push(performance.now() - at);
  };
  const every = role === 'plaza' ? SAVE_MS.plaza : SAVE_MS.hunting;
  timers.push(setTimeout(() => {
    void save();
    timers.push(setInterval(save, every));
  }, Math.random() * every));
  await new Promise<void>((resolve) => {
    ws.once('open', () => resolve());
    ws.once('close', () => resolve());
  });
  if (role === 'alone') tell({ type: 'solo_dungeon', zoneId: 'zone1_forest', view: 'combat' });
  if (role === 'party') tell({ type: 'match_join', zoneId: 'zone1_forest', request: 1 });
  return () => {
    for (const t of timers) clearInterval(t);
    ws.close();
  };
}

async function run(scene: Scene, n: number) {
  const list = await seed(n);
  const stops: Array<() => void> = [];
  for (let i = 0; i < n; i += 25) {
    stops.push(...(await Promise.all(list.slice(i, i + 25).map((p, k) => {
      const at = i + k;
      const part = at / n;
      const role: Role = scene === 'crowd' || part < 0.4 ? 'plaza' : part < 0.7 ? 'party' : 'alone';
      return player(p, at, role, scene === 'crowd' ? 1 : (at % 3) + 1);
    }))));
  }
  await wait(SETTLE_MS);
  await usage();
  Object.assign(totals, { bytes: 0, messages: 0, moves: 0 });
  saveMs = [];
  pingMs = [];
  const own = process.cpuUsage();
  await wait(MEASURE_MS);
  const u = await usage();
  const mine = process.cpuUsage(own);
  const sec = MEASURE_MS / 1000;
  const row = {
    scene, players: u.online, 'server CPU %': +(u.cpu * 100).toFixed(1), 'late p99 ms': +u.lagP99.toFixed(1), 'late max ms': +u.lagMax.toFixed(0),
    'ping p95 ms': +percentile(pingMs, 0.95).toFixed(1), 'save p95 ms': +percentile(saveMs, 0.95).toFixed(0), saves: saveMs.length,
    'messages/s each': +(totals.messages / sec / n).toFixed(1), 'KB/s each': +(totals.bytes / 1024 / sec / n).toFixed(1), 'DB KB/s each': +(u.dbBytes / 1024 / sec / n).toFixed(1), 'memory MB': Math.round(u.memoryMb), 'fake players CPU %': Math.round((mine.user + mine.system) / 10_000 / sec),
  };
  const rejected = Object.values(u.rejects as Record<string, number>).reduce((a, b) => a + b, 0);
  if (rejected) failures.set('moves refused so far', rejected);
  for (const stop of stops) stop();
  await wait(400);
  return row;
}

const rows = [];
try {
  // A first run lets the server warm up, as it would be after minutes of play.
  await run('mixed', 20);
  for (const scene of scenes) for (const n of sizes) rows.push(await run(scene, n));
} finally {
  console.table(rows);
  if (failures.size) console.log('went wrong:', Object.fromEntries(failures));
  await close();
  child.removeAllListeners('exit');
  const gone = new Promise((r) => child.once('exit', r));
  child.send('stop');
  await Promise.race([gone, wait(8000)]);
  child.kill();
  await pg.stop();
}
process.exit(0);
