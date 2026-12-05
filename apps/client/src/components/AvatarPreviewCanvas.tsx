import React, { useEffect, useRef } from 'react';
import type { AvatarAppearance, EmoteId } from '@moratorium/shared';
import { drawPixelAvatar, type AvatarAnimState } from '../game/avatarRenderer';

interface Props {
  appearance: AvatarAppearance;
  scale?: number;
  state?: AvatarAnimState;
  emote?: EmoteId | null;
  className?: string;
}

export const AvatarPreviewCanvas: React.FC<Props> = ({
  appearance,
  scale = 3,
  state = 'idle',
  emote = null,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      drawPixelAvatar(ctx, appearance, state, frame, emote);
    };
    render();
    const timer = window.setInterval(() => {
      frame = (frame + 1) % 4;
      render();
    }, state === 'walk' ? 180 : 420);
    return () => window.clearInterval(timer);
  }, [appearance, state, emote]);

  return (
    <canvas
      ref={canvasRef}
      width={64}
      height={96}
      style={{ width: 64 * scale, height: 96 * scale }}
      className={`pixelated block ${className}`}
    />
  );
};
