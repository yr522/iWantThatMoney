import type { CharacterProfile } from '@moratorium/shared';

export type PlazaEventId = 'attendance';

export interface PlazaEventDef {
  id: PlazaEventId;
  /** Tab name in the event window */
  title: string;
  /** One line on the plaza banner */
  banner: (profile: CharacterProfile) => string;
  hasAlert: (profile: CharacterProfile) => boolean;
}

const todayKey = () => new Date().toISOString().slice(0, 10);

export function attendanceState(profile: CharacterProfile) {
  const claimedToday = profile.lastAttendanceDate === todayKey();
  const claimedDays = profile.attendanceDays ?? 0;
  // After day 7 the cycle restarts, so an unclaimed day shows a fresh board
  const daysDone = !claimedToday && claimedDays >= 7 ? 0 : Math.min(claimedDays, 7);
  return { claimedToday, daysDone, claimable: !claimedToday };
}

/** Active events, in banner order. Add limited-time events here. */
export const PLAZA_EVENTS: readonly PlazaEventDef[] = [
  {
    id: 'attendance',
    title: '7일 출석',
    banner: (p) => {
      const s = attendanceState(p);
      return s.claimable ? `${s.daysDone + 1}일차 보상 받기` : `${s.daysDone}/7일 · 내일 또 만나요`;
    },
    hasAlert: (p) => attendanceState(p).claimable,
  },
];
