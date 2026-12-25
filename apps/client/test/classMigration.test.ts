import { strict as assert } from 'node:assert';
import { before, beforeEach, describe, it } from 'node:test';
import {
  ADVANCEMENT_META, CLASS_REMAKE_VERSION, STARTER_CLASSES, applyClassReselect, classReselectedElsewhereNotice, createEmptyGear, withKoreanRo, createStarterProfile, getClassSkills,
  mapLegacyClassId, needsLocalClassReselect, normalizeLegacyClassProfile, rollEquipmentDropForZone, sanitizePlazaSnapshot,
  type CharacterProfile, type StarterClassId,
} from '@moratorium/shared';
import { upgradeProfile } from '../src/game/profileUpgrade.ts';

const look = {
  hairStyle: 'high_ponytail', outfit: 'mage_cloak', weapon: 'star_grimoire', accessory: 'blue_ribbon',
  skinColor: '#FFE5D4', hairColor: '#E58A54', eyeColor: '#10B981', outfitPrimary: '#111111', outfitSecondary: '#222222', accentColor: '#333333',
  cosmetics: { head: 'starlight_dress' }, hiddenCosmetics: { gloves: true },
} as CharacterProfile['appearance'];

/** A character from before the change: no `classRemakeVersion`, mid-game progress. */
const veteran = (classId: string, extra: Partial<CharacterProfile> = {}): CharacterProfile => {
  const base = createStarterProfile({ id: 'v1', nickname: '베테랑', bio: '', classId: 'mage', appearance: look });
  const { classRemakeVersion: _v, ...old } = base;
  const sword = { ...rollEquipmentDropForZone('zone2_river', false, { slot: 'weapon', forceRarity: 'epic' }).item, id: 'w1', enhanceLevel: 7 };
  return {
    ...old,
    classId: classId as StarterClassId,
    level: 17, exp: 1234, gold: 98_765, starShards: 321, enhanceStones: 44,
    advancedClass: null,
    appearance: { ...look },
    unlockedOutfits: ['mage_cloak', 'starlight_dress'],
    unlockedWeapons: ['star_grimoire'],
    equippedGear: { ...createEmptyGear(), weapon: sword },
    inventory: [{ ...sword, id: 'w2', enhanceLevel: 0 }],
    lifeLicenses: { mining: { level: 9, exp: 50 }, woodcutting: { level: 3, exp: 1 }, farming: { level: 1, exp: 0 }, fishing: { level: 4, exp: 2 } },
    skillLoadout: ['mage_q', 'mage_w', 'mage_e', 'mage_a', 'mage_b'],
    skillUnlocksSeen: ['mage_q', 'mage_w', 'mage_e', 'mage_a', 'mage_b', 'mage_c'],
    ...extra,
  };
};

describe('mapLegacyClassId', () => {
  it('maps the removed swordsman to the cupid, keeps current ids, and falls back to the knight', () => {
    assert.equal(mapLegacyClassId('swordsman'), 'archer');
    for (const id of Object.keys(STARTER_CLASSES)) assert.equal(mapLegacyClassId(id), id);
    for (const junk of [undefined, null, 3, 'toString', '__proto__', '']) assert.equal(mapLegacyClassId(junk), 'knight');
  });

  it('keeps an old client’s swordsman snapshot drawable as a cupid', () => {
    assert.equal(sanitizePlazaSnapshot({ id: 'p1', classId: 'swordsman', appearance: {} })?.classId, 'archer');
  });
});

describe('needsLocalClassReselect', () => {
  it('asks old saves of a changed class, never knights or current saves', () => {
    for (const classId of ['mage', 'healer', 'archer']) assert.equal(needsLocalClassReselect({ classId }), true, classId);
    assert.equal(needsLocalClassReselect({ classId: 'knight' }), false);
    assert.equal(needsLocalClassReselect({ classId: 'mage', classRemakeVersion: CLASS_REMAKE_VERSION }), false);
    assert.equal(needsLocalClassReselect({ classId: 'mage', classRemakeVersion: 0 }), true);
  });

  it('never asks a newly made character', () => {
    for (const classId of Object.keys(STARTER_CLASSES) as StarterClassId[]) {
      const made = createStarterProfile({ id: 'n', nickname: 'n', bio: '', classId, appearance: look });
      assert.equal(made.classRemakeVersion, CLASS_REMAKE_VERSION);
      assert.equal(needsLocalClassReselect(made), false, classId);
    }
  });
});

