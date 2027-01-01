/**
 * Shape and range checks for a character the client wants to save. During the friends-only test the client
 * still decides combat, crafting and purchases, so this keeps saves loadable; it does not stop a cheater.
 */
import { z } from 'zod';
import {
  BAG_SAVE_MAX_SLOTS, BLOCKED_MAX, BOOKMARKS_MAX, EQUIP_SLOTS, LIFE_MATERIAL_MAX_STACK, LIFE_MAX_LEVEL, LIFE_SKILL_IDS, GEAR_SETS, POTION_IDS, POTION_MAX_STACK, SEASON_0_MAX_LEVEL, FOOD_STACK, isStarterClassId,
  normalizeAppearance, normalizeLifeProfile, normalizePotionSettings, normalizeSkillLoadout, parseQuestState,
  type CharacterProfile, type EquipSlot, type EquipmentItem, type PotionId, type StarterClassId,
} from '@moratorium/shared';
import type { StoredProfile } from './db/schema.js';

const amount = z.number().min(0).max(1e12);
const stat = z.number().min(-1e6).max(1e6);
const lifeLevel = z.number().int().min(1).max(LIFE_MAX_LEVEL);
const text = (max: number) => z.string().max(max);
const idList = (max: number) => z.array(text(128)).max(max);
/** A save from a game opened before the 2026-12-25 class change may still name the swordsman, which became the cupid. */
const classId = z.preprocess((v) => (v === 'swordsman' ? 'archer' : v), z.custom<StarterClassId>(isStarterClassId));
const look = z.record(z.string(), z.unknown());
const slot = z.enum(EQUIP_SLOTS);

const gear = z.object({
  id: text(128).min(1),
  name: text(120),
  slot,
  rarity: z.enum(['common', 'uncommon', 'rare', 'epic']),
  levelReq: z.number().int().min(0).max(100),
  ilvl: stat.optional(),
  setId: z.custom<NonNullable<EquipmentItem['setId']>>((id) => typeof id === 'string' && Object.hasOwn(GEAR_SETS, id)).optional(),
  setName: text(64).optional(),
  affixes: z
    .array(
      z.object({
        kind: z.enum(['prefix', 'suffix', 'unique']), label: text(64),
        atk: stat.optional(), def: stat.optional(), hp: stat.optional(), critRate: stat.optional(), critDamage: stat.optional(),
      }),
    )
    .max(8)
    .optional(),
  enhanceLevel: z.number().int().min(0).max(30),
  enhanceFailCount: z.number().int().min(0).max(1000).optional(),
  atk: stat, def: stat, hp: stat, critRate: stat, critDamage: stat.optional(),
});

const stock = (max: number) => z.partialRecord(text(64), z.number().int().min(0).max(max));

