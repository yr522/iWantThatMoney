import React, { useEffect, useState } from 'react';
import { ChevronDown, Pin } from 'lucide-react';
import { NOTICE_BODY_MAX, NOTICE_TITLE_MAX, cleanNoticeBody, cleanNoticeTitle, type Notice } from '@moratorium/shared';
import { UPDATE_NOTES } from '../config/updateNotes';
import { messageOf } from '../network/api';
import type { NoticeText, OnlineSession } from '../network/online';
import { DraggableModalShell } from './DraggableModalShell';

type Tab = 'notice' | 'update';
const TABS: ReadonlyArray<{ id: Tab; label: string }> = [{ id: 'notice', label: '공지사항' }, { id: 'update', label: '업데이트 노트' }];

interface Props {
  /** null while they are being read for the first time. */
  notices: Notice[] | null;
  failed: boolean;
  refresh: () => Promise<void>;
  markRead: () => void;
  /** Missing in the public demo, which has no server and so no notices. */
  session?: OnlineSession;
  onClose: () => void;
}

const button = 'ui-btn-sub px-3 py-1.5 text-[12px] font-bold';
const field = 'w-full rounded-[var(--ui-radius)] border border-ui-line bg-ui-panel-solid px-3 py-2 text-ui-text';
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

/** Opened by the bell of the plaza dial (docs/36-gm-account-plan.md). A GM also writes here. */
export const NoticeModal: React.FC<Props> = ({ notices, failed, refresh, markRead, session, onClose }) => {
  const [tab, setTab] = useState<Tab>(session ? 'notice' : 'update');
  const [openNo, setOpenNo] = useState<number | null>(null);
  /** What is being written, and for which notice (null: a new one). Kept here, so looking at the other tab loses nothing. */
  const [editing, setEditing] = useState<{ target: Notice | null; text: NoticeText } | null>(null);
  /** The version the GM was asked about: one changed meanwhile has to be looked at and asked about again. */
  const [removing, setRemoving] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const gm = Boolean(session?.gm);

  useEffect(() => {
    if (tab === 'notice' && !editing) markRead();
  }, [tab, editing, markRead]);
  useEffect(() => void refresh(), [refresh]);

  /** Runs a change, then reads the list again whatever came of it. */
  const change = async (work: () => Promise<unknown>, done: string) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await work();
      setEditing(null);
      setMessage(done);
    } catch (err) {
      setMessage(messageOf(err));
    }
    setRemoving(null);
    await refresh();
    setBusy(false);
  };

  const list = notices && (
    notices.length === 0 ? <Empty text="아직 올라온 공지가 없어요." /> : (
      <ul className="space-y-2">
        {notices.map((n) => {
          const open = openNo === n.no;
          return (
            <li key={n.no} className="rounded-[var(--ui-radius)] border border-ui-line">
              <button type="button" aria-expanded={open} onClick={() => { setOpenNo(open ? null : n.no); setRemoving(null); }} className="w-full flex items-center gap-2 px-3 py-2.5 text-left cursor-pointer">
                {n.pinned && <Pin className="w-3.5 h-3.5 shrink-0 text-ui-point" aria-label="고정" />}
                <span className="flex-1 min-w-0 font-bold [overflow-wrap:anywhere]">{n.title}</span>
                <span className="shrink-0 text-[12px] text-ui-text-3 tabular-nums">{dayOf(n.createdAt)}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 text-ui-text-3 ${open ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              {open && (
                <div className="border-t border-ui-line px-3 py-3 space-y-3">
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere] leading-relaxed select-text">{n.body}</p>
                  {n.updatedAt && <p className="text-[12px] text-ui-text-3">{dayOf(n.updatedAt)}에 고침</p>}
                  {gm && session && (
                    <div className="flex items-center justify-end gap-2">
                      {removing?.no === n.no && removing.version === n.version ? (
                        <>
                          <span className="mr-auto text-[12px] text-ui-danger">내리면 되돌릴 수 없어요.</span>
                          <button type="button" className={button} disabled={busy} onClick={() => setRemoving(null)}>그만두기</button>
                          <button type="button" className={button} disabled={busy} onClick={() => void change(() => session.removeNotice(removing), '공지를 내렸어요.')}>정말 내리기</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className={button} disabled={busy} onClick={() => { setMessage(''); setEditing({ target: n, text: n }); }}>고치기</button>
                          <button type="button" className={button} disabled={busy} onClick={() => setRemoving(n)}>내리기</button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    )
  );

  return (
    <DraggableModalShell title="공지사항" eyebrow="Notice" variant="post" tone="theme" onClose={() => { if (!busy) onClose(); }}>
      <div className="h-full flex flex-col gap-3 text-[13px] text-ui-text">
        <div role="tablist" aria-label="공지 종류" className="flex shrink-0 border-b border-ui-line">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`notice-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={t.id === tab}
              aria-controls="notice-panel"
              disabled={busy}
              onClick={() => { setTab(t.id); setMessage(''); }}
              className={`flex-1 -mb-px py-2 font-bold border-b-2 cursor-pointer ${
                t.id === tab ? 'border-ui-text text-ui-text' : 'border-transparent text-ui-text-3 hover:text-ui-text-2'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {failed && notices && tab === 'notice' && !editing && (
          <p role="status" className="shrink-0 flex items-center gap-2 text-ui-danger">
            <span className="mr-auto">새로 읽지 못해서 예전 목록일 수 있어요.</span>
            <button type="button" className={button} onClick={() => void refresh()}>다시 불러오기</button>
          </p>
        )}
        {message && <p role="status" className="shrink-0 font-bold">{message}</p>}
        <div id="notice-panel" role="tabpanel" aria-labelledby={`notice-tab-${tab}`} className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
          {tab === 'update' ? (
            <div className="space-y-5">
              {UPDATE_NOTES.map((u) => (
                <section key={u.date + u.title}>
                  <h3 className="text-[15px] font-extrabold">{u.title}</h3>
                  <p className="text-[12px] text-ui-text-3">{dayOf(`${u.date}T00:00:00`)}</p>
                  <ul className="mt-2 pl-4 list-disc space-y-1 leading-relaxed">{u.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </section>
              ))}
            </div>
          ) : editing && session ? (
            <NoticeForm
              text={editing.text}
              isNew={!editing.target}
              onChange={(text) => setEditing({ ...editing, text })}
              busy={busy}
              onCancel={() => setEditing(null)}
              onSubmit={() => void change(
                () => (editing.target ? session.updateNotice(editing.target, editing.text) : session.createNotice(editing.text)),
                !editing.target ? '공지를 올렸어요.' : '공지를 고쳤어요.',
              )}
            />
          ) : !session ? <Empty text="공지사항은 서버에 접속하면 볼 수 있어요." />
            : list ?? (failed ? <Empty text="공지를 불러오지 못했어요."><button type="button" className={button} onClick={() => void refresh()}>다시 불러오기</button></Empty> : <Empty text="공지를 불러오는 중이에요." />)}
        </div>
        {gm && tab === 'notice' && !editing && (
          <button type="button" className={`${button} shrink-0 self-end`} disabled={busy} onClick={() => { setMessage(''); setEditing({ target: null, text: { title: '', body: '', pinned: false } }); }}>새 공지</button>
        )}
      </div>
    </DraggableModalShell>
  );
};

const Empty: React.FC<{ text: string; children?: React.ReactNode }> = ({ text, children }) => (
  <div className="h-full flex flex-col items-center justify-center gap-3 font-bold text-ui-text-2"><p>{text}</p>{children}</div>
);

const NoticeForm: React.FC<{
  text: NoticeText; isNew: boolean; busy: boolean; onChange: (text: NoticeText) => void; onCancel: () => void; onSubmit: () => void;
}> = ({ text, isNew, busy, onChange, onCancel, onSubmit }) => {
  const { title, body, pinned } = text;
  const ready = cleanNoticeTitle(title) && cleanNoticeBody(body);
  return (
    <form className="h-full flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (ready) onSubmit(); }}>
      <input autoFocus className={field} value={title} onChange={(e) => onChange({ ...text, title: e.target.value })} maxLength={NOTICE_TITLE_MAX} disabled={busy} placeholder="제목" aria-label="공지 제목" />
      <textarea className={`${field} flex-1 min-h-[160px] resize-none leading-relaxed`} value={body} onChange={(e) => onChange({ ...text, body: e.target.value })} maxLength={NOTICE_BODY_MAX} disabled={busy} placeholder="내용" aria-label="공지 내용" />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={pinned} onChange={(e) => onChange({ ...text, pinned: e.target.checked })} disabled={busy} /> 맨 위에 고정</label>
        <span className="mr-auto text-[12px] text-ui-text-3 tabular-nums">{body.length.toLocaleString()} / {NOTICE_BODY_MAX.toLocaleString()}</span>
        <button type="button" className={button} disabled={busy} onClick={onCancel}>그만두기</button>
        <button type="submit" className={button} disabled={busy || !ready}>{busy ? '저장하는 중' : isNew ? '올리기' : '고치기'}</button>
      </div>
    </form>
  );
};
