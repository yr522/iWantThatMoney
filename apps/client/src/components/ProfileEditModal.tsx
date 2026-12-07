import React, { useState } from 'react';
import { Download, Check } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { renderShareCardPng } from '../game/avatarRenderer';
import { DraggableModalShell } from './DraggableModalShell';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onSave: (nextNickname: string, nextBio: string) => void;
}

export const ProfileEditModal: React.FC<Props> = ({ profile, onClose, onSave }) => {
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio);
  const [savedToast, setSavedToast] = useState(false);
  const cls = STARTER_CLASSES[profile.classId];
  const hasChanges = nickname.trim() !== profile.nickname || bio.trim() !== profile.bio;

  const handleSave = () => {
    onSave(nickname.trim() || profile.nickname, bio.trim());
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleDownloadCard = () => {
    const dataUrl = renderShareCardPng({ ...profile, nickname: nickname.trim() || profile.nickname, bio: bio.trim() });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `moratorium_${nickname.trim() || profile.nickname}_card.png`;
    a.click();
  };

  return (
    <DraggableModalShell
      eyebrow="Profile"
      title="프로필"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-[12px] text-[#4A5170]">
            {savedToast ? (
              <span className="text-[#2F7D5B] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> 저장되었습니다
              </span>
            ) : hasChanges ? (
              '변경 사항 있음'
            ) : (
              `${profile.advancedClass ?? cls.name} · Lv.${profile.level}`
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="px-3 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 카드 저장
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges}
            className="px-4 py-2 rounded-[10px] bg-[#E5A032] disabled:bg-[#EFE8DA] disabled:text-[#8A8DA0] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer disabled:cursor-not-allowed"
          >
            적용
          </button>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="w-full sm:w-[196px] shrink-0 h-[240px] bg-[#F3ECDD] border border-[#D9C5A0] rounded-xl relative flex items-center justify-center overflow-hidden">
          <AvatarPreviewCanvas appearance={profile.appearance} scale={1.6} state="idle" />
          <div className="absolute inset-x-0 bottom-3 text-center text-[12px] font-bold text-[#4A5170]">
            {nickname || profile.nickname}
          </div>
        </div>
        <div className="flex-1 min-w-0 w-full bg-white border border-[#EADFC8] rounded-xl p-4 space-y-3">
          <div>
            <label className="block text-[12px] font-bold text-[#4A5170] mb-1">캐릭터 이름</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={14}
              className="w-full px-3 py-2 rounded-lg border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] font-semibold focus:outline-none focus:border-[#E5A032]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#4A5170] mb-1">자캐 한 줄 소개</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={80}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[#D9C5A0] bg-[#FAF6EE] text-[13px] resize-none focus:outline-none focus:border-[#E5A032]"
            />
          </div>
        </div>
      </div>
    </DraggableModalShell>
  );
};
