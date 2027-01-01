import { randomUUID } from 'node:crypto';
import {
  DUNGEON_ZONES, MAX_HUNT_DURATION_MS, PARTY_MAX, paidUpTo, trimKillSummaries,
  type ActiveHuntRecord, type AutoKillSummary, type DungeonRoom, type DungeonZoneId, type HuntClock, type HuntEndReason, type HuntPaidMark, type HuntView,
  type PlazaPlayerSnapshot, type RoomRefusal, type Seat,
} from '@moratorium/shared';
import { createHunt, type FighterStats, type Hunt } from './hunt.js';

/** How long the first player of a room waits for others (docs/17-auto-match.md). */
export const MATCH_MS = 10_000;
/** Waiting players must answer a ping sent this long before the start, so nobody is matched with a dead connection. */
const PROBE_MS = 2_000;
/** How long a lost connection keeps its place in a hunt alone; a party's hunt goes on for them (docs/27 §3-7). */
export const REJOIN_MS = 20_000;
/** While the server fights for someone, what they earned is saved this often. */
export const AUTO_SAVE_MS = 60_000;
/**
 * While the server fights for someone, they count as present this often. Well under the minute from which time away
 * pays an offline reward (OFFLINE_REWARD_MIN_SEC), so no gap between two of them ever reaches it.
 */
export const AUTO_TOUCH_MS = 45_000;

interface Room {
  id: string;
  zoneId: DungeonZoneId;
  /** For 수동 던전 (raidRun.ts), which shares the waiting rooms and nothing else. */
  raid: boolean;
  /** Set when a player made the room: it is listed and starts when they say so. Other rooms start by themselves. */
  host?: string;
  startsAt?: number;
  /** Character id → the request it waits with, echoed so an answer to a cancelled request is recognised. */
  waiting: Map<string, number>;
  timers: NodeJS.Timeout[];
}

interface Member {
  /** Only this tab may come back to the run; a tab that takes over play gets it (`leaveAccount`). */
  playId: string;
  accountId: string;
  /** Shown to others while the connection is lost. */
  info: PlazaPlayerSnapshot;
  stats: FighterStats;
  seat: Seat;
  /** Looking at the fight, or out in the plaza while it goes on (docs/27-background-hunt.md). */
  view: HuntView;
  /** Their game really started this run; until then it may have been called off on their side. */
  begun: boolean;
  /** How the shared dungeon ended, for when the connection was lost at that moment. */
  missed?: string[];
  away?: NodeJS.Timeout;
  /** The character's run: kept from one party to hunting on alone, and across a reconnect. */
  huntId: string;
  startedAt: number;
  /** Ends the run when its time is up. */
  limit?: NodeJS.Timeout;
  /** Without a shared dungeon: what of this run is in a saved character, and what is not yet. */
  paidKillN: number;
  unpaidSummaries: AutoKillSummary[];
}

/** What of a run goes on from one party to the next, or from what is stored. */
type Carry = Pick<ActiveHuntRecord, 'huntId' | 'startedAt' | 'paidKillN'> & { unpaidSummaries: AutoKillSummary[] };

interface Party {
  zoneId: DungeonZoneId;
  members: Map<string, Member>;
  /** The dungeon they share, while there is more than one. */
  hunt?: Hunt;
}

/** Why someone leaves a run. */
export type LeaveReason =
  /** It is over for them: ended by hand, a new hunt, the time limit, signed out. */
  | 'end'
  /** They go on with the same run elsewhere (alone after a party). */
  | 'switch'
  /** A lone hunt whose tab is gone; it can be picked up again from what is stored. */
  | 'expire';

