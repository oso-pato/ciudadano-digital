import { z } from 'zod';
import { ACTOR_LIMITS } from './actors';
import { DEFAULT_WORLD_WIDTH, MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from './mapWorld';
import { presentationSchema } from './presentation';
import { rulesSchema } from './rules';

// Los cuatro escenarios horizontales comparten el mismo espacio de juego.
const x = z.int().min(0).max(MAX_WORLD_WIDTH);
const y = z.int().min(0).max(540);
const point = { x, y };
const floor = { x, floorY: y };
const size = { width: x.min(1), height: y.min(1) };
const label = z.string().max(100).optional();
const labelOffsetY = z.int().min(-540).max(540).optional();
const time = z.int().positive().max(600000);
const cycle = { offsetMs: z.int().min(0).max(600000).optional(), damage: z.int().min(1).max(100).optional(), label };
const list = <T extends z.ZodType>(item: T) => z.array(item).max(500);
const actor = (key: keyof typeof ACTOR_LIMITS) =>
  z.int().min(ACTOR_LIMITS[key].min).max(ACTOR_LIMITS[key].max).optional();

const rawMapSchema = z.strictObject({
  worldWidth: z.int().min(MIN_WORLD_WIDTH).max(MAX_WORLD_WIDTH).default(DEFAULT_WORLD_WIDTH),
  actors: z.strictObject({
    gravity: actor('gravity'), moveSpeed: actor('moveSpeed'), jumpSpeed: actor('jumpSpeed'),
    dashSpeed: actor('dashSpeed'), dashMs: actor('dashMs'), maxHp: actor('maxHp'),
    patrolSpeed: actor('patrolSpeed'), attackMs: actor('attackMs')
  }).optional(),
  rules: rulesSchema.optional(),
  presentation: presentationSchema.optional(),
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

function outside(width: number, value: number | undefined): boolean {
  return value !== undefined && value > width;
}

export const mapSchema = rawMapSchema.superRefine((map, ctx) => {
  const width = map.worldWidth;
  const check = (path: (string | number)[], value: number | undefined) => {
    if (outside(width, value)) {
      ctx.addIssue({ code: 'custom', path, message: 'Fuera del ancho del nivel.' });
    }
  };
  check(['spawnX'], map.spawnX);
  map.platforms.forEach((item, index) => check(['platforms', index, 'x'], item.x));
  map.tokens.forEach((item, index) => check(['tokens', index, 'x'], item.x));
  map.hazards.forEach((item, index) => check(['hazards', index, 'x'], item.x));
  map.minions.forEach((item, index) => {
    check(['minions', index, 'x'], item.x);
    check(['minions', index, 'patrolMinX'], item.patrolMinX);
    check(['minions', index, 'patrolMaxX'], item.patrolMaxX);
  });
  map.stampPresses?.forEach((item, index) => check(['stampPresses', index, 'x'], item.x));
  map.boostPads?.forEach((item, index) => check(['boostPads', index, 'x'], item.x));
  map.trafficLights?.forEach((item, index) => check(['trafficLights', index, 'x'], item.x));
  map.conveyors?.forEach((item, index) => check(['conveyors', index, 'x'], item.x));
});

export type LevelMap = z.infer<typeof mapSchema>;
export const mapIds = ['impuestos', 'derechos_reales', 'transito', 'aduana'] as const;
export type MapId = typeof mapIds[number];
