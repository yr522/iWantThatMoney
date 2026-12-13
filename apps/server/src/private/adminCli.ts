import { and, count, eq, isNull, sql } from 'drizzle-orm';
import { issueInvites, listAccounts, resetRecovery, setBlocked } from './admin.js';
import { openDatabase } from './db/client.js';
import { accounts, invites } from './db/schema.js';

async function main([command, arg]: string[]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  const { db, close } = openDatabase(url);
  // Only the server migrates: a lookup from a developer's computer must not change the live database.
  try {
    if (command === 'invite') {
      const amount = Number(arg ?? 1);
      if (!Number.isInteger(amount) || amount < 1 || amount > 40) throw new Error('amount must be 1-40');
      console.log((await issueInvites(db, amount)).join('\n'));
    } else if (command === 'recovery' && arg) console.log(await resetRecovery(db, arg));
    else if ((command === 'block' || command === 'unblock') && arg) {
      await setBlocked(db, arg, command === 'block', Number(process.env.MAX_PLAYERS ?? 5));
      console.log('done (an open plaza connection ends within about 30 seconds)');
    } else if (command === 'accounts') {
      for (const a of await listAccounts(db)) console.log(`${a.id}  ${a.status}  ${a.nickname ?? '(no character)'}`);
    } else if (command === 'status') {
      const [a] = await db.select({ n: count() }).from(accounts).where(eq(accounts.status, 'active'));
      const [i] = await db.select({ n: count() }).from(invites).where(and(isNull(invites.usedBy), sql`${invites.expiresAt} > now()`));
      console.log(`accounts ${a.n}, unused invites ${i.n}`);
    } else throw new Error('usage: admin invite [n] | accounts | status | recovery <nickname or id> | block <nickname or id> | unblock <nickname or id>');
  } finally {
    await close();
  }
}

main(process.argv.slice(2)).catch((err: Error) => {
  console.error('failed:', err.message);
  process.exit(1);
});
