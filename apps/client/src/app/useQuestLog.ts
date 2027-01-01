import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assignDailies, applyQuestEvent, countClaimableQuests, parseQuestState, type QuestMetric, type QuestState } from '@moratorium/shared';
import type { OnlineStart } from '../network/online';
import { loadQuests } from './localSave';

/** Daily and weekly quests: progress, and the new day while the page stays open. */
export function useQuestLog(online: OnlineStart | undefined, owner: string, hasPet: boolean) {
  const offset = online?.questClockOffset ?? 0;
  const now = useCallback(() => Date.now() + offset, [offset]);
  const [raw, setQuestProgress] = useState<QuestState>(() => (online ? parseQuestState(online.quests, now(), hasPet) : loadQuests(hasPet)));
  const questProgress = useMemo(() => assignDailies(raw, owner, hasPet, now()), [raw, owner, hasPet, now]);
  useEffect(() => { if (raw !== questProgress) setQuestProgress(questProgress); }, [raw, questProgress]);
  const questRef = useRef(questProgress);
  questRef.current = questProgress;

  const reportQuest = useCallback((metric: QuestMetric, amount = 1) => {
    const time = now();
    setQuestProgress(prev => applyQuestEvent(assignDailies(prev, owner, hasPet, time), metric, amount, time));
  }, [now, owner, hasPet]);

  // Daily/weekly rollover (KST) while the page stays open
  useEffect(() => {
    const tick = () => setQuestProgress(prev => assignDailies(prev, owner, hasPet, now()));
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [owner, hasPet, now]);

  const claimableQuests = useMemo(() => countClaimableQuests(questProgress), [questProgress]);

  return { questNow: now, questProgress, setQuestProgress, questRef, reportQuest, claimableQuests };
}
