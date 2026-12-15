/**
 * The weekly boss ranking. Online it is the server's, shared by everyone; the public demo has no server and
 * shows only this browser's own best.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { RAID_TIME_MAX_SEC, RAID_TIME_MIN_SEC, STARTER_CLASSES, getKstWeekKey, type BossId, type CharacterProfile, type RaidRanking, type StarterClassId } from '@moratorium/shared';
import type { RaidRankEntry } from './components/BossRaidHUD';
import type { OnlineSession } from './network/online';

const className = (id: string) => STARTER_CLASSES[id as StarterClassId]?.name ?? '모험가';
const fromServer = (r: RaidRanking): RaidRankEntry[] =>
  r.entries.map((e) => ({ nickname: e.nickname, className: className(e.classId), clearTimeSec: e.clearTimeSec, isSelf: e.isSelf }));

const localKey = (bossId: BossId) => `moratorium_raid_best_v2:${bossId}:${getKstWeekKey()}`;
function localBoard(bossId: BossId): RaidRankEntry[] {
  try {
    const best = JSON.parse(localStorage.getItem(localKey(bossId)) ?? 'null') as RaidRankEntry | null;
    return best ? [best] : [];
  } catch {
    return [];
  }
}

export function useRaidRanking(session: OnlineSession | undefined, bossId: BossId, visible: boolean, onFailed: (message: string) => void) {
  const [board, setBoard] = useState<{ bossId: BossId; entries: RaidRankEntry[] }>({ bossId, entries: [] });

  /** Only the answer to the newest question is shown: a slow one must not undo a fresher board. */
  const asked = useRef(0);

  useEffect(() => {
    if (!visible) return;
    if (!session) return setBoard({ bossId, entries: localBoard(bossId) });
    const ticket = ++asked.current;
    // Without an answer the list just stays empty; opening the window again asks again.
    session.raidRanking(bossId).then(
      (r) => void (ticket === asked.current && setBoard({ bossId, entries: fromServer(r) })),
      () => {},
    );
  }, [session, bossId, visible]);

  const record = useCallback((profile: CharacterProfile, clearSec: number) => {
    if (!(clearSec >= RAID_TIME_MIN_SEC && clearSec <= RAID_TIME_MAX_SEC)) return;
    if (session) {
      const ticket = ++asked.current;
      session.recordRaidClear(bossId, clearSec).then(
        (r) => void (ticket === asked.current && setBoard({ bossId, entries: fromServer(r) })),
        () => onFailed('보스 기록을 랭킹에 올리지 못했어요.'),
      );
      return;
    }
    const best = Math.min(clearSec, ...localBoard(bossId).map((e) => e.clearTimeSec));
    const entry = { nickname: profile.nickname, className: className(profile.classId), clearTimeSec: best, isSelf: true };
    try {
      localStorage.setItem(localKey(bossId), JSON.stringify(entry));
    } catch {
      // Storage disabled: the record lasts for this visit only.
    }
    setBoard({ bossId, entries: [entry] });
  }, [session, bossId, onFailed]);

  return [board.bossId === bossId ? board.entries : [], record] as const;
}
