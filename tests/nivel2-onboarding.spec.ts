import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

async function enterLevelTwo(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Digit2');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'derechos_reales'
  );
}

test('Nivel 2 — guía de tinta y prensas: marca salto/dash y reinicia con R', async ({
  page
}) => {
  test.setTimeout(30_000);
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });

  await enterLevelTwo(page);
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.tutorialGuideVisible === true &&
      (window.__GAME_DEBUG__?.tutorialSteps?.length ?? 0) === 2,
    undefined,
    { timeout: 5000 }
  );

  let st = await readState(page);
  expect(st.tutorialSteps?.map((s) => s.id)).toEqual(['jump', 'dash']);
  expect(st.tutorialSteps?.every((s) => !s.done)).toBe(true);
  expect(st.tutorialSteps?.some((s) => s.label.includes('TINTA'))).toBe(true);
  expect(st.tutorialSteps?.some((s) => s.label.includes('PRENSAS'))).toBe(true);

  await page.keyboard.press('Space');
  await page.waitForFunction(
    () => window.__GAME_DEBUG__?.tutorialJumpUsed === true,
    undefined,
    { timeout: 3000 }
  );
  st = await readState(page);
  expect(st.tutorialGuideVisible).toBe(true);
  expect(st.tutorialSteps?.find((s) => s.id === 'jump')?.done).toBe(true);
  expect(st.tutorialSteps?.find((s) => s.id === 'dash')?.done).toBe(false);

  await page.keyboard.press('KeyK');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.tutorialGuideVisible === false &&
      window.__GAME_DEBUG__?.tutorialDashUsed === true,
    undefined,
    { timeout: 3000 }
  );

  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.tutorialGuideVisible === true &&
      window.__GAME_DEBUG__?.tutorialJumpUsed === false &&
      window.__GAME_DEBUG__?.tutorialDashUsed === false,
    undefined,
    { timeout: 5000 }
  );
  st = await readState(page);
  expect(st.tutorialSteps?.every((s) => !s.done)).toBe(true);
  expect(errors).toEqual([]);
});
