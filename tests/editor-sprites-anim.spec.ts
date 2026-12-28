import { test, expect, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;
let clippedPatchPath: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s6-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s6-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  clippedPatchPath = join(folder, 's6-clipped.png');
  server = await createServer({
    configFile: false,
    plugins: [localMaps(folder, spritesFolder)],
    cacheDir: join(folder, 'cache'),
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

async function createClippedPatchPng(page: Page, path: string): Promise<void> {
  const b64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 56;
    canvas.height = 52;
    const ctx = canvas.getContext('2d')!;
    // Transparent background with opaque bars touching all four edges
    ctx.clearRect(0, 0, 56, 52);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(0, 0, 56, 52);
    ctx.fillStyle = '#ff00dd';
    ctx.fillRect(10, 8, 36, 36);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await writeFile(path, Buffer.from(b64, 'base64'));
}

test('Editor S6 · ciclo real, pausa, paso a paso, velocidad ajustable y detección de anclas/recortes', async ({
  page
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const sheetPath = join(spritesFolder, 'player_sheet.png');
  const originalSheet = await readFile(sheetPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await createClippedPatchPng(page, clippedPatchPath);

  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  await dialog.locator('.sprite-row', { hasText: 'Hoja animada · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const frameEditor = dialog.getByTestId('single-frame-editor');
  const animPreview = frameEditor.getByTestId('sprite-anim-preview');
  await expect(animPreview).toBeVisible();

  // Switch between real pose cycles defined in PlayerAnims.ts
  const clipSelect = animPreview.getByLabel('Ciclo de animación');
  await expect(clipSelect).toHaveValue('idle');
  await clipSelect.selectOption('run');
  await expect(clipSelect).toHaveValue('run');
  await expect(animPreview.getByTestId('anim-frame-counter')).toContainText('Cuadro 1/6');

  // Adjust playback speed and verify multiplier + effective FPS update
  const speedSlider = animPreview.getByLabel('Velocidad de animación');
  await speedSlider.fill('0.5');
  await expect(animPreview).toContainText('Velocidad 0.50× (8 fps)');
  await speedSlider.fill('2');
  await expect(animPreview).toContainText('Velocidad 2.00× (32 fps)');

  // Pause playback first, reset to first frame of Correr, then step forward & backward deterministically
  await animPreview.getByRole('button', { name: 'Pausar' }).click();
  await expect(animPreview.getByRole('button', { name: 'Reproducir' })).toBeVisible();
  await clipSelect.selectOption('idle');
  await clipSelect.selectOption('run');
  await expect(animPreview.getByTestId('anim-frame-counter')).toContainText('Cuadro 1/6');

  // Verify frame-by-frame stepping and wrap-around
  await animPreview.getByRole('button', { name: 'Cuadro siguiente' }).click();
  await expect(animPreview.getByTestId('anim-frame-counter')).toContainText('Cuadro 2/6');
  await animPreview.getByRole('button', { name: 'Cuadro anterior' }).click();
  await expect(animPreview.getByTestId('anim-frame-counter')).toContainText('Cuadro 1/6');
  await animPreview.getByRole('button', { name: 'Cuadro anterior' }).click();
  await expect(animPreview.getByTestId('anim-frame-counter')).toContainText('Cuadro 6/6');

  // Resuming and stepping again pauses playback automatically
  await animPreview.getByRole('button', { name: 'Reproducir' }).click();
  await expect(animPreview.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await animPreview.getByRole('button', { name: 'Cuadro siguiente' }).click();
  await expect(animPreview.getByRole('button', { name: 'Reproducir' })).toBeVisible();

  // Verify anchor & foot guides are visible and toggleable
  const origCell = animPreview.getByTestId('anim-original-cell');
  await expect(origCell.locator('.foot-guide')).toBeVisible();
  await expect(origCell.locator('.anchor-guide')).toBeVisible();
  await animPreview.getByLabel('Anclas y bordes').uncheck();
  await expect(origCell.locator('.foot-guide')).toHaveCount(0);
  await animPreview.getByLabel('Anclas y bordes').check();
  await expect(origCell.locator('.foot-guide')).toBeVisible();

  // Import an edge-touching image into Reposo #0 (with chroma-key off so all 4 edges stay opaque)
  await frameEditor.getByLabel('Buscar cuadro').fill('Reposo #0');
  await frameEditor.locator('[data-frame-id="0"]').click();
  await frameEditor.getByLabel('Chroma-key').uncheck();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(clippedPatchPath);

  await expect(animPreview.getByTestId('anim-edge-warning')).toContainText('Posible recorte');
  await expect(animPreview.getByTestId('anim-proposal-cell')).toHaveClass(/edge-hit-left/);
  await expect(animPreview.getByTestId('anim-proposal-cell')).toHaveClass(/edge-hit-right/);
  await expect(animPreview.getByTestId('anim-proposal-cell')).toHaveClass(/edge-hit-top/);
  await expect(animPreview).toContainText('Ajusta la escala o posición antes de guardar para evitar recortes.');

  // Verify atlas cycles on funcionarios.png
  await dialog.locator('.sprite-row', { hasText: 'Atlas · Funcionarios' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const atlasAnim = frameEditor.getByTestId('sprite-anim-preview');
  await expect(atlasAnim).toBeVisible();
  await atlasAnim.getByLabel('Ciclo de animación').selectOption('minion_cajero');
  await expect(atlasAnim.getByTestId('anim-frame-counter')).toContainText('/4');

  // Original sprites on disk remain completely untouched
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);
  expect(errors).toEqual([]);
});
