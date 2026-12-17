import { expect, test, type Page } from '@playwright/test';
import type { GameDebugState } from '../src/types/game';

async function enterLevelOne(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.scene === 'MenuScene');
  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () =>
      window.__GAME_DEBUG__?.scene === 'LevelScene' &&
      window.__GAME_DEBUG__?.levelId === 'impuestos'
  );
}

async function readState(page: Page): Promise<GameDebugState> {
  return page.evaluate(() => window.__GAME_DEBUG__ as GameDebugState);
}

test.describe('Nivel 1 — Onboarding de salto y Dash', () => {
  test('la guía aparece, marca cada control y desaparece al usar ambos', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    const start = await readState(page);
    expect(start.tutorialGuideVisible).toBe(true);
    expect(start.tutorialGuideVisible).toBe(true);
    expect(start.tutorialJumpUsed).toBe(false);
    expect(start.tutorialDashUsed).toBe(false);

    await page.keyboard.press('Space');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialJumpUsed === true,
      undefined,
      { timeout: 3000 }
    );
    const afterJump = await readState(page);
    expect(afterJump.tutorialJumpUsed).toBe(true);
    expect(afterJump.tutorialDashUsed).toBe(false);
    expect(afterJump.tutorialGuideVisible).toBe(true);
    expect(afterJump.tutorialGuideVisible).toBe(true);

    await page.keyboard.press('KeyK');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialDashUsed === true,
      undefined,
      { timeout: 3000 }
    );
    const afterDash = await readState(page);
    expect(afterDash.tutorialDashUsed).toBe(true);
    expect(afterDash.tutorialGuideVisible).toBe(false);
    expect(afterDash.tutorialGuideVisible).toBe(false);
    expect(errors).toEqual([]);
  });

  test('el reinicio con R restaura la guía y el estado sin controles usados', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.stack || err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    await enterLevelOne(page);
    await page.keyboard.press('Space');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialJumpUsed === true,
      undefined,
      { timeout: 3000 }
    );
    await page.keyboard.press('KeyK');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialDashUsed === true,
      undefined,
      { timeout: 3000 }
    );
    expect((await readState(page)).tutorialGuideVisible).toBe(false);

    await page.keyboard.press('KeyR');
    await page.waitForFunction(
      () =>
        window.__GAME_DEBUG__?.scene === 'LevelScene' &&
        window.__GAME_DEBUG__?.levelId === 'impuestos' &&
        (window.__GAME_DEBUG__?.playerX ?? 999) < 150 &&
        (window.__GAME_DEBUG__?.elapsedMs ?? 99999) < 1500,
      undefined,
      { timeout: 5000 }
    );

    // El HUD se detiene y se relanza al reiniciar: esperar su primer frame.
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialGuideVisible === true,
      undefined,
      { timeout: 3000 }
    );
    const restarted = await readState(page);
    expect(restarted.tutorialGuideVisible).toBe(true);
    expect(restarted.tutorialGuideVisible).toBe(true);
    expect(restarted.tutorialJumpUsed).toBe(false);
    expect(restarted.tutorialDashUsed).toBe(false);

    // El estado no es pegajoso: volver a usar ambos controles oculta la guía otra vez.
    await page.keyboard.press('Space');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialJumpUsed === true,
      undefined,
      { timeout: 3000 }
    );
    await page.keyboard.press('KeyK');
    await page.waitForFunction(
      () => window.__GAME_DEBUG__?.tutorialDashUsed === true,
      undefined,
      { timeout: 3000 }
    );
    const reused = await readState(page);
    expect(reused.tutorialGuideVisible).toBe(false);
    expect(reused.tutorialGuideVisible).toBe(false);
    expect(errors).toEqual([]);
  });
});