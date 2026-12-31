import type React from 'react';
import { pictureUrl } from '../game/pictures';
import { dairyPicture } from '../game/ranchSprites';

/** Pixel icons drawn by scripts/draw-item-icons.mjs into public/assets/icons/items/<id>.webp. */
const DRAWN = [
  'copper_ore', 'iron_ore', 'salt', 'amber_quartz', 'sun_crystal',
  'pine_log', 'oak_log', 'amber_sap', 'acorn', 'sun_heartwood',
  'wheat_grain', 'amber_carrot', 'moon_berry',
  'silver_crucian', 'golden_carp', 'amber_trout', 'sun_koi',
  'rabbit_fur', 'sheep_wool', 'fresh_milk', 'fresh_egg',
  'herbs', 'wheat', 'berries', 'stones', 'shards',
  'food_milk_bread', 'food_carrot_stew', 'food_croissant', 'food_herbtea', 'food_stew', 'food_grilled_fish',
  'tomato', 'potato', 'strawberry', 'brown_cap', 'milk_cap', 'mackerel', 'jack_fish', 'red_bream', 'tuna', 'moon_fish', 'star_jelly', 'food_pasta', 'food_omelet', 'food_pizza', 'food_cake', 'food_gratin',
  'paper',
] as const;

const drawn = (id: string) => `./assets/icons/items/${id}.webp`;

/** Where each icon comes from; letter papers share one sheet, told apart by a tint. */
const ICONS: Record<string, { src: string; filter?: string }> = {
  ...Object.fromEntries(DRAWN.map((id) => [id, { src: drawn(id) }])),
  // The dairy bench already draws these two for its finish button.
  artisan_cheese: { src: dairyPicture('cheese') },
  golden_butter: { src: dairyPicture('butter') },
  plain: { src: drawn('paper') },
  rose: { src: drawn('paper'), filter: 'hue-rotate(-50deg) saturate(1.5)' },
  sky: { src: drawn('paper'), filter: 'hue-rotate(185deg) saturate(1.3)' },
};

export const ITEM_ICON_IDS: readonly string[] = Object.keys(ICONS);
export const hasItemIcon = (id: string) => Object.prototype.hasOwnProperty.call(ICONS, id);

interface Props {
  id: string;
  size?: number;
  alt?: string;
  className?: string;
  /** Shown for an id without a picture. */
  fallback?: React.ReactNode;
}

/** The picture of a material, food or letter paper, scaled without smoothing so the dots stay sharp. */
export function ItemIcon({ id, size = 30, alt, className, fallback }: Props) {
  const icon = hasItemIcon(id) ? ICONS[id] : undefined;
  if (!icon) return <>{fallback ?? null}</>;
  return <img src={pictureUrl(icon.src)} width={size} height={size} alt={alt ?? ''} className={className} draggable={false}
    style={{ imageRendering: 'pixelated', objectFit: 'contain', filter: icon.filter }} />;
}
