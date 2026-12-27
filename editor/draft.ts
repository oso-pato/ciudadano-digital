import { LEVELS } from '../src/data/levels';
import { applyMapToLevel, restoreBoss } from '../src/data/levelDefs/mapWorld';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
export type Draft = { id: MapId; map: LevelMap };

export function draftLevel({ id, map }: Draft) {
  const base = LEVELS[id];
  return applyMapToLevel({
    ...base, boss: restoreBoss(base.boss, base.worldWidth),
    boostPads: undefined, conveyors: undefined,
    trafficLights: undefined, stampPresses: undefined
  }, map);
}
