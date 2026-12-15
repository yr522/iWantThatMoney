import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** A code the player has to keep. Shown only right after it was issued; the server stores just a hash. */
export function RecoveryCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard?.writeText(code).then(
      () => setCopied(true),
      () => {},
    );
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C9BFAC] bg-[#F4F1EA] px-4 py-3">
      <code className="min-w-0 break-words select-all text-[15px] font-extrabold tracking-wide text-[#1E1E1E]">{code}</code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 px-3 py-2 rounded-[10px] border border-[#C9BFAC] bg-white text-[13px] font-bold text-[#1E1E1E] flex items-center gap-1.5 cursor-pointer"
      >
        {copied ? <Check className="w-4 h-4 text-[#2F7D5B]" /> : <Copy className="w-4 h-4" />}
        {copied ? '복사됨' : '복사'}
      </button>
    </div>
  );
}
