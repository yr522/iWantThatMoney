import { attendanceState, type CharacterProfile } from '@moratorium/shared';

export type PlazaEventId = 'attendance';

export interface PlazaEventDef {
  id: PlazaEventId;
  /** Tab name in the event window */
  title: string;
  hasAlert: (profile: CharacterProfile) => boolean;
}

/** Active events, in tab order. Add limited-time events here. */
export const PLAZA_EVENTS: readonly PlazaEventDef[] = [
  {
    id: 'attendance',
    title: '출석',
    hasAlert: (p) => attendanceState(p).claimable,
  },
];
