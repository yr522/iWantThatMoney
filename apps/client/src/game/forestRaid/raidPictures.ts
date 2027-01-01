/** What the forest trail shows: names only, so the loading screen can fetch them without the 3D code. */
import { DUNGEON_ZONES, RAID_ZONE_ID } from '@moratorium/shared';
import { propSrc } from '../hunt3d/stage';
import { forest } from '../hunt3d/stages/forest';

export const WOODS = [
  'forest_cedar', 'forest_hollow_king', 'forest_root_arch', 'forest_root_tangle', 'forest_leaning_trunk', 'forest_shrine', 'forest_vine_tree',
  'forest_stump', 'forest_fallen_log', 'forest_fern', 'forest_broadleaf', 'forest_glowcaps', 'forest_redcaps', 'forest_moss_rock',
  'forest_close_fern', 'forest_ridge1', 'bush', 'oak', 'ruin_column',
];
export const woodsSrc = (k: string) => (k === 'ruin_column' ? './assets/maps/life-common/ruin_column.webp' : propSrc(RAID_ZONE_ID, k, forest.props[k]));

export function raidPictures(): string[] {
  const { boss, mobs } = DUNGEON_ZONES[RAID_ZONE_ID];
  return [...WOODS.map(woodsSrc), boss.spriteUrl, ...mobs.map((m) => m.spriteUrl)].filter((src): src is string => Boolean(src));
}
