import React, { useLayoutEffect, useRef, useState } from 'react';
import { computeUiUnit } from '../game/viewport';
import { MAX_GROWTH, NO_GROWTH, chatFontStep, clampGrowth, loadChatGrowth, saveChatGrowth, type ChatGrowth } from './chatSize';

type Edge = 'top' | 'right' | 'corner';
const EDGES: Edge[] = ['top', 'right', 'corner'];

/** Space kept between the chat box and its neighbours, in design px. */
const NEIGHBOUR_GAP = 12;
/** Same floor as `--hu` in plaza-hud.css. */
const MIN_UNIT_PX = 0.6;

interface Props {
  /** Off for touch screens: the box keeps its default size and has no edges to grab. */
  resizable: boolean;
  children: React.ReactNode;
}

/** The PC chat box. Its top and right edges can be dragged; the chosen size is remembered on this device. */
export const ResizableChat: React.FC<Props> = ({ resizable, children }) => {
  const boxRef = useRef<HTMLElement>(null);
  const unitRef = useRef(1);
  const dragRef = useRef<{ edge: Edge; x: number; y: number; from: ChatGrowth } | null>(null);
  const [wanted, setWanted] = useState(loadChatGrowth);
  const [room, setRoom] = useState(MAX_GROWTH);

  // What is shown can be smaller than what the player chose: a small window has less room.
  const shown = resizable ? clampGrowth(wanted, room) : NO_GROWTH;
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useLayoutEffect(() => {
    const box = boxRef.current;
    const root = box?.closest<HTMLElement>('.ph-root');
    if (!resizable || !box || !root) return;
    const above = root.querySelector('.ph-left');
    const beside = root.querySelector('.ph-quick');
    const measure = () => {
      const unit = Math.max(MIN_UNIT_PX, computeUiUnit(root.clientWidth, root.clientHeight));
      unitRef.current = unit;
      const rect = box.getBoundingClientRect();
      const now = shownRef.current;
      const next = clampGrowth({
        dw: beside ? (beside.getBoundingClientRect().left - rect.right) / unit + now.dw - NEIGHBOUR_GAP : MAX_GROWTH.dw,
        dh: above ? (rect.top - above.getBoundingClientRect().bottom) / unit + now.dh - NEIGHBOUR_GAP : MAX_GROWTH.dh,
      });
      setRoom((prev) => (Math.abs(prev.dw - next.dw) < 1 && Math.abs(prev.dh - next.dh) < 1 ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of [root, above, beside]) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [resizable]);

  const startDrag = (edge: Edge) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { edge, x: e.clientX, y: e.clientY, from: shown };
  };

  const onDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dw = drag.from.dw + (e.clientX - drag.x) / unitRef.current;
    const dh = drag.from.dh + (drag.y - e.clientY) / unitRef.current;
    // The side that is not being dragged keeps the player's own choice.
    setWanted((prev) => {
      const next = clampGrowth({ dw, dh }, room);
      return { dw: drag.edge === 'top' ? prev.dw : next.dw, dh: drag.edge === 'right' ? prev.dh : next.dh };
    });
  };

  const endDrag = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    saveChatGrowth(wanted);
  };

  return (
    <section
      ref={boxRef}
      aria-label="광장 채팅"
      className="ph-chat ui-panel pointer-events-auto"
      style={{ '--chat-dw': shown.dw, '--chat-dh': shown.dh, '--chat-step': chatFontStep(shown) } as React.CSSProperties}
    >
      {children}
      {resizable &&
        EDGES.map((edge) => (
          <div
            key={edge}
            aria-hidden="true"
            className={`ph-chat-edge is-${edge}`}
            onPointerDown={startDrag(edge)}
            onPointerMove={onDrag}
            onLostPointerCapture={endDrag}
          />
        ))}
    </section>
  );
};
