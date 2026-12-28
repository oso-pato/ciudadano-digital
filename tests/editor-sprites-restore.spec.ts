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
let playerPatchPath: string;
let minionPatchPath: string;
let bossPatchPath: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s8-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s8-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  playerPatchPath = join(folder, 's8-player.png');
  minionPatchPath = join(folder, 's8-minion.png');
  bossPatchPath = join(folder, 's8-boss.png');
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

async function createSolidPatchPng(
  page: Page,
  path: string,
  width: number,
  height: number,
  outerHex: string,
  innerHex: string
): Promise<void> {
  const b64 = await page.evaluate(
    ({ w, h, outer, inner }) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = outer;
      ctx.fillRect(4, 2, w - 8, h - 4);
      ctx.fillStyle = inner;
      ctx.fillRect(Math.round(w * 0.25), Math.round(h * 0.2), Math.round(w * 0.5), Math.round(h * 0.5));
      return canvas.toDataURL('image/png').split(',')[1];
    },
    { w: width, h: height, outer: outerHex, inner: innerHex }
  );
  await writeFile(path, Buffer.from(b64, 'base64'));
}

async function sampleGameViewRegion(
  page: Page,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<number[]> {
  return page.evaluate(
    ({ sx, sy, sw, sh }) => {
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="game-view-canvas"] canvas');
      if (!canvas) throw new Error('No GameView canvas');
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
      return Array.from(ctx.getImageData(0, 0, sw, sh).data);
    },
    { sx: x, sy: y, sw: width, sh: height }
  );
}

async function sampleIframeRegion(
  page: Page,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<number[]> {
  const frame = page.locator('iframe[title="Vista jugable"]').contentFrame();
  const buf = await frame.locator('canvas').screenshot({ type: 'png' });
  const b64 = buf.toString('base64');
  return page.evaluate(
    async ({ data, sx, sy, sw, sh }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to decode iframe screenshot'));
      });
      const scaleX = img.naturalWidth / 960;
      const scaleY = img.naturalHeight / 540;
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(
        img,
        sx * scaleX,
        sy * scaleY,
        sw * scaleX,
        sh * scaleY,
        0,
        0,
        sw,
        sh
      );
      return Array.from(ctx.getImageData(0, 0, sw, sh).data);
    },
    { data: b64, sx: x, sy: y, sw: width, sh: height }
  );
}

function countGreen(rgba: number[]): number {
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 1] > 210 && rgba[i] < 60 && rgba[i + 2] < 90 && rgba[i + 3] > 200) count++;
  }
  return count;
}

function countMagenta(rgba: number[]): number {
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] > 200 && rgba[i + 1] < 60 && rgba[i + 2] > 180 && rgba[i + 3] > 200) count++;
  }
  return count;
}

function countYellow(rgba: number[]): number {
  let count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i] > 210 && rgba[i + 1] > 195 && rgba[i + 2] < 70 && rgba[i + 3] > 200) count++;
  }
  return count;
}

async function waitForGameViewLevel(page: Page, levelId: string): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="game-view-canvas"] canvas');
          return canvas?.dataset.level ?? '';
        }),
      { timeout: 15000 }
    )
    .toBe(levelId);
}

