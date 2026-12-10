import type { AvatarAppearance, ChatMessage, EmoteId, PlazaPlayerSnapshot } from '@moratorium/shared';
import { sanitizeEmote, sanitizePlazaCoord, sanitizePlazaSnapshot } from '@moratorium/shared';

export interface PlazaClientCallbacks {
  onStatusChange: (connected: boolean, onlineCount: number) => void;
  onRemotePlayersChange: (players: PlazaPlayerSnapshot[]) => void;
  onChatMessage: (msg: ChatMessage) => void;
  onWorldLightChange: (amount: number) => void;
}

export class PlazaNetworkClient {
  private ws: WebSocket | null = null;
  private remoteMap = new Map<string, PlazaPlayerSnapshot>();
  private selfId = '';
  private cb: PlazaClientCallbacks;
  private reconnectTimer: number | null = null;

  constructor(cb: PlazaClientCallbacks) {
    this.cb = cb;
  }

  /** Latest self snapshot; updates made while the socket is still connecting go out with the join. */
  private selfSnapshot: PlazaPlayerSnapshot | null = null;

  public connect(selfSnapshot: PlazaPlayerSnapshot) {
    this.selfId = selfSnapshot.id;
    this.selfSnapshot = { ...selfSnapshot };
    this.disconnect();

    const host = window.location.hostname || 'localhost';
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    if (!isLocal) {
      this.cb.onStatusChange(false, 1);
      return;
    }
    const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${wsProtocol}://${host}:2567/plaza`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'join', player: this.selfSnapshot ?? selfSnapshot }));
        this.cb.onStatusChange(true, this.remoteMap.size + 1);
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data as string) as Record<string, unknown>;
          if (data.type === 'welcome') {
            this.remoteMap.clear();
            const list = Array.isArray(data.players) ? data.players : [];
            for (const raw of list) {
              const p = sanitizePlazaSnapshot(raw);
              if (p && p.id !== this.selfId) this.remoteMap.set(p.id, p);
            }
            if (typeof data.worldResidualLight === 'number') {
              this.cb.onWorldLightChange(data.worldResidualLight);
            }
            const chats = (data.recentChats as ChatMessage[]) || [];
            chats.forEach((c) => this.cb.onChatMessage(c));
            this.emitRemote();
          } else if (data.type === 'player_join' || data.type === 'player_update') {
            const p = sanitizePlazaSnapshot(data.player);
            if (p && p.id !== this.selfId) {
              this.remoteMap.set(p.id, p);
              this.emitRemote();
            }
          } else if (data.type === 'player_leave') {
            const id = String(data.id ?? '');
            if (this.remoteMap.delete(id)) this.emitRemote();
          } else if (data.type === 'tick') {
            const positions = (data.positions as Array<{
              id: string;
              x: number;
              y: number;
              facing: 1 | -1;
              moving: boolean;
            }>) || [];
            let changed = false;
            for (const pos of positions) {
              if (pos.id === this.selfId) continue;
              const existing = this.remoteMap.get(pos.id);
              if (existing) {
                existing.x = sanitizePlazaCoord(pos.x) ?? existing.x;
                existing.y = sanitizePlazaCoord(pos.y) ?? existing.y;
                existing.facing = pos.facing === -1 ? -1 : 1;
                existing.moving = pos.moving === true;
                changed = true;
              }
            }
            if (changed) this.emitRemote();
          } else if (data.type === 'player_emote') {
            const id = String(data.id ?? '');
            const existing = this.remoteMap.get(id);
            if (existing) {
              existing.emote = sanitizeEmote(data.emote);
              this.emitRemote();
            }
          } else if (data.type === 'chat' && data.message) {
            this.cb.onChatMessage(data.message as ChatMessage);
          } else if (data.type === 'world_light' && typeof data.worldResidualLight === 'number') {
            this.cb.onWorldLightChange(data.worldResidualLight);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        this.cb.onStatusChange(false, 1);
      };

      ws.onerror = () => {
        this.cb.onStatusChange(false, 1);
      };
    } catch {
      this.cb.onStatusChange(false, 1);
    }
  }

  private emitRemote() {
    this.cb.onStatusChange(this.ws?.readyState === WebSocket.OPEN, this.remoteMap.size + 1);
    this.cb.onRemotePlayersChange(Array.from(this.remoteMap.values()));
  }

  public sendMove(x: number, y: number, facing: 1 | -1, moving: boolean) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'move', x, y, facing, moving }));
    }
  }

  public sendChat(text: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'chat', text }));
    }
  }

  public sendEmote(emote: EmoteId | null) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'emote', emote }));
    }
  }

  public sendAppearance(appearance: AvatarAppearance, nickname: string, level: number, combatPower: number) {
    if (this.selfSnapshot) this.selfSnapshot = { ...this.selfSnapshot, appearance, nickname, level, combatPower };
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'appearance', appearance, nickname, level, combatPower }));
    }
  }

  public sendContributeLight(amount: number) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'contribute_light', amount }));
    }
  }

  public disconnect() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.remoteMap.clear();
  }
}
