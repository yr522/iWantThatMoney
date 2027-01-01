import { COOKING_RECIPES } from './gameData.js';
import type { LifeMaterialId } from './life.js';
import type { CharacterProfile } from './types.js';

/**
 * "Any fish", "any wood": a slot of a recipe the cook fills with one material of the group.
 * Each list runs from the most common to the rarest; that order decides what is picked first.
 */
export const INGREDIENT_GROUPS = {
  mushroom: { name: '버섯', ids: ['brown_cap', 'milk_cap'] },
  fish: { name: '생선', ids: ['silver_crucian', 'golden_carp', 'amber_trout', 'sun_koi'] },
  wood: { name: '목재', ids: ['pine_log', 'oak_log', 'sun_heartwood'] },
} as const satisfies Record<string, { name: string; ids: readonly LifeMaterialId[] }>;
export type IngredientGroup = keyof typeof INGREDIENT_GROUPS;
export type FishId = typeof INGREDIENT_GROUPS.fish.ids[number];
export type WoodId = typeof INGREDIENT_GROUPS.wood.ids[number];
/** What the cook chose for each open slot. */
export interface IngredientPicks { fish?: FishId; wood?: WoodId; mushroom?: typeof INGREDIENT_GROUPS.mushroom.ids[number] }

// Restaurant dishes are consumables with a postal appraisal, never stock for the shop or quick crafting.
export const RESTAURANT_RECIPES = [
  {
    id: 'food_milk_bread', name: '우유빵', price: 100,
    description: '10분간 공격력 +8% · 최대 체력 +10%',
    atkBonusPct: 8, hpBonusPct: 10, critBonusPct: 0,
    ingredients: [['wheat_grain', 2], ['fresh_milk', 1]], choices: [],
  },
  {
    id: 'food_carrot_stew', name: '당근 스튜', price: 200,
    description: '10분간 최대 체력 +15% · 치명타 +5%',
    atkBonusPct: 0, hpBonusPct: 15, critBonusPct: 5,
    ingredients: [['amber_carrot', 1], ['golden_butter', 1], ['salt', 1]], choices: [],
  },
  {
    id: 'food_grilled_fish', name: '생선구이', price: 80,
    description: '10분간 공격력 +6% · 치명타 +3%',
    atkBonusPct: 6, hpBonusPct: 0, critBonusPct: 3,
    ingredients: [['salt', 1]], choices: [['fish', 1], ['wood', 1]],
  },
  {
    id: 'food_pasta', name: '크림 파스타', price: 200,
    description: '10분간 공격력 +8% · 최대 체력 +5% · 치명타 +4%',
    atkBonusPct: 8, hpBonusPct: 5, critBonusPct: 4,
    ingredients: [['wheat_grain', 2], ['fresh_egg', 1], ['fresh_milk', 1], ['artisan_cheese', 1]], choices: [],
  },
  {
    id: 'food_omelet', name: '오믈렛', price: 200,
    description: '10분간 공격력 +5% · 최대 체력 +15%',
    atkBonusPct: 5, hpBonusPct: 15, critBonusPct: 0,
    ingredients: [['fresh_egg', 2], ['fresh_milk', 1], ['golden_butter', 1]], choices: [],
  },
  {
    id: 'food_pizza', name: '토마토 치즈 피자', price: 200,
    description: '10분간 공격력 +10% · 치명타 +4%',
    atkBonusPct: 10, hpBonusPct: 0, critBonusPct: 4,
    ingredients: [['wheat_grain', 2], ['tomato', 2], ['artisan_cheese', 1]], choices: [],
  },
  {
    id: 'food_cake', name: '딸기 케이크', price: 200,
    description: '10분간 최대 체력 +10% · 치명타 +7%',
    atkBonusPct: 0, hpBonusPct: 10, critBonusPct: 7,
    ingredients: [['wheat_grain', 2], ['fresh_egg', 2], ['fresh_milk', 1], ['strawberry', 3]], choices: [],
  },
  {
    id: 'food_gratin', name: '버섯 감자 그라탕', price: 200,
    description: '10분간 공격력 +6% · 최대 체력 +12% · 치명타 +2%',
    atkBonusPct: 6, hpBonusPct: 12, critBonusPct: 2,
    ingredients: [['potato', 2], ['fresh_milk', 1], ['artisan_cheese', 1]], choices: [['mushroom', 2]],
  },
] as const satisfies readonly {
  id: string; name: string; price: number; description: string;
  atkBonusPct: number; hpBonusPct: number; critBonusPct: number;
  /** Always these materials. */
  ingredients: readonly (readonly [LifeMaterialId, number])[];
  /** Slots filled with one material of a group. */
  choices: readonly (readonly [IngredientGroup, number])[];
}[];
export type RestaurantRecipe = typeof RESTAURANT_RECIPES[number];
type DishSlots = {
  ingredients: readonly (readonly [LifeMaterialId, number])[];
  choices: readonly (readonly [IngredientGroup, number])[];
};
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

/** The most common material of a group the character has enough of, or the most common one when there is none. */
export function commonIngredient(have: CharacterProfile['lifeMaterials'], group: IngredientGroup, need = 1): LifeMaterialId {
  const ids: readonly LifeMaterialId[] = INGREDIENT_GROUPS[group].ids;
  return ids.find(id => (have?.[id] ?? 0) >= need) ?? ids[0];
}

/** The slots of a dish filled in: the cook's own pick while there is enough of it, else the most common in the bag. */
export function fillPicks(p: Pick<CharacterProfile, 'lifeMaterials'>, dish: DishSlots, chosen: IngredientPicks = {}): IngredientPicks {
  return Object.fromEntries(dish.choices.map(([group, need]) => {
    const pick = chosen[group];
    return [group, pick && (p.lifeMaterials?.[pick] ?? 0) >= need ? pick : commonIngredient(p.lifeMaterials, group, need)];
  }));
}

/** Everything one serving uses, or null when a slot is empty or holds something outside its group. */
export function dishCost(dish: DishSlots, picks: IngredientPicks = {}): (readonly [LifeMaterialId, number])[] | null {
  const cost = [...dish.ingredients];
  for (const [group, need] of dish.choices) {
    const pick = picks[group];
    if (!pick || !(INGREDIENT_GROUPS[group].ids as readonly string[]).includes(pick)) return null;
    cost.push([pick, need]);
  }
  return cost;
}

/** One serving, paid for only when plated. Reject the whole change if any ingredient is missing. */
export function plateDish(p: CharacterProfile, id: string, picks?: IngredientPicks): CharacterProfile | null {
  const dish = RESTAURANT_RECIPES.find(r => r.id === id);
  const count = p.foodStock?.[id] ?? 0;
  const cost = dish && dishCost(dish, picks);
  if (!cost || count >= FOOD_STACK) return null;
  const lifeMaterials = { ...p.lifeMaterials };
  for (const [key, amount] of cost) {
    const have = lifeMaterials[key] ?? 0;
    if (have < amount) return null;
    lifeMaterials[key] = have - amount;
  }
  return { ...p, lifeMaterials, foodStock: { ...p.foodStock, [id]: count + 1 } };
}
