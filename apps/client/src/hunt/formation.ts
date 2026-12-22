import type { AvatarAppearance, StarterClassId } from '@moratorium/shared';

/** Where 1P stands, and where each place stands relative to that. */
export const HOME = { x: 440, y: 430 };
export const FORMATION: ReadonlyArray<{ x: number; y: number }> = [
  { x: 0, y: 0 },
  { x: -72, y: 28 },
  { x: -36, y: -34 },
  { x: -98, y: -22 },
];

/** An AI ally for someone hunting alone. */
export interface CompanionPreset {
  slot: 1 | 2 | 3;
  id: string;
  nickname: string;
  classId: StarterClassId;
  appearance: AvatarAppearance;
  lines: string[];
}

export const COMPANION_PRESETS: readonly CompanionPreset[] = [
  {
    slot: 1,
    id: 'ally_ria',
    nickname: '성녀 리아',
    classId: 'healer',
    appearance: {
      hairStyle: 'long_straight',
      outfit: 'healer_robe',
      weapon: 'dawn_staff',
      accessory: 'sun_halo',
      skinColor: '#FFE8D8',
      hairColor: '#A5B4FC',
      eyeColor: '#38BDF8',
      outfitPrimary: '#FAF8F5',
      outfitSecondary: '#3B5998',
      accentColor: '#F3C65F',
    },
    lines: ['너도 좋은 하루 보내!', '힐 들어갈게요, 걱정 마세요 ✨', '파티로 도니까 훨씬 빠르네요!'],
  },
  {
    slot: 2,
    id: 'ally_kai',
    nickname: '창공 카이',
    classId: 'swordsman',
    appearance: {
      hairStyle: 'short_tousled',
      outfit: 'dawn_paladin',
      weapon: 'sunburst_greatsword',
      accessory: 'royal_cape',
      skinColor: '#F9D9C2',
      hairColor: '#1E293B',
      eyeColor: '#F59E0B',
      outfitPrimary: '#F1F5F9',
      outfitSecondary: '#1E3A5F',
      accentColor: '#E8A838',
    },
    lines: ['앞열은 나한테 맡겨!', '필살기 타이밍 좋았어!', '경험치 보너스 달달하다~'],
  },
  {
    slot: 3,
    id: 'ally_noah',
    nickname: '별빛 노아',
    classId: 'mage',
    appearance: {
      hairStyle: 'high_ponytail',
      outfit: 'starlight_dress',
      weapon: 'star_grimoire',
      accessory: 'blue_ribbon',
      skinColor: '#FFF0E6',
      hairColor: '#E2A8F5',
      eyeColor: '#A855F7',
      outfitPrimary: '#EEF2FF',
      outfitSecondary: '#4C1D95',
      accentColor: '#F3C65F',
    },
    lines: ['성좌 마법 준비 완료!', '다 같이 싸우니 든든하네 ✦', '보스 나오면 바로 터뜨릴게!'],
  },
];
