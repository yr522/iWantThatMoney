import { RARITY_META, type ItemRarity } from '@moratorium/shared';

/** Sockets on the turning ring. The big one in the middle comes on top of these. */
export const RING_SOCKETS = 10;

export type GachaRates = Record<ItemRarity, number>;

/**
 * PLACEHOLDER chances (percent) for the prototype. Nothing has been decided about what is drawn or how often;
 * in the real game the server rolls and this file only shows the outcome.
 */
export const RING_RATES: GachaRates = { common: 56, uncommon: 30, rare: 12, epic: 2 };
/** The middle socket is the one with better odds: rare or higher. */
export const CENTER_RATES: GachaRates = { common: 0, uncommon: 0, rare: 85, epic: 15 };

/** `ring` in the order the sockets light up, then the middle one. */
export interface GachaResult {
  ring: ItemRarity[];
  center: ItemRarity;
}

const ORDER: ItemRarity[] = ['common', 'uncommon', 'rare', 'epic'];

export const rarityColor = (rarity: ItemRarity): string => RARITY_META[rarity].color;
export const rarityLabel = (rarity: ItemRarity): string => RARITY_META[rarity].label;
export const rarityRank = (rarity: ItemRarity): number => ORDER.indexOf(rarity);

export function rollRarity(rates: GachaRates, random: () => number = Math.random): ItemRarity {
  const total = ORDER.reduce((sum, r) => sum + rates[r], 0);
  let left = random() * total;
  for (const rarity of ORDER) {
    if (rates[rarity] <= 0) continue;
    left -= rates[rarity];
    if (left < 0) return rarity;
  }
  return [...ORDER].reverse().find((r) => rates[r] > 0) ?? 'common';
}

export function rollGacha(random: () => number = Math.random): GachaResult {
  return {
    ring: Array.from({ length: RING_SOCKETS }, () => rollRarity(RING_RATES, random)),
    center: rollRarity(CENTER_RATES, random),
  };
}
