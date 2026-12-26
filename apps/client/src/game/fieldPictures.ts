import type { FieldMapDef } from '@moratorium/shared';
import { plantPictures } from './fieldFloors';
import { gatherPictures } from './mineController';
import { ranchPictures } from './ranchSprites';
import { customSpritePictures } from './scenePictures';

/** Everything a 2.5D field shows, on all its floors. */
export function fieldPictures(map: FieldMapDef): string[] {
  return [
    ...customSpritePictures(),
    map.floor.texture,
    map.backdrop.texture,
    ...map.props.map((p) => p.tex),
    ...(map.mining ? gatherPictures(map.mining.activity) : []),
    ...(map.layout ? plantPictures(map.layout) : []),
    ...(map.id === 'solaris_ranch' ? ranchPictures() : []),
  ];
}
