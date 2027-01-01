/**
 * Contratos base del modo multijugador (Laberinto de Impuestos).
 * Diseñado para salas de hasta 100 jugadores con tick de 10 Hz y AOI espacial.
 */

export const MP_MAX_ROOM_PLAYERS = 100;
export const MP_TICK_MS = 100; // 10 Hz de red; Phaser interpola a 60 FPS
export const MP_AOI_RADIUS_PX = 960;
export const MP_AOI_MAX_NEIGHBORS = 32;
export const MP_MAX_CONNECTIONS_PER_IP = 5;
export const MP_NICK_MIN = 3;
export const MP_NICK_MAX = 16;
export const MP_DEFAULT_WS_URL = 'ws://127.0.0.1:4180';

export type MpSignalKind = 'here' | 'danger' | 'exit';

export type MpErrorCode =
  | 'INVALID_NICK'
  | 'NICK_TAKEN'
  | 'IP_RATE_LIMITED'
  | 'ROOM_FULL'
  | 'INVALID_PACKET'
  | 'SESSION_EXPIRED';

export interface MpRoomSummary {
  roomId: string;
  label: string;
  players: number;
  maxPlayers: number;
  finishedCount: number;
}

export interface MpPlayerState {
  id: string;
  nick: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  roomCell: string;
  progressPct: number;
  finished: boolean;
}

export interface MpSignalEvent {
  id: string;
  playerId: string;
  nick: string;
  kind: MpSignalKind;
  x: number;
  y: number;
  expiresAt: number;
}

export interface MpWinnerEntry {
  rank: number;
  playerId: string;
  nick: string;
  elapsedMs: number;
}

export interface MpSessionInfo {
  playerId: string;
  nick: string;
  roomId: string;
  sessionToken: string;
  serverNow: number;
}

export type MpConnectionStatus = 'offline' | 'connecting' | 'connected' | 'error';

export interface MpTransport {
  readonly status: MpConnectionStatus;
  connect(url: string): void;
  disconnect(): void;
  send(message: unknown): void;
}
