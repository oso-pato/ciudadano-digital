import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterLevel(page: Page, digit: string, levelId: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit' + digit);
  await page.waitForFunction(
    (id) =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === id,
    levelId
  );
  await page.waitForFunction(() => window.__GAME_DEBUG__?.trapVisuals === true);
  return errors;
}

test.describe('Trampas · contraste y telegrafiado en los primeros escenarios', () => {
  test('los niveles 1–4 publican el pulido visual y reinician con R', async ({ page }) => {
    const levels: Array<[string, string]> = [
      ['1', 'impuestos'],
      ['2', 'derechos_reales'],
      ['3', 'transito'],
      ['4', 'aduana']
    ];
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    for (const [digit, levelId] of levels) {
      await page.goto('/');
      await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
      await page.keyboard.press('Digit' + digit);
      await page.waitForFunction(
        (id) =>
          window.__GAME_DEBUG__?.scene === 'LevelScene' &&
          window.__GAME_DEBUG__?.levelId === id &&
          window.__GAME_DEBUG__?.trapVisuals === true,
        levelId
      );
      const before = await readState(page);
      expect(before.trapVisuals).toBe(true);
      if (levelId === 'derechos_reales') expect(before.stampPressCount).toBe(2);
      if (levelId === 'transito') expect(before.trafficLightState).toBeTruthy();
      if (levelId === 'aduana') expect(before.conveyorBeltCount).toBe(2);

      await page.keyboard.press('KeyR');
      await page.waitForFunction(
        (id) =>
          window.__GAME_DEBUG__?.scene === 'LevelScene' &&
          window.__GAME_DEBUG__?.levelId === id &&
          window.__GAME_DEBUG__?.trapVisuals === true &&
          (window.__GAME_DEBUG__?.elapsedMs ?? 9999) < 2000,
        levelId
      );
    }
    expect(errors).toEqual([]);
  });

  test('en 640×360 las trampas del nivel 1 y el semáforo siguen activos', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    const errors = await enterLevel(page, '1', 'impuestos');
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(
      () => (window.__GAME_DEBUG__?.playerX ?? 0) >= 430 && window.__GAME_DEBUG__?.playerSlowed === true,
      undefined,
      { timeout: 8000 }
    );
    await page.keyboard.up('ArrowRight');
    expect((await readState(page)).trapVisuals).toBe(true);

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
    await page.keyboard.press('Digit3');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'transito' &&
        window.__GAME_DEBUG__?.trapVisuals === true
    );
    expect((await readState(page)).trafficLightState).toBeTruthy();
    expect(errors).toEqual([]);
  });
});
