import React, { useEffect, useState } from 'react';
import type { AvatarAppearance } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import seraStanding from '../assets/npc/sera_standing_temp.webp';

/** 원화 스탠딩이 있는 NPC. 없으면 도트 아바타를 키워 쓴다. */
const NPC_STANDING: Record<string, string> = {
  npc_sera: seraStanding,
};

export interface NpcTalk {
  id: string;
  name: string;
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--ui-scrim)] px-3 pb-[104px]"
    >
      <div className="relative w-full max-w-[720px]">
        {/* 스탠딩: 오른쪽, 창보다 앞(위)에 겹친다 */}
        <div className="pointer-events-none absolute bottom-0 -right-2 z-10 sm:-right-5">
          {NPC_STANDING[talk.id] ? (
            <img
              src={NPC_STANDING[talk.id]}
              alt=""
              draggable={false}
              className="block h-[320px] w-auto max-w-none select-none sm:h-[500px]"
            />
          ) : (
            <div className="origin-bottom scale-[0.8] sm:scale-100">
              <AvatarPreviewCanvas appearance={talk.appearance} scale={4} state="idle" />
            </div>
          )}
        </div>
        {/* 이름표: 대사창 위에 따로 */}
        <div className="relative z-20 -mb-px ml-4 inline-block rounded-t-md border border-b-0 border-ui-line-strong bg-ui-panel-solid px-7 py-2.5 text-[20px] font-bold leading-tight">
          {talk.name}
        </div>
        <section
          className="ui-panel relative min-h-[130px] sm:min-h-[180px] cursor-pointer px-7 pb-3 pt-4 pr-[170px] sm:pr-[310px]"
          onClick={advance}
        >
          <p className="min-h-[3.4em] text-[14px] sm:text-[17px] leading-relaxed">
            {text.slice(0, shown)}
            {!typing && !lastPage && <span aria-hidden className="ml-1 text-ui-text-3">▼</span>}
          </p>
          <div className="mt-3 flex justify-end gap-2 sm:-mr-[96px]" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ui-btn-point ui-btn-square h-8 px-4 text-[13px] sm:h-10 sm:px-6 sm:text-[15px]" onClick={onAction}>
              {talk.actionLabel}
            </button>
            <button type="button" className="ui-btn-sub h-8 px-3 text-[13px] sm:h-10 sm:px-5 sm:text-[15px]" onClick={onClose}>
              닫기
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
