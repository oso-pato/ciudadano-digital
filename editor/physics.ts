/** Físicas actuales del Ciudadano. E7 las hará editables por nivel. */
export const PLAYER_GRAVITY = 1150;
export const PLAYER_JUMP_SPEED = 535;
export const PLAYER_MOVE_SPEED = 275;
export const PLAYER_DASH_SPEED = 590;
export const PLAYER_DASH_MS = 170;
export const PLAYER_BODY_WIDTH = 22;

export const JUMP_HEIGHT = (PLAYER_JUMP_SPEED * PLAYER_JUMP_SPEED) / (2 * PLAYER_GRAVITY);
export const DASH_RANGE = PLAYER_DASH_SPEED * (PLAYER_DASH_MS / 1000);
export const JUMP_AIR_MS = (2 * PLAYER_JUMP_SPEED) / PLAYER_GRAVITY * 1000;
export const JUMP_RANGE = PLAYER_MOVE_SPEED * (JUMP_AIR_MS / 1000);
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

function airTimeMs(rise: number): number | undefined {
  const disc = PLAYER_JUMP_SPEED * PLAYER_JUMP_SPEED - 2 * PLAYER_GRAVITY * rise;
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  const down = (PLAYER_JUMP_SPEED + root) / PLAYER_GRAVITY;
  return down * 1000;
}

export function canReach(from: Surface, to: Surface, allowDash: boolean): boolean {
  if (from.temporary || to.temporary) return false;
  const rise = surfaceTop(from) - surfaceTop(to);
  if (rise > JUMP_HEIGHT - 10) return false;
  const gap = surfaceLeft(to) > surfaceRight(from)
    ? surfaceLeft(to) - surfaceRight(from)
    : surfaceLeft(from) > surfaceRight(to)
      ? surfaceLeft(from) - surfaceRight(to)
      : 0;
  if (gap <= 8 && Math.abs(rise) <= 10) return true;
  const air = airTimeMs(Math.max(0, rise)) ?? (rise < 0 ? JUMP_AIR_MS + Math.min(400, -rise) : undefined);
  if (air === undefined) return false;
  const walk = PLAYER_MOVE_SPEED * (air / 1000);
  const reach = allowDash ? walk + DASH_RANGE : walk;
  return gap <= reach * 0.9;
}
