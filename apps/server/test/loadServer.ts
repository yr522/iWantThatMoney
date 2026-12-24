/** The game server as its own process, so its CPU can be measured apart from the fake players. Started by loadTest.ts. */
import { monitorEventLoopDelay } from 'node:perf_hooks';
import type { Pool } from 'pg';
import { startServer } from '../src/private/server.js';

const { config, options } = JSON.parse(process.env.LOAD_SERVER!);
const server = await startServer(config, options);
/** What the hosted database counts as traffic. */
const streams = new Set<{ bytesRead: number }>();
const pool = server.db.$client as Pool;
pool.on('acquire', (client) => streams.add((client as unknown as { connection: { stream: { bytesRead: number } } }).connection.stream));
const readFromDb = () => [...streams].reduce((n, s) => n + s.bytesRead, 0);
let dbBytes = 0;
const lag = monitorEventLoopDelay({ resolution: 5 });
lag.enable();
let cpu = process.cpuUsage();
let at = performance.now();
process.on('message', async (msg) => {
  if (msg === 'stop') {
    await server.stop();
    process.exit(0);
  }
  // Everything since the last time it was asked.
  const used = process.cpuUsage(cpu);
  const ms = performance.now() - at;
  process.send!({
    cpu: (used.user + used.system) / 1000 / ms, lagP99: lag.percentile(99) / 1e6, lagMax: lag.max / 1e6,
    dbBytes: readFromDb() - dbBytes, memoryMb: process.memoryUsage().rss / 1048576, online: server.plaza.online(), rejects: server.plaza.rejectStats(),
  });
  cpu = process.cpuUsage();
  at = performance.now();
  dbBytes = readFromDb();
  lag.reset();
});
process.send!({ port: server.port });
