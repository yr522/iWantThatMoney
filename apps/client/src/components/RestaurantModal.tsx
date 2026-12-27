import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { BookOpen, Check, ChevronLeft, Milk, Sprout, Wheat, Slice } from 'lucide-react';
import { FOOD_STACK, LIFE_MATERIALS, RESTAURANT_RECIPES, type CharacterProfile } from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import { Cooking, cookingHeat, directions, GOLD, STEPS, type DishId } from '../game/restaurantGame';
import { RestaurantScene } from '../game/restaurantScene';
import { DraggableModalShell } from './DraggableModalShell';
import { DishIcon } from './DishIcon';
import '../styles/restaurant.css';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  mayCook: () => boolean;
  finish: (id: DishId) => boolean;
}
const sources = {
  wheat_grain: [Wheat, '농장 · 햇밀 수확'],
  amber_carrot: [Sprout, '농장 · 호박당근 수확'],
  fresh_milk: [Milk, '목장 · 소 젖 짜기'],
  golden_butter: [Slice, '목장 · 유제품 작업대'],
} as const;

type Mode = 'menu' | 'cook' | 'done';
const snapshot = (s: Cooking) => [s.index, Math.floor(s.count*8), s.ready, s.missed, s.holding].join('/');

export function RestaurantModal({ profile, onClose, mayCook, finish }: Props) {
  const [mode, setMode] = useState<Mode>('menu');
  const [dish, setDish] = useState<typeof RESTAURANT_RECIPES[number]>(RESTAURANT_RECIPES[0]);
  const [error, setError] = useState('');
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [, update] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const view = useRef<RestaurantScene | null>(null);
  const game = useRef(new Cooking(dish.id));
  const current = useRef<Mode>('menu');
  const grip = useRef<{id: number; x: number; y: number; score: boolean} | null>(null);

  const full = (profile.foodStock?.[dish.id] ?? 0) >= FOOD_STACK;
  const missing = dish.ingredients.some(([id,n]) => (profile.lifeMaterials?.[id] ?? 0) < n);
  const s = game.current;
  const [title, hint, target] = directions[s.phase];

  function show(next: Mode, choice = dish) {
    grip.current = null;
    setError('');
    if (next !== 'done') game.current = new Cooking(choice.id);
    setDish(choice);
    current.current = next;
    setMode(next);
  }

  function press() {
    const state = game.current;
    if (!state.press()) return;
    if (state.phase === 'cut' || state.phase === 'score') audioManager.playChopHit();
    else if (state.phase === 'knead') audioManager.playThud(0.5);
    else audioManager.playStir();
  }
  function letGo(cancel = false) {
    grip.current = null;
    const state = game.current;
    const held = state.holding;
    state.release(cancel);
    if (held && state.ready) audioManager.playCoin();
  }

  useEffect(() => {
    let scene: RestaurantScene;
    try { scene = new RestaurantScene(stage.current!); }
    catch { setFailed(true); return; }
    view.current = scene;
    scene.onLand = i => {
      audioManager.playThud(i === 1 ? 1 : 0.4);
      if (i === 1) audioManager.playHeal();
    };
    let last = performance.now(), old = '', ready = false;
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
        state.tick(dt);
        if (before !== state.phase) audioManager.playCoin();
        if (meter.current) meter.current.style.left = state.heat*100+'%';
        const text = snapshot(state);
        if (old !== text) { old = text; update(n=>n+1); }
      }
      scene.render(state,current.current,t/1000,dt);
      if (!ready && scene.canvas.hasAttribute('data-ready')) { ready = true; setLoaded(true); }
      frame = requestAnimationFrame(draw);
    });
    const down = (e: KeyboardEvent) => {
      if (current.current !== 'cook' || game.current.ready || e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat && !grip.current) press();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' && current.current === 'cook' && !grip.current) letGo();
    };
    const blur = () => letGo(true);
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
  function down(e: PointerEvent) {
    const scene = view.current;
    if (!scene || e.target !== scene.canvas || e.button !== 0 || mode !== 'cook' || s.locked || grip.current || s.holding) return;
    if (!scene.hits(s,e.clientX,e.clientY)) return;
    scene.canvas.setPointerCapture(e.pointerId);
    grip.current = { id:e.pointerId, x:e.clientX, y:e.clientY, score:s.phase === 'score' };
    if (s.phase === 'stir') stir(e);
    else if (s.phase !== 'score') press();
  }
  function up(e: PointerEvent, cancel = false) {
    const start = grip.current;
    if (!start || e.pointerId !== start.id) return;
    if (!cancel && start.score && s.phase === 'score' && Math.hypot(e.clientX-start.x,e.clientY-start.y) > 18) press();
    letGo(cancel);
  }
  function plate() {
    if (current.current !== 'cook' || !game.current.ready) return;
    if (finish(dish.id)) show('done');
    else setError('재료와 가방을 확인한 뒤 다시 시도해 주세요.');
  }

  return <DraggableModalShell title={mode === 'menu' ? '광장 레스토랑' : dish.name} variant="stage" tone="theme" onClose={onClose}>
    <div className="rt-wrap" data-mode={mode}>
      <div className="rc-stage rt-stage" ref={stage} data-phase={s.phase} data-cursor={mode==='cook' ? 'pointer' : 'default'}
        onPointerDown={down} onPointerUp={e=>up(e)} onLostPointerCapture={e=>up(e,true)} onPointerCancel={e=>up(e,true)}
        onPointerMove={e=>{ if (grip.current?.id === e.pointerId && s.phase === 'stir') stir(e); }}
        onContextMenu={e=>e.preventDefault()}>
        {!loaded && <p className="rc-toast">{failed ? '이 기기에서는 3D 주방을 그릴 수 없어요.' : '주방을 준비하고 있어요.'}</p>}
        {mode === 'cook' && <>
          <button className="rt-back" onClick={()=>show('menu')} aria-label="레시피로 돌아가기"><ChevronLeft size={17}/>레시피</button>
          {s.ready ? <>
            <p className="rc-toast" role="status">{error || (dish.id==='food_milk_bread' ? '노릇하게 잘 구워졌어요!' : '당근이 부드럽게 익었어요!')}</p>
            <button className="ui-btn-point rc-finish is-ready" onClick={plate}><DishIcon id={dish.id} size={31}/>완성하기</button>
          </> : <>
            <div className="rt-instruction" role="status">
              <b>{s.index+1}/4　{title}{target > 1 && '　'+Math.floor(s.count)+'/'+target}</b>
              <span>{s.missed ? '한 번 더! 금빛 칸에서 손을 떼세요.' : hint}</span>
            </div>
            {cookingHeat(s.phase) && <div className="rt-meter">
              <span style={{left:GOLD[0]*100+'%',width:(GOLD[1]-GOLD[0])*100+'%'}}/><i ref={meter}/>
            </div>}
          </>}
        </>}
        {mode === 'done' && <>
          <p className="rc-toast" role="status">{dish.name} 1개를 가방에 담았어요.</p>
          <button className="ui-btn-point rc-finish is-again" onClick={()=>show('menu')}>한 번 더</button>
        </>}
      </div>
      {mode === 'menu' && <section className="rt-menu">
        <div className="rt-heading"><BookOpen size={17}/> 요리 수첩</div>
        <div className="rt-tabs">{RESTAURANT_RECIPES.map(r=>
          <button key={r.id} aria-pressed={r.id===dish.id} onClick={()=>show('menu',r)}><DishIcon id={r.id} size={32}/>{r.name}</button>)}</div>
        <p className="rt-effect">{dish.description}</p>
        <div className="rt-label">준비할 재료 <small>보유 / 필요</small></div>
        {dish.ingredients.map(([id,n])=>{
          const have = profile.lifeMaterials?.[id] ?? 0;
          const [Icon,source] = sources[id];
          return <div className="rt-item" key={id}>
            <Icon size={23}/><div>{LIFE_MATERIALS[id].name}<small>{source}</small></div>
            <b data-short={have<n}>{have>=n && <Check size={14}/>}{have} / {n}</b>
          </div>;
        })}
        <div className="rt-method">{STEPS[dish.id].map(x=>directions[x][0]).join(' › ')}</div>
        <button className="ui-btn-point rt-start" disabled={full || missing || !loaded}
          onClick={()=>{if(mayCook()) show('cook');}}>{full ? '요리 보관 한도 도달' : missing ? '재료가 부족해요' : '요리 시작'}</button>
        <small className="rt-help">완성할 때 재료를 사용해요. 터치 또는 Space로 조리하세요.</small>
      </section>}
    </div>
  </DraggableModalShell>;
}
