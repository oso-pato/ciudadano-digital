import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { generateMap } from '../editor/generate';
import { checkRoute } from '../editor/routeCheck';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { DEFAULT_ACTORS } from '../src/data/levelDefs/actors';
import type { GameDebugState } from '../src/types/gameTelemetry';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-actors-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-actors-sprites-'));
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

async function openPlay(page: Page) {
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe[title="Vista jugable"]')).toBeVisible();
  const frame = page.frames()[1]!;
  await expect.poll(() => frame.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('impuestos');
  await page.frameLocator('iframe').locator('canvas').click();
  return frame;
}

async function debug(frame: Frame) {
  return frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function waitGame(frame: Frame, ms: number) {
  const start = (await debug(frame)).elapsedMs;
  await expect.poll(async () => (await debug(frame)).elapsedMs, { timeout: 15000 }).toBeGreaterThan(start + ms);
}

async function jumpApex(page: Page, frame: Frame) {
  const start = (await debug(frame)).playerY;
  const t0 = (await debug(frame)).elapsedMs;
  await page.keyboard.press('Space');
  let apex = start;
  while ((await debug(frame)).elapsedMs - t0 < 1800) {
    apex = Math.min(apex, (await debug(frame)).playerY);
    await page.waitForTimeout(30);
  }
  await expect.poll(async () => (await debug(frame)).playerY, { timeout: 10000 }).toBeGreaterThan(start - 8);
  return start - apex;
}

async function walkRight(page: Page, frame: Frame, ms: number) {
  const x0 = (await debug(frame)).playerX;
  await page.keyboard.down('ArrowRight');
  await waitGame(frame, ms);
  await page.keyboard.up('ArrowRight');
  return (await debug(frame)).playerX - x0;
}

async function dashRight(page: Page, frame: Frame) {
  const x0 = (await debug(frame)).playerX;
  await page.keyboard.press('ShiftLeft');
  await waitGame(frame, 280);
  return (await debug(frame)).playerX - x0;
}

async function shotBurst(page: Page, frame: Frame) {
  await page.keyboard.down('ArrowRight');
  try {
    const deadline = Date.now() + 15000;
    while ((await debug(frame)).playerX <= 300 && Date.now() < deadline) {
      await page.waitForTimeout(20);
    }
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  expect((await debug(frame)).playerX).toBeGreaterThan(300);
  expect((await debug(frame)).playerX).toBeLessThan(450);
  const start = (await debug(frame)).enemyShotCount ?? 0;
  await waitGame(frame, 2400);
  return ((await debug(frame)).enemyShotCount ?? 0) - start;
}

function actorInput(page: Page, label: string) {
  return page.getByRole('spinbutton', { name: label });
}

async function setActor(page: Page, label: string, value: string) {
  const input = actorInput(page, label);
  await input.fill(value);
  await input.press('Enter');
}

test('Actores · el validador y el generador usan las físicas del mapa', async () => {
  const template = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  expect(checkRoute('impuestos', template)).toEqual({ ok: true });
  const weak = {
    ...template,
    actors: { gravity: 2000, jumpSpeed: 350, moveSpeed: 120, dashSpeed: 300, dashMs: 80 }
  };
  expect(checkRoute('impuestos', weak).ok).toBe(false);
  const generated = generateMap('impuestos', weak, { length: 2800, difficulty: 2, seed: 7 });
  expect(generated.actors).toEqual(weak.actors);
  expect(checkRoute('impuestos', generated)).toEqual({ ok: true });
});

test('Editor · actores por nivel, persistencia, deshacer y efecto en Probar', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const path = join(folder, 'impuestos.json');
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });

  await expect(page.locator('[data-actor="gravity"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(actorInput(page, 'Gravedad (px/s²)')).toHaveValue(String(DEFAULT_ACTORS.gravity));
  await expect(actorInput(page, 'Velocidad (px/s)')).toHaveValue(String(DEFAULT_ACTORS.moveSpeed));
  await expect(actorInput(page, 'Salto (px/s)')).toHaveValue(String(DEFAULT_ACTORS.jumpSpeed));
  await expect(actorInput(page, 'Dash (px/s)')).toHaveValue(String(DEFAULT_ACTORS.dashSpeed));
  await expect(actorInput(page, 'Vida (vidas)')).toHaveValue(String(DEFAULT_ACTORS.maxHp));
  await expect(actorInput(page, 'Patrulla (px/s)')).toHaveValue(String(DEFAULT_ACTORS.patrolSpeed));
  await expect(actorInput(page, 'Cadencia de ataque (ms)')).toHaveValue(String(DEFAULT_ACTORS.attackMs));

  await setActor(page, 'Gravedad (px/s²)', '100');
  await expect(page.getByRole('alert')).toContainText('Gravedad');
  await page.getByRole('alert').getByRole('button').click();
  await expect(actorInput(page, 'Gravedad (px/s²)')).toHaveValue(String(DEFAULT_ACTORS.gravity));

  const baseline = await openPlay(page);
  expect((await debug(baseline)).playerMaxHp).toBe(5);
  expect((await debug(baseline)).playerJumpSpeed).toBe(DEFAULT_ACTORS.jumpSpeed);
  const patrolStart = (await debug(baseline)).minionLeadX ?? 0;
  await waitGame(baseline, 500);
  const defaultPatrol = Math.abs(((await debug(baseline)).minionLeadX ?? 0) - patrolStart);
  const defaultApex = await jumpApex(page, baseline);
  const defaultWalk = await walkRight(page, baseline, 400);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await debug(baseline)).playerX, { timeout: 5000 }).toBeLessThan(150);
  const defaultDash = await dashRight(page, baseline);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await debug(baseline)).playerX, { timeout: 5000 }).toBeLessThan(150);
  const defaultShots = await shotBurst(page, baseline);
  await page.keyboard.press('Escape');

  await setActor(page, 'Salto (px/s)', '800');
  await setActor(page, 'Vida (vidas)', '3');
  await setActor(page, 'Velocidad (px/s)', '420');
  await setActor(page, 'Dash (px/s)', '900');
  await setActor(page, 'Duración del dash (ms)', '300');
  await setActor(page, 'Patrulla (px/s)', '160');
  await setActor(page, 'Cadencia de ataque (ms)', '500');
  await setActor(page, 'Gravedad (px/s²)', '900');
  await expect(page.locator('[data-actor="jumpSpeed"]')).toHaveAttribute('data-origin', 'explicit');

  await page.keyboard.press('Control+z');
  await expect(actorInput(page, 'Gravedad (px/s²)')).toHaveValue(String(DEFAULT_ACTORS.gravity));
  await page.keyboard.press('Control+Shift+z');
  await expect(actorInput(page, 'Gravedad (px/s²)')).toHaveValue('900');

  const boosted = await openPlay(page);
  const boostedState = await debug(boosted);
  expect(boostedState.playerMaxHp).toBe(3);
  expect(boostedState.playerHp).toBe(3);
  expect(boostedState.playerJumpSpeed).toBe(800);
  expect(boostedState.playerMoveSpeed).toBe(420);
  expect(boostedState.playerDashSpeed).toBe(900);
  expect(boostedState.playerDashMs).toBe(300);
  expect(boostedState.playerGravity).toBe(900);
  expect(boostedState.playerPatrolSpeed).toBe(160);
  expect(boostedState.playerAttackMs).toBe(500);
  const fastPatrolStart = (await debug(boosted)).minionLeadX ?? 0;
  await waitGame(boosted, 500);
  const fastPatrol = Math.abs(((await debug(boosted)).minionLeadX ?? 0) - fastPatrolStart);
  expect(fastPatrol).toBeGreaterThan(defaultPatrol + 8);
  const boostedApex = await jumpApex(page, boosted);
  expect(boostedApex).toBeGreaterThan(defaultApex + 20);
  expect(await walkRight(page, boosted, 400)).toBeGreaterThan(defaultWalk + 20);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await debug(boosted)).playerX, { timeout: 5000 }).toBeLessThan(150);
  expect(await dashRight(page, boosted)).toBeGreaterThan(defaultDash + 20);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await debug(boosted)).playerX, { timeout: 5000 }).toBeLessThan(150);
  expect(await shotBurst(page, boosted)).toBeGreaterThan(defaultShots);
  const lightGravityApex = boostedApex;

  await page.keyboard.press('Escape');
  await setActor(page, 'Gravedad (px/s²)', '1800');
  const heavy = await openPlay(page);
  expect((await debug(heavy)).playerGravity).toBe(1800);
  expect(await jumpApex(page, heavy)).toBeLessThan(lightGravityApex - 20);
  await page.keyboard.press('Escape');
  await setActor(page, 'Gravedad (px/s²)', '900');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved.actors).toMatchObject({
    jumpSpeed: 800, maxHp: 3, moveSpeed: 420, dashSpeed: 900, dashMs: 300,
    gravity: 900, patrolSpeed: 160, attackMs: 500
  });

  await page.reload();
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(actorInput(page, 'Salto (px/s)')).toHaveValue('800');
  await page.getByRole('button', { name: 'Restaurar actores originales' }).click();
  await expect(page.locator('[data-actor="jumpSpeed"]')).toHaveAttribute('data-origin', 'inherited');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const restored = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(restored.actors).toBeUndefined();
  expect(errors).toEqual([]);
});
