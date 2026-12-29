/**
 * Pets (docs/40-pets.md). A wild squirrel roams a small zone of the lumber yard; a player holds it, keeps the timing
 * and strokes it until it trusts them, and from then on it hops after them in every 2.5D field.
 *
 * Wild pets live in server memory only; an owned pet is a row of `character_pets`. Everything here is pure, so the
 * server, the client and the tests share one picture of where a wild pet is at any moment.
 */

export const PET_SPECIES_IDS = ['squirrel'] as const;
export type PetSpeciesId = (typeof PET_SPECIES_IDS)[number];

export const PET_COLOR_IDS = ['chestnut', 'cream', 'gray'] as const;
export type PetColorId = (typeof PET_COLOR_IDS)[number];

/** Pets one character may keep. */
export const MAX_OWNED_PETS = 1;
export const PET_NAME_MAX_LEN = 12;
/** How close (metres) a player must stand to a wild pet to hold it. The server allows a little more. */
export const PET_TAME_REACH_WORLD = 2.6;
/** A hold nobody finishes lets the pet go after this long. */
export const PET_HOLD_TTL_MS = 28_000;
/** No taming can be finished sooner after the hold than this; the timing and the strokes take longer by hand. */
export const PET_TAME_MIN_HOLD_MS = 1500;
/** An owned pet starts after its owner once they are this far away (metres)… */
export const PET_FOLLOW_TRIGGER_DIST = 1.85;
/** …after this little pause… */
export const PET_FOLLOW_DELAY_SEC = 0.28;
/** …and stops this close behind them. */
export const PET_FOLLOW_STOP_DIST = 1.05;
/** Strokes that win a wild pet's trust. */
export const PET_STROKE_NEED = 5;
/** Ground a wild pet covers with one hop (metres). */
export const PET_HOP_LENGTH = 0.55;

export interface PetColorDef {
  name: string;
  hex: string;
}

export interface PetSpeciesDef {
  id: PetSpeciesId;
  name: string;
  defaultName: string;
  /** Height of the sprite in metres. */
  heightWorld: number;
  /** Width / height of one sprite frame. */
  aspect: number;
  /** How fast a wild one hops between its waypoints (metres per second). */
  roamSpeed: number;
  colors: Record<PetColorId, PetColorDef>;
}

export const PET_SPECIES: Record<PetSpeciesId, PetSpeciesDef> = {
  squirrel: {
    id: 'squirrel',
    name: '다람쥐',
    defaultName: '다람이',
    heightWorld: 0.72,
    aspect: 36 / 34,
    roamSpeed: 1.55,
    colors: {
      chestnut: { name: '밤색', hex: '#B46936' },
      cream: { name: '크림', hex: '#E8C58E' },
      gray: { name: '회색', hex: '#8E93A0' },
    },
  },
};

/** A pet someone keeps. `tamedAt` is epoch milliseconds. */
export interface OwnedPet {
  id: string;
  species: PetSpeciesId;
  color: PetColorId;
  name: string;
  tamedAt: number;
}

/** What others see of the pet that follows a player. */
export interface ActivePetSnapshot {
  species: PetSpeciesId;
  color: PetColorId;
  name: string;
}

/** A rectangle (world metres) a wild pet is born in and never leaves. */
export interface WildPetZoneDef {
  id: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  species: readonly PetSpeciesId[];
  /** Wild pets this zone holds at most at once. */
  maxCount: number;
  /** Chance (0..1) per respawn check that a free zone gets a new one. */
  spawnChance: number;
}

export interface FieldWildPetConfig {
  /** Wild pets of the whole field (per channel) at most. */
  maxTotal: number;
  /** Placed in different zones when someone first comes in. */
  initialCount: number;
  respawnCheckSec: number;
  zones: readonly WildPetZoneDef[];
}

/**
 * One wild pet. It hops from `from` to `to` starting at `moveStartMs` (the sender's clock) for `moveDurationMs`, then
 * sits until the next waypoint. While someone holds it, `from` and `to` are where it sits.
 */
