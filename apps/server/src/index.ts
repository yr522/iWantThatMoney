import http from 'http';
import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import type { CharacterProfile, ChatMessage, DungeonZoneId, PlazaPlayerSnapshot } from '@moratorium/shared';
import {
  DAYLIGHT_BLESSING_MULT,
  DUNGEON_ZONES,
  normalizeAppearance,
  normalizeSkillLoadout,
  sanitizeCombatPower,
  sanitizeEmote,
  sanitizePlayerLevel,
  sanitizePlazaCoord,
  sanitizePlazaSnapshot,
} from '@moratorium/shared';

const PORT = Number(process.env.PORT ?? 2567);
const MAX_CLIENTS_PER_CHANNEL = 40;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

// Persistent Profile Store (JSON-backed now, 1-file swap to PostgreSQL/Drizzle later)
const savedProfiles = new Map<string, CharacterProfile>(); // keyed by recoveryCode
const settledRuns = new Set<string>(); // idempotent runId guard

function loadProfilesFromDisk() {
  try {
    if (fs.existsSync(PROFILES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(PROFILES_FILE, 'utf-8')) as Record<string, CharacterProfile>;
      for (const [code, prof] of Object.entries(raw)) {
        savedProfiles.set(code, prof);
      }
    }
  } catch {
    // ignore corrupt/empty file
  }
}

function flushProfilesToDisk() {
  try {
    const obj: Record<string, CharacterProfile> = {};
    for (const [code, prof] of savedProfiles.entries()) obj[code] = prof;
    fs.writeFileSync(PROFILES_FILE, JSON.stringify(obj, null, 2), 'utf-8');
  } catch {
    // ignore write error
  }
}

function generateRecoveryCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = (n: number) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  let code = `SOL-${seg(4)}-${seg(4)}`;
  while (savedProfiles.has(code)) code = `SOL-${seg(4)}-${seg(4)}`;
  return code;
}

loadProfilesFromDisk();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const players = new Map<string, { ws: WebSocket; snapshot: PlazaPlayerSnapshot }>();
const recentChats: ChatMessage[] = [];
let worldResidualLight = 6240;

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    online: players.size,
    maxClients: MAX_CLIENTS_PER_CHANNEL,
    savedProfiles: savedProfiles.size,
    worldResidualLight,
  });
});

// Save or update character profile on server + issue Recovery Code
app.post('/api/profile/save', (req, res) => {
  const incoming = req.body?.profile as CharacterProfile | undefined;
  if (!incoming || !incoming.id || !incoming.nickname) {
    res.status(400).json({ ok: false, error: '유효하지 않은 프로필입니다.' });
    return;
  }
  const code = incoming.recoveryCode && incoming.recoveryCode.startsWith('SOL-')
    ? incoming.recoveryCode
    : generateRecoveryCode();
  // Same loadout validation as the client (class / unlock level / slot type / duplicates), docs/13 §4.
  const stored: CharacterProfile = normalizeSkillLoadout({ ...incoming, recoveryCode: code });
  savedProfiles.set(code, stored);
  flushProfilesToDisk();
  res.json({ ok: true, recoveryCode: code, profile: stored });
});

// Restore character profile by Recovery Code (protects X in-app WKWebView users from data loss!)
app.get('/api/profile/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const prof = savedProfiles.get(code);
  if (!prof) {
    res.status(404).json({ ok: false, error: '복구 코드를 찾을 수 없습니다.' });
    return;
  }
  res.json({ ok: true, profile: prof });
});

// Idempotent Dungeon Run Settlement with zone-aware sanity clamp (v5: no daily gold cap)
app.post('/api/dungeon/settle', (req, res) => {
  const { runId, zoneId, gold, exp, residualLight, starShards, enhanceStones, elapsedSec } = req.body ?? {};
  if (!runId || typeof runId !== 'string') {
    res.status(400).json({ ok: false, error: 'runId가 필요합니다.' });
    return;
  }
  if (settledRuns.has(runId)) {
    res.json({ ok: true, duplicate: true, grantedGold: 0, grantedExp: 0 });
    return;
  }
  settledRuns.add(runId);

  // Zone-aware sanity clamp based on elapsed time (accounts for 150% Daylight Blessing + boss/mob loot drops)
  const zone = DUNGEON_ZONES[zoneId as DungeonZoneId] ?? DUNGEON_ZONES.zone1_forest;
  const rawElapsed = Number(elapsedSec);
  const safeElapsed = Number.isFinite(rawElapsed) ? rawElapsed : 15;
  const mins = Math.max(0.25, Math.min(180, safeElapsed / 60));
  // ×4 over target: an over-levelled party farming a low zone legitimately runs ~3.5× the zone target (docs/11 §15)
  const headroom = DAYLIGHT_BLESSING_MULT * 4;
  const maxSaneExp = Math.round(mins * zone.targetExpPerMin * headroom + 500);
  const maxSaneGold = Math.round(mins * (zone.targetGoldPerHour / 60) * headroom + 450);
  const rawGold = Number(gold);
  const rawExp = Number(exp);
  const rawLight = Number(residualLight);
  const rawShards = Number(starShards);
  const rawStones = Number(enhanceStones);
  const grantedGold = Math.max(0, Math.min(maxSaneGold, Math.round(Number.isFinite(rawGold) ? rawGold : 0)));
  const grantedExp = Math.max(0, Math.min(maxSaneExp, Math.round(Number.isFinite(rawExp) ? rawExp : 0)));

  res.json({
    ok: true,
    duplicate: false,
    softCapped: false,
    grantedGold,
    grantedExp,
    grantedLight: Math.max(0, Math.min(1500, Math.round(Number.isFinite(rawLight) ? rawLight : 0))),
    grantedShards: Math.max(0, Math.min(40, Math.round(Number.isFinite(rawShards) ? rawShards : 0))),
    grantedStones: Math.max(0, Math.min(60, Math.round(Number.isFinite(rawStones) ? rawStones : 0))),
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

      if (msg.type === 'join') {
        // Untrusted input: repair every field so one bad client can't break rendering for the channel
        const snapshot = sanitizePlazaSnapshot(msg.player);
        if (!snapshot) return;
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
        entry.snapshot.x = sanitizePlazaCoord(msg.x) ?? entry.snapshot.x;
        entry.snapshot.y = sanitizePlazaCoord(msg.y) ?? entry.snapshot.y;
        entry.snapshot.facing = msg.facing === -1 ? -1 : 1;
        entry.snapshot.moving = Boolean(msg.moving);
      } else if (msg.type === 'appearance' && msg.appearance) {
        entry.snapshot.appearance = normalizeAppearance(msg.appearance, entry.snapshot.classId);
        if (typeof msg.nickname === 'string' && msg.nickname.trim()) entry.snapshot.nickname = msg.nickname.trim().slice(0, 24);
        if (msg.level !== undefined) entry.snapshot.level = sanitizePlayerLevel(msg.level, entry.snapshot.level);
        if (msg.combatPower !== undefined) entry.snapshot.combatPower = sanitizeCombatPower(msg.combatPower);
        broadcast({ type: 'player_update', player: entry.snapshot }, playerId);
      } else if (msg.type === 'emote') {
        entry.snapshot.emote = sanitizeEmote(msg.emote);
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

// 10Hz position snapshot tick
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
  console.log(`[Moratorium Plaza Server] Listening on http://localhost:${PORT} (WS: /plaza, Profiles: ${savedProfiles.size})`);
});
