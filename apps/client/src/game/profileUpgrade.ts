import {
  BALANCE_SCHEMA_VERSION, SEASON_0_MAX_LEVEL, maxExpForLevel, migrateGearAndAppearance, migratePotionsV1, normalizeSkillLoadout,
  GEAR_SCHEMA_VERSION, normalizeLegacyClassProfile, normalizeLifeProfile, sanitizeOwnedPets, type CharacterProfile,
} from '@moratorium/shared';

/**
 * Brings a saved character of any earlier version to the current one. Pure but for `nowMs`; callers keep their own
 * backup.
 */
export function upgradeProfile(saved: CharacterProfile, nowMs = Date.now()): CharacterProfile {
  // First: everything after it reads the class (a removed class has no stats or skills).
  const classed = normalizeLegacyClassProfile(saved);
  const p = migratePotionsV1((classed.gearSchemaVersion ?? 1) < GEAR_SCHEMA_VERSION ? migrateGearAndAppearance(classed) : classed);
  const level = Math.max(1, Math.min(SEASON_0_MAX_LEVEL, Math.floor(p.level || 1)));
  const maxExp = maxExpForLevel(level);
  let exp = 0;
  if (level < SEASON_0_MAX_LEVEL) {
    if (p.balanceSchemaVersion !== BALANCE_SCHEMA_VERSION) {
      // Keep the EXP bar at the same ratio when the curve changed.
      const ratio = Math.max(0, Math.min(0.99, Number(p.exp || 0) / Math.max(1, Number(p.maxExp || 1))));
      exp = Math.round(ratio * maxExp);
    } else {
      exp = Math.max(0, Math.min(Math.floor(p.exp || 0), maxExp - 1));
    }
  }
  return normalizeLifeProfile(normalizeSkillLoadout({
    ...p,
    level,
    maxExp,
    exp,
    balanceSchemaVersion: BALANCE_SCHEMA_VERSION,
    honorPoints: Math.max(0, Math.floor(p.honorPoints ?? 0)),
    bossEpicPityCount: Math.max(0, Math.floor(p.bossEpicPityCount ?? 0)),
    lastActiveAt: p.lastActiveAt ?? nowMs,
    // The demo keeps its pet in the save; one from before fullness and bond gets their starting values, and its
    // fullness clock starts now (once: the save keeps it), or it would never get hungry.
    ...(p.pets ? { pets: sanitizeOwnedPets(p.pets).map((pet) => (pet.fullnessAt > 0 ? pet : { ...pet, fullnessAt: nowMs })) } : {}),
  }));
}
