import {
  ACTOR_KEYS, ACTOR_LIMITS, DEFAULT_ACTORS, compactActors, type ActorKey, type ActorMap
} from '../src/data/levelDefs/actors';
import type { LevelMap } from '../src/data/levelDefs/mapSchema';

export type ActorField = {
  key: ActorKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  inherited: number;
};

export const actorFields: ActorField[] = ACTOR_KEYS.map((key) => ({
  key,
  label: `${ACTOR_LIMITS[key].label} (${ACTOR_LIMITS[key].unit})`,
  unit: ACTOR_LIMITS[key].unit,
  min: ACTOR_LIMITS[key].min,
  max: ACTOR_LIMITS[key].max,
  inherited: DEFAULT_ACTORS[key]
}));

export function actorOrigin(map: LevelMap, key: ActorKey): 'explicit' | 'inherited' {
  return map.actors && Object.prototype.hasOwnProperty.call(map.actors, key) ? 'explicit' : 'inherited';
}

export function shownActor(map: LevelMap, key: ActorKey): number {
  return map.actors?.[key] ?? DEFAULT_ACTORS[key];
}

export function parseActor(key: ActorKey, raw: string): number | string {
  const value = Number(raw);
  const spec = ACTOR_LIMITS[key];
  if (!Number.isInteger(value)) return `${spec.label} debe ser un entero.`;
  if (value < spec.min) return `${spec.label} debe ser ≥ ${spec.min} ${spec.unit}.`;
  if (value > spec.max) return `${spec.label} debe ser ≤ ${spec.max} ${spec.unit}.`;
  return value;
}

export function writeActor(map: LevelMap, key: ActorKey, value: number): LevelMap {
  return { ...map, actors: compactActors({ ...map.actors, [key]: value }) };
}

export function inheritActor(map: LevelMap, key: ActorKey): LevelMap {
  const next: ActorMap = { ...map.actors };
  delete next[key];
  const actors = compactActors(next);
  const draft = { ...map };
  if (actors) draft.actors = actors;
  else delete draft.actors;
  return draft;
}

export function restoreActors(map: LevelMap): LevelMap {
  const draft = { ...map };
  delete draft.actors;
  return draft;
}

export function hasCustomActors(map: LevelMap): boolean {
  return Boolean(compactActors(map.actors));
}
