import React, { useEffect, useState } from 'react';
import { Sword, Shield, Gem, Crown, Glasses, Shirt, Hand, Footprints, type LucideIcon } from 'lucide-react';
import type { EquipSlot } from '@moratorium/shared';
import {
  UI_ICONS,
  UI_ICON_MODE,
  resolveGearIcon,
  type UiIconId,
} from '../config/iconRegistry';

interface UiIconProps {
  id: UiIconId;
  fallback: React.ReactNode;
  className?: string;
}

/**
 * 교체 용이형 UI 아이콘 래퍼.
 * `iconRegistry.ts`의 `UI_ICON_MODE`가 'custom'이면 SVG mask(currentColor 상속)를 출력하고,
 * 'lucide'로 바꾸면 기존 Lucide fallback 아이콘을 그대로 출력합니다.
 */
export const UiIcon: React.FC<UiIconProps> = ({ id, fallback, className = 'w-[18px] h-[18px]' }) => {
  if (UI_ICON_MODE !== 'custom') {
    return <>{fallback}</>;
  }
  const src = UI_ICONS[id];
  if (!src) {
    return <>{fallback}</>;
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-current ${className}`}
      style={{
        maskImage: `url("${src}")`,
        WebkitMaskImage: `url("${src}")`,
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
      }}
    />
  );
};

const SLOT_FALLBACK_ICONS: Record<EquipSlot, LucideIcon> = {
  weapon: Sword,
  head: Crown,
  face: Glasses,
  neck: Gem,
  top: Shield,
  bottom: Shirt,
  gloves: Hand,
  shoes: Footprints,
};

interface GearIconProps {
  slot: EquipSlot;
  itemName?: string;
  className?: string;
  alt?: string;
}

/**
 * 교체 용이형 장비 아이콘 컴포넌트.
 * `iconRegistry.ts`의 `GEAR_ICONS_BY_NAME` / `GEAR_ICONS_BY_SLOT` 매핑을 따릅니다.
 */
export const GearIcon: React.FC<GearIconProps> = ({
  slot,
  itemName,
  className = 'w-6 h-6',
  alt = '',
}) => {
  const entry = resolveGearIcon(slot, itemName);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [entry?.src]);

  if (!entry || imgFailed) {
    const Fallback = SLOT_FALLBACK_ICONS[slot];
    return <Fallback className={className} />;
  }

  if (entry.mode === 'mask') {
    return (
      <span
        aria-hidden={alt ? undefined : true}
        aria-label={alt || undefined}
        className={`inline-block shrink-0 bg-current ${className}`}
        style={{
          maskImage: `url("${entry.src}")`,
          WebkitMaskImage: `url("${entry.src}")`,
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
        }}
      />
    );
  }

  return (
    <img
      src={entry.src}
      alt={alt}
      draggable={false}
      onError={() => setImgFailed(true)}
      className={`object-contain shrink-0 select-none ${className}`}
      style={{
        imageRendering: entry.pixelated ? 'pixelated' : 'auto',
      }}
    />
  );
};