interface Deps {
  matchMs?: number;
  rejoinMs?: number;
  /** One run's longest time; shorter in tests. */
  maxHuntMs?: number;
  autoSaveMs?: number;
  autoTouchMs?: number;
  /** How long someone the server fights for stays down (30 s); shorter in tests. */
  reviveMs?: number;
  /** Who plays a character in which tab, and what others may see. Undefined when it is not connected. */
  connected: (characterId: string) => { playId: string; accountId: string; info: PlazaPlayerSnapshot; stats: FighterStats } | undefined;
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
  /** The run ended without the player asking (time limit). `combat`: they were looking at the fight. */
  onEnded: (characterId: string, view: HuntView) => void;
  /** The list of rooms made by players changed. */
  onRooms: (raid: boolean) => void;
  /** A room for 수동 던전 is full or its time has come. */
  startRaid: (ready: Array<{ id: string; request: number | undefined }>) => void;
  /** Stores the character's run (`characters.active_hunt`). */
  persist: (characterId: string, record: ActiveHuntRecord | null) => Promise<void>;
  /** From now on time away counts for the offline reward. */
  touch: (characterId: string) => void;
}

export const isZoneId = (v: unknown): v is DungeonZoneId => typeof v === 'string' && Object.hasOwn(DUNGEON_ZONES, v);

/**
 * Waiting rooms and running parties, in memory; each character's run is also stored, so it outlives a closed tab
 * and a restart. A character is in at most one of them. A party of two or more shares one dungeon (hunt.ts);
 * whoever hunts alone computes everything in their own client.
 */
