import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  name: string;
  description: string;
  thumbnail: React.ReactNode;
  /** Level requirement shown on the thumbnail; red while unmet */
  level?: { min: number; met: boolean };
  ownedCount?: number;
  /** Buy button area, pinned to the bottom right */
  action: React.ReactNode;
}

const TIP_MAX_WIDTH = 220;
const TIP_GAP = 12;
const TIP_MARGIN = 8;

/**
 * Shop cell: centered name, large thumbnail on the left, owned count and buy button on the right.
 * The description is not printed on the card — it pops up above and to the right of the cursor
 * (tap on touch screens, focus for keyboard users).
 */
export const ShopItemCard: React.FC<Props> = ({ name, description, thumbnail, level, ownedCount, action }) => {
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const thumbRef = useRef<HTMLButtonElement>(null);
  const tipId = useId();
  const open = tip !== null;
  const tipRef = useRef<HTMLDivElement>(null);

  // Placed after layout: the popup shrinks to its text, so its size is only known once rendered.
  // Above-right of the cursor; pushed left at the screen edge, flipped below if there is no room above.
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el || !tip) return;
    const above = tip.y - TIP_GAP - el.offsetHeight;
    el.style.left = `${Math.max(TIP_MARGIN, Math.min(tip.x + TIP_GAP, window.innerWidth - el.offsetWidth - TIP_MARGIN))}px`;
    el.style.top = `${above >= TIP_MARGIN ? above : tip.y + TIP_GAP}px`;
  }, [tip]);

  // Touch has no "leave": close on a tap elsewhere, scroll or resize
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === 'pointerdown' && thumbRef.current?.contains(e.target as Node)) return;
      setTip(null);
    };
    const events = ['pointerdown', 'scroll', 'resize'] as const;
    events.forEach((t) => window.addEventListener(t, close, true));
    return () => events.forEach((t) => window.removeEventListener(t, close, true));
  }, [open]);

  const showAtThumb = () => {
    const r = thumbRef.current?.getBoundingClientRect();
    if (r) setTip({ x: r.right - TIP_GAP * 2, y: r.top + TIP_GAP });
  };
  const followMouse = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') setTip({ x: e.clientX, y: e.clientY });
  };

  return (
    <div className="bg-white border border-[#E3DCCD] rounded p-2 flex flex-col gap-1">
      <div className="shop-item-name text-[13px] leading-[18px] font-bold text-[#1E1E1E] text-center whitespace-normal break-words">{name}</div>
      <div className="flex items-stretch gap-2.5">
        <button
          ref={thumbRef}
          type="button"
          aria-label={`${name} 설명`}
          aria-describedby={open ? tipId : undefined}
          onPointerEnter={followMouse}
          onPointerMove={followMouse}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setTip(null)}
          onClick={showAtThumb}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && showAtThumb()}
          onBlur={() => setTip(null)}
          className="relative w-[68px] h-[68px] shop-item-thumbnail rounded border border-[#E3DCCD] flex items-center justify-center shrink-0 cursor-help"
        >
          <span className={level && !level.met ? 'grid size-[54px] place-items-center opacity-45' : 'grid size-[54px] place-items-center'}>{thumbnail}</span>
          {level && (
            <span
              className={`shop-item-level px-1 rounded-bl rounded-tr bg-white/90 text-[10px] leading-[14px] font-extrabold tabular-nums ${
                level.met ? 'text-[#1E1E1E]' : 'text-[#C0392B]'
              }`}
            >
              Lv.{level.min}
            </span>
          )}
        </button>
        <div className="flex-1 min-w-0 flex flex-col items-end justify-end gap-px">
          {ownedCount !== undefined && (
            <span className="w-full max-w-[160px] text-right text-[10px] leading-[11px] font-medium text-[#6E685E] tabular-nums pr-0.5">보유 {ownedCount}</span>
          )}
          <div className="w-full max-w-[160px]">{action}</div>
        </div>
      </div>

      {tip &&
        createPortal(
          <div
            ref={tipRef}
            id={tipId}
            role="tooltip"
            className="fixed z-[70] w-max pointer-events-none rounded-lg bg-[#1E1E1E]/95 text-white text-[12px] leading-[17px] px-2.5 py-1.5 shadow-lg break-keep"
            style={{ maxWidth: TIP_MAX_WIDTH }}
          >
            {description}
          </div>,
          document.body
        )}
    </div>
  );
};
