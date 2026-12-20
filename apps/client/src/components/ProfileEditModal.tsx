import React, { useEffect, useRef, useState } from 'react';
import { Download, Check } from 'lucide-react';
import type { CharacterProfile } from '@moratorium/shared';
import { NICKNAME_LENGTH_MAX, STARTER_CLASSES } from '@moratorium/shared';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { renderShareCardPng } from '../game/avatarRenderer';
import { DraggableModalShell } from './DraggableModalShell';
import { CustomArtSettings, loadPickedImage } from './CustomArtSettings';
import { ImageCropper } from './ImageCropper';
import { CUSTOM_ART_SPECS, setCustomArt, type CustomArtKind } from '../game/customArt';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  /** Resolves with a message when the change was refused. */
  onSave: (nextNickname: string, nextBio: string) => Promise<string | null>;
}

export const ProfileEditModal: React.FC<Props> = ({ profile, onClose, onSave }) => {
  const [nickname, setNickname] = useState(profile.nickname);
  const [bio, setBio] = useState(profile.bio);
  const [savedToast, setSavedToast] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [cropping, setCropping] = useState<{ kind: CustomArtKind; image: HTMLImageElement } | null>(null);
  const [artBusy, setArtBusy] = useState(false);
  const [artError, setArtError] = useState<string | null>(null);
  // Only the latest pick may open the cropper; closing the window bumps it too.
  const pickSeq = useRef(0);
  useEffect(() => () => void (pickSeq.current += 1), []);
  useEffect(() => {
    if (!cropping) return;
    return () => URL.revokeObjectURL(cropping.image.src);
  }, [cropping]);
  const cls = STARTER_CLASSES[profile.classId];
  const hasChanges = nickname.trim() !== profile.nickname || bio.trim() !== profile.bio;

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    const refused = await onSave(nickname.trim() || profile.nickname, bio.trim());
    setSaving(false);
    if (refused) return setSaveError(refused);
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

  const handlePick = (kind: CustomArtKind, file: File) => {
    setArtError(null);
    const seq = ++pickSeq.current;
    loadPickedImage(file).then(
      (image) => {
        if (seq === pickSeq.current) setCropping({ kind, image });
        else URL.revokeObjectURL(image.src);
      },
      (error: Error) => {
        if (seq === pickSeq.current) setArtError(error.message);
      },
    );
  };

  const closeCropper = () => setCropping(null);

  const handleArtChange = async (kind: CustomArtKind, dataUrl: string | null) => {
    setArtBusy(true);
    setArtError(null);
    try {
      await setCustomArt(kind, dataUrl);
    } catch (err) {
      setArtError((err as Error).message);
    }
    setArtBusy(false);
  };

  const handleCropped = (dataUrl: string) => {
    if (cropping) void handleArtChange(cropping.kind, dataUrl);
    closeCropper();
  };

  return (
    <DraggableModalShell
      eyebrow="Profile"
      title="프로필"
      // While cropping, Esc / ✕ / backdrop only leave the cropper.
      onClose={cropping ? closeCropper : saving ? () => {} : onClose}
      footer={
        cropping ? undefined : (
        <>
          <span className="mr-auto text-[12px] text-[#4A453D]">
            {saveError ? (
              <span role="alert" className="text-[#B5483F] font-bold">{saveError}</span>
            ) : savedToast ? (
              <span className="text-[#2F7D5B] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> 저장되었습니다
              </span>
            ) : hasChanges ? (
              '변경 사항 있음'
            ) : (
              `${profile.advancedClass ?? cls.name} · Lv.${profile.level} · 생활 Lv.${profile.lifeLevel ?? 1}`
            )}
          </span>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="px-3 py-2 rounded-[10px] border border-[#C9BFAC] bg-white text-[13px] font-semibold text-[#1E1E1E] hover:bg-[#ECE6DA] flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> 카드 저장
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="px-4 py-2 rounded-[10px] bg-[#B3262E] disabled:bg-[#ECE6DA] disabled:text-[#6E685E] text-[13px] font-bold text-[#FBF5EE] hover:bg-[#9A2129] cursor-pointer disabled:cursor-not-allowed"
          >
            적용
          </button>
        </>
        )
      }
    >
      {cropping && (
        <ImageCropper
          image={cropping.image}
          spec={CUSTOM_ART_SPECS[cropping.kind]}
          onCancel={closeCropper}
          onConfirm={handleCropped}
        />
      )}
      {/* Hidden, not unmounted, so unsaved name / bio edits survive cropping. */}
      <div hidden={!!cropping}>
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="w-full sm:w-[196px] shrink-0 h-[240px] bg-[#EFE9DD] border border-[#C9BFAC] rounded-xl relative flex items-center justify-center overflow-hidden">
          <AvatarPreviewCanvas appearance={profile.appearance} scale={1.6} state="idle" />
          <div className="absolute inset-x-0 bottom-3 text-center text-[12px] font-bold text-[#4A453D]">
            {nickname || profile.nickname}
          </div>
        </div>
        <div className="flex-1 min-w-0 w-full bg-white border border-[#E3DCCD] rounded-xl p-4 space-y-3">
          <div>
            <label className="block text-[12px] font-bold text-[#4A453D] mb-1">캐릭터 이름</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={NICKNAME_LENGTH_MAX}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAC] bg-[#F4F1EA] text-[13px] font-semibold focus:outline-none focus:border-[#B3262E]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#4A453D] mb-1">자캐 한 줄 소개</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={80}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[#C9BFAC] bg-[#F4F1EA] text-[13px] resize-none focus:outline-none focus:border-[#B3262E]"
            />
          </div>
        </div>
      </div>
      <CustomArtSettings error={artError} busy={artBusy} onPick={handlePick} onChange={(kind, dataUrl) => void handleArtChange(kind, dataUrl)} />
      </div>
    </DraggableModalShell>
  );
};
