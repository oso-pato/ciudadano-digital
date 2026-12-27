import { idConflict, isMapId, titleConflict, type CustomMapEntry } from '../src/data/levelDefs/mapCatalog';
import type { MapId } from '../src/data/levelDefs/mapSchema';

export type ListedMap = { id: string; title: string; template: MapId; builtin: boolean };

export async function fetchCatalog(): Promise<ListedMap[]> {
  const response = await fetch('/api/maps');
  const data = await response.json() as { maps?: ListedMap[]; error?: string };
  if (!response.ok) throw Error(data.error ?? 'No se pudo leer el catálogo.');
  return data.maps ?? [];
}

export function validateNewMap(
  id: string, title: string, catalog: ListedMap[]
): string | null {
  return idConflict(id, { version: 1, maps: catalog.filter(item => !item.builtin) }) ?? titleConflict(title);
}

export async function createMap(input: {
  id: string; title: string; template: MapId; sourceId?: string;
}): Promise<CustomMapEntry> {
  const response = await fetch('/api/maps', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  const data = await response.json() as { entry?: CustomMapEntry; error?: string };
  if (!response.ok || !data.entry) throw Error(data.error ?? 'No se pudo crear el mapa.');
  return data.entry;
}

export async function renameMap(id: string, title: string): Promise<CustomMapEntry> {
  const response = await fetch('/api/maps/' + id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });
  const data = await response.json() as { entry?: CustomMapEntry; error?: string };
  if (!response.ok || !data.entry) throw Error(data.error ?? 'No se pudo nombrar el mapa.');
  return data.entry;
}

export function templateOf(id: string, catalog: ListedMap[], fallback: MapId = 'derechos_reales'): MapId {
  if (isMapId(id)) return id;
  return catalog.find(item => item.id === id)?.template ?? fallback;
}
