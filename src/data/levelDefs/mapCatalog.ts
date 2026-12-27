import { z } from 'zod';
import { mapIds, type MapId } from './mapSchema';

export const CUSTOM_MAP_LIMIT = 4;
export const MAP_ID_PATTERN = /^[a-z][a-z0-9_]{1,31}$/;
export const MAP_TITLE_MAX = 60;
export const RESERVED_MAP_IDS = [...mapIds, 'minibus', 'catalog', 'custom', 'index', 'menu'] as const;

export const customMapEntrySchema = z.strictObject({
  id: z.string().regex(MAP_ID_PATTERN),
  title: z.string().trim().min(1).max(MAP_TITLE_MAX),
  template: z.enum(mapIds)
});

export const catalogSchema = z.strictObject({
  version: z.literal(1),
  maps: z.array(customMapEntrySchema).max(CUSTOM_MAP_LIMIT)
}).superRefine((catalog, ctx) => {
  const seen = new Set<string>();
  catalog.maps.forEach((entry, index) => {
    if ((RESERVED_MAP_IDS as readonly string[]).includes(entry.id) || seen.has(entry.id)) {
      ctx.addIssue({ code: 'custom', path: ['maps', index, 'id'], message: 'Identificador duplicado o reservado.' });
    }
    seen.add(entry.id);
  });
});

export type CustomMapEntry = z.infer<typeof customMapEntrySchema>;
export type MapCatalog = z.infer<typeof catalogSchema>;

export const emptyCatalog = (): MapCatalog => ({ version: 1, maps: [] });

export function isMapId(value: string): value is MapId {
  return (mapIds as readonly string[]).includes(value);
}

export function parseMapId(value: string): string | null {
  return MAP_ID_PATTERN.test(value) ? value : null;
}

export function parseMapTitle(value: string): string | null {
  const title = value.trim();
  return title.length >= 1 && title.length <= MAP_TITLE_MAX ? title : null;
}

export function idConflict(id: string, catalog: MapCatalog, ignoreId?: string): string | null {
  if (!parseMapId(id)) return 'El identificador debe usar minúsculas, números o _ y empezar por una letra.';
  if ((RESERVED_MAP_IDS as readonly string[]).includes(id)) return 'Ese identificador está reservado.';
  if (catalog.maps.some(entry => entry.id === id && entry.id !== ignoreId)) return 'Ya existe un mapa con ese identificador.';
  return null;
}

export function titleConflict(title: string): string | null {
  return parseMapTitle(title) ? null : `El nombre debe tener entre 1 y ${MAP_TITLE_MAX} caracteres.`;
}
