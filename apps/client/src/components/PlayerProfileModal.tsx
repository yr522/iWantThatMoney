import React, { useState } from 'react';
import { X, Star, Heart, MessageCircle, Ban, Flag, Check } from 'lucide-react';
import type { PlazaPlayerSnapshot } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';

interface Props {
  target: PlazaPlayerSnapshot;
  isBookmarked: boolean;
  isOathPartner: boolean;
  onClose: () => void;
  onToggleBookmark: (target: PlazaPlayerSnapshot) => void;
  onProposeOath: (target: PlazaPlayerSnapshot) => void;
  onWhisper: (target: PlazaPlayerSnapshot, msg: string) => void;
  onBlock: (target: PlazaPlayerSnapshot) => void;
}

export const PlayerProfileModal: React.FC<Props> = ({
  target,
  isBookmarked,
  isOathPartner,
  onClose,
  onToggleBookmark,
  onProposeOath,
  onWhisper,
  onBlock,
}) => {
  const [whisperText, setWhisperText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const cls = STARTER_CLASSES[target.classId];

  const sendWhisper = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whisperText.trim()) return;
    onWhisper(target, whisperText.trim());
    setWhisperText('');
    setToast(`💌 ${target.nickname}님에게 귓속말을 보냈습니다.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121420]/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="fantasy-panel w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[#D4BA8B] bg-[#F3E6CC]">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-[#1E2944] text-[#FFE07A] rounded text-[11px] font-black">
              Lv.{target.level} {cls.name}
            </span>
            <h3 className="font-serif-kr text-base font-bold text-[#241C15]">{target.nickname}</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-black/10 cursor-pointer">
            <X className="w-4 h-4 text-[#4A3D2F]" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Avatar + Swatches */}
          <div className="flex gap-4 items-center">
            <div className="w-28 h-36 rounded bg-gradient-to-b from-[#2A3A63] via-[#4C6196] to-[#E5C293] border-2 border-[#C9963B] flex items-center justify-center shrink-0">
              <AvatarPreviewCanvas appearance={target.appearance} scale={1.35} state="idle" />
            </div>
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="text-xs font-extrabold text-[#8B6420]">칭호: {target.title}</div>
              <div className="text-xs text-[#4A3D2F]">
                {target.isNpc ? '솔라리스 중앙 광장을 지키는 친절한 주민입니다.' : '솔라리스 광장에서 모험 중인 여행자입니다.'}
              </div>
              <div className="pt-1">
                <div className="text-[10px] font-bold text-[#6E6254] mb-1">캐릭터 컬러 팔레트</div>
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
                      className="w-5 h-5 rounded-full border border-black/30"
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Social Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                onToggleBookmark(target);
                setToast(isBookmarked ? '관심 자캐에서 해제했습니다.' : '⭐ 관심 자캐로 등록했습니다!');
              }}
              className={`py-2 px-3 rounded text-xs font-black flex items-center justify-center gap-1.5 border-2 cursor-pointer ${
                isBookmarked
                  ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                  : 'bg-[#FFFDF7] border-[#D4BA8B] text-[#241C15]'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-[#D97706] text-[#D97706]' : ''}`} />
              {isBookmarked ? '관심 자캐 등록됨' : '관심 자캐 등록'}
            </button>

            <button
              onClick={() => {
                onProposeOath(target);
                setToast(`💍 ${target.nickname}님과 인연 서약을 맺었습니다!`);
              }}
              className={`py-2 px-3 rounded text-xs font-black flex items-center justify-center gap-1.5 border-2 cursor-pointer ${
                isOathPartner
                  ? 'bg-rose-100 border-rose-400 text-rose-800'
                  : 'bg-[#FFFDF7] border-[#D4BA8B] text-[#241C15]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isOathPartner ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
              {isOathPartner ? '인연 서약 파트너' : '인연 서약 맺기'}
            </button>
          </div>

          {/* 1:1 Whisper */}
          <form onSubmit={sendWhisper} className="flex gap-1.5">
            <input
              value={whisperText}
              onChange={(e) => setWhisperText(e.target.value)}
              maxLength={80}
              placeholder={`${target.nickname}님에게 1:1 귓속말 보내기...`}
              className="flex-1 px-2.5 py-1.5 rounded bg-white border border-[#C7B08A] text-xs"
            />
            <button type="submit" className="fantasy-btn-navy px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer">
              <MessageCircle className="w-3.5 h-3.5" /> 전송
            </button>
          </form>

          {/* Safety Tools */}
          {!target.isNpc && (
            <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#E6D5B3]">
              <button
                onClick={() => {
                  onBlock(target);
                  onClose();
                }}
                className="text-[11px] font-bold text-[#6E6254] hover:text-rose-700 flex items-center gap-1 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" /> 차단하기
              </button>
              <button
                onClick={() => setToast('🚨 안전 신고가 접수되었습니다. 운영 시스템이 확인합니다.')}
                className="text-[11px] font-bold text-[#6E6254] hover:text-rose-700 flex items-center gap-1 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" /> 신고
              </button>
            </div>
          )}

          {toast && (
            <div className="px-3 py-1.5 rounded bg-emerald-50 border border-emerald-400 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" /> {toast}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
