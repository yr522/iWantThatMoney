import React from 'react';
import { X } from 'lucide-react';
import { useDraggableWindow } from './useDraggableWindow';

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
  variant?: 'default' | 'reward' | 'post' | 'compact' | 'wide' | 'narrow' | 'shop' | 'skill' | 'stage';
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
 * - 'stage': one picture fills everything under the header, edge to edge
 * - Header bar drag-to-move; opens cascaded from the middle (window stack slot), reset on reopen
 * - One of several open windows: no scrim, no click-outside close; × or Escape (topmost only) closes it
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
  const { dragging, onHeaderPointerDown, style, panelRef, zIndex, focus } = useDraggableWindow(onClose);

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
        : variant === 'stage'
          ? 'w-[min(780px,95vw,calc((92dvh_-_62px)*1.56))] max-h-[92dvh]'
        : variant === 'compact'
          ? 'w-[520px] max-w-[95vw] max-h-[86dvh]'
          : 'w-[720px] max-w-[95vw] max-h-[580px] max-md:max-h-[88dvh]';

  const themed = tone === 'theme';
  const c = themed
    ? {
        sheet: 'bg-ui-panel-solid border-ui-line-strong text-ui-text',
        headLine: 'border-ui-line',
        eyebrow: 'text-ui-text-3',
        title: 'text-ui-text',
        chip: 'bg-ui-raised text-ui-text',
        chipLabel: 'text-ui-text-2',
        close: 'text-ui-text-2 hover:bg-ui-hover hover:text-ui-text',
      }
    : {
        sheet: 'bg-[#F4F1EA] border-[#1E1E1E]/55 text-[#1E1E1E]',
        headLine: 'border-[#E3DCCD]',
        eyebrow: 'text-[#6E685E]',
        title: 'text-[#1E1E1E]',
        chip: 'bg-[#ECE6DA] text-[#1E1E1E]',
        chipLabel: 'text-[#4A453D]',
        close: 'text-[#4A453D] hover:bg-[#ECE6DA]',
      };

  return (
    // The full-screen layer only centres the window: presses on it fall through to the windows and field below.
    <div className="fixed inset-0 pointer-events-none flex items-center justify-center p-3" style={{ zIndex }}>
      <div
        ref={panelRef}
        style={style}
        onPointerDownCapture={focus}
        className={`${sizeClass} ${c.sheet} ledger-sheet pointer-events-auto border flex flex-col overflow-hidden`}
      >
        {/* Draggable Header Bar */}
        <div
          onPointerDown={onHeaderPointerDown}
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
        <div className={variant === 'stage' ? 'min-h-0 overflow-hidden' : 'flex-1 overflow-y-auto no-scrollbar px-6 py-[18px] min-h-0'}>{children}</div>

        {/* Optional Footer */}
        {footer && <div className={`shrink-0 border-t ${c.headLine} px-6 py-3.5 flex items-center justify-end gap-2.5`}>{footer}</div>}
      </div>
    </div>
  );
};
