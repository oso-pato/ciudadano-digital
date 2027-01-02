import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
import { resolveRules } from '../src/data/levelDefs/rules';
import { resolveActors } from '../src/data/levelDefs/actors';
import {
  canReach, coversX, dashRange, jumpAirMs, jumpHeight, surfaceLeft, surfaceRight, surfaceTop, type Surface
} from './physics';
import { arenaAccessClear, checkRoute } from './routeCheck';

export type RouteIssue = {
  id: string;
  reason: string;
  x: number;
  fromX: number;
  toX: number;
  fromY: number;
  toY: number;
  platformKey?: string;
};

export const ROUTE_FOCUS = 'editor-route-focus';

type Indexed = Surface & { key: string };

function solids(map: LevelMap): Indexed[] {
  return map.platforms.flatMap((platform, index) =>
    platform.temporary ? [] : [{ ...platform, key: `platforms${index}` }]
  );
}

function startSurface(map: LevelMap): Indexed | undefined {
  return solids(map).find((platform) => coversX(platform, map.spawnX, 8));
}

function reachableSet(graph: Indexed[], start: Indexed, actors: LevelMap['actors']): Set<Indexed> {
  const seen = new Set<Indexed>([start]);
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of graph) {
      if (seen.has(next) || !canReach(current, next, true, actors)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

function gapBetween(from: Surface, to: Surface): number {
  if (surfaceLeft(to) > surfaceRight(from)) return surfaceLeft(to) - surfaceRight(from);
  if (surfaceLeft(from) > surfaceRight(to)) return surfaceLeft(from) - surfaceRight(to);
  return 0;
}

function nearest(from: Indexed[], target: Indexed): Indexed | undefined {
  let best: Indexed | undefined;
  let bestScore = Infinity;
  for (const item of from) {
    const score = gapBetween(item, target) + Math.abs(item.x - target.x) * 0.01;
    if (score < bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return best;
}

function airTimeMs(rise: number, actors: ReturnType<typeof resolveActors>): number | undefined {
  const disc = actors.jumpSpeed * actors.jumpSpeed - 2 * actors.gravity * rise;
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  return ((actors.jumpSpeed + root) / actors.gravity) * 1000;
}

export function unreachableReason(from: Surface, to: Surface, actors: LevelMap['actors']): string {
  const stats = resolveActors(actors);
  const rise = surfaceTop(from) - surfaceTop(to);
  const maxRise = jumpHeight(stats) - 10;
  if (rise > maxRise) {
    return `Salto demasiado alto: ${Math.round(rise)} px (máximo ${Math.round(maxRise)} px).`;
  }
  const gap = gapBetween(from, to);
  const air = airTimeMs(Math.max(0, rise), stats) ?? (rise < 0 ? jumpAirMs(stats) + Math.min(400, -rise) : undefined);
  if (air === undefined) {
    return `Salto demasiado alto: ${Math.round(rise)} px (máximo ${Math.round(maxRise)} px).`;
  }
  const reach = (stats.moveSpeed * (air / 1000) + dashRange(stats)) * 0.9;
  if (gap > reach) {
    return `Hueco de ${Math.round(gap)} px: el salto con dash llega a ${Math.round(reach)} px.`;
  }
  return 'No hay salto viable con las físicas actuales.';
}

export function diagnoseRoute(id: MapId, map: LevelMap): RouteIssue[] {
  const issues: RouteIssue[] = [];
  const report = checkRoute(id, map);
  const graph = solids(map);
  const start = startSurface(map);
  const boss = resolveRules(id, map);

  if (!start) {
    issues.push({
      id: 'start',
      reason: 'El inicio no tiene suelo.',
      x: map.spawnX,
      fromX: map.spawnX,
      toX: map.spawnX,
      fromY: map.spawnY,
      toY: map.spawnY
    });
    return issues;
  }

  const seen = reachableSet(graph, start, map.actors);
  const reachable = graph.filter((platform) => seen.has(platform));
  for (const platform of graph) {
    if (seen.has(platform)) continue;
    const from = nearest(reachable, platform) ?? start;
    issues.push({
      id: platform.key,
      reason: unreachableReason(from, platform, map.actors),
      x: Math.round((from.x + platform.x) / 2),
      fromX: from.x,
      toX: platform.x,
      fromY: from.y,
      toY: platform.y,
      platformKey: platform.key
    });
  }

  const goals = graph.filter((platform) => coversX(platform, boss.triggerX, 24) || coversX(platform, boss.triggerX + 40, 8));
  if (!goals.length) {
    issues.push({
      id: 'goal',
      reason: 'No hay suelo en el acceso al jefe.',
      x: boss.triggerX,
      fromX: boss.triggerX,
      toX: boss.triggerX,
      fromY: 468,
      toY: 468
    });
  }

  if (!arenaAccessClear(map, boss.arenaLeftX)) {
    issues.push({
      id: 'arena',
      reason: 'La salida o el acceso al jefe están ocupados.',
      x: boss.arenaLeftX,
      fromX: boss.arenaLeftX - 48,
      toX: boss.arenaLeftX + 48,
      fromY: 468,
      toY: 468
    });
  }

  if (!report.ok && issues.length === 0) {
    issues.push({
      id: 'route',
      reason: report.reason,
      x: boss.triggerX,
      fromX: map.spawnX,
      toX: boss.triggerX,
      fromY: 468,
      toY: 468
    });
  }

  return issues;
}

export function focusRouteIssue(issue: RouteIssue): void {
  window.dispatchEvent(new CustomEvent(ROUTE_FOCUS, { detail: issue }));
}
