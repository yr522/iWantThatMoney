import React from 'react';

/** Shared pieces for the post office: one list on the left, one reading pane on the right. */

export const pointButton =
  'w-full rounded-[var(--ui-radius)] bg-ui-point text-ui-point-ink font-bold py-2.5 text-[13px] hover:bg-ui-point-hover cursor-pointer disabled:bg-ui-raised-2 disabled:text-ui-text-3 disabled:cursor-default';

export function MailSplit({ list, pane }: { list: React.ReactNode; pane: React.ReactNode }) {
  return (
    <div className="flex gap-3 h-full min-h-0 max-sm:flex-col">
      <ul className="w-[36%] max-sm:w-full max-sm:max-h-[150px] shrink-0 space-y-1.5 overflow-y-auto no-scrollbar">{list}</ul>
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">{pane}</div>
    </div>
  );
}

interface RowProps {
  title: string;
  from: string;
  when: string;
  active: boolean;
  /** Something is still waiting to be taken. */
  pending: boolean;
  onSelect: () => void;
}

export function MailRow({ title, from, when, active, pending, onSelect }: RowProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={active || undefined}
        className={`w-full text-left rounded-[var(--ui-radius)] border px-2.5 py-2 cursor-pointer ${
          active ? 'border-ui-text bg-ui-panel-solid' : 'border-ui-line bg-ui-raised hover:bg-ui-hover'
        }`}
      >
        <div className="flex items-center gap-1.5">
          {pending && <span aria-label="받을 것 있음" className="w-1.5 h-1.5 rounded-full bg-ui-point shrink-0" />}
          <span className={`text-[13px] truncate ${pending ? 'font-extrabold text-ui-text' : 'font-semibold text-ui-text-2'}`}>{title}</span>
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
      className="flex-1 min-h-0 flex flex-col rounded-[var(--ui-radius)] border border-ui-line p-4 gap-3"
      style={{ background: paper ?? 'var(--ui-panel-solid)' }}
    >
      <header>
        <h3 className="text-[18px] font-extrabold leading-snug text-ui-text break-words">{title}</h3>
        <div className="text-[11px] text-ui-text-3 mt-1">{meta}</div>
      </header>
      <p className="flex-1 min-h-[60px] overflow-y-auto no-scrollbar whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ui-text">
        {body}
      </p>
      {attachments.length > 0 && (
        <div className="rounded-[var(--ui-radius)] border border-dashed border-ui-line-strong bg-ui-panel-solid/70 px-3 py-2">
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
