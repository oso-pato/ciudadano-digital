import { LEVELS } from '../src/data/levels';
import { restoreBoss, shiftBoss } from '../src/data/levelDefs/mapWorld';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import { mapWidth } from './model';
import { canReach, coversX, surfaceRight, type Surface } from './physics';

export type RouteReport = { ok: true } | { ok: false; reason: string };

function solids(map: LevelMap): Surface[] {
  return map.platforms.filter((platform) => !platform.temporary);
}

function startSurface(map: LevelMap): Surface | undefined {
  return solids(map).find((platform) => coversX(platform, map.spawnX, 8));
}

function goalSurfaces(map: LevelMap, triggerX: number): Surface[] {
  return solids(map).filter((platform) => coversX(platform, triggerX, 24) || coversX(platform, triggerX + 40, 8));
}

function reachable(graph: Surface[], starts: Surface[], goals: Surface[], actors: LevelMap['actors']): boolean {
  const seen = new Set<Surface>();
  const queue = [...starts];
  for (const item of starts) seen.add(item);
  while (queue.length) {
    const current = queue.shift()!;
    if (goals.includes(current)) return true;
    for (const next of graph) {
      if (seen.has(next) || !canReach(current, next, true, actors)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return false;
}

export function arenaAccessClear(map: LevelMap, cutX: number): boolean {
  const width = mapWidth(map);
  const blocked = (x: number, half: number) => x + half >= cutX - 48 && x - half <= width;
  if (map.hazards.some((hazard) => blocked(hazard.x, hazard.width / 2))) return false;
  if (map.minions.some((minion) => minion.x >= cutX - 24)) return false;
  if (map.stampPresses?.some((press) => press.x >= cutX - 48)) return false;
  if (map.trafficLights?.some((light) => light.x >= cutX - 48)) return false;
  const floor = solids(map).find((platform) =>
    platform.y >= 500 && surfaceRight(platform) >= cutX + 80 && coversX(platform, cutX, 4));
  return Boolean(floor);
}

export function checkRoute(id: MapId, map: LevelMap): RouteReport {
  const width = mapWidth(map);
  const boss = shiftBoss(restoreBoss(LEVELS[id].boss, LEVELS[id].worldWidth), width);
  const start = startSurface(map);
  if (!start) return { ok: false, reason: 'El inicio no tiene suelo.' };
  const goals = goalSurfaces(map, boss.triggerX);
  if (!goals.length) return { ok: false, reason: 'No hay suelo en el acceso al jefe.' };
  if (!reachable(solids(map), [start], goals, map.actors)) {
    return { ok: false, reason: 'No hay una ruta viable con salto y dash.' };
  }
  if (!arenaAccessClear(map, boss.arenaLeftX)) {
    return { ok: false, reason: 'La salida o el acceso al jefe están ocupados.' };
  }
  return { ok: true };
}

export function routeIsViable(id: MapId, map: LevelMap): boolean {
  return checkRoute(id, map).ok;
}
