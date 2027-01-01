import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  HUNT_TIME_LIMIT_NOTICE, type CharacterProfile, type DungeonZoneId, type AutoKillSummary,
} from '@moratorium/shared';
import type { DungeonHudSnapshot, HuntScene } from '../game/huntScene';
import { HuntSession, settleKillSummary } from '../hunt/huntSession';
import { PlazaNetworkClient, type HuntResume, type PartyView } from '../network/plazaClient';
import type { SaveStatus } from '../network/saveQueue';
import { useMatching } from './useMatching';
import type { GameCore, ScreenMode } from './core';

/** A hunt changes the character all the time. What is not sent yet is stored on this device. */
const SAVE_PACE_MS = 1000;
const SAVE_PACE_HUNTING_MS = 5000;

interface HuntingParts {
  huntRef: RefObject<HuntSession | null>;
  netRef: RefObject<PlazaNetworkClient | null>;
  dungeonSceneRef: RefObject<HuntScene | null>;
  saveStatus: SaveStatus;
  /** The window for choosing where to hunt. */
  dungeonSelectOpen: boolean;
  setDungeonSelectOpen: (open: boolean) => void;
  setScreen: (screen: ScreenMode) => void;
  setPhotoMode: (on: boolean) => void;
  setRefusal: (refusal: { text: string }) => void;
  /** Light the hunt brought back, for this screen and for everyone. */
  gainLight: (amount: number) => void;
}

