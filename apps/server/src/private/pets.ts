import { lifeCommand } from './economy.js';
/**
 * Stored pets (docs/40-pets.md). Taming happens over the plaza connection (wildPets.ts decides whether it counts);
 * renaming and letting a pet go are API writes of the tab that is playing.
 */
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import {
  MAX_OWNED_PETS, PET_FULLNESS_DECAY_MS_PER_POINT, PET_FULLNESS_INITIAL, PET_FULLNESS_MAX, PET_SPECIES, feedPetState, petFoodOf,
  petFoodSpendPatch, pickPetTemperament, sanitizePetName, strokePetState, walkPetState,
  type OwnedPet, type PetColorId, type PetFoodKind, type PetSpeciesId,
} from '@moratorium/shared';
import { ApiError, type Character, type Tx } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characterPets, characters, farmActions } from './db/schema.js';

type Reader = Database | Tx;
type Row = typeof characterPets.$inferSelect;

const toPet = (r: Row): OwnedPet => ({
  id: r.id, species: r.species, color: r.color, name: r.name, tamedAt: r.tamedAt.getTime(),
  fullness: r.fullness, fullnessAt: r.fullnessAt.getTime(), bondLevel: r.bondLevel, bondExp: r.bondExp,
  temperament: r.temperament, strokedAt: r.strokedAt?.getTime() ?? 0, rev: r.rev,
});

const noPet = () => new ApiError(404, 'no_pet', '이 펫은 이미 곁에 없어요.');
const badName = () => new ApiError(400, 'invalid_pet_name', '펫 이름은 1~12글자로 지어 주세요.');

export async function getPetsOf(db: Reader, characterId: string): Promise<OwnedPet[]> {
  const rows = await db
    .select()
    .from(characterPets)
    .where(eq(characterPets.characterId, characterId))
    .orderBy(desc(characterPets.following), characterPets.tamedAt, characterPets.id)
    .limit(MAX_OWNED_PETS);
  return rows.map(toPet);
}

/**
 * Stores a newly tamed pet for the character playing in `playId`. null when that is no longer so (deleted, replaced
 * by another tab) or all slots are full. The character lock serializes slot selection. Its temperament is rolled here,
 * once the taming counts, so no wild pet ever gives it away.
 */
export function insertTamedPet(
  db: Database, characterId: string, playId: string, pet: { species: PetSpeciesId; color: PetColorId; name?: string }, rng: () => number = Math.random,
): Promise<OwnedPet | null> {
  const name = sanitizePetName(pet.name, PET_SPECIES[pet.species].defaultName);
  return db.transaction(async (tx) => {
    // Not a plain FOR UPDATE, as in withActivePlay: letters reference the row.
    const [owner] = await tx
      .select({ id: characters.id })
      .from(characters)
      .where(and(eq(characters.id, characterId), isNotNull(characters.accountId), eq(characters.activePlayId, playId)))
      .for('no key update');
    if (!owner) return null;
    const occupied = await tx.select({ slot: characterPets.slot }).from(characterPets)
      .where(eq(characterPets.characterId, characterId));
    let slot = 0;
    while (occupied.some((p) => p.slot === slot)) slot++;
    if (slot >= MAX_OWNED_PETS) return null;
    const now = new Date();
    const [row] = await tx
      .insert(characterPets)
      // Set here, not left to the column defaults, so a new pet always starts the same way as shared/pets.ts says.
      .values({ characterId, slot, following: occupied.length === 0, species: pet.species, color: pet.color, name, fullness: PET_FULLNESS_INITIAL, fullnessAt: now, bondLevel: 1, bondExp: 0, temperament: pickPetTemperament(rng), strokedAt: now, rev: 0 })
      .onConflictDoNothing()
      .returning();
    return row ? toPet(row) : null;
  });
}

export function followOwnedPet(db: Database, token: string | undefined, req: { playId: string; petId: string }) {
  return withActivePlay(db, token, req.playId, async (tx, character) => {
    const rows = await tx.update(characterPets)
      .set({ following: sql`${characterPets.id} = ${req.petId}::uuid`, rev: sql`${characterPets.rev} + 1` })
      .where(eq(characterPets.characterId, character.id))
      .returning({ id: characterPets.id });
    if (!rows.some((p) => p.id === req.petId)) throw noPet();
    return { characterId: character.id, pets: await getPetsOf(tx, character.id) };
  });
}

export function renameOwnedPet(
  db: Database, token: string | undefined, req: { playId: string; petId: string; name: string },
): Promise<{ characterId: string; pet: OwnedPet }> {
  const name = sanitizePetName(req.name);
  if (!name) throw badName();
  return withActivePlay(db, token, req.playId, async (tx, character) => {
    const [row] = await tx
      .update(characterPets)
      .set({ name, rev: sql`${characterPets.rev} + 1` })
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, character.id)))
      .returning();
    if (!row) throw noPet();
    return { characterId: character.id, pet: toPet(row) };
  });
}

