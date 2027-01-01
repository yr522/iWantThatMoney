import { useEffect, useState } from 'react';

/** ≥md → PC layout; below that the portrait-phone layout. Only one layout is mounted. */
export const DESKTOP_QUERY = '(min-width: 768px)';
/**
 * Compact PC layout (one-line chat, collapsed menu, 4 quick slots): short landscape phones
 * and narrow desktop windows where chat + quick slots + full menu bar (~790px incl. min sizes)
 * would not fit on one row.
 */
export const COMPACT_QUERY = '(min-width: 768px) and ((max-height: 560px) or (max-width: 1023.98px))';

/** The opposite of both small layouts. */
export const ROOMY_QUERY = '(min-width: 1024px) and (min-height: 561px)';

/** A mouse: the chat box can be resized. Phones and tablets keep its default size. */
export const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';

export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatch(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return match;
}
