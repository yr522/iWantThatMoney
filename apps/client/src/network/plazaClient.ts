import type { ChatMessage, DungeonZoneId, EmoteId, PartyWorldState, PlazaPlayerSnapshot, Seat } from '@moratorium/shared';
import { decodeWorld, sanitizeEmote, sanitizePlazaCoord, sanitizePlazaSnapshot } from '@moratorium/shared';

/** A matched party as the server describes it to one of its members. */
export interface PartyView {
  others: PlazaPlayerSnapshot[];
  seats: Record<string, Seat>;
}

export interface PlazaClientCallbacks {
  onStatusChange: (connected: boolean, onlineCount: number) => void;
  onRemotePlayersChange: (players: PlazaPlayerSnapshot[]) => void;
  onChatMessage: (msg: ChatMessage) => void;
  onEmote: (playerId: string, emote: EmoteId | null) => void;
  onChatRefused: () => void;
  onWorldLightChange: (amount: number) => void;
  /** Who is waiting in this player's room, and how long until it starts. */
  onMatchWait: (zoneId: DungeonZoneId, ms: number, members: PlazaPlayerSnapshot[]) => void;
  /** The wait is over. Nobody else is in the party when no one came. */
  onPartyStart: (zoneId: DungeonZoneId, party: PartyView) => void;
  /** The party as the server knows it after a reconnect; empty when it no longer exists. */
  onPartySync: (party: PartyView) => void;
  onPartyLeft: (playerId: string) => void;
  onPartyChat: (playerId: string, text: string) => void;
  onPartyWorld: (state: PartyWorldState) => void;
  /** A party member changed their pictures. */
  onPartyArt: (playerId: string) => void;
  /** A letter arrived, or may have arrived while disconnected. */
  onMail: () => void;
  /** The server ended this tab on purpose; there is no reconnecting. */
  onEnded: (code: 'replaced' | 'signed_out') => void;
  /** Connecting failed before the server said anything. */
  onRefused: () => void;
}

const RETRY_MS = [1000, 2000, 4000, 8000, 15_000, 30_000];
const ENDED: Record<number, 'replaced' | 'signed_out'> = { 4001: 'replaced', 4002: 'signed_out' };
/** The server ignores contributions above this in one message. */
const LIGHT_PER_MESSAGE = 500;
const LIGHT_MESSAGES = 5;

/** Live plaza connection. Counts as connected only after the server's welcome. */
export class PlazaNetworkClient {
  private ws: WebSocket | null = null;
  private welcomed = false;
  private remoteMap = new Map<string, PlazaPlayerSnapshot>();
  private reconnectTimer: number | undefined;
  private failures = 0;
  /** Where this player stands now, and what the server was last told. */
  private position = '';
  private sentPosition = '';
  /** Sitting lasts, so it is told again after a reconnect. */
  private sitting = false;
  /** The match being waited for. Answers to an older request are ignored. */
  private match: { zoneId: DungeonZoneId; request: number } | null = null;
  private requests = 0;
  /** Where this player is hunting; the server takes them off the plaza meanwhile. */
  private dungeon: DungeonZoneId | null = null;
  /** Gave up waiting for the party; a late reconnect must not put this player back into it. */
  private alone = false;

  constructor(
    private readonly url: string,
    private readonly selfId: string,
    private readonly cb: PlazaClientCallbacks,
  ) {}

