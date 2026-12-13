import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import * as schema from './schema.js';

export function openDatabase(url: string) {
  const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 15_000 });
  // A suspended free-tier database drops idle connections; the pool reconnects on the next query.
  pool.on('error', (err) => console.warn('[db] idle connection lost:', err.message));
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

export type Database = ReturnType<typeof openDatabase>['db'];

export function runMigrations(db: Database) {
  // Same relative depth from src/private/db and dist/private/db.
  return migrate(db, { migrationsFolder: fileURLToPath(new URL('../../../drizzle', import.meta.url)) });
}
