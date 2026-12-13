import { COOKING_RECIPES } from './gameData.js';
import type { CharacterProfile } from './types.js';

export const FOOD_STACK = 999;
export const MEAL_MS = 10 * 60_000;
export const MAX_MEAL_MS = 12 * 60 * 60_000;
export type MealAction = 'buy' | 'cook' | 'eat';

export function foodChange(p: CharacterProfile, action: MealAction, id: string, qty: number, now: number, replace = false) {
  const rec = COOKING_RECIPES.find(r => r.id === id);
  if (!rec || !Number.isInteger(qty) || qty < 1 || qty > FOOD_STACK) return null;
  const count = p.foodStock?.[id] ?? 0;
  const foodStock = { ...p.foodStock, [id]: count + (action === 'eat' ? -qty : qty) };
  if (foodStock[id] < 0 || foodStock[id] > FOOD_STACK) return null;
  if (action === 'buy') {
    const gold = p.gold - rec.price * qty;
    return gold < 0 ? null : { ...p, foodStock, gold };
  }
  if (action === 'cook') {
    const wheat = (p.wheat ?? 0) - rec.wheatCost * qty;
    const herbs = (p.herbs ?? 0) - rec.herbCost * qty;
    const starBerries = (p.starBerries ?? 0) - rec.berryCost * qty;
    if (Math.min(wheat, herbs, starBerries) < 0) return null;
    return { ...p, foodStock, wheat, herbs, starBerries };
  }
  const old = p.activeBuff && p.activeBuff.expiresAt > now ? p.activeBuff : null;
  if (old && old.id !== id && !replace) return null;
  const expiresAt = (old?.id === id ? old.expiresAt : now) + MEAL_MS * qty;
  if (expiresAt - now > MAX_MEAL_MS) return null;
  const { name, atkBonusPct, hpBonusPct, critBonusPct } = rec;
  return { ...p, foodStock, activeBuff: { id, name, atkBonusPct, hpBonusPct, critBonusPct, expiresAt } };
}
