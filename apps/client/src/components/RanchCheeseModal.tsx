import React, { useEffect, useRef, useState } from 'react';
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_CRAFT_RECIPES,
  type CharacterProfile, type LifeMaterialId, type RanchCraftId,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
import { drawDairyBench, drawDairyResult } from '../game/dairyArt';
import {
  BUTTER_STIRS, CHEESE_STIRS, DAIRY_CUTS, DAIRY_H, DAIRY_HEAT, DAIRY_W, addCoagulant, curdSet, cutByButton, inGoldenRange, knifeDown, knifeMove, knifeUp,
  newDairy, stepDairy, stirByKey, stirLift, stirTo, type DairyPhase, type DairyState,
} from '../game/dairyGame';
import type { RanchMirror } from '../game/ranchMirror';
import type { RanchBackend } from '../game/ranchTypes';
import { withParticle } from '../korean';
import { DraggableModalShell } from './DraggableModalShell';
import { useNow } from './time';

interface Props {
  profile: CharacterProfile;
  mirror: RanchMirror;
  backend: RanchBackend;
  mayAct: () => boolean;
  onClose: () => void;
}

type Step = 'ready' | 'making' | 'done';

const MILK: LifeMaterialId = RANCH_CRAFT_RECIPES.artisan_cheese.input;
/** How often the temperature under the canvas is written out. */
const READOUT_MS = 120;

const PHASE_TITLE: Record<DairyPhase, string> = {
  heat: '1단계 · 우유 데우기',
  curd: '2단계 · 응고제 넣고 커드 자르기',
  stir: '3단계 · 젓기',
};

/**
 * The dairy bench beside the feed store. One bottle of milk goes in the pot, then: warm it into the golden range, set
 * it and cut the curd, and stir. Stirred enough it can be handed in as cheese; stirred on, as butter. The server starts
 * its clock with `ranch_craft_start` and checks the time for what is handed in. Everything moving is drawn on a canvas
 * from a `requestAnimationFrame` loop; React only hears about counts and phases.
 */