export interface WildPetState {
  id: string;
  species: PetSpeciesId;
  color: PetColorId;
  zoneId: string;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  moveStartMs: number;
  moveDurationMs: number;
  facing: 1 | -1;
  heldBy: string | null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export const isPetSpeciesId = (v: unknown): v is PetSpeciesId => (PET_SPECIES_IDS as readonly unknown[]).includes(v);
export const isPetColorId = (v: unknown): v is PetColorId => (PET_COLOR_IDS as readonly unknown[]).includes(v);

/** Control, zero-width and direction characters, which would hide or reorder what a name shows. */
const isHiddenChar = (c: number) =>
  c < 0x20 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff;

/**
 * A usable pet name: NFKC-normalised, inner whitespace collapsed, control characters dropped, 1 to 12 characters
 * (counted as the player sees them). Otherwise `fallback`.
 */
export function sanitizePetName(raw: unknown): string | null;
export function sanitizePetName(raw: unknown, fallback: string): string;
export function sanitizePetName(raw: unknown, fallback: string | null = null): string | null {
  if (typeof raw !== 'string') return fallback;
  const name = [...raw.normalize('NFKC')].filter((ch) => !isHiddenChar(ch.codePointAt(0) ?? 0)).join('').replace(/\s+/g, ' ').trim();
  const length = [...name].length;
  return length >= 1 && length <= PET_NAME_MAX_LEN ? name : fallback;
}

/** Owned pets as stored or received; anything broken is dropped, and never more than MAX_OWNED_PETS. */
export function sanitizeOwnedPets(raw: unknown): OwnedPet[] {
  if (!Array.isArray(raw)) return [];
  const out: OwnedPet[] = [];
  for (const p of raw) {
    if (out.length >= MAX_OWNED_PETS) break;
    if (!isRecord(p) || typeof p.id !== 'string' || !p.id || p.id.length > 64) continue;
    if (!isPetSpeciesId(p.species) || !isPetColorId(p.color)) continue;
    if (out.some((o) => o.id === p.id)) continue;
    out.push({
      id: p.id,
      species: p.species,
      color: p.color,
      name: sanitizePetName(p.name, PET_SPECIES[p.species].defaultName),
      tamedAt: typeof p.tamedAt === 'number' && Number.isFinite(p.tamedAt) && p.tamedAt > 0 ? p.tamedAt : 0,
    });
  }
  return out;
}

/** The pet of a remote player's snapshot; null when there is none or it cannot be drawn. */
export function sanitizeActivePet(raw: unknown): ActivePetSnapshot | null {
  if (!isRecord(raw) || !isPetSpeciesId(raw.species) || !isPetColorId(raw.color)) return null;
  return { species: raw.species, color: raw.color, name: sanitizePetName(raw.name, PET_SPECIES[raw.species].defaultName) };
}

export const activePetOf = (pets: readonly OwnedPet[] | undefined): ActivePetSnapshot | null => {
  const p = pets?.[0];
  return p ? { species: p.species, color: p.color, name: p.name } : null;
};

/** A random point at least `margin` metres inside the zone. */
export function pickPointInZone(zone: Pick<WildPetZoneDef, 'x0' | 'z0' | 'x1' | 'z1'>, rng: () => number, margin = 0.25): { x: number; z: number } {
  const m = Math.max(0, Math.min(margin, (zone.x1 - zone.x0) / 2, (zone.z1 - zone.z0) / 2));
  return {
    x: zone.x0 + m + rng() * Math.max(0, zone.x1 - zone.x0 - 2 * m),
    z: zone.z0 + m + rng() * Math.max(0, zone.z1 - zone.z0 - 2 * m),
  };
}

/** Whole hops a move takes, so the pet always lands at the end of one. */
export const wildPetHops = (pet: Pick<WildPetState, 'fromX' | 'fromZ' | 'toX' | 'toZ'>): number =>
  Math.max(1, Math.round(Math.hypot(pet.toX - pet.fromX, pet.toZ - pet.fromZ) / PET_HOP_LENGTH));

/**
 * Where a wild pet is at `nowMs` (same clock as its `moveStartMs`). `hopPhase` counts hops done; the height of the
 * arc is `|sin(hopPhase·π)|` times the hop height, so it is on the ground between two hops and at the end.
 */
export function sampleWildPetPosition(pet: WildPetState, nowMs: number): { x: number; z: number; moving: boolean; hopPhase: number } {
  const dur = pet.moveDurationMs;
  if (!(dur > 0) || pet.heldBy !== null) return { x: pet.toX, z: pet.toZ, moving: false, hopPhase: 0 };
  const t = Math.max(0, Math.min(1, (nowMs - pet.moveStartMs) / dur));
  const moving = t > 0 && t < 1;
  return {
    x: pet.fromX + (pet.toX - pet.fromX) * t,
    z: pet.fromZ + (pet.toZ - pet.fromZ) * t,
    moving,
    hopPhase: moving ? t * wildPetHops(pet) : 0,
  };
}

/** A wild pet as received; null when it is broken. Only finite numbers, known kinds and a sane move. */
export function sanitizeWildPetState(raw: unknown): WildPetState | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || raw.id.length > 32 || typeof raw.zoneId !== 'string') return null;
  if (!isPetSpeciesId(raw.species) || !isPetColorId(raw.color)) return null;
  const nums = [raw.fromX, raw.fromZ, raw.toX, raw.toZ, raw.moveStartMs, raw.moveDurationMs];
  if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  if ((raw.moveDurationMs as number) < 0 || (raw.moveDurationMs as number) > 60_000) return null;
  return {
    id: raw.id,
    species: raw.species,
    color: raw.color,
    zoneId: raw.zoneId.slice(0, 64),
    fromX: raw.fromX as number,
    fromZ: raw.fromZ as number,
    toX: raw.toX as number,
    toZ: raw.toZ as number,
    moveStartMs: raw.moveStartMs as number,
    moveDurationMs: raw.moveDurationMs as number,
    facing: raw.facing === -1 ? -1 : 1,
    heldBy: typeof raw.heldBy === 'string' && raw.heldBy.length <= 128 ? raw.heldBy : null,
  };
}

