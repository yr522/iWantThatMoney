/**
 * Plaza network input validation (server on receipt, client again on receipt from the server).
 *
 * Remote snapshots are untrusted: an old client, a modded client or a bug can send missing or
 * malformed fields. Everything here is pure and never throws, so one bad peer can't break
 * rendering for everyone else. Unknown look values fall back to the peer's class defaults.
 */
import {
  ACCESSORY_META,
  EYE_PRESETS,
  HAIR_PRESETS,
  HAIR_STYLES,
  OUTFIT_META,
  SEASON_0_MAX_LEVEL,
  SKIN_PRESETS,
  SLOT_DEFS,
  STARTER_CLASSES,
  WEAPON_META,
  isEquipSlot,
} from './gameData.js';
import { mapLegacyClassId } from './classMigration.js';
import { COSMETIC_DEFS } from './cosmetics.js';
import { sanitizeActivePet } from './pets.js';
import type {
  AccessoryId,
  AvatarAppearance,
  EmoteId,
  EquipSlot,
  HairStyleId,
  OutfitId,
  PlazaPlayerSnapshot,
  StarterClassId,
  WeaponId,
} from './types.js';
import { EQUIP_SLOTS } from './types.js';

export const EMOTE_IDS: readonly EmoteId[] = ['wave', 'heart', 'cheer', 'sit'];

// The renderer accepts hex with or without '#'; we accept both and always emit '#'.
const HEX_COLOR_RE = /^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const NICKNAME_MAX = 24;
const TITLE_MAX = 40;
const ID_MAX = 128;
/** Generous bound on plaza coordinates (world is ~1720×600); keeps interpolation math finite. */
export const PLAZA_COORD_LIMIT = 10_000;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const has = (table: object, key: unknown): boolean =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key);
const hexOr = (v: unknown, fallback: string): string =>
  typeof v === 'string' && HEX_COLOR_RE.test(v) ? (v.startsWith('#') ? v : `#${v}`) : fallback;
const textOr = (v: unknown, max: number, fallback: string): string =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fallback;
const numOr = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

/** Finite coordinate clamped to ±PLAZA_COORD_LIMIT, else undefined. */
export function sanitizePlazaCoord(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(-PLAZA_COORD_LIMIT, Math.min(PLAZA_COORD_LIMIT, v)) : undefined;
}

export function isStarterClassId(v: unknown): v is StarterClassId {
  return has(STARTER_CLASSES, v);
}

/** Client-reported combat power: finite, non-negative integer, else undefined (UI shows nothing). */
export function sanitizeCombatPower(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.round(v)) : undefined;
}

export function sanitizePlayerLevel(v: unknown, fallback = 1): number {
  return Math.min(SEASON_0_MAX_LEVEL, Math.max(1, Math.round(numOr(v, fallback))));
}

const VALID_COSMETIC_IDS = new Map<EquipSlot, Set<string>>(
  EQUIP_SLOTS.map((slot) => [slot, new Set(COSMETIC_DEFS.filter((c) => c.slot === slot).map((c) => c.id))]),
);

