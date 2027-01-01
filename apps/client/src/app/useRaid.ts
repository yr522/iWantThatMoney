import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import {
  RaidReader, normalizePotionSettings, adjustPotionStock, computeCharacterStats, payRaidReward, RAID_DEPARTURE_SEC, RAID_ZONE_ID,
  type CharacterProfile, type ChatMessage, type PartySize, type PlazaPlayerSnapshot, type RaidResult, type RaidReward,
} from '@moratorium/shared';
import type { CustomArt } from '../game/customArt';
import type { RaidField, RaidMate, RaidView } from '../game/forestRaid/raidField';
import { LocalRaid, NetRaid, type RaidLink } from '../game/forestRaid/raidLink';
import type { Practice3DScene } from '../game/Practice3DScene';
import type { PracticeHudSnapshot } from '../game/PracticeScene';
import { PotionController } from '../game/potionController';
import type { PlazaNetworkClient, RaidStart } from '../network/plazaClient';
import type { SaveStatus } from '../network/saveQueue';
import type { GameCore, ScreenMode } from './core';
import { useMatching } from './useMatching';

const SAY_MS = 5000;
/** The result opens this long after the last blow at the latest, also if the film never got to its end here. */
const RESULT_MS = (RAID_DEPARTURE_SEC + 1.5) * 1000;

/** One run of 수동 던전, from the moment it starts until this player leaves. */
export interface RaidRun {
  id: string;
  link: RaidLink;
  /** Everyone else who came along, also those who left since. */
  mates: RaidMate[];
}

/** How it ended. `reward`: null when it was taken before, as after a reload. */
export interface RaidOutcome {
  result: RaidResult;
  reward: RaidReward | null;
  /** Nothing is waited for any more: the film had its time, or it was over before this page (again) had a connection. */
  late: boolean;
}

interface RaidParts {
  /** Set at once, before anything is drawn. */
  raidRef: RefObject<RaidRun | null>;
  netRef: RefObject<PlazaNetworkClient | null>;
  raidSceneRef: RefObject<Practice3DScene | null>;
  saveStatus: SaveStatus;
  windowOpen: boolean;
  setWindowOpen: (open: boolean) => void;
  mayStartHunt: () => boolean;
  setScreen: (screen: ScreenMode) => void;
  setPhotoMode: (on: boolean) => void;
  gainLight: (amount: number) => void;
  setChats: Dispatch<SetStateAction<ChatMessage[]>>;
}

