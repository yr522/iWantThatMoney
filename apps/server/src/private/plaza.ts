import type { Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { eq, sql } from 'drizzle-orm';
import { WebSocket, WebSocketServer } from 'ws';
import { performance } from 'node:perf_hooks';
import {
  FIELD_MAPS, MAX_HUNT_DURATION_MS, PARTY_CHAT_MAX, PLAZA_CHANNELS, RAID_ZONE_ID, computeCharacterStats, computeCombatPower, encodeKillSummaries, getLifeLicenses, encodePositions, isAllowedWhileHunting,
  createFieldMoveState, findSafeSpawn, isFieldMapId, isFieldPointClear, isInnHours, isInnRoom, isPlazaChannel, parseFieldWireCoord, warpNear,
  MAX_OWNED_PETS, PET_FULLNESS_DECAY_MS_PER_POINT, PET_BOND_MAX_LEVEL, PET_GATHER_FULLNESS_COST, PET_TIMID_METRES_PER_BOND, activePetOf, getFieldMaxMoveSpeed, isPetHungry, petGatherDamage, sanitizeEmote, sanitizePlazaCoord, sanitizePlazaSnapshot, validateFieldMap, validateFieldMoveStep,
  type ActiveHuntRecord, type OwnedPet, type AutoKillSummary, type ChatMessage, type FieldMapDef, type FieldMapId, type HuntPaidMark, type FieldMode, type FieldMoveBudgetState, type FieldMoveRejectReason,
  type GameAction, type HuntView, type InnListing, type InnRefusal, type PlazaPlayerSnapshot,
} from '@moratorium/shared';
import { findActivePlay, stillPlaying, type Character } from './accounts.js';
import { characterIdOf, endStoredHunt, forgetEndReason, markHuntPaid, setActiveHunt, touchLastSeen } from './characters.js';
import type { Config } from './config.js';
import type { Database } from './db/client.js';
import { worldState } from './db/schema.js';
import { createGatherFields, isGatherFieldId, type GatherFieldId } from './gatherFields.js';
import { createInn } from './inn.js';
import type { FighterStats } from './hunt.js';
import { createParties, isZoneId } from './party.js';
import { createRaids } from './raidRun.js';
import { createPetWalks } from './petWalks.js';
import { addWalkedPetBond, drainOwnedPetFullness, getPetsOf, insertTamedPet } from './pets.js';
import { createWildPets, wildPetRoomKey, type WildPetEvent } from './wildPets.js';
import { createRanch } from './ranch.js';
import { KeyedLimiter, TokenBucket } from './rateLimit.js';
import { cameThroughProxy, clientIp, hasAllowedOrigin, readSessionCookie } from './request.js';
import { hashSecret } from './secrets.js';

const RANCH_FIELD: FieldMapId = 'solaris_ranch';
const TICK_MS = 100;
export const HEARTBEAT_MS = 30_000;
const MAX_BUFFERED_BYTES = 512 * 1024;
const CHAT_HISTORY = 20;
/** What a report can quote of the reported player. */
const REPORT_HISTORY = 10;
const WORLD_LIGHT_KEY = 'residual_light';
const WORLD_LIGHT_START = 6240;
/** Where a player stands after entering a legacy 2D place until their own client says otherwise. */
const ENTRANCE = { x: 610, y: 470 };
const DEFAULT_FIELD_ID: FieldMapId = 'solaris_plaza';
/** Bounded lifetime and max entries for restoring a player's last confirmed position after a clean socket drop. */
const RECONNECT_POS_TTL_MS = 5 * 60_000;
const RECONNECT_POS_MAX = 1000;

/**
 * Application close codes. The client must not auto-reconnect after these.
 * `class_reselect`: the free class choice is still open; the game must be started again to make it.
 */
export const CLOSE_CODES = { replaced: 4001, signed_out: 4002, no_character: 4003, class_reselect: 4004 } as const;

interface Limits {
  total: TokenBucket;
  move: TokenBucket;
  chat: TokenBucket;
  other: TokenBucket;
  view: TokenBucket;
  light: TokenBucket;
  /** Pet headbutts while gathering: their own bucket, so they never eat the owner's swings out of `other`. */
  petGather: TokenBucket;
}

interface PlaceTarget {
  /** Room of the inn (1..5); 0 is an outdoor field/plaza. */
  place: number;
  fieldMode: FieldMode;
  fieldId: FieldMapId;
  mapVersion: number;
}

interface RecentPosition extends PlaceTarget {
  accountId: string;
  playId: string;
  channel: number;
  x: number;
  y: number;
  facing: 1 | -1;
  savedAt: number;
  /** Carry move budget/timestamp across same-field reconnects to prevent rapid-reconnect burst refills within the same second. */
  moveBudget: number | null;
  moveLastAtMs: number | null;
}

/** A connection whose session and tab are being confirmed. It receives and sends nothing yet. */
interface Entrant extends PlaceTarget {
  ws: WebSocket;
  accountId: string;
  tokenHash: string;
  playId: string;
  /** Which channel of the town square this player stands in when outside. */
  channel: number;
  /** This page understands `encodePositions`; pages from before it get the long form. */
  shortTicks: boolean;
  /** False for a page from before 수동 던전, which could neither show a run nor leave it. */
  knowsRaids: boolean;
}

interface Player extends Entrant {
  snapshot: PlazaPlayerSnapshot;
  /** What the server fights with when it fights for this player (docs/27-background-hunt.md §3-7). */
  stats: FighterStats;
  /** The stored run as it was when connecting, until a lone hunt picks it up again. */
  storedHunt?: ActiveHuntRecord | null;
  /** Characters this player blocked, as last saved. */
  blocked: ReadonlySet<string>;
  /** Incremented on every place/channel/dungeon-return transition to reject stale packets. */
  placeSeq: number;
  lastMoveSeq: number;
  /** Licence levels the gathering damage and loot are rolled with. */
  lifeLevels: { mining: number; logging: number };
  /** Non-null only while standing outdoors in a 2.5D field. */
  moveState: FieldMoveBudgetState | null;
  /** The list this player has open and gets updates for. */
  watching?: List;
  moved: boolean;
  alive: boolean;
  /** Answered the last ping that was sent before starting a match. */
  answered: boolean;
  limits: Limits;
  /** The pet that follows them, as stored (docs/40-pets.md). */
  pets: OwnedPet[];
  pet: OwnedPet | null;
  /** A tame is being stored for this player; a second one waits for its answer. */
  tamingBusy: boolean;
}

/** `raids`: the rooms for 수동 던전. Pages from before it only know `rooms`. */
type List = 'inn' | 'rooms' | 'raids' | 'channels';

export interface PlazaOptions {
  heartbeatMs?: number;
  matchMs?: number;
  rejoinMs?: number;
  innHourMs?: number;
  /** One hunt's longest time (12 hours); shorter in tests. */
  maxHuntMs?: number;
  /** How often the server saves what it fights for players without a connection. */
  autoSaveMs?: number;
  /** How often those players count as present (45 s), so no offline reward builds up meanwhile. */
  autoTouchMs?: number;
  /** How long someone the server fights for stays down (30 s). */
  reviveMs?: number;
  /** How long a lost connection keeps its place in 수동 던전; shorter in tests. */
  raidRejoinMs?: number;
  /** Optional monotonic clock override (ms) for deterministic testing. */
  now?: () => number;
  /** Wall clock of the ranch, whose times are stored. */
  ranchNow?: () => number;
  /** Wall clock of pet fullness (epoch ms), whose times are stored. */
  petNow?: () => number;
  /** Metres a timid pet walks for one bond EXP; shorter in tests. */
  petWalkMetres?: number;
}

/** What the plaza needs of a character. */
type Visible = Pick<Character, 'id' | 'nickname' | 'profile'>;

export type Plaza = ReturnType<typeof createPlaza>;

function snapshotOf(c: Visible, gm: boolean, pet: OwnedPet | null, nowMs: number): PlazaPlayerSnapshot {
  const profile = { ...c.profile, id: c.id, nickname: c.nickname };
  return sanitizePlazaSnapshot({ ...profile, combatPower: computeCombatPower(profile), x: undefined, y: undefined, no: undefined, gm, pet: activePetOf(pet ? [pet] : [], nowMs) })!;
}

/**
 * Others are told a pet's new `hungryAt` after headbutts only when it turned hungry or not, or once it is this far off
 * what they were told (10 points): gathering costs a point a headbutt, and a whole player update for each is too much.
 */
const PET_HUNGRY_AT_RESEND_MS = 10 * PET_FULLNESS_DECAY_MS_PER_POINT;

/** Without fields that are undefined, which nobody receives. */
const asSent = (s: PlazaPlayerSnapshot): unknown => JSON.parse(JSON.stringify(s));

const blockedBy = (c: Visible): ReadonlySet<string> => new Set(c.profile.blockedIds);

const lifeLevelsOf = (c: Visible) => {
  const licenses = getLifeLicenses(c.profile);
  return { mining: licenses.mining.level, logging: licenses.logging.level };
};

/** Without the meal: it may wear off while the server fights for them. */
function statsOf(c: Visible): FighterStats {
  const { atk, def, maxHp } = computeCharacterStats(c.profile);
  return { atk, def, maxHp };
}

function reject(socket: Duplex, status: string) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

export function createPlaza(config: Config, db: Database, { heartbeatMs = HEARTBEAT_MS, matchMs, rejoinMs, innHourMs, maxHuntMs = MAX_HUNT_DURATION_MS, autoSaveMs, autoTouchMs, reviveMs, raidRejoinMs, now = () => performance.now(), ranchNow, petNow = Date.now, petWalkMetres = PET_TIMID_METRES_PER_BOND }: PlazaOptions = {}) {
  for (const map of Object.values(FIELD_MAPS)) validateFieldMap(map);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });
  /** Keyed by character id. Entries are only touched by the socket that owns them. */
  const players = new Map<string, Player>();
  const entering = new Set<Entrant>();
  /** Per account, so reconnecting doesn't refill them. Bounded by the number of accounts. */
  const limitsByAccount = new Map<string, Limits>();
  /** Bounded reconnect cache so a brief socket drop restores the player's last confirmed spot. */
  const recentPositions = new Map<string, RecentPosition>();
  /** Per outdoor spot key (legacy2d vs field25d vs field id/version). Inn room chat is never kept. */
  const recentChats = new Map<string, ChatMessage[]>();
  /** Per character, what they said lately anywhere: quoted when someone reports them. */
  const saidLately = new Map<string, Array<{ at: number; text: string }>>();
  const rejectCounts: Record<FieldMoveRejectReason, number> = { bounds: 0, collision: 0, speed: 0, coord: 0, seq: 0, rate: 0 };
  const upgradeLimit = new KeyedLimiter(0.5, 20);
  const gather = createGatherFields();
  let worldLight = WORLD_LIGHT_START;
  let connections = 0;
  /** Hunt writes per character, one after another so the last one wins. */
  const huntWrites = new Map<string, Promise<void>>();
  function writeHunt(id: string, write: () => Promise<void>): Promise<void> {
    const next = (huntWrites.get(id) ?? Promise.resolve()).then(write);
    const done = next.catch(() => {}).then(() => {
      if (huntWrites.get(id) === done) huntWrites.delete(id);
    });
    huntWrites.set(id, done);
    return next;
  }
  const notSaved = () => console.warn('[plaza] hunt was not saved');
  /** One character per account; known from its first connection, so its hunt writes can be queued by character. */
  const characterOfAccount = new Map<string, string>();

  const isOutdoor25D = (t: Pick<PlaceTarget, 'place' | 'fieldMode'>) => t.place === 0 && t.fieldMode === 'field25d';
  const send = (p: Player, data: string) => {
    if (p.ws.readyState !== WebSocket.OPEN) return;
    if (p.ws.bufferedAmount > MAX_BUFFERED_BYTES) return void p.ws.terminate();
    p.ws.send(data);
  };
  const tell = (p: Player, payload: unknown) => send(p, JSON.stringify(payload));
  /**
   * Who can see each other: inn rooms share across modes; outdoor separates legacy2d, fieldId, mapVersion, and channel.
   * There is only one ranch, so everybody in it meets whatever their channel.
   */
  const spotOf = (p: Pick<Entrant, 'place' | 'channel' | 'fieldMode' | 'fieldId' | 'mapVersion'>): string =>
    p.place > 0
      ? `inn:${p.place}`
      : p.fieldMode === 'field25d'
        ? `field:${p.fieldId}:v${p.mapVersion}:ch:${p.fieldId === RANCH_FIELD ? 'all' : p.channel}`
        : `legacy:ch:${p.channel}`;
  const standingIn = (spot: string) => [...players.values()].filter((p) => spotOf(p) === spot && !inFight(p.snapshot.id));
  const gatherSpot = (channel: number, fieldId: GatherFieldId) =>
    spotOf({ place: 0, channel, fieldMode: 'field25d', fieldId, mapVersion: FIELD_MAPS[fieldId].version });
  /** Tells a player the nodes of the mine or lumber yard they stand in. */
  function sendGatherSync(p: Player) {
    if (!isOutdoor25D(p) || !isGatherFieldId(p.fieldId)) return;
    tell(p, { type: 'gather_sync', fieldId: p.fieldId, nodes: gather.getSnapshot(p.channel, p.fieldId, now()) });
  }
  /**
   * A swing of the player (`gather_hit`) or a headbutt of their pet (`gather_pet_hit`, docs/40-pets.md). Pets are
   * checked here, from the stored pet, never from what the client says.
   */
  function gatherHit(p: Player, msg: Record<string, unknown>, byPet = false) {
    const fieldId = p.fieldId;
    if (!isOutdoor25D(p) || !isGatherFieldId(fieldId) || msg.fieldId !== fieldId || typeof msg.nodeId !== 'string' || msg.nodeId.length > 32) return;
    if (byPet && !p.pet) return;
    // Same rule as the rest of the game: a background hunt blocks gathering (see ALLOWED_WHILE_HUNTING.gather).
    if (inFight(p.snapshot.id) || mayNot(p, 'gather') || !(byPet ? p.limits.petGather : p.limits.other).take()) return;
    const map = FIELD_MAPS[fieldId];
    const pos = { x: p.snapshot.x / map.units, z: p.snapshot.y / map.units };
    const activity = map.mining?.activity ?? 'mining';
    const isPresent = (id: string) => { const o = players.get(id); return !!o && o.channel === p.channel && o.fieldId === fieldId && isOutdoor25D(o); };
    const res = byPet
      ? gather.hitNodeByPet(p.channel, fieldId, p.snapshot.id, p.snapshot.nickname, p.lifeLevels[activity], pos, msg.nodeId, now(), isPresent, petGatherDamage(p.pet?.temperament))
      : gather.hitNode(p.channel, fieldId, p.snapshot.id, p.snapshot.nickname, p.lifeLevels[activity], pos, msg.nodeId, msg.grade, now(), isPresent);
    if (!res.ok) return;
    if (byPet && p.pet) drainPet(p.snapshot.id, p.pet.id);
    const spot = gatherSpot(p.channel, fieldId);
    toSpot(spot, { type: 'gather_node_hit', fieldId, ...res.hit });
    const done = res.broken;
    if (!done) return;
    toSpot(spot, { type: 'gather_node_break', fieldId, nodeId: done.nodeId, winnerId: done.winnerId, winnerName: done.winnerName, xWorld: done.xWorld, zWorld: done.zWorld });
    const winner = done.winnerId ? players.get(done.winnerId) : undefined;
    if (winner) tell(winner, { type: 'gather_reward', fieldId, nodeId: done.nodeId, activity: done.activity, tier: done.tier, drops: done.drops, lifeExp: done.lifeExp });
  }
  const wildPets = createWildPets({ now });
  const hasWildPets = (p: Pick<Player, 'place' | 'fieldMode' | 'fieldId'>) => isOutdoor25D(p) && !!(FIELD_MAPS[p.fieldId] as FieldMapDef).wildPets;
  const wildSpot = (channel: number, fieldId: FieldMapId) =>
    spotOf({ place: 0, channel, fieldMode: 'field25d', fieldId, mapVersion: FIELD_MAPS[fieldId].version });
  const tellWildPet = (ev: WildPetEvent) => {
    // One that wandered off is told as the list without it, which pages from before pets left by themselves know too.
    if (ev.kind === 'leave') {
      toSpot(wildSpot(ev.channel, ev.fieldId), { type: 'wild_pets_sync', fieldId: ev.fieldId, now: now(), pets: wildPets.getSnapshot(ev.channel, ev.fieldId, now()) });
      return;
    }
    toSpot(wildSpot(ev.channel, ev.fieldId), { type: `wild_pet_${ev.kind}`, fieldId: ev.fieldId, now: now(), pet: ev.pet });
  };
  /** Tells a player the wild pets of the field they stand in. Times are on the server's clock, sent as `now`. */
  function sendWildPetsSync(p: Player) {
    if (!hasWildPets(p) || inFight(p.snapshot.id)) return;
    tell(p, { type: 'wild_pets_sync', fieldId: p.fieldId, now: now(), pets: wildPets.getSnapshot(p.channel, p.fieldId, now()) });
  }
  /** Lets go of whatever the player holds, telling the field it belongs to. */
  const releaseWildPet = (p: Player) => wildPets.releaseHold(p.snapshot.id, now()).forEach(tellWildPet);
  /** Leaving the spot (field, channel, floor, room, fight, connection): what the player held there ends at once. */
  const leaveSpotHolds = (p: Player) => {
    releaseWildPet(p);
    gather.clearActiveGather(p.snapshot.id);
  };
  const wildPetPos = (p: Player) => {
    const { units } = FIELD_MAPS[p.fieldId];
    return { x: p.snapshot.x / units, z: p.snapshot.y / units };
  };
  const refuseWildPet = (p: Player, petId: unknown, reason: string) =>
    tell(p, { type: 'wild_pet_refused', petId: typeof petId === 'string' ? petId.slice(0, 32) : null, reason });
  const wildPetAsk = (p: Player, msg: Record<string, unknown>) =>
    hasWildPets(p) && msg.fieldId === p.fieldId && !inFight(p.snapshot.id) && !mayNot(p, 'pet');
  function wildPetHold(p: Player, msg: Record<string, unknown>) {
    if (!wildPetAsk(p, msg) || !p.limits.other.take()) return;
    if (p.pets.length >= MAX_OWNED_PETS) return refuseWildPet(p, msg.petId, 'has_pet');
    if (p.tamingBusy) return refuseWildPet(p, msg.petId, 'busy');
    const res = wildPets.hold(p.channel, p.fieldId, p.snapshot.id, wildPetPos(p), msg.petId, now());
    res.released.forEach(tellWildPet);
    if (!res.ok) return refuseWildPet(p, msg.petId, res.reason);
    tellWildPet({ channel: p.channel, fieldId: p.fieldId, kind: 'update', pet: res.pet });
  }
  /**
   * The pet is reserved while it is stored, so nobody else holds it and nothing respawns in its place; only once it
   * is stored does the field lose it and the player gain it. Storing checks the character still plays in this tab.
   */
  async function wildPetTame(p: Player, msg: Record<string, unknown>) {
    if (!wildPetAsk(p, msg) || !p.limits.other.take()) return;
    if (p.pets.length >= MAX_OWNED_PETS) return refuseWildPet(p, msg.petId, 'has_pet');
    if (p.tamingBusy) return refuseWildPet(p, msg.petId, 'busy');
    const { channel, fieldId, playId } = p;
    const id = p.snapshot.id;
    const res = wildPets.completeTame(channel, fieldId, id, wildPetPos(p), msg.petId, now());
    if (!res.ok) {
      res.released.forEach(tellWildPet);
      return refuseWildPet(p, msg.petId, res.reason);
    }
    p.tamingBusy = true;
    let stored: OwnedPet | null = null;
    try {
      stored = await insertTamedPet(db, id, playId, { species: res.pet.species, color: res.pet.color });
    } catch {
      console.error('[plaza] tamed pet was not saved');
    } finally {
      p.tamingBusy = false;
    }
    if (!stored) {
      // All slots full (another tab tamed meanwhile), no longer plays here, or the write failed: the squirrel stays.
      const back = wildPets.cancelTame(channel, fieldId, res.pet.id, id, now());
      if (back) tellWildPet(back);
      if (players.get(id) === p) refuseWildPet(p, res.pet.id, 'failed');
      return;
    }
    if (wildPets.finishTame(channel, fieldId, res.pet.id, id)) {
      toSpot(wildSpot(channel, fieldId), { type: 'wild_pet_tamed', fieldId, petId: res.pet.id, by: id });
    }
    const owner = players.get(id);
    if (owner && !owner.pets.some((p) => p.id === stored.id)) setRoster(id, [...owner.pets, stored]);
    const current = players.get(id);
    if (current) tell(current, { type: 'wild_pet_tame_ok', fieldId, wildId: res.pet.id, pet: stored });
  }
  /**
   * The pet that follows a character changed (tamed, renamed, let go): others see it at once. News of the same pet older
   * than what is known (a lower `rev`, e.g. a rename answered after a headbutt was stored) is dropped; another pet or
   * none always counts.
   */
  function setPet(characterId: string, pet: OwnedPet) {
    const owner = players.get(characterId);
    if (owner) setRoster(characterId, owner.pets.map((p) => p.id === pet.id ? pet : p));
  }

  function setRoster(characterId: string, pets: OwnedPet[]) {
    const p = players.get(characterId);
    if (!p) return;
    const was = p.pet;
    p.pets = pets.map((next) => {
      const cur = p.pets.find((it) => it.id === next.id);
      return cur && cur.rev > next.rev ? cur : next;
    });
    const pet = p.pets[0] ?? null;
    tell(p, { type: 'pet_roster', pets: p.pets });
    // Headbutts still waiting for a pet that is gone are never written to the next one.
    if (was && !pets.some((p) => p.id === was.id)) petDrains.delete(drainKey(characterId, was.id));
    petWalks.keep(characterId, p.pets.filter(growsByWalking).map((it) => it.id));
    p.pet = pet;
    p.snapshot = { ...p.snapshot, pet: activePetOf(pet ? [pet] : [], petNow()) };
    if (!inFight(characterId)) toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, characterId);
  }

  /**
   * The stored pet changed its fullness or bond (fed, stroked, walked, or headbutts). The owner gets it whole (`pet_sync`); others get only
   * `hungryAt`, and after headbutts only when that matters (PET_HUNGRY_AT_RESEND_MS). Older news (a lower `rev`)
   * than what is known is dropped.
   */
  function petChanged(characterId: string, pet: OwnedPet, joy: 'fed' | 'stroked' | null) {
    const p = players.get(characterId);
    const cur = p?.pets.find((it) => it.id === pet.id);
    if (!p || !cur || cur.rev > pet.rev) return;
    p.pets = p.pets.map((it) => it.id === pet.id ? pet : it);
    if (p.pet?.id !== pet.id) {
      tell(p, { type: 'pet_sync', pet });
      return;
    }
    const nowMs = petNow();
    const wasHungry = isPetHungry(p.pet, nowMs);
    p.pet = pet;
    tell(p, { type: 'pet_sync', pet });
    const active = activePetOf([pet], nowMs)!;
    const told = p.snapshot.pet;
    const tell2others = joy || !told || wasHungry !== isPetHungry(pet, nowMs) || Math.abs(told.hungryAt - active.hungryAt) >= PET_HUNGRY_AT_RESEND_MS;
    if (!tell2others) return;
    p.snapshot = { ...p.snapshot, pet: active };
    if (inFight(characterId)) return;
    const spot = spotOf(p);
    if (joy) toSpot(spot, { type: 'pet_fed', playerId: characterId, pet: active, ...(joy === 'stroked' && { stroked: true }) }, characterId);
    toSpot(spot, { type: 'player_update', player: p.snapshot }, characterId);
  }

  /**
   * Fullness each landed headbutt costs, written one request at a time per character: what lands meanwhile is added up
   * and written next, so a burst never piles up requests. Kept only while a write is under way, and finished even if
   * the player left meanwhile (the points were spent).
   */
  // Keyed by character and pet: what a pet earned is only ever written to that pet, never to one tamed after it.
  const petDrains = new Map<string, number>();
  const drainKey = (characterId: string, petId: string) => `${characterId}:${petId}`;
  function drainPet(characterId: string, petId: string) {
    const key = drainKey(characterId, petId);
    const waiting = petDrains.get(key);
    if (waiting !== undefined) return void petDrains.set(key, waiting + PET_GATHER_FULLNESS_COST);
    petDrains.set(key, 0);
    void (async () => {
      try {
        for (let amount = PET_GATHER_FULLNESS_COST; amount > 0; ) {
          try {
            const pet = await drainOwnedPetFullness(db, characterId, petId, amount, petNow());
            if (pet) petChanged(characterId, pet, null);
          } catch {
            console.warn('[plaza] pet fullness was not saved');
          }
          // Gone when the pet was let go meanwhile (setRoster): nothing more to write.
          amount = petDrains.get(key) ?? 0;
          if (petDrains.has(key)) petDrains.set(key, 0);
        }
      } finally {
        petDrains.delete(key);
      }
    })();
  }
  /** Metres timid pets walked with their owner (petWalks.ts); written only per whole bond EXP. */
  const petWalks = createPetWalks(petWalkMetres, now);
  const growsByWalking = (pet: OwnedPet) => pet.temperament === 'timid' && pet.bondLevel < PET_BOND_MAX_LEVEL;
  function walkPet(p: Player, metres: number, maxSpeed: number) {
    const { pet } = p;
    if (!pet || !growsByWalking(pet)) return;
    const id = p.snapshot.id;
    const gain = petWalks.add(id, pet.id, metres, maxSpeed);
    if (!gain) return;
    addWalkedPetBond(db, id, pet.id, gain)
      .then((saved) => {
        petWalks.stored(id, pet.id, gain, true);
        if (saved) petChanged(id, saved, null);
        const owner = players.get(id);
        if (owner) petWalks.keep(id, owner.pets.filter(growsByWalking).map((it) => it.id));
      })
      .catch(() => {
        petWalks.stored(id, pet.id, gain, false);
        console.warn('[plaza] pet bond was not saved');
      });
  }
  const inRanch = (p: Pick<Player, 'place' | 'fieldMode' | 'fieldId'>) => isOutdoor25D(p) && p.fieldId === RANCH_FIELD;
  const ranch = createRanch(db, {
    whereIs(id) {
      const p = players.get(id);
      if (!p || !inRanch(p) || inFight(id)) return null;
      const { units } = FIELD_MAPS[RANCH_FIELD];
      return { x: p.snapshot.x / units, z: p.snapshot.y / units };
    },
    toRanch(message) {
      const data = JSON.stringify(message);
      for (const p of players.values()) if (inRanch(p)) send(p, data);
    },
    toCharacter(id, message) {
      const p = players.get(id);
      if (!p) return false;
      tell(p, message);
      return true;
    },
    anyone: () => players.size > 0,
  }, ranchNow);
  /** Tells a player who just came to the ranch everything about it. */
  function sendRanchSync(p: Player) {
    if (inRanch(p)) tell(p, ranch.stateMessage());
  }
  /** Looking at a fight, so not standing in the plaza: the automatic dungeon's view, or 수동 던전. */
  const inFight = (id: string) => parties.inCombatView(id) || raids.inside(id);
  const mayNot = (p: Player, action: GameAction) => (parties.hunting(p.snapshot.id) || raids.inside(p.snapshot.id)) && !isAllowedWhileHunting(action);
  const broadcast = (payload: unknown) => {
    const data = JSON.stringify(payload);
    for (const p of players.values()) send(p, data);
  };
  /** To everyone who belongs to a spot, also while they hunt. */
  const toSpot = (spot: string, payload: unknown, exceptId?: string) => {
    const data = JSON.stringify(payload);
    for (const [id, p] of players) if (spotOf(p) === spot && id !== exceptId) send(p, data);
  };
  /** What someone says never reaches those who blocked them. */
  const hears = (listenerId: string, speakerId: string) => !players.get(listenerId)?.blocked.has(speakerId);
  const channelCounts = () => {
    const counts = new Array<number>(PLAZA_CHANNELS).fill(0);
    for (const p of players.values()) counts[p.channel - 1]++;
    return counts;
  };
  const spawnFor = (target: PlaceTarget, entry: 'default' | 'fromInn' = 'default') => {
    if (!isOutdoor25D(target)) return { x: ENTRANCE.x, y: ENTRANCE.y };
    const map = FIELD_MAPS[target.fieldId];
    const pt = findSafeSpawn(map, entry === 'fromInn' ? map.spawns.fromInn : undefined);
    return { x: pt.x, y: pt.z };
  };
  const resetMotionForPlace = (p: Player, entry: 'default' | 'fromInn' = 'default', keepCurrentPos = false) => {
    const keep = keepCurrentPos && isOutdoor25D(p) && isFieldPointClear(FIELD_MAPS[p.fieldId], p.snapshot.x, p.snapshot.y);
    const pos = keep ? { x: p.snapshot.x, y: p.snapshot.y } : spawnFor(p, entry);
    p.placeSeq++;
    p.lastMoveSeq = 0;
    p.moved = false;
    Object.assign(p.snapshot, { x: pos.x, y: pos.y, moving: false, emote: null });
    p.moveState = isOutdoor25D(p)
      ? keep && p.moveState
        ? { x: pos.x, z: pos.y, budget: p.moveState.budget, lastAtMs: p.moveState.lastAtMs }
        : createFieldMoveState(FIELD_MAPS[p.fieldId], pos.x, pos.y, now())
      : null;
  };
  const chatsOf = (p: Player): ChatMessage[] => (p.place > 0 ? [] : (recentChats.get(spotOf(p)) ?? []).filter((c) => !p.blocked.has(c.senderId)));
  const placeMeta = (p: Player) =>
    p.fieldMode === 'field25d'
      ? {
          fieldMode: (p.place > 0 ? 'legacy2d' : 'field25d') as FieldMode,
          fieldId: p.place > 0 ? null : p.fieldId,
          mapVersion: p.place > 0 ? 0 : p.mapVersion,
          placeSeq: p.placeSeq,
          self: { x: p.snapshot.x, y: p.snapshot.y, facing: p.snapshot.facing },
        }
      : { fieldMode: 'legacy2d' as FieldMode };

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
    rooms: inn.rooms().map((room): InnListing => ({ ...inn.get(room)!, guests: standingIn(`inn:${room}`).length })),
  });

  const listFor = (p: Player, list: List) =>
    list === 'inn' ? innFor(p) : list === 'rooms' || list === 'raids' ? { type: list, rooms: parties.listRooms(p.snapshot.id, list === 'raids') } : { type: 'channels', counts: channelCounts() };

  function tellWatchers(list: List) {
    for (const p of players.values()) if (p.watching === list) tell(p, listFor(p, list));
  }

  /** What a player needs to know about where they are. */
  const placeOf = (p: Player) => ({ room: inn.get(p.place), players: standingIn(spotOf(p)).map((other) => other.snapshot), ...placeMeta(p) });

  function moveTo(p: Player, place: number) {
    const { id } = p.snapshot;
    if (p.place === place) return;
    const before = p.place;
    const standing = !inFight(id);
    if (standing) toSpot(spotOf(p), { type: 'player_leave', id }, id);
    leaveSpotHolds(p);
    p.place = place;
    resetMotionForPlace(p, place === 0 && before > 0 ? 'fromInn' : 'default');
    tell(p, { type: 'place', ...placeOf(p) });
    if (standing) toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, id);
    if (standing) sendWildPetsSync(p);
    tellWatchers('inn');
  }

  /** Inside a room nothing visible changes: the new channel counts from the moment they step outside. */
  function changeChannel(p: Player, channel: number) {
    const { id } = p.snapshot;
    if (p.channel === channel || inFight(id)) return;
    // On the ranch it changes nothing visible either: every channel meets there.
    const outside = p.place === 0 && !inRanch(p);
    if (outside) toSpot(spotOf(p), { type: 'player_leave', id }, id);
    leaveSpotHolds(p);
    p.channel = channel;
    if (outside && isOutdoor25D(p)) {
      resetMotionForPlace(p, 'default', true);
    }
    tell(p, {
      type: 'channel', channel,
      ...(outside && { players: standingIn(spotOf(p)).map((other) => other.snapshot), recentChats: chatsOf(p), ...placeMeta(p) }),
    });
    if (outside) {
      sendGatherSync(p);
      sendWildPetsSync(p);
      toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, id);
    }
    tellWatchers('channels');
  }

  async function rentRoom(p: Player, room: number, hours: 1 | 2 | 3) {
    const { id, nickname } = p.snapshot;
    const startPlayId = p.playId;
    const startPlaceSeq = p.placeSeq;
    let refused: InnRefusal | undefined;
    try {
      refused = await inn.rent(id, nickname, room, hours);
    } catch {
      console.error('[plaza] inn rental was not saved');
      refused = 'failed';
    }
    // Exact socket identity + generation guard: a reconnect with the same playId resets placeSeq,
    // so checking `current === p` ensures an old socket's DB call never moves the new socket.
    const current = players.get(id);
    if (refused) {
      if (current === p) tell(current, { type: 'inn_refused', reason: refused });
    } else if (current === p && current.playId === startPlayId && current.placeSeq === startPlaceSeq && !inFight(id)) {
      moveTo(current, room);
    }
    tellWatchers('inn');
  }

  /** Someone who looks at their fight stays connected but does not stand in the plaza. */
  const parties = createParties({
    matchMs,
    rejoinMs,
    maxHuntMs,
    autoSaveMs,
    autoTouchMs,
    reviveMs,
    connected: (id) => {
      const p = players.get(id);
      return p && { playId: p.playId, accountId: p.accountId, info: p.snapshot, stats: p.stats };
    },
    probe: (id) => {
      const p = players.get(id);
      if (!p) return;
      p.answered = false;
      p.ws.ping();
    },
    apart: (a, b) => !hears(a, b) || !hears(b, a),
    answered: (id) => players.get(id)?.answered ?? false,
    send: (id, payload) => {
      const p = players.get(id);
      if (p) send(p, JSON.stringify(payload));
    },
    sendRaw: (id, data) => {
      const p = players.get(id);
      if (p) send(p, data);
    },
    onEnter: (id, view) => {
      const p = players.get(id);
      if (!p) return;
      p.snapshot.fighting = true;
      if (view === 'combat') leavePlaza(p);
      else toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, id);
    },
    onEnded: (id, view) => {
      const p = players.get(id);
      if (!p) return;
      p.snapshot.fighting = undefined;
      if (view === 'combat') returnToPlaza(p);
      else toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, id);
    },
    onRooms: (raid) => tellWatchers(raid ? 'raids' : 'rooms'),
    startRaid: (ready) => raids.start(ready),
    persist: (id, record) => writeHunt(id, () => setActiveHunt(db, id, record)),
    touch: (id) => void touchLastSeen(db, id).catch(() => console.warn('[plaza] last seen time was not saved')),
  });

  const raids = createRaids({
    rejoinMs: raidRejoinMs,
    connected: (id) => {
      const p = players.get(id);
      return p && { playId: p.playId, accountId: p.accountId, info: p.snapshot, stats: p.stats };
    },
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
      p.snapshot.fighting = true;
      leavePlaza(p);
    },
    onEnded: (id) => {
      const p = players.get(id);
      if (!p) return;
      p.snapshot.fighting = undefined;
      returnToPlaza(p);
    },
  });

  function endRaid(p: Player) {
    if (!raids.leave(p.snapshot.id)) return;
    p.snapshot.fighting = undefined;
    returnToPlaza(p);
  }

  /** To the fight: the others in this place no longer see the player. */
  function leavePlaza(p: Player) {
    leaveSpotHolds(p);
    resetMotionForPlace(p, 'default');
    toSpot(spotOf(p), { type: 'player_leave', id: p.snapshot.id }, p.snapshot.id);
    if (p.place) tellWatchers('inn');
  }

  function endDungeon(p: Player) {
    const { id } = p.snapshot;
    if (!parties.hunting(id)) return;
    const wasAway = inFight(id);
    parties.leave(id);
    p.snapshot.fighting = undefined;
    if (wasAway) returnToPlaza(p);
    else toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, id);
  }

  /** Whoever hunts can go out to the plaza and back while the fight goes on. */
  function setHuntView(p: Player, view: HuntView) {
    if (!parties.setView(p.snapshot.id, view)) return;
    if (view === 'field') returnToPlaza(p);
    else leavePlaza(p);
  }

  /** Back to where the player was before looking at the fight. */
  function returnToPlaza(p: Player) {
    if (p.fieldMode === 'field25d') {
      resetMotionForPlace(p, 'default');
      tell(p, { type: 'place', ...placeOf(p) });
    }
    toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, p.snapshot.id);
    sendWildPetsSync(p);
    // Legacy clients rely on tick to restore positions missed during the dungeon.
    if (p.fieldMode !== 'field25d') tell(p, positionsOf(standingIn(spotOf(p))));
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

  /** Switches an outdoor player between 2.5D fields (or back to the legacy plaza). Never partially applies. */
  function enterField(p: Player, msg: Record<string, unknown>) {
    const { id } = p.snapshot;
    const refuse = (reason: 'dungeon' | 'inn' | 'invalid' | 'busy' | 'outdated') => tell(p, { type: 'field_refused', reason });
    if (inFight(id)) return refuse('dungeon');
    if (p.place > 0) return refuse('inn');
    const legacy = msg.legacy2d === true;
    if (!isFieldMapId(msg.fieldId) || (legacy && msg.fieldId !== DEFAULT_FIELD_ID)) return refuse('invalid');
    // A page from before an update would draw the old map under the new coordinates. The plaza lets old pages back in.
    const known = msg.mapVersion ?? (msg.fieldId === DEFAULT_FIELD_ID ? FIELD_MAPS[msg.fieldId].version : undefined);
    if (!legacy && known !== FIELD_MAPS[msg.fieldId].version) return refuse('outdated');
    if (!p.limits.other.take()) return refuse('busy');
    parties.cancel(id);
    const target: Pick<PlaceTarget, 'fieldMode' | 'fieldId' | 'mapVersion'> = {
      fieldId: msg.fieldId,
      fieldMode: legacy ? 'legacy2d' : 'field25d',
      mapVersion: legacy ? 0 : FIELD_MAPS[msg.fieldId].version,
    };
    if (p.fieldMode === target.fieldMode && p.fieldId === target.fieldId && p.mapVersion === target.mapVersion) {
      return tell(p, { type: 'place', ...placeOf(p), recentChats: chatsOf(p) });
    }
    toSpot(spotOf(p), { type: 'player_leave', id }, id);
    if (inRanch(p)) ranch.left(id);
    leaveSpotHolds(p);
    Object.assign(p, target);
    resetMotionForPlace(p, 'default');
    tell(p, { type: 'place', ...placeOf(p), recentChats: chatsOf(p) });
    sendGatherSync(p);
    sendWildPetsSync(p);
    sendRanchSync(p);
    toSpot(spotOf(p), { type: 'player_join', player: p.snapshot }, id);
  }

  /** Takes a player through a passage to another floor of the same field, if they stand at it. */
  function warpFloor(p: Player, msg: Record<string, unknown>) {
    const { id } = p.snapshot;
    if (inFight(id) || !isOutdoor25D(p) || msg.placeSeq !== p.placeSeq || typeof msg.warp !== 'string') return;
    const map: FieldMapDef = FIELD_MAPS[p.fieldId];
    const hit = map.layout && warpNear(map.layout, p.snapshot.x / map.units, p.snapshot.y / map.units, msg.warp);
    if (!hit || !p.limits.other.take()) return;
    leaveSpotHolds(p);
    const to = findSafeSpawn(map, { x: Math.round(hit.to.x * map.units), z: Math.round(hit.to.z * map.units) });
    resetMotionForPlace(p);
    Object.assign(p.snapshot, { x: to.x, y: to.z });
    p.moveState = createFieldMoveState(map, to.x, to.z, now());
    p.moved = true;
    tell(p, { type: 'place', ...placeOf(p), recentChats: chatsOf(p) });
  }

  /** One hunt at a time. A run that began while the player was calling it off is ended instead. */
  function freeToHunt(p: Player, request: unknown): boolean {
    if (raids.inside(p.snapshot.id) || (parties.begun(p.snapshot.id) && mayNot(p, 'startHunt'))) {
      tell(p, { type: 'room_refused', request, reason: 'hunting' });
      return false;
    }
    endDungeon(p);
    return true;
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
      if (!freeToHunt(p, msg.request)) return;
      if (msg.raid === true && msg.zoneId !== RAID_ZONE_ID) return;
      parties.join(s.id, msg.zoneId, msg.request as number, msg.raid === true);
    } else if (msg.type === 'room_create') {
      if (!isZoneId(msg.zoneId) || !Number.isSafeInteger(msg.request)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'room_refused', request: msg.request, reason: 'busy' });
      if (!freeToHunt(p, msg.request)) return;
      if (msg.raid === true && msg.zoneId !== RAID_ZONE_ID) return;
      parties.createRoom(s.id, msg.zoneId, msg.request as number, msg.raid === true);
    } else if (msg.type === 'room_join') {
      if (typeof msg.roomId !== 'string' || !Number.isSafeInteger(msg.request)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'room_refused', request: msg.request, reason: 'busy' });
      if (!freeToHunt(p, msg.request)) return;
      parties.joinRoom(s.id, msg.roomId, msg.request as number);
    } else if (msg.type === 'room_start') {
      parties.startMade(s.id);
    } else if (msg.type === 'watch') {
      p.watching = msg.list === 'inn' || msg.list === 'rooms' || msg.list === 'raids' || msg.list === 'channels' ? msg.list : undefined;
      if (p.watching) tell(p, listFor(p, p.watching));
    } else if (msg.type === 'channel') {
      if (isPlazaChannel(msg.channel) && p.limits.other.take()) changeChannel(p, msg.channel);
    } else if (msg.type === 'inn_rent') {
      if (mayNot(p, 'rentInn') || inFight(s.id)) return;
      if (!isInnRoom(msg.room) || !isInnHours(msg.hours)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'inn_refused', reason: 'failed' });
      void rentRoom(p, msg.room, msg.hours);
    } else if (msg.type === 'inn_enter') {
      if (inFight(s.id)) return;
      if (!isInnRoom(msg.room)) return;
      if (!p.limits.other.take()) return tell(p, { type: 'inn_refused', reason: 'failed' });
      if (inn.get(msg.room)) moveTo(p, msg.room);
      else tell(p, { type: 'inn_refused', reason: 'ended' });
    } else if (msg.type === 'field_enter') {
      enterField(p, msg);
    } else if (msg.type === 'gather_hit') {
      gatherHit(p, msg);
    } else if (msg.type === 'gather_pet_hit') {
      gatherHit(p, msg, true);
    } else if (msg.type === 'ranch_sack' || msg.type === 'ranch_hold' || msg.type === 'ranch_gather' || msg.type === 'ranch_thank' || msg.type === 'ranch_craft_start') {
      if (mayNot(p, 'ranch') || !p.limits.other.take()) return;
      ranch.onMessage({ id: s.id, name: s.nickname }, msg);
    } else if (msg.type === 'wild_pet_hold') {
      wildPetHold(p, msg);
    } else if (msg.type === 'wild_pet_release') {
      if (msg.fieldId === p.fieldId) releaseWildPet(p);
    } else if (msg.type === 'wild_pet_tame') {
      void wildPetTame(p, msg).catch(() => console.error('[plaza] taming failed'));
    } else if (msg.type === 'field_warp') {
      warpFloor(p, msg);
    } else if (msg.type === 'inn_leave') {
      if (inFight(s.id)) return;
      moveTo(p, 0);
    } else if (msg.type === 'match_cancel') {
      parties.cancel(s.id);
    } else if (msg.type === 'solo_dungeon') {
      if (!isZoneId(msg.zoneId) || raids.inside(s.id)) return;
      // In the plaza already when a hunt that goes on is told again after a reconnect.
      parties.enterAlone(s.id, msg.zoneId, msg.view === 'field' && !inFight(s.id) ? 'field' : 'combat', p.storedHunt);
      p.storedHunt = undefined;
      if (msg.view === 'field') setHuntView(p, 'field');
      const clock = parties.clockOf(s.id);
      if (clock) tell(p, { type: 'hunt_clock', ...clock });
    } else if (msg.type === 'hunt_view') {
      if ((msg.view === 'combat' || msg.view === 'field') && p.limits.view.take()) setHuntView(p, msg.view);
    } else if (msg.type === 'party_leave') {
      endDungeon(p);
    } else if (msg.type === 'raid_leave') {
      endRaid(p);
    } else if (msg.type === 'raid_act') {
      raids.act(s.id, msg);
    } else if (msg.type === 'party_chat' && typeof msg.text === 'string') {
      const text = msg.text.trim().slice(0, PARTY_CHAT_MAX);
      // Only what someone could read counts against a player in a report.
      if (text && p.limits.chat.take() && (raids.inside(s.id) ? raids : parties).toOthers(s.id, { type: 'party_chat', id: s.id, text }, (memberId) => hears(memberId, s.id))) said(s.id, text);
    } else if (msg.type === 'party_act') {
      parties.huntOf(s.id)?.act(s.id, msg);
    } else if (msg.type === 'party_speed') {
      if ((msg.speed === 1 || msg.speed === 2) && p.limits.other.take()) parties.huntOf(s.id)?.setSpeed(msg.speed);
    } else if (msg.type === 'move') {
      if (inFight(s.id)) return;
      if (isOutdoor25D(p)) {
        if (!Number.isSafeInteger(msg.placeSeq) || msg.placeSeq !== p.placeSeq) return;
        const seq = msg.seq;
        if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq <= p.lastMoveSeq) {
          rejectCounts.seq++;
          return;
        }
        const nx = parseFieldWireCoord(msg.x);
        const nz = parseFieldWireCoord(msg.y);
        const isStop = msg.moving !== true;
        const zeroStop = isStop && nx === s.x && nz === s.y;
        const facing: 1 | -1 = msg.facing === -1 ? -1 : 1;
        const map = FIELD_MAPS[p.fieldId];
        const rejectMove = (reason: FieldMoveRejectReason) => {
          rejectCounts[reason]++;
          if (isStop && (s.moving || s.facing !== facing)) {
            s.moving = false;
            s.facing = facing;
            p.moved = true;
          }
          tell(p, { type: 'pos_correct', placeSeq: p.placeSeq, ackSeq: seq, x: s.x, y: s.y, facing: s.facing, moving: s.moving, reason });
        };
        // Only zero-displacement stops bypass the move rate bucket; rate-limited stops still clear walking state.
        if (!zeroStop && !p.limits.move.take()) {
          if (isStop) {
            p.lastMoveSeq = seq;
            return rejectMove('rate');
          }
          return;
        }
        p.lastMoveSeq = seq;
        if (nx === undefined || nz === undefined) return rejectMove('coord');
        if (!p.moveState) p.moveState = createFieldMoveState(map, s.x, s.y, now());
        const res = validateFieldMoveStep(map, p.moveState, nx, nz, now());
        if (!res.ok) return rejectMove(res.reason);
        p.moveState = res.next;
        const moving = !isStop;
        const changed = s.x !== nx || s.y !== nz || s.facing !== facing || s.moving !== moving;
        // Walking off ends the gathering: the pet stops helping at once, not up to PET_GATHER_OWNER_ACTIVE_SEC later.
        if (s.x !== nx || s.y !== nz) {
          gather.clearActiveGather(s.id);
          walkPet(p, res.distance / map.units, getFieldMaxMoveSpeed(map));
        }
        s.x = nx;
        s.y = nz;
        s.facing = facing;
        s.moving = moving;
        if (s.moving) s.emote = null;
        if (changed) p.moved = true;
        return;
      }
      // 2.5D clients inside inn rooms must still supply the current placeSeq (legacy clients omit it).
      if (p.fieldMode === 'field25d') {
        if (!Number.isSafeInteger(msg.placeSeq) || msg.placeSeq !== p.placeSeq) return;
      } else if (msg.placeSeq !== undefined && msg.placeSeq !== p.placeSeq) {
        return;
      }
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
      if (msg.placeSeq !== undefined && msg.placeSeq !== p.placeSeq) return;
      const text = msg.text.trim().slice(0, 140);
      // Written in a room whose time ran out on the way here: not meant for the plaza.
      if (!text || (msg.room !== undefined && msg.room !== p.place)) return;
      if (!p.limits.chat.take()) return send(p, JSON.stringify({ type: 'chat_refused' }));
      const message: ChatMessage = {
        id: randomUUID(), senderId: s.id, senderName: s.nickname, senderClass: s.classId, text, timestamp: Date.now(),
      };
      said(s.id, text);
      // What is said in a room stays there.
      if (p.place === 0) {
        const spot = spotOf(p);
        const history = recentChats.get(spot) ?? [];
        history.push(message);
        if (history.length > CHAT_HISTORY) history.shift();
        recentChats.set(spot, history);
      }
      const data = JSON.stringify({ type: 'chat', message });
      const spot = spotOf(p);
      for (const [id, other] of players) if (spotOf(other) === spot && hears(id, s.id)) send(other, data);
    } else if (msg.type === 'emote' && !inFight(s.id) && p.limits.other.take()) {
      if (msg.placeSeq !== undefined && msg.placeSeq !== p.placeSeq) return;
      s.emote = sanitizeEmote(msg.emote);
      toSpot(spotOf(p), { type: 'player_emote', id: s.id, emote: s.emote });
    } else if (msg.type === 'contribute_light' && p.limits.light.take()) {
      const amount = typeof msg.amount === 'number' && Number.isFinite(msg.amount) ? Math.min(500, Math.floor(msg.amount)) : 0;
      if (amount > 0) contributeLight(amount).catch(() => console.error('[plaza] world light was not saved'));
    }
  }

  function limitsFor(accountId: string): Limits {
    let limits = limitsByAccount.get(accountId);
    if (!limits) {
      limits = { total: new TokenBucket(40, 80), move: new TokenBucket(15, 30), chat: new TokenBucket(1, 5), other: new TokenBucket(2, 10), view: new TokenBucket(5, 20), light: new TokenBucket(2, 10), petGather: new TokenBucket(1, 3) };
      limitsByAccount.set(accountId, limits);
    }
    return limits;
  }

  function admit(entrant: Entrant, character: Character, gm: boolean, pets: OwnedPet[]) {
    const pet = pets[0] ?? null;
    const { ws } = entrant;
    const id = character.id;
    const previous = players.get(id);
    const snapshot = snapshotOf(character, gm, pet, petNow());
    // A room whose time ran out meanwhile leads back to the plaza.
    const place = inn.get(entrant.place) ? entrant.place : 0;
    const target: PlaceTarget = { place, fieldMode: entrant.fieldMode, fieldId: entrant.fieldId, mapVersion: entrant.mapVersion };
    const nextSpot = spotOf({ ...target, channel: entrant.channel });
    const sameModeSpot = (s: { playId: string; place: number; channel: number; fieldMode: FieldMode; fieldId: FieldMapId; mapVersion: number }) =>
      s.playId === entrant.playId &&
      spotOf(s) === nextSpot &&
      s.fieldMode === target.fieldMode &&
      s.fieldId === target.fieldId &&
      s.mapVersion === target.mapVersion;

    let restored: { x: number; y: number; facing: 1 | -1; moveBudget: number | null; moveLastAtMs: number | null } | null = null;
    if (previous) {
      // Same tab reconnecting: keep its place and close the stale socket.
      if (sameModeSpot(previous)) {
        restored = {
          x: previous.snapshot.x,
          y: previous.snapshot.y,
          facing: previous.snapshot.facing,
          moveBudget: previous.moveState?.budget ?? null,
          moveLastAtMs: previous.moveState?.lastAtMs ?? null,
        };
      } else {
        if (previous.playId !== entrant.playId) recentPositions.delete(id);
        if (!inFight(id)) toSpot(spotOf(previous), { type: 'player_leave', id }, id);
      }
      wildPets.releaseHold(id, now()).forEach(tellWildPet);
      previous.ws.close(CLOSE_CODES.replaced, 'replaced');
    } else {
      const saved = recentPositions.get(id);
      if (saved) {
        recentPositions.delete(id);
        if (now() - saved.savedAt <= RECONNECT_POS_TTL_MS && sameModeSpot(saved)) {
          restored = { x: saved.x, y: saved.y, facing: saved.facing, moveBudget: saved.moveBudget, moveLastAtMs: saved.moveLastAtMs };
        }
      }
    }

    if (restored && isOutdoor25D(target) && !isFieldPointClear(FIELD_MAPS[target.fieldId], restored.x, restored.y)) {
      restored = null;
    }
    const startPos = restored ?? spawnFor(target, 'default');
    Object.assign(snapshot, { no: ++connections, x: startPos.x, y: startPos.y, facing: restored?.facing ?? snapshot.facing });

    const initialMoveState = isOutdoor25D(target)
      ? restored && restored.moveBudget !== null && restored.moveLastAtMs !== null
        ? { x: startPos.x, z: startPos.y, budget: restored.moveBudget, lastAtMs: restored.moveLastAtMs }
        : createFieldMoveState(FIELD_MAPS[target.fieldId], startPos.x, startPos.y, now())
      : null;

    const player: Player = {
      ...entrant,
      place,
      snapshot,
      stats: statsOf(character),
      blocked: blockedBy(character),
      placeSeq: (previous?.placeSeq ?? 0) + 1,
      lastMoveSeq: 0,
      lifeLevels: lifeLevelsOf(character),
      moveState: initialMoveState,
      moved: false,
      alive: true,
      answered: true,
      limits: limitsFor(entrant.accountId),
      pet, pets,
      tamingBusy: false,
    };
    players.set(id, player);
    const isCurrent = () => players.get(id) === player;

    ws.on('pong', () => {
      player.alive = true;
      player.answered = true;
    });
    ws.on('message', (raw, isBinary) => {
      if (!isCurrent() || isBinary) return;
      try {
        onMessage(player, raw.toString());
      } catch (err) {
        console.error('[plaza] unhandled message error', err);
        player.ws.close(1011, 'internal_error');
      }
    });
    ws.on('close', () => {
      // A replaced socket closing late must not remove the new connection.
      if (!isCurrent()) return;
      players.delete(id);
      ranch.left(id);
      leaveSpotHolds(player);
      if (!inFight(id)) {
        recentPositions.delete(id);
        if (recentPositions.size >= RECONNECT_POS_MAX) {
          const oldest = recentPositions.keys().next().value;
          if (oldest !== undefined) recentPositions.delete(oldest);
        }
        recentPositions.set(id, {
          accountId: player.accountId,
          playId: player.playId,
          place: player.place,
          channel: player.channel,
          fieldMode: player.fieldMode,
          fieldId: player.fieldId,
          mapVersion: player.mapVersion,
          x: player.snapshot.x,
          y: player.snapshot.y,
          facing: player.snapshot.facing,
          savedAt: now(),
          moveBudget: player.moveState?.budget ?? null,
          moveLastAtMs: player.moveState?.lastAtMs ?? null,
        });
        toSpot(spotOf(player), { type: 'player_leave', id });
      }
      if (player.place) tellWatchers('inn');
      tellWatchers('channels');
      parties.lost(id);
      raids.lost(id);
      touchLastSeen(db, id).catch(() => console.warn('[plaza] last seen time was not saved'));
    });

    characterOfAccount.set(player.accountId, id);
    const running = parties.resume(id);
    if (!player.knowsRaids) raids.leave(id);
    const raid = raids.resume(id);
    if (running || raid) snapshot.fighting = true;
    const party = running && { ...running.view, ...(running.self && { self: running.self }) };
    send(player, JSON.stringify({
      type: 'welcome', serverTime: Date.now(), worldResidualLight: worldLight, ...placeOf(player), channel: player.channel,
      recentChats: chatsOf(player), party, raid, ...huntWelcome(player, character.activeHunt ?? null, running),
      // The owner's own pet as stored (null: none), so a reconnect catches up on what changed while it was away.
      ownPet: player.pet, ownPets: player.pets,
    }));
    sendGatherSync(player);
    sendWildPetsSync(player);
    sendRanchSync(player);
    if (!inFight(id)) toSpot(spotOf(player), { type: 'player_join', player: snapshot }, id);
    tellWatchers('channels');
    if (place) tellWatchers('inn');
  }

  /**
   * What a connecting player is told of their hunts: every kill not in a saved character yet (`unpaidSummaries`, each
   * with its own hunt and zone), and without a run in memory the stored one to go on with, or that the server ended it
   * at its 12 hours. A summary keeps coming until a save includes it; the game skips what its marks say it paid.
   */
  function huntWelcome(p: Player, stored: ActiveHuntRecord | null, running?: { huntId: string; unpaidSummaries: AutoKillSummary[] }) {
    const id = p.snapshot.id;
    const unpaid = [...(stored?.unpaidSummaries ?? []).filter((s) => s.huntId !== running?.huntId), ...(running?.unpaidSummaries ?? [])];
    const told = unpaid.length ? { unpaidSummaries: encodeKillSummaries(unpaid) } : {};
    if (running || !stored) return told;
    const { huntId, zoneId, startedAt } = stored;
    const timeUp = { huntTimeLimitReached: true, timeLimitHuntId: huntId };
    if (stored.endedAt !== undefined) {
      if (stored.endedReason !== 'time_limit') return told;
      void writeHunt(id, () => forgetEndReason(db, id, huntId)).catch(notSaved);
      return { ...told, ...timeUp };
    }
    const remainingMs = startedAt + maxHuntMs - Date.now();
    if (remainingMs <= 0) {
      void writeHunt(id, () => setActiveHunt(db, id, { ...stored, endedAt: Date.now() })).catch(notSaved);
      return { ...told, ...timeUp };
    }
    p.storedHunt = stored;
    return { ...told, activeHunt: { huntId, zoneId, startedAt, remainingMs } };
  }

  /** Ends the stored hunt of a signed-out account, after whatever its running hunt still writes. */
  async function endStoredHuntOf(accountId: string) {
    const id = characterOfAccount.get(accountId) ?? (await characterIdOf(db, accountId));
    if (id) await writeHunt(id, () => endStoredHunt(db, id));
  }

  function disconnect(accountId: string, reason: keyof typeof CLOSE_CODES, keepPlayId?: string) {
    for (const e of entering) {
      if (e.accountId !== accountId || e.playId === keepPlayId) continue;
      entering.delete(e);
      e.ws.close(CLOSE_CODES[reason], reason);
    }
    for (const runs of [parties, raids]) runs.leaveAccount(accountId, reason === 'replaced' ? 'replaced' : 'signed_out', keepPlayId);
    // In the same queue as the hunt's own writes, so a late one of those cannot make it go on again.
    if (reason === 'signed_out') void endStoredHuntOf(accountId).catch(notSaved);
    for (const [id, p] of players) {
      if (p.accountId !== accountId || p.playId === keepPlayId) continue;
      players.delete(id);
      recentPositions.delete(id);
      ranch.left(id);
      leaveSpotHolds(p);
      p.ws.close(CLOSE_CODES[reason], reason);
      parties.cancel(id);
      toSpot(spotOf(p), { type: 'player_leave', id });
      if (p.place) tellWatchers('inn');
      tellWatchers('channels');
    }
    for (const [id, saved] of recentPositions) {
      if (saved.accountId === accountId && saved.playId !== keepPlayId) {
        recentPositions.delete(id);
      }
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
      let found = await findActivePlay(db, entrant.tokenHash, entrant.playId);
      // A hunt still being stored is read once it is.
      const writing = found && huntWrites.get(found.character.id);
      if (writing) {
        await writing;
        found = await findActivePlay(db, entrant.tokenHash, entrant.playId);
      }
      // Every read is done before the entrant leaves `entering`: until then disconnect() still finds this socket.
      const pets = found && !found.character.classReselectPending ? await getPetsOf(db, found.character.id) : [];
      // Nothing awaits from here to admit(), so what is checked below still holds when the player is let in.
      if (!entering.delete(entrant) || ws.readyState !== WebSocket.OPEN) return;
      if (!found) return void ws.close(CLOSE_CODES.signed_out, 'signed_out');
      // A page from before the class change skips the choice. It may still save what it had, but never enters the
      // plaza, so it cannot join a party or start or pick up a hunt with the old class.
      if (found.character.classReselectPending) return void ws.close(CLOSE_CODES.class_reselect, 'class_reselect');
      if (!players.has(found.character.id) && players.size >= config.maxPlayers) return void ws.close(1013, 'full');
      admit(entrant, found.character, found.role === 'gm', pets);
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
      const reqMode = url.searchParams.get('fieldMode');
      const reqField = url.searchParams.get('field');
      const reqVer = Number(url.searchParams.get('mapVer'));
      const use25D = reqMode === '25d' && isFieldMapId(reqField) && Number.isInteger(reqVer) && reqVer === FIELD_MAPS[reqField].version;
      const fieldMode: FieldMode = use25D ? 'field25d' : 'legacy2d';
      const fieldId: FieldMapId = use25D ? reqField : DEFAULT_FIELD_ID;
      const shortTicks = url.searchParams.get('ticks') === 'short';
      const knowsRaids = url.searchParams.get('raids') === '1';
      const mapVersion = use25D ? FIELD_MAPS[fieldId].version : 0;

      void (async () => {
        const found = await findActivePlay(db, tokenHash, playId);
        if (!found) return reject(socket, '401 Unauthorized');
        if (!players.has(found.character.id) && players.size >= config.maxPlayers) return reject(socket, '503 Service Unavailable');
        if (socket.destroyed) return;
        wss.handleUpgrade(req, socket, head, (ws) => void enter({ ws, accountId: found.accountId, tokenHash, playId, place, channel, fieldMode, fieldId, mapVersion, shortTicks, knowsRaids }));
      })().catch(() => reject(socket, '503 Service Unavailable'));
    });
  }

  const tick = setInterval(() => {
    ranch.tick();
    for (const { channel, fieldId, node } of gather.tickRespawns(now())) toSpot(gatherSpot(channel, fieldId), { type: 'gather_node_spawn', fieldId, node });
    // Wild pets come and go in every field; they hop about, and are told of, only where someone stands.
    const petRooms = new Set<string>();
    for (const [id, p] of players) if (hasWildPets(p) && !inFight(id)) petRooms.add(wildPetRoomKey(p.channel, p.fieldId));
    for (const ev of wildPets.tick(now(), petRooms)) tellWildPet(ev);
    const movedIn = new Map<string, Player[]>();
    for (const p of players.values()) {
      if (!p.moved) continue;
      p.moved = false;
      const spot = spotOf(p);
      const list = movedIn.get(spot);
      if (list) list.push(p);
      else movedIn.set(spot, [p]);
    }
    if (!movedIn.size) return;
    // Written once per place, and in the long form only where an older page is looking.
    const short = new Map<string, string>();
    const long = new Map<string, string>();
    for (const [id, p] of players) {
      const spot = spotOf(p);
      const moved = movedIn.get(spot);
      if (!moved || inFight(id)) continue;
      const written = p.shortTicks ? short : long;
      let data = written.get(spot);
      if (!data) {
        data = JSON.stringify(p.shortTicks ? { type: 'moved', p: encodePositions(moved.map((m) => m.snapshot)) } : positionsOf(moved));
        written.set(spot, data);
      }
      send(p, data);
    }
  }, TICK_MS);

  const heartbeat = setInterval(() => {
    const cutoff = now() - RECONNECT_POS_TTL_MS;
    for (const [id, saved] of recentPositions) {
      if (saved.savedAt < cutoff) recentPositions.delete(id);
    }
    for (const p of [...players.values()]) {
      if (!p.alive) {
        p.ws.terminate();
        continue;
      }
      p.alive = false;
      p.ws.ping();
    }
    // Catches expiry and operator actions made outside this process. A failed check is repeated next time.
    const asked = [...players.values()];
    if (!asked.length) return;
    stillPlaying(db, asked)
      .then((still) => {
        for (const p of asked) if (!still(p) && players.get(p.snapshot.id) === p) disconnect(p.accountId, 'signed_out');
      })
      .catch(() => console.warn('[plaza] session check failed'));
  }, heartbeatMs);

  /** The only way others see a new name, look, level or power: after it was saved. */
  function refresh(character: Visible) {
    const p = players.get(character.id);
    if (!p) return;
    const { blocked } = p;
    p.blocked = blockedBy(character);
    // Rooms with someone just blocked disappear from the open list, and come back when unblocked.
    if (blocked.size !== p.blocked.size || [...blocked].some((id) => !p.blocked.has(id))) {
      parties.part(character.id);
      for (const other of players.values()) if (other.watching === 'rooms' || other.watching === 'raids') tell(other, listFor(other, other.watching));
    }
    const before = p.snapshot;
    const { no, x, y, facing, moving, emote } = p.snapshot;
    // The pet is not part of the character: it stays as others were last told (setPet, petChanged).
    p.snapshot = { ...snapshotOf(character, before.gm === true, p.pet, petNow()), no, x, y, facing, moving, emote, fighting: p.snapshot.fighting, pet: before.pet };
    p.stats = statsOf(character);
    p.lifeLevels = lifeLevelsOf(character);
    parties.setStats(character.id, p.stats);
    inn.renamed(character.id, character.nickname);
    ranch.renamed(character.id, character.nickname);
    // Not as text: the database returns the same look with its fields in another order.
    if (!isDeepStrictEqual(asSent(p.snapshot), asSent(before)) && !inFight(character.id)) toSpot(spotOf(p), { type: 'player_update', player: p.snapshot }, character.id);
  }

  function notify(accountId: string, payload: unknown) {
    for (const p of players.values()) if (p.accountId === accountId) send(p, JSON.stringify(payload));
  }

  return {
    attach,
    refresh,
    notify,
    /** After a pet was renamed or let go through the API. */
    setPet, setRoster,
    /** After the pet was fed or stroked through the API: the owner, and everybody around, see it at once. */
    petFed: (characterId: string, pet: OwnedPet, joy: 'fed' | 'stroked' = 'fed') => petChanged(characterId, pet, joy),
    /** To everyone connected, wherever they are and whoever they blocked. For what the server itself says, never chat. */
    announce: broadcast,
    disconnect,
    /** The character was deleted: ends its hunt and connections and empties its inn room. */
    characterDeleted(accountId: string, characterId: string) {
      disconnect(accountId, 'no_character');
      if (characterOfAccount.get(accountId) === characterId) characterOfAccount.delete(accountId);
      inn.release(characterId);
      petWalks.keep(characterId, []);
      void ranch.reload().catch(() => console.warn('[ranch] not read again'));
    },
    ranch,
    /**
     * Ends the character's run and any waiting place (before its class changes). Resolves once everything its hunt
     * wrote is stored; unpaid kills stay in the stored record and are paid by the next save that includes them.
     */
    async endHunt(characterId: string) {
      parties.leave(characterId, 'end');
      const p = players.get(characterId);
      if (p) endRaid(p);
      else raids.leave(characterId);
      await huntWrites.get(characterId);
    },
    recentChatsOf: (characterId: string) => [...(saidLately.get(characterId) ?? [])],
    together: (a: string, b: string) => parties.together(a, b) || raids.together(a, b),
    /** A save that includes the rewards of these kills was stored, and marked them paid in the same write. */
    huntPaid(characterId: string, marks: readonly HuntPaidMark[]) {
      parties.paid(characterId, marks);
      raids.paid(characterId, marks);
      const p = players.get(characterId);
      if (p?.storedHunt) p.storedHunt = markHuntPaid(p.storedHunt, marks) ?? undefined;
    },
    /** This tab hunts and the action has to wait until that is over. */
    mayNot: (playId: string, action: GameAction) => !isAllowedWhileHunting(action) && (parties.huntingInTab(playId) || raids.insideTab(playId)),
    /** A character's pictures changed: those who can see them load them again. */
    artChanged: (characterId: string) => (raids.inside(characterId) ? raids : parties).toOthers(characterId, { type: 'party_art', id: characterId }),
    online: () => players.size,
    rejectStats: () => ({ ...rejectCounts }),
    async load() {
      const [row] = await db.select().from(worldState).where(eq(worldState.key, WORLD_LIGHT_KEY));
      if (row) worldLight = row.value;
      await inn.load();
      await ranch.load();
    },
    /** Stores every hunt as it stands before the connections close. */
    async close() {
      clearInterval(tick);
      clearInterval(heartbeat);
      raids.close();
      const stored = parties.close();
      inn.close();
      for (const p of [...players.values(), ...entering]) p.ws.close(1012, 'restarting');
      wss.close();
      await stored;
      await Promise.all(huntWrites.values());
    },
  };
}
