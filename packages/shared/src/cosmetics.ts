import { EQUIP_SLOTS } from './types.js';
import type {
  AvatarAppearance,
  CharacterProfile,
  CosmeticDef,
  EquipSlot,
  EquipmentItem,
} from './types.js';
import {
  GEAR_SCHEMA_VERSION,
  OUTFIT_META,
  SLOT_DEFS,
  WEAPON_META,
  createEmptyGear,
  isEquipSlot,
} from './gameData.js';

// ---------------------------------------------------------------------------
// Cosmetics (8-slot transmog) catalog & resolution
// ---------------------------------------------------------------------------

const COSMETIC_NAMES: Record<EquipSlot, Record<string, string>> = {
  weapon: Object.fromEntries(Object.entries(WEAPON_META).map(([id, m]) => [id, m.name])),
  top: Object.fromEntries(Object.entries(OUTFIT_META).map(([id, m]) => [id, m.name])),
  head: { sun_halo: '태양의 광륜 (헤일로)', blue_ribbon: '로열 블루 리본', iron_circlet: '백은 서클릿' },
  neck: { royal_cape: '백은 망토', dawn_scarf: '노을빛 머플러', pearl_choker: '진주 초커' },
  face: { round_glasses: '황동 둥근 안경', star_mask: '별빛 반가면' },
  bottom: { pleated_skirt: '플리츠 스커트', tailored_trousers: '재단 승마 바지' },
  gloves: { silver_gauntlets: '백은 건틀릿', leather_gloves: '가죽 장갑' },
  shoes: { gold_boots: '황금 장식 부츠', crimson_boots: '진홍 가죽 부츠' },
};

/** Flat cosmetic catalog derived from COSMETIC_NAMES (single data source). */
export const COSMETIC_DEFS: readonly CosmeticDef[] = EQUIP_SLOTS.flatMap((slot) =>
  Object.entries(COSMETIC_NAMES[slot]).map(([id, name]) => ({ id, slot, name })),
);

export function getCosmeticsForSlot(slot: EquipSlot): CosmeticDef[] {
  return COSMETIC_DEFS.filter((c) => c.slot === slot);
}

export function getCosmeticName(slot: EquipSlot, id: string | null | undefined): string {
  return (id && COSMETIC_NAMES[slot][id]) || '기본 외형';
}

/** Legacy single `accessory` field -> which 8-slot cosmetic slot it belongs to. */
export const LEGACY_ACCESSORY_SLOT: Record<string, EquipSlot> = {
  sun_halo: 'head',
  blue_ribbon: 'head',
  royal_cape: 'neck',
  dawn_scarf: 'neck',
};

export interface ResolvedAvatarLayers {
  /** Cosmetic id to draw per slot; null = nothing (top/bottom: basic fallback outfit) */
  slots: Record<EquipSlot, string | null>;
  hidden: Record<EquipSlot, boolean>;
}

/**
 * Appearance priority: hidden toggle -> cosmetic override -> default look
 * (legacy outfit/weapon fields are the default look for top/weapon).
 * Appearances without `cosmetics` (old saves, NPCs, network peers) resolve from legacy fields.
 */
export function resolveAvatarLayers(appearance: AvatarAppearance): ResolvedAvatarLayers {
  const cos = appearance.cosmetics;
  const hiddenSrc = appearance.hiddenCosmetics ?? {};
  const slots = {} as Record<EquipSlot, string | null>;
  const hidden = {} as Record<EquipSlot, boolean>;
  for (const slot of EQUIP_SLOTS) {
    let id: string | null = cos?.[slot] ?? null;
    if (slot === 'top') id = id ?? appearance.outfit;
    else if (slot === 'weapon') id = id ?? appearance.weapon;
    else if (!cos && (slot === 'head' || slot === 'neck')) {
      const legacy = appearance.accessory;
      id = legacy && LEGACY_ACCESSORY_SLOT[legacy] === slot ? legacy : null;
    }
    const isHidden = SLOT_DEFS[slot].hideable && Boolean(hiddenSrc[slot]);
    hidden[slot] = isHidden;
    slots[slot] = isHidden ? null : id;
  }
  return { slots, hidden };
}

