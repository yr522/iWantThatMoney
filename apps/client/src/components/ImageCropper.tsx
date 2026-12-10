import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CustomArtSpec } from '../game/customArt';

const MAX_ZOOM = 5;
const KEY_PAN_STEP = 0.05;

interface View {
  zoom: number;
  /** Crop centre in source-image pixels. */
  cx: number;
  cy: number;
}

/** Crop rectangle size in source pixels: zoom 1 is the largest rectangle of `ratio` inside the image. */
function cropSize(image: HTMLImageElement, ratio: number, zoom: number) {
  const width = Math.min(image.naturalWidth, image.naturalHeight * ratio) / zoom;
  return { width, height: width / ratio };
}

function clampView(image: HTMLImageElement, ratio: number, view: View): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom));
  const { width, height } = cropSize(image, ratio, zoom);
  const clamp = (value: number, size: number, max: number) => Math.min(max - size / 2, Math.max(size / 2, value));
  return { zoom, cx: clamp(view.cx, width, image.naturalWidth), cy: clamp(view.cy, height, image.naturalHeight) };
}

export function renderCrop(image: HTMLImageElement, spec: CustomArtSpec, view: View): string {
  const canvas = document.createElement('canvas');
  canvas.width = spec.outputWidth;
  canvas.height = spec.outputHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');
  const { width, height } = cropSize(image, spec.ratio, view.zoom);
  ctx.fillStyle = spec.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, view.cx - width / 2, view.cy - height / 2, width, height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
}

interface Props {
  image: HTMLImageElement;
  spec: CustomArtSpec;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
}

/** Fixed-ratio cropper: drag to move; slider, wheel or pinch to zoom. */
export const ImageCropper: React.FC<Props> = ({ image, spec, onCancel, onConfirm }) => {
  const [view, setView] = useState<View>({ zoom: 1, cx: image.naturalWidth / 2, cy: image.naturalHeight / 2 });
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const update = useCallback(
    (change: (prev: View) => View) => setView((prev) => clampView(image, spec.ratio, change(prev))),
    [image, spec.ratio],
  );

  // React's wheel listener is passive, so the modal would scroll while zooming.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      update((v) => ({ ...v, zoom: v.zoom * Math.exp(-e.deltaY * 0.0015) }));
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [update]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const point = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, point);

    if (other) {
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(point.x - other.x, point.y - other.y);
      if (before > 0) update((v) => ({ ...v, zoom: v.zoom * (after / before) }));
      return;
    }
    const frameWidth = e.currentTarget.getBoundingClientRect().width;
    update((v) => {
      const sourcePerPixel = cropSize(image, spec.ratio, v.zoom).width / frameWidth;
      return { ...v, cx: v.cx - (point.x - last.x) * sourcePerPixel, cy: v.cy - (point.y - last.y) * sourcePerPixel };
    });
  };

  const releasePointer = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    update((v) => {
      const step = cropSize(image, spec.ratio, v.zoom).width * KEY_PAN_STEP;
      return { ...v, cx: v.cx + dir[0] * step, cy: v.cy + dir[1] * step };
    });
  };

  const { width, height } = cropSize(image, spec.ratio, view.zoom);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-[12px] text-[#4A5170] text-center">
        {spec.label}: 사진을 끌어서 위치를 잡고, 휠·두 손가락·슬라이더로 확대하세요.
      </p>
      <div
        ref={frameRef}
        tabIndex={0}
        role="application"
        aria-label={`${spec.label} 자르기 영역 (방향키로 이동)`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={releasePointer}
        onPointerCancel={releasePointer}
        onKeyDown={handleKeyDown}
        className="relative overflow-hidden rounded-lg ring-2 ring-[#E5A032] cursor-grab active:cursor-grabbing touch-none select-none"
        style={{
          aspectRatio: spec.ratio,
          // Wide crops fill the sheet; tall ones are limited by height.
          width: spec.ratio >= 1 ? '100%' : `min(100%, calc(46dvh * ${spec.ratio}), ${340 * spec.ratio}px)`,
          background: spec.background,
        }}
      >
        <img
          src={image.src}
          alt=""
          draggable={false}
          className="absolute max-w-none pointer-events-none"
          style={{
            width: `${(image.naturalWidth / width) * 100}%`,
            left: `${(-(view.cx - width / 2) / width) * 100}%`,
            top: `${(-(view.cy - height / 2) / height) * 100}%`,
          }}
        />
      </div>
      <label className="flex items-center gap-2 w-full max-w-[320px] text-[12px] font-bold text-[#4A5170]">
        확대
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={view.zoom}
          onChange={(e) => {
            const zoom = Number(e.target.value);
            update((v) => ({ ...v, zoom }));
          }}
          className="flex-1 accent-[#E5A032]"
        />
      </label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 rounded-[10px] border border-[#D9C5A0] bg-white text-[13px] font-semibold text-[#1A2238] hover:bg-[#EFE8DA] cursor-pointer"
        >
          취소
        </button>
        <button
          type="button"
          onClick={() => onConfirm(renderCrop(image, spec, view))}
          className="px-4 py-2 rounded-[10px] bg-[#E5A032] text-[13px] font-bold text-[#191610] hover:bg-[#F2D694] cursor-pointer"
        >
          이대로 사용
        </button>
      </div>
    </div>
  );
};
