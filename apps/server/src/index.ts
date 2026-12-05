import http from 'http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import type { ChatMessage, EmoteId, PlazaPlayerSnapshot } from '@moratorium/shared';

const PORT = Number(process.env.PORT ?? 2567);
const MAX_CLIENTS_PER_CHANNEL = 40;

const app = express();
app.use(cors());
app.use(express.json());

const players = new Map<string, { ws: WebSocket; snapshot: PlazaPlayerSnapshot }>();
const recentChats: ChatMessage[] = [];
let worldResidualLight = 6240;

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    online: players.size,
    maxClients: MAX_CLIENTS_PER_CHANNEL,
    worldResidualLight,
  });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/plaza' });

function broadcast(payload: unknown, excludeId?: string) {
  const data = JSON.stringify(payload);
  for (const [id, entry] of players.entries()) {
    if (excludeId && id === excludeId) continue;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(data);
    }
  }
}

wss.on('connection', (ws) => {
  if (players.size >= MAX_CLIENTS_PER_CHANNEL) {
    ws.send(JSON.stringify({ type: 'error', message: '채널 정원이 가득 찼습니다.' }));
    ws.close();
    return;
  }

  let playerId: string | null = null;

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as Record<string, unknown>;

      if (msg.type === 'join' && msg.player && typeof msg.player === 'object') {
        const snapshot = msg.player as PlazaPlayerSnapshot;
        playerId = snapshot.id;
        players.set(playerId, { ws, snapshot });

        ws.send(
          JSON.stringify({
            type: 'welcome',
            worldResidualLight,
            players: Array.from(players.values()).map((p) => p.snapshot),
            recentChats: recentChats.slice(-20),
          }),
        );

        broadcast({ type: 'player_join', player: snapshot }, playerId);
        return;
      }

      if (!playerId) return;
      const entry = players.get(playerId);
      if (!entry) return;

      if (msg.type === 'move') {
        entry.snapshot.x = Number(msg.x ?? entry.snapshot.x);
        entry.snapshot.y = Number(msg.y ?? entry.snapshot.y);
        entry.snapshot.facing = msg.facing === -1 ? -1 : 1;
        entry.snapshot.moving = Boolean(msg.moving);
      } else if (msg.type === 'appearance' && msg.appearance) {
        entry.snapshot.appearance = msg.appearance as PlazaPlayerSnapshot['appearance'];
        if (typeof msg.nickname === 'string') entry.snapshot.nickname = msg.nickname;
        if (typeof msg.level === 'number') entry.snapshot.level = msg.level;
        broadcast({ type: 'player_update', player: entry.snapshot }, playerId);
      } else if (msg.type === 'emote') {
        entry.snapshot.emote = (msg.emote as EmoteId | null) ?? null;
        broadcast({ type: 'player_emote', id: playerId, emote: entry.snapshot.emote });
      } else if (msg.type === 'chat' && typeof msg.text === 'string') {
        const clean = msg.text.trim().slice(0, 140);
        if (!clean) return;
        const chatMsg: ChatMessage = {
          id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: playerId,
          senderName: entry.snapshot.nickname,
          senderClass: entry.snapshot.classId,
          text: clean,
          timestamp: Date.now(),
        };
        recentChats.push(chatMsg);
        if (recentChats.length > 40) recentChats.shift();
        broadcast({ type: 'chat', message: chatMsg });
      } else if (msg.type === 'contribute_light') {
        const amount = Math.max(0, Math.min(500, Number(msg.amount ?? 0)));
        worldResidualLight += amount;
        broadcast({ type: 'world_light', worldResidualLight });
      }
    } catch {
      // Ignore malformed messages
    }
  });

  ws.on('close', () => {
    if (playerId) {
      players.delete(playerId);
      broadcast({ type: 'player_leave', id: playerId });
    }
  });
});

// 10Hz position snapshot tick (matching 05-architecture-proposal.md)
setInterval(() => {
  if (players.size === 0) return;
  const positions = Array.from(players.values()).map(({ snapshot }) => ({
    id: snapshot.id,
    x: snapshot.x,
    y: snapshot.y,
    facing: snapshot.facing,
    moving: snapshot.moving,
  }));
  broadcast({ type: 'tick', positions });
}, 100);

server.listen(PORT, () => {
  console.log(`[Moratorium Plaza Server] Listening on http://localhost:${PORT} (WS: /plaza)`);
});
