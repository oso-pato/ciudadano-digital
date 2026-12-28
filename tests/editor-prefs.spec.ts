import { test, expect, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { DEFAULT_PREFS, PREFS_KEY } from '../editor/prefs';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-prefs-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-prefs-sprites-'));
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

async function setPref(page: Page, label: string, value: string) {
  const input = page.getByLabel(label);
  await input.fill(value);
  await input.blur();
}

test('Editor · preferencias de cuadrícula, zoom, ajuste y atajos', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const original = await readFile(join(folder, 'derechos_reales.json'), 'utf8');
  await page.goto(url + 'editor.html');
  const stage = page.getByTestId('map');
  await expect(stage).toBeVisible({ timeout: 15000 });

  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue(String(DEFAULT_PREFS.gridSize));
  await expect(page.getByLabel('Ajuste (px)')).toHaveValue(String(DEFAULT_PREFS.snapSize));
  await expect(page.getByLabel('Zoom inicial (%)')).toHaveValue(String(DEFAULT_PREFS.zoomDefault));
  await expect(page.getByLabel('Atajo Cuadrícula')).toHaveValue(DEFAULT_PREFS.shortcuts.grid);
  await expect(page.getByRole('button', { name: '100%' })).toBeVisible();

  await setPref(page, 'Cuadrícula (px)', '2');
  await expect(page.getByRole('alert')).toContainText('Cuadrícula');
  await page.getByRole('alert').getByRole('button').click();
  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue('16');

  await page.getByTitle(/Cuadrícula/).click();
  await expect(page.getByTestId('grid-pattern')).toHaveAttribute('width', '16');
  await setPref(page, 'Cuadrícula (px)', '32');
  await expect(page.getByTestId('grid-pattern')).toHaveAttribute('width', '32');

  await page.keyboard.press('Control+z');
  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue('16');
  await expect(page.getByTestId('grid-pattern')).toHaveAttribute('width', '16');
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue('32');

  await page.getByLabel('Ajuste al abrir').check();
  await setPref(page, 'Ajuste (px)', '32');
  await page.getByRole('button', { name: 'Plataforma', exact: true }).click();
  const box = (await stage.boundingBox())!;
  await page.mouse.click(box.x + 100, box.y + 180);
  const added = stage.locator('[data-key^="platforms"]').last();
  await added.click();
  const placedX = Number(await page.getByLabel('X', { exact: true }).inputValue());
  expect(placedX % 32).toBe(0);

  await setPref(page, 'Zoom inicial (%)', '150');
  await expect(page.getByRole('button', { name: '150%' })).toBeVisible();
  await expect.poll(async () => (await stage.boundingBox())!.width).toBe(4200);

  const shortcut = page.getByLabel('Atajo Cuadrícula');
  await shortcut.click();
  await page.keyboard.press('h');
  await shortcut.blur();
  await expect(shortcut).toHaveValue('h');
  await page.locator('body').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('g');
  await expect(page.getByTestId('grid-pattern')).toHaveCount(1);
  await page.keyboard.press('h');
  await expect(page.getByTestId('grid-pattern')).toHaveCount(0);

  await page.getByRole('button', { name: 'Restaurar preferencias originales' }).click();
  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue('16');
  await expect(page.getByLabel('Atajo Cuadrícula')).toHaveValue('g');
  await expect(page.getByRole('button', { name: '100%' })).toBeVisible();

  await setPref(page, 'Cuadrícula (px)', '24');
  await page.reload();
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel('Cuadrícula (px)')).toHaveValue('24');
  const stored = await page.evaluate((key) => localStorage.getItem(key), PREFS_KEY);
  expect(stored).toContain('"gridSize":24');
  expect(await readFile(join(folder, 'derechos_reales.json'), 'utf8')).toBe(original);

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe[title="Vista jugable"]')).toBeVisible();
  const frame = page.frames()[1]!;
  await expect.poll(() => frame.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('derechos_reales');
  expect(errors).toEqual([]);
});
