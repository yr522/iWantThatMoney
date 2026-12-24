import { DUNGEON_SELECT_LIST, FIELD_MAPS, getRecommendedDungeonForLevel, SEASON_0_MAX_LEVEL } from '@moratorium/shared';
import { GEAR_ICONS_BY_NAME, GEAR_ICONS_BY_SLOT, SHOP_POTION_ICONS, UI_ICONS } from '../config/iconRegistry';
import { SEAT_ART } from './customArt';
import { loadAhead, loadPictures, mayLoadAhead, pictureUrl } from './pictures';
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
    ready = image.decode().then(
      () => void keep.add(image),
      // Asked for again next time; where it is used, the picture still loads as usual.
      () => void held.delete(src),
    );
    held.set(src, ready);
  }
  return ready;
}
const keep = new Set<HTMLImageElement>();

async function preloadAll(sources: Iterable<string>) {
  const queue = [...new Set(sources)];
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let src = queue.shift(); src; src = queue.shift()) await preloadImage(src);
  }));
}

/** Every picture used by windows and HUDs (under 1 MB together). */
function preloadUiImages(): Promise<void> {
  const gear = [...Object.values(GEAR_ICONS_BY_SLOT), ...GEAR_ICONS_BY_NAME.map((g) => g.icon)];
  return preloadAll([
    ...Object.values(UI_ICONS),
    ...gear.flatMap((icon) => (icon ? [icon.src] : [])),
    ...Object.values(SHOP_POTION_ICONS),
    ...DUNGEON_SELECT_LIST.map((z) => pictureUrl(z.assets.preview)),
    ...SEAT_ART.flatMap((a) => [a.portrait, a.cutIn]),
  ]);
}

/** First: the town, while the player still looks at the title or signs in. */
export function prepareTown() {
  void loadPictures(townPictures());
  if (isPlaza25DRequested()) void import('./Field25DScene').catch(() => {}); // the scene asks again and copes
}

let restAsked = false;
/** Then, once the player is in: windows, the dungeon that suits them, and the life fields. Other dungeons wait until they are chosen. */
export async function prepareRest(level: number) {
  if (restAsked) return;
  restAsked = true;
  await preloadUiImages();
  if (!mayLoadAhead()) return;
  loadAhead(zonePictures(getRecommendedDungeonForLevel(Math.min(level, SEASON_0_MAX_LEVEL))));
  void document.fonts.load("16px 'KoPubBatang'", '의뢰').catch(() => {});
  if (!isPlaza25DRequested()) return;
  const { fieldPictures } = await import('./fieldPictures');
  loadAhead(Object.values(FIELD_MAPS).flatMap(fieldPictures));
}
