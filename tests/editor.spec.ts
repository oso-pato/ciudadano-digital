import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapIds, mapSchema } from '../src/data/levelDefs/mapSchema';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-maps-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-sprites-'));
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

test('Editor local · editar, probar, guardar y recuperar sin perder cambios externos', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const path = join(folder, 'derechos_reales.json');
  const initial = await readFile(path,'utf8');
  const original = mapSchema.parse(JSON.parse(initial));
  const endpoint = url+'api/maps/derechos_reales';
  const {revision} = await (await request.get(endpoint)).json();
  const headers = { Origin:new URL(url).origin, 'If-Match':revision };
  const bad = await request.put(endpoint,{headers,data:{...original,spawnX:-1}});
  expect(bad.status()).toBe(400);
  expect((await request.put(endpoint,{data:original})).status()).toBe(403);
  await page.goto(url+'editor.html');
  const stage = page.getByTestId('map');
  await expect(stage).toBeVisible({timeout:15000});
  for (const id of [...mapIds,'derechos_reales'] as const) {
    await page.getByLabel('Nivel').selectOption(id);
    await expect(page.getByText(id+'.json')).toBeVisible();
    const canvas = page.getByTestId('game-view-canvas').locator('canvas');
    await expect(canvas).toHaveAttribute('data-level', id, {timeout:15000});
    await expect(canvas).toHaveJSProperty('width', 2800);
    await expect(canvas).toHaveJSProperty('height', 540);
    if (id === 'impuestos') {
      await page.getByTitle('Ver mapa completo').click();
      await expect.poll(async () => (await stage.boundingBox())!.width).toBeLessThan(1024);
      expect(await canvas.boundingBox()).toEqual(await stage.boundingBox());
      await page.getByRole('button', {name:/^\d+%$/}).click();
      await expect.poll(async () => (await stage.boundingBox())!.width).toBe(2800);
    }
    if (id === 'transito') {
      const rect = (await stage.boundingBox())!;
      await page.mouse.click(rect.x+420,rect.y+327);
      await expect(page.getByLabel('Y del suelo')).toHaveValue('492');
    }
  }
  const box = (await stage.boundingBox())!;
  await page.getByRole('button',{name:'Plataforma',exact:true}).dragTo(stage,{targetPosition:{x:350,y:180}});
  const added = stage.locator('[data-key="platforms'+original.platforms.length+'"]');
  await expect(added).toHaveCount(1);
  const handle = added.locator('[data-handle="size"]');
  await handle.hover();
  await page.mouse.down();
  await page.mouse.move(box.x+450,box.y+200,{steps:4});
  await page.mouse.up();
  await expect(page.getByLabel('Ancho')).toHaveValue('200');
  await page.keyboard.press('Delete');
  await expect(added).toHaveCount(0);
  await page.getByRole('button',{name:'Tinta',exact:true}).click();
  await page.mouse.click(box.x+200,box.y+485);
  await expect(stage.locator('[data-key^="hazards"]')).toHaveCount(original.hazards.length+1);
  await page.keyboard.press('Control+z');
  await page.getByRole('button',{name:'Inspector',exact:true}).click();
  await page.mouse.click(box.x+240,box.y+210);
  await expect(page.getByLabel('Patrulla · inicio')).toHaveValue('180');
  await page.mouse.move(box.x+240,box.y+210);
  await page.mouse.down();
  await page.mouse.move(box.x+300,box.y+225,{steps:5});
  await page.mouse.up();
  await expect(page.getByLabel('Patrulla · inicio')).toHaveValue('240');
  await page.getByLabel('Patrulla · fin').fill('397');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+Shift+z');
  await page.getByRole('button',{name:'Probar'}).click();
  await expect.poll(()=>page.frames()[1]?.evaluate(()=>window.__GAME_DEBUG__?.minionCount),{timeout:15000})
    .toBe(original.minions.length+1);
  await page.keyboard.press('Escape');
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(await readFile(path,'utf8')).toEqual(initial);
  await page.getByRole('button',{name:'Guardar'}).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path,'utf8')));
  expect(saved.minions.at(-1)).toMatchObject({ x:300,y:225,patrolMinX:240,patrolMaxX:397 });
  expect((await request.put(endpoint,{headers,data:original})).status()).toBe(409);
  await page.reload();
  await expect(stage.locator('[data-key^="minions"]')).toHaveCount(saved.minions.length);
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: 'Juego', exact: true }).click();
  await expect(page.getByTestId('game-view-canvas')).toHaveCount(0);
  await page.getByRole('button', { name: 'Juego', exact: true }).click();
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toBeVisible({ timeout: 10000 });
  expect(errors).toEqual([]);
});

