import type { RefObject, SetStateAction } from 'react';
import type { CharacterProfile, EconomyAction, EconomyOutcome, GameAction, QuestMetric } from '@moratorium/shared';
import type { OnlineSession } from '../network/online';

export type SetProfile = (change: SetStateAction<CharacterProfile | null>) => void;

/** What nearly every part of the game needs. Made once in App.tsx and handed to the hooks in this folder. */
export interface GameCore {
  /** Only on the private server; the demo has none. */
  session: OnlineSession | undefined;
  /** As last drawn. For a decision, read `profileRef`. */
  profile: CharacterProfile | null;
  command: (action: EconomyAction) => Promise<EconomyOutcome | null>;
  /** As it is right now. */
  profileRef: RefObject<CharacterProfile | null>;
  setProfile: SetProfile;
  /** Does one of the shared character actions; false when it was not possible and nothing changed. */
  act: (action: (p: CharacterProfile) => CharacterProfile | null) => boolean;
  /** Whether `action` is possible right now, by the table in shared/huntPolicy.ts. Says so when it is not. */
  mayDo: (action: GameAction) => boolean;
  /** A line from the game in the chat window. */
  addNotice: (text: string) => void;
  reportQuest: (metric: QuestMetric, amount?: number) => void;
}

export type ScreenMode = 'title' | 'plaza' | 'dungeon' | 'boss' | 'practice';
