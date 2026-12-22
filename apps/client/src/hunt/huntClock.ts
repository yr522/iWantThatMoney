/** Used when the browser allows no worker: right in the open tab, slowed down behind another one. */
const FALLBACK_MS = 50;

/**
 * Calls `tick` about twenty times a second until stopped, also while the page is behind another tab. Holding a lock
 * meanwhile tells the browser that the page is at work, so it does not put it to sleep.
 */
export function startHuntClock(tick: () => void): () => void {
  let interval: number | undefined;
  let worker: Worker | undefined;
  const useInterval = () => {
    worker?.terminate();
    worker = undefined;
    interval ??= window.setInterval(tick, FALLBACK_MS);
  };
  try {
    worker = new Worker(new URL('./huntClock.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = tick;
    worker.onerror = useInterval;
  } catch {
    useInterval();
  }

  let stopped = false;
  let release = () => {};
  // One name per tab: the lock keeps nobody else out.
  navigator.locks
    ?.request(`moratorium_hunt_${crypto.randomUUID()}`, () => (stopped ? undefined : new Promise<void>((resolve) => (release = resolve))))
    .catch(() => {});
  return () => {
    if (stopped) return;
    stopped = true;
    worker?.terminate();
    window.clearInterval(interval);
    release();
  };
}