test('Editor local · gestor de sprites, importación local, Nano Banana y restauración', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type()==='error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  const playerPath = join(spritesFolder, 'player.png');
  const original = await readFile(playerPath);

  const listRes = await request.get(url + 'api/sprites');
  expect(listRes.status()).toBe(200);
  const listData = await listRes.json();
  expect(listData.items.length).toBeGreaterThanOrEqual(10);

  // Reject path traversal / unknown sprite
  expect((await request.put(url + 'api/sprites/unknown.png', {
    headers: { Origin: new URL(url).origin, 'Content-Type': 'image/png' },
    data: original
  })).status()).toBe(404);

  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Sprites/i }).click();
  const dialog = page.getByRole('dialog', { name: 'Gestor de Sprites' });
  await expect(dialog).toBeVisible();

  // Open Nano Banana helper
  await dialog.getByRole('button', { name: 'Nano Banana' }).click();
  await expect(dialog.getByText('Prompt para Nano Banana')).toBeVisible();
  await expect(dialog.locator('textarea')).toHaveValue(/Ciudadano Digital/);

  // Import local PNG (reuse original bytes as test image)
  const fileInput = dialog.locator('input[type="file"]');
  await fileInput.setInputFiles(playerPath);
  await expect(dialog.getByText(/Cargada player\.png/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Guardar en disco' }).click();
  await expect(dialog.getByText(/Guardado player\.png/)).toBeVisible();

  // Restore original backup
  await dialog.getByRole('button', { name: 'Restaurar original' }).click();
  await expect(dialog.getByText(/Restaurado el original de player\.png/)).toBeVisible();
  expect(Buffer.compare(await readFile(playerPath), original)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Editor · la primera pantalla conserva la iluminación y la geometría de Probar', async ({ page }) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(url + 'editor.html');
  await page.addStyleTag({ content: '.preview iframe { flex:none; width:960px; height:540px }' });
  const editor = page.getByTestId('game-view-canvas').locator('canvas');
  for (const id of mapIds) {
    await page.getByLabel('Nivel').selectOption(id);
    await expect(editor).toHaveAttribute('data-level', id, { timeout: 15000 });
    await page.getByRole('button', { name: 'Probar' }).click();
    const frame = page.frameLocator('iframe');
    const game = frame.locator('canvas');
    await expect.poll(() => game.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe(id);
    const image = await game.screenshot();
    const difference = await editor.evaluate(async (canvas: HTMLCanvasElement, png) => {
      const play = new Image();
      play.src = 'data:image/png;base64,' + png;
      await play.decode();
      const buffer = document.createElement('canvas');
      buffer.width = play.width;
      buffer.height = play.height;
      const ctx = buffer.getContext('2d')!;
      // Se excluyen el HUD y el jugador. El polvo animado puede variar entre fotogramas.
      function compare(x: number, y: number, width: number, height: number) {
        function pixels(source: CanvasImageSource) {
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(source, x, y, width, height, 0, 0, width, height);
          return ctx.getImageData(0, 0, width, height).data;
        }
        const a = pixels(canvas);
        const b = pixels(play);
        let delta = 0;
        for (let i = 0; i < a.length; i++) {
          if (i % 4 !== 3) delta += Math.abs(a[i] - b[i]);
        }
        return delta / (width * height * 3);
      }
      return { sky: compare(215, 175, 115, 100), floor: compare(180, 495, 180, 40) };
    }, image.toString('base64'));
    // Diferencia absoluta media por canal RGB (0–255). Las nubes y los engranajes
    // se mueven en Probar, mientras que la plataforma debe quedar en el mismo sitio.
    expect(difference.sky, id + ' · iluminación').toBeLessThan(14);
    expect(difference.floor, id + ' · suelo').toBeLessThan(2);
    await page.getByRole('button', { name: /Volver al editor/ }).click();
    await expect(page.locator('iframe')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
