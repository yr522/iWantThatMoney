import type { RestaurantRecipe } from '@moratorium/shared';

export type DishId = RestaurantRecipe['id'];
export const STEPS = {
  food_milk_bread: ['pour', 'knead', 'score', 'bake'],
  food_carrot_stew: ['cut', 'butter', 'stir', 'simmer'],
} as const;
export type Step = typeof STEPS[DishId][number];
export const directions = {
  pour: ['우유 붓기', '우유 단지를 눌러 곱게 간 밀가루에 부어 주세요.', 1],
  knead: ['반죽하기', '반죽을 꾹꾹 눌러 한 덩이로 뭉쳐 주세요.', 5],
  score: ['칼집 내기', '반죽 위를 쓱 그어 칼집을 내 주세요.', 3],
  bake: ['빵 굽기', '꾹 누르다가 금빛 칸에서 손을 떼세요.', 1],
  cut: ['당근 썰기', '도마 위 당근을 톡톡 눌러 썰어 주세요.', 6],
  butter: ['버터 넣기', '접시 위 버터를 눌러 당근과 함께 넣어 주세요.', 1],
  stir: ['저어 주기', '솥 안을 빙글빙글 두 바퀴 저어 주세요.', 2],
  simmer: ['끓이기', '꾹 누르다가 금빛 칸에서 손을 떼세요.', 1],
} as const;
export const GOLD = [0.58, 0.88] as const;
export const cookingHeat = (p: Step) => p === 'bake' || p === 'simmer';
export const TAU = 2 * Math.PI;

export class Cooking {
  index = 0;
  count = 0;
  elapsed = 0;
  pulse = 0;
  heat = 0;
  holding = false;
  missed = false;
  ready = false;
  angle = 0;
  private last: number | null = null;
  private travel = 0;
  private direction = 1;
  private transition = 0;

  constructor(readonly dish: DishId) {}
  get phase() { return STEPS[this.dish][this.index]; }
  get target() { return directions[this.phase][2]; }
  get locked() { return this.ready || this.transition > 0 || this.pulse > 0.66; }

  tick(seconds: number) {
    this.elapsed += seconds;
    this.pulse = Math.max(0, this.pulse - seconds * 3);
    if (this.holding) {
      // Sweep back for another try. There is no penalty for missing the first pass.
      const next = this.heat + this.direction * seconds * 0.61;
      this.heat = Math.min(1, Math.max(0, next));
      if (next >= 1 || next <= 0) this.direction *= -1;
    }
    if (this.transition > 0 && (this.transition -= seconds) <= 0) {
      this.index++;
      this.elapsed = this.pulse = this.count = 0;
    }
  }

  /** One deliberate press, knife stroke, or keyboard action. */
  press() {
    if (this.locked || this.holding) return false;
    if (cookingHeat(this.phase)) {
      this.holding = true;
      this.missed = false;
      this.direction = 1;
      this.heat = 0;
      return true;
    }
    if (this.phase === 'stir') {
      this.angle += TAU / 8;
      this.turn(TAU / 8);
      return true;
    }
    this.pulse = 1;
    if (++this.count === this.target) {
      this.transition = this.phase === 'pour' || this.phase === 'butter' ? 1.35 : 0.52;
      this.elapsed = 0;
    }
    return true;
  }

  // Only count arcs within the rim. Reset on leaving the pot or lifting a finger.
  stir(x: number, y: number) {
    if (this.phase !== 'stir' || this.locked) return;
    const r = Math.hypot(x, y);
    if (r < 0.13 || r > 1.38) { this.last = null; return; }
    const a = Math.atan2(y, x);
    if (this.last !== null) {
      const delta = a - this.last;
      const arc = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(arc) < 1.65) this.turn(arc);
    }
    this.angle = this.last = a;
  }
  private turn(delta: number) {
    this.travel += delta;
    this.count = Math.min(this.target, Math.abs(this.travel) / TAU);
    if (this.count >= this.target - 1e-6) {
      this.count = this.target;
      this.transition = 0.35;
    }
  }
  release(cancel = false) {
    this.last = null;
    if (!this.holding) return;
    this.holding = false;
    if (!cancel && this.heat >= GOLD[0] && this.heat <= GOLD[1]) this.ready = true;
    else { this.heat = 0; this.missed = !cancel; }
  }
}