/** The hunt going on, and looking for others to hunt with (docs/17-auto-match.md, docs/27-background-hunt.md). */
export function useHunting(
  { session, profileRef, setProfile, mayDo, addNotice, reportQuest }: GameCore,
  { huntRef, netRef, dungeonSceneRef, saveStatus, dungeonSelectOpen, setDungeonSelectOpen, setScreen, setPhotoMode, setRefusal, gainLight }: HuntingParts,
) {
  // The hunt belongs to the app, not to a screen: it goes on in the plaza and behind other tabs (docs/27-background-hunt.md).
  const [hunt, setHunt] = useState<HuntSession | null>(null);
  const endedHuntRef = useRef<HuntSession | null>(null);
  const [preview, setPreview] = useState<CharacterProfile | null>(null);
  const [dungeonHud, setDungeonHud] = useState<DungeonHudSnapshot | null>(null);

  /** One hunt at a time, and not while the server is about to replace the character (a letter, a farm action). */
  const mayStartHunt = (): boolean => {
    if (!mayDo('startHunt')) return false;
    if (!session?.isBusy) return true;
    setRefusal({ text: '방금 한 일을 저장하고 있어요. 잠시 뒤에 다시 눌러 주세요.' });
    return false;
  };
  /**
   * `cheat`: a borrowed character for trying things out; nothing of it is kept. `resumed`: a hunt the server still had
   * (another tab, a reload, a closed tab); it goes on out in the plaza (docs/27-background-hunt.md §3-7).
   */
  const startDungeon = (zoneId: DungeonZoneId, party: PartyView = { others: [], seats: {} }, cheat?: CharacterProfile, resumed?: { alone: boolean }) => {
    if (huntRef.current || !profileRef.current) return false;
    endWait();
    let borrowed = cheat;
    const next = new HuntSession({
      zoneId,
      party,
      getProfile: () => borrowed ?? profileRef.current!,
      setProfile: (change) => {
        if (borrowed) borrowed = change(borrowed);
        else setProfile((prev) => prev && change(prev));
      },
      onLight: (amount) => {
        if (borrowed) return;
        gainLight(amount);
      },
      onKills: (count)=>!borrowed && reportQuest('kills',count),
      onBossKills: (count) => !borrowed && reportQuest('dungeon_clear', count),
      onTick: () => {
        session?.saveIfDue();
        netRef.current?.reconnectIfDue();
      },
      isConnected: () => !session || Boolean(netRef.current?.isConnected),
      send: (message) => netRef.current?.sendParty(message) ?? false,
      leaveParty: () => netRef.current?.leaveParty(),
      loadArt: session && ((id) => session.partyArt(id)),
      onTimeLimit: () => endForTimeLimit(next.engine.huntId ?? undefined),
    });
    huntRef.current = next;
    if (resumed) netRef.current?.resumeDungeon(zoneId, resumed.alone);
    else netRef.current?.enterDungeon(zoneId);
    setHunt(next);
    setPreview(cheat ?? null);
    setDungeonHud(null);
    setDungeonSelectOpen(false);
    setPhotoMode(false);
    if (resumed) {
      next.engine.leaveAlone();
      addNotice('진행 중이던 자동전투를 이어서 해요. 「전투 중」 버튼을 누르면 전투 화면으로 돌아가요.');
    } else setScreen('dungeon');
    return true;
  };
  /** The server still has a hunt of this player and this page has none: go on with it, in the plaza. */
  const resumeHunt = ({ zoneId, party, alone }: HuntResume): boolean => {
    if (!profileRef.current || huntRef.current) return false;
    return startDungeon(zoneId, party, undefined, { alone });
  };
  /**
   * Kills the server made for this player: paid into the running hunt when they are of it, otherwise on their own in
   * the zone they were made in. The next save tells the server; until then it tells them again, and the character's
   * marks skip what was paid.
   */
  const payKillSummary = (summary: AutoKillSummary) => {
    const running = huntRef.current;
    if (running && running.engine.huntId === summary.huntId) return running.applyKillSummary(summary);
    if (!profileRef.current) return;
    const totals = settleKillSummary({
      summary,
      getProfile: () => profileRef.current!,
      setProfile: (change) => setProfile((prev) => prev && change(prev)),
      onLight: (amount) => {
        gainLight(amount);
      },
      onKills: (count)=>reportQuest('kills',count),
      onBossKills: (count) => reportQuest('dungeon_clear', count),
    });
    if (totals) addNotice(`자리를 비운 동안 자동전투로 ${totals.kills}마리를 처치했어요. (골드 +${totals.gold.toLocaleString()} · 경험치 +${totals.exp.toLocaleString()})`);
  };
  /** The run whose time limit was already told here, so the game's own count and the server's are told once. */
  const timeLimitToldRef = useRef<string | null>(null);
  /** The 12 hours are up: the hunt ends as if by hand, everything earned stays. */
  const endForTimeLimit = (huntId?: string) => {
    if (huntRef.current) handleEndHunt();
    if (huntId && timeLimitToldRef.current === huntId) return;
    if (huntId) timeLimitToldRef.current = huntId;
    addNotice(HUNT_TIME_LIMIT_NOTICE);
    setRefusal({ text: HUNT_TIME_LIMIT_NOTICE });
  };
  /** The portal and the dungeon button: back to the fight, or choose where to hunt. */
  const handleEnterDungeon = () => {
    setPhotoMode(false);
    if (huntRef.current) setScreen('dungeon');
    else setDungeonSelectOpen(true);
  };
  /** The character fights on by itself. */
  const handleGoToPlaza = () => {
    huntRef.current?.engine.leaveAlone();
    setScreen('plaza');
  };
  // No answer from the server: hunt alone instead of waiting forever.
  const matching = useMatching({ netRef, online: Boolean(session), raid: false, open: dungeonSelectOpen, mayStart: mayStartHunt, startAlone: (zoneId) => void startDungeon(zoneId) });
  const { endWait } = matching;

  useEffect(() => {
    session?.setPace(hunt ? SAVE_PACE_HUNTING_MS : SAVE_PACE_MS);
  }, [session, hunt]);
  // Another tab or device plays on from the saved state: nothing may be earned here any more.
  useEffect(() => {
    if (saveStatus !== 'stopped') return;
    endWait();
    huntRef.current?.stop();
  }, [saveStatus]);
  useEffect(
    () => () => huntRef.current?.stop(),
    [],
  );

  /** Everything earned already belongs to the character, so there is nothing to settle. */
  const handleEndHunt = () => {
    huntRef.current?.stop();
    // The server may still owe something from a party's hunt; one alone never has anything to come.
    if (huntRef.current?.engine.hadParty) endedHuntRef.current = huntRef.current;
    huntRef.current = null;
    netRef.current?.leaveDungeon();
    setHunt(null);
    setPreview(null);
    setDungeonHud(null);
    setScreen('plaza');
  };
  /** A button of the fight; what it did shows at once. */
  const inFight = (act: (engine: HuntSession['engine']) => void) => () => {
    if (!hunt) return;
    act(hunt.engine);
    dungeonSceneRef.current?.refreshHud();
  };

  return {
    hunt, preview, dungeonHud, setDungeonHud, endedHuntRef, matching, mayStartHunt,
    startDungeon, resumeHunt, payKillSummary, endForTimeLimit, handleEnterDungeon, handleGoToPlaza, handleEndHunt, inFight,
  };
}
