/** GM accounts, notices and the megaphone (docs/36-gm-account-plan.md). */
import { isDeepStrictEqual } from 'node:util';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import {
  MEGAPHONE_MAX, NOTICE_BODY_MAX, NOTICE_LIST_MAX, NOTICE_TITLE_MAX, cleanMegaphone, cleanNoticeBody, cleanNoticeTitle,
  type MegaphoneCall, type Notice,
} from '@moratorium/shared';
import { ApiError, revokeSessions, type Character, type Tx } from './accounts.js';
import { withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { accounts, characters, gmActions, notices } from './db/schema.js';
import { KeyedLimiter } from './rateLimit.js';
import { hashSecret, newCode } from './secrets.js';

export type GmAction = 'megaphone' | 'notice_create' | 'notice_update' | 'notice_remove';

export interface GmRequest {
  playId: string;
  requestId: string;
}

interface Done<T> {
  answer: T;
  /** False when this request had already been carried out: the stored answer is given again and nothing is announced. */
  fresh: boolean;
}

/** Players are not told that something is here. */
const notFound = () => new ApiError(404, 'not_found', '찾을 수 없습니다.');
const invalid = (message: string) => new ApiError(400, 'invalid_request', message);
// 400 rather than 409, which tells the game that this tab is outdated.
const noticeConflict = () => new ApiError(400, 'notice_conflict', '그사이 다른 곳에서 바뀐 공지예요. 목록을 새로 읽었으니 확인해 주세요.');

export async function isGm(db: Database | Tx, accountId: string): Promise<boolean> {
  const [row] = await db.select({ role: accounts.role }).from(accounts).where(eq(accounts.id, accountId));
  return row?.role === 'gm';
}

/**
 * The only way to anything a GM does. The account is locked first, so a GM removed before this got the lock is refused,
 * and the same request sent twice runs once. The work and its record are stored together or not at all.
 */
async function withGm<T extends object>(
  db: Database, token: string | undefined, req: GmRequest, action: GmAction, request: object,
  run: (tx: Tx, gm: Character, accountId: string) => Promise<{ answer: T; noticeNo?: number }>,
): Promise<Done<T>> {
  return withActivePlay(db, token, req.playId, async (tx, gm) => {
    const accountId = gm.accountId!;
    if (!(await isGm(tx, accountId))) throw notFound();
    const [seen] = await tx.select().from(gmActions).where(and(eq(gmActions.accountId, accountId), eq(gmActions.requestId, req.requestId)));
    if (seen) {
      if (seen.action !== action || !isDeepStrictEqual(seen.request, request)) throw new ApiError(400, 'request_id_reused', '이미 처리한 요청이에요. 다시 시도해 주세요.');
      return { answer: seen.response as T, fresh: false };
    }
    const { answer, noticeNo } = await run(tx, gm, accountId);
    await tx.insert(gmActions).values({ actor: 'gm', accountId, action, noticeNo, request, response: answer, requestId: req.requestId });
    return { answer, fresh: true };
  });
}

export function createMegaphone() {
  const calls = new KeyedLimiter(1 / 10, 3);
  return (db: Database, token: string | undefined, req: GmRequest & { text: string }): Promise<Done<MegaphoneCall>> => {
    const text = cleanMegaphone(req.text);
    if (!text) throw invalid(`확성기는 한 줄, 1~${MEGAPHONE_MAX}자로 써 주세요.`);
    return withGm(db, token, req, 'megaphone', { text }, async (_tx, gm, accountId) => {
      // After the check for a repeat: asking again for an answer that got lost costs nothing.
      if (!calls.take(accountId)) throw new ApiError(429, 'rate_limited', '확성기를 너무 자주 썼어요. 잠시 후 다시 시도해 주세요.');
      return { answer: { id: req.requestId, name: gm.nickname, text } };
    });
  };
}

const noticeFields = {
  no: notices.no, title: notices.title, body: notices.body, pinned: notices.pinned, version: notices.version,
  createdAt: notices.createdAt, updatedAt: notices.updatedAt,
};
const toNotice = (n: Pick<typeof notices.$inferSelect, keyof typeof noticeFields>): Notice => ({
  ...n, createdAt: n.createdAt.toISOString(), updatedAt: n.updatedAt?.toISOString() ?? null,
});

export async function listNotices(db: Database): Promise<Notice[]> {
  const rows = await db.select(noticeFields).from(notices).where(isNull(notices.removedAt)).orderBy(desc(notices.pinned), desc(notices.no)).limit(NOTICE_LIST_MAX);
  return rows.map(toNotice);
}

export interface NoticeText {
  title: string;
  body: string;
  pinned: boolean;
}

function checkedText({ title: rawTitle, body: rawBody, pinned }: NoticeText): NoticeText {
  const title = cleanNoticeTitle(rawTitle);
  const body = cleanNoticeBody(rawBody);
  if (!title) throw invalid(`제목은 1~${NOTICE_TITLE_MAX}자로 써 주세요.`);
  if (!body) throw invalid(`내용은 1~${NOTICE_BODY_MAX.toLocaleString()}자로 써 주세요.`);
  return { title, body, pinned };
}

export function createNotice(db: Database, token: string | undefined, req: GmRequest & NoticeText): Promise<Done<Notice>> {
  const text = checkedText(req);
  return withGm(db, token, req, 'notice_create', text, async (tx, _gm, authorId) => {
    const [made] = await tx.insert(notices).values({ ...text, authorId }).returning(noticeFields);
    return { answer: toNotice(made), noticeNo: made.no };
  });
}

interface NoticeTarget {
  no: number;
  version: number;
}
const standing = ({ no, version }: NoticeTarget) => and(eq(notices.no, no), eq(notices.version, version), isNull(notices.removedAt));

export function updateNotice(db: Database, token: string | undefined, req: GmRequest & NoticeTarget & NoticeText): Promise<Done<Notice>> {
  const text = checkedText(req);
  const { no, version } = req;
  return withGm(db, token, req, 'notice_update', { no, version, ...text }, async (tx) => {
    const [changed] = await tx.update(notices).set({ ...text, version: version + 1, updatedAt: sql`now()` }).where(standing(req)).returning(noticeFields);
    if (!changed) throw noticeConflict();
    return { answer: toNotice(changed), noticeNo: no };
  });
}

/** Hidden, not deleted: `gm log` still finds what it said. */
export function removeNotice(db: Database, token: string | undefined, req: GmRequest & NoticeTarget): Promise<Done<{ no: number }>> {
  const { no, version } = req;
  return withGm(db, token, req, 'notice_remove', { no, version }, async (tx) => {
    const removed = await tx.update(notices).set({ version: version + 1, removedAt: sql`now()` }).where(standing(req)).returning({ no: notices.no });
    if (!removed.length) throw noticeConflict();
    return { answer: { no }, noticeNo: no };
  });
}

/**
 * Operator only (adminCli.ts). Making or unmaking a GM also signs every device out and swaps the recovery code, so
 * nothing that leaked before keeps or gains the role. Returns the new code, or null when nothing had to change.
 */
export async function setGm(db: Database, accountId: string, gm: boolean): Promise<string | null> {
  const recoveryCode = newCode('SOL');
  return db.transaction(async (tx) => {
    const [account] = await tx.select({ role: accounts.role, status: accounts.status }).from(accounts).where(eq(accounts.id, accountId)).for('update');
    if (!account) throw new Error('no such account');
    if ((account.role === 'gm') === gm) return null;
    if (gm && account.status !== 'active') throw new Error('this account is blocked');
    await tx.update(accounts).set({ role: gm ? 'gm' : 'player', recoveryHash: hashSecret(recoveryCode) }).where(eq(accounts.id, accountId));
    await revokeSessions(tx, accountId);
    await recordOperator(tx, gm ? 'gm_add' : 'gm_remove', accountId);
    return recoveryCode;
  });
}

export const recordOperator = (tx: Tx, action: 'gm_add' | 'gm_remove' | 'gm_blocked', targetAccountId: string) =>
  tx.insert(gmActions).values({ actor: 'operator', action, targetAccountId });

export const listGms = (db: Database) =>
  db
    .select({ id: accounts.id, nickname: characters.nickname, status: accounts.status })
    .from(accounts)
    .leftJoin(characters, eq(characters.accountId, accounts.id))
    .where(eq(accounts.role, 'gm'));

export const listGmActions = (db: Database, limit: number) => db.select().from(gmActions).orderBy(desc(gmActions.id)).limit(limit);
