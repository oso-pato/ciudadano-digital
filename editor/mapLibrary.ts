import type { IncomingMessage } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isMapId } from '../src/data/levelDefs/mapCatalog';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { isRuleTemplate, rulesIssue } from '../src/data/levelDefs/rules';
import {
  createCustomMap, customPath, listMaps, readCatalog, readCustom, readOriginal, renameCustomMap, revision, writeAtomic
} from './mapFiles';

type Send = (code: number, body: object) => void;

async function readBody(req: IncomingMessage, send: Send): Promise<string | null> {
  let raw = '';
  req.setEncoding('utf8');
  for await (const part of req) {
    raw += part;
    if (raw.length > 1000000) {
      send(413, { error: 'Mapa demasiado grande' });
      return null;
    }
  }
  return raw;
}

function fail(err: unknown, send: Send): void {
  const status = typeof err === 'object' && err && 'status' in err && typeof err.status === 'number' ? err.status : 500;
  const message = err instanceof Error ? err.message : 'No se pudo procesar el archivo local.';
  send(err instanceof SyntaxError ? 400 : status, { error: status === 500 ? 'No se pudo procesar el archivo local.' : message });
}

export async function handleMapsRequest(
  folder: string, req: IncomingMessage, send: Send
): Promise<void> {
  const host = req.headers.host ?? '';
  if (!/^127\.0\.0\.1:\d+$/.test(host) || req.socket.remoteAddress !== '127.0.0.1' ||
    (req.method !== 'GET' && req.headers.origin !== 'http://' + host)) {
    send(403, { error: 'Solo se admite acceso local' });
    return;
  }
  const url = req.url ?? '/';
  try {
    if ((url === '/' || url === '') && req.method === 'GET') {
      send(200, listMaps(folder));
      return;
    }
    if ((url === '/' || url === '') && req.method === 'POST') {
      if (req.headers['content-type'] !== 'application/json') {
        send(405, { error: 'Solicitud no válida' });
        return;
      }
      const raw = await readBody(req, send);
      if (raw === null) return;
      const body = JSON.parse(raw) as { id?: string; title?: string; template?: string; sourceId?: string };
      const entry = createCustomMap(folder, {
        id: String(body.id ?? ''), title: String(body.title ?? ''),
        template: String(body.template ?? ''), sourceId: body.sourceId
      });
      send(201, { ...readCustom(folder, entry.id), entry });
      return;
    }
    const id = url.startsWith('/') ? url.slice(1) : '';
    if (!id || id.includes('/') || id.includes('.')) {
      send(404, { error: 'Mapa desconocido' });
      return;
    }
    if (req.method === 'PATCH') {
      if (req.headers['content-type'] !== 'application/json') {
        send(405, { error: 'Solicitud no válida' });
        return;
      }
      const raw = await readBody(req, send);
      if (raw === null) return;
      const body = JSON.parse(raw) as { title?: string };
      send(200, { entry: renameCustomMap(folder, id, String(body.title ?? '')) });
      return;
    }
    if (isMapId(id)) {
      const path = resolve(folder, id + '.json');
      if (req.method === 'GET') {
        const current = readOriginal(folder, id);
        send(200, { map: current.map, revision: current.revision, template: id, title: id, builtin: true });
        return;
      }
      if (req.method !== 'PUT' || req.headers['content-type'] !== 'application/json') {
        send(405, { error: 'Solicitud no válida' });
        return;
      }
      const raw = await readBody(req, send);
      if (raw === null) return;
      const result = mapSchema.safeParse(JSON.parse(raw));
      if (!result.success) {
        send(400, { error: 'Revisa las propiedades del mapa' });
        return;
      }
      const issue = rulesIssue(id, result.data);
      if (issue) {
        send(400, { error: issue });
        return;
      }
      const current = readFileSync(path, 'utf8');
      if (req.headers['if-match'] !== revision(current)) {
        send(409, { error: 'El archivo cambió en disco. Exporta tu copia y recarga.' });
        return;
      }
      const next = JSON.stringify(result.data, null, 2) + '\n';
      writeAtomic(path, next);
      send(200, { revision: revision(next) });
      return;
    }
    const known = readCatalog(folder).maps.some(entry => entry.id === id) && existsSync(customPath(folder, id));
    if (!known) {
      send(404, { error: 'Mapa desconocido' });
      return;
    }
    if (req.method === 'GET') {
      const current = readCustom(folder, id);
      send(200, {
        map: current.map, revision: current.revision, template: current.entry.template,
        title: current.entry.title, builtin: false
      });
      return;
    }
    if (req.method !== 'PUT' || req.headers['content-type'] !== 'application/json') {
      send(405, { error: 'Solicitud no válida' });
      return;
    }
    const raw = await readBody(req, send);
    if (raw === null) return;
    const result = mapSchema.safeParse(JSON.parse(raw));
    if (!result.success) {
      send(400, { error: 'Revisa las propiedades del mapa' });
      return;
    }
    const custom = readCustom(folder, id);
    const issue = isRuleTemplate(custom.entry.template) ? rulesIssue(custom.entry.template, result.data) : null;
    if (issue) {
      send(400, { error: issue });
      return;
    }
    const path = customPath(folder, id);
    const current = readFileSync(path, 'utf8');
    if (req.headers['if-match'] !== revision(current)) {
      send(409, { error: 'El archivo cambió en disco. Exporta tu copia y recarga.' });
      return;
    }
    const next = JSON.stringify(result.data, null, 2) + '\n';
    writeAtomic(path, next);
    send(200, { revision: revision(next) });
  } catch (err) {
    fail(err, send);
  }
}
