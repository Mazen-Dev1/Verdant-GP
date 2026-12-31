import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_ROOM_PLAYERS = 8;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface PlayerTelemetry {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  bank: number;
  speed: number;
  isBoosting: boolean;
  boostCooldown: number;
  lap: number;
  nextRingIndex: number;
  totalProgress: number;
  finished: boolean;
  finishTimeMs: number | null;
  crashed: boolean;
}

interface RoomMember {
  id: string;
  name: string;
  jetId: string;
  isHost: boolean;
  telemetry: PlayerTelemetry | null;
  ws: WebSocket;
}

interface RoomSettings {
  track: string;
  biome: string;
  laps: number;
}

interface PartyRoom {
  code: string;
  hostId: string;
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  settings: RoomSettings;
  members: Map<string, RoomMember>;
  createdAt: number;
  raceStartAt: number | null;
}

interface ClientMeta {
  id: string;
  roomCode: string | null;
}

const rooms = new Map<string, PartyRoom>();
const clientMeta = new WeakMap<WebSocket, ClientMeta>();

interface LeaderboardRecord {
  id: string;
  name: string;
  jetId: string;
  wins: number;
  coins: number;
  playTimeSec: number;
  dailyStreak: number;
  jetsOwned: number;
  adsWatched: number;
  missionsDone: number;
  updatedAt: number;
}

const LEADERBOARD_FILE = path.resolve(__dirname, 'data', 'leaderboard.json');
const MAX_LEADERBOARD_RECORDS = 100;
const leaderboardMap = new Map<string, LeaderboardRecord>();

function loadLeaderboardDisk(): void {
  try {
    if (!fs.existsSync(LEADERBOARD_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf-8')) as unknown;
    if (!Array.isArray(raw)) return;
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      const id = sanitizeLeaderboardId(r.id);
      if (!id) continue;
      leaderboardMap.set(id, sanitizeLeaderboardRecord(id, r));
    }
  } catch {
    // ignore read errors; run with in-memory leaderboard
  }
}

function saveLeaderboardDisk(): void {
  try {
    const dir = path.dirname(LEADERBOARD_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      LEADERBOARD_FILE,
      JSON.stringify(Array.from(leaderboardMap.values())),
      'utf-8'
    );
  } catch {
    // ignore write errors in read-only runtimes
  }
}

function sanitizeLeaderboardId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

function clampNonNegInt(raw: unknown, max: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(max, Math.floor(raw)));
}

function sanitizeLeaderboardRecord(
  id: string,
  r: Record<string, unknown>
): LeaderboardRecord {
  return {
    id,
    name: sanitizeName(r.name),
    jetId: sanitizeJetId(r.jetId),
    wins: clampNonNegInt(r.wins, 1000000),
    coins: clampNonNegInt(r.coins, 50000000),
    playTimeSec: clampNonNegInt(r.playTimeSec, 36000000),
    dailyStreak: clampNonNegInt(r.dailyStreak, 36500),
    jetsOwned: clampNonNegInt(r.jetsOwned, 500),
    adsWatched: clampNonNegInt(r.adsWatched, 1000000),
    missionsDone: clampNonNegInt(r.missionsDone, 200),
    updatedAt: Date.now(),
  };
}

loadLeaderboardDisk();

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'PILOT';
  const cleaned = raw.replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().slice(0, 14);
  return cleaned || 'PILOT';
}

function sanitizeJetId(raw: unknown): string {
  if (typeof raw === 'string' && /^f([1-9]|[1-9]\d|[1-4]\d\d|500)$/.test(raw.trim())) {
    return raw.trim();
  }
  return 'f1';
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 24; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-6);
}

function generateClientId(): string {
  return `p_${Math.random().toString(36).slice(2, 10)}`;
}

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializeRoom(room: PartyRoom) {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    settings: room.settings,
    raceStartAt: room.raceStartAt,
    members: Array.from(room.members.values()).map((m) => ({
      id: m.id,
      name: m.name,
      jetId: m.jetId,
      isHost: m.isHost,
    })),
  };
}

function broadcastRoomState(room: PartyRoom): void {
  const snapshot = {
    type: 'party:state',
    room: serializeRoom(room),
  };
  for (const m of room.members.values()) {
    sendJson(m.ws, snapshot);
  }
}

function leaveCurrentRoom(ws: WebSocket): void {
  const meta = clientMeta.get(ws);
  if (!meta || !meta.roomCode) return;

  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  room.members.delete(meta.id);
  if (room.members.size === 0) {
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.id) {
    const nextHost = room.members.values().next().value;
    if (nextHost) {
      room.hostId = nextHost.id;
      nextHost.isHost = true;
    }
  }
  broadcastRoomState(room);
}