/** Immutable cosmetic update that keeps legacy outfit/weapon/accessory fields in sync. */
export function applyCosmetic(
  appearance: AvatarAppearance,
  slot: EquipSlot,
  id: string | null,
): AvatarAppearance {
  const cosmetics: Partial<Record<EquipSlot, string>> = { ...(appearance.cosmetics ?? {}) };
  if (id) cosmetics[slot] = id;
  else delete cosmetics[slot];
  const next: AvatarAppearance = { ...appearance, cosmetics };
  if (slot === 'top' && id) next.outfit = id as AvatarAppearance['outfit'];
  if (slot === 'weapon' && id) next.weapon = id as AvatarAppearance['weapon'];
  if (slot === 'head' || slot === 'neck') {
    const legacy = [cosmetics.head, cosmetics.neck].find((c) => c && LEGACY_ACCESSORY_SLOT[c]);
    next.accessory = (legacy ?? 'none') as AvatarAppearance['accessory'];
  }
  return next;
}

// ---------------------------------------------------------------------------
// Save migration: 4-slot gear + single outfit/weapon/accessory -> 8-slot gear + cosmetics
// ---------------------------------------------------------------------------

/** Legacy slot -> new slot. Unmapped legacy slots resolve to null (item is dropped). */
const LEGACY_GEAR_SLOT_MAP: Record<string, EquipSlot | null> = {
  weapon: 'weapon',
  armor: 'top',
  ring: 'gloves',
  necklace: 'neck',
};

function resolveMigratedSlot(raw: unknown): EquipSlot | null {
  if (isEquipSlot(raw)) return raw;
  if (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_GEAR_SLOT_MAP, raw)) {
    const mapped = LEGACY_GEAR_SLOT_MAP[raw];
    return isEquipSlot(mapped) ? mapped : null;
  }
  return null;
}

/** Pure + idempotent single-item migration (also usable for market listings). Rolled stats are preserved. */
export function migrateEquipmentItem(item: EquipmentItem): EquipmentItem | null {
  if (!item || typeof item !== 'object') return null;
  const slot = resolveMigratedSlot((item as { slot?: unknown }).slot);
  if (!slot) return null;
  const next: EquipmentItem = { ...item, slot };
  if (!SLOT_DEFS[slot].isSetSlot) {
    delete next.setId;
    delete next.setName;
  }
  return next;
}

export function migrateAppearanceCosmetics(appearance: AvatarAppearance): AvatarAppearance {
  if (appearance.cosmetics) {
    return { ...appearance, hiddenCosmetics: appearance.hiddenCosmetics ?? {} };
  }
  const cosmetics: Partial<Record<EquipSlot, string>> = {
    top: appearance.outfit,
    weapon: appearance.weapon,
  };
  const accSlot = LEGACY_ACCESSORY_SLOT[appearance.accessory];
  if (accSlot) cosmetics[accSlot] = appearance.accessory;
  return { ...appearance, cosmetics, hiddenCosmetics: appearance.hiddenCosmetics ?? {} };
}

/** Pure, idempotent: returns the same object when already at GEAR_SCHEMA_VERSION. */
export function migrateGearAndAppearance(profile: CharacterProfile): CharacterProfile {
  if ((profile.gearSchemaVersion ?? 1) >= GEAR_SCHEMA_VERSION) return profile;

  const gear = createEmptyGear();
  const inventory: EquipmentItem[] = [];
  for (const raw of profile.inventory ?? []) {
    const item = migrateEquipmentItem(raw);
    if (item) inventory.push(item);
  }
  const legacyGear = (profile.equippedGear ?? {}) as Record<string, EquipmentItem | null | undefined>;
  for (const [key, raw] of Object.entries(legacyGear)) {
    if (!raw) continue;
    const item = migrateEquipmentItem({ ...raw, slot: (raw.slot ?? key) as EquipSlot });
    if (!item) continue;
    if (gear[item.slot]) inventory.push(item); // collision safety: never lose an item
    else gear[item.slot] = item;
  }

  return {
    ...profile,
    gearSchemaVersion: GEAR_SCHEMA_VERSION,
    equippedGear: gear,
    inventory,
    appearance: migrateAppearanceCosmetics(profile.appearance),
  };
}

export function migrateMarketListings<T extends { equipment?: EquipmentItem }>(listings: T[]): T[] {
  return listings.flatMap((l) => {
    if (!l.equipment) return [l];
    const eq = migrateEquipmentItem(l.equipment);
    return eq ? [{ ...l, equipment: eq }] : [];
  });
}

/** Whether a cosmetic id is owned. Outfits/weapons/legacy accessories use the profile unlock lists; newer cosmetics are open. */
export function isCosmeticUnlocked(profile: CharacterProfile, slot: EquipSlot, id: string): boolean {
  if (slot === 'top') return profile.unlockedOutfits.includes(id as never);
  if (slot === 'weapon') return profile.unlockedWeapons.includes(id as never);
  if (profile.unlockedAccessories.includes(id as never)) return true;
  return !['sun_halo', 'blue_ribbon', 'royal_cape', 'dawn_scarf'].includes(id);
}
