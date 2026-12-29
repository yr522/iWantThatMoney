import React, { useEffect, useRef, useState } from 'react';
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_CRAFT_RECIPES,
  type CharacterProfile, type LifeMaterialId, type RanchCraftId,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import {
  BUTTER_STIRS, CHEESE_STIRS, addRennet, addSalt, curdReady, cutByKey, dairyMade, dropJug, endCutting, holdJug, knifeDown, knifeMove, knifeUp, newDairy, pourByKey, stepDairy, stirByKey, stirLift, stirTo,
  type DairyPhase, type DairyState,
} from '../game/dairyGame';
import { DairyScene, type DairyThing } from '../game/dairyScene';
import { pictureUrl } from '../game/pictures';
import type { RanchMirror } from '../game/ranchMirror';
import { dairyPicture } from '../game/ranchSprites';
import type { RanchBackend } from '../game/ranchTypes';
import { withParticle } from '../korean';
import { DraggableModalShell } from './DraggableModalShell';
import { useNow } from './time';
import { isTypingTarget } from './windowHotkeys';
import { useScopeTopRef } from './windowStack';

interface Props {
  profile: CharacterProfile;
  mirror: RanchMirror;
  backend: RanchBackend;
  mayAct: () => boolean;
  onClose: () => void;
}

const MILK: LifeMaterialId = RANCH_CRAFT_RECIPES.artisan_cheese.input;
const NOTE_MS = 4500;

/** Nothing is written on the picture, so screen readers get the step here. */
const PHASE_LABEL: Record<DairyPhase, string> = {
  pour: '우유 단지를 솥 위로 끌어다 솥 안의 선까지 붓고 놓으세요. 스페이스 키를 누르고 있어도 부어져요.',
  heat: '화덕을 누르고 있으면 불이 커져요. 눈금이 황금색 칸에 머물게 해 주세요. 벗어나 있으면 빨간 칸이 생겨요. 스페이스 키로도 할 수 있어요.',
  curd: '초록 병을 눌러 응고제를 넣고, 굳으면 커드를 원하는 만큼 자른 뒤 다음 버튼을 누르세요. 스페이스 키로도 자를 수 있어요.',
  salt: '소금 단지를 눌러 소금을 넣으세요. 스페이스 키로도 할 수 있어요.',
  stir: '솥을 한 방향으로 빙글빙글 저으세요. 스페이스나 Z 키로도 할 수 있어요.',
};
/** What is picked up in a phase. */
const THING: Partial<Record<DairyPhase, DairyThing>> = { curd: 'rennet', salt: 'salt' };

/**
 * The dairy bench beside the feed store. The whole window is one kitchen: pour the milk, fan the fire, set and cut the
 * curd, salt it and stir. Stirred enough it can be handed in as cheese; stirred on, as butter: one button, whose picture
 * shows which. The server starts its clock with `ranch_craft_start` and checks the time for what is handed in.
 * `DairyScene` draws everything from one frame loop; React only hears about phases and stirs.
 */
