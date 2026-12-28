export const ACTOR_KEYS = [
  'gravity', 'moveSpeed', 'jumpSpeed', 'dashSpeed', 'dashMs', 'maxHp', 'patrolSpeed', 'attackMs'
] as const;

export type ActorKey = typeof ACTOR_KEYS[number];

export type ActorMap = Partial<Record<ActorKey, number>>;

export type ResolvedActors = Record<ActorKey, number>;

export const DEFAULT_ACTORS: ResolvedActors = {
  gravity: 1150,
  moveSpeed: 275,
  jumpSpeed: 535,
  dashSpeed: 590,
  dashMs: 170,
  maxHp: 5,
  patrolSpeed: 65,
  attackMs: 1600
};

export const ACTOR_LIMITS: Record<ActorKey, { min: number; max: number; unit: string; label: string }> = {
  gravity: { min: 600, max: 2000, unit: 'px/s²', label: 'Gravedad' },
  moveSpeed: { min: 120, max: 500, unit: 'px/s', label: 'Velocidad' },
  jumpSpeed: { min: 350, max: 800, unit: 'px/s', label: 'Salto' },
  dashSpeed: { min: 300, max: 1000, unit: 'px/s', label: 'Dash' },
  dashMs: { min: 80, max: 350, unit: 'ms', label: 'Duración del dash' },
  maxHp: { min: 1, max: 9, unit: 'vidas', label: 'Vida' },
  patrolSpeed: { min: 20, max: 180, unit: 'px/s', label: 'Patrulla' },
  attackMs: { min: 500, max: 5000, unit: 'ms', label: 'Cadencia de ataque' }
};

export function resolveActors(actors?: ActorMap): ResolvedActors {
  return {
    gravity: actors?.gravity ?? DEFAULT_ACTORS.gravity,
    moveSpeed: actors?.moveSpeed ?? DEFAULT_ACTORS.moveSpeed,
    jumpSpeed: actors?.jumpSpeed ?? DEFAULT_ACTORS.jumpSpeed,
    dashSpeed: actors?.dashSpeed ?? DEFAULT_ACTORS.dashSpeed,
    dashMs: actors?.dashMs ?? DEFAULT_ACTORS.dashMs,
    maxHp: actors?.maxHp ?? DEFAULT_ACTORS.maxHp,
    patrolSpeed: actors?.patrolSpeed ?? DEFAULT_ACTORS.patrolSpeed,
    attackMs: actors?.attackMs ?? DEFAULT_ACTORS.attackMs
  };
}

export function compactActors(actors?: ActorMap): ActorMap | undefined {
  if (!actors) return undefined;
  const next: ActorMap = {};
  for (const key of ACTOR_KEYS) {
    const value = actors[key];
    if (value !== undefined) next[key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

export function patrolScale(actors: ResolvedActors): number {
  return actors.patrolSpeed / DEFAULT_ACTORS.patrolSpeed;
}

export function attackScale(actors: ResolvedActors): number {
  return actors.attackMs / DEFAULT_ACTORS.attackMs;
}
