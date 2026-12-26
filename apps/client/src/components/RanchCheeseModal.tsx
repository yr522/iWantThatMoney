import React, { useEffect, useRef, useState } from 'react';
import {
  LIFE_MATERIALS, LIFE_MATERIAL_MAX_STACK, RANCH_CRAFT_IDS, RANCH_CRAFT_RECIPES,
  type CharacterProfile, type RanchCraftId,
} from '@moratorium/shared';
import { audioManager } from '../game/audioManager';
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

interface Stirring {
  output: RanchCraftId;
  startedAt: number;
  stirs: number;
}

/** Half a turn of the spoon around the pot is one stir. */
const STIR_RAD = Math.PI;

/**
 * The dairy bench beside the feed store: one bottle of milk becomes cheese or butter by stirring it long enough. The
 * server starts the clock when stirring begins and checks it when the result is handed in; the stirs are counted here.
 */
export const RanchCheeseModal: React.FC<Props> = ({ profile, mirror, backend, mayAct, onClose }) => {
  const [choice, setChoice] = useState<RanchCraftId>('artisan_cheese');
  const [stirring, setStirring] = useState<Stirring | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const pot = useRef<HTMLDivElement>(null);
  /** The spoon's angle while dragging, and how far it turned since the last stir. */
  const drag = useRef<{ id: number; angle: number; turned: number } | null>(null);
  const [spoon, setSpoon] = useState(0);
  const now = useNow(200);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  // The server said no to starting (too far from the bench): back to choosing.
  useEffect(() => mirror.listen((m) => {
    if (m.type !== 'ranch_refused' || m.what !== 'craft') return;
    setStirring(null);
    setNote({ text: m.message, bad: true });
  }), [mirror]);

  const have = (id: keyof typeof LIFE_MATERIALS) => profile.lifeMaterials?.[id] ?? 0;
  const recipe = RANCH_CRAFT_RECIPES[stirring?.output ?? choice];
  const input = LIFE_MATERIALS[recipe.input];
  const output = LIFE_MATERIALS[recipe.output];
  const refusal = have(recipe.input) < recipe.inputAmount ? `${withParticle(input.name, '이')} 있어야 만들 수 있어요. 소에게서 얻을 수 있어요.`
    : have(recipe.output) >= LIFE_MATERIAL_MAX_STACK ? '가방에 자리가 없어요. 목장지기에게 팔고 다시 와 주세요.' : null;

  const elapsed = stirring ? now - stirring.startedAt : 0;
  const stirShare = stirring ? Math.min(1, stirring.stirs / recipe.minStirs) : 0;
  const timeShare = stirring ? Math.min(1, elapsed / recipe.minCraftMs) : 0;
  const done = stirring !== null && stirShare >= 1 && timeShare >= 1;

  const start = () => {
    if (busy || refusal || !mayAct()) return;
    setNote(null);
    backend.ask({ type: 'ranch_craft_start', output: choice });
    setStirring({ output: choice, startedAt: Date.now(), stirs: 0 });
  };

  const stir = (by = 1) => {
    if (!stirring || busy) return;
    audioManager.playStir();
    setStirring((s) => (s ? { ...s, stirs: s.stirs + by } : s));
  };

  // Stirred enough and long enough: hand it in.
  useEffect(() => {
    if (!done || busy || !stirring) return;
    const { output: id } = stirring;
    setBusy(true);
    backend.act('craft', { output: id }).then(() => {
      if (!alive.current) return;
      audioManager.playCoin();
      setNote({ text: `${withParticle(LIFE_MATERIALS[id].name, '을')} 만들었어요! 목장지기 하루에게 팔 수 있어요.` });
      setStirring(null);
    }).catch((err: unknown) => {
      if (!alive.current) return;
      setNote({ text: err instanceof Error && err.message ? err.message : '지금은 만들 수 없어요. 잠시 뒤에 다시 해 주세요.', bad: true });
      setStirring(null);
    }).finally(() => {
      if (alive.current) setBusy(false);
    });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  // Space or Z stirs too, for anybody who cannot drag.
  useEffect(() => {
    if (!stirring) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || (e.code !== 'Space' && e.code !== 'KeyZ')) return;
      e.preventDefault();
      stir();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const angleAt = (e: React.PointerEvent) => {
    const r = pot.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const a = angleAt(e);
    let step = a - d.angle;
    if (step > Math.PI) step -= 2 * Math.PI;
    if (step < -Math.PI) step += 2 * Math.PI;
    d.angle = a;
    d.turned += Math.abs(step);
    setSpoon(a);
    if (d.turned >= STIR_RAD) {
      const count = Math.floor(d.turned / STIR_RAD);
      d.turned -= count * STIR_RAD;
      stir(count);
    }
  };

  const tint = stirring ? Math.max(stirShare, timeShare) * 0.5 + Math.min(stirShare, timeShare) * 0.5 : 0;
  return (
    <DraggableModalShell title="유제품 작업대" variant="compact" tone="theme" onClose={onClose}>
      <div className="rk rc">
        {!stirring && (
          <>
            <ul className="rc-recipes" role="group" aria-label="만들 것">
              {RANCH_CRAFT_IDS.map((id) => {
                const r = RANCH_CRAFT_RECIPES[id];
                const m = LIFE_MATERIALS[r.output];
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={choice === id} onClick={() => { setChoice(id); setNote(null); }} style={{ '--rc': m.color } as React.CSSProperties}>
                      <i className="rc-swatch" aria-hidden />
                      <b>{m.name}</b>
                      <span>{LIFE_MATERIALS[r.input].name} {r.inputAmount}개 · {r.minStirs}번 젓기 · {r.minCraftMs / 1000}초</span>
                      <span>목축 EXP {r.exp} · 개당 {r.price} G</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="rk-count">{input.name} {have(recipe.input).toLocaleString()}개 · {output.name} {have(recipe.output).toLocaleString()}/{LIFE_MATERIAL_MAX_STACK}개</p>
            <button type="button" className="ui-btn-point rc-start" disabled={busy || refusal !== null} onClick={start}>
              {output.name} 만들기 시작
            </button>
            {refusal && <p className="rk-count">{refusal}</p>}
          </>
        )}

        {stirring && (
          <>
            <div
              ref={pot}
              className="rc-pot"
              style={{ '--rc': output.color, '--rc-mix': `${Math.round(tint * 100)}%`, '--spoon': `${spoon}rad` } as React.CSSProperties}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                drag.current = { id: e.pointerId, angle: angleAt(e), turned: 0 };
              }}
              onPointerMove={onMove}
              onPointerUp={() => { drag.current = null; }}
              onPointerCancel={() => { drag.current = null; }}
              aria-label="냄비를 빙글빙글 저어 주세요"
            >
              <i className="rc-milk" aria-hidden />
              <i className="rc-spoon" aria-hidden />
            </div>
            <div className="rc-bars">
              <label>
                <span>젓기 {Math.min(stirring.stirs, recipe.minStirs)}/{recipe.minStirs}</span>
                <i><b style={{ transform: `scaleX(${stirShare})` }} /></i>
              </label>
              <label>
                <span>끓이기 {Math.min(recipe.minCraftMs, elapsed) / 1000 | 0}/{recipe.minCraftMs / 1000}초</span>
                <i><b style={{ transform: `scaleX(${timeShare})` }} /></i>
              </label>
            </div>
            <p className="rk-count">냄비 안을 빙글빙글 돌려 저어 주세요. 스페이스나 Z로도 저을 수 있어요.</p>
            <button type="button" className="ui-btn-sub" disabled={busy} onClick={() => { setStirring(null); setNote(null); }}>그만두기 (우유는 그대로예요)</button>
          </>
        )}
        {note && <p className={`rk-note${note.bad ? ' is-danger' : ''}`} role="status">{note.text}</p>}
      </div>
    </DraggableModalShell>
  );
};
