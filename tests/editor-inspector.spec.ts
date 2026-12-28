import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapSchema } from '../src/data/levelDefs/mapSchema';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-inspector-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-inspector-sprites-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  await cp('public/assets/sprites', spritesFolder, { recursive: true });
  const impuestos = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  delete impuestos.platforms[0].label;
  delete impuestos.platforms[0].labelOffsetY;
  delete impuestos.platforms[0].tint;
  delete impuestos.platforms[0].temporary;
  if (impuestos.boostPads?.[0]) {
    delete impuestos.boostPads[0].height;
    delete impuestos.boostPads[0].width;
    delete impuestos.boostPads[0].cooldownMs;
    delete impuestos.boostPads[0].label;
    delete impuestos.boostPads[0].labelOffsetY;
  }
  await writeFile(join(folder, 'impuestos.json'), JSON.stringify(impuestos, null, 2) + '\n');
  const derechos = mapSchema.parse(JSON.parse(await readFile(join(folder, 'derechos_reales.json'), 'utf8')));
  if (derechos.stampPresses?.[0]) {
    delete derechos.stampPresses[0].plateWidth;
    delete derechos.stampPresses[0].travel;
    delete derechos.stampPresses[0].offsetMs;
    delete derechos.stampPresses[0].damage;
    delete derechos.stampPresses[0].label;
  }
  await writeFile(join(folder, 'derechos_reales.json'), JSON.stringify(derechos, null, 2) + '\n');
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

async function snapshot(page: import('@playwright/test').Page) {
  return (await page.getByTestId('game-view-canvas').locator('canvas').screenshot()).toString('base64');
}

async function pixel(page: import('@playwright/test').Page, x: number, y: number) {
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

function isReddish(rgb: number[]) {
  return rgb[0] > rgb[1] + 40 && rgb[0] > rgb[2] + 40;
}

test('Editor · el inspector expone opcionales heredados, los persiste y permite volver a heredar', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const path = join(folder, 'impuestos.json');
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });
  await page.locator('[data-key="platforms0"]').click();
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="label"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="labelOffsetY"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="labelOffsetY"] input')).toHaveValue('18');
  await expect(page.locator('[data-field="label"] input')).toHaveValue('');
  const unlabeled = await snapshot(page);
  await page.locator('[data-field="label"] input').fill('SELLO E6');
  await page.keyboard.press('Enter');
  await page.locator('[data-field="labelOffsetY"] input').fill('-22');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-field="label"]')).toHaveAttribute('data-origin', 'explicit');
  await expect.poll(() => snapshot(page)).not.toBe(unlabeled);
  await page.locator('[data-key="platforms4"]').click();
  await expect(page.getByRole('checkbox', { name: 'Temporal' })).toBeChecked();
  const tempBefore = await pixel(page, 580, 345);
  // El ámbar original ya tiene predominio rojo. El tinte reduce el canal verde.
  expect(tempBefore[1]).toBeGreaterThan(0);
  await page.locator('[data-field="tint"] input').fill('#d23c22');
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'explicit');
  await expect.poll(async () => (await pixel(page, 580, 345))[1]).toBeLessThan(tempBefore[1] / 2);
  const tempTinted = await pixel(page, 580, 345);
  expect(isReddish(tempTinted)).toBe(true);
  await page.keyboard.press('Control+z');
  await page.locator('[data-key="platforms4"]').click();
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'inherited');
  await expect.poll(() => pixel(page, 580, 345)).toEqual(tempBefore);
  await page.keyboard.press('Control+Shift+z');
  await page.locator('[data-key="platforms4"]').click();
  await expect(page.locator('[data-field="tint"] input')).toHaveValue('#d23c22');
  await expect.poll(() => pixel(page, 580, 345)).toEqual(tempTinted);
  await page.locator('[data-key="platforms0"]').click();
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'inherited');
  const floorBefore = await pixel(page, 450, 516);
  expect(isReddish(floorBefore)).toBe(false);
  await page.locator('[data-field="tint"] input').fill('#d23c22');
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'explicit');
  await expect.poll(async () => isReddish(await pixel(page, 450, 516))).toBe(true);
  await page.getByRole('button', { name: 'Heredar Tinte' }).click();
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'inherited');
  await expect.poll(() => pixel(page, 450, 516)).toEqual(floorBefore);
  await page.locator('[data-field="width"] input').fill('0');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Ancho');
  await page.getByRole('alert').getByRole('button').click();
  await expect(page.locator('[data-field="width"] input')).toHaveValue('900');
  await page.locator('[data-key="boostPads0"]').click();
  await expect(page.locator('[data-field="height"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="height"] input')).toHaveValue('16');
  await expect(page.locator('[data-field="width"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="width"] input')).toHaveValue('72');
  await expect(page.locator('[data-field="cooldownMs"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="cooldownMs"] input')).toHaveValue('700');
  await expect(page.locator('[data-field="label"] input')).toHaveValue('TRÁMITE EXPRESS');
  await page.locator('[data-field="height"] input').fill('24');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-field="height"]')).toHaveAttribute('data-origin', 'explicit');
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect.poll(() => page.frames()[1]?.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('impuestos');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved.platforms[0]).toMatchObject({ label: 'SELLO E6', labelOffsetY: -22 });
  expect(saved.platforms[4].tint).toBe(0xd23c22);
  expect(saved.boostPads?.[0].height).toBe(24);
  await page.reload();
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await page.locator('[data-key="platforms4"]').click();
  await expect(page.locator('[data-field="tint"] input')).toHaveValue('#d23c22');
  await page.getByRole('button', { name: 'Heredar Tinte' }).click();
  await expect(page.locator('[data-field="tint"]')).toHaveAttribute('data-origin', 'inherited');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const restored = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(restored.platforms[4].tint).toBeUndefined();
  expect(restored.platforms[0].label).toBe('SELLO E6');
  await page.getByLabel('Nivel').selectOption('derechos_reales');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'derechos_reales', { timeout: 15000 });
  await page.locator('[data-key="stampPresses0"]').click();
  await expect(page.locator('[data-field="plateWidth"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.locator('[data-field="plateWidth"] input')).toHaveValue('96');
  await expect(page.locator('[data-field="travel"] input')).toHaveValue('130');
  await expect(page.locator('[data-field="offsetMs"] input')).toHaveValue('0');
  await expect(page.locator('[data-field="damage"] input')).toHaveValue('1');
  await expect(page.locator('[data-field="label"] input')).toHaveValue('SELLO DENEGADO');
  await page.locator('[data-field="plateWidth"] input').fill('120');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-field="plateWidth"]')).toHaveAttribute('data-origin', 'explicit');
  await page.getByRole('button', { name: 'Heredar Ancho' }).click();
  await expect(page.locator('[data-field="plateWidth"] input')).toHaveValue('96');
  expect(errors).toEqual([]);
});