/** 수동 던전 (docs/41-forest-raid.md): finding others, the run itself as the page sees it, and its reward. */
export function useRaid(
  { session, profileRef, setProfile, addNotice, reportQuest }: GameCore,
  { raidRef, netRef, raidSceneRef, saveStatus, windowOpen, setWindowOpen, mayStartHunt, setScreen, setPhotoMode, gainLight, setChats }: RaidParts,
) {
  const [run, setRun] = useState<RaidRun | null>(null);
  const [hud, setHud] = useState<{ snap: PracticeHudSnapshot; view: RaidView } | null>(null);
  const [outcome, setOutcome] = useState<RaidOutcome | null>(null);
  /** Seats whose game has loaded, until it begins. */
  const [arrived, setArrived] = useState<readonly number[]>([]);
  const [says, setSays] = useState<Record<number, { text: string; at: number }>>({});
  const [art, setArt] = useState<Record<string, CustomArt>>({});
  const fieldRef = useRef<RaidField | null>(null);
  const readerRef = useRef(new RaidReader());
  const outcomeRef = useRef<RaidOutcome | null>(null);
  /** The run left last: its boss may have fallen just before that was known here. */
  const leftRef = useRef<string | null>(null);

  const open = (next: RaidRun) => {
    raidRef.current = next;
    outcomeRef.current = null;
    readerRef.current = new RaidReader();
    matching.endWait();
    setRun(next);
    setHud(null);
    setOutcome(null);
    setArrived([]);
    setSays({});
    setArt({});
    setWindowOpen(false);
    setPhotoMode(false);
    setScreen('raid');
  };

  const loadArt = (id: string) => {
    const { current: now } = raidRef;
    session?.partyArt(id).then((got) => raidRef.current === now && setArt((all) => ({ ...all, [id]: got })), () => { /* the usual picture stays */ });
  };

  /** The server starts it, or still has it after a reconnect or a reload. */
  const start = ({ runId, members, seats, result, paid }: RaidStart) => {
    const { current: profile } = profileRef;
    const net = netRef.current;
    if (!profile || !net) return;
    const known = raidRef.current;
    if (known?.id === runId) {
      for (const mate of known.mates) if (!members.some((m) => m.id === mate.info.id)) left(mate.info.id);
    } else {
      open({
        id: runId,
        link: new NetRaid(seats[profile.id] ?? 0, net.sendRaid),
        mates: members.map((info) => ({ seat: seats[info.id] ?? 0, info })),
      });
      for (const m of members) loadArt(m.id);
    }
    if (result) settle(result, runId, paid, true);
  };
  /** Without a server there is nobody to go with. */
  const startAlone = () => {
    if (session) {
      matching.cancelMatch();
      matching.setRoomNotice('서버와 연결되지 않아 시작하지 못했어요.');
      return;
    }
    open({ id: `local-${crypto.randomUUID()}`, link: new LocalRaid(), mates: [] });
  };
  const matching = useMatching({
    netRef, online: Boolean(session), raid: true, open: windowOpen,
    mayStart: () => !raidRef.current && mayStartHunt(), startAlone,
  });

  const hearWorld = (raw: Record<string, unknown>) => {
    const { current: now } = raidRef;
    const state = readerRef.current.read(raw);
    if (!state || !(now?.link instanceof NetRaid)) return;
    now.link.hear(state);
    if (state.started) return;
    const here = state.seats.filter((s) => s.state !== 'loading').map((s) => s.seat);
    setArrived((before) => (before.join() === here.join() ? before : here));
  };

  const pay = (result: RaidResult, runId: string): RaidReward | null => {
    const { current: profile } = profileRef;
    const got = profile && payRaidReward(profile, runId, result.size as PartySize, result.sec);
    if (!got) return null;
    setProfile(got.profile);
    gainLight(got.reward.light);
    reportQuest('kills', got.reward.kills);
    reportQuest('boss_raid_clear');
    return got.reward;
  };
  const showNow = () => {
    if (outcomeRef.current && !outcomeRef.current.late) setOutcome((outcomeRef.current = { ...outcomeRef.current, late: true }));
  };

  /** The boss fell: paid at once, so that closing the page on the result loses nothing. */
  const settle = (result: RaidResult, runId: string, paid = false, late = false) => {
    const { current: now } = raidRef;
    if (now?.id !== runId) {
      if (leftRef.current === runId && !paid && pay(result, runId)) addNotice('나오기 직전에 클리어해서 보상을 받았어요.');
      return;
    }
    if (outcomeRef.current) {
      if (late) showNow();
      return;
    }
    outcomeRef.current = { result, reward: paid ? null : pay(result, runId), late };
    setOutcome(outcomeRef.current);
    if (!late) window.setTimeout(() => raidRef.current === now && showNow(), RESULT_MS);
    fieldRef.current?.finish(result);
  };

  const left = (id: string) => {
    fieldRef.current?.drop(id);
  };

  const close = () => {
    leftRef.current = raidRef.current?.id ?? null;
    raidRef.current = null;
    fieldRef.current = null;
    setRun(null);
    setHud(null);
    setArt({});
    setScreen('plaza');
  };
  const leave = () => {
    netRef.current?.leaveRaid();
    close();
  };
  /** The server has no such run any more. Whoever looks at the result may go on doing so. */
  const over = () => {
    if (!raidRef.current) return;
    if (outcomeRef.current) return showNow();
    close();
    addNotice('던전이 끝나서 밖으로 나왔어요.');
  };
  const failed = () => {
    leave();
    addNotice('이 기기에서는 3D 화면을 열 수 없어 던전에 들어가지 못했어요.');
  };
  // Another tab or device plays on from the saved state.
  useEffect(() => {
    if (saveStatus === 'stopped') matching.endWait();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveStatus]);

  const say = (seat: number, text: string) => {
    const at = Date.now();
    setSays((all) => ({ ...all, [seat]: { text, at } }));
    window.setTimeout(() => setSays((all) => {
      if (all[seat]?.at !== at) return all;
      const { [seat]: _, ...rest } = all;
      return rest;
    }), SAY_MS);
  };
  const log = (who: Pick<PlazaPlayerSnapshot, 'id' | 'nickname' | 'classId'>, text: string) => {
    const line: ChatMessage = { id: crypto.randomUUID(), senderId: who.id, senderName: who.nickname, senderClass: who.classId, text, timestamp: Date.now(), party: true };
    setChats((prev) => [...prev.slice(-39), line]);
  };
  const hearChat = (id: string, text: string) => {
    const mate = raidRef.current?.mates.find((m) => m.info.id === id);
    if (!mate) return;
    say(mate.seat, text);
    log(mate.info, text);
  };
  const sendChat = (text: string) => {
    const { current: self } = profileRef;
    if (!raidRef.current || !self) return;
    if (!netRef.current?.sendPartyChat(text)) return addNotice('연결이 끊겨서 보내지 못했어요. 다시 연결하는 중이에요.');
    say(raidRef.current.link.seat, text);
    log(self, text);
  };

  /** Builds the picture; `onProgress` counts its own part from 0 to 1. */
  const makeScene = async (host: HTMLElement, now: RaidRun, profile: CharacterProfile, wanted: () => boolean, onProgress: (done: number) => void): Promise<Practice3DScene | null> => {
    const [{ RaidField }, { Practice3DScene }] = await Promise.all([import('../game/forestRaid/raidField'), import('../game/Practice3DScene')]);
    const field = await RaidField.load({
      link: now.link,
      mates: now.mates,
      onChange: () => {
        const { result } = field.view;
        if (result) settle(result, now.id);
      },
    });
    if (!wanted()) return field.scene.clear(), null;
    fieldRef.current = field;
    const stats = computeCharacterStats(profile, { includeBuff: true });
    const potions = new PotionController({
      level: profile.level,
      stock: () => profileRef.current?.potionStock ?? {},
      settings: normalizePotionSettings(profile.potionSettings),
      maxHp: stats.maxHp,
      maxMp: stats.maxMp,
      onConsume: (id) => setProfile((p) => p && adjustPotionStock(p, id, -1)),
    });
    const scene = new Practice3DScene(host, profile, (snap) => raidRef.current === now && setHud({ snap, view: field.view }), field, potions);
    try {
      raidSceneRef.current = scene;
      scene.init();
      await scene.prepare([profile.classId, ...now.mates.map((m) => m.info.classId)], onProgress);
    } catch (err) {
      scene.destroy();
      if (raidSceneRef.current === scene) raidSceneRef.current = null;
      throw err;
    }
    if (!wanted()) {
      scene.destroy();
      if (raidSceneRef.current === scene) raidSceneRef.current = null;
      return null;
    }
    if (outcomeRef.current) field.finish(outcomeRef.current.result);
    return scene;
  };

  return {
    run, hud, outcome, arrived, says, art, zoneId: RAID_ZONE_ID, matching,
    start, hearWorld, settle, left, over, leave, failed, hearChat, sendChat, loadArt, makeScene,
  };
}

/** Everyone who was there, by seat; `self` is the player here. */
export const raidPeople = (run: RaidRun, self: CharacterProfile): Array<{ seat: number; isSelf: boolean } & Pick<PlazaPlayerSnapshot, 'id' | 'nickname' | 'classId'>> =>
  [
    { seat: run.link.seat, isSelf: true, id: self.id, nickname: self.nickname, classId: self.classId },
    ...run.mates.map(({ seat, info }) => ({ seat, isSelf: false, id: info.id, nickname: info.nickname, classId: info.classId })),
  ].sort((a, b) => a.seat - b.seat);
