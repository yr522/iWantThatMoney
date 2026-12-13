import { DUNGEON_ZONES, PARTY_MAX, type DungeonZoneId, type PlazaPlayerSnapshot, type Seat } from '@moratorium/shared';
import { createHunt, type Hunt } from './hunt.js';

/** How long the first player of a room waits for others (docs/17-auto-match.md). */
export const MATCH_MS = 10_000;
/** Waiting players must answer a ping sent this long before the start, so nobody is matched with a dead connection. */
const PROBE_MS = 2_000;
/** How long a lost connection keeps its place in a running party. */
export const REJOIN_MS = 20_000;

interface Room {
  zoneId: DungeonZoneId;
  startsAt: number;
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
  answered: (characterId: string) => boolean;
  send: (characterId: string, payload: unknown) => void;
  /** Sends an already encoded message. */
  sendRaw: (characterId: string, data: string) => void;
  /** The character left the plaza for a dungeon. */
  onEnter: (characterId: string) => void;
}

export const isZoneId = (v: unknown): v is DungeonZoneId => typeof v === 'string' && Object.hasOwn(DUNGEON_ZONES, v);

/**
 * Waiting rooms and running parties, in memory only. A character is in at most one of them. A party of two or more
 * shares one dungeon (hunt.ts); whoever hunts alone computes everything in their own client.
 */
export function createParties({ matchMs = MATCH_MS, rejoinMs = REJOIN_MS, connected, probe, answered, send, sendRaw, onEnter }: Deps) {
  const rooms = new Set<Room>();
  const roomOf = new Map<string, Room>();
  const partyOf = new Map<string, Party>();

  /** The party as one of its members is told: the others, and everyone's seat. */
  const viewOf = (party: Party, forId: string) => ({
    zoneId: party.zoneId,
    members: [...party.members].filter(([id]) => id !== forId).map(([id, m]) => connected(id)?.info ?? m.info),
    seats: Object.fromEntries([...party.members].map(([id, m]) => [id, m.seat])),
  });

  function announce(room: Room) {
    const members = [...room.waiting.keys()].map((id) => connected(id)?.info).filter(Boolean);
    const ms = Math.max(0, room.startsAt - Date.now());
    for (const [id, request] of room.waiting) send(id, { type: 'match_wait', request, ms, members });
  }

  function cancel(id: string) {
    const room = roomOf.get(id);
    if (!room) return;
    roomOf.delete(id);
    room.waiting.delete(id);
    if (room.waiting.size) return announce(room);
    room.timers.forEach(clearTimeout);
    rooms.delete(room);
  }

  function start(zoneId: DungeonZoneId, ids: string[]) {
    const party: Party = { zoneId, members: new Map() };
    for (const id of ids) {
      const player = connected(id);
      if (player) party.members.set(id, { ...player, seat: party.members.size as Seat });
    }
    if (party.members.size > 1) {
      party.hunt = createHunt(zoneId, [...party.members].map(([id, m]) => ({ id, seat: m.seat, classId: m.info.classId })), sendRaw);
    }
    for (const id of party.members.keys()) {
      partyOf.set(id, party);
      onEnter(id);
    }
    return party;
  }

  function startRoom(room: Room) {
    rooms.delete(room);
    const ready = [...room.waiting.keys()].filter(answered);
    for (const id of room.waiting.keys()) roomOf.delete(id);
    const party = start(room.zoneId, ready);
    for (const id of party.members.keys()) {
      send(id, { type: 'party_start', request: room.waiting.get(id), ...viewOf(party, id) });
    }
  }

  function join(id: string, zoneId: DungeonZoneId, request: number) {
    const current = roomOf.get(id);
    if (current?.zoneId === zoneId) {
      // Asked again after a reconnect.
      current.waiting.set(id, request);
      return announce(current);
    }
    cancel(id);
    let room = [...rooms].find((r) => r.zoneId === zoneId && r.waiting.size < PARTY_MAX);
    if (!room) {
      const opened: Room = {
        zoneId,
        startsAt: Date.now() + matchMs,
        waiting: new Map(),
        timers: [
          setTimeout(() => [...opened.waiting.keys()].forEach(probe), Math.max(0, matchMs - PROBE_MS)),
          setTimeout(() => startRoom(opened), matchMs),
        ],
      };
      rooms.add(opened);
      room = opened;
    }
    room.waiting.set(id, request);
    roomOf.set(id, room);
    announce(room);
  }

  function toOthers(id: string, payload: unknown) {
    const party = partyOf.get(id);
    if (party) for (const memberId of party.members.keys()) if (memberId !== id) send(memberId, payload);
  }

  /** Returns whether the character was in a dungeon. */
  function leave(id: string): boolean {
    cancel(id);
    const party = partyOf.get(id);
    if (!party) return false;
    clearTimeout(party.members.get(id)?.away);
    party.members.delete(id);
    partyOf.delete(id);
    party.hunt?.remove(id);
    if (party.members.size < 2) {
      party.hunt?.stop();
      party.hunt = undefined;
    }
    for (const memberId of party.members.keys()) send(memberId, { type: 'party_member_left', id });
    return true;
  }

  return {
    join,
    cancel,
    leave,
    toOthers,
    huntOf: (id: string) => partyOf.get(id)?.hunt,
    inDungeon: (id: string) => partyOf.has(id),
    together: (a: string, b: string) => a === b || (partyOf.has(a) && partyOf.get(a) === partyOf.get(b)),
    /** A dungeon run without matching, or one whose party no longer exists. */
    enterAlone(id: string, zoneId: DungeonZoneId) {
      leave(id);
      start(zoneId, [id]);
    },
    /** The connection was lost: a waiting place is given up, a running party is kept for a moment. */
    lost(id: string) {
      cancel(id);
      const member = partyOf.get(id)?.members.get(id);
      if (!member) return;
      clearTimeout(member.away);
      member.away = setTimeout(() => leave(id), rejoinMs);
    },
    /** A character connected. Returns the run it is still part of, if this tab started it. */
    resume(id: string) {
      const party = partyOf.get(id);
      const member = party?.members.get(id);
      if (!party || !member) return undefined;
      if (member.playId !== connected(id)?.playId) return void leave(id);
      clearTimeout(member.away);
      member.away = undefined;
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
      for (const room of rooms) room.timers.forEach(clearTimeout);
      for (const party of partyOf.values()) party.hunt?.close();
      for (const party of partyOf.values()) for (const m of party.members.values()) clearTimeout(m.away);
    },
  };
}