export function createParties({
  matchMs = MATCH_MS, rejoinMs = REJOIN_MS, maxHuntMs = MAX_HUNT_DURATION_MS, autoSaveMs = AUTO_SAVE_MS, autoTouchMs = AUTO_TOUCH_MS, reviveMs,
  connected, probe, apart, answered, send, sendRaw, onEnter, onEnded, onRooms, startRaid, persist, touch,
}: Deps) {
  const rooms = new Map<string, Room>();
  const roomOf = new Map<string, Room>();
  const partyOf = new Map<string, Party>();
  const memberOf = (id: string) => partyOf.get(id)?.members.get(id);
  const failed = () => console.warn('[party] hunt was not saved');
  let closed = false;

  const clockOf = (m: Member): HuntClock => ({ huntId: m.huntId, startedAt: m.startedAt, remainingMs: Math.max(0, m.startedAt + maxHuntMs - Date.now()) });

  /** The party as one of its members is told: the others, everyone's seat, and how long the run has left. */
  const viewOf = (party: Party, forId: string) => {
    const own = party.members.get(forId);
    return {
      zoneId: party.zoneId,
      members: [...party.members].filter(([id]) => id !== forId).map(([id, m]) => connected(id)?.info ?? m.info),
      seats: Object.fromEntries([...party.members].map(([id, m]) => [id, m.seat])),
      ...(own && clockOf(own)),
    };
  };

  /**
   * The run as stored: every kill not in a saved character yet, also those they were told of, since the connection may
   * drop or the server stop before their game pays and saves them. A game that already paid some knows it by its marks.
   */
  function recordOf(party: Party, id: string, m: Member): ActiveHuntRecord {
    const kept = party.hunt?.stored(id);
    return {
      huntId: m.huntId, zoneId: party.zoneId, startedAt: m.startedAt,
      paidKillN: kept?.paidKillN ?? m.paidKillN,
      unpaidSummaries: kept ? kept.unpaidSummaries : structuredClone(m.unpaidSummaries),
    };
  }
  const carryOf = ({ huntId, startedAt, paidKillN, unpaidSummaries = [] }: ActiveHuntRecord): Carry =>
    ({ huntId, startedAt, paidKillN, unpaidSummaries: unpaidSummaries.filter((s) => s.huntId === huntId) });
  const save = (id: string, record: ActiveHuntRecord | null) => void persist(id, record).catch(failed);

  const unwelcome = (id: string, room: Room) => [...room.waiting.keys()].some((other) => other !== id && apart(id, other));

  function announce(room: Room) {
    const members = [...room.waiting.keys()].map((id) => connected(id)?.info).filter(Boolean);
    const ms = room.startsAt === undefined ? undefined : Math.max(0, room.startsAt - Date.now());
    const made = room.host && { roomId: room.id, host: room.host };
    for (const [id, request] of room.waiting) send(id, { type: 'match_wait', request, zoneId: room.zoneId, ms, ...made, members });
    if (room.host) onRooms(room.raid);
  }

  function open(zoneId: DungeonZoneId, raid: boolean, host?: string): Room {
    const room: Room = { id: randomUUID(), zoneId, raid, host, waiting: new Map(), timers: [] };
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
    if (room.host) onRooms(room.raid);
  }

  /** A run that is over when its time is up, whatever happens meanwhile. */
  function timeUp(id: string) {
    const member = memberOf(id);
    if (!member) return;
    const { view } = member;
    const here = connected(id)?.playId === member.playId;
    // Stored with the reason, so a game that is not connected now does not start it again when it comes back.
    leave(id, 'end', 'time_limit');
    if (!here) return;
    send(id, { type: 'party_time_limit', huntId: member.huntId });
    onEnded(id, view);
  }

  /** `carry`: the run of a lone hunt that goes on (same zone, time left). */
  function start(zoneId: DungeonZoneId, ids: string[], view: HuntView = 'combat', carry?: Carry) {
    const party: Party = { zoneId, members: new Map() };
    const now = Date.now();
    for (const id of ids) {
      const player = connected(id);
      if (!player) continue;
      // A new run's record keeps what earlier ones still have to pay (mergeHuntRecord).
      const run: Carry = carry ?? { huntId: randomUUID(), startedAt: now, paidKillN: 0, unpaidSummaries: [] };
      const member: Member = { ...player, seat: party.members.size as Seat, view, begun: false, ...run };
      member.limit = setTimeout(() => timeUp(id), Math.max(0, member.startedAt + maxHuntMs - now));
      party.members.set(id, member);
    }
    if (party.members.size > 1) {
      party.hunt = createHunt(zoneId, [...party.members].map(([id, m]) => ({ id, seat: m.seat, classId: m.info.classId, stats: m.stats, huntId: m.huntId })), sendRaw, { reviveMs });
    }
    for (const [id, m] of party.members) {
      partyOf.set(id, party);
      save(id, recordOf(party, id, m));
      onEnter(id, view);
    }
    return party;
  }

  function startRoom(room: Room) {
    rooms.delete(room.id);
    if (room.host) onRooms(room.raid);
    const ready = [...room.waiting.keys()].filter(answered);
    for (const id of room.waiting.keys()) roomOf.delete(id);
    if (room.raid) return startRaid(ready.map((id) => ({ id, request: room.waiting.get(id) })));
    const party = start(room.zoneId, ready);
    for (const id of party.members.keys()) {
      send(id, { type: 'party_start', request: room.waiting.get(id), ...viewOf(party, id) });
    }
  }

  /** Automatic matching. Asking again after a reconnect keeps the place. */
  function join(id: string, zoneId: DungeonZoneId, request: number, raid = false) {
    const current = roomOf.get(id);
    if (current && !current.host && current.zoneId === zoneId && current.raid === raid) return put(id, current, request);
    let room = [...rooms.values()].find((r) => !r.host && r.zoneId === zoneId && r.raid === raid && r.waiting.size < PARTY_MAX && !unwelcome(id, r));
    if (!room) {
      room = open(zoneId, raid);
      startIn(room, matchMs);
    }
    put(id, room, request);
  }

  function createRoom(id: string, zoneId: DungeonZoneId, request: number, raid = false) {
    const current = roomOf.get(id);
    // The same request again: its answer was lost with the connection.
    const again = current?.host === id && current.waiting.get(id) === request;
    put(id, again ? current : open(zoneId, raid, id), request);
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

  /** They blocked someone: never go on waiting together. In their own room the others go, else they do. */
  function part(id: string) {
    const room = roomOf.get(id);
    if (!room) return;
    for (const other of room.host === id ? [...room.waiting.keys()] : [id]) {
      const request = room.waiting.get(other);
      if (request === undefined || (other === id ? room.host === id || !unwelcome(id, room) : !apart(id, other))) continue;
      cancel(other);
      if (room.host) send(other, { type: 'room_refused', request, reason: 'gone' });
      else join(other, room.zoneId, request, room.raid);
    }
  }

  /** The host starts; a moment is left to find out whose connection still answers. */
  function startMade(id: string) {
    const room = roomOf.get(id);
    if (room?.host !== id || room.startsAt !== undefined) return;
    startIn(room, Math.min(PROBE_MS, matchMs));
    announce(room);
  }

  /** The rooms made by players for one kind of dungeon, as one of them sees the list. */
  const listRooms = (viewerId: string, raid = false): DungeonRoom[] =>
    [...rooms.values()].flatMap((room) => {
      const { id, zoneId, host, waiting } = room;
      if (!host || room.raid !== raid || (!waiting.has(viewerId) && unwelcome(viewerId, room))) return [];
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

  const isHere = (id: string, m: Member) => connected(id)?.playId === m.playId;

  /** Their run is over. What they were not paid yet stays stored until a save of theirs includes it. */
  function finish(party: Party, id: string, m: Member, endedReason?: HuntEndReason) {
    save(id, { ...recordOf(party, id, m), endedAt: Date.now(), ...(endedReason && { endedReason }) });
    // Away from now on: the offline reward counts from here.
    if (!isHere(id, m)) touch(id);
  }

  /** Returns whether the character was in a dungeon. `endedReason`: why the server ended it, kept for their next game. */
  function leave(id: string, reason: LeaveReason = 'end', endedReason?: HuntEndReason): boolean {
    cancel(id);
    const party = partyOf.get(id);
    const member = party?.members.get(id);
    if (!party || !member) return false;
    clearTimeout(member.away);
    clearTimeout(member.limit);
    if (reason === 'end') finish(party, id, member, endedReason);
    else if (reason === 'expire') save(id, recordOf(party, id, member));
    party.members.delete(id);
    partyOf.delete(id);
    party.hunt?.remove(id);
    if (party.members.size < 2 && party.hunt) {
      const { hunt } = party;
      hunt.stop();
      for (const [memberId, m] of [...party.members]) {
        if (isHere(memberId, m)) {
          // Goes on alone with the same run. The kills told last are also kept, in case the connection drops now.
          m.missed = hunt.lastWords(memberId);
          Object.assign(m, hunt.stored(memberId));
          save(memberId, recordOf(party, memberId, m));
          continue;
        }
        // Nobody is left to fight with: the server stops fighting for them.
        clearTimeout(m.away);
        clearTimeout(m.limit);
        finish(party, memberId, m);
        party.members.delete(memberId);
        partyOf.delete(memberId);
      }
      party.hunt = undefined;
    }
    for (const memberId of party.members.keys()) send(memberId, { type: 'party_member_left', id });
    return true;
  }

  /** The connection was lost (or handed to another tab): a waiting place is given up, a running hunt goes on. */
  function lost(id: string) {
    // Shutting down: everything was stored as it stood, and the sockets closing now change nothing.
    if (closed) return;
    cancel(id);
    const party = partyOf.get(id);
    const member = party?.members.get(id);
    if (!party || !member) return;
    clearTimeout(member.away);
    member.away = undefined;
    if (party.hunt) {
      party.hunt.autoPilot(id, true);
      save(id, recordOf(party, id, member));
    } else {
      member.away = setTimeout(() => leave(id, 'expire'), rejoinMs);
    }
  }

  const foughtFor = () => [...partyOf].flatMap(([id, party]) => {
    const m = party.members.get(id);
    return m && party.hunt?.isAuto(id) ? [{ id, party, m }] : [];
  });
  /** While the server fights for someone: keep what they earned, and that they are not away. */
  const autoSave = setInterval(() => {
    for (const { id, party, m } of foughtFor()) save(id, recordOf(party, id, m));
  }, autoSaveMs);
  const autoTouch = setInterval(() => {
    for (const { id } of foughtFor()) touch(id);
  }, autoTouchMs);

  return {
    join,
    createRoom,
    joinRoom,
    startMade,
    listRooms,
    cancel,
    part,
    leave,
    toOthers,
    lost,
    /** How long the run has left. */
    clockOf: (id: string) => {
      const m = memberOf(id);
      return m && clockOf(m);
    },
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
    /**
     * A dungeon run without matching, or one whose party no longer exists. The same zone goes on with the run it is
     * part of: the one in memory, or `stored` after the tab was closed or the server restarted.
     */
    enterAlone(id: string, zoneId: DungeonZoneId, view: HuntView, stored?: ActiveHuntRecord | null) {
      const party = partyOf.get(id);
      const member = party?.members.get(id);
      let carry: Carry | undefined;
      if (party && member) {
        if (party.zoneId === zoneId) carry = carryOf(recordOf(party, id, member));
      } else if (stored && stored.endedAt === undefined && stored.zoneId === zoneId && Date.now() - stored.startedAt < maxHuntMs) {
        carry = carryOf(stored);
      }
      leave(id, carry ? 'switch' : 'end');
      start(zoneId, [id], view, carry);
      const next = memberOf(id);
      if (next) next.begun = true;
    },
    /**
     * A character connected. Returns the run it is still part of: the party, everything of the run not in a saved
     * character yet, and how the character stands (a fall the server counted goes on).
     */
    resume(id: string) {
      const party = partyOf.get(id);
      const member = party?.members.get(id);
      const player = connected(id);
      if (!party || !member || !player) return undefined;
      // Only the tab allowed to play gets here (findActivePlay); a takeover already moved the run to it.
      member.playId = player.playId;
      member.stats = player.stats;
      clearTimeout(member.away);
      member.away = undefined;
      // Before the news that nobody is left. Told twice does no harm.
      for (const data of member.missed ?? []) sendRaw(id, data);
      const own = party.hunt?.autoPilot(id, false);
      return {
        view: viewOf(party, id),
        huntId: member.huntId,
        unpaidSummaries: own ? own.unpaidSummaries : structuredClone(member.unpaidSummaries),
        ...(own && { self: { hp: own.hp, reviveInMs: own.reviveInMs } }),
      };
    },
    /** A save that includes the rewards `marks` name was stored: those kills of the run going on are forgotten. */
    paid(id: string, marks: readonly HuntPaidMark[]) {
      const party = partyOf.get(id);
      const member = party?.members.get(id);
      const n = member ? paidUpTo(marks, member.huntId) : 0;
      if (!party || !member || n <= 0) return;
      if (party.hunt) party.hunt.paid(id, n);
      else if (n > member.paidKillN) {
        member.paidKillN = n;
        member.unpaidSummaries = trimKillSummaries(member.unpaidSummaries, member.huntId, n);
      }
      save(id, recordOf(party, id, member));
    },
    setStats(id: string, stats: FighterStats) {
      const member = memberOf(id);
      if (!member) return;
      member.stats = stats;
      partyOf.get(id)?.hunt?.setStats(id, stats);
    },
    /**
     * `replaced`: another tab of the account takes over play; its runs move to `keepPlayId` at once and the server
     * fights on until it connects. `signed_out`: they are over, also runs whose connection is lost right now.
     */
    leaveAccount(accountId: string, reason: 'replaced' | 'signed_out', keepPlayId?: string) {
      for (const [id, party] of [...partyOf]) {
        const member = party.members.get(id);
        if (member?.accountId !== accountId || member.playId === keepPlayId) continue;
        if (reason === 'replaced' && keepPlayId) {
          member.playId = keepPlayId;
          lost(id);
        } else leave(id, 'end');
      }
    },
    /** Stores every run as it stands, for a restart. */
    async close() {
      closed = true;
      clearInterval(autoSave);
      clearInterval(autoTouch);
      for (const room of rooms.values()) room.timers.forEach(clearTimeout);
      const writes: Promise<void>[] = [];
      for (const [id, party] of partyOf) {
        const m = party.members.get(id)!;
        clearTimeout(m.away);
        clearTimeout(m.limit);
        // Also the kills told a moment ago: the connection closes before their game can pay and save them.
        writes.push(persist(id, recordOf(party, id, m)).catch(failed));
        if (!isHere(id, m)) touch(id);
      }
      for (const party of new Set(partyOf.values())) party.hunt?.close();
      await Promise.all(writes);
    },
  };
}
