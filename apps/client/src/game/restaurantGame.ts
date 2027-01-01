import type { IngredientPicks, RestaurantRecipe } from '@moratorium/shared';

export type DishId = RestaurantRecipe['id'];
export const FEAST = {
  food_pasta:['egg','roll','noodle','boil','milk','grate','mix'],
  food_omelet:['eggs','milk','whisk','melt','pan','fry','fold'],
  food_pizza:['roll','tomatoes','tomatoes2','crush','spread','mozzarella','topping','roast','basil','slice'],
  food_cake:['eggs','whisk','mould','roast','cream','ice','pipe','berries','berries2','berries3','decorate'],
  food_gratin:['potatoes','potatoes2','caps','caps2','layer','milk','grate','roast'],
} as const;
export const STEPS = {
  ...FEAST,
  food_milk_bread: ['pour', 'knead', 'score', 'bake'],
  food_carrot_stew: ['cut', 'butter', 'add', 'season', 'stir', 'simmer'],
  food_grilled_fish: ['clean', 'salt', 'grill'],
} as const;
export type Step = typeof STEPS[DishId][number];
/** What each step is called, and how often it has to be done. */
export const directions = {
  egg:['달걀 깨기', 1],
  eggs:['달걀 깨기', 2],
  milk:['우유 붓기', 1],
  roll:['반죽 밀기', 12],
  noodle:['면 썰기', 3],
  boil:['면 삶기', 1],
  grate:['치즈 갈기', 10],
  mix:['소스 섞기', 8],
  whisk:['풀어 주기', 8],
  melt:['버터 녹이기', 5],
  pan:['달걀물 붓기', 1],
  fry:['약불에 익히기', 1],
  fold:['오믈렛 접기', 4],
  tomatoes:['첫 번째 토마토 썰기', 2],
  tomatoes2:['두 번째 토마토 썰기', 2],
  mozzarella:['모짜렐라 썰기', 3],
  topping:['모짜렐라 올리기', 6],
  basil:['바질 올리기', 5],
  crush:['소스 만들기', 5],
  spread:['소스 바르기', 10],
  roast:['화덕 굽기', 1],
  slice:['피자 자르기', 1],
  mould:['틀에 붓기', 1],
  cream:['크림 올리기', 10],
  ice:['크림 펴기', 8],
  pipe:['크림 짜기', 3],
  berries:['첫 번째 딸기 썰기', 1],
  berries2:['두 번째 딸기 썰기', 1],
  berries3:['세 번째 딸기 썰기', 1],
  decorate:['딸기 올리기', 3],
  potatoes:['첫 번째 감자 썰기', 3],
  potatoes2:['두 번째 감자 썰기', 3],
  caps:['첫 번째 버섯 썰기', 2],
  caps2:['두 번째 버섯 썰기', 2],
  layer:['겹쳐 담기', 6],
  pour: ['우유 붓기', 1],
  knead: ['반죽하기', 5],
  score: ['칼집 내기', 0],
  bake: ['빵 굽기', 1],
  cut: ['당근 썰기', 0],
  butter: ['버터 썰기', 0],
  add: ['재료 넣기', 2],
  season: ['소금 넣기', 0],
  stir: ['저어 주기', 2],
  simmer: ['끓이기', 1],
  clean: ['생선 손질', 0],
  salt: ['소금 밑간', 0],
  grill: ['굽기', 1],
} as const;
/** What lies under the knife in the steps that cut one thing up. Only one is on the board at a time. */
export const CHOPS = {
  tomatoes:'tomato', tomatoes2:'tomato', mozzarella:'mozzarella', potatoes:'potato', potatoes2:'potato', caps:'cap', caps2:'cap', berries:'strawberry', berries2:'strawberry', berries3:'strawberry',
} as const;
/** Steps where every press puts one thing down. */
export const PLACED:readonly Step[] = ['pipe','decorate','topping','basil'];
export const GOLD = [0.58, 0.88] as const;
export const cookingHeat = (p: Step) => p === 'roast' || p === 'boil' || p === 'fry' || p === 'bake' || p === 'simmer' || p === 'grill';
export const TAU = 2 * Math.PI;

