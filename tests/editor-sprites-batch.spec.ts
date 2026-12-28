import { test, expect, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let batchDir: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-s7-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-s7-sprites-'));
  batchDir = await mkdtemp(join(tmpdir(), 'cd-s7-batch-'));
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
});

test.afterAll(async () => {
  await server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
  if (spritesFolder) await rm(spritesFolder, { recursive: true, force: true });
  if (batchDir) await rm(batchDir, { recursive: true, force: true });
});

async function createColorPatchPng(page: Page, path: string, fill: string, accent: string): Promise<void> {
  const b64 = await page.evaluate(
    ({ c1, c2 }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, 24, 24);
      ctx.fillStyle = c2;
      ctx.fillRect(4, 4, 16, 8);
      return canvas.toDataURL('image/png').split(',')[1];
    },
    { c1: fill, c2: accent }
  );
  await writeFile(path, Buffer.from(b64, 'base64'));
}

async function diffOutsideCells(
  page: Page,
  originalBuf: Buffer,
  patchedBuf: Buffer,
  cells: Array<{ x: number; y: number; w: number; h: number }>
): Promise<{ insideDiffs: number[]; outsideDiff: number }> {
  return page.evaluate(
    async ({ origB64, patchB64, rects }) => {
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
      const insideDiffs = rects.map(() => 0);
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
          const idx = rects.findIndex(
            (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h
          );
          if (idx >= 0) insideDiffs[idx]++;
          else outsideDiff++;
        }
      }
      return { insideDiffs, outsideDiff };
    },
    {
      origB64: originalBuf.toString('base64'),
      patchB64: patchedBuf.toString('base64'),
      rects: cells
    }
  );
}

test('Editor S7 · reemplazo por lote detecta duplicados, faltantes e inválidos sin lotes parciales', async ({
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

  const patch8 = join(batchDir, '8.png');
  const patchDash8Dup = join(batchDir, 'dash_8.png');
  const patchDash9 = join(batchDir, 'dash_9.png');
  const corruptPatch = join(batchDir, '10.png');
  const unknownPatch = join(batchDir, 'no_existe_en_hoja.png');

  await createColorPatchPng(page, patch8, '#ff2266', '#00ffcc');
  await createColorPatchPng(page, patchDash8Dup, '#2266ff', '#ffcc00');
  await createColorPatchPng(page, patchDash9, '#22dd66', '#ff00cc');
  await writeFile(corruptPatch, Buffer.from('not-a-valid-png-file'));
  await createColorPatchPng(page, unknownPatch, '#8844ff', '#ffffff');

  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  await dialog.locator('.sprite-row', { hasText: 'Hoja de acciones · Ciudadano' }).click();
  await dialog.getByRole('tab', { name: 'Lote por nombre' }).click();
  const batchEditor = dialog.getByTestId('batch-frame-editor');
  await expect(batchEditor).toBeVisible();

  // 1) Invalid batch with duplicate + corrupt + unmatched -> blocked, zero writes
  await batchEditor
    .getByTestId('batch-file-input')
    .setInputFiles([patch8, patchDash8Dup, patchDash9, corruptPatch, unknownPatch]);

  await expect(batchEditor.getByTestId('batch-validation-alert')).toBeVisible();
  await expect(batchEditor.getByTestId('batch-duplicates-list')).toContainText('Dash #8');
  await expect(batchEditor.getByTestId('batch-duplicates-list')).toContainText('8.png');
  await expect(batchEditor.getByTestId('batch-duplicates-list')).toContainText('dash_8.png');
  await expect(batchEditor.getByTestId('batch-errors-list')).toContainText('10.png');
  await expect(batchEditor.getByTestId('batch-unmatched-list')).toContainText('no_existe_en_hoja.png');
  await expect(batchEditor.getByTestId('batch-missing-list')).toContainText('Salto #1');
  await expect(batchEditor.getByRole('button', { name: /Aplicar lote/ })).toBeDisabled();

  // Disk file must remain completely untouched
  expect(Buffer.compare(await readFile(actionsPath), originalActions)).toBe(0);

  // 2) Cancel batch clears selection without writing
  await batchEditor.getByRole('button', { name: 'Cancelar lote' }).click();
  await expect(batchEditor.getByTestId('batch-summary')).toHaveCount(0);
  expect(Buffer.compare(await readFile(actionsPath), originalActions)).toBe(0);

  // 3) Valid batch of 2 frames on player_actions.png
  await batchEditor.getByTestId('batch-file-input').setInputFiles([patch8, patchDash9]);
  await expect(batchEditor.getByTestId('batch-validation-alert')).toHaveCount(0);
  await expect(batchEditor.getByTestId('batch-compare-grid')).toBeVisible();
  await expect(batchEditor.locator('[data-batch-frame="8"]')).toBeVisible();
  await expect(batchEditor.locator('[data-batch-frame="9"]')).toBeVisible();
  await expect(batchEditor.getByTestId('batch-missing-list')).toContainText('Dash #10');
  await expect(batchEditor.getByRole('button', { name: 'Aplicar lote (2)' })).toBeEnabled();

  await batchEditor.getByRole('button', { name: 'Aplicar lote (2)' }).click();
  await expect(dialog.getByText(/lote \(2 cuadros\).*guardado en player_actions\.png/i)).toBeVisible();

  const patchedActions = await readFile(actionsPath);
  const actionsDiff = await diffOutsideCells(page, originalActions, patchedActions, [
    { x: 448, y: 0, w: 56, h: 52 },
    { x: 504, y: 0, w: 56, h: 52 }
  ]);
  expect(actionsDiff.insideDiffs[0]).toBeGreaterThan(0);
  expect(actionsDiff.insideDiffs[1]).toBeGreaterThan(0);
  expect(actionsDiff.outsideDiff).toBe(0);

  // Restore original byte-for-byte
  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de player_actions\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(actionsPath), originalActions)).toBe(0);

  // 4) Valid batch on atlas funcionarios.png preserves JSON metadata byte-for-byte
  const insp1 = join(batchDir, 'minion_inspector1.png');
  const insp2 = join(batchDir, 'minion_inspector2.png');
  await createColorPatchPng(page, insp1, '#ff6600', '#0000ff');
  await createColorPatchPng(page, insp2, '#00aaee', '#ffee00');

  await dialog.locator('.sprite-row', { hasText: 'Atlas · Funcionarios' }).click();
  await dialog.getByRole('tab', { name: 'Lote por nombre' }).click();
  await expect(batchEditor).toContainText('Metadatos intactos: funcionarios.json');

  await batchEditor.getByTestId('batch-file-input').setInputFiles([insp1, insp2]);
  await expect(batchEditor.getByRole('button', { name: 'Aplicar lote (2)' })).toBeEnabled();
  await batchEditor.getByRole('button', { name: 'Aplicar lote (2)' }).click();
  await expect(dialog.getByText(/lote \(2 cuadros\).*guardado en funcionarios\.png/i)).toBeVisible();

  expect(Buffer.compare(await readFile(funcionariosPath), originalFuncionarios)).not.toBe(0);
  expect(Buffer.compare(await readFile(funcionariosJsonPath), originalFuncionariosJson)).toBe(0);

  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de funcionarios\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(funcionariosPath), originalFuncionarios)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});