export const RanchCheeseModal: React.FC<Props> = ({ profile, mirror, backend, mayAct, onClose }) => {
  const [step, setStep] = useState<Step>('ready');
  const [phase, setPhase] = useState<DairyPhase>('heat');
  const [readout, setReadout] = useState({ temp: DAIRY_HEAT.start as number, zone: 0 });
  const [flame, setFlameShown] = useState(false);
  const [curdReady, setCurdReady] = useState(false);
  const [coagulated, setCoagulated] = useState(false);
  const [cuts, setCuts] = useState(0);
  const [stirs, setStirs] = useState(0);
  const [made, setMade] = useState<RanchCraftId | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const now = useNow(250);

  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<DairyState | null>(null);
  const madeRef = useRef<RanchCraftId | null>(null);
  const startedAt = useRef(0);
  const pointer = useRef<number | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  // The server said no to starting (too far from the bench): back to the start.
  useEffect(() => mirror.listen((m) => {
    if (m.type !== 'ranch_refused' || m.what !== 'craft') return;
    game.current = null;
    setStep('ready');
    setNote({ text: m.message, bad: true });
  }), [mirror]);

  const have = (id: LifeMaterialId) => profile.lifeMaterials?.[id] ?? 0;
  const noMilk = have(MILK) < RANCH_CRAFT_RECIPES.artisan_cheese.inputAmount;
  const refusal = noMilk ? `${withParticle(LIFE_MATERIALS[MILK].name, '이')} 있어야 만들 수 있어요. 소에게서 얻을 수 있어요.` : null;

  function start() {
    if (busy || refusal || !mayAct()) return;
    setNote(null);
    backend.ask({ type: 'ranch_craft_start' });
    startedAt.current = Date.now();
    game.current = newDairy();
    madeRef.current = null;
    setMade(null);
    setPhase('heat');
    setReadout({ temp: DAIRY_HEAT.start, zone: 0 });
    setFlameShown(false);
    setCurdReady(false);
    setCoagulated(false);
    setCuts(0);
    setStirs(0);
    setStep('making');
  }

  function stopMaking() {
    game.current = null;
    setStep('ready');
    setNote(null);
  }

  function setFlame(on: boolean) {
    const s = game.current;
    if (!s || s.phase !== 'heat' || s.flame === on) return;
    s.flame = on;
    setFlameShown(on);
  }

  function pourCoagulant() {
    const s = game.current;
    if (!s || !addCoagulant(s)) return;
    audioManager.playMagic();
    setCoagulated(true);
  }

  function cutDone(cut: boolean) {
    const s = game.current;
    if (!cut || !s) return;
    audioManager.playChopHit();
    setCuts(s.cuts.length);
  }

  function stirred(added: number) {
    const s = game.current;
    if (!added || !s) return;
    audioManager.playStir();
    setStirs(s.stirs);
  }

  function finish(output: RanchCraftId) {
    const s = game.current;
    if (!s || busy || !mayAct()) return;
    setBusy(true);
    setNote(null);
    backend.act('craft', { output, stirs: s.stirs }).then(() => {
      if (!alive.current) return;
      audioManager.playCoin();
      game.current = null;
      madeRef.current = output;
      setMade(output);
      setStep('done');
    }).catch((err: unknown) => {
      if (!alive.current) return;
      setNote({ text: err instanceof Error && err.message ? err.message : '지금은 만들 수 없어요. 잠시 뒤에 다시 해 주세요.', bad: true });
    }).finally(() => {
      if (alive.current) setBusy(false);
    });
  }

  // The newest handlers, for the listeners that are registered once.
  const keys = useRef({ setFlame, pourCoagulant, cutDone, stirred });
  keys.current = { setFlame, pourCoagulant, cutDone, stirred };

  // Space holds the fire, then sets and cuts the curd; Space or Z stirs. Registered once for the window's lifetime.
  useEffect(() => {
    const ours = (e: KeyboardEvent) => game.current !== null && (e.code === 'Space' || e.code === 'KeyZ');
    const onDown = (e: KeyboardEvent) => {
      if (!ours(e)) return;
      e.preventDefault();
      const s = game.current!;
      if (s.phase === 'heat') {
        if (e.code === 'Space') keys.current.setFlame(true);
      } else if (!e.repeat && s.phase === 'curd') {
        if (s.setAt === null) keys.current.pourCoagulant();
        else keys.current.cutDone(cutByButton(s));
      } else if (!e.repeat && s.phase === 'stir' && stirByKey(s)) keys.current.stirred(1);
    };
    const onUp = (e: KeyboardEvent) => {
      if (!ours(e)) return;
      e.preventDefault();
      if (e.code === 'Space') keys.current.setFlame(false);
    };
    const onBlur = () => keys.current.setFlame(false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Drawing: one loop while the canvas is shown. Phases and the readout reach React only when they change.
  useEffect(() => {
    if (step === 'ready') return;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let frame = 0;
    let last = performance.now();
    let lastReadout = 0;
    let shownSet = false;
    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      const dt = t - last;
      last = t;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(el.clientWidth * dpr);
      const h = Math.round(el.clientHeight * dpr);
      if (w && h && (el.width !== w || el.height !== h)) [el.width, el.height] = [w, h];
      ctx.setTransform(el.width / DAIRY_W, 0, 0, el.height / DAIRY_H, 0, 0);
      const s = game.current;
      if (s) {
        const moved = stepDairy(s, dt);
        if (moved) {
          setPhase(moved);
          if (moved === 'curd') {
            setFlameShown(false);
            audioManager.playHeal();
          }
        }
        if (s.phase === 'curd' && !shownSet && curdSet(s) >= 1) {
          shownSet = true;
          setCurdReady(true);
        }
        if (s.phase === 'heat' && t - lastReadout >= READOUT_MS) {
          lastReadout = t;
          const next = { temp: Math.round(s.temp), zone: Math.floor(s.zoneMs / 100) / 10 };
          setReadout((r) => (r.temp === next.temp && r.zone === next.zone ? r : next));
        }
        drawDairyBench(ctx, s);
      } else if (madeRef.current) drawDairyResult(ctx, madeRef.current, t);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * DAIRY_W, y: ((e.clientY - r.top) / r.height) * DAIRY_H };
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = game.current;
    if (!s || pointer.current !== null) return;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = toCanvas(e);
    if (s.phase === 'curd') knifeDown(s, p.x, p.y);
    else if (s.phase === 'stir') stirred(stirTo(s, p.x, p.y));
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = game.current;
    if (!s || pointer.current !== e.pointerId) return;
    const p = toCanvas(e);
    if (s.phase === 'curd') knifeMove(s, p.x, p.y);
    else if (s.phase === 'stir') stirred(stirTo(s, p.x, p.y));
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = game.current;
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    if (!s) return;
    if (s.phase === 'curd') cutDone(knifeUp(s));
    else stirLift(s);
  };

  const elapsed = step === 'making' ? now - startedAt.current : 0;
  /** What stops a button: too few stirs, too little time (counted down), or a full bag. */
  const blocker = (id: RanchCraftId): string | null => {
    const r = RANCH_CRAFT_RECIPES[id];
    if (stirs < r.minStirs) return `${r.minStirs}번`;
    if (have(r.output) >= LIFE_MATERIAL_MAX_STACK) return '가방이 가득';
    const wait = r.minCraftMs - elapsed;
    return wait > 0 ? `${Math.ceil(wait / 1000)}초` : null;
  };
  const canvasLabel = step === 'done' ? `완성된 ${made ? LIFE_MATERIALS[made].name : ''}`
    : phase === 'heat' ? `구리 솥의 우유, 지금 ${readout.temp}도`
      : phase === 'curd' ? `솥 안의 커드, 칼집 ${cuts}번` : `솥을 젓는 중, ${stirs}번`;

  return (
    <DraggableModalShell title="유제품 작업대" variant="compact" tone="theme" onClose={onClose}>
      <div className="rk rc">
        {step === 'ready' && (
          <>
            <div className="rc-intro">
              <p>{LIFE_MATERIALS[MILK].name} 1개로 <b>{LIFE_MATERIALS.artisan_cheese.name}</b>를 만들어요. 다 된 뒤에도 계속 저으면 <b>{LIFE_MATERIALS.golden_butter.name}</b>가 돼요.</p>
              <ol>
                <li>불을 켜서 우유를 {DAIRY_HEAT.low}~{DAIRY_HEAT.high}℃로 데워요</li>
                <li>응고제를 넣고 커드에 칼집을 {DAIRY_CUTS}번 내요</li>
                <li>솥을 빙글빙글 저어요 · {CHEESE_STIRS}번이면 치즈, {BUTTER_STIRS}번이면 버터</li>
              </ol>
            </div>
            <p className="rk-count">
              {LIFE_MATERIALS[MILK].name} {have(MILK).toLocaleString()}개 · {LIFE_MATERIALS.artisan_cheese.name} {have('artisan_cheese')}/{LIFE_MATERIAL_MAX_STACK} · {LIFE_MATERIALS.golden_butter.name} {have('golden_butter')}/{LIFE_MATERIAL_MAX_STACK}
            </p>
            <button type="button" className="ui-btn-point rc-start" disabled={busy || refusal !== null} onClick={start}>만들기 시작</button>
            {refusal && <p className="rk-count">{refusal}</p>}
          </>
        )}

        {step !== 'ready' && (
          <canvas
            ref={canvas}
            className={`rc-canvas is-${step === 'done' ? 'done' : phase}`}
            role="img"
            aria-label={canvasLabel}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />
        )}

        {step === 'making' && (
          <>
            <h3 className="rc-phase">{PHASE_TITLE[phase]}</h3>
            {phase === 'heat' && (
              <>
                <p className="rc-hint" aria-live="polite">
                  지금 <b className={inGoldenRange(readout.temp) ? 'is-gold' : ''}>{readout.temp}℃</b> · 황금 구간 {readout.zone.toFixed(1)}/{DAIRY_HEAT.holdMs / 1000}초
                </p>
                <button
                  type="button"
                  className={`ui-btn-point rc-fire${flame ? ' is-on' : ''}`}
                  aria-pressed={flame}
                  onPointerDown={(e) => { e.preventDefault(); setFlame(true); }}
                  onPointerUp={() => setFlame(false)}
                  onPointerLeave={() => setFlame(false)}
                  onPointerCancel={() => setFlame(false)}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {flame ? '불 켜는 중…' : '불 켜기'} <kbd>Space</kbd>
                </button>
                <p className="rk-count">누르고 있는 동안 불이 세져요. {DAIRY_HEAT.low}~{DAIRY_HEAT.high}℃를 {DAIRY_HEAT.holdMs / 1000}초 지키면 다음 단계로 넘어가요.</p>
              </>
            )}
            {phase === 'curd' && (
              <>
                {!coagulated ? (
                  <button type="button" className="ui-btn-point rc-start" onClick={pourCoagulant}>소금·응고제 넣기 <kbd>Space</kbd></button>
                ) : (
                  <>
                    <p className="rc-hint" aria-live="polite">
                      {!curdReady ? '우유가 몽글몽글 굳고 있어요…' : cuts < DAIRY_CUTS ? `솥 안을 길게 끌어서 칼집을 내 주세요 · ${cuts}/${DAIRY_CUTS}` : '맑은 유청이 스며 나와요!'}
                    </p>
                    <button type="button" className="ui-btn-sub" disabled={!curdReady || cuts >= DAIRY_CUTS} onClick={() => game.current && cutDone(cutByButton(game.current))}>
                      칼질하기 <kbd>Space</kbd>
                    </button>
                  </>
                )}
              </>
            )}
            {phase === 'stir' && (
              <>
                <div className="rc-stirbar" aria-hidden>
                  <b style={{ transform: `scaleX(${Math.min(1, stirs / BUTTER_STIRS)})` }} />
                  <i style={{ left: `${(CHEESE_STIRS / BUTTER_STIRS) * 100}%` }} />
                </div>
                <p className="rc-hint" aria-live="polite">
                  젓기 <b>{stirs}</b>번
                  {stirs < CHEESE_STIRS && ` · 치즈까지 ${CHEESE_STIRS - stirs}번`}
                </p>
                {stirs >= CHEESE_STIRS && (
                  <p className={`rc-badge${stirs >= BUTTER_STIRS ? ' is-butter' : ''}`}>
                    {stirs >= BUTTER_STIRS ? '황금 버터 완성!' : '치즈 완성 가능! 계속 저으면 황금 버터가 돼요'}
                  </p>
                )}
                <p className="rk-count">솥 가장자리 쪽을 빙글빙글 한 방향으로 돌려 주세요. 스페이스나 Z로도 저을 수 있어요.</p>
                <div className="rc-finish">
                  {(['artisan_cheese', 'golden_butter'] as const).map((id) => {
                    const why = blocker(id);
                    return (
                      <button key={id} type="button" className={id === 'golden_butter' ? 'ui-btn-point' : 'ui-btn-sub'} disabled={busy || why !== null} onClick={() => finish(id)}>
                        {LIFE_MATERIALS[id].name} 완성하기{why && <small>{why}</small>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            <button type="button" className="ui-btn-sub rc-quit" disabled={busy} onClick={stopMaking}>그만두기 (우유는 그대로예요)</button>
          </>
        )}

        {step === 'done' && made && (
          <>
            <h3 className="rc-phase">{LIFE_MATERIALS[made].name} 완성!</h3>
            <p className="rc-hint">목축 EXP +{RANCH_CRAFT_RECIPES[made].exp} · 목장지기 하루가 개당 {RANCH_CRAFT_RECIPES[made].price} G에 사 가요</p>
            <div className="rc-finish">
              <button type="button" className="ui-btn-point" disabled={busy || refusal !== null} onClick={start}>한 번 더 만들기</button>
              <button type="button" className="ui-btn-sub" onClick={onClose}>닫기</button>
            </div>
            {refusal && <p className="rk-count">{refusal}</p>}
          </>
        )}
        {note && <p className={`rk-note${note.bad ? ' is-danger' : ''}`} role="status">{note.text}</p>}
      </div>
    </DraggableModalShell>
  );
};
