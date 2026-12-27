import { useCallback, useRef, useState } from 'react';
import type { Notice } from '@moratorium/shared';
import type { OnlineSession } from '../network/online';

const READ_KEY = 'moratorium_notice_read';

function readUpTo(): number {
  try {
    return Number(localStorage.getItem(READ_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** The notices of the server. Without a session there are none. Which was read last is kept on this device. */
export function useNotices(session: OnlineSession | undefined) {
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [readNo, setReadNo] = useState(readUpTo);
  const asked = useRef(0);

  const refresh = useCallback(async () => {
    if (!session) return;
    const request = ++asked.current;
    try {
      const list = await session.notices();
      if (request !== asked.current) return;
      setNotices(list);
      setFailed(false);
    } catch {
      if (request === asked.current) setFailed(true);
    }
  }, [session]);

  const newest = Math.max(0, ...(notices ?? []).map((n) => n.no));
  const markRead = useCallback(() => {
    if (newest <= readUpTo()) return;
    try {
      localStorage.setItem(READ_KEY, String(newest));
    } catch {
      // Not kept: the dot comes back with the next visit.
    }
    setReadNo(newest);
  }, [newest]);

  return { notices, failed, refresh, unread: newest > readNo, markRead };
}
