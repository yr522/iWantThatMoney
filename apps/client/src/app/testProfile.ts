import { createStarterProfile, starterAccessory, STARTER_CLASSES, type CharacterProfile, type StarterClassId } from '@moratorium/shared';
/** A throwaway character of this class, as new. */
export function testProfile(classId: StarterClassId): CharacterProfile {
  const cls = STARTER_CLASSES[classId];
  const isCupid = classId === 'archer';
  const isPriest = classId === 'healer';
  const isKnight = classId === 'knight';
  return createStarterProfile({
    id: `practice_${classId}`,
    nickname: classId === 'mage' ? '마녀 테스터' : isCupid ? '큐피드 테스터' : isPriest ? '성직자 테스터' : `${cls.name} 테스터`,
    bio: '스킬 연습장용 임시 캐릭터',
    classId,
    appearance: {
      hairStyle: isCupid || isKnight ? 'short_tousled' : isPriest ? 'layered_bob' : 'long_straight',
      outfit: cls.defaultOutfit,
      weapon: cls.defaultWeapon,
      accessory: starterAccessory(classId),
      skinColor: '#FDE8D7',
      hairColor: isKnight ? '#46465A' : isCupid ? '#E8B868' : isPriest ? '#E5E7EB' : '#D8CEF0',
      eyeColor: isKnight ? '#F2A02B' : isCupid ? '#B45309' : isPriest ? '#A1824A' : '#6D28D9',
      outfitPrimary: cls.defaultPrimary,
      outfitSecondary: cls.defaultSecondary,
      accentColor: cls.defaultAccent,
    },
  });
}
