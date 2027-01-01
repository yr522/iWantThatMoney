import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import {
  KILL_SUMMARIES_MAX, applyClassReselect, carrySharedLifeExp, keepDailies, paidUpTo, trimKillSummaries, trimKillSummariesBy,
  type ActiveHuntRecord, type AutoKillSummary, type HuntPaidMark, type QuestState, type StarterClassId,
} from '@moratorium/shared';
import { ApiError, newNickname, withLockedSession, type Character, type Tx } from './accounts.js';
import type { Database } from './db/client.js';
import { characters, type StoredProfile } from './db/schema.js';

const noCharacter = () => new ApiError(404, 'no_character', '캐릭터를 먼저 만들어 주세요.');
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
    if (!character) throw noCharacter();
    if (character.activePlayId !== playId) throw replaced();
    return fn(tx, character);
  });
}

/** What life work on the server reads and changes of a character. */
export interface LifeCharacter {
  id: string;
  nickname: string;
  version: number;
  gold: number;
  life: Pick<StoredProfile, 'lifeLevel' | 'lifeExp' | 'lifeLicenses' | 'lifeMaterials'>;
}

/**
 * Like `withActivePlay`, but reads only the fields life work needs: it runs every few seconds per player, and the hosted
 * database bills what is read. `change` replaces those fields and returns the new version. Clearing `lastSaveId` makes
 * an older client save a conflict, as mail does.
 */
export function withActiveLife<T>(
  db: Database, token: string | undefined, playId: string,
  fn: (tx: Tx, me: LifeCharacter, change: (patch: Partial<LifeCharacter['life'] & { gold: number }>) => Promise<number>) => Promise<T>,
): Promise<T> {
  return withLockedSession(db, token, async (tx, accountId) => {
    const [row] = await tx
      .select({
        id: characters.id, nickname: characters.nickname, version: characters.version, activePlayId: characters.activePlayId, gold: field('gold'),
        lifeLevel: field('lifeLevel'), lifeExp: field('lifeExp'), lifeLicenses: field('lifeLicenses'), lifeMaterials: field('lifeMaterials'),
      })
      .from(characters)
      .where(eq(characters.accountId, accountId))
      .for('no key update');
    if (!row) throw noCharacter();
    if (row.activePlayId !== playId) throw replaced();
    const { id, nickname, version, gold, lifeLevel, lifeExp, lifeLicenses, lifeMaterials } = row;
    const life = { lifeLevel: lifeLevel ?? undefined, lifeExp: lifeExp ?? undefined, lifeLicenses: lifeLicenses ?? undefined, lifeMaterials: lifeMaterials ?? undefined };
    return fn(tx, { id, nickname, version, gold: gold ?? 0, life }, async (patch) => {
      const [saved] = await tx
        .update(characters)
        .set({
          profile: sql`${characters.profile} || ${JSON.stringify(patch)}::jsonb`, version: version + 1, lastSaveId: null,
          updatedAt: sql`now()`, lastSeenAt: sql`now()`,
        })
        .where(eq(characters.id, id))
        .returning({ version: characters.version });
      return saved.version;
    });
  });
}

export interface SaveRequest {
  playId: string;
  version: number;
  saveId: string;
  profile: StoredProfile;
  /** Per server-run hunt, the last kill whose reward `profile` includes. */
  hunts?: HuntPaidMark[];
}

export interface SaveResult {
  id: string;
  version: number;
  /** What was stored; absent for a repeated request, which changed nothing. */
  saved?: Pick<Character, 'id' | 'nickname' | 'profile'>;
}

const field = <K extends keyof StoredProfile>(name: K) => sql<StoredProfile[K]>`${characters.profile}->${sql.raw(`'${name}'`)}`;

/**
 * A retry of the last save answers with the current version and changes nothing. Mail clears `lastSaveId`,
 * so an old save can never be mistaken for current after items have moved.
 *
 * A hunting player saves every five seconds, and the hosted database bills what is read from it. So this reads only
 * the fields it compares, never the whole character.
 */
