import { and, eq, gt, or, sql } from 'drizzle-orm';
import { getKstDateKey, msUntilQuestReset, type InnHours, type InnRefusal, type InnRental } from '@moratorium/shared';
import type { Tx } from './accounts.js';
import type { Database } from './db/client.js';
import { characters, innRentals } from './db/schema.js';

const HOUR_MS = 3_600_000;
/** Serialises renting, also while two servers overlap during a deploy. */
const RENT_LOCK = 720_501;

const lockRenting = (tx: Tx) => tx.execute(sql`select pg_advisory_xact_lock(${RENT_LOCK})`);

/** Ends what a character that is being deleted still rents, also a rental made at this very moment. */
export async function endRentals(tx: Tx, characterId: string): Promise<void> {
  await lockRenting(tx);
  await tx
    .update(innRentals)
    .set({ endsAt: sql`greatest(now(), ${innRentals.startsAt} + interval '1 millisecond')` })
    .where(and(eq(innRentals.characterId, characterId), gt(innRentals.endsAt, sql`now()`)));
}

interface Deps {
  db: Database;
  hourMs?: number;
  onEnded: (room: number) => void;
}

interface Rental {
  ownerId: string;
  owner: string;
  endsAt: number;
  timer: NodeJS.Timeout;
}

/** Who rents which room. The database is the truth; memory only answers quickly and ends rentals on time. */
export function createInn({ db, hourMs = HOUR_MS, onEnded }: Deps) {
  const rentals = new Map<number, Rental>();
  /** When a character may rent again: after the day of the last rental, and never while it still runs. */
  const againAt = new Map<string, number>();

  function remember(row: { room: number; characterId: string; startsAt: Date; endsAt: Date }, owner: string) {
    const starts = row.startsAt.getTime();
    const endsAt = row.endsAt.getTime();
    for (const [id, at] of againAt) if (at <= Date.now()) againAt.delete(id);
    againAt.set(row.characterId, Math.max(endsAt, starts + msUntilQuestReset('daily', starts)));
    if (endsAt <= Date.now()) return;
    clearTimeout(rentals.get(row.room)?.timer);
    const rental: Rental = {
      ownerId: row.characterId,
      owner,
      endsAt,
      timer: setTimeout(() => {
        if (rentals.get(row.room) !== rental) return;
        rentals.delete(row.room);
        onEnded(row.room);
      }, endsAt - Date.now()),
    };
    rentals.set(row.room, rental);
  }

  async function load() {
    const now = new Date();
    const rows = await db
      .select({ rental: innRentals, owner: characters.nickname })
      .from(innRentals)
      .innerJoin(characters, eq(characters.id, innRentals.characterId))
      .where(or(gt(innRentals.endsAt, now), eq(innRentals.day, getKstDateKey(now.getTime()))))
      .orderBy(innRentals.startsAt);
    for (const { rental, owner } of rows) remember(rental, owner);
  }

  return {
    load,
    get(room: number): InnRental | undefined {
      const r = rentals.get(room);
      return r && { room, ownerId: r.ownerId, owner: r.owner, msLeft: Math.max(0, r.endsAt - Date.now()) };
    },
    rooms: () => [...rentals.keys()].sort((a, b) => a - b),
    /** How long until this character may rent; 0 when it may now. */
    waitMs: (characterId: string) => Math.max(0, (againAt.get(characterId) ?? 0) - Date.now()),
    renamed(characterId: string, nickname: string) {
      for (const r of rentals.values()) if (r.ownerId === characterId) r.owner = nickname;
    },
    /** Its renter is gone: the room is free at once. The database was already changed. */
    release(characterId: string) {
      againAt.delete(characterId);
      for (const [room, r] of rentals) {
        if (r.ownerId !== characterId) continue;
        clearTimeout(r.timer);
        rentals.delete(room);
        onEnded(room);
      }
    },
    async rent(characterId: string, nickname: string, room: number, hours: InnHours): Promise<InnRefusal | undefined> {
      const result = await db.transaction(async (tx) => {
        await lockRenting(tx);
        const [renter] = await tx.select({ deletedAt: characters.deletedAt }).from(characters).where(eq(characters.id, characterId));
        // Deleted while this waited; nobody is left to read the answer.
        if (!renter || renter.deletedAt) return 'used';
        const startsAt = new Date();
        const day = getKstDateKey(startsAt.getTime());
        const rows = await tx.select().from(innRentals).where(or(gt(innRentals.endsAt, startsAt), eq(innRentals.day, day)));
        if (rows.some((r) => r.characterId === characterId)) return 'used';
        if (rows.some((r) => r.room === room && r.endsAt > startsAt)) return 'taken';
        const [row] = await tx
          .insert(innRentals)
          .values({ room, characterId, day, startsAt, endsAt: new Date(startsAt.getTime() + hours * hourMs) })
          .returning();
        return row;
      });
      if (typeof result !== 'string') {
        remember(result, nickname);
        return undefined;
      }
      // Refused although the player saw it as free: another server process may have rented it out.
      await load();
      return result;
    },
    close() {
      for (const r of rentals.values()) clearTimeout(r.timer);
      rentals.clear();
    },
  };
}
