/** Rooms of the inn in the town (docs/19-inn-and-rooms.md). */
export const INN_ROOM_COUNT = 5;
export const INN_HOURS = [1, 2, 3] as const;
export type InnHours = (typeof INN_HOURS)[number];

/** A rented room as the server describes it. Times are left as durations, because clocks differ. */
export interface InnRental {
  room: number;
  ownerId: string;
  owner: string;
  msLeft: number;
}

export interface InnListing extends InnRental {
  /** How many people are inside right now. */
  guests: number;
}

/** Renting was refused: someone was faster, this player already had a room today, or the server could not save it. */
export type InnRefusal = 'taken' | 'used' | 'ended' | 'failed';

export const isInnRoom = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= INN_ROOM_COUNT;
export const isInnHours = (v: unknown): v is InnHours => INN_HOURS.includes(v as InnHours);
