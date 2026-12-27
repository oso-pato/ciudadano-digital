import { LEVELS } from '../src/data/levels';
import { MAX_WORLD_WIDTH, restoreBoss, shiftBoss } from '../src/data/levelDefs/mapWorld';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import { mapWidth } from './model';

export const DEFAULT_EXTEND_PX = 400;
export const MIN_EXTEND_PX = 16;

type MapItem = LevelMap['platforms'][number] | LevelMap['tokens'][number] | LevelMap['hazards'][number]
  | LevelMap['minions'][number] | NonNullable<LevelMap['stampPresses']>[number]
  | NonNullable<LevelMap['boostPads']>[number] | NonNullable<LevelMap['trafficLights']>[number]
  | NonNullable<LevelMap['conveyors']>[number];

export function arenaCutX(id: MapId, map: LevelMap): number {
  const compiled = LEVELS[id];
  const width = mapWidth(map);
  return shiftBoss(restoreBoss(compiled.boss, compiled.worldWidth), width).arenaLeftX;
}

export function maxExtendPx(map: LevelMap): number {
  return Math.max(0, MAX_WORLD_WIDTH - mapWidth(map));
}

export function parseExtendPx(value: number, map: LevelMap): number | string {
  const max = maxExtendPx(map);
  if (!Number.isInteger(value) || value < MIN_EXTEND_PX || value > max) {
    return `La extensión debe ser un entero entre ${MIN_EXTEND_PX} y ${max} px.`;
  }
  return value;
}

function shiftItem<T extends MapItem>(item: T, dx: number): T {
  const next = { ...item, x: item.x + dx };
  if ('patrolMinX' in next && 'patrolMaxX' in next) {
    next.patrolMinX += dx;
    next.patrolMaxX += dx;
  }
  return next;
}

function shiftFinal<T extends MapItem>(list: T[] | undefined, cutX: number, dx: number): T[] | undefined {
  return list?.map((item) => (item.x >= cutX ? shiftItem(item, dx) : item));
}

function shiftMap(map: LevelMap, cutX: number, dx: number, worldWidth: number): LevelMap {
  return {
    ...map,
    worldWidth,
    platforms: shiftFinal(map.platforms, cutX, dx)!,
    tokens: shiftFinal(map.tokens, cutX, dx)!,
    hazards: shiftFinal(map.hazards, cutX, dx)!,
    minions: shiftFinal(map.minions, cutX, dx)!,
    stampPresses: shiftFinal(map.stampPresses, cutX, dx),
    boostPads: shiftFinal(map.boostPads, cutX, dx),
    trafficLights: shiftFinal(map.trafficLights, cutX, dx),
    conveyors: shiftFinal(map.conveyors, cutX, dx)
  };
}

export function extendMap(map: LevelMap, extraPx: number, cutX: number): LevelMap {
  return shiftMap(map, cutX, extraPx, mapWidth(map) + extraPx);
}

function keepOutsideGap<T extends MapItem>(list: T[] | undefined, gapStart: number, gapEnd: number): T[] | undefined {
  return list?.filter((item) => item.x < gapStart || item.x >= gapEnd);
}

function dropInsertedGap(map: LevelMap, gapStart: number, gapEnd: number): LevelMap {
  return {
    ...map,
    platforms: keepOutsideGap(map.platforms, gapStart, gapEnd)!,
    tokens: keepOutsideGap(map.tokens, gapStart, gapEnd)!,
    hazards: keepOutsideGap(map.hazards, gapStart, gapEnd)!,
    minions: keepOutsideGap(map.minions, gapStart, gapEnd)!,
    stampPresses: keepOutsideGap(map.stampPresses, gapStart, gapEnd),
    boostPads: keepOutsideGap(map.boostPads, gapStart, gapEnd),
    trafficLights: keepOutsideGap(map.trafficLights, gapStart, gapEnd),
    conveyors: keepOutsideGap(map.conveyors, gapStart, gapEnd)
  };
}

export function wasExtended(map: LevelMap, saved: LevelMap, savedCutX: number): boolean {
  const extra = mapWidth(map) - mapWidth(saved);
  if (extra <= 0) return false;
  const finals = saved.platforms.filter((platform) => platform.x >= savedCutX);
  return finals.length > 0 && finals.every((platform) =>
    map.platforms.some((candidate) =>
      candidate.x === platform.x + extra
      && candidate.y === platform.y
      && candidate.width === platform.width
      && candidate.height === platform.height
    )
  );
}

export function restoreSavedExtent(map: LevelMap, saved: LevelMap, savedCutX: number): LevelMap {
  const extra = mapWidth(map) - mapWidth(saved);
  if (extra <= 0) return { ...map, worldWidth: mapWidth(saved) };
  const source = wasExtended(map, saved, savedCutX)
    ? dropInsertedGap(map, savedCutX, savedCutX + extra)
    : map;
  return shiftMap(source, savedCutX + extra, -extra, mapWidth(saved));
}
