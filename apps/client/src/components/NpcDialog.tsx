import { audioManager } from '../game/audioManager';
import React, { useEffect, useState } from 'react';
import type { AvatarAppearance } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { isTypingTarget } from './windowHotkeys';
import { useWindowEntry } from './windowStack';
import seraStanding from '../assets/npc/sera_standing_temp.webp';
import pokoStanding from '../assets/npc/poko_standing_temp.webp';

interface StandingArt {
  src: string;
  /** 좌우를 뒤집어 보여 준다(원화 파일은 그대로 두고 화면에서만 뒤집는다). */
  flip?: boolean;
}

/** 원화 스탠딩이 있는 NPC. 없으면 도트 아바타를 키워 쓴다. */
const NPC_STANDING: Record<string, StandingArt> = {
  npc_sera: { src: seraStanding },
  npc_poko: { src: pokoStanding },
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
  const win = useWindowEntry(undefined, onClose);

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

  useEffect(()=>{
    if (shown>0 && typing && shown%3===1 && text[shown-1]?.trim()) audioManager.play('talk');
  },[shown,typing,text]);

  const advance = () => {
    if (typing) setShown(text.length);
    else if (!lastPage) setPage((p) => p + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Only while this is the topmost window, and never while the player types into another window.
      if (!win.isTop || e.defaultPrevented || isTypingTarget(e.target) || isTypingTarget(document.activeElement)) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div role="dialog" aria-label={`${talk.name}와의 대화`} className="pointer-events-none fixed inset-0" style={{ zIndex: win.zIndex }}>
      {/* 대사창은 게임 화면(레터박스 안쪽) 기준으로 놓는다. 대사창 밖을 눌러도 닫히지 않고 다른 창으로 지나간다 */}
      <div
        className="absolute flex items-end justify-center px-3 pb-[104px] sm:pb-[48px]"
        style={{ left: 'var(--gx)', top: 'var(--gy)', width: 'var(--gw)', height: 'var(--gh)' }}
      >
        <div className="relative w-full max-w-[720px]">
          {/* 스탠딩: 오른쪽, 대사창 뒤에 놓는다. 창이 살짝 비쳐서 그림이 창 위로 솟아 보인다 */}
          <div className="pointer-events-none absolute bottom-0 -right-2 z-0 sm:-right-5">
            {art ? (
              <img
                src={art.src}
                alt=""
                draggable={false}
                className={`block h-[256px] w-auto max-w-none select-none sm:h-[400px] ${art.flip ? '-scale-x-100' : ''}`}
              />
            ) : (
              <div className="origin-bottom scale-[0.8] sm:scale-100">
                <AvatarPreviewCanvas appearance={talk.appearance} scale={4} state="idle" />
              </div>
            )}
          </div>
          <section
            className="ui-panel pointer-events-auto relative z-10 flex cursor-pointer flex-col px-7 pb-3 pt-[60px] sm:pt-[68px]"
            onPointerDownCapture={win.focus}
            style={{
              // 살짝 비치는 창. 뒤의 스탠딩이 번지지 않게 흐림 효과는 끈다.
              background: 'color-mix(in srgb, var(--ui-panel-solid) 84%, transparent)',
              WebkitBackdropFilter: 'none',
              backdropFilter: 'none',
            }}
            onClick={advance}
          >
            {/* 이름표: 대사창 안 왼쪽 위. 모양(탭 상자)은 그대로 둔다 */}
            <div className="absolute left-4 top-3 inline-block rounded-md border border-ui-line-strong bg-ui-panel-solid px-5 py-1.5 text-[16px] font-bold leading-tight sm:px-7 sm:py-2.5 sm:text-[20px]">
              {talk.name}
            </div>
            {/* 전체 대사로 높이를 미리 잡아 두고 글자만 한 자씩 보이게 한다(타이핑 중 창이 커졌다 줄지 않게) */}
            <p className="relative text-[14px] leading-relaxed sm:text-[17px]">
              <span aria-hidden className="invisible">{text}</span>
              <span className="absolute inset-0">
                {text.slice(0, shown)}
                {!typing && !lastPage && <span aria-hidden className="ml-1 text-ui-text-3">▼</span>}
              </span>
            </p>
            <div className="mt-3 flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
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
    </div>
  );
};