  public connect() {
    window.clearTimeout(this.reconnectTimer);
    const ws = new WebSocket(this.url);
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
      if (ended) return this.cb.onEnded(ended);
      if (!hadWelcome) this.cb.onRefused();
      const base = RETRY_MS[Math.min(this.failures++, RETRY_MS.length - 1)];
      this.reconnectTimer = window.setTimeout(() => this.connect(), base * (0.75 + Math.random() * 0.5));
    };
  }

  private onMessage(data: Record<string, unknown>) {
    if (data.type === 'welcome') {
      this.welcomed = true;
      this.failures = 0;
      this.remoteMap.clear();
      for (const raw of Array.isArray(data.players) ? data.players : []) {
        const p = sanitizePlazaSnapshot(raw);
        if (p && p.id !== this.selfId) this.remoteMap.set(p.id, p);
      }
      if (typeof data.worldResidualLight === 'number') this.cb.onWorldLightChange(data.worldResidualLight);
      for (const c of (data.recentChats as ChatMessage[] | undefined) ?? []) this.cb.onChatMessage(c);
      this.emitRemote();
      // After a reconnect the server may have put this player back at the entrance.
      this.sentPosition = '';
      this.sendPosition();
      if (this.sitting) this.send({ type: 'emote', emote: 'sit' });
      const party = this.alone ? undefined : (data.party as Record<string, unknown> | undefined);
      if (this.dungeon) {
        if (!party) this.send({ type: 'solo_dungeon', zoneId: this.dungeon });
        this.cb.onPartySync(this.partyView(party));
      } else if (party) {
        this.send({ type: 'party_leave' });
      }
      if (this.match) this.send({ type: 'match_join', ...this.match });
      this.cb.onMail();
    } else if (data.type === 'player_join' || data.type === 'player_update') {
      const p = sanitizePlazaSnapshot(data.player);
      if (p && p.id !== this.selfId) {
        this.remoteMap.set(p.id, p);
        this.emitRemote();
      }
    } else if (data.type === 'player_leave') {
      if (this.remoteMap.delete(String(data.id ?? ''))) this.emitRemote();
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
      const members = (Array.isArray(data.members) ? data.members : []).map(sanitizePlazaSnapshot);
      this.cb.onMatchWait(this.match.zoneId, Number(data.ms) || 0, members.filter((m) => m !== null));
    } else if (data.type === 'party_start') {
      if (!this.match || data.request !== this.match.request) {
        // Started at the very moment it was cancelled here. Asking for a new match already leaves the old party.
        if (!this.match && !this.dungeon) this.send({ type: 'party_leave' });
        return;
      }
      this.dungeon = this.match.zoneId;
      this.match = null;
      this.alone = false;
      this.cb.onPartyStart(this.dungeon, this.partyView(data));
    } else if (data.type === 'party_member_left') {
      this.cb.onPartyLeft(String(data.id ?? ''));
    } else if (data.type === 'party_chat' && typeof data.text === 'string') {
      this.cb.onPartyChat(String(data.id ?? ''), data.text);
    } else if (data.type === 'party_world') {
      if (this.dungeon && !this.alone) this.cb.onPartyWorld(decodeWorld(data));
    } else if (data.type === 'party_art') {
      this.cb.onPartyArt(String(data.id ?? ''));
    } else if (data.type === 'mail') {
      this.cb.onMail();
    }
  }

  private partyView(raw: Record<string, unknown> | undefined): PartyView {
    const members = (Array.isArray(raw?.members) ? raw.members : []).map(sanitizePlazaSnapshot);
    return { others: members.filter((p) => p !== null && p.id !== this.selfId) as PlazaPlayerSnapshot[], seats: (raw?.seats as Record<string, Seat> | undefined) ?? {} };
  }

  public get players(): PlazaPlayerSnapshot[] {
    return Array.from(this.remoteMap.values());
  }

  public joinMatch(zoneId: DungeonZoneId) {
    this.match = { zoneId, request: ++this.requests };
    this.send({ type: 'match_join', ...this.match });
  }

  public cancelMatch() {
    if (!this.match) return;
    this.match = null;
    this.send({ type: 'match_cancel' });
  }

  /** Hunting without a matched party. After a match has started this changes nothing. */
  public enterDungeon(zoneId: DungeonZoneId) {
    this.cancelMatch();
    this.sitting = false;
    if (this.dungeon) return;
    this.dungeon = zoneId;
    this.alone = true;
    this.send({ type: 'solo_dungeon', zoneId });
  }

  /** Goes on without the matched party. */
  public leaveParty() {
    if (!this.dungeon) return;
    this.alone = true;
    this.send({ type: 'solo_dungeon', zoneId: this.dungeon });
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

  /** Called ten times a second; only actual changes are sent. */
  public sendMove(x: number, y: number, facing: 1 | -1, moving: boolean) {
    this.position = JSON.stringify({ type: 'move', x: Math.round(x), y: Math.round(y), facing, moving });
    if (moving) this.sitting = false;
    this.sendPosition();
  }

  private sendPosition() {
    if (this.position && this.position !== this.sentPosition && this.sendRaw(this.position)) this.sentPosition = this.position;
  }

  public sendChat = (text: string): boolean => this.send({ type: 'chat', text });
  public sendEmote(emote: EmoteId | null): boolean {
    this.sitting = emote === 'sit';
    return this.send({ type: 'emote', emote });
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
    window.clearTimeout(this.reconnectTimer);
    const { ws } = this;
    this.ws = null;
    this.welcomed = false;
    this.remoteMap.clear();
    ws?.close();
  }
}
