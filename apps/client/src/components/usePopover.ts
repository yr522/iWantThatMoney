import { useEffect, useRef, useState } from 'react';

/** 바깥을 누르거나 Esc를 누르면 닫히는 작은 팝업 상태. */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // 창 스택(window)이 맨 위 창을 닫지 않게 한다
      e.stopPropagation(); // 팝업만 닫고 창은 닫지 않는다
      setOpen(false);
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);
  return { open, setOpen, ref };
}
