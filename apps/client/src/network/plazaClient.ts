import type {
  ActivePetSnapshot, AutoKillSummary, ChatMessage, GatherNodeState, GatherNodeTier, GatherTimingGrade, MineDropItem, DungeonRoom, DungeonZoneId, EmoteId, FieldMapId, FieldMode, HuntClock, HuntView, InnHours, InnListing, InnRefusal, InnRental, OwedKill,
  OwnedPet, PartyWorldState, RaidAct, RaidResult, PlazaPlayerSnapshot, MegaphoneCall, RanchMessage, RoomRefusal, Seat,
} from '@moratorium/shared';
import {
  DUNGEON_ZONES, FIELD_MAPS, sanitizeActivePet, sanitizeOwnedPets, decodeKillSummaries, decodeOwedKills, decodePositions, decodeRaidResult, decodeWorld, encodeRaidAct, isFieldMapId, sanitizeEmote, sanitizePlazaCoord, sanitizePlazaSnapshot,
} from '@moratorium/shared';
import { setServerTime } from '../game/dayCycle';
import type { ServerPositionCorrection, WildPetEvent } from '../game/plazaSceneTypes';
import type { RanchAsk } from '../game/ranchTypes';
import type { EndCode } from './online';

export interface PlaceTransitionMeta {
  fieldMode: FieldMode;
  fieldId: FieldMapId | null;
  mapVersion: number;
  placeSeq: number;
  self?: { x: number; y: number; facing: 1 | -1 };
}

/** A matched party as the server describes it to one of its members. */
export interface PartyView {
  others: PlazaPlayerSnapshot[];
  seats: Record<string, Seat>;
  /** How long this player's run has left, as the server counts it. */
  clock?: HuntClock;
  /** How the server left this player's character after fighting for it: HP 0 to 1, and a fall still going on. */
  self?: { hp: number; reviveInMs: number };
}

/** A hunt the server still has for this player when a page without one connects (docs/27-background-hunt.md §3-7). */
export interface HuntResume {
  zoneId: DungeonZoneId;
  /** With others; otherwise hunting alone. */
  party: PartyView;
  alone: boolean;
}

/** A party's run through 수동 던전 as the server describes it to one of its members. */
export interface RaidStart {
  runId: string;
  /** The others. */
  members: PlazaPlayerSnapshot[];
  seats: Record<string, Seat>;
  /** It was over already, as after a reload on the result. */
  result?: RaidResult;
  /** The reward is in the character the server has. */
  paid: boolean;
}

/** Where others are gathering for a dungeon, this player included. */
export interface MatchInfo {
  zoneId: DungeonZoneId;
  /** Time left until it starts; undefined while the room waits for its host. */
  ms?: number;
  members: PlazaPlayerSnapshot[];
  /** Set in a room a player made. */
  hostId?: string;
  /** For 수동 던전. */
  raid: boolean;
}

type MatchAsk = { type: 'match_join' | 'room_create'; zoneId: DungeonZoneId; raid?: true } | { type: 'room_join'; roomId: string };

export interface GatherHitMessage { nodeId: string; playerId: string; damage: number; hp: number; maxHp: number; grade: GatherTimingGrade; petAssist?: boolean }
export interface GatherBreakMessage { nodeId: string; winnerId: string | null; winnerName: string | null; xWorld: number; zWorld: number }
export interface GatherRewardMessage { nodeId: string; tier: GatherNodeTier; drops: MineDropItem[]; lifeExp: number }

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const asNode = (v: unknown): GatherNodeState | null => {
  const n = v as Partial<GatherNodeState> | null;
  return n && typeof n.id === 'string' && typeof n.tier === 'string' && isNum(n.xWorld) && isNum(n.zWorld) && isNum(n.hp) && isNum(n.maxHp) ? (n as GatherNodeState) : null;
};

/** `raids`: the rooms for 수동 던전. */
export type PlazaList = 'inn' | 'rooms' | 'raids' | 'channels';

