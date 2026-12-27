import { z } from 'zod';

// Los cuatro escenarios horizontales comparten el mismo espacio de juego.
const x = z.int().min(0).max(2800);
const y = z.int().min(0).max(540);
const point = { x, y };
const floor = { x, floorY: y };
const size = { width: x.min(1), height: y.min(1) };
const label = z.string().max(100).optional();
const labelOffsetY = z.int().min(-540).max(540).optional();
const time = z.int().positive().max(600000);
const cycle = { offsetMs: z.int().min(0).max(600000).optional(), damage: z.int().min(1).max(100).optional(), label };
const list = <T extends z.ZodType>(item: T) => z.array(item).max(500);

export const mapSchema = z.strictObject({
  spawnX: x, spawnY: y,
  platforms: list(z.strictObject({
    ...point, ...size, label, labelOffsetY, temporary: z.boolean().optional(),
    tint: z.int().min(0).max(0xffffff).optional()
  })).min(1),
  tokens: list(z.strictObject({
    ...point, label, hudLabel: label, golden: z.boolean().optional(), bonusMs: time.optional()
  })),
  hazards: list(z.strictObject({
    ...point, ...size, label, labelOffsetY, labelOffsetX: labelOffsetY,
    kind: z.enum(['slow_queue', 'fine_spikes', 'ink_puddle'])
  })),
  minions: list(z.strictObject({
    ...point, kind: z.enum(['inspector_maltratador', 'archivador_hostil', 'cajero_impaciente', 'tramoyista_escudo']),
    patrolMinX: x, patrolMaxX: x
  }).refine(m => m.patrolMinX < m.patrolMaxX && m.x >= m.patrolMinX && m.x <= m.patrolMaxX,
    'La patrulla debe incluir al funcionario y tener longitud positiva.')),
  stampPresses: list(z.strictObject({
    ...floor, ...cycle, periodMs: time, telegraphMs: time, slamMs: time,
    plateWidth: size.width.optional(), travel: size.height.optional()
  }).refine(p => p.periodMs > p.telegraphMs + p.slamMs, 'El ciclo debe superar el aviso más el golpe.')).optional(),
  boostPads: list(z.strictObject({
    ...floor, label, labelOffsetY, width: size.width.optional(), height: size.height.optional(),
    launchVelocityY: z.int().negative().min(-5000), cooldownMs: time.optional()
  })).optional(),
  trafficLights: list(z.strictObject({
    ...floor, ...cycle, greenMs: time, yellowMs: time, redMs: time,
    width: size.width.optional(), violationCooldownMs: time.optional()
  })).optional(),
  conveyors: list(z.strictObject({
    ...floor, label, width: size.width, height: size.height.optional(), speed: z.int().min(-5000).max(5000)
  })).optional()
});

export type LevelMap = z.infer<typeof mapSchema>;
export const mapIds = ['impuestos', 'derechos_reales', 'transito', 'aduana'] as const;
export type MapId = typeof mapIds[number];
