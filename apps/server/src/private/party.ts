import { randomUUID } from 'node:crypto';
import { DUNGEON_ZONES, PARTY_MAX, type DungeonRoom, type DungeonZoneId, type HuntView, type PlazaPlayerSnapshot, type RoomRefusal, type Seat } from '@moratorium/shared';
import { createHunt, type Hunt } from './hunt.js';

/** How long the first player of a room waits for others (docs/17-auto-match.md). */
export const MATCH_MS = 10_000;
/** Waiting players must answer a ping sent this long before the start, so nobody is matched with a dead connection. */
const PROBE_MS = 2_000;
/** How long a lost connection keeps its place in a running party. */
export const REJOIN_MS = 120_000;
/** One entry per character at most, so this only guards against growing for ever. */
const UNCLAIMED_MAX = 200;

interface Room {
  id: string;
  zoneId: DungeonZoneId;
  /** Set when a player made the room: it is listed and starts when they say so. Other rooms start by themselves. */
  host?: string;
  startsAt?: number;
  /** Character id → the request it waits with, echoed so an answer to a cancelled request is recognised. */
  waiting: Map<string, number>;
  timers: NodeJS.Timeout[];
}

interface Member {
  /** Only the tab that started the run may come back to it. */
  playId: string;
  accountId: string;
  /** Shown to others while the connection is lost. */
  info: PlazaPlayerSnapshot;
  seat: Seat;
  /** Looking at the fight, or out in the plaza while it goes on (docs/27-background-hunt.md). */
  view: HuntView;
  /** Their game really started this run; until then it may have been called off on their side. */
  begun: boolean;
  /** How the shared dungeon ended, for when the connection was lost at that moment. */
  missed?: string[];
  away?: NodeJS.Timeout;
}

interface Party {
  zoneId: DungeonZoneId;
  members: Map<string, Member>;
  /** The dungeon they share, while there is more than one. */
  hunt?: Hunt;
}

interface Deps {
  matchMs?: number;
  rejoinMs?: number;
  /** Who plays a character in which tab, and what others may see. Undefined when it is not connected. */
  connected: (characterId: string) => { playId: string; accountId: string; info: PlazaPlayerSnapshot } | undefined;
  /** Asks whether a connection still answers; `answered` tells the result later. */
  probe: (characterId: string) => void;
  /** One of the two blocked the other, so they are never put together. */
  apart: (a: string, b: string) => boolean;
  answered: (characterId: string) => boolean;
  send: (characterId: string, payload: unknown) => void;
  /** Sends an already encoded message. */
  sendRaw: (characterId: string, data: string) => void;
  /** The character started to hunt, and with the view `combat` left the plaza for it. */
  onEnter: (characterId: string, view: HuntView) => void;
  /** The list of rooms made by players changed. */
  onRooms: () => void;
}

export const isZoneId = (v: unknown): v is DungeonZoneId => typeof v === 'string' && Object.hasOwn(DUNGEON_ZONES, v);

/**
 * Waiting rooms and running parties, in memory only. A character is in at most one of them. A party of two or more
 * shares one dungeon (hunt.ts); whoever hunts alone computes everything in their own client.
 */
