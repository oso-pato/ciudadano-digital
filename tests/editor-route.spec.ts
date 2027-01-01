import { test, expect, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { diagnoseRoute } from '../editor/routeDiagnose';
import { mapSchema } from '../src/data/levelDefs/mapSchema';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-route-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-route-sprites-'));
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

async function openEditor(page: Page) {
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
}

test('Editor · diagnostica saltos inalcanzables y lleva al tramo', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const originalText = await readFile(join(folder, 'derechos_reales.json'), 'utf8');
  const original = mapSchema.parse(JSON.parse(originalText));
  expect(diagnoseRoute('derechos_reales', original)).toEqual([]);

  const raised = structuredClone(original);
  raised.platforms[3] = { ...raised.platforms[3], y: 80 };
  const issues = diagnoseRoute('derechos_reales', raised);
  expect(issues.length).toBeGreaterThan(0);
  expect(issues[0]?.reason).toMatch(/Salto demasiado alto|Hueco de|No hay salto/);

  await openEditor(page);
  await expect(page.getByTestId('route-ok')).toBeVisible();
  await expect(page.getByTestId('route-issue')).toHaveCount(0);

  await page.getByTestId('map').locator('[data-key="platforms3"]').click();
  await page.getByLabel('Y', { exact: true }).fill('80');
  await page.getByLabel('Y', { exact: true }).blur();
  await expect(page.getByTestId('route-issue').first()).toBeVisible();
  await expect(page.getByTestId('route-panel')).toContainText(/Salto demasiado alto|Hueco de|No hay salto/);

  await page.getByRole('button', { name: 'Ir al tramo' }).first().click();
  await expect(page.getByLabel('Y', { exact: true })).toHaveValue('80');

  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('route-ok')).toBeVisible();
  await expect(page.getByTestId('route-issue')).toHaveCount(0);
  expect(await readFile(join(folder, 'derechos_reales.json'), 'utf8')).toBe(originalText);
  expect(errors).toEqual([]);
});
