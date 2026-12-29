import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { INBOX_MAX, composeLetter, receiveItems, type CharacterProfile, type Draft, type Letter } from '@moratorium/shared';
import { ApiError, normalizeNickname, type Character, type Tx } from './accounts.js';
import { conflict, withActivePlay } from './characters.js';
import type { Database } from './db/client.js';
import { characters, letters, type StoredProfile } from './db/schema.js';

export interface MailResult {
  character: Character;
  letters: Letter[];
  /** Account to notify about a new letter. */
  recipientAccountId?: string;
}

const playerProfile = (c: Character): CharacterProfile => ({ ...c.profile, id: c.id, nickname: c.nickname });

function storedProfile(p: CharacterProfile): StoredProfile {
  const { id: _id, nickname: _nickname, letters: _letters, recoveryCode: _code, mailRevision: _revision, lastActiveAt: _lastActiveAt, ...rest } = p;
  return rest;
}

/** The shared mail rules report problems as plain errors with a message for the player. */
function applyRule<T>(fn: () => T): T {
  try {
    return fn();
  } catch (err) {
    throw new ApiError(400, 'mail_rejected', err instanceof Error && err.constructor === Error ? err.message : '편지를 처리하지 못했습니다.');
  }
}

export async function listLetters(db: Database | Tx, characterId: string): Promise<Letter[]> {
  const sender = alias(characters, 'sender');
  const recipient = alias(characters, 'recipient');
  const rows = await db
    .select({ letter: letters, from: sender.nickname, to: recipient.nickname })
    .from(letters)
    .innerJoin(sender, eq(sender.id, letters.senderId))
    .innerJoin(recipient, eq(recipient.id, letters.recipientId))
    .where(and(eq(letters.recipientId, characterId), isNull(letters.deletedAt)))
    .orderBy(desc(letters.createdAt))
    .limit(INBOX_MAX);
  return rows.map(({ letter: l, from, to }) => ({
    id: l.id, from, to, title: l.title, body: l.body, paper: l.paper, items: l.items, at: l.createdAt.getTime(), claimed: l.claimedAt !== null,
  }));
}

/** Replaces the profile after items moved. Clearing `lastSaveId` makes any older save a conflict. */
async function storeItems(tx: Tx, current: Character, next: CharacterProfile): Promise<Character> {
  const [saved] = await tx
    .update(characters)
    .set({ profile: storedProfile(next), version: current.version + 1, lastSaveId: null, updatedAt: sql`now()`, lastSeenAt: sql`now()` })
    .where(eq(characters.id, current.id))
    .returning();
  return saved;
}

export async function resolveRecipient(db: Database, token: string | undefined, playId: string, to: string) {
  return withActivePlay(db, token, playId, async tx => {
    const key = normalizeNickname(to)?.key;
    const [target] = key ? await tx.select({ recipientId: characters.id }).from(characters).where(eq(characters.nicknameKey, key)) : [];
    if (!target) throw new ApiError(400, 'no_recipient', '받는 분을 찾을 수 없습니다.');
    return target;
  });
}

export interface SendRequest {
  recipientId: string;
  playId: string;
  version: number;
  sendKey: string;
  draft: Draft;
}

