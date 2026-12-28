import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { defaultPresentation, resolvePresentation } from '../src/data/levelDefs/presentation';
import { applyMapToLevel } from '../src/data/levelDefs/mapWorld';
import { LEVEL_TEMPLATES } from '../src/data/levelTemplates';
import type { GameDebugState } from '../src/types/gameTelemetry';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-presentation-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-presentation-sprites-'));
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

async function pixel(page: Page, x: number, y: number) {
  return page.getByTestId('game-view-canvas').locator('canvas').evaluate(async (canvas, point) => {
    const source = canvas as HTMLCanvasElement;
    const image = new Image();
    image.src = source.toDataURL();
    await image.decode();
    const copy = document.createElement('canvas');
    copy.width = source.width;
    copy.height = source.height;
    const ctx = copy.getContext('2d');
    if (!ctx) return [0, 0, 0];
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(point.x, point.y, 1, 1).data;
    return [data[0], data[1], data[2]];
  }, { x, y });
}

async function openPlay(page: Page) {
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe[title="Vista jugable"]')).toBeVisible();
  const frame = page.frames()[1]!;
  await expect.poll(() => frame.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('impuestos');
  await page.frameLocator('iframe').locator('canvas').click();
  return frame;
}

async function debug(frame: Frame) {
  return frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

test('Presentación · hereda valores del juego y rechaza rangos inválidos', async () => {
  const raw = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  expect(raw.presentation).toBeUndefined();
  expect(resolvePresentation('impuestos', raw)).toMatchObject(defaultPresentation('impuestos'));
  expect(mapSchema.safeParse({ ...raw, presentation: { farParallax: 140 } }).success).toBe(false);
  expect(mapSchema.safeParse({ ...raw, presentation: { playerScale: 20 } }).success).toBe(false);
  expect(mapSchema.safeParse({ ...raw, presentation: { playerKey: 'recurso_inventado' } }).success).toBe(false);
  const applied = applyMapToLevel(LEVEL_TEMPLATES.impuestos, {
    ...raw,
    presentation: { farParallax: 40, playerScale: 150, playerKey: 'player', farOpacity: 35 }
  });
  expect(applied.presentation).toMatchObject({ farParallax: 40, playerScale: 150, playerKey: 'player', farOpacity: 35 });
});

test('Editor · presentación, persistencia, deshacer, vista previa y Probar', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
  await expect(page.locator('[data-presentation="farParallax"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.getByLabel('Paralaje lejano (%)', { exact: true })).toHaveValue('8');
  await expect(page.getByLabel('Ciudadano · escala (%)', { exact: true })).toHaveValue('100');
  const farBefore = await pixel(page, 120, 300);
  await page.getByLabel('Opacidad lejana (%)', { exact: true }).fill('20');
  await page.getByLabel('Opacidad lejana (%)', { exact: true }).press('Enter');
  await expect(page.locator('[data-presentation="farOpacity"]')).toHaveAttribute('data-origin', 'explicit');
  await expect.poll(async () => {
    const next = await pixel(page, 120, 300);
    return next[0] + next[1] + next[2];
  }).not.toBe(farBefore[0] + farBefore[1] + farBefore[2]);
  await page.getByLabel('Paralaje lejano (%)', { exact: true }).fill('40');
  await page.getByLabel('Paralaje lejano (%)', { exact: true }).press('Enter');
  await page.getByLabel('Ciudadano · escala (%)', { exact: true }).fill('150');
  await page.getByLabel('Ciudadano · escala (%)', { exact: true }).press('Enter');
  await page.getByLabel('Ciudadano · recurso', { exact: true }).selectOption('player');
  await expect(page.locator('[data-presentation="playerKey"]')).toHaveAttribute('data-origin', 'explicit');
  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-presentation="playerKey"]')).toHaveAttribute('data-origin', 'inherited');
  await page.keyboard.press('Control+Shift+z');
  await expect(page.getByLabel('Ciudadano · recurso', { exact: true })).toHaveValue('player');
  await page.getByRole('button', { name: 'Heredar Ciudadano · recurso' }).click();
  await expect(page.locator('[data-presentation="playerKey"]')).toHaveAttribute('data-origin', 'inherited');
  await page.getByLabel('Ciudadano · recurso', { exact: true }).selectOption('player');
  await page.getByLabel('Ciudadano · tinte', { exact: true }).fill('#d23c22');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  expect(saved.presentation).toMatchObject({
    farOpacity: 20, farParallax: 40, playerScale: 150, playerKey: 'player', playerTint: 0xd23c22
  });
  const frame = await openPlay(page);
  await expect.poll(async () => (await debug(frame)).playerSheet).toBe('player');
  const state = await debug(frame);
  expect(state.playerScale).toBe(150);
  expect(state.bgFarParallax).toBe(40);
  expect(state.bgFarOpacity).toBe(20);
  expect(state.presentationFallback).toBe(false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Restaurar presentación original' }).click();
  await expect(page.locator('[data-presentation="farParallax"]')).toHaveAttribute('data-origin', 'inherited');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const restored = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  expect(restored.presentation).toBeUndefined();
  expect(errors).toEqual([]);
});
