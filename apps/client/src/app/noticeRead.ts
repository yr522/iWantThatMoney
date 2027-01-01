import type { Notice } from '@moratorium/shared';

/** Which version of each notice was seen, by notice number. A changed notice has a higher version, so it is unseen again. */
export type SeenNotices = Record<string, number>;
type Numbered = Pick<Notice, 'no' | 'version'>;

const SEEN_KEY = 'moratorium_notice_seen';
/** Before versions were kept: only the number of the newest notice read. */
const OLD_KEY = 'moratorium_notice_read';

export const hasUnseen = (notices: readonly Numbered[], seen: SeenNotices, oldReadNo = 0) =>
  notices.some((n) => n.version > (seen[n.no] ?? (n.no <= oldReadNo ? 1 : 0)));

/** Notices no longer listed are kept: one may come back when a newer one is taken down. */
export function withSeen(seen: SeenNotices, notices: readonly Numbered[]): SeenNotices {
  const next = { ...seen };
  for (const n of notices) next[n.no] = Math.max(n.version, next[n.no] ?? 0);
  return next;
}

export function parseSeen(raw: string | null): SeenNotices {
  try {
    const kept: unknown = JSON.parse(raw ?? '');
    if (!kept || typeof kept !== 'object' || Array.isArray(kept)) return {};
    return Object.fromEntries(Object.entries(kept).filter((e): e is [string, number] => Number.isInteger(e[1])));
  } catch {
    return {};
  }
}

export function loadSeen(): { seen: SeenNotices; oldReadNo: number } {
  try {
    return { seen: parseSeen(localStorage.getItem(SEEN_KEY)), oldReadNo: Number(localStorage.getItem(OLD_KEY)) || 0 };
  } catch {
    return { seen: {}, oldReadNo: 0 };
  }
}

export function saveSeen(seen: SeenNotices) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Not kept: the mark comes back with the next visit.
  }
}
