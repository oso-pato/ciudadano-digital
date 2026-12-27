import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-extend-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-extend-sprites-'));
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
  await server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
  if (spritesFolder) await rm(spritesFolder, { recursive: true, force: true });
});

async function openImpuestos(page: import('@playwright/test').Page) {
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
}

async function extendBy(page: import('@playwright/test').Page, px: number) {
  await page.getByRole('button', { name: 'Extender nivel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Extender nivel' });
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('extend-preview')).toBeVisible();
  await dialog.getByLabel('Longitud de extensión (px)').fill(String(px));
  await expect(page.getByTestId('extend-preview')).toContainText(`INSERCIÓN · ${px} px`);
  await dialog.getByRole('button', { name: 'Extender', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

test('Editor · extender a mano, deshacer, guardar y reabrir', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const path = join(folder, 'impuestos.json');
  const original = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(original.worldWidth).toBe(DEFAULT_WORLD_WIDTH);
  const startX = original.platforms[0].x;
  const arenaFloorX = original.platforms[2].x;
  const spawnX = original.spawnX;

  await openImpuestos(page);
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 2800);

  await page.getByRole('button', { name: 'Extender nivel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Extender nivel' });
  await expect(dialog.getByLabel('Longitud de extensión (px)')).toHaveValue('400');
  await dialog.getByLabel('Longitud de extensión (px)').fill('8');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: 'Restaurar longitud original' }).click();
  await expect(dialog.getByLabel('Longitud de extensión (px)')).toHaveValue('400');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('extend-preview')).toHaveCount(0);

  await extendBy(page, 400);
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 3200, { timeout: 15000 });

  await extendBy(page, 400);
  await expect(page.getByText('3600 × 540 px')).toBeVisible();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 3600, { timeout: 15000 });

  await page.keyboard.press('Control+z');
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByText('3600 × 540 px')).toBeVisible();

  await page.getByTitle('Ver mapa completo').click();
  const stage = page.getByTestId('map');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const box = (await stage.boundingBox())!;
  await page.getByRole('button', { name: 'Plataforma', exact: true }).click();
  await page.mouse.click(box.x + box.width * (2100 / 3600), box.y + box.height * (480 / 540));
  await expect(stage.locator('[data-key="platforms' + original.platforms.length + '"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved.worldWidth).toBe(3600);
  expect(saved.spawnX).toBe(spawnX);
  expect(saved.platforms[0].x).toBe(startX);
  expect(saved.platforms[2].x).toBe(arenaFloorX + 800);
  expect(saved.platforms.at(-1)?.x).toBeGreaterThan(1900);
  expect(saved.platforms.at(-1)?.x).toBeLessThan(2700);

  await page.reload();
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByText('3600 × 540 px')).toBeVisible();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 3600, { timeout: 15000 });
  await expect(page.getByTestId('map').locator('[data-key="platforms' + original.platforms.length + '"]')).toHaveCount(1);

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('impuestos');
  expect(errors).toEqual([]);
});