const fields = {
  title: text(40),
  bio: text(80),
  classId,
  advancedClass: text(40).nullable().optional(),
  classRemakeVersion: z.number().int().min(0).max(1000).optional(),
  level: z.number().int().min(1).max(SEASON_0_MAX_LEVEL),
  exp: amount,
  maxExp: amount,
  balanceSchemaVersion: z.number().int().min(0).max(1000).optional(),
  gearSchemaVersion: z.number().int().min(0).max(1000).optional(),
  potionSchemaVersion: z.number().int().min(0).max(1000).optional(),
  honorPoints: amount.optional(),
  daylightBlessingDate: text(32).optional(),
  daylightBlessingSecUsed: amount.optional(),
  bossEpicPityCount: amount.optional(),
  autoDismantleBelowRare: z.boolean().optional(),
  gold: amount,
  dailyGoldEarned: amount.optional(),
  dailyResetDate: text(32).optional(),
  enhanceStones: amount.optional(),
  lifeLevel: lifeLevel.optional(),
  lifeExp: amount.optional(),
  lifeLicenses: z.partialRecord(z.enum(LIFE_SKILL_IDS), z.object({ level: lifeLevel, exp: amount })).optional(),
  lifeMaterials: stock(LIFE_MATERIAL_MAX_STACK).optional(),
  residualLight: amount,
  starShards: amount,
  potions: amount.optional(),
  potionStock: z.partialRecord(z.enum(POTION_IDS as [PotionId, ...PotionId[]]), z.number().int().min(0).max(POTION_MAX_STACK)).optional(),
  potionSettings: z.object({ hpThreshold: stat, mpThreshold: stat, autoBuy: z.boolean() }).optional(),
  herbs: amount.optional(),
  wheat: amount.optional(),
  starBerries: amount.optional(),
  papers: stock(999).optional(),
  foodStock: stock(FOOD_STACK).optional(),
  activeBuff: z
    .object({ id: text(64), name: text(64), atkBonusPct: stat, hpBonusPct: stat, critBonusPct: stat, expiresAt: z.number() })
    .nullable()
    .optional(),
  attendanceDays: amount.optional(),
  lastAttendanceDate: text(32).optional(),
  offlinePendingSec: amount.optional(),
  bookmarkedOcs: z
    .array(z.object({ id: text(128), nickname: text(24), classId, level: z.number().int().min(1).max(SEASON_0_MAX_LEVEL), title: text(40), bio: text(80), appearance: look }))
    .max(BOOKMARKS_MAX)
    .optional(),
  oathPartner: z.object({ id: text(128), nickname: text(24), date: text(32) }).nullable().optional(),
  blockedIds: idList(BLOCKED_MAX).optional(),
  claimedMailIds: idList(200).optional(),
  raidRewardWeeks: z.object({ rubric: text(32).optional(), selene: text(32).optional(), forest: text(32).optional() }).optional(),
  appearance: look,
  equippedGear: z.object(Object.fromEntries(EQUIP_SLOTS.map((s) => [s, gear.nullable()])) as Record<EquipSlot, z.ZodNullable<typeof gear>>).optional(),
  inventory: z.array(gear).max(BAG_SAVE_MAX_SLOTS).optional(),
  unlockedOutfits: idList(200),
  unlockedWeapons: idList(200),
  unlockedAccessories: idList(200),
  skillLoadout: z.array(text(64).nullable()).max(8).optional(),
  autoSkillIds: z.array(text(64).nullable()).max(8).optional(),
  skillUnlocksSeen: idList(100).optional(),
  skillWindowSeenLevel: z.number().int().min(0).max(1000).optional(),
  quests: z.unknown().optional(),
  // A new profile field that is missing here would be dropped on save, so it must fail the build instead.
} satisfies Record<keyof StoredProfile, z.ZodType>;

const schema = z.object(fields).refine((p) => {
  const ids = [...(p.inventory ?? []), ...Object.values(p.equippedGear ?? {})].flatMap((g) => (g ? [g.id] : []));
  return new Set(ids).size === ids.length;
}, 'duplicate gear');

/** Returns the names of the bad fields (never their values) when the save is not acceptable. */
export function parseProfile(raw: unknown): { ok: true; profile: StoredProfile } | { ok: false; fields: string[] } {
  const result = schema.safeParse(raw);
  if (!result.success) return { ok: false, fields: [...new Set(result.error.issues.map((i) => i.path.slice(0, 1).join('') || i.message))] };
  const p = result.data;
  const full = normalizeLifeProfile(normalizeSkillLoadout({
    ...p,
    id: '',
    nickname: '',
    appearance: normalizeAppearance(p.appearance, p.classId),
    potionSettings: p.potionSettings && normalizePotionSettings(p.potionSettings),
    bookmarkedOcs: p.bookmarkedOcs?.map((b) => ({ ...b, appearance: normalizeAppearance(b.appearance, b.classId) })),
  } as CharacterProfile));
  const { id: _id, nickname: _nickname, ...profile } = full;
  return { ok: true, profile: { ...profile, quests: p.quests === undefined ? undefined : parseQuestState(p.quests) } as StoredProfile };
}
