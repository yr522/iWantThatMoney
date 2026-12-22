/** Plaza channels, player blocks and reports, and the weekly raid ranking. */
import type { BossId } from './types.js';

/** The town square is split into this many channels. Inn rooms and dungeons are shared by all of them. */
export const PLAZA_CHANNELS = 4;
export const isPlazaChannel = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= PLAZA_CHANNELS;

export const REPORT_REASONS = {
  abuse: '욕설·비하',
  spam: '도배·광고',
  offensive: '불쾌한 이름·사진',
  other: '기타',
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;
export const REPORT_REASON_IDS = Object.keys(REPORT_REASONS) as ReportReason[];

/** The server refuses to save a character with longer lists, so nothing may grow past these. */
export const BLOCKED_MAX = 200;
export const BOOKMARKS_MAX = 100;

export const RAID_RANK_SIZE = 5;
/** A clear outside this range is not a real run. */
export const RAID_TIME_MIN_SEC = 1;
export const RAID_TIME_MAX_SEC = 3600;

export interface RaidRanking {
  bossId: BossId;
  entries: Array<{ nickname: string; classId: string; clearTimeSec: number; isSelf: boolean }>;
}