export function createParties({ matchMs = MATCH_MS, rejoinMs = REJOIN_MS, connected, probe, apart, answered, send, sendRaw, onEnter, onRooms }: Deps) {
  const rooms = new Map<string, Room>();
  const roomOf = new Map<string, Room>();
  const partyOf = new Map<string, Party>();
  const memberOf = (id: string) => partyOf.get(id)?.members.get(id);

  /** The party as one of its members is told: the others, and everyone's seat. */
  const viewOf = (party: Party, forId: string) => ({
    zoneId: party.zoneId,
    members: [...party.members].filter(([id]) => id !== forId).map(([id, m]) => connected(id)?.info ?? m.info),
    seats: Object.fromEntries([...party.members].map(([id, m]) => [id, m.seat])),
  });

  const unwelcome = (id: string, room: Room) => [...room.waiting.keys()].some((other) => other !== id && apart(id, other));

  function announce(room: Room) {
    const members = [...room.waiting.keys()].map((id) => connected(id)?.info).filter(Boolean);
    const ms = room.startsAt === undefined ? undefined : Math.max(0, room.startsAt - Date.now());
    const made = room.host && { roomId: room.id, host: room.host };
    for (const [id, request] of room.waiting) send(id, { type: 'match_wait', request, zoneId: room.zoneId, ms, ...made, members });
    if (room.host) onRooms();
  }

  function open(zoneId: DungeonZoneId, host?: string): Room {
    const room: Room = { id: randomUUID(), zoneId, host, waiting: new Map(), timers: [] };
    rooms.set(room.id, room);
    return room;
  }

  function startIn(room: Room, ms: number) {
    room.startsAt = Date.now() + ms;
    room.timers = [
      setTimeout(() => [...room.waiting.keys()].forEach(probe), Math.max(0, ms - PROBE_MS)),
      setTimeout(() => startRoom(room), ms),
    ];
  }

  function put(id: string, room: Room, request: number) {
    if (roomOf.get(id) !== room) cancel(id);
    room.waiting.set(id, request);
    roomOf.set(id, room);
    announce(room);
  }

  function cancel(id: string) {
    const room = roomOf.get(id);
    if (!room) return;
    roomOf.delete(id);
    room.waiting.delete(id);
    if (room.waiting.size) {
      // Whoever waited longest takes over.
      if (room.host === id) [room.host] = room.waiting.keys();
      return announce(room);
    }
    room.timers.forEach(clearTimeout);
    rooms.delete(room.id);
    if (room.host) onRooms();
  }

  function start(zoneId: DungeonZoneId, ids: string[], view: HuntView = 'combat') {
    const party: Party = { zoneId, members: new Map() };
    for (const id of ids) {
      const player = connected(id);
      if (player) party.members.set(id, { ...player, seat: party.members.size as Seat, view, begun: false });
    }
    if (party.members.size > 1) {
      party.hunt = createHunt(zoneId, [...party.members].map(([id, m]) => ({ id, seat: m.seat, classId: m.info.classId })), sendRaw);
    }
    for (const id of party.members.keys()) {
      partyOf.set(id, party);
      onEnter(id, view);
    }
    return party;
  }

  function startRoom(room: Room) {
    rooms.delete(room.id);
    if (room.host) onRooms();
    const ready = [...room.waiting.keys()].filter(answered);
    for (const id of room.waiting.keys()) roomOf.delete(id);
    const party = start(room.zoneId, ready);
    for (const id of party.members.keys()) {
      send(id, { type: 'party_start', request: room.waiting.get(id), ...viewOf(party, id) });
    }
  }

  /** Automatic matching. Asking again after a reconnect keeps the place. */
  function join(id: string, zoneId: DungeonZoneId, request: number) {
    const current = roomOf.get(id);
    if (current && !current.host && current.zoneId === zoneId) return put(id, current, request);
    let room = [...rooms.values()].find((r) => !r.host && r.zoneId === zoneId && r.waiting.size < PARTY_MAX && !unwelcome(id, r));
    if (!room) {
      room = open(zoneId);
      startIn(room, matchMs);
    }
    put(id, room, request);
  }

  function createRoom(id: string, zoneId: DungeonZoneId, request: number) {
    const current = roomOf.get(id);
    // The same request again: its answer was lost with the connection.
    const again = current?.host === id && current.waiting.get(id) === request;
    put(id, again ? current : open(zoneId, id), request);
  }

  function joinRoom(id: string, roomId: string, request: number) {
    const room = rooms.get(roomId);
    const refuse = (reason: RoomRefusal) => send(id, { type: 'room_refused', request, reason });
    if (!room?.host) return refuse('gone');
    // Such a room isn't listed for them either. The answer doesn't tell that someone blocked them.
    if (!room.waiting.has(id) && unwelcome(id, room)) return refuse('gone');
    if (!room.waiting.has(id) && room.waiting.size >= PARTY_MAX) return refuse('full');
    put(id, room, request);
  }

  /** The host starts; a moment is left to find out whose connection still answers. */
  function startMade(id: string) {
    const room = roomOf.get(id);
    if (room?.host !== id || room.startsAt !== undefined) return;
    startIn(room, Math.min(PROBE_MS, matchMs));
    announce(room);
  }

  /** The rooms made by players, as one of them sees the list. */
  const listRooms = (viewerId: string): DungeonRoom[] =>
    [...rooms.values()].flatMap((room) => {
      const { id, zoneId, host, waiting } = room;
      if (!host || (!waiting.has(viewerId) && unwelcome(viewerId, room))) return [];
      const members = [...waiting.keys()].flatMap((memberId) => {
        const info = connected(memberId)?.info;
        return info ? [{ id: memberId, nickname: info.nickname, level: info.level, classId: info.classId }] : [];
      });
      return members.length ? [{ id, zoneId, hostId: host, members }] : [];
    });

  /** Returns whether there was anyone to tell. `reaches` leaves out members who don't want to hear it. */
  function toOthers(id: string, payload: unknown, reaches: (memberId: string) => boolean = () => true): boolean {
    const party = partyOf.get(id);
    if (!party) return false;
    const others = [...party.members.keys()].filter((memberId) => memberId !== id && reaches(memberId));
    for (const memberId of others) send(memberId, payload);
    return others.length > 0;
  }

  /** Rewards of players whose place was given away while they had no connection, for when that tab comes back. */
  const unclaimed = new Map<string, { playId: string; data: string[] }>();

  /** Returns whether the character was in a dungeon. */
  function leave(id: string): boolean {
    cancel(id);
    const party = partyOf.get(id);
    if (!party) return false;
    const member = party.members.get(id);
    clearTimeout(member?.away);
    if (member && !connected(id)) {
      const data = member.missed ?? party.hunt?.lastWords(id) ?? [];
      if (data.length) unclaimed.set(id, { playId: member.playId, data });
      if (unclaimed.size > UNCLAIMED_MAX) unclaimed.delete(unclaimed.keys().next().value!);
    }
    party.members.delete(id);
    partyOf.delete(id);
    party.hunt?.remove(id);
    if (party.members.size < 2) {
      party.hunt?.stop();
      for (const [memberId, m] of party.members) m.missed = party.hunt?.lastWords(memberId);
      party.hunt = undefined;
    }
    for (const memberId of party.members.keys()) send(memberId, { type: 'party_member_left', id });
    return true;
  }

  return {
    join,
    createRoom,
    joinRoom,
    startMade,
    listRooms,
    cancel,
    leave,
    toOthers,
    huntOf: (id: string) => partyOf.get(id)?.hunt,
    /** In a dungeon run, whatever they look at. */
    hunting: (id: string) => partyOf.has(id),
    huntingInTab: (playId: string) => [...partyOf].some(([id, party]) => party.members.get(id)?.playId === playId),
    /** Looking at the fight, so not standing in the plaza. */
    inCombatView: (id: string) => memberOf(id)?.view === 'combat',
    begun: (id: string) => memberOf(id)?.begun ?? false,
    /** Their game runs this hunt and shows `view`. Returns whether the view changed. */
    setView(id: string, view: HuntView): boolean {
      const member = memberOf(id);
      if (!member) return false;
      member.begun = true;
      if (member.view === view) return false;
      member.view = view;
      return true;
    },
    together: (a: string, b: string) => a === b || (partyOf.has(a) && partyOf.get(a) === partyOf.get(b)),
    /** A dungeon run without matching, or one whose party no longer exists. */
    enterAlone(id: string, zoneId: DungeonZoneId, view: HuntView) {
      leave(id);
      start(zoneId, [id], view);
      const member = memberOf(id);
      if (member) member.begun = true;
    },
    /** The connection was lost: a waiting place is given up, a running party is kept for a moment. */
    lost(id: string) {
      cancel(id);
      const member = memberOf(id);
      if (!member) return;
      clearTimeout(member.away);
      member.away = setTimeout(() => leave(id), rejoinMs);
    },
    /** A character connected. Returns the run it is still part of, if this tab started it. */
    resume(id: string) {
      const late = unclaimed.get(id);
      unclaimed.delete(id);
      if (late?.playId === connected(id)?.playId) for (const data of late?.data ?? []) sendRaw(id, data);
      const party = partyOf.get(id);
      const member = party?.members.get(id);
      if (!party || !member) return undefined;
      if (member.playId !== connected(id)?.playId) return void leave(id);
      clearTimeout(member.away);
      member.away = undefined;
      // Before the news that nobody is left. Told twice does no harm.
      for (const data of member.missed ?? []) sendRaw(id, data);
      return viewOf(party, id);
    },
    /** Signed out or moved to another tab: also ends runs whose connection is lost right now. */
    leaveAccount(accountId: string, keepPlayId?: string) {
      for (const [id, party] of [...partyOf]) {
        const member = party.members.get(id);
        if (member?.accountId === accountId && member.playId !== keepPlayId) leave(id);
      }
    },
    close() {
      for (const room of rooms.values()) room.timers.forEach(clearTimeout);
      for (const party of partyOf.values()) party.hunt?.close();
      for (const party of partyOf.values()) for (const m of party.members.values()) clearTimeout(m.away);
    },
  };
}