/** Always returns a complete, renderable appearance. */
export function normalizeAppearance(raw: unknown, classId: StarterClassId): AvatarAppearance {
  const cls = STARTER_CLASSES[classId];
  const a = isRecord(raw) ? raw : {};
  const hairIds = HAIR_STYLES.map((h) => h.id);

  const out: AvatarAppearance = {
    hairStyle: hairIds.includes(a.hairStyle as HairStyleId) ? (a.hairStyle as HairStyleId) : hairIds[0],
    outfit: has(OUTFIT_META, a.outfit) ? (a.outfit as OutfitId) : cls.defaultOutfit,
    weapon: has(WEAPON_META, a.weapon) ? (a.weapon as WeaponId) : cls.defaultWeapon,
    accessory: has(ACCESSORY_META, a.accessory) ? (a.accessory as AccessoryId) : 'none',
    skinColor: hexOr(a.skinColor, SKIN_PRESETS[0]),
    hairColor: hexOr(a.hairColor, HAIR_PRESETS[0]),
    eyeColor: hexOr(a.eyeColor, EYE_PRESETS[0]),
    outfitPrimary: hexOr(a.outfitPrimary, cls.defaultPrimary),
    outfitSecondary: hexOr(a.outfitSecondary, cls.defaultSecondary),
    accentColor: hexOr(a.accentColor, cls.defaultAccent),
  };

  // Optional 8-slot transmog: keep only known ids in the right slot (absent stays absent = legacy look).
  if (isRecord(a.cosmetics)) {
    const cosmetics: Partial<Record<EquipSlot, string>> = {};
    // Iterate the input keys so a valid appearance round-trips unchanged (same JSON, no re-bake).
    for (const [slot, id] of Object.entries(a.cosmetics)) {
      if (isEquipSlot(slot) && typeof id === 'string' && VALID_COSMETIC_IDS.get(slot)!.has(id)) cosmetics[slot] = id;
    }
    out.cosmetics = cosmetics;
  }
  if (isRecord(a.hiddenCosmetics)) {
    const hidden: Partial<Record<EquipSlot, boolean>> = {};
    for (const [slot, v] of Object.entries(a.hiddenCosmetics)) {
      if (isEquipSlot(slot) && SLOT_DEFS[slot].hideable && v === true) hidden[slot] = true;
    }
    out.hiddenCosmetics = hidden;
  }
  return out;
}

export function sanitizeEmote(v: unknown): EmoteId | null {
  return EMOTE_IDS.includes(v as EmoteId) ? (v as EmoteId) : null;
}

/**
 * Validate a remote player snapshot. Returns null only when it has no usable id
 * (nothing to key it by); every other field is repaired. NPC flags from the network are dropped.
 */
export function sanitizePlazaSnapshot(raw: unknown): PlazaPlayerSnapshot | null {
  if (!isRecord(raw)) return null;
  // The id is identity (self-detection, server map key): reject anything unusual, never rewrite it.
  const id = typeof raw.id === 'string' ? raw.id : '';
  if (!id || id.length > ID_MAX || id !== id.trim()) return null;
  // An old client may still send a removed class.
  const classId: StarterClassId = mapLegacyClassId(raw.classId);
  const snap: PlazaPlayerSnapshot = {
    id,
    nickname: textOr(raw.nickname, NICKNAME_MAX, '여행자'),
    title: textOr(raw.title, TITLE_MAX, ''),
    classId,
    level: sanitizePlayerLevel(raw.level),
    x: sanitizePlazaCoord(raw.x) ?? 610,
    y: sanitizePlazaCoord(raw.y) ?? 470,
    facing: raw.facing === -1 ? -1 : 1,
    moving: raw.moving === true,
    emote: sanitizeEmote(raw.emote),
    appearance: normalizeAppearance(raw.appearance, classId),
  };
  const power = sanitizeCombatPower(raw.combatPower);
  if (power !== undefined) snap.combatPower = power;
  if (raw.fighting === true) snap.fighting = true;
  if (raw.gm === true) snap.gm = true;
  if (Number.isSafeInteger(raw.no) && (raw.no as number) > 0) snap.no = raw.no as number;
  if (typeof raw.chatBubble === 'string') snap.chatBubble = raw.chatBubble.slice(0, 140);
  const pet = sanitizeActivePet(raw.pet);
  if (pet) snap.pet = pet;
  return snap;
}

type Position = Pick<PlazaPlayerSnapshot, 'no' | 'x' | 'y' | 'facing' | 'moving'>;

/**
 * Where players moved, ten times a second to everyone who sees them: by far the most sent message, so numbers only.
 * Four per player: number, x, y, and 1 for facing left + 2 for walking.
 */
export function encodePositions(list: readonly Position[]): number[] {
  return list.flatMap((p) => [p.no ?? 0, Math.round(p.x), Math.round(p.y), +(p.facing === -1) + 2 * +p.moving]);
}

export function decodePositions(raw: unknown): Array<Required<Position>> {
  if (!Array.isArray(raw) || raw.length % 4 || !raw.every(Number.isFinite)) return [];
  const list: Array<Required<Position>> = [];
  for (let i = 0; i < raw.length; i += 4) {
    const [no, x, y, how] = raw.slice(i, i + 4) as number[];
    list.push({ no, x, y, facing: how & 1 ? -1 : 1, moving: (how & 2) !== 0 });
  }
  return list;
}
