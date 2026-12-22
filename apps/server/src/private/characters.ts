import { eq, inArray, sql } from 'drizzle-orm';
import { carrySharedLifeExp } from '@moratorium/shared';
import { ApiError, normalizeNickname, withLockedSession, type Character, type Tx } from './accounts.js';
import type { Database } from './db/client.js';
import { characters, type StoredProfile } from './db/schema.js';

export const replaced = () => new ApiError(409, 'replaced', '다른 탭이나 기기에서 플레이 중입니다.');
export const conflict = () => new ApiError(409, 'conflict', '서버에 더 최근 저장이 있습니다.');

/** Runs `fn` with the caller's character locked, only for the tab that is currently playing. */
export function withActivePlay<T>(
  db: Database, token: string | undefined, playId: string, fn: (tx: Tx, character: Character) => Promise<T>,
): Promise<T> {
  return withLockedSession(db, token, async (tx, accountId) => {
    // Not a plain FOR UPDATE: sending a letter references the recipient's row, and two players writing to
    // each other would deadlock on it.
    const [character] = await tx.select().from(characters).where(eq(characters.accountId, accountId)).for('no key update');
    if (!character) throw new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
    if (character.activePlayId !== playId) throw replaced();
    return fn(tx, character);
  });
}

export interface SaveRequest {
  playId: string;
  version: number;
  saveId: string;
  profile: StoredProfile;
}

/**
 * A retry of the last save answers with the current version and changes nothing. Mail clears `lastSaveId`,
 * so an old save can never be mistaken for current after items have moved.
 */
export function saveCharacter(db: Database, token: string | undefined, req: SaveRequest): Promise<Character> {
  return withActivePlay(db, token, req.playId, async (tx, current) => {
    if (current.lastSaveId === req.saveId) return current;
    if (current.version !== req.version) throw conflict();
    if (current.profile.classId !== req.profile.classId) throw new ApiError(400, 'invalid_profile', '직업은 바꿀 수 없습니다.');
    const [saved] = await tx
      .update(characters)
      .set({ profile: carrySharedLifeExp(current.profile, req.profile), version: current.version + 1, lastSaveId: req.saveId, updatedAt: sql`now()`, lastSeenAt: sql`now()` })
      .where(eq(characters.id, current.id))
      .returning();
    return saved;
  });
}

export function renameCharacter(db: Database, token: string | undefined, playId: string, raw: string): Promise<Character> {
  const name = normalizeNickname(raw);
  if (!name) throw new ApiError(400, 'invalid_nickname', '닉네임은 한글·영문·숫자 2~12자로 정해 주세요.');
  return withActivePlay(db, token, playId, async (tx, current) => {
    const [taken] = await tx.select({ id: characters.id }).from(characters).where(eq(characters.nicknameKey, name.key));
    if (taken && taken.id !== current.id) throw nicknameTaken();
    const [saved] = await tx
      .update(characters)
      .set({ nickname: name.nickname, nicknameKey: name.key })
      .where(eq(characters.id, current.id))
      .returning();
    return saved;
  }).catch((err: unknown) => {
    // Two players choosing the same name at once: the unique index decides.
    if ((err as { cause?: { code?: string } })?.cause?.code === '23505') throw nicknameTaken();
    throw err;
  });
}

const nicknameTaken = () => new ApiError(409, 'nickname_taken', '이미 사용 중인 닉네임입니다.');

/** Current names by character id, for lists that store only ids. Unknown ids are left out. */
export async function nicknamesOf(db: Database, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const rows = await db.select({ id: characters.id, nickname: characters.nickname }).from(characters).where(inArray(characters.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, r.nickname]));
}

export async function touchLastSeen(db: Database, characterId: string): Promise<void> {
  await db.update(characters).set({ lastSeenAt: sql`now()` }).where(eq(characters.id, characterId));
}
