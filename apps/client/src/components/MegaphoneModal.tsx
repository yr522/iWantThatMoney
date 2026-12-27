import React, { useState } from 'react';
import { MEGAPHONE_MAX, cleanMegaphone } from '@moratorium/shared';
import { messageOf } from '../network/api';
import { DraggableModalShell } from './DraggableModalShell';
import { MegaphoneBand } from './MegaphoneBand';

interface Props {
  nickname: string;
  onSend: (text: string) => Promise<unknown>;
  onClose: () => void;
}

/** GMs only: what is written here is shown to everyone on the server. */
export const MegaphoneModal: React.FC<Props> = ({ nickname, onSend, onClose }) => {
  const [draft, setDraft] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const text = cleanMegaphone(draft);

  const send = async () => {
    if (!text || busy) return;
    if (!asking) return setAsking(true);
    setBusy(true);
    setError('');
    try {
      await onSend(text);
      onClose();
    } catch (err) {
      setError(messageOf(err));
      setAsking(false);
      setBusy(false);
    }
  };

  return (
    <DraggableModalShell
      title="서버 확성기" eyebrow="Megaphone" variant="compact" tone="theme"
      onClose={() => { if (!busy) onClose(); }}
      footer={
        <>
          <span role="status" className={`mr-auto text-[12px] ${error ? 'text-ui-danger' : 'text-ui-text-2'}`}>
            {error || (asking ? '접속한 모두에게 보여요. 보낼까요?' : `${draft.length} / ${MEGAPHONE_MAX}`)}
          </span>
          {asking && <button type="button" className="ui-btn-sub px-4 py-2 text-[13px] font-bold" disabled={busy} onClick={() => setAsking(false)}>고치기</button>}
          <button type="button" className="ui-btn-sub px-4 py-2 text-[13px] font-bold" disabled={!text || busy} onClick={() => void send()}>
            {busy ? '보내는 중' : asking ? '모두에게 보내기' : '보내기'}
          </button>
        </>
      }
    >
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <input
          autoFocus
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setAsking(false); }}
          disabled={busy}
          maxLength={MEGAPHONE_MAX}
          placeholder="모두에게 할 말"
          aria-label="확성기 내용"
          className="w-full rounded-[var(--ui-radius)] border border-ui-line bg-ui-panel-solid px-3 py-2 text-[14px] text-ui-text"
        />
        <MegaphoneBand preview call={{ name: nickname, text: draft || '…' }} />
      </form>
    </DraggableModalShell>
  );
};