/** Sample spacing (metres) when a zone is checked. Finer than the thinnest collider (a fence, 0.2 m plus the body). */
const ZONE_CHECK_STEP = 0.25;

/**
 * Throws when a field's wild-pet zones are unusable: bad numbers, duplicate ids, or a spot inside a zone (with the
 * pick margin) that is blocked, sloped or at another height than the rest. A pet then never stands in a wall or
 * hops through one, because every straight line between two points of a clear rectangle stays inside it.
 * `isClear` takes wire coordinates (world × units); `groundSample` takes metres.
 */
export function validateWildPetZones(
  map: { id: string; units: number; wildPets?: FieldWildPetConfig },
  isClear: (ix: number, iz: number) => boolean,
  groundSample: (x: number, z: number) => { y: number; onRamp: boolean },
): void {
  const cfg = map.wildPets;
  if (!cfg) return;
  const fail = (what: string): never => {
    throw new Error(`[pets] invalid wildPets.${what} in map "${map.id}"`);
  };
  const count = (v: number, min: number) => Number.isSafeInteger(v) && v >= min;
  if (!count(cfg.maxTotal, 1)) fail('maxTotal');
  if (!count(cfg.initialCount, 0) || cfg.initialCount > cfg.maxTotal) fail('initialCount');
  if (!(cfg.respawnCheckSec > 0) || !Number.isFinite(cfg.respawnCheckSec)) fail('respawnCheckSec');
  if (!cfg.zones.length) fail('zones (empty)');
  if (cfg.initialCount > cfg.zones.length) fail('initialCount (more than zones)');
  const ids = new Set<string>();
  for (const z of cfg.zones) {
    const where = `zones["${z.id}"]`;
    if (!z.id || ids.has(z.id)) fail(`${where} (duplicate id)`);
    ids.add(z.id);
    if (![z.x0, z.z0, z.x1, z.z1].every(Number.isFinite) || !(z.x1 - z.x0 >= 1) || !(z.z1 - z.z0 >= 1)) fail(`${where} (rectangle)`);
    if (!z.species.length || !z.species.every(isPetSpeciesId)) fail(`${where}.species`);
    if (!count(z.maxCount, 1)) fail(`${where}.maxCount`);
    if (!(z.spawnChance > 0 && z.spawnChance <= 1)) fail(`${where}.spawnChance`);
    const height = groundSample((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2).y;
    for (let x = z.x0; x <= z.x1 + 1e-9; x += ZONE_CHECK_STEP) {
      for (let zz = z.z0; zz <= z.z1 + 1e-9; zz += ZONE_CHECK_STEP) {
        const g = groundSample(x, zz);
        if (g.onRamp || Math.abs(g.y - height) > 1e-3) fail(`${where} (not flat at ${x.toFixed(2)},${zz.toFixed(2)})`);
        if (!isClear(Math.round(x * map.units), Math.round(zz * map.units))) fail(`${where} (blocked at ${x.toFixed(2)},${zz.toFixed(2)})`);
      }
    }
  }
}