/** The salt shaker: where it stands, where it tips salt, and how far it turns when tipped. */
export const SHAKER = {
  home: { x: 2.35, y: 0 },
  /** Height of the turning point above the shaker's foot, and of the holes above that point. */
  pivot: 0.4,
  spout: 0.42,
  /** Fully tipped, in radians, leaning towards the pot. */
  turn: 2.0,
  /** Tipped this far, the shaker lets salt out. */
  pours: 0.62,
  /** The shortest time between two clumps. */
  cooldown: 0.24,
  /** A shake has to travel this far before it turns back. */
  stroke: 0.14,
  /** A clump reaches the fish at this age. */
  lands: 0.5,
  /** A clump is gone once it is this old. */
  life: 0.65,
  /** Where Space holds the shaker. */
  over: { x: 0.45, y: 1.95 },
} as const;
/** True while the shaker is held above the pot. */
export const overPot = (x: number, y: number) => Math.abs(x) < 1.15 && y > 1.55;
/** The same over the fish: it is longer than the pot, and tipped salt comes out left of the shaker. */
export const overFish = (x: number, y: number) => x > -1 && x < 1.75 && y > 1.55;
export type SaltBurst = { id: number; x: number; y: number; age: number; landed?: boolean };

/** Cleaning the fish: where its scales are (an ellipse on the board), and the knife that takes them off. */
export const SCALES = {
  x: 0.14, rx: 0.92, rz: 0.4,
  /** How far from the pointer the knife scrapes. */
  reach: 0.15,
  /** Share of the scales gone when the last ones come off by themselves. */
  enough: 0.8,
  cols: 24, rows: 10,
} as const;
/** Grilling: seconds to lay the fish down, to turn it over, and how fast one side browns. */
export const GRILL = { lay: 1, flip: 0.95, lift: 0.9, rate: 0.16 } as const;

/** Where the eggs lie beside the flour or the bowl, and seconds for one to rise over it. */
export const EGG_SEATS = { egg: [{ x: 1.42, z: 0.5 }], eggs: [{ x: 1.62, z: 0.2 }, { x: 1.62, z: 0.8 }] } as const;
const EGG_RISE = 0.45;
/**
 * The grater follows the pointer over the dish, within an ellipse round `mid`, and holds still while the cheese is rubbed.
 * The face is half its rough side, in the grater's own units; cheese rubbed this far gives one pinch.
 */
export const GRATER = { y: 1.18, mid: 0.3, range: { x: 0.8, z: 0.5 }, size: 1.2, face: { x: 0.44, z: 0.6 }, rub: 0.3, fall: 0.45 } as const;
/** Most pinches a dish can show. There is no end to the cheese: where the heap is full, more falls onto what lies there. */
export const PINCHES = 480;
/** Cheese heaps up where it falls: so many pinches within this distance of each other, and no further out than `edge`. */
const HEAP = { near: 0.18, full: 9, edge: 0.98 } as const;
/** The cheese in the hand gets smaller over this many pinches, and then stays as it is. */
export const WORN = 45;
/** How far to either side the noodle knife goes; it always cuts the whole length. */
const NOODLE = { side: 1.42, end: 1.68 } as const;
/** Seconds to lift the pot off the fire. */
export const POT_LIFT = 0.8;
/** Strokes kept for one step. */
const MOST_STROKES = 96;

