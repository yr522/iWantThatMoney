/** Browsers slow down the timers of a page behind another tab, but not those of its workers. */
const TICK_MS = 50;
setInterval(() => postMessage(0), TICK_MS);
