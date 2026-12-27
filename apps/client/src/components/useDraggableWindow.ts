import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type React from 'react';
import { useWindowEntry } from './windowStack';

/** Below this width windows fill the screen as sheets, so they open in the middle without a cascade. */
const CASCADE_MIN_WIDTH = 640;
/** Space kept free between a cascaded window and the edge of the screen. */
const EDGE_GAP = 8;

/**
 * What every window shares: it joins the window stack (z-index, Escape closes the topmost, a press brings it
 * to the front), its header drags it, and it opens cascaded from the middle so two windows never hide each other.
 */
export function useDraggableWindow(onClose: () => void) {
  const win = useWindowEntry(undefined, onClose);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number } | null>(null);
  /** Once the player moved the window, the cascade no longer touches it. */
  const movedRef = useRef(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Before the first paint: move to the cascade slot, but never past the edge of the screen.
  const { x: offX, y: offY } = win.initialOffset;
  useLayoutEffect(() => {
    if (movedRef.current) return;
    if (window.innerWidth < CASCADE_MIN_WIDTH || (!offX && !offY)) return setPos({ x: 0, y: 0 });
    const rect = panelRef.current?.getBoundingClientRect();
    const roomX = rect ? Math.max(0, window.innerWidth - EDGE_GAP - (rect.right - pos.x)) : offX;
    const roomY = rect ? Math.max(0, window.innerHeight - EDGE_GAP - (rect.bottom - pos.y)) : offY;
    setPos({ x: Math.min(offX, roomX), y: Math.min(offY, roomY) });
    // Only a new slot moves the window; pos is read for the measurement, not followed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offX, offY]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({ x: e.clientX - dragRef.current.sx, y: e.clientY - dragRef.current.sy });
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    movedRef.current = true;
    dragRef.current = { sx: e.clientX - pos.x, sy: e.clientY - pos.y };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  return {
    dragging,
    onHeaderPointerDown,
    panelRef,
    /** For the full-screen layer the window sits in (it lets presses through to windows below). */
    zIndex: win.zIndex,
    isTop: win.isTop,
    /** For `onPointerDownCapture` on the window panel. */
    focus: win.focus,
    style: { transform: pos.x || pos.y ? `translate(${pos.x}px, ${pos.y}px)` : undefined } as React.CSSProperties,
  };
}
