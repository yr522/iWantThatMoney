/** The five feast dishes on their board. Each part is built the first time it is needed and kept for the visit. */
import * as THREE from 'three';
import { clamp01 } from './kitchenScene';
import { CakeDish } from './mealCake';
import { GratinDish } from './mealGratin';
import type { Meal, MealKit, MealView } from './mealKit';
import { OmeletDish } from './mealOmelet';
import { PastaDish } from './mealPasta';
import { PizzaDish } from './mealPizza';
import { Beating, Chopping, Dough, Mortar, Produces, mixingBowl } from './mealPrep';
import { MealTools } from './mealTools';
import { GOLD, STEPS, type Cooking, type Step } from './restaurantGame';

type Part = 'beating' | 'dough' | 'chopping' | 'mortar' | 'food_pasta' | 'food_omelet' | 'food_pizza' | 'food_cake' | 'food_gratin';
/** Steps that are done before the dish itself is on the board. */
function partOf(s: Cooking, phase: MealView['phase']): Part {
  switch (phase) {
    case 'egg': case 'eggs': case 'whisk': case 'cream': return 'beating';
    case 'milk': return s.dish === 'food_omelet' ? 'beating' : s.dish as Part;
    case 'roll': case 'noodle': return 'dough';
    case 'tomatoes': case 'potatoes': case 'caps': case 'berries': return 'chopping';
    case 'crush': return 'mortar';
    default: return s.dish as Part;
  }
}

export class FeastTable {
  readonly group = new THREE.Group();
  private readonly parts = new Map<Part, Meal>();
  private readonly produce: Produces;
  private readonly tools: MealTools;
  private readonly chopping: Chopping;
  private readonly glide = new Map<Step, number>();
  private cook: Cooking | null = null;
  private last = 0;

  constructor(private readonly kit: MealKit) {
    this.produce = new Produces(kit);
    this.tools = new MealTools(kit, mixingBowl(kit));
    this.chopping = new Chopping(kit, this.produce);
    this.group.add(this.tools.group);
  }
  private part(name: Part): Meal {
    let part = this.parts.get(name);
    if (part) return part;
    const { kit, produce } = this;
    switch (name) {
      case 'beating': part = new Beating(kit); break;
      case 'dough': part = new Dough(kit); break;
      case 'chopping': part = this.chopping; break;
      case 'mortar': part = new Mortar(kit, produce); break;
      case 'food_pasta': part = new PastaDish(kit); break;
      case 'food_omelet': part = new OmeletDish(kit); break;
      case 'food_pizza': part = new PizzaDish(kit); break;
      case 'food_cake': part = new CakeDish(kit, produce); break;
      case 'food_gratin': part = new GratinDish(kit); break;
    }
    this.parts.set(name, part);
    this.group.add(part.group);
    return part;
  }

  draw(s: Cooking, preview: boolean, time: number) {
    const dt = clamp01(time - this.last), steps = STEPS[s.dish] as readonly Step[], done = preview || s.ready;
    this.last = time;
    const fresh = this.cook !== s;
    if (fresh) { this.cook = s; this.glide.clear(); }
    steps.forEach((step, i) => {
      const goal = done || i < s.index ? 1 : i > s.index ? 0 : Math.min(1, s.count / s.target), now = this.glide.get(step) ?? goal;
      this.glide.set(step, fresh ? goal : Math.abs(goal - now) < 0.002 ? goal : now + (goal - now) * (1 - Math.exp(-dt * 9)));
    });
    const phase = done ? 'served' : s.phase, heating = s.index >= steps.findIndex((p) => p === 'roast' || p === 'fry' || p === 'boil');
    const heat = preview ? 0.74 : heating ? s.heat : 0;
    const view: MealView = {
      s, phase, preview, time, at: (step) => this.glide.get(step) ?? (done ? 1 : 0),
      cook: clamp01(heat / GOLD[0]), burn: preview ? 0 : s.burn,
      ground: -this.group.position.y,
      x: Math.max(-2.6, Math.min(2.6, s.cursor.x)), z: Math.max(-1.65, Math.min(1.65, s.cursor.z)),
    };
    this.produce.pick(s.picks.mushroom);
    const shown = this.part(partOf(s, phase));
    for (const part of this.parts.values()) part.group.visible = part === shown;
    shown.show(view);
    this.tools.show(view);
  }

  /** What was cut lives outside the scene's own list. */
  dispose() { this.chopping.dispose(); }
}
