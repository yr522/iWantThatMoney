/**
 * Real PostgreSQL for tests and local development; no Docker needed.
 * PostgreSQL on Windows can't start from a path with non-ASCII characters (this repository may live
 * under one), so the packaged binaries are copied once to ~/.moratorium and run from there.
 */
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import pg from 'pg';

const run = promisify(execFile);
const PASSWORD = 'local-only';
const exe = process.platform === 'win32' ? '.exe' : '';

export const LOCAL_DIR = join(homedir(), '.moratorium');

async function binaries(): Promise<string> {
  const platform = process.platform === 'win32' ? 'windows' : process.platform;
  const { postgres } = (await import(`@embedded-postgres/${platform}-${process.arch}`)) as { postgres: string };
  const packageDir = resolve(dirname(postgres), '../..');
  const { version } = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as { version: string };
  const target = join(LOCAL_DIR, `postgres-${version}`);
  if (!existsSync(target)) {
    const partial = `${target}.${process.pid}.tmp`;
    cpSync(join(packageDir, 'native'), partial, { recursive: true });
    try {
      renameSync(partial, target);
    } catch (err) {
      // Test files run side by side: another one may have put the same copy there first.
      rmSync(partial, { recursive: true, force: true, maxRetries: 5 });
      if (!existsSync(target)) throw err;
    }
  }
  return join(target, 'bin');
}

const freePort = () =>
  new Promise<number>((done, reject) => {
    const s = createServer().once('error', reject).listen(0, '127.0.0.1', () => {
      const { port } = s.address() as AddressInfo;
      s.close(() => done(port));
    });
  });

/** Throwaway database by default; pass a directory to keep the data. */
export async function startPostgres(persistentDir?: string) {
  const bin = await binaries();
  const temp = persistentDir ? undefined : mkdtempSync(join(tmpdir(), 'moratorium-pg-'));
  const dataDir = persistentDir ?? join(temp!, 'data');
  if (!existsSync(join(dataDir, 'PG_VERSION'))) {
    const passwordFile = join(mkdtempSync(join(tmpdir(), 'moratorium-pw-')), 'pw');
    writeFileSync(passwordFile, PASSWORD);
    await run(join(bin, `initdb${exe}`), [
      '-D', dataDir, '-U', 'postgres', `--pwfile=${passwordFile}`, '--auth=scram-sha-256', '--encoding=UTF8', '--locale=C',
    ], { windowsHide: true });
    rmSync(dirname(passwordFile), { recursive: true });
  }
  // A force-closed terminal leaves the previous PostgreSQL running and locking this directory.
  if (existsSync(join(dataDir, 'postmaster.pid'))) {
    await run(join(bin, `pg_ctl${exe}`), ['stop', '-D', dataDir, '-m', 'fast'], { windowsHide: true }).catch(() => {});
  }
  const port = await freePort();
  const child = spawn(join(bin, `postgres${exe}`), ['-D', dataDir, '-p', String(port), '-c', 'listen_addresses=127.0.0.1'], { stdio: 'ignore', windowsHide: true });
  const exited = once(child, 'exit');
  const urlFor = (name: string) => `postgres://postgres:${PASSWORD}@127.0.0.1:${port}/${name}`;

  const stop = async () => {
    if (child.exitCode === null) {
      await run(join(bin, `pg_ctl${exe}`), ['stop', '-D', dataDir, '-m', 'fast'], { windowsHide: true });
      await exited;
    }
    if (temp) rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  };

  for (let attempt = 0; ; attempt++) {
    const client = new pg.Client({ connectionString: urlFor('postgres') });
    client.on('error', () => {});
    try {
      await client.connect();
      const { rowCount } = await client.query(`select 1 from pg_database where datname = 'moratorium'`);
      if (!rowCount) await client.query('create database moratorium');
      await client.end();
      return { url: urlFor('moratorium'), stop };
    } catch (err) {
      await client.end().catch(() => {});
      if (attempt >= 60 || child.exitCode !== null) {
        await stop().catch(() => child.kill());
        throw err;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}
