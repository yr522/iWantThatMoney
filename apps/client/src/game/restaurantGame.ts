import type { RestaurantRecipe } from '@moratorium/shared';

export type DishId = RestaurantRecipe['id'];
export const STEPS = {
  food_milk_bread: ['pour', 'knead', 'score', 'bake'],
  food_carrot_stew: ['cut', 'second', 'butter', 'add', 'stir', 'simmer'],
} as const;
export type Step = typeof STEPS[DishId][number];
export const directions = {
  pour: ['우유 붓기', '우유 단지를 밀가루 위로 끌어 붓는 동안 잡아 주세요.', 1],
  knead: ['반죽하기', '반죽을 꾹꾹 눌러 한 덩이로 뭉쳐 주세요.', 5],
  score: ['칼집 내기', '원하는 길이와 방향으로 쓱 그어 주세요.', 0],
  bake: ['빵 굽기', '금빛 칸에 닿으면 꺼내세요.', 1],
  cut: ['당근 ①', '선을 그어 썰고 원하는 만큼 더 썰어 주세요.', 0],
  second: ['당근 ②', '두 번째 당근도 원하는 방향으로 썰어 주세요.', 0],
  butter: ['버터 썰기', '버터를 원하는 방향으로 썰어 주세요.', 0],
  add: ['재료 넣기', '양쪽 그릇을 하나씩 솥 위로 끌어 주세요.', 2],
  stir: ['저어 주기', '솥 안을 빙글빙글 두 바퀴 저어 주세요.', 2],
  simmer: ['끓이기', '금빛 칸에 닿으면 불에서 내려 주세요.', 1],
} as const;
export const GOLD = [0.58, 0.88] as const;
export const cookingHeat = (p: Step) => p === 'bake' || p === 'simmer';
export const TAU = 2 * Math.PI;

export type Point = {x:number; z:number};
export type Stroke = {a:Point; b:Point};
export const vertical = (x:number):Stroke => ({a:{x,z:-0.69},b:{x,z:0.69}});
export class Cooking {
  index = 0;
  count = 0;
  elapsed = 0;
  pulse = 0;
  heat = 0;
  heating = false;
  cooked = 0;
  milk = 0;
  drag: { side:number; x:number; lift:number } | null = null;
  tilt = 0;
  pouring = -1;
  poured = [false,false];
  marks: Stroke[] = [];
  cuts: Stroke[][] = [[],[],[]];
  cursor:Point = {x:0,z:0};
  guide:Stroke|null=null;
  get cutting() { return this.slicing || this.phase==='score'; }
  get part() { return this.phase==='cut'?0:this.phase==='second'?1:this.phase==='butter'?2:-1; }
  get slicing() { return this.part >= 0; }
  get canNext() { return this.cutting && !this.transition; }
  next() {
    if (!this.canNext) return;
    this.transition = 0.32;
  }
  get loading() { return this.phase === 'pour' || this.phase === 'add'; }
  private inserted = 0;
  get ovenDepth() {
    if (this.ready) return Math.max(0,1-this.elapsed*1.7);
    if (this.heating) return Math.min(1,this.inserted+this.elapsed*1.4);
    return this.drag?.lift ?? 0;
  }
  get burn() { return Math.max(0,(this.heat-GOLD[1])/(1-GOLD[1])); }
  get bakeResult() {
    if (this.heat<GOLD[0]) return '빵이 아직 덜 익었어요.';
    if (this.heat===1) return '빵이 새까맣게 탔어요!';
    return this.burn>0 ? '빵이 조금 탔어요.' : '노릇하게 잘 구워졌어요!';
  }
  get waiting() { return this.heating && this.elapsed < (this.phase === 'bake' ? 1 : 0.45); }
  get progress() { return this.pouring < 0 ? 0 : Math.min(1,this.elapsed/1.22); }
  drop() {
    if (!this.drag || this.poured[this.drag.side] || this.phase !== 'add' || this.locked) return;
    this.pouring = this.drag.side;
    this.drag = null;
    this.elapsed = 0;
  }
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
  get locked() { return this.ready || this.pouring >= 0 || this.transition > 0 || this.pulse > 0.66; }

  tick(seconds: number) {
    this.elapsed += seconds;
    this.pulse = Math.max(0, this.pulse - seconds * 3);
    if (this.phase === 'pour') {
      const flow = this.drag ? Math.max(0,1-Math.abs(this.drag.x)/1.48) : 0;
      this.tilt += (flow - this.tilt)*Math.min(1,seconds*9);
      if (this.drag && this.tilt > 0.55) {
        this.milk = Math.min(1,this.milk+seconds*this.tilt/1.5);
        if (this.milk >= 1) { this.transition = 0.55; this.drag = null; }
      }
    }
    if (this.pouring >= 0 && this.progress === 1) {
      this.poured[this.pouring] = true;
      this.pouring = -1;
      if (++this.count === 2) this.transition = 0.34;
    }
    if (this.heating && !this.waiting) {
      if (this.phase==='bake') {
        // Ignore only the part of this frame spent sliding into the oven.
        this.heat=Math.min(1,this.heat+Math.min(seconds,this.elapsed-1)*0.1225);
      } else {
        this.heat=Math.min(1,Math.max(0,this.heat+this.direction*seconds*0.245));
        if (this.heat===1 || this.heat===0) this.direction*=-1;
      }
      this.cooked=Math.max(this.cooked,this.heat);
    }
    if (this.transition > 0 && (this.transition -= seconds) <= 0) {
      this.transition=0;
      this.index++;
      this.cursor = {x:0,z:0};
      this.elapsed = this.pulse = this.count = 0;
    }
  }

  /** One deliberate press, knife stroke, or keyboard action. */
  press(at?: Stroke) {
    if (this.locked) return false;
    if (this.loading) {
      this.drag = {side:this.poured[0]?1:0,x:0,lift:1};
      if (this.phase === 'add') this.drop();
      return true;
    }
    if (this.cutting) {
      const list=this.slicing ? this.cuts[this.part] : this.marks;
      const stroke=at ?? vertical(((list.length*0.618+0.5)%1-0.5)*(this.slicing?2.62:1.85));
      const {a,b}=stroke;
      if (Math.hypot(a.x-b.x,a.z-b.z)<0.035) return false;
      this.cursor=b;
      list.push(stroke);
      this.count++;
      this.pulse=1;
      return true;
    }
    if (cookingHeat(this.phase)) {
      if (this.waiting) return false;
      if (!this.heating) {
        this.inserted = this.ovenDepth;
        this.heating = true;
        this.elapsed = 0;
      } else if (this.phase==='bake' || (this.heat >= GOLD[0] && this.heat <= GOLD[1])) {
        this.ready=true;
        this.heating=false;
        this.elapsed=0;
      } else this.missed=true;
      return true;
    }
    if (this.phase === 'stir') {
      this.angle += TAU / 8;
      this.turn(TAU / 8);
      return true;
    }
    this.pulse = 1;
    if (++this.count === this.target) {
      this.transition = 0.52;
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
  release() {
    this.last = null;
    this.guide = null;
    this.drag = null;
  }
}
