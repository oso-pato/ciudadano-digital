import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;
let origin: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s2-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s2-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  server = await createServer({
    configFile: false,
    plugins: [localMaps(folder, spritesFolder)],
    cacheDir: join(folder, 'cache'),
    server: { port: 0, host: '127.0.0.1', cors: false }
  });
  await server.listen();
  url = server.resolvedUrls!.local[0];
  origin = new URL(url).origin;
});

test.afterAll(async () => {
  await server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
  if (spritesFolder) await rm(spritesFolder, { recursive: true, force: true });
});

test('Editor S2 · guarda PNG y WebP en su formato real conservando alfa y restaura byte por byte', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const playerPath = join(spritesFolder, 'player.png');
  const shelfPath = join(spritesFolder, 'boss_shelf.webp');
  const originalPlayer = await readFile(playerPath);
  const originalShelf = await readFile(shelfPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  // 1) WebP target: import local PNG-compatible source (or WebP itself) and ensure it exports WEBP with alpha
  await dialog.locator('.sprite-row', { hasText: 'Estante del Funcionario Gárgola' }).click();
  await expect(dialog.getByText(/SE GUARDARÁ COMO WEBP/)).toBeVisible();
  await dialog.locator('input[type="file"]').setInputFiles(shelfPath);
  await expect(dialog.getByText(/NUEVO \(180×140 px · WEBP\)/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog.getByText(/Guardado boss_shelf\.webp \(180×140 px · WebP\)/)).toBeVisible();

  const savedShelf = await readFile(shelfPath);
  expect(savedShelf.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(savedShelf.subarray(8, 12).toString('ascii')).toBe('WEBP');

  // Verify saved WebP still decodes with transparency (alpha < 255) in the browser
  const shelfHasAlpha = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/webp;base64,' + b64;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  }, savedShelf.toString('base64'));
  expect(shelfHasAlpha).toBe(true);

  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de boss_shelf\.webp/)).toBeVisible();
  expect(Buffer.compare(await readFile(shelfPath), originalShelf)).toBe(0);

  // 2) PNG target: ensure it stays PNG and restores byte for byte
  await dialog.locator('.sprite-row', { hasText: 'Ciudadano Digital (Quietud)' }).click();
  await expect(dialog.getByText(/SE GUARDARÁ COMO PNG/)).toBeVisible();
  await dialog.locator('input[type="file"]').setInputFiles(playerPath);
  await expect(dialog.getByText(/NUEVO \(44×46 px · PNG\)/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog.getByText(/Guardado player\.png \(44×46 px · PNG\)/)).toBeVisible();

  const savedPlayer = await readFile(playerPath);
  expect(savedPlayer.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de player\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(playerPath), originalPlayer)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Editor S2 · el servidor rechaza formatos incompatibles, dimensiones erróneas y hojas truncadas sin tocar el original', async ({
  request
}) => {
  const playerPath = join(spritesFolder, 'player.png');
  const minionPath = join(spritesFolder, 'minion_inspector.png');
  const shelfPath = join(spritesFolder, 'boss_shelf.webp');
  const sheetPath = join(spritesFolder, 'player_sheet.png');
  const gargolaPath = join(spritesFolder, 'gargola.webp');

  const originalPlayer = await readFile(playerPath);
  const originalMinion = await readFile(minionPath);
  const originalShelf = await readFile(shelfPath);
  const originalSheet = await readFile(sheetPath);
  const originalGargola = await readFile(gargolaPath);

  // Format mismatch: WebP bytes into PNG target (both honest and spoofed header/dataUrl)
  const webpIntoPngHonest = await request.put(url + 'api/sprites/player.png', {
    headers: { Origin: origin, 'Content-Type': 'image/webp' },
    data: originalShelf
  });
  expect(webpIntoPngHonest.status()).toBe(400);

  const webpIntoPngSpoofedHeader = await request.put(url + 'api/sprites/player.png', {
    headers: { Origin: origin, 'Content-Type': 'image/png' },
    data: originalShelf
  });
  expect(webpIntoPngSpoofedHeader.status()).toBe(400);

  const webpIntoPngSpoofedDataUrl = await request.put(url + 'api/sprites/player.png', {
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    data: { dataUrl: 'data:image/png;base64,' + originalShelf.toString('base64') }
  });
  expect(webpIntoPngSpoofedDataUrl.status()).toBe(400);

  // Format mismatch: PNG bytes into WebP target
  const pngIntoWebp = await request.put(url + 'api/sprites/boss_shelf.webp', {
    headers: { Origin: origin, 'Content-Type': 'image/webp' },
    data: originalPlayer
  });
  expect(pngIntoWebp.status()).toBe(400);

  // Dimension mismatch: 42x46 minion into 44x46 player
  const wrongDims = await request.put(url + 'api/sprites/player.png', {
    headers: { Origin: origin, 'Content-Type': 'image/png' },
    data: originalMinion
  });
  expect(wrongDims.status()).toBe(400);

  // Truncated PNG sheet
  const truncatedSheet = originalSheet.subarray(0, Math.floor(originalSheet.length / 2));
  const truncPngRes = await request.put(url + 'api/sprites/player_sheet.png', {
    headers: { Origin: origin, 'Content-Type': 'image/png' },
    data: truncatedSheet
  });
  expect(truncPngRes.status()).toBe(400);

  // Truncated WebP sheet
  const truncatedGargola = originalGargola.subarray(0, Math.floor(originalGargola.length / 2));
  const truncWebpRes = await request.put(url + 'api/sprites/gargola.webp', {
    headers: { Origin: origin, 'Content-Type': 'image/webp' },
    data: truncatedGargola
  });
  expect(truncWebpRes.status()).toBe(400);

  // Garbage bytes
  const garbageRes = await request.put(url + 'api/sprites/player.png', {
    headers: { Origin: origin, 'Content-Type': 'image/png' },
    data: Buffer.from('not an image at all')
  });
  expect(garbageRes.status()).toBe(400);

  // Verify originals untouched byte-for-byte
  expect(Buffer.compare(await readFile(playerPath), originalPlayer)).toBe(0);
  expect(Buffer.compare(await readFile(shelfPath), originalShelf)).toBe(0);
  expect(Buffer.compare(await readFile(sheetPath), originalSheet)).toBe(0);
  expect(Buffer.compare(await readFile(gargolaPath), originalGargola)).toBe(0);

  // Verify no backup was created for sheets that were only sent invalid payloads
  expect(existsSync(join(spritesFolder, '.backups', 'player_sheet.png'))).toBe(false);
  expect(existsSync(join(spritesFolder, '.backups', 'gargola.webp'))).toBe(false);
});
