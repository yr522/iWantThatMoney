import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface CurrencyInfo {
  gold: number;
  starShards: number;
}

interface DraggableModalShellProps {
  eyebrow?: string;
  title: string;
  onClose: () => void;
  currencies?: CurrencyInfo;
  footer?: React.ReactNode;
  variant?: 'default' | 'reward' | 'post' | 'compact' | 'wide' | 'narrow' | 'shop' | 'skill';
  /**
   * 'legacy' = Theme D cream editorial sheet (windows not yet remade).
   * 'theme'  = UI remake palette from styles/theme.css (Dusk Plum by default).
   */
  tone?: 'legacy' | 'theme';
  children: React.ReactNode;
}

/**
 * Shared Theme D Cream Editorial draggable modal shell:
 * - Zero gradients, flat #F4F1EA sheet + 1px #C9BFAC border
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
  tone = 'legacy',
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
      ? 'w-[620px] max-w-[95vw] h-[560px] max-h-[92dvh]'
      : variant === 'post'
        ? 'w-[620px] max-w-[95vw] h-[560px] max-sm:h-[90dvh] max-h-[92dvh]'
      : variant === 'wide'
        ? 'w-[860px] max-w-[95vw] max-h-[620px] max-md:max-h-[88dvh]'
        : variant === 'narrow'
          ? 'w-[700px] max-w-[95vw] max-h-[88dvh]'
        : variant === 'shop'
          ? 'w-[440px] max-w-[95vw] max-h-[88dvh]'
        : variant === 'skill'
          ? 'w-[660px] max-w-[95vw] max-h-[88dvh]'
        : variant === 'compact'
          ? 'w-[520px] max-w-[95vw] max-h-[86dvh]'
          : 'w-[720px] max-w-[95vw] max-h-[580px] max-md:max-h-[88dvh]';

  const themed = tone === 'theme';
  const c = themed
    ? {
        scrim: 'bg-[var(--ui-scrim)]',
        sheet: 'bg-ui-panel-solid border-ui-line-strong text-ui-text',
        headLine: 'border-ui-line',
        eyebrow: 'text-ui-text-3',
        title: 'text-ui-text',
        chip: 'bg-ui-raised text-ui-text',
        chipLabel: 'text-ui-text-2',
        close: 'text-ui-text-2 hover:bg-ui-hover hover:text-ui-text',
      }
    : {
        scrim: 'bg-[#141210]/60',
        sheet: 'bg-[#F4F1EA] border-[#1E1E1E]/55 text-[#1E1E1E]',
        headLine: 'border-[#E3DCCD]',
        eyebrow: 'text-[#6E685E]',
        title: 'text-[#1E1E1E]',
        chip: 'bg-[#ECE6DA] text-[#1E1E1E]',
        chipLabel: 'text-[#4A453D]',
        close: 'text-[#4A453D] hover:bg-[#ECE6DA]',
      };

  return (
    <div
      className={`fixed inset-0 z-50 ${c.scrim} flex items-center justify-center p-3`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{ transform: pos.x || pos.y ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}
        className={`${sizeClass} ${c.sheet} ledger-sheet ${variant === 'post' ? 'post-office-theme' : ''} border flex flex-col overflow-hidden`}
      >
        {/* Draggable Header Bar */}
        <div
          onPointerDown={handleHeaderPointerDown}
          className={`ledger-head h-[60px] shrink-0 flex items-center pl-6 pr-3 border-b ${c.headLine} select-none ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="flex-1 min-w-0">
            {eyebrow && (
              <div className={`text-[11px] font-bold tracking-[0.14em] uppercase ${c.eyebrow} leading-tight`}>{eyebrow}</div>
            )}
            <h2 className={`${variant === 'narrow' ? 'font-editorial text-[22px]' : variant === 'skill' ? 'text-[24px] font-extrabold' : 'text-[19px] font-extrabold'} ${c.title} leading-tight truncate`}>{title}</h2>
          </div>

          {currencies && (
            <div className="hidden sm:flex items-center gap-2 mr-3 tabular-nums">
              <div className={`flex items-center gap-1.5 ${c.chip} rounded-full px-3 py-1 text-[13px] font-bold`}>
                <span className={`text-[12px] font-semibold ${c.chipLabel}`}>골드</span>
                {currencies.gold.toLocaleString()}
              </div>
              <div className={`flex items-center gap-1.5 ${c.chip} rounded-full px-3 py-1 text-[13px] font-bold`}>
                <span className={`text-[12px] font-semibold ${c.chipLabel}`}>별조각</span>
                {currencies.starShards.toLocaleString()}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${c.close} transition cursor-pointer shrink-0`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-6 py-[18px] min-h-0">{children}</div>

        {/* Optional Footer */}
        {footer && <div className={`shrink-0 border-t ${c.headLine} px-6 py-3.5 flex items-center justify-end gap-2.5`}>{footer}</div>}
      </div>
    </div>
  );
};
