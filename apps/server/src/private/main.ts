import { loadConfig } from './config.js';
import { startServer } from './server.js';

try {
  const server = await startServer(loadConfig());
  console.log(`[private server] listening on port ${server.port}`);
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    void server.stop().finally(() => process.exit(0));
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
} catch (err) {
  console.error('[private server] could not start:', (err as Error).message);
  process.exit(1);
}
