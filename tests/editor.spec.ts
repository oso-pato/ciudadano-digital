import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapIds, mapSchema } from '../src/data/levelDefs/mapSchema';

let server: ViteDevServer;
let folder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-maps-'));
  await cp('src/data/levelDefs/maps', folder, { recursive: true });
  server = await createServer({
    configFile: false, plugins: [localMaps(folder)], cacheDir: join(folder, 'cache'),
    server: { port: 0, host: '127.0.0.1', cors: false }
  });
  await server.listen();
  url = server.resolvedUrls!.local[0];
});
test.afterAll(async () => {
  await server?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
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
  for (const id of [...mapIds,'derechos_reales']) {
    await page.getByLabel('Nivel').selectOption(id);
    await expect(page.getByText(id+'.json')).toBeVisible();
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
  expect(errors).toEqual([]);
});
