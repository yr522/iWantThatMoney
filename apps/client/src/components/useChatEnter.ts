import { useEffect, useRef } from 'react';

const TYPING = 'input, textarea, select, [contenteditable="true"]';
const PRESSABLE = 'button, a[href], [role="button"]';

/**
 * Enter opens the chat input from anywhere in the plaza. It stays out of the way while the player is
 * typing, while a window is open (`blockedRef`), and on a button reached with Tab (there Enter presses the button).
 */
export function useChatEnter(
  rootRef: React.RefObject<HTMLElement | null>,
  openInput: () => void,
  blockedRef?: React.RefObject<boolean>,
) {
  const openRef = useRef(openInput);
  openRef.current = openInput;

  useEffect(() => {
    // A clicked button keeps the focus, so focus alone doesn't mean Enter is meant for it.
    let tabbed = false;
    const onPointerDown = () => {
      tabbed = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') tabbed = true;
      if (e.key !== 'Enter' || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const root = rootRef.current;
      if (e.defaultPrevented || !root || blockedRef?.current || root.closest('[inert]') || document.querySelector('[aria-modal="true"]')) return;
      const at = document.activeElement;
      if (at?.closest(TYPING) || (tabbed && at?.closest(PRESSABLE))) return;
      e.preventDefault(); // or this same press would also submit the empty input and close it again
      tabbed = false;
      openRef.current();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [rootRef, blockedRef]);
}
