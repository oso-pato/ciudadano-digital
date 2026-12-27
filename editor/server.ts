import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { mapIds, mapSchema } from '../src/data/levelDefs/mapSchema';
import { createSpriteMiddleware } from './spriteServer';

const revision = (raw: string) => createHash('sha256').update(raw).digest('hex');

export function localMaps(folder = resolve('src/data/levelDefs/maps'), spritesDir = resolve('public/assets/sprites')): Plugin {
  return {
    name: 'local-level-editor',
    apply: 'serve',
    handleHotUpdate({ file }) {
      if (mapIds.some(id => file === resolve(folder, id + '.json'))) return [];
    },
    configureServer(server) {
      server.middlewares.use('/api/sprites', createSpriteMiddleware(spritesDir));
      server.middlewares.use('/api/maps', async (req, res) => {
        const send = (code: number, body: object) => {
          res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(body));
        };
        const id = mapIds.find(key => req.url === '/' + key);
        if (!id) return send(404, { error: 'Mapa desconocido' });
        const host = req.headers.host ?? '';
        if (!/^127\.0\.0\.1:\d+$/.test(host) || req.socket.remoteAddress !== '127.0.0.1' ||
          (req.method !== 'GET' && req.headers.origin !== 'http://' + host)) {
          return send(403, { error: 'Solo se admite acceso local' });
        }
        const path = resolve(folder, id + '.json');
        try {
          if (req.method === 'GET') {
            const raw = readFileSync(path, 'utf8');
            return send(200, { map: mapSchema.parse(JSON.parse(raw)), revision: revision(raw) });
          }
          if (req.method !== 'PUT' || req.headers['content-type'] !== 'application/json')
            return send(405, { error: 'Solicitud no válida' });
          let raw = '';
          req.setEncoding('utf8');
          for await (const part of req) {
            raw += part;
            if (raw.length > 1000000) return send(413, { error: 'Mapa demasiado grande' });
          }
          const result = mapSchema.safeParse(JSON.parse(raw));
          if (!result.success) return send(400, { error: 'Revisa las propiedades del mapa' });
          const current = readFileSync(path, 'utf8');
          if (req.headers['if-match'] !== revision(current))
            return send(409, { error: 'El archivo cambió en disco. Exporta tu copia y recarga.' });
          const next = JSON.stringify(result.data, null, 2) + '\n';
          const temp = path + '.' + randomUUID() + '.tmp';
          try {
            writeFileSync(temp, next, { flag: 'wx' });
            renameSync(temp, path);
          } finally {
            try { unlinkSync(temp); } catch { /* Ya se renombró. */ }
          }
          send(200, { revision: revision(next) });
        } catch (err) {
          send(err instanceof SyntaxError ? 400 : 500, { error: 'No se pudo procesar el archivo local.' });
        }
      });
    }
  };
}
