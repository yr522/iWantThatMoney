import type { EquipSlot, ShopPotionId } from '@moratorium/shared';

/**
 * ============================================================================
 * 아이콘 중앙 관리 레지스트리 (Icon Registry)
 * ============================================================================
 * 나중에 아이콘 에셋을 교체하거나 기존 Lucide 벡터 아이콘으로 되돌리고 싶을 때
 * 컴포넌트 코드를 일일이 수정하지 않고, 이 파일 한 곳만 수정하면 전 화면에 반영됩니다.
 *
 * [1] UI 아이콘 전체를 기존 Lucide 기본 아이콘으로 되돌리는 방법:
 *     아래 `UI_ICON_MODE` 값을 'custom' -> 'lucide' 로 변경하세요.
 *
 * [2] 특정 UI 아이콘만 파일 교체하는 방법:
 *     `apps/client/public/assets/icons/ui/` 폴더에 새 SVG/PNG를 넣고
 *     아래 `UI_ICONS`에서 해당 키의 경로만 바꿔주세요.
 *     (단색 SVG는 CSS mask로 렌더링되어 HUD/모달의 텍스트 색상을 자동 상속합니다.)
 *
 * [3] 장비 아이콘을 다른 에셋으로 교체하는 방법:
 *     `apps/client/public/assets/icons/gear/` 폴더에 새 이미지를 넣고
 *     아래 `GEAR_ICONS_BY_NAME` 또는 `GEAR_ICONS_BY_SLOT`의 src / mode를 수정하세요.
 *     - mode: 'image' -> 컬러 PNG/WebP 그대로 출력 (pixelated: true 시 도트 선명 유지)
 *     - mode: 'mask'  -> 단색 SVG를 currentColor(테마 색)로 틴트 출력
 * ============================================================================
 */

export const UI_ICON_MODE: 'custom' | 'lucide' = 'custom';

export type UiIconId =
  | 'wardrobe'
  | 'bag'
  | 'enhance'
  | 'shop'
  | 'craft'
  | 'market'
  | 'quest'
  | 'reward'
  | 'photo'
  | 'server'
  | 'settings'
  | 'dungeon'
  | 'boss'
  | 'map'
  | 'sound_on'
  | 'sound_off'
  | 'chat';

/**
 * 현재 UI 아이콘 출처: SunGraphica - 1340 Clean & Minimal Game Icons (무료 SVG)
 * 경로 기준: apps/client/public/
 */
export const UI_ICONS: Record<UiIconId, string> = {
  wardrobe: './assets/icons/ui/wardrobe.svg',
  bag: './assets/icons/ui/bag.svg',
  enhance: './assets/icons/ui/enhance.svg',
  shop: './assets/icons/ui/shop.svg',
  craft: './assets/icons/ui/craft.svg',
  market: './assets/icons/ui/market.svg',
  quest: './assets/icons/ui/quest.svg',
  reward: './assets/icons/ui/reward.svg',
  photo: './assets/icons/ui/photo.svg',
  server: './assets/icons/ui/server.svg',
  settings: './assets/icons/ui/settings.svg',
  dungeon: './assets/icons/ui/dungeon.svg',
  boss: './assets/icons/ui/boss.svg',
  map: './assets/icons/ui/map.svg',
  sound_on: './assets/icons/ui/sound_on.svg',
  sound_off: './assets/icons/ui/sound_off.svg',
  chat: './assets/icons/ui/chat.svg',
};

export interface GearIconEntry {
  src: string;
  mode: 'image' | 'mask';
  pixelated?: boolean;
}

/**
 * 현재 장비 아이콘 출처:
 * - 방어구/반지/목걸이: Clockwork Raven Studios - FREE RPG Icon Pack (32x32 픽셀아트 PNG)
 * - 무기: SunGraphica 무기 SVG (추후 무기 전용 도트/일러스트 팩 추가 시 여기 경로만 교체)
 */
