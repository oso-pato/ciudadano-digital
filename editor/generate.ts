import { mapSchema, type LevelMap, type MapId } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH, MAX_WORLD_WIDTH, MIN_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import { resolveRules, shiftRuleCoords } from '../src/data/levelDefs/rules';
import { arenaCutX } from './extend';
import { mapWidth } from './model';
import { resolveActors, type ActorMap } from '../src/data/levelDefs/actors';
import { jumpHeight, jumpRange } from './physics';
import { checkRoute } from './routeCheck';

export const DEFAULT_GENERATE_LENGTH = DEFAULT_WORLD_WIDTH;
export const DEFAULT_DIFFICULTY = 2;
export const DEFAULT_SEED = 1;
export const MIN_DIFFICULTY = 1;
export const MAX_DIFFICULTY = 3;
export const MIN_SEED = 0;
export const MAX_SEED = 999999;

export type GenerateParams = { length: number; difficulty: number; seed: number };

export const FLOOR = { y: 516, height: 48 };
export const HAZARD: Record<MapId, LevelMap['hazards'][number]['kind']> = {
  impuestos: 'slow_queue', derechos_reales: 'ink_puddle', transito: 'slow_queue', aduana: 'fine_spikes'
};
export const MINION: Record<MapId, LevelMap['minions'][number]['kind']> = {
  impuestos: 'inspector_maltratador', derechos_reales: 'archivador_hostil',
  transito: 'inspector_maltratador', aduana: 'archivador_hostil'
};

export function parseGenerateParams(params: GenerateParams): GenerateParams | string {
  const { length, difficulty, seed } = params;
  if (!Number.isInteger(length) || length < MIN_WORLD_WIDTH || length > MAX_WORLD_WIDTH) {
    return `La longitud debe ser un entero entre ${MIN_WORLD_WIDTH} y ${MAX_WORLD_WIDTH} px.`;
  }
  if (!Number.isInteger(difficulty) || difficulty < MIN_DIFFICULTY || difficulty > MAX_DIFFICULTY) {
    return `La dificultad debe ser un entero entre ${MIN_DIFFICULTY} y ${MAX_DIFFICULTY}.`;
  }
  if (!Number.isInteger(seed) || seed < MIN_SEED || seed > MAX_SEED) {
    return `La semilla debe ser un entero entre ${MIN_SEED} y ${MAX_SEED}.`;
  }
  return { length, difficulty, seed };
}

export function rng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

export function gapFor(difficulty: number, rand: () => number, actors?: ActorMap): number {
  const max = Math.min(200, Math.floor(jumpRange(resolveActors(actors)) * 0.7));
  if (difficulty === 1) return pick(rand, 36, Math.min(72, max));
  if (difficulty === 2) return pick(rand, Math.min(64, max), Math.min(120, max));
  return pick(rand, Math.min(96, max), max);
}

export function riseFor(rand: () => number, actors?: ActorMap): number | undefined {
  const maxRise = Math.floor(jumpHeight(resolveActors(actors)) - 12);
  if (maxRise < 40) return undefined;
  return pick(rand, Math.min(88, maxRise), maxRise);
}

function shiftArena(template: LevelMap, id: MapId, length: number): LevelMap['platforms'] {
  const cut = arenaCutX(id, template);
  const dx = length - mapWidth(template);
  return template.platforms
    .filter((platform) => platform.x >= cut)
    .map((platform) => ({ ...platform, x: platform.x + dx }));
}

function floorRun(length: number, cutX: number, difficulty: number, rand: () => number, actors?: ActorMap): LevelMap['platforms'] {
  const platforms: LevelMap['platforms'] = [{ x: 450, ...FLOOR, width: 900 }];
  let cursor = 900;
  while (cursor < cutX - 120) {
    const gap = gapFor(difficulty, rand, actors);
    const width = pick(rand, 240, 400);
    const left = cursor + gap;
    if (left + width > cutX - 80) break;
    platforms.push({ x: Math.round(left + width / 2), ...FLOOR, width });
    cursor = left + width;
  }
  const boss = { arenaRightX: length - 20 };
  const left = Math.min(cursor, cutX - 80);
  const right = Math.max(boss.arenaRightX, cutX + 200);
  platforms.push({
    x: Math.round((left + right) / 2), ...FLOOR, width: Math.max(160, Math.round(right - left))
  });
  return platforms;
}