export interface PlazaClientCallbacks {
  onStatusChange: (connected: boolean, onlineCount: number) => void;
  onRemotePlayersChange: (players: PlazaPlayerSnapshot[]) => void;
  onChatMessage: (msg: ChatMessage) => void;
  onEmote: (playerId: string, emote: EmoteId | null) => void;
  onChatRefused: () => void;
  onWorldLightChange: (amount: number) => void;
  onMatchWait: (match: MatchInfo) => void;
  onRoomRefused: (reason: RoomRefusal, raid: boolean) => void;
  /** The rooms players made, while this player watches the list. */
  onRooms: (rooms: DungeonRoom[], raid: boolean) => void;
  /** 수동 던전 begins, or this page finds its way back into one. */
  onRaidStart: (raid: RaidStart) => void;
  /** Ten times a second; for a RaidReader. */
  onRaidWorld: (raw: Record<string, unknown>) => void;
  onRaidResult: (result: RaidResult, runId: string) => void;
  onRaidLeft: (playerId: string) => void;
  /** The server has no such run any more. */
  onRaidOver: () => void;
  /** Rented rooms of the inn and how long until this player may rent, while watching. */
  onInn: (rooms: InnListing[], waitMs: number) => void;
  onInnRefused: (reason: InnRefusal) => void;
  /** Now in this room of the inn, or in the plaza. `asked`: this player wanted to move. Called before the new players. */
  onPlace: (room: InnRental | null, asked: boolean, meta?: PlaceTransitionMeta) => void;
  /** The town square channel this player is in. `asked`: they just changed it. */
  onChannel: (channel: number, asked: boolean, meta?: PlaceTransitionMeta) => void;
  /** The server refused a `enterField` request; the previous field stays active. */
  onFieldRefused?: (reason: 'dungeon' | 'inn' | 'invalid' | 'busy' | 'outdated') => void;
  /** Server rejected a 2.5D outdoor move and sent back the authoritative position. */
  onPosCorrect?: (correction: ServerPositionCorrection) => void;
  /** The mine or lumber yard of this channel: every node alive now. */
  onGatherSync?: (fieldId: string, nodes: GatherNodeState[]) => void;
  onGatherNodeHit?: (fieldId: string, hit: GatherHitMessage) => void;
  onGatherNodeBreak?: (fieldId: string, info: GatherBreakMessage) => void;
  onGatherNodeSpawn?: (fieldId: string, node: GatherNodeState) => void;
  /** Only the one who dealt the most damage gets this. */
  onRanch?: (message: RanchMessage) => void;
  onGatherReward?: (fieldId: string, reward: GatherRewardMessage) => void;
  /** Wild pets of the field (docs/40-pets.md). The pets in it are checked by the scene. */
  onWildPet?: (event: WildPetEvent) => void;
  /** Our own pet as the server stored it now (fed, or its headbutts cost fullness). Older ones (`rev`) are for the page to drop. */
  onPetSync?: (pet: OwnedPet) => void;
  /**
   * Our own pet as stored when the server let us in (welcome): the whole truth after a reconnect, null when there is
   * none. Not called by a server that does not send it.
   */
  onOwnPets?: (pets: OwnedPet[]) => void;
  /** Someone around fed (or stroked) their pet: it hops for joy. */
  onPetFed?: (playerId: string, pet: ActivePetSnapshot, stroked: boolean) => void;
  /** How many people are in each channel, while watching. */
  onChannels: (counts: number[]) => void;
  /** The wait is over. Nobody else is in the party when no one came. */
  onPartyStart: (zoneId: DungeonZoneId, party: PartyView) => void;
  /** The party as the server knows it after a reconnect; empty when it no longer exists. */
  onPartySync: (party: PartyView) => void;
  onPartyLeft: (playerId: string) => void;
  onPartyChat: (playerId: string, text: string) => void;
  onPartyWorld: (state: PartyWorldState) => void;
  /** Kills this player is owed the reward of, until they are confirmed (partyWire.ts). */
  onPartyKills: (kills: OwedKill[]) => void;
  /** A party member changed their pictures. */
  onPartyArt: (playerId: string) => void;
  /**
   * The server still runs a hunt of this player, and this page has none: go on with it. Returns false when this page
   * can't, which ends it.
   */
  onHuntResume: (resume: HuntResume) => boolean;
  /** The server's word on how long the hunt has left. */
  onHuntClock: (clock: HuntClock) => void;
  /**
   * Kills not in a saved character yet, of the hunt going on or of one that is over (its own zone is in it). Told again
   * until a save includes them; what the character's marks say was paid must be skipped.
   */
  onKillSummary: (summary: AutoKillSummary) => void;
  /** The 12 hours of the hunt `huntId` are up; the server ended it. */
  onHuntTimeLimit: (huntId: string | undefined) => void;
  /** A letter arrived, or may have arrived while disconnected. */
  onMail: () => void;
  /** A GM calls out to the whole server. */
  onMegaphone: (call: MegaphoneCall) => void;
  /** The notices changed, or may have changed while disconnected. */
  onNotice: () => void;
  /** The server ended this tab on purpose; there is no reconnecting. */
  onEnded: (code: EndCode) => void;
  /** Connecting failed before the server said anything. */
  onRefused: () => void;
}

const RETRY_MS = [1000, 2000, 4000, 8000, 15_000, 30_000];
const ENDED: Record<number, EndCode> = { 4001: 'replaced', 4002: 'signed_out', 4003: 'no_character', 4004: 'class_reselect' };
/** The network came back or the page was looked at again: reconnect this soon instead of waiting for the retry. */
const WAKE_RECONNECT_MS = 300;

const readClock = (raw: Record<string, unknown> | undefined): HuntClock | undefined =>
  raw && typeof raw.huntId === 'string' && Number.isFinite(raw.startedAt) && Number.isFinite(raw.remainingMs)
    ? { huntId: raw.huntId, startedAt: raw.startedAt as number, remainingMs: raw.remainingMs as number }
    : undefined;
const isZone = (v: unknown): v is DungeonZoneId => typeof v === 'string' && Object.hasOwn(DUNGEON_ZONES, v);
const readSelf = (raw: unknown): PartyView['self'] => {
  const r = raw as { hp?: unknown; reviveInMs?: unknown } | undefined;
  return r && typeof r.hp === 'number' && Number.isFinite(r.hp) && typeof r.reviveInMs === 'number' && Number.isFinite(r.reviveInMs)
    ? { hp: Math.max(0, Math.min(1, r.hp)), reviveInMs: Math.max(0, r.reviveInMs) }
    : undefined;
};
/** The server ignores contributions above this in one message. */
const LIGHT_PER_MESSAGE = 500;
const LIGHT_MESSAGES = 5;

/** Live plaza connection. Counts as connected only after the server's welcome. */
export class PlazaNetworkClient {
  private ws: WebSocket | null = null;
  private welcomed = false;
  private remoteMap = new Map<string, PlazaPlayerSnapshot>();
  private reconnectTimer: number | undefined;
  private reconnectAt = Infinity;
  private failures = 0;
  /** Where this player stands now, and what the server was last told. */
  private position = '';
  private sentPosition = '';
  /** Sitting lasts, so it is told again after a reconnect. */
  private sitting = false;
  /** The match being waited for. Answers to an older request are ignored. */
  private match: { ask: MatchAsk; request: number; raid: boolean; zoneId?: DungeonZoneId; hosting?: boolean } | null = null;
  /** The run of 수동 던전 this player is in, and the last one they left. */
  private raid: string | null = null;
  private leftRaid: string | null = null;
  private requests = 0;
  /** Where this player is hunting. */
  private dungeon: DungeonZoneId | null = null;
  /** Looking at the fight, the server takes them off the plaza meanwhile. */
  private huntView: HuntView = 'combat';
  /** Room of the inn this player is in; 0 is the plaza. Told to the server when reconnecting. */
  private room = 0;
  private moving = false;
  private watching: PlazaList | null = null;
  /** Gave up waiting for the party; a late reconnect must not put this player back into it. */
  private alone = false;
  /** Negotiated 2.5D protocol state (fieldMode reflects current place; protocolHasPlaceSeq stays true for inn rooms too). */
  private activeFieldMode: FieldMode = 'legacy2d';
  private activeFieldId: FieldMapId | null = null;
  private protocolHasPlaceSeq = false;
  private placeSeq = 0;
  private activeScenePlaceSeq: number | null = null;
  private moveSeq = 0;
  private lastSentMoveKey = '';
  private forcedLegacy = false;
  /** Field the next (re)connect asks for, kept in sync with the server so a reconnect stays where the player is. */
  private desiredFieldId: FieldMapId;
  private desiredLegacy2D: boolean;
  /** State to restore if the server refuses (or we fail to send) the in-flight `field_enter`. */
  private pendingFieldEnter: { prevFieldId: FieldMapId; prevLegacy2D: boolean; prevActiveScenePlaceSeq: number | null } | null = null;
  private pendingFieldEnterCount = 0;
  /** The server ended this tab; nothing brings the connection back. */
  private ended = false;
  private wakeTimer: number | undefined;
  private listening = false;

