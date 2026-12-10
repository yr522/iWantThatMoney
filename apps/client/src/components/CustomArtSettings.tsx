import React, { useRef } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import { CUSTOM_ART_SPECS, setCustomArt, useCustomArt, type CustomArtKind } from '../game/customArt';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
// A small file can still decode to gigabytes of pixels, so the dimensions are capped too.
const MAX_PIXELS = 64_000_000;

/** Decodes a picked file; rejects with a message that can be shown to the player. */
export function loadPickedImage(file: File): Promise<HTMLImageElement> {
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('이미지 파일만 선택할 수 있습니다.'));
  if (file.size > MAX_FILE_BYTES) return Promise.reject(new Error('20MB 이하의 사진을 선택해 주세요.'));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const pixels = image.naturalWidth * image.naturalHeight;
      if (pixels > 0 && pixels <= MAX_PIXELS) return resolve(image);
      URL.revokeObjectURL(url);
      reject(new Error(pixels > 0 ? '사진 해상도가 너무 큽니다. 6400만 화소 이하로 올려 주세요.' : '이 사진은 열 수 없습니다.'));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('이 사진은 열 수 없습니다. PNG·JPG·WebP를 사용해 주세요.'));
    };
    image.src = url;
  });
}

interface Props {
  error: string | null;
  onPick: (kind: CustomArtKind, file: File) => void;
}

/** Portrait and skill cut-in rows of the profile window. */
export const CustomArtSettings: React.FC<Props> = ({ error, onPick }) => {
  const art = useCustomArt();
  const inputRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef<CustomArtKind>('portrait');

  return (
    <section className="mt-4 bg-white border border-[#EADFC8] rounded-xl p-4">
      <h3 className="text-[13px] font-extrabold text-[#1A2238]">내 일러스트</h3>
      <p className="text-[12px] text-[#8A8DA0] mb-3">
        지금은 이 브라우저에만 저장되며, 다른 플레이어에게는 보이지 않습니다. 자르면 바로 적용됩니다.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Reset so picking the same file again still fires a change.
          e.target.value = '';
          if (file) onPick(kindRef.current, file);
        }}
      />
      <div className="flex flex-col sm:flex-row gap-3 items-stretch">
        {(Object.keys(CUSTOM_ART_SPECS) as CustomArtKind[]).map((kind) => {
          const spec = CUSTOM_ART_SPECS[kind];
          const custom = art[kind];
          return (
            <div
              key={kind}
              className={`flex flex-col gap-2 rounded-lg border border-[#EADFC8] bg-[#FAF6EE] p-3 ${
                kind === 'cutIn' ? 'sm:flex-1 min-w-0' : 'sm:w-[196px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#4A5170]">{spec.label}</span>
                <span className="text-[11px] text-[#8A8DA0]">{custom ? '내 사진' : '기본 이미지'}</span>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <img
                  src={custom ?? spec.fallbackUrl}
                  alt={`현재 ${spec.label}`}
                  className={`rounded-lg object-cover border border-[#D9C5A0] ${
                    kind === 'cutIn' ? 'w-full object-center' : 'w-[88px] object-top'
                  }`}
                  style={{ aspectRatio: spec.ratio }}
                />
              </div>
              <p className="text-[11px] text-[#8A8DA0]">{spec.hint}</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    kindRef.current = kind;
                    inputRef.current?.click();
                  }}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#D9C5A0] bg-white text-[12px] font-bold text-[#1A2238] hover:bg-[#EFE8DA] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" /> 사진 선택
                </button>
                {custom && (
                  <button
                    type="button"
                    onClick={() => setCustomArt(kind, null)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#D9C5A0] bg-white text-[12px] font-semibold text-[#4A5170] hover:bg-[#EFE8DA] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> 기본
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[12px] font-bold text-[#B4413C]">
          {error}
        </p>
      )}
    </section>
  );
};