export const GEAR_ICONS_BY_SLOT: Record<EquipSlot, GearIconEntry | null> = {
  weapon: { src: './assets/icons/gear/weapon-longsword.svg', mode: 'mask' },
  top: { src: './assets/icons/gear/armor-plate.png', mode: 'image', pixelated: true },
  gloves: { src: './assets/icons/gear/ring-silver.png', mode: 'image', pixelated: true }, // 임시: 전용 장갑 아이콘 전까지 기존 에셋 재사용
  neck: { src: './assets/icons/gear/necklace-silver.png', mode: 'image', pixelated: true },
  // 전용 에셋이 없는 슬롯은 null → GameIcon의 슬롯별 Lucide fallback 사용 (에셋 추가 시 여기에만 등록)
  head: null,
  face: null,
  bottom: null,
  shoes: null,
};

/**
 * 아이템 이름별 개별 매핑 (템플릿 이름에 접두사/수식어가 붙어도 부분 일치로 탐색 가능)
 */
export const GEAR_ICONS_BY_NAME: Array<{ slot: EquipSlot; match: string; icon: GearIconEntry }> = [
  { slot: 'weapon', match: '강철 장검', icon: { src: './assets/icons/gear/weapon-longsword.svg', mode: 'mask' } },
  { slot: 'weapon', match: '여명의 지팡이', icon: { src: './assets/icons/gear/weapon-staff.svg', mode: 'mask' } },
  { slot: 'weapon', match: '청풍 검날', icon: { src: './assets/icons/gear/weapon-blade.svg', mode: 'mask' } },
  { slot: 'top', match: '기사단 흉갑', icon: { src: './assets/icons/gear/armor-plate.png', mode: 'image', pixelated: true } },
  { slot: 'top', match: '별빛 로브', icon: { src: './assets/icons/gear/armor-robe.png', mode: 'image', pixelated: true } },
  { slot: 'top', match: '가죽 흉갑', icon: { src: './assets/icons/gear/armor-leather.png', mode: 'image', pixelated: true } },
  { slot: 'gloves', match: '은 반지', icon: { src: './assets/icons/gear/ring-silver.png', mode: 'image', pixelated: true } },
  { slot: 'gloves', match: '태양석 반지', icon: { src: './assets/icons/gear/ring-sun.png', mode: 'image', pixelated: true } },
  { slot: 'neck', match: '은 목걸이', icon: { src: './assets/icons/gear/necklace-silver.png', mode: 'image', pixelated: true } },
  { slot: 'neck', match: '성좌 펜던트', icon: { src: './assets/icons/gear/necklace-constellation.png', mode: 'image', pixelated: true } },
];

/** Returns null when the slot has no dedicated asset (caller renders a Lucide fallback). */
export function resolveGearIcon(slot: EquipSlot, itemName?: string): GearIconEntry | null {
  if (itemName) {
    const matched = GEAR_ICONS_BY_NAME.find(
      (entry) => entry.slot === slot && itemName.includes(entry.match),
    );
    if (matched) return matched.icon;
  }
  return GEAR_ICONS_BY_SLOT[slot];
}

/**
 * 상점 물약 아이콘 (16×16 픽셀, "Fantasy Potion Icons (FREE)" by TheSquawkyRaven — 임시 에셋).
 * 색은 종류(HP 빨강 / MP 파랑), 병 모양은 등급(하급 < 중급 < 상급)을 나타낸다.
 */
export const SHOP_POTION_ICONS: Record<ShopPotionId, string> = {
  hp_minor: './assets/icons/potions/red_small.png',
  hp_standard: './assets/icons/potions/red_medium.png',
  hp_greater: './assets/icons/potions/red_medium_plus.png',
  mp_minor: './assets/icons/potions/blue_small.png',
  mp_standard: './assets/icons/potions/blue_medium.png',
  mp_greater: './assets/icons/potions/blue_medium_plus.png',
};
