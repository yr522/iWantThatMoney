import React, { useMemo } from 'react';
import { ChevronUp, Megaphone, MessageSquare, Send, X } from 'lucide-react';
import type { ChatMessage } from '@moratorium/shared';
import { ChatLog } from './ChatLog';
import { ResizableChat } from './ResizableChat';

/** The parts of the chat window, the same in the plaza and in 수동 던전. They need `.ph-root` around them. */

export type ChatFilter = 'all' | 'talk' | 'system';
const CHAT_TABS: { id: ChatFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'talk', label: '대화' },
  { id: 'system', label: '시스템' },
];

/** `onFold`: only where the window folds into one line. */
export const ChatBox: React.FC<{ messages: ChatMessage[]; selfId: string; resizable: boolean; filter: ChatFilter; onFilter: (filter: ChatFilter) => void; onFold?: () => void; children: React.ReactNode }> = ({ messages, selfId, resizable, filter, onFilter, onFold, children }) => {
  const visible = useMemo(() => {
    if (filter === 'system') return messages.filter((m) => m.system || m.megaphone);
    if (filter === 'talk') return messages.filter((m) => !m.system);
    return messages;
  }, [messages, filter]);
  return (
    <ResizableChat resizable={resizable}>
      <div className="flex items-center gap-1">
        <div className="ph-chat-tabs flex-1" role="group" aria-label="채팅 필터">
          {CHAT_TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={filter === t.id} className="ph-chat-tab" onClick={() => onFilter(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        {onFold && (
          <button type="button" className="ui-btn-ghost w-7 h-7" onClick={onFold} aria-label="채팅 접기">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <ChatLog key={filter} messages={visible} selfId={selfId} />
      {children}
    </ResizableChat>
  );
};

/** The newest line; opens the window. */
export const ChatLine: React.FC<{ last: ChatMessage | null; empty: string; onOpen: () => void }> = ({ last, empty, onOpen }) => (
  <button type="button" className="ph-chat-line ui-panel pointer-events-auto" onClick={onOpen}>
    <MessageSquare />
    <span className={last?.megaphone ? 'is-megaphone' : undefined}>{last ? (last.system ? last.text : `${last.senderName}: ${last.text}`) : empty}</span>
    <ChevronUp />
  </button>
);

interface FormProps extends Pick<React.InputHTMLAttributes<HTMLInputElement>, 'onFocus' | 'onBlur'> {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (text: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  placeholder?: string;
  maxLength?: number;
  onOpenMegaphone?: () => void;
  onEscape?: () => void;
}

export const ChatForm: React.FC<FormProps> = ({ inputRef, value, onChange, onSubmit, placeholder = '메시지 입력', maxLength = 100, onOpenMegaphone, onEscape, onFocus, onBlur }) => (
  <form onSubmit={onSubmit} className="ph-chat-form">
    {onOpenMegaphone && (
      <button type="button" onClick={onOpenMegaphone} aria-label="서버 확성기" title="서버 확성기" className="ui-btn-ghost">
        <Megaphone />
      </button>
    )}
    <input
      ref={inputRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={(e) => {
        // Holding Enter down must not send and then close in one go.
        if (e.key === 'Enter' && e.repeat) e.preventDefault();
        if (e.key !== 'Escape' || !onEscape) return;
        e.preventDefault();
        onEscape();
      }}
      maxLength={maxLength}
      placeholder={placeholder}
      aria-label="채팅 메시지"
    />
    <button type="submit" aria-label="보내기" className="ui-btn-ghost">
      <Send />
    </button>
  </form>
);
