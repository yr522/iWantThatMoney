import { desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { getKstDateKey, type ReportReason } from '@moratorium/shared';
import { ApiError } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characters, reports } from './db/schema.js';

export interface ReportRequest {
  playId: string;
  targetId: string;
  reason: ReportReason;
}

/** Reporting the same player again on the same day changes nothing. */
export function fileReport(
  db: Database, token: string | undefined, req: ReportRequest, chatsOf: (characterId: string) => Array<{ at: number; text: string }>,
): Promise<void> {
  return withActivePlay(db, token, req.playId, async (tx, reporter) => {
    const [target] = await tx.select({ id: characters.id }).from(characters).where(eq(characters.id, req.targetId));
    if (!target || target.id === reporter.id) throw new ApiError(400, 'invalid_target', '신고할 수 없는 대상입니다.');
    await tx
      .insert(reports)
      .values({ reporterId: reporter.id, targetId: target.id, reason: req.reason, chats: chatsOf(target.id), day: getKstDateKey() })
      .onConflictDoNothing();
  });
}

export function listReports(db: Database, limit: number) {
  const reporter = alias(characters, 'reporter');
  const target = alias(characters, 'target');
  return db
    .select({ at: reports.createdAt, reporter: reporter.nickname, target: target.nickname, targetId: target.id, reason: reports.reason, chats: reports.chats })
    .from(reports)
    .innerJoin(reporter, eq(reporter.id, reports.reporterId))
    .innerJoin(target, eq(target.id, reports.targetId))
    .orderBy(desc(reports.createdAt))
    .limit(limit);
}
