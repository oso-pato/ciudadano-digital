import { DEFAULT_ACTORS, resolveActors, type ActorMap, type ResolvedActors } from '../src/data/levelDefs/actors';

/** Físicas actuales del Ciudadano. E7 las hace editables por nivel. */
export const PLAYER_GRAVITY = DEFAULT_ACTORS.gravity;
export const PLAYER_JUMP_SPEED = DEFAULT_ACTORS.jumpSpeed;
export const PLAYER_MOVE_SPEED = DEFAULT_ACTORS.moveSpeed;
export const PLAYER_DASH_SPEED = DEFAULT_ACTORS.dashSpeed;
export const PLAYER_DASH_MS = DEFAULT_ACTORS.dashMs;
export const PLAYER_BODY_WIDTH = 22;

export function jumpHeight(actors: ResolvedActors = DEFAULT_ACTORS): number {
  return (actors.jumpSpeed * actors.jumpSpeed) / (2 * actors.gravity);
}

export function dashRange(actors: ResolvedActors = DEFAULT_ACTORS): number {
  return actors.dashSpeed * (actors.dashMs / 1000);
}

export function jumpAirMs(actors: ResolvedActors = DEFAULT_ACTORS): number {
  return (2 * actors.jumpSpeed) / actors.gravity * 1000;
}

export function jumpRange(actors: ResolvedActors = DEFAULT_ACTORS): number {
  return actors.moveSpeed * (jumpAirMs(actors) / 1000);
}

export const JUMP_HEIGHT = jumpHeight();
export const DASH_RANGE = dashRange();
export const JUMP_AIR_MS = jumpAirMs();
export const JUMP_RANGE = jumpRange();
export const JUMP_DASH_RANGE = JUMP_RANGE + DASH_RANGE;

export type Surface = { x: number; y: number; width: number; height: number; temporary?: boolean };

export function surfaceTop(surface: Surface): number {
  return surface.y - surface.height / 2;
}

export function surfaceLeft(surface: Surface): number {
  return surface.x - surface.width / 2;
}

export function surfaceRight(surface: Surface): number {
  return surface.x + surface.width / 2;
}

export function coversX(surface: Surface, x: number, pad = 0): boolean {
  return x >= surfaceLeft(surface) - pad && x <= surfaceRight(surface) + pad;
}

function airTimeMs(rise: number, actors: ResolvedActors): number | undefined {
  const disc = actors.jumpSpeed * actors.jumpSpeed - 2 * actors.gravity * rise;
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  const down = (actors.jumpSpeed + root) / actors.gravity;
  return down * 1000;
}

export function canReach(from: Surface, to: Surface, allowDash: boolean, actors?: ActorMap): boolean {
  const stats = resolveActors(actors);
  if (from.temporary || to.temporary) return false;
  const rise = surfaceTop(from) - surfaceTop(to);
  if (rise > jumpHeight(stats) - 10) return false;
  const gap = surfaceLeft(to) > surfaceRight(from)
    ? surfaceLeft(to) - surfaceRight(from)
    : surfaceLeft(from) > surfaceRight(to)
      ? surfaceLeft(from) - surfaceRight(to)
      : 0;
  if (gap <= 8 && Math.abs(rise) <= 10) return true;
  const air = airTimeMs(Math.max(0, rise), stats) ?? (rise < 0 ? jumpAirMs(stats) + Math.min(400, -rise) : undefined);
  if (air === undefined) return false;
  const walk = stats.moveSpeed * (air / 1000);
  const reach = allowDash ? walk + dashRange(stats) : walk;
  return gap <= reach * 0.9;
}
