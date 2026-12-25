import { useEffect, useState } from 'react';
import type { RequestError } from '../network/api';
import type { SaveStatus } from '../network/saveQueue';

interface Props {
  save: SaveStatus;
  error?: RequestError;
  plazaLost: boolean;
}

const STOPPED: Record<string, { title: string; text: string; button: string }> = {
  replaced: {
    title: '다른 곳에서 플레이하고 있어요',
    text: '같은 캐릭터는 한 곳에서만 플레이할 수 있어서 이 화면은 멈췄어요.',
    button: '여기서 이어하기',
  },
  signed_out: {
    title: '로그인이 끝났어요',
    text: '복구 코드로 다시 들어오면 이어서 할 수 있어요.',
    button: '다시 로그인',
  },
  no_character: {
    title: '삭제된 캐릭터예요',
    text: '다른 화면에서 이 캐릭터를 삭제했어요. 계정은 그대로라서 새 캐릭터를 만들 수 있어요.',
    button: '처음 화면으로',
  },
  class_reselect: {
    title: '직업을 먼저 골라 주세요',
    text: '직업 개편으로 직업을 한 번 무료로 다시 고를 수 있어요. 고르기 전에는 광장에 들어갈 수 없어요.',
    button: '직업 고르러 가기',
  },
};
const OUTDATED = {
  title: '서버에 더 최근 기록이 있어요',
  text: '기록이 뒤섞이지 않도록 이 화면의 저장을 멈췄어요.',
  button: '최근 기록 불러오기',
};

/** Tells the player when progress is not stored yet, and blocks the game when this tab may not save any more. */
export function OnlineStatus({ save, error, plazaLost }: Props) {
  // Entering the plaza takes a moment; only a lasting gap is worth mentioning.
  const [plazaNotice, setPlazaNotice] = useState(false);
  useEffect(() => {
    if (!plazaLost) return;
    const timer = window.setTimeout(() => setPlazaNotice(true), 4000);
    return () => {
      window.clearTimeout(timer);
      setPlazaNotice(false);
    };
  }, [plazaLost]);

  if (save === 'stopped') {
    const { title, text, button } = STOPPED[error?.code ?? ''] ?? OUTDATED;
    return (
      <div role="alertdialog" aria-modal="true" aria-labelledby="online-stopped" className="fixed inset-0 z-[100] bg-[#121420]/75 flex items-center justify-center p-4">
        <div className="fantasy-panel w-full max-w-sm p-6 space-y-4 text-center">
          <h2 id="online-stopped" className="text-[18px] font-extrabold text-[#1E1E1E]">{title}</h2>
          <p className="text-[14px] leading-relaxed text-[#4A453D]">{text}</p>
          <button autoFocus onClick={() => location.reload()} className="fantasy-btn-gold w-full py-3 text-[14px] cursor-pointer">{button}</button>
        </div>
      </div>
    );
  }

  const text =
    save === 'waiting' ? '저장 대기 중 · 서버에 다시 연결하고 있어요'
    : save === 'rejected' ? '방금 변경을 저장하지 못했어요 · 계속되면 운영자에게 알려 주세요'
    : plazaNotice ? '광장에 다시 연결하고 있어요'
    : '';
  return (
    <div role="status" className="fixed inset-x-0 top-[calc(12px+var(--safe-t))] z-[90] flex justify-center px-4 pointer-events-none">
      {text && (
        <span className="rounded-full border border-[var(--glass-line)] bg-[var(--glass-bg-strong)] px-4 py-2 text-[13px] font-bold text-[#FFF4DC]">{text}</span>
      )}
    </div>
  );
}
