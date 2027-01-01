import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { BookOpen, Check, ChevronLeft } from 'lucide-react';
import { FOOD_STACK, LIFE_MATERIALS, RESTAURANT_RECIPES, dishCost, fillPicks, type CharacterProfile, type IngredientPicks } from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import { Cooking, cookingHeat, directions, EGG_SEATS, GOLD, GRATER, lengthwise, PLACED, STEPS, type Stroke, type DishId } from '../game/restaurantGame';
import { RestaurantScene } from '../game/restaurantScene';
import { DraggableModalShell } from './DraggableModalShell';
import { DishIcon } from './DishIcon';
import { IngredientSelect } from './IngredientSelect';
import { ItemIcon } from './ItemIcon';
import { isTypingTarget } from './windowHotkeys';
import { useScopeTopRef } from './windowStack';
import '../styles/restaurant.css';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  mayCook: () => boolean;
  finish: (id: DishId, picks: IngredientPicks) => boolean;
}
/** Where each ingredient is gathered. */
const sources = {
  mushroom:'벌목장 · 버섯 채집', tomato:'농장 · 토마토 수확', potato:'농장 · 감자 수확',
  strawberry:'농장 · 딸기 수확', fresh_egg:'목장 · 달걀 수집', artisan_cheese:'목장 · 유제품 작업대',
  wheat_grain: '농장 · 햇밀 수확',
  amber_carrot: '농장 · 호박당근 수확',
  fresh_milk: '목장 · 소 젖 짜기',
  golden_butter: '목장 · 유제품 작업대',
  salt: '광산 · 암염 광맥 채굴',
  fish: '낚시터 · 아무 생선이나',
  wood: '벌목장 · 아무 목재나',
} as const;

type Mode = 'menu' | 'cook' | 'done';
/** Seconds to watch the dish come off the fire before it is served. The feast dishes are served at once. */
const TAKEN_OFF = 0.95;
/** How far from the middle a stroke still touches the food. */
const WORKED = 1.65;
/** How far along the step is, for steps that can be counted. */
function tally(s: Cooking): string {
  const target = directions[s.phase][1];
  if (s.tipping) return Math.floor(s.milk*100)+'%';
  if(s.feast&&s.count>=target)return s.slicingMeal?s.count+'회':'완료';
  if (s.scraping) return Math.floor(s.scraped*100)+'%';
  if (s.cutting) return (s.phase==='clean' ? '칼집 ' : '')+s.count+'회';
  if (s.phase==='pour') return Math.floor(s.milk*100)+'%';
  if (s.phase==='grill') return s.side ? '뒷면' : s.heating ? '앞면' : '';
  return target > 1 ? Math.floor(s.count)+'/'+target : '';
}
const snapshot = (s: Cooking) => [s.index, Math.floor(s.count*8), s.ready, (s.phase==='bake' || s.phase==='grill') && s.burn>0, s.missed, s.heating,s.waiting,s.canNext,s.pouring,Math.floor(s.milk*20),s.sprinkles,Math.floor(s.shakerTilt*10),Math.floor(s.scraped*50),s.scaled,s.side,s.raised,s.lifted].join('/');

