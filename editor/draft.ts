import { LEVEL_TEMPLATES } from '../src/data/levelTemplates';
import { applyMapToLevel } from '../src/data/levelDefs/mapWorld';
import type { LevelMap, MapId } from '../src/data/levelDefs/mapSchema';
export type Draft = { id: string; template: MapId; map: LevelMap; title?: string };

export function draftLevel({ id, template, map, title }: Draft) {
  const level = applyMapToLevel(LEVEL_TEMPLATES[template], map);
  if (id === template) return level;
  return {
    ...level, id, templateId: template,
    title: title ?? level.title, institution: title ?? level.institution
  };
}
