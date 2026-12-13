import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApi } from './api.js';
import type { Config } from './config.js';
import { openDatabase, runMigrations } from './db/client.js';
import { createPlaza } from './plaza.js';

export async function startServer(config: Config, options: { heartbeatMs?: number } = {}) {
  const { db, close: closeDb } = openDatabase(config.databaseUrl);
  let plaza: ReturnType<typeof createPlaza> | undefined;
  try {
    await runMigrations(db);
    plaza = createPlaza(config, db, options.heartbeatMs);
    const opened = plaza;
    await plaza.load();
    const server = createServer(createApi(config, db, plaza));
    server.requestTimeout = 30_000;
    plaza.attach(server);
    await new Promise<void>((resolve, reject) => server.once('error', reject).listen(config.port, resolve));
    return {
      db,
      plaza: opened,
      port: (server.address() as AddressInfo).port,
      async stop() {
        opened.close();
        const closed = new Promise<void>((resolve) => server.close(() => resolve()));
        const force = setTimeout(() => server.closeAllConnections(), 5_000);
        await closed;
        clearTimeout(force);
        await closeDb();
      },
    };
  } catch (err) {
    plaza?.close();
    await closeDb();
    throw err;
  }
}
