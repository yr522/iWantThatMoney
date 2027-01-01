import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { DUNGEON_ZONES, type DungeonRoom, type DungeonZoneId, type RoomRefusal } from '@moratorium/shared';
import type { MatchWait } from '../components/DungeonSelectModal';
import { loadAhead } from '../game/pictures';
import { zonePictures } from '../game/scenePictures';
import type { MatchInfo, PlazaNetworkClient } from '../network/plazaClient';

/** Shown until the server says how long the room really waits. */
const MATCH_WAIT_MS = 10_000;

const REFUSALS: Record<RoomRefusal, string> = {
  full: '방금 자리가 다 찼어요.',
  gone: '방이 없어졌어요.',
  busy: '너무 빨리 눌렀어요. 잠시 후 다시 눌러 주세요.',
  hunting: '이미 전투 중이에요.',
};

interface MatchingParts {
  netRef: RefObject<PlazaNetworkClient | null>;
  online: boolean;
  /** 수동 던전 gathers in rooms of its own. */
  raid: boolean;
  /** The window for choosing where to go. */
  open: boolean;
  mayStart: () => boolean;
  /** Without others: the demo, or when the server never answers. */
  startAlone: (zoneId: DungeonZoneId) => void;
}

/** Looking for others to go into a dungeon with (docs/17-auto-match.md), for the automatic and for the manual one. */
export function useMatching({ netRef, online, raid, open, mayStart, startAlone }: MatchingParts) {
  const [match, setMatch] = useState<MatchWait | null>(null);
  const [rooms, setRooms] = useState<DungeonRoom[] | null>(null);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const timerRef = useRef(0);
  const aloneRef = useRef(startAlone);
  aloneRef.current = startAlone;

  /** The wait is over, one way or the other. */
  const endWait = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setMatch(null);
  }, []);
  const waitForMatch = ({ zoneId, ms, members, hostId }: Omit<MatchInfo, 'raid'>) => {
    setMatch({ zoneId, endsAt: ms === undefined ? undefined : Date.now() + ms, members, made: hostId !== undefined, hostId });
    window.clearTimeout(timerRef.current);
    if (ms === undefined) return;
    timerRef.current = window.setTimeout(() => aloneRef.current(zoneId), ms + 3000);
  };
  const startMatch = (zoneId: DungeonZoneId) => {
    if (!mayStart()) return;
    // The demo has nobody to wait for.
    if (!online) return startAlone(zoneId);
    loadAhead(zonePictures(DUNGEON_ZONES[zoneId]), true);
    setRoomNotice(null);
    waitForMatch({ zoneId, ms: MATCH_WAIT_MS, members: [] });
    netRef.current?.joinMatch(zoneId, raid);
  };
  const enterRoom = (zoneId: DungeonZoneId, ask: (net: PlazaNetworkClient) => void) => {
    const net = netRef.current;
    if (!net || !mayStart()) return;
    loadAhead(zonePictures(DUNGEON_ZONES[zoneId]), true);
    setRoomNotice(null);
    setMatch({ zoneId, members: [], made: true });
    ask(net);
  };
  const cancelMatch = useCallback(() => {
    netRef.current?.cancelMatch(raid);
    endWait();
  }, [netRef, raid, endWait]);
  useEffect(() => {
    if (open) return;
    cancelMatch();
    setRoomNotice(null);
  }, [open, cancelMatch]);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const roomRefused = (reason: RoomRefusal) => {
    endWait();
    setRoomNotice(REFUSALS[reason]);
  };

  return { match, rooms, setRooms, roomNotice, setRoomNotice, endWait, waitForMatch, startMatch, enterRoom, cancelMatch, roomRefused };
}