/** Lets the pet go back to the woods. Gone for good; the slot is free for a new one. */
export function releaseOwnedPet(
  db: Database, token: string | undefined, req: { playId: string; petId: string },
): Promise<{ characterId: string; pets: OwnedPet[] }> {
  return withActivePlay(db, token, req.playId, async (tx, character) => {
    const gone = await tx
      .delete(characterPets)
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, character.id)))
      .returning({ id: characterPets.id });
    if (!gone.length) throw noPet();
    const pets = await getPetsOf(tx, character.id);
    if (pets.length) await tx.update(characterPets).set({ following: true }).where(eq(characterPets.id, pets[0].id));
    return { characterId: character.id, pets };
  });
}

const notCompanion = () => new ApiError(409, 'pet_not_following', '동행 중인 펫만 쓰다듬을 수 있어요.');
const strokedAlready = () => new ApiError(409, 'pet_stroked', '조금 전에 쓰다듬었어요. 나중에 다시 쓰다듬어 주세요.');

/**
 * Strokes the character's own following pet, at most once per PET_STROKE_COOLDOWN_MS. The pet's row is locked, so two
 * requests at once count one; a repeat whose answer got lost is refused by the cooldown and gives nothing twice.
 */
export function strokeOwnedPet(
  db: Database, token: string | undefined, req: { playId: string; petId: string }, nowMs = Date.now(),
): Promise<{ characterId: string; pet: OwnedPet; bondGained: number; leveledUp: boolean }> {
  return withActivePlay(db, token, req.playId, async (tx, character) => {
    const [row] = await tx.select().from(characterPets)
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, character.id))).for('update');
    if (!row) throw noPet();
    if ((await getPetsOf(tx, character.id))[0]?.id !== row.id) throw notCompanion();
    const out = strokePetState(toPet(row), nowMs);
    if (!out) throw strokedAlready();
    const { bondLevel, bondExp, rev } = out.pet;
    const [saved] = await tx.update(characterPets).set({ bondLevel, bondExp, rev, strokedAt: new Date(nowMs) })
      .where(eq(characterPets.id, row.id)).returning();
    return { characterId: character.id, pet: toPet(saved), bondGained: out.bondGained, leveledUp: out.leveledUp };
  });
}

/** Bond EXP a pet earned by walking with its owner (timid pets, counted by the plaza). null when the pet is gone. */
export function addWalkedPetBond(db: Database, characterId: string, petId: string, gain: number): Promise<OwnedPet | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(characterPets)
      .where(and(eq(characterPets.id, petId), eq(characterPets.characterId, characterId))).for('update');
    if (!row) return null;
    const { bondLevel, bondExp, rev } = walkPetState(toPet(row), gain);
    const [saved] = await tx.update(characterPets).set({ bondLevel, bondExp, rev }).where(eq(characterPets.id, row.id)).returning();
    return toPet(saved);
  });
}

const D = PET_FULLNESS_DECAY_MS_PER_POINT;

/**
 * Takes `amount` fullness from the character's pet (its headbutts while gathering), in one statement: the points that
 * fell since `fullness_at` are worked out in SQL exactly as evaluatePetFullness does (whole steps only, the clock
 * moved on by those steps, or set to now at zero), so two writes racing never lose one, and nothing is read first.
 * Never touches the character row or its version. Only the pet `petId` pays: a drain queued for a pet that was let go
 * never lands on one tamed after it. null when that pet is gone.
 */
export async function drainOwnedPetFullness(
  db: Reader, characterId: string, petId: string, amount: number, nowMs = Date.now(),
): Promise<OwnedPet | null> {
  const now = sql`${new Date(nowMs).toISOString()}::timestamptz`;
  const steps = sql`floor(greatest(0, extract(epoch from (${now} - ${characterPets.fullnessAt})) * 1000) / ${D}::numeric)`;
  const next = sql`greatest(0, least(${PET_FULLNESS_MAX}::int, ${characterPets.fullness} - ${steps}) - ${Math.max(0, Math.floor(amount))}::int)`;
  const [row] = await db
    .update(characterPets)
    .set({
      fullness: sql`${next}`,
      fullnessAt: sql`case when ${next} = 0 then ${now} else ${characterPets.fullnessAt} + (${steps})::float8 * ${D}::float8 * interval '1 millisecond' end`,
      rev: sql`${characterPets.rev} + 1`,
    })
    .where(and(eq(characterPets.characterId, characterId), eq(characterPets.id, petId)))
    .returning();
  return row ? toPet(row) : null;
}

export interface PetFeedRequest {
  playId: string;
  petId: string;
  foodId: string;
  /** Client-chosen UUID; a repeat answers with the first result and changes nothing. */
  actionId: string;
}

