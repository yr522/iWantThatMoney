/**
 * Metres timid pets walked with their owner that are not worth a bond EXP yet (docs/40-pets.md). In memory only: a write
 * comes once a whole EXP is reached, so walking costs the database next to nothing. Kept over a reconnect; what is left
 * at a restart of the server is lost.
 */
interface Walker {
  /** Metres that may still count, refilled by the time that passes. The move validator's own budget starts anew at every
   *  change of field, so without this one hopping between fields would earn faster than walking. */
  allowance: number;
  at: number;
  pets: Map<string, { metres: number; saving: boolean }>;
}

/** This many seconds of moving at full speed may count at once (a stalled connection catching up). */
const ALLOWANCE_SEC = 2;

export function createPetWalks(metresPerBond: number, now: () => number) {
  const walkers = new Map<string, Walker>();
  return {
    /** Adds accepted metres; returns the EXP to store now (0: none, or one is still being stored). Settle it with `stored`. */
    add(characterId: string, petId: string, metres: number, maxSpeed: number): number {
      const t = now();
      const cap = maxSpeed * ALLOWANCE_SEC;
      let w = walkers.get(characterId);
      if (!w) walkers.set(characterId, (w = { allowance: cap, at: t, pets: new Map() }));
      w.allowance = Math.min(cap, w.allowance + (Math.max(0, t - w.at) / 1000) * maxSpeed);
      w.at = t;
      const counted = Math.min(metres, w.allowance);
      w.allowance -= counted;
      let pet = w.pets.get(petId);
      if (!pet) w.pets.set(petId, (pet = { metres: 0, saving: false }));
      pet.metres += counted;
      const gain = Math.floor(pet.metres / metresPerBond);
      if (gain < 1 || pet.saving) return 0;
      pet.metres -= gain * metresPerBond;
      pet.saving = true;
      return gain;
    },
    /** The EXP from `add` was stored, or not: then its metres count again with the next step. */
    stored(characterId: string, petId: string, gain: number, ok: boolean) {
      const pet = walkers.get(characterId)?.pets.get(petId);
      if (!pet) return;
      pet.saving = false;
      if (!ok) pet.metres += gain * metresPerBond;
    },
    /** Forgets every pet of the character that is not in `petIds` (released, or at the top bond level). */
    keep(characterId: string, petIds: readonly string[]) {
      const w = walkers.get(characterId);
      if (!w) return;
      for (const id of w.pets.keys()) if (!petIds.includes(id)) w.pets.delete(id);
      if (!w.pets.size) walkers.delete(characterId);
    },
    size: () => walkers.size,
  };
}
