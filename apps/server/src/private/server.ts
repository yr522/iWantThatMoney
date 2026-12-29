import { eq } from 'drizzle-orm';
import { economyOrigin } from './db/schema.js';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApi } from './api.js';
import type { Config } from './config.js';
import { openDatabase, runMigrations } from './db/client.js';
import { ensureFarmPlotsInitialized, forgetOldFarmActions, sweepFarm } from './farm.js';
import { createPlaza, type PlazaOptions } from './plaza.js';

/** How often abandoned farm plots are taken back and warning mails are sent. */
const FARM_SWEEP_MS = 10 * 60_000;

export async function startServer(config: Config, options: PlazaOptions = {}) {
  const { db, close: closeDb } = openDatabase(config.databaseUrl);
  let plaza: ReturnType<typeof createPlaza> | undefined;
  try {
    await runMigrations(db);
    await db.transaction(async tx => {
      const [origin] = await tx.select().from(economyOrigin).where(eq(economyOrigin.id, 1)).for('update');
      if (!origin || (origin.inherited && config.economyMode === 'public')) {
        throw new Error('Public economy requires a separate clean database');
      }
      if (!origin.inherited && config.economyMode === 'private') {
        await tx.update(economyOrigin).set({ inherited: true }).where(eq(economyOrigin.id, 1));
      }
    });
    await ensureFarmPlotsInitialized(db);
    plaza = createPlaza(config, db, options);
    const opened = plaza;
    await plaza.load();
    const server = createServer(createApi(config, db, plaza));
    server.requestTimeout = 30_000;
    plaza.attach(server);
    await new Promise<void>((resolve, reject) => server.once('error', reject).listen(config.port, resolve));
    const sweep = () => {
      const failed = (err: unknown) => console.error('[farm] sweep failed:', (err as Error)?.name);
      void sweepFarm(db, Date.now(), config.farmAbandonDays).catch(failed);
      void forgetOldFarmActions(db, Date.now()).catch(failed);
      void opened.ranch.settle().catch((err: unknown) => console.error('[ranch] sweep failed:', (err as Error)?.name));
    };
    sweep();
    const sweepTimer = setInterval(sweep, FARM_SWEEP_MS);
    sweepTimer.unref();
    return {
      db,
      plaza: opened,
      port: (server.address() as AddressInfo).port,
      async stop() {
        clearInterval(sweepTimer);
        // Runs on the server are stored before the database closes.
        const stored = opened.close();
        const closed = new Promise<void>((resolve) => server.close(() => resolve()));
        const force = setTimeout(() => server.closeAllConnections(), 5_000);
        await closed;
        clearTimeout(force);
        await stored;
        await closeDb();
      },
    };
  } catch (err) {
    await plaza?.close();
    await closeDb();
    throw err;
  }
}
