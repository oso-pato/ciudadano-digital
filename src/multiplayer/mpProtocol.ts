import { z } from 'zod';
import { MP_NICK_MAX, MP_NICK_MIN } from './mpTypes';

/**
 * Normaliza y valida un nick para el lobby multijugador.
 * Permite letras (con tildes/ñ), números, espacios simples, guion y guion bajo.
 */
export const NICK_PATTERN = /^[\p{L}\p{N}_-]+(?: [\p{L}\p{N}_-]+)*$/u;

export function normalizeNick(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export const MpNickSchema = z
  .string()
  .transform(normalizeNick)
  .refine((v) => v.length >= MP_NICK_MIN && v.length <= MP_NICK_MAX, {
    message: `El nick debe tener entre ${MP_NICK_MIN} y ${MP_NICK_MAX} caracteres`
  })
  .refine((v) => NICK_PATTERN.test(v), {
    message: 'Solo letras, números, espacios, guion o guion bajo'
  });

export const MpSignalKindSchema = z.enum(['here', 'danger', 'exit']);

/** Mensajes Cliente -> Servidor */
export const ClientHelloSchema = z.object({
  type: z.literal('hello'),
  nick: MpNickSchema,
  deviceId: z.string().min(8).max(64),
  sessionToken: z.string().max(256).optional(),
  roomId: z.string().min(1).max(32).optional()
});

export const ClientMoveSchema = z.object({
  type: z.literal('move'),
  x: z.number().finite(),
  y: z.number().finite(),
  vx: z.number().finite(),
  vy: z.number().finite(),
  facing: z.union([z.literal(1), z.literal(-1)]),
  roomCell: z.string().max(24),
  progressPct: z.number().min(0).max(100)
});

export const ClientSignalSchema = z.object({
  type: z.literal('signal'),
  kind: MpSignalKindSchema,
  x: z.number().finite(),
  y: z.number().finite()
});

export const ClientFinishSchema = z.object({
  type: z.literal('finish'),
  elapsedMs: z.number().int().min(0).max(3_600_000)
});

export const ClientPingSchema = z.object({
  type: z.literal('ping'),
  t: z.number().finite()
});

export const ClientMessageSchema = z.discriminatedUnion('type', [
  ClientHelloSchema,
  ClientMoveSchema,
  ClientSignalSchema,
  ClientFinishSchema,
  ClientPingSchema
]);

export type ClientMessage = z.infer<typeof ClientMessageSchema>;

/** Mensajes Servidor -> Cliente */
export const ServerPlayerSchema = z.object({
  id: z.string(),
  nick: z.string(),
  x: z.number(),
  y: z.number(),
  vx: z.number(),
  vy: z.number(),
  facing: z.union([z.literal(1), z.literal(-1)]),
  roomCell: z.string(),
  progressPct: z.number(),
  finished: z.boolean()
});

export const ServerSignalSchema = z.object({
  id: z.string(),
  playerId: z.string(),
  nick: z.string(),
  kind: MpSignalKindSchema,
  x: z.number(),
  y: z.number(),
  expiresAt: z.number()
});

export const ServerWinnerSchema = z.object({
  rank: z.number().int().min(1),
  playerId: z.string(),
  nick: z.string(),
  elapsedMs: z.number().int().min(0)
});

export const ServerWelcomeSchema = z.object({
  type: z.literal('welcome'),
  playerId: z.string(),
  nick: z.string(),
  roomId: z.string(),
  sessionToken: z.string(),
  serverNow: z.number(),
  maxPlayers: z.number().int().min(1)
});

export const ServerSnapshotSchema = z.object({
  type: z.literal('snapshot'),
  serverNow: z.number(),
  roomId: z.string(),
  totalPlayers: z.number().int().min(0),
  finishedCount: z.number().int().min(0),
  players: z.array(ServerPlayerSchema),
  signals: z.array(ServerSignalSchema),
  winners: z.array(ServerWinnerSchema)
});

export const ServerErrorSchema = z.object({
  type: z.literal('error'),
  code: z.enum([
    'INVALID_NICK',
    'NICK_TAKEN',
    'IP_RATE_LIMITED',
    'ROOM_FULL',
    'INVALID_PACKET',
    'SESSION_EXPIRED'
  ]),
  message: z.string()
});

export const ServerPongSchema = z.object({
  type: z.literal('pong'),
  t: z.number(),
  serverNow: z.number()
});

export const ServerMessageSchema = z.discriminatedUnion('type', [
  ServerWelcomeSchema,
  ServerSnapshotSchema,
  ServerErrorSchema,
  ServerPongSchema
]);

export type ServerMessage = z.infer<typeof ServerMessageSchema>;

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const res = ClientMessageSchema.safeParse(JSON.parse(raw));
    return res.success ? res.data : null;
  } catch {
    return null;
  }
}

export function parseServerMessage(raw: string): ServerMessage | null {
  try {
    const res = ServerMessageSchema.safeParse(JSON.parse(raw));
    return res.success ? res.data : null;
  } catch {
    return null;
  }
}
