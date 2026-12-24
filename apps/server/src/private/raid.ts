import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { RAID_RANK_SIZE, getKstWeekKey, type BossId, type RaidRanking } from '@moratorium/shared';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characters, raidRecords } from './db/schema.js';

/** This week's fastest clears of one boss. */
export async function raidRanking(db: Database, bossId: BossId, selfId: string | undefined): Promise<RaidRanking> {
  const rows = await db
    .select({ id: characters.id, nickname: characters.nickname, classId: sql<string>`${characters.profile}->>'classId'`, ms: raidRecords.clearMs })
    .from(raidRecords)
    .innerJoin(characters, eq(characters.id, raidRecords.characterId))
    .where(and(eq(raidRecords.bossId, bossId), eq(raidRecords.week, getKstWeekKey()), isNull(characters.deletedAt)))
    .orderBy(asc(raidRecords.clearMs), asc(raidRecords.achievedAt))
    .limit(RAID_RANK_SIZE);
  return { bossId, entries: rows.map(({ id, nickname, classId, ms }) => ({ nickname, classId, clearTimeSec: ms / 1000, isSelf: id === selfId })) };
}

/**
 * Keeps the faster of the stored and the new time. The time itself is what the browser measured, like every
 * other result of a fight (docs/20-channels-reports-ranking.md).
 */
export async function recordClear(db: Database, token: string | undefined, req: { playId: string; bossId: BossId; seconds: number }): Promise<RaidRanking> {
  const clearMs = Math.round(req.seconds * 1000);
  const id = await withActivePlay(db, token, req.playId, async (tx, character) => {
    await tx
      .insert(raidRecords)
      .values({ characterId: character.id, bossId: req.bossId, week: getKstWeekKey(), clearMs })
      .onConflictDoUpdate({
        target: [raidRecords.characterId, raidRecords.bossId, raidRecords.week],
        set: { clearMs, achievedAt: sql`now()` },
        setWhere: sql`${raidRecords.clearMs} > ${clearMs}`,
      });
    return character.id;
  });
  return raidRanking(db, req.bossId, id);
}