function sanitizeTelemetry(raw: unknown): PlayerTelemetry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, fallback = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return {
    x: num(r.x),
    y: num(r.y, 12),
    z: num(r.z),
    heading: num(r.heading),
    pitch: num(r.pitch),
    bank: num(r.bank),
    speed: num(r.speed),
    isBoosting: Boolean(r.isBoosting),
    boostCooldown: Math.max(0, num(r.boostCooldown)),
    lap: Math.max(1, Math.floor(num(r.lap, 1))),
    nextRingIndex: Math.max(0, Math.floor(num(r.nextRingIndex, 1))),
    totalProgress: num(r.totalProgress),
    finished: Boolean(r.finished),
    finishTimeMs:
      typeof r.finishTimeMs === 'number' && Number.isFinite(r.finishTimeMs)
        ? r.finishTimeMs
        : null,
    crashed: Boolean(r.crashed),
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/leaderboard', (req, res) => {
    const allowedCategories = new Set([
      'wins',
      'coins',
      'playTimeSec',
      'dailyStreak',
      'jetsOwned',
      'adsWatched',
      'missionsDone',
    ]);
    const catParam = typeof req.query.category === 'string' ? req.query.category : 'wins';
    const category = allowedCategories.has(catParam)
      ? (catParam as keyof Pick<
          LeaderboardRecord,
          'wins' | 'coins' | 'playTimeSec' | 'dailyStreak' | 'jetsOwned' | 'adsWatched' | 'missionsDone'
        >)
      : 'wins';

    const entries = Array.from(leaderboardMap.values())
      .sort((a, b) => b[category] - a[category] || b.updatedAt - a.updatedAt)
      .slice(0, 50);

    res.json({ category, entries, total: leaderboardMap.size });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid payload' });
      return;
    }
    const id = sanitizeLeaderboardId(body.id);
    if (!id || id.length < 6) {
      res.status(400).json({ error: 'Invalid player id' });
      return;
    }
    const clean = sanitizeLeaderboardRecord(id, body);
    const prev = leaderboardMap.get(id);
    // Keep monotonic bests per player so casual syncs don't wipe progress on bad tabs
    const merged: LeaderboardRecord = prev
      ? {
          ...clean,
          wins: Math.max(prev.wins, clean.wins),
          coins: Math.max(prev.coins, clean.coins),
          playTimeSec: Math.max(prev.playTimeSec, clean.playTimeSec),
          dailyStreak: Math.max(prev.dailyStreak, clean.dailyStreak),
          jetsOwned: Math.max(prev.jetsOwned, clean.jetsOwned),
          adsWatched: Math.max(prev.adsWatched, clean.adsWatched),
          missionsDone: Math.max(prev.missionsDone, clean.missionsDone),
        }
      : clean;

    leaderboardMap.set(id, merged);

    // Keep store bounded to top active entries
    if (leaderboardMap.size > MAX_LEADERBOARD_RECORDS) {
      const sorted = Array.from(leaderboardMap.values()).sort(
        (a, b) => b.wins - a.wins || b.coins - a.coins || b.updatedAt - a.updatedAt
      );
      leaderboardMap.clear();
      for (const item of sorted.slice(0, MAX_LEADERBOARD_RECORDS)) {
        leaderboardMap.set(item.id, item);
      }
    }

    saveLeaderboardDisk();
    res.json({ ok: true, entry: merged });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/multiplayer' });

  wss.on('connection', (ws) => {
    const clientId = generateClientId();
    clientMeta.set(ws, { id: clientId, roomCode: null });
    sendJson(ws, { type: 'session:welcome', clientId });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const meta = clientMeta.get(ws);
      if (!meta) return;
      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'party:create') {
        leaveCurrentRoom(ws);
        const code = generateRoomCode();
        const settingsRaw = (msg.settings as Record<string, unknown> | undefined) || {};
        const room: PartyRoom = {
          code,
          hostId: meta.id,
          phase: 'lobby',
          settings: {
            track: typeof settingsRaw.track === 'string' ? settingsRaw.track : 'garden_loop',
            biome: typeof settingsRaw.biome === 'string' ? settingsRaw.biome : 'morning_meadow',
            laps:
              typeof settingsRaw.laps === 'number'
                ? Math.max(1, Math.min(5, Math.floor(settingsRaw.laps)))
                : 2,
          },
          members: new Map(),
          createdAt: Date.now(),
          raceStartAt: null,
        };
        room.members.set(meta.id, {
          id: meta.id,
          name: sanitizeName(msg.name),
          jetId: sanitizeJetId(msg.jetId),
          isHost: true,
          telemetry: null,
          ws,
        });
        rooms.set(code, room);
        meta.roomCode = code;
        sendJson(ws, { type: 'party:joined', room: serializeRoom(room) });
        broadcastRoomState(room);
        return;
      }

      if (type === 'party:join') {
        const requestedCode =
          typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
        const room = rooms.get(requestedCode);
        if (!room) {
          sendJson(ws, {
            type: 'party:error',
            message: 'Party code not found. Check the 6-character code.',
          });
          return;
        }
        if (!room.members.has(meta.id) && room.members.size >= MAX_ROOM_PLAYERS) {
          sendJson(ws, {
            type: 'party:error',
            message: 'This party is full (max 8 pilots).',
          });
          return;
        }

        if (meta.roomCode && meta.roomCode !== requestedCode) {
          leaveCurrentRoom(ws);
        }

        meta.roomCode = requestedCode;
        const existing = room.members.get(meta.id);
        if (existing) {
          existing.name = sanitizeName(msg.name);
          existing.jetId = sanitizeJetId(msg.jetId);
          existing.ws = ws;
        } else {
          room.members.set(meta.id, {
            id: meta.id,
            name: sanitizeName(msg.name),
            jetId: sanitizeJetId(msg.jetId),
            isHost: room.hostId === meta.id,
            telemetry: null,
            ws,
          });
        }

        sendJson(ws, { type: 'party:joined', room: serializeRoom(room) });
        broadcastRoomState(room);
        return;
      }

      if (type === 'party:leave') {
        leaveCurrentRoom(ws);
        sendJson(ws, { type: 'party:left' });
        return;
      }

      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const member = room.members.get(meta.id);
      if (!member) return;

      if (type === 'party:update_profile') {
        member.name = sanitizeName(msg.name);
        member.jetId = sanitizeJetId(msg.jetId);
        broadcastRoomState(room);
        return;
      }

      if (type === 'party:update_room_settings' && room.hostId === meta.id) {
        const s = (msg.settings as Record<string, unknown> | undefined) || {};
        room.settings = {
          track: typeof s.track === 'string' ? s.track : room.settings.track,
          biome: typeof s.biome === 'string' ? s.biome : room.settings.biome,
          laps:
            typeof s.laps === 'number'
              ? Math.max(1, Math.min(5, Math.floor(s.laps)))
              : room.settings.laps,
        };
        broadcastRoomState(room);
        return;
      }

      if (type === 'party:start' && room.hostId === meta.id) {
        room.phase = 'countdown';
        room.raceStartAt = Date.now() + 2600;
        for (const m of room.members.values()) {
          m.telemetry = null;
        }
        const payload = {
          type: 'party:race_start',
          room: serializeRoom(room),
        };
        for (const m of room.members.values()) {
          sendJson(m.ws, payload);
        }
        return;
      }

      if (type === 'party:return_lobby' && room.hostId === meta.id) {
        room.phase = 'lobby';
        room.raceStartAt = null;
        for (const m of room.members.values()) {
          m.telemetry = null;
        }
        broadcastRoomState(room);
        return;
      }

      if (type === 'player:telemetry') {
        const clean = sanitizeTelemetry(msg.telemetry);
        if (!clean) return;
        member.telemetry = clean;
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom(ws);
    });
  });

  // Authoritative 20Hz telemetry relay for active multiplayer rooms
  setInterval(() => {
    for (const room of rooms.values()) {
      if (room.members.size <= 1) continue;
      const peers: Array<{
        id: string;
        name: string;
        jetId: string;
        telemetry: PlayerTelemetry;
      }> = [];

      for (const m of room.members.values()) {
        if (m.telemetry) {
          peers.push({
            id: m.id,
            name: m.name,
            jetId: m.jetId,
            telemetry: m.telemetry,
          });
        }
      }
      if (peers.length === 0) continue;
      const packet = JSON.stringify({ type: 'room:telemetry', peers });
      for (const m of room.members.values()) {
        if (m.ws.readyState === WebSocket.OPEN) {
          m.ws.send(packet);
        }
      }
    }
  }, 50);

  // Mount Vite middleware in dev or serve compiled dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant GP HTTP + WebSocket server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
