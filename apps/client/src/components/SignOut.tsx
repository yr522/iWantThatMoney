import { useState } from 'react';

/** Asks first: without the recovery code there is no way back in. */
export function SignOut({ disabled, onConfirm }: { disabled?: boolean; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return <button type="button" disabled={disabled} onClick={() => setAsking(true)} className="block mx-auto py-1 text-[13px] font-semibold text-[#4A453D] underline cursor-pointer">로그아웃</button>;
  }
  return (
    <div className="space-y-2 text-center">
      <p className="text-[13px] leading-relaxed text-[#4A453D]">복구 코드가 없으면 다시 들어올 수 없어요. 로그아웃할까요?</p>
      <div className="flex justify-center gap-5 text-[13px] font-bold">
        <button type="button" onClick={() => setAsking(false)} className="py-1 text-[#1E1E1E] cursor-pointer">취소</button>
        <button type="button" disabled={disabled} onClick={onConfirm} className="py-1 text-[#B5483F] cursor-pointer">로그아웃</button>
      </div>
    </div>
  );
}
