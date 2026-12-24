import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyQuestEvent, countClaimableQuests, parseQuestState, rolloverQuestState, type QuestMetric, type QuestState } from '@moratorium/shared';
import type { OnlineStart } from '../network/online';
import { loadQuests } from './localSave';

/** Daily and weekly quests: progress, and the new day while the page stays open. */
export function useQuestLog(online: OnlineStart | undefined) {
  const [questProgress, setQuestProgress] = useState<QuestState>(() => (online ? parseQuestState(online.quests) : loadQuests()));
  const questRef = useRef(questProgress);
  questRef.current = questProgress;

  const reportQuest = useCallback((metric: QuestMetric, amount = 1) => {
    setQuestProgress((prev) => applyQuestEvent(prev, metric, amount));
  }, []);

  // Daily/weekly rollover (KST) while the page stays open
  useEffect(() => {
    const tick = () => setQuestProgress((prev) => rolloverQuestState(prev));
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const claimableQuests = useMemo(() => countClaimableQuests(questProgress), [questProgress]);

  return { questProgress, setQuestProgress, questRef, reportQuest, claimableQuests };
}
