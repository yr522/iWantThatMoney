import { useCallback, useEffect, useState } from 'react';
import { MEGAPHONE_SHOW_MS, type MegaphoneCall } from '@moratorium/shared';

/** Megaphone calls, shown one after another. */
export function useMegaphone() {
  const [queue, setQueue] = useState<MegaphoneCall[]>([]);
  const call = queue[0] ?? null;
  const receive = useCallback((next: MegaphoneCall) => setQueue((prev) => [...prev, next]), []);
  useEffect(() => {
    if (!call) return;
    const timer = window.setTimeout(() => setQueue((prev) => prev.slice(1)), MEGAPHONE_SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [call]);
  return { call, receive };
}
