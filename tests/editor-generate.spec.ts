import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { generateMap } from '../editor/generate';
import { checkRoute } from '../editor/routeCheck';
import { mapIds, mapSchema } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import type { GameDebugState } from '../src/types/game';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-generate-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-generate-sprites-'));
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

async function openImpuestos(page: Page) {
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
}

async function reachGeneratedBoss(page: Page, frame: Frame, triggerX: number) {
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('KeyJ');
  const deadline = Date.now() + 40000;
  let lastX = 0;
  let stall = 0;
  try {
    while (Date.now() < deadline) {
      const st = await frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
      if (st.bossActive || st.playerX >= triggerX) return;
      if (st.status === 'defeat') {
        await page.keyboard.up('ArrowRight');
        await page.keyboard.up('KeyJ');
        await page.keyboard.press('KeyR');
        await page.waitForTimeout(200);
        await page.keyboard.down('ArrowRight');
        await page.keyboard.down('KeyJ');
        continue;
      }
      stall = st.playerX <= lastX + 3 ? stall + 1 : 0;
      lastX = st.playerX;
      if (stall >= 3 || Math.round(st.playerX) % 160 < 18) {
        await page.keyboard.press('Space');
        if (stall >= 3) await page.keyboard.press('ShiftLeft');
        stall = 0;
      }
      await page.waitForTimeout(70);
    }
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('KeyJ');
  }
  const last = await frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  throw new Error(`No se alcanzó al jefe (x=${last.playerX}, status=${last.status}, boss=${last.bossActive})`);
}

test('Generador · semillas, ruta viable y plantillas', async () => {
  for (const id of mapIds) {
    const template = mapSchema.parse(JSON.parse(await readFile(join(folder, id + '.json'), 'utf8')));
    const seeds = [1, 7, 21, 84];
    const maps = seeds.map((seed) => generateMap(id, template, { length: 2800, difficulty: 2, seed }));
    for (const [index, map] of maps.entries()) {
      expect(generateMap(id, template, { length: 2800, difficulty: 2, seed: seeds[index] })).toEqual(map);
      expect(checkRoute(id, map)).toEqual({ ok: true });
      expect(map.worldWidth).toBe(DEFAULT_WORLD_WIDTH);
      expect(map.spawnX).toBe(template.spawnX);
      expect(map.platforms.some((platform) => platform.x >= 1900)).toBe(true);
      expect(map.tokens.length).toBeGreaterThan(0);
      expect(map.minions.length).toBeGreaterThan(0);
      expect(map.hazards.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(maps[0])).not.toEqual(JSON.stringify(maps[1]));
    const wide = generateMap(id, template, { length: 3600, difficulty: 1, seed: 5 });
    expect(wide.worldWidth).toBe(3600);
    expect(checkRoute(id, wide).ok).toBe(true);
  }
});

test('Editor · generar recorrido, deshacer, guardar y jugar', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const path = join(folder, 'impuestos.json');
  const originalText = await readFile(path, 'utf8');
  const original = mapSchema.parse(JSON.parse(originalText));
  const generated = generateMap('impuestos', original, { length: 2800, difficulty: 1, seed: 7 });

  await openImpuestos(page);
  await page.getByRole('button', { name: 'Generar recorrido' }).click();
  const dialog = page.getByRole('dialog', { name: 'Generar recorrido' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Longitud del recorrido (px)')).toHaveValue('2800');
  await expect(dialog.getByLabel('Dificultad')).toHaveValue('2');
  await expect(dialog.getByLabel('Semilla')).toHaveValue('1');
  await dialog.getByLabel('Longitud del recorrido (px)').fill('1000');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: 'Restaurar valores originales' }).click();
  await expect(dialog.getByLabel('Longitud del recorrido (px)')).toHaveValue('2800');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  expect(await readFile(path, 'utf8')).toEqual(originalText);

  await page.getByRole('button', { name: 'Generar recorrido' }).click();
  await dialog.getByLabel('Dificultad').fill('1');
  await dialog.getByLabel('Semilla').fill('7');
  await dialog.getByRole('button', { name: 'Generar', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Sin guardar')).toBeVisible();
  expect(await readFile(path, 'utf8')).toEqual(originalText);
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(generated.platforms.length);

  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(original.platforms.length);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(generated.platforms.length);

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved).toEqual(generated);

  await page.reload();
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(generated.platforms.length);

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('impuestos');
  const frame = page.frames()[1]!;
  await reachGeneratedBoss(page, frame, 1960);
  expect((await frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState)).playerX).toBeGreaterThan(1800);
  expect(errors).toEqual([]);
});
