import { COOKING_RECIPES } from './gameData.js';
import type { LifeMaterialId } from './life.js';
import type { CharacterProfile } from './types.js';

// Restaurant dishes are consumables with a postal appraisal, never stock for the shop or quick crafting.
export const RESTAURANT_RECIPES = [
  {
    id: 'food_milk_bread', name: '우유빵', price: 100,
    description: '10분간 공격력 +8% · 최대 체력 +10%',
    atkBonusPct: 8, hpBonusPct: 10, critBonusPct: 0,
    ingredients: [['wheat_grain', 2], ['fresh_milk', 1]],
  },
  {
    id: 'food_carrot_stew', name: '당근 스튜', price: 200,
    description: '10분간 최대 체력 +15% · 치명타 +5%',
    atkBonusPct: 0, hpBonusPct: 15, critBonusPct: 5,
    ingredients: [['amber_carrot', 2], ['golden_butter', 1], ['salt', 1]],
  },
] as const satisfies readonly {
  id: string; name: string; price: number; description: string;
  atkBonusPct: number; hpBonusPct: number; critBonusPct: number;
  ingredients: readonly (readonly [LifeMaterialId, number])[];
}[];
export type RestaurantRecipe = typeof RESTAURANT_RECIPES[number];
export const FOOD_DEFS = [...COOKING_RECIPES, ...RESTAURANT_RECIPES];

export const FOOD_STACK = 999;
export const MEAL_MS = 10 * 60_000;
export const MAX_MEAL_MS = 12 * 60 * 60_000;
export type MealAction = 'buy' | 'cook' | 'eat';

export function foodChange(p: CharacterProfile, action: MealAction, id: string, qty: number, now: number, replace = false) {
  const rec = FOOD_DEFS.find(r => r.id === id);
  if (!rec || !Number.isInteger(qty) || qty < 1 || qty > FOOD_STACK) return null;
  const count = p.foodStock?.[id] ?? 0;
  const foodStock = { ...p.foodStock, [id]: count + (action === 'eat' ? -qty : qty) };
  if (foodStock[id] < 0 || foodStock[id] > FOOD_STACK) return null;
  if ('ingredients' in rec && action !== 'eat') return null;
  if (action === 'buy') {
    const gold = p.gold - rec.price * qty;
    return gold < 0 ? null : { ...p, foodStock, gold };
  }
  if (action === 'cook' && 'wheatCost' in rec) {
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

/** One serving, paid for only when plated. Reject the whole change if any ingredient is missing. */
export function plateDish(p: CharacterProfile, id: string): CharacterProfile | null {
  const dish = RESTAURANT_RECIPES.find(r => r.id === id);
  const count = p.foodStock?.[id] ?? 0;
  if (!dish || count >= FOOD_STACK) return null;
  const lifeMaterials = { ...p.lifeMaterials };
  for (const [key, amount] of dish.ingredients) {
    const have = lifeMaterials[key] ?? 0;
    if (have < amount) return null;
    lifeMaterials[key] = have - amount;
  }
  return { ...p, lifeMaterials, foodStock: { ...p.foodStock, [id]: count + 1 } };
}