function decorate(
  id: MapId, platforms: LevelMap['platforms'], cutX: number, difficulty: number, rand: () => number, actors?: ActorMap
): Pick<LevelMap, 'tokens' | 'hazards' | 'minions' | 'stampPresses' | 'boostPads' | 'trafficLights' | 'conveyors'> {
  const run = platforms.filter((platform) => platform.x < cutX - 40 && platform.width >= 180 && platform.y >= 500);
  const tokens: LevelMap['tokens'] = [];
  const hazards: LevelMap['hazards'] = [];
  const minions: LevelMap['minions'] = [];
  const extras: LevelMap['platforms'] = [];
  run.forEach((floor, index) => {
    if (index === 0) return;
    const rise = riseFor(rand, actors);
    if (rise !== undefined) {
      const y = Math.round(FLOOR.y - FLOOR.height / 2 - rise);
      extras.push({ x: floor.x, y, width: 150, height: 22 });
      tokens.push({ x: floor.x, y: y - 42, bonusMs: 500 });
    }
    if (rand() < 0.35 + difficulty * 0.15) {
      hazards.push({
        x: floor.x, y: HAZARD[id] === 'fine_spikes' ? 484 : 486,
        width: HAZARD[id] === 'fine_spikes' ? 64 : 140, height: HAZARD[id] === 'fine_spikes' ? 18 : 14,
        kind: HAZARD[id]
      });
    }
    if (rand() < 0.4 + difficulty * 0.12) {
      const patrol = Math.min(70, Math.floor(floor.width / 2) - 16);
      minions.push({
        x: floor.x, y: 450, kind: MINION[id],
        patrolMinX: floor.x - patrol, patrolMaxX: floor.x + patrol
      });
    }
  });
  platforms.push(...extras);
  const first = run[1] ?? run[0];
  const stampPresses = id === 'derechos_reales' && first
    ? [{ x: first.x, floorY: 496, periodMs: 2400, telegraphMs: 620, slamMs: 220, plateWidth: 96, travel: 130, label: 'SELLO DENEGADO' }]
    : undefined;
  const boostPads = id === 'impuestos' && first
    ? [{ x: first.x - 40, floorY: 492, width: 52, launchVelocityY: -900, cooldownMs: 700, label: 'TRÁMITE EXPRESS' }]
    : undefined;
  const trafficLights = id === 'transito' && first
    ? [{ x: first.x, floorY: 492, greenMs: 2400, yellowMs: 800, redMs: 1400, width: 220, label: 'PASO PEATONAL' }]
    : undefined;
  const conveyors = id === 'aduana' && first
    ? [{ x: first.x, floorY: 492, width: 170, height: 14, speed: 95, label: 'CINTA ADUANERA ▸' }]
    : undefined;
  return { tokens, hazards, minions, stampPresses, boostPads, trafficLights, conveyors };
}

export function generateMap(id: MapId, template: LevelMap, raw: GenerateParams): LevelMap {
  const parsed = parseGenerateParams(raw);
  if (typeof parsed === 'string') throw new Error(parsed);
  const rand = rng(parsed.seed + parsed.difficulty * 10007 + parsed.length);
  const dx = parsed.length - mapWidth(template);
  const rules = shiftRuleCoords(template.rules, arenaCutX(id, template), dx);
  const boss = resolveRules(id, { ...template, worldWidth: parsed.length, rules });
  const platforms = [...floorRun(parsed.length, boss.arenaLeftX, parsed.difficulty, rand, template.actors), ...shiftArena(template, id, parsed.length)];
  const dressed = decorate(id, platforms, boss.arenaLeftX, parsed.difficulty, rand, template.actors);
  const map = mapSchema.parse({
    worldWidth: parsed.length,
    spawnX: template.spawnX,
    spawnY: template.spawnY,
    platforms,
    actors: template.actors,
    presentation: template.presentation,
    ...(rules ? { rules } : {}),
    ...dressed
  });
  const report = checkRoute(id, map);
  if (!report.ok) throw new Error(report.reason);
  return map;
}
