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
let origin: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s5-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s5-sprites-'));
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

async function makeSolidSpritePng(page: Page, path: string, fill: string, accent: string): Promise<Buffer> {
  const b64 = await page.evaluate(
    ([f, a]) => {
      const canvas = document.createElement('canvas');
      canvas.width = 44;
      canvas.height = 46;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = f;
      ctx.fillRect(6, 4, 32, 38);
      ctx.fillStyle = a;
      ctx.fillRect(14, 12, 16, 16);
      return canvas.toDataURL('image/png').split(',')[1];
    },
    [fill, accent] as const
  );
  const buf = Buffer.from(b64, 'base64');
  await writeFile(path, buf);
  return buf;
}

test('Editor S5 · separa deshacer el último reemplazo de restaurar el original tras dos reemplazos consecutivos', async ({
  page
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const playerPath = join(spritesFolder, 'player.png');
  const original = await readFile(playerPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });

  const v1Path = join(folder, 's5-v1.png');
  const v2Path = join(folder, 's5-v2.png');
  await makeSolidSpritePng(page, v1Path, '#18d46c', '#0b4a26');
  await makeSolidSpritePng(page, v2Path, '#ff4d6d', '#590d22');

  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  await dialog.locator('.sprite-row', { hasText: 'Ciudadano Digital (Quietud)' }).click();
  const undoBtn = dialog.getByRole('button', { name: 'Deshacer último reemplazo' });
  const restoreBtn = dialog.getByRole('button', { name: 'Restaurar original' });

  await expect(undoBtn).toBeDisabled();
  await expect(restoreBtn).toBeDisabled();

  // First replacement: v0 -> v1
  await dialog.locator('input[type="file"]').setInputFiles(v1Path);
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog.getByText(/Guardado player\.png .* y recargado en el editor/)).toBeVisible();
  const savedV1 = await readFile(playerPath);
  expect(Buffer.compare(savedV1, original)).not.toBe(0);
  await expect(undoBtn).toBeEnabled();
  await expect(restoreBtn).toBeEnabled();

  // Second replacement: v1 -> v2
  await dialog.locator('input[type="file"]').setInputFiles(v2Path);
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog.getByText(/Guardado player\.png .* y recargado en el editor/)).toBeVisible();
  const savedV2 = await readFile(playerPath);
  expect(Buffer.compare(savedV2, savedV1)).not.toBe(0);
  expect(Buffer.compare(savedV2, original)).not.toBe(0);

  // Undo last replacement: v2 -> v1 (NOT v0!)
  await undoBtn.click();
  await expect(dialog.getByText(/Deshecho el último reemplazo en player\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(playerPath), savedV1)).toBe(0);
  await expect(undoBtn).toBeDisabled();
  await expect(restoreBtn).toBeEnabled();

  // Restore original: v1 -> v0 byte-for-byte
  await restoreBtn.click();
  await expect(dialog.getByText(/Restaurado el original de player\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(playerPath), original)).toBe(0);
  await expect(undoBtn).toBeDisabled();
  await expect(restoreBtn).toBeEnabled();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Editor S5 · detecta cambio externo (409), conserva y exporta la propuesta, y avisa entre pestañas', async ({
  context,
  request
}) => {
  const page = await context.newPage();
  const unexpectedErrors: string[] = [];
  let sawExpected409 = false;
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (text.includes('409 (Conflict)')) {
        sawExpected409 = true;
      } else {
        unexpectedErrors.push(text);
      }
    }
  });
  page.on('pageerror', (err) => unexpectedErrors.push(err.message));

  const playerPath = join(spritesFolder, 'player.png');
  const original = await readFile(playerPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });

  const proposalPath = join(folder, 's5-proposal.png');
  const externalPath = join(folder, 's5-external.png');
  await makeSolidSpritePng(page, proposalPath, '#38bdf8', '#0c4a6e');
  const externalBuf = await makeSolidSpritePng(page, externalPath, '#facc15', '#713f12');

  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();
  await dialog.locator('.sprite-row', { hasText: 'Ciudadano Digital (Quietud)' }).click();

  // Load proposal in UI before external modification
  await dialog.locator('input[type="file"]').setInputFiles(proposalPath);
  await expect(dialog.getByText(/NUEVO \(44×46 px · PNG\)/)).toBeVisible();

  // Simulate an external write directly to disk
  await writeFile(playerPath, externalBuf);

  // Attempting to save must fail with 409, leave disk intact, show conflict banner, and keep proposal
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  const conflictBanner = dialog.getByTestId('sprite-conflict-banner');
  await expect(conflictBanner).toBeVisible();
  await expect(conflictBanner).toContainText('Conflicto de revisión');
  expect(sawExpected409).toBe(true);
  expect(Buffer.compare(await readFile(playerPath), externalBuf)).toBe(0);

  // Proposal must remain visible and downloadable
  await expect(dialog.getByText(/NUEVO \(44×46 px · PNG\)/)).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await conflictBanner.getByRole('button', { name: 'Exportar propuesta' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('player.propuesta.png');

  // Reload from disk while keeping proposal
  await conflictBanner.getByRole('button', { name: 'Recargar versión del disco' }).click();
  await expect(conflictBanner).toHaveCount(0);
  await expect(dialog.getByText(/NUEVO \(44×46 px · PNG\)/)).toBeVisible();

  // Verify API 409 protection on undo and restore with stale revision
  const staleResUndo = await request.post(`${url}api/sprites/player.png/undo`, {
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    data: { expectedRevision: 'deadbeef' }
  });
  expect(staleResUndo.status()).toBe(409);

  const staleResRestore = await request.post(`${url}api/sprites/player.png/restore`, {
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    data: { expectedRevision: 'deadbeef' }
  });
  expect(staleResRestore.status()).toBe(409);

  // Cross-tab notice: open a second tab and save player.png
  const tab2 = await context.newPage();
  const tab2Errors: string[] = [];
  tab2.on('console', (msg) => {
    if (msg.type() === 'error') tab2Errors.push(msg.text());
  });
  tab2.on('pageerror', (err) => tab2Errors.push(err.message));

  await tab2.goto(url + 'editor.html');
  await expect(tab2.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await tab2.getByRole('button', { name: /Sprites/i }).click();
  const dialog2 = tab2.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog2).toBeVisible();
  await dialog2.locator('.sprite-row', { hasText: 'Ciudadano Digital (Quietud)' }).click();
  await dialog2.locator('input[type="file"]').setInputFiles(proposalPath);
  await dialog2.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog2.getByText(/Guardado player\.png .* y recargado en el editor/)).toBeVisible();

  // First tab must receive cross-tab notice without losing its proposal
  await expect(dialog.getByTestId('sprite-external-notice')).toBeVisible();
  await expect(dialog.getByTestId('sprite-external-notice')).toContainText('Otra pestaña modificó player.png');
  await expect(dialog.getByText(/NUEVO \(44×46 px · PNG\)/)).toBeVisible();

  // Cleanup: restore original disk bytes directly and verify zero unexpected errors
  await writeFile(playerPath, original);
  await tab2.close();
  await page.close();
  expect(tab2Errors).toEqual([]);
  expect(unexpectedErrors).toEqual([]);
});