export function saveCharacter(db: Database, token: string | undefined, req: SaveRequest): Promise<SaveResult> {
  return withLockedSession(db, token, async (tx, accountId) => {
    const [current] = await tx
      .select({
        id: characters.id, nickname: characters.nickname, version: characters.version, lastSaveId: characters.lastSaveId,
        activePlayId: characters.activePlayId, activeHunt: characters.activeHunt,
        classId: field('classId'), lifeLevel: field('lifeLevel'), lifeExp: field('lifeExp'), lifeLicenses: field('lifeLicenses'),
      })
      .from(characters)
      .where(eq(characters.accountId, accountId))
      .for('no key update');
    if (!current) throw noCharacter();
    if (current.activePlayId !== req.playId) throw replaced();
    const { id, nickname } = current;
    if (current.lastSaveId === req.saveId) return { id, version: current.version };
    if (current.version !== req.version) throw conflict();
    if (current.classId !== req.profile.classId) throw new ApiError(400, 'invalid_profile', '직업은 바꿀 수 없습니다.');
    let profile = carrySharedLifeExp(current, req.profile);
    const quests = profile.quests as QuestState | undefined;
    // Only a page from before the drawn dailies, or the day they came in: every other save brings its owner along.
    if (quests && !quests.owner) {
      const [stored] = await tx.select({ quests: field('quests') }).from(characters).where(eq(characters.id, id));
      profile = { ...profile, quests: keepDailies(stored.quests, quests) };
    }
    const version = current.version + 1;
    await tx
      .update(characters)
      .set({
        profile, version, lastSaveId: req.saveId, updatedAt: sql`now()`, lastSeenAt: sql`now()`,
        // In the same write as the reward, so a reward and its mark are never stored apart.
        ...(req.hunts?.length && { activeHunt: markHuntPaid(current.activeHunt ?? null, req.hunts) }),
      })
      .where(eq(characters.id, id));
    return { id, version, saved: { id, nickname, profile } };
  });
}

export async function renameCharacter(db: Database, token: string | undefined, playId: string, raw: string): Promise<Character> {
  const name = newNickname(raw);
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

export const alreadyReselected = () => new ApiError(409, 'already_reselected', '이미 직업 재선택을 완료했거나 대상이 아닙니다.');

/**
 * The one free class change after the 2026-12-25 class line-up change. Only a character the migration marked may do it,
 * and only once: the mark goes in the same write. A save can never change the class (saveCharacter).
 * `lastSaveId` is cleared like after mail, so a save made before the change is never taken for a repeat of a newer one.
 */
export function reselectCharacterClass(
  db: Database, token: string | undefined, playId: string, nextClassId: StarterClassId, applyDefaultLook: boolean,
): Promise<Character> {
  return withActivePlay(db, token, playId, async (tx, current) => {
    if (!current.classReselectPending) throw alreadyReselected();
    const profile = applyClassReselect(current.profile, nextClassId, { applyDefaultLook });
    // A run only the database still knows of (the server restarted meanwhile) was fought with the old class: it ends
    // here too, so it is never picked up again. Its unpaid kills stay and are paid by the next save that includes them.
    const hunt = current.activeHunt;
    const activeHunt = hunt && hunt.endedAt === undefined ? mergeHuntRecord(hunt, { ...hunt, endedAt: Date.now() }) : hunt;
    const [saved] = await tx
      .update(characters)
      .set({ profile, activeHunt, classReselectPending: false, version: current.version + 1, lastSaveId: null, updatedAt: sql`now()` })
      .where(eq(characters.id, current.id))
      .returning();
    return saved;
  });
}

/** Current names by character id, for lists that store only ids. Unknown ids are left out. */
export async function nicknamesOf(db: Database, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const rows = await db.select({ id: characters.id, nickname: characters.nickname }).from(characters).where(inArray(characters.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, r.nickname]));
}

export async function touchLastSeen(db: Database, characterId: string): Promise<void> {
  await db.update(characters).set({ lastSeenAt: sql`now()` }).where(eq(characters.id, characterId));
}

/** A record that is over and has nothing left to pay or to tell is gone. */
const tidy = (record: ActiveHuntRecord): ActiveHuntRecord | null =>
  record.endedAt !== undefined && !record.unpaidSummaries?.length && !record.endedReason ? null : record;

