import { test, expect, type Frame, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localMaps } from '../editor/server';
import { mapSchema } from '../src/data/levelDefs/mapSchema';
import { defaultRules, resolveRules, rulesIssue } from '../src/data/levelDefs/rules';
import { applyMapToLevel } from '../src/data/levelDefs/mapWorld';
import { LEVEL_TEMPLATES } from '../src/data/levelTemplates';
import type { GameDebugState } from '../src/types/gameTelemetry';

let server: ViteDevServer;
let folder: string;
let spritesFolder: string;
let url: string;

test.beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'cd-rules-'));
  spritesFolder = await mkdtemp(join(tmpdir(), 'cd-rules-sprites-'));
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

function ruleInput(page: Page, label: string) {
  return page.getByRole('spinbutton', { name: label });
}

async function setRule(page: Page, label: string, value: string) {
  const input = ruleInput(page, label);
  await input.fill(value);
  await input.press('Enter');
}

async function openPlay(page: Page) {
  await page.getByRole('button', { name: 'Probar' }).click();
  await expect(page.locator('iframe[title="Vista jugable"]')).toBeVisible();
  const frame = page.frames()[1]!;
  await expect.poll(() => frame.evaluate(() => window.__GAME_DEBUG__?.levelId), { timeout: 15000 }).toBe('impuestos');
  await page.frameLocator('iframe').locator('canvas').click();
  return frame;
}

test('Reglas · valida límites, tiempos y aplica el JSON al nivel', async () => {
  const raw = mapSchema.parse(JSON.parse(await readFile(join(folder, 'impuestos.json'), 'utf8')));
  expect(raw.rules).toBeUndefined();
  expect(resolveRules('impuestos', raw)).toMatchObject(defaultRules('impuestos'));
  expect(rulesIssue('impuestos', { ...raw, rules: { goldMs: 50000 } })).toMatch(/oro < plata < bronce/);
  expect(rulesIssue('impuestos', { ...raw, rules: { arenaLeftX: 2000 } })).toMatch(/activación/);
  expect(rulesIssue('impuestos', { ...raw, rules: { maxHp: 8, phaseTwoHp: 8 } })).toMatch(/fase 2/i);
  const applied = applyMapToLevel(LEVEL_TEMPLATES.impuestos, {
    ...raw,
    rules: { maxHp: 8, arenaLeftX: 380, triggerX: 420, goldMs: 12000, copyBonusMs: 2500, qrBonusMs: 800 }
  });
  expect(applied.boss.maxHp).toBe(8);
  expect(applied.boss.arenaLeftX).toBe(380);
  expect(applied.boss.triggerX).toBe(420);
  expect(applied.boss.phaseTwoHp).toBe(4);
  expect(applied.targetTimes.goldMs).toBe(12000);
  expect(applied.copyPuzzle?.bonusMs).toBe(2500);
  expect(applied.qrBonusMs).toBe(800);
  expect(applied.tokens?.[0]?.bonusMs).toBeUndefined();
});

