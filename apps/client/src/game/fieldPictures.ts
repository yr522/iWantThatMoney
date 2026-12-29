import type { FieldMapDef } from '@moratorium/shared';
import { GARDEN_ART } from './plazaGardens';
import { townProps } from './plazaPaths';
import { plantPictures } from './fieldFloors';
import { gatherPictures } from './mineController';
import { ranchPictures } from './ranchSprites';
import { petPictures } from './petSprites';
import { customSpritePictures } from './scenePictures';

/** Everything a 2.5D field shows, on all its floors. */
export function fieldPictures(map: FieldMapDef): string[] {
  return [
    ...customSpritePictures(),
    ...petPictures(),
    map.floor.texture,
    map.backdrop.texture,
    ...townProps(map).map((p) => p.tex),
    ...(map.id === 'solaris_plaza' ? GARDEN_ART : []),
    ...(map.mining ? gatherPictures(map.mining.activity) : []),
    ...(map.layout ? plantPictures(map.layout) : []),
    ...(map.id === 'solaris_ranch' ? ranchPictures() : []),
  ];
}
