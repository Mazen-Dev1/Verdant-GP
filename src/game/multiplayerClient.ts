export interface PartyMemberSummary {
  id: string;
  name: string;
  jetId: string;
  isHost: boolean;
}

export interface PartyRoomState {
  code: string;
  hostId: string;
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  settings: {
    track: string;
    biome: string;
    laps: number;
  };
  raceStartAt: number | null;
  members: PartyMemberSummary[];
}

export interface RemoteTelemetryPacket {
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

export interface RemotePeerSnapshot {
  id: string;
  name: string;
  jetId: string;
  telemetry: RemoteTelemetryPacket;
}

export interface MultiplayerEvents {
  onWelcome?: (clientId: string) => void;
  onRoomState?: (room: PartyRoomState | null) => void;
  onRaceStart?: (room: PartyRoomState) => void;
  onTelemetry?: (peers: RemotePeerSnapshot[]) => void;
  onError?: (message: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}

function resolveWebSocketUrl(): string {
  const override = import.meta.env.VITE_MULTIPLAYER_WS_URL;
  if (typeof override === 'string' && override.trim().length > 0) {
    return override.trim();
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/multiplayer`;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private clientId: string | null = null;
  private room: PartyRoomState | null = null;
  private events: MultiplayerEvents;
  private pingTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private disposed = false;
  private pendingQueue: unknown[] = [];

  constructor(events: MultiplayerEvents) {
    this.events = events;
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public getRoom(): PartyRoomState | null {
    return this.room;
  }

  public connect(): void {
    if (this.disposed) return;
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const url = resolveWebSocketUrl();
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      this.events.onConnectionChange?.(true);
      if (this.pingTimer) window.clearInterval(this.pingTimer);
      this.pingTimer = window.setInterval(() => {
        this.sendRaw({ type: 'ping' });
      }, 15000);

      while (this.pendingQueue.length > 0) {
        const msg = this.pendingQueue.shift();
        this.sendRaw(msg);
      }
    };

    socket.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      if (type === 'session:welcome' && typeof msg.clientId === 'string') {
        this.clientId = msg.clientId;
        this.events.onWelcome?.(msg.clientId);
      } else if (type === 'party:joined' || type === 'party:state') {
        const room = (msg.room as PartyRoomState | undefined) ?? null;
        this.room = room;
        this.events.onRoomState?.(room);
      } else if (type === 'party:left') {
        this.room = null;
        this.events.onRoomState?.(null);
      } else if (type === 'party:race_start') {
        const room = msg.room as PartyRoomState | undefined;
        if (room) {
          this.room = room;
          this.events.onRoomState?.(room);
          this.events.onRaceStart?.(room);
        }
      } else if (type === 'room:telemetry') {
        const peers = (msg.peers as RemotePeerSnapshot[] | undefined) ?? [];
        this.events.onTelemetry?.(peers);
      } else if (type === 'party:error' && typeof msg.message === 'string') {
        this.events.onError?.(msg.message);
      }
    };

    socket.onclose = () => {
      this.events.onConnectionChange?.(false);
      if (this.pingTimer) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
      if (!this.disposed) {
        if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
      }
    };
  }

  private sendRaw(payload: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      if (this.pendingQueue.length < 16) {
        this.pendingQueue.push(payload);
      }
      this.connect();
      return;
    }
    this.ws.send(JSON.stringify(payload));
  }

  public createParty(
    name: string,
    jetId: string,
    settings: { track: string; biome: string; laps: number }
  ): void {
    this.sendRaw({ type: 'party:create', name, jetId, settings });
  }

  public joinParty(code: string, name: string, jetId: string): void {
    this.sendRaw({
      type: 'party:join',
      code: code.trim().toUpperCase(),
      name,
      jetId,
    });
  }

  public leaveParty(): void {
    this.room = null;
    this.sendRaw({ type: 'party:leave' });
    this.events.onRoomState?.(null);
  }

  public updateProfile(name: string, jetId: string): void {
    if (!this.room) return;
    this.sendRaw({ type: 'party:update_profile', name, jetId });
  }

  public updateRoomSettings(settings: {
    track: string;
    biome: string;
    laps: number;
  }): void {
    if (!this.room) return;
    this.sendRaw({ type: 'party:update_room_settings', settings });
  }

  public startPartyRace(): void {
    if (!this.room) return;
    this.sendRaw({ type: 'party:start' });
  }

  public returnToLobby(): void {
    if (!this.room) return;
    this.sendRaw({ type: 'party:return_lobby' });
  }

  public sendTelemetry(telemetry: RemoteTelemetryPacket): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.room) return;
    this.ws.send(JSON.stringify({ type: 'player:telemetry', telemetry }));
  }

  public dispose(): void {
    this.disposed = true;
    if (this.pingTimer) window.clearInterval(this.pingTimer);
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
