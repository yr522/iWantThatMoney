import { applyExpGain, BAG_MAX_SLOTS, DAYLIGHT_BLESSING_DURATION_SEC, dismantleItems, getKstDateKey } from './gameData.js';
import type { CharacterProfile, EquipmentItem } from './types.js';

/** What a moment of hunting brought in. Everything random is decided before; this only has to be added up. */
export interface HuntGain {
  exp: number;
  /** Whole gold. */
  gold: number;
  light: number;
  shards: number;
  stones: number;
  items: EquipmentItem[];
  kills: number;
  bossKills: number;
  /** Seconds of the day's blessing used up. */
  blessingSec: number;
  /** Bosses since the last epic, when that changed. */
  epicPity?: number;
}

export const emptyHuntGain = (): HuntGain => ({ exp: 0, gold: 0, light: 0, shards: 0, stones: 0, items: [], kills: 0, bossKills: 0, blessingSec: 0 });

export interface HuntGainResult {
  profile: CharacterProfile;
  /** What gear that no longer fit in the bag was turned into. Already part of the profile. */
  dismantled: { gold: number; stones: number };
}

/** Adds the rewards of a hunt to a character the moment they are earned (docs/27-background-hunt.md §3-3). */
export function applyHuntGain(profile: CharacterProfile, gain: HuntGain, now = Date.now()): HuntGainResult {
  const grown = applyExpGain(profile.level, profile.exp, gain.exp, profile.honorPoints);
  const bag = profile.inventory ?? [];
  const free = Math.max(0, BAG_MAX_SLOTS - bag.length);
  const dismantled = dismantleItems(gain.items.slice(free));
  const today = getKstDateKey(now);
  const usedToday = profile.daylightBlessingDate === today ? (profile.daylightBlessingSecUsed ?? 0) : 0;
  return {
    dismantled,
    profile: {
      ...profile,
      level: grown.level,
      exp: grown.exp,
      maxExp: grown.maxExp,
      honorPoints: grown.honorPoints,
      gold: profile.gold + gain.gold + dismantled.gold,
      residualLight: profile.residualLight + gain.light,
      starShards: profile.starShards + gain.shards,
      enhanceStones: (profile.enhanceStones ?? 0) + gain.stones + dismantled.stones,
      inventory: gain.items.length && free ? [...bag, ...gain.items.slice(0, free)] : profile.inventory,
      ...(gain.epicPity !== undefined && { bossEpicPityCount: gain.epicPity }),
      ...(gain.blessingSec > 0 && {
        daylightBlessingDate: today,
        daylightBlessingSecUsed: Math.min(DAYLIGHT_BLESSING_DURATION_SEC, usedToday + gain.blessingSec),
      }),
    },
  };
}
