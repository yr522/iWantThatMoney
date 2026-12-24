import { useState, type FormEvent } from 'react';

interface Props {
  nickname: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (typedNickname: string) => void;
}

const same = (a: string, b: string) => a.normalize('NFC').trim() === b.normalize('NFC');

/** Deleting cannot be undone, so the player types the name first. */
export function DeleteCharacter({ nickname, busy, onCancel, onConfirm }: Props) {
  const [typed, setTyped] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy && same(typed, nickname)) onConfirm(typed);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        <h2 className="text-[18px] font-extrabold text-[var(--ui-text)]">캐릭터를 삭제할까요?</h2>
        <p className="break-keep text-[13px] leading-relaxed text-[var(--ui-text-2)]">
          레벨, 장비, 골드, 농장 부지, 빌린 여관 방, 아직 받지 않은 편지가 모두 사라지고 되돌릴 수 없어요. 계정은 그대로라서 바로 새 캐릭터를 만들 수 있어요. 삭제는 한 시간에 한 번만 할 수 있어요.
        </p>
      </div>
      <label className="block text-[13px] font-bold text-[var(--ui-text-2)]">
        확인을 위해 ‘{nickname}’ 입력
        <input
          autoFocus
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={busy}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          // 16px keeps iOS from zooming into the field
          className="mt-1.5 block w-full rounded-[var(--ui-radius)] border border-[var(--ui-line-strong)] bg-[var(--ui-raised)] px-3 py-2.5 text-[16px] font-semibold text-[var(--ui-text)]"
        />
      </label>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={onCancel} className="fantasy-btn-navy flex-1 py-3 text-[14px] cursor-pointer disabled:opacity-50">취소</button>
        <button disabled={busy || !same(typed, nickname)} className="fantasy-btn-gold flex-1 py-3 text-[14px] cursor-pointer disabled:opacity-50 disabled:cursor-default">
          {busy ? '삭제하는 중…' : '삭제하기'}
        </button>
      </div>
    </form>
  );
}
