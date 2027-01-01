import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { ChatMessage } from '@moratorium/shared';

/** Close enough to the end to count as "reading the newest". */
const BOTTOM_SLACK_PX = 12;

interface Props {
  messages: ChatMessage[];
  selfId: string;
}

/**
 * Plaza chat lines. Follows the newest message, except while the player has scrolled up to read:
 * then the place is kept and a button leads back down. Remount (key) to start at the newest again.
 */
export const ChatLog: React.FC<Props> = ({ messages, selfId }) => {
  const listRef = useRef<HTMLUListElement>(null);
  const followRef = useRef(true);
  const [unseen, setUnseen] = useState(false);
  const newest = messages[messages.length - 1];

  const toBottom = () => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    followRef.current = true;
    setUnseen(false);
  };

  useLayoutEffect(() => {
    if (followRef.current || newest?.senderId === selfId) toBottom();
    else setUnseen(true);
  }, [newest?.id, newest?.senderId, selfId]);

  // The panel also changes height with the window, which would leave the newest line cut off.
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (followRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    followRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_SLACK_PX;
    if (followRef.current) setUnseen(false);
  };

  return (
    <div className="ph-chat-scroll">
      <ul ref={listRef} className="ph-chat-log" aria-live="polite" tabIndex={0} aria-label="채팅 내역" onScroll={onScroll}>
        {messages.map((m) => (
          <li key={m.id} className={m.megaphone ? 'is-megaphone' : m.system ? 'is-system' : undefined}>
            {!m.system && <b>{m.party && '[파티] '}{m.senderName}</b>}
            <span>{m.text}</span>
          </li>
        ))}
      </ul>
      {unseen && (
        <button type="button" className="ph-chat-newest" onClick={toBottom}>
          <ArrowDown /> 새 메시지
        </button>
      )}
    </div>
  );
};