/** Without empty fields, so a stored record compares and reads the same however it was made. */
function shaped(record: ActiveHuntRecord, unpaid: AutoKillSummary[]): ActiveHuntRecord {
  const out: ActiveHuntRecord = { ...record, unpaidSummaries: unpaid };
  if (!unpaid.length) delete out.unpaidSummaries;
  if (!out.endedReason) delete out.endedReason;
  return out;
}

/** The record after a save that includes the rewards `marks` name; summaries of every hunt they name are cut. */
export function markHuntPaid(current: ActiveHuntRecord | null, marks: readonly HuntPaidMark[]): ActiveHuntRecord | null {
  if (!current || !marks.length) return current;
  const paidKillN = Math.max(current.paidKillN, paidUpTo(marks, current.huntId));
  return tidy(shaped({ ...current, paidKillN }, trimKillSummariesBy(current.unpaidSummaries, marks)));
}

/**
 * Two writers keep a hunt's record: the running hunt and the saves that pay its kills. Whatever arrives last, a kill
 * once marked paid stays paid, so no stale write can make it be paid again. A new hunt never drops what an earlier one
 * still has to pay: the running hunt knows only its own kills, so earlier hunts' summaries are taken from what is stored.
 */
export function mergeHuntRecord(current: ActiveHuntRecord | null, next: ActiveHuntRecord | null): ActiveHuntRecord | null {
  if (!next) return null;
  const paidKillN = current?.huntId === next.huntId ? Math.max(current.paidKillN, next.paidKillN) : next.paidKillN;
  // The running hunt's own summaries are the newest; earlier hunts' only ever change by a save, so the stored ones count.
  const own = trimKillSummaries(next.unpaidSummaries?.filter((s) => s.huntId === next.huntId), next.huntId, paidKillN);
  const earlier = (current?.unpaidSummaries ?? []).filter((s) => s.huntId !== next.huntId);
  return tidy(shaped({ ...next, paidKillN }, [...earlier, ...own].slice(-KILL_SUMMARIES_MAX)));
}

/** Signed out or blocked: the stored hunt cannot be picked up again. Unpaid kills stay until the next sign-in. */
export async function endStoredHunt(db: Database, characterId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ activeHunt: characters.activeHunt }).from(characters).where(eq(characters.id, characterId)).for('no key update');
    if (!row?.activeHunt || row.activeHunt.endedAt !== undefined) return;
    await tx.update(characters).set({ activeHunt: mergeHuntRecord(row.activeHunt, { ...row.activeHunt, endedAt: Date.now() }) }).where(eq(characters.id, characterId));
  });
}

/** The character of an account, for writes that must wait their turn behind the ones of its hunt. */
export async function characterIdOf(db: Database, accountId: string): Promise<string | undefined> {
  const [row] = await db.select({ id: characters.id }).from(characters).where(eq(characters.accountId, accountId));
  return row?.id;
}

/** The game was told why `huntId` ended; the next one need not be. */
export async function forgetEndReason(db: Database, characterId: string, huntId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ activeHunt: characters.activeHunt }).from(characters).where(eq(characters.id, characterId)).for('no key update');
    const record = row?.activeHunt;
    if (record?.huntId !== huntId || !record.endedReason) return;
    await tx.update(characters).set({ activeHunt: tidy(shaped({ ...record, endedReason: undefined }, record.unpaidSummaries ?? [])) }).where(eq(characters.id, characterId));
  });
}

/** Stores the character's hunt (null: none). Never unmarks a paid kill of the same hunt. A deleted character has none. */
export async function setActiveHunt(db: Database, characterId: string, hunt: ActiveHuntRecord | null): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select({ activeHunt: characters.activeHunt }).from(characters).where(and(eq(characters.id, characterId), isNull(characters.deletedAt))).for('no key update');
    if (!row) return;
    await tx.update(characters).set({ activeHunt: mergeHuntRecord(row.activeHunt ?? null, hunt) }).where(eq(characters.id, characterId));
  });
}
