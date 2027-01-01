import React, { useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { PARTY_CHAT_MAX, type ChatMessage } from '@moratorium/shared';
import { ChatBox, ChatForm, ChatLine, type ChatFilter } from './ChatPanel';
import { useChatEnter } from './useChatEnter';
import { COMPACT_QUERY, DESKTOP_QUERY, MOUSE_QUERY, useMediaQuery } from './useMediaQuery';

interface Props {
  messages: ChatMessage[];
  selfId: string;
  /** There are others here: what is written goes to them, else to the plaza. */
  party: boolean;
  onSend: (text: string) => void;
  /** The fight takes no keys meanwhile. */
  onTyping: (typing: boolean) => void;
}

/** The plaza's chat window over the fight. Sending or Esc gives the keys back to the fight. */
export const RaidChat: React.FC<Props> = ({ messages, selfId, party, onSend, onTyping }) => {
  const folds = [useMediaQuery(COMPACT_QUERY), !useMediaQuery(DESKTOP_QUERY)].some(Boolean);
  const hasMouse = useMediaQuery(MOUSE_QUERY);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  // Meant for the party: once the last of them has left it must not go to the plaza instead.
  useLayoutEffect(() => setText(''), [party]);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const byEnterRef = useRef(false);

  const fold = () => {
    byEnterRef.current = false;
    setOpen(false);
    onTyping(false);
  };
  const back = () => {
    inputRef.current?.blur();
    onTyping(false);
    if (byEnterRef.current) fold();
  };
  useChatEnter(rootRef, () => {
    if (!inputRef.current) {
      byEnterRef.current = true;
      flushSync(() => setOpen(true));
    }
    inputRef.current?.focus();
  });

  return (
    <div ref={rootRef} className="ph-root rd-chat">
      {folds && !open ? (
        <ChatLine last={messages.at(-1) ?? null} empty="채팅" onOpen={() => setOpen(true)} />
      ) : (
        <ChatBox messages={messages} selfId={selfId} resizable={hasMouse && !folds} filter={filter} onFilter={setFilter} onFold={folds ? fold : undefined}>
          <ChatForm
            inputRef={inputRef}
            value={text}
            onChange={setText}
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) onSend(text.trim());
              setText('');
              back();
            }}
            placeholder={party ? '파티에게' : '광장에'}
            maxLength={party ? PARTY_CHAT_MAX : 100}
            onEscape={back}
            onFocus={() => onTyping(true)}
            onBlur={() => onTyping(false)}
          />
        </ChatBox>
      )}
    </div>
  );
};