describe('normalizeLegacyClassProfile', () => {
  it('turns a swordsman into a cupid that may still choose', () => {
    const out = normalizeLegacyClassProfile(veteran('swordsman'));
    assert.equal(out.classId, 'archer');
    assert.equal(out.classRemakeVersion, undefined);
    assert.equal(needsLocalClassReselect(out), true);
  });

  it('marks a knight current, so it is never asked', () => {
    const out = normalizeLegacyClassProfile(veteran('knight'));
    assert.equal(out.classRemakeVersion, CLASS_REMAKE_VERSION);
    assert.equal(needsLocalClassReselect(out), false);
  });

  it('maps bookmarked swordsmen in place and returns the same object when nothing is old', () => {
    const mark = (id: string, classId: string) => ({ id, nickname: id, classId: classId as StarterClassId, level: 3, title: '', bio: '', appearance: look });
    const out = normalizeLegacyClassProfile(veteran('mage', { bookmarkedOcs: [mark('a', 'knight'), mark('b', 'swordsman'), mark('c', 'healer')] }));
    assert.deepEqual(out.bookmarkedOcs?.map((b) => b.classId), ['knight', 'archer', 'healer']);
    const current = veteran('mage', { classRemakeVersion: CLASS_REMAKE_VERSION });
    assert.equal(normalizeLegacyClassProfile(current), current);
  });

  it('runs first in upgradeProfile, so an old swordsman save loads with cupid skills', () => {
    const out = upgradeProfile(veteran('swordsman', { skillLoadout: ['sword_q', 'sword_w', 'sword_e', null, null], skillUnlocksSeen: ['sword_q'] }));
    assert.equal(out.classId, 'archer');
    const own = new Set(getClassSkills('archer').map((s) => s.id));
    for (const id of out.skillLoadout ?? []) if (id) assert.ok(own.has(id), id);
    assert.equal(out.level, 17);
  });
});

describe('applyClassReselect', () => {
  it('changes only the class, its skills and (when asked) the basic look', () => {
    const before = upgradeProfile(veteran('mage'));
    const after = applyClassReselect(before, 'archer');
    const cls = STARTER_CLASSES.archer;
    assert.equal(after.classId, 'archer');
    assert.equal(after.classRemakeVersion, CLASS_REMAKE_VERSION);
    assert.equal(needsLocalClassReselect(after), false);
    // Progress stays exactly.
    for (const key of ['level', 'exp', 'gold', 'starShards', 'enhanceStones', 'equippedGear', 'inventory', 'lifeLicenses', 'title', 'nickname', 'advancedClass'] as const) {
      assert.deepEqual(after[key], before[key], key);
    }
    // The new class's look; personal looks stay.
    assert.equal(after.appearance.outfit, cls.defaultOutfit);
    assert.equal(after.appearance.weapon, cls.defaultWeapon);
    assert.equal(after.appearance.outfitPrimary, cls.defaultPrimary);
    assert.equal(after.appearance.outfitSecondary, cls.defaultSecondary);
    assert.equal(after.appearance.accentColor, cls.defaultAccent);
    for (const key of ['hairStyle', 'skinColor', 'hairColor', 'eyeColor', 'accessory', 'cosmetics', 'hiddenCosmetics'] as const) {
      assert.deepEqual(after.appearance[key], before.appearance[key], key);
    }
    // Basic gear of the new class is unlocked once, earlier unlocks stay.
    assert.deepEqual(after.unlockedOutfits, [...before.unlockedOutfits, cls.defaultOutfit]);
    assert.deepEqual(after.unlockedWeapons, [...before.unlockedWeapons, cls.defaultWeapon]);
    assert.deepEqual(applyClassReselect(after, 'archer').unlockedOutfits, after.unlockedOutfits, 'no duplicate unlocks');
    // A fresh default bar of the new class.
    const own = new Set(getClassSkills('archer').map((s) => s.id));
    assert.equal(after.skillLoadout?.length, 5);
    for (const id of [...(after.skillLoadout ?? []), ...(after.autoSkillIds ?? []), ...(after.skillUnlocksSeen ?? [])]) if (id) assert.ok(own.has(id), id);
    assert.equal(after.skillLoadout?.[2], 'archer_e');
    // The input is never changed.
    assert.equal(before.classId, 'mage');
  });

  it('keeps the whole look when the default look is not wanted', () => {
    const before = upgradeProfile(veteran('healer'));
    const after = applyClassReselect(before, 'knight', { applyDefaultLook: false });
    assert.deepEqual(after.appearance, before.appearance);
    assert.ok(after.unlockedOutfits.includes(STARTER_CLASSES.knight.defaultOutfit));
  });

  it('keeps an advancement under the new class name, and its title only if it was the old advancement title', () => {
    const adv = applyClassReselect(veteran('mage', { advancedClass: ADVANCEMENT_META.mage.name, title: ADVANCEMENT_META.mage.title }), 'healer');
    assert.equal(adv.advancedClass, ADVANCEMENT_META.healer.name);
    assert.equal(adv.title, ADVANCEMENT_META.healer.title);
    const oldSword = applyClassReselect(veteran('archer', { advancedClass: '검성', title: '바람의 검성' }), 'knight');
    assert.equal(oldSword.advancedClass, ADVANCEMENT_META.knight.name);
    assert.equal(oldSword.title, ADVANCEMENT_META.knight.title);
    const ownTitle = applyClassReselect(veteran('mage', { advancedClass: ADVANCEMENT_META.mage.name, title: '빌린 낮의 여행자' }), 'knight');
    assert.equal(ownTitle.title, '빌린 낮의 여행자');
    assert.equal(applyClassReselect(veteran('mage'), 'knight').advancedClass, null, 'not advanced stays not advanced');
  });

  it('refuses a class that does not exist', () => {
    assert.throws(() => applyClassReselect(veteran('mage'), 'swordsman' as StarterClassId));
  });
});

