import { randomUUID } from 'node:crypto';
import { and, count, eq, gt, inArray, isNull, ne, sql } from 'drizzle-orm';
import { addTimeAway, createStarterProfile, normalizeAppearance, type StarterClassId } from '@moratorium/shared';
import type { Database } from './db/client.js';
import { accounts, characters, invites, sessions, type StoredProfile } from './db/schema.js';
import { canonicalCode, hashSecret, newCode, newSessionToken } from './secrets.js';

export const SESSION_DAYS = 30;

/** Expected failures, shown to the player as-is. Anything else becomes a generic 500. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
export type Character = typeof characters.$inferSelect;

export interface Session {
  accountId: string;
  expiresAt: Date;
}

/**
 * Lock rule: anything that changes an account, its sessions or its character first locks the account row.
 * A request that was already running when a sign-out or recovery finished is then refused, not applied late.
 */
export async function withLockedSession<T>(db: Database, token: string | undefined, fn: (tx: Tx, accountId: string) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    const found = await findSession(tx, token);
    if (found) {
      await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, found.accountId)).for('update');
      if (await findSession(tx, token)) return fn(tx, found.accountId);
    }
    throw signedOut();
  });
}

export const signedOut = () => new ApiError(401, 'signed_out', '다시 로그인해 주세요.');

