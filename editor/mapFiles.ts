import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CUSTOM_MAP_LIMIT, catalogSchema, emptyCatalog, idConflict, isMapId, titleConflict,
  type CustomMapEntry, type MapCatalog
} from '../src/data/levelDefs/mapCatalog';
import { mapSchema, type LevelMap, type MapId } from '../src/data/levelDefs/mapSchema';

export const revision = (raw: string) => createHash('sha256').update(raw).digest('hex');

export function writeAtomic(path: string, next: string): void {
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temp, next, { flag: 'wx' });
    renameSync(temp, path);
  } finally {
    try { unlinkSync(temp); } catch { /* Ya se renombró. */ }
  }
}

export function catalogPath(folder: string): string {
  return resolve(folder, 'catalog.json');
}

export function customPath(folder: string, id: string): string {
  return resolve(folder, 'custom', id + '.json');
}

export function readCatalog(folder: string): MapCatalog {
  const path = catalogPath(folder);
  if (!existsSync(path)) return emptyCatalog();
  return catalogSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
}

export function writeCatalog(folder: string, catalog: MapCatalog): void {
  writeAtomic(catalogPath(folder), JSON.stringify(catalogSchema.parse(catalog), null, 2) + '\n');
}

export function readOriginal(folder: string, id: MapId): { map: LevelMap; revision: string; raw: string } {
  const raw = readFileSync(resolve(folder, id + '.json'), 'utf8');
  return { map: mapSchema.parse(JSON.parse(raw)), revision: revision(raw), raw };
}

export function readCustom(folder: string, id: string): { map: LevelMap; revision: string; entry: CustomMapEntry } {
  const catalog = readCatalog(folder);
  const entry = catalog.maps.find(item => item.id === id);
  if (!entry) throw new Error('missing');
  const raw = readFileSync(customPath(folder, id), 'utf8');
  return { map: mapSchema.parse(JSON.parse(raw)), revision: revision(raw), entry };
}

export function listMaps(folder: string) {
  const catalog = readCatalog(folder);
  return {
    maps: [
      ...(['impuestos', 'derechos_reales', 'transito', 'aduana'] as const).map(id => ({
        id, title: id, template: id, builtin: true
      })),
      ...catalog.maps.map(entry => ({ ...entry, builtin: false }))
    ]
  };
}

export function createCustomMap(
  folder: string,
  input: { id: string; title: string; template: string; sourceId?: string }
): CustomMapEntry {
  const catalog = readCatalog(folder);
  const conflict = idConflict(input.id, catalog) ?? titleConflict(input.title);
  if (conflict) {
    const status = conflict.includes('Ya existe') ? 409 : 400;
    throw Object.assign(new Error(conflict), { status });
  }
  if (!isMapId(input.template)) throw Object.assign(new Error('Elige una plantilla de jefe válida.'), { status: 400 });
  if (catalog.maps.length >= CUSTOM_MAP_LIMIT) {
    throw Object.assign(new Error(`Solo se admiten ${CUSTOM_MAP_LIMIT} mapas nuevos.`), { status: 400 });
  }
  const sourceId = input.sourceId ?? input.template;
  let source: LevelMap;
  let sourceTemplate: MapId;
  try {
    if (isMapId(sourceId)) {
      source = readOriginal(folder, sourceId).map;
      sourceTemplate = sourceId;
    } else {
      const custom = readCustom(folder, sourceId);
      source = custom.map;
      sourceTemplate = custom.entry.template;
    }
  } catch {
    throw Object.assign(new Error('El mapa de origen no existe.'), { status: 404 });
  }
  if (sourceTemplate !== input.template) {
    throw Object.assign(new Error('La copia debe conservar la plantilla de jefe del origen.'), { status: 400 });
  }
  mkdirSync(resolve(folder, 'custom'), { recursive: true });
  const path = customPath(folder, input.id);
  if (existsSync(path)) throw Object.assign(new Error('Ya existe un mapa con ese identificador.'), { status: 409 });
  writeAtomic(path, JSON.stringify(source, null, 2) + '\n');
  const entry = { id: input.id, title: input.title.trim(), template: input.template };
  writeCatalog(folder, { version: 1, maps: [...catalog.maps, entry] });
  return entry;
}

export function renameCustomMap(folder: string, id: string, title: string): CustomMapEntry {
  const problem = titleConflict(title);
  if (problem) throw Object.assign(new Error(problem), { status: 400 });
  if (isMapId(id)) throw Object.assign(new Error('Los cuatro mapas originales conservan su nombre.'), { status: 400 });
  const catalog = readCatalog(folder);
  const index = catalog.maps.findIndex(entry => entry.id === id);
  if (index < 0) throw Object.assign(new Error('Mapa desconocido'), { status: 404 });
  const entry = { ...catalog.maps[index], title: title.trim() };
  const maps = catalog.maps.slice();
  maps[index] = entry;
  writeCatalog(folder, { version: 1, maps });
  return entry;
}
