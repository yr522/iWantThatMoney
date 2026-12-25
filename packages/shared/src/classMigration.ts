/**
 * The 2026-12-25 class line-up change (knight · witch · exorcist priest · cupid; the swordsman is gone).
 *
 * Saves from before it keep everything: level, gear, currencies, licences, quests, looks. A character of a changed class
 * may choose its class once more for free. On the private server a column of the character says so
 * (`characters.class_reselect_pending`, set by the migration); in the solo demo `classRemakeVersion` in the save does.
 */
import { ADVANCEMENT_META, CLASS_REMAKE_VERSION, STARTER_CLASSES } from './gameData.js';
import { computeSkillLoadout } from './skills.js';
import type { CharacterProfile, SocialBookmark, StarterClassId } from './types.js';

/** The class that took the swordsman's place. */
const LEGACY_CLASS_MAP: Readonly<Record<string, StarterClassId>> = { swordsman: 'archer' };
/** Advancement titles of classes that no longer exist, so a title given by one can follow the new class. */
const LEGACY_ADVANCEMENT_TITLES: readonly string[] = ['바람의 검성'];

const isClassId = (v: unknown): v is StarterClassId => typeof v === 'string' && Object.hasOwn(STARTER_CLASSES, v);

/** A class id from any save or message: a removed class becomes the one that replaced it, anything unknown the knight. */
export function mapLegacyClassId(raw: unknown): StarterClassId {
  if (isClassId(raw)) return raw;
  if (typeof raw === 'string' && Object.hasOwn(LEGACY_CLASS_MAP, raw)) return LEGACY_CLASS_MAP[raw];
  return 'knight';
}

const isLegacyClassId = (raw: unknown) => typeof raw === 'string' && Object.hasOwn(LEGACY_CLASS_MAP, raw);

/** Solo demo only: this save was made before the change and its class changed, so it may choose once more. */
export function needsLocalClassReselect(profile: { classId: unknown; classRemakeVersion?: number }): boolean {
  return (profile.classRemakeVersion ?? 0) < CLASS_REMAKE_VERSION && profile.classId !== 'knight';
}

/**
 * Brings the class fields of an old save to the current line-up. Pure; returns the same object when nothing changed.
 * - A removed class becomes the one that replaced it. The version stays old, so the solo demo still offers the free change.
 * - A knight was not changed, so it is marked current and never asked.
 * - Bookmarked players of a removed class follow the same mapping.
 */
export function normalizeLegacyClassProfile<T extends Partial<CharacterProfile>>(raw: T): T {
  let out = raw;
  if (isLegacyClassId(out.classId)) out = { ...out, classId: mapLegacyClassId(out.classId) };
  if (out.classId === 'knight' && (out.classRemakeVersion ?? 0) < CLASS_REMAKE_VERSION) out = { ...out, classRemakeVersion: CLASS_REMAKE_VERSION };
  const marks = out.bookmarkedOcs;
  if (Array.isArray(marks) && marks.some((b) => isLegacyClassId(b?.classId))) {
    out = {
      ...out,
      bookmarkedOcs: marks.map((b): SocialBookmark => (isLegacyClassId(b?.classId) ? { ...b, classId: mapLegacyClassId(b.classId) } : b)),
    };
  }
  return out;
}

/** What a class change touches; the server's stored profile and the game's profile both have these. */
type Reselectable = Pick<
  CharacterProfile,
  | 'classId' | 'classRemakeVersion' | 'advancedClass' | 'title' | 'level' | 'appearance' | 'unlockedOutfits' | 'unlockedWeapons'
  | 'skillLoadout' | 'autoSkillIds' | 'skillUnlocksSeen'
>;

export interface ClassReselectOptions {
  /** Wear the new class's basic outfit, weapon and colours (default true). Hair, skin, eyes, accessory and cosmetics stay. */
  applyDefaultLook?: boolean;
}

const withItem = <T extends string>(list: readonly T[] | undefined, item: T): T[] => {
  const out = Array.isArray(list) ? [...list] : [];
  return out.includes(item) ? out : [...out, item];
};

/**
 * The one free class change. Everything else of the character stays as it is.
 * - An advanced character keeps its advancement, under the new class's name (and its title, if it still wore the old one).
 * - Skills start from the new class's default bar.
 * - The new class's basic outfit and weapon are unlocked, so the wardrobe can always go back to them.
 */
export function applyClassReselect<T extends Reselectable>(profile: T, nextClassId: StarterClassId, opts: ClassReselectOptions = {}): T {
  if (!isClassId(nextClassId)) throw new Error(`unknown class: ${String(nextClassId)}`);
  const cls = STARTER_CLASSES[nextClassId];
  const advanced = !!profile.advancedClass;
  const oldTitles = [...Object.values(ADVANCEMENT_META).map((m) => m.title), ...LEGACY_ADVANCEMENT_TITLES];
  const next: T = {
    ...profile,
    classId: nextClassId,
    classRemakeVersion: CLASS_REMAKE_VERSION,
    advancedClass: advanced ? ADVANCEMENT_META[nextClassId].name : profile.advancedClass,
    title: advanced && oldTitles.includes(profile.title) ? ADVANCEMENT_META[nextClassId].title : profile.title,
    unlockedOutfits: withItem(profile.unlockedOutfits, cls.defaultOutfit),
    unlockedWeapons: withItem(profile.unlockedWeapons, cls.defaultWeapon),
    appearance:
      opts.applyDefaultLook === false
        ? profile.appearance
        : {
            ...profile.appearance,
            outfit: cls.defaultOutfit,
            weapon: cls.defaultWeapon,
            outfitPrimary: cls.defaultPrimary,
            outfitSecondary: cls.defaultSecondary,
            accentColor: cls.defaultAccent,
          },
    skillLoadout: undefined,
    autoSkillIds: undefined,
    skillUnlocksSeen: undefined,
  };
  return { ...next, ...computeSkillLoadout(next) };
}

/** A Korean word with '로' or '으로' after it, e.g. a class name (a final consonant other than ㄹ takes '으로'). */
export function withKoreanRo(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const final = code >= 0 && code < 11172 ? code % 28 : 0;
  return word + (final === 0 || final === 8 ? '로' : '으로');
}

/**
 * The free choice was already stored with another class than the one just asked for (an earlier try whose answer got
 * lost): what to tell the player. Nothing when the stored class is the one asked for.
 */
export function classReselectedElsewhereNotice(asked: StarterClassId, stored: unknown): string | undefined {
  const actual = mapLegacyClassId(stored);
  if (actual === asked) return undefined;
  const { name } = STARTER_CLASSES[actual];
  return `앞서 보낸 직업 선택이 이미 저장돼 있어서 ${STARTER_CLASSES[asked].name} 대신 ${withKoreanRo(name)} 시작해요.`;
}
