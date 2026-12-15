import React, { useEffect, useState } from 'react';
import type { AvatarAppearance } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

export interface NpcTalk {
  id: string;
  name: string;
  title: string;
  lines: string[];
  appearance: AvatarAppearance;
  /** 이 NPC가 여는 기능 이름 (버튼 글자). */
  actionLabel: string;
}

interface Props {
  talk: NpcTalk;
  onAction: () => void;
  onClose: () => void;
}

const TYPE_MS = 28;

/** 광장 NPC 대화창. 아래쪽 가운데에 창을 두고, 스탠딩은 오른쪽에서 창 위로 살짝 겹쳐 나온다(채팅창이 왼쪽이라 안 가리게). */
export const NpcDialog: React.FC<Props> = ({ talk, onAction, onClose }) => {
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const text = talk.lines[page] ?? '';
  const typing = shown < text.length;
  const lastPage = page >= talk.lines.length - 1;

  useEffect(() => {
    setShown(0);
    const timer = window.setInterval(() => {
      setShown((n) => {
        if (n >= text.length) {
          window.clearInterval(timer);
          return n;
        }
        return n + 1;
      });
    }, TYPE_MS);
    return () => window.clearInterval(timer);
  }, [text]);

  const advance = () => {
    if (typing) setShown(text.length);
    else if (!lastPage) setPage((p) => p + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      role="dialog"
      aria-label={`${talk.name}와의 대화`}
      className="pointer-events-none fixed inset-x-0 bottom-[104px] z-40 flex justify-center px-3"
    >
      <div className="relative w-full max-w-[640px]">
        {/* 스탠딩: 오른쪽, 창보다 앞(위)에 겹친다 */}
        <div className="pointer-events-none absolute bottom-0 right-2 z-10 sm:right-4">
          <div className="origin-bottom scale-[0.8] sm:scale-100">
            <AvatarPreviewCanvas appearance={talk.appearance} scale={4} state="idle" />
          </div>
        </div>
        <section
          className="ui-panel pointer-events-auto relative min-h-[132px] cursor-pointer px-4 pb-3 pt-3 pr-[130px] sm:pr-[190px]"
          onClick={advance}
        >
          <div className="mb-1 flex items-baseline gap-2">
            <span className="rounded-sm border border-ui-line-strong bg-ui-raised px-2 py-0.5 text-[13px] font-bold">{talk.name}</span>
            <span className="text-[11px] text-ui-text-3">{talk.title}</span>
          </div>
          <p className="min-h-[3.2em] text-[14px] leading-relaxed">
            {text.slice(0, shown)}
            {!typing && !lastPage && <span aria-hidden className="ml-1 text-ui-text-3">▼</span>}
          </p>
          <div className="mt-2 flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {(
              <button type="button" className="ui-btn-point ui-btn-square h-8 px-4 text-[13px]" onClick={onAction}>
                {talk.actionLabel}
              </button>
            )}
            <button type="button" className="ui-btn-sub h-8 px-3 text-[13px]" onClick={onClose}>
              닫기
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