describe('localSave class backup', () => {
  const store = new Map<string, string>();
  let local: typeof import('../src/app/localSave.ts');

  before(async () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    local = await import('../src/app/localSave.ts');
  });
  beforeEach(() => store.clear());

  it('keeps the save from before the change once, and loads it as a cupid that may still choose', () => {
    const raw = JSON.stringify(veteran('swordsman'));
    store.set(local.STORAGE_PROFILE_KEY, raw);
    const loaded = local.loadProfile();
    assert.equal(store.get(local.CLASS_REMAKE_BACKUP_STORAGE_KEY), raw);
    assert.equal(loaded?.classId, 'archer');
    assert.equal(loaded && needsLocalClassReselect(loaded), true);

    // A later load never overwrites the first backup.
    store.set(local.STORAGE_PROFILE_KEY, JSON.stringify(veteran('healer')));
    local.loadProfile();
    assert.equal(store.get(local.CLASS_REMAKE_BACKUP_STORAGE_KEY), raw);
  });

  it('makes no backup for a save that is already current', () => {
    store.set(local.STORAGE_PROFILE_KEY, JSON.stringify(applyClassReselect(upgradeProfile(veteran('mage')), 'mage')));
    assert.equal(local.loadProfile()?.classId, 'mage');
    assert.equal(store.has(local.CLASS_REMAKE_BACKUP_STORAGE_KEY), false);
  });
});

describe('class choice stored elsewhere', () => {
  it('says nothing when the stored class is the one asked for, and names the stored one otherwise', () => {
    assert.equal(classReselectedElsewhereNotice('archer', 'archer'), undefined);
    const notice = classReselectedElsewhereNotice('mage', 'archer');
    assert.ok(notice?.includes(STARTER_CLASSES.mage.name) && notice.includes(withKoreanRo(STARTER_CLASSES.archer.name)), notice);
    // A legacy class in the answer counts as the class that replaced it.
    assert.equal(classReselectedElsewhereNotice('archer', 'swordsman'), undefined);
  });

  it('puts 로 or 으로 after a word', () => {
    assert.deepEqual(['기사', '봉인 사제', '마녀', '큐피드', '검', '별'].map(withKoreanRo), ['기사로', '봉인 사제로', '마녀로', '큐피드로', '검으로', '별로']);
  });
});
