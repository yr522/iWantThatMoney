import { DUNGEON_SELECT_LIST, type DungeonZoneDef } from '@moratorium/shared';
import { GEAR_ICONS_BY_NAME, GEAR_ICONS_BY_SLOT, SHOP_POTION_ICONS, UI_ICONS } from '../config/iconRegistry';
import { ALLY_ART, CUSTOM_ART_SPECS } from './customArt';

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

/** Every picture used by windows and HUDs (under 1 MB together). Called once at startup. */
export function preloadUiImages() {
  const gear = [...Object.values(GEAR_ICONS_BY_SLOT), ...GEAR_ICONS_BY_NAME.map((g) => g.icon)];
  void preloadAll([
    ...Object.values(UI_ICONS),
    ...gear.flatMap((icon) => (icon ? [icon.src] : [])),
    ...Object.values(SHOP_POTION_ICONS),
    ...DUNGEON_SELECT_LIST.map((z) => z.assets.preview),
    ...Object.values(CUSTOM_ART_SPECS).map((s) => s.fallbackUrl),
    ...ALLY_ART.flatMap((a) => [a.portrait, a.cutIn]),
  ]);
}

/** Fetches a zone's large battle pictures into the browser cache while the player waits for a match. */
export function warmZone(zone: DungeonZoneDef) {
  for (const src of new Set(Object.values(zone.assets))) {
    if (typeof src === 'string' && src !== zone.assets.preview) fetch(src, { priority: 'low' } as RequestInit).catch(() => {});
  }
}
