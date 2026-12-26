import React, { useState } from 'react';
import { X, Camera, Download, Sun, Sunset, Moon, Clock } from 'lucide-react';
import type { CharacterProfile, EmoteId } from '@moratorium/shared';
import type { LightingMode } from '../game/PlazaScene';
import { renderShareCardPng } from '../game/avatarRenderer';

interface Props {
  profile: CharacterProfile;
  onClose: () => void;
  onLightingChange: (mode: LightingMode) => void;
  onZoomChange: (zoom: number) => void;
  onEmote: (emote: EmoteId) => void;
  onCaptureCanvas: () => string;
}

export const PhotoModeOverlay: React.FC<Props> = ({
  profile,
  onClose,
  onLightingChange,
  onZoomChange,
  onEmote,
  onCaptureCanvas,
}) => {
  const [lighting, setLighting] = useState<LightingMode>('auto');
  const [zoom, setZoom] = useState(1.25);

  const handleLight = (m: LightingMode) => {
    setLighting(m);
    onLightingChange(m);
  };

  const handleZoom = (val: number) => {
    setZoom(val);
    onZoomChange(val);
  };

  const handleSnap = () => {
    const url = onCaptureCanvas();
    const a = document.createElement('a');
    a.href = url;
    a.download = `moratorium_plaza_${profile.nickname}.png`;
    a.click();
  };

  const handleCard = () => {
    const url = renderShareCardPng(profile);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moratorium_card_${profile.nickname}.png`;
    a.click();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-4">
      <div className="flex justify-between items-center">
        <div className="pointer-events-auto fantasy-navy-glass px-4 py-2 rounded-xl text-xs font-bold text-[#EBD7D2] flex items-center gap-2">
          <Camera className="w-4 h-4" /> 포토 스튜디오 모드 (HUD 숨김)
        </div>
        <button
          onClick={() => {
            onZoomChange(1);
            onLightingChange('auto');
            onClose();
          }}
          className="pointer-events-auto fantasy-hud-pill px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#2A231D] flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" /> 스튜디오 나가기
        </button>
      </div>

      <div className="pointer-events-auto mx-auto fantasy-hud-pill rounded-2xl p-3.5 flex flex-wrap items-center gap-3 shadow-xl">
        {/* Lighting */}
        <div className="flex items-center gap-1">
          {[
            { id: 'auto' as LightingMode, label: '지금', icon: <Clock className="w-3.5 h-3.5" /> },
            { id: 'day' as LightingMode, label: '낮', icon: <Sun className="w-3.5 h-3.5" /> },
            { id: 'sunset' as LightingMode, label: '노을', icon: <Sunset className="w-3.5 h-3.5" /> },
            { id: 'twilight' as LightingMode, label: '밤', icon: <Moon className="w-3.5 h-3.5" /> },
          ].map((l) => (
            <button
              key={l.id}
              onClick={() => handleLight(l.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                lighting === l.id ? 'bg-[#1E1E1E] text-[#EBD7D2]' : 'bg-[#F3EAD8] text-[#5C4E3E]'
              }`}
            >
              {l.icon} {l.label}
            </button>
          ))}
        </div>

        {/* Zoom */}
        <div className="flex items-center gap-2 text-xs font-bold text-[#5C4E3E]">
          <span>줌</span>
          <input
            type="range"
            min={0.9}
            max={1.55}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoom(Number(e.target.value))}
            className="w-24 accent-[#B3262E]"
          />
        </div>

        {/* Poses */}
        <div className="flex items-center gap-1">
          {(['wave', 'heart', 'cheer', 'sit'] as EmoteId[]).map((em) => (
            <button
              key={em}
              onClick={() => onEmote(em)}
              className="px-2 py-1.5 rounded-lg bg-[#FBF9F4] border border-[#D2C6AF] text-xs font-bold cursor-pointer"
            >
              {em === 'wave' ? '👋' : em === 'heart' ? '💛' : em === 'cheer' ? '✨' : '🪑'}
            </button>
          ))}
        </div>

        {/* Capture */}
        <div className="flex items-center gap-2">
          <button onClick={handleSnap} className="fantasy-btn-gold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
            <Camera className="w-3.5 h-3.5" /> 광장 스냅샷 저장
          </button>
          <button onClick={handleCard} className="fantasy-btn-navy px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5 text-[#EBD7D2]" /> X 프로필 카드
          </button>
        </div>
      </div>
    </div>
  );
};
