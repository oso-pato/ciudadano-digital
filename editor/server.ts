import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { mapIds } from '../src/data/levelDefs/mapSchema';
import { handleMapsRequest } from './mapLibrary';
import { SPRITE_BY_FILE } from './spriteMeta';
import { createSpriteMiddleware } from './spriteServer';

export function localMaps(folder = resolve('src/data/levelDefs/maps'), spritesDir = resolve('public/assets/sprites')): Plugin {
  return {
    name: 'local-level-editor',
    apply: 'serve',
    handleHotUpdate({ file }) {
      if (mapIds.some(id => file === resolve(folder, id + '.json'))) return [];
      if (file === resolve(folder, 'catalog.json') || file.startsWith(resolve(folder, 'custom'))) return [];
    },
    configureServer(server) {
      server.middlewares.use('/assets/sprites', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const rel = (req.url ?? '').split('?')[0].replace(/^\/+/, '');
        const entry = SPRITE_BY_FILE.get(rel);
        if (!entry) return next();
        const full = resolve(spritesDir, entry.file);
        if (!existsSync(full)) return next();
        res.writeHead(200, { 'Content-Type': entry.mime, 'Cache-Control': 'no-store' });
        res.end(req.method === 'HEAD' ? undefined : readFileSync(full));
      });
      server.middlewares.use('/api/sprites', createSpriteMiddleware(spritesDir));
      server.middlewares.use('/api/maps', async (req, res) => {
        const send = (code: number, body: object) => {
          res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify(body));
        };
        await handleMapsRequest(folder, req, send);
      });
    }
  };
}
