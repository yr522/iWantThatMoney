import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface CurrencyInfo {
  gold: number;
  starShards: number;
}

interface DraggableModalShellProps {
  eyebrow: string;
  title: string;
  onClose: () => void;
  currencies?: CurrencyInfo;
  footer?: React.ReactNode;
  variant?: 'default' | 'reward' | 'compact';
  children: React.ReactNode;
}

/**
 * Shared Theme D Cream Editorial draggable modal shell:
 * - Zero gradients, flat #FAF6EE sheet + 1px #D9C5A0 border
 * - Fixed unified width (720px default, 620x460 fixed for reward)
 * - Header bar drag-to-move with automatic position reset on mount/reopen
 */
export const DraggableModalShell: React.FC<DraggableModalShellProps> = ({
  eyebrow,
  title,
  onClose,
  currencies,
  footer,
  variant = 'default',
  children,
}) => {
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
      setPos({
        x: e.clientX - dragRef.current.sx,
        y: e.clientY - dragRef.current.sy,
      });
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setDragging(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      sx: e.clientX - pos.x,
      sy: e.clientY - pos.y,
    };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const sizeClass =
    variant === 'reward'
      ? 'w-[620px] max-w-[95vw] h-[460px] max-h-[88dvh]'
      : variant === 'compact'
        ? 'w-[520px] max-w-[95vw] max-h-[86dvh]'
        : 'w-[720px] max-w-[95vw] max-h-[580px] max-md:max-h-[88dvh]';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1422]/72 flex items-center justify-center p-3"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{ transform: pos.x || pos.y ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}
        className={`${sizeClass} bg-[#FAF6EE] border border-[#D9C5A0] rounded-2xl flex flex-col overflow-hidden shadow-[0_12px_32px_rgba(10,14,26,0.35)] text-[#1A2238]`}
      >
        {/* Draggable Header Bar */}
        <div
          onPointerDown={handleHeaderPointerDown}
          className={`h-[60px] shrink-0 flex items-center pl-6 pr-3 border-b border-[#EADFC8] select-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#8A8DA0] leading-tight">
              {eyebrow}
            </div>
            <h2 className="text-[19px] font-extrabold text-[#1A2238] leading-tight truncate">
              {title}
            </h2>
          </div>

          {currencies && (
            <div className="hidden sm:flex items-center gap-2 mr-3 tabular-nums">
              <div className="flex items-center gap-1.5 bg-[#EFE8DA] rounded-full px-3 py-1 text-[13px] font-bold text-[#1A2238]">
                <span className="text-[12px] font-semibold text-[#4A5170]">골드</span>
                {currencies.gold.toLocaleString()}
              </div>
              <div className="flex items-center gap-1.5 bg-[#EFE8DA] rounded-full px-3 py-1 text-[13px] font-bold text-[#1A2238]">
                <span className="text-[12px] font-semibold text-[#4A5170]">별조각</span>
                {currencies.starShards.toLocaleString()}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4A5170] hover:bg-[#EFE8DA] transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-6 py-[18px] min-h-0">
          {children}
        </div>

        {/* Optional Footer */}
        {footer && (
          <div className="shrink-0 border-t border-[#EADFC8] px-6 py-3.5 flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
