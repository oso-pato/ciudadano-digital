import { applyMapToLevel } from './levelDefs/mapWorld';
import { catalogSchema, type CustomMapEntry, type MapCatalog } from './levelDefs/mapCatalog';
import { mapSchema, type LevelMap } from './levelDefs/mapSchema';
import catalogJson from './levelDefs/maps/catalog.json' with { type: 'json' };
import type { LevelDefinition } from '../types/game';

const bundledMaps = import.meta.glob('./levelDefs/maps/custom/*.json', {
  eager: true,
  import: 'default'
}) as Record<string, unknown>;

export const CUSTOM_LEVEL_ORDER: string[] = [];

export function buildCustomLevel(
  entry: CustomMapEntry,
  map: LevelMap,
  template: LevelDefinition,
  order: number
): LevelDefinition {
  return applyMapToLevel({
    ...template,
    id: entry.id,
    templateId: entry.template,
    order,
    title: entry.title,
    institution: entry.title,
    description: `Copia de ${template.title}. Conserva el jefe y las reglas de ${template.institution}.`,
    boss: { ...template.boss }
  }, map);
}

export function installCustomMap(
  levels: Record<string, LevelDefinition>,
  entry: CustomMapEntry,
  map: LevelMap
): void {
  const template = levels[entry.template];
  if (!template) return;
  levels[entry.id] = buildCustomLevel(entry, map, template, 10 + CUSTOM_LEVEL_ORDER.length);
  if (!CUSTOM_LEVEL_ORDER.includes(entry.id)) CUSTOM_LEVEL_ORDER.push(entry.id);
}

export function registerBundledCustomMaps(levels: Record<string, LevelDefinition>): void {
  const catalog = catalogSchema.parse(catalogJson);
  for (const entry of catalog.maps) {
    const raw = bundledMaps[`./levelDefs/maps/custom/${entry.id}.json`];
    if (!raw) continue;
    installCustomMap(levels, entry, mapSchema.parse(raw));
  }
}

export async function loadCompiledCustomMaps(levels: Record<string, LevelDefinition>): Promise<void> {
  try {
    const response = await fetch('/level-maps/catalog.json', { cache: 'no-store' });
    if (!response.ok) return;
    const catalog: MapCatalog = catalogSchema.parse(await response.json());
    for (const entry of catalog.maps) {
      if (levels[entry.id]) continue;
      const mapResponse = await fetch('/level-maps/custom/' + entry.id + '.json', { cache: 'no-store' });
      if (!mapResponse.ok) continue;
      installCustomMap(levels, entry, mapSchema.parse(await mapResponse.json()));
    }
  } catch {
    // El menú sigue con los cuatro niveles originales si no hay copias compiladas.
  }
}