async function replaceSingleFrame(
  page: Page,
  rowText: string,
  frameId: string,
  searchLabel: string,
  patchPath: string,
  expectedFile: string
): Promise<void> {
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await dialog.locator('.sprite-row', { hasText: rowText }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const frameEditor = dialog.getByTestId('single-frame-editor');
  await expect(frameEditor).toBeVisible();
  await frameEditor.getByLabel('Buscar cuadro').fill(searchLabel);
  await frameEditor.locator(`[data-frame-id="${frameId}"]`).click();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(patchPath);
  await frameEditor.getByRole('button', { name: 'Confirmar cambio de cuadro' }).click();
  await expect(dialog.getByText(new RegExp(`guardado en ${expectedFile.replace('.', '\\.')}`))).toBeVisible();
}

test('Editor S8 · reemplaza dos personajes y un jefe, los verifica en lienzo y Probar y restaura animación y borrador', async ({
  page
}) => {
  const errors: string[] = [];
  const requestedUrls: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('request', (req) => {
    const reqUrl = req.url();
    if (
      reqUrl.includes('player_sheet.png') ||
      reqUrl.includes('funcionarios.png') ||
      reqUrl.includes('jefes.png')
    ) {
      requestedUrls.push(reqUrl);
    }
  });

  const playerPath = join(spritesFolder, 'player_sheet.png');
  const minionPath = join(spritesFolder, 'funcionarios.png');
  const bossPath = join(spritesFolder, 'jefes.png');
  const originalPlayer = await readFile(playerPath);
  const originalMinion = await readFile(minionPath);
  const originalBoss = await readFile(bossPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await waitForGameViewLevel(page, 'derechos_reales');

  // Switch to Nivel 3: Vía de Tránsito (uses player_sheet.png, funcionarios.png and jefes.png simultaneously)
  await page.getByLabel('Nivel').selectOption('transito');
  await waitForGameViewLevel(page, 'transito');

  // Create distinct replacement sprites for player, minion and boss
  await createSolidPatchPng(page, playerPatchPath, 56, 52, '#00ff22', '#00cc18');
  await createSolidPatchPng(page, minionPatchPath, 64, 64, '#ff00dd', '#cc00aa');
  await createSolidPatchPng(page, bossPatchPath, 96, 96, '#ffee00', '#e0c000');

  // Make an unsaved map edit (borrador) and mark window to ensure zero page reloads
  await page.evaluate(() => {
    (window as unknown as Record<string, string>).__S8_NO_RELOAD__ = 'alive';
  });
  await page.locator('[data-key]').nth(1).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('footer')).toContainText('Sin guardar');

  // Sample baseline regions on GameView canvas: player (90,420), inspector (860,450), Radar boss (2640,444)
  const basePlayer = countGreen(await sampleGameViewRegion(page, 20, 380, 140, 120));
  const baseMinion = countMagenta(await sampleGameViewRegion(page, 790, 400, 140, 110));
  const baseBoss = countYellow(await sampleGameViewRegion(page, 2560, 370, 170, 140));

  // Open Sprites modal and replace 2 characters + 1 boss
  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  await replaceSingleFrame(
    page,
    'Hoja animada · Ciudadano',
    '0',
    'Reposo #0',
    playerPatchPath,
    'player_sheet.png'
  );
  await replaceSingleFrame(
    page,
    'Atlas · Funcionarios',
    'minion_inspector1',
    'minion_inspector1',
    minionPatchPath,
    'funcionarios.png'
  );
  await replaceSingleFrame(
    page,
    'Atlas · Jefes',
    'boss_traffic_radar0',
    'boss_traffic_radar0',
    bossPatchPath,
    'jefes.png'
  );

  expect(Buffer.compare(await readFile(playerPath), originalPlayer)).not.toBe(0);
  expect(Buffer.compare(await readFile(minionPath), originalMinion)).not.toBe(0);
  expect(Buffer.compare(await readFile(bossPath), originalBoss)).not.toBe(0);

  // Close Sprites modal and confirm all 3 changes appear simultaneously on GameView canvas
  requestedUrls.length = 0;
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, string>).__S8_NO_RELOAD__)).toBe('alive');
  await expect(page.locator('footer')).toContainText('Sin guardar');
  await waitForGameViewLevel(page, 'transito');

  await expect
    .poll(async () => countGreen(await sampleGameViewRegion(page, 20, 380, 140, 120)), { timeout: 10000 })
    .toBeGreaterThan(basePlayer + 80);
  await expect
    .poll(async () => countMagenta(await sampleGameViewRegion(page, 790, 400, 140, 110)), { timeout: 10000 })
    .toBeGreaterThan(baseMinion + 80);
  await expect
    .poll(async () => countYellow(await sampleGameViewRegion(page, 2560, 370, 170, 140)), { timeout: 10000 })
    .toBeGreaterThan(baseBoss + 150);

  // Launch playable Probar and verify cache-busted loads for all 3 sheets + visible green player sprite
  requestedUrls.length = 0;
  await page.getByRole('button', { name: 'Probar' }).click();
  const iframe = page.locator('iframe[title="Vista jugable"]');
  await expect(iframe).toBeVisible();
  await expect
    .poll(
      () =>
        requestedUrls.some((u) => u.includes('player_sheet.png?v=3')) &&
        requestedUrls.some((u) => u.includes('funcionarios.png?v=3')) &&
        requestedUrls.some((u) => u.includes('jefes.png?v=3')),
      { timeout: 15000 }
    )
    .toBe(true);
  // Wait for playable scene to initialize and verify player green sprite appears in the rendered frame
  const frame = iframe.contentFrame();
  await expect
    .poll(() => frame.locator('canvas').evaluate(() => window.__GAME_DEBUG__?.levelId ?? ''), { timeout: 15000 })
    .toBe('transito');
  await expect
    .poll(async () => countGreen(await sampleIframeRegion(page, 0, 320, 320, 220)), { timeout: 10000 })
    .toBeGreaterThan(basePlayer + 40);

  await page.keyboard.press('Escape');
  await expect(iframe).toHaveCount(0);

  // Restore all 3 original sheets from the Sprites modal
  await page.getByRole('button', { name: /Sprites/i }).click();
  await expect(dialog).toBeVisible();

  for (const [rowText, fileName] of [
    ['Hoja animada · Ciudadano', 'player_sheet.png'],
    ['Atlas · Funcionarios', 'funcionarios.png'],
    ['Atlas · Jefes', 'jefes.png']
  ] as const) {
    await dialog.locator('.sprite-row', { hasText: rowText }).click();
    await dialog.getByRole('button', { name: 'Restaurar original' }).click();
    await expect(dialog.getByText(new RegExp(`Restaurado el original de ${fileName.replace('.', '\\.')}`))).toBeVisible();
  }

  expect(Buffer.compare(await readFile(playerPath), originalPlayer)).toBe(0);
  expect(Buffer.compare(await readFile(minionPath), originalMinion)).toBe(0);
  expect(Buffer.compare(await readFile(bossPath), originalBoss)).toBe(0);

  // Verify animation preview in the modal recovers cleanly for Ciudadano (Reposo cycle)
  await dialog.locator('.sprite-row', { hasText: 'Hoja animada · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const animPreview = dialog.getByTestId('sprite-anim-preview');
  await expect(animPreview).toBeVisible();
  const beforeAnimSrc = await animPreview.locator('img').first().getAttribute('src');
  await page.waitForTimeout(350);
  const afterAnimSrc = await animPreview.locator('img').first().getAttribute('src');
  expect(afterAnimSrc).not.toBe(beforeAnimSrc);

  // Close modal and verify draft preserved, no reload, and all 3 regions restored on GameView
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Record<string, string>).__S8_NO_RELOAD__)).toBe('alive');
  await expect(page.locator('footer')).toContainText('Sin guardar');
  await waitForGameViewLevel(page, 'transito');

  await expect
    .poll(async () => countGreen(await sampleGameViewRegion(page, 20, 380, 140, 120)), { timeout: 10000 })
    .toBeLessThanOrEqual(basePlayer + 20);
  await expect
    .poll(async () => countMagenta(await sampleGameViewRegion(page, 790, 400, 140, 110)), { timeout: 10000 })
    .toBeLessThanOrEqual(baseMinion + 20);
  await expect
    .poll(async () => countYellow(await sampleGameViewRegion(page, 2560, 370, 170, 140)), { timeout: 10000 })
    .toBeLessThanOrEqual(baseBoss + 40);

  // Open Probar after restoration -> verify playable game loads restored sprites (?v=6) and animation runs
  requestedUrls.length = 0;
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(iframe).toBeVisible();
  await expect
    .poll(
      () =>
        requestedUrls.some((u) => u.includes('player_sheet.png?v=6')) &&
        requestedUrls.some((u) => u.includes('funcionarios.png?v=6')) &&
        requestedUrls.some((u) => u.includes('jefes.png?v=6')),
      { timeout: 15000 }
    )
    .toBe(true);
  await expect
    .poll(async () => countGreen(await sampleIframeRegion(page, 20, 380, 160, 120)), { timeout: 10000 })
    .toBeLessThanOrEqual(basePlayer + 20);

  // Verify the game actually ticks and runs after restoring
  const t0 = await frame.locator('canvas').evaluate(() => window.__GAME_DEBUG__?.elapsedMs ?? 0);
  await expect
    .poll(() => frame.locator('canvas').evaluate(() => window.__GAME_DEBUG__?.elapsedMs ?? 0), { timeout: 10000 })
    .toBeGreaterThan(t0 + 200);

  await page.keyboard.press('Escape');
  await expect(iframe).toHaveCount(0);

  expect(errors).toEqual([]);
});
