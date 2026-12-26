import { and, count, eq, isNull, sql } from 'drizzle-orm';
import { REPORT_REASONS, pauseRanch, resumeRanch } from '@moratorium/shared';
import { issueInvites, listAccounts, resetRecovery, setBlocked } from './admin.js';
import { MAX_PLAYERS } from './config.js';
import { openDatabase } from './db/client.js';
import { accounts, invites } from './db/schema.js';
import { setRanchPaused } from './ranch.js';
import { listReports } from './reports.js';

/** Control and direction characters become visible escapes. */
const printable = (text: string) =>
  text.replace(/[\p{Cc}\p{Cf}\u2028\u2029]/gu, (ch) => `\\u{${ch.codePointAt(0)!.toString(16)}}`);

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
      await setBlocked(db, arg, command === 'block', MAX_PLAYERS);
      console.log('done (an open plaza connection ends within about 30 seconds)');
    } else if (command === 'ranch' && (arg === 'pause' || arg === 'resume')) {
      await setRanchPaused(db, arg === 'pause' ? pauseRanch : resumeRanch);
      console.log(arg === 'pause' ? 'ranch paused: animals neither get hungry nor grow until "ranch resume"' : 'ranch goes on');
    } else if (command === 'accounts') {
      for (const a of await listAccounts(db)) console.log(`${a.id}  ${a.status}  ${a.nickname ?? '(no character)'}`);
    } else if (command === 'reports') {
      const found = await listReports(db, Number(arg) || 20);
      if (!found.length) console.log('no reports');
      for (const r of found) {
        console.log(`${r.at.toISOString()}  ${r.reporter} -> ${r.target} (${r.targetId})  ${REPORT_REASONS[r.reason]}`);
        // Quoted as JSON, so what a player typed can't move the cursor or rewrite lines of this list.
        for (const c of r.chats) console.log(`    ${new Date(c.at).toISOString()}  ${printable(c.text)}`);
      }
    } else if (command === 'status') {
      const [a] = await db.select({ n: count() }).from(accounts).where(eq(accounts.status, 'active'));
      const [i] = await db.select({ n: count() }).from(invites).where(and(isNull(invites.usedBy), sql`${invites.expiresAt} > now()`));
      console.log(`accounts ${a.n}, unused invites ${i.n}`);
    } else throw new Error('usage: admin invite [n] | accounts | status | reports [n] | recovery <nickname or id> | block <nickname or id> | unblock <nickname or id> | ranch pause|resume');
  } finally {
    await close();
  }
}

main(process.argv.slice(2)).catch((err: Error) => {
  console.error('failed:', err.message);
  process.exit(1);
});