export interface PetFeedResult {
  characterId: string;
  /** The pet as it is now; null only for a repeat of a feeding whose pet was let go since. */
  pet: OwnedPet | null;
  /** True when this call fed the pet; false when it only repeated an earlier answer (nothing to cheer again). */
  fresh: boolean;
  gained: number;
  bondGained: number;
  leveledUp: boolean;
  foodId: string;
  version: number;
  /** The character after feeding, without its pets (the API adds them). */
  character: Character;
}

/**
 * What is kept of a feeding to answer its repeat: what changed, never the whole character. `farm_actions` is shared
 * with the farm and the ranch, so the record says what it is and for which pet and food.
 */
interface StoredFeed {
  kind: 'pet_feed';
  petId: string;
  foodId: string;
  foodKind: PetFoodKind;
  delta: -1;
  version: number;
  pet: OwnedPet;
  gained: number;
  bondGained: number;
  leveledUp: boolean;
}

const noFood = () => new ApiError(409, 'no_food', '선택한 먹이가 없어요.');
const petFull = () => new ApiError(409, 'pet_full', '펫이 이미 배불러요.');
const badFood = () => new ApiError(400, 'invalid_request', '입력 내용을 확인해 주세요.');
// Not `conflict` or `replaced`: those end the play session on the client, and this is only one bad request.
const actionConflict = () => new ApiError(409, 'action_conflict', '이미 다른 작업에 사용된 요청이에요.');

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The stored feeding of this exact request; null when its action id was used for anything else. */
function storedFeedFor(raw: unknown, req: PetFeedRequest): StoredFeed | null {
  if (!isRecord(raw) || raw.kind !== 'pet_feed' || raw.petId !== req.petId || raw.foodId !== req.foodId) return null;
  if (!isNum(raw.version) || !isNum(raw.gained) || !isNum(raw.bondGained) || typeof raw.leveledUp !== 'boolean') return null;
  const pet = raw.pet;
  if (!isRecord(pet) || pet.id !== req.petId || !isNum(pet.rev) || !isNum(pet.fullness) || !isNum(pet.fullnessAt)) return null;
  return raw as unknown as StoredFeed;
}

/**
 * Feeds the pet one of the character's foods: the food leaves the character and the pet gains fullness and bond in the
 * same transaction. The character row is locked first, then the pet's, as renaming and letting go do. Runs once per
 * `actionId`: a repeat answers from the stored change and the character as it is now, and changes nothing.
 */
export function feedOwnedPet(db: Database, token: string | undefined, req: PetFeedRequest, nowMs = Date.now()): Promise<PetFeedResult> {
  const food = petFoodOf(req.foodId);
  if (!food) throw badFood();
  return withActivePlay(db, token, req.playId, async (tx, me) => {
    const [seen] = await tx
      .select({ response: farmActions.response })
      .from(farmActions)
      .where(and(eq(farmActions.characterId, me.id), eq(farmActions.actionId, req.actionId)));
    const [row] = await tx
      .select()
      .from(characterPets)
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, me.id)))
      .for('update');
    const replay = await lifeCommand(tx, me.id, 'pet/feed', req);
    if (Boolean(seen) !== replay) throw actionConflict();
    if (seen) {
      const done = storedFeedFor(seen.response, req);
      if (!done) throw actionConflict();
      // The pet as it is now, which is never older than the stored one; none when it was let go since.
      const pet = row ? toPet(row) : null;
      return { characterId: me.id, pet, fresh: false, gained: done.gained, bondGained: done.bondGained, leveledUp: done.leveledUp, foodId: done.foodId, version: me.version, character: me };
    }
    if (!row) throw noPet();
    const patch = petFoodSpendPatch(me.profile, food);
    if (!patch) throw noFood();
    const out = feedPetState(toPet(row), food.id, nowMs);
    if (!out) throw petFull();
    const [saved] = await tx
      .update(characters)
      .set({
        profile: sql`${characters.profile} || ${JSON.stringify(patch)}::jsonb`, version: me.version + 1, lastSaveId: null,
        updatedAt: sql`now()`, lastSeenAt: sql`now()`,
      })
      .where(eq(characters.id, me.id))
      .returning();
    const { fullness, fullnessAt, bondLevel, bondExp, rev } = out.pet;
    const [fed] = await tx
      .update(characterPets)
      .set({ fullness, fullnessAt: new Date(fullnessAt), bondLevel, bondExp, rev })
      .where(eq(characterPets.id, row.id))
      .returning();
    const pet = toPet(fed);
    const stored: StoredFeed = { kind: 'pet_feed', petId: row.id, foodId: food.id, foodKind: food.kind, delta: -1, version: saved.version, pet, gained: out.gained, bondGained: out.bondGained, leveledUp: out.leveledUp };
    await tx.insert(farmActions).values({ characterId: me.id, actionId: req.actionId, response: stored });
    return { characterId: me.id, pet, fresh: true, gained: out.gained, bondGained: out.bondGained, leveledUp: out.leveledUp, foodId: food.id, version: saved.version, character: saved };
  });
}