  constructor(
    private readonly url: string,
    private readonly selfId: string,
    private readonly cb: PlazaClientCallbacks,
    /** Told to the server when connecting, so a reconnect stays in the same channel. */
    private channel: number,
    private readonly field25D?: { enabled: boolean; fieldId: FieldMapId },
  ) {
    this.desiredFieldId = field25D?.fieldId ?? 'solaris_plaza';
    this.desiredLegacy2D = !(field25D?.enabled ?? false);
  }

  public get isConnected(): boolean {
    return this.welcomed;
  }

  /** Reconnects when its time has come, for pages in the background, whose timers may be up to a minute late. */
  public reconnectIfDue() {
    if (Date.now() >= this.reconnectAt) this.connect();
  }

  /** Back online, or the page shown again: a reconnect that waits is done now. Several such events count once. */
  private readonly onWake = () => {
    if (this.ended || this.ws || this.reconnectAt === Infinity || !navigator.onLine) return;
    window.clearTimeout(this.wakeTimer);
    this.wakeTimer = window.setTimeout(() => {
      if (!this.ended && !this.ws && this.reconnectAt !== Infinity) this.connect();
    }, WAKE_RECONNECT_MS);
  };

  private listen(on: boolean) {
    if (this.listening === on) return;
    this.listening = on;
    if (on) {
      window.addEventListener('online', this.onWake);
      document.addEventListener('visibilitychange', this.onWake);
    } else {
      window.removeEventListener('online', this.onWake);
      document.removeEventListener('visibilitychange', this.onWake);
      window.clearTimeout(this.wakeTimer);
    }
  }

