import { expect, test } from '@playwright/test';
import { LEVELS } from '../src/data/levels';
import type { GameDebugState } from '../src/types/game';

test('Nivel 2 — ruta alta QR, Folio Express y prensa sin solape', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  const level = LEVELS.derechos_reales;
  const elevatedShelves = level.platforms.filter((platform) => platform.y < 450);
  expect(level.tokens).toHaveLength(4);
  for (const token of level.tokens ?? []) {
    expect(elevatedShelves.some((shelf) => shelf.x === token.x)).toBe(true);
    const shelf = elevatedShelves.find((item) => item.x === token.x)!;
    expect(token.y).toBeLessThan(shelf.y - shelf.height / 2);
  }

  const press = level.stampPresses?.find((item) => item.x > 1400);
  const shelf = elevatedShelves.find((item) => item.x === 1370);
  expect(press).toBeDefined();
  expect(shelf).toBeDefined();
  expect(Math.abs(press!.x - shelf!.x)).toBeGreaterThan(48 + shelf!.width / 2);

  const golden = level.tokens?.find((token) => token.golden);
  expect(golden?.bonusMs).toBe(1500);
  expect(golden?.hudLabel).toBe('FOLIO EXPRESS');

  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () => window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );
  const state = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(state.goldenTokensTotal).toBe(1);
  expect(state.hudGoldenText).toBe('FOLIO EXPRESS 0/1  -1.5s');
  expect(errors).toEqual([]);
});