export type Point = {x:number; z:number};
export type Stroke = {a:Point; b:Point};
/** From a point to the nearest part of a stroke. */
export function distanceTo(p:Point,{a,b}:Stroke) {
  const dx=b.x-a.x, dz=b.z-a.z, long=dx*dx+dz*dz;
  const q=long ? Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/long)) : 0;
  return Math.hypot(p.x-a.x-dx*q,p.z-a.z-dz*q);
}
export const vertical = (x:number):Stroke => ({a:{x,z:-0.69},b:{x,z:0.69}});
/** A straight cut through the dough from its far edge to its near one. */
export const lengthwise = (x:number):Stroke => {
  const at=Math.max(-NOODLE.side,Math.min(NOODLE.side,x));
  return {a:{x:at,z:-NOODLE.end},b:{x:at,z:NOODLE.end}};
};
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
  /** Strokes through the carrot and through the butter. */
  cuts: Stroke[][] = [[],[]];
  cursor:Point = {x:0,z:0};
  guide:Stroke|null=null;
  /** Cleaning starts with the scales; once they are off, the same knife scores the skin. */
  get scraping() { return this.phase==='clean' && !this.scaled; }
  get cutting() { return this.slicing || this.phase==='score' || (this.phase==='clean' && this.scaled); }
  /** The steps with the salt shaker. */
  get seasoning() { return this.phase==='season' || this.phase==='salt'; }
  get part() { return this.phase==='cut'?0:this.phase==='butter'?1:-1; }
  /** Tenderness of the carrot, 0 raw to 1 soft: it starts to give while it is stirred. */
  get tender() {
    if (this.phase==='stir') return 0.35*Math.min(1,this.count/2);
    return this.phase==='simmer' ? 0.35+0.65*Math.min(1,this.cooked/GOLD[0]) : 0;
  }
  get slicing() { return this.part >= 0; }
  get canNext() {
    if(this.feast) return !this.locked && (this.lifted ? this.elapsed>=POT_LIFT : !cookingHeat(this.phase) && this.count>=this.target);
    return (this.cutting || this.seasoning) && !this.transition; }
  next() {
    if (!this.canNext) return;
    if(this.feast){ this.advanceMeal(); return; }
    if (this.seasoning) this.releaseShaker();
    this.transition = 0.32;
  }
  // Cleaning: a coarse grid over the scaly skin remembers which parts the knife has passed over.
  scaled = false;
  /** Every pass of the knife, for the scene to paint. */
  scrapes: Stroke[] = [];
  private bare = new Set<number>();
  private static readonly skin = Array.from({ length: SCALES.cols * SCALES.rows }, (_, i): Point => ({
    x: SCALES.x + (((i % SCALES.cols) + 0.5) / SCALES.cols * 2 - 1) * SCALES.rx,
    z: ((Math.floor(i / SCALES.cols) + 0.5) / SCALES.rows * 2 - 1) * SCALES.rz,
  })).filter(p => ((p.x - SCALES.x) / SCALES.rx) ** 2 + (p.z / SCALES.rz) ** 2 <= 1);
  /** 0 to 1: how much of the skin is free of scales. */
  get scraped() { return this.scaled ? 1 : Math.min(1, this.bare.size / Cooking.skin.length / SCALES.enough); }
  /** One movement of the knife over the skin. True when scales came off. */
  scrape(stroke: Stroke) {
    if (!this.scraping || this.locked) return false;
    this.cursor = stroke.b;
    const before = this.bare.size;
    Cooking.skin.forEach((p, i) => { if (!this.bare.has(i) && distanceTo(p, stroke) <= SCALES.reach) this.bare.add(i); });
    if (this.bare.size === before) return false;
    this.scrapes.push(stroke);
    if (this.bare.size >= Cooking.skin.length * SCALES.enough) {
      this.scaled = true;
      this.count = 0;
      this.guide = null;
    }
    return true;
  }
  /** Where each clump of salt landed on the fish. */
  salted: number[] = [];
  // Seasoning: the shaker follows the pointer and lets out one clump per shake. There is no target and no limit.
  shaker: { x: number; y: number } = { ...SHAKER.home };
  shakerHeld = false;
  shakerTilt = 0;
  /** A short kick on every clump, for the shaker's little jolt. */
  shakerKick = 0;
  sprinkles = 0;
  saltBursts: SaltBurst[] = [];
  private saltCooldown = 0;
  private shakerWasTilted = false;
  /** Which way the last shake went: ±1 sideways, ±2 up and down, 0 at rest. */
  private lastShakeAxis = 0;
  private shakeAccum = 0;
  /** Seconds left of a Space press holding the shaker over the pot. */
  private autoShake = 0;
  private burstId = 0;
  get shakerOver() { return (this.phase === 'salt' ? overFish : overPot)(this.shaker.x, this.shaker.y); }
  /** Where the clumps come out, from the shaker's foot and how far it is tipped. */
  get spout() {
    const a = this.shakerTilt * SHAKER.turn;
    return { x: this.shaker.x - SHAKER.spout * Math.sin(a), y: this.shaker.y + SHAKER.pivot + SHAKER.spout * Math.cos(a) };
  }
  holdShaker(x: number, y: number) {
    if (!this.seasoning || this.locked) return;
    x = Math.max(-2.8, Math.min(2.9, x));
    y = Math.max(0, Math.min(3.2, y));
    const [dx, dy] = [x - this.shaker.x, y - this.shaker.y];
    if (this.shakerHeld && (dx || dy)) {
      const sideways = Math.abs(dx) > Math.abs(dy);
      const move = sideways ? dx : dy;
      const axis = Math.sign(move) * (sideways ? 1 : 2);
      // A shake is a stroke that turns back; a sharp flick downwards counts at once.
      if (axis === this.lastShakeAxis) this.shakeAccum += Math.abs(move);
      else {
        if (this.shakeAccum >= SHAKER.stroke) this.shakeSalt();
        this.lastShakeAxis = axis;
        this.shakeAccum = Math.abs(move);
      }
      if (dy <= -SHAKER.stroke) this.shakeSalt();
    }
    this.shaker = { x, y };
    this.shakerHeld = true;
  }
  releaseShaker() {
    this.shakerHeld = false;
    this.lastShakeAxis = 0;
    this.shakeAccum = 0;
  }
  private shakeSalt() {
    if (this.shakerOver && this.shakerTilt >= SHAKER.pours) this.emitSalt();
  }
  private emitSalt() {
    if (this.saltCooldown > 0) return false;
    const { x, y } = this.spout;
    this.saltBursts.push({ id: ++this.burstId, x, y, age: 0 });
    this.sprinkles++;
    this.saltCooldown = SHAKER.cooldown;
    this.shakerKick = 1;
    return true;
  }
  private season(seconds: number) {
    this.saltCooldown = Math.max(0, this.saltCooldown - seconds);
    this.shakerKick = Math.max(0, this.shakerKick - seconds * 6);
    for (const b of this.saltBursts) {
      b.age += seconds;
      if (b.age >= SHAKER.lands) this.settle(b);
    }
    this.saltBursts = this.saltBursts.filter((b) => b.age <= SHAKER.life);
    const auto = this.autoShake > 0;
    if (auto) this.autoShake = Math.max(0, this.autoShake - seconds);
    if (!this.shakerHeld) {
      const to = auto ? SHAKER.over : SHAKER.home;
      const k = Math.min(1, seconds * (auto ? 12 : 8));
      this.shaker = { x: this.shaker.x + (to.x - this.shaker.x) * k, y: this.shaker.y + (to.y - this.shaker.y) * k };
    }
    const tipping = (this.shakerHeld || auto) && this.shakerOver;
    this.shakerTilt += ((tipping ? 1 : 0) - this.shakerTilt) * Math.min(1, seconds * 9);
    if (this.shakerTilt < 0.3) this.shakerWasTilted = false;
    // The first tip over the pot lets one clump out by itself.
    if (tipping && this.shakerTilt >= SHAKER.pours && !this.shakerWasTilted) {
      this.shakerWasTilted = true;
      this.emitSalt();
    }
  }
  private settle(b: SaltBurst) {
    if (b.landed || this.phase !== 'salt') return;
    b.landed = true;
    this.salted.push(b.x);
  }
  private clearSalt() {
    for (const b of this.saltBursts) this.settle(b);
    this.shaker = { ...SHAKER.home };
    this.shakerTilt = this.shakerKick = this.saltCooldown = this.autoShake = 0;
    this.shakerWasTilted = false;
    this.saltBursts = [];
    this.releaseShaker();
  }
  /** The steps where a vessel is carried over the dish. */
  get loading() { return this.phase === 'pour' || this.phase === 'add' || this.tipping; }
  private inserted = 0;
  get ovenDepth() {
    if (this.ready) return Math.max(0,1-this.elapsed*1.7);
    if (this.heating) return Math.min(1,this.inserted+this.elapsed*1.4);
    return this.drag?.lift ?? 0;
  }
  get burn() { return Math.max(0,(this.heat-GOLD[1])/(1-GOLD[1])); }
  get bakeResult() {
    if(this.feast)return this.heat<GOLD[0]?'조금 덜 익음':this.burn>0?'조금 탐':'알맞게 익음';
    if (this.phase==='grill') {
      const sides=this.toast, many=(n:number)=>n===2?'앞뒤 모두':'한쪽';
      const [raw,char,scorched]=[(h:number)=>h<GOLD[0],(h:number)=>h===1,(h:number)=>h>GOLD[1]].map(f=>sides.filter(f).length);
      if (char) return many(char)+' 새까맣게 탐';
      if (raw) return many(raw)+' 덜 익음';
      return scorched ? many(scorched)+' 조금 탐' : '앞뒤로 노릇하게 익음';
    }
    if (this.heat<GOLD[0]) return '덜 익음';
    if (this.heat===1) return '새까맣게 탐';
    return this.burn>0 ? '조금 탐' : '노릇하게 익음';
  }
  /** Seconds after a press before the heat starts working. */
  private get settling() { return this.phase === 'grill' ? (this.side ? GRILL.flip : GRILL.lay) : this.phase === 'bake' ? 1 : 0.45; }
  get waiting() { return this.heating && this.elapsed < this.settling; }
  /** Grilling: the side over the fire, 0 first and 1 once turned over. */
  side: 0 | 1 = 0;
  private firstSide = 0;
  /** How far each side has browned, in the order they were grilled. */
  get toast(): readonly [number, number] { return this.side ? [this.firstSide, this.heat] : [this.phase === 'grill' ? this.heat : 0, 0]; }
  /** Half turns the fish has made: 0, over to 1, and on to 2 as it comes off the fire. */
  get turned() {
    if (!this.side) return 0;
    return this.ready ? 1 + Math.min(1, this.elapsed / GRILL.lift) : Math.min(1, this.elapsed / GRILL.flip);
  }
  /** 0 held above the fire, 1 lying on the bars. */
  get laid() {
    if (this.ready) return 1 - Math.min(1, this.elapsed / GRILL.lift);
    if (this.side) return 1;
    return this.heating ? Math.min(1, this.inserted + this.elapsed / GRILL.lay * 1.3) : this.drag?.lift ?? 0;
  }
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

  constructor(readonly dish: DishId, readonly picks: IngredientPicks = {}) {}
  get feast(){return this.dish in FEAST}
  readonly strokes:Partial<Record<Step,Stroke[]>>={};
  get slicingMeal(){return this.phase in CHOPS||this.phase==='noodle'||this.phase==='slice'}
  get tipping(){return ['milk','pan','mould'].includes(this.phase)}
  /** An egg has been taken up and hangs over the flour or the bowl; how far it has got, 0 to 1. */
  raised = false;
  private rising = 0;
  get hover(){return this.raised?this.rising:0}
  /** The pot is off the fire and waits for the next step. */
  lifted = false;
  /** The cheese in the hand, measured from the middle of the grater. */
  cheese:Point = {x:0,z:-0.2};
  cheeseHeld = false;
  private rubbed = 0;
  private clock = 0;
  private readonly fell:number[] = [];
  /** Every pinch so far, also those that fell where one lay already. */
  grated = 0;
  /** 1 for a pinch that has just left the grater, 0 once it lies on the dish. */
  falling(pinch:number){return Math.max(0,1-(this.clock-(this.fell[pinch]??-1))/GRATER.fall)}
  private readonly again = new Set<number>();
  /** How many pinches lay under each one when it fell. */
  readonly under:number[] = [];
  /** True once a second pinch has come down on this one. */
  covered(pinch:number){return this.again.has(pinch)}
  /** True while nothing is in the air. */
  get settled(){return this.clock-this.lastFall>GRATER.fall}
  private lastFall = -1;
  /** Where the grater is, and where the pointer wants it. */
  grater:Point = {x:0,z:GRATER.mid};
  private wanted:Point = {x:0,z:GRATER.mid};
  /** The grater and the cheese go after the pointer, but never leave the dish. `now` puts them there at once, for a finger. */
  moveGrater(x:number,z:number,now=false){
    if(this.phase!=='grate'||this.cheeseHeld)return;
    const {mid,range}=GRATER, k=Math.max(1,Math.hypot(x/range.x,(z-mid)/range.z));
    this.wanted={x:x/k,z:mid+(z-mid)/k};
    if(now)this.grater={...this.wanted};
  }
  /** Moves the cheese. True when some of it was grated off. */
  holdCheese(x:number,z:number){
    if(this.phase!=='grate'||this.locked)return false;
    const from=this.cheese, on=(p:Point)=>Math.abs(p.x)<=GRATER.face.x&&Math.abs(p.z)<=GRATER.face.z;
    this.cheese={x:Math.max(-0.5,Math.min(0.5,x)),z:Math.max(-0.68,Math.min(0.68,z))};
    if(this.cheeseHeld&&on(from)&&on(this.cheese))this.rubbed+=Math.hypot(this.cheese.x-from.x,this.cheese.z-from.z);
    this.cheeseHeld=true;
    let off=false;
    for(;this.rubbed>=GRATER.rub;this.rubbed-=GRATER.rub)off=this.pinch()||off;
    return off;
  }
  /** One pinch of cheese. It comes down under the place where the cheese is rubbed, on top of what lies there. */
  private pinch(){
    const pts=this.strokes.grate??=[], n=this.grated++, {grater,cheese}=this, r=0.16*Math.sqrt((n*0.618+0.35)%1);
    let x=grater.x+cheese.x*GRATER.size*0.5+Math.sin(n*2.4)*r, z=grater.z+cheese.z*GRATER.size*0.5+Math.cos(n*2.4)*r;
    const k=Math.max(1,Math.hypot(x,z)/HEAP.edge);
    x/=k; z/=k;
    const far=pts.map(({b})=>Math.hypot(b.x-x,b.z-z)), near=pts.flatMap((_,i)=>far[i]<HEAP.near?[i]:[]);
    let slot=pts.length;
    if(near.length>=HEAP.full||slot>=PINCHES){
      // A full heap keeps its shape: this one lands on the pinch that was left alone for longest.
      slot=near.length?near.reduce((a,b)=>this.fell[b]<this.fell[a]?b:a):far.indexOf(Math.min(...far));
      this.again.add(slot);
    } else {
      pts.push({a:{x,z},b:{x,z}});
      this.under.push(near.length);
    }
    this.fell[slot]=this.lastFall=this.clock;
    this.count=this.grated;
    this.pulse=1;
    return true;
  }
  /** What is carried tips further the nearer it comes to the middle, and runs only while it is held there. */
  private flow(seconds:number){
    const flow=this.drag?Math.max(0,1-Math.abs(this.drag.x)/1.48):0;
    this.tilt+=(flow-this.tilt)*Math.min(1,seconds*9);
    if(this.drag&&this.tilt>0.55){
      this.milk=Math.min(1,this.milk+seconds*this.tilt/1.5);
      if(this.milk>=1){this.transition=0.55;this.drag=null;}
    }
    if(this.tipping)this.count=this.milk;
  }
  private advanceMeal(){
    this.heating=this.lifted=this.raised=this.cheeseHeld=false;
    this.pulse=this.elapsed=this.milk=this.tilt=0;
    this.drag=null;
    if(this.index+1===STEPS[this.dish].length)this.ready=true;
    else {this.index++;this.count=0;}
  }
  private prepare(at?:Stroke){
    if(cookingHeat(this.phase)){
      if(this.waiting)return false;
      if(this.lifted)return false;
      if(this.heating&&this.phase==='boil'){this.heating=false;this.lifted=true;this.elapsed=0}
      else if(this.heating)this.advanceMeal();
      else {this.heating=true;this.elapsed=this.heat=0}
      return true;
    }
    if(this.tipping){
      this.drag={side:0,x:0,lift:1};
      return true;
    }
    if(this.phase==='grate'){
      // Space rubs the cheese once along the grater.
      if(this.cheeseHeld)return false;
      this.cheese={x:0,z:this.cheese.z>0?-0.4:0.4};
      return this.pinch();
    }
    const pts=this.strokes[this.phase]??=[];
    if(this.phase==='egg'||this.phase==='eggs'){
      if(pts.length>=this.target||this.raised&&this.rising<1)return false;
      if(!this.raised){
        this.raised=true;
        this.rising=0;
        return true;
      }
      this.raised=false;
    }
    const garnish=PLACED.includes(this.phase);
    const angle=garnish?TAU*pts.length/this.target:2.4*pts.length;
    const r=garnish?(this.phase==='pipe'?1.08:this.phase==='topping'?.78:.58):1.3*Math.sqrt((pts.length%10+1)/11);
    const x=this.slicingMeal && pts.length<this.target
      ? (this.phase in CHOPS?.75:1.35)*(2*(pts.length+1)/(this.target+1)-1) : Math.sin(angle)*r;
    const z=this.slicingMeal?0:Math.cos(angle)*r;
    const stroke=this.phase==='noodle' ? lengthwise(at?at.b.x:x) : at??(this.phase==='slice'
      ? {a:{x:-Math.cos(angle),z:-Math.sin(angle)},b:{x:Math.cos(angle),z:Math.sin(angle)}}
      : {a:{x,z:z-.95},b:{x,z:this.slicingMeal?z+.95:z}});
    if(this.slicingMeal && Math.hypot(stroke.a.x-stroke.b.x,stroke.a.z-stroke.b.z)<.25)return false;
    // A bounded set of marks, even if a pointer is held for minutes. Things that were put or cut keep their place,
    // so those steps stop; the others forget their oldest stroke.
    if(pts.length>=MOST_STROKES){
      if(this.slicingMeal||garnish||this.phase==='layer')return false;
      pts.shift();
    }
    pts.push(stroke);
    this.count++;
    this.cursor=stroke.b;
    this.pulse=1;
    return true;
  }
  get phase() { return STEPS[this.dish][this.index]; }
  get target() { return directions[this.phase][1]; }
  get locked() { return this.ready || (!this.feast && this.pulse > 0.66) || this.pouring >= 0 || this.transition > 0; }

  tick(seconds: number) {
    this.elapsed += seconds;
    const slow = this.phase === 'egg' || this.phase === 'eggs' ? 1.4 : this.phase === 'noodle' ? 2.4 : 3;
    this.pulse = Math.max(0, this.pulse - seconds * slow);
    if(this.feast){
      this.clock+=seconds;
      if(this.raised)this.rising=Math.min(1,this.rising+seconds/EGG_RISE);
      if(this.phase==='grate'&&!this.cheeseHeld){
        // Let go beside the grater, it goes back onto it.
        const go=Math.min(1,seconds*20), {grater,wanted}=this;
        this.grater={x:grater.x+(wanted.x-grater.x)*go,z:grater.z+(wanted.z-grater.z)*go};
        const {face}=GRATER, k=Math.min(1,seconds*10), into=(v:number,most:number)=>v+(Math.max(-most,Math.min(most,v))-v)*k;
        this.cheese={x:into(this.cheese.x,face.x*0.6),z:into(this.cheese.z,face.z*0.7)};
      }
      if(this.tipping)this.flow(seconds);
      if(this.transition>0&&(this.transition-=seconds)<=0){this.transition=0;this.advanceMeal();}
      if(this.heating&&!this.waiting)this.heat=Math.min(1,this.heat+seconds*.16);
      return;
    }
    if (this.seasoning) this.season(seconds);
    if (this.phase === 'pour') this.flow(seconds);
    if (this.pouring >= 0 && this.progress === 1) {
      this.poured[this.pouring] = true;
      this.pouring = -1;
      if (++this.count === 2) this.transition = 0.34;
    }
    if (this.heating && !this.waiting) {
      if (this.phase==='bake' || this.phase==='grill') {
        // Ignore only the part of this frame spent on the way to the fire.
        this.heat=Math.min(1,this.heat+Math.min(seconds,this.elapsed-this.settling)*(this.phase==='bake'?0.1225:GRILL.rate));
      } else {
        this.heat=Math.min(1,Math.max(0,this.heat+this.direction*seconds*0.245));
        if (this.heat===1 || this.heat===0) this.direction*=-1;
      }
      this.cooked=Math.max(this.cooked,this.heat);
    }
    if (this.transition > 0 && (this.transition -= seconds) <= 0) {
      this.transition=0;
      if (this.seasoning) this.clearSalt();
      this.index++;
      this.cursor = {x:0,z:0};
      this.elapsed = this.pulse = this.count = 0;
    }
  }

  /** One deliberate press, knife stroke, or keyboard action. */
  press(at?: Stroke) {
    if(this.feast)return !this.locked && this.prepare(at);
    if (this.locked) return false;
    if (this.loading) {
      this.drag = {side:this.poured[0]?1:0,x:0,lift:1};
      if (this.phase === 'add') this.drop();
      return true;
    }
    if (this.scraping) {
      // Space takes one long pass; the rows overlap, so a few of them clean the whole side.
      const z = [-0.26, 0, 0.26][this.count++ % 3];
      const off = this.scrape({ a: { x: SCALES.x + SCALES.rx, z }, b: { x: SCALES.x - SCALES.rx, z } });
      this.pulse = 1;
      return off;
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
        this.inserted = this.phase === 'grill' ? this.laid : this.ovenDepth;
        this.heating = true;
        this.elapsed = 0;
      } else if (this.phase==='grill' && !this.side) {
        this.firstSide = this.heat;
        this.side = 1;
        this.heat = this.elapsed = 0;
      } else if (this.phase==='bake' || this.phase==='grill' || (this.heat >= GOLD[0] && this.heat <= GOLD[1])) {
        this.ready=true;
        this.heating=false;
        this.elapsed=0;
      } else this.missed=true;
      return true;
    }
    if (this.seasoning) {
      // Space carries the shaker over the pot for a moment; already tipped there, it shakes once more.
      if (this.shakerHeld) return false;
      const tipped = this.shakerOver && this.shakerTilt >= SHAKER.pours && this.shakerWasTilted;
      if (tipped && !this.emitSalt()) return false;
      if (!tipped && this.autoShake > 0) return false;
      this.autoShake = 0.6;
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
    this.cheeseHeld = false;
    this.releaseShaker();
  }
}
