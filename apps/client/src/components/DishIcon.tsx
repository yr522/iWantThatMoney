import type { DishId } from '../game/restaurantGame';
import { ItemIcon } from './ItemIcon';

/** A restaurant dish, drawn by scripts/draw-item-icons.mjs like every other item. */
export function DishIcon({ id, size = 40 }: { id: DishId; size?: number }) {
  return <ItemIcon id={id} size={size} />;
}
