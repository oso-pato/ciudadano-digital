import { LEVELS } from '../src/data/levels';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
export type Draft = { id: MapId; map: LevelMap };

export function draftLevel({ id, map }: Draft) {
  return { ...LEVELS[id], boostPads: undefined, conveyors: undefined,
    trafficLights: undefined, stampPresses: undefined, ...map };
}
