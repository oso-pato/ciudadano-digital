import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapIds, mapSchema } from '../src/data/levelDefs/mapSchema';

import { LEVELS } from '../src/data/levels';
import { buildCustomLevel } from '../src/data/customMaps';
import { applyMapToLevel } from '../src/data/levelDefs/mapWorld';

test('Una copia de una plantilla ampliada desplaza la arena una sola vez', () => {
  const base = LEVELS.derechos_reales;
  const map = { worldWidth: 4200, spawnX: 90, spawnY: 420, platforms: base.platforms,
    hazards: [], tokens: [], minions: [] };
  const template = applyMapToLevel(base, { ...map, stampPresses: base.stampPresses });
  const copy = buildCustomLevel({ id:'copia', title:'Copia', template:'derechos_reales' }, map, template, 10);
  expect(copy.boss.arenaRightX).toBe(4180);
  expect(copy.boss.registrySeal?.folioSpawns).toEqual(template.boss.registrySeal?.folioSpawns);
  expect(copy.stampPresses).toBeUndefined();
});

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;
let previewServer: PreviewServer | undefined;
let distCopy: string;

const hash = (raw: string) => createHash('sha256').update(raw).digest('hex');

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-library-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-library-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  server = await createServer({
    configFile: false, plugins: [localMaps(folder, spritesFolder)], cacheDir: join(folder, 'cache'),
    server: { port: 0, host: '127.0.0.1', cors: false }
  });
  await server.listen();
  url = server.resolvedUrls!.local[0];
});

test.afterAll(async () => {
  await previewServer?.close();
  await server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
  if (spritesFolder) await rm(spritesFolder, { recursive: true, force: true });
  if (distCopy) await rm(distCopy, { recursive: true, force: true });
});

async function originalHashes() {
  const entries = await Promise.all(mapIds.map(async id => {
    const raw = await readFile(join(folder, id + '.json'), 'utf8');
    return [id, hash(raw)] as const;
  }));
  return Object.fromEntries(entries);
}

test('Editor · crear, nombrar, duplicar y reabrir copias sin tocar los originales', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const before = await originalHashes();
  const origin = { Origin: new URL(url).origin, 'Content-Type': 'application/json' };

  expect((await request.post(url + 'api/maps', {
    headers: origin, data: { id: 'derechos_reales', title: 'Choque', template: 'derechos_reales' }
  })).status()).toBe(400);
  expect((await request.post(url + 'api/maps', {
    headers: origin, data: { id: 'Copia Folio', title: 'Mal id', template: 'derechos_reales' }
  })).status()).toBe(400);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByTitle('Nuevo mapa').click();
  const dialog = page.getByRole('dialog', { name: 'Nuevo mapa' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Identificador del mapa').fill('copia_folio');
  await dialog.getByLabel('Nombre del mapa').fill('Copia del folio');
  await dialog.getByLabel('Plantilla de jefe').selectOption('derechos_reales');
  await dialog.getByRole('button', { name: 'Crear copia' }).click();
  await expect(page.getByText('copia_folio.json')).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('game-view-canvas').locator('canvas'))
    .toHaveAttribute('data-level', 'copia_folio', { timeout: 15000 });

  expect((await request.post(url + 'api/maps', {
    headers: origin, data: { id: 'copia_folio', title: 'Otra', template: 'derechos_reales' }
  })).status()).toBe(409);

  await page.getByTitle('Nombrar mapa').click();
  const rename = page.getByRole('dialog', { name: 'Nombrar mapa' });
  await rename.getByLabel('Nombre del mapa').fill('Folio independiente');
  await rename.getByRole('button', { name: 'Guardar nombre' }).click();
  await expect(page.getByLabel('Nivel')).toHaveValue('copia_folio');
  await expect(page.getByRole('option', { name: 'Folio independiente' })).toHaveCount(1);

  const stage = page.getByTestId('map');
  await page.getByRole('button', { name: 'Plataforma', exact: true }).dragTo(stage, { targetPosition: { x: 360, y: 180 } });
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();

  await page.getByTitle('Duplicar mapa').click();
  const duplicate = page.getByRole('dialog', { name: 'Duplicar mapa' });
  await duplicate.getByLabel('Identificador del mapa').fill('copia_folio_2');
  await duplicate.getByLabel('Nombre del mapa').fill('Segunda copia');
  await duplicate.getByRole('button', { name: 'Crear copia' }).click();
  await expect(page.getByText('copia_folio_2.json')).toBeVisible({ timeout: 15000 });

  await page.reload();
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('copia_folio');
  await expect(page.getByText('copia_folio.json')).toBeVisible();
  await expect(page.getByRole('option', { name: 'Folio independiente' })).toHaveCount(1);
  const saved = mapSchema.parse(JSON.parse(await readFile(join(folder, 'custom', 'copia_folio.json'), 'utf8')));
  const original = mapSchema.parse(JSON.parse(await readFile(join(folder, 'derechos_reales.json'), 'utf8')));
  expect(saved.platforms.length).toBe(original.platforms.length + 1);
  const copy = mapSchema.parse(JSON.parse(await readFile(join(folder, 'custom', 'copia_folio_2.json'), 'utf8')));
  expect(copy.platforms.length).toBe(saved.platforms.length);

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('copia_folio');
  await page.keyboard.press('Escape');

  expect(await originalHashes()).toEqual(before);
  expect(errors).toEqual([]);
});

test('Juego compilado · la copia aparece en el menú y conserva la plantilla de jefe', async ({ page }) => {
  test.skip(!existsSync('dist/index.html'), 'Hace falta npm run build');
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  distCopy = await mkdtemp(join(tmpdir(), 'cd-library-dist-'));
  await cp('dist', distCopy, { recursive: true });
  await mkdir(join(distCopy, 'level-maps', 'custom'), { recursive: true });
  const source = await readFile('src/data/levelDefs/maps/derechos_reales.json', 'utf8');
  await writeFile(join(distCopy, 'level-maps', 'custom', 'copia_folio.json'), source);
  await writeFile(join(distCopy, 'level-maps', 'catalog.json'), JSON.stringify({
    version: 1,
    maps: [{ id: 'copia_folio', title: 'Copia del folio', template: 'derechos_reales' }]
  }, null, 2) + '\n');
  const originals = await Promise.all(mapIds.map(id => readFile('src/data/levelDefs/maps/' + id + '.json', 'utf8')));

  previewServer = await preview({
    configFile: false,
    build: { outDir: distCopy },
    preview: { host: '127.0.0.1', port: 0, strictPort: false }
  });
  const previewUrl = previewServer.resolvedUrls!.local[0];
  await page.goto(previewUrl);
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit6');
  await expect.poll(() => page.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('copia_folio');
  await expect.poll(() => page.evaluate(() => window.__GAME_DEBUG__?.scene)).toBe('LevelScene');
  await page.keyboard.press('KeyR');
  await expect.poll(() => page.evaluate(() => window.__GAME_DEBUG__?.levelId)).toBe('copia_folio');
  const after = await Promise.all(mapIds.map(id => readFile('src/data/levelDefs/maps/' + id + '.json', 'utf8')));
  expect(after).toEqual(originals);
  expect(errors).toEqual([]);
});
