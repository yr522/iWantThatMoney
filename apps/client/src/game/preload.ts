import { DUNGEON_SELECT_LIST, FIELD_MAPS, getRecommendedDungeonForLevel, LIFE_SKILL_IDS, SEASON_0_MAX_LEVEL } from '@moratorium/shared';
import { GEAR_ICONS_BY_NAME, GEAR_ICONS_BY_SLOT, SHOP_POTION_ICONS, UI_ICONS } from '../config/iconRegistry';
import { SEAT_ART } from './customArt';
import { bytesOf, loadAhead, loadPictures, mayLoadAhead, pictureUrl, TIMEOUT_MS } from './pictures';
import { isPlaza25DRequested } from './plazaFeatureFlag';
import { townPictures, zonePictures } from './scenePictures';

/** Loaded pictures are kept referenced, so the browser shows them at once instead of asking for them again. */
const held = new Map<string, Promise<void>>();
const PARALLEL = 6;

export function preloadImage(src: string): Promise<void> {
  let ready = held.get(src);
  if (!ready) {
    const image = new Image();
    image.src = src;
    // One that never answers must not hold up everything after it.
    const tooLate = new Promise<never>((_, reject) => setTimeout(reject, TIMEOUT_MS));
    ready = Promise.race([image.decode(), tooLate]).then(
      () => void keep.add(image),
      // Asked for again next time; where it is used, the picture still loads as usual.
      () => void held.delete(src),
    );
    held.set(src, ready);
  }
  return ready;
}
const keep = new Set<HTMLImageElement>();

async function preloadAll(sources: Iterable<string>, onProgress?: (done: number) => void) {
  const queue = [...new Set(sources)];
  const total = queue.length;
  let done = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let src = queue.shift(); src; src = queue.shift()) {
      await preloadImage(src);
      onProgress?.(++done / total);
    }
  }));
}

/** Art of the windows, in public/assets/ui: quest ledger and life licence book, shop, my info. */
const WINDOW_ART = {
  'quest-ledger': ['cover', 'spread', 'paper', 'inside', 'clasp', 'ribbon', 'wax'],
  shop: ['door', 'shelf', 'paper', 'roll'],
  'my-info': ['seal', ...LIFE_SKILL_IDS],
};

/** Every picture used by windows and HUDs (under 3 MB together). */
function preloadUiImages(onProgress?: (done: number) => void): Promise<void> {
  const gear = [...Object.values(GEAR_ICONS_BY_SLOT), ...GEAR_ICONS_BY_NAME.map((g) => g.icon)];
  return preloadAll([
    ...Object.values(UI_ICONS),
    ...gear.flatMap((icon) => (icon ? [icon.src] : [])),
    ...Object.values(SHOP_POTION_ICONS),
    ...DUNGEON_SELECT_LIST.map((z) => pictureUrl(z.assets.preview)),
    ...SEAT_ART.flatMap((a) => [a.portrait, a.cutIn]),
    ...Object.entries(WINDOW_ART).flatMap(([folder, names]) => names.map((name) => `./assets/ui/${folder}/${name}.webp`)),
  ], onProgress);
}

/** First: the town, while the player still looks at the title or signs in. */
export async function prepareTown() {
  // The code goes first: on a slow line the pictures would hold it up, and the loading screen cannot count before it is there.
  if (isPlaza25DRequested()) await import('./Field25DScene').catch(() => {}); // the scene asks again and copes
  await loadPictures(townPictures());
}

/** What most players open soon after they come in: the dungeon that suits them and the life fields. Other dungeons wait until they are chosen. */
async function soonPictures(level: number): Promise<string[]> {
  const dungeon = zonePictures(getRecommendedDungeonForLevel(Math.min(level, SEASON_0_MAX_LEVEL)));
  if (!isPlaza25DRequested()) return dungeon;
  const { fieldPictures } = await import('./fieldPictures');
  return [...dungeon, ...Object.values(FIELD_MAPS).flatMap(fieldPictures)];
}

/** About how much the windows weigh; their sizes are not known here. */
const UI_BYTES = 2_500_000;

/** The first loading screen after signing in: the place itself, then what `prepareRest` would fetch, except the 2.4 MB quest font. */
export async function prepareOpening(place: string[], level: number, onProgress: (done: number) => void, wanted: () => boolean): Promise<void> {
  const soon = mayLoadAhead() ? (await soonPictures(level).catch(() => [])).filter((src) => !place.includes(src)) : [];
  const weights = [bytesOf(place), bytesOf(soon), UI_BYTES];
  const total = weights.reduce((sum, bytes) => sum + bytes, 0);
  const done = [0, 0, 0];
  const part = (i: number) => (share: number) => {
    done[i] = share * weights[i];
    onProgress(done.reduce((sum, bytes) => sum + bytes, 0) / total);
  };
  await loadPictures(place, part(0), wanted);
  if (!wanted()) return;
  await Promise.all([loadPictures(soon, part(1), wanted), preloadUiImages(part(2))]);
}

let restAsked = false;
/** Once the player is in: whatever the first loading screen did not wait for, quietly. */
export async function prepareRest(level: number) {
  if (restAsked) return;
  restAsked = true;
  await preloadUiImages();
  if (!mayLoadAhead()) return;
  void document.fonts.load("16px 'KoPubBatang'", '의뢰').catch(() => {});
  loadAhead(await soonPictures(level).catch(() => []));
}