export async function sendLetter(db: Database, token: string | undefined, req: SendRequest, attachmentsEnabled: boolean): Promise<MailResult> {
  const key = normalizeNickname(req.draft.to)?.key;

  return withActivePlay(db, token, req.playId, async (tx, sender) => {
    const [already] = await tx
      .select({ id: letters.id })
      .from(letters)
      .where(and(eq(letters.senderId, sender.id), eq(letters.sendKey, req.sendKey)));
    if (already) {
      const [sent] = await tx.select().from(letters).where(eq(letters.id, already.id));
      if (sent.recipientId !== req.recipientId || sent.title !== req.draft.title.trim() ||
          sent.body !== req.draft.body.trim() || sent.paper !== req.draft.paper ||
          sent.items.length !== req.draft.items.length || sent.items.some((item, i) =>
            item.key !== req.draft.items[i].key || item.qty !== req.draft.items[i].qty)) {
        throw new ApiError(400, 'key_reused', '기존 편지와 내용이 다릅니다.');
      }
      return { character: sender, letters: await listLetters(tx, sender.id) };
    }

    if (sender.version !== req.version) throw conflict();
    if (!attachmentsEnabled && req.draft.items.length) throw new ApiError(400, 'attachments_off', '지금은 아이템을 첨부할 수 없습니다.');
    const recipient = req.recipientId === sender.id ? sender :
      (await tx.select().from(characters).where(eq(characters.id, req.recipientId)).for('key share'))[0];
    // Locked above, so a recipient renamed or deleted at this moment is seen here instead of swallowing the items.
    if (!recipient || recipient.deletedAt || recipient.nicknameKey !== key) throw new ApiError(400, 'no_recipient', '받는 분을 찾을 수 없습니다. 닉네임을 확인해 주세요.');

    // One letter at a time per inbox, so simultaneous senders can't overfill it.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`inbox:${recipient.id}`}, 0))`);
    const [{ total }] = await tx
      .select({ total: count() })
      .from(letters)
      .where(and(eq(letters.recipientId, recipient.id), isNull(letters.deletedAt)));
    if (total >= INBOX_MAX) throw new ApiError(400, 'inbox_full', '받는 분의 편지함이 가득 찼습니다.');

    const composed = applyRule(() =>
      composeLetter(playerProfile(sender), playerProfile(recipient), { ...req.draft, to: recipient.nickname }, '', 0),
    );
    const { title, body, paper, items } = composed.letter;
    await tx.execute(sql`select set_config('game.reason','mail_send',true), set_config('game.reference',${req.sendKey},true)`);
    const character = await storeItems(tx, sender, composed.sender);
    await tx.insert(letters).values({ senderId: sender.id, recipientId: recipient.id, sendKey: req.sendKey, title, body, paper, items });
    return { character, letters: await listLetters(tx, sender.id), recipientAccountId: recipient.accountId ?? undefined };
  });
}

export interface LetterRequest {
  playId: string;
  version: number;
  letterId: string;
}

/** Repeating a claim that already succeeded returns the current state instead of adding items twice. */
export function claimLetter(db: Database, token: string | undefined, req: LetterRequest): Promise<MailResult> {
  return withActivePlay(db, token, req.playId, async (tx, current) => {
    const letter = await ownLetter(tx, current.id, req.letterId);
    if (letter.claimedAt) return { character: current, letters: await listLetters(tx, current.id) };
    if (current.version !== req.version) throw conflict();
    if (letter.deletedAt || !letter.items.length) throw new ApiError(400, 'mail_rejected', '첨부 상태를 확인해 주세요.');
    const next = applyRule(() => receiveItems(playerProfile(current), letter.items));
    await tx.update(letters).set({ claimedAt: sql`now()` }).where(eq(letters.id, letter.id));
    await tx.execute(sql`select set_config('game.reason','mail_claim',true), set_config('game.reference',${letter.id},true)`);
    const character = await storeItems(tx, current, next);
    return { character, letters: await listLetters(tx, current.id) };
  });
}

export function removeLetter(db: Database, token: string | undefined, req: Omit<LetterRequest, 'version'>): Promise<MailResult> {
  return withActivePlay(db, token, req.playId, async (tx, current) => {
    const letter = await ownLetter(tx, current.id, req.letterId);
    if (!letter.claimedAt && letter.items.length) throw new ApiError(400, 'mail_rejected', '첨부를 먼저 받아 주세요.');
    if (!letter.deletedAt) await tx.update(letters).set({ deletedAt: sql`now()` }).where(eq(letters.id, letter.id));
    return { character: current, letters: await listLetters(tx, current.id) };
  });
}

async function ownLetter(tx: Tx, recipientId: string, letterId: string) {
  const [letter] = await tx.select().from(letters).where(and(eq(letters.id, letterId), eq(letters.recipientId, recipientId)));
  if (!letter) throw new ApiError(404, 'no_letter', '편지를 찾지 못했습니다.');
  return letter;
}
