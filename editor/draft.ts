import { LEVELS } from '../src/data/levels';
import { applyMapToLevel, restoreBoss } from '../src/data/levelDefs/mapWorld';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
export type Draft = { id: string; template: MapId; map: LevelMap; title?: string };

export function draftLevel({ id, template, map, title }: Draft) {
  const base = LEVELS[template];
  const level = applyMapToLevel({
    ...base, boss: restoreBoss(base.boss, base.worldWidth),
    boostPads: undefined, conveyors: undefined,
    trafficLights: undefined, stampPresses: undefined
  }, map);
  if (id === template) return level;
  return {
    ...level, id, templateId: template,
    title: title ?? level.title, institution: title ?? level.institution
  };
}
