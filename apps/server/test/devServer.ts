/** Local private server: real Postgres kept outside the repository, plus invite codes when nobody signed up yet. */
import { join } from 'node:path';
import { count } from 'drizzle-orm';
import { issueInvites } from '../src/private/admin.js';
import { loadConfig } from '../src/private/config.js';
import { accounts } from '../src/private/db/schema.js';
import { startServer } from '../src/private/server.js';
import { LOCAL_DIR, startPostgres } from './postgres.js';

const pg = await startPostgres(join(LOCAL_DIR, 'dev-postgres'));
let server: Awaited<ReturnType<typeof startServer>> | undefined;
let stopping = false;
async function stop(exitCode: number) {
  if (stopping) return;
  stopping = true;
  await server?.stop().catch(() => {});
  await pg.stop();
  process.exit(exitCode);
}
process.on('SIGINT', () => void stop(0));
process.on('SIGTERM', () => void stop(0));

try {
  server = await startServer(loadConfig({ PUBLIC_ORIGIN: 'http://localhost:5173', ...process.env, DATABASE_URL: pg.url }));
  console.log(`[private server] http://localhost:${server.port}`);
  const [{ n }] = await server.db.select({ n: count() }).from(accounts);
  if (n === 0) console.log(`invite codes:\n${(await issueInvites(server.db, 2)).join('\n')}`);
} catch (err) {
  console.error('[private server] could not start:', (err as Error).message);
  await stop(1);
}
