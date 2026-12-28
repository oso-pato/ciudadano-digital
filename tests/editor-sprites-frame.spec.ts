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
let testPatchPath: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s3-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s3-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  // Create a distinct 16x16 bright-red PNG outside the catalog for testing frame replacement
  testPatchPath = join(folder, 'test-patch.png');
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

async function createSolidPatchPng(page: Page, path: string): Promise<void> {
  const b64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 24;
    canvas.height = 24;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ff2266';
    ctx.fillRect(0, 0, 24, 24);
    ctx.fillStyle = '#00ffcc';
    ctx.fillRect(6, 4, 12, 8);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await writeFile(path, Buffer.from(b64, 'base64'));
}

async function diffOutsideCell(
  page: Page,
  originalBuf: Buffer,
  patchedBuf: Buffer,
  cell: { x: number; y: number; w: number; h: number }
): Promise<{ width: number; height: number; insideDiff: number; outsideDiff: number }> {
  return page.evaluate(
    async ({ origB64, patchB64, rect }) => {
      async function loadPixels(b64: string) {
        const img = new Image();
        img.src = 'data:image/png;base64,' + b64;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        return {
          width: c.width,
          height: c.height,
          data: ctx.getImageData(0, 0, c.width, c.height).data
        };
      }
      const a = await loadPixels(origB64);
      const b = await loadPixels(patchB64);
      let insideDiff = 0;
      let outsideDiff = 0;
      for (let y = 0; y < a.height; y++) {
        for (let x = 0; x < a.width; x++) {
          const i = (y * a.width + x) * 4;
          const differs =
            a.data[i] !== b.data[i] ||
            a.data[i + 1] !== b.data[i + 1] ||
            a.data[i + 2] !== b.data[i + 2] ||
            a.data[i + 3] !== b.data[i + 3];
          if (!differs) continue;
          const inside =
            x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
          if (inside) insideDiff++;
          else outsideDiff++;
        }
      }
      return { width: a.width, height: a.height, insideDiff, outsideDiff };
    },
    {
      origB64: originalBuf.toString('base64'),
      patchB64: patchedBuf.toString('base64'),
      rect: cell
    }
  );
}

test('Editor S3 · sustituye un solo cuadro en hoja PNG y atlas sin alterar vecinos ni metadatos', async ({
  page
}) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const actionsPath = join(spritesFolder, 'player_actions.png');
  const funcionariosPath = join(spritesFolder, 'funcionarios.png');
  const funcionariosJsonPath = join(spritesFolder, 'funcionarios.json');

  const originalActions = await readFile(actionsPath);
  const originalFuncionarios = await readFile(funcionariosPath);
  const originalFuncionariosJson = await readFile(funcionariosJsonPath);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await createSolidPatchPng(page, testPatchPath);

  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  // 1) PNG horizontal sheet: player_actions.png, replace Dash #8 (cell 448,0 56x52)
  await dialog.locator('.sprite-row', { hasText: 'Hoja de acciones · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  const frameEditor = dialog.getByTestId('single-frame-editor');
  await expect(frameEditor).toBeVisible();

  await frameEditor.getByLabel('Buscar cuadro').fill('Dash #8');
  await frameEditor.locator('[data-frame-id="8"]').click();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(testPatchPath);
  await expect(frameEditor.getByTestId('foot-guide-line')).toBeVisible();

  await frameEditor.getByLabel('Escala del cuadro').fill('80');
  await frameEditor.getByLabel('Posición X del cuadro').fill('2');
  await frameEditor.getByLabel('Posición Y del cuadro').fill('-1');
  await frameEditor.getByRole('button', { name: 'Confirmar cambio de cuadro' }).click();
  await expect(dialog.getByText(/Cuadro Dash #8 \(448,0 56×52\) guardado en player_actions\.png/)).toBeVisible();

  const patchedActions = await readFile(actionsPath);
  const actionsDiff = await diffOutsideCell(page, originalActions, patchedActions, {
    x: 448,
    y: 0,
    w: 56,
    h: 52
  });
  expect(actionsDiff.width).toBe(672);
  expect(actionsDiff.height).toBe(52);
  expect(actionsDiff.insideDiff).toBeGreaterThan(0);
  expect(actionsDiff.outsideDiff).toBe(0);

  // Restore byte-for-byte
  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de player_actions\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(actionsPath), originalActions)).toBe(0);

  // 2) PNG atlas: funcionarios.png, replace minion_inspector1 (cell 104,0 42x46)
  await dialog.locator('.sprite-row', { hasText: 'Atlas · Funcionarios' }).click();
  await dialog.getByRole('tab', { name: 'Un solo cuadro' }).click();
  await expect(frameEditor).toContainText('Metadatos intactos: funcionarios.json');

  await frameEditor.getByLabel('Buscar cuadro').fill('minion_inspector1');
  await frameEditor.locator('[data-frame-id="minion_inspector1"]').click();
  await frameEditor.getByTestId('frame-file-input').setInputFiles(testPatchPath);
  await expect(frameEditor.getByTestId('foot-guide-line')).toBeVisible();

  await frameEditor.getByLabel('Escala del cuadro').fill('90');
  await frameEditor.getByRole('button', { name: 'Confirmar cambio de cuadro' }).click();
  await expect(
    dialog.getByText(/Cuadro minion_inspector1 \(104,0 42×46\) guardado en funcionarios\.png/)
  ).toBeVisible();

  const patchedFuncionarios = await readFile(funcionariosPath);
  const funcionariosDiff = await diffOutsideCell(page, originalFuncionarios, patchedFuncionarios, {
    x: 104,
    y: 0,
    w: 42,
    h: 46
  });
  expect(funcionariosDiff.width).toBe(416);
  expect(funcionariosDiff.height).toBe(432);
  expect(funcionariosDiff.insideDiff).toBeGreaterThan(0);
  expect(funcionariosDiff.outsideDiff).toBe(0);

  // Metadata JSON must remain byte-for-byte identical
  expect(Buffer.compare(await readFile(funcionariosJsonPath), originalFuncionariosJson)).toBe(0);

  // Restore atlas byte-for-byte
  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de funcionarios\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(funcionariosPath), originalFuncionarios)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});
