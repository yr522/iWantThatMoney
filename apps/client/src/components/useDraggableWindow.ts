import { useEffect, useRef, useState } from 'react';
import type React from 'react';

/** What every window shares: Esc closes it, and its header drags it. Reopening puts it back in the middle. */
export function useDraggableWindow(onClose: () => void) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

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
    dragRef.current = { sx: e.clientX - pos.x, sy: e.clientY - pos.y };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  return {
    dragging,
    onHeaderPointerDown,
    style: { transform: pos.x || pos.y ? `translate(${pos.x}px, ${pos.y}px)` : undefined } as React.CSSProperties,
  };
}
