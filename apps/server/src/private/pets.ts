/**
 * Stored pets (docs/40-pets.md). Taming happens over the plaza connection (wildPets.ts decides whether it counts);
 * renaming and letting a pet go are API writes of the tab that is playing.
 */
import { and, eq, isNotNull } from 'drizzle-orm';
import {
  MAX_OWNED_PETS, PET_SPECIES, sanitizePetName, type OwnedPet, type PetColorId, type PetSpeciesId,
} from '@moratorium/shared';
import { ApiError, type Tx } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characterPets, characters } from './db/schema.js';

type Reader = Database | Tx;
type Row = typeof characterPets.$inferSelect;

const toPet = (r: Row): OwnedPet => ({ id: r.id, species: r.species, color: r.color, name: r.name, tamedAt: r.tamedAt.getTime() });

const noPet = () => new ApiError(404, 'no_pet', '이 펫은 이미 곁에 없어요.');
const badName = () => new ApiError(400, 'invalid_pet_name', '펫 이름은 1~12글자로 지어 주세요.');

export async function getPetsOf(db: Reader, characterId: string): Promise<OwnedPet[]> {
  const rows = await db
    .select()
    .from(characterPets)
    .where(eq(characterPets.characterId, characterId))
    .orderBy(characterPets.tamedAt)
    .limit(MAX_OWNED_PETS);
  return rows.map(toPet);
}

/**
 * Stores a newly tamed pet for the character playing in `playId`. null when that is no longer so (deleted, replaced
 * by another tab) or the character already keeps one: the row is locked first, and the unique key decides between
 * two tames racing on two sockets, so neither a late tame nor a double one can ever be stored.
 */
export function insertTamedPet(
  db: Database, characterId: string, playId: string, pet: { species: PetSpeciesId; color: PetColorId; name?: string },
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
    const [row] = await tx
      .insert(characterPets)
      .values({ characterId, species: pet.species, color: pet.color, name })
      .onConflictDoNothing({ target: characterPets.characterId })
      .returning();
    return row ? toPet(row) : null;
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
      .set({ name })
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, character.id)))
      .returning();
    if (!row) throw noPet();
    return { characterId: character.id, pet: toPet(row) };
  });
}

/** Lets the pet go back to the woods. Gone for good; the slot is free for a new one. */
export function releaseOwnedPet(
  db: Database, token: string | undefined, req: { playId: string; petId: string },
): Promise<{ characterId: string }> {
  return withActivePlay(db, token, req.playId, async (tx, character) => {
    const gone = await tx
      .delete(characterPets)
      .where(and(eq(characterPets.id, req.petId), eq(characterPets.characterId, character.id)))
      .returning({ id: characterPets.id });
    if (!gone.length) throw noPet();
    return { characterId: character.id };
  });
}