/** Held while the number of active accounts is checked and changed, so the last seat is given out once. */
export async function assertFreeSeat(tx: Tx, maxPlayers: number): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('moratorium:seats'))`);
  const [{ total }] = await tx.select({ total: count() }).from(accounts).where(eq(accounts.status, 'active'));
  if (total >= maxPlayers) throw new ApiError(409, 'server_full', '테스트 서버 정원이 모두 찼습니다.');
}

export interface Credentials {
  token: string;
  recoveryCode: string;
  accountId: string;
}

export interface SessionStart {
  token: string;
  accountId: string;
}

async function openSession(tx: Tx, accountId: string): Promise<string> {
  const token = newSessionToken();
  await tx.insert(sessions).values({
    tokenHash: hashSecret(token),
    accountId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
  });
  return token;
}

/** Signs every device of an account out. */
export async function revokeSessions(tx: Tx, accountId: string): Promise<void> {
  await tx.update(sessions).set({ revokedAt: sql`now()` }).where(and(eq(sessions.accountId, accountId), isNull(sessions.revokedAt)));
}

/** Account creation and invite use succeed or fail together. */
export async function signup(db: Database, inviteCode: string, maxPlayers: number): Promise<Credentials> {
  const recoveryCode = newCode('SOL');
  return db.transaction(async (tx) => {
    await assertFreeSeat(tx, maxPlayers);
    const [account] = await tx.insert(accounts).values({ recoveryHash: hashSecret(recoveryCode) }).returning({ id: accounts.id });
    const used = await tx
      .update(invites)
      .set({ usedBy: account.id })
      .where(and(eq(invites.codeHash, hashSecret(canonicalCode(inviteCode))), isNull(invites.usedBy), gt(invites.expiresAt, sql`now()`)))
      .returning({ codeHash: invites.codeHash });
    if (used.length !== 1) throw new ApiError(403, 'invalid_invite', '초대 코드를 확인해 주세요. 이미 사용했거나 만료된 코드일 수 있습니다.');
    return { token: await openSession(tx, account.id), recoveryCode, accountId: account.id };
  });
}

/** Signs in on a device using the existing recovery code without rotating it or revoking other sessions. */
export async function recover(db: Database, code: string): Promise<SessionStart> {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.recoveryHash, hashSecret(canonicalCode(code))), eq(accounts.status, 'active')))
      .for('update');
    if (!account) throw new ApiError(403, 'invalid_recovery', '복구 코드를 확인해 주세요.');
    return { token: await openSession(tx, account.id), accountId: account.id };
  });
}

export async function findSession(db: Database | Tx, token: string | undefined): Promise<Session | null> {
  if (!token || token.length > 128) return null;
  const [row] = await db
    .select({ accountId: sessions.accountId, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(accounts, eq(accounts.id, sessions.accountId))
    .where(
      and(
        eq(sessions.tokenHash, hashSecret(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, sql`now()`),
        eq(accounts.status, 'active'),
      ),
    );
  return row ?? null;
}

/** Codes are shown once, so a signed-in player can replace a lost one (revoking other devices). */
export async function renewRecoveryCode(db: Database, token: string | undefined): Promise<string> {
  const recoveryCode = newCode('SOL');
  return withLockedSession(db, token, async (tx, accountId) => {
    await tx.update(accounts).set({ recoveryHash: hashSecret(recoveryCode) }).where(eq(accounts.id, accountId));
    await tx
      .update(sessions)
      .set({ revokedAt: sql`now()` })
      .where(and(eq(sessions.accountId, accountId), ne(sessions.tokenHash, hashSecret(token!)), isNull(sessions.revokedAt)));
    return recoveryCode;
  });
}

/** Returns the account that was signed out, if the session was still valid. */
export async function logout(db: Database, token: string | undefined): Promise<string | null> {
  return withLockedSession(db, token, async (tx, accountId) => {
    await tx.update(sessions).set({ revokedAt: sql`now()` }).where(eq(sessions.tokenHash, hashSecret(token!)));
    return accountId;
  }).catch((err: unknown) => {
    if (err instanceof ApiError) return null;
    throw err;
  });
}

export async function getCharacter(db: Database | Tx, accountId: string): Promise<Character | null> {
  const [row] = await db.select().from(characters).where(eq(characters.accountId, accountId));
  return row ?? null;
}

/** Letters and digits with single inner spaces. Some "letters" (e.g. the Hangul filler) render as nothing. */
const INVISIBLE_RE = /\p{Default_Ignorable_Code_Point}/u;
const NICKNAME_RE = /^[\p{L}\p{N}]+(?: [\p{L}\p{N}]+)*$/u;

export function normalizeNickname(raw: string): { nickname: string; key: string } | null {
  const nickname = raw.normalize('NFKC').trim();
  const length = [...nickname].length;
  if (length < 2 || length > 12 || nickname.length > 12 || !NICKNAME_RE.test(nickname) || INVISIBLE_RE.test(nickname)) return null;
  return { nickname, key: nickname.toLowerCase().replaceAll(' ', '') };
}

/** Names only the operators could have. "gm" counts at the start or end of a word, so "Sigma" stays possible. */
const RESERVED_NAME_RE = /운영자|관리자|(?<![a-z])gm/;

/** For making and changing a name. Looking someone up takes any name (normalizeNickname). */
export function newNickname(raw: string): { nickname: string; key: string } {
  const name = normalizeNickname(raw);
  if (!name) throw new ApiError(400, 'invalid_nickname', '닉네임은 한글·영문·숫자 2~12자로 정해 주세요.');
  if (RESERVED_NAME_RE.test(name.key) || RESERVED_NAME_RE.test(name.nickname.toLowerCase()) || /gm(?![a-z])/i.test(name.nickname)) throw new ApiError(400, 'invalid_nickname', '운영자로 보일 수 있는 이름은 쓸 수 없습니다.');
  return name;
}

export interface NewCharacter {
  nickname: string;
  bio: string;
  classId: StarterClassId;
  appearance: unknown;
}

export async function createCharacter(db: Database, token: string | undefined, input: NewCharacter): Promise<Character> {
  const name = newNickname(input.nickname);
  const { id: _id, nickname: _nickname, lastActiveAt: _lastActiveAt, letters: _letters, recoveryCode: _code, mailRevision: _revision, ...profile } = createStarterProfile({
    id: '',
    nickname: name.nickname,
    bio: input.bio,
    classId: input.classId,
    appearance: normalizeAppearance(input.appearance, input.classId),
  });
  return withLockedSession(db, token, async (tx, accountId) => {
    if (await getCharacter(tx, accountId)) throw new ApiError(409, 'character_exists', '이미 캐릭터가 있습니다.');
    const [created] = await tx
      .insert(characters)
      .values({ accountId, nickname: name.nickname, nicknameKey: name.key, profile: profile satisfies StoredProfile })
      .onConflictDoNothing({ target: characters.nicknameKey })
      .returning();
    if (!created) throw new ApiError(409, 'nickname_taken', '이미 사용 중인 닉네임입니다.');
    return created;
  });
}

/** Makes the calling tab the only one allowed to change the character. */
export async function startPlay(db: Database, token: string | undefined): Promise<{ playId: string; accountId: string; character: Character; offlineSec: number }> {
  return withLockedSession(db, token, async (tx, accountId) => {
    const [before] = await tx
      .select({ profile: characters.profile, offlineSec: sql<number>`greatest(0, extract(epoch from now() - ${characters.lastSeenAt}))::int` })
      .from(characters)
      .where(eq(characters.accountId, accountId))
      .for('update');
    if (!before) throw new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
    const playId = randomUUID();
    const [character] = await tx
      .update(characters)
      // Persist the accrued time and advance the boundary together, even if this reply is lost.
      .set({ activePlayId: playId, lastSeenAt: sql`now()`, profile: {
        ...before.profile, offlinePendingSec: addTimeAway({ ...before.profile, id: '', nickname: '' }, before.offlineSec).offlinePendingSec ?? 0,
      } })
      .where(eq(characters.accountId, accountId))
      .returning();
    return { playId, accountId, character, offlineSec: before.offlineSec };
  });
}

/** Which of these sessions still belong to the tab allowed to play. One small query for everyone online. */
export async function stillPlaying(db: Database, players: ReadonlyArray<{ tokenHash: string; playId: string }>): Promise<(p: { tokenHash: string; playId: string }) => boolean> {
  const rows = await db
    .select({ tokenHash: sessions.tokenHash, playId: characters.activePlayId })
    .from(sessions)
    .innerJoin(accounts, eq(accounts.id, sessions.accountId))
    .innerJoin(characters, eq(characters.accountId, accounts.id))
    .where(
      and(
        inArray(sessions.tokenHash, players.map((p) => p.tokenHash)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, sql`now()`),
        eq(accounts.status, 'active'),
      ),
    );
  const active = new Map(rows.map((r) => [r.tokenHash, r.playId]));
  return (p) => active.get(p.tokenHash) === p.playId;
}

/** Session and character in one snapshot, only if `playId` is the tab allowed to play right now. */
export async function findActivePlay(db: Database, tokenHash: string, playId: string) {
  const [row] = await db
    .select({ accountId: sessions.accountId, role: accounts.role, character: characters, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(accounts, eq(accounts.id, sessions.accountId))
    .innerJoin(characters, eq(characters.accountId, accounts.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, sql`now()`),
        eq(accounts.status, 'active'),
        sql`${characters.activePlayId}::text = ${playId}`,
      ),
    );
  return row ?? null;
}
