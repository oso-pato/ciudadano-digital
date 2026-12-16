import { expect, test } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

test('Nivel 1 comunica cuándo una zona lenta afecta al jugador', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`);
  });

  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'impuestos'
  );

  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(
    () => {
      const state = window.__GAME_DEBUG__;
      return (state?.playerX ?? 0) >= 430 && state?.playerSlowed === true;
    },
    undefined,
    { timeout: 8000 }
  );
  const slowed = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(slowed.playerSlowed).toBe(true);
  expect(slowed.hudStatusNotice).toBe('¡MARCHA LENTA! SALTA O USA DASH');

  await page.waitForFunction(
    () => (window.__GAME_DEBUG__?.playerX ?? 0) >= 650,
    undefined,
    { timeout: 5000 }
  );
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(
    () => window.__GAME_DEBUG__?.playerSlowed === false,
    undefined,
    { timeout: 3000 }
  );
  const cleared = await page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
  expect(cleared.hudStatusNotice).toBe('');
  expect(errors).toEqual([]);
});
