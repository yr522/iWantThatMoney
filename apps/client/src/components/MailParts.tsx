import React, { useCallback, useState } from 'react';
import { Trash2 } from 'lucide-react';
import postmark from '../assets/mail/postmark.webp';

/** Shared pieces for the post office: one list on the left, one reading pane on the right. */

export const pointButton =
  'w-full rounded-[var(--ui-radius)] bg-ui-point text-ui-point-ink font-bold py-2.5 text-[13px] hover:bg-ui-point-hover cursor-pointer disabled:bg-ui-raised-2 disabled:text-ui-text-3 disabled:cursor-default';

/** Background of system reward mail: a cool ledger blue-grey, so it never looks like a letter on plain paper. */
export const REWARD_PAPER = 'color-mix(in srgb, var(--theme-main) 82%, #5B6B86)';

/**
 * A set of ids remembered on this device (which mail was opened, which reward mail was cleared).
 * Losing it only makes old mail look new again; the server is not involved.
 */
export function useDeviceSet(key: string) {
  const [set, setSet] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]);
    } catch {
      return new Set();
    }
  });
  const add = useCallback(
    (id: string) =>
      setSet((prev) => {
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
  return { set, add };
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

/**
 * The row's colour alone says where the mail stands (no tag text):
 * unread = bright paper, bold title · waiting = red tint (something left to take)
 * · read = plain · taken = dimmed.
 */
const ROW: Record<MailState, { box: string; title: string; sub: string }> = {
  unread: { box: 'bg-ui-panel-solid border-ui-line-strong hover:bg-ui-raised', title: 'font-extrabold text-ui-text', sub: 'text-ui-text-2' },
  waiting: { box: 'bg-ui-point-soft border-ui-point/40 hover:bg-ui-point-soft', title: 'font-bold text-ui-text', sub: 'text-ui-text-2' },
  read: { box: 'bg-ui-raised border-ui-line hover:bg-ui-raised-2', title: 'font-medium text-ui-text-2', sub: 'text-ui-text-3' },
  claimed: { box: 'bg-ui-sunken border-ui-line hover:bg-ui-raised-2', title: 'font-medium text-ui-text-3', sub: 'text-ui-text-3' },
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
  const r = ROW[state];
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active || undefined}
        className={`w-full text-left rounded-[var(--ui-radius)] border px-2.5 py-2 cursor-pointer ${r.box} ${active ? '!border-ui-text ring-1 ring-ui-text' : ''}`}
      >
        <div className={`text-[13px] truncate ${r.title}`}>{title}</div>
        <div className={`text-[11px] truncate mt-0.5 ${r.sub}`}>
          {from} · {when}
        </div>
      </button>
    </li>
  );
}

/** Trash icon in a darker box. Asks once more before deleting; disabled while something is still untaken. */
export function TrashButton({ disabled, hint, onDelete }: { disabled?: boolean; hint?: string; onDelete: () => void }) {
  const [ask, setAsk] = useState(false);
  if (ask)
    return (
      <div className="flex items-center gap-1.5 text-[11px]">
        <span className="text-ui-text-2">지울까요?</span>
        <button type="button" onClick={() => setAsk(false)} className="px-2 py-1 rounded-[var(--ui-radius)] text-ui-text-2 hover:bg-ui-hover cursor-pointer">
          취소
        </button>
        <button type="button" onClick={onDelete} className="px-2 py-1 rounded-[var(--ui-radius)] bg-ui-danger text-ui-point-ink font-bold cursor-pointer">
          삭제
        </button>
      </div>
    );
  return (
    <button
      type="button"
      aria-label="편지 삭제"
      title={disabled ? hint : '편지 삭제'}
      disabled={disabled}
      onClick={() => setAsk(true)}
      className="p-1.5 rounded-[var(--ui-radius)] bg-ui-raised-2 border border-ui-line-strong text-ui-text-2 hover:bg-ui-line hover:text-ui-text cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <Trash2 className="w-3 h-3" />
    </button>
  );
}

interface PaneProps {
  title: string;
  /** Label/value pairs under the title, one per line. Values start at the same spot on every line. */
  meta: [string, string][];
  body: string;
  paper?: string;
  /** Faint post-office postmark behind the text (plain letter paper only). */
  stamp?: boolean;
  attachments: string[];
  /** Whether the attachments were taken: written next to the 첨부 label and struck through. */
  claimed?: boolean;
  action?: React.ReactNode;
  /** Top-right corner, away from the receive button so delete is not hit by mistake. */
  corner?: React.ReactNode;
}

export function ReadingPane({ title, meta, body, paper, stamp, attachments, claimed, action, corner }: PaneProps) {
  return (
    <article
      className="relative isolate overflow-hidden flex-1 min-h-0 flex flex-col rounded-[var(--ui-radius)] border border-ui-line-strong p-4 gap-3"
      style={{ background: paper ?? 'var(--ui-panel-solid)' }}
    >
      {stamp && (
        <img src={postmark} alt="" aria-hidden draggable={false} className="pointer-events-none select-none absolute -z-10 -right-16 bottom-16 w-[300px] -rotate-[22deg] opacity-[0.26]" />
      )}
      <header className="pb-2.5 border-b-2 border-double border-ui-line-strong">
        {corner && <div className="flex justify-end mb-1.5">{corner}</div>}
        <h3 className="text-[18px] font-extrabold leading-snug text-ui-text break-words text-center">{title}</h3>
        <dl className="mt-1.5 grid grid-cols-[auto_auto_1fr] gap-x-1.5 gap-y-0.5 text-[11px] text-ui-text-2">
          {meta.map(([k, v]) => (
            <React.Fragment key={k}>
              <dt>{k}</dt>
              <dd aria-hidden>:</dd>
              <dd className="truncate text-ui-text">{v}</dd>
            </React.Fragment>
          ))}
        </dl>
      </header>
      <p className="flex-1 min-h-[60px] overflow-y-auto ui-scroll whitespace-pre-wrap break-words text-[13px] leading-[1.75] text-ui-text pl-3 pr-2">
        {body}
      </p>
      {attachments.length > 0 && (
        <div className="rounded-[var(--ui-radius)] border border-dashed border-ui-line-strong bg-ui-panel-solid/80 px-3 py-2">
          <div className="flex justify-between text-[11px] font-bold mb-1">
            <span className="text-ui-text-3">첨부</span>
            <span className={claimed ? 'text-ui-text-3' : 'text-ui-point'}>{claimed ? '수령' : '미수령'}</span>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {attachments.map((a) => (
              <li key={a} className={`text-[13px] font-bold bg-ui-raised rounded-[var(--ui-radius)] px-2 py-0.5 ${claimed ? 'text-ui-text-3 line-through' : 'text-ui-text'}`}>
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}
      {action}
    </article>
  );
}
