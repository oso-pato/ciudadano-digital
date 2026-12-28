import { mapSchema, type LevelMap, type MapId } from '../src/data/levelDefs/mapSchema';
import { arenaCutX, extendMap, parseExtendPx } from './extend';
import {
  DEFAULT_DIFFICULTY, DEFAULT_SEED, FLOOR, HAZARD, MAX_DIFFICULTY, MAX_SEED, MIN_DIFFICULTY, MIN_SEED,
  MINION, gapFor, parseGenerateParams, pick, rng
} from './generate';
import { mapWidth } from './model';
import { canReach, coversX, surfaceLeft, surfaceRight, type Surface } from './physics';
import type { ActorMap } from '../src/data/levelDefs/actors';
import { riseFor } from './generate';
import { checkRoute } from './routeCheck';

export const DEFAULT_STRETCH_DIFFICULTY = DEFAULT_DIFFICULTY;
export const DEFAULT_STRETCH_SEED = DEFAULT_SEED;
export type StretchParams = { extraPx: number; difficulty: number; seed: number };

export function parseStretchParams(map: LevelMap, raw: StretchParams): StretchParams | string {
  const extraPx = parseExtendPx(raw.extraPx, map);
  if (typeof extraPx !== 'number') return extraPx;
  const parsed = parseGenerateParams({
    length: mapWidth(map) + extraPx, difficulty: raw.difficulty, seed: raw.seed
  });
  if (typeof parsed === 'string') return parsed;
  return { extraPx, difficulty: parsed.difficulty, seed: parsed.seed };
}

function solids(map: LevelMap): Surface[] {
  return map.platforms.filter((platform) => !platform.temporary);
}

function lastFloorBefore(map: LevelMap, cutX: number): Surface | undefined {
  return solids(map)
    .filter((platform) => platform.y >= 500 && platform.x < cutX)
    .sort((a, b) => surfaceRight(b) - surfaceRight(a))[0];
}

function arenaFloor(map: LevelMap, cutX: number): Surface | undefined {
  return solids(map).find((platform) =>
    platform.y >= 500 && coversX(platform, cutX, 4) && surfaceRight(platform) >= cutX + 80);
}

function fillGap(
  left: Surface, right: Surface, difficulty: number, rand: () => number, cutX: number, actors?: ActorMap
): LevelMap['platforms'] {
  const added: LevelMap['platforms'] = [];
  for (let guard = 0; guard < 24; guard++) {
    const last = added.at(-1) ?? left;
    if (canReach(last, right, true, actors)) return added;
    const lastRight = added.length ? surfaceRight(last) : Math.max(surfaceRight(left), cutX);
    const target = surfaceLeft(right);
    let gap = Math.min(gapFor(difficulty, rand, actors), Math.max(20, target - lastRight - 96));
    let leftEdge = lastRight + gap;
    let room = target - 28 - leftEdge;
    if (room < 72) {
      gap = 20;
      leftEdge = lastRight + gap;
      room = target - 28 - leftEdge;
    }
    if (room < 72) break;
    const width = Math.round(Math.min(pick(rand, 160, 300), room));
    added.push({ x: Math.round(leftEdge + width / 2), ...FLOOR, width });
  }
  return added;
}

function decorateStretch(
  id: MapId, floors: LevelMap['platforms'], cutX: number, newCut: number, difficulty: number, rand: () => number, actors?: ActorMap
): Pick<LevelMap, 'platforms' | 'tokens' | 'hazards' | 'minions' | 'stampPresses' | 'boostPads' | 'trafficLights' | 'conveyors'> {
  const run = floors.filter((floor) => floor.x >= cutX && floor.width >= 160 && surfaceRight(floor) < newCut - 64);
  const platforms: LevelMap['platforms'] = [];
  const tokens: LevelMap['tokens'] = [];
  const hazards: LevelMap['hazards'] = [];
  const minions: LevelMap['minions'] = [];
  run.forEach((floor) => {
    const rise = riseFor(rand, actors);
    if (rise !== undefined) {
      const y = Math.round(FLOOR.y - FLOOR.height / 2 - rise);
      platforms.push({ x: floor.x, y, width: 150, height: 22 });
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
  const first = run[0];
  return {
    platforms, tokens, hazards, minions,
    stampPresses: id === 'derechos_reales' && first
      ? [{ x: first.x, floorY: 496, periodMs: 2400, telegraphMs: 620, slamMs: 220, plateWidth: 96, travel: 130, label: 'SELLO DENEGADO' }]
      : undefined,
    boostPads: id === 'impuestos' && first
      ? [{ x: Math.max(cutX, first.x - 40), floorY: 492, width: 52, launchVelocityY: -900, cooldownMs: 700, label: 'TRÁMITE EXPRESS' }]
      : undefined,
    trafficLights: id === 'transito' && first
      ? [{ x: first.x, floorY: 492, greenMs: 2400, yellowMs: 800, redMs: 1400, width: 220, label: 'PASO PEATONAL' }]
      : undefined,
    conveyors: id === 'aduana' && first
      ? [{ x: first.x, floorY: 492, width: 170, height: 14, speed: 95, label: 'CINTA ADUANERA ▸' }]
      : undefined
  };
}

function linked(left: Surface, added: LevelMap['platforms'], right: Surface, actors?: ActorMap): boolean {
  let current: Surface = left;
  for (const floor of added) {
    if (!canReach(current, floor, true, actors)) return false;
    current = floor;
  }
  return canReach(current, right, true, actors);
}

export function generateStretch(id: MapId, map: LevelMap, raw: StretchParams): LevelMap {
  const parsed = parseStretchParams(map, raw);
  if (typeof parsed === 'string') throw new Error(parsed);
  const cutX = arenaCutX(id, map);
  const extended = extendMap(map, parsed.extraPx, cutX);
  const newCut = cutX + parsed.extraPx;
  const left = lastFloorBefore(extended, cutX);
  const right = arenaFloor(extended, newCut);
  if (!left || !right) throw new Error('No se pudieron enlazar los extremos del tramo.');
  const rand = rng(parsed.seed + parsed.difficulty * 10007 + parsed.extraPx);
  const added = fillGap(left, right, parsed.difficulty, rand, cutX, map.actors);
  if (!linked(left, added, right, map.actors)) throw new Error('El tramo generado no enlaza ambos extremos.');
  const dressed = decorateStretch(id, added, cutX, newCut, parsed.difficulty, rand, map.actors);
  const next = mapSchema.parse({
    ...extended,
    platforms: [...extended.platforms, ...added, ...dressed.platforms],
    tokens: [...extended.tokens, ...dressed.tokens],
    hazards: [...extended.hazards, ...dressed.hazards],
    minions: [...extended.minions, ...dressed.minions],
    stampPresses: dressed.stampPresses
      ? [...(extended.stampPresses ?? []), ...dressed.stampPresses] : extended.stampPresses,
    boostPads: dressed.boostPads
      ? [...(extended.boostPads ?? []), ...dressed.boostPads] : extended.boostPads,
    trafficLights: dressed.trafficLights
      ? [...(extended.trafficLights ?? []), ...dressed.trafficLights] : extended.trafficLights,
    conveyors: dressed.conveyors
      ? [...(extended.conveyors ?? []), ...dressed.conveyors] : extended.conveyors
  });
  const report = checkRoute(id, next);
  if (!report.ok) throw new Error(report.reason);
  return next;
}

export { MAX_DIFFICULTY, MAX_SEED, MIN_DIFFICULTY, MIN_SEED };
