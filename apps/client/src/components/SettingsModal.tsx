import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  bgmOn: boolean;
  sfxOn: boolean;
  recoveryCode?: string;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onRestoreCode: (code: string) => Promise<{ ok: boolean; msg: string }>;
  onClose: () => void;
}

const Toggle: React.FC<{ on: boolean; onClick: () => void }> = ({ on, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`w-11 h-[26px] rounded-full relative transition cursor-pointer ${on ? 'bg-[#E5A032]' : 'bg-[#D9C5A0]'}`}
  >
    <span className={`absolute top-[3px] w-5 h-5 rounded-full bg-white transition-all ${on ? 'left-[21px]' : 'left-[3px]'}`} />
  </button>
);

export const SettingsModal: React.FC<Props> = ({ bgmOn, sfxOn, recoveryCode, onToggleBgm, onToggleSfx, onRestoreCode, onClose }) => {
  const [quality, setQuality] = useState<'low' | 'mid' | 'high'>('mid');
  const [restoreInput, setRestoreInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);

  const handleCopyCode = () => {
    if (!recoveryCode) return;
    navigator.clipboard?.writeText(recoveryCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreInput.trim()) return;
    const res = await onRestoreCode(restoreInput.trim());
    setFeedback({ text: res.msg, good: res.ok });
    if (res.ok) setRestoreInput('');
  };

  return (
    <DraggableModalShell
      eyebrow="Settings"
      title="설정"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              if (!sfxOn) onToggleSfx();
              setQuality('mid');
            }}
            className="px-4 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
          >
            기본값
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
          >
            확인
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="bg-white border border-[#EADFC8] rounded-xl px-4">
          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>배경음악 (BGM)</span>
            <Toggle on={bgmOn} onClick={onToggleBgm} />
          </div>
          <div className="flex items-center justify-between py-3.5 border-b border-[#EADFC8] text-[14px] font-bold">
            <span>효과음</span>
            <Toggle on={sfxOn} onClick={onToggleSfx} />
          </div>
          <div className="flex items-center justify-between py-3.5 text-[14px] font-bold">
            <span>그래픽 품질</span>
            <div className="inline-flex bg-[#EFE8DA] rounded-[10px] p-[3px] gap-0.5">
              {(
                [
                  { id: 'low', label: '낮음' },
                  { id: 'mid', label: '보통' },
                  { id: 'high', label: '높음' },
                ] as const
              ).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQuality(q.id)}
                  className={`px-3 py-1 rounded-lg text-[12px] cursor-pointer ${
                    quality === q.id
                      ? 'bg-white text-[#1A2238] font-extrabold border border-[#EADFC8]'
                      : 'text-[#4A5170] font-semibold'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Account recovery code */}
        <div className="bg-white border border-[#EADFC8] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold text-[#4A5170]">내 계정 복구 코드</div>
              <div className="text-[16px] font-extrabold tracking-wider mt-1">{recoveryCode ?? '생성 중'}</div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-[10px] border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#2F7D5B]" /> : <Copy className="w-4 h-4" />}
              {copied ? '복사됨' : '복사'}
            </button>
          </div>
          <form onSubmit={handleRestore} className="flex gap-2">
            <input
              value={restoreInput}
              onChange={(e) => setRestoreInput(e.target.value)}
              placeholder="복구 코드 입력"
              className="flex-1 min-w-0 px-3 py-2 rounded-[10px] border border-[#D9C5A0] bg-[#FAF6EE] text-[13px]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[#191610] text-[13px] font-bold cursor-pointer"
            >
              불러오기
            </button>
          </form>
          {feedback && (
            <div className={`text-[12px] font-bold ${feedback.good ? 'text-[#2F7D5B]' : 'text-[#B5483F]'}`}>
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </DraggableModalShell>
  );
};
