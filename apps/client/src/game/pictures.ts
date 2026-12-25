/**
 * Fetching the large pictures of places and monsters, and telling how far along that is. What was fetched stays here,
 * still compressed (16 MB if someone visits every place), so scenes make their textures from it without asking the network again.
 */
import manifest from 'virtual:asset-manifest';

const ROOT = './assets/';
const PARALLEL = 6;
const QUIET_PARALLEL = 2;
export const TIMEOUT_MS = 20_000;

const entry = (src: string) => (src.startsWith(ROOT) ? manifest[src.slice(ROOT.length)] : undefined);

/** The address to load a picture from: the copy kept here, or the server's. That one changes with the content, so browsers may keep it for good. */
export function pictureUrl(src: string): string {
  const file = entry(src);
  return kept.get(src) ?? (file ? `${src}?v=${file[0]}` : src);
}

/** Object URLs by picture. Never revoked: a place may be opened again at any time. */
const kept = new Map<string, string>();
const running = new Map<string, Promise<void>>();
/** Bytes that came in so far, for pictures still on their way. */
const received = new Map<string, number>();
const watchers = new Set<() => void>();

/** The picture as it comes in, telling the loading screen about every piece. */
async function readPicture(src: string, r: Response): Promise<Blob> {
  if (!r.body) return r.blob();
  const parts: BlobPart[] = [];
  const reader = r.body.getReader();
  let bytes = 0;
  for (let piece = await reader.read(); !piece.done; piece = await reader.read()) {
    parts.push(piece.value as BlobPart);
    received.set(src, (bytes += piece.value.length));
    watchers.forEach((tell) => tell());
  }
  return new Blob(parts, { type: r.headers.get('content-type') ?? '' });
}

/** Never fails: a picture that cannot be had is left to the scene, which draws without it. */
function fetchPicture(src: string, priority: 'auto' | 'low'): Promise<void> {
  if (kept.has(src)) return Promise.resolve();
  let job = running.get(src);
  if (!job) {
    const once = async () => {
      const r = await fetch(pictureUrl(src), { priority, signal: AbortSignal.timeout(TIMEOUT_MS) } as RequestInit);
      if (!r.ok) throw new Error(String(r.status));
      kept.set(src, URL.createObjectURL(await readPicture(src, r)));
    };
    job = once().catch(once).catch(() => {}).finally(() => {
      running.delete(src);
      received.delete(src);
    });
    running.set(src, job);
  }
  return job;
}

async function inParallel(queue: string[], lanes: number, run: (src: string) => Promise<void>, wanted = () => true) {
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let src = queue.shift(); src !== undefined && wanted(); src = queue.shift()) await run(src);
  }));
}

const sizeOf = (src: string) => entry(src)?.[1] ?? 0;
export const bytesOf = (sources: Iterable<string>) => [...new Set(sources)].reduce((sum, src) => sum + sizeOf(src), 0);

/** Resolves when everything is there or was given up on. `onProgress` gets 0..1, weighted by size. Stops asking for more once nobody wants them. */
export async function loadPictures(sources: Iterable<string>, onProgress?: (done: number) => void, wanted?: () => boolean): Promise<void> {
  const list = [...new Set(sources)].filter(entry);
  const total = bytesOf(list);
  const over = new Set<string>();
  let shown = 0;
  // Never goes back, also when a picture has to be asked for a second time.
  const tell = () => {
    const now = list.reduce((sum, src) => sum + (over.has(src) ? sizeOf(src) : Math.min(received.get(src) ?? 0, sizeOf(src))), 0) / total;
    if (now > shown) onProgress?.((shown = now));
  };
  if (onProgress) watchers.add(tell);
  await inParallel([...list], PARALLEL, async (src) => {
    await fetchPicture(src, 'auto');
    over.add(src);
    tell();
  }, wanted).finally(() => watchers.delete(tell));
}

/** Phones that asked to save data, or are on a very slow line, only get what they are about to see. */
export function mayLoadAhead(): boolean {
  const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !line?.saveData && !/2g$/.test(line?.effectiveType ?? '');
}

const ahead: string[] = [];
let lanes = 0;

/** Fetches in the background, a few at a time. `soon` goes before everything else that waits. */
export function loadAhead(sources: Iterable<string>, soon = false) {
  if (!mayLoadAhead()) return;
  const fresh = [...new Set(sources)].filter((src) => entry(src) && !kept.has(src));
  if (soon) ahead.unshift(...fresh);
  else ahead.push(...fresh);
  while (lanes < QUIET_PARALLEL && ahead.length) {
    lanes++;
    void inParallel(ahead, 1, (src) => fetchPicture(src, 'low')).finally(() => lanes--);
  }
}
