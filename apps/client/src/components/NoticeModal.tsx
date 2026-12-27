import React, { useState } from 'react';
import { DraggableModalShell } from './DraggableModalShell';

type Tab = 'notice' | 'update';

const TABS: ReadonlyArray<{ id: Tab; label: string; empty: string }> = [
  { id: 'notice', label: '공지사항', empty: '아직 올라온 공지가 없어요.' },
  { id: 'update', label: '업데이트 노트', empty: '아직 올라온 업데이트 노트가 없어요.' },
];

/** Opened by the bell of the plaza dial. Where its posts come from: docs/36-gm-account-plan.md. */
export const NoticeModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<Tab>('notice');
  const shown = TABS.find((t) => t.id === tab)!;
  return (
    <DraggableModalShell title="공지사항" eyebrow="Notice" variant="post" tone="theme" onClose={onClose}>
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
              onClick={() => setTab(t.id)}
              className={`flex-1 -mb-px py-2 font-bold border-b-2 cursor-pointer ${
                t.id === tab ? 'border-ui-text text-ui-text' : 'border-transparent text-ui-text-3 hover:text-ui-text-2'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div id="notice-panel" role="tabpanel" aria-labelledby={`notice-tab-${tab}`} className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
          <p className="h-full flex items-center justify-center font-bold text-ui-text-2">{shown.empty}</p>
        </div>
      </div>
    </DraggableModalShell>
  );
};
