import type { DungeonZoneId, StarterClassId } from './types.js';

export const PARTY_MAX = 4;
export const PARTY_CHAT_MAX = 65;

/** A dungeon room someone made, as shown in the list (docs/19-inn-and-rooms.md). */
export interface DungeonRoom {
  id: string;
  zoneId: DungeonZoneId;
  hostId: string;
  members: Array<{ id: string; nickname: string; level: number; classId: StarterClassId }>;
}
/** Why a room could not be made or joined. `busy`: too many requests at once. `hunting`: already in a dungeon. */
export type RoomRefusal = 'gone' | 'full' | 'busy' | 'hunting';

/** What someone who hunts looks at: the fight, or the plaza and its fields while it goes on. */
export type HuntView = 'combat' | 'field';

/** Pictures a player chooses for their party card and ultimate. Pixel size of the stored JPEG. */
export const CUSTOM_ART_SIZES = {
  portrait: { width: 450, height: 612 },
  cutIn: { width: 1560, height: 390 },
} as const;
export type CustomArtKind = keyof typeof CUSTOM_ART_SIZES;
export const CUSTOM_ART_KINDS = Object.keys(CUSTOM_ART_SIZES) as CustomArtKind[];
