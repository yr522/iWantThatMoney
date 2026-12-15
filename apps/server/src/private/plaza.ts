import type { Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { WebSocket, WebSocketServer } from 'ws';
import {
  PARTY_CHAT_MAX, PLAZA_CHANNELS, computeCombatPower, isInnHours, isInnRoom, isPlazaChannel, sanitizeEmote, sanitizePlazaCoord, sanitizePlazaSnapshot,
  type ChatMessage, type InnListing, type InnRefusal, type PlazaPlayerSnapshot,
} from '@moratorium/shared';
import { findActivePlay, type Character } from './accounts.js';
import { touchLastSeen } from './characters.js';
import type { Config } from './config.js';
import type { Database } from './db/client.js';
import { worldState } from './db/schema.js';
import { createInn } from './inn.js';
import { createParties, isZoneId } from './party.js';
import { KeyedLimiter, TokenBucket } from './rateLimit.js';
import { cameThroughProxy, clientIp, hasAllowedOrigin, readSessionCookie } from './request.js';
import { hashSecret } from './secrets.js';

const TICK_MS = 100;
export const HEARTBEAT_MS = 30_000;
const MAX_BUFFERED_BYTES = 512 * 1024;
const CHAT_HISTORY = 20;
/** What a report can quote of the reported player. */
const REPORT_HISTORY = 10;
const WORLD_LIGHT_KEY = 'residual_light';
const WORLD_LIGHT_START = 6240;
/** Where a player stands after entering a place until their own client says otherwise. */
const ENTRANCE = { x: 610, y: 470 };

/** Application close codes. The client must not auto-reconnect after these. */
export const CLOSE_CODES = { replaced: 4001, signed_out: 4002 } as const;

interface Limits {
  total: TokenBucket;
  move: TokenBucket;
  chat: TokenBucket;
  other: TokenBucket;
}

/** A connection whose session and tab are being confirmed. It receives and sends nothing yet. */
interface Entrant {
  ws: WebSocket;
  accountId: string;
  tokenHash: string;
  playId: string;
  /** Room of the inn this player was in before reconnecting; 0 is the plaza. */
  place: number;
  /** Which channel of the town square this player stands in when outside. */
  channel: number;
}

interface Player extends Entrant {
  snapshot: PlazaPlayerSnapshot;
  /** The list this player has open and gets updates for. */
  watching?: List;
  moved: boolean;
  alive: boolean;
  /** Answered the last ping that was sent before starting a match. */
  answered: boolean;
  limits: Limits;
}

type List = 'inn' | 'rooms' | 'channels';

export interface PlazaOptions {
  heartbeatMs?: number;
  matchMs?: number;
  rejoinMs?: number;
  innHourMs?: number;
}

export type Plaza = ReturnType<typeof createPlaza>;

function snapshotOf(c: Character): PlazaPlayerSnapshot {
  const profile = { ...c.profile, id: c.id, nickname: c.nickname };
  return sanitizePlazaSnapshot({ ...profile, combatPower: computeCombatPower(profile), x: undefined, y: undefined })!;
}

function reject(socket: Duplex, status: string) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

export function createPlaza(config: Config, db: Database, { heartbeatMs = HEARTBEAT_MS, matchMs, rejoinMs, innHourMs }: PlazaOptions = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  /** Keyed by character id. Entries are only touched by the socket that owns them. */
  const players = new Map<string, Player>();
  const entering = new Set<Entrant>();
  /** Per account, so reconnecting doesn't refill them. Bounded by the number of accounts. */
  const limitsByAccount = new Map<string, Limits>();
  /** Per channel. Room and party chat are never kept here. */
  const recentChats: ChatMessage[][] = Array.from({ length: PLAZA_CHANNELS }, () => []);
  /** Per character, what they said lately anywhere: quoted when someone reports them. */
  const saidLately = new Map<string, Array<{ at: number; text: string }>>();
  const upgradeLimit = new KeyedLimiter(0.5, 20);
  let worldLight = WORLD_LIGHT_START;

  const send = (p: Player, data: string) => {
    if (p.ws.readyState !== WebSocket.OPEN) return;
    if (p.ws.bufferedAmount > MAX_BUFFERED_BYTES) return void p.ws.terminate();
    p.ws.send(data);
  };
  const tell = (p: Player, payload: unknown) => send(p, JSON.stringify(payload));
  /** Who can see each other: one channel of the town square (below 0) or one room of the inn, whatever the channel. */
  const spotOf = (p: { place: number; channel: number }) => p.place || -p.channel;
  const standingIn = (spot: number) => [...players.values()].filter((p) => spotOf(p) === spot && !parties.inDungeon(p.snapshot.id));
  const broadcast = (payload: unknown) => {
    const data = JSON.stringify(payload);
    for (const p of players.values()) send(p, data);
  };
  /** To everyone who belongs to a spot, also while they hunt. */
  const toSpot = (spot: number, payload: unknown, exceptId?: string) => {
    const data = JSON.stringify(payload);
    for (const [id, p] of players) if (spotOf(p) === spot && id !== exceptId) send(p, data);
  };
  const channelCounts = () => {
    const counts = new Array<number>(PLAZA_CHANNELS).fill(0);
    for (const p of players.values()) counts[p.channel - 1]++;
    return counts;
  };

  function said(id: string, text: string) {
    const lines = saidLately.get(id) ?? [];
    lines.push({ at: Date.now(), text });
    if (lines.length > REPORT_HISTORY) lines.shift();
    saidLately.set(id, lines);
  }

  const inn = createInn({ db, hourMs: innHourMs, onEnded: (room) => {
    for (const p of [...players.values()]) if (p.place === room) moveTo(p, 0);
    tellWatchers('inn');
  } });

  const innFor = (p: Player) => ({
    type: 'inn',
    waitMs: inn.waitMs(p.snapshot.id),
    rooms: inn.rooms().map((room): InnListing => ({ ...inn.get(room)!, guests: standingIn(room).length })),
  });

  const listFor = (p: Player, list: List) =>
    list === 'inn' ? innFor(p) : list === 'rooms' ? { type: 'rooms', rooms: parties.listRooms() } : { type: 'channels', counts: channelCounts() };

  function tellWatchers(list: List) {
    for (const p of players.values()) if (p.watching === list) tell(p, listFor(p, list));
  }

  /** What a player needs to know about where they are. */
  const placeOf = (p: Player) => ({ room: inn.get(p.place), players: standingIn(spotOf(p)).map((other) => other.snapshot) });

  function moveTo(p: Player, place: number) {
    const { id } = p.snapshot;
    if (p.place === place) return;
    const standing = !parties.inDungeon(id);
    if (standing) toSpot(spotOf(p), { type: 'player_leave', id }, id);
    p.place = place;
    p.moved = false;
    Object.assign(p.snapshot, { x: ENTRANCE.x, y: ENTRANCE.y, moving: false, emote: null });
    tell(p, { type: 'place', ...placeOf(p) });
    if (standing) toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, id);
    tellWatchers('inn');
  }

  /** Inside a room nothing visible changes: the new channel counts from the moment they step outside. */
  function changeChannel(p: Player, channel: number) {
    const { id } = p.snapshot;
    if (p.channel === channel || parties.inDungeon(id)) return;
    const outside = !p.place;
    if (outside) toSpot(spotOf(p), { type: 'player_leave', id }, id);
    p.channel = channel;
    tell(p, {
      type: 'channel', channel,
      ...(outside && { players: standingIn(spotOf(p)).map((other) => other.snapshot), recentChats: recentChats[channel - 1] }),
    });
    if (outside) toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, id);
    tellWatchers('channels');
  }

  async function rentRoom(p: Player, room: number, hours: 1 | 2 | 3) {
    const { id, nickname } = p.snapshot;
    let refused: InnRefusal | undefined;
    try {
      refused = await inn.rent(id, nickname, room, hours);
    } catch {
      console.error('[plaza] inn rental was not saved');
      refused = 'failed';
    }
    // The connection may have been replaced meanwhile.
    const current = players.get(id);
    if (refused) {
      if (current) tell(current, { type: 'inn_refused', reason: refused });
    } else if (current) moveTo(current, room);
    tellWatchers('inn');
  }

  /** Someone in a dungeon stays connected but does not stand in the plaza. */
  const parties = createParties({
    matchMs,
    rejoinMs,
    connected: (id) => {
      const p = players.get(id);
      return p && { playId: p.playId, accountId: p.accountId, info: p.snapshot };
    },
    probe: (id) => {
      const p = players.get(id);
      if (!p) return;
      p.answered = false;
      p.ws.ping();
    },
    answered: (id) => players.get(id)?.answered ?? false,
    send: (id, payload) => {
      const p = players.get(id);
      if (p) send(p, JSON.stringify(payload));
    },
    sendRaw: (id, data) => {
      const p = players.get(id);
      if (p) send(p, data);
    },
    onEnter: (id) => {
      const p = players.get(id);
      if (!p) return;
      p.moved = false;
      Object.assign(p.snapshot, { x: ENTRANCE.x, y: ENTRANCE.y, moving: false, emote: null });
      toSpot(spotOf(p), { type: 'player_leave', id }, id);
      if (p.place) tellWatchers('inn');
    },
    onRooms: () => tellWatchers('rooms'),
  });

  /** Back to where the player was before the dungeon. */
  function endDungeon(p: Player) {
    if (!parties.inDungeon(p.snapshot.id)) return;
    parties.leave(p.snapshot.id);
    toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, p.snapshot.id);
    // Movement there was not sent to them meanwhile.
    tell(p, positionsOf(standingIn(spotOf(p))));
    if (p.place) tellWatchers('inn');
  }

  const positionsOf = (list: Player[]) => ({
    type: 'tick',
    positions: list.map(({ snapshot: s }) => ({ id: s.id, x: Math.round(s.x), y: Math.round(s.y), facing: s.facing, moving: s.moving })),
  });

  async function contributeLight(amount: number) {
    const [row] = await db
      .insert(worldState)
      .values({ key: WORLD_LIGHT_KEY, value: WORLD_LIGHT_START + amount })
      .onConflictDoUpdate({ target: worldState.key, set: { value: sql`${worldState.value} + ${amount}` } })
      .returning({ value: worldState.value });
    // Concurrent contributions may return out of order; the total only grows.
    worldLight = Math.max(worldLight, row.value);
    broadcast({ type: 'world_light', worldResidualLight: worldLight });
  }

  function onMessage(p: Player, raw: string) {
    if (!p.limits.total.take()) return void p.ws.close(1008, 'too many messages');
    let msg: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return;
      msg = parsed as Record<string, unknown>;
    } catch {
      return;
    }
    const s = p.snapshot;
    if (msg.type === 'match_join') {
      if (!isZoneId(msg.zoneId) || !Number.isSafeInteger(msg.request) || !p.limits.other.take()) return;
      // Still in a run that started while the player was cancelling.
      endDungeon(p);
      parties.join(s.id, msg.zoneId, msg.request as number);
    } else if (msg.type === 'room_create') {
      if (!isZoneId(msg.zoneId) || !Number.isSafeInteger(msg.request)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'room_refused', request: msg.request, reason: 'busy' });
      endDungeon(p);
      parties.createRoom(s.id, msg.zoneId, msg.request as number);
    } else if (msg.type === 'room_join') {
      if (typeof msg.roomId !== 'string' || !Number.isSafeInteger(msg.request)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'room_refused', request: msg.request, reason: 'busy' });
      endDungeon(p);
      parties.joinRoom(s.id, msg.roomId, msg.request as number);
    } else if (msg.type === 'room_start') {
      parties.startMade(s.id);
    } else if (msg.type === 'watch') {
      p.watching = msg.list === 'inn' || msg.list === 'rooms' || msg.list === 'channels' ? msg.list : undefined;
      if (p.watching) tell(p, listFor(p, p.watching));
    } else if (msg.type === 'channel') {
      if (isPlazaChannel(msg.channel) && p.limits.other.take()) changeChannel(p, msg.channel);
    } else if (msg.type === 'inn_rent') {
      if (!isInnRoom(msg.room) || !isInnHours(msg.hours)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'inn_refused', reason: 'failed' });
      void rentRoom(p, msg.room, msg.hours);
    } else if (msg.type === 'inn_enter') {
      if (!isInnRoom(msg.room)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'inn_refused', reason: 'failed' });
      if (inn.get(msg.room)) moveTo(p, msg.room);
      else tell(p, { type: 'inn_refused', reason: 'ended' });
    } else if (msg.type === 'inn_leave') {
      moveTo(p, 0);
    } else if (msg.type === 'match_cancel') {
      parties.cancel(s.id);
    } else if (msg.type === 'solo_dungeon') {
      if (isZoneId(msg.zoneId)) parties.enterAlone(s.id, msg.zoneId);
    } else if (msg.type === 'party_leave') {
      endDungeon(p);
    } else if (msg.type === 'party_chat' && typeof msg.text === 'string') {
      const text = msg.text.trim().slice(0, PARTY_CHAT_MAX);
      // Only what someone could read counts against a player in a report.
      if (text && p.limits.chat.take() && parties.toOthers(s.id, { type: 'party_chat', id: s.id, text })) said(s.id, text);
    } else if (msg.type === 'party_act') {
      parties.huntOf(s.id)?.act(s.id, msg);
    } else if (msg.type === 'party_away') {
      parties.huntOf(s.id)?.away(s.id);
    } else if (msg.type === 'party_speed') {
      if ((msg.speed === 1 || msg.speed === 2) && p.limits.other.take()) parties.huntOf(s.id)?.setSpeed(msg.speed);
    } else if (msg.type === 'move') {
      if (parties.inDungeon(s.id)) return;
      // A stop must never be dropped, or the character would keep walking on other screens.
      if (!p.limits.move.take() && msg.moving === true) return;
      s.x = sanitizePlazaCoord(msg.x) ?? s.x;
      s.y = sanitizePlazaCoord(msg.y) ?? s.y;
      s.facing = msg.facing === -1 ? -1 : 1;
      s.moving = msg.moving === true;
      // Walking ends any pose, so someone who arrives later doesn't see this player still sitting.
      if (s.moving) s.emote = null;
      p.moved = true;
    } else if (msg.type === 'chat' && typeof msg.text === 'string') {
      const text = msg.text.trim().slice(0, 140);
      // Written in a room whose time ran out on the way here: not meant for the plaza.
      if (!text || (msg.room !== undefined && msg.room !== p.place)) return;
      if (!p.limits.chat.take()) return send(p, JSON.stringify({ type: 'chat_refused' }));
      const message: ChatMessage = {
        id: randomUUID(), senderId: s.id, senderName: s.nickname, senderClass: s.classId, text, timestamp: Date.now(),
      };
      said(s.id, text);
      // What is said in a room stays there.
      if (!p.place) {
        const history = recentChats[p.channel - 1];
        history.push(message);
        if (history.length > CHAT_HISTORY) history.shift();
      }
      toSpot(spotOf(p), { type: 'chat', message });
    } else if (msg.type === 'emote' && !parties.inDungeon(s.id) && p.limits.other.take()) {
      s.emote = sanitizeEmote(msg.emote);
      toSpot(spotOf(p), { type: 'player_emote', id: s.id, emote: s.emote });
    } else if (msg.type === 'contribute_light' && p.limits.other.take()) {
      const amount = typeof msg.amount === 'number' && Number.isFinite(msg.amount) ? Math.min(500, Math.floor(msg.amount)) : 0;
      if (amount > 0) contributeLight(amount).catch(() => console.error('[plaza] world light was not saved'));
    }
  }

  function limitsFor(accountId: string): Limits {
    let limits = limitsByAccount.get(accountId);
    if (!limits) {
      limits = { total: new TokenBucket(40, 80), move: new TokenBucket(15, 30), chat: new TokenBucket(1, 5), other: new TokenBucket(2, 10) };
      limitsByAccount.set(accountId, limits);
    }
    return limits;
  }

  function admit(entrant: Entrant, character: Character) {
    const { ws } = entrant;
    const id = character.id;
    const previous = players.get(id);
    const snapshot = snapshotOf(character);
    // A room whose time ran out meanwhile leads back to the plaza.
    const place = inn.get(entrant.place) ? entrant.place : 0;
    if (previous) {
      // Same tab reconnecting: keep its place and close the stale socket.
      if (spotOf(previous) === spotOf({ place, channel: entrant.channel })) Object.assign(snapshot, { x: previous.snapshot.x, y: previous.snapshot.y, facing: previous.snapshot.facing });
      else if (!parties.inDungeon(id)) toSpot(spotOf(previous), { type: 'player_leave', id }, id);
      previous.ws.close(CLOSE_CODES.replaced, 'replaced');
    }
    const player: Player = { ...entrant, place, snapshot, moved: false, alive: true, answered: true, limits: limitsFor(entrant.accountId) };
    players.set(id, player);
    const isCurrent = () => players.get(id) === player;

    ws.on('pong', () => {
      player.alive = true;
      player.answered = true;
    });
    ws.on('message', (raw, isBinary) => {
      if (isCurrent() && !isBinary) onMessage(player, raw.toString());
    });
    ws.on('close', () => {
      // A replaced socket closing late must not remove the new connection.
      if (!isCurrent()) return;
      players.delete(id);
      if (!parties.inDungeon(id)) toSpot(spotOf(player), { type: 'player_leave', id });
      if (player.place) tellWatchers('inn');
      tellWatchers('channels');
      parties.lost(id);
      touchLastSeen(db, id).catch(() => console.warn('[plaza] last seen time was not saved'));
    });

    const party = parties.resume(id);
    send(player, JSON.stringify({
      type: 'welcome', worldResidualLight: worldLight, ...placeOf(player), channel: player.channel,
      recentChats: place ? [] : recentChats[player.channel - 1], party,
    }));
    if (!party) toSpot(spotOf(player), { type: 'player_join', player: snapshot }, id);
    tellWatchers('channels');
    if (place) tellWatchers('inn');
  }

  function disconnect(accountId: string, reason: keyof typeof CLOSE_CODES, keepPlayId?: string) {
    for (const e of entering) {
      if (e.accountId !== accountId || e.playId === keepPlayId) continue;
      entering.delete(e);
      e.ws.close(CLOSE_CODES[reason], reason);
    }
    parties.leaveAccount(accountId, keepPlayId);
    for (const [id, p] of players) {
      if (p.accountId !== accountId || p.playId === keepPlayId) continue;
      players.delete(id);
      p.ws.close(CLOSE_CODES[reason], reason);
      parties.cancel(id);
      toSpot(spotOf(p), { type: 'player_leave', id });
      if (p.place) tellWatchers('inn');
      tellWatchers('channels');
    }
  }

  /**
   * The first lookup may be outdated by the time the socket opens. While this second one runs, disconnect()
   * already knows the socket, so a sign-out or another tab is caught either by the query or by disconnect().
   */
  async function enter(entrant: Entrant) {
    const { ws } = entrant;
    entering.add(entrant);
    ws.on('error', () => ws.terminate());
    ws.on('close', () => entering.delete(entrant));
    try {
      const found = await findActivePlay(db, entrant.tokenHash, entrant.playId);
      if (!entering.delete(entrant) || ws.readyState !== WebSocket.OPEN) return;
      if (!found) return void ws.close(CLOSE_CODES.signed_out, 'signed_out');
      if (!players.has(found.character.id) && players.size >= config.maxPlayers) return void ws.close(1013, 'full');
      admit(entrant, found.character);
    } catch {
      entering.delete(entrant);
      ws.close(1011);
    }
  }

  function attach(server: Server) {
    server.on('upgrade', (req, socket, head) => {
      socket.on('error', () => socket.destroy());
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (url.pathname !== '/plaza') return reject(socket, '404 Not Found');
      if (!cameThroughProxy(config, req) || !hasAllowedOrigin(config, req)) return reject(socket, '403 Forbidden');
      if (!upgradeLimit.take(clientIp(config, req))) return reject(socket, '429 Too Many Requests');
      const tokenHash = hashSecret(readSessionCookie(config, req) ?? '');
      const playId = url.searchParams.get('play') ?? '';
      const place = Number(url.searchParams.get('room'));
      const asked = Number(url.searchParams.get('channel'));
      const channel = isPlazaChannel(asked) ? asked : 1;

      void (async () => {
        const found = await findActivePlay(db, tokenHash, playId);
        if (!found) return reject(socket, '401 Unauthorized');
        if (!players.has(found.character.id) && players.size >= config.maxPlayers) return reject(socket, '503 Service Unavailable');
        if (socket.destroyed) return;
        wss.handleUpgrade(req, socket, head, (ws) => void enter({ ws, accountId: found.character.accountId, tokenHash, playId, place, channel }));
      })().catch(() => reject(socket, '503 Service Unavailable'));
    });
  }

  const tick = setInterval(() => {
    const moved = [...players.values()].filter((p) => p.moved);
    if (!moved.length) return;
    for (const p of moved) p.moved = false;
    for (const spot of new Set(moved.map(spotOf))) {
      const data = JSON.stringify(positionsOf(moved.filter((p) => spotOf(p) === spot)));
      for (const p of standingIn(spot)) send(p, data);
    }
  }, TICK_MS);

  const heartbeat = setInterval(() => {
    for (const p of [...players.values()]) {
      if (!p.alive) {
        p.ws.terminate();
        continue;
      }
      p.alive = false;
      p.ws.ping();
      // Catches expiry and operator actions made outside this process. A failed check is retried next time.
      findActivePlay(db, p.tokenHash, p.playId)
        .then((still) => {
          if (!still && players.get(p.snapshot.id) === p) disconnect(p.accountId, 'signed_out');
        })
        .catch(() => console.warn('[plaza] session check failed'));
    }
  }, heartbeatMs);

  /** The only way others see a new name, look, level or power: after it was saved. */
  function refresh(character: Character) {
    const p = players.get(character.id);
    if (!p) return;
    const before = JSON.stringify(p.snapshot);
    const { x, y, facing, moving, emote } = p.snapshot;
    p.snapshot = { ...snapshotOf(character), x, y, facing, moving, emote };
    inn.renamed(character.id, character.nickname);
    if (JSON.stringify(p.snapshot) !== before && !parties.inDungeon(character.id)) toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, character.id);
  }

  function notify(accountId: string, payload: unknown) {
    for (const p of players.values()) if (p.accountId === accountId) send(p, JSON.stringify(payload));
  }

  return {
    attach,
    refresh,
    notify,
    disconnect,
    recentChatsOf: (characterId: string) => [...(saidLately.get(characterId) ?? [])],
    together: parties.together,
    /** A character's pictures changed: those who can see them load them again. */
    artChanged: (characterId: string) => parties.toOthers(characterId, { type: 'party_art', id: characterId }),
    online: () => players.size,
    async load() {
      const [row] = await db.select().from(worldState).where(eq(worldState.key, WORLD_LIGHT_KEY));
      if (row) worldLight = row.value;
      await inn.load();
    },
    close() {
      clearInterval(tick);
      clearInterval(heartbeat);
      parties.close();
      inn.close();
      for (const p of [...players.values(), ...entering]) p.ws.close(1012, 'restarting');
      wss.close();
    },
  };
}
