import React, { useState } from 'react';
import { Star, MessageCircle, Ban, Flag, Check, Swords } from 'lucide-react';
import type { PlazaPlayerSnapshot, ReportReason } from '@moratorium/shared';
import { REPORT_REASONS, REPORT_REASON_IDS, STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  target: PlazaPlayerSnapshot;
  /** Viewer's own combat power, for the spec comparison line. */
  myCombatPower: number;
  isBookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: (target: PlazaPlayerSnapshot) => void;
  /** Missing where whispers can't be delivered. */
  onWhisper?: (target: PlazaPlayerSnapshot, msg: string) => void;
  /** Missing without a server to receive it. */
  onReport?: (target: PlazaPlayerSnapshot, reason: ReportReason) => Promise<unknown>;
  onBlock: (target: PlazaPlayerSnapshot) => void;
}

/** "나보다 +N / −N / 비슷함" — the quick spec read the comparison line exists for. */
const PowerDiff: React.FC<{ diff: number }> = ({ diff }) => {
  if (diff === 0) return <span className="text-[11px] font-bold text-[#8A8DA0]">(나와 같음)</span>;
  const up = diff > 0;
  return (
    <span className={`text-[11px] font-bold ${up ? 'text-[#B5483F]' : 'text-[#2F7D5B]'}`}>
      (나보다 {up ? '+' : '−'}
      {Math.abs(diff).toLocaleString()})
    </span>
  );
};

export const PlayerProfileModal: React.FC<Props> = ({
  target,
  myCombatPower,
  isBookmarked,
  onClose,
  onToggleBookmark,
  onWhisper,
  onReport,
  onBlock,
}) => {
  const [whisperText, setWhisperText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [reporting, setReporting] = useState<'choosing' | 'sending' | null>(null);

  const report = (reason: ReportReason) => {
    setReporting('sending');
    onReport!(target, reason).then(
      () => {
        setReporting(null);
        setToast('신고를 접수했어요. 운영자가 확인할게요.');
      },
      (err: unknown) => {
        setReporting('choosing');
        setToast(err instanceof Error && err.message ? err.message : '신고를 보내지 못했어요. 다시 눌러 주세요.');
      },
    );
  };
  const cls = STARTER_CLASSES[target.classId];

  const sendWhisper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whisperText.trim()) return;
    onWhisper!(target, whisperText.trim());
    setWhisperText('');
    setToast(`${target.nickname}님에게 귓속말을 보냈습니다.`);
  };

  return (
    <DraggableModalShell
      eyebrow={`Lv.${target.level} · ${cls.name}`}
      title={target.nickname}
      variant="compact"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Avatar + Info (Flat #F3ECDD box, zero gradient) */}
        <div className="flex gap-4 items-center">
          <div className="w-28 h-36 rounded-xl bg-[#F3ECDD] border border-[#D9C5A0] flex items-center justify-center shrink-0">
            <AvatarPreviewCanvas appearance={target.appearance} scale={1.35} state="idle" />
          </div>
          <div className="flex-1 space-y-1.5 min-w-0">
            <div className="text-[12px] font-extrabold text-[#4A5170]">칭호: {target.title}</div>
            {typeof target.combatPower === 'number' && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#4A5170] tabular-nums">
                <Swords className="w-3.5 h-3.5 text-[#B5483F]" />
                전투력 <b className="text-[14px] text-[#1A2238]">{target.combatPower.toLocaleString()}</b>
                <PowerDiff diff={target.combatPower - myCombatPower} />
              </div>
            )}
            <div className="text-[12px] text-[#4A5170]">
              {target.isNpc ? '솔라리스 중앙 광장을 지키는 친절한 주민입니다.' : '솔라리스 광장에서 모험 중인 여행자입니다.'}
            </div>
            <div className="pt-1">
              <div className="text-[11px] font-bold text-[#8A8DA0] mb-1">캐릭터 컬러 팔레트</div>
              <div className="flex gap-1.5">
                {[
                  target.appearance.hairColor,
                  target.appearance.eyeColor,
                  target.appearance.outfitPrimary,
                  target.appearance.outfitSecondary,
                  target.appearance.accentColor,
                ].map((hex, i) => (
                  <span
                    key={i}
                    style={{ backgroundColor: hex }}
                    className="w-5 h-5 rounded-full border border-[#D9C5A0]"
                    title={hex}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Social Actions */}
        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => {
              onToggleBookmark(target);
              setToast(isBookmarked ? '관심 자캐에서 해제했습니다.' : '관심 자캐로 등록했습니다.');
            }}
            className={`py-2 px-3 rounded-[10px] text-[12px] font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
              isBookmarked
                ? 'bg-[#FBEBCB] border-[#E5A032] text-[#7A4E08]'
                : 'bg-white border-[#D9C5A0] text-[#1A2238]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-[#E5A032] text-[#E5A032]' : ''}`} />
            {isBookmarked ? '관심 자캐 등록됨' : '관심 자캐 등록'}
          </button>
        </div>

        {/* 1:1 Whisper */}
        {onWhisper && (
        <form onSubmit={sendWhisper} className="flex gap-2">
          <input
            value={whisperText}
            onChange={(e) => setWhisperText(e.target.value)}
            maxLength={80}
            placeholder={`${target.nickname}님에게 1:1 귓속말 보내기...`}
            className="flex-1 px-3 py-2 rounded-[10px] bg-white border border-[#D9C5A0] text-[12px]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-[10px] bg-[#1E2944] text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" /> 전송
          </button>
        </form>
        )}

        {/* Safety Tools */}
        {!target.isNpc && (
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EADFC8]">
            <button
              type="button"
              onClick={() => {
                onBlock(target);
                onClose();
              }}
              className="text-[12px] font-bold text-[#4A5170] hover:text-[#B5483F] flex items-center gap-1 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" /> 차단하기
            </button>
            {onReport && (
              <button
                type="button"
                onClick={() => setReporting(reporting ? null : 'choosing')}
                aria-expanded={!!reporting}
                className="text-[12px] font-bold text-[#4A5170] hover:text-[#B5483F] flex items-center gap-1 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" /> 신고
              </button>
            )}
          </div>
        )}

        {reporting && (
          <div className="space-y-1.5">
            <div className="text-[12px] text-[#4A5170]">무슨 일인지 골라 주세요. 최근에 한 말도 함께 전달돼요.</div>
            <div className="grid grid-cols-2 gap-1.5">
              {REPORT_REASON_IDS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  disabled={reporting === 'sending'}
                  onClick={() => report(reason)}
                  className="py-2 rounded-[10px] text-[12px] font-bold border border-[#D9C5A0] bg-white text-[#1A2238] disabled:opacity-60 cursor-pointer"
                >
                  {REPORT_REASONS[reason]}
                </button>
              ))}
            </div>
          </div>
        )}

        {toast && (
          <div className="px-3 py-2 rounded-lg bg-[#E3F1E9] text-[#2F7D5B] text-[12px] font-bold flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" /> {toast}
          </div>
        )}
      </div>
    </DraggableModalShell>
  );
};