async function debug(frame: Frame) {
  return frame.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function collectFirstQr(page: Page, frame: Frame) {
  const samples: { elapsedMs: number; tokens: number }[] = [];
  const sample = async () => {
    const state = await debug(frame);
    samples.push({ elapsedMs: state.elapsedMs, tokens: state.tokensCollected ?? 0 });
    return state;
  };
  await sample();
  await page.keyboard.down('ArrowRight');
  let jumped = false;
  try {
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      const state = await sample();
      if ((state.tokensCollected ?? 0) >= 1) break;
      if (!jumped && state.playerX >= 300) {
        await page.keyboard.press('Space');
        jumped = true;
      }
      await page.waitForTimeout(20);
    }
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  expect((await debug(frame)).tokensCollected ?? 0).toBeGreaterThanOrEqual(1);
  const index = samples.findIndex((entry) => entry.tokens >= 1);
  expect(index).toBeGreaterThan(0);
  return samples[index]!.elapsedMs - samples[index - 1]!.elapsedMs;
}

test('Editor · jefes y reglas, persistencia, deshacer y efecto en Probar', async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));
  const path = join(folder, 'impuestos.json');
  await page.goto(url + 'editor.html');
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(page.getByTestId('game-view-canvas').locator('canvas')).toHaveAttribute('data-level', 'impuestos', { timeout: 15000 });

  const inherited = defaultRules('impuestos');
  await expect(page.locator('[data-rule="maxHp"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(ruleInput(page, 'Vida del jefe (HP)')).toHaveValue(String(inherited.maxHp));
  await expect(ruleInput(page, 'Activación (px)')).toHaveValue(String(inherited.triggerX));
  await expect(ruleInput(page, 'Oro (ms)')).toHaveValue(String(inherited.goldMs));
  await expect(ruleInput(page, 'Bonus de copia (ms)')).toHaveValue(String(inherited.copyBonusMs));
  await expect(page.getByRole('checkbox', { name: 'Copia al carbón' })).toBeChecked();

  await setRule(page, 'Oro (ms)', '50000');
  await expect(page.getByRole('alert')).toContainText('oro < plata < bronce');
  await page.getByRole('alert').getByRole('button').click();
  await expect(ruleInput(page, 'Oro (ms)')).toHaveValue(String(inherited.goldMs));

  await setRule(page, 'Vida del jefe (HP)', '8');
  await setRule(page, 'Arena izquierda (px)', '380');
  await setRule(page, 'Activación (px)', '420');
  await setRule(page, 'Oro (ms)', '12000');
  await setRule(page, 'Bonus de copia (ms)', '2500');
  await setRule(page, 'Bonus QR (ms)', '2000');
  await setRule(page, 'Daño de copia (HP)', '3');
  await expect(page.locator('[data-rule="maxHp"]')).toHaveAttribute('data-origin', 'explicit');
  await page.locator('[data-key="tokens0"]').click();
  await expect(page.locator('[data-field="bonusMs"]')).toHaveAttribute('data-origin', 'inherited');
  await expect(page.getByLabel('Premio (ms)')).toHaveValue('2000');

  await page.keyboard.press('Control+z');
  await expect(ruleInput(page, 'Daño de copia (HP)')).toHaveValue(String(inherited.counterDamage));
  await page.keyboard.press('Control+Shift+z');
  await expect(ruleInput(page, 'Daño de copia (HP)')).toHaveValue('3');

  const frame = await openPlay(page);
  const start = await debug(frame);
  expect(start.bossMaxHp).toBe(8);
  expect(start.bossArenaLeftX).toBe(380);
  expect(start.bossTriggerX).toBe(420);
  expect(start.medalGoldMs).toBe(12000);
  expect(start.copyBonusMs).toBe(2500);
  expect(start.qrBonusMs).toBe(2000);
  expect(start.bossActive).toBe(false);
  const qrDelta = await collectFirstQr(page, frame);
  expect(qrDelta).toBeLessThanOrEqual(-1700);
  expect(qrDelta).toBeGreaterThanOrEqual(-2300);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await debug(frame)).playerX, { timeout: 5000 }).toBeLessThan(150);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await debug(frame)).bossActive, { timeout: 15000 }).toBe(true);
  await page.keyboard.up('ArrowRight');
  const active = await debug(frame);
  expect(active.playerX).toBeGreaterThanOrEqual(420);
  expect(active.playerX).toBeLessThan(700);
  expect(active.bossHp).toBe(8);
  expect(active.bossMaxHp).toBe(8);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const saved = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(saved.rules).toMatchObject({
    maxHp: 8, arenaLeftX: 380, triggerX: 420, goldMs: 12000, copyBonusMs: 2500, qrBonusMs: 2000, counterDamage: 3
  });

  await page.reload();
  await expect(page.getByTestId('map')).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Nivel').selectOption('impuestos');
  await expect(ruleInput(page, 'Vida del jefe (HP)')).toHaveValue('8');
  await page.getByRole('button', { name: 'Restaurar reglas originales' }).click();
  await expect(page.locator('[data-rule="maxHp"]')).toHaveAttribute('data-origin', 'inherited');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Guardado en disco')).toBeVisible();
  const restored = mapSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  expect(restored.rules).toBeUndefined();
  expect(errors).toEqual([]);
});
