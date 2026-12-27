import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

export function copyCustomMaps(folder = resolve('src/data/levelDefs/maps')): Plugin {
  let outDir = resolve('dist/level-maps');
  return {
    name: 'copy-custom-maps',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.build.outDir, 'level-maps');
    },
    closeBundle() {
      mkdirSync(resolve(outDir, 'custom'), { recursive: true });
      const catalog = resolve(folder, 'catalog.json');
      if (existsSync(catalog)) cpSync(catalog, resolve(outDir, 'catalog.json'));
      const custom = resolve(folder, 'custom');
      if (existsSync(custom)) cpSync(custom, resolve(outDir, 'custom'), { recursive: true });
    }
  };
}
