import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { arenaCutX, restoreSavedExtent } from '../editor/extend';
import { generateStretch } from '../editor/generateStretch';
import { checkRoute } from '../editor/routeCheck';
import { mapIds, mapSchema, type LevelMap } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_WORLD_WIDTH } from '../src/data/levelDefs/mapWorld';
import type { GameDebugState } from '../src/types/game';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-stretch-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-stretch-sprites-'));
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

function beforeCut<T extends { x: number }>(list: T[] | undefined, cutX: number): T[] {
  return (list ?? []).filter((item) => item.x < cutX);
}

function shifted<T extends { x: number }>(list: T[] | undefined, cutX: number, extra: number): T[] {
  return (list ?? []).filter((item) => item.x >= cutX).map((item) => ({ ...item, x: item.x + extra }));
}

function expectPreserved(original: LevelMap, generated: LevelMap, cutX: number, extra: number) {
  expect(generated.spawnX).toBe(original.spawnX);
  expect(generated.spawnY).toBe(original.spawnY);
  expect(beforeCut(generated.platforms, cutX)).toEqual(beforeCut(original.platforms, cutX));
  expect(beforeCut(generated.tokens, cutX)).toEqual(beforeCut(original.tokens, cutX));
  expect(beforeCut(generated.hazards, cutX)).toEqual(beforeCut(original.hazards, cutX));
  expect(beforeCut(generated.minions, cutX)).toEqual(beforeCut(original.minions, cutX));
  expect(beforeCut(generated.stampPresses, cutX)).toEqual(beforeCut(original.stampPresses, cutX));
  expect(beforeCut(generated.boostPads, cutX)).toEqual(beforeCut(original.boostPads, cutX));
  expect(beforeCut(generated.trafficLights, cutX)).toEqual(beforeCut(original.trafficLights, cutX));
  expect(beforeCut(generated.conveyors, cutX)).toEqual(beforeCut(original.conveyors, cutX));
  for (const item of shifted(original.platforms, cutX, extra)) {
    expect(generated.platforms).toContainEqual(item);
  }
}

async function openImpuestos(page: Page) {
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
}

async function reachBoss(page: Page, frame: Frame, triggerX: number) {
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

test('Generar tramo · semillas, extremos y recorrido previo', async () => {
  for (const id of mapIds) {
    const template = mapSchema.parse(JSON.parse(await readFile(join(folder, id + '.json'), 'utf8')));
    const cutX = arenaCutX(id, template);
    const seeds = [1, 7, 21];
    const maps = seeds.map((seed) => generateStretch(id, template, { extraPx: 400, difficulty: 2, seed }));
    for (const [index, map] of maps.entries()) {
      expect(generateStretch(id, template, { extraPx: 400, difficulty: 2, seed: seeds[index] })).toEqual(map);
      expect(checkRoute(id, map)).toEqual({ ok: true });
      expect(map.worldWidth).toBe(DEFAULT_WORLD_WIDTH + 400);
      expectPreserved(template, map, cutX, 400);
      expect(map.platforms.length).toBeGreaterThan(template.platforms.length);
      expect(restoreSavedExtent(map, template, cutX)).toEqual(template);
    }
    expect(JSON.stringify(maps[0])).not.toEqual(JSON.stringify(maps[1]));
  }
});

test('Editor · generar tramo, cancelar, aceptar, deshacer y guardar', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const path = join(folder, 'impuestos.json');
  const originalText = await readFile(path, 'utf8');
  const original = mapSchema.parse(JSON.parse(originalText));
  const generated = generateStretch('impuestos', original, { extraPx: 400, difficulty: 2, seed: 1 });

  await openImpuestos(page);
  await page.getByRole('button', { name: 'Extender nivel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Extender nivel' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Longitud de extensión (px)')).toHaveValue('400');
  await expect(dialog.getByLabel('Dificultad del tramo')).toHaveValue('2');
  await expect(dialog.getByLabel('Semilla del tramo')).toHaveValue('1');
  await dialog.getByLabel('Dificultad del tramo').fill('9');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await dialog.getByRole('button', { name: 'Restaurar longitud original' }).click();
  await expect(dialog.getByLabel('Dificultad del tramo')).toHaveValue('2');

  await dialog.getByRole('button', { name: 'Generar tramo' }).click();
  await expect(dialog.getByRole('button', { name: 'Aceptar' })).toBeVisible();
  await expect(page.getByTestId('stretch-preview')).toBeVisible();
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 3200, { timeout: 15000 });
  expect(await readFile(path, 'utf8')).toEqual(originalText);

  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('stretch-preview')).toHaveCount(0);
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(original.platforms.length);
  expect(await readFile(path, 'utf8')).toEqual(originalText);

  await page.getByRole('button', { name: 'Extender nivel' }).click();
  await dialog.getByRole('button', { name: 'Generar tramo' }).click();
  await expect(dialog.getByText('Tramo generado · semilla 1')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(generated.platforms.length);
  await dialog.getByRole('button', { name: 'Regenerar' }).click();
  const regenerated = generateStretch('impuestos', original, { extraPx: 400, difficulty: 2, seed: 2 });
  await expect(dialog.getByText('Tramo generado · semilla 2')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(regenerated.platforms.length);
  await dialog.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('impuestos');
  await page.getByRole('button', { name: 'Volver al editor · Esc' }).click({ timeout: 10000 });
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Aceptar' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Aceptar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Sin guardar')).toBeVisible();
  expect(await readFile(path, 'utf8')).toEqual(originalText);
  await expect(page.getByText('3200 × 540 px')).toBeVisible();

  await page.keyboard.press('Control+z');
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(original.platforms.length);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByText('3200 × 540 px')).toBeVisible();

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved).toEqual(regenerated);
  expect(saved.platforms[0].x).toBe(original.platforms[0].x);
  expect(saved.spawnX).toBe(original.spawnX);

  await page.reload();
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByText('3200 × 540 px')).toBeVisible();

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  const frame = page.frames()[1]!;
  await expect.poll(() => frame.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('impuestos');
  await reachBoss(page, frame, 2360);
  expect((await frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState)).playerX).toBeGreaterThan(2200);
  expect(errors).toEqual([]);
});

test('Editor · restaurar extensión y ancho tras generar el tramo', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const path = join(folder, 'impuestos.json');
  const sourceText = await readFile('src/data/levelDefs/maps/impuestos.json', 'utf8');
  await writeFile(path, sourceText);
  const original = mapSchema.parse(JSON.parse(sourceText));

  await openImpuestos(page);
  await page.getByRole('button', { name: 'Extender nivel' }).click();
  const dialog = page.getByRole('dialog', { name: 'Extender nivel' });
  await dialog.getByRole('button', { name: 'Generar tramo' }).click();
  await dialog.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).not.toHaveCount(original.platforms.length);

  await page.getByRole('button', { name: 'Restaurar extensión original' }).click();
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(original.platforms.length);
  await expect(page.getByTestId('map').locator('[data-key^="tokens"]')).toHaveCount(original.tokens.length);
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveJSProperty('width', 2800, { timeout: 15000 });

  await page.getByRole('button', { name: 'Extender nivel' }).click();
  await dialog.getByRole('button', { name: 'Extender', exact: true }).click();
  await expect(page.getByText('3200 × 540 px')).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar ancho original' }).click();
  await expect(page.getByText('2800 × 540 px')).toBeVisible();
  await expect(page.getByTestId('map').locator('[data-key^="platforms"]')).toHaveCount(original.platforms.length);
  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 })
    .toBe('impuestos');
  expect(errors).toEqual([]);
});