  public connect() {
    if (this.ended) return;
    this.listen(true);
    window.clearTimeout(this.reconnectTimer);
    window.clearTimeout(this.wakeTimer);
    this.reconnectAt = Infinity;
    let extra = '';
    if (!this.forcedLegacy && !this.desiredLegacy2D) {
      const def = FIELD_MAPS[this.desiredFieldId];
      extra = `&fieldMode=25d&field=${encodeURIComponent(def.id)}&mapVer=${def.version}`;
    }
    const ws = new WebSocket(`${this.url}&room=${this.room}&channel=${this.channel}&ticks=short&raids=1${extra}`);
    this.ws = ws;
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      try {
        this.onMessage(JSON.parse(ev.data as string) as Record<string, unknown>);
      } catch {
        // A malformed message must not break the connection.
      }
    };
    ws.onclose = (ev) => {
      if (this.ws !== ws) return;
      const hadWelcome = this.welcomed;
      this.ws = null;
      this.welcomed = false;
      this.remoteMap.clear();
      this.emitRemote();
      const ended = ENDED[ev.code];
      if (ended) {
        this.ended = true;
        this.listen(false);
        return this.cb.onEnded(ended);
      }
      if (!hadWelcome) this.cb.onRefused();
      const base = RETRY_MS[Math.min(this.failures++, RETRY_MS.length - 1)];
      const delay = base * (0.75 + Math.random() * 0.5);
      this.reconnectAt = Date.now() + delay;
      this.reconnectTimer = window.setTimeout(() => this.connect(), delay);
    };
  }

  private onMessage(data: Record<string, unknown>) {
    if (data.type === 'welcome') {
      this.welcomed = true;
      this.failures = 0;
      if (typeof data.worldResidualLight === 'number') this.cb.onWorldLightChange(data.worldResidualLight);
      if (typeof data.serverTime === 'number') setServerTime(data.serverTime);
      const meta = this.readPlaceMeta(data);
      const roomNow = (data.room as InnRental | undefined)?.room ?? 0;
      this.applyPlaceMeta(meta, roomNow > 0);
      this.arrive(data, meta);
      this.enterChannel(data, false, meta);
      for (const c of (data.recentChats as ChatMessage[] | undefined) ?? []) this.cb.onChatMessage(c);
      if ('ownPets' in data || 'ownPet' in data) this.cb.onOwnPets?.(sanitizeOwnedPets(data.ownPets ?? [data.ownPet]));
      if (meta.fieldMode === 'field25d') {
        // In 2.5D mode never resend cached coords after welcome; adopt server `self`.
        this.position = '';
        this.sentPosition = '';
      } else {
        // After a reconnect the server may have put this player back at the entrance.
        this.sentPosition = '';
        this.sendPosition();
      }
      if (this.sitting) this.send({ type: 'emote', emote: 'sit', ...(this.protocolHasPlaceSeq && { placeSeq: this.placeSeq }) });
      this.welcomeHunt(data);
      this.welcomeRaid(data);
      this.askMatch();
      if (this.watching) this.watch(this.watching);
      this.cb.onMail();
      this.cb.onNotice();
    } else if (data.type === 'place') {
      this.position = '';
      this.sentPosition = '';
      this.sitting = false;
      const meta = this.readPlaceMeta(data);
      const roomNow = (data.room as InnRental | undefined)?.room ?? 0;
      this.applyPlaceMeta(meta, roomNow > 0);
      this.arrive(data, meta);
      for (const c of (data.recentChats as ChatMessage[] | undefined) ?? []) this.cb.onChatMessage(c);
    } else if (data.type === 'field_refused') {
      this.pendingFieldEnterCount = Math.max(0, this.pendingFieldEnterCount - 1);
      if (this.pendingFieldEnterCount === 0) {
        const pending = this.pendingFieldEnter;
        this.pendingFieldEnter = null;
        this.desiredFieldId = pending?.prevFieldId ?? this.activeFieldId ?? 'solaris_plaza';
        this.desiredLegacy2D = pending?.prevLegacy2D ?? this.activeFieldMode === 'legacy2d';
        if (pending && this.activeScenePlaceSeq === null) this.activeScenePlaceSeq = pending.prevActiveScenePlaceSeq;
      }
      const reason = data.reason;
      this.cb.onFieldRefused?.(reason === 'dungeon' || reason === 'inn' || reason === 'busy' || reason === 'outdated' ? reason : 'invalid');
    } else if (data.type === 'channel') {
      const meta = this.readPlaceMeta(data);
      if (Array.isArray(data.players)) {
        this.applyPlaceMeta(meta, false);
        this.position = '';
        this.sentPosition = '';
      }
      this.enterChannel(data, true, meta);
      // Only outside is the channel visible; inside a room the people stay the same.
      if (Array.isArray(data.players)) {
        this.fill(data.players);
        this.emitRemote();
      }
      for (const c of (data.recentChats as ChatMessage[] | undefined) ?? []) this.cb.onChatMessage(c);
    } else if (data.type === 'pos_correct') {
      if (typeof data.placeSeq === 'number' && data.placeSeq === this.placeSeq && this.cb.onPosCorrect) {
        this.cb.onPosCorrect({
          placeSeq: data.placeSeq,
          ackSeq: Number(data.ackSeq) || 0,
          x: Number(data.x) || 0,
          y: Number(data.y) || 0,
          facing: data.facing === -1 ? -1 : 1,
          moving: data.moving === true,
          reason: typeof data.reason === 'string' ? data.reason : 'unknown',
        });
      }
    } else if (data.type === 'channels') {
      this.cb.onChannels((data.counts as number[] | undefined) ?? []);
    } else if (data.type === 'inn') {
      this.cb.onInn((data.rooms as InnListing[] | undefined) ?? [], Number(data.waitMs) || 0);
    } else if (data.type === 'inn_refused') {
      this.moving = false;
      this.cb.onInnRefused(data.reason as InnRefusal);
    } else if (data.type === 'rooms' || data.type === 'raids') {
      this.cb.onRooms((data.rooms as DungeonRoom[] | undefined) ?? [], data.type === 'raids');
    } else if (data.type === 'player_join' || data.type === 'player_update') {
      const p = sanitizePlazaSnapshot(data.player);
      if (p && p.id !== this.selfId) {
        this.remoteMap.set(p.id, p);
        this.emitRemote();
      }
    } else if (data.type === 'player_leave') {
      if (this.remoteMap.delete(String(data.id ?? ''))) this.emitRemote();
    } else if (data.type === 'moved') {
      const byNo = new Map([...this.remoteMap.values()].map((p) => [p.no, p]));
      let changed = false;
      for (const { no, x, y, facing, moving } of decodePositions(data.p)) {
        const p = byNo.get(no);
        if (!p) continue;
        Object.assign(p, { x, y, facing, moving });
        if (moving) p.emote = null;
        changed = true;
      }
      if (changed) this.emitRemote();
    } else if (data.type === 'tick') {
      let changed = false;
      for (const pos of (data.positions as Array<Pick<PlazaPlayerSnapshot, 'id' | 'x' | 'y' | 'facing' | 'moving'>> | undefined) ?? []) {
        const existing = this.remoteMap.get(pos.id);
        if (!existing) continue;
        existing.x = sanitizePlazaCoord(pos.x) ?? existing.x;
        existing.y = sanitizePlazaCoord(pos.y) ?? existing.y;
        existing.facing = pos.facing === -1 ? -1 : 1;
        existing.moving = pos.moving === true;
        if (existing.moving) existing.emote = null;
        changed = true;
      }
      if (changed) this.emitRemote();
    } else if (data.type === 'gather_sync' && typeof data.fieldId === 'string' && Array.isArray(data.nodes)) {
      this.cb.onGatherSync?.(data.fieldId, data.nodes.map(asNode).filter((n): n is GatherNodeState => n !== null));
    } else if (data.type === 'gather_node_spawn' && typeof data.fieldId === 'string') {
      const node = asNode(data.node);
      if (node) this.cb.onGatherNodeSpawn?.(data.fieldId, node);
    } else if (data.type === 'gather_node_hit' && typeof data.fieldId === 'string' && typeof data.nodeId === 'string' && isNum(data.hp) && isNum(data.maxHp) && isNum(data.damage)) {
      this.cb.onGatherNodeHit?.(data.fieldId, {
        nodeId: data.nodeId, playerId: String(data.playerId ?? ''), damage: data.damage, hp: data.hp, maxHp: data.maxHp,
        grade: data.grade === 'perfect' || data.grade === 'good' ? data.grade : 'ok',
        ...(data.petAssist === true ? { petAssist: true } : {}),
      });
    } else if (data.type === 'gather_node_break' && typeof data.fieldId === 'string' && typeof data.nodeId === 'string') {
      this.cb.onGatherNodeBreak?.(data.fieldId, {
        nodeId: data.nodeId, winnerId: typeof data.winnerId === 'string' ? data.winnerId : null,
        winnerName: typeof data.winnerName === 'string' ? data.winnerName : null, xWorld: Number(data.xWorld) || 0, zWorld: Number(data.zWorld) || 0,
      });
    } else if (data.type === 'gather_reward' && typeof data.fieldId === 'string' && typeof data.nodeId === 'string' && Array.isArray(data.drops) && isNum(data.lifeExp)) {
      this.cb.onGatherReward?.(data.fieldId, { nodeId: data.nodeId, tier: data.tier as GatherNodeTier, drops: data.drops as MineDropItem[], lifeExp: data.lifeExp });
    } else if (data.type === 'wild_pets_sync' && typeof data.fieldId === 'string' && Array.isArray(data.pets)) {
      this.cb.onWildPet?.({ type: 'sync', fieldId: data.fieldId, now: data.now, pets: data.pets });
    } else if ((data.type === 'wild_pet_spawn' || data.type === 'wild_pet_move' || data.type === 'wild_pet_update') && typeof data.fieldId === 'string') {
      this.cb.onWildPet?.({ type: 'pet', fieldId: data.fieldId, now: data.now, pet: data.pet });
    } else if (data.type === 'wild_pet_tamed' && typeof data.fieldId === 'string' && typeof data.petId === 'string') {
      this.cb.onWildPet?.({ type: 'tamed', fieldId: data.fieldId, petId: data.petId, by: typeof data.by === 'string' ? data.by : null });
    } else if (data.type === 'wild_pet_tame_ok' && typeof data.fieldId === 'string' && typeof data.wildId === 'string') {
      const pet = sanitizeOwnedPets([data.pet])[0];
      if (pet) this.cb.onWildPet?.({ type: 'tame_ok', fieldId: data.fieldId, wildId: data.wildId, pet });
    } else if (data.type === 'pet_roster' && Array.isArray(data.pets)) {
      this.cb.onOwnPets?.(sanitizeOwnedPets(data.pets));
    } else if (data.type === 'pet_sync') {
      const pet = sanitizeOwnedPets([data.pet])[0];
      if (pet) this.cb.onPetSync?.(pet);
    } else if (data.type === 'pet_fed' && typeof data.playerId === 'string') {
      const pet = sanitizeActivePet(data.pet);
      if (!pet) return;
      const known = this.remoteMap.get(data.playerId);
      if (known) {
        known.pet = pet;
        this.emitRemote();
      }
      this.cb.onPetFed?.(data.playerId, pet, data.stroked === true);
    } else if (data.type === 'wild_pet_refused') {
      this.cb.onWildPet?.({ type: 'refused', petId: typeof data.petId === 'string' ? data.petId : null, reason: typeof data.reason === 'string' ? data.reason : '' });
    } else if (typeof data.type === 'string' && data.type.startsWith('ranch_')) {
      this.cb.onRanch?.(data as unknown as RanchMessage);
    } else if (data.type === 'player_emote') {
      const existing = this.remoteMap.get(String(data.id ?? ''));
      if (existing) {
        existing.emote = sanitizeEmote(data.emote);
        this.cb.onEmote(existing.id, existing.emote);
      }
    } else if (data.type === 'chat' && data.message) {
      this.cb.onChatMessage(data.message as ChatMessage);
    } else if (data.type === 'chat_refused') {
      this.cb.onChatRefused();
    } else if (data.type === 'world_light' && typeof data.worldResidualLight === 'number') {
      this.cb.onWorldLightChange(data.worldResidualLight);
    } else if (data.type === 'match_wait') {
      if (!this.match || data.request !== this.match.request) return;
      const members = (Array.isArray(data.members) ? data.members : []).map(sanitizePlazaSnapshot).filter((m) => m !== null);
      const zoneId = data.zoneId as DungeonZoneId;
      const hostId = typeof data.host === 'string' ? data.host : undefined;
      this.match.zoneId = zoneId;
      this.match.hosting = hostId === this.selfId;
      // From now on a reconnect goes back to this very room.
      if (typeof data.roomId === 'string') this.match.ask = { type: 'room_join', roomId: data.roomId };
      this.cb.onMatchWait({ zoneId, ms: typeof data.ms === 'number' ? data.ms : undefined, members, hostId, raid: this.match.raid });
    } else if (data.type === 'room_refused') {
      if (!this.match || data.request !== this.match.request) return;
      if (data.reason === 'gone' && this.match.hosting && this.match.zoneId) {
        // The host was alone and lost the connection for a moment: open the room again.
        this.match = { ...this.match, hosting: false, ask: { type: 'room_create', zoneId: this.match.zoneId, ...(this.match.raid && { raid: true }) } };
        return this.askMatch();
      }
      const { raid } = this.match;
      this.match = null;
      this.cb.onRoomRefused(data.reason as RoomRefusal, raid);
    } else if (data.type === 'party_start') {
      if (!this.match || data.request !== this.match.request) {
        // Started at the very moment it was cancelled here. Asking for a new match already leaves the old party.
        if (!this.match && !this.dungeon) this.send({ type: 'party_leave' });
        return;
      }
      this.dungeon = data.zoneId as DungeonZoneId;
      this.match = null;
      this.alone = false;
      this.cb.onPartyStart(this.dungeon, this.partyView(data));
    } else if (data.type === 'raid_start') {
      if (!this.match || data.request !== this.match.request) {
        // Started at the very moment it was cancelled here.
        if (!this.raid) this.send({ type: 'raid_leave' });
        return;
      }
      this.match = null;
      this.enterRaid(data);
    } else if (data.type === 'raid_world') {
      if (this.raid) this.cb.onRaidWorld(data);
    } else if (data.type === 'raid_result') {
      const result = decodeRaidResult(data.result);
      const runId = String(data.runId ?? '');
      if (result && (runId === this.raid || runId === this.leftRaid)) this.cb.onRaidResult(result, runId);
    } else if (data.type === 'raid_left') {
      if (this.raid) this.cb.onRaidLeft(String(data.id ?? ''));
    } else if (data.type === 'raid_over') {
      if (data.runId !== this.raid) return;
      this.raid = null;
      this.cb.onRaidOver();
    } else if (data.type === 'party_member_left') {
      this.cb.onPartyLeft(String(data.id ?? ''));
    } else if (data.type === 'party_chat' && typeof data.text === 'string') {
      this.cb.onPartyChat(String(data.id ?? ''), data.text);
    } else if (data.type === 'party_world') {
      if (this.dungeon && !this.alone) {
        const world = decodeWorld(data);
        if (world) this.cb.onPartyWorld(world);
      }
    } else if (data.type === 'party_kills') {
      this.cb.onPartyKills(decodeOwedKills(data));
    } else if (data.type === 'party_art') {
      this.cb.onPartyArt(String(data.id ?? ''));
    } else if (data.type === 'hunt_clock') {
      const clock = readClock(data);
      if (clock && this.dungeon) this.cb.onHuntClock(clock);
    } else if (data.type === 'party_time_limit') {
      if (!this.dungeon) return;
      this.dungeon = null;
      this.cb.onHuntTimeLimit(typeof data.huntId === 'string' ? data.huntId : undefined);
    } else if (data.type === 'megaphone' && typeof data.id === 'string' && typeof data.name === 'string' && typeof data.text === 'string') {
      this.cb.onMegaphone({ id: data.id, name: data.name, text: data.text });
    } else if (data.type === 'notice') {
      this.cb.onNotice();
    } else if (data.type === 'mail') {
      this.cb.onMail();
    }
  }

  /**
   * What the server still has of a hunt (docs/27-background-hunt.md §3-7). The welcome, not the time without news,
   * tells whether the party still exists.
   */
  private welcomeHunt(data: Record<string, unknown>) {
    const party = data.party as Record<string, unknown> | undefined;
    const stored = data.activeHunt as Record<string, unknown> | undefined;
    // First what goes on, so that kills of the hunt running here are paid into it (and not twice).
    if (data.huntTimeLimitReached === true) {
      // The server ended it while this page had no connection; it must not start a new one in its place.
      this.dungeon = null;
      this.cb.onHuntTimeLimit(typeof data.timeLimitHuntId === 'string' ? data.timeLimitHuntId : undefined);
    } else if (this.dungeon) {
      const view = this.partyView(this.alone ? undefined : party);
      if (party && !this.alone) this.tellHuntView();
      else this.tellSolo();
      this.cb.onPartySync(view);
      if (view.clock) this.cb.onHuntClock(view.clock);
    } else {
      const zoneId = party?.zoneId ?? stored?.zoneId;
      if (isZone(zoneId)) {
        const resume: HuntResume = party
          ? { zoneId, party: this.partyView(party), alone: false }
          : { zoneId, party: { others: [], seats: {}, clock: readClock(stored) }, alone: true };
        // This page can't go on with it.
        if (!this.cb.onHuntResume(resume) && party) this.send({ type: 'party_leave' });
      }
    }
    // Also when this page already went on alone: the server fought for it until then.
    for (const summary of decodeKillSummaries(data.unpaidSummaries)) this.cb.onKillSummary(summary);
  }

  /** Whether the server still has this player's run of 수동 던전, which it keeps for a minute after the connection is lost. */
  private welcomeRaid(data: Record<string, unknown>) {
    const raid = data.raid as Record<string, unknown> | undefined;
    if (!raid) {
      if (!this.raid) return;
      this.raid = null;
      this.cb.onRaidOver();
    } else if (raid.runId === this.leftRaid) this.send({ type: 'raid_leave' });
    else this.enterRaid(raid);
  }

  private enterRaid(raw: Record<string, unknown>) {
    this.raid = String(raw.runId ?? '');
    this.sitting = false;
    const { others: members, seats } = this.partyView(raw);
    this.cb.onRaidStart({ runId: this.raid, members, seats, result: decodeRaidResult(raw.result) ?? undefined, paid: raw.paid === true });
  }

  public sendRaid = (act: RaidAct): boolean => this.raid !== null && this.send(encodeRaidAct(act));

  public leaveRaid() {
    if (!this.raid) return;
    this.leftRaid = this.raid;
    this.raid = null;
    this.sentPosition = '';
    this.send({ type: 'raid_leave' });
  }

  /** Goes on with a hunt the server still had, out in the plaza while it runs. */
  public resumeDungeon(zoneId: DungeonZoneId, alone: boolean) {
    this.cancelMatch();
    this.dungeon = zoneId;
    this.alone = alone;
    this.huntView = 'field';
    if (alone) this.tellSolo();
    else this.tellHuntView();
  }

  private readPlaceMeta(data: Record<string, unknown>): PlaceTransitionMeta {
    const hasSeq = typeof data.placeSeq === 'number' && Number.isSafeInteger(data.placeSeq);
    const selfRaw = data.self as { x?: unknown; y?: unknown; facing?: unknown } | undefined;
    const self =
      selfRaw && typeof selfRaw.x === 'number' && typeof selfRaw.y === 'number' && Number.isFinite(selfRaw.x) && Number.isFinite(selfRaw.y)
        ? { x: selfRaw.x, y: selfRaw.y, facing: (selfRaw.facing === -1 ? -1 : 1) as 1 | -1 }
        : undefined;
    return {
      fieldMode: data.fieldMode === 'field25d' ? 'field25d' : 'legacy2d',
      fieldId: typeof data.fieldId === 'string' && isFieldMapId(data.fieldId) ? data.fieldId : null,
      mapVersion: typeof data.mapVersion === 'number' ? data.mapVersion : 0,
      placeSeq: hasSeq ? (data.placeSeq as number) : this.placeSeq,
      self,
    };
  }

  private applyPlaceMeta(meta: PlaceTransitionMeta, inRoom: boolean) {
    this.pendingFieldEnter = null;
    this.pendingFieldEnterCount = 0;
    const fieldChanged = !inRoom && meta.fieldId !== this.activeFieldId;
    const placeChanged = meta.placeSeq !== this.placeSeq || fieldChanged || meta.fieldMode !== this.activeFieldMode;
    this.activeFieldMode = meta.fieldMode;
    this.activeFieldId = meta.fieldId;
    if (!inRoom) {
      // Outdoors: what the server says is the field a reconnect must return to.
      this.desiredLegacy2D = meta.fieldMode === 'legacy2d';
      this.desiredFieldId = meta.fieldMode === 'field25d' && meta.fieldId ? meta.fieldId : 'solaris_plaza';
    }
    if (fieldChanged) {
      this.position = '';
      this.sentPosition = '';
    }
    if (meta.fieldMode === 'field25d' || (inRoom && this.field25D?.enabled && !this.forcedLegacy && meta.placeSeq > 0)) {
      this.protocolHasPlaceSeq = true;
    } else if (!inRoom && meta.fieldMode === 'legacy2d') {
      // Server negotiated or downgraded outdoor plaza to legacy2d: drop all 2.5D state.
      this.protocolHasPlaceSeq = false;
      this.position = '';
      this.sentPosition = '';
    }
    this.placeSeq = meta.placeSeq;
    // An idempotent same-place reply keeps the move sequence continuous so later moves are not rejected as stale.
    if (placeChanged) {
      this.moveSeq = 0;
      this.lastSentMoveKey = '';
    }
    this.activeScenePlaceSeq = null;
  }

  private arrive(data: Record<string, unknown>, meta: PlaceTransitionMeta) {
    const room = (data.room as InnRental | undefined) ?? null;
    this.room = room?.room ?? 0;
    this.fill(data.players);
    const asked = this.moving;
    this.moving = false;
    this.cb.onPlace(room, asked, meta);
    this.emitRemote();
  }

  private fill(players: unknown) {
    this.remoteMap.clear();
    for (const raw of Array.isArray(players) ? players : []) {
      const p = sanitizePlazaSnapshot(raw);
      if (p && p.id !== this.selfId) this.remoteMap.set(p.id, p);
    }
  }

  private enterChannel(data: Record<string, unknown>, asked: boolean, meta: PlaceTransitionMeta) {
    if (typeof data.channel !== 'number') return;
    this.channel = data.channel;
    this.cb.onChannel(data.channel, asked, meta);
  }

  /** Marks the currently mounted scene ready to transmit moves for `placeSeq`. */
  public activateScene(placeSeq?: number) {
    this.activeScenePlaceSeq = placeSeq ?? this.placeSeq;
  }

  /** Fallback when WebGL/Three.js fails to initialize: reconnect using legacy 2D protocol. */
  public forceLegacy2D() {
    if (this.forcedLegacy) return;
    this.forcedLegacy = true;
    this.activeFieldMode = 'legacy2d';
    this.activeFieldId = null;
    this.desiredFieldId = 'solaris_plaza';
    this.desiredLegacy2D = true;
    this.protocolHasPlaceSeq = false;
    this.activeScenePlaceSeq = null;
    this.position = '';
    this.sentPosition = '';
    this.lastSentMoveKey = '';
    window.clearTimeout(this.reconnectTimer);
    this.reconnectAt = Infinity;
    const old = this.ws;
    this.ws = null;
    this.welcomed = false;
    old?.close();
    this.connect();
  }

  private partyView(raw: Record<string, unknown> | undefined): PartyView {
    const members = (Array.isArray(raw?.members) ? raw.members : []).map(sanitizePlazaSnapshot);
    return {
      others: members.filter((p) => p !== null && p.id !== this.selfId) as PlazaPlayerSnapshot[],
      seats: (raw?.seats as Record<string, Seat> | undefined) ?? {},
      clock: readClock(raw),
      self: readSelf(raw?.self),
    };
  }

  public get players(): PlazaPlayerSnapshot[] {
    return Array.from(this.remoteMap.values());
  }

  public joinMatch = (zoneId: DungeonZoneId, raid = false) => this.gather({ type: 'match_join', zoneId, ...(raid && { raid }) }, raid);
  public createRoom = (zoneId: DungeonZoneId, raid = false) => this.gather({ type: 'room_create', zoneId, ...(raid && { raid }) }, raid);
  public joinRoom = (roomId: string, raid = false) => this.gather({ type: 'room_join', roomId }, raid);
  /** Only the host of a room may. */
  public startRoom = (): boolean => this.send({ type: 'room_start' });

  private gather(ask: MatchAsk, raid: boolean) {
    this.match = { ask, raid, request: ++this.requests };
    this.askMatch();
  }

  private askMatch() {
    if (this.match) this.send({ ...this.match.ask, request: this.match.request });
  }

  /** Get updates of one list while it is on screen. */
  public watch(list: PlazaList | null) {
    this.watching = list;
    this.send({ type: 'watch', list });
  }

  /** One timing hit on a node of the mine or lumber yard. The server decides the damage from the grade. */
  public sendGatherHit(fieldId: string, nodeId: string, grade: GatherTimingGrade): boolean {
    return this.send({ type: 'gather_hit', fieldId, nodeId, grade });
  }

  /** Our pet's headbutt on the node we gather; the server checks the pet and the timing. */
  public sendGatherPetHit(fieldId: string, nodeId: string): boolean {
    return this.send({ type: 'gather_pet_hit', fieldId, nodeId });
  }

  /** Asks to hold a wild pet for taming; the answer is a `wild_pet_update` or `wild_pet_refused`. */
  public sendWildPetHold(fieldId: string, petId: string): boolean {
    return this.send({ type: 'wild_pet_hold', fieldId, petId });
  }

  public sendWildPetRelease(fieldId: string): boolean {
    return this.send({ type: 'wild_pet_release', fieldId });
  }

  /** Taming is done on this page; the server checks the hold and stores the pet. */
  public sendWildPetTame(fieldId: string, petId: string): boolean {
    return this.send({ type: 'wild_pet_tame', fieldId, petId });
  }

  public sendRanch(ask: RanchAsk): boolean {
    return this.send(ask);
  }

  /** Asks to go through a passage to another floor of the current field. The answer is a `place` message. */
  public warpFloor(warp: string): boolean {
    return this.send({ type: 'field_warp', warp, placeSeq: this.placeSeq });
  }

  /**
   * Asks the server to move this player to another outdoor field. The answer arrives as a `place` message
   * (or `onFieldRefused`). Returns false when the request could not be sent.
   */
  public enterField(fieldId: FieldMapId, preferLegacy2D = false): boolean {
    const hadPending = this.pendingFieldEnter !== null;
    const prevDesired = { fieldId: this.desiredFieldId, legacy: this.desiredLegacy2D };
    const snapshot = this.pendingFieldEnter ?? {
      prevFieldId: this.desiredFieldId,
      prevLegacy2D: this.desiredLegacy2D,
      prevActiveScenePlaceSeq: this.activeScenePlaceSeq,
    };
    this.desiredFieldId = fieldId;
    this.desiredLegacy2D = preferLegacy2D;
    if (!hadPending) this.pendingFieldEnter = snapshot;
    if (!this.send({ type: 'field_enter', fieldId, mapVersion: FIELD_MAPS[fieldId].version, ...(preferLegacy2D && { legacy2d: true }) })) {
      this.desiredFieldId = prevDesired.fieldId;
      this.desiredLegacy2D = prevDesired.legacy;
      if (!hadPending) {
        this.pendingFieldEnter = null;
        this.activeScenePlaceSeq = snapshot.prevActiveScenePlaceSeq;
      }
      return false;
    }
    this.pendingFieldEnterCount++;
    this.activeScenePlaceSeq = null;
    this.position = '';
    this.sentPosition = '';
    this.lastSentMoveKey = '';
    return true;
  }

  public changeChannel = (channel: number) => this.send({ type: 'channel', channel });
  public rentInn = (room: number, hours: InnHours) => (this.moving = this.send({ type: 'inn_rent', room, hours }));
  public enterInn = (room: number) => (this.moving = this.send({ type: 'inn_enter', room }));
  public leaveInn = () => (this.moving = this.send({ type: 'inn_leave' }));

  /** `raid`: only when it is a match of that kind. */
  public cancelMatch(raid = this.match?.raid) {
    if (!this.match || this.match.raid !== raid) return;
    this.match = null;
    this.send({ type: 'match_cancel' });
  }

  /** A hunt begins here: alone, or with the party that was just matched. */
  public enterDungeon(zoneId: DungeonZoneId) {
    this.cancelMatch();
    this.sitting = false;
    this.huntView = 'combat';
    if (this.dungeon) return this.tellHuntView();
    this.dungeon = zoneId;
    this.alone = true;
    this.tellSolo();
  }

  /** To the plaza and its fields while the hunt goes on, or back to the fight. */
  public setHuntView(view: HuntView) {
    if (!this.dungeon || this.huntView === view) return;
    this.huntView = view;
    this.sitting = false;
    this.sentPosition = '';
    this.tellHuntView();
  }

  private tellHuntView = () => this.send({ type: 'hunt_view', view: this.huntView });
  private tellSolo = () => this.send({ type: 'solo_dungeon', zoneId: this.dungeon, view: this.huntView });

  /** Goes on without the matched party. */
  public leaveParty() {
    if (!this.dungeon) return;
    this.alone = true;
    this.tellSolo();
  }

  public leaveDungeon() {
    if (!this.dungeon) return;
    this.dungeon = null;
    this.sentPosition = '';
    this.send({ type: 'party_leave' });
  }

  public sendPartyChat = (text: string): boolean => this.send({ type: 'party_chat', text });
  /** What this player does in the party's dungeon; see partyWire.ts. */
  public sendParty = (message: object): boolean => this.send(message);

  private emitRemote() {
    this.cb.onStatusChange(this.welcomed, this.remoteMap.size + 1);
    this.cb.onRemotePlayersChange(Array.from(this.remoteMap.values()));
  }

  private send = (payload: object): boolean => this.sendRaw(JSON.stringify(payload));
  private sendRaw(data: string): boolean {
    if (!this.welcomed || this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(data);
    return true;
  }

  /** Called ten times a second; only actual changes are sent. Returns seq in 2.5D mode. */
  public sendMove(x: number, y: number, facing: 1 | -1, moving: boolean, scenePlaceSeq?: number): number | null {
    if (this.activeFieldMode === 'field25d' && this.room === 0) {
      if (
        this.activeScenePlaceSeq === null ||
        this.activeScenePlaceSeq !== this.placeSeq ||
        (scenePlaceSeq !== undefined && scenePlaceSeq !== this.placeSeq)
      ) {
        return null;
      }
      const key = `${Math.round(x)}|${Math.round(y)}|${facing}|${moving ? 1 : 0}`;
      if (key === this.lastSentMoveKey) return null;
      const nextSeq = this.moveSeq + 1;
      const payload = JSON.stringify({
        type: 'move',
        placeSeq: this.placeSeq,
        seq: nextSeq,
        x: Math.round(x),
        y: Math.round(y),
        facing,
        moving,
      });
      if (!this.sendRaw(payload)) return null;
      this.moveSeq = nextSeq;
      this.lastSentMoveKey = key;
      if (moving) this.sitting = false;
      return nextSeq;
    }
    if (this.protocolHasPlaceSeq && scenePlaceSeq !== undefined && scenePlaceSeq !== this.placeSeq) return null;
    this.position = JSON.stringify({
      type: 'move',
      ...(this.protocolHasPlaceSeq && { placeSeq: this.placeSeq }),
      x: Math.round(x),
      y: Math.round(y),
      facing,
      moving,
    });
    if (moving) this.sitting = false;
    this.sendPosition();
    return null;
  }

  private sendPosition() {
    if (this.position && this.position !== this.sentPosition && this.sendRaw(this.position)) this.sentPosition = this.position;
  }

  public sendChat = (text: string): boolean =>
    this.send({ type: 'chat', text, room: this.room, ...(this.protocolHasPlaceSeq && { placeSeq: this.placeSeq }) });
  public sendEmote(emote: EmoteId | null): boolean {
    this.sitting = emote === 'sit';
    return this.send({ type: 'emote', emote, ...(this.protocolHasPlaceSeq && { placeSeq: this.placeSeq }) });
  }

  /** Returns how much could not be sent yet. */
  public sendLight(amount: number): number {
    let left = Math.floor(amount);
    for (let i = 0; i < LIGHT_MESSAGES && left > 0; i++) {
      const part = Math.min(LIGHT_PER_MESSAGE, left);
      if (!this.send({ type: 'contribute_light', amount: part })) break;
      left -= part;
    }
    return left;
  }

  public disconnect() {
    this.listen(false);
    window.clearTimeout(this.reconnectTimer);
    this.reconnectAt = Infinity;
    const { ws } = this;
    this.ws = null;
    this.welcomed = false;
    this.remoteMap.clear();
    ws?.close();
  }
}
