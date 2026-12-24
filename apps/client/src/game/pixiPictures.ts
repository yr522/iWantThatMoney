import * as PIXI from 'pixi.js';
import { pictureUrl, TIMEOUT_MS } from './pictures';

/** Scenes using each texture that is dropped again. Two dungeons may share one while the old scene is still closing. */
const users = new Map<string, number>();

// The kept copy has no file extension, so Pixi must be told what it is.
const load = (url: string) => PIXI.Assets.load<PIXI.Texture>({ src: url, parser: 'texture' });

const inTime = (job: Promise<PIXI.Texture>, src: string) =>
  Promise.race([job, new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`too slow: ${src}`)), TIMEOUT_MS))]);

/** Rejects when the picture cannot be had, or takes too long. */
export const loadPixiPicture = (src: string) => inTime(load(pictureUrl(src)), src);

/** For pictures only one place shows: call `release` when leaving, and the memory is freed after the last user. */
export function borrowPixiPicture(src: string): { texture: Promise<PIXI.Texture>; release: () => void } {
  const url = pictureUrl(src);
  users.set(url, (users.get(url) ?? 0) + 1);
  const job = load(url);
  let held = true;
  return {
    texture: inTime(job, src),
    release: () => {
      if (!held) return;
      held = false;
      users.set(url, users.get(url)! - 1);
      // Someone may borrow it while it is still loading, so look again once it is there.
      const free = () => {
        if (users.get(url) !== 0) return;
        users.delete(url);
        return PIXI.Assets.unload(url);
      };
      void job.then(free, free).catch(() => {});
    },
  };
}
