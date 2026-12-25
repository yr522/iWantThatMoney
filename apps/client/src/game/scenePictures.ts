/** Which pictures each place needs before it can be shown. Life fields are in fieldPictures.ts, next to Three.js. */
import type { DungeonZoneDef } from '@moratorium/shared';
import { stagePictures } from './hunt3d/stage';
import { isHunt3DPossible } from './plazaFeatureFlag';
import { INN_ROOM_PICTURE, TOWN_TEXTURES } from './plazaTownLayout';

/** 유저 원화 (public/assets/sprites/user-temp). 모두 같은 캔버스 크기와 발 위치로 그려져 있다. */
export const CUSTOM_SPRITES = {
  idle: 'new_idle_woman',
  walk1: 'walk1_woman',
  walk2: 'walk2_woman',
  walk3: 'walk3_woman',
  heart: 'heart_woman',
  hello1: 'new_hello1_woman',
  hello2: 'new_hello2_woman',
  hello3: 'new_hello3_woman',
  sit: 'new_sit_woman',
} as const;
export type CustomSpriteId = keyof typeof CUSTOM_SPRITES;
export const customSpriteSrc = (id: CustomSpriteId) => `./assets/sprites/user-temp/${CUSTOM_SPRITES[id]}.png`;

export const customSpritePictures = () => (Object.keys(CUSTOM_SPRITES) as CustomSpriteId[]).map(customSpriteSrc);
export const townPictures = () => [...Object.values(TOWN_TEXTURES), ...customSpritePictures()];
export const innPictures = () => [INN_ROOM_PICTURE.src, ...customSpritePictures()];

/** The 3D road's pictures, or those of the flat one where 3D cannot run. */
export function zonePictures(zone: DungeonZoneDef, flat = !isHunt3DPossible()): string[] {
  if (!flat) return stagePictures(zone);
  const { bg, floor, midPrimary, midSecondary, midFence, fgPrimary, fgSecondary } = zone.assets;
  return [bg, floor, midPrimary, midSecondary, midFence, fgPrimary, fgSecondary, zone.boss.spriteUrl, ...zone.mobs.map((m) => m.spriteUrl)]
    .filter((src): src is string => Boolean(src));
}