export function RestaurantModal({ profile, onClose, mayCook, finish }: Props) {
  const [mode, setMode] = useState<Mode>('menu');
  const [dish, setDish] = useState<typeof RESTAURANT_RECIPES[number]>(RESTAURANT_RECIPES[0]);
  const [chosen, setChosen] = useState<IngredientPicks>({});
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const [landed,setLanded]=useState(false);
  const [loaded, setLoaded] = useState(false);
  const [, update] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const view = useRef<RestaurantScene | null>(null);
  const game = useRef(new Cooking(dish.id));
  const current = useRef<Mode>('menu');
  const grip = useRef<{id: number; x: number; y: number; side: number} | null>(null);
  /** Where the shaker or the cheese was taken, so it doesn't jump to the pointer. */
  const shakerGrip = useRef({ x: 0, y: 0 });
  // A pick that has run out is forgotten, so it doesn't come back by itself with the next catch.
  const bag = profile.lifeMaterials;
  useEffect(() => setChosen(c => {
    const left = Object.entries(c).filter(([,id]) => (bag?.[id] ?? 0) > 0);
    return left.length === Object.keys(c).length ? c : Object.fromEntries(left);
  }), [bag]);
  /** Space and Enter cook only while this is the topmost window. */
  const onTop = useScopeTopRef();

  const full = (profile.foodStock?.[dish.id] ?? 0) >= FOOD_STACK;
  const have = (id: keyof typeof LIFE_MATERIALS) => profile.lifeMaterials?.[id] ?? 0;
  const picks = fillPicks(profile, dish, chosen);
  const missing = dishCost(dish, picks)?.some(([id,n]) => have(id) < n) ?? true;
  const s = game.current;
  const [title] = directions[s.phase];
  // The recipe page shows the dish made of what is picked right now.
  if (mode === 'menu' && (s.picks.mushroom !== picks.mushroom || s.picks.fish !== picks.fish || s.picks.wood !== picks.wood)) game.current = new Cooking(dish.id, picks);

  function show(next: Mode, choice = dish) {
    grip.current = null;
    setLanded(false);
    setError('');
    if (next !== 'done') game.current = new Cooking(choice.id, fillPicks(profile, choice, chosen));
    setDish(choice);
    current.current = next;
    setMode(next);
  }

  function press(at?:Stroke) {
    const state = game.current, egg = state.phase==='egg' || state.phase==='eggs';
    if (!state.press(at)) return;
    if(state.feast) {
      if (egg) audioManager.play(state.raised?'stir':'thud',state.raised?.35:.5,state.raised?1.4:1.7);
      // What is poured is heard once it runs.
      else if (!state.tipping || state.ready) audioManager.play(state.slicingMeal?'knife':state.lifted&&state.phase!=='boil'?'notify':state.heating?state.phase==='boil'?'boil':'oven':state.ready?'notify':'stir',.55);
      return;
    }
    if (state.ready) audioManager.play('notify');
    else if (state.phase==='clean' && !at && !state.marks.length) audioManager.play('stir',1.5,1.7);
    else if (state.cutting) audioManager.play('knife');
    else if (state.phase==='knead') audioManager.play('knead');
    else if (state.heating) audioManager.play(state.missed?'reject':state.phase==='bake'||state.phase==='grill'?'oven':'boil');
    else if (state.phase==='stir') audioManager.playStir();
  }
  function letGo() {
    grip.current = null;
    game.current.release();
  }

  useEffect(() => {
    let scene: RestaurantScene;
    try { scene = new RestaurantScene(stage.current!); }
    catch { setFailed(true); return; }
    view.current = scene;
    scene.onLand = i => {
      const stew=game.current.dish==='food_carrot_stew';
      audioManager.play(stew?'bowl':'thud',i===1?1:0.42);
      if (i === 1) { setLanded(true); }
      if (i===2) audioManager.play('reward');
    };
    let last = performance.now(), old = '', ready = false, salted = 0, cook: Cooking | null = null;
    let frame = requestAnimationFrame(function draw(t) {
      // A stationary menu and the plated dish don't need a full-rate 3D loop.
      if (current.current !== 'cook' && ready && t-last < 1000/30-1) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const dt = Math.min(0.1, Math.max(0,t-last)/1000);
      last = t;
      const state = game.current;
      if (current.current === 'cook') {
        const before = state.phase;
        const milk=state.milk, scaled=state.scaled, waiting=state.waiting, progress=state.progress;
        state.tick(dt);
        if (milk===0 && state.milk>0) audioManager.play('pour');
        if (progress<0.55 && state.progress>=0.55) audioManager.play('splash');
        if (before !== state.phase) audioManager.play('notify',0.55);
        // The fish lands on the bars, the first time and again once turned over.
        if (state.phase==='grill' && waiting && !state.waiting) audioManager.play('thud',0.4,1.3);
        // One crisp tap for every clump of salt, however it was shaken out.
        if (cook !== state) { cook = state; salted = state.sprinkles; }
        if (state.sprinkles > salted) audioManager.playMineHit();
        salted = state.sprinkles;
        if (meter.current) meter.current.style.left = state.heat*100+'%';
        const text = snapshot(state);
        if (old !== text) { old = text; update(n=>n+1); }
      }
      scene.render(state,current.current,t/1000,dt);
      if (!ready && scene.canvas.hasAttribute('data-ready')) { ready = true; setLoaded(true); }
      frame = requestAnimationFrame(draw);
    });
    const down = (e: KeyboardEvent) => {
      if (current.current !== 'cook' || game.current.ready || grip.current) return;
      if (!onTop.current || isTypingTarget(e.target)) return;
      if (e.code==='Enter' && game.current.canNext) {
        e.preventDefault();
        if (!e.repeat) game.current.next();
      } else if (e.code==='Space') {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && current.current === 'cook' && !grip.current && !game.current.loading) letGo();
    };
    const blur = () => letGo();
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',blur);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',blur);
      view.current = null;
      scene.dispose();
    };
  },[]);

  function stir(e: PointerEvent) {
    const pt = view.current?.point(e.clientX,e.clientY);
    if (!pt) return;
    const n = Math.floor(s.count*8);
    s.stir(pt.x,pt.z);
    if (Math.floor(s.count*8) > n) audioManager.playStir();
  }
  function move(e: PointerEvent) {
    const scene = view.current;
    if (!scene || mode !== 'cook' || s.locked) return;
    const start = grip.current;
    if(s.feast && !s.tipping){
      const p=scene.mealPoint(s,e.clientX,e.clientY);
      if(!p)return;
      if(s.phase==='grate'){
        if(!start) s.moveGrater(p.x,p.z);
        else if(start.id===e.pointerId && s.holdCheese(p.x/GRATER.size+shakerGrip.current.x,p.z/GRATER.size+shakerGrip.current.y)) audioManager.play('stir',.55);
        return;
      }
      // A mouse has already aimed when it is pressed; a finger aims while it is down.
      if(s.phase==='noodle' && start && e.pointerType==='mouse')return;
      s.cursor=p;
      if(start?.id===e.pointerId && s.guide){
        s.guide.b=p;
        if(!s.slicingMeal&&!PLACED.includes(s.phase)&&s.phase!=='layer'&&s.phase!=='crush'
          && Math.hypot(p.x-s.guide.a.x,p.z-s.guide.a.z)>.31){
          // Only what happens over the food counts.
          if(Math.hypot(p.x,p.z)<WORKED)press({a:s.guide.a,b:p});
          s.guide={a:p,b:p};
        }
      }
      return;
    }
    if (s.cutting && s.pulse===0) {
      const pt=scene.cutAt(s,e.clientX,e.clientY);
      if (pt) {
        s.cursor=pt;
        if (start?.id===e.pointerId && s.guide) s.guide.b=pt;
      }
    }
    if (!start || start.id!==e.pointerId) return;
    if (s.phase==='stir') stir(e);
    if (s.scraping) {
      const pt=scene.cutAt(s,e.clientX,e.clientY);
      if (pt) {
        const off=s.scrape({a:s.cursor,b:pt});
        if (off) audioManager.play(s.scaled?'notify':'stir',s.scaled?0.55:1.5,s.scaled?1:1.7);
        // The stroke that took off the last scales must not turn into a score.
        if (s.scaled) grip.current=null;
      }
    }
    if (s.seasoning) {
      const p = scene.toShaker(e.clientX,e.clientY);
      if (p) s.holdShaker(p.x+shakerGrip.current.x,p.y+shakerGrip.current.y);
    }
    if (s.phase==='grill') {
      const pull=(e.clientY-start.y)/(scene.canvas.clientHeight*0.24);
      if (!s.heating) s.drag={side:0,x:0,lift:Math.min(1,Math.max(0,pull))};
      else if (pull<-0.6) { press(); letGo(); }
    }
    if (s.phase==='bake' && !s.heating) {
      const lift=Math.min(1,Math.max(0,(start.y-e.clientY)/(scene.canvas.clientHeight*0.24)));
      s.drag={side:0,x:0,lift};
    }
    if (s.loading) {
      const rect = scene.canvas.getBoundingClientRect();
      const sign = start.side===0 ? -1 : 1;
      const ratio = Math.max(0, Math.min(1, (e.clientX-start.x)*-sign/(rect.width*0.31)));
      s.drag={side:start.side,x:sign*2.4*(1-ratio),lift:Math.min(1,ratio*1.55+Math.max(0,start.y-e.clientY)/100)};
      if (ratio>0.86 && s.phase==='add') s.drop();
    }
  }
  function down(e: PointerEvent) {
    const scene = view.current;
    if (!scene || e.target !== scene.canvas || e.button !== 0 || mode !== 'cook' || s.locked || grip.current || s.phase==='simmer' || (s.heating && (s.phase!=='grill' || s.waiting))) return;
    if(s.feast){
      const a=scene.mealPoint(s,e.clientX,e.clientY);
      if(!a||cookingHeat(s.phase))return;
      if(s.phase==='egg'||s.phase==='eggs'){
        if(s.raised||EGG_SEATS[s.phase].some(p=>Math.hypot(a.x-p.x,a.z-p.z)<.7))press();
        return;
      }
      if(s.tipping && Math.hypot(a.x+2.4,a.z)>1.4)return;
      if(s.phase==='grate'){
        // The cheese is taken wherever the press was. A finger brings the grater along first.
        if(e.pointerType!=='mouse')s.moveGrater(a.x,a.z,true);
        shakerGrip.current={x:s.cheese.x-a.x/GRATER.size,y:s.cheese.z-a.z/GRATER.size};
      }
      s.cursor=a;
      if(!s.tipping&&s.phase!=='grate')s.guide={a,b:a};
      grip.current={id:e.pointerId,x:e.clientX,y:e.clientY,side:0};
      e.currentTarget.setPointerCapture(e.pointerId);
      if(s.tipping||s.phase==='grate')move(e);
      return;
    }
    const side = scene.hit(s,e.clientX,e.clientY);
    if (side<0) return;
    if (s.cutting) {
      const a=scene.cutAt(s,e.clientX,e.clientY);
      if (!a) return;
      s.pulse=0;
      s.guide={a,b:a};
    }
    if (s.scraping) {
      const at=scene.cutAt(s,e.clientX,e.clientY);
      if (!at) return;
      s.cursor=at;
    }
    if (s.seasoning) {
      const p = scene.toShaker(e.clientX,e.clientY);
      if (!p) return;
      shakerGrip.current = { x:s.shaker.x-p.x, y:s.shaker.y-p.y };
    }
    scene.canvas.setPointerCapture(e.pointerId);
    grip.current = { id:e.pointerId, x:e.clientX, y:e.clientY, side };
    if (s.phase==='knead') press();
    else move(e);
  }
  function up(e: PointerEvent, cancel = false) {
    if (grip.current?.id !== e.pointerId) return;
    if(s.feast){
      if(!cancel&&s.phase==='noodle'&&s.guide){
        move(e);
        press(lengthwise(s.cursor.x));
      }
      else if(!cancel&&s.guide){
        move(e);
        const {a,b}=s.guide;
        const d=Math.hypot(b.x-a.x,b.z-a.z);
        if(s.slicingMeal ? Math.hypot((a.x+b.x)/2,(a.z+b.z)/2)<1.7 :
          Math.hypot(b.x,b.z)<WORKED && (d>.1||PLACED.includes(s.phase)||s.phase==='layer'||s.phase==='crush'))press({a,b});
      }
      letGo();
      return;
    }
    if (!cancel) {
      move(e);
      if (s.guide && view.current?.validStroke(s,s.guide)) press(s.guide);
      if ((s.phase==='bake' || s.phase==='grill') && (s.drag?.lift??0)>0.65) press();
    }
    letGo();
  }
  function plate() {
    if (current.current !== 'cook' || !game.current.ready) return;
    setError('');
    if (finish(dish.id, game.current.picks)) show('done');
    else setError('재료 부족 또는 가방 가득 참');
  }

  // The last step leads straight to the result. The button only comes back when it could not be put away.
  const served = mode === 'cook' && s.ready;
  useEffect(() => {
    if (!served) return;
    if (s.feast) { plate(); return; }
    const timer = setTimeout(plate, TAKEN_OFF * 1000);
    return () => clearTimeout(timer);
  }, [served]);

  return <DraggableModalShell title={mode === 'menu' ? '광장 레스토랑' : dish.name} variant="stage" tone="theme" onClose={onClose}>
    <div className="rt-wrap" data-mode={mode}>
      <div className="rc-stage rt-stage" ref={stage} data-phase={s.phase} data-cursor={mode==='cook' ? 'pointer' : 'default'}
        onPointerDown={down} onPointerUp={e=>up(e)} onLostPointerCapture={e=>up(e,true)} onPointerCancel={e=>up(e,true)}
        onPointerMove={move}
        onContextMenu={e=>e.preventDefault()}>
        {!loaded && <p className="rc-toast">{failed ? '이 기기는 3D 주방 미지원' : '주방 준비 중'}</p>}
        {mode === 'cook' && <>
          <button className="rt-back" onClick={()=>show('menu')} aria-label="레시피로 돌아가기"><ChevronLeft size={17}/>레시피</button>
          {s.ready ? <>
            {error && <>
              <p className="rc-toast" role="status">{error}</p>
              <button className="ui-btn-point rc-finish is-ready" onClick={plate}><DishIcon id={dish.id} size={31}/>완성하기</button>
            </>}
          </> : <>
            <div className="rt-instruction" role="status">
              <b>{s.index+1}/{STEPS[s.dish].length}　{title}{tally(s) && '　'+tally(s)}</b>
            </div>
            {s.canNext && <button className="ui-btn-point rc-finish is-ready" onClick={()=>{letGo();s.next();}}>{s.seasoning && s.sprinkles===0 ? '간 없이 다음' : '다음'}</button>}
            {cookingHeat(s.phase) && !s.lifted && <button className="ui-btn-point rc-finish is-ready" data-silent disabled={s.waiting} onClick={()=>press()}>
              {s.feast ? s.heating?s.phase==='boil'?'불에서 내리기':'꺼내기':s.phase==='roast'?'화덕에 넣기':'불에 올리기' : s.phase==='grill' ? !s.heating?'석쇠에 올리기':s.side?'꺼내기':'뒤집기' : s.phase==='bake' ? s.heating?'꺼내기':'화덕에 넣기' : s.heating?'불에서 내리기':'끓이기'}
            </button>}
            {s.heating && <div className="rt-meter">
              <span style={{left:GOLD[0]*100+'%',width:(GOLD[1]-GOLD[0])*100+'%'}}/><i ref={meter}/>
            </div>}
          </>}
        </>}
        {mode === 'done' && <>
          {(landed || dish.id!=='food_carrot_stew') && <p className="rc-toast" role="status">{dish.id==='food_carrot_stew' ? '부드럽게 익음' : s.bakeResult} · {dish.name} +1</p>}
          <button className="ui-btn-point rc-finish is-again" onClick={()=>show('menu')}>한 번 더</button>
        </>}
      </div>
      {mode === 'menu' && <section className="rt-menu">
        <div className="rt-heading"><BookOpen size={17}/> 요리 수첩</div>
        <div className="rt-tabs">{RESTAURANT_RECIPES.map(r=>
          <button key={r.id} aria-pressed={r.id===dish.id} onClick={()=>show('menu',r)}><DishIcon id={r.id} size={32}/>{r.name}</button>)}</div>
        <p className="rt-effect">{dish.description}</p>
        <div className="rt-label">준비할 재료 <small>보유 / 필요</small></div>
        {dish.choices.map(([group,n])=>
          <IngredientSelect key={group} group={group} need={n} value={picks[group]!} have={have} source={sources[group]}
            onPick={id=>setChosen(c=>({...c,[group]:id}))}/>)}
        {dish.ingredients.map(([id,n])=>{
          const count = have(id);
          return <div className="rt-item" key={id}>
            <ItemIcon id={id} size={22}/><div>{LIFE_MATERIALS[id].name}<small>{sources[id]}</small></div>
            <b data-short={count<n}>{count>=n && <Check size={14}/>}{count} / {n}</b>
          </div>;
        })}
        <div className="rt-method">{STEPS[dish.id].map(x=>directions[x][0]).join(' › ')}</div>
        <button className="ui-btn-point rt-start" disabled={full || missing || !loaded}
          onClick={()=>{if(mayCook()) show('cook');}}>{full ? '요리 보관 한도 도달' : missing ? '재료 부족' : '요리 시작'}</button>
      </section>}
    </div>
  </DraggableModalShell>;
}