export const RanchCheeseModal: React.FC<Props> = ({ profile, mirror, backend, mayAct, onClose }) => {
  const [phase, setPhase] = useState<DairyPhase>('pour');
  const [stirs, setStirs] = useState(0);
  const [curd, setCurd] = useState<'soft' | 'ready' | 'cut'>('soft');
  const [made, setMade] = useState<RanchCraftId | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cursor, setCursor] = useState<'pointer' | 'grab' | 'default'>('default');
  const now = useNow(250);

  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<DairyScene | null>(null);
  /** Null once something was made. */
  const game = useRef<DairyState | null>(newDairy());
  const madeRef = useRef<RanchCraftId | null>(null);
  /** 0 until the jug was first taken. */
  const startedAt = useRef(0);
  /** From the pointer to the middle of the jug it holds. */
  const grip = useRef({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);
  const alive = useRef(true);
  /** Space and Z work the bench only while this is the topmost window. */
  const onTop = useScopeTopRef();

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  function reset() {
    game.current = newDairy();
    madeRef.current = null;
    startedAt.current = 0;
    setMade(null);
    setPhase('pour');
    setStirs(0);
    setCurd('soft');
    setNote(null);
  }

  // The server said no to starting (too far from the bench): back to the full jug.
  useEffect(() => mirror.listen((m) => {
    if (m.type !== 'ranch_refused' || m.what !== 'craft') return;
    reset();
    setNote({ text: m.message, bad: true });
  }), [mirror]);

  const have = (id: LifeMaterialId) => profile.lifeMaterials?.[id] ?? 0;

  /** May the milk be used? The first time the jug is taken, the server's clock starts. */
  function takeMilk(): boolean {
    const s = game.current;
    if (!s || s.phase !== 'pour' || busy) return false;
    if (startedAt.current) return true;
    if (have(MILK) < RANCH_CRAFT_RECIPES.artisan_cheese.inputAmount) {
      setNote({ text: `${withParticle(LIFE_MATERIALS[MILK].name, '이')} 있어야 만들 수 있어요. 소에게서 얻을 수 있어요.`, bad: true });
      return false;
    }
    if (!mayAct()) return false;
    setNote(null);
    backend.ask({ type: 'ranch_craft_start' });
    startedAt.current = Date.now();
    return true;
  }

  function setFlame(on: boolean) {
    const s = game.current;
    if (s?.phase === 'heat') s.flame = on;
  }

  /** Picks up what this phase asks for. */
  function pickUp() {
    const s = game.current;
    if (!s) return;
    if (s.phase === 'pour') {
      if (takeMilk() && pourByKey(s)) audioManager.playStir();
    } else if ((s.phase === 'curd' && addRennet(s)) || (s.phase === 'salt' && addSalt(s))) audioManager.playMagic();
  }

  function cutDone(cut: boolean) {
    if (!cut) return;
    audioManager.play('knife');
    setCurd('cut');
  }

  function toSalt() {
    const s = game.current;
    if (s && endCutting(s)) setPhase('salt');
  }

  function stirred(added: number) {
    const s = game.current;
    if (!added || !s) return;
    for (let i = 0; i < added; i++) backend.ask({ type: 'ranch_stir' });
    audioManager.playStir();
    if (dairyMade(s.stirs) !== dairyMade(s.stirs - added)) audioManager.playHeal();
    setStirs(s.stirs);
  }

  const output = dairyMade(stirs);
  const next = RANCH_CRAFT_RECIPES[output ?? 'artisan_cheese'];
  const full = have(next.output) >= LIFE_MATERIAL_MAX_STACK;
  const ready = output !== null && startedAt.current > 0 && now - startedAt.current >= next.minCraftMs;

  function finish() {
    const s = game.current;
    const what = s && dairyMade(s.stirs);
    if (!s || !what || busy || !mayAct()) return;
    if (full) {
      setNote({ text: `가방에 ${withParticle(LIFE_MATERIALS[what].name, '이')} 가득 찼어요. 목장지기에게 팔고 다시 와 주세요.`, bad: true });
      return;
    }
    setBusy(true);
    setNote(null);
    backend.act('craft', { output: what, stirs: s.stirs }).then(() => {
      if (!alive.current) return;
      game.current = null;
      madeRef.current = what;
      setMade(what);
    }).catch((err: unknown) => {
      if (!alive.current) return;
      setNote({ text: err instanceof Error && err.message ? err.message : '지금은 만들 수 없어요. 잠시 뒤에 다시 해 주세요.', bad: true });
    }).finally(() => {
      if (alive.current) setBusy(false);
    });
  }

  // The newest handlers, for the listeners that are registered once.
  const keys = useRef({ setFlame, pickUp, cutDone, stirred });
  keys.current = { setFlame, pickUp, cutDone, stirred };

  // Space does what the step asks for; Space or Z stirs. Registered once for the window's lifetime.
  useEffect(() => {
    const ours = (e: KeyboardEvent) =>
      game.current !== null && (e.code === 'Space' || e.code === 'KeyZ') && onTop.current && !isTypingTarget(e.target);
    const onDown = (e: KeyboardEvent) => {
      if (!ours(e)) return;
      e.preventDefault();
      const s = game.current!;
      if (s.phase === 'heat') {
        // Still held from pouring: the fire waits for a new press.
        if (e.code === 'Space' && !e.repeat) keys.current.setFlame(true);
      } else if (e.repeat) return;
      else if (s.phase === 'stir') {
        if (stirByKey(s)) keys.current.stirred(1);
      } else if (e.code !== 'Space') return;
      else if (s.phase === 'curd' && s.setAt !== null) keys.current.cutDone(cutByKey(s));
      else keys.current.pickUp();
    };
    const onUp = (e: KeyboardEvent) => {
      // A release always counts, even when another window came to the front meanwhile: the flame must go out.
      if (game.current === null || (e.code !== 'Space' && e.code !== 'KeyZ')) return;
      e.preventDefault();
      if (e.code === 'Space') letGo();
    };
    const letGo = () => {
      keys.current.setFlame(false);
      if (game.current?.autoPour) dropJug(game.current);
    };
    const onBlur = letGo;
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // One frame loop for as long as the window is open.
  useEffect(() => {
    let view: DairyScene;
    try {
      view = new DairyScene(stage.current!);
    } catch {
      setNote({ text: '이 기기에서는 작업대를 그릴 수 없어요.', bad: true });
      return;
    }
    scene.current = view;
    view.onLand = (time) => {
      audioManager.playThud(time === 1 ? 1 : 0.4);
      if (time === 1) audioManager.play('reward');
    };
    let last = performance.now();
    let frame = requestAnimationFrame(function loop(t) {
      frame = requestAnimationFrame(loop);
      const dt = Math.max(0, t - last);
      last = t;
      const s = game.current;
      const perfects = s?.perfects;
      const milk=s?.poured;
      const moved = s && stepDairy(s, dt);
      if(milk===0 && s && s.poured>0) audioManager.play('pour');
      if (s && s.perfects !== perfects) audioManager.play('notify');
      if (moved) {
        setPhase(moved);
        if (moved === 'curd') audioManager.playHeal();
      }
      if (s && curdReady(s)) setCurd((c) => (c === 'soft' ? 'ready' : c));
      view.render(s, madeRef.current, t, dt);
    });
    return () => {
      cancelAnimationFrame(frame);
      scene.current = null;
      view.dispose();
    };
  }, []);

  const onDown = (e: React.PointerEvent) => {
    const s = game.current;
    const view = scene.current;
    if (!s || !view || pointer.current !== null || e.target !== view.canvas) return;
    pointer.current = e.pointerId;
    view.canvas.setPointerCapture?.(e.pointerId);
    const thing = THING[s.phase];
    if (s.phase === 'heat') setFlame(true);
    else if (s.phase === 'pour') {
      const p = view.touches('jug', e.clientX, e.clientY) && takeMilk() && view.toJug(e.clientX, e.clientY);
      if (!p) return;
      grip.current = { x: s.jug.x - p.x, y: s.jug.y - p.y };
      if (holdJug(s, s.jug.x, s.jug.y)) audioManager.playStir();
    }
    else if (thing && !(s.phase === 'curd' && s.setAt !== null)) {
      if (view.touches(thing, e.clientX, e.clientY)) pickUp();
    } else {
      const p = view.toPot(e.clientX, e.clientY);
      if (!p) return;
      if (s.phase === 'curd') knifeDown(s, p.x, p.y);
      else stirred(stirTo(s, p.x, p.y));
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const s = game.current;
    const view = scene.current;
    if (!s || !view) return;
    if (pointer.current !== e.pointerId) {
      if (e.pointerType !== 'mouse') return;
      const thing = THING[s.phase];
      setCursor(s.phase === 'pour' ? (view.touches('jug', e.clientX, e.clientY) ? 'grab' : 'default') : s.phase === 'heat' ? 'pointer' : s.phase === 'stir' || (s.phase === 'curd' && s.setAt !== null) ? 'grab' : thing && view.touches(thing, e.clientX, e.clientY) ? 'pointer' : 'default');
      return;
    }
    if (s.phase === 'pour') {
      const j = s.hold && view.toJug(e.clientX, e.clientY);
      if (j) holdJug(s, j.x + grip.current.x, j.y + grip.current.y);
      return;
    }
    const p = s.phase === 'curd' || s.phase === 'stir' ? view.toPot(e.clientX, e.clientY) : null;
    if (!p) return;
    if (s.phase === 'curd') knifeMove(s, p.x, p.y);
    else stirred(stirTo(s, p.x, p.y));
  };
  const onUp = (e: React.PointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    const s = game.current;
    if (!s) return;
    setFlame(false);
    if (s.phase === 'pour') dropJug(s);
    else if (s.phase === 'curd') cutDone(knifeUp(s));
    else stirLift(s);
  };

  const icon = made ?? output ?? 'artisan_cheese';
  return (
    <DraggableModalShell title="유제품 작업대" variant="stage" tone="theme" onClose={onClose}>
      <div
        ref={stage}
        className="rc-stage"
        data-cursor={made ? 'default' : cursor}
        data-phase={made ? 'done' : phase}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <p className="sr-only" role="status">{made ? `${LIFE_MATERIALS[made].name} 완성!` : PHASE_LABEL[phase]}</p>
        {made ? (
          <button type="button" className="ui-btn-point rc-finish is-again" onClick={reset}>
            <span>한 번 더</span>
          </button>
        ) : phase === 'curd' && curd !== 'soft' ? (
          <button type="button" className={`ui-btn-point rc-finish${curd === 'cut' ? ' is-ready' : ''}`} disabled={curd !== 'cut'} onClick={toSalt}>
            <span>다음</span>
          </button>
        ) : phase === 'stir' && (
          <button
            key={output ?? 'none'}
            type="button"
            className={`ui-btn-point rc-finish${ready ? ' is-ready' : ''}`}
            disabled={busy || !ready}
            aria-label={`${LIFE_MATERIALS[icon].name} 완성하기, ${stirs}번 저음`}
            onClick={finish}
          >
            <i aria-hidden style={{ transform: `scaleX(${Math.min(1, output ? (stirs - CHEESE_STIRS) / (BUTTER_STIRS - CHEESE_STIRS) : stirs / CHEESE_STIRS)})` }} />
            <img src={pictureUrl(dairyPicture(icon === 'golden_butter' ? 'butter' : 'cheese'))} alt="" draggable={false} />
            <span>완성하기</span>
          </button>
        )}
        {note && <p className={`rc-toast${note.bad ? ' is-danger' : ''}`} role="alert">{note.text}</p>}
      </div>
    </DraggableModalShell>
  );
};
