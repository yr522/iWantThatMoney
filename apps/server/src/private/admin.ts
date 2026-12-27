/** Operator actions. Codes are returned once; the database keeps only their hashes. */
import { eq } from 'drizzle-orm';
import type { Database } from './db/client.js';
import { accounts, characters, invites } from './db/schema.js';
import { assertFreeSeat, normalizeNickname, revokeSessions } from './accounts.js';
import { recordOperator } from './gm.js';
import { removeAnimalsOf } from './ranch.js';
import { hashSecret, newCode } from './secrets.js';

export const INVITE_DAYS = 14;
const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function issueInvites(db: Database, amount: number): Promise<string[]> {
  const codes = Array.from({ length: amount }, () => newCode('DAY'));
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
  await db.insert(invites).values(codes.map((c) => ({ codeHash: hashSecret(c), expiresAt })));
  return codes;
}

/** Accounts without a character have no nickname; they are addressed by the id shown in `accounts`. */
export function listAccounts(db: Database) {
  return db
    .select({ id: accounts.id, nickname: characters.nickname, status: accounts.status, createdAt: accounts.createdAt })
    .from(accounts)
    .leftJoin(characters, eq(characters.accountId, accounts.id))
    .orderBy(accounts.createdAt);
}

/** `player`: a nickname, an account id, or the character id shown in `reports`, which also finds deleted characters. */
async function accountOf(db: Database, player: string): Promise<string> {
  if (UUID_RE.test(player)) {
    const [account] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, player));
    if (account) return account.id;
    const [character] = await db.select({ accountId: characters.accountId, former: characters.formerAccountId }).from(characters).where(eq(characters.id, player));
    const owner = character?.accountId ?? character?.former;
    if (owner) return owner;
  }
  const key = normalizeNickname(player)?.key ?? '';
  const [row] = await db.select({ id: characters.accountId }).from(characters).where(eq(characters.nicknameKey, key));
  if (!row?.id) throw new Error('no such player');
  return row.id;
}

/** For a player who lost the code. Their signed-in devices are signed out. */
export async function resetRecovery(db: Database, player: string): Promise<string> {
  const id = await accountOf(db, player);
  const code = newCode('SOL');
  await db.transaction(async (tx) => {
    await tx.update(accounts).set({ recoveryHash: hashSecret(code) }).where(eq(accounts.id, id));
    await revokeSessions(tx, id);
  });
  return code;
}

/** Blocking frees the seat, so unblocking needs a free one again. It also takes the player's animals off the ranch, and a GM's role for good. */
export async function setBlocked(db: Database, player: string, blocked: boolean, maxPlayers: number): Promise<void> {
  const id = await accountOf(db, player);
  await db.transaction(async (tx) => {
    const [current] = await tx.select({ status: accounts.status, role: accounts.role }).from(accounts).where(eq(accounts.id, id)).for('update');
    if (!blocked && current.status === 'blocked') await assertFreeSeat(tx, maxPlayers);
    await tx.update(accounts).set({ status: blocked ? 'blocked' : 'active' }).where(eq(accounts.id, id));
    if (!blocked) return;
    if (current.role === 'gm') {
      await tx.update(accounts).set({ role: 'player' }).where(eq(accounts.id, id));
      await revokeSessions(tx, id);
      await recordOperator(tx, 'gm_blocked', id);
    }
    const [character] = await tx.select({ id: characters.id }).from(characters).where(eq(characters.accountId, id));
    if (character) await removeAnimalsOf(tx, character.id);
  });
}
