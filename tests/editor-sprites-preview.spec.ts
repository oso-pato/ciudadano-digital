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
let distinctPatchPath: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s4-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s4-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  distinctPatchPath = join(folder, 's4-distinct.png');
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

async function createDistinctPatchPng(page: Page, path: string): Promise<void> {
  const b64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 56;
    canvas.height = 52;
    const ctx = canvas.getContext('2d')!;
    // Vivid neon green + magenta block unmistakably different from original pixel art
    ctx.fillStyle = '#00ff22';
    ctx.fillRect(4, 2, 48, 48);
    ctx.fillStyle = '#ff00dd';
    ctx.fillRect(14, 10, 28, 28);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await writeFile(path, Buffer.from(b64, 'base64'));
}

async function sampleGameViewSpawnArea(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="game-view-canvas"] canvas');
    if (!canvas) throw new Error('No GameView canvas');
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    // Sample left portion of the stage where the player spawns in derechos_reales
    ctx.drawImage(canvas, 0, canvas.height - 180, 160, 160, 0, 0, 160, 160);
    return Array.from(ctx.getImageData(0, 0, 160, 160).data);
  });
}

function countBrightGreenPixels(rgba: number[]): number {
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 1] > 210 && rgba[i] < 60 && rgba[i + 2] < 90 && rgba[i + 3] > 200) {
      count++;
    }
  }
  return count;
}

async function waitForGameViewReady(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="game-view-canvas"] canvas');
          return canvas?.dataset.level ?? '';
        }),
      { timeout: 15000 }
    )
    .toBe('derechos_reales');
}

test('Editor S4 · compara a escala real, anima, previsualiza sin escribir y refresca lienzo y Probar al guardar o restaurar', async ({
  page
}) => {
  const errors: string[] = [];
  const requestedSheetUrls: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('request', (req) => {
    const reqUrl = req.url();
    if (reqUrl.includes('player_sheet.png')) requestedSheetUrls.push(reqUrl);
  });

  const sheetPath = join(spritesFolder, 'player_sheet.png');
  const originalSheet = await readFile(sheetPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await waitForGameViewReady(page);
  await createDistinctPatchPng(page, distinctPatchPath);

  // Set a marker on window to prove the tab is never reloaded during save/restore
  await page.evaluate(() => {
    (window as unknown as Record<string, string>).__S4_NO_RELOAD__ = 'alive';
  });

  // Make an unsaved draft edit (nudge spawn/selection is not persistent; click a platform tool or duplicate)
  const beforePixels = await sampleGameViewSpawnArea(page);
  const beforeGreen = countBrightGreenPixels(beforePixels);

  // Open Sprites -> player_sheet.png -> Un solo cuadro -> Reposo #0
  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  await dialog.locator('.sprite-row', { hasText: 'Hoja animada · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const frameEditor = dialog.getByTestId('single-frame-editor');
  await expect(frameEditor).toBeVisible();

  await frameEditor.getByLabel('Buscar cuadro').fill('Reposo #0');
  await frameEditor.locator('[data-frame-id="0"]').click();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(distinctPatchPath);

  // Verify animation preview widget + pause/play + real 1:1 scale toggle
  const animPreview = frameEditor.getByTestId('sprite-anim-preview');
  await expect(animPreview).toBeVisible();
  const toggleBtn = animPreview.getByRole('button', { name: 'Pausar' });
  await expect(toggleBtn).toBeVisible();
  await toggleBtn.click();
  await expect(animPreview.getByRole('button', { name: 'Reproducir' })).toBeVisible();

  await animPreview.getByLabel('Escala real 1:1').check();
  const realScaleImg = animPreview.locator('img').first();
  const box = await realScaleImg.boundingBox();
  expect(box).not.toBeNull();
  expect(Math.round(box!.width)).toBe(56);
  expect(Math.round(box!.height)).toBe(52);

  // Preview on the live stage WITHOUT saving to disk
  await frameEditor.getByRole('button', { name: 'Probar en escenario' }).click();
  await expect(dialog).toHaveCount(0);
  const banner = page.getByTestId('sprite-preview-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('player_sheet.png');
  await waitForGameViewReady(page);

  await expect
    .poll(async () => countBrightGreenPixels(await sampleGameViewSpawnArea(page)), { timeout: 10000 })
    .toBeGreaterThan(beforeGreen + 80);

  // Disk file MUST remain untouched
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);

  // Launch playable Probar iframe from the banner (still no disk write)
  await banner.getByRole('button', { name: 'Probar jugable' }).click();
  const iframe = page.locator('iframe[title="Vista jugable"]');
  await expect(iframe).toBeVisible();
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await expect(iframe).toHaveCount(0);
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);

  // Cancel preview -> returns canvas to original sprite, disk still untouched
  await banner.getByRole('button', { name: 'Cancelar vista previa' }).click();
  await expect(banner).toHaveCount(0);
  await waitForGameViewReady(page);
  await expect
    .poll(async () => countBrightGreenPixels(await sampleGameViewSpawnArea(page)), { timeout: 10000 })
    .toBeLessThanOrEqual(beforeGreen + 20);
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);

  // Now create an unsaved map edit (select first platform and nudge right via keyboard)
  await page.locator('[data-key]').nth(1).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('footer')).toContainText('Sin guardar');

  // Re-open Sprites, apply and SAVE the distinct frame
  await page.getByRole('button', { name: /Sprites/i }).click();
  await expect(dialog).toBeVisible();
  await dialog.locator('.sprite-row', { hasText: 'Hoja animada · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  await frameEditor.getByLabel('Buscar cuadro').fill('Reposo #0');
  await frameEditor.locator('[data-frame-id="0"]').click();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(distinctPatchPath);
  requestedSheetUrls.length = 0;

  await frameEditor.getByRole('button', { name: 'Confirmar cambio de cuadro' }).click();
  await expect(dialog.getByText(/Cuadro Reposo #0 .* guardado en player_sheet\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).not.toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // Confirm no reload, unsaved map draft preserved, and GameView refreshed with cache-busting
  expect(await page.evaluate(() => (window as unknown as Record<string, string>).__S4_NO_RELOAD__)).toBe('alive');
  await expect(page.locator('footer')).toContainText('Sin guardar');
  await waitForGameViewReady(page);
  expect(requestedSheetUrls.some((u) => u.includes('?v=1'))).toBe(true);
  await expect
    .poll(async () => countBrightGreenPixels(await sampleGameViewSpawnArea(page)), { timeout: 10000 })
    .toBeGreaterThan(beforeGreen + 80);

  // Open Probar after saving -> uses cache-busted URL too
  requestedSheetUrls.length = 0;
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(iframe).toBeVisible();
  await expect
    .poll(() => requestedSheetUrls.some((u) => u.includes('?v=1')), { timeout: 10000 })
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(iframe).toHaveCount(0);

  // Restore original and verify disk + GameView + draft preserved + no reload
  await page.getByRole('button', { name: /Sprites/i }).click();
  await expect(dialog).toBeVisible();
  await dialog.locator('.sprite-row', { hasText: 'Hoja animada · Ciudadano' }).click();
  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de player_sheet\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, string>).__S4_NO_RELOAD__)).toBe('alive');
  await expect(page.locator('footer')).toContainText('Sin guardar');
  await waitForGameViewReady(page);
  await expect
    .poll(async () => countBrightGreenPixels(await sampleGameViewSpawnArea(page)), { timeout: 10000 })
    .toBeLessThanOrEqual(beforeGreen + 20);

  expect(errors).toEqual([]);
});
