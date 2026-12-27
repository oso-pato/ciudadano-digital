import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import type { GameDebugState } from '../src/types/game';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-world-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-world-sprites-'));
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

async function reachGargoyle(page: Page, state: Page | Frame = page): Promise<void> {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyJ');
  const deadline = Date.now() + 28000;
  try {
    while (Date.now() < deadline) {
      const st = await state.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossActive) return;
      if (st.status === 'defeat') {
        await page.keyboard.up('ArrowRight');
        await page.keyboard.up('KeyJ');
        await page.keyboard.press('KeyR');
        await page.waitForTimeout(200);
        await page.keyboard.down('ArrowRight');
        await page.keyboard.down('KeyJ');
        continue;
      }
      const x = st.playerX;
      if ((x >= 820 && x <= 915) || (x >= 1740 && x <= 1835)) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(80);
        await page.keyboard.press('ShiftLeft');
      } else if (
        (x >= 220 && x <= 310) || (x >= 440 && x <= 530) || (x >= 680 && x <= 780) ||
        (x >= 1020 && x <= 1120) || (x >= 1540 && x <= 1655)
      ) {
        await page.keyboard.press('Space');
      }
      await page.waitForTimeout(75);
    }
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('KeyJ');
  }
  const last = await state.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  throw new Error(`No se alcanzó al jefe (x=${last.playerX}, status=${last.status}, boss=${last.bossActive})`);
}

test('Mapa antiguo · 2800 px, reinicio y acceso al jefe', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const raw = JSON.parse(await readFile('src/data/levelDefs/maps/impuestos.json', 'utf8')) as { worldWidth?: number };
  expect(raw.worldWidth).toBeUndefined();
  expect(mapSchema.parse(raw).worldWidth).toBe(DEFAULT_WORLD_WIDTH);

  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit1');
  await page.waitForFunction(() =>
    window.__GAME_DEBUG__?.scene === 'LevelScene' && window.__GAME_DEBUG__?.levelId === 'impuestos');
  await reachGargoyle(page);
  expect((await page.evaluate(() => window.__GAME_DEBUG__!)).bossActive).toBe(true);
  await page.keyboard.press('KeyR');
  await page.waitForFunction(() =>
    window.__GAME_DEBUG__?.status === 'playing' && (window.__GAME_DEBUG__?.playerX ?? 999) < 150);
  await reachGargoyle(page);
  expect((await page.evaluate(() => window.__GAME_DEBUG__!)).bossActive).toBe(true);
  expect(errors).toEqual([]);
});

test('Editor · ancho 4200 px, deshacer, persistencia, reinicio y jefe', async ({ page, request }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const path = join(folder, 'impuestos.json');
  const original = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(original.worldWidth).toBe(DEFAULT_WORLD_WIDTH);
  const endpoint = url + 'api/maps/impuestos';
  const { revision } = await (await request.get(endpoint)).json();
  const headers = { Origin: new URL(url).origin, 'If-Match': revision };
  expect((await request.put(endpoint, { headers, data: { ...original, worldWidth: 1000 } })).status()).toBe(400);
  expect((await request.put(endpoint, { headers, data: { ...original, spawnX: 3000 } })).status()).toBe(400);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  const canvas = page.getByTestId('game-view-canvas').locator('canvas');
  await expect(canvas).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
  await expect(canvas).toHaveJSProperty('width', 2800);
  await expect(page.getByText('2800 × 540 px')).toBeVisible();

  await page.getByLabel('Ancho del mapa (px)').fill('4200');
  await page.getByLabel('Ancho del mapa (px)').press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByText('4200 × 540 px')).toBeVisible();
  await expect(canvas).toHaveJSProperty('width', 4200, { timeout: 15000 });
  await page.keyboard.press('Control+z');
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByText('4200 × 540 px')).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar ancho original' }).click();
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await page.getByLabel('Ancho del mapa (px)').fill('4200');
  await page.getByLabel('Ancho del mapa (px)').press('Enter');
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveJSProperty('width', 4200, { timeout: 15000 });

  const wide = {
    ...original,
    worldWidth: 4200,
    platforms: [...original.platforms, { x: 3500, y: 516, width: 1400, height: 48 }]
  };
  expect(mapSchema.parse(wide).worldWidth).toBe(4200);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved.worldWidth).toBe(4200);

  const next = await (await request.get(endpoint)).json();
  expect((await request.put(endpoint, {
    headers: { Origin: new URL(url).origin, 'If-Match': next.revision },
    data: wide
  })).status()).toBe(200);
  await page.reload();
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 4200, { timeout: 15000 });
  await expect(page.getByText('4200 × 540 px')).toBeVisible();

  await page.getByRole('button', { name: 'Probar' }).click();
  const play = page.frameLocator('iframe');
  await expect(page.locator('iframe')).toBeVisible();
  await play.locator('canvas').click();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('impuestos');
  const game = page.frames()[1]!;
  await reachGargoyle(page, game);
  expect(await game.evaluate(() => window.__GAME_DEBUG__?.bossActive)).toBe(true);
  expect(await game.evaluate(() => window.__GAME_DEBUG__?.playerX ?? 0)).toBeGreaterThan(3300);
  await page.keyboard.press('KeyR');
  await expect.poll(() => game.evaluate(() => window.__GAME_DEBUG__?.playerX ?? 999), { timeout: 5000 })
    .toBeLessThan(150);
  await reachGargoyle(page, game);
  expect(await game.evaluate(() => window.__GAME_DEBUG__?.bossActive)).toBe(true);
  expect(errors).toEqual([]);
});
