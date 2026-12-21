import React, { useEffect, useState } from 'react';
import type { AvatarAppearance } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import seraStanding from '../assets/npc/sera_standing_temp.webp';
import pokoStanding from '../assets/npc/poko_standing_temp.webp';

interface StandingArt {
  src: string;
  /** 가로/세로 비율. 원화를 바꾸면 같이 고친다(대사 영역 여백 계산에 쓴다). */
  ratio: number;
  /** 데스크톱에서 버튼을 오른쪽으로 더 밀 폭(px). 스탠딩 왼쪽이 비어 있는 원화만 쓴다. */
  buttonShift: number;
}

/** 원화 스탠딩이 있는 NPC. 없으면 도트 아바타를 키워 쓴다. */
const NPC_STANDING: Record<string, StandingArt> = {
  npc_sera: { src: seraStanding, ratio: 950 / 1399, buttonShift: 96 },
  npc_poko: { src: pokoStanding, ratio: 747 / 886, buttonShift: 0 },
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
  const art = NPC_STANDING[talk.id];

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
      <div
        className="relative w-full max-w-[720px] [--sh:min(320px,calc(190px/var(--r)))] sm:[--sh:500px]"
        style={{ '--r': art?.ratio ?? 0.5, '--bs': `${art?.buttonShift ?? 0}px` } as React.CSSProperties}
      >
        {/* 스탠딩: 오른쪽, 창보다 앞(위)에 겹친다 */}
        <div className="pointer-events-none absolute bottom-0 -right-2 z-10 sm:-right-5">
          {art ? (
            <img
              src={art.src}
              alt=""
              draggable={false}
              className="block h-[var(--sh)] w-auto max-w-none select-none"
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
          className={`ui-panel relative min-h-[130px] sm:min-h-[180px] cursor-pointer px-7 pb-3 pt-4 ${
            art ? 'pr-[calc(var(--sh)*var(--r)_-_30px)]' : 'pr-[170px] sm:pr-[310px]'
          }`}
          onClick={advance}
        >
          <p className="min-h-[3.4em] text-[14px] sm:text-[17px] leading-relaxed">
            {text.slice(0, shown)}
            {!typing && !lastPage && <span aria-hidden className="ml-1 text-ui-text-3">▼</span>}
          </p>
          <div className="mt-3 flex justify-end gap-2 sm:-mr-[var(--bs)]" onClick={(e) => e.stopPropagation()}>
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
