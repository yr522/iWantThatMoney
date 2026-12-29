import React, { useRef } from 'react';
import { Hand, Heart, X } from 'lucide-react';

/** What the overlay shows: a ranch animal being patted, or a wild pet being tamed (docs/40-pets.md). */
export interface PetOverlayState {
  name: string;
  strokes: number;
  need: number;
  leftSec: number;
  /** The animal asked for it: shown as a small tag. */
  wished?: boolean;
  /** The heading; `{name} 쓰다듬기` when absent. */
  title?: string;
  /** The line under the hearts, before the seconds left. */
  hint?: string;
}

interface Props {
  petting: PetOverlayState;
  /** A pointer position along the screen, and the width of the game. */
  onRub: (clientX: number, cssW: number) => void;
  /** The finger or button was lifted. */
  onLift: () => void;
  onCancel: () => void;
}

/**
 * The pat game on the ranch (docs/35-ranch-design.md) and of taming a wild pet (docs/40-pets.md): the whole screen catches the pointer, so rubbing never walks or
 * zooms, and a card at the top, over whatever the HUD has there, shows how far along it is. The scene counts the rubs.
 */
export const RanchPetOverlay: React.FC<Props> = ({ petting, onRub, onLift, onCancel }) => {
  /** Touch and pen rub only while pressed; a mouse rubs by simply moving over the animal. */
  const pressed = useRef<number | null>(null);
  const width = () => window.innerWidth || document.documentElement.clientWidth;
  const up = (e: React.PointerEvent) => {
    if (pressed.current !== e.pointerId) return;
    pressed.current = null;
    onLift();
  };
  const hearts = Array.from({ length: petting.need }, (_, i) => i < petting.strokes);
  return (
    <div
      className="rn-pet"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        pressed.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onRub(e.clientX, width());
      }}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || pressed.current === e.pointerId) onRub(e.clientX, width());
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="rn-pet-card ui-panel" role="status" aria-live="polite">
        <p className="rn-pet-title">
          <Hand aria-hidden />
          {petting.title ?? <><b>{petting.name}</b> 쓰다듬기</>}
          {petting.wished && <em>소원</em>}
        </p>
        <ol className="rn-pet-hearts" aria-label={`${petting.strokes}/${petting.need}`}>
          {hearts.map((on, i) => (
            <li key={i} className={on ? 'is-on' : undefined}><Heart aria-hidden /></li>
          ))}
        </ol>
        <p className="rn-pet-hint">{petting.hint ?? '동물 위에서 좌우로 문질러 주세요'} · {petting.leftSec}초</p>
        <button type="button" className="rn-pet-close" onClick={onCancel} aria-label="그만두기" title="그만두기 (Esc)">
          <X aria-hidden />
        </button>
      </div>
    </div>
  );
};
