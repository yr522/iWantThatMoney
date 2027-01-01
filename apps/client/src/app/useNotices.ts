import { useCallback, useRef, useState } from 'react';
import type { Notice } from '@moratorium/shared';
import type { OnlineSession } from '../network/online';
import { hasUnseen, loadSeen, saveSeen, withSeen } from './noticeRead';

/** The notices of the server. Without a session there are none. Which were seen, and in which version, is kept on this device. */
export function useNotices(session: OnlineSession | undefined) {
  const [notices, setNotices] = useState<Notice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [read, setRead] = useState(loadSeen);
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

  const markRead = useCallback(() => {
    if (!notices || !hasUnseen(notices, read.seen, read.oldReadNo)) return;
    // Read again from the device: another tab may have seen more.
    const kept = loadSeen();
    const seen = withSeen(kept.seen, notices);
    saveSeen(seen);
    setRead({ ...kept, seen });
  }, [notices, read]);

  return { notices, failed, refresh, unread: hasUnseen(notices ?? [], read.seen, read.oldReadNo), markRead };
}
