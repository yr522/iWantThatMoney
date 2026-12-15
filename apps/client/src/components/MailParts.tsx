import React, { useCallback, useState } from 'react';

/** Shared pieces for the post office: one list on the left, one reading pane on the right. */

export const pointButton =
  'w-full rounded-[var(--ui-radius)] bg-ui-point text-ui-point-ink font-bold py-2.5 text-[13px] hover:bg-ui-point-hover cursor-pointer disabled:bg-ui-raised-2 disabled:text-ui-text-3 disabled:cursor-default';

/** Background of system reward mail: a cool ledger blue-grey, so it never looks like a letter on plain paper. */
export const REWARD_PAPER = 'color-mix(in srgb, var(--theme-main) 82%, #5B6B86)';

/**
 * Which mail this device has opened. Kept on the device (not the server) per character;
 * losing it only makes old mail look unread again.
 */
export function useReadMail(owner: string) {
  const key = 'moratorium_mail_read_v1:' + owner;
  const [read, setRead] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const markRead = useCallback(
    (id: string) =>
      setRead((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev).add(id);
        try {
          localStorage.setItem(key, JSON.stringify([...next].slice(-200)));
        } catch {
          /* storage full or blocked: keep it for this session only */
        }
        return next;
      }),
    [key],
  );
  return { read, markRead };
}

export type MailState = 'unread' | 'waiting' | 'claimed' | 'read';

export function mailState(read: boolean, hasItems: boolean, claimed: boolean): MailState {
  if (!read) return 'unread';
  if (hasItems && !claimed) return 'waiting';
  return hasItems ? 'claimed' : 'read';
}

export function MailSplit({ list, pane }: { list: React.ReactNode; pane: React.ReactNode }) {
  return (
    <div className="flex gap-3 h-full min-h-0 max-sm:flex-col">
      <ul className="w-[36%] max-sm:w-full max-sm:max-h-[150px] shrink-0 space-y-1.5 overflow-y-auto no-scrollbar">{list}</ul>
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">{pane}</div>
    </div>
  );
}

const TAG: Record<MailState, { text: string; cls: string } | null> = {
  unread: { text: '새 우편', cls: 'bg-ui-point text-ui-point-ink' },
  waiting: { text: '받기 전', cls: 'border border-ui-text text-ui-text' },
  claimed: { text: '받음', cls: 'bg-ui-raised-2 text-ui-text-3' },
  read: null,
};

interface RowProps {
  title: string;
  from: string;
  when: string;
  active: boolean;
  state: MailState;
  onSelect: () => void;
}

export function MailRow({ title, from, when, active, state, onSelect }: RowProps) {
  const tag = TAG[state];
  const done = state === 'claimed' || state === 'read';
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active || undefined}
        className={`w-full text-left rounded-[var(--ui-radius)] border px-2.5 py-2 cursor-pointer ${
          active ? 'border-ui-text bg-ui-panel-solid' : done ? 'border-ui-line bg-ui-sunken hover:bg-ui-hover' : 'border-ui-line-strong bg-ui-panel-solid hover:bg-ui-hover'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`flex-1 min-w-0 text-[13px] truncate ${
              state === 'unread' ? 'font-extrabold text-ui-text' : done ? 'font-medium text-ui-text-3' : 'font-bold text-ui-text-2'
            }`}
          >
            {title}
          </span>
          {tag && <span className={`shrink-0 text-[10px] font-bold leading-none rounded-full px-1.5 py-1 ${tag.cls}`}>{tag.text}</span>}
        </div>
        <div className="text-[11px] text-ui-text-3 truncate mt-0.5">
          {from} · {when}
        </div>
      </button>
    </li>
  );
}

interface PaneProps {
  title: string;
  meta: string;
  body: string;
  paper?: string;
  attachments: string[];
  action?: React.ReactNode;
  footer?: React.ReactNode;
}

export function ReadingPane({ title, meta, body, paper, attachments, action, footer }: PaneProps) {
  return (
    <article
      className="flex-1 min-h-0 flex flex-col rounded-[var(--ui-radius)] border border-ui-line-strong p-4 gap-3"
      style={{ background: paper ?? 'var(--ui-panel-solid)' }}
    >
      <header className="pb-2.5 border-b-2 border-double border-ui-line-strong">
        <h3 className="text-[18px] font-extrabold leading-snug text-ui-text break-words">{title}</h3>
        <div className="text-[11px] text-ui-text-3 mt-1">{meta}</div>
      </header>
      <p className="flex-1 min-h-[60px] overflow-y-auto no-scrollbar whitespace-pre-wrap break-words text-[13px] leading-[1.75] text-ui-text pl-3 pr-1">
        {body}
      </p>
      {attachments.length > 0 && (
        <div className="rounded-[var(--ui-radius)] border border-dashed border-ui-line-strong bg-ui-panel-solid/80 px-3 py-2">
          <div className="text-[11px] font-bold text-ui-text-3 mb-1">첨부</div>
          <ul className="flex flex-wrap gap-1.5">
            {attachments.map((a) => (
              <li key={a} className="text-[13px] font-bold text-ui-text bg-ui-raised rounded-[var(--ui-radius)] px-2 py-0.5">
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}
      {action}
      {footer}
    </article>
  );
}
